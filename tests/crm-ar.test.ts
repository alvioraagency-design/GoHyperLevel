import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { guessContactField } from '../server/core/csv.js';
import { latinDigits, normalizePhone } from '../server/core/util.js';
import { defaultAvailability } from '../server/modules/calendars.js';
import { createLocation } from '../server/modules/core.js';
import { startTestApp } from './helpers.js';

vi.setConfig({ hookTimeout: 60_000 });

let t: Awaited<ReturnType<typeof startTestApp>>;
let loc = '';

beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
  loc = t.api.location;
  t.app.db.run('UPDATE locations SET timezone = ? WHERE id = ?', 'Africa/Cairo', loc);
});
afterAll(async () => t.close());

const list = (r: any) => (r.data.contacts ?? r.data.items ?? r.data) as any[];

describe('phone numbers', () => {
  it('reads Arabic and Persian digits', () => {
    expect(latinDigits('٠١٢٣٤٥٦٧٨٩ ۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789 0123456789');
    expect(normalizePhone('٠١٠١٢٣٤٥٦٧٨', '+20')).toBe('+201012345678');
    expect(normalizePhone('+٩٦٦ ٥٥ ١٢٣ ٤٥٦٧', '+20')).toBe('+966551234567');
  });

  it('an Egyptian mobile in a Gulf account stays Egyptian; local numbers keep the account country', () => {
    expect(normalizePhone('01012345678', '+966')).toBe('+201012345678');
    expect(normalizePhone('0551234567', '+966')).toBe('+966551234567');
    expect(normalizePhone('0501234567', '+971')).toBe('+971501234567');
    expect(normalizePhone('01012345678', '+20')).toBe('+201012345678');
    expect(normalizePhone('030 1234567', '+49')).toBe('+49301234567');
  });

  it('a contact saved with Arabic digits keeps the number and is found by it', async () => {
    const c = (await t.api.post('/api/contacts', { first_name: 'هالة', phone: '٠١٢٢٣٣٤٤٥٥٦' })).data;
    expect(c.phone).toBe('+201223344556');
    expect(list(await t.api.get('/api/contacts?q=' + encodeURIComponent('٠١٢٢٣٣٤٤٥٥٦'))).map((x) => x.id)).toContain(c.id);
  });
});

describe('Arabic search', () => {
  it('finds a name whatever the spelling of alef, ta marbuta and alef maqsura', async () => {
    const a = (await t.api.post('/api/contacts', { first_name: 'أحمد', last_name: 'فاطمة', email: 'a1@t.example' })).data;
    const b = (await t.api.post('/api/contacts', { first_name: 'مصطفى', last_name: 'إبراهيم', email: 'a2@t.example' })).data;
    for (const q of ['احمد', 'فاطمه', 'أحمد فاطمة']) expect(list(await t.api.get('/api/contacts?q=' + encodeURIComponent(q))).map((x) => x.id), q).toContain(a.id);
    for (const q of ['مصطفي', 'ابراهيم', 'مُصطفى']) expect(list(await t.api.get('/api/contacts?q=' + encodeURIComponent(q))).map((x) => x.id), q).toContain(b.id);
  });
});

describe('CSV import with Arabic headers', () => {
  it('maps the usual Arabic column names', () => {
    expect(guessContactField('الاسم')).toBe('name');
    expect(guessContactField('رقم الجوال')).toBe('phone');
    expect(guessContactField('رقم الموبايل')).toBe('phone');
    expect(guessContactField('البريد الإلكتروني')).toBe('email');
    expect(guessContactField('\uFEFFالإيميل')).toBe('email');
    expect(guessContactField('المدينة')).toBe('city');
    expect(guessContactField('Vorname')).toBe('first_name');
    expect(guessContactField('constructor')).toBeUndefined();
    expect(guessContactField('__proto__')).toBeUndefined();
  });

  it('imports the rows', async () => {
    const r = await t.api.post('/api/contacts/import', { csv: 'الاسم,رقم الموبايل,الإيميل\nسارة علي,01112223334,sara@t.example\n' });
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    expect(r.data.created).toBe(1);
    const c = list(await t.api.get('/api/contacts?q=sara%40t.example'))[0];
    expect(c).toMatchObject({ first_name: 'سارة', last_name: 'علي', phone: '+201112223334' });
  });
});

describe('defaults of an Arabic sub-account', () => {
  it('starts with an Arabic pipeline', () => {
    const l = createLocation(t.app.db, 'عيادة', 'Asia/Riyadh');
    const p = t.app.db.get<{ name: string; stages: string }>('SELECT name, stages FROM pipelines WHERE location_id = ?', l.id)!;
    expect(p.name).toBe('المبيعات');
    expect(JSON.parse(p.stages).map((s: any) => s.name)).toEqual(['عميل جديد', 'تم التواصل', 'موعد محجوز', 'عرض سعر', 'اتقفلت']);
    const de = createLocation(t.app.db, 'Praxis', 'Europe/Berlin');
    expect(t.app.db.get<{ name: string }>('SELECT name FROM pipelines WHERE location_id = ?', de.id)!.name).toBe('Vertrieb');
  });

  it('opens calendars on the local working week', async () => {
    expect(Object.keys(defaultAvailability('Africa/Cairo'))).toEqual(['sat', 'sun', 'mon', 'tue', 'wed', 'thu']);
    expect(Object.keys(defaultAvailability('Asia/Riyadh'))).toEqual(['sun', 'mon', 'tue', 'wed', 'thu']);
    expect(Object.keys(defaultAvailability('Asia/Dubai'))).toEqual(['mon', 'tue', 'wed', 'thu', 'fri']);
    expect(Object.keys(defaultAvailability('Europe/Berlin'))).toEqual(['mon', 'tue', 'wed', 'thu', 'fri']);
    const c = (await t.api.post('/api/calendars', { name: 'كشف' })).data;
    expect(c.timezone).toBe('Africa/Cairo');
    expect(Object.keys(c.availability)).toEqual(['sat', 'sun', 'mon', 'tue', 'wed', 'thu']);
  });
});

describe('existing accounts', () => {
  it('renames only the untouched German starter pipeline of Arabic accounts, keeping stage ids', async () => {
    const { pipelinesModule } = await import('../server/modules/pipelines.js');
    const sql = pipelinesModule.migrations!.find(([n]) => n.endsWith('arabic-default-pipeline'))![1];
    const ar = createLocation(t.app.db, 'قديم', 'Europe/Berlin');
    const de = createLocation(t.app.db, 'Alt', 'Europe/Berlin');
    const edited = createLocation(t.app.db, 'معدل', 'Europe/Berlin');
    t.app.db.run('UPDATE locations SET timezone = ? WHERE id IN (?, ?)', 'Africa/Cairo', ar.id, edited.id);
    const st = (id: string) => t.app.db.get<{ name: string; stages: string }>('SELECT name, stages FROM pipelines WHERE location_id = ?', id)!;
    const editedStages = JSON.parse(st(edited.id).stages);
    editedStages[0].name = 'Interessent';
    t.app.db.run('UPDATE pipelines SET stages = ? WHERE location_id = ?', JSON.stringify(editedStages), edited.id);
    const ids = JSON.parse(st(ar.id).stages).map((s: any) => s.id);
    t.app.db.run(sql);
    expect(st(ar.id).name).toBe('المبيعات');
    expect(JSON.parse(st(ar.id).stages)).toEqual(ids.map((id: string, i: number) => ({ id, name: ['عميل جديد', 'تم التواصل', 'موعد محجوز', 'عرض سعر', 'اتقفلت'][i] })));
    expect(st(de.id).name).toBe('Vertrieb');
    expect(st(edited.id).name).toBe('Vertrieb');
  });
});
