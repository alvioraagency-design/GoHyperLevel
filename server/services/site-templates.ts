import type { Block } from './site-blocks.js';
import { cleanSiteSettings } from './site-settings.js';
import { SITE_TEMPLATE_CONTENT_AR } from '../i18n/site-templates-content-ar.js';
import { FUNNEL_TEMPLATES } from './site-templates-funnels.js';
import { AR_FUNNEL_TEMPLATES } from './site-templates-funnels-ar.js';
import { AR_MEDICAL_TEMPLATES } from './site-templates-ar-medical.js';
import { AR_ELEVATOR_TEMPLATES } from './site-templates-ar-elevators.js';
import { AR_REALESTATE_TEMPLATES } from './site-templates-ar-realestate.js';
import { AR_RECRUITMENT_TEMPLATES } from './site-templates-ar-recruitment.js';
import { AR_ERP_TEMPLATES } from './site-templates-ar-erp.js';
import { SITE_TEMPLATES } from './site-templates-sites.js';
import type { FormKind, SiteTemplate } from './site-templates-kit.js';

/**
 * Template gallery (pure): the list of templates, what the gallery shows about each, and how a template is turned into a site –
 * `settings` (design tokens, header, footer, menus) and blocks with the placeholders filled in (form, calendar, product, collections,
 * the site's name, dates for countdowns, links `page:<path>` → `page:<id>`).
 */

export const TEMPLATES: SiteTemplate[] = [...AR_FUNNEL_TEMPLATES, ...AR_MEDICAL_TEMPLATES, ...AR_ELEVATOR_TEMPLATES, ...AR_REALESTATE_TEMPLATES, ...AR_RECRUITMENT_TEMPLATES, ...AR_ERP_TEMPLATES, ...SITE_TEMPLATES, ...FUNNEL_TEMPLATES];
export const CATEGORIES = ['السوق العربي', 'Dienstleistung', 'Handwerk & Lokal', 'Gesundheit', 'Immobilien', 'Verkauf & Kurse', 'Events & Webinare', 'Lead-Funnel', 'Persönlich'];
export const templateOf = (id: unknown) => TEMPLATES.find((t) => t.id === id);

export function templateMeta(t: SiteTemplate) {
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    kind: t.kind,
    description: t.description,
    tags: t.tags,
    color: t.tokens.colors?.brand ?? '#2563eb',
    surface: t.tokens.colors?.surface ?? '#f3f4f6',
    pages: t.pages.map((p) => ({ name: p.name, slug: p.slug, legal: ['impressum', 'datenschutz', 'widerruf'].includes(p.slug) })),
    needs: t.needs,
    legal: t.legal,
    collections: (t.collections ?? []).map((c) => c.preset),
  };
}

export interface FormSpec {
  name: string;
  fields: Record<string, any>[];
  settings: Record<string, any>;
}
const consent = { id: 'f9', type: 'consent', label: 'Ich stimme der Verarbeitung meiner Daten gemäß Datenschutzerklärung zu.', name: 'consent', required: true };
/** Fields of the form the apply step creates when the account has none to use. */
export function formSpec(kind: FormKind | undefined, siteName: string, lang?: string): FormSpec {
  if (lang === 'ar') return formSpecAr(kind, siteName);
  const field = (id: string, type: string, label: string, name: string, required = false, extra: Record<string, any> = {}) => ({ id, type, label, name, required, ...extra });
  switch (kind) {
    case 'optin':
      return { name: `${siteName} – Anmeldung`, fields: [field('f1', 'text', 'Vorname', 'first_name', true), field('f3', 'email', 'E-Mail', 'email', true), consent], settings: { submit_text: 'Jetzt kostenlos sichern', thank_you: 'Danke! Schau in dein Postfach.' } };
    case 'registration':
      return { name: `${siteName} – Anmeldung`, fields: [field('f1', 'text', 'Vorname', 'first_name', true), field('f3', 'email', 'E-Mail', 'email', true), consent], settings: { submit_text: 'Kostenlos anmelden', thank_you: 'Danke! Du bekommst gleich eine E-Mail.' } };
    case 'application':
      return { name: `${siteName} – Bewerbung`, fields: [field('f1', 'text', 'Vorname', 'first_name', true), field('f2', 'text', 'Nachname', 'last_name', true), field('f3', 'email', 'E-Mail', 'email', true), field('f4', 'phone', 'Telefon', 'phone'), field('f5', 'textarea', 'Was ist dein Ziel? Was beschäftigt dich gerade?', 'message', true), consent], settings: { submit_text: 'Bewerbung absenden', thank_you: 'Danke für deine Bewerbung!' } };
    default:
      return {
        name: `${siteName} – Kontakt`,
        fields: [field('f1', 'text', 'Vorname', 'first_name', true), field('f2', 'text', 'Nachname', 'last_name'), field('f3', 'email', 'E-Mail', 'email', true), field('f4', 'phone', 'Telefon', 'phone'), field('f5', 'textarea', 'Ihre Nachricht', 'message', true), consent],
        settings: { submit_text: 'Nachricht senden', thank_you: 'Danke! Wir melden uns in Kürze.' },
      };
  }
}

