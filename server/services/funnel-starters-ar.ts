import type { Block } from './site-blocks.js';

/**
 * The starter pages of a new funnel or website (modules/funnels.ts TEMPLATES) for an Arabic account: same blocks, Arabic text,
 * no German legal pages (a privacy page instead).
 */
export const FUNNEL_STARTERS_AR: Record<string, { name: string; slug: string; blocks: Omit<Block, 'id'>[] }[]> = {
  leadmagnet: [
    {
      name: 'الرئيسية',
      slug: 'start',
      blocks: [
        { type: 'hero', heading: 'الدليل المجاني اللي هيوصلك لهدفك', subheading: 'سجّل بياناتك ويوصلك على إيميلك على طول.', button_text: '', button_url: '', align: 'center', bg: '#eff6ff' },
        { type: 'form', form_id: '', heading: 'احجز نسختك المجانية دلوقتي' },
        { type: 'features', heading: 'هتتعلم إيه', items: [{ icon: '🚀', title: 'بداية سريعة', text: 'أول نتيجة في 10 دقايق.' }, { icon: '🎯', title: 'خطة واضحة', text: 'خطوة بخطوة ومشروحة.' }, { icon: '💡', title: 'عملي', text: 'بأمثلة وقوالب جاهزة.' }] },
      ],
    },
    { name: 'شكراً', slug: 'shukran', blocks: [{ type: 'hero', heading: 'شكراً! 🎉', subheading: 'بص على إيميلك، الدليل في الطريق.', align: 'center' }] },
  ],
  booking: [
    {
      name: 'الحجز',
      slug: 'hagz',
      blocks: [
        { type: 'hero', heading: 'استشارة أولى مجانية', subheading: 'اختار المعاد اللي يناسبك.', align: 'center', bg: '#f0fdf4' },
        { type: 'calendar', calendar_slug: '' },
        { type: 'faq', heading: 'أسئلة بتتكرر', items: [{ q: 'الاستشارة بكام؟', a: 'ببلاش ومن غير أي التزام.' }, { q: 'بتاخد قد إيه؟', a: 'حوالي 30 دقيقة.' }] },
      ],
    },
  ],
  website: [
    {
      name: 'الرئيسية',
      slug: 'home',
      blocks: [
        { type: 'hero', heading: 'أهلاً بيك', subheading: 'بنساعدك تكسب عملاء أكتر.', button_text: 'تواصل معانا', button_url: '#kontakt', align: 'center' },
        { type: 'features', heading: 'خدماتنا', items: [{ icon: '⭐', title: 'خدمة 1', text: 'وصف قصير.' }, { icon: '⚡', title: 'خدمة 2', text: 'وصف قصير.' }, { icon: '🤝', title: 'خدمة 3', text: 'وصف قصير.' }] },
        { type: 'testimonial', quote: 'تعامل ممتاز!', author: 'عميل مبسوط' },
        { type: 'form', form_id: '', heading: 'تواصل معانا' },
      ],
    },
    { name: 'سياسة الخصوصية', slug: 'privacy', blocks: [{ type: 'heading', text: 'سياسة الخصوصية', level: 1 }, { type: 'text', text: 'اكتب هنا إزاي بتجمع بيانات العملاء وبتستخدمها.' }] },
  ],
  blank: [{ name: 'صفحة 1', slug: 'start', blocks: [{ type: 'hero', heading: 'العنوان', subheading: 'سطر تحت العنوان', align: 'center' }] }],
};
