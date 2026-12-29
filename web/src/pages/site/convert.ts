import { tr } from '../../i18n';
import { walk, type Block } from './model';

/**
 * Conversion check of a page draft, without a server or AI: what usually costs leads on Arabic landing pages
 * (no offer button up top, long forms, template text left in, no WhatsApp, nothing that builds trust, heavy on phones).
 * Messages are German message ids (the `sites` catalog), returned translated; `n` fills {n}.
 */
export interface ConvIssue {
  level: 'error' | 'warning' | 'info';
  msg: string;
  hint: string;
  n?: number;
  block?: string;
}

const CTA = new Set(['button', 'form', 'calendar', 'mobile_bar', 'whatsapp', 'product', 'store_product', 'store_products', 'pricing', 'cta', 'hero']);
const TRUST = new Set(['testimonial', 'rating', 'logos', 'before_after', 'stats']);
const PLACEHOLDER = /اكتب هنا|حط هنا|اكتب (العنوان|الرقم|اسم)|Lorem ipsum|Dein Text|Your text/i;

const textOf = (b: Block): string => {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(b)) {
    if (k === 'id' || k === 'type' || k === 'rows' || k === 'cols' || k === 'blocks') continue;
    if (typeof v === 'string') parts.push(v);
    else if (Array.isArray(v)) for (const it of v) if (it && typeof it === 'object') for (const x of Object.values(it)) if (typeof x === 'string') parts.push(x);
  }
  return parts.join(' ');
};
const hasCta = (n: Block): boolean => {
  let yes = false;
  walk([n], (b) => {
    if (CTA.has(b.type) && (b.type !== 'button' || String(b.url ?? '').trim())) yes = true;
  });
  return yes;
};