/** The same forms in Arabic (phone first, e-mail optional where the Arab market writes on WhatsApp). */
function formSpecAr(kind: FormKind | undefined, siteName: string): FormSpec {
  const field = (id: string, type: string, label: string, name: string, required = false, extra: Record<string, any> = {}) => ({ id, type, label, name, required, ...extra });
  const consentAr = { id: 'f9', type: 'consent', label: 'موافق إنكم تتواصلوا معايا بخصوص طلبي، وأقدر أوقف الرسايل في أي وقت.', name: 'consent', required: true };
  const phone = (required = true) => field('f4', 'phone', 'رقم الموبايل (واتساب)', 'phone', required);
  switch (kind) {
    case 'optin':
      return { name: `${siteName} – تسجيل`, fields: [field('f1', 'text', 'الاسم', 'first_name', true), field('f3', 'email', 'الإيميل', 'email', true), phone(false), consentAr], settings: { submit_text: 'ابعتها لي مجاناً', thank_you: 'شكراً! بص على الإيميل.' } };
    case 'registration':
      return { name: `${siteName} – تسجيل`, fields: [field('f1', 'text', 'الاسم', 'first_name', true), field('f3', 'email', 'الإيميل', 'email', true), phone(false), consentAr], settings: { submit_text: 'سجّل مجاناً', thank_you: 'شكراً! هيوصلك إيميل حالاً.' } };
    case 'application':
      return { name: `${siteName} – تقديم`, fields: [field('f1', 'text', 'الاسم', 'first_name', true), phone(), field('f3', 'email', 'الإيميل', 'email', true), field('f5', 'textarea', 'هدفك إيه؟ وإيه اللي شاغلك دلوقتي؟', 'message', true), consentAr], settings: { submit_text: 'ابعت طلبك', thank_you: 'شكراً على طلبك!' } };
    default:
      return {
        name: `${siteName} – تواصل`,
        fields: [field('f1', 'text', 'الاسم', 'first_name', true), phone(), field('f3', 'email', 'الإيميل (اختياري)', 'email'), field('f5', 'textarea', 'رسالتك', 'message', true), consentAr],
        settings: { submit_text: 'ابعت الرسالة', thank_you: 'شكراً! هنرد عليك قريب.' },
      };
  }
}

/** Arabic fonts in place of the template's Latin ones (same character: serif → El Messiri, geometric → Alexandria, others → Cairo). */
const AR_FONT: Record<string, string> = { serif: 'ar_elmessiri', geometric: 'ar_alexandria', slab: 'ar_changa' };
const AR_KEEP = new Set(['id', 'slug', 'category', 'kind', 'type', 'url', 'url2', 'cta_url', 'src', 'image', 'href', 'css', 'tokens', 'form_id', 'calendar_slug', 'product_id', 'collection_id', 'preset', 'thanks', 'needs', 'form', 'legal']);
const arCache = new Map<string, SiteTemplate>();

/**
 * A German built-in template in Arabic: its texts through SITE_TEMPLATE_CONTENT_AR, right to left, Arabic fonts, and an Arabic
 * privacy page in place of the German legal pages (Impressum and Widerruf are German law). Arabic templates come back unchanged.
 */
/** Any data (a collection preset, its samples) with its known German texts in Arabic; `keep` names keys whose values stay as they are. */
export function arabicData<T>(v: T, keep: Set<string> = AR_KEEP): T {
  const walk = (x: any, key = ''): any => {
    if (typeof x === 'string') return keep.has(key) || /_(field|fields|dir)$/.test(key) ? x : (SITE_TEMPLATE_CONTENT_AR[x] ?? x);
    if (Array.isArray(x)) return x.map((y) => walk(y, key));
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y, k)]));
    return x;
  };
  return walk(v);
}

