import type { Catalog } from '../registry';

/** Arabic – spam. Same message ids as en/spam.ts (German source text); anything missing falls back to English. */
export default {
  "Spam": "سبام",
  "Belästigung": "إزعاج",
  "Sonstiges": "تاني",
  "Blockiert": "مقفول",
  "{m} Nachrichten, {c} Anrufe abgefangen": "اتوقف {m} رسالة و{c} مكالمة",
  "Blockierung aufgehoben": "اتلغى الحظر",
  "Entsperren": "إلغاء الحظر",
  "Als Spam markieren und Absender blockieren": "علّم كسبام واحظر المرسل",
  "Als Spam markieren & blockieren": "سبام وحظر",
  "Absender blockiert": "المرسل اتحظر",
  "Blockieren": "عنصر",
  "Neue Nachrichten dieses Absenders werden still archiviert – ohne Benachrichtigung und ohne Workflow. Anrufe werden abgewiesen. Die Konversation verschwindet aus dem Posteingang (Filter „Spam“).": "الرسايل الجديدة من المرسل ده بتتأرشف في صمت – من غير إشعار ومن غير أوتوميشن. والمكالمات بتترفض. المحادثة بتخرج من المحادثات (فلتر “سبام”).",
  "Grund": "السبب",
  "Notiz (optional)": "ملاحظة (اختياري)",
  "Rückgängig jederzeit mit „Entsperren“ in der Konversation.": "تقدر تتراجع في أي وقت بـ “إلغاء الحظر” في المحادثة."
} satisfies Catalog;
