import { col, h, p, row, section, type B, type SiteTemplate, type TemplatePage } from './site-templates-kit.js';
import { arCss, arHero, cardsGrid, checkCard, faqAr, finalCta, howItWorks, photoSplit, privacyAr, promiseStrip, reviewSlots, stepBar, stepHero, waLink, whatsappFloat } from './site-templates-ar-kit.js';

/**
 * Builder for the Arabic funnel templates: a template is written as its copy (headline, sections, steps, forms, follow-up
 * messages) and a look (palette, fonts, one of four hero layouts); this turns it into the gallery's template format with
 * pages, forms and draft workflows. Every template still gets its own words, photos, colours and automation.
 */

export type HeroStyle = 'photo' | 'split' | 'centered' | 'dark';
export interface Palette {
  brand: string;
  brand2: string;
  accent: string;
  soft: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
}

export type Sec =
  | ['split', { title: string; text: string; points?: string[]; img: string; rev?: boolean; button?: string; bg?: string }]
  | ['cards', string, string, [string, string, string][]]
  | ['how', string, [string, string][]]
  | ['reviews', string, string[]]
  | ['faq', [string, string][], string?]
  | ['compare', string, [string, string, string][]]
  | ['band', string, string];

export interface StepPage {
  slug: string;
  name: string;
  title: string;
  lead: string;
  /** form: a form step (key of `forms`); calendar: booking that leads to `next`; info: the last step */
  kind: 'form' | 'calendar' | 'info';
  form?: string;
  next?: string;
  cards?: [string, string[]][];
  button?: [text: string, waText: string];
  video?: boolean;
  /** what happens next, in order (thank-you and confirmation steps) */
  then?: [title: string, text: string][];
}

export interface FlowItem {
  /** a WhatsApp message (Meta template name + the same text as free message), an email, a pause */
  wa?: [template: string, text: string];
  mail?: [subject: string, paras: string[]];
  wait?: [number, 'minutes' | 'hours' | 'days'];
  workday?: string;
}

export interface Flows {
  label: string;
  /** tags set when the first form arrives */
  tags: string[];
  notify: [subject: string, body: string];
  task: string;
  welcome: [template: string, text: string];
  /** a nudge to finish step 2 when its form has not come in after a while */
  finish?: { after: number; tag: string; wa: [string, string] };
  /** the follow-up after the welcome; stops as soon as the contact carries `goal` */
  sequence: FlowItem[];
  goal: string;
  /** the second form: tag it, and sort hot leads by one field */
  qualify?: { form: string; tag: string; field: string; hot: string[]; notify: [string, string]; task?: string; extra?: B[] };
  /** a booking from the funnel's calendar */
  booked?: { wa: [string, string]; notify?: [string, string]; task?: string };
  replied: string;
  /** what the team does after a visit/meeting (status "showed") */
  after?: { wa: [string, string]; review?: boolean };
  noshow?: [string, string];
}

export interface ArSpec {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  palette: Palette;
  fonts: [heading: string, body: string];
  radius?: [number, number, number];
  hero: HeroStyle;
  steps: string[];
  landing: {
    seo: [title: string, description: string];
    eyebrow: string;
    title: string;
    lead: string;
    bullets: string[];
    img: string;
    formHeading: string;
    formNote?: string;
    promises: [string, string][];
    sections: Sec[];
    final: [title: string, text: string, button: string, waText: string];
    wa: string;
    /** a short line in a bar above everything (a real limit: places, days, a season) */
    urgency?: string;
    /** numbers or facts right under the hero (value, label) */
    trust?: [value: string, label: string][];
    /** what goes wrong today: cards with the problems, then one line that leads to the offer */
    pains?: { title: string; items: [title: string, text: string][]; bridge: string };
    /** the offer as a stack: what is included and what each part is worth, the price, the limit */
    offer?: { title: string; sub: string; items: [item: string, value: string][]; price: string; was?: string; note: string; button: string };
    /** risk reversal next to the offer */
    guarantee?: [title: string, text: string];
    /** the person behind the service (doctor, engineer, consultant) */
    expert?: { title: string; name: string; role: string; text: string; img: string; creds: string[] };
  };
  forms: Record<string, { name: string; fields: B[]; settings: B; next?: string }>;
  after: StepPage[];
  flows: Flows;
  footerNote?: string;
}

