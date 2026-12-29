/**
 * Arabic for the customer's invoice / quote page (/i/:token, modules/payments.ts): the page is written in German; for a customer whose
 * page language is Arabic (core/public-lang.ts) the finished HTML is put into Arabic here. Sentences with numbers first, then fixed
 * phrases, longest first. Dates stay as numbers (29.12.2026 → 29/12/2026).
 */
const RX: [RegExp, string][] = [
  [/(\d{2})\.(\d{2})\.(\d{4})/g, '$1/$2/$3'],
  [/Zahlbar ohne Abzug bis ([\d/]+)\./g, 'مطلوب الدفع بالكامل قبل $1.'],
  [/Bei Zahlung bis ([\d/]+) \((\d+) Tage\) ([\d,]+) % Skonto \(([^)]+)\)\./g, 'لو الدفع تم قبل $1 ($2 يوم) ليك خصم $3 % ($4).'],
  [/USt\. ([\d,]+) % auf ([^<]+)</g, 'ضريبة $1 % على $2<'],
  [/Bezug: ([^<]+?) vom ([\d/]+)/g, 'مرجع: $1 بتاريخ $2'],
  [/abzgl\. Abschlagsrechnung ([^<]+?) vom ([\d/]+)/g, 'ناقص الدفعة المقدمة $1 بتاريخ $2'],
  [/ Stk\.</g, ' قطعة<'],
  [/ Std\.</g, ' ساعة<'],
  [/ pauschal</g, ' مقطوعية<'],
];

const PHRASES: Record<string, string> = {
  'Gutschrift / Rechnungskorrektur': 'إشعار دائن / تصحيح فاتورة',
  Stornorechnung: 'فاتورة إلغاء',
  Abschlagsrechnung: 'فاتورة دفعة مقدمة',
  Schlussrechnung: 'الفاتورة النهائية',
  'USt-IdNr.: ': 'الرقم الضريبي: ',
  'Steuernr.: ': 'الرقم الضريبي: ',
  'Leitweg-ID: ': 'رقم المرجع: ',
  '<p>Nr. ': '<p>رقم ',
  '>Entwurf<': '>مسودة<',
  'Datum: ': 'التاريخ: ',
  'Leistungsdatum: ': 'تاريخ الخدمة: ',
  'entspricht dem Rechnungsdatum': 'نفس تاريخ الفاتورة',
  'Fällig: ': 'آخر ميعاد للدفع: ',
  'Bezahlt ✓': 'مدفوعة ✓',
  'Gutgeschrieben – nichts mehr offen': 'اتسوّت – مفيش مبلغ باقي',
  '>Storniert<': '>ملغية<',
  '<th>Position</th>': '<th>البند</th>',
  '>Menge</th>': '>الكمية</th>',
  '>Einzelpreis</th>': '>سعر الوحدة</th>',
  '>USt.</th>': '>الضريبة</th>',
  '>Gesamt</th>': '>الإجمالي</th>',
  'Summe (ohne USt.)': 'الإجمالي (من غير ضريبة)',
  '<td>Netto</td>': '<td>الصافي</td>',
  '<strong>Gesamt</strong>': '<strong>الإجمالي</strong>',
  Erstattungsbetrag: 'المبلغ المسترد',
  'Noch zu zahlen': 'الباقي المطلوب',
  '<strong>Zahlung</strong>': '<strong>الدفع</strong>',
  'Überweisung an ': 'تحويل بنكي باسم ',
  'Verwendungszweck: ': 'اكتب في سبب التحويل: ',
  'Offener Betrag: ': 'المبلغ الباقي: ',
  'Jetzt online bezahlen': 'ادفع أونلاين دلوقتي',
  'GiroCode – mit der Banking-App scannen': 'امسح الكود من تطبيق البنك',
  'Angebot annehmen': 'موافق على العرض',
  'PDF herunterladen': 'نزّل PDF',
  'XRechnung (XML)': 'الفاتورة الإلكترونية (XML)',
  '>Drucken<': '>اطبع<',
  'Gutschein einlösen': 'استخدم كارت هدية',
  'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.': 'الفاتورة دي من غير ضريبة قيمة مضافة.',
};
const KEYS = Object.keys(PHRASES).sort((a, b) => b.length - a.length);

/** The page title (document title + number). */
export function invoiceTitleAr(t: string): string {
  return t.replace(/^Angebot/, 'عرض سعر').replace(/^Gutschrift \/ Rechnungskorrektur/, 'إشعار دائن').replace(/^Stornorechnung/, 'فاتورة إلغاء').replace(/^Abschlagsrechnung/, 'فاتورة دفعة مقدمة').replace(/^Schlussrechnung/, 'الفاتورة النهائية').replace(/^Rechnung/, 'فاتورة');
}

export function invoicePageToArabic(html: string): string {
  let out = html;
  for (const [rx, to] of RX) out = out.replace(rx, to);
  for (const k of KEYS) out = out.split(k).join(PHRASES[k]);
  // the document title in <h1> (after the longer titles above)
  out = out.replace(/<h1>Angebot<\/h1>/, '<h1>عرض سعر</h1>').replace(/<h1>Rechnung<\/h1>/, '<h1>فاتورة</h1>');
  return out;
}
