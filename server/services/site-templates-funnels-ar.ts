import { col, h, p, row, section, type B, type SiteTemplate } from './site-templates-kit.js';
import { boostTemplate, type Boost } from './site-templates-ar-build.js';
import { MEDICAL_BOOSTS } from './site-templates-ar-boost-medical.js';
import { ELEVATOR_BOOSTS } from './site-templates-ar-boost-elevators.js';
import { REALESTATE_BOOSTS } from './site-templates-ar-boost-realestate.js';
import { RECRUITMENT_BOOSTS } from './site-templates-ar-boost-recruitment.js';
import { ERP_BOOSTS } from './site-templates-ar-boost-erp.js';
import { arCss, arHero, cardsGrid, checkCard, faqAr, finalCta, howItWorks, photoSplit, privacyAr, promiseStrip, px, reviewSlots, stepBar, stepHero, waLink, whatsappFloat } from './site-templates-ar-kit.js';

/**
 * Arabic funnel templates for the Arab market (Egypt and the Gulf): medical, elevators, real estate, services, recruitment.
 * Each is a real multi-step funnel – offer page with the first form, a second step (booking or qualifying questions), a
 * confirmation step – plus a privacy page, its own forms (in Arabic, sending people on to the next step) and follow-up
 * automations for WhatsApp and email that are created as drafts (they run once switched on and WhatsApp/email are connected).
 *
 * WhatsApp outside the 24-hour window only takes templates approved by Meta: every WhatsApp step names the template it uses
 * (e.g. `clinic_lead_welcome`, language `ar`) and carries the same text as a free message for when the customer has written first.
 */

const consent = (id = 'c1'): B => ({ id, type: 'consent', name: 'consent', required: true, label: 'موافق إنكم تتواصلوا معايا على واتساب والإيميل بخصوص طلبي، وأقدر أوقف الرسايل في أي وقت.' });
const field = (id: string, type: string, label: string, name: string, required = false, extra: B = {}): B => ({ id, type, label, name, required, ...extra });

/** Email body in Arabic, right to left (HTML so mail apps show it the right way round). Merge fields are escaped by the engine. */
const mail = (paras: string[]) =>
  `<div dir="rtl" style="direction:rtl;text-align:right;font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.9;color:#1f2937">${paras.map((x) => `<p style="margin:0 0 14px">${x}</p>`).join('')}</div>`;

/** WhatsApp step: free text inside the 24-hour window, otherwise the named Meta template (values = the template's {{1}}, {{2}} …). */
const wa = (template: string, body: string, values: Record<string, string> = { '1': '{{contact.first_name|}}' }): B => ({ type: 'whatsapp_send', mode: 'auto', template, language: 'ar', values, body });
const wait = (amount: number, unit: 'minutes' | 'hours' | 'days'): B => ({ type: 'wait', amount, unit });
/** Wait for the next working day (Sunday–Thursday, as in Egypt and Saudi Arabia) at a time. */
const nextWorkday = (time: string): B => ({ type: 'wait', mode: 'weekday', days: ['sun', 'mon', 'tue', 'wed', 'thu'], time });
const stopIfTag = (tag: string): B => ({ type: 'goal', conditions: [{ field: 'tag', op: 'has', value: tag }], match: 'all' });

// ===================================================================================================================== medical
const MED = { brand: '#0B6E79', brand2: '#0E8F8C', accent: '#F26B3A', soft: '#E3F4F3' };
const MED_STEPS = ['طلب الكشف', 'اختيار الميعاد', 'تأكيد الحجز'];