export function conversionCheck(blocks: Block[], forms: any[] = []): { score: number; issues: ConvIssue[] } {
  const issues: ConvIssue[] = [];
  const top = blocks.filter((b) => !(b.type === 'section' && b.popup));
  const all: Block[] = [];
  walk(blocks, (b) => all.push(b));
  const types = new Set(all.map((b) => b.type));

  if (!all.some((b) => CTA.has(b.type))) issues.push({ level: 'error', msg: 'Die Seite hat keinen Button und kein Formular.', hint: 'Füge oben einen Button oder ein Formular hinzu – ohne gibt es keine Anfragen.' });
  else if (top[0] && !hasCta(top[0])) issues.push({ level: 'error', msg: 'Im ersten Abschnitt fehlt ein Button oder Formular.', hint: 'Der Besucher soll das Angebot und den nächsten Schritt ohne Scrollen sehen.', block: top[0].id });

  const dead = all.filter((b) => b.type === 'button' && (!String(b.url ?? '').trim() || b.url === '#'));
  if (dead.length) issues.push({ level: 'error', msg: '{n} Buttons führen nirgendwohin.', hint: 'Verlinke sie auf das Formular (#form), WhatsApp oder die nächste Seite.', n: dead.length, block: dead[0].id });

  const left = all.filter((b) => b.type !== 'section' && PLACEHOLDER.test(textOf(b)));
  if (left.length) issues.push({ level: 'error', msg: 'Auf der Seite steht noch Platzhaltertext aus der Vorlage ({n}×).', hint: 'Ersetze jeden Platzhalter durch deine echten Angaben, bevor die Seite online geht.', n: left.length, block: left[0].id });

  for (const b of all.filter((x) => x.type === 'form')) {
    const f = forms.find((x) => x.id === b.form_id);
    const count = Array.isArray(f?.fields) ? f.fields.filter((x: any) => x && x.type !== 'hidden' && x.type !== 'heading').length : 0;
    if (count > 5) {
      issues.push({ level: 'warning', msg: 'Das Formular hat {n} Felder.', hint: 'Frag zuerst nur Name und Telefon ab – jedes weitere Feld kostet Anfragen. Den Rest klärst du im Gespräch.', n: count, block: b.id });
      break;
    }
  }

  const wa = types.has('whatsapp') || types.has('mobile_bar') || all.some((b) => /wa\.me|whatsapp|api\.whatsapp/i.test(textOf(b)));
  if (!wa) issues.push({ level: 'warning', msg: 'Kein WhatsApp auf der Seite.', hint: 'In Ägypten und am Golf schreiben viele lieber auf WhatsApp: füge den WhatsApp-Button oder die Leiste unten am Handy hinzu.' });

  if (!all.some((b) => TRUST.has(b.type))) issues.push({ level: 'warning', msg: 'Nichts auf der Seite schafft Vertrauen.', hint: 'Zeig echte Kundenstimmen, eine Bewertung, Vorher-Nachher oder Logos deiner Kunden.' });
  if (!types.has('faq')) issues.push({ level: 'info', msg: 'Keine häufigen Fragen.', hint: 'Beantworte die drei Einwände, die du am häufigsten hörst (Preis, Dauer, Garantie).' });

  const h1 = all.filter((b) => b.type === 'heading' && Number(b.level ?? 2) === 1);
  if (!h1.length) issues.push({ level: 'warning', msg: 'Die Seite hat keine Hauptüberschrift (H1).', hint: 'Mach den Satz mit deinem Versprechen oben zur Überschrift der Stufe 1.', block: top[0]?.id });
  else if (h1.length > 1) issues.push({ level: 'info', msg: '{n} Hauptüberschriften (H1).', hint: 'Eine H1 pro Seite reicht – die anderen als H2.', n: h1.length, block: h1[1].id });

  const media = all.filter((b) => b.type === 'image' || b.type === 'gallery' || b.type === 'slider' || b.type === 'video').length + all.filter((b) => b.bg_image).length;
  const vids = all.filter((b) => b.bg_video);
  if (vids.length) issues.push({ level: 'warning', msg: 'Hintergrund-Video: am Handy schwer zu laden.', hint: 'Halte das Video unter 3 MB und kurz – oder nutze am Handy nur das Bild.', block: vids[0].id });
  if (media > 14) issues.push({ level: 'warning', msg: 'Viele Bilder ({n}) – die Seite wird am Handy langsam.', hint: 'Lass nur die Bilder, die verkaufen; der Rest kann raus.', n: media });

  const pops = blocks.filter((b) => b.type === 'section' && b.popup);
  if (pops.length > 1) issues.push({ level: 'warning', msg: '{n} Popups auf einer Seite.', hint: 'Ein Popup reicht – mehrere nerven und kosten Vertrauen.', n: pops.length, block: pops[1].id });
  const emptyVid = all.find((b) => b.type === 'video_popup' && !String(b.url ?? '').trim());
  if (emptyVid) issues.push({ level: 'warning', msg: 'Ein Video hat noch keinen Link.', hint: 'Trag den YouTube- oder Vimeo-Link ein, sonst bleibt der Block leer.', block: emptyVid.id });

  const long = all.find((b) => b.type === 'text' && String(b.text ?? '').length > 700);
  if (long) issues.push({ level: 'info', msg: 'Ein Textblock ist sehr lang.', hint: 'Teile ihn in kurze Absätze oder eine Liste – am Handy liest kaum jemand lange Blöcke.', block: long.id });
  if (top.length >= 6 && !types.has('mobile_bar')) issues.push({ level: 'info', msg: 'Lange Seite ohne feste Leiste am Handy.', hint: 'Die Leiste unten (Anrufen / WhatsApp / Buchen) bleibt beim Scrollen sichtbar.' });

  const cost = { error: 16, warning: 7, info: 2 } as const;
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + cost[i.level], 0));
  const t = tr('sites');
  return { score, issues: issues.map((i) => ({ ...i, msg: t(i.msg, { n: i.n ?? 0 }), hint: t(i.hint) })) };
}
