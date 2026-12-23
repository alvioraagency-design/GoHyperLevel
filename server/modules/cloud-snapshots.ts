import type { App, Module } from '../core/app.js';
import { HttpError, bad, notFound, str, text, type Ctx } from '../core/http.js';
import { id, now, slugify } from '../core/util.js';
import { TEMPLATES, templateMeta } from '../services/site-templates.js';
import { callRoute } from '../services/route-call.js';
import { SNAPSHOT_MODES, applySnapshot, exportSnapshot, snapshotSummary, validateSnapshot, type SnapshotMode } from '../services/snapshots.js';
import { withoutKnowledge } from './knowledge-snapshot.js';
import { cloudEnabled, logCloudEvent, requireTenant, tenantLocationIds, tenantSub, type Tenant } from './cloud.js';

/**
 * Snapshots for the platform's customers (an Agentur or a single business), like GHL's: save a sub-account's setup (funnels with
 * their pages, forms, calendars, workflows, pipelines, e-mail/SMS templates, products, custom fields, tags, courses…) and load it
 * into another sub-account of the same customer – a new client in one click. Contacts, conversations, deals and other customer
 * data are never part of a snapshot (services/snapshots.ts), and neither is the knowledge (agents, notes, wiki).
 *
 * Next to the customer's own snapshots come the platform's ready ones:
 * - snapshots the platform owner shares (owner's Agentur → Snapshots → "share with customers", table platform_snapshot_shares);
 * - the Arabic funnel templates (site templates with lang 'ar'): a whole funnel with its forms and follow-up workflows (drafts).
 *
 * Everything is scoped to the signed-in customer's tenant: snapshots of one customer are invisible to every other, a sub-account
 * id from the request is only accepted when it belongs to the tenant, and only the account owner saves, loads or deletes.
 */

const MAX_PER_TENANT = 50;
const MAX_BYTES = 8 * 1024 * 1024;

const arTemplates = () => TEMPLATES.filter((t) => t.lang === 'ar');

