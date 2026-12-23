import { card, col, h, p, row, section, type B, type TemplatePage } from './site-templates-kit.js';

/**
 * Kit for the Arabic funnel templates (Arab market: Egypt and the Gulf). Same block format as the rest of the gallery, plus a few
 * patterns these funnels share: a step bar at the top of every funnel step, a hero with a photo under a brand-coloured gradient and
 * the form beside it, a floating WhatsApp button, review cards that say they are placeholders, and an Arabic privacy page.
 * Photos are Pexels images (free licence) set as section backgrounds: if one ever fails, the section keeps its colour.
 */

/** A Pexels photo as a background (large enough for a full-width hero). */
export const px = (id: number, w = 1800) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

/** Placeholder phone number for WhatsApp links: obviously not real, the notes after applying say to change it. */
export const WA = '966500000000';
export const waLink = (text: string) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

const ENT: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ENT[c] ?? c);

/** "Step 2 of 3" with the step names – shows visitors where they are in the funnel (an HTML block, styled by the template CSS). */
export function stepBar(current: number, labels: string[]): B {
  const items = labels
    .map((l, i) => `<li class="${i + 1 < current ? 'done' : i + 1 === current ? 'now' : ''}"><b>${i + 1 < current ? '✓' : i + 1}</b><span>${esc(l)}</span></li>`)
    .join('');
  return { type: 'html', html: `<nav class="fx-steps" aria-label="خطوات الحجز"><ol>${items}</ol></nav>` };
}

/** Floating WhatsApp button (bottom corner, every step of the funnel). */
export function whatsappFloat(text: string): B {
  const svg = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.6c-2 0-4-.6-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.7 5 2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.6.3-.8.3-1.4.2-1.6l-.6-.3Z"/></svg>';
  return { type: 'html', html: `<a class="fx-wa" href="${esc(waLink(text))}" target="_blank" rel="noopener" aria-label="كلمنا واتساب">${svg}<span>واتساب</span></a>` };
}

export interface ArHero {
  eyebrow: string;
  title: string;
  lead: string;
  bullets: string[];
  img: string;
  /** form key of the template (`form:<key>`) */
  form: string;
  formHeading: string;
  formNote?: string;
  note?: string;
}
/** Photo hero: headline, promise and check list on one side, the form in a white card on the other (stacks on phones, form second). */
export function arHero(o: ArHero): B {
  const left = [
    p(`**${o.eyebrow}**`, { fs: { desktop: 86 } }),
    h(o.title, 1),
    p(o.lead, { fs: { desktop: 116, phone: 106 } }),
    p(o.bullets.map((b) => `✓ ${b}`).join('\n\n'), { fs: { desktop: 104 } }),
    ...(o.note ? [p(o.note, { fs: { desktop: 86 } })] : []),
  ];
  const right = [{ type: 'form', form_id: `form:${o.form}`, heading: o.formHeading }, ...(o.formNote ? [p(o.formNote, { align: 'center', fs: { desktop: 84 }, color: 'token:muted' })] : [])];
  return section(row([col(7, left, { valign: 'center' }), col(5, right, { bg: '#ffffff', pad: 26, radius: 22, shadow: 'lg', color: 'token:text' })], { valign: 'center', gap: 44 }), {
    anchor: 'hero',
    bg: 'token:brand',
    bg_image: o.img,
    bg_overlay: 60,
    color: '#ffffff',
    width: 'wide',
    pad_y: 84,
    r: { phone: { pad_y: 40 } },
  });
}

/** Small hero for the later steps (no form): title, one line, optional badge. */
export const stepHero = (title: string, lead: string, o: B = {}): B =>
  section(row([col(12, [h(title, 1, { align: 'center' }), p(lead, { align: 'center', fs: { desktop: 112 } })])]), { anchor: 'step', bg: 'token:surface', width: 'narrow', pad_y: 56, ...o });

/** Facts in a strip under the hero (two to four short promises – what the business itself offers, no made-up figures). */
export const promiseStrip = (items: [big: string, small: string][]): B =>
  section(row(items.map(([big, small]) => col(Math.floor(12 / items.length), [p(`**${big}**`, { align: 'center', fs: { desktop: 118 } }), p(small, { align: 'center', fs: { desktop: 88 }, color: 'token:muted' })]))), { anchor: 'promises', pad_y: 30, bg: 'token:bg' });

