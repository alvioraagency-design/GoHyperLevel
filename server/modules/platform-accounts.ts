import type { Module } from '../core/app.js';
import type { Param } from '../core/db.js';
import { notFound } from '../core/http.js';
import { cloudEnabled, phaseOf, tenantById, tenantLocationIds, tenantPlanKey, tenantSub, type Tenant } from './cloud.js';
import { monthKey } from '../services/saas.js';

/**
 * The platform owner's account monitor (sidebar → الحسابات, /app/accounts): every agency and single-business account of the cloud,
 * each with its sub-accounts, what it uses (contacts, funnels and pages, domains, forms, workflows, messages sent, storage, users),
 * when it was last active, and its abuse flags. Read only – the actions (pause sending, take sites offline, suspend, lift, delete)
 * go through the existing operator routes in modules/cloud-abuse.ts and modules/cloud-console.ts, so every step is logged in the
 * customer's history and reversible except the delete (which needs the account name typed in).
 */

interface Flags {
  sending_paused_at: string | null;
  sending_reason: string;
  sites_offline_at: string | null;
  sites_reason: string;
  suspended_at: string | null;
  suspend_reason: string;
}

export const platformAccountsModule: Module = {
  name: 'platform-accounts',
  register(app) {
    if (!cloudEnabled(app)) return;
    const { db, router } = app;
    const tables = new Set<string>();
    const has = (t: string) => {
      if (tables.has(t)) return true;
      const ok = !!db.get(`SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?`, t);
      if (ok) tables.add(t);
      return ok;
    };
    const num = (table: string, sql: string, ...args: Param[]): number => {
      if (!has(table)) return 0;
      try {
        return Number(db.get<{ n: number }>(sql, ...args)?.n ?? 0);
      } catch {
        return 0;
      }
    };
    const since = (days: number) => new Date(Date.now() - days * 864e5).toISOString();

    /** What one sub-account uses. */
    const usageOf = (lid: string) => {
      const d30 = since(30);
      const month = monthKey();
      const metered = (m: string) => num('saas_usage', 'SELECT COALESCE(SUM(count), 0) AS n FROM saas_usage WHERE location_id = ? AND month = ? AND metric = ?', lid, month, m);
      const loc = db.get<{ d: string | null }>(`SELECT json_extract(settings, '$.branding.app_domain') AS d FROM locations WHERE id = ?`, lid);
      return {
        contacts: num('contacts', 'SELECT COUNT(*) AS n FROM contacts WHERE location_id = ?', lid),
        contacts_30d: num('contacts', 'SELECT COUNT(*) AS n FROM contacts WHERE location_id = ? AND created_at >= ?', lid, d30),
        funnels: num('funnels', 'SELECT COUNT(*) AS n FROM funnels WHERE location_id = ?', lid),
        pages: num('funnel_pages', 'SELECT COUNT(*) AS n FROM funnel_pages WHERE location_id = ?', lid),
        domains: num('funnels', `SELECT COUNT(*) AS n FROM funnels WHERE location_id = ? AND COALESCE(domain, '') != ''`, lid) + (loc?.d ? 1 : 0),
        page_views_30d: num('site_hits', 'SELECT COALESCE(SUM(views), 0) AS n FROM site_hits WHERE location_id = ? AND day >= ?', lid, d30.slice(0, 10)),
        forms: num('forms', 'SELECT COUNT(*) AS n FROM forms WHERE location_id = ?', lid),
        submissions_30d: num('form_submissions', 'SELECT COUNT(*) AS n FROM form_submissions WHERE location_id = ? AND created_at >= ?', lid, d30),
        workflows: num('workflows', 'SELECT COUNT(*) AS n FROM workflows WHERE location_id = ?', lid),
        workflows_active: num('workflows', `SELECT COUNT(*) AS n FROM workflows WHERE location_id = ? AND status = 'active'`, lid),
        workflow_runs_30d: num('workflow_runs', 'SELECT COUNT(*) AS n FROM workflow_runs WHERE location_id = ? AND created_at >= ?', lid, d30),
        emails_month: metered('emails'),
        sms_month: metered('sms'),
        ai_month: metered('ai'),
        messages_out_30d: num('messages', `SELECT COUNT(*) AS n FROM messages WHERE location_id = ? AND direction = 'out' AND created_at >= ?`, lid, d30),
        campaigns: num('campaigns', 'SELECT COUNT(*) AS n FROM campaigns WHERE location_id = ?', lid),
        appointments_30d: num('appointments', 'SELECT COUNT(*) AS n FROM appointments WHERE location_id = ? AND created_at >= ?', lid, d30),
        storage_bytes: num('uploads', 'SELECT COALESCE(SUM(size), 0) AS n FROM uploads WHERE location_id = ?', lid) + num('form_files', 'SELECT COALESCE(SUM(size), 0) AS n FROM form_files WHERE location_id = ?', lid),
        users: num('users', `SELECT COUNT(*) AS n FROM users WHERE role != 'admin' AND EXISTS (SELECT 1 FROM json_each(users.locations) WHERE value = ?)`, lid),
      };
    };
    type Usage = ReturnType<typeof usageOf>;
    const add = (a: Usage, b: Usage): Usage => Object.fromEntries(Object.keys(a).map((k) => [k, (a as any)[k] + (b as any)[k]])) as Usage;

    const lastActive = (lids: string[]): string | null => {
      if (!lids.length || !has('audit_log')) return null;
      const q = lids.map(() => '?').join(',');
      return db.get<{ at: string | null }>(`SELECT MAX(at) AS at FROM audit_log WHERE location_id IN (${q})`, ...lids)?.at ?? null;
    };
    const userIds = (lids: string[]): string[] => {
      if (!lids.length) return [];
      const q = lids.map(() => '?').join(',');
      return db.all<{ id: string }>(`SELECT DISTINCT u.id FROM users u, json_each(u.locations) j WHERE u.role != 'admin' AND j.value IN (${q})`, ...lids).map((r) => r.id);
    };
    const lastLogin = (uids: string[]): string | null => {
      if (!uids.length || !has('audit_log')) return null;
      const q = uids.map(() => '?').join(',');
      return db.get<{ at: string | null }>(`SELECT MAX(at) AS at FROM audit_log WHERE action = 'login' AND user_id IN (${q})`, ...uids)?.at ?? null;
    };
    const flagsOf = (tid: string): Flags | null => (has('cloud_abuse_flags') ? (db.get<Flags>('SELECT * FROM cloud_abuse_flags WHERE tenant_id = ?', tid) ?? null) : null);
    const stateOf = (f: Flags | null) => (f?.suspended_at ? 'suspended' : f?.sending_paused_at || f?.sites_offline_at ? 'limited' : 'ok');

    const accountOut = (t: Tenant) => {
      const lids = tenantLocationIds(app, t.id);
      const total = lids.map(usageOf).reduce((a, b) => add(a, b), usageOf('\u0000'));
      const sub = tenantSub(app, t);
      const flags = flagsOf(t.id);
      return {
        id: t.id,
        name: t.name,
        email: t.email,
        kind: tenantPlanKey(app, t) === 'agency' ? 'agency' : 'single',
        phase: phaseOf(t, sub),
        state: stateOf(flags),
        flags,
        sub_accounts: Math.max(0, lids.length - 1),
        usage: total,
        last_active_at: lastActive(lids),
        last_login_at: lastLogin(userIds(lids)),
        created_at: t.created_at,
      };
    };

    router.get('/api/platform/accounts', 'admin', (ctx) => {
      const q = (ctx.query.get('q') ?? '').trim().toLowerCase();
      const kind = ctx.query.get('kind') ?? '';
      const state = ctx.query.get('state') ?? '';
      let list = db.all<Tenant>('SELECT * FROM cloud_tenants WHERE deleted_at IS NULL ORDER BY created_at DESC').map(accountOut);
      const totals = {
        accounts: list.length,
        agencies: list.filter((a) => a.kind === 'agency').length,
        singles: list.filter((a) => a.kind === 'single').length,
        sub_accounts: list.reduce((s, a) => s + a.sub_accounts, 0),
        suspended: list.filter((a) => a.state === 'suspended').length,
        limited: list.filter((a) => a.state === 'limited').length,
        contacts: list.reduce((s, a) => s + a.usage.contacts, 0),
        storage_bytes: list.reduce((s, a) => s + a.usage.storage_bytes, 0),
      };
      if (q) list = list.filter((a) => `${a.name} ${a.email}`.toLowerCase().includes(q));
      if (kind === 'agency' || kind === 'single') list = list.filter((a) => a.kind === kind);
      if (state) list = list.filter((a) => a.state === state);
      return { totals, items: list };
    });

    router.get('/api/platform/accounts/:id', 'admin', (ctx) => {
      const t = tenantById(app, ctx.params.id);
      if (!t || t.deleted_at) throw notFound('Konto nicht gefunden');
      const lids = tenantLocationIds(app, t.id);
      const subs = lids.map((lid) => ({
        id: lid,
        name: app.location(lid)?.name ?? '',
        main: lid === t.location_id,
        created_at: db.get<{ created_at: string }>('SELECT created_at FROM cloud_locations WHERE location_id = ?', lid)?.created_at ?? null,
        last_active_at: lastActive([lid]),
        usage: usageOf(lid),
      }));
      const q = lids.map(() => '?').join(',');
      const uids = userIds(lids);
      const users = uids.length
        ? db.all<{ id: string; name: string; email: string; created_at: string }>(`SELECT id, name, email, created_at FROM users WHERE id IN (${uids.map(() => '?').join(',')}) ORDER BY created_at`, ...uids).map((u) => ({ ...u, owner: u.id === t.owner_user_id, last_login_at: lastLogin([u.id]) }))
        : [];
      const activity =
        lids.length && has('audit_log')
          ? db.all(`SELECT a.id, a.at, a.actor, a.action, a.summary, a.ip, a.location_id, l.name AS location_name FROM audit_log a LEFT JOIN locations l ON l.id = a.location_id WHERE a.location_id IN (${q}) ORDER BY a.at DESC LIMIT 60`, ...lids)
          : [];
      const domains = lids.length
        ? db.all(`SELECT f.domain, f.name, f.location_id, d.status FROM funnels f LEFT JOIN domains d ON d.domain = f.domain WHERE f.location_id IN (${q}) AND COALESCE(f.domain, '') != '' ORDER BY f.created_at`, ...lids)
        : [];
      const events = has('cloud_events') ? db.all('SELECT id, type, detail, at FROM cloud_events WHERE tenant_id = ? ORDER BY at DESC LIMIT 40', t.id) : [];
      return { ...accountOut(t), sub_list: subs, users, activity, domains, events };
    });
  },
};
