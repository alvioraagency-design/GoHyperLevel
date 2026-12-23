import type { Module } from '../core/app.js';
import { HttpError, type Ctx } from '../core/http.js';
import { now } from '../core/util.js';
import { domainAlias } from '../core/domains.js';
import { cloudEnabled, tenantOfLocation, tenantPlanKey } from './cloud.js';
import { verifyRecordName, verifyToken } from '../services/cloud-sites.js';

/**
 * Custom domains per account (like HighLevel's Settings → Domains):
 *
 * - **Limits in cloud mode.** A customer account (tenant) may connect up to `PGHL_DOMAINS_SINGLE` (default 10) domains, an agency
 *   account up to `PGHL_DOMAINS_AGENCY` (default 50) across all its client sub-accounts. A domain and its www partner count once.
 *   Counted: site/funnel domains, client login domains and help center domains. The operator's own sub-accounts have no limit.
 *   Every place that claims a host calls `app.services.domainQuotaCheck(locationId, domain, except)` – it throws when the
 *   account is full.
 * - **HTTPS state without a domain agent.** Behind a proxy that issues certificates on demand (Caddy, `/api/tls/ask`) nobody reports
 *   back whether a domain works. Then every 10 minutes the app opens each waiting domain over https itself and stores the answer in
 *   `domains` (active / pending_dns) – what the badges show. With `PGHL_AGENT_TOKEN` the nginx agent reports instead.
 * - **Overview.** GET /api/site-domains: the sub-account's domains (one per site/funnel – every funnel can have its own), what
 *   to enter at the domain provider (A record, CNAME for sub-domains, the TXT record of the ownership check in cloud mode), the
 *   check state and the account's usage.
 */

type Kind = 'funnel' | 'login' | 'help';
interface Owned {
  domain: string;
  kind: Kind;
  location_id: string;
  ref: string;
  name: string;
}

const num = (v: unknown, d: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? n : d;
};
export const domainLimits = (env: NodeJS.ProcessEnv = process.env) => ({ agency: num(env.PGHL_DOMAINS_AGENCY, 50), single: num(env.PGHL_DOMAINS_SINGLE, 10) });
/** A domain and its www partner are one domain. */
export const domainKey = (d: string) => (d.startsWith('www.') && domainAlias(d) ? d.slice(4) : d);

