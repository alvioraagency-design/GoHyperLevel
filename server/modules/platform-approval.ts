import type { App, Module } from '../core/app.js';
import { HttpError, html, redirect, str, type Ctx, type RawResult } from '../core/http.js';
import { trimHits } from '../core/limits.js';
import { hashPasswordAsync, id, normalizeEmail, now, verifyPasswordAsync } from '../core/util.js';
import { cloudApproval, cloudEnabled, tenantById, logCloudEvent } from './cloud.js';
import { formToken, formTokenOk } from './cloud-pages.js';
import { getBranding } from './agency.js';
import { COUNTRIES, homePage, messagePage, requestPage, type PlatformBrand, type RequestFormData } from '../services/platform-pages-ar.js';

/**
 * Approval mode of the cloud (PGHL_CLOUD_APPROVAL=1 with PGHL_CLOUD_MODE=1): the platform owner runs the instance like the company
 * behind it, above every agency. The public site is Arabic and right to left:
 *
 *  - `/` – the platform's home page (only on the instance's own host; any other host, e.g. a white-label login domain, goes to /app),
 *  - `/start` – the request form: an agency account (Agentur plan: client sub-accounts, white-label) or a single-business account,
 *  - every request waits in `platform_requests` until an admin approves it (Agentur → Cloud → طلبات الحسابات); approving creates the
 *    tenant through the cloud provisioning (modules/cloud-signup.ts) as a free account without a trial, rejecting closes it,
 *  - signing in before the approval says the request is still being reviewed.
 *
 * No e-mail is needed: sending may still be in log mode, so the admins get a push notification and the list in the console. Without
 * e-mail the address is not proven – the admin checks each request (name, company, phone) before approving.
 */

