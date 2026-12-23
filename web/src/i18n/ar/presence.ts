import type { Catalog } from '../registry';

/** Arabic – presence. Same message ids as en/presence.ts (German source text); anything missing falls back to English. */
export default {
  "online": "أونلاين",
  "Agentur": "الإيجنسي",
  "und": "و",
  "{name} hat hier gerade gespeichert.": "{name} لسه حافظ هنا.",
  "Neu laden": "إعادة تحميل",
  "Hinweis schließen": "تجاهل",
  "bearbeiten das gerade auch – stimmt euch ab, damit nichts überschrieben wird.": {
    "one": "بيعدل هنا برضه، اتفقوا مين هيحفظ عشان محدش يمسح شغل التاني.",
    "other": "بيعدلوا هنا برضه، اتفقوا مين هيحفظ عشان محدش يمسح شغل التاني."
  },
  "{name} – bearbeitet gerade": "{name} – بيعدل دلوقتي",
  "{name} – ist auch auf dieser Seite": "{name} – موجود في الصفحة دي برضه",
  "Auch auf dieser Seite": "موجودين في الصفحة دي برضه",
  "Team ist hier": "الفريق هنا",
  "Team ist hier: {n} Personen online": {
    "one": "الفريق هنا: شخص واحد أونلاين",
    "two": "الفريق هنا: شخصين أونلاين",
    "few": "الفريق هنا: {n} أشخاص أونلاين",
    "other": "الفريق هنا: {n} شخص أونلاين"
  },
  "Live-Zusammenarbeit ist in diesem Sub-Account ausgeschaltet.": "التعاون المباشر مقفول في الحساب الفرعي ده.",
  "Gerade ist niemand sonst online.": "مفيش حد تاني أونلاين دلوقتي.",
  "bearbeitet gerade": "بيعدل دلوقتي",
  "Zu {name} gehen": "روح لـ {name}",
  "Hingehen": "روح هناك",
  "Team im Menü zeigen": "اعرض الفريق في القائمة",
  "Mauszeiger anderer zeigen": "اعرض مؤشرات الناس التانية",
  "Nur auf Boards und Canvas": "في البوردات والـ Canvas بس",
  "Auf allen Seiten": "في كل صفحة",
  "Aus": "مقفول",
  "Unsichtbar – die anderen sehen mich nicht": "مخفي – الباقيين مش شايفيني",
  "Live-Zusammenarbeit in diesem Sub-Account": "التعاون المباشر في الحساب الفرعي ده",
  "Nur der Live-Zustand: kein Verlauf, keine Protokolle. Dein Mauszeiger geht nur an Leute, die ihre Zeiger auch teilen.": "الحالة المباشرة بس: مفيش سجل ولا لوجز. المؤشر بتاعك بيروح بس للناس اللي بيشاركوا مؤشرهم برضه.",
  "{names} sind hier": {
    "one": "{names} هنا",
    "other": "{names} هنا"
  },
  "{name} ist bei {where}": "{name} موجود في {where}",
  "Wer ist bei {where}: {names}": "مين موجود في {where}: {names}",
  "Wer ist auf dem Board": "مين موجود على البورد",
  "{name} (du)": "{name} (انت)",
  "{name} nicht mehr folgen": "وقف متابعة {name}",
  "{name} folgen – deine Ansicht geht mit": "تابع {name} – شاشتك هتتنقل تلقائي لنفس المكان",
  "Du folgst {name}": "بتتابع {name}",
  "Nicht mehr folgen": "وقف المتابعة"
} satisfies Catalog;