// --- form helpers -------------------------------------------------------------------------------------------------------

export const consentAr = (): B => ({ id: 'c1', type: 'consent', name: 'consent', required: true, label: 'موافق إنكم تتواصلوا معايا على واتساب والإيميل بخصوص طلبي، وأقدر أوقف الرسايل في أي وقت.' });
export const fld = (id: string, type: string, label: string, name: string, required = false, extra: B = {}): B => ({ id, type, label, name, required, ...extra });
export const sel = (id: string, label: string, name: string, options: string[], required = true): B => fld(id, 'select', label, name, required, { options });
export const radio = (id: string, label: string, name: string, options: string[], required = true): B => fld(id, 'radio', label, name, required, { options });
export const nameF = (label = 'الاسم'): B => fld('f1', 'text', label, 'first_name', true);
export const phoneF = (label = 'رقم الجوال (واتساب)', placeholder = '05xxxxxxxx'): B => fld('f2', 'phone', label, 'phone', true, { placeholder });
export const emailF = (required = false, label = 'الإيميل'): B => fld('f3', 'email', required ? label : `${label} (اختياري)`, 'email', required);

// --- hero layouts ---------------------------------------------------------------------------------------------------------

const bulletsMd = (b: string[]) => b.map((x) => `✓ ${x}`).join('\n\n');

function hero(spec: ArSpec): B[] {
  const L = spec.landing;
  const form = { type: 'form', form_id: 'form:lead', heading: L.formHeading };
  const note = L.formNote ? [p(L.formNote, { align: 'center', fs: { desktop: 84 }, color: 'token:muted' })] : [];
  const card = (o: B = {}) => ({ bg: '#ffffff', pad: 26, radius: 22, shadow: 'lg', color: 'token:text', ...o });
  switch (spec.hero) {
    case 'photo':
      return [arHero({ eyebrow: L.eyebrow, title: L.title, lead: L.lead, bullets: L.bullets, img: L.img, form: 'lead', formHeading: L.formHeading, formNote: L.formNote })];
    case 'split':
      // Light: words on the surface colour beside a tall photo, the form in a card that rises into the hero's lower edge.
      return [
        section(
          row(
            [
              col(6, [p(`**${L.eyebrow}**`, { fs: { desktop: 86 } }), h(L.title, 1), p(L.lead, { fs: { desktop: 114 } }), p(bulletsMd(L.bullets)), { type: 'button', text: L.formHeading, url: '#form' }], { valign: 'center' }),
              col(6, [{ type: 'image', src: L.img.replace('w=1800', 'w=1100'), alt: '', width: 100 }], { valign: 'center' }),
            ],
            { gap: 48, valign: 'center' },
          ),
          { anchor: 'hero', bg: 'token:surface', width: 'wide', pad_y: 72, r: { phone: { pad_y: 36 } } },
        ),
        section(row([col(12, [form, ...note], card())]), { anchor: 'form', width: 'narrow', pad_y: 0 }),
      ];
    case 'centered':
      // Photo under the brand colour, everything centred, the form below the promise in the same band.
      return [
        section(
          row([
            col(12, [
              p(`**${L.eyebrow}**`, { align: 'center', fs: { desktop: 86 } }),
              h(L.title, 1, { align: 'center' }),
              p(L.lead, { align: 'center', fs: { desktop: 114 } }),
              p(L.bullets.map((x) => `✓ ${x}`).join('   ·   '), { align: 'center', fs: { desktop: 98 } }),
            ]),
          ]),
          { anchor: 'hero', bg: 'token:brand', bg_image: L.img, bg_overlay: 60, color: '#ffffff', width: 'narrow', pad_y: 88, r: { phone: { pad_y: 44 } } },
        ),
        section(row([col(12, [form, ...note], card())]), { anchor: 'form', width: 'narrow', pad_y: 0 }),
      ];
    case 'dark':
      // No photo up top: big type on the deep brand colour, promises as a list, the form beside it.
      return [
        section(
          row(
            [
              col(7, [p(`**${L.eyebrow}**`, { fs: { desktop: 86 } }), h(L.title, 1), p(L.lead, { fs: { desktop: 114 } }), p(bulletsMd(L.bullets), { fs: { desktop: 104 } })], { valign: 'center' }),
              col(5, [form, ...note], card()),
            ],
            { gap: 44, valign: 'center' },
          ),
          { anchor: 'hero', bg: spec.palette.brand, color: '#ffffff', width: 'wide', pad_y: 92, r: { phone: { pad_y: 40 } } },
        ),
      ];
  }
}

