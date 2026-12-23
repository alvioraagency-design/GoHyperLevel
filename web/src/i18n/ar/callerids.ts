import type { Catalog } from '../registry';

/** Arabic – callerids. Same message ids as en/callerids.ts (German source text); anything missing falls back to English. */
export default {
  "Bestätigungsanruf starten": "ابدأ مكالمة التحقق",
  "Bezeichnung (optional)": "الاسم (اختياري)",
  "Danach ist die Nummer als Absender wählbar. Kam kein Anruf, schließe das Fenster und starte es neu.": "بعدها الرقم ممكن يتختار كـ caller ID. لو مجاتش مكالمة، اقفل الشباك وابدأ تاني.",
  "Eigene Nummer als Absender": "رقمك الخاص كـ caller ID",
  "Eigene Nummer bestätigen": "تحقق من رقمك الخاص",
  "Erste Twilio-Nummer ({n})": "أول رقم Twilio ({n})",
  "Gespeichert": "اتحفظ",
  "Ich habe den Code eingegeben": "دخلت الكود",
  "Im Format +49…; die Nummer muss gerade erreichbar sein.": "بالشكل +49…؛ لازم الرقم يكون متاح دلوقتي.",
  "Nummer bestätigen": "تحقق من الرقم",
  "Nummer": "رقم",
  "Prüfen": "فحص",
  "Ruf mit deiner bestehenden Festnetz- oder Handynummer an, statt mit der Twilio-Nummer: Twilio ruft die Nummer einmal an, du tippst den angezeigten Code ein. Gilt für Browser-Telefon, Power-Dialer, Klick-Anruf und KI-Anrufe. Eingehende Anrufe auf diese Nummer laufen weiter wie bisher.": "اتصل برقم الأرضي أو الموبايل بتاعك بدل رقم Twilio: Twilio بيتصل بالرقم مرة واحدة وإنت بتكتب الكود اللي ظاهر. ده بيتطبق على تليفون المتصفح والـ power dialer والـ click-to-call ومكالمات الذكاء الاصطناعي. المكالمات الواردة على الرقم ده بتشتغل زي ما هي.",
  "Standard-Absender": "الـ caller ID الافتراضي",
  "Status": "الحالة",
  "Twilio ruft jetzt {n} an. Nimm ab und tippe diesen Code ein:": "Twilio بيتصل بـ {n} دلوقتي. رد واكتب الكود ده:",
  "bestätigt": "متأكد منه",
  "fehlgeschlagen": "فشل",
  "wartet auf Code {code}": "مستني الكود {code}",
  "z. B. Büro": "مثلًا: المكتب",
  "{n} als Absender entfernen?": "تشيل {n} من caller ID؟",
  "{n} entfernen": "شيل {n}"
} satisfies Catalog;
