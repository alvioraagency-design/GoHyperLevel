import type { Catalog } from '../registry';

/** Arabic – gaps: only the roles panel (pages/RoleTemplates.tsx, Settings → Team) for now; the rest falls back to English. */
export default {
  'Rolle zugewiesen': 'الدور اتحدد',
  Rollen: 'الأدوار',
  'Vorlage übernehmen': 'استخدم قالب جاهز',
  'Aus Vorlage …': 'من قالب جاهز …',
  '+ Rolle': '+ دور',
  'Eine Rolle legt fest, welche Bereiche Mitglieder sehen und wo sie nur lesen dürfen. Änderst du die Rolle, gilt das sofort für alle mit dieser Rolle.': 'الدور بيحدد الأقسام اللي الأعضاء بيشوفوها وفين يقدروا يقروا بس. لو غيرت الدور، التغيير بيتطبق على طول على كل اللي واخدينه.',
  '{n} Personen': { zero: 'محدش', one: 'شخص واحد', two: 'شخصين', few: '{n} أشخاص', other: '{n} شخص' },
  lesen: 'قراءة',
  Zuweisen: 'تحديد',
  'Rolle „{n}“ löschen? Die Personen behalten ihre jetzigen Bereiche.': 'تمسح الدور “{n}”؟ الأشخاص هيفضل معاهم نفس الأقسام اللي عندهم دلوقتي.',
  'Rolle bearbeiten': 'تعديل الدور',
  'Neue Rolle': 'دور جديد',
  'z. B. Vertrieb': 'مثلاً المبيعات',
  Bereiche: 'الأقسام',
  'Nur lesen & Beschreibung': 'قراءة بس والوصف',
  'Nur lesen (nichts anlegen, ändern oder löschen)': 'قراءة بس (من غير إضافة أو تعديل أو مسح)',
  'Rolle zuweisen': 'تحديد الدور',
  'Die Bereiche der gewählten Mitglieder werden durch die der Rolle ersetzt. Admins haben immer alle Rechte.': 'الأقسام بتاعة الأعضاء اللي اخترتهم هتتبدل بأقسام الدور. الأدمن دايمًا معاهم كل الصلاحيات.',
} satisfies Catalog;