/** Extra CSS per hero layout (on top of the shared Arabic look). */
function heroCss(style: HeroStyle, c: Palette): string {
  switch (style) {
    case 'split':
      return `#hero h1{color:${c.brand}}#hero .prose strong{background:${c.soft};color:${c.brand};border-color:transparent}#hero img{border-radius:28px;box-shadow:0 30px 60px -30px rgba(0,0,0,.45);aspect-ratio:4/5;object-fit:cover}#form{position:relative;z-index:2;margin-top:-46px;margin-bottom:24px}#form .col{border-top:5px solid ${c.accent}}`;
    case 'centered':
      return `#hero h1{max-width:20ch;margin-inline:auto}#form{position:relative;z-index:2;margin-top:-56px;margin-bottom:24px}`;
    case 'dark':
      return `#hero{background:radial-gradient(900px 500px at 85% 10%,${c.brand2},transparent 60%),${c.brand}!important}#hero h1{font-size:clamp(2.2rem,5vw,3.8rem)}#hero .prose strong{color:${c.accent};border-color:${c.accent}}`;
    default:
      return '';
  }
}

// --- sections ---------------------------------------------------------------------------------------------------------------

function sectionOf(sec: Sec, formTo: string): B {
  const s: any[] = sec;
  switch (s[0]) {
    case 'split': {
      const o = s[1];
      return photoSplit({ title: o.title, text: o.text, points: o.points, img: o.img, rev: o.rev, bg: o.bg, button: o.button ? [o.button, formTo] : undefined });
    }
    case 'cards':
      return cardsGrid(s[1], s[2], s[3]);
    case 'how':
      return howItWorks(s[1], s[2]);
    case 'reviews':
      return reviewSlots(s[1], s[2]);
    case 'faq':
      return faqAr(s[1], s[2]);
    case 'compare': {
      // Us next to the usual way, row by row (what changes for the customer).
      const rows = (s[2] as [string, string, string][]).map(([topic, usual, ours]) => `**${topic}**\n\n✗ ${usual}\n\n✓ ${ours}`);
      return section(
        [row([col(12, [h(s[1], 2, { align: 'center' })])]), row(rows.map((md) => col(Math.max(3, Math.floor(12 / Math.min(rows.length, 4))), [p(md)], { bg: '#ffffff', pad: 22, radius: 18, shadow: 'sm' })), { stack: 'tablet', valign: 'stretch', gap: 20 })],
        { anchor: 'compare', pad_y: 76, bg: 'token:surface' },
      );
    }
    default:
      return section(row([col(12, [h(s[1], 2, { align: 'center' }), p(s[2], { align: 'center', fs: { desktop: 110 } })])]), { anchor: 'band', bg: 'token:brand', color: '#ffffff', width: 'narrow', pad_y: 60 });
  }
}

