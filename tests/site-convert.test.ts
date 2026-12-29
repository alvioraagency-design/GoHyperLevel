import { describe, expect, it } from 'vitest';
import { conversionCheck } from '../web/src/pages/site/convert';

let n = 0;
const sec = (blocks: any[], o: any = {}) => ({ id: `s${++n}`, type: 'section', ...o, rows: [{ id: `r${++n}`, cols: [{ id: `c${++n}`, span: 12, blocks }] }] });

describe('conversion check of a page draft', () => {
  it('flags what costs leads: no button up top, dead buttons, template text, two popups', () => {
    const r = conversionCheck([sec([{ id: 'h', type: 'heading', text: 'اكتب هنا العنوان', level: 2 }]), sec([{ id: 'b', type: 'button', text: 'x', url: '' }]), sec([], { popup: { trigger: 'exit' } }), sec([], { popup: { trigger: 'exit' } })] as any);
    const msgs = r.issues.map((i) => i.msg);
    expect(msgs).toContain('Im ersten Abschnitt fehlt ein Button oder Formular.');
    expect(msgs).toContain('1 Buttons führen nirgendwohin.');
    expect(msgs).toContain('Auf der Seite steht noch Platzhaltertext aus der Vorlage (1×).');
    expect(msgs).toContain('2 Popups auf einer Seite.');
    expect(r.issues.find((i) => i.msg.startsWith('Auf der Seite'))?.block).toBe('h');
    expect(r.score).toBeLessThan(40);
  });
  it('a page with form, trust, FAQ and WhatsApp scores high; a long form is still flagged', () => {
    const fields = [1, 2, 3, 4, 5, 6, 7].map((k) => ({ type: 'text', key: `k${k}` }));
    const r = conversionCheck([sec([{ id: 'h1', type: 'heading', text: 'عيادة', level: 1 }, { id: 'f', type: 'form', form_id: 'F' }]), sec([{ id: 't', type: 'testimonial', quote: 'حلو' }]), sec([{ id: 'q', type: 'faq', items: [] }]), sec([{ id: 'w', type: 'whatsapp', phone: '20100' }])] as any, [{ id: 'F', fields }]);
    expect(r.issues.map((i) => i.msg)).toEqual(['Das Formular hat 7 Felder.']);
    expect(r.issues[0].n).toBe(7);
    expect(r.score).toBe(93);
  });
});