/** Picture on one side (section background of a column card), text with a check list on the other. */
export function photoSplit(o: { title: string; text: string; points?: string[]; img: string; rev?: boolean; button?: [string, string]; anchor?: string; bg?: string }): B {
  const text = [h(o.title, 2), p(o.text), ...(o.points?.length ? [p(o.points.map((x) => `✓ ${x}`).join('\n\n'))] : []), ...(o.button ? [{ type: 'button', text: o.button[0], url: o.button[1] }] : [])];
  const pic = [{ type: 'image', src: o.img.replace('w=1800', 'w=1000'), alt: '', width: 100, radius: 20 }];
  return section(row([col(6, text, { valign: 'center' }), col(6, pic, { valign: 'center' })], { valign: 'center', gap: 48, rev: o.rev }), { anchor: o.anchor, pad_y: 80, bg: o.bg ?? 'token:bg' });
}

/** Grid of services or reasons: icon (a short symbol), title, one line. */
export const cardsGrid = (title: string, sub: string, items: [icon: string, title: string, text: string][], o: B = {}): B =>
  section(
    [row([col(12, [h(title, 2, { align: 'center' }), p(sub, { align: 'center', color: 'token:muted' })])]), row([col(12, [{ type: 'features', align: 'center', padding: 0, items: items.map(([icon, t, text]) => ({ icon, title: t, text })) }])])],
    { anchor: o.anchor ?? 'cards', pad_y: 80, bg: o.bg ?? 'token:surface' },
  );

/** Numbered steps ("how it works"). */
export const howItWorks = (title: string, items: [string, string][], o: B = {}): B =>
  section(row([col(12, [{ type: 'steps', heading: title, align: 'center', padding: 0, items: items.map(([t, text]) => ({ title: t, text })) }])]), { anchor: o.anchor ?? 'how', pad_y: 80, bg: o.bg ?? 'token:bg' });

/**
 * Review cards. Templates carry no invented reviews: the cards show how a real review will look and say so –
 * the owner replaces each with a real customer's words (name and city with their permission).
 */
export function reviewSlots(title: string, prompts: string[], o: B = {}): B {
  const cards = prompts.slice(0, 3).map((q) => col(4, [{ type: 'testimonial', quote: q, author: 'اكتب هنا اسم العميل ومدينته (بموافقته)', padding: 0 }], { bg: 'token:bg', pad: 26, radius: 18, shadow: 'sm' }));
  return section([row([col(12, [h(title, 2, { align: 'center' })])]), row(cards, { stack: 'tablet', valign: 'stretch' })], { anchor: 'reviews', pad_y: 80, bg: o.bg ?? 'token:surface' });
}

export const faqAr = (items: [string, string][], title = 'أسئلة بتتسأل كتير'): B =>
  section(row([col(12, [{ type: 'faq', heading: title, padding: 0, items: items.map(([q, a]) => ({ q, a })) }])]), { anchor: 'faq', width: 'narrow', pad_y: 72, bg: 'token:bg' });

/** Closing band in the brand colour: one line, a button back to the form, a WhatsApp button. */
export const finalCta = (title: string, text: string, button: string, waText: string, to = '#hero'): B =>
  section(row([col(12, [h(title, 2, { align: 'center' }), p(text, { align: 'center', fs: { desktop: 110 } }), { type: 'button', text: button, url: to, text2: 'كلمنا واتساب', url2: waLink(waText), align: 'center' }])]), {
    anchor: 'final',
    bg: 'token:brand',
    color: '#ffffff',
    width: 'narrow',
    pad_y: 76,
  });

/** A white card with a check list (what to bring, what happens next …). */
export const checkCard = (title: string, items: string[], o: B = {}) => card([h(title, 3), p(items.map((x) => `✓ ${x}`).join('\n\n'))], { bg: '#ffffff', pad: 28, radius: 20, shadow: 'md', ...o });

/** Privacy policy in Arabic, a starting text the owner completes (company name filled in). */
export const privacyAr = (): TemplatePage => ({
  name: 'سياسة الخصوصية',
  slug: 'privacy',
  seo: { title: 'سياسة الخصوصية – {{firma}}', noindex: true },
  blocks: [
    section(
      row([
        col(12, [
          h('سياسة الخصوصية', 1),
          p(
            'في **{{firma}}** بنحترم خصوصيتك. الصفحة دي بتوضح إيه البيانات اللي بنجمعها وبنستخدمها إزاي.\n\n' +
              '**البيانات اللي بنجمعها:** الاسم ورقم الموبايل والإيميل وأي تفاصيل بتكتبها في الفورم بنفسك.\n\n' +
              '**بنستخدمها في إيه:** عشان نتواصل معاك بخصوص طلبك، ونأكد مواعيدك، ونبعت لك رسايل متابعة على واتساب أو الإيميل. تقدر توقف الرسايل في أي وقت لما ترد بكلمة "إيقاف".\n\n' +
              '**مشاركة البيانات:** مابنبيعش بياناتك لحد. بنستخدم خدمات تقنية (زي الإيميل وواتساب للأعمال) عشان نوصل لك الرسايل بس.\n\n' +
              '**حقوقك:** تقدر تطلب نسخة من بياناتك أو تعديلها أو مسحها في أي وقت عن طريق التواصل معانا.\n\n' +
              '**للتواصل:** اكتب هنا الإيميل ورقم التليفون الرسمي للشركة.',
          ),
        ]),
      ]),
      { width: 'narrow', pad_y: 72 },
    ),
  ],
});

