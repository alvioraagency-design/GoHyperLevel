import { normLang } from '../core/public-lang.js';
import { MAIL_LINES_AR } from './email-ar-data.js';

/**
 * Arabic text for the built-in German mails and SMS of an Arabic sub-account (booking confirmation and reminder, invoice, quote,
 * contract, dunning, SEPA, course, webinar, community …). It works on the finished text, line by line: a line is replaced only when
 * it is exactly one of the built-in German lines (MAIL_LINES_AR, `¤` = a value the code put in, such as a name or a date). A text
 * the account wrote itself never matches, so it goes out exactly as written.
 */

const ARAB_TZ = new Set([
  'Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kuwait', 'Asia/Qatar', 'Asia/Bahrain', 'Asia/Muscat', 'Asia/Amman', 'Asia/Baghdad',
  'Asia/Beirut', 'Asia/Damascus', 'Asia/Aden', 'Asia/Gaza', 'Asia/Hebron', 'Africa/Tripoli', 'Africa/Tunis', 'Africa/Algiers',
  'Africa/Casablanca', 'Africa/Khartoum', 'Africa/Nouakchott', 'Indian/Comoro', 'Africa/Djibouti', 'Africa/Mogadishu',
]);

/** Same order as publicLang: the account's own setting, then PGHL_PUBLIC_LANG, then an Arab time zone. */
export function mailIsArabic(loc: { timezone?: string | null; settings?: any } | null | undefined): boolean {
  if (!loc) return false;
  const own = normLang(loc.settings?.public_lang);
  if (own) return own === 'ar';
  const env = normLang(process.env.PGHL_PUBLIC_LANG);
  if (env) return env === 'ar';
  return !!loc.timezone && ARAB_TZ.has(loc.timezone);
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Rule = { re: RegExp; ar: string; literal: number; quoted: boolean[] };
const RULES: Rule[] = MAIL_LINES_AR.map(([de, ar]) => {
  const bits = de.split('¤');
  return {
    re: new RegExp(`^${bits.map(esc).join('([\\s\\S]*?)')}$`),
    ar,
    literal: de.replace(/¤/g, '').length,
    // a value in „…“ is a title the account wrote (calendar, course, contract): it goes in as it is
    quoted: bits.slice(1).map((after, i) => bits[i].endsWith('„') && after.startsWith('“')),
  };
})
  // the most specific line first: "Hallo," before "Hallo ¤,"
  .sort((a, b) => b.literal - a.literal);

/** German code words that are put into a line as a value. */
const WORDS: Record<string, string> = {
  'unser Angebot': 'عرض السعر', 'deine Gutschrift': 'إشعار الدائن', 'deine Rechnung': 'فاتورتك',
  Rechnung: 'فاتورة', Angebot: 'عرض سعر', Abschlagsrechnung: 'فاتورة دفعة مقدمة', Schlussrechnung: 'الفاتورة النهائية',
  Stornorechnung: 'فاتورة إلغاء', 'Gutschrift / Rechnungskorrektur': 'إشعار دائن', Zahlungserinnerung: 'تذكير بالدفع',
  '1. Mahnung': 'إنذار أول', '2. Mahnung': 'إنذار ثاني', 'SEPA-Lastschrift': 'خصم مباشر SEPA', Überweisung: 'تحويل بنكي',
  Kreditkarte: 'كارت ائتمان', Gutschein: 'كارت هدية',
  // consent purposes (services/consent-model.ts purposeSentence)
  'unseren Newsletter': 'النشرة البريدية', 'Angebote und Neuigkeiten': 'العروض والأخبار', 'Hinweise zum Webinar': 'تنبيهات الويبينار',
  'Nachrichten aus der Community': 'رسايل المجتمع', Nachrichten: 'الرسايل', Unterzeichner: 'موقّع',
  // the fallback of {{contact.first_name|du}} when a contact has no first name
  du: '', Du: '',
};

const DAYS: Record<string, string> = { Mo: 'الاثنين', Di: 'الثلاثاء', Mi: 'الأربعاء', Do: 'الخميس', Fr: 'الجمعة', Sa: 'السبت', So: 'الأحد' };
const LONG_DAYS: Record<string, string> = { Montag: 'الاثنين', Dienstag: 'الثلاثاء', Mittwoch: 'الأربعاء', Donnerstag: 'الخميس', Freitag: 'الجمعة', Samstag: 'السبت', Sonntag: 'الأحد' };
const MONTHS: Record<string, string> = { Januar: 'يناير', Februar: 'فبراير', März: 'مارس', April: 'أبريل', Mai: 'مايو', Juni: 'يونيو', Juli: 'يوليو', August: 'أغسطس', September: 'سبتمبر', Oktober: 'أكتوبر', November: 'نوفمبر', Dezember: 'ديسمبر' };
const UNITS: [RegExp, string][] = [[/\b(\d+) Nächte\b/g, '$1 ليالي'], [/\b1 Nacht\b/g, 'ليلة واحدة'], [/\b(\d+) Tage\b/g, '$1 أيام'], [/\b1 Tag\b/g, 'يوم واحد'], [/\b(\d+) Stück\b/g, '$1 قطعة'], [/\b(\d+) Stunden\b/g, '$1 ساعات'], [/\b(\d+) Minuten\b/g, '$1 دقيقة']];

/** German dates, times and counts written by the code: "Montag, 9. November 2026 um 19:00 OEZ", "Di., 05.01.2027, 10:00", "2 Nächte". */
function dates(v: string): string {
  let out = v
    .replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\.,\s?/g, (_m, d: string) => `${DAYS[d]}، `)
    .replace(/\b(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag),\s?/g, (_m, d: string) => `${LONG_DAYS[d]}، `)
    .replace(/\b(\d{1,2})\. (Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b/g, (_m, n: string, mo: string) => `${n} ${MONTHS[mo]}`)
    .replace(/(\d{4}),\s(\d{1,2}:\d{2})/g, '$1، $2')
    .replace(/(\d{4}) um (\d{1,2}:\d{2})/g, '$1 الساعة $2')
    .replace(/(\d{1,2}:\d{2}) Uhr\b/g, '$1')
    .replace(/(\d{1,2}:\d{2}) (OEZ|OESZ|MEZ|MESZ|GMT[+-]\d+)\b/g, '$1')
    .replace(/\((Africa|Asia)\/[A-Za-z_]+\)/g, (m) => `(${CITY[m.slice(1, -1)] ?? m.slice(1, -1)})`);
  out = out
    .replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\b(?=[,)])/g, (d) => DAYS[d])
    .replace(/\bAlle (\d+) (Tage|Wochen|Monate|Jahre)\b/g, (_m, n: string, u: string) => `كل ${n} ${({ Tage: 'أيام', Wochen: 'أسابيع', Monate: 'شهور', Jahre: 'سنين' } as Record<string, string>)[u]}`)
    .replace(/\b(Täglich|Wöchentlich|Monatlich|Jährlich)\b/g, (w) => ({ Täglich: 'يومياً', Wöchentlich: 'أسبوعياً', Monatlich: 'شهرياً', Jährlich: 'سنوياً' } as Record<string, string>)[w])
    .replace(/ am (\d{1,2})\.(?=$|[,\s])/g, ' يوم $1')
    .replace(/\), (?=\d)/g, ')، ');
  for (const [re, ar] of UNITS) out = out.replace(re, ar);
  return out;
}
const CITY: Record<string, string> = { 'Africa/Cairo': 'بتوقيت القاهرة', 'Asia/Riyadh': 'بتوقيت الرياض', 'Asia/Dubai': 'بتوقيت دبي', 'Asia/Kuwait': 'بتوقيت الكويت', 'Asia/Qatar': 'بتوقيت الدوحة' };