const medical: SiteTemplate = {
  id: 'ar-medical-clinic',
  name: 'فانل عيادة / مركز طبي: طلب كشف ← حجز ميعاد ← تأكيد',
  category: 'السوق العربي',
  kind: 'funnel',
  lang: 'ar',
  description: 'فانل 3 مراحل لعيادة أو مركز طبي: صفحة عرض فيها فورم قصير، بعدها صفحة اختيار الميعاد من الكالندر، وبعدها صفحة تأكيد بتجهز المريض للزيارة. معاه أوتوميشن واتساب وإيميل: رد فوري، متابعة لو محجزش، تأكيد الحجز، وطلب تقييم بعد الزيارة.',
  tags: ['طبي', 'عيادة', 'حجز', 'واتساب', 'عربي'],
  tokens: { colors: { brand: MED.brand, accent: MED.accent, surface: '#F3F8F8', text: '#10242A', muted: '#55666B', line: '#DCE7E8' }, fonts: { heading: 'ar_cairo', body: 'ar_tajawal' }, radius: { sm: 10, md: 16, lg: 24 }, scale: { base: 17, ratio: 1.24 } },
  css: arCss(MED),
  footer: { text: '© {{firma}} · جميع الحقوق محفوظة', columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
  needs: ['calendar'],
  legal: [],
  forms: {
    lead: {
      name: 'طلب كشف',
      next: 'booking',
      fields: [
        field('f1', 'text', 'اسمك', 'first_name', true, { placeholder: 'مثال: محمد أحمد' }),
        field('f2', 'phone', 'رقم الموبايل (واتساب)', 'phone', true, { placeholder: '01xxxxxxxxx' }),
        field('f3', 'select', 'محتاج كشف في إيه؟', 'custom.service', true, { options: ['باطنة', 'أطفال', 'نسا وتوليد', 'جلدية وتجميل', 'عظام', 'أسنان', 'مش متأكد، محتاج استشارة'] }),
        field('f4', 'radio', 'الوقت اللي يناسبك', 'custom.preferred_time', false, { options: ['الصبح', 'بعد الضهر', 'بالليل'] }),
        field('f5', 'email', 'الإيميل (اختياري، عشان يوصلك التأكيد)', 'email'),
        consent(),
      ],
      settings: { submit_text: 'احجز مكاني دلوقتي', thank_you: 'تمام! بنحوّلك لاختيار الميعاد…', tags: ['طلب-كشف'], carry: true },
    },
  },
  pages: [
    {
      name: 'طلب الكشف',
      slug: 'start',
      seo: { title: 'احجز كشفك مع استشاري – {{firma}}', description: 'احجز كشفك في دقيقة: ميعاد مؤكد، استشاري متخصص، ومتابعة على واتساب بعد الكشف.' },
      blocks: [
        stepBar(1, MED_STEPS),
        arHero({
          eyebrow: 'عرض أول زيارة',
          title: 'كشف مع استشاري متخصص… من غير طوابير ولا مواعيد بتتأجل',
          lead: 'املا الفورم في أقل من دقيقة، واختار الميعاد اللي يناسبك، وتعالى تلاقي الدكتور مستنيك في ميعادك.',
          bullets: ['ميعاد مؤكد في نفس الأسبوع', 'استشاري متخصص بيكشف بنفسه', 'متابعة مجانية على واتساب بعد الكشف'],
          img: px(39192382),
          form: 'lead',
          formHeading: 'احجز مكانك في دقيقة',
          formNote: 'بياناتك في أمان، ومش هنبعت لك غير اللي يخص حجزك.',
        }),
        promiseStrip([
          ['رد خلال 15 دقيقة', 'في مواعيد العمل'],
          ['مواعيد صباحي ومسائي', 'من السبت للخميس'],
          ['تذكير قبل الميعاد', 'على واتساب'],
          ['متابعة بعد الكشف', 'من غير مصاريف زيادة'],
        ]),
        photoSplit({
          title: 'زهقت من الانتظار في العيادات؟',
          text: 'تروح في ميعادك وتقعد ساعتين، ولما تدخل الكشف يخلص في خمس دقايق ومحدش يشرح لك حاجة. إحنا عاملين الحجز بشكل مختلف:',
          points: ['ميعاد بالدقيقة، مش "تعالى وخلاص"', 'وقت كافي تحكي فيه وتسأل براحتك', 'خطة علاج واضحة مكتوبة تاخدها معاك', 'رقم واتساب ترجع له لو عندك سؤال بعد الكشف'],
          img: px(39192395),
          button: ['احجز ميعادك', '#hero'],
        }),
        cardsGrid('التخصصات المتاحة', 'غيّر التخصصات دي باللي موجود عندك فعلاً', [
          ['✚', 'باطنة', 'تشخيص ومتابعة السكر والضغط والمعدة'],
          ['☺', 'أطفال', 'كشف ومتابعة نمو وتطعيمات'],
          ['♀', 'نسا وتوليد', 'متابعة حمل وسونار وكشف دوري'],
          ['✦', 'جلدية وتجميل', 'علاج حب الشباب والبشرة والشعر'],
          ['⟂', 'عظام', 'آلام الضهر والمفاصل والإصابات'],
          ['◡', 'أسنان', 'حشو وتنضيف وتقويم وزراعة'],
        ]),
        howItWorks('الحجز بياخد 3 خطوات بس', [
          ['املا الفورم', 'اسمك ورقمك والتخصص اللي محتاجه، في أقل من دقيقة.'],
          ['اختار ميعادك', 'هتشوف المواعيد الفاضية فعلاً وتختار اللي يناسبك.'],
          ['تعالى في ميعادك', 'هيوصلك تأكيد وتذكير على واتساب، وتلاقي الدكتور مستنيك.'],
        ]),
        photoSplit({
          title: 'تعرّف على الدكتور',
          text: 'اكتب هنا اسم الدكتور ودرجته العلمية وسنين خبرته وأهم الحالات اللي بيتعامل معاها. الناس بتحجز مع دكتور تعرفه، مش مع اسم مركز.',
          points: ['الشهادات والزمالات', 'المستشفيات اللي اشتغل فيها', 'اللغات اللي بيتكلمها'],
          img: px(7579831),
          rev: true,
          bg: 'token:surface',
        }),
        reviewSlots('رأي المرضى', [
          'هنا تجربة مريض حقيقي بكلامه: كان قلقان من إيه، وإيه اللي حصل في الكشف، وحاسس بإيه دلوقتي.',
          'هنا رأي تاني: سرعة الحجز، اهتمام الدكتور، والمتابعة بعد الكشف.',
          'هنا رأي تالت قصير. الآراء الحقيقية بالاسم والمدينة بتفرق جداً في الثقة.',
        ]),
        faqAr([
          ['الكشف بكام؟', 'اكتب هنا سعر الكشف أو قول إن التفاصيل بتوصل على واتساب أول ما الشخص يسجل. الوضوح في السعر بيقلل الأسئلة ويزود الحجز.'],
          ['أقدر ألغي أو أغير الميعاد؟', 'أكيد، ابعت لنا على واتساب قبل الميعاد بـ 3 ساعات على الأقل ونغيره لك.'],
          ['محتاج أجيب معايا إيه؟', 'أي تحاليل أو أشعة قديمة، وقايمة الأدوية اللي بتاخدها، والبطاقة.'],
          ['في مواعيد بالليل؟', 'أيوه، في مواعيد مسائية لحد الساعة 10 بالليل. اختار اللي يناسبك في الخطوة الجاية.'],
          ['بتقبلوا تأمين؟', 'اكتب هنا شركات التأمين اللي بتتعامل معاها، أو امسح السؤال لو مش بتقبل.'],
        ]),
        finalCta('صحتك مش مستاهلة تستنى أكتر', 'احجز النهارده وخلّي الدكتور يطمّنك.', 'احجز مكاني دلوقتي', 'أهلاً، عايز أحجز كشف'),
        whatsappFloat('أهلاً، عايز أستفسر عن الكشف'),
      ],
    },
    {
      name: 'اختيار الميعاد',
      slug: 'booking',
      seo: { title: 'اختار ميعادك – {{firma}}', noindex: true },
      blocks: [
        stepBar(2, MED_STEPS),
        stepHero('فاضل خطوة واحدة: اختار ميعادك', 'المواعيد اللي قدامك فاضية فعلاً. اختار اليوم والساعة، وهيوصلك التأكيد على طول.'),
        section(
          row(
            [
              col(8, [{ type: 'calendar', calendar_slug: '', title: 'اختيار الميعاد', next_page: 'page:confirmed' }], { bg: '#ffffff', pad: 18, radius: 22, shadow: 'md' }),
              col(4, [
                checkCard('ليه تحجز دلوقتي؟', ['المواعيد بتتحجز بسرعة خصوصاً بالليل', 'تذكير قبل الميعاد بيوم وبساعتين', 'تقدر تغير الميعاد على واتساب']),
                { type: 'button', text: 'مش لاقي ميعاد مناسب؟ كلمنا', url: waLink('أهلاً، مش لاقي ميعاد مناسب، ممكن تساعدوني؟'), align: 'center' },
              ]),
            ],
            { gap: 28, stack: 'tablet' },
          ),
          { pad_y: 40, width: 'wide', bg: 'token:surface' },
        ),
        whatsappFloat('أهلاً، محتاج مساعدة في اختيار الميعاد'),
      ],
    },
    {
      name: 'تأكيد الحجز',
      slug: 'confirmed',
      seo: { title: 'تم الحجز – {{firma}}', noindex: true },
      blocks: [
        stepBar(3, MED_STEPS),
        stepHero('تمام، ميعادك اتأكد ✅', 'هيوصلك تأكيد على واتساب والإيميل، وتذكير قبل الميعاد. شوف تحت إزاي تستعد للزيارة.'),
        section(
          row(
            [
              col(6, [checkCard('قبل ما تيجي', ['هات أي تحاليل أو أشعة قديمة', 'اكتب قايمة الأدوية اللي بتاخدها', 'اكتب الأسئلة اللي عايز تسألها للدكتور', 'اوصل قبل ميعادك بـ 15 دقيقة'])]),
              col(6, [checkCard('العنوان والمواعيد', ['اكتب هنا عنوان العيادة بالتفصيل وعلامة مميزة', 'مواعيد العمل: من السبت للخميس، اكتب الساعات', 'في جراج قريب؟ اكتبه هنا']), { type: 'button', text: 'افتح الموقع على الخريطة', url: 'https://maps.google.com', align: 'center' }]),
            ],
            { gap: 28, stack: 'tablet' },
          ),
          { pad_y: 48, width: 'normal', bg: 'token:surface' },
        ),
        section(row([col(12, [h('عندك سؤال قبل الميعاد؟', 2, { align: 'center' }), p('ابعت لنا على واتساب، وهنرد عليك في مواعيد العمل.', { align: 'center' }), { type: 'button', text: 'كلمنا واتساب', url: waLink('أهلاً، حجزت ميعاد وعندي سؤال'), align: 'center' }])]), { width: 'narrow', pad_y: 56 }),
        whatsappFloat('أهلاً، حجزت ميعاد وعندي سؤال'),
      ],
    },
    privacyAr(),
  ],
  workflows: [
    {
      key: 'nurture',
      name: 'طبي: متابعة طلب الكشف (واتساب + إيميل)',
      trigger: { type: 'form.submitted', config: { form_id: 'form:lead' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: ['طلب-كشف', 'ليد-جديد'] },
        { type: 'notify', subject: 'طلب كشف جديد: {{contact.name}}', body: '{{contact.name}} – {{contact.phone}}\nكلّمه خلال 15 دقيقة وأكد الميعاد لو محجزش من الكالندر.' },
        { type: 'create_task', title: 'كلّم {{contact.name}} وأكد ميعاد الكشف', due_in_days: 0 },
        wa('clinic_lead_welcome', 'أهلاً {{contact.first_name|}} 👋\nوصلنا طلبك للكشف في {{location.name}}.\nلو لسه ماختارتش الميعاد، تقدر تختاره من هنا: {{page:booking}}\nأو رد على الرسالة دي وإحنا نحجز لك.'),
        { type: 'send_email', purpose: 'transactional', isHtml: true, subject: 'وصلنا طلبك يا {{contact.first_name|}} 🌿', body: mail(['أهلاً {{contact.first_name|}}،', 'شكراً إنك اخترت {{location.name}}. طلبك وصلنا وفريقنا هيتواصل معاك قريب.', 'لو لسه ماحجزتش الميعاد، اختاره من هنا في أقل من دقيقة: {{page:booking}}', 'نشوفك قريب،<br>فريق {{location.name}}']) },
        wait(2, 'hours'),
        stopIfTag('حجز-مؤكد'),
        wa('clinic_lead_nudge', 'يا {{contact.first_name|}}، لسه في مواعيد فاضية النهارده وبكرة 👨‍⚕️\nتحب نحجز لك؟ رد بـ "أيوه" وقولنا الوقت اللي يناسبك.'),
        nextWorkday('11:00'),
        stopIfTag('حجز-مؤكد'),
        { type: 'send_email', isHtml: true, subject: 'إيه اللي هيحصل في أول زيارة؟', body: mail(['أهلاً {{contact.first_name|}}،', 'ناس كتير بتأجل الكشف عشان مش عارفة هتلاقي إيه. فحبينا نوضح:', '١- بتوصل وتلاقي ميعادك جاهز، من غير انتظار طويل.<br>٢- الدكتور بيسمعك ويكشف بنفسه، وبتاخد وقتك في الأسئلة.<br>٣- بتمشي ومعاك خطة علاج مكتوبة، ورقم واتساب للمتابعة.', 'احجز ميعادك من هنا: {{page:booking}}', 'فريق {{location.name}}']) },
        wait(2, 'days'),
        stopIfTag('حجز-مؤكد'),
        wa('clinic_lead_slots', 'صباح الخير يا {{contact.first_name|}} ☀️\nعندنا مواعيد فاضية الأسبوع ده. تحب نثبت لك ميعاد؟ ابعت لنا اليوم اللي يناسبك.'),
        wait(3, 'days'),
        stopIfTag('حجز-مؤكد'),
        wa('clinic_lead_last', 'يا {{contact.first_name|}}، دي آخر رسالة مننا بخصوص طلب الكشف 🙏\nلو حابب تحجز في أي وقت، رد هنا أو احجز من: {{page:booking}}'),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
    {
      key: 'booked',
      name: 'طبي: تأكيد الحجز ووقف المتابعة',
      trigger: { type: 'appointment.booked', config: {} },
      steps: [
        { type: 'add_tag', tags: ['حجز-مؤكد'] },
        { type: 'remove_tag', tags: ['ليد-جديد'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        wa('clinic_booking_confirmed', 'تمام يا {{contact.first_name|}} ✅\nميعادك في {{location.name}} اتأكد. هنبعت لك تذكير قبلها.\nلو حابب تغير الميعاد، رد على الرسالة دي.'),
        { type: 'send_email', purpose: 'transactional', isHtml: true, subject: 'ميعادك اتأكد ✅', body: mail(['أهلاً {{contact.first_name|}}،', 'ميعادك في {{location.name}} اتأكد.', 'قبل ما تيجي: هات أي تحاليل أو أشعة قديمة وقايمة الأدوية اللي بتاخدها، واوصل قبلها بـ 15 دقيقة.', 'لو حابب تغير الميعاد، رد على الإيميل ده أو كلمنا واتساب.', 'فريق {{location.name}}']) },
      ],
    },
    {
      key: 'replied',
      name: 'طبي: المريض رد ← وقف الرسايل الأوتوماتيك',
      trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
      steps: [
        stopIfTag('مش-ليد'),
        { type: 'add_tag', tags: ['رد-على-واتساب'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: 'المتابعة الأوتوماتيك وقفت. كمّل معاه من المحادثات واحجز له.' },
      ],
    },
    {
      key: 'noshow',
      name: 'طبي: ماجاش في الميعاد ← نحجز له تاني',
      trigger: { type: 'appointment.status_changed', config: { status: 'noshow' } },
      steps: [
        wait(1, 'hours'),
        wa('clinic_noshow', 'يا {{contact.first_name|}}، افتقدناك النهارده 🙏\nكله خير؟ تحب نحجز لك ميعاد تاني يناسبك؟'),
        { type: 'create_task', title: 'تابع مع {{contact.name}}: فوّت الميعاد', due_in_days: 1 },
      ],
    },
    {
      key: 'review',
      name: 'طبي: بعد الزيارة ← طلب تقييم',
      trigger: { type: 'appointment.status_changed', config: { status: 'showed' } },
      steps: [
        wait(3, 'hours'),
        wa('clinic_after_visit', 'حمد لله على السلامة يا {{contact.first_name|}} 🌿\nلو عندك أي سؤال عن العلاج، احنا موجودين هنا.'),
        nextWorkday('12:00'),
        { type: 'review_request', channel: 'email' },
      ],
    },
  ],
};


// =================================================================================================================== elevators
const ELV = { brand: '#0F2A47', brand2: '#1D4E7A', accent: '#E8A317', soft: '#E8EEF5' };
const ELV_STEPS = ['طلب المعاينة', 'تفاصيل المشروع', 'تم الطلب'];

const elevators: SiteTemplate = {
  id: 'ar-elevators',
  name: 'فانل شركة مصاعد: طلب معاينة ← تفاصيل المشروع ← عرض السعر',
  category: 'السوق العربي',
  kind: 'funnel',
  lang: 'ar',
  description: 'فانل 3 مراحل لشركات المصاعد (توريد وتركيب وصيانة): فورم قصير لطلب معاينة مجانية، بعده أسئلة تأهيل عن المبنى والأدوار والميزانية، وبعده صفحة تأكيد بالخطوات الجاية. معاه أوتوميشن: تنبيه فوري للمبيعات، واتساب للعميل، ومتابعة لحد ما يتحدد ميعاد المعاينة.',
  tags: ['مصاعد', 'B2B', 'عرض سعر', 'معاينة', 'عربي'],
  tokens: { colors: { brand: ELV.brand, accent: ELV.accent, surface: '#F2F5F9', text: '#0E1B2B', muted: '#566477', line: '#DDE4EC' }, fonts: { heading: 'ar_changa', body: 'ar_tajawal' }, radius: { sm: 8, md: 12, lg: 18 }, scale: { base: 17, ratio: 1.24 } },
  css: arCss(ELV),
  footer: { text: '© {{firma}} · جميع الحقوق محفوظة', columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
  needs: [],
  legal: [],
  forms: {
    quick: {
      name: 'طلب معاينة مصعد',
      next: 'details',
      fields: [
        field('f1', 'text', 'الاسم', 'first_name', true),
        field('f2', 'phone', 'رقم الجوال (واتساب)', 'phone', true, { placeholder: '05xxxxxxxx' }),
        field('f3', 'select', 'المدينة', 'city', true, { options: ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام والخبر', 'الطائف', 'مدينة أخرى'] }),
        field('f4', 'select', 'نوع الطلب', 'custom.request_type', true, { options: ['مصعد جديد لفيلا', 'مصعد جديد لعمارة سكنية', 'مصعد لمبنى تجاري أو مستشفى أو فندق', 'تحديث مصعد قديم', 'عقد صيانة لمصعد قائم'] }),
        consent(),
      ],
      settings: { submit_text: 'اطلب معاينة مجانية', thank_you: 'وصلنا طلبك، خطوة أخيرة…', tags: ['طلب-معاينة'], carry: true },
    },
    details: {
      name: 'تفاصيل مشروع المصعد',
      next: 'thanks',
      fields: [
        field('d1', 'select', 'كم دور في المبنى؟', 'custom.floors', true, { options: ['دورين', '3 أدوار', '4 أدوار', '5 إلى 7 أدوار', '8 أدوار أو أكثر'] }),
        field('d2', 'radio', 'هل البئر (فتحة المصعد) جاهزة؟', 'custom.shaft_ready', true, { options: ['نعم جاهزة', 'لا، المبنى تحت الإنشاء', 'ما أدري، أحتاج أحد يشوف'] }),
        field('d3', 'select', 'الحمولة المطلوبة', 'custom.capacity', false, { options: ['4 أشخاص (فلل)', '6 أشخاص', '8 أشخاص', '13 شخص أو أكثر', 'مصعد بضائع', 'ما أدري، أبغى نصيحة'] }),
        field('d4', 'radio', 'متى تبغى تبدأ؟', 'custom.timeline', true, { options: ['خلال شهر', 'من 1 إلى 3 شهور', 'أكثر من 3 شهور', 'أجمع أسعار الحين'] }),
        field('d5', 'select', 'الميزانية التقريبية', 'custom.budget', false, { options: ['أقل من 60 ألف ريال', '60 إلى 100 ألف ريال', '100 إلى 200 ألف ريال', 'أكثر من 200 ألف ريال', 'أبغى أعرف الأسعار أول'] }),
        field('d6', 'textarea', 'أي تفاصيل ثانية؟ (اختياري)', 'message', false, { placeholder: 'مثال: أبغى مصعد بانوراما زجاج، أو عندي مخطط جاهز' }),
      ],
      settings: { submit_text: 'أرسل التفاصيل', thank_you: 'تم! يتم تحويلك…', tags: ['تفاصيل-مشروع'], carry: true },
    },
  },
  pages: [
    {
      name: 'طلب المعاينة',
      slug: 'start',
      seo: { title: 'مصاعد بضمان مكتوب – معاينة مجانية | {{firma}}', description: 'توريد وتركيب وصيانة مصاعد الفلل والعمائر. معاينة مجانية وعرض سعر واضح خلال 48 ساعة.' },
      blocks: [
        stepBar(1, ELV_STEPS),
        arHero({
          eyebrow: 'معاينة مجانية للموقع',
          title: 'مصعد آمن لمبناك… بعرض سعر واضح خلال 48 ساعة',
          lead: 'توريد وتركيب وصيانة لمصاعد الفلل والعمائر والمباني التجارية. فني يزورك، يقيس الموقع، ويعطيك عرض مكتوب بدون مفاجآت.',
          bullets: ['معاينة وقياس للموقع بدون رسوم', 'عرض سعر مفصّل بالمواصفات والمدة', 'ضمان مكتوب وعقد صيانة بعد التسليم'],
          img: px(5209521),
          form: 'quick',
          formHeading: 'احجز معاينتك المجانية',
          formNote: 'بنتواصل معك على الواتساب خلال ساعات العمل.',
        }),
        promiseStrip([
          ['معاينة مجانية', 'في موقعك'],
          ['عرض خلال 48 ساعة', 'مكتوب ومفصّل'],
          ['ضمان مكتوب', 'على التركيب'],
          ['صيانة دورية', 'وبلاغات طوارئ'],
        ]),
        cardsGrid('حلول المصاعد اللي نقدمها', 'عدّل القائمة حسب اللي تقدمه شركتك فعلاً', [
          ['▲', 'مصاعد الفلل', 'تصاميم هادية تناسب البيت، بمساحات صغيرة وتشغيل آمن للكبار والأطفال'],
          ['▣', 'مصاعد العمائر السكنية', 'حمولات من 6 إلى 13 شخص، وتشغيل موفر للكهرباء'],
          ['◇', 'مصاعد بانوراما', 'كبائن زجاجية للمولات والفنادق والواجهات'],
          ['■', 'مصاعد البضائع', 'للمستودعات والمطاعم والمستشفيات'],
          ['⟲', 'تحديث المصاعد القديمة', 'تغيير الماكينة ولوحة التحكم والكابينة بدون هدم'],
          ['✓', 'عقود الصيانة', 'زيارات دورية وبلاغ طوارئ ورد سريع'],
        ]),
        photoSplit({
          title: 'ليش العملاء يختارونا؟',
          text: 'المصعد استثمار طويل، والغلط فيه مكلف. عشان كذا نشتغل بوضوح من أول زيارة:',
          points: ['عرض سعر فيه كل شي: الماكينة، الكابينة، التركيب، والمدة', 'فريق فني سعودي ومقيم مدرّب ومعتمد', 'قطع غيار متوفرة ومتابعة بعد التسليم', 'تسليم في الموعد المكتوب في العقد'],
          img: px(12407009),
          button: ['اطلب المعاينة', '#hero'],
        }),
        howItWorks('من أول اتصال لحد تشغيل المصعد', [
          ['تعبّي الطلب', 'دقيقة وحدة: اسمك وجوالك ونوع المبنى.'],
          ['معاينة وقياس', 'فني يزورك في الموعد اللي يناسبك ويقيس البئر.'],
          ['عرض سعر وتصميم', 'خلال 48 ساعة يوصلك عرض مكتوب بالمواصفات والمدة.'],
          ['تركيب وتسليم', 'نركّب ونختبر ونسلّمك المصعد مع شهادة الضمان.'],
        ]),
        reviewSlots('آراء عملائنا', [
          'هنا رأي عميل حقيقي ركّبتوا له مصعد فيلا: المدة، والنظافة في الشغل، وإحساسه بعد التشغيل.',
          'هنا رأي مالك عمارة أو مقاول: الالتزام بالموعد والسعر.',
          'هنا رأي عميل صيانة: سرعة الاستجابة للبلاغات.',
        ]),
        faqAr(
          [
            ['كم ياخذ تركيب المصعد؟', 'اكتب هنا المدة المعتادة عندكم من توقيع العقد لحد التشغيل، وتختلف حسب نوع المصعد وجاهزية البئر.'],
            ['هل المعاينة فعلاً مجانية؟', 'نعم، المعاينة والقياس وعرض السعر بدون أي رسوم أو التزام.'],
            ['البئر مو جاهز، أقدر أطلب؟', 'أكيد. نعطيك المقاسات المطلوبة للبئر من البداية عشان المقاول يجهزه صح.'],
            ['وش يشمل الضمان؟', 'اكتب هنا مدة الضمان وما يشمله (القطع، التركيب، الزيارات).'],
            ['عندكم صيانة لمصاعد ركّبتها شركة ثانية؟', 'نعم، نسوي عقود صيانة لأغلب الماركات بعد فحص المصعد.'],
          ],
          'أسئلة متكررة',
        ),
        finalCta('مبناك يستاهل مصعد يشتغل بأمان سنين', 'اطلب المعاينة المجانية اليوم، وعرض السعر يوصلك خلال 48 ساعة.', 'اطلب معاينة مجانية', 'السلام عليكم، أبغى عرض سعر مصعد'),
        whatsappFloat('السلام عليكم، أبغى استفسر عن مصعد'),
      ],
    },
    {
      name: 'تفاصيل المشروع',
      slug: 'details',
      seo: { title: 'تفاصيل المشروع – {{firma}}', noindex: true },
      blocks: [
        stepBar(2, ELV_STEPS),
        stepHero('باقي خطوة وحدة عشان يكون عرض السعر دقيق', '5 أسئلة سريعة عن المبنى. كل ما كانت الإجابات أوضح، كان العرض أدق ووصلك أسرع.'),
        section(
          row(
            [
              col(7, [{ type: 'form', form_id: 'form:details', heading: 'تفاصيل المبنى' }], { bg: '#ffffff', pad: 26, radius: 20, shadow: 'md' }),
              col(5, [checkCard('وش يصير بعد ما ترسل؟', ['مهندس المبيعات يراجع طلبك', 'نتواصل معك على الواتساب ونحدد موعد المعاينة', 'بعد المعاينة يوصلك العرض خلال 48 ساعة']), p('ما تعرف إجابة سؤال؟ اختر "ما أدري" وكمّل، الفني يحددها في المعاينة.', { color: 'token:muted', fs: { desktop: 90 } })]),
            ],
            { gap: 28, stack: 'tablet' },
          ),
          { pad_y: 40, width: 'normal', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، عندي سؤال عن تفاصيل المشروع'),
      ],
    },
    {
      name: 'تم الطلب',
      slug: 'thanks',
      seo: { title: 'وصلنا طلبك – {{firma}}', noindex: true },
      blocks: [
        stepBar(3, ELV_STEPS),
        stepHero('وصلنا طلبك ✅', 'فريقنا بيتواصل معك على الواتساب خلال ساعات العمل لتحديد موعد المعاينة.'),
        section(
          row([
            col(6, [checkCard('جهّز هذي الأشياء للمعاينة', ['مخطط المبنى أو صور للبئر إذا موجود', 'مقاس تقريبي للمساحة المتاحة', 'رقم الشخص اللي بيكون في الموقع'])]),
            col(6, [checkCard('تبغى تسرّع الموضوع؟', ['أرسل صور الموقع على الواتساب الحين', 'حدد يومين يناسبونك للزيارة']), { type: 'button', text: 'أرسل الصور على الواتساب', url: waLink('السلام عليكم، هذي صور الموقع للمعاينة'), align: 'center' }]),
          ], { gap: 28, stack: 'tablet' }),
          { pad_y: 48, width: 'normal', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، طلبت معاينة وعندي سؤال'),
      ],
    },
    privacyAr(),
  ],
  workflows: [
    {
      key: 'nurture',
      name: 'مصاعد: متابعة طلب المعاينة لحد تحديد الموعد',
      trigger: { type: 'form.submitted', config: { form_id: 'form:quick' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: ['ليد-مصاعد'] },
        { type: 'notify', subject: 'طلب معاينة مصعد: {{contact.name}}', body: '{{contact.name}} – {{contact.phone}} – {{contact.city}}\nكلّمه اليوم وحدد موعد المعاينة.' },
        { type: 'create_task', title: 'اتصل بـ {{contact.name}} وحدد موعد المعاينة', due_in_days: 0 },
        wa('elevator_lead_welcome', 'هلا {{contact.first_name|}} 👋\nوصلنا طلب المعاينة في {{location.name}}.\nبنتواصل معك اليوم نحدد الموعد. إذا تقدر، أرسل صور للموقع أو المخطط هنا عشان نجهز لك العرض أسرع.'),
        wait(30, 'minutes'),
        { type: 'if', match: 'all', conditions: [{ field: 'tag', op: 'not_has', value: 'تفاصيل-مشروع' }], then: [wa('elevator_details_nudge', 'باقي خطوة بسيطة يا {{contact.first_name|}}: 5 أسئلة عن المبنى عشان يكون العرض دقيق 👇\n{{page:details}}')], else: [] },
        nextWorkday('10:00'),
        stopIfTag('موعد-معاينة'),
        wa('elevator_followup_1', 'صباح الخير يا {{contact.first_name|}} ☀️\nمتى يناسبك نزورك للمعاينة؟ عندنا مواعيد هالأسبوع.'),
        wait(2, 'days'),
        stopIfTag('موعد-معاينة'),
        { type: 'send_email', isHtml: true, subject: 'قبل ما تختار شركة المصاعد… 4 أسئلة لازم تسألها', body: mail(['هلا {{contact.first_name|}}،', 'قبل ما توقّع مع أي شركة مصاعد، اسألهم:', '١- وش يشمل عرض السعر بالضبط؟<br>٢- كم مدة التركيب مكتوبة في العقد؟<br>٣- وش يغطي الضمان وكم مدته؟<br>٤- مين يسوي الصيانة بعد التسليم، وكم سرعة الرد على البلاغات؟', 'عندنا إجابة واضحة ومكتوبة على كل سؤال. ردّ على هالإيميل أو كلمنا واتساب نحدد موعد المعاينة.', 'فريق {{location.name}}']) },
        wait(3, 'days'),
        stopIfTag('موعد-معاينة'),
        wa('elevator_followup_last', 'يا {{contact.first_name|}}، نقفل طلبك عندنا ولا تبغى نحدد معاينة؟ 🙏\nرد بـ "معاينة" ونرتّب لك.'),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
    {
      key: 'qualified',
      name: 'مصاعد: وصلت تفاصيل المشروع ← تنبيه المبيعات',
      trigger: { type: 'form.submitted', config: { form_id: 'form:details' } },
      steps: [
        { type: 'add_tag', tags: ['تفاصيل-مشروع'] },
        { type: 'if', match: 'any', conditions: [{ field: 'contact.custom.timeline', op: 'equals', value: 'خلال شهر' }, { field: 'contact.custom.timeline', op: 'equals', value: 'من 1 إلى 3 شهور' }], then: [{ type: 'add_tag', tags: ['ليد-ساخن'] }, { type: 'notify', subject: '🔥 ليد ساخن: {{contact.name}}', body: 'يبغى يبدأ قريب. الأدوار: {{contact.custom.floors}} – البئر: {{contact.custom.shaft_ready}} – الميزانية: {{contact.custom.budget}}\nكلّمه الحين.' }], else: [{ type: 'add_tag', tags: ['ليد-دافي'] }] },
        { type: 'create_task', title: 'جهّز عرض مبدئي لـ {{contact.name}} ({{contact.custom.floors}})', due_in_days: 1 },
      ],
    },
    {
      key: 'replied',
      name: 'مصاعد: العميل رد ← وقف الرسايل الأوتوماتيك',
      trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
      steps: [
        { type: 'add_tag', tags: ['رد-على-واتساب'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: 'المتابعة الأوتوماتيك وقفت. كمّل معه وحدد موعد المعاينة، وبعدها حط له تاج "موعد-معاينة".' },
      ],
    },
  ],
};
// ================================================================================================================= real estate
const RE = { brand: '#1F2B24', brand2: '#3A4F3F', accent: '#C29B5B', soft: '#F3ECDF' };
const RE_STEPS = ['البروشور والأسعار', 'حجز زيارة', 'تأكيد الزيارة'];

const realEstate: SiteTemplate = {
  id: 'ar-real-estate',
  name: 'فانل مشروع عقاري: البروشور والأسعار ← حجز زيارة ← تأكيد',
  category: 'السوق العربي',
  kind: 'funnel',
  lang: 'ar',
  description: 'فانل 3 مراحل لإطلاق مشروع سكني أو بيع وحدات: صفحة المشروع مع فورم لاستلام البروشور والأسعار، بعدها صفحة البروشور وحجز زيارة للموقع أو الشقة النموذجية، وبعدها تأكيد الزيارة. معاه أوتوميشن واتساب وإيميل: إرسال البروشور، متابعة بخطط السداد، ودعوة للزيارة.',
  tags: ['عقارات', 'مشروع سكني', 'بروشور', 'زيارة', 'عربي'],
  tokens: { colors: { brand: RE.brand, accent: RE.accent, surface: '#F7F4EE', text: '#1B1F1C', muted: '#5F665F', line: '#E5DED1' }, fonts: { heading: 'ar_elmessiri', body: 'ar_tajawal' }, radius: { sm: 6, md: 12, lg: 20 }, scale: { base: 17, ratio: 1.25 } },
  css: arCss(RE),
  footer: { text: '© {{firma}} · جميع الحقوق محفوظة', columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
  needs: ['calendar'],
  legal: [],
  forms: {
    brochure: {
      name: 'طلب البروشور والأسعار',
      next: 'brochure',
      fields: [
        field('f1', 'text', 'الاسم', 'first_name', true),
        field('f2', 'phone', 'رقم الجوال (واتساب)', 'phone', true, { placeholder: '05xxxxxxxx' }),
        field('f3', 'radio', 'الغرض من الشراء', 'custom.purpose', true, { options: ['سكن عائلي', 'استثمار'] }),
        field('f4', 'select', 'نوع الوحدة', 'custom.unit_type', true, { options: ['شقة غرفتين', 'شقة 3 غرف', 'شقة 4 غرف', 'تاون هاوس / دوبلكس', 'فيلا'] }),
        field('f5', 'select', 'طريقة الدفع', 'custom.payment', false, { options: ['كاش', 'تمويل بنكي', 'دعم سكني', 'دفعات مع المطوّر', 'ما قررت'] }),
        consent(),
      ],
      settings: { submit_text: 'أرسل لي البروشور والأسعار', thank_you: 'تم! جاري فتح البروشور…', tags: ['طلب-بروشور'], carry: true },
    },
  },
  pages: [
    {
      name: 'المشروع',
      slug: 'start',
      seo: { title: 'وحدات سكنية بخطط سداد مرنة – {{firma}}', description: 'احصل على البروشور الكامل والأسعار وخطط السداد، واحجز زيارة للشقة النموذجية.' },
      blocks: [
        stepBar(1, RE_STEPS),
        arHero({
          eyebrow: 'المرحلة الأولى · وحدات محدودة',
          title: 'بيتك الجديد في موقع تحبه… بخطة سداد تناسبك',
          lead: 'اكتب هنا اسم المشروع ومكانه وأهم ميزة فيه. عبّي الفورم ويوصلك البروشور الكامل بالمخططات والأسعار على الواتساب فوراً.',
          bullets: ['مخططات كل الوحدات والمساحات', 'الأسعار وخطط السداد بالتفصيل', 'زيارة للشقة النموذجية في الوقت اللي يناسبك'],
          img: px(13752348),
          form: 'brochure',
          formHeading: 'استلم البروشور والأسعار',
          formNote: 'بدون أي التزام. نرسل لك البروشور على الواتساب.',
        }),
        promiseStrip([
          ['اكتب عدد الوحدات', 'في المرحلة الأولى'],
          ['من غرفتين لـ 4 غرف', 'وفلل وتاون هاوس'],
          ['خطط سداد مرنة', 'كاش أو تمويل'],
          ['زيارة مع مستشار', 'بدون التزام'],
        ]),
        photoSplit({
          title: 'ليش هذا المشروع؟',
          text: 'اكتب هنا قصة المشروع في سطرين: مين المطوّر، ووش اللي يميّز الموقع، ولمين المشروع مناسب.',
          points: ['قريب من المدارس والمساجد والخدمات', 'تشطيبات بمواصفات عالية وضمانات على الهيكل والتمديدات', 'مواقف خاصة وأمن وحراسة', 'اكتب هنا رقم ترخيص المشروع (وافي / الهيئة العامة للعقار)'],
          img: px(31737842),
          button: ['استلم البروشور', '#hero'],
        }),
        cardsGrid('الوحدات المتاحة', 'غيّر الأنواع والمساحات حسب مشروعك', [
          ['٢', 'شقة غرفتين', 'اكتب المساحة وأقل سعر'],
          ['٣', 'شقة 3 غرف', 'اكتب المساحة وأقل سعر'],
          ['٤', 'شقة 4 غرف', 'اكتب المساحة وأقل سعر'],
          ['⌂', 'تاون هاوس', 'اكتب المساحة وأقل سعر'],
          ['◆', 'فيلا', 'اكتب المساحة وأقل سعر'],
          ['%', 'خطط السداد', 'اكتب الدفعة الأولى ومدة التقسيط'],
        ]),
        howItWorks('خطواتك لامتلاك الوحدة', [
          ['استلم البروشور', 'كل التفاصيل والأسعار على جوالك.'],
          ['زر الشقة النموذجية', 'شوف التشطيب والمساحات على الطبيعة مع مستشار.'],
          ['احجز وحدتك', 'بعربون بسيط تثبّت الوحدة والسعر.'],
          ['وقّع واستلم', 'عقد موثّق واستلام في الموعد المكتوب.'],
        ]),
        reviewSlots('آراء الملاك', [
          'هنا رأي مالك حقيقي اشترى في مشروع سابق للمطوّر: الجودة والالتزام بالتسليم.',
          'هنا رأي مستثمر: العائد أو سهولة التأجير.',
          'هنا رأي عائلة سكنت: الحي والخدمات.',
        ]),
        faqAr(
          [
            ['متى التسليم؟', 'اكتب هنا موعد التسليم المتوقع لكل مرحلة كما هو في العقد.'],
            ['أقدر أشتري بالتمويل البنكي أو الدعم السكني؟', 'اكتب هنا البنوك والجهات المعتمدة للمشروع.'],
            ['كم العربون عشان أحجز؟', 'اكتب هنا مبلغ الحجز وهل يسترد.'],
            ['هل المشروع مرخّص؟', 'اكتب هنا رقم الترخيص وجهة الترخيص. الشفافية هنا ترفع الثقة كثير.'],
            ['فيه رسوم صيانة أو خدمات؟', 'اكتب هنا الرسوم السنوية إن وجدت.'],
          ],
          'أسئلة متكررة',
        ),
        finalCta('الوحدات في المرحلة الأولى محدودة', 'استلم البروشور الحين، واحجز زيارتك قبل ما تخلص الوحدات اللي تناسبك.', 'استلم البروشور والأسعار', 'السلام عليكم، أبغى البروشور والأسعار'),
        whatsappFloat('السلام عليكم، أبغى أستفسر عن المشروع'),
      ],
    },
    {
      name: 'البروشور وحجز زيارة',
      slug: 'brochure',
      seo: { title: 'البروشور والأسعار – {{firma}}', noindex: true },
      blocks: [
        stepBar(2, RE_STEPS),
        stepHero('البروشور جاهز 👇', 'نزّل البروشور الحين (وأرسلنا نسخة على الواتساب). والأفضل من الصور: احجز زيارة وشوف الوحدة بعينك.'),
        section(
          row(
            [
              col(5, [checkCard('البروشور الكامل', ['مخططات كل الوحدات', 'الأسعار وخطط السداد', 'المواصفات والتشطيبات']), { type: 'button', text: 'نزّل البروشور (PDF)', url: '#', align: 'center' }, p('ارفع ملف البروشور في الوسائط وحط رابطه في الزر هذا.', { color: 'token:muted', align: 'center', fs: { desktop: 84 } })]),
              col(7, [h('احجز زيارة للشقة النموذجية', 2), { type: 'calendar', calendar_slug: '', title: 'حجز زيارة', next_page: 'page:visit-booked' }], { bg: '#ffffff', pad: 18, radius: 20, shadow: 'md' }),
            ],
            { gap: 28, stack: 'tablet' },
          ),
          { pad_y: 40, width: 'wide', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، نزّلت البروشور وعندي سؤال'),
      ],
    },
    {
      name: 'تأكيد الزيارة',
      slug: 'visit-booked',
      seo: { title: 'تم حجز الزيارة – {{firma}}', noindex: true },
      blocks: [
        stepBar(3, RE_STEPS),
        stepHero('تم حجز زيارتك ✅', 'مستشار المبيعات بيكون بانتظارك في الموعد، وبيوصلك تذكير على الواتساب قبلها.'),
        section(
          row([
            col(6, [checkCard('موقع المشروع', ['اكتب العنوان أو اسم الحي وأقرب معلم', 'ساعات الزيارة: اكتبها هنا']), { type: 'button', text: 'افتح الموقع على الخريطة', url: 'https://maps.google.com', align: 'center' }]),
            col(6, [checkCard('عشان تستفيد من الزيارة', ['جهّز أسئلتك عن السداد والتسليم', 'لو تمويل بنكي، اعرف قيمة التمويل المبدئية', 'خذ معك اللي بيشاركك القرار'])]),
          ], { gap: 28, stack: 'tablet' }),
          { pad_y: 48, width: 'normal', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، حجزت زيارة وعندي سؤال'),
      ],
    },
    privacyAr(),
  ],
  workflows: [
    {
      key: 'nurture',
      name: 'عقارات: إرسال البروشور ومتابعة لحد الزيارة',
      trigger: { type: 'form.submitted', config: { form_id: 'form:brochure' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: ['ليد-عقار'] },
        { type: 'if', match: 'all', conditions: [{ field: 'contact.custom.purpose', op: 'equals', value: 'استثمار' }], then: [{ type: 'add_tag', tags: ['مستثمر'] }], else: [{ type: 'add_tag', tags: ['سكن'] }] },
        { type: 'notify', subject: 'طلب بروشور: {{contact.name}}', body: '{{contact.name}} – {{contact.phone}}\nالوحدة: {{contact.custom.unit_type}} – الدفع: {{contact.custom.payment}}' },
        wa('realestate_brochure', 'هلا {{contact.first_name|}} 👋\nهذا البروشور والأسعار: {{page:brochure}}\nوإذا تبغى تشوف الشقة النموذجية، احجز زيارتك من نفس الرابط أو رد هنا.'),
        { type: 'create_task', title: 'اتصل بـ {{contact.name}} خلال ساعة (طلب بروشور)', due_in_days: 0 },
        wait(1, 'days'),
        stopIfTag('زيارة-محجوزة'),
        wa('realestate_payment_plans', 'يا {{contact.first_name|}}، تبغى أحسب لك القسط الشهري للوحدة اللي تناسبك؟ 🧮\nقل لي الدفعة الأولى اللي تناسبك وأرسل لك الخيارات.'),
        wait(2, 'days'),
        stopIfTag('زيارة-محجوزة'),
        { type: 'send_email', isHtml: true, subject: 'قبل ما تشتري شقة على الخارطة… 5 أشياء تتأكد منها', body: mail(['هلا {{contact.first_name|}}،', 'شراء وحدة قرار كبير، فجمعنا لك أهم الأسئلة:', '١- هل المشروع مرخّص؟ واطلب رقم الترخيص.<br>٢- وش مكتوب في العقد عن موعد التسليم؟<br>٣- وش تشمل الضمانات؟<br>٤- هل فيه رسوم صيانة سنوية؟<br>٥- كم نسبة الإنجاز الحالية؟', 'عندنا إجابات واضحة على كل هذا. احجز زيارتك وشوف بنفسك: {{page:brochure}}', 'فريق {{location.name}}']) },
        wait(3, 'days'),
        stopIfTag('زيارة-محجوزة'),
        wa('realestate_last_units', 'يا {{contact.first_name|}}، الوحدات اللي من نوع {{contact.custom.unit_type}} قاعدة تخلص في المرحلة الأولى.\nتبغى نحجز لك زيارة هالأسبوع؟'),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
    {
      key: 'booked',
      name: 'عقارات: زيارة محجوزة ← تأكيد ووقف المتابعة',
      trigger: { type: 'appointment.booked', config: {} },
      steps: [
        { type: 'add_tag', tags: ['زيارة-محجوزة'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        wa('realestate_visit_confirmed', 'تم يا {{contact.first_name|}} ✅\nزيارتك للمشروع محجوزة. بنرسل لك الموقع وتذكير قبل الموعد.'),
        { type: 'notify', subject: 'زيارة محجوزة: {{contact.name}}', body: 'جهّز الوحدة النموذجية وأسعار {{contact.custom.unit_type}}.' },
      ],
    },
    {
      key: 'replied',
      name: 'عقارات: العميل رد ← وقف الرسايل الأوتوماتيك',
      trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
      steps: [
        { type: 'add_tag', tags: ['رد-على-واتساب'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: 'المتابعة الأوتوماتيك وقفت. كمّل معه واعزمه على زيارة.' },
      ],
    },
  ],
};

// ==================================================================================================================== services
const SRV = { brand: '#2D1B69', brand2: '#4B2FA8', accent: '#FF5C39', soft: '#EEEAFB' };
const SRV_STEPS = ['طلب الاستشارة', 'أسئلة سريعة', 'اختيار الميعاد', 'جاهز للمكالمة'];

const services: SiteTemplate = {
  id: 'ar-services-b2b',
  name: 'فانل شركة خدمات / B2B: استشارة مجانية ← تأهيل ← حجز مكالمة ← تجهيز',
  category: 'السوق العربي',
  kind: 'funnel',
  lang: 'ar',
  description: 'فانل 4 مراحل لشركات الخدمات والوكالات والاستشارات: صفحة عرض باستشارة مجانية، بعدها أسئلة تأهيل تفرز العميل الجاد، بعدها حجز مكالمة من الكالندر، وبعدها صفحة تجهيز للمكالمة. معاه أوتوميشن: تقييم الليد (ساخن/دافي)، تذكير بالمكالمة، ومتابعة اللي ماحجزش.',
  tags: ['خدمات', 'B2B', 'وكالة', 'استشارة', 'عربي'],
  tokens: { colors: { brand: SRV.brand, accent: SRV.accent, surface: '#F6F4FD', text: '#17122E', muted: '#5C5875', line: '#E3DFF2' }, fonts: { heading: 'ar_cairo', body: 'ar_tajawal' }, radius: { sm: 10, md: 16, lg: 26 }, scale: { base: 17, ratio: 1.25 } },
  css: arCss(SRV),
  footer: { text: '© {{firma}} · جميع الحقوق محفوظة', columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
  needs: ['calendar'],
  legal: [],
  forms: {
    optin: {
      name: 'طلب استشارة مجانية',
      next: 'apply',
      fields: [
        field('f1', 'text', 'اسمك', 'first_name', true),
        field('f2', 'phone', 'رقم الموبايل (واتساب)', 'phone', true),
        field('f3', 'email', 'إيميل الشغل', 'email', true),
        field('f4', 'text', 'اسم الشركة', 'company', false),
        consent(),
      ],
      settings: { submit_text: 'عايز الاستشارة المجانية', thank_you: 'تمام، فاضل كام سؤال…', tags: ['طلب-استشارة'], carry: true },
    },
    apply: {
      name: 'أسئلة التأهيل',
      next: 'book',
      fields: [
        field('a1', 'select', 'مجال شركتك', 'custom.industry', true, { options: ['طبي وعيادات', 'عقارات', 'تعليم وتدريب', 'تجارة إلكترونية', 'مطاعم وكافيهات', 'خدمات B2B', 'مجال تاني'] }),
        field('a2', 'select', 'حجم المبيعات الشهرية تقريباً', 'custom.revenue', true, { options: ['أقل من 100 ألف جنيه', 'من 100 لـ 500 ألف', 'من 500 ألف لـ 2 مليون', 'أكتر من 2 مليون', 'مش حابب أقول'] }),
        field('a3', 'textarea', 'إيه أكبر مشكلة بتواجهك دلوقتي؟', 'custom.challenge', true, { placeholder: 'مثال: الإعلانات بتجيب رسايل كتير بس مفيش بيع' }),
        field('a4', 'radio', 'ميزانيتك الشهرية للتسويق', 'custom.budget', true, { options: ['أقل من 20 ألف', 'من 20 لـ 50 ألف', 'من 50 لـ 150 ألف', 'أكتر من 150 ألف'] }),
        field('a5', 'radio', 'إمتى ناوي تبدأ؟', 'custom.timeline', true, { options: ['فوراً', 'خلال شهر', 'بستكشف لسه'] }),
      ],
      settings: { submit_text: 'كمّل لاختيار الميعاد', thank_you: 'تمام…', tags: ['أسئلة-تأهيل'], carry: true },
    },
  },
  pages: [
    {
      name: 'طلب الاستشارة',
      slug: 'start',
      seo: { title: 'استشارة مجانية لزيادة عملائك – {{firma}}', description: 'مكالمة 30 دقيقة نراجع فيها تسويقك ونطلع لك بخطة واضحة لزيادة العملاء.' },
      blocks: [
        stepBar(1, SRV_STEPS),
        arHero({
          eyebrow: 'استشارة مجانية · 30 دقيقة',
          title: 'هنقولك بالظبط ليه إعلاناتك مش بتبيع… وإزاي تصلّحها',
          lead: 'مكالمة 30 دقيقة مع خبير، نراجع فيها إعلاناتك وصفحاتك ورحلة العميل عندك، وتخرج بخطة مكتوبة تقدر تنفذها حتى لو مااشتغلتش معانا.',
          bullets: ['مراجعة حقيقية لحساباتك مش كلام عام', 'خطة من 3 خطوات تبدأ فيها الأسبوع ده', 'من غير أي التزام أو بيع بالعافية'],
          img: px(7651734),
          form: 'optin',
          formHeading: 'احجز استشارتك المجانية',
          formNote: 'أماكن محدودة كل أسبوع عشان نديك حقك في المراجعة.',
        }),
        promiseStrip([
          ['30 دقيقة', 'مكالمة مركزة'],
          ['خطة مكتوبة', 'تاخدها معاك'],
          ['بدون التزام', 'ولا بيع بالعافية'],
        ]),
        photoSplit({
          title: 'لو حاسس بحاجة من دول، الاستشارة دي معمولة عشانك',
          text: 'أغلب الشركات اللي بنكلمها بتصرف على الإعلانات ومش عارفة الفلوس راحت فين:',
          points: ['رسايل كتير بس قليل اللي بيشتري', 'تكلفة العميل بتزيد كل شهر', 'مفيش متابعة منظمة للي سأل ومااشتراش', 'مش عارف أنهي إعلان بيجيب بيع فعلاً'],
          img: px(36733315),
          button: ['عايز الاستشارة', '#hero'],
        }),
        cardsGrid('في المكالمة هنراجع معاك', 'كل نقطة منهم ممكن تفرق في مبيعاتك', [
          ['١', 'العرض والرسالة', 'هل عرضك واضح ومقنع للعميل اللي بتستهدفه؟'],
          ['٢', 'الإعلانات والاستهداف', 'فين الفلوس بتضيع وإيه اللي يتوقف أو يتزود'],
          ['٣', 'صفحات الهبوط', 'ليه الزوار بيمشوا من غير ما يسيبوا بياناتهم'],
          ['٤', 'المتابعة والمبيعات', 'إزاي تتابع العميل لحد ما يشتري بأوتوميشن بسيط'],
        ]),
        howItWorks('إزاي بتمشي الحكاية', [
          ['سجّل بياناتك', 'دقيقة واحدة.'],
          ['جاوب 5 أسئلة', 'عشان نجهّز للمكالمة ونراجع حساباتك قبلها.'],
          ['اختار ميعادك', 'من المواعيد الفاضية في الكالندر.'],
          ['خد خطتك', 'تخرج من المكالمة بخطة مكتوبة من 3 خطوات.'],
        ]),
        reviewSlots('عملاء اشتغلنا معاهم', [
          'هنا رأي عميل حقيقي بالنتيجة اللي وصلها (بموافقته): كان فين وبقى فين.',
          'هنا رأي تاني عن طريقة الشغل والتواصل.',
          'هنا رأي تالت قصير. صورة اللوجو أو اسم الشركة بيزود الثقة جداً.',
        ]),
        faqAr([
          ['هي فعلاً مجانية؟', 'أيوه. هدفنا إنك تشوف طريقة شغلنا، ولو حسيت إننا مناسبين ممكن نكمل مع بعض، ولو لأ هتخرج بخطة تنفذها لوحدك.'],
          ['المكالمة بتبقى إزاي؟', 'أونلاين على جوجل ميت أو زوم، 30 دقيقة، ومعاك شاشة مشتركة.'],
          ['محتاج أجهز إيه؟', 'صلاحية مشاهدة على حساب الإعلانات لو تقدر، وأرقام تقريبية لمبيعاتك الشهرية.'],
          ['أنا لسه بادئ، تنفعني؟', 'لو مبيعاتك لسه صفر غالباً الأفضل تبدأ بالمحتوى الأساسي الأول. الأسئلة في الخطوة الجاية بتساعدنا نحدد ده.'],
        ]),
        finalCta('خلّي إعلاناتك تبيع، مش بس تجيب رسايل', 'الأماكن محدودة كل أسبوع.', 'احجز استشارتي المجانية', 'أهلاً، عايز أحجز الاستشارة المجانية'),
        whatsappFloat('أهلاً، عايز أستفسر عن الاستشارة'),
      ],
    },
    {
      name: 'أسئلة سريعة',
      slug: 'apply',
      seo: { title: 'أسئلة سريعة – {{firma}}', noindex: true },
      blocks: [
        stepBar(2, SRV_STEPS),
        stepHero('5 أسئلة عشان المكالمة تبقى مفيدة فعلاً', 'إجاباتك بتخلينا نراجع حساباتك قبل المكالمة، فبنقضي الـ 30 دقيقة في الحلول مش في الأسئلة.'),
        section(row([col(12, [{ type: 'form', form_id: 'form:apply', heading: '' }], { bg: '#ffffff', pad: 28, radius: 22, shadow: 'md' })]), { pad_y: 40, width: 'narrow', bg: 'token:surface' }),
        whatsappFloat('أهلاً، عندي سؤال قبل الاستشارة'),
      ],
    },
    {
      name: 'اختيار الميعاد',
      slug: 'book',
      seo: { title: 'اختار ميعاد المكالمة – {{firma}}', noindex: true },
      blocks: [
        stepBar(3, SRV_STEPS),
        stepHero('اختار ميعاد المكالمة', 'المواعيد اللي قدامك فاضية فعلاً. هيوصلك اللينك والتذكير على الإيميل والواتساب.'),
        section(row([col(12, [{ type: 'calendar', calendar_slug: '', title: 'ميعاد الاستشارة', next_page: 'page:ready' }], { bg: '#ffffff', pad: 18, radius: 22, shadow: 'md' })]), { pad_y: 40, width: 'normal', bg: 'token:surface' }),
        whatsappFloat('أهلاً، مش لاقي ميعاد مناسب للاستشارة'),
      ],
    },
    {
      name: 'جاهز للمكالمة',
      slug: 'ready',
      seo: { title: 'ميعادك اتأكد – {{firma}}', noindex: true },
      blocks: [
        stepBar(4, SRV_STEPS),
        stepHero('ميعادك اتأكد ✅ فاضل حاجة صغيرة', 'عشان نستفيد من كل دقيقة، اعمل الـ 3 حاجات دول قبل المكالمة.'),
        section(
          row([
            col(6, [checkCard('قبل المكالمة', ['شوف الفيديو القصير ده (حط رابط فيديو تعريفي هنا)', 'جهّز أرقام مبيعات آخر 3 شهور', 'اكتب أكتر سؤالين شاغلينك'])]),
            col(6, [checkCard('يوم المكالمة', ['ادخل من اللينك اللي في الإيميل قبلها بدقيقتين', 'خليك قدام لابتوب عشان الشاشة المشتركة', 'لو حصل أي ظرف، غيّر الميعاد من لينك الإيميل'])]),
          ], { gap: 28, stack: 'tablet' }),
          { pad_y: 48, width: 'normal', bg: 'token:surface' },
        ),
        section(row([col(12, [{ type: 'video', url: '', title: 'فيديو تعريفي قبل المكالمة' }])]), { width: 'normal', pad_y: 32 }),
      ],
    },
    privacyAr(),
  ],
  workflows: [
    {
      key: 'nurture',
      name: 'خدمات: متابعة طلب الاستشارة لحد الحجز',
      trigger: { type: 'form.submitted', config: { form_id: 'form:optin' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: ['ليد-استشارة'] },
        wait(20, 'minutes'),
        stopIfTag('مكالمة-محجوزة'),
        { type: 'if', match: 'all', conditions: [{ field: 'tag', op: 'not_has', value: 'أسئلة-تأهيل' }], then: [wa('services_finish_apply', 'أهلاً {{contact.first_name|}} 👋\nلاحظنا إنك بدأت تحجز الاستشارة المجانية بس ماكملتش. فاضل 5 أسئلة وتختار ميعادك:\n{{page:apply}}')], else: [wa('services_pick_time', 'أهلاً {{contact.first_name|}} 👋\nفاضل تختار ميعاد المكالمة بس: {{page:book}}')] },
        nextWorkday('11:00'),
        stopIfTag('مكالمة-محجوزة'),
        { type: 'send_email', isHtml: true, subject: 'الغلطة اللي بتخلي الإعلانات تجيب رسايل من غير بيع', body: mail(['أهلاً {{contact.first_name|}}،', 'أكتر حاجة بنشوفها: الإعلان بيجيب رسايل، والرسايل بتتساب من غير متابعة منظمة، فالعميل بيروح للمنافس.', 'في الاستشارة هنوريك إزاي تعمل متابعة أوتوماتيك على واتساب والإيميل من غير ما تزود فريقك.', 'اختار ميعادك من هنا: {{page:book}}', 'فريق {{location.name}}']) },
        wait(2, 'days'),
        stopIfTag('مكالمة-محجوزة'),
        wa('services_last_call', 'يا {{contact.first_name|}}، فاضل مكانين بس في استشارات الأسبوع ده 🙌\nتحب أحجز لك؟ رد بالميعاد اللي يناسبك.'),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
    {
      key: 'scored',
      name: 'خدمات: تقييم الليد بعد أسئلة التأهيل',
      trigger: { type: 'form.submitted', config: { form_id: 'form:apply' } },
      steps: [
        { type: 'add_tag', tags: ['أسئلة-تأهيل'] },
        {
          type: 'if',
          match: 'any',
          conditions: [{ field: 'contact.custom.budget', op: 'equals', value: 'من 50 لـ 150 ألف' }, { field: 'contact.custom.budget', op: 'equals', value: 'أكتر من 150 ألف' }],
          then: [{ type: 'add_tag', tags: ['ليد-ساخن'] }, { type: 'notify', subject: '🔥 ليد ساخن: {{contact.name}} ({{contact.company}})', body: 'الميزانية: {{contact.custom.budget}} – المبيعات: {{contact.custom.revenue}}\nالمشكلة: {{contact.custom.challenge}}\nكلّمه قبل ما يحجز لو محجزش خلال ساعة.' }],
          else: [{ type: 'add_tag', tags: ['ليد-دافي'] }],
        },
      ],
    },
    {
      key: 'booked',
      name: 'خدمات: المكالمة اتحجزت ← تأكيد وتجهيز',
      trigger: { type: 'appointment.booked', config: {} },
      steps: [
        { type: 'add_tag', tags: ['مكالمة-محجوزة'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        wa('services_call_confirmed', 'تمام يا {{contact.first_name|}} ✅ ميعاد الاستشارة اتأكد.\nقبل المكالمة شوف الخطوات دي: {{page:ready}}'),
        { type: 'create_task', title: 'راجع حسابات {{contact.company}} قبل مكالمة {{contact.name}}', due_in_days: 0 },
      ],
    },
    {
      key: 'replied',
      name: 'خدمات: العميل رد ← وقف الرسايل الأوتوماتيك',
      trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
      steps: [
        { type: 'add_tag', tags: ['رد-على-واتساب'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: 'المتابعة الأوتوماتيك وقفت. كمّل معاه واحجز له المكالمة.' },
      ],
    },
  ],
};

// ================================================================================================================= recruitment
const REC = { brand: '#0B4F3C', brand2: '#127A5A', accent: '#D9A21B', soft: '#E4F2EC' };
const REC_STEPS = ['طلب الاستقدام', 'تفاصيل الطلب', 'المستندات'];

const recruitment: SiteTemplate = {
  id: 'ar-recruitment',
  name: 'فانل مكتب استقدام: الطلب ← التفاصيل ← المستندات والخطوات',
  category: 'السوق العربي',
  kind: 'funnel',
  lang: 'ar',
  description: 'فانل 3 مراحل لمكاتب وشركات الاستقدام: صفحة عرض بفورم طلب سريع (المهنة والجنسية)، بعدها تفاصيل الطلب (نوع الخدمة والخبرة واللغة والتوقيت)، وبعدها صفحة المستندات المطلوبة والخطوات. معاه أوتوميشن: رد فوري، إرسال قائمة المستندات، ومتابعة لحد فتح الطلب.',
  tags: ['استقدام', 'مساند', 'عمالة منزلية', 'السعودية', 'عربي'],
  tokens: { colors: { brand: REC.brand, accent: REC.accent, surface: '#F2F7F4', text: '#0F1F19', muted: '#55665F', line: '#DCE8E2' }, fonts: { heading: 'ar_cairo', body: 'ar_tajawal' }, radius: { sm: 10, md: 16, lg: 24 }, scale: { base: 17, ratio: 1.24 } },
  css: arCss(REC),
  footer: { text: '© {{firma}} · جميع الحقوق محفوظة · اكتب هنا رقم الترخيص', columns: [{ title: 'روابط', links: [['سياسة الخصوصية', 'privacy']] }] },
  needs: [],
  legal: [],
  forms: {
    request: {
      name: 'طلب استقدام',
      next: 'details',
      fields: [
        field('f1', 'text', 'الاسم', 'first_name', true),
        field('f2', 'phone', 'رقم الجوال (واتساب)', 'phone', true, { placeholder: '05xxxxxxxx' }),
        field('f3', 'select', 'المدينة', 'city', true, { options: ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام والخبر', 'مدينة أخرى'] }),
        field('f4', 'select', 'المهنة المطلوبة', 'custom.profession', true, { options: ['عاملة منزلية', 'سائق خاص', 'طباخة / طباخ', 'مربية أطفال', 'ممرضة منزلية', 'مهنة أخرى'] }),
        field('f5', 'select', 'الجنسية المفضلة', 'custom.nationality', false, { options: ['الفلبين', 'كينيا', 'أوغندا', 'إثيوبيا', 'بنغلاديش', 'الهند', 'سريلانكا', 'ما عندي تفضيل'] }),
        consent(),
      ],
      settings: { submit_text: 'أبغى أبدأ الطلب', thank_you: 'تم، خطوة أخيرة…', tags: ['طلب-استقدام'], carry: true },
    },
    details: {
      name: 'تفاصيل طلب الاستقدام',
      next: 'documents',
      fields: [
        field('d1', 'radio', 'نوع الخدمة', 'custom.service_type', true, { options: ['استقدام جديد', 'نقل خدمات', 'تأجير شهري'] }),
        field('d2', 'radio', 'الخبرة', 'custom.experience', true, { options: ['سبق لها/له العمل في السعودية', 'سبق العمل في الخليج', 'بدون خبرة سابقة', 'ما يفرق'] }),
        field('d3', 'radio', 'اللغة', 'custom.language', false, { options: ['عربي', 'إنجليزي', 'ما يفرق'] }),
        field('d4', 'radio', 'متى تحتاج العمالة؟', 'custom.timeline', true, { options: ['بأسرع وقت', 'خلال شهرين', 'أخطط للمستقبل'] }),
        field('d5', 'radio', 'هل عندك حساب في مساند؟', 'custom.musaned', true, { options: ['نعم', 'لا، أحتاج مساعدة', 'ما أدري'] }),
        field('d6', 'textarea', 'ملاحظات (اختياري)', 'message', false, { placeholder: 'مثال: عندنا أطفال صغار، أو نحتاج سائق يعرف الرياض' }),
      ],
      settings: { submit_text: 'أرسل التفاصيل', thank_you: 'تم…', tags: ['تفاصيل-استقدام'], carry: true },
    },
  },
  pages: [
    {
      name: 'طلب الاستقدام',
      slug: 'start',
      seo: { title: 'استقدام عمالة منزلية بعقد موثّق في مساند – {{firma}}', description: 'استقدام ونقل خدمات وتأجير شهري، بعقد موثّق في مساند وضمان واضح ومتابعة لحد الوصول.' },
      blocks: [
        stepBar(1, REC_STEPS),
        arHero({
          eyebrow: 'مكتب مرخّص · عقود موثّقة في مساند',
          title: 'استقدام بخطوات واضحة… ومتابعة معك لحد ما توصل',
          lead: 'عاملة منزلية أو سائق أو طباخ: تعبّي الطلب في دقيقة، ونرسل لك السير الذاتية المناسبة والتكلفة والمدة بوضوح، ونتابع معك كل خطوة.',
          bullets: ['عقد موثّق في منصة مساند', 'سير ذاتية مختارة حسب طلبك', 'ضمان واضح ومكتوب في العقد'],
          img: px(8134161),
          form: 'request',
          formHeading: 'ابدأ طلبك الحين',
          formNote: 'بنتواصل معك على الواتساب خلال ساعات العمل.',
        }),
        promiseStrip([
          ['رد خلال ساعة', 'في أوقات الدوام'],
          ['عقد في مساند', 'موثّق ومحمي'],
          ['ضمان مكتوب', 'اكتب مدته هنا'],
          ['متابعة لحد الوصول', 'خطوة بخطوة'],
        ]),
        cardsGrid('خدماتنا', 'عدّل الخدمات حسب المتاح عندكم', [
          ['✈', 'استقدام جديد', 'من الجنسيات المتاحة، بعقد في مساند'],
          ['⇄', 'نقل خدمات', 'عمالة موجودة في المملكة وجاهزة للبدء'],
          ['◷', 'تأجير شهري', 'عمالة بعقد شهري مرن'],
          ['☎', 'متابعة الطلب', 'تحديث منك وإليك على الواتساب'],
        ]),
        photoSplit({
          title: 'نعرف إن الاستقدام قرار مهم لبيتك',
          text: 'عشان كذا نوضح لك كل شي من البداية، بدون وعود ما تصير:',
          points: ['التكلفة الكاملة مكتوبة بدون رسوم مخفية', 'المدة المتوقعة لكل جنسية', 'وش يصير لو صارت مشكلة في فترة التجربة', 'رقم مسؤول متابعة يرد عليك'],
          img: px(7876755),
          button: ['ابدأ طلبك', '#hero'],
        }),
        howItWorks('خطوات الاستقدام', [
          ['تعبّي الطلب', 'المهنة والجنسية وتفاصيل احتياجك.'],
          ['تختار السيرة الذاتية', 'نرسل لك سير مناسبة وتختار.'],
          ['العقد في مساند', 'نساعدك في العقد والسداد على المنصة.'],
          ['الوصول والاستلام', 'نتابع التأشيرة والسفر لحد الاستلام.'],
        ]),
        reviewSlots('تجارب عملائنا', [
          'هنا رأي عميل حقيقي: المدة اللي أخذها الطلب ووضوح التكلفة.',
          'هنا رأي عن المتابعة والرد على الواتساب.',
          'هنا رأي عن الضمان وكيف تعاملتوا مع أي مشكلة.',
        ]),
        faqAr(
          [
            ['كم التكلفة؟', 'اكتب هنا التكلفة لكل جنسية أو "ابتداءً من"، والدفعات مثل ما هي في مساند.'],
            ['كم مدة الاستقدام؟', 'اكتب هنا المدة المتوقعة لكل جنسية بعد توقيع العقد.'],
            ['وش الضمان لو ما ناسبتني العاملة؟', 'اكتب هنا شروط فترة التجربة والاستبدال أو الاسترجاع كما في العقد.'],
            ['أقدر أختار السيرة الذاتية بنفسي؟', 'أكيد، نرسل لك أكثر من سيرة مناسبة وتختار اللي تناسبك.'],
            ['ما عندي حساب في مساند، تساعدوني؟', 'نعم، نشرح لك الخطوات ونساعدك في فتح الطلب.'],
          ],
          'أسئلة متكررة',
        ),
        finalCta('ابدأ طلبك اليوم، ونتابع معك خطوة بخطوة', 'الطلب ياخذ دقيقة، والتفاصيل كلها توصلك على الواتساب.', 'ابدأ الطلب', 'السلام عليكم، أبغى أستقدم عاملة منزلية'),
        whatsappFloat('السلام عليكم، أبغى أستفسر عن الاستقدام'),
      ],
    },
    {
      name: 'تفاصيل الطلب',
      slug: 'details',
      seo: { title: 'تفاصيل الطلب – {{firma}}', noindex: true },
      blocks: [
        stepBar(2, REC_STEPS),
        stepHero('عشان نرسل لك سير ذاتية مناسبة فعلاً', 'أسئلة سريعة عن احتياجك. كل ما كانت أوضح، كانت الترشيحات أدق.'),
        section(
          row([
            col(7, [{ type: 'form', form_id: 'form:details', heading: 'تفاصيل الطلب' }], { bg: '#ffffff', pad: 26, radius: 20, shadow: 'md' }),
            col(5, [checkCard('بعد ما ترسل', ['مسؤول المتابعة يراجع طلبك', 'يرسل لك السير الذاتية المناسبة على الواتساب', 'يوضح لك التكلفة والمدة قبل أي دفع'])]),
          ], { gap: 28, stack: 'tablet' }),
          { pad_y: 40, width: 'normal', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، عندي سؤال عن طلب الاستقدام'),
      ],
    },
    {
      name: 'المستندات والخطوات',
      slug: 'documents',
      seo: { title: 'وصلنا طلبك – {{firma}}', noindex: true },
      blocks: [
        stepBar(3, REC_STEPS),
        stepHero('وصلنا طلبك ✅', 'مسؤول المتابعة بيتواصل معك على الواتساب ويرسل لك السير الذاتية. جهّز المستندات تحت عشان ما يتأخر الطلب.'),
        section(
          row([
            col(6, [checkCard('المستندات المطلوبة', ['اكتب هنا المستندات المطلوبة حسب نوع الخدمة', 'مثلاً: صورة الهوية أو الإقامة', 'ما يثبت القدرة المالية حسب اشتراطات مساند', 'حساب مفعّل في مساند وأبشر'])]),
            col(6, [checkCard('اللي بيصير بعدها', ['تختار السيرة الذاتية', 'نصدر العقد في مساند وتسدد على المنصة', 'نتابع التأشيرة والسفر', 'نبلغك بموعد الوصول']), { type: 'button', text: 'أرسل المستندات على الواتساب', url: waLink('السلام عليكم، هذي المستندات لطلب الاستقدام'), align: 'center' }]),
          ], { gap: 28, stack: 'tablet' }),
          { pad_y: 48, width: 'normal', bg: 'token:surface' },
        ),
        whatsappFloat('السلام عليكم، عندي سؤال عن المستندات'),
      ],
    },
    privacyAr(),
  ],
  workflows: [
    {
      key: 'nurture',
      name: 'استقدام: متابعة الطلب لحد فتح العقد',
      trigger: { type: 'form.submitted', config: { form_id: 'form:request' } },
      settings: { allow_reentry: false },
      steps: [
        { type: 'add_tag', tags: ['ليد-استقدام'] },
        { type: 'notify', subject: 'طلب استقدام: {{contact.name}}', body: '{{contact.name}} – {{contact.phone}} – {{contact.city}}\nالمهنة: {{contact.custom.profession}} – الجنسية: {{contact.custom.nationality}}' },
        { type: 'create_task', title: 'أرسل سير ذاتية لـ {{contact.name}} ({{contact.custom.profession}})', due_in_days: 0 },
        wa('recruit_lead_welcome', 'هلا {{contact.first_name|}} 👋\nوصلنا طلبك في {{location.name}} ({{contact.custom.profession}}).\nمسؤول المتابعة بيرسل لك السير الذاتية المناسبة. إذا عندك أي سؤال اكتبه هنا.'),
        wait(30, 'minutes'),
        { type: 'if', match: 'all', conditions: [{ field: 'tag', op: 'not_has', value: 'تفاصيل-استقدام' }], then: [wa('recruit_details_nudge', 'يا {{contact.first_name|}}، باقي أسئلة بسيطة عشان نرشح لك الأنسب 👇\n{{page:details}}')], else: [] },
        nextWorkday('10:30'),
        stopIfTag('عقد-مفتوح'),
        wa('recruit_followup_cv', 'صباح الخير يا {{contact.first_name|}} ☀️\nوصلتك السير الذاتية؟ تبغى نرسل لك خيارات زيادة؟'),
        wait(2, 'days'),
        stopIfTag('عقد-مفتوح'),
        { type: 'send_email', isHtml: true, subject: 'خطوات الاستقدام عن طريق مساند باختصار', body: mail(['هلا {{contact.first_name|}}،', 'عشان تكون الصورة واضحة، هذي الخطوات باختصار:', '١- تختار السيرة الذاتية المناسبة.<br>٢- نصدر العقد في مساند وتسدد على المنصة.<br>٣- نتابع التأشيرة والسفر.<br>٤- نبلغك بموعد الوصول والاستلام.', 'إذا تبغى نبدأ، رد على هالإيميل أو كلمنا واتساب.', 'فريق {{location.name}}']) },
        wait(3, 'days'),
        stopIfTag('عقد-مفتوح'),
        wa('recruit_followup_last', 'يا {{contact.first_name|}}، نخلي طلبك مفتوح ولا نقفله؟ 🙏\nرد بـ "كمل" ونرتب لك الخطوة الجاية.'),
        { type: 'add_tag', tags: ['متابعة-خلصت'] },
      ],
    },
    {
      key: 'details',
      name: 'استقدام: وصلت تفاصيل الطلب ← تصنيف وتنبيه',
      trigger: { type: 'form.submitted', config: { form_id: 'form:details' } },
      steps: [
        { type: 'add_tag', tags: ['تفاصيل-استقدام'] },
        { type: 'if', match: 'all', conditions: [{ field: 'contact.custom.timeline', op: 'equals', value: 'بأسرع وقت' }], then: [{ type: 'add_tag', tags: ['ليد-ساخن'] }, { type: 'notify', subject: '🔥 يحتاج بأسرع وقت: {{contact.name}}', body: 'الخدمة: {{contact.custom.service_type}} – مساند: {{contact.custom.musaned}}\nكلّمه الحين.' }], else: [{ type: 'add_tag', tags: ['ليد-دافي'] }] },
        { type: 'if', match: 'all', conditions: [{ field: 'contact.custom.musaned', op: 'not_equals', value: 'نعم' }], then: [wa('recruit_musaned_help', 'يا {{contact.first_name|}}، لاحظنا إنك تحتاج مساعدة في مساند 👍\nمسؤول المتابعة بيشرح لك الخطوات خطوة بخطوة.')], else: [] },
      ],
    },
    {
      key: 'replied',
      name: 'استقدام: العميل رد ← وقف الرسايل الأوتوماتيك',
      trigger: { type: 'message.inbound', config: { channel: 'whatsapp' } },
      steps: [
        { type: 'add_tag', tags: ['رد-على-واتساب'] },
        { type: 'remove_from_workflow', workflow_id: 'workflow:nurture' },
        { type: 'notify', subject: '{{contact.name}} رد على واتساب', body: 'المتابعة الأوتوماتيك وقفت. كمّل معه، ولما يفتح العقد حط له تاج "عقد-مفتوح".' },
      ],
    },
  ],
};

/** The conversion layer (offer, problems, guarantee, objections, next steps) on top of the hand-written funnels. */
const BOOSTS: Record<string, Boost> = { ...MEDICAL_BOOSTS, ...ELEVATOR_BOOSTS, ...REALESTATE_BOOSTS, ...RECRUITMENT_BOOSTS, ...ERP_BOOSTS };
const boosted = (t: SiteTemplate, c: typeof MED): SiteTemplate => (BOOSTS[t.id] ? boostTemplate(t, BOOSTS[t.id], c) : t);

export const AR_FUNNEL_TEMPLATES: SiteTemplate[] = [boosted(medical, MED), boosted(elevators, ELV), boosted(realEstate, RE), boosted(services, SRV), boosted(recruitment, REC)];