export const cloudSnapshotsModule: Module = {
  name: 'cloud-snapshots',
  migrations: [
    [
      '001-init',
      `
      CREATE TABLE tenant_snapshots (
        id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
        source_location_id TEXT, data TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX tenant_snapshots_tenant ON tenant_snapshots(tenant_id, created_at);
      CREATE TABLE platform_snapshot_shares (snapshot_id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
      `,
    ],
  ],
  register(app: App) {
    const { db, router } = app;

    // --- the platform owner shares own snapshots with every customer ---------------------------------------------------
    router.get('/api/snapshots/shared', 'admin', () => db.all('SELECT snapshot_id FROM platform_snapshot_shares').map((r) => r.snapshot_id));
    router.put('/api/snapshots/:id/share', 'admin', (ctx) => {
      if (!db.get('SELECT id FROM snapshots WHERE id = ?', ctx.params.id)) throw notFound();
      if (ctx.body?.shared) db.run('INSERT OR IGNORE INTO platform_snapshot_shares (snapshot_id, created_at) VALUES (?, ?)', ctx.params.id, now());
      else db.run('DELETE FROM platform_snapshot_shares WHERE snapshot_id = ?', ctx.params.id);
      return { shared: !!ctx.body?.shared };
    });

    if (!cloudEnabled(app)) return;

    const readOnly = (t: Tenant) => {
      const st = tenantSub(app, t)?.status;
      if (st === 'paused' || st === 'canceled') throw new HttpError(403, 'Das Konto ist schreibgeschützt – bitte zuerst die Zahlung erledigen oder ein Abo abschließen.');
    };
    const ownLocation = (t: Tenant, value: unknown) => {
      const lid = str(value, 'Sub-Account', { required: true });
      if (!tenantLocationIds(app, t.id).includes(lid)) throw notFound('Sub-Account nicht gefunden');
      return lid;
    };
    const summary = (data: string) => snapshotSummary(validateSnapshot(JSON.parse(data)));
    const mine = (t: Tenant, sid: string) => db.get('SELECT * FROM tenant_snapshots WHERE id = ? AND tenant_id = ?', sid, t.id);
    const shared = (sid: string) => db.get('SELECT s.* FROM snapshots s JOIN platform_snapshot_shares p ON p.snapshot_id = s.id WHERE s.id = ?', sid);
    const store = (t: Tenant, name: string, description: string, sourceLocationId: string | null, data: unknown) => {
      if ((db.get<{ n: number }>('SELECT COUNT(*) AS n FROM tenant_snapshots WHERE tenant_id = ?', t.id)?.n ?? 0) >= MAX_PER_TENANT) throw bad(`Bis ${MAX_PER_TENANT} Snapshots pro Konto – lösche zuerst einen alten.`);
      const json = JSON.stringify(data);
      if (json.length > MAX_BYTES) throw bad('Der Snapshot ist zu groß (über 8 MB).');
      const row = { id: id(), tenant_id: t.id, name, description, source_location_id: sourceLocationId, data: json, created_at: now() };
      db.insert('tenant_snapshots', row);
      return row;
    };
    const out = (s: any) => ({ id: s.id, name: s.name, description: s.description, source_location_id: s.source_location_id, created_at: s.created_at, summary: summary(s.data) });

    router.get('/api/cloud/snapshots', 'user', (ctx) => {
      const t = requireTenant(app, ctx, false);
      return {
        mine: db.all('SELECT * FROM tenant_snapshots WHERE tenant_id = ? ORDER BY created_at DESC', t.id).map(out),
        platform: db.all('SELECT s.* FROM snapshots s JOIN platform_snapshot_shares p ON p.snapshot_id = s.id ORDER BY s.name').map((s) => ({ id: s.id, name: s.name, description: s.description, summary: summary(s.data) })),
        templates: arTemplates().map((tpl) => {
          const m = templateMeta(tpl);
          return { id: `tpl:${tpl.id}`, name: tpl.name, description: tpl.description, category: tpl.category, color: m.color, pages: m.pages.length, forms: Object.keys(tpl.forms ?? {}).length || (tpl.needs.includes('form') ? 1 : 0), workflows: tpl.workflows?.length ?? 0 };
        }),
        max: MAX_PER_TENANT,
      };
    });

    /** Save a sub-account of this customer as a snapshot (never with contacts, never with the knowledge). */
    router.post('/api/cloud/snapshots', 'user', (ctx) => {
      const t = requireTenant(app, ctx);
      readOnly(t);
      const lid = ownLocation(t, ctx.body?.location_id);
      const loc = app.location(lid)!;
      const name = str(ctx.body?.name, 'Name', { max: 120 }) || `${loc.name} (${new Date().toISOString().slice(0, 10)})`;
      const row = store(t, name, str(ctx.body?.description, 'Beschreibung', { max: 2000 }), lid, withoutKnowledge(exportSnapshot(app, lid)));
      logCloudEvent(app, t.id, 'snapshot_created', name);
      app.services.audit?.({ ctx, action: 'cloud.snapshot.create', summary: name, locationId: lid });
      return out(row);
    });

    router.post('/api/cloud/snapshots/import', 'user', (ctx) => {
      const t = requireTenant(app, ctx);
      readOnly(t);
      let data;
      try {
        data = validateSnapshot(typeof ctx.body?.data === 'string' ? JSON.parse(ctx.body.data) : ctx.body?.data);
      } catch (e) {
        throw bad((e as Error).message);
      }
      // A file from elsewhere loads like any other snapshot, but without the knowledge parts.
      const row = store(t, str(ctx.body?.name, 'Name', { max: 120 }) || 'Snapshot', str(ctx.body?.description, 'Beschreibung', { max: 2000 }), null, withoutKnowledge(data));
      logCloudEvent(app, t.id, 'snapshot_imported', row.name);
      return out(row);
    });

    router.patch('/api/cloud/snapshots/:id', 'user', (ctx) => {
      const t = requireTenant(app, ctx);
      const s = mine(t, ctx.params.id);
      if (!s) throw notFound('Snapshot nicht gefunden');
      const name = str(ctx.body?.name, 'Name', { max: 120 }) || s.name;
      const description = ctx.body?.description === undefined ? s.description : str(ctx.body.description, 'Beschreibung', { max: 2000 });
      db.run('UPDATE tenant_snapshots SET name = ?, description = ? WHERE id = ?', name, description, s.id);
      return out({ ...s, name, description });
    });

    router.get('/api/cloud/snapshots/:id/download', 'user', (ctx) => {
      const t = requireTenant(app, ctx);
      const s = mine(t, ctx.params.id);
      if (!s) throw notFound('Snapshot nicht gefunden');
      const r = text(JSON.stringify({ name: s.name, ...JSON.parse(s.data) }, null, 2), 'application/json; charset=utf-8');
      r.headers['content-disposition'] = `attachment; filename="snapshot-${slugify(s.name) || 'export'}.json"`;
      return r;
    });

    router.delete('/api/cloud/snapshots/:id', 'user', (ctx) => {
      const t = requireTenant(app, ctx);
      const s = mine(t, ctx.params.id);
      if (!s) throw notFound('Snapshot nicht gefunden');
      db.run('DELETE FROM tenant_snapshots WHERE id = ?', s.id);
      logCloudEvent(app, t.id, 'snapshot_deleted', s.name);
      return { ok: true };
    });

    /**
     * Load a snapshot into a sub-account of this customer: one of the customer's own, one the platform shares, or an Arabic
     * template (`tpl:<id>`). mode: add (copies next to what is there), skip (what exists stays) or overwrite (same-named items
     * take the snapshot's content). Workflows arrive as drafts unless activate_workflows is set.
     */
    router.post('/api/cloud/snapshots/:id/apply', 'user', async (ctx: Ctx) => {
      const t = requireTenant(app, ctx);
      readOnly(t);
      const lid = ownLocation(t, ctx.body?.location_id);
      const sid = ctx.params.id;
      if (sid.startsWith('tpl:')) {
        const tpl = arTemplates().find((x) => x.id === sid.slice(4));
        if (!tpl) throw notFound('Vorlage nicht gefunden');
        // The template route does the building with the owner's rights inside the target sub-account (same checks as a click there).
        const r = await callRoute(app, ctx, 'POST', `/api/site-templates/${encodeURIComponent(tpl.id)}/apply`, { name: str(ctx.body?.name, 'Name', { max: 120 }) || app.location(lid)!.name }, { locationId: lid });
        logCloudEvent(app, t.id, 'snapshot_applied', `${tpl.id} → ${lid}`);
        return { template: tpl.id, funnels: [{ id: r.id, slug: r.slug, name: r.name, url: r.url }], forms: r.wiring?.forms ?? [], workflows: (r.workflows ?? []).map((w: any) => w.id), calendars: [], notes: r.notes ?? [], mode: 'add', counts: { added: 1, skipped: 0, overwritten: 0 } };
      }
      const s = mine(t, sid) ?? shared(sid);
      if (!s) throw notFound('Snapshot nicht gefunden');
      const mode = String(ctx.body?.mode ?? 'add') as SnapshotMode;
      if (!SNAPSHOT_MODES.includes(mode)) throw bad('Unbekannter Modus');
      const data = validateSnapshot(JSON.parse(s.data));
      const r = applySnapshot(app, lid, withoutKnowledge(data), { activateWorkflows: !!ctx.body?.activate_workflows, mode });
      logCloudEvent(app, t.id, 'snapshot_applied', `${s.name} → ${lid} (${mode})`);
      app.services.audit?.({ ctx, action: 'cloud.snapshot.apply', summary: `${s.name} (${mode})`, locationId: lid });
      return r;
    });
  },
};