/**
 * The look shared by the Arabic funnels, coloured per template: hero gradient, step bar, cards, buttons, form card, floating WhatsApp.
 * It goes into the site's head code (Settings → Code), so the owner can change it.
 */
export function arCss(c: { brand: string; brand2: string; accent: string; soft: string }): string {
  return [
    `#hero.ov::before{background:linear-gradient(115deg,${c.brand} 0%,${c.brand2} 55%,rgba(0,0,0,.35) 100%);opacity:.9}`,
    `#hero h1{font-size:clamp(2rem,4.4vw,3.3rem);font-weight:900;line-height:1.3;margin-bottom:.35em}`,
    `#hero .prose strong{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:.25em .95em;font-weight:700}`,
    `#hero .form-card{border:0;box-shadow:none;padding:0;background:transparent}#hero .form-card h2{font-size:1.35rem;font-weight:800;margin-bottom:.6em;color:${c.brand}}`,
    `.pf .pf-next,.pf button[type=submit]{width:100%;background:${c.accent}!important;font-weight:800;font-size:1.08rem;min-height:54px;border-radius:14px}`,
    `.btn{font-weight:800;border-radius:999px;padding:.8em 1.7em;box-shadow:0 8px 22px -10px ${c.brand}}.btn.secondary{box-shadow:none}`,
    `#final .btn:not(.secondary){background:${c.accent};color:#fff}#final .btn.secondary{color:#fff;border-color:rgba(255,255,255,.7)}`,
    `#promises .col{border-inline-start:1px solid var(--line)}#promises .col:first-child{border:0}#promises strong{color:${c.brand};font-weight:900}`,
    `.feat{background:#fff;border:1px solid var(--line);border-radius:18px;padding:1.5em 1.4em;box-shadow:0 10px 30px -22px rgba(15,23,42,.5);transition:transform .2s}.feat:hover{transform:translateY(-3px)}`,
    `.feat .icon{display:inline-grid;place-items:center;width:2.6em;height:2.6em;border-radius:14px;background:${c.soft};color:${c.brand};font-size:1.25em;font-weight:900}`,
    `.feat h3{font-weight:800}.steps li::before{background:${c.brand};color:#fff;font-weight:900}`,
    `.blk-testimonial blockquote{font-style:normal;font-size:1.02em;line-height:1.9}.blk-testimonial footer{font-size:.78em;color:var(--muted);border-top:1px dashed var(--line);padding-top:.6em}`,
    `details{border-radius:14px!important}summary{font-weight:800}`,
    `.fx-steps{background:#fff;border-bottom:1px solid var(--line)}.fx-steps ol{list-style:none;display:flex;justify-content:center;gap:10px;margin:0 auto;padding:12px 16px;max-width:760px;flex-wrap:wrap}`,
    `.fx-steps li{display:flex;align-items:center;gap:8px;color:var(--muted);font-weight:700;font-size:.92em}.fx-steps li+li::before{content:"";width:28px;height:2px;background:var(--line)}`,
    `.fx-steps b{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--line);color:var(--text);font-size:.85em}`,
    `.fx-steps li.now{color:${c.brand}}.fx-steps li.now b{background:${c.brand};color:#fff}.fx-steps li.done b{background:${c.soft};color:${c.brand}}`,
    `.fx-wa{position:fixed;bottom:18px;inset-inline-start:18px;z-index:60;display:flex;align-items:center;gap:8px;background:#25D366;color:#fff;text-decoration:none;font-weight:800;border-radius:999px;padding:10px 16px 10px 12px;box-shadow:0 10px 26px -8px rgba(0,0,0,.45)}`,
    `.blk-html{padding:0}@media (max-width:640px){.fx-wa span{display:none}.fx-wa{padding:12px}.fx-steps span{display:none}}`,
  ].join('');
}
