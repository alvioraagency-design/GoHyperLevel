import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../server/modules/calendars.js';
import { render } from '../server/core/template.js';
import { mailHtmlAr, mailTextAr } from '../server/services/email-ar.js';
import { sendToContact } from '../server/services/messaging.js';
import { startTestApp } from './helpers.js';

vi.setConfig({ hookTimeout: 60_000 });

let t: Awaited<ReturnType<typeof startTestApp>>;
let loc = '';
let contactId = '';
const mails: any[] = [];
const tz = (zone: string) => t.app.db.run('UPDATE locations SET timezone = ? WHERE id = ?', zone, loc);

beforeAll(async () => {
  t = await startTestApp();
  await t.setup();
  loc = t.api.location;
  contactId = (await t.api.post('/api/contacts', { email: 'kunde@kunde.example', first_name: 'أحمد', last_name: 'علي' })).data.id;
  t.app.services.emailTransports = { capture: async (_l: any, mail: any) => (mails.push(mail), { status: 'sent', providerId: `m${mails.length}` }) };
  await t.api.patch('/api/location', { settings: { email: { provider: 'capture' } } });
  tz('Africa/Cairo');
});
afterAll(async () => t.close());

const vars = () => ({
  contact: { first_name: 'أحمد' },
  calendar: { name: 'كشف', meeting_location: '' },
  appointment: { start_text: 'Mo., 05.01.2027, 10:00 (Africa/Cairo)', manage_url: 'https://x.example/book/manage/abc' },
  location: { name: 'عيادة الرحاب' },
});

describe('built-in mails of an Arabic sub-account', () => {
  it('sends the booking confirmation in Arabic, right to left, and records it in Arabic', async () => {
    mails.length = 0;
    const v = vars();
    const m = await sendToContact(t.app, loc, { contactId, channel: 'email', subject: render(DEFAULT_SETTINGS.confirmation_subject, v), body: render(DEFAULT_SETTINGS.confirmation_body, v), ignoreDnd: true, purpose: 'transactional' });
    expect(m.status).toBe('sent');
    const mail = mails[0];
    expect(mail.subject).toBe('تأكيد الموعد: كشف');
    expect(mail.text).toContain('مرحباً أحمد،');
    expect(mail.text).toContain('موعدك «كشف» يوم الاثنين، 05.01.2027، 10:00 (بتوقيت القاهرة) اتأكد.');
    expect(mail.text).toContain('لإدارة الموعد أو إلغائه: https://x.example/book/manage/abc');
    expect(mail.text).not.toMatch(/Hallo|Termin|Bis bald/);
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.html).toContain('نشوفك قريب!');
    const row = t.app.db.get<{ subject: string; body: string }>('SELECT subject, body FROM messages WHERE id = ?', m.id)!;
    expect(row.subject).toBe('تأكيد الموعد: كشف');
    expect(row.body).toContain('مرحباً أحمد،');
  });

  it('sends the invoice mail in Arabic', async () => {
    mails.length = 0;
    const d = (await t.api.post('/api/invoices', { contact_id: contactId, items: [{ name: 'كشف', qty: 1, price_cents: 50000, tax_rate: 14 }] })).data;
    const r = await t.api.post(`/api/invoices/${d.id}/send`, {});
    expect(r.status, JSON.stringify(r.data)).toBe(200);
    const mail = mails[0];
    expect(mail.subject).toMatch(/^فاتورة \S+ من /);
    expect(mail.text).toContain('مرفق فاتورتك رقم');
    expect(mail.text).toContain('مع أطيب التحيات');
    expect(mail.text).not.toMatch(/anbei|Viele Grüße|Hallo/);
    expect(mail.attachments).toHaveLength(1);
  });

  it('leaves a text the account wrote itself exactly as it is', async () => {
    mails.length = 0;
    const own = 'أهلاً يا أحمد، ده عرض خاص ليك.\nHallo zusammen, das ist mein eigener Text.';
    await sendToContact(t.app, loc, { contactId, channel: 'email', subject: 'عرض خاص', body: own, ignoreDnd: true, purpose: 'transactional' });
    expect(mails[0].subject).toBe('عرض خاص');
    expect(mails[0].text.startsWith(own)).toBe(true);
  });

  it('keeps a German sub-account German', async () => {
    tz('Europe/Berlin');
    try {
      mails.length = 0;
      const v = vars();
      await sendToContact(t.app, loc, { contactId, channel: 'email', subject: render(DEFAULT_SETTINGS.confirmation_subject, v), body: render(DEFAULT_SETTINGS.confirmation_body, v), ignoreDnd: true, purpose: 'transactional' });
      expect(mails[0].subject).toBe('Termin bestätigt: كشف');
      expect(mails[0].html).not.toContain('dir="rtl"');
    } finally {
      tz('Africa/Cairo');
    }
  });
});

describe('the translation is safe', () => {
  it('a value with markup stays escaped in the HTML', () => {
    const html = '<p>Hallo &lt;script&gt;alert(1)&lt;/script&gt;,</p>';
    const out = mailHtmlAr(html, false);
    expect(out).toBe('<p>مرحباً &lt;script&gt;alert(1)&lt;/script&gt;،</p>');
    expect(out).not.toContain('<script>');
  });

  it('never touches attributes, links or scripts', () => {
    const html = '<a href="https://x.example/?a=Abmelden&amp;b=1" title="Abmelden">Abmelden</a><script>var s="Abmelden"</script>';
    expect(mailHtmlAr(html, false)).toBe('<a href="https://x.example/?a=Abmelden&amp;b=1" title="Abmelden">إلغاء الاشتراك</a><script>var s="Abmelden"</script>');
  });

  it('does not take a line that only starts like a built-in one', () => {
    expect(mailTextAr('Termin bestätigt: das ist nicht unser Text')).toBe('Termin bestätigt: das ist nicht unser Text');
  });
});

describe('the translation stays fast', () => {
  it('a very long line of the account is left alone at once', () => {
    const long = 'Hallo ' + 'x, '.repeat(20000) + 'hier';
    const t0 = Date.now();
    expect(mailTextAr(long)).toBe(long);
    expect(Date.now() - t0).toBeLessThan(200);
  });
});
