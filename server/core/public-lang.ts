import type { App } from './app.js';
import { requestLang } from '../i18n/data.js';

/**
 * Language of the pages visitors and customers see (booking page, standalone form, invoice page and PDF, course portal …)
 * when the link itself names none (`?lang=`). Order: the link → the sub-account's `settings.public_lang` → PGHL_PUBLIC_LANG →
 * Arabic for a sub-account in an Arab time zone (Cairo, Riyadh, Dubai …) → German (the original texts).
 */
export type PublicLang = 'de' | 'en' | 'ar';
const OK = new Set<PublicLang>(['de', 'en', 'ar']);
const ARAB_TZ = new Set([
  'Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kuwait', 'Asia/Qatar', 'Asia/Bahrain', 'Asia/Muscat', 'Asia/Amman', 'Asia/Baghdad',
  'Asia/Beirut', 'Asia/Damascus', 'Asia/Aden', 'Asia/Gaza', 'Asia/Hebron', 'Africa/Tripoli', 'Africa/Tunis', 'Africa/Algiers',
  'Africa/Casablanca', 'Africa/Khartoum', 'Africa/Nouakchott', 'Indian/Comoro', 'Africa/Djibouti', 'Africa/Mogadishu',
]);

export function normLang(v: unknown): PublicLang | '' {
  const l = String(v ?? '').split('-')[0].toLowerCase() as PublicLang;
  return OK.has(l) ? l : '';
}

export function publicLang(app: App, locationId: string | null | undefined, explicit?: unknown): PublicLang {
  const direct = normLang(explicit);
  if (direct) return direct;
  const loc = locationId ? app.location(locationId) : undefined;
  const own = normLang(loc?.settings?.public_lang);
  if (own) return own;
  const env = normLang(process.env.PGHL_PUBLIC_LANG);
  if (env) return env;
  if (loc?.timezone && ARAB_TZ.has(loc.timezone)) return 'ar';
  // A page with no sub-account (an unknown site address): the operator's first sub-account decides.
  if (!locationId) {
    const first = app.db.get<{ timezone: string }>('SELECT timezone FROM locations ORDER BY created_at LIMIT 1');
    if (first?.timezone && ARAB_TZ.has(first.timezone)) return 'ar';
  }
  return 'de';
}

/**
 * Language for content the app writes into an account (starter texts, default names): Arabic when the person works in the Arabic
 * app (x-pghl-lang: ar) or the sub-account's visitor pages are Arabic; German otherwise (the original texts).
 */
export function contentLang(app: App, locationId: string | null | undefined): 'ar' | 'de' {
  const l = normLang(requestLang.getStore());
  if (l === 'ar') return 'ar';
  if (l === 'en' || l === 'de') return 'de';
  return publicLang(app, locationId) === 'ar' ? 'ar' : 'de';
}
