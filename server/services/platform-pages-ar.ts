/**
 * The platform's public Arabic pages in approval mode (modules/platform-approval.ts): the home page, the request form and the
 * message pages. Server-rendered, right to left, no scripts and nothing loaded from third parties – the fonts are the Arabic ones
 * the app ships (/fonts/ar/…) and every picture of the product is drawn in HTML and CSS.
 */

export const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export interface PlatformBrand {
  name: string;
  logo: string;
  logoDark: string;
  color: string;
}

export const COUNTRIES: [string, string, string][] = [
  ['EG', 'مصر', 'Africa/Cairo'],
  ['SA', 'السعودية', 'Asia/Riyadh'],
  ['AE', 'الإمارات', 'Asia/Dubai'],
  ['KW', 'الكويت', 'Asia/Kuwait'],
  ['QA', 'قطر', 'Asia/Qatar'],
  ['BH', 'البحرين', 'Asia/Bahrain'],
  ['OM', 'عُمان', 'Asia/Muscat'],
  ['JO', 'الأردن', 'Asia/Amman'],
  ['LY', 'ليبيا', 'Africa/Tripoli'],
  ['MA', 'المغرب', 'Africa/Casablanca'],
  ['OT', 'دولة أخرى', 'Africa/Cairo'],
];

const safeColor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1e2ba8');

const FONTS = `@font-face{font-family:"Alexandria";src:url("/fonts/ar/alexandria.woff2") format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Tajawal";src:url("/fonts/ar/tajawal-regular.woff2") format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"Tajawal";src:url("/fonts/ar/tajawal-bold.woff2") format("woff2");font-weight:700;font-display:swap}
@font-face{font-family:"Tajawal";src:url("/fonts/ar/tajawal-extrabold.woff2") format("woff2");font-weight:800;font-display:swap}`;

const BASE_CSS = (brand: string) => `${FONTS}
:root{--b:${brand};--ink:#0b1030;--ink2:#3b4263;--mut:#6b7394;--line:#e6e8f2;--bg:#f6f7fb;--acc:#ffb547;--ok:#16a36a;--card:#fff;--r:18px}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:"Tajawal",system-ui,sans-serif;color:var(--ink);background:#fff;line-height:1.75;font-size:17px;-webkit-font-smoothing:antialiased}
h1,h2,h3,h4{font-family:"Alexandria","Tajawal",sans-serif;line-height:1.35;margin:0}
a{color:inherit}img{max-width:100%}
.wrap{width:min(1180px,92vw);margin-inline:auto}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5em;padding:.85em 1.6em;border-radius:999px;font-weight:800;text-decoration:none;border:0;cursor:pointer;font:inherit;font-weight:800;transition:transform .15s ease,box-shadow .15s ease,background .15s}
.btn:hover{transform:translateY(-2px)}
.btn:focus-visible,a:focus-visible,label:focus-visible,summary:focus-visible{outline:3px solid var(--acc);outline-offset:3px}
.btn-acc{background:var(--acc);color:#1d1400;box-shadow:0 10px 30px -10px rgba(255,181,71,.8)}
.btn-b{background:var(--b);color:#fff;box-shadow:0 10px 30px -12px color-mix(in srgb,var(--b) 80%,transparent)}
.btn-ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.25)}
.btn-line{background:#fff;color:var(--ink);border:1px solid var(--line)}
header.top{position:sticky;top:0;z-index:20;background:rgba(11,16,48,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.08)}
header.top .wrap{display:flex;align-items:center;gap:28px;height:72px}
.logo{display:flex;align-items:center;text-decoration:none}.logo img{height:34px;width:auto;display:block}
.logo b{font-family:"Alexandria";color:#fff;font-size:22px}
nav.links{display:flex;gap:24px;margin-inline-start:12px}nav.links a{color:#cfd4ee;text-decoration:none;font-weight:700;font-size:15px}nav.links a:hover{color:#fff}
header.top .act{margin-inline-start:auto;display:flex;gap:10px}header.top .btn{padding:.6em 1.25em;font-size:15px}
footer.bot{background:#070a22;color:#aab1d4;padding:56px 0 28px;font-size:15px}
footer.bot .cols{display:grid;grid-template-columns:2fr 1fr 1fr;gap:32px}
footer.bot h4{color:#fff;font-size:16px;margin-bottom:12px}footer.bot a{display:block;color:#aab1d4;text-decoration:none;margin:6px 0}footer.bot a:hover{color:#fff}
footer.bot .copy{border-top:1px solid rgba(255,255,255,.08);margin-top:36px;padding-top:20px;font-size:14px}
@media (max-width:860px){nav.links{display:none}footer.bot .cols{grid-template-columns:1fr}header.top .act .btn-ghost{display:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}`;

function shell(o: { title: string; description: string; brand: PlatformBrand; css: string; body: string; canonical?: string }) {
  const b = o.brand;
  const logo = b.logoDark ? `<img src="${esc(b.logoDark)}" alt="${esc(b.name)}">` : `<b>${esc(b.name)}</b>`;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.description)}"><meta name="theme-color" content="#0b1030">
