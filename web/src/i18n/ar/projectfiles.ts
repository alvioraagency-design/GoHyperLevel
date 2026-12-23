import type { Catalog } from '../registry';

/** Arabic – projectfiles. Same message ids as en/projectfiles.ts (German source text); anything missing falls back to English. */
export default {
  "Dateien": "الملفات",
  "{n} Dateien": {
    "one": "{n} ملف",
    "other": "{n} ملفات"
  },
  "Gelöscht": "اتمسحت",
  "Herunterladen": "تحميل",
  "Löschen": "مسح",
  "„{path}“ endgültig löschen?": "تمسح “{path}” نهائيًا؟",
  "Noch keine Dateien. Claude legt hier Anweisungen und Wissensdateien eines Claude-Projekts oder Dateien aus einem Repo ab (MCP: ghl_import_claude_project, ghl_upload_files).": "مفيش ملفات لسه. Claude بيخزن هنا التعليمات وملفات المعرفة بتاعة مشروع Claude أو ملفات من repository (MCP: ghl_import_claude_project، ghl_upload_files)."
} satisfies Catalog;