interface Req {
  id: string;
  kind: 'agency' | 'business';
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  password_hash: string;
  status: 'pending' | 'approved' | 'rejected';
  plan_key: string;
  reason: string;
  tenant_id: string | null;
  ip: string;
  created_at: string;
  decided_at: string | null;
  decided_by: string | null;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const PLAN_OF: Record<Req['kind'], 'agency' | 'solo' | 'team'> = { agency: 'agency', business: 'team' };

const AR_STAGES = ['عميل جديد', 'تم التواصل', 'موعد محجوز', 'عرض سعر', 'اتقفلت'];
const AR_TEMPLATES: [string, string, string][] = [
  ['ترحيب', 'أهلاً بيك في {{company}}', 'أهلاً {{first_name}}،\n\nمبسوطين إنك معانا. لو عندك أي سؤال ابعتلنا في أي وقت.\n\nتحياتنا'],
  ['تأكيد الموعد', 'تأكيد موعدك مع {{company}}', 'أهلاً {{first_name}}،\n\nموعدك اتأكد. مستنيينك!\n\nتحياتنا'],
  ['متابعة', 'سؤال سريع', 'أهلاً {{first_name}}،\n\nحبيت أطمن لو عندك أي استفسار عن عرضنا.\n\nتحياتنا'],
];

export const platformApprovalModule: Module = {
  name: 'platform-approval',
  migrations: [
    [
      '001-requests',
      `CREATE TABLE platform_requests (
        id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL, email TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', password_hash TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending', plan_key TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT '', tenant_id TEXT,
        ip TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, decided_at TEXT, decided_by TEXT
      );
      CREATE INDEX platform_requests_email ON platform_requests(email);
      CREATE INDEX platform_requests_status ON platform_requests(status, created_at);`,
    ],
  ],
  register(app) {
    if (!cloudEnabled(app)) return;
    const { db, router } = app;
    const on = () => cloudApproval(app);
    // A client sub-account an agency creates starts in Arabic too (modules/cloud-account.ts calls this).
    app.services.platformArabicStart = (locationId: string) => (on() ? arabicStart(app, locationId) : undefined);

    // The console asks whether the mode is on (the tab only shows then).
    router.get('/api/platform/requests', 'admin', (ctx) => {
      if (!on()) return { enabled: false, items: [], pending: 0 };
      const status = ctx.query.get('status');
      const where = status === 'pending' || status === 'approved' || status === 'rejected' ? 'WHERE status = ?' : '';
      const items = db.all(
        `SELECT id, kind, name, company, email, phone, country, status, plan_key, reason, tenant_id, created_at, decided_at FROM platform_requests ${where} ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 300`,
        ...(where ? [status] : []),
      );
      const pending = Number(db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM platform_requests WHERE status = 'pending'`)?.n ?? 0);
      return { enabled: true, items, pending };
    });

    if (!on()) return;

    const brand = (): PlatformBrand => {
      const b = getBranding(app);
      return { name: b.name || 'abnoub', logo: b.logo_url, logoDark: b.logo_dark_url || '', color: b.color };
    };
    const hosts = () => {
      const h = new URL(app.baseUrl()).hostname.toLowerCase();
      return new Set([h, h.startsWith('www.') ? h.slice(4) : `www.${h}`, 'localhost', '127.0.0.1']);
    };
    const ownHost = (ctx: Ctx) => hosts().has(String(ctx.req.headers.host ?? '').split(':')[0].toLowerCase());
    const CSP = "default-src 'none'; img-src 'self' data: https:; style-src 'unsafe-inline'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
    const page = (body: string, status = 200, cache = 'no-store'): RawResult => {
      const r = html(body, status);
      r.headers['content-security-policy'] = CSP;
      r.headers['cache-control'] = cache;
      r.headers['x-frame-options'] = 'DENY';
      r.headers['content-language'] = 'ar';
      return r;
    };

    // --- public pages -----------------------------------------------------------------------------------------------------
    for (const method of ['GET', 'HEAD']) {
      router.add(method, '/', 'public', (ctx) => (ownHost(ctx) ? page(homePage({ brand: brand(), canonical: `${app.baseUrl()}/` }), 200, 'public, max-age=300') : redirect('/app')));
      router.add(method, '/login', 'public', () => redirect('/app'));
      router.add(method, '/register', 'public', (ctx) => redirect(`/start${ctx.query.get('type') ? `?type=${encodeURIComponent(ctx.query.get('type')!)}` : ''}`));
    }

    const typeOf = (v: unknown): Req['kind'] => (v === 'agency' ? 'agency' : 'business');
    const form = (d: Partial<RequestFormData>, status = 200) =>
      page(requestPage(brand(), { type: d.type ?? 'agency', name: d.name ?? '', company: d.company ?? '', email: d.email ?? '', phone: d.phone ?? '', country: d.country ?? 'EG', token: formToken(app), error: d.error }), status);
    const done = () => page(messagePage(brand(), { title: 'وصلنا طلبك', text: 'فريقنا هيراجع الطلب ويفعّل حسابك، وهنتواصل معاك على رقمك. بعد التفعيل ادخل بالإيميل وكلمة السر اللي اخترتهم.', action: ['/', 'ارجع للرئيسية'] }));

    const hits = new Map<string, number[]>();
    const throttled = (key: string, max: number) => {
      const t = Date.now();
      const list = (hits.get(key) ?? []).filter((x) => t - x < 3600_000);
      list.push(t);
      hits.set(key, list);
      trimHits(hits, 20_000, 3600_000);
      return list.length > max;
    };

    async function submit(ctx: Ctx): Promise<RawResult> {
      const b = ctx.body ?? {};
      const d: RequestFormData = {
        type: typeOf(b.type),
        name: String(b.name ?? '').trim().slice(0, 120),
        company: String(b.company ?? '').trim().slice(0, 120),
        email: normalizeEmail(String(b.email ?? '').trim().slice(0, 200)),
        phone: String(b.phone ?? '').replace(/[^\d+\s-]/g, '').trim().slice(0, 30),
        country: COUNTRIES.some(([c]) => c === b.country) ? String(b.country) : 'OT',
        token: '',
      };
      // Bots: a filled honeypot or a form sent faster than a person can type gets the normal answer and nothing is stored.
      if (String(b.website ?? '').trim() || !formTokenOk(app, String(b.t ?? ''))) return done();
      if (throttled(`ip:${ctx.ip}`, 8)) return form({ ...d, error: 'طلبات كتير من نفس الجهاز. جرّب تاني بعد ساعة.' }, 429);
      const pw = String(b.password ?? '');
      const err =
        !d.name ? 'اكتب اسمك.' : !d.company ? 'اكتب اسم الوكالة أو النشاط.' : !EMAIL.test(d.email) ? 'البريد الإلكتروني مش مكتوب صح.' : d.phone.replace(/\D/g, '').length < 8 ? 'اكتب رقم موبايل صحيح.' : pw.length < 8 ? 'كلمة السر لازم تكون ٨ حروف أو أرقام على الأقل.' : pw.length > 200 ? 'كلمة السر طويلة جدًا.' : pw !== String(b.password2 ?? '') ? 'كلمتين السر مش زي بعض.' : '';
      if (err) return form({ ...d, error: err }, 400);
      if (throttled(`mail:${d.email}`, 3)) return done();
      // One open request per address, and none for an address that has an account: the answer is the same, so nobody learns which.
      const exists = db.get('SELECT 1 AS x FROM users WHERE email = ?', d.email) || db.get(`SELECT 1 AS x FROM platform_requests WHERE email = ? AND status = 'pending'`, d.email);
      if (exists) return done();
      const r = { id: id(), kind: d.type, name: d.name, company: d.company, email: d.email, phone: d.phone, country: d.country, password_hash: await hashPasswordAsync(pw), status: 'pending', plan_key: PLAN_OF[d.type], reason: '', ip: ctx.ip, created_at: now() };
      db.insert('platform_requests', r);
      app.services.audit?.({ ctx, action: 'platform.request', summary: `${d.type === 'agency' ? 'وكالة' : 'حساب فردي'}: ${d.company}`, entityId: r.id, actor: 'طلب حساب' });
      notify(d.type, d.company);
      return done();
    }

    function notify(kind: Req['kind'], company: string) {
      const ids = db.all<{ id: string }>(`SELECT id FROM users WHERE role = 'admin'`).map((x) => x.id);
      if (!ids.length || !app.services.pushNotify) return;
      void Promise.resolve(
        app.services.pushNotify({ userIds: ids, kind: 'platform_request', title: 'طلب حساب جديد مستني موافقتك', body: `${kind === 'agency' ? 'وكالة' : 'حساب فردي'}: ${company}`, url: '/app/agency/cloud?tab=requests', tag: 'platform-request' }),
      ).catch(() => undefined);
    }

    // The cloud's own signup and pricing pages, and the SaaS self-signup, become the request form.
    router.wrappers.push((route, next) => {
      const k = `${route.method} ${route.pattern}`;
      if (k === 'GET /start' || k === 'HEAD /start') return (ctx) => form({ type: ctx.query.get('type') === 'business' ? 'business' : 'agency' });
      if (k === 'POST /start') return submit;
      if (k === 'GET /cloud' || k === 'GET /signup' || k === 'HEAD /cloud' || k === 'HEAD /signup') return () => redirect('/start', 302);
      if (k === 'POST /signup' || k.startsWith('GET /start/') || k.startsWith('POST /start/')) return () => redirect('/start', 303);
      // Signing in before the approval: say so instead of "wrong password" (only with the right password, so it reveals nothing).
      if (k === 'POST /api/auth/login')
        return async (ctx) => {
          try {
            return await next(ctx);
          } catch (e) {
            if (!(e instanceof HttpError) || e.status !== 401) throw e;
            const email = normalizeEmail(String(ctx.body?.email ?? '').trim().slice(0, 320));
            const r = db.get<Req>(`SELECT * FROM platform_requests WHERE email = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1`, email);
            if (r && (await verifyPasswordAsync(String(ctx.body?.password ?? '').slice(0, 1024), r.password_hash))) throw new HttpError(403, 'طلب حسابك لسه تحت المراجعة. هنفعّله أول ما نوافق عليه ونبلغك.');
            throw e;
          }
        };
      return next;
    });

    // --- the owner's decision ------------------------------------------------------------------------------------------------
    const need = (rid: string) => {
      const r = db.get<Req>('SELECT * FROM platform_requests WHERE id = ?', rid);
      if (!r) throw new HttpError(404, 'الطلب مش موجود');
      if (r.status !== 'pending') throw new HttpError(409, 'الطلب ده اتاخد فيه قرار قبل كده');
      return r;
    };

    router.post('/api/platform/requests/:id/approve', 'admin', (ctx) => {
      const r = need(ctx.params.id);
      const plan = ['agency', 'team', 'solo'].includes(ctx.body?.plan) ? (ctx.body.plan as string) : r.plan_key || PLAN_OF[r.kind];
      if (!app.services.cloudProvision) throw new HttpError(503, 'تفعيل الحسابات مش متاح دلوقتي');
      if (db.get('SELECT 1 AS x FROM users WHERE email = ?', r.email)) throw new HttpError(409, 'فيه حساب بنفس الإيميل ده بالفعل');
      const tz = COUNTRIES.find(([c]) => c === r.country)?.[2] ?? 'Africa/Cairo';
      const out = app.services.cloudProvision(
        { id: r.id, plan_key: plan, interval: 'month', company: r.company, name: r.name, email: r.email, password_hash: r.password_hash, google_sub: '', coupon: '', legal: '{}', verified_at: now(), ip: r.ip, lang: 'ar' },
        { comp: true, timezone: tz },
      ) as { tid: string; loc: { id: string }; userId: string };
      db.tx(() => {
        arabicStart(app, out.loc.id, r);
        db.run('UPDATE users SET lang = ? WHERE id = ?', 'ar', out.userId);
        db.run(`UPDATE platform_requests SET status = 'approved', plan_key = ?, tenant_id = ?, password_hash = '', decided_at = ?, decided_by = ? WHERE id = ?`, plan, out.tid, now(), ctx.user?.id ?? null, r.id);
      });
      logCloudEvent(app, out.tid, 'approved', `${r.kind === 'agency' ? 'وكالة' : 'حساب فردي'} · ${r.phone}`);
      app.services.audit?.({ ctx, action: 'platform.approve', summary: `تمت الموافقة: ${r.company}`, entityId: out.tid, locationId: out.loc.id });
      return { ok: true, tenant: tenantById(app, out.tid) };
    });

    router.post('/api/platform/requests/:id/reject', 'admin', (ctx) => {
      const r = need(ctx.params.id);
      const reason = str(ctx.body?.reason, 'السبب', { max: 300 });
      db.run(`UPDATE platform_requests SET status = 'rejected', reason = ?, password_hash = '', decided_at = ?, decided_by = ? WHERE id = ?`, reason, now(), ctx.user?.id ?? null, r.id);
      app.services.audit?.({ ctx, action: 'platform.reject', summary: `اترفض: ${r.company}`, entityId: r.id });
      return { ok: true };
    });

    router.delete('/api/platform/requests/:id', 'admin', (ctx) => {
      const r = db.get<Req>('SELECT * FROM platform_requests WHERE id = ?', ctx.params.id);
      if (!r) throw new HttpError(404, 'الطلب مش موجود');
      if (r.status === 'pending') throw new HttpError(409, 'وافق على الطلب أو ارفضه الأول');
      db.run('DELETE FROM platform_requests WHERE id = ?', r.id);
      return { ok: true };
    });

    // Rejected requests go after 30 days (data protection); approved ones keep no password and stay as the record.
    let last = 0;
    app.onTick(() => {
      if (Date.now() - last < 3600_000) return;
      last = Date.now();
      db.run(`DELETE FROM platform_requests WHERE status = 'rejected' AND decided_at < ?`, new Date(Date.now() - 30 * 864e5).toISOString());
    });
  },
};

/** A new account starts in Arabic: the default pipeline and the starter e-mail templates (no snapshot was applied). */
function arabicStart(app: App, locationId: string, r?: Pick<Req, 'phone'>) {
  const { db } = app;
  const pipe = db.get<{ id: string; stages: string }>('SELECT id, stages FROM pipelines WHERE location_id = ? AND name = ? LIMIT 1', locationId, 'Vertrieb');
  if (pipe) {
    try {
      const stages = (JSON.parse(pipe.stages) as { id: string; name: string }[]).map((s, i) => ({ ...s, name: AR_STAGES[i] ?? s.name }));
      db.run('UPDATE pipelines SET name = ?, stages = ? WHERE id = ?', 'المبيعات', JSON.stringify(stages), pipe.id);
    } catch {
      /* keep the pipeline as it is */
    }
  }
  const german = ['Willkommen', 'Terminbestätigung', 'Nachfassen'];
  const rows = db.all<{ id: string; name: string }>(`SELECT id, name FROM templates WHERE location_id = ? AND name IN (${german.map(() => '?').join(',')})`, locationId, ...german);
  for (const t of rows) {
    const ar = AR_TEMPLATES[german.indexOf(t.name)];
    db.run('UPDATE templates SET name = ?, subject = ?, body = ?, updated_at = ? WHERE id = ?', ar[0], ar[1], ar[2], now(), t.id);
  }
  if (r?.phone) {
    try {
      db.run('UPDATE locations SET phone = ? WHERE id = ? AND (phone IS NULL OR phone = ?)', r.phone, locationId, '');
    } catch {
      /* no phone column */
    }
  }
}