function stepPage(spec: ArSpec, st: StepPage, n: number): TemplatePage {
  const blocks: B[] = [stepBar(n, spec.steps), stepHero(st.title, st.lead)];
  const side = (st.cards ?? []).map(([t, items]) => checkCard(t, items));
  const btn = st.button ? [{ type: 'button', text: st.button[0], url: waLink(st.button[1]), align: 'center' }] : [];
  if (st.kind === 'form') {
    blocks.push(section(row([col(side.length ? 7 : 12, [{ type: 'form', form_id: `form:${st.form}`, heading: '' }], { bg: '#ffffff', pad: 26, radius: 20, shadow: 'md' }), ...(side.length ? [col(5, [...side, ...btn])] : [])], { gap: 28, stack: 'tablet' }), { pad_y: 40, width: side.length ? 'normal' : 'narrow', bg: 'token:surface' }));
  } else if (st.kind === 'calendar') {
    blocks.push(section(row([col(side.length ? 8 : 12, [{ type: 'calendar', calendar_slug: '', title: st.name, next_page: `page:${st.next}` }], { bg: '#ffffff', pad: 18, radius: 22, shadow: 'md' }), ...(side.length ? [col(4, [...side, ...btn])] : [])], { gap: 28, stack: 'tablet' }), { pad_y: 40, width: 'wide', bg: 'token:surface' }));
  } else {
    blocks.push(section(row(side.map((c, i) => col(Math.floor(12 / Math.max(side.length, 1)), i === side.length - 1 ? [c, ...btn] : [c])), { gap: 28, stack: 'tablet' }), { pad_y: 48, width: 'normal', bg: 'token:surface' }));
    if (st.video) blocks.push(section(row([col(12, [{ type: 'video', url: '', title: st.name }])]), { width: 'normal', pad_y: 32 }));
  }
  if (st.then?.length) blocks.push(howItWorks('الخطوات الجاية', st.then));
  blocks.push(whatsappFloat(spec.landing.wa));
  return { name: st.name, slug: st.slug, seo: { title: `${st.name} – {{firma}}`, noindex: true }, blocks };
}

// --- automations -------------------------------------------------------------------------------------------------------------

/** Email body in Arabic, right to left. */
export const mailAr = (paras: string[]) =>
  `<div dir="rtl" style="direction:rtl;text-align:right;font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.9;color:#1f2937">${paras.map((x) => `<p style="margin:0 0 14px">${x}</p>`).join('')}</div>`;
const waStep = (template: string, body: string): B => ({ type: 'whatsapp_send', mode: 'auto', template, language: 'ar', values: { '1': '{{contact.first_name|}}' }, body });
const goal = (tag: string): B => ({ type: 'goal', conditions: [{ field: 'tag', op: 'has', value: tag }], match: 'all' });