/** A value that still reads as German prose means the line only looked like a built-in one: leave it alone. */
const GERMAN_PROSE = /\b(und|der|die|das|ist|nicht|wir|dich|dein|deine|Sie|Ihr|Ihre|bitte|mit|für|wird|wurde|kannst|haben|einen|eine|bis|über|zu|bei|auf|gilt|am|um|von|hier)\b/;

function value(v: string, depth: number): string | null {
  const t = v.trim();
  if (Object.hasOwn(CITY, t)) return v.replace(t, CITY[t]);
  if (Object.hasOwn(WORDS, t)) return v.replace(t, WORDS[t]);
  // a list of code words: "unseren Newsletter, Angebote und Neuigkeiten und Nachrichten aus der Community"
  const parts = t.split(/, | und (?=unseren|Angebote|Hinweise|Nachrichten)/);
  if (parts.length > 1 && parts.every((p) => Object.hasOwn(WORDS, p))) {
    const ar = parts.map((p) => WORDS[p]);
    return `${ar.slice(0, -1).join('، ')} و${ar[ar.length - 1]}`;
  }
  const out = dates(v);
  if (depth < 2 && !out.includes('\n')) {
    const inner = line(out, depth + 1);
    if (inner !== null) return inner;
  }
  if (GERMAN_PROSE.test(out)) return null;
  return out;
}