export const siteDomainsModule: Module = {
  name: 'site-domains',
  register(app) {
    const { db, router } = app;
    const hasTable = (t: string) => !!db.get(`SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?`, t);

    /** Every host the given sub-accounts use. */
    const ownedBy = (lids: string[]): Owned[] => {
      if (!lids.length) return [];
      const q = lids.map(() => '?').join(',');
      const out: Owned[] = [];
      for (const f of db.all<{ id: string; domain: string; location_id: string; name: string }>(`SELECT id, domain, location_id, name FROM funnels WHERE location_id IN (${q}) AND COALESCE(domain, '') != '' ORDER BY created_at`, ...lids))
        out.push({ domain: f.domain, kind: 'funnel', location_id: f.location_id, ref: f.id, name: f.name });
      for (const l of db.all<{ id: string; name: string; d: string }>(`SELECT id, name, json_extract(settings, '$.branding.app_domain') AS d FROM locations WHERE id IN (${q}) AND COALESCE(json_extract(settings, '$.branding.app_domain'), '') != ''`, ...lids))
        out.push({ domain: l.d, kind: 'login', location_id: l.id, ref: l.id, name: l.name });
      if (hasTable('helpdesk_settings'))
        for (const h of db.all<{ location_id: string; d: string }>(`SELECT location_id, json_extract(data, '$.help_center.domain') AS d FROM helpdesk_settings WHERE location_id IN (${q}) AND COALESCE(json_extract(data, '$.help_center.domain'), '') != ''`, ...lids))
          out.push({ domain: h.d, kind: 'help', location_id: h.location_id, ref: h.location_id, name: '' });
      return out;
    };

    /** The account a sub-account's domains count against: the tenant (all its sub-accounts) in cloud mode, nothing otherwise. */
    const accountOf = (locationId: string) => {
      if (!cloudEnabled(app)) return undefined;
      const t = tenantOfLocation(app, locationId);
      if (!t) return undefined;
      const agency = tenantPlanKey(app, t) === 'agency';
      const lids = db.all<{ location_id: string }>('SELECT location_id FROM cloud_locations WHERE tenant_id = ?', t.id).map((r) => r.location_id);
      return { tenant: t, agency, limit: agency ? domainLimits().agency : domainLimits().single, lids };
    };

    const usage = (locationId: string) => {
      const acc = accountOf(locationId);
      if (!acc) return { limited: false as const, used: new Set(ownedBy([locationId]).map((o) => domainKey(o.domain))).size, limit: null, agency: null };
      return { limited: true as const, used: new Set(ownedBy(acc.lids).map((o) => domainKey(o.domain))).size, limit: acc.limit, agency: acc.agency };
    };

    app.services.domainQuotaCheck = (locationId: string, domain: string, except: { funnel?: string; helpCenter?: string; login?: string } = {}) => {
      if (!domain || !locationId) return;
      const acc = accountOf(locationId);
      if (!acc) return;
      const keys = new Set(
        ownedBy(acc.lids)
          .filter((o) => !(except.funnel && o.kind === 'funnel' && o.ref === except.funnel) && !(except.helpCenter && o.kind === 'help' && o.ref === except.helpCenter) && !(except.login && o.kind === 'login' && o.ref === except.login))
          .map((o) => domainKey(o.domain)),
      );
      if (keys.has(domainKey(domain))) return;
      if (keys.size < acc.limit) return;
      if (acc.agency) throw new HttpError(409, `Dein Agentur-Konto hat schon ${acc.limit} Domains verbunden – das ist das Maximum. Erst eine andere Domain entfernen.`);
      throw new HttpError(409, `Dein Konto hat schon ${acc.limit} Domains verbunden – das ist das Maximum für Einzel-Konten. Erst eine andere Domain entfernen.`);
    };

    // --- HTTPS probe (no domain agent) -----------------------------------------------------------------------------------
    const PROBE_EVERY_MS = 10 * 60_000;
    const probe = async (domain: string): Promise<{ ok: boolean; message: string }> => {
      const fn = app.services.httpsProbe as ((d: string) => Promise<{ ok: boolean; message: string }>) | undefined;
      if (fn) return fn(domain);
      try {
        const r = await fetch(`https://${domain}/`, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) });
        return { ok: true, message: `HTTPS antwortet (${r.status})` };
      } catch (e) {
        const cause = (e as { cause?: { code?: string } }).cause?.code ?? '';
        return { ok: false, message: cause === 'ENOTFOUND' ? 'DNS zeigt noch nicht auf den Server' : 'HTTPS noch nicht erreichbar – DNS-Einträge prüfen' };
      }
    };
    let lastProbe = 0;
    let probing = false;
    app.onTick(async () => {
      if (process.env.PGHL_AGENT_TOKEN || process.env.PGHL_HTTPS_PROBE === '0' || probing || Date.now() - lastProbe < PROBE_EVERY_MS) return;
      lastProbe = Date.now();
      probing = true;
      try {
        const own = appHost();
        const wanted = ((app.services.wantedDomains?.() ?? []) as { domain: string }[]).map((d) => d.domain).filter((d) => d && d !== own);
        let n = 0;
        for (const d of [...new Set(wanted)]) {
          const cur = db.get<{ status: string }>('SELECT status FROM domains WHERE domain = ?', d);
          if (cur?.status === 'active') continue;
          if (++n > 30) break;
          const r = await probe(d);
          db.run(
            `INSERT INTO domains (domain, status, message, checked_at, updated_at) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(domain) DO UPDATE SET status = excluded.status, message = excluded.message, checked_at = excluded.checked_at, updated_at = excluded.updated_at`,
            d, r.ok ? 'active' : 'pending_dns', r.message, now(), now(),
          );
        }
      } finally {
        probing = false;
      }
    });

    const serverIp = () => String(process.env.PGHL_SERVER_IP ?? '').split(',')[0].trim();
    const appHost = () => new URL(app.config.baseUrl).hostname;

    router.get('/api/site-domains', 'location', (ctx: Ctx) => {
      const lid = ctx.locationId;
      const acc = accountOf(lid);
      const u = usage(lid);
      const funnels = db.all<{ id: string; name: string; slug: string; domain: string | null }>('SELECT id, name, slug, domain FROM funnels WHERE location_id = ? ORDER BY created_at', lid);
      const rows = ownedBy([lid]).map((o) => {
        const check = acc ? db.get<{ verified_at: string | null; checked_at: string | null; error: string }>('SELECT verified_at, checked_at, error FROM site_domain_checks WHERE domain = ? AND location_id = ?', o.domain, lid) : undefined;
        const alias = domainAlias(o.domain);
        const apex = !!alias && !o.domain.startsWith('www.');
        return {
          domain: o.domain,
          kind: o.kind,
          ref: o.ref,
          name: o.name,
          alias: alias ?? null,
          apex,
          ownership: acc && o.kind === 'funnel' ? { verified: !!check?.verified_at, checked_at: check?.checked_at ?? null, record: { type: 'TXT', name: verifyRecordName(o.domain), value: verifyToken(app.config.secret, lid, o.domain) } } : null,
          status: app.services.domainStatus?.(o.domain) ?? null,
        };
      });
      return {
        server_ip: serverIp(),
        cname_target: appHost(),
        https_agent: !!process.env.PGHL_AGENT_TOKEN,
        limit: u.limit,
        used: u.used,
        agency: u.agency,
        domains: rows,
        funnels: funnels.map((f) => ({ id: f.id, name: f.name, slug: f.slug, domain: f.domain ?? '' })),
      };
    });
  },
};