<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description)}"><meta property="og:locale" content="ar_AR">
${o.canonical ? `<link rel="canonical" href="${esc(o.canonical)}">` : ''}<link rel="icon" href="/icon.svg">
<link rel="preload" href="/fonts/ar/alexandria.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/ar/tajawal-regular.woff2" as="font" type="font/woff2" crossorigin>
<style>${BASE_CSS(safeColor(b.color))}${o.css}</style></head><body>
<a href="#main" style="position:absolute;inset-inline-start:-999px">تخطَّ إلى المحتوى</a>
<header class="top"><div class="wrap"><a class="logo" href="/" aria-label="${esc(b.name)} – الرئيسية">${logo}</a>
<nav class="links" aria-label="أقسام الصفحة"><a href="/#features">المميزات</a><a href="/#who">لمين؟</a><a href="/#templates">القوالب</a><a href="/#how">إزاي تبدأ</a><a href="/#faq">أسئلة</a></nav>
<div class="act"><a class="btn btn-ghost" href="/app">تسجيل الدخول</a><a class="btn btn-acc" href="/start">اطلب حسابك</a></div></div></header>
<main id="main">${o.body}</main>
<footer class="bot"><div class="wrap"><div class="cols">
<div><a class="logo" href="/" style="margin:0 0 12px">${logo}</a><p style="margin:0;max-width:420px">منصة واحدة بالعربي تجمع العملاء والمحادثات والصفحات والحجوزات والأتمتة، للوكالات والشركات في مصر والخليج.</p></div>
<div><h4>المنصة</h4><a href="/#features">المميزات</a><a href="/#templates">القوالب الجاهزة</a><a href="/#faq">الأسئلة الشائعة</a></div>
<div><h4>حسابك</h4><a href="/start?type=agency">حساب وكالة</a><a href="/start?type=business">حساب لنشاط واحد</a><a href="/app">تسجيل الدخول</a></div>
</div><div class="copy">© ${new Date().getFullYear()} ${esc(b.name)}. كل الحقوق محفوظة.</div></div></footer>
</body></html>`;
}

// --- home ------------------------------------------------------------------------------------------------------------------

const HOME_CSS = `
.hero{position:relative;overflow:hidden;background:radial-gradient(1200px 600px at 85% -10%,color-mix(in srgb,var(--b) 75%,transparent),transparent 60%),radial-gradient(900px 500px at 0% 110%,rgba(255,181,71,.18),transparent 60%),#0b1030;color:#fff;padding:84px 0 110px}
.hero:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at 60% 30%,#000 20%,transparent 70%);-webkit-mask-image:radial-gradient(ellipse at 60% 30%,#000 20%,transparent 70%)}
.hero .wrap{position:relative;display:grid;grid-template-columns:1.02fr 1fr;gap:48px;align-items:center}
.pill{display:inline-flex;gap:8px;align-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);padding:6px 14px;border-radius:999px;font-size:14px;font-weight:700;color:#e5e8ff}
.pill i{width:8px;height:8px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 4px rgba(255,181,71,.25)}
.hero h1{font-size:clamp(34px,4.6vw,58px);font-weight:800;margin:18px 0 18px;letter-spacing:-.5px}
.hero h1 em{font-style:normal;background:linear-gradient(90deg,var(--acc),#ffd89a);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p.lead{font-size:19px;color:#cdd2ef;max-width:560px;margin:0 0 30px}
.hero .ctas{display:flex;gap:12px;flex-wrap:wrap}.hero .ctas .btn{font-size:17px;padding:1em 1.8em}
.hero .trust{display:flex;gap:22px;flex-wrap:wrap;margin-top:30px;color:#aeb5da;font-size:15px;font-weight:700}
.hero .trust span:before{content:"✓";color:var(--acc);margin-inline-end:6px}
/* product collage */
.stage{position:relative;height:500px}
.panel{position:absolute;background:#fff;color:var(--ink);border-radius:20px;box-shadow:0 40px 80px -30px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.06)}
.dash{inset-inline-start:0;top:30px;width:92%;padding:16px 16px 18px;transform:perspective(1400px) rotateY(8deg) rotateX(4deg);transform-origin:left center}
.dash .bar{display:flex;align-items:center;gap:8px;margin-bottom:12px}.dash .bar i{width:10px;height:10px;border-radius:50%;background:#e3e6f0}
.dash .bar b{margin-inline-start:auto;font-size:13px;color:var(--mut);font-family:"Alexandria"}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px}
.kpi{background:var(--bg);border-radius:12px;padding:10px 12px}.kpi small{display:block;color:var(--mut);font-size:12px}.kpi strong{font-family:"Alexandria";font-size:20px}
.kpi .up{color:var(--ok);font-size:12px;font-weight:800}
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.col{background:var(--bg);border-radius:12px;padding:8px}.col h5{margin:2px 4px 8px;font:700 12px "Alexandria";color:var(--ink2)}
.deal{background:#fff;border-radius:10px;padding:8px 10px;margin-bottom:7px;font-size:12.5px;box-shadow:0 1px 0 var(--line),0 4px 12px -8px rgba(11,16,48,.25)}
.deal b{display:block;font-size:13px}.deal span{color:var(--mut)}.deal .tag{display:inline-block;background:color-mix(in srgb,var(--b) 12%,#fff);color:var(--b);border-radius:6px;padding:0 6px;font-size:11px;font-weight:800}
.chat{inset-inline-end:-6px;bottom:22px;width:250px;padding:14px;animation:float 6s ease-in-out infinite}
.chat .who{display:flex;gap:10px;align-items:center;margin-bottom:10px}.av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#25d366,#0e9f5a);display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px}
.chat .who b{font-size:14px}.chat .who small{display:block;color:var(--ok);font-size:12px}
.msg{font-size:13px;padding:8px 11px;border-radius:14px;margin:6px 0;max-width:90%}.msg.in{background:var(--bg)}.msg.out{background:#dcf8e6;margin-inline-start:auto}
.toast{inset-inline-end:40px;top:-8px;width:230px;padding:12px 14px;display:flex;gap:12px;align-items:center;animation:float 7s ease-in-out -2s infinite}
.toast .ic{width:40px;height:40px;border-radius:12px;background:color-mix(in srgb,var(--acc) 30%,#fff);display:grid;place-items:center;font-size:20px}
.toast b{font-size:14px;display:block}.toast span{font-size:12.5px;color:var(--mut)}
.flow{inset-inline-start:-18px;bottom:-14px;padding:12px 14px;width:220px;animation:float 8s ease-in-out -4s infinite}
.flow h6{margin:0 0 8px;font:700 12px "Alexandria";color:var(--mut)}
.node{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;background:var(--bg);border-radius:10px;padding:6px 9px;position:relative}
.node+.node{margin-top:14px}.node+.node:before{content:"";position:absolute;inset-inline-start:20px;top:-14px;height:14px;border-inline-start:2px dashed #c9cde0}
.node i{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-style:normal;color:#fff;font-size:12px}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
/* sections */
section{padding:96px 0}.eyebrow{color:var(--b);font-weight:800;font-size:15px;letter-spacing:.2px}
.sh{text-align:center;max-width:760px;margin:0 auto 48px}.sh h2{font-size:clamp(28px,3.3vw,42px);margin:10px 0 14px}.sh p{color:var(--ink2);margin:0;font-size:18px}
.strip{background:var(--bg);padding:26px 0;border-bottom:1px solid var(--line)}
.strip .wrap{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:center;color:var(--ink2);font-weight:800;font-size:15px}
.strip span{display:inline-flex;align-items:center;gap:8px}.strip span:before{content:"";width:8px;height:8px;border-radius:3px;background:var(--b);opacity:.7}
/* tabs (no script: radio buttons) */
.tabs input{position:absolute;opacity:0;pointer-events:none}
.tablist{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:34px}
.tablist label{cursor:pointer;padding:.7em 1.3em;border-radius:999px;background:var(--bg);font-weight:800;color:var(--ink2);border:1px solid var(--line);transition:.15s}
.tablist label:hover{color:var(--ink)}
.tp{display:none;grid-template-columns:1fr 1.05fr;gap:44px;align-items:center}
#t1:checked~.tablist label[for=t1],#t2:checked~.tablist label[for=t2],#t3:checked~.tablist label[for=t3],#t4:checked~.tablist label[for=t4],#t5:checked~.tablist label[for=t5]{background:var(--ink);color:#fff;border-color:var(--ink)}
#t1:checked~.panes .p1,#t2:checked~.panes .p2,#t3:checked~.panes .p3,#t4:checked~.panes .p4,#t5:checked~.panes .p5{display:grid}
#t1:focus-visible~.tablist label[for=t1],#t2:focus-visible~.tablist label[for=t2],#t3:focus-visible~.tablist label[for=t3],#t4:focus-visible~.tablist label[for=t4],#t5:focus-visible~.tablist label[for=t5]{outline:3px solid var(--acc);outline-offset:3px}
.tp h3{font-size:30px;margin:6px 0 12px}.tp p{color:var(--ink2);margin:0 0 18px}
.ticks{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:10px 18px}
.ticks li{position:relative;padding-inline-start:30px;font-weight:700}
.ticks li:before{content:"✓";position:absolute;inset-inline-start:0;top:2px;width:21px;height:21px;border-radius:7px;background:color-mix(in srgb,var(--b) 12%,#fff);color:var(--b);display:grid;place-items:center;font-size:13px;line-height:1}
.vis{background:linear-gradient(160deg,color-mix(in srgb,var(--b) 10%,#fff),#fff 60%);border:1px solid var(--line);border-radius:28px;padding:28px;min-height:330px;position:relative;overflow:hidden}
.vis .panel{position:relative;inset:auto;transform:none;box-shadow:0 24px 50px -28px rgba(11,16,48,.45),0 0 0 1px var(--line)}
.formmock{padding:18px;max-width:330px}.formmock h6{margin:0 0 10px;font:800 16px "Alexandria"}
.fi{height:38px;border-radius:10px;background:var(--bg);border:1px solid var(--line);margin-bottom:9px;display:flex;align-items:center;padding:0 12px;color:var(--mut);font-size:13px}
.fbtn{height:42px;border-radius:10px;background:var(--b);color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px}
.side{position:absolute!important;inset-inline-end:22px;bottom:24px;width:200px;padding:12px}
.side b{font-size:13px}.side .row{display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink2);margin-top:6px}
.cal{padding:16px;max-width:360px}.cal .g{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px}
.cal .g span{aspect-ratio:1;border-radius:8px;background:var(--bg);display:grid;place-items:center;font-size:12px;color:var(--ink2)}
.cal .g span.on{background:var(--b);color:#fff;font-weight:800}.cal .g span.x{opacity:.35}
.inv{padding:16px;max-width:340px}.inv .l{display:flex;justify-content:space-between;font-size:13px;padding:7px 0;border-bottom:1px dashed var(--line)}
.inv .t{display:flex;justify-content:space-between;font:800 16px "Alexandria";padding-top:10px}
.paid{display:inline-block;background:#e6f7ef;color:var(--ok);font-weight:800;font-size:12px;border-radius:999px;padding:2px 10px}
.stars{color:#f5a524;font-size:16px;letter-spacing:2px}
.rev{padding:14px;max-width:320px}.rev p{font-size:13.5px;margin:6px 0 0;color:var(--ink2)}
.bc{padding:16px;max-width:340px}.bc .seg{display:flex;align-items:center;gap:10px;margin:8px 0;font-size:13px;font-weight:700}
.bc .seg i{flex:1;height:8px;border-radius:99px;background:var(--bg);overflow:hidden;position:relative}.bc .seg i:after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:var(--w);background:var(--b);border-radius:99px}
/* who */
.who2{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.aud{border-radius:28px;padding:38px;position:relative;overflow:hidden;border:1px solid var(--line);background:#fff}
.aud.ag{background:linear-gradient(150deg,#0b1030,color-mix(in srgb,var(--b) 70%,#0b1030));color:#fff;border:0}
.aud .k{font-weight:800;font-size:14px;opacity:.8}.aud h3{font-size:28px;margin:8px 0 12px}.aud p{margin:0 0 20px;opacity:.9}
.aud ul{margin:0 0 26px;padding:0;list-style:none}.aud li{padding:6px 0;padding-inline-start:28px;position:relative;font-weight:700}
.aud li:before{content:"";position:absolute;inset-inline-start:0;top:14px;width:14px;height:14px;border-radius:5px;background:var(--acc)}
.aud.biz li:before{background:var(--b)}
.aud .tree{position:absolute;inset-inline-end:-30px;top:-30px;width:220px;opacity:.13;font:800 180px/1 "Alexandria"}
/* templates */
.tpl{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.tc{border:1px solid var(--line);border-radius:22px;padding:24px;background:#fff;transition:.2s;position:relative;overflow:hidden}
.tc:hover{transform:translateY(-4px);box-shadow:0 24px 50px -30px rgba(11,16,48,.4)}
.tc .em{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:26px;margin-bottom:14px}
.tc h4{font-size:20px;margin-bottom:6px}.tc p{margin:0;color:var(--ink2);font-size:15.5px}.tc .n{position:absolute;inset-inline-end:20px;top:22px;font-weight:800;font-size:13px;color:var(--b);background:color-mix(in srgb,var(--b) 10%,#fff);border-radius:999px;padding:2px 10px}
/* how */
.how{background:var(--bg)}.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;counter-reset:s}
.step{background:#fff;border-radius:24px;padding:30px;border:1px solid var(--line);position:relative}
.step:before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:var(--ink);color:#fff;font:800 20px "Alexandria";margin-bottom:16px}
.step h4{font-size:20px;margin-bottom:6px}.step p{margin:0;color:var(--ink2)}
/* pillars */
.pillars{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.pl{padding:24px;border-radius:22px;background:var(--bg)}.pl b{display:block;font:800 18px "Alexandria";margin:10px 0 4px}.pl span{color:var(--ink2);font-size:15.5px}
.pl .em{font-size:28px}
/* faq */
.faq{max-width:820px;margin:0 auto}
.faq details{border:1px solid var(--line);border-radius:18px;padding:18px 22px;margin-bottom:12px;background:#fff}
.faq summary{cursor:pointer;font:700 18px "Alexandria";list-style:none;display:flex;justify-content:space-between;gap:16px}
.faq summary::-webkit-details-marker{display:none}.faq summary:after{content:"+";font-size:24px;color:var(--b);line-height:1}
.faq details[open] summary:after{content:"–"}.faq details p{margin:12px 0 0;color:var(--ink2)}
/* final */
.final{padding:0 0 96px}.final .box{border-radius:32px;padding:64px 40px;text-align:center;color:#fff;background:radial-gradient(700px 300px at 50% 0%,color-mix(in srgb,var(--b) 80%,transparent),transparent 70%),#0b1030;position:relative;overflow:hidden}
.final h2{font-size:clamp(28px,3.4vw,44px);margin-bottom:12px}.final p{color:#cdd2ef;margin:0 auto 28px;max-width:560px;font-size:18px}
.final .ctas{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
@media (max-width:980px){.hero .wrap,.tp{grid-template-columns:1fr}.stage{height:440px;margin-top:10px}.who2,.steps,.tpl{grid-template-columns:1fr}.pillars{grid-template-columns:1fr 1fr}}
@media (max-width:560px){.stage{height:400px}.dash{width:100%;transform:none}.chat{width:210px}.toast{inset-inline-end:0;width:200px}.flow{display:none}.ticks{grid-template-columns:1fr}.pillars{grid-template-columns:1fr}.kpi strong{font-size:16px}section{padding:72px 0}}`;

export function homePage(o: { brand: PlatformBrand; canonical: string }): string {
  const tabs: { k: string; title: string; h: string; p: string; items: string[]; vis: string }[] = [
    {
      k: 'جذب العملاء',
      title: 'هات عملاء أكتر من غير ما تكلم حد',
      h: 'كل عميل جديد يدخل السيستم لوحده',
      p: 'صفحات هبوط وفانلز وفورمز بالعربي، مربوطة بإعلاناتك. أول ما حد يسيب بياناته بيتسجّل عندك ويبدأ معاه المتابعة تلقائي.',
      items: ['فانلز متعددة الخطوات', 'صفحات هبوط ومواقع', 'فورمز واستبيانات', 'تتبع مصدر كل عميل', 'شات على موقعك', 'روابط وكيو آر للحملات'],
      vis: `<div class="panel formmock"><h6>احجز استشارتك المجانية</h6><div class="fi">الاسم</div><div class="fi">رقم الموبايل (واتساب)</div><div class="fi">الخدمة المطلوبة</div><div class="fbtn">احجز دلوقتي</div></div>
<div class="panel side"><b>عميل جديد ✨</b><div class="row"><span>المصدر</span><span>إعلان فيسبوك</span></div><div class="row"><span>الخطوة</span><span>اتواصل معاه</span></div></div>`,
    },
    {
      k: 'المتابعة',
      title: 'متابعة تلقائية لحد ما العميل يقرر',
      h: 'متسيبش عميل يبرد',
      p: 'صندوق محادثات واحد لكل القنوات، وأتمتة بتبعت الرسالة الصح في الوقت الصح: تأكيد، تذكير، متابعة، وعرض.',
      items: ['صندوق محادثات موحّد', 'أتمتة بشروط وفروع', 'رسائل واتساب وإيميل', 'مراحل البيع (Pipeline)', 'مهام وتذكيرات للفريق', 'تطبيق موبايل'],
      vis: `<div class="panel bc"><h6 style="margin:0 0 8px;font:800 15px Alexandria">أتمتة: عميل جديد من الفورم</h6>
<div class="node"><i style="background:#1e2ba8">١</i>الفورم اتبعت</div><div class="node"><i style="background:#16a36a">٢</i>رسالة ترحيب على واتساب</div><div class="node"><i style="background:#ffb547;color:#1d1400">٣</i>انتظر يوم</div><div class="node"><i style="background:#e5484d">٤</i>لو محجزش: ابعت تذكير</div></div>`,
    },
    {
      k: 'إغلاق البيع',
      title: 'اقفل البيعة أسرع',
      h: 'من أول رسالة لحد الفاتورة',
      p: 'مواعيد بتتحجز أونلاين، عروض أسعار وفواتير، ومرحلة كل صفقة قدامك عشان تعرف تركز فين.',
      items: ['حجز مواعيد أونلاين', 'تذكير قبل الميعاد', 'عروض أسعار وفواتير', 'مراحل الصفقات', 'تقارير المبيعات', 'تقييم العملاء المحتملين'],
      vis: `<div class="panel cal"><b style="font:800 15px Alexandria">اختار ميعادك</b><div class="g">${Array.from({ length: 28 }, (_, i) => `<span class="${[3, 9, 12, 17, 23].includes(i) ? 'on' : [0, 6, 7, 13, 14, 20, 21, 27].includes(i) ? 'x' : ''}">${i + 1}</span>`).join('')}</div></div>
<div class="panel side inv" style="width:220px"><div class="l"><span>باقة الإعلانات</span><span>٥٬٠٠٠</span></div><div class="l"><span>تصميم المحتوى</span><span>٢٬٥٠٠</span></div><div class="t"><span>الإجمالي</span><span>٧٬٥٠٠</span></div><span class="paid">اتدفعت</span></div>`,
    },
    {
      k: 'الولاء والتقييمات',
      title: 'خلي عملاءك يتكلموا عنك',
      h: 'سمعة أقوى ومبيعات من الترشيحات',
      p: 'اطلب التقييم بعد كل خدمة تلقائي، وابني مجتمع وكورسات لعملاءك، وكافئ اللي بيرشّحوك.',
      items: ['طلب التقييمات تلقائي', 'متابعة السمعة', 'نظام تسويق بالعمولة', 'كورسات ومجتمعات', 'استبيانات رضا العملاء', 'عضويات'],
      vis: `<div class="panel rev"><b style="font-size:14px">رسالة طلب تقييم تلقائية</b><p>أهلاً سارة، سعدنا بزيارتك 🌟 قيّمي تجربتك معانا في ثانية:</p><div class="stars" style="margin-top:8px">★★★★★</div></div>
<div class="panel side rev" style="width:210px"><b style="font-size:13px">بتتبعت لوحدها</b><p>بعد كل زيارة أو خدمة بيوم</p></div>`,
    },
    {
      k: 'إعادة التنشيط',
      title: 'رجّع العملاء القدام',
      h: 'فلوسك موجودة في قايمة عملاءك',
      p: 'قسّم عملاءك بذكاء وابعت حملات في المواسم والمناسبات، وفعّل اللي بطّلوا يتعاملوا معاك.',
      items: ['حملات إيميل وواتساب', 'قوائم ذكية بالشروط', 'رسائل المناسبات والمواسم', 'نشرات دورية', 'تقسيم حسب الاهتمام', 'تقارير الحملات'],
      vis: `<div class="panel bc"><h6 style="margin:0 0 10px;font:800 15px Alexandria">حملة رمضان</h6>
<div class="seg">اتبعتت<i style="--w:100%"></i>١٬٢٠٠</div><div class="seg">اتفتحت<i style="--w:68%"></i>٨١٦</div><div class="seg">ردّوا<i style="--w:24%"></i>٢٨٨</div><div class="seg">حجزوا<i style="--w:9%"></i>١٠٨</div>
<small style="color:var(--mut)">أرقام توضيحية</small></div>`,
    },
  ];
  const tabsHtml = `<div class="tabs">${tabs.map((_, i) => `<input type="radio" name="tab" id="t${i + 1}"${i === 0 ? ' checked' : ''}>`).join('')}
<div class="tablist" role="presentation">${tabs.map((t, i) => `<label for="t${i + 1}">${esc(t.k)}</label>`).join('')}</div>
<div class="panes">${tabs
    .map(
      (t, i) => `<div class="tp p${i + 1}"><div><span class="eyebrow">${esc(t.k)}</span><h3>${esc(t.title)}</h3><p>${esc(t.p)}</p><ul class="ticks">${t.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="vis" aria-hidden="true">${t.vis}</div></div>`,
    )
    .join('')}</div></div>`;

  const templates: [string, string, string, string, string][] = [
    ['🩺', '#e7f6ff', 'العيادات والمراكز الطبية', 'أسنان، جلدية وتجميل، علاج طبيعي، تحاليل، عيون: حجز ومتابعة وتذكير.', '٦ قوالب'],
    ['🛗', '#fff3dc', 'المصاعد', 'تركيب وصيانة وتحديث: طلب معاينة وعرض سعر ومتابعة العقد.', '٥ قوالب'],
    ['🏢', '#ecebff', 'العقارات', 'سكني وتجاري واستثماري وأراضي: تأهيل المشتري ومعاينة الوحدة.', '٥ قوالب'],
    ['🧳', '#e8f8ef', 'الاستقدام', 'استقدام، استئجار شهري، نقل كفالة، سائقين، عمالة للشركات.', '٥ قوالب'],
    ['🧾', '#fdeaea', 'أنظمة ERP', 'للشركات الصغيرة والتجزئة والمصانع والمقاولات والموارد البشرية.', '٥ قوالب'],
    ['🤝', '#f1f3f9', 'خدمات الشركات B2B', 'استشارات وخدمات للشركات: طلب عرض ومكالمة تعارف.', 'قالب'],
  ];

  const body = `
<section class="hero" style="padding-top:72px"><div class="wrap">
<div><span class="pill"><i></i>منصة عربية كاملة للنمو والمبيعات</span>
<h1>كل اللي بيحتاجه بيزنسك عشان يكبر، <em>في سيستم واحد</em></h1>
<p class="lead">اجمع عملاءك، تابعهم تلقائي على واتساب والإيميل، احجز مواعيدك، وابني صفحاتك وفانلزك بالعربي. للوكالات اللي بتدير عملاء، وللشركات اللي عايزة تنظم شغلها.</p>
<div class="ctas"><a class="btn btn-acc" href="/start?type=agency">سجّل كوكالة</a><a class="btn btn-ghost" href="/start?type=business">حساب لنشاطك</a></div>
<div class="trust"><span>واجهة عربية من اليمين للشمال</span><span>قوالب جاهزة لسوق مصر والخليج</span><span>حسابات فرعية لكل عميل</span></div></div>
<div class="stage" aria-hidden="true">
<div class="panel dash"><div class="bar"><i></i><i></i><i></i><b>لوحة التحكم</b></div>
<div class="kpis"><div class="kpi"><small>عملاء جدد</small><strong>٣٤٢</strong> <span class="up">▲ ١٨٪</span></div><div class="kpi"><small>مواعيد محجوزة</small><strong>٨٧</strong> <span class="up">▲ ١٢٪</span></div><div class="kpi"><small>صفقات مقفولة</small><strong>٢٩</strong> <span class="up">▲ ٩٪</span></div></div>
<div class="board"><div class="col"><h5>عميل جديد</h5><div class="deal"><b>عيادة النور</b><span>إعلان سناب</span></div><div class="deal"><b>أحمد سمير</b><span>فورم الموقع</span></div></div>
<div class="col"><h5>تم التواصل</h5><div class="deal"><b>شركة المدار</b><span class="tag">عرض سعر</span></div><div class="deal"><b>سارة خالد</b><span>واتساب</span></div></div>
<div class="col"><h5>اتقفلت</h5><div class="deal"><b>مجمع الرحاب</b><span class="tag">١٢٬٠٠٠</span></div></div></div></div>
<div class="panel toast"><div class="ic">📅</div><div><b>حجز جديد</b><span>بكرة الساعة ٧ مساءً</span></div></div>
<div class="panel chat"><div class="who"><div class="av">م</div><div><b>محمد علي</b><small>متصل الآن</small></div></div><div class="msg in">عايز أعرف أسعار الباقات</div><div class="msg out">أهلاً محمد 👋 بعتلك التفاصيل، تحب نحجزلك مكالمة؟</div></div>
<div class="panel flow"><h6>أتمتة شغالة</h6><div class="node"><i style="background:var(--b)">⚡</i>فورم جديد</div><div class="node"><i style="background:#16a36a">✉</i>رسالة ترحيب</div></div>
</div></div></section>
<div class="strip"><div class="wrap"><span>إدارة العملاء CRM</span><span>فانلز وصفحات هبوط</span><span>أتمتة</span><span>حجز مواعيد</span><span>حملات واتساب وإيميل</span><span>فواتير</span><span>كورسات ومجتمعات</span><span>تقارير</span></div></div>
<section id="features"><div class="wrap"><div class="sh"><span class="eyebrow">المميزات</span><h2>رحلة العميل كلها في مكان واحد</h2><p>بدل ما تدفع اشتراك في خمس أدوات وتنقل البيانات بينهم، كل حاجة هنا مربوطة ببعضها.</p></div>${tabsHtml}</div></section>
<section id="who" style="padding-top:0"><div class="wrap"><div class="sh"><span class="eyebrow">لمين المنصة؟</span><h2>اختار نوع الحساب اللي يناسبك</h2><p>كل طلب بيتراجع من فريقنا قبل التفعيل عشان نضمن جودة الحسابات على المنصة.</p></div>
<div class="who2"><div class="aud ag"><div class="tree">◆</div><span class="k">حساب وكالة</span><h3>للوكالات اللي بتدير عملاء</h3><p>حساب رئيسي ليك، وتحته حساب فرعي مستقل لكل عميل، بشعارك وألوانك.</p>
<ul><li>حسابات فرعية غير محدودة لعملاءك</li><li>شعارك ودومينك أنت (White-label)</li><li>فريقك وصلاحيات لكل واحد</li><li>قوالب جاهزة تنسخها لأي عميل</li></ul><a class="btn btn-acc" href="/start?type=agency">سجّل وكالتك</a></div>
<div class="aud biz"><div class="tree" style="color:var(--b)">●</div><span class="k" style="color:var(--b)">حساب فردي</span><h3>لنشاط واحد أو شركة</h3><p>حساب واحد لبيزنسك، فيه كل الأدوات اللي محتاجها من أول يوم.</p>
<ul><li>إدارة عملاءك ومحادثاتك</li><li>صفحاتك وفانلزك بالعربي</li><li>حجز مواعيد وتذكير تلقائي</li><li>أتمتة المتابعة والحملات</li></ul><a class="btn btn-b" href="/start?type=business">سجّل نشاطك</a></div></div></div></section>
<section id="templates" style="background:var(--bg)"><div class="wrap"><div class="sh"><span class="eyebrow">ابدأ من غير ما تبني من الصفر</span><h2>قوالب جاهزة لسوقنا</h2><p>فانلز كاملة بصفحاتها وفورمزها ورسايل المتابعة، مكتوبة بالعربي ومجهزة لقطاعات مصر والخليج.</p></div>
<div class="tpl">${templates.map(([e, bg, h, p, n]) => `<div class="tc"><span class="n">${n}</span><div class="em" style="background:${bg}">${e}</div><h4>${esc(h)}</h4><p>${esc(p)}</p></div>`).join('')}</div></div></section>
<section id="how"><div class="wrap"><div class="sh"><span class="eyebrow">إزاي تبدأ</span><h2>تلات خطوات وحسابك يشتغل</h2></div>
<div class="steps"><div class="step"><h4>ابعت طلبك</h4><p>اختار وكالة أو حساب فردي، واكتب بياناتك. بياخد دقيقة.</p></div>
<div class="step"><h4>بنراجع ونفعّل</h4><p>فريقنا بيراجع الطلب ويفعّل حسابك، وبنتواصل معاك على رقمك.</p></div>
<div class="step"><h4>ابدأ شغلك</h4><p>ادخل بإيميلك وكلمة السر، اختار قالب جاهز، وابدأ تستقبل عملاء.</p></div></div>
<div class="pillars" style="margin-top:28px"><div class="pl"><span class="em">🧭</span><b>عربي بالكامل</b><span>الواجهة والصفحات والرسايل من اليمين للشمال.</span></div><div class="pl"><span class="em">🧩</span><b>كله مربوط ببعضه</b><span>العميل والمحادثة والحجز والفاتورة في ملف واحد.</span></div><div class="pl"><span class="em">⚙️</span><b>أتمتة بجد</b><span>شروط وفروع وانتظار وأهداف، مش رسالة واحدة وخلاص.</span></div><div class="pl"><span class="em">🔒</span><b>بياناتك منفصلة</b><span>كل حساب معزول، ومحدش يشوف بيانات غيره.</span></div></div></div></section>
<section id="faq" style="background:var(--bg)"><div class="wrap"><div class="sh"><span class="eyebrow">أسئلة شائعة</span><h2>عندك سؤال؟</h2></div><div class="faq">
<details><summary>إيه الفرق بين حساب الوكالة والحساب الفردي؟</summary><p>حساب الوكالة بيديك حساب رئيسي تقدر تعمل تحته حساب فرعي مستقل لكل عميل من عملاءك، وتحط شعارك ودومينك. الحساب الفردي حساب واحد لنشاطك أنت.</p></details>
<details><summary>ليه الحساب محتاج موافقة؟</summary><p>بنراجع كل طلب بنفسنا عشان نتأكد إن الحسابات حقيقية ونساعدك تبدأ صح. بعد الموافقة تقدر تدخل على طول بالإيميل وكلمة السر اللي اخترتهم.</p></details>
<details><summary>هعرف إزاي إن حسابي اتفعّل؟</summary><p>هنتواصل معاك على الرقم اللي كتبته. وتقدر تجرب تسجل دخول في أي وقت: لو الطلب لسه تحت المراجعة هيظهرلك ده.</p></details>
<details><summary>هل الواجهة بالعربي؟</summary><p>أيوه، السيستم كله بالعربي ومن اليمين للشمال، والصفحات والفورمز اللي بتنشرها لعملاءك كمان.</p></details>
<details><summary>أقدر أنقل بياناتي من سيستم تاني؟</summary><p>أيوه، تقدر تستورد عملاءك من ملف Excel أو CSV، وفريقنا يساعدك في البداية.</p></details>
</div></div></section>
<section class="final" style="background:var(--bg);padding-top:0"><div class="wrap"><div class="box"><h2>جاهز تنظّم شغلك وتكبّر مبيعاتك؟</h2><p>ابعت طلبك دلوقتي، وأول ما نوافق تبدأ على طول.</p><div class="ctas"><a class="btn btn-acc" href="/start?type=agency">سجّل كوكالة</a><a class="btn btn-ghost" href="/start?type=business">حساب لنشاطك</a></div></div></div></section>`;

  return shell({
    title: `${o.brand.name} | منصة عربية لإدارة العملاء والمبيعات والأتمتة`,
    description: 'منصة عربية كاملة للوكالات والشركات: إدارة العملاء، فانلز وصفحات هبوط، أتمتة واتساب وإيميل، حجز مواعيد وفواتير، مع قوالب جاهزة لسوق مصر والخليج.',
    brand: o.brand,
    css: HOME_CSS,
    body,
    canonical: o.canonical,
  });
}

// --- request form ------------------------------------------------------------------------------------------------------------

const FORM_CSS = `
.auth{min-height:calc(100vh - 72px);display:grid;grid-template-columns:1fr 1.05fr;background:var(--bg)}
.aside{background:radial-gradient(700px 400px at 100% 0%,color-mix(in srgb,var(--b) 70%,transparent),transparent 65%),#0b1030;color:#fff;padding:64px 56px;display:flex;flex-direction:column;justify-content:center}
.aside h1{font-size:clamp(28px,3vw,40px);margin:0 0 14px}.aside p{color:#cdd2ef;margin:0 0 26px;font-size:18px}
.aside ol{margin:0;padding:0;list-style:none;counter-reset:a}.aside li{counter-increment:a;display:flex;gap:14px;align-items:flex-start;margin-bottom:18px;font-weight:700}
.aside li:before{content:counter(a);flex:none;width:34px;height:34px;border-radius:11px;background:rgba(255,255,255,.1);display:grid;place-items:center;font-family:"Alexandria"}
.aside li span{display:block;font-weight:400;color:#aab1d4;font-size:15px}
.formside{display:flex;align-items:center;justify-content:center;padding:48px 24px}
.card{background:#fff;border-radius:26px;padding:34px;width:min(560px,100%);box-shadow:0 30px 70px -40px rgba(11,16,48,.35);border:1px solid var(--line)}
.card h2{font-size:26px;margin-bottom:6px}.card .sub{color:var(--ink2);margin:0 0 22px}
.types{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px;border:0;padding:0}
.types legend{font-weight:800;margin-bottom:8px}
.types input{position:absolute;opacity:0}
.types label{display:block;border:2px solid var(--line);border-radius:16px;padding:14px;cursor:pointer;transition:.15s}
.types label b{display:block;font:800 16px "Alexandria"}.types label span{font-size:14px;color:var(--mut)}
.types input:checked+label{border-color:var(--b);background:color-mix(in srgb,var(--b) 6%,#fff);box-shadow:0 0 0 4px color-mix(in srgb,var(--b) 12%,transparent)}
.types input:focus-visible+label{outline:3px solid var(--acc);outline-offset:2px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
.f{margin-bottom:14px}.f label{display:block;font-weight:800;font-size:15px;margin-bottom:6px}
.f input,.f select{width:100%;height:48px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;font:inherit;font-size:16px;background:#fff;color:var(--ink)}
.f input:focus,.f select:focus{outline:0;border-color:var(--b);box-shadow:0 0 0 4px color-mix(in srgb,var(--b) 14%,transparent)}
.f input[type=tel],.f input[type=email]{direction:ltr;text-align:right}
.f small{color:var(--mut);font-size:13px}
.err{background:#fdecec;color:#a4262c;border-radius:12px;padding:12px 14px;margin-bottom:16px;font-weight:700}
.hp{position:absolute;inset-inline-start:-9999px;width:1px;height:1px;overflow:hidden}
.card .btn{width:100%;font-size:17px;padding:1em}
.alt{text-align:center;margin:16px 0 0;color:var(--ink2)}.alt a{color:var(--b);font-weight:800}
.msgbox{text-align:center}.msgbox .ic{width:76px;height:76px;border-radius:24px;margin:0 auto 18px;display:grid;place-items:center;font-size:36px;background:color-mix(in srgb,var(--ok) 14%,#fff)}
@media (max-width:900px){.auth{grid-template-columns:1fr}.aside{padding:40px 24px}.grid2,.types{grid-template-columns:1fr}}`;

export interface RequestFormData {
  type: 'agency' | 'business';
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  token: string;
  error?: string;
}

export function requestPage(brand: PlatformBrand, d: RequestFormData): string {
  const ag = d.type === 'agency';
  const body = `<div class="auth"><div class="aside"><h1>${ag ? 'ابدأ وكالتك على المنصة' : 'نظّم شغل نشاطك من النهارده'}</h1>
<p>${ag ? 'حساب رئيسي ليك، وتحته حساب مستقل لكل عميل بشعارك أنت.' : 'حساب واحد فيه العملاء والمحادثات والحجوزات والأتمتة.'}</p>
<ol><li><div>ابعت الطلب<span>بياناتك الأساسية في دقيقة.</span></div></li><li><div>بنراجع ونفعّل<span>فريقنا بيراجع الطلب ويتواصل معاك.</span></div></li><li><div>ادخل وابدأ<span>بنفس الإيميل وكلمة السر اللي هتختارهم هنا.</span></div></li></ol></div>
<div class="formside"><form class="card" method="post" action="/start" novalidate>
<h2>طلب حساب جديد</h2><p class="sub">الحساب بيتفعّل بعد موافقة فريق ${esc(brand.name)}.</p>
${d.error ? `<div class="err" role="alert">${esc(d.error)}</div>` : ''}
<fieldset class="types"><legend>نوع الحساب</legend>
<div><input type="radio" name="type" id="ty-a" value="agency"${ag ? ' checked' : ''}><label for="ty-a"><b>وكالة</b><span>بتدير حسابات عملاء</span></label></div>
<div><input type="radio" name="type" id="ty-b" value="business"${ag ? '' : ' checked'}><label for="ty-b"><b>حساب فردي</b><span>لنشاط أو شركة واحدة</span></label></div></fieldset>
<div class="grid2"><div class="f"><label for="f-name">اسمك</label><input id="f-name" name="name" required maxlength="120" autocomplete="name" value="${esc(d.name)}"></div>
<div class="f"><label for="f-co">اسم الوكالة أو النشاط</label><input id="f-co" name="company" required maxlength="120" autocomplete="organization" value="${esc(d.company)}"></div></div>
<div class="f"><label for="f-mail">البريد الإلكتروني</label><input id="f-mail" type="email" name="email" required maxlength="200" autocomplete="email" value="${esc(d.email)}"><small>هتدخل بيه على حسابك.</small></div>
<div class="grid2"><div class="f"><label for="f-tel">رقم الموبايل (واتساب)</label><input id="f-tel" type="tel" name="phone" required maxlength="30" autocomplete="tel" placeholder="+20 10…" value="${esc(d.phone)}"></div>
<div class="f"><label for="f-c">الدولة</label><select id="f-c" name="country">${COUNTRIES.map(([c, n]) => `<option value="${c}"${c === d.country ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
<div class="grid2"><div class="f"><label for="f-pw">كلمة السر</label><input id="f-pw" type="password" name="password" required minlength="8" maxlength="200" autocomplete="new-password"><small>٨ حروف أو أرقام على الأقل.</small></div>
<div class="f"><label for="f-pw2">أكّد كلمة السر</label><input id="f-pw2" type="password" name="password2" required minlength="8" maxlength="200" autocomplete="new-password"></div></div>
<div class="hp" aria-hidden="true"><label for="f-web">موقعك</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
<input type="hidden" name="t" value="${esc(d.token)}">
<button class="btn btn-b" type="submit">ابعت الطلب</button>
<p class="alt">عندك حساب بالفعل؟ <a href="/app">سجّل دخول</a></p></form></div></div>`;
  return shell({ title: `طلب حساب جديد | ${brand.name}`, description: 'اطلب حساب وكالة أو حساب لنشاطك على المنصة.', brand, css: FORM_CSS, body });
}

export function messagePage(brand: PlatformBrand, o: { title: string; text: string; icon?: string; action?: [string, string] }): string {
  const body = `<div class="formside" style="min-height:calc(100vh - 72px);background:var(--bg)"><div class="card msgbox"><div class="ic">${o.icon ?? '✅'}</div><h2>${esc(o.title)}</h2><p class="sub" style="margin:10px 0 24px">${esc(o.text)}</p>
${o.action ? `<a class="btn btn-b" href="${esc(o.action[0])}">${esc(o.action[1])}</a>` : ''}</div></div>`;
  return shell({ title: `${o.title} | ${brand.name}`, description: o.text, brand, css: FORM_CSS, body });
}