function line(s: string, depth = 0): string | null {
  const lead = s.match(/^\s*/)![0];
  const tail = s.match(/\s*$/)![0];
  const core = s.trim();
  // built-in lines are short; a long line is the account's own text (and would cost the matcher time)
  if (!core || core.length > 600 || !/[A-Za-zÄÖÜäöüß]/.test(core)) return null;
  for (const r of RULES) {
    const m = r.re.exec(core);
    if (!m) continue;
    const vals: string[] = [];
    let ok = true;
    for (const [k, g] of m.slice(1).entries()) {
      const v = r.quoted[k] ? g : value(g, depth);
      if (v === null) { ok = false; break; }
      vals.push(v);
    }
    if (!ok) continue;
    let i = 0;
    const ar = r.ar.replace(/¤/g, () => vals[i++] ?? '')
      .replace(/\s+،/g, '،').replace(/ {2,}/g, ' ').trim();
    return lead + ar + tail;
  }
  // a line that is only a date, a time span or a count ("10.03.2027 – 12.03.2027 · 3 Tage · 2 Stück")
  const d = dates(core);
  if (d !== core && !/[A-Za-zÄÖÜäöüß]{2,}/.test(d.replace(/\([^)]*\)/g, ''))) return lead + d + tail;
  return null;
}

/** Plain text (a subject, a mail body, an SMS): each built-in German line becomes Arabic, every other line stays. */
export function mailTextAr(text: string): string {
  if (!text || !/[A-Za-zÄÖÜäöüß]/.test(text)) return text;
  return text.split('\n').map((l) => line(l) ?? l).join('\n');
}

const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const encode = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * HTML of a mail: only text between tags is looked at (never attributes, links or scripts); a translated piece is escaped again.
 * `rtl`: a body we built ourselves (plain text turned into HTML) is set right to left; a designed mail keeps its own layout.
 */
export function mailHtmlAr(html: string, rtl: boolean): string {
  if (!html) return html;
  let skip = false;
  const parts = html.split(/(<[^>]*>)/);
  let changed = false;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.startsWith('<')) {
      if (/^<(script|style)\b/i.test(p)) skip = true;
      else if (/^<\/(script|style)\b/i.test(p)) skip = false;
      continue;
    }
    if (skip || !p.trim()) continue;
    const txt = decode(p);
    const out = mailTextAr(txt);
    if (out !== txt) { parts[i] = encode(out); changed = true; }
  }
  let res = changed ? parts.join('') : html;
  if (rtl) {
    res = res.replace('font-family:Arial,sans-serif', 'font-family:Tahoma,Arial,sans-serif');
    if (/<body\b(?![^>]*\bdir=)/i.test(res)) res = res.replace(/<body\b/i, '<body dir="rtl"').replace(/(<body dir="rtl"[^>]*style=")/i, '$1text-align:right;');
    else if (!/<body\b/i.test(res) && !/^\s*<div dir="rtl"/.test(res)) res = `<div dir="rtl" style="text-align:right">${res}</div>`;
    if (/<html\b(?![^>]*\blang=)/i.test(res)) res = res.replace(/<html\b/i, '<html lang="ar" dir="rtl"');
  }
  return res;
}

/** A plain HTML body we wrapped ourselves (composeEmail / textToHtml), not a document from the email designer. */
export function isOwnWrapper(html: string): boolean {
  return /^<!doctype html><html><body style="font-family:Arial,sans-serif;font-size:15px/i.test(html) || !/<(html|body|table|div)\b/i.test(html);
}