export function localizeTemplate(t: SiteTemplate, lang: string | undefined): SiteTemplate {
  if (lang !== 'ar' || t.lang) return t;
  const hit = arCache.get(t.id);
  if (hit) return hit;
  const dict = SITE_TEMPLATE_CONTENT_AR;
  const walk = (v: any, key = ''): any => {
    if (typeof v === 'string') return AR_KEEP.has(key) ? v : (dict[v] ?? v);
    if (Array.isArray(v)) return v.map((x) => walk(x, key === 'needs' || key === 'legal' || key === 'tags' ? key : ''));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, AR_KEEP.has(k) && typeof x !== 'string' ? x : walk(x, k)]));
    return v;
  };
  const german = new Set(['impressum', 'widerruf']);
  const drop = (list?: [string, string][]) => list?.filter(([, to]) => !german.has(to));
  const out = walk(t) as SiteTemplate;
  const fonts = t.tokens.fonts ?? {};
  const ar: SiteTemplate = {
    ...out,
    lang: 'ar',
    legal: [],
    tokens: { ...t.tokens, fonts: { heading: AR_FONT[String(fonts.heading)] ?? 'ar_cairo', body: 'ar_tajawal' } },
    pages: out.pages.filter((p) => !german.has(p.slug)),
    menu: drop(out.menu),
    footer: out.footer ? { ...out.footer, columns: out.footer.columns?.map((c) => ({ ...c, links: drop(c.links) ?? [] })) } : out.footer,
  };
  arCache.set(t.id, ar);
  return ar;
}

export interface Wiring {
  firma: string;
  form_id: string;
  calendar_slug: string;
  product_id: string;
  /** collection preset key → id of the collection created for the site */
  collections: Map<string, string>;
  /** page path → page id */
  pages: Map<string, string>;
  /** key of a template form (`form:<key>`) → id of the form created for it */
  forms?: Map<string, string>;
  /** template previews: the template's own form specs, shown as a form that sends nothing */
  previewForms?: Record<string, { name: string; fields: Record<string, any>[]; settings: Record<string, any> }>;
  now: Date;
}

/** The site's `settings` from the template (tokens, header, footer, menus); menus point at pages by id. */
export function settingsOf(t: SiteTemplate, w: Pick<Wiring, 'firma' | 'pages'>): Record<string, any> {
  const link = (to: string) => (w.pages.has(to) ? `page:${w.pages.get(to)}` : to.startsWith('#') || to.startsWith('http') ? to : '#');
  const items = (list: [string, string][] = []) => list.map(([label, to]) => ({ label, url: link(to) }));
  const brand = t.tokens.colors?.brand;
  const patch: Record<string, any> = {
    tokens: t.tokens,
    site_name: w.firma,
    header: t.header ? { enabled: true, brand: w.firma, cta_text: t.header.cta_text ?? '', cta_url: t.header.cta_url ? link(t.header.cta_url) : '#', sticky: !!t.header.sticky, search: !!t.search || !!t.header.search, menu: 'main', lang_switch: false } : { enabled: false },
    footer: { enabled: true, text: (t.footer?.text ?? '© {{firma}}').replace('{{firma}}', w.firma), columns: (t.footer?.columns ?? []).map((c) => ({ title: c.title, links: items(c.links) })) },
    menus: t.menu ? { main: items(t.menu) } : {},
    search: { enabled: !!t.search },
    ...(t.lang ? { languages: { default: t.lang, list: [] } } : {}),
    ...(t.css ? { head_code: `<style>${t.css}</style>` } : {}),
  };
  const s = cleanSiteSettings(patch, {});
  if (brand) s.color = brand;
  return s;
}

const DAY = 864e5;
const at19 = (d: Date, days: number) => {
  const x = new Date(d.getTime() + days * DAY);
  x.setUTCHours(17, 0, 0, 0); // 19:00 in Germany (summer time)
  return x.toISOString();
};

/** Blocks of a page with all placeholders filled in (deep copy; the template itself is never touched). */
export function wireBlocks(blocks: Block[], w: Wiring): Block[] {
  const text = (s: string) =>
    s
      .replace(/\{\{firma\}\}/g, w.firma)
      .replace(/\{\{in7days\}\}/g, at19(w.now, 7))
      .replace(/\{\{in30days\}\}/g, at19(w.now, 30))
      .replace(/^page:([a-z0-9-]+)$/, (m, slug: string) => (w.pages.has(slug) ? `page:${w.pages.get(slug)}` : m));
  const walk = (v: any): any => {
    if (typeof v === 'string') return text(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, any> = {};
      for (const [k, x] of Object.entries(v)) {
        if (k === 'form_id' && x === '') out[k] = w.form_id;
        else if (k === 'form_id' && typeof x === 'string' && x.startsWith('form:')) {
          out[k] = w.forms?.get(x.slice(5)) ?? '';
          const pv = !out[k] && w.previewForms?.[x.slice(5)];
          if (pv) out.preview_form = { fields: pv.fields, settings: { ...pv.settings, redirect_url: '' } };
        }
        else if (k === 'calendar_slug' && x === '') out[k] = w.calendar_slug;
        else if (k === 'product_id' && x === '') out[k] = w.product_id;
        else if (k === 'collection_id' && typeof x === 'string' && x.startsWith('preset:')) out[k] = w.collections.get(x.slice(7)) ?? '';
        else out[k] = walk(x);
      }
      return out;
    }
    return v;
  };
  return walk(blocks);
}
