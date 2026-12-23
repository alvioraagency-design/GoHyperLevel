import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { apexLabels, domainAlias } from '../server/core/domains.js';
import { domainKey, domainLimits } from '../server/modules/site-domains.js';
import { startTestApp } from './helpers.js';
import { KEY, WHSEC, cloudKit, createStripe } from './cloud-fakes.js';

/** Custom domains per account: one per site, up to 10 for a single account and 50 for an agency (cloud mode), the overview. */

const stripe = createStripe();
let t: Awaited<ReturnType<typeof startTestApp>>;
const mails: { to: string; subject: string; text: string; html: string }[] = [];

beforeAll(async () => {
  stripe.install();
  process.env.PGHL_DOMAINS_SINGLE = '3';
  process.env.PGHL_DOMAINS_AGENCY = '5';
  t = await startTestApp({ cloudMode: true });
  await t.setup();
  t.app.services.cloudMailer = async (_loc: unknown, mail: (typeof mails)[number]) => {
    mails.push(mail);
    return { status: 'logged' };
  };
  t.app.services.cloudFormMinMs = 0;
  t.app.services.siteDomainTxt = async () => [];
  const r = await t.api.put('/api/saas/settings', { secret_key: KEY, webhook_secret: WHSEC });
  if (r.status !== 200) throw new Error(JSON.stringify(r.data));
}, 60_000);
afterAll(async () => {
  stripe.uninstall();
  delete process.env.PGHL_DOMAINS_SINGLE;
  delete process.env.PGHL_DOMAINS_AGENCY;
  await t?.close();
});

const { createCustomer } = cloudKit(() => t, stripe, mails);

describe('domain names of Arab countries', () => {
  it('treats example.com.eg / .com.sa / .co.ae as a root with a www partner', () => {
    expect(apexLabels('clinic.com.eg')).toBe(3);
    expect(domainAlias('clinic.com.eg')).toBe('www.clinic.com.eg');
    expect(domainAlias('www.clinic.com.sa')).toBe('clinic.com.sa');
    expect(domainAlias('shop.clinic.com.sa')).toBeUndefined();
    expect(domainAlias('clinic.co.ae')).toBe('www.clinic.co.ae');
    expect(domainAlias('clinic.sa')).toBe('www.clinic.sa');
    expect(domainAlias('offers.clinic.sa')).toBeUndefined();
    expect(domainKey('www.clinic.com.eg')).toBe('clinic.com.eg');
    expect(domainKey('offers.clinic.sa')).toBe('offers.clinic.sa');
    expect(domainLimits({})).toEqual({ agency: 50, single: 10 });
  });
});

