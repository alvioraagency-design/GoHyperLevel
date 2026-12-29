import { col, h, p, row, section, type B } from './site-templates-kit.js';
import { cardsGrid, faqAr, finalCta, howItWorks, photoSplit, promiseStrip, px, reviewSlots } from './site-templates-ar-kit.js';

/**
 * Ready Arabic sections for the page editor's section library (GoHighLevel / Elementor "blocks"): one click puts a designed
 * section on the page, every text and picture editable. The copy is neutral and marked where the owner fills in real facts –
 * no invented reviews, prices or numbers.
 */

export interface LibrarySection {
  key: string;
  label: string;
  group: string;
  section: B;
}

const S: LibrarySection[] = [
  {
    key: 'hero-center',
    label: 'هيرو في النص بزرارين',
    group: 'هيرو',
    section: section(row([col(12, [p('**عرض الشهر ده**', { align: 'center', fs: { desktop: 90 } }), h('اكتب هنا الوعد الأساسي اللي العميل عايزه', 1, { align: 'center' }), p('سطر واحد بيقول العميل هياخد إيه، وفي قد إيه، ومن غير إيه.', { align: 'center', fs: { desktop: 116 } }), { type: 'button', text: 'احجز دلوقتي', url: '#form', text2: 'كلمنا واتساب', url2: 'https://wa.me/', align: 'center' }, { type: 'rating', value: 5, label: 'اكتب هنا عدد تقييماتك الحقيقية', align: 'center' }])]), { bg: 'token:brand', color: '#ffffff', width: 'narrow', pad_y: 96, fx: { grad: { a: 'token:brand', b: '#0b1220', deg: 135 } } }),
  },
  {
    key: 'hero-split',
    label: 'هيرو بصورة جنب الكلام',
    group: 'هيرو',
    section: photoSplit({ title: 'اكتب هنا عنوان الصفحة', text: 'جملتين عن المشكلة اللي بتحلها وإزاي.', points: ['ميزة أولى', 'ميزة تانية', 'ميزة تالتة'], img: px(3184405), button: ['ابدأ دلوقتي', '#form'], anchor: 'hero' }),
  },
  {
    key: 'hero-video',
    label: 'هيرو بصورة خلفية (تقدر تحط فيديو)',
    group: 'هيرو',
    section: section(row([col(12, [h('اكتب هنا العنوان', 1, { align: 'center' }), p('سطر يشرح العرض.', { align: 'center', fs: { desktop: 114 } }), { type: 'button', text: 'احجز مكانك', url: '#form', align: 'center' }])]), { bg: 'token:text', bg_image: px(3184465), bg_overlay: 55, color: '#ffffff', pad_y: 120, width: 'narrow' }),
  },
  {
    key: 'trust-strip',
    label: 'شريط ثقة (3 وعود)',
    group: 'ثقة',
    section: promiseStrip([
      ['وعد أول', 'سطر صغير يشرحه'],
      ['وعد تاني', 'سطر صغير يشرحه'],
      ['وعد تالت', 'سطر صغير يشرحه'],
    ]),
  },
  {
    key: 'features-3',
    label: 'مميزات في 3 كروت',
    group: 'مميزات',
    section: cardsGrid('ليه تختارنا', 'سطر واحد تحت العنوان', [
      ['✓', 'ميزة أولى', 'جملة قصيرة عن الميزة.'],
      ['⚡', 'ميزة تانية', 'جملة قصيرة عن الميزة.'],
      ['🛡️', 'ميزة تالتة', 'جملة قصيرة عن الميزة.'],
    ]),
  },
  {
    key: 'icon-list-split',
    label: 'قايمة بأيقونات جنب صورة',
    group: 'مميزات',
    section: section(row([col(6, [h('هتاخد إيه معانا', 2), { type: 'icon_list', icon: 'check', padding: 0, items: [{ text: 'أول حاجة' }, { text: 'تاني حاجة' }, { text: 'تالت حاجة' }, { text: 'رابع حاجة' }] }], { valign: 'center' }), col(6, [{ type: 'image', src: px(7089020, 1000), alt: '', width: 100, radius: 20 }], { valign: 'center' })], { gap: 48, valign: 'center' }), { pad_y: 80 }),
  },
  {
    key: 'steps',
    label: 'الخطوات (إزاي بنشتغل)',
    group: 'مميزات',
    section: howItWorks('إزاي بنشتغل', [
      ['احجز', 'سيب بياناتك في دقيقة.'],
      ['نكلمك', 'نتواصل معاك ونفهم طلبك.'],
      ['ننفّذ', 'نبدأ ونتابع معاك لحد النهاية.'],
    ]),
  },
  {
    key: 'offer',
    label: 'العرض والسعر',
    group: 'بيع',
    section: section(row([col(7, [p('**العرض**'), h('اكتب اسم العرض', 2), { type: 'icon_list', icon: 'check', padding: 0, items: [{ text: 'بند أول وقيمته' }, { text: 'بند تاني وقيمته' }, { text: 'بند تالت وقيمته' }] }], { valign: 'center' }), col(5, [p('**سعر العرض**', { align: 'center' }), p('~~السعر قبل~~', { align: 'center', color: 'token:muted' }), h('السعر بعد', 2, { align: 'center' }), { type: 'button', text: 'احجز العرض', url: '#form', align: 'center', fx: { btn: { full: true, size: 'lg' } } }, p('اكتب هنا حد العرض الحقيقي (عدد أو تاريخ).', { align: 'center', fs: { desktop: 88 } })], { bg: '#ffffff', pad: 30, radius: 24, shadow: 'lg' })], { gap: 40, valign: 'center', stack: 'tablet' }), { bg: 'token:surface', pad_y: 84, width: 'wide' }),
  },
  {
    key: 'pricing',
    label: 'جدول أسعار (3 باقات)',
    group: 'بيع',
    section: section(row([col(12, [{ type: 'pricing', heading: 'الباقات', items: [{ name: 'الأساسية', price: 'السعر', features: 'بند\nبند', button_text: 'اختار', button_url: '#form' }, { name: 'الأكثر طلباً', price: 'السعر', features: 'بند\nبند\nبند', button_text: 'اختار', button_url: '#form' }, { name: 'المتكاملة', price: 'السعر', features: 'بند\nبند\nبند\nبند', button_text: 'اختار', button_url: '#form' }] }])]), { pad_y: 80 }),
  },
  {
    key: 'guarantee',
    label: 'الضمان',
    group: 'بيع',
    section: section(row([col(12, [{ type: 'icon', icon: 'shield', size: 64, circle: true, align: 'center' }, h('اكتب هنا الضمان', 2, { align: 'center' }), p('جملتين بتشيل الخوف من العميل.', { align: 'center' })])]), { width: 'narrow', pad_y: 64 }),
  },
  {
    key: 'reviews',
    label: 'آراء العملاء (أماكن فاضية لآراء حقيقية)',
    group: 'ثقة',
    section: reviewSlots('آراء عملائنا', ['حط هنا رأي عميل حقيقي عن النتيجة', 'حط هنا رأي عميل حقيقي عن التعامل', 'حط هنا رأي عميل حقيقي عن السرعة']),
  },
  {
    key: 'before-after',
    label: 'قبل وبعد',
    group: 'ثقة',
    section: section(row([col(12, [{ type: 'before_after', heading: 'شوف الفرق', before: px(3845126, 1200), after: px(3845125, 1200), before_label: 'قبل', after_label: 'بعد' }])]), { width: 'narrow', pad_y: 72 }),
  },
  {
    key: 'video',
    label: 'فيديو بيفتح في نافذة',
    group: 'ثقة',
    section: section(row([col(12, [{ type: 'video_popup', heading: 'اتفرج في دقيقة', url: '', image: px(3184360, 1400), title: 'فيديو تعريفي' }])]), { width: 'narrow', pad_y: 72 }),
  },
  {
    key: 'faq',
    label: 'أسئلة شائعة',
    group: 'أسئلة',
    section: faqAr([
      ['سؤال بيتسأل كتير؟', 'الإجابة في سطرين.'],
      ['سؤال تاني؟', 'الإجابة في سطرين.'],
      ['سؤال عن السعر أو المدة؟', 'الإجابة في سطرين.'],
    ]),
  },
  {
    key: 'contact-map',
    label: 'تواصل وخريطة',
    group: 'تواصل',
    section: section(row([col(5, [h('زورنا أو كلمنا', 2), { type: 'icon_list', padding: 0, items: [{ icon: 'pin', text: 'اكتب العنوان' }, { icon: 'phone', text: 'اكتب الرقم' }, { icon: 'clock', text: 'اكتب مواعيد العمل' }] }, { type: 'social', padding: 0, whatsapp: 'https://wa.me/' }], { valign: 'center' }), col(7, [{ type: 'map', address: 'القاهرة، مصر', height: 340, padding: 0 }])], { gap: 40, valign: 'center' }), { pad_y: 80, bg: 'token:surface' }),
  },
  {
    key: 'final-cta',
    label: 'دعوة أخيرة بزرار وواتساب',
    group: 'تواصل',
    section: finalCta('جاهز تبدأ؟', 'سطر يحفّز العميل ياخد الخطوة دلوقتي.', 'احجز دلوقتي', 'أهلاً، عايز أستفسر', '#form'),
  },
  {
    key: 'popup-offer',
    label: 'بوب أب عرض (لما الزائر يجي يخرج)',
    group: 'بوب أب',
    section: section(row([col(12, [h('استنى! خد العرض ده قبل ما تمشي', 2, { align: 'center' }), p('اكتب هنا العرض الحقيقي.', { align: 'center' }), { type: 'button', text: 'عايز العرض', url: '#form', align: 'center', fx: { btn: { full: true, size: 'lg' } } }])]), { width: 'narrow', pad_y: 40, bg: '#ffffff', popup: { trigger: 'exit', once: 'session' } }),
  },
];

export const SECTION_LIBRARY = S;
