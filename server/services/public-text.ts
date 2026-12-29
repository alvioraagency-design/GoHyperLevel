/**
 * Texts that visitors read on public pages (site blocks, forms, the booking page) in the page's language. German is the
 * original wording and stays the fallback; English and Arabic are added so a site in those languages shows no German.
 * Keys are short ids; `pt(lang, key)` picks the text for the language (`ar-EG` → `ar`), falling back to German.
 */

export type PublicKey =
  | 'cd_units'
  | 'form_next'
  | 'form_back'
  | 'form_submit'
  | 'form_progress'
  | 'form_noscript'
  | 'form_thanks'
  | 'form_start'
  | 'form_enter'
  | 'form_example'
  | 'form_pick'
  | 'form_choose'
  | 'msg_req'
  | 'msg_email'
  | 'msg_num'
  | 'msg_min'
  | 'msg_max'
  | 'msg_err'
  | 'msg_file'
  | 'msg_ts_wait'
  | 'msg_ts_fail'
  | 'cal_title'
  | 'progress_label'
  | 'wa_missing'
  | 'cal_preview'
  | 'end_missing';

type Dict = Record<PublicKey, string | string[]>;

const DE: Dict = {
  cd_units: ['Tage', 'Std', 'Min', 'Sek'],
  form_next: 'Weiter',
  form_back: 'Zurück',
  form_submit: 'Absenden',
  form_progress: 'Fortschritt',
  form_noscript: 'Bitte JavaScript einschalten, um das Formular abzusenden.',
  form_thanks: 'Danke! Wir melden uns in Kürze.',
  form_start: 'Los geht’s',
  form_enter: 'Drücke',
  form_example: 'Beispiel-Formular',
  form_pick: 'Formular wählen',
  form_choose: 'Bitte wählen…',
  msg_req: 'Bitte ausfüllen.',
  msg_email: 'Bitte eine gültige E-Mail-Adresse angeben.',
  msg_num: 'Bitte eine Zahl angeben.',
  msg_min: 'Mindestens ',
  msg_max: 'Höchstens ',
  msg_err: 'Fehler',
  msg_file: ' ist größer als 5 MB',
  msg_ts_wait: 'Bitte kurz die Sicherheitsprüfung abwarten.',
  msg_ts_fail: 'Die Sicherheitsprüfung konnte nicht geladen werden. Bitte die Seite neu laden.',
  cal_title: 'Terminbuchung',
  progress_label: 'Schritte',
  wa_missing: 'WhatsApp-Nummer fehlt',
  cal_preview: 'Vorschau – hier erscheint der Kalender',
  end_missing: 'Enddatum fehlt',
};

const EN: Dict = {
  cd_units: ['Days', 'Hrs', 'Min', 'Sec'],
  form_next: 'Next',
  form_back: 'Back',
  form_submit: 'Submit',
  form_progress: 'Progress',
  form_noscript: 'Please turn on JavaScript to send the form.',
  form_thanks: 'Thank you! We will get back to you shortly.',
  form_start: 'Let’s go',
  form_enter: 'Press',
  form_example: 'Sample form',
  form_pick: 'Choose a form',
  form_choose: 'Please choose…',
  msg_req: 'Please fill this in.',
  msg_email: 'Please enter a valid email address.',
  msg_num: 'Please enter a number.',
  msg_min: 'At least ',
  msg_max: 'At most ',
  msg_err: 'Error',
  msg_file: ' is larger than 5 MB',
  msg_ts_wait: 'Please wait a moment for the security check.',
  msg_ts_fail: 'The security check could not load. Please reload the page.',
  cal_title: 'Book an appointment',
  progress_label: 'Steps',
  wa_missing: 'WhatsApp number missing',
  cal_preview: 'Preview – the calendar appears here',
  end_missing: 'End date missing',
};

const AR: Dict = {
  cd_units: ['يوم', 'ساعة', 'دقيقة', 'ثانية'],
  form_next: 'التالي',
  form_back: 'رجوع',
  form_submit: 'إرسال',
  form_progress: 'التقدم',
  form_noscript: 'من فضلك فعّل JavaScript عشان تقدر ترسل الفورم.',
  form_thanks: 'شكراً لك! هنتواصل معاك في أقرب وقت.',
  form_start: 'يلا نبدأ',
  form_enter: 'اضغط',
  form_example: 'فورم تجريبي',
  form_pick: 'اختار فورم',
  form_choose: 'اختار…',
  msg_req: 'من فضلك املأ الخانة دي.',
  msg_email: 'من فضلك اكتب إيميل صحيح.',
  msg_num: 'من فضلك اكتب رقم.',
  msg_min: 'على الأقل ',
  msg_max: 'بحد أقصى ',
  msg_err: 'حصل خطأ، حاول تاني',
  msg_file: ' حجمه أكبر من 5 ميجا',
  msg_ts_wait: 'لحظة واحدة لحد ما يخلص فحص الأمان.',
  msg_ts_fail: 'فحص الأمان ماحملش. من فضلك اعمل تحديث للصفحة.',
  cal_title: 'حجز موعد',
  progress_label: 'الخطوات',
  wa_missing: 'اكتب رقم الواتساب',
  cal_preview: 'معاينة – هنا هيظهر الكالندر',
  end_missing: 'تاريخ النهاية ناقص',
};

const BY_LANG: Record<string, Dict> = { de: DE, en: EN, ar: AR };

/** The base language of a tag (`ar-EG` → `ar`); unknown languages read German. */
export const baseLang = (lang: unknown): string => {
  const l = String(lang ?? '').split('-')[0].toLowerCase();
  return BY_LANG[l] ? l : 'de';
};

export function pt(lang: unknown, key: PublicKey): string {
  const v = (BY_LANG[baseLang(lang)] ?? DE)[key] ?? DE[key];
  return Array.isArray(v) ? v.join(' ') : v;
}
export function ptList(lang: unknown, key: PublicKey): string[] {
  const v = (BY_LANG[baseLang(lang)] ?? DE)[key] ?? DE[key];
  return Array.isArray(v) ? v : [v];
}

/** Messages the form's browser script shows (validation, file size, captcha), only when not German (the script has German built in). */
export function formMessages(lang: unknown): Record<string, string> | undefined {
  const l = baseLang(lang);
  if (l === 'de') return undefined;
  const k = (key: PublicKey) => pt(l, key);
  return { req: k('msg_req'), email: k('msg_email'), num: k('msg_num'), min: k('msg_min'), max: k('msg_max'), err: k('msg_err'), file: k('msg_file'), tsw: k('msg_ts_wait'), tsf: k('msg_ts_fail'), next: k('form_next'), submit: k('form_submit') };
}

/** The button and thank-you text a new form starts with, in the account's language. */
export function formDefaults(lang: unknown): { submit_text: string; thank_you: string } {
  return { submit_text: pt(lang, 'form_submit'), thank_you: pt(lang, 'form_thanks') };
}

/**
 * The text a form shows for its button or thank-you line: what the owner set, unless it is still the German default
 * every form used to start with and the page is in another language, then that language's default.
 */
export function formText(lang: unknown, stored: unknown, key: 'form_submit' | 'form_thanks'): string {
  const s = String(stored ?? '');
  if (!s || (s === DE[key] && baseLang(lang) !== 'de')) return pt(lang, key);
  return s;
}
