import { describe, expect, it } from 'vitest';
import { arabicForDrawing, shapeArabic, visualOrder } from '../server/services/arabic-shape.js';
import { buildPdf } from '../server/services/canvas-pdf.js';
import '../server/services/pdf-unicode-font.js';
import { invoicePages } from '../server/services/invoice-pdf.js';

describe('Arabic in PDFs', () => {
  it('joins the letters and puts lam-alef together', () => {
    // فاتورة: ف initial, ا final, ت initial, و final, ر and ة isolated
    expect([...shapeArabic('فاتورة')].map((c) => c.codePointAt(0)!.toString(16))).toEqual(['fed3', 'fe8e', 'fe97', 'feee', 'fead', 'fe93']);
    expect(shapeArabic('لا')).toBe('\ufefb');
  });
  it('reverses Arabic, keeps numbers and Latin words in their order', () => {
    expect(visualOrder('رقم INV-1001')).toBe('INV-1001 مقر');
    expect(arabicForDrawing('الإجمالي 342.00 EGP').startsWith('342.00 EGP ')).toBe(true);
  });
  it('embeds a font for Arabic text instead of printing question marks', () => {
    const pdf = Buffer.from(buildPdf([{ width: 595, height: 842, prims: [{ t: 'text', x: 40, y: 40, lines: ['فاتورة رقم ١'], size: 14, font: 'sans', anchor: 'start', color: '#000000', lh: 18 }] }])).toString('latin1');
    expect(pdf).toContain('/CIDFontType2');
    expect(pdf).toContain('/ToUnicode');
    expect(pdf).not.toContain('(?????');
  });
  it('mirrors the Arabic invoice and prints Arabic words', () => {
    const d: any = {
      kind: 'invoice', inv_type: 'standard', credit_type: null, number: 'INV-1001', currency: 'EGP', issued_ymd: '2026-12-29', due_ymd: '2027-01-12', supply_auto: true,
      seller: { name: 'عيادة النور', street: '', postal_code: '', city: 'القاهرة', email: '' }, buyer: { name: 'أحمد علي', company: '', street: '', postal_code: '', city: '' },
      items: [{ name: 'كشف', qty: 1, price_cents: 30000, tax_rate: 14, unit: 'C62' }], tax_mode: 'standard',
      totals: { subtotal_cents: 30000, tax_cents: 4200, total_cents: 34200, groups: [{ rate: 14, net_cents: 30000, tax_cents: 4200 }] }, deductions: [], deducted_cents: 0, bank: { iban: '' }, notes: '', title: '',
    };
    const de = invoicePages(d, {});
    const ar = invoicePages(d, { lang: 'ar' });
    const texts = (p: any) => p.prims.filter((x: any) => x.t === 'text').map((x: any) => x.lines.join(' '));
    expect(texts(ar.pages[0])).toEqual(expect.arrayContaining(['رقم الفاتورة', 'الإجمالي المطلوب', '342.00 EGP', '29/12/2026']));
    expect(texts(de.pages[0])).toEqual(expect.arrayContaining(['Rechnung-Nr.', 'Gesamtbetrag', '342,00 EGP']));
    const title = (p: any) => p.prims.find((x: any) => x.t === 'text' && /RE-|INV-1001$/.test(x.lines[0]) && x.size === 20);
    expect(title(de.pages[0]).anchor).toBe('start');
    expect(title(ar.pages[0]).anchor).toBe('end');
  });
});