function workflowsOf(f: Flows): NonNullable<SiteTemplate['workflows']> {
  const seq: B[] = [];
  for (const it of f.sequence) {
    if (it.wait) seq.push({ type: 'wait', amount: it.wait[0], unit: it.wait[1] });
    if (it.workday) seq.push({ type: 'wait', mode: 'weekday', days: ['sun', 'mon', 'tue', 'wed', 'thu'], time: it.workday });
    if (it.wa) seq.push(goal(f.goal), waStep(it.wa[0], it.wa[1]));
    if (it.mail) seq.push(goal(f.goal), { type: 'send_email', isHtml: true, subject: it.mail[0], body: mailAr(it.mail[1]) });
  }
  const out: NonNullable<SiteTemplate['workflows']> = [
    {
      key: 'nurture',
      name: `${f.label}: متابعة الطلب`,
      trigger: { type: 'form.submitted', config: { form_id: 'form:lead' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: f.tags },
        { type: 'notify', subject: f.notify[0], body: f.notify[1] },
        { type: 'create_task', title: f.task, due_in_days: 0 },
        waStep(f.welcome[0], f.welcome[1]),
        ...(f.finish ? [{ type: 'wait', amount: f.finish.after, unit: 'minutes' }, { type: 'if', match: 'all', conditions: [{ field: 'tag', op: 'not_has', value: f.finish.tag }], then: [waStep(f.finish.wa[0], f.finish.wa[1])], else: [] }] : []),
        ...seq,
        goal(f.goal),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
  ];
  if (f.qualify) {
    const q = f.qualify;
    out.push({
      key: 'qualify',
      name: `${f.label}: تصنيف الليد بعد الأسئلة`,
      trigger: { type: 'form.submitted', config: { form_id: `form:${q.form}` } },
      steps: [
        { type: 'add_tag', tags: [q.tag] },
        { type: 'if', match: 'any', conditions: q.hot.map((v) => ({ field: `contact.custom.${q.field}`, op: 'equals', value: v })), then: [{ type: 'add_tag', tags: ['ليد-ساخن'] }, { type: 'notify', subject: q.notify[0], body: q.notify[1] }], else: [{ type: 'add_tag', tags: ['ليد-دافي'] }] },
        ...(q.task ? [{ type: 'create_task', title: q.task, due_in_days: 1 }] : []),
        ...(q.extra ?? []),
      ],
    });
  }
  if (f.booked) {
    out.push({
      key: 'booked',
      name: `${f.label}: الحجز اتأكد`,
      trigger: { type: 'appointment.booked', config: {} },
      steps: [
        { type: 'add_tag', tags: [f.goal] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        waStep(f.booked.wa[0], f.booked.wa[1]),
        ...(f.booked.notify ? [{ type: 'notify', subject: f.booked.notify[0], body: f.booked.notify[1] }] : []),
        ...(f.booked.task ? [{ type: 'create_task', title: f.booked.task, due_in_days: 0 }] : []),
      ],
    });
  }
  out.push({
    key: 'replied',
    name: `${f.label}: العميل رد ← وقف الرسايل الأوتوماتيك`,
    trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
    steps: [{ type: 'add_tag', tags: ['رد-على-واتساب'] }, { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' }, { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: f.replied }],
  });
  if (f.noshow) out.push({ key: 'noshow', name: `${f.label}: ماجاش في الميعاد`, trigger: { type: 'appointment.status_changed', config: { status: 'noshow' } }, steps: [{ type: 'wait', amount: 1, unit: 'hours' }, waStep(f.noshow[0], f.noshow[1]), { type: 'create_task', title: 'تابع مع {{contact.name}}: فوّت الميعاد', due_in_days: 1 }] });
  if (f.after) out.push({ key: 'after', name: `${f.label}: بعد الزيارة`, trigger: { type: 'appointment.status_changed', config: { status: 'showed' } }, steps: [{ type: 'wait', amount: 3, unit: 'hours' }, waStep(f.after.wa[0], f.after.wa[1]), ...(f.after.review ? [{ type: 'wait', mode: 'weekday', days: ['sun', 'mon', 'tue', 'wed', 'thu'], time: '12:00' }, { type: 'review_request', channel: 'email' }] : [])] });
  return out;
}

// --- conversion sections (v2) ---------------------------------------------------------------------------------------------------

const htmlEsc = (x: string) => x.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch);

/** A thin bar above the page with the one real limit (places this week, end of a season). */
const urgencyBar = (text: string): B => ({ type: 'html', html: `<div class="fx-bar" role="note"><span class="fx-dot" aria-hidden="true"></span>${htmlEsc(text)}</div>` });

/** Facts under the hero as large numbers. */
const trustBar = (items: [string, string][]): B =>
  section(row([col(12, [{ type: 'stats', items: items.map(([value, label]) => ({ value, label })) }])]), { anchor: 'trust', pad_y: 34, bg: 'token:bg' });

/** The problems the visitor has today, then the bridge to the offer. */
const painsSection = (o: NonNullable<ArSpec['landing']['pains']>): B =>
  section(
    [
      row([col(12, [h(o.title, 2, { align: 'center' })])]),
      row(o.items.map(([t, x]) => col(Math.max(3, Math.floor(12 / Math.min(o.items.length, 4))), [p(`**${t}**\n\n${x}`)])), { stack: 'tablet', valign: 'stretch', gap: 18 }),
      row([col(12, [p(`**${o.bridge}**`, { align: 'center', fs: { desktop: 118 } })])]),
    ],
    { anchor: 'pains', pad_y: 76, bg: 'token:bg' },
  );

/** The offer: what is included with its worth on one side, the price card with the button and the limit on the other. */
const offerSection = (o: NonNullable<ArSpec['landing']['offer']>, formTo: string): B =>
  section(
    row(
      [
        col(7, [p('**العرض**', { fs: { desktop: 86 } }), h(o.title, 2), p(o.sub, { fs: { desktop: 108 } }), p(o.items.map(([i, v]) => `✓ **${i}**  ·  ${v}`).join('\n\n'), { fs: { desktop: 104 } })], { valign: 'center' }),
        col(5, [p('**سعر العرض**', { align: 'center', fs: { desktop: 92 } }), ...(o.was ? [p(`~~${o.was}~~`, { align: 'center', fs: { desktop: 110 }, color: 'token:muted' })] : []), h(o.price, 2, { align: 'center' }), { type: 'button', text: o.button, url: formTo, align: 'center' }, p(o.note, { align: 'center', fs: { desktop: 88 } })], { bg: '#ffffff', pad: 30, radius: 24, shadow: 'lg', valign: 'center' }),
      ],
      { gap: 40, valign: 'center', stack: 'tablet' },
    ),
    { anchor: 'offer', pad_y: 84, bg: 'token:surface', width: 'wide' },
  );

/** Risk reversal: a seal and two lines. */
const guaranteeSection = ([t, x]: [string, string]): B =>
  section(row([col(12, [{ type: 'html', html: '<div class="fx-seal" aria-hidden="true">✓</div>' }, h(t, 2, { align: 'center' }), p(x, { align: 'center', fs: { desktop: 106 } })])]), { anchor: 'guarantee', pad_y: 60, width: 'narrow', bg: 'token:bg' });

/** The person behind the service, with credentials. */
const expertSection = (o: NonNullable<ArSpec['landing']['expert']>, formTo: string): B =>
  photoSplit({ title: o.title, text: `**${o.name}**  ·  ${o.role}\n\n${o.text}`, points: o.creds, img: o.img, button: ['احجز مع الفريق', formTo], anchor: 'expert', bg: 'token:bg' });

/** On phones: a bar fixed at the bottom with the main action and WhatsApp. */
const stickyBar = (label: string, to: string, waText: string): B => ({
  type: 'html',
  html: `<div class="fx-sticky"><a class="fx-sticky-go" href="${htmlEsc(to)}">${htmlEsc(label)}</a><a class="fx-sticky-wa" href="${htmlEsc(waLink(waText))}" target="_blank" rel="noopener" aria-label="كلمنا واتساب">واتساب</a></div>`,
});

/** The extra look of the v2 sections. */
const v2Css = (c: Palette): string =>
  [
    `.fx-bar{background:${c.text};color:#fff;text-align:center;font-weight:700;font-size:.92em;padding:9px 14px;display:flex;gap:10px;justify-content:center;align-items:center}`,
    `.fx-dot{width:9px;height:9px;border-radius:50%;background:${c.accent};box-shadow:0 0 0 0 ${c.accent};animation:fxp 1.8s infinite}@keyframes fxp{70%{box-shadow:0 0 0 9px transparent}100%{box-shadow:0 0 0 0 transparent}}`,
    `#trust{border-bottom:1px solid var(--line)}#trust .stats b{color:${c.brand};font-weight:900}#trust .stats span{font-weight:600}`,
    `#pains .row:nth-child(2) .col{background:#fff;border:1px solid var(--line);border-top:4px solid #e5484d;border-radius:18px;padding:1.4em 1.3em}#pains .row:nth-child(2) strong::before{content:"✗ ";color:#e5484d}`,
    `#pains .row:last-child strong{color:${c.brand};font-size:1.1em}`,
    `#offer{background:linear-gradient(160deg,${c.soft},var(--c-surface,#fff))}#offer h2{font-weight:900}#offer .col:last-child{border:2px solid ${c.accent}}#offer .col:last-child h2{font-size:clamp(2.2rem,5vw,3.2rem);color:${c.brand};margin:.1em 0}`,
    `#offer del{opacity:.7}#offer .col:first-child strong{color:${c.brand}}#offer .btn{width:100%;justify-content:center;background:${c.accent};color:#fff}`,
    `.fx-seal{width:84px;height:84px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;font-size:2.4em;font-weight:900;color:#fff;background:${c.accent};box-shadow:0 0 0 8px ${c.soft}}`,
    `#guarantee{border-block:1px dashed var(--line)}`,
    `#expert img{border-radius:24px}#expert strong{color:${c.brand}}`,
    `.blk-testimonial blockquote::before{content:"★★★★★";display:block;color:#f5a623;letter-spacing:2px;margin-bottom:.4em}`,
    `.fx-sticky{display:none}@media (max-width:700px){.fx-sticky{display:flex;position:fixed;inset-inline:0;bottom:0;z-index:70;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;box-shadow:0 -8px 24px -12px rgba(0,0,0,.35)}.fx-sticky a{flex:1;text-align:center;font-weight:800;border-radius:12px;padding:13px 10px;text-decoration:none}.fx-sticky-go{background:${c.accent};color:#fff}.fx-sticky-wa{flex:0 0 34%!important;background:#25D366;color:#fff}.fx-wa{display:none}body{padding-bottom:72px}}`,
  ].join('');

// --- the template ---------------------------------------------------------------------------------------------------------------

export function buildArFunnel(spec: ArSpec): SiteTemplate {
  const L = spec.landing;
  const formTo = spec.hero === 'split' || spec.hero === 'centered' ? '#form' : '#hero';
  const c = spec.palette;
  const needsCal = spec.after.some((s) => s.kind === 'calendar');
  const landing: TemplatePage = {
    name: spec.steps[0],
    slug: 'start',
    seo: { title: L.seo[0], description: L.seo[1] },
    blocks: [
      ...(L.urgency ? [urgencyBar(L.urgency)] : []),
      stepBar(1, spec.steps),
      ...hero(spec),
      L.trust ? trustBar(L.trust) : promiseStrip(L.promises),
      ...(L.pains ? [painsSection(L.pains)] : []),
      ...L.sections.filter((x) => x[0] !== 'faq' && x[0] !== 'reviews').map((x) => sectionOf(x, formTo)),
      ...(L.expert ? [expertSection(L.expert, formTo)] : []),
      ...L.sections.filter((x) => x[0] === 'reviews').map((x) => sectionOf(x, formTo)),
      ...(L.offer ? [offerSection(L.offer, formTo)] : []),
      ...(L.guarantee ? [guaranteeSection(L.guarantee)] : []),
      ...L.sections.filter((x) => x[0] === 'faq').map((x) => sectionOf(x, formTo)),
      finalCta(L.final[0], L.final[1], L.final[2], L.final[3], formTo),
      whatsappFloat(L.wa),
      stickyBar(L.final[2], formTo, L.wa),
    ],
  };
  const [sm, md, lg] = spec.radius ?? [10, 16, 24];
  return {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    kind: 'funnel',
    lang: 'ar',
    description: spec.description,
    tags: spec.tags,
    tokens: { colors: { brand: c.brand, accent: c.accent, surface: c.surface, text: c.text, muted: c.muted, line: c.line }, fonts: { heading: spec.fonts[0], body: spec.fonts[1] }, radius: { sm, md, lg }, scale: { base: 17, ratio: 1.24 } },
    css: arCss(c) + heroCss(spec.hero, c) + v2Css(c),
    footer: { text: `© {{firma}} · جميع الحقوق محفوظة${spec.footerNote ? ` · ${spec.footerNote}` : ''}`, columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
    needs: needsCal ? ['calendar'] : [],
    legal: [],
    // The questions after the first form one at a time, like a short quiz (progress bar, big answer buttons).
    forms: Object.fromEntries(Object.entries(spec.forms).map(([k, f]) => [k, k === 'lead' ? f : { ...f, settings: { mode: 'typeform', ...f.settings } }])),
    pages: [landing, ...spec.after.map((st, i) => stepPage(spec, st, i + 2)), privacyAr()],
    workflows: workflowsOf(spec.flows),
  };
}

// --- v2 copy on top of a spec ------------------------------------------------------------------------------------------------------

/** The conversion parts of a template (offer, guarantee, problems, facts, the expert, objection answers, next steps per page). */
export interface Boost {
  urgency?: string;
  trust?: [string, string][];
  pains?: ArSpec['landing']['pains'];
  offer?: ArSpec['landing']['offer'];
  guarantee?: [string, string];
  expert?: ArSpec['landing']['expert'];
  /** replaces the template's FAQ (answers to the objections that stop people) */
  faq?: [string, string][];
  /** steps after the form: page slug → what happens next */
  then?: Record<string, [string, string][]>;
}

export function withBoost(spec: ArSpec, b: Boost): ArSpec {
  const { faq, then, ...landing } = b;
  const sections: Sec[] = faq ? spec.landing.sections.map((x) => (x[0] === 'faq' ? (['faq', faq, (x as any[])[2]] as Sec) : x)) : spec.landing.sections;
  return {
    ...spec,
    landing: { ...spec.landing, ...landing, sections },
    after: spec.after.map((st) => (then?.[st.slug] ? { ...st, then: then[st.slug] } : st)),
  };
}

/**
 * The same conversion parts on a template written by hand (the first Arabic funnels): urgency bar on top, problems after the
 * hero, the expert before the reviews, offer and guarantee before the FAQ, the sticky phone bar at the end, and their look.
 */
export function boostTemplate(t: SiteTemplate, b: Boost, colors: { brand: string; brand2: string; accent: string; soft: string; text?: string }, formTo = '#hero'): SiteTemplate {
  const c = { surface: '#fff', muted: '#64748b', line: '#e5e7eb', text: '#1f2937', ...colors } as Palette;
  const [first, ...rest] = t.pages;
  const blocks = [...first.blocks];
  const at = (anchor: string) => blocks.findIndex((x) => x.anchor === anchor);
  const insert = (i: number, ...xs: B[]) => blocks.splice(i < 0 ? blocks.length : i, 0, ...xs);
  if (b.pains) insert(Math.max(at('promises'), at('hero')) + 1, painsSection(b.pains));
  if (b.expert) insert(at('reviews'), expertSection(b.expert, formTo));
  const faqAt = () => (at('faq') >= 0 ? at('faq') : at('final'));
  if (b.offer) insert(faqAt(), offerSection(b.offer, formTo));
  if (b.guarantee) insert(faqAt(), guaranteeSection(b.guarantee));
  if (b.faq) {
    const i = at('faq');
    if (i >= 0) blocks[i] = sectionOf(['faq', b.faq], formTo);
  }
  if (b.urgency) blocks.unshift(urgencyBar(b.urgency));
  const fin = blocks.find((x) => x.anchor === 'final');
  const label = fin?.rows?.[0]?.cols?.[0]?.blocks?.find((x: B) => x.type === 'button')?.text ?? 'احجز الآن';
  const waText = String(blocks.find((x) => x.type === 'html' && /fx-wa/.test(x.html ?? ''))?.html ?? '').match(/text=([^"&]+)/)?.[1];
  blocks.push(stickyBar(label, formTo, waText ? decodeURIComponent(waText) : 'السلام عليكم'));
  const pages = [{ ...first, blocks }, ...rest.map((pg) => (b.then?.[pg.slug] ? { ...pg, blocks: [...pg.blocks.slice(0, -1), howItWorks('الخطوات الجاية', b.then[pg.slug]), ...pg.blocks.slice(-1)] } : pg))];
  return { ...t, pages, css: (t.css ?? '') + v2Css(c) };
}
