import type { Prim } from './canvas-render.js';
import type { Cmd } from './canvas-path.js';

/**
 * The Arabic invoice PDF (services/invoice-pdf.ts with lang 'ar'): the printed words in Arabic, numbers the way they are written in
 * Egypt and the Gulf (1,234.56 and 29/12/2026), and the page mirrored so it reads from the right. The QR code is moved, never mirrored.
 */
export const PDF_AR: Record<string, string> = {
  Entwurf: 'مسودة',
  Rechnung: 'فاتورة',
  Angebot: 'عرض سعر',
  'Gutschrift / Rechnungskorrektur': 'إشعار دائن',
  Stornorechnung: 'فاتورة إلغاء',
  Abschlagsrechnung: 'فاتورة دفعة مقدمة',
  Schlussrechnung: 'الفاتورة النهائية',
  'Beleg-Nr.': 'رقم المستند',
  'Angebot-Nr.': 'رقم العرض',
  'Rechnung-Nr.': 'رقم الفاتورة',
  Datum: 'التاريخ',
  Leistungsdatum: 'تاريخ الخدمة',
  'wie Rechnungsdatum': 'نفس تاريخ الفاتورة',
  Bezug: 'مرجع',
  'Gültig bis': 'صالح لحد',
  'Fällig am': 'آخر ميعاد للدفع',
  'USt-IdNr. Kunde': 'الرقم الضريبي للعميل',
  'Leitweg-ID': 'الرقم المرجعي',
  'Ihre Referenz': 'مرجعكم',
  Ansprechpartner: 'المسؤول',
  'Pos.': 'م',
  Bezeichnung: 'البند',
  Menge: 'الكمية',
  Einzelpreis: 'سعر الوحدة',
  'USt.': 'الضريبة',
  Gesamt: 'الإجمالي',
  'Summe netto': 'الإجمالي قبل الضريبة',
  'Summe (ohne Umsatzsteuer)': 'الإجمالي (من غير ضريبة)',
  'Gesamtbetrag der Gutschrift': 'إجمالي الإشعار',
  Gesamtbetrag: 'الإجمالي المطلوب',
  Erstattungsbetrag: 'المبلغ المسترد',
  'Noch zu zahlen': 'الباقي المطلوب',
  Zahlungsinformationen: 'بيانات الدفع',
  Empfänger: 'المستفيد',
  Bank: 'البنك',
  Verwendungszweck: 'سبب التحويل',
  Betrag: 'المبلغ',
  'mit Banking-App scannen': 'امسح من تطبيق البنك',
  'Wir stellen Ihnen folgende Abschlagszahlung in Rechnung.': 'دي فاتورة الدفعة المقدمة المطلوبة.',
  'Schlussrechnung – bereits gestellte Abschlagsrechnungen sind unten abgezogen.': 'الفاتورة النهائية، والدفعات المقدمة اللي اتدفعت متخصومة تحت.',
  'Diese Stornorechnung hebt die genannte Rechnung vollständig auf. Bereits gezahlte Beträge erstatten wir bzw. verrechnen wir mit offenen Forderungen.': 'فاتورة الإلغاء دي بتلغي الفاتورة المذكورة بالكامل. أي مبلغ اتدفع هيرجع أو يتخصم من مبالغ مستحقة.',
  'Der Gutschriftsbetrag wird erstattet bzw. mit offenen Forderungen verrechnet.': 'مبلغ الإشعار هيرجع أو يتخصم من مبالغ مستحقة.',
  'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.': 'الفاتورة دي من غير ضريبة قيمة مضافة.',
  Bezahlt: 'مدفوعة',
  Gutgeschrieben: 'اتسوّت',
  Storniert: 'ملغية',
};
export const UNITS_AR: Record<string, string> = { C62: 'قطعة', HUR: 'ساعة', DAY: 'يوم', WEE: 'أسبوع', MON: 'شهر', KGM: 'كجم', MTR: 'م', MTK: 'م²', KMT: 'كم', LTR: 'لتر', SET: 'طقم', LS: 'مقطوعية' };

/** 123456 cents → "1,234.56". */
export const arAmount = (cents: number) => {
  const neg = cents < 0;
  const v = Math.abs(Math.round(cents));
  const whole = String(Math.floor(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${whole}.${String(v % 100).padStart(2, '0')}`;
};
/** 2026-12-29 → 29/12/2026. */
export const arYmd = (ymd?: string | null) => (ymd && /^\d{4}-\d{2}-\d{2}/.test(ymd) ? `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}` : '');

const mirrorCmds = (d: Cmd[], W: number): Cmd[] =>
  d.map((c) => {
    const [op, ...a] = c as any[];
    if (op === 'Z') return c;
    // x and y alternate in every command (M, L, C, Q …)
    return [op, ...a.map((v: number, i: number) => (i % 2 === 0 ? W - v : v))] as unknown as Cmd;
  });
const shiftCmds = (d: Cmd[], dx: number): Cmd[] =>
  d.map((c) => {
    const [op, ...a] = c as any[];
    if (op === 'Z') return c;
    return [op, ...a.map((v: number, i: number) => (i % 2 === 0 ? v + dx : v))] as unknown as Cmd;
  });

/** The page read from the right: positions mirrored, text aligned the other way; `keep` paths (QR codes) are moved, not mirrored. */
export function mirrorPrims(prims: (Prim & { keep?: boolean })[], W: number): Prim[] {
  return prims.map((p: any) => {
    switch (p.t) {
      case 'text':
        return { ...p, x: W - p.x, anchor: p.anchor === 'middle' ? 'middle' : p.anchor === 'end' ? 'start' : 'end' };
      case 'path': {
        if (!p.keep) return { ...p, d: mirrorCmds(p.d, W) };
        const xs = (p.d as any[]).flatMap((c) => c.slice(1).filter((_: number, i: number) => i % 2 === 0));
        return { ...p, d: shiftCmds(p.d, W - Math.min(...xs) - Math.max(...xs)) };
      }
      case 'image':
        return { ...p, x: W - p.x - p.w };
      case 'group':
        return p.m ? p : { ...p, children: mirrorPrims(p.children, W), clip: p.clip ? mirrorCmds(p.clip, W) : p.clip };
      default:
        return p;
    }
  });
}