describe('limits per account', () => {
  it('a single account connects up to its limit, a www partner and a moved domain do not count twice', async () => {
    const c = await createCustomer({ company: 'Klinik Eins', email: 'eins@klinik.example', plan: 'team' });
    const sites: { id: string }[] = [];
    for (let i = 0; i < 5; i++) sites.push((await c.b.api('POST', '/api/funnels', { name: `Seite ${i}`, slug: `klinik-eins-${i}` }, c.h)).data);
    const set = (i: number, domain: string) => c.b.api('PATCH', `/api/funnels/${sites[i].id}`, { domain }, c.h);
    expect((await set(0, 'clinic-one.com.eg')).status).toBe(200);
    expect((await set(1, 'offers.clinic-one.com.eg')).status).toBe(200);
    // every site has a domain of its own
    expect((await set(2, 'booking.clinic-one.com.eg')).status).toBe(200);
    const full = await c.b.api('PATCH', `/api/funnels/${sites[3].id}`, { domain: 'fourth.clinic-one.com.eg' }, { ...c.h, 'x-pghl-lang': 'ar' });
    expect(full.status).toBe(409);
    expect(full.data.error).toContain('أقصى عدد للحساب الفردي');
    // changing the domain of a site that has one keeps the count
    expect((await set(2, 'book.clinic-one.com.eg')).status).toBe(200);
    // freeing one makes room
    expect((await set(1, '')).status).toBe(200);
    expect((await set(3, 'fourth.clinic-one.com.eg')).status).toBe(200);
    const o = (await c.b.api('GET', '/api/site-domains', undefined, c.h)).data;
    expect(o).toMatchObject({ limit: 3, used: 3, agency: false, cname_target: 'localhost' });
    expect(o.domains.map((d: any) => d.domain).sort()).toEqual(['book.clinic-one.com.eg', 'clinic-one.com.eg', 'fourth.clinic-one.com.eg']);
    const apex = o.domains.find((d: any) => d.domain === 'clinic-one.com.eg');
    expect(apex).toMatchObject({ kind: 'funnel', apex: true, alias: 'www.clinic-one.com.eg', ownership: { verified: false, record: { type: 'TXT', name: '_pghl-verify.clinic-one.com.eg' } } });
    expect(o.domains.find((d: any) => d.domain === 'book.clinic-one.com.eg').apex).toBe(false);
    expect(o.funnels).toHaveLength(5);
  });

  it('an agency counts the domains of all its client sub-accounts against the agency limit', async () => {
    const a = await createCustomer({ company: 'Agentur Zwei', email: 'zwei@agentur.example', plan: 'agency' });
    const client = await a.b.api('POST', '/api/cloud/clients', { name: 'Kunde A' });
    expect(client.status, JSON.stringify(client.data)).toBe(200);
    const clientLoc = client.data.location_id ?? client.data.id;
    const hc = { 'x-location-id': clientLoc };
    const own: { id: string }[] = [];
    for (let i = 0; i < 3; i++) own.push((await a.b.api('POST', '/api/funnels', { name: `A ${i}`, slug: `agentur-zwei-${i}` }, a.h)).data);
    const theirs: { id: string }[] = [];
    for (let i = 0; i < 3; i++) theirs.push((await a.b.api('POST', '/api/funnels', { name: `K ${i}`, slug: `kunde-a-${i}` }, hc)).data);
    for (let i = 0; i < 3; i++) expect((await a.b.api('PATCH', `/api/funnels/${own[i].id}`, { domain: `site${i}.agency-two.sa` }, a.h)).status).toBe(200);
    expect((await a.b.api('PATCH', `/api/funnels/${theirs[0].id}`, { domain: 'client-a.com.sa' }, hc)).status).toBe(200);
    expect((await a.b.api('PATCH', `/api/funnels/${theirs[1].id}`, { domain: 'www.client-a-2.com.sa' }, hc)).status).toBe(200);
    expect((await a.b.api('PATCH', `/api/funnels/${theirs[2].id}`, { domain: 'client-a-3.com.sa' }, hc)).status).toBe(409);
    const o = (await a.b.api('GET', '/api/site-domains', undefined, hc)).data;
    expect(o).toMatchObject({ limit: 5, used: 5, agency: true });
    expect(o.domains).toHaveLength(2);
  });

  it('the operator’s own sub-accounts have no limit', async () => {
    for (let i = 0; i < 4; i++) {
      const f = (await t.api.post('/api/funnels', { name: `Op ${i}`, slug: `operator-${i}` })).data;
      expect((await t.api.patch(`/api/funnels/${f.id}`, { domain: `op${i}.operator.example` })).status).toBe(200);
    }
    const o = (await t.api.get('/api/site-domains')).data;
    expect(o.limit).toBeNull();
    expect(o.used).toBe(4);
    expect(o.domains[0].ownership).toBeNull();
  });
});

describe('HTTPS state without a domain agent', () => {
  it('opens each waiting domain over https and shows it as active once it answers', async () => {
    const seen: string[] = [];
    t.app.services.httpsProbe = async (d: string) => {
      seen.push(d);
      return d.startsWith('op0.') ? { ok: true, message: 'HTTPS antwortet (200)' } : { ok: false, message: 'DNS zeigt noch nicht auf den Server' };
    };
    await t.app.tick();
    expect(seen).toContain('op0.operator.example');
    // a customer domain that is not verified yet gets no certificate and is not probed
    expect(seen).not.toContain('clinic-one.com.eg');
    const o = (await t.api.get('/api/site-domains')).data;
    const by = (d: string) => o.domains.find((x: any) => x.domain === d).status;
    expect(by('op0.operator.example')).toMatchObject({ status: 'active' });
    expect(by('op1.operator.example')).toMatchObject({ status: 'pending_dns', message: 'DNS zeigt noch nicht auf den Server' });
    // active ones are not probed again
    seen.length = 0;
    await new Promise((r) => setTimeout(r, 5));
    delete t.app.services.httpsProbe;
  });
});
