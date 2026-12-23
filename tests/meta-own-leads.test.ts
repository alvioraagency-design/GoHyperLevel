import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './helpers.js';
import { signBody } from '../server/services/meta.js';

/**
 * Lead Ads with the account's own Meta app: the page entered under Einstellungen → Kanäle (its own token and app secret) imports
 * the leads – on the account's own webhook and by polling – without the agency's Facebook Login. Saudi local numbers get +966.
 */

const APP_SECRET = 'f1e2d3c4b5a6f7e8d9c0b1a2f3e4d5c6'; // oss-check: allow (fake test secret)
const PAGE_TOKEN = 'EAAGownpagetoken' + 'z'.repeat(40);
const calls: { method: string; path: string; body: any }[] = [];
let subscribed: string[] = ['messages'];
const leads = new Map<string, any>();
const formLeads: any[] = [];

const fake = async (input: string, init: RequestInit = {}) => {
  const u = new URL(String(input));
  const method = init.method ?? 'GET';
  const raw = init.body ? String(init.body) : '';
  let body: any;
  try {
    body = raw ? JSON.parse(raw) : undefined;
  } catch {
    body = Object.fromEntries(new URLSearchParams(raw));
  }
  const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
  calls.push({ method, path, body });
  const json = (d: any, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
  const auth = String((init.headers as any)?.authorization ?? u.searchParams.get('access_token') ?? '');
  if (!auth.includes(PAGE_TOKEN)) return json({ error: { message: 'Invalid OAuth access token', code: 190 } }, 401);
  if (method === 'GET' && path === '3333') return json({ id: '3333', name: 'عيادة الشفاء' });
  if (method === 'GET' && path === '3333/subscribed_apps') return json({ data: [{ id: 'own-app', subscribed_fields: subscribed }] });
  if (method === 'POST' && path === '3333/subscribed_apps') {
    const f = String(body?.subscribed_fields ?? u.searchParams.get('subscribed_fields') ?? '');
    subscribed = f.split(',').filter(Boolean);
    return json({ success: true });
  }
  if (method === 'GET' && path === '3333/leadgen_forms') return json({ data: [{ id: '880001', name: 'كشف مجاني', status: 'ACTIVE' }] });
  if (method === 'GET' && path === '880001/leads') return json({ data: formLeads });
  if (method === 'GET' && leads.has(path)) return json(leads.get(path));
  return json({ error: { message: `unknown ${method} ${path}`, code: 100 } }, 400);
};

let t: Awaited<ReturnType<typeof startTestApp>>;
let loc = '';
beforeAll(async () => {
  t = await startTestApp({ baseUrl: 'https://crm.example.com' });
  t.app.services.metaFetch = fake;
  t.app.services.adsFetch = fake;
  await t.setup();
  loc = t.api.location;
  expect((await t.api.patch('/api/location', { timezone: 'Asia/Riyadh' })).status).toBe(200);
});
afterAll(async () => {
  await t.close();
});

const hook = (payload: unknown) => {
  const raw = JSON.stringify(payload);
  return t.api.raw(`/hooks/meta/${loc}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-hub-signature-256': signBody(raw, APP_SECRET) }, body: raw });
};
const lead = (id: string, phone: string, name: string) => ({ id, created_time: new Date().toISOString(), form_id: '880001', ad_id: '1', campaign_name: 'حملة الكشف', field_data: [{ name: 'full_name', values: [name] }, { name: 'phone_number', values: [phone] }] });

describe('lead forms with the account’s own Meta app', () => {
  let pageRow = '';
  it('needs a page entered under Kanäle first', async () => {
    const r = await t.api.post('/api/ads/leads/own-page', { page: 'nope' });
    expect(r.status).toBe(400);
    expect((await t.api.put('/api/settings/meta', { app_secret: APP_SECRET, page_id: '3333', page_token: PAGE_TOKEN })).status).toBe(200);
    pageRow = (await t.api.get('/api/settings/meta/pages')).data[0].id;
    expect(pageRow).toBeTruthy();
  });

  it('turns the lead import on for that page and subscribes it to leadgen with the account’s own token', async () => {
    const r = await t.api.post('/api/ads/leads/own-page', { page: pageRow, tags: ['ليد-فيسبوك'] });
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    expect(r.data).toMatchObject({ enabled: true, source: 'channels', page: { id: '3333' }, webhook_url: `https://crm.example.com/hooks/meta/${loc}`, tags: ['ليد-فيسبوك'] });
    expect(r.data.warning).toBeUndefined();
    expect(subscribed).toEqual(['messages', 'leadgen']);
    // nothing of the agency's ads connection is needed or shown as connected
    const conns = (await t.api.get('/api/ads/connections')).data.meta;
    expect(conns.connected).toBe(false);
  });

  it('imports a lead from the account’s own webhook, Saudi local number gets +966', async () => {
    leads.set('9100001', lead('9100001', '0501234567', 'محمد أحمد'));
    const r = await hook({ object: 'page', entry: [{ id: '3333', time: 1700000000, changes: [{ field: 'leadgen', value: { leadgen_id: '9100001', page_id: '3333', form_id: '880001', ad_id: '1' } }] }] });
    expect(r.status).toBe(200);
    const row = t.app.db.get<{ status: string; contact_id: string }>(`SELECT status, contact_id FROM ads_leads WHERE location_id = ? AND leadgen_id = '9100001'`, loc);
    expect(row?.status).toBe('imported');
    const c = (await t.api.get(`/api/contacts/${row!.contact_id}`)).data;
    expect(c.phone).toBe('+966501234567');
    expect(c.tags).toContain('ليد-فيسبوك');
  });

  it('picks up missed leads by polling', async () => {
    formLeads.push(lead('9100002', '0559876543', 'سارة علي'));
    const r = await t.api.post('/api/ads/leads/poll');
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    expect(r.data.imported).toBe(1);
    expect(t.app.db.get(`SELECT source FROM ads_leads WHERE leadgen_id = '9100002'`)).toEqual({ source: 'poll' });
  });

  it('a webhook signed with another secret is refused', async () => {
    const raw = JSON.stringify({ object: 'page', entry: [] });
    const r = await t.api.raw(`/hooks/meta/${loc}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-hub-signature-256': signBody(raw, 'another-secret-xxxxxxxxxxxxxxxx') }, body: raw });
    expect(r.status).toBe(401);
  });
});

describe('country of the account', () => {
  it('settings.phone_cc wins over the time zone for local numbers', async () => {
    expect((await t.api.patch('/api/location', { timezone: 'Africa/Cairo', settings: { country: 'EG', phone_cc: '+20' } })).status).toBe(200);
    const c = (await t.api.post('/api/contacts', { first_name: 'أحمد', phone: '01001234567' })).data;
    expect(c.phone).toBe('+201001234567');
    expect((await t.api.patch('/api/location', { settings: { country: 'AE', phone_cc: '+971' } })).status).toBe(200);
    const d = (await t.api.post('/api/contacts', { first_name: 'خالد', phone: '0501112233' })).data;
    expect(d.phone).toBe('+971501112233');
  });
});
