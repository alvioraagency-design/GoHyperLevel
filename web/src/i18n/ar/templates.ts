import type { Catalog } from '../registry';

/** Arabic – templates. Same message ids as en/templates.ts (German source text); anything missing falls back to English. */
export default {
  "Geladen: {forms} Formulare, {workflows} Workflows, {articles} Hilfe-Artikel, {routines} Routinen": "اتحمل: {forms} نموذج، {workflows} أوتوميشن، {articles} مقال مساعدة، {routines} روتين",
  "Nicht alles ging: {list}": "مش كل حاجة اشتغلت: {list}",
  "Vorlagen von {brand}": "قوالب من {brand}",
  "Fertige Startpakete für eine ganze Firma – mit einem Klick in einen Sub-Account geladen. Workflows kommen als Entwurf, Hilfe-Artikel als Entwurf.": "باكدجات بداية جاهزة لشركة كاملة – بتتحمل في حساب فرعي بضغطة واحدة. الأوتوميشن ومقالات المساعدة بتوصل كمسودات.",
  "hier geladen": "متحمل هنا",
  "{pipelines} Pipelines · {forms} Formulare · {workflows} Workflows · {templates} E-Mail-Vorlagen · {articles} Hilfe-Artikel · {dashboards} Dashboard · {routines} Routinen": "{pipelines} بايبلاين · {forms} نموذج · {workflows} أوتوميشن · {templates} قالب إيميل · {articles} مقال مساعدة · {dashboards} داشبورد · {routines} روتين",
  "In Sub-Account laden": "حمّل في الحساب الفرعي",
  "„{name}“ laden": "حمّل “{name}”",
  "Abbrechen": "إلغاء",
  "Lädt …": "جاري التحميل …",
  "Laden": "تحميل",
  "Fügt alles als Kopie hinzu. Bestehendes bleibt unverändert; ein leerer Sub-Account bekommt statt der Standard-Pipeline die drei Pipelines der Vorlage.": "بيضيف كل حاجة كنسخة. مفيش حاجة موجودة بتتغير؛ والحساب الفرعي الفاضي بياخد التلات بايبلاينز بتوع القالب بدل البايبلاين الافتراضي.",
  "Ziel-Sub-Account": "الحساب الفرعي المستهدف",
  "Workflows gleich aktivieren (sonst als Entwurf – empfohlen, bis E-Mail-Versand und Texte geprüft sind)": "شغّل الأوتوميشن على طول (وإلا كمسودات – ودي الأحسن لحد ما إرسال الإيميلات والرسايل يتراجع)",
  "Diese Vorlage ist hier schon geladen – ein zweites Mal legt alles doppelt an.": "القالب ده متحمل هنا قبل كده – لو حملته تاني كل حاجة هتتعمل مرتين.",
  "Pipelines": "البايبلاينز",
  "Formulare": "الفورمز",
  "Workflows": "الأوتوميشن"
} satisfies Catalog;
