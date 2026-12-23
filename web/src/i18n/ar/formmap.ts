import type { Catalog } from '../registry';

/** Arabic – formmap. Same message ids as en/formmap.ts (German source text); anything missing falls back to English. */
export default {
  "Zusätzlich speichern in": "احفظ كمان في",
  "Firma, Deal oder eigenes Objekt des Kontakts": "شركة جهة الاتصال أو الصفقة أو كائن مخصص",
  "Nicht zusätzlich": "مش في أي مكان تاني",
  "Firma": "الشركة",
  "Deal": "الصفقة",
  "Feld": "الحقل",
  "Deal-Pipeline (für alle Deal-Felder)": "بايبلاين الصفقات (لكل حقول الصفقة)",
  "Stufe": "المرحلة",
  "Welcher Deal": "أنهي صفقة",
  "Immer ein neuer Deal": "صفقة جديدة دايمًا",
  "Offenen Deal des Kontakts ergänzen (sonst neu)": "ضيف على الصفقة المفتوحة لجهة الاتصال (وإلا صفقة جديدة)",
  "Welcher Datensatz": "أنهي سجل",
  "Neuer Datensatz (gleicher eindeutiger Wert: ergänzen)": "سجل جديد (لو نفس القيمة الفريدة: ضيف عليه)",
  "Zuletzt verknüpften Datensatz ergänzen (sonst neu)": "ضيف على آخر سجل مربوط (وإلا سجل جديد)",
  "Vorhandene Werte überschreiben (sonst nur leere Felder füllen)": "اكتب فوق القيم المحفوظة (وإلا املأ الفاضي بس)"
} satisfies Catalog;
