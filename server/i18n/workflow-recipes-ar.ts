/**
 * Arabic versions of the ready-made workflows (recipes) offered under Workflows → New workflow, by recipe key: name and
 * steps in Arabic, with a WhatsApp step where the Arab market expects one. Used when the web app asks in Arabic
 * (header x-pghl-lang: ar); recipes without an entry here keep their own text.
 */
type Step = { type: string; [k: string]: unknown };
export interface ArRecipe {
  name: string;
  steps?: Step[];
}

const wa = (template: string, body: string): Step => ({ type: 'whatsapp_send', mode: 'auto', template, language: 'ar', values: { '1': '{{contact.first_name|}}' }, body });

export const WORKFLOW_RECIPES_AR: Record<string, ArRecipe> = {
  new_lead: {
    name: 'عميل جديد: ترحيب ومتابعة',
    steps: [
      { type: 'add_tag', tags: ['ليد'] },
      wa('lead_welcome', 'أهلاً {{contact.first_name|}} 👋\nوصلنا طلبك، وهنكلمك خلال 24 ساعة.\n{{location.name}}'),
      { type: 'send_email', purpose: 'transactional', subject: 'شكراً على طلبك يا {{contact.first_name|}}', body: 'أهلاً {{contact.first_name|}}،\n\nشكراً على رسالتك. هنرجع لك خلال 24 ساعة.\n\nمع التحية\n{{location.name}}' },
      { type: 'notify', subject: 'عميل جديد: {{contact.name}}', body: '{{contact.name}} ({{contact.email}}، {{contact.phone}}) ملأ فورم.' },
      { type: 'wait', amount: 2, unit: 'days' },
      { type: 'goal', conditions: [{ field: 'tag', op: 'has', value: 'موعد-محجوز' }] },
      wa('lead_followup', 'أهلاً {{contact.first_name|}}، تحب نحجز لك ميعاد؟ رد علينا هنا باليوم اللي يناسبك.'),
    ],
  },
  booked: {
    name: 'موعد محجوز: تاج + مهمة',
    steps: [
      { type: 'add_tag', tags: ['موعد-محجوز'] },
      { type: 'create_task', title: 'جهّز لموعد {{contact.name}}', due_in_days: 0 },
    ],
  },
  noshow: {
    name: 'ما حضرش الموعد: نحجز له تاني',
    steps: [
      wa('noshow_rebook', 'أهلاً {{contact.first_name|}}، افتقدناك النهارده 🙏 تحب نحجز لك ميعاد جديد؟'),
      { type: 'wait', amount: 1, unit: 'days' },
      { type: 'goal', conditions: [{ field: 'tag', op: 'has', value: 'موعد-محجوز' }] },
      { type: 'send_email', subject: 'نحجز لك ميعاد جديد؟', body: 'أهلاً {{contact.first_name|}}،\n\nمقدرناش نشوفك في ميعادك امبارح. لو حابب نحدد ميعاد جديد، رد على الإيميل ده أو كلمنا واتساب.\n\n{{location.name}}' },
    ],
  },
  review: {
    name: 'بعد الموعد: طلب تقييم',
    steps: [{ type: 'wait', amount: 2, unit: 'hours' }, { type: 'review_request', channel: 'email' }],
  },
  won: {
    name: 'صفقة اتقفلت: تحويله لعميل',
    steps: [
      { type: 'add_tag', tags: ['عميل'] },
      { type: 'remove_tag', tags: ['ليد'] },
      wa('client_welcome', 'أهلاً {{contact.first_name|}} 🎉 مبسوطين إننا هنشتغل سوا. أي سؤال، إحنا هنا.'),
      { type: 'send_email', subject: 'أهلاً بيك معانا', body: 'أهلاً {{contact.first_name|}}،\n\nمبسوطين جداً إننا هنشتغل سوا. هنتواصل معاك قريب بالخطوات الجاية.\n\n{{location.name}}' },
    ],
  },
  composio_event: {
    name: 'حدث من تطبيق: تاج + مهمة',
    steps: [
      { type: 'add_tag', tags: ['حدث-تطبيق'] },
      { type: 'create_task', title: 'راجع الحدث الجديد من {{event.app}} لـ {{contact.name}}', due_in_days: 0 },
    ],
  },
  abandoned_checkout: {
    name: 'سلسلة السلة المتروكة',
    steps: [
      { type: 'send_email', subject: 'نسيت حاجة في السلة؟', body: 'أهلاً {{contact.first_name|}}،\n\nلاحظنا إنك بدأت تشتري {{event.product_name}} ومكملتش. لو حصلت مشكلة في الدفع أو عندك سؤال، رد على الإيميل ده.\n\nتقدر تكمل من هنا: {{event.recovery_url}}\n\n{{location.name}}' },
      { type: 'wait', amount: 2, unit: 'days' },
      { type: 'goal', conditions: [{ field: 'tag', op: 'not_has', value: 'warenkorbabbruch' }] },
      wa('cart_reminder', 'أهلاً {{contact.first_name|}}، {{event.product_name}} لسه مستنيك 🛒\nتكمل الطلب من هنا: {{event.recovery_url}}'),
      { type: 'wait', amount: 3, unit: 'days' },
      { type: 'goal', conditions: [{ field: 'tag', op: 'not_has', value: 'warenkorbabbruch' }] },
      { type: 'send_email', subject: 'آخر تذكير بخصوص {{event.product_name}}', body: 'أهلاً {{contact.first_name|}}،\n\nده آخر تذكير مننا. لو لسه مهتم بـ {{event.product_name}}، الرابط لسه شغال: {{event.recovery_url}}\n\nولو قررت تأجل، مفيش مشكلة خالص.\n\n{{location.name}}' },
      { type: 'remove_tag', tags: ['warenkorbabbruch'] },
    ],
  },
  missed_call: {
    name: 'مكالمة فائتة: رسالة + مهمة رجوع',
    steps: [
      wa('missed_call', 'أهلاً {{contact.first_name|}}، آسفين فاتتنا مكالمتك. هنرجع لك في أقرب وقت، أو اكتب لنا هنا.\n{{location.name}}'),
      { type: 'create_task', title: 'اتصل بـ {{contact.name}} ({{contact.phone}})', due_in_days: 0 },
    ],
  },
  ticket_breach: {
    name: 'تجاوز وقت الخدمة: رفع الأولوية وتنبيه الفريق',
    steps: [
      { type: 'ticket_update', priority: 'raise', note: 'اتصعّد أوتوماتيك: عدّى الوقت المحدد للرد.', notify_owner: true },
      { type: 'notify', subject: 'تجاوز الوقت المحدد: تذكرة #{{event.ticket.number}}', body: '{{event.ticket.subject}}\n{{event.ticket.url}}' },
    ],
  },
  ticket_ack: {
    name: 'تذكرة جديدة: تأكيد الاستلام',
    steps: [{ type: 'send_email', subject: 'طلبك #{{event.ticket.number}}: {{event.ticket.subject}}', body: 'أهلاً {{contact.first_name|}}،\n\nوصلنا طلبك وبنشتغل عليه.\n\nمع التحية\n{{location.name}}' }],
  },
};
