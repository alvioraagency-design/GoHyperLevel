import { escapeHtml } from '../core/template.js';
import { num } from '../core/http.js';
import { videoEmbed } from './markdown.js';
import { resolveHref, safeUrl } from './site-url.js';
import { colorCss } from './site-style.js';
import { imgTag, wrap, type BlockDef } from './site-blocks.js';

/**
 * The elements a GoHighLevel / Elementor / systeme.io page also has: icons, an icon list, social links, tabs, a slider of
 * pictures or reviews, a map, a star rating, a video that opens in a window, before/after pictures and a progress bar.
 * Every one works without the editor's script; the few that need one (video window, before/after) carry a few lines inline.
 */

const clamp = (v: unknown, min: number, max: number, d: number) => Math.min(max, Math.max(min, num(v, d)));
const list = (v: unknown, max = 40): any[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').slice(0, max) : []);
const h2 = (t: unknown) => (t ? `<h2>${escapeHtml(String(t))}</h2>` : '');
const sid = (id: unknown) => String(id ?? '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 20) || 'x';

/** A small set of line icons (24×24, stroke = currentColor); anything else is shown as typed (an emoji or a character). */
const ICONS: Record<string, string> = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  award: '<circle cx="12" cy="8" r="7"/><path d="M8.2 13.9 7 23l5-3 5 3-1.2-9.1"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  tooth: '<path d="M12 5.5C10 3.5 6.5 3 5 5s-1 5 0 8 1.5 8 3.5 8 1.5-5 3.5-5 1.5 5 3.5 5 2.5-5 3.5-8 1.5-6 0-8-5-1.5-7 .5z"/>',
  gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
};
export const ICON_NAMES = Object.keys(ICONS);

export function iconSvg(name: unknown, size = 24): string {
  const k = String(name ?? '');
  if (ICONS[k]) return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
  return k ? `<span class="ic-txt" aria-hidden="true">${escapeHtml(k.slice(0, 4))}</span>` : '';
}

const SOCIAL: Record<string, { label: string; path: string; color: string }> = {
  facebook: { label: 'Facebook', color: '#1877F2', path: 'M14 9h3V5h-3c-2.8 0-4 1.7-4 4.3V11H7v4h3v8h4v-8h3l1-4h-4V9.5c0-.4.3-.5.6-.5z' },
  instagram: { label: 'Instagram', color: '#E4405F', path: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2c-2.7 0-3 0-4.1.1C4.2 2.3 2.3 4.2 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.2 3.7 2.1 5.6 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.7-.2 5.6-2.1 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.2-3.7-2.1-5.6-5.8-5.8C15 2 14.7 2 12 2z' },
  tiktok: { label: 'TikTok', color: '#000000', path: 'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z' },
  x: { label: 'X', color: '#000000', path: 'M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z' },
  youtube: { label: 'YouTube', color: '#FF0000', path: 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z' },
  linkedin: { label: 'LinkedIn', color: '#0A66C2', path: 'M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5zM5.3 7.4a2.1 2.1 0 1 1 0-4.1 2.1 2.1 0 0 1 0 4.1zM7.1 20.5H3.6V9h3.5zM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0z' },
  snapchat: { label: 'Snapchat', color: '#FFFC00', path: 'M12 2c3 0 5.4 2.3 5.4 5.4v2.2c.4.2 1 .1 1.5-.1.6-.2 1.2.4.9 1-.3.6-1.4 1-2 1.2-.1.4.4 1.7 2.2 3.3.8.7 1.9 1 2.6 1.2.5.1.6.8.1 1-.7.4-1.8.5-2.4.8-.3.4-.1 1.1-.6 1.3-.7.2-1.6-.2-2.7.1-1.2.3-2 1.7-5 1.7s-3.8-1.4-5-1.7c-1.1-.3-2 .1-2.7-.1-.5-.2-.3-.9-.6-1.3-.6-.3-1.7-.4-2.4-.8-.5-.2-.4-.9.1-1 .7-.2 1.8-.5 2.6-1.2 1.8-1.6 2.3-2.9 2.2-3.3-.6-.2-1.7-.6-2-1.2-.3-.6.3-1.2.9-1 .5.2 1.1.3 1.5.1V7.4C6.6 4.3 9 2 12 2z' },
  whatsapp: { label: 'WhatsApp', color: '#25D366', path: 'M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1l-1 1.2c-.2.2-.4.2-.7.1a8.4 8.4 0 0 1-4.1-3.6c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.6.7.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4l-.4-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM12 0a12 12 0 0 0-10.3 18.1L0 24l6.1-1.6A12 12 0 1 0 12 0z' },
};
export const SOCIAL_NAMES = Object.keys(SOCIAL);

export const MORE_BLOCKS: BlockDef[] = [
  {
    type: 'icon',
    css: `.ic{display:inline-grid;place-items:center;color:var(--c-brand)}.ic.bgd{background:color-mix(in srgb,currentColor 12%,transparent);border-radius:50%;padding:.5em}.ic-txt{font-size:1em;line-height:1}.blk-icon{line-height:0}`,
    render: (env, b, o) => {
      const size = Math.round(clamp(b.size, 16, 160, 48));
      const color = colorCss(b.icon_color);
      const inner = iconSvg(b.icon || 'star', size);
      const body = `<span class="ic${b.circle ? ' bgd' : ''}"${color ? ` style="color:${color};font-size:${size}px"` : ` style="font-size:${size}px"`}>${inner}</span>`;
      return wrap(env, b, o.bare, b.url ? `<a href="${escapeHtml(resolveHref(env, String(b.url)))}" aria-label="${escapeHtml(String(b.label || b.icon || 'Link'))}">${body}</a>` : body);
    },
  },
  {
    type: 'icon_list',
    css: `.icl{list-style:none;margin:0;padding:0;display:grid;gap:.7em}.icl li{display:flex;gap:.7em;align-items:flex-start}.icl .ic{flex:0 0 auto;margin-top:.15em}.icl.cols2{grid-template-columns:repeat(2,minmax(0,1fr))}@media (max-width:640px){.icl.cols2{grid-template-columns:1fr}}`,
    render: (env, b, o) => {
      const color = colorCss(b.icon_color);
      const items = list(b.items, 30)
        .map((it) => `<li><span class="ic"${color ? ` style="color:${color}"` : ''}>${iconSvg(it.icon || b.icon || 'check', 22)}</span><span>${escapeHtml(String(it.text ?? ''))}</span></li>`)
        .join('');
      return wrap(env, b, o.bare, `${h2(b.heading)}<ul class="icl${b.columns === 2 || b.columns === '2' ? ' cols2' : ''}">${items}</ul>`);
    },
  },
  {
    type: 'social',
    css: `.soc{display:flex;flex-wrap:wrap;gap:10px}.blk-social[style*="text-align:center"] .soc{justify-content:center}.soc a{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--sc);color:#fff;transition:transform .2s}.soc a:hover{transform:translateY(-2px)}.soc.mono a{background:var(--c-surface,#f3f4f6);color:var(--text)}.soc a[data-k=snapchat]{color:#000}`,
    render: (env, b, o) => {
      const links = SOCIAL_NAMES.map((k) => [k, typeof b[k] === 'string' ? b[k].trim() : ''] as const)
        .filter(([, u]) => u && safeUrl(u) !== '#')
        .map(([k, u]) => `<a href="${escapeHtml(safeUrl(u))}" target="_blank" rel="noopener" aria-label="${SOCIAL[k].label}" data-k="${k}" style="--sc:${SOCIAL[k].color}"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${SOCIAL[k].path}"/></svg></a>`)
        .join('');
      if (!links) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      return wrap(env, b, o.bare, `${h2(b.heading)}<div class="soc${b.mono ? ' mono' : ''}">${links}</div>`);
    },
  },
  {
    type: 'tabs',
    // Radio buttons and labels: tabs that work without a script and with the keyboard (arrow keys move between them).
    css: `.tabs{display:flex;flex-wrap:wrap;gap:6px}.tabs>input{position:absolute;opacity:0;pointer-events:none}.tabs>label{order:0;cursor:pointer;padding:.6em 1.1em;border-radius:999px;background:var(--c-surface,#f3f4f6);font-weight:600}.tabs>input:checked+label{background:var(--c-brand);color:var(--c-on-brand)}.tabs>input:focus-visible+label{outline:2px solid var(--c-brand);outline-offset:2px}.tabs>.tp{order:1;display:none;width:100%;padding:1.2em 0 0}.tabs>input:checked+label+.tp{display:block}`,
    render: (env, b, o) => {
      const s = sid(b.id);
      const items = list(b.items, 10);
      if (!items.length) return '';
      const body = items
        .map((it, i) => `<input type="radio" name="tb_${s}" id="tb_${s}_${i}"${i === 0 ? ' checked' : ''}><label for="tb_${s}_${i}">${escapeHtml(String(it.title ?? ''))}</label><div class="tp prose">${escapeHtml(String(it.text ?? '')).replace(/\n/g, '<br>')}</div>`)
        .join('');
      return wrap(env, b, o.bare, `${h2(b.heading)}<div class="tabs">${body}</div>`);
    },
  },
  {
    type: 'slider',
    // Scroll-snap: swipe on phones, arrows on desktop (a few lines of script move one card).
    css: `.sld{position:relative}.sld-t{display:grid;grid-auto-flow:column;grid-auto-columns:var(--sw,85%);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px}.sld-t::-webkit-scrollbar{display:none}.sld-t>*{scroll-snap-align:start}.sld img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:var(--r-md);display:block}.sld figcaption{margin-top:.5em;color:var(--muted);font-size:.92em}.sld .rv{background:var(--c-surface,#fff);border:1px solid var(--line);border-radius:var(--r-lg);padding:1.3em;height:100%;box-sizing:border-box}.sld .rv q{display:block;quotes:none;font-size:1.05em}.sld .rv b{display:block;margin-top:.8em}.sld .rv small{color:var(--muted)}.sld .st{color:#f59e0b;letter-spacing:2px}.sld-n{display:flex;gap:8px;justify-content:center;margin-top:12px}.sld-n button{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:#fff;cursor:pointer;font-size:18px}@media (min-width:700px){.sld-t{grid-auto-columns:var(--sd,calc((100% - 32px)/3))}}`,
    render: (env, b, o) => {
      const s = sid(b.id);
      const per = Math.round(clamp(b.per_view, 1, 4, 3));
      const reviews = b.mode === 'reviews';
      const items = list(b.items, 20);
      if (!items.length) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      const cards = items
        .map((it) =>
          reviews
            ? `<div class="rv">${it.stars ? `<div class="st" aria-label="${Math.round(clamp(it.stars, 1, 5, 5))}/5">${'★'.repeat(Math.round(clamp(it.stars, 1, 5, 5)))}</div>` : ''}<q>${escapeHtml(String(it.quote ?? ''))}</q><b>${escapeHtml(String(it.author ?? ''))}</b>${it.role ? `<small>${escapeHtml(String(it.role))}</small>` : ''}</div>`
            : `<figure style="margin:0">${imgTag(env, { src: it.src, alt: it.alt ?? '', w: num(it.w, 0) || undefined, h: num(it.h, 0) || undefined, srcset: it.srcset, sizes: '(max-width:700px) 85vw, 380px' })}${it.caption ? `<figcaption>${escapeHtml(String(it.caption))}</figcaption>` : ''}</figure>`,
        )
        .join('');
      const sd = per === 1 ? '100%' : `calc((100% - ${(per - 1) * 16}px)/${per})`;
      const nav = `<div class="sld-n"><button type="button" aria-label="‹" data-d="-1">‹</button><button type="button" aria-label="›" data-d="1">›</button></div><script>(function(){var r=document.getElementById('sl_${s}');if(!r)return;var t=r.querySelector('.sld-t');r.querySelectorAll('.sld-n button').forEach(function(b){b.addEventListener('click',function(){var d=+b.getAttribute('data-d')*(getComputedStyle(t).direction==='rtl'?-1:1);var c=t.firstElementChild;t.scrollBy({left:d*((c?c.getBoundingClientRect().width:300)+16),behavior:'smooth'})})})})()</script>`;
      return wrap(env, b, o.bare, `${h2(b.heading)}<div class="sld" id="sl_${s}" style="--sd:${sd}" role="region" aria-roledescription="carousel"${b.heading ? ` aria-label="${escapeHtml(String(b.heading))}"` : ''}><div class="sld-t" tabindex="0">${cards}</div>${items.length > 1 ? nav : ''}</div>`, { wide: true });
    },
  },
  {
    type: 'map',
    css: `.map iframe{width:100%;border:0;border-radius:var(--r-md);display:block}`,
    render: (env, b, o) => {
      const q = String(b.address ?? '').trim().slice(0, 300);
      if (!q) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      const h = Math.round(clamp(b.height, 200, 800, 380));
      const z = Math.round(clamp(b.zoom, 3, 20, 15));
      return wrap(env, b, o.bare, `${h2(b.heading)}<div class="map"><iframe src="https://www.google.com/maps?q=${encodeURIComponent(q)}&z=${z}&output=embed" height="${h}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${escapeHtml(String(b.title || q))}"></iframe></div>`);
    },
  },
  {
    type: 'rating',
    css: `.rt{display:inline-flex;align-items:center;gap:.5em;flex-wrap:wrap}.rt .stars{position:relative;display:inline-block;font-size:1.4em;letter-spacing:3px;line-height:1;color:#d1d5db}.rt .stars i{position:absolute;inset-inline-start:0;top:0;overflow:hidden;white-space:nowrap;color:#f59e0b;font-style:normal}.rt b{font-size:1.1em}.rt span{color:var(--muted)}`,
    render: (env, b, o) => {
      const v = Math.round(clamp(b.value, 0, 5, 5) * 10) / 10;
      return wrap(env, b, o.bare, `<div class="rt" role="img" aria-label="${v}/5"><span class="stars">★★★★★<i style="width:${(v / 5) * 100}%">★★★★★</i></span><b>${v}</b>${b.label ? `<span>${escapeHtml(String(b.label))}</span>` : ''}</div>`);
    },
  },
  {
    type: 'video_popup',
    css: `.vp{position:relative;display:block;border-radius:var(--r-lg);overflow:hidden;cursor:pointer;border:0;padding:0;width:100%;background:#000}.vp img{width:100%;height:auto;display:block;opacity:.85;aspect-ratio:16/9;object-fit:cover}.vp .pl{position:absolute;inset:0;margin:auto;width:76px;height:76px;border-radius:50%;background:var(--c-brand);color:var(--c-on-brand);display:grid;place-items:center;box-shadow:0 0 0 10px color-mix(in srgb,var(--c-brand) 30%,transparent)}.vp .pl svg{margin-inline-start:4px}.vd{border:0;padding:0;width:min(960px,94vw);background:#000;border-radius:12px}.vd::backdrop{background:rgba(0,0,0,.75)}.vd iframe{width:100%;aspect-ratio:16/9;border:0;display:block}.vd form{position:absolute;top:-44px;inset-inline-end:0}.vd button{background:#fff;border:0;border-radius:50%;width:36px;height:36px;font-size:18px;cursor:pointer}.vd{overflow:visible}`,
    render: (env, b, o) => {
      const e = videoEmbed(String(b.url ?? ''));
      const src = e?.kind === 'iframe' ? e.src : '';
      if (!src) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      const s = sid(b.id);
      const thumb = b.image ? imgTag(env, { src: b.image, alt: String(b.title || ''), w: num(b.image_w, 0) || undefined, h: num(b.image_h, 0) || undefined }) : '<div style="aspect-ratio:16/9"></div>';
      const play = '<span class="pl" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>';
      const title = escapeHtml(String(b.title || 'Video'));
      return wrap(
        env,
        b,
        o.bare,
        `${h2(b.heading)}<button type="button" class="vp" id="vpb_${s}" aria-label="${title}">${thumb}${play}</button><dialog class="vd" id="vpd_${s}"><form method="dialog"><button aria-label="×">×</button></form><iframe data-src="${escapeHtml(src)}${src.includes('?') ? '&' : '?'}autoplay=1" title="${title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></dialog><script>(function(){var b=document.getElementById('vpb_${s}'),d=document.getElementById('vpd_${s}');if(!b||!d||!d.showModal)return;var f=d.querySelector('iframe');b.addEventListener('click',function(){f.src=f.getAttribute('data-src');d.showModal()});d.addEventListener('close',function(){f.src='about:blank'});d.addEventListener('click',function(e){if(e.target===d)d.close()})})()</script>`,
      );
    },
  },
  {
    type: 'before_after',
    css: `.ba{position:relative;overflow:hidden;border-radius:var(--r-lg);--p:50%;user-select:none}.ba img{display:block;width:100%;height:auto}.ba .af{position:absolute;inset:0;clip-path:inset(0 0 0 var(--p))}[dir=rtl] .ba .af{clip-path:inset(0 var(--p) 0 0)}.ba .af img{height:100%;object-fit:cover}.ba .ln{position:absolute;top:0;bottom:0;inset-inline-start:var(--p);width:3px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);pointer-events:none}.ba input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}.ba .tg{position:absolute;bottom:10px;background:rgba(0,0,0,.6);color:#fff;font-size:.8em;padding:.25em .7em;border-radius:999px}.ba .tg.a{inset-inline-start:10px}.ba .tg.b{inset-inline-end:10px}`,
    render: (env, b, o) => {
      if (!b.before || !b.after) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      const s = sid(b.id);
      const bl = escapeHtml(String(b.before_label || ''));
      const al = escapeHtml(String(b.after_label || ''));
      return wrap(
        env,
        b,
        o.bare,
        `${h2(b.heading)}<div class="ba" id="ba_${s}">${imgTag(env, { src: b.before, alt: String(b.before_label || '') })}<div class="af">${imgTag(env, { src: b.after, alt: String(b.after_label || '') })}</div><span class="ln"></span>${bl ? `<span class="tg a">${bl}</span>` : ''}${al ? `<span class="tg b">${al}</span>` : ''}<input type="range" min="0" max="100" value="50" aria-label="${bl && al ? `${bl} / ${al}` : '↔'}"></div><script>(function(){var r=document.getElementById('ba_${s}');if(!r)return;var i=r.querySelector('input');function u(){r.style.setProperty('--p',i.value+'%')}i.addEventListener('input',u);u()})()</script>`,
      );
    },
  },
  {
    type: 'progress_bar',
    css: `.pb{display:grid;gap:14px}.pb .r{display:grid;gap:6px}.pb .h{display:flex;justify-content:space-between;font-weight:600}.pb .t{height:12px;border-radius:999px;background:var(--c-surface,#e5e7eb);overflow:hidden}.pb .f{height:100%;border-radius:999px;background:var(--c-brand)}`,
    render: (env, b, o) => {
      const rows = list(b.items, 10)
        .map((it) => {
          const v = Math.round(clamp(it.value, 0, 100, 0));
          return `<div class="r"><div class="h"><span>${escapeHtml(String(it.label ?? ''))}</span><span>${v}%</span></div><div class="t" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(String(it.label ?? ''))}"><div class="f" style="width:${v}%"></div></div></div>`;
        })
        .join('');
      return wrap(env, b, o.bare, `${h2(b.heading)}<div class="pb">${rows}</div>`);
    },
  },
  {
    type: 'counter',
    // Counts up once when it comes into view (respects reduced motion); without the script the final number simply shows.
    css: `.cnt{display:grid;gap:4px}.cnt b{font-size:clamp(2.2rem,5vw,3.4rem);line-height:1;color:var(--c-brand);font-variant-numeric:tabular-nums}.cnt span{opacity:.8}`,
    render: (env, b, o) => {
      const to = clamp(b.value, 0, 1e9, 0);
      const dec = String(b.value ?? '').includes('.') ? 1 : 0;
      const s = sid(b.id);
      const prefix = escapeHtml(String(b.prefix ?? ''));
      const suffix = escapeHtml(String(b.suffix ?? ''));
      const shown = to.toLocaleString('en-US', { maximumFractionDigits: dec });
      const script = `<script>(function(){var e=document.getElementById('cn_${s}');if(!e||matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;var to=${to},d=${dec},n=e.querySelector('i');var io=new IntersectionObserver(function(x){if(!x[0].isIntersecting)return;io.disconnect();var t0=performance.now();function f(t){var p=Math.min(1,(t-t0)/1600),v=to*(1-Math.pow(1-p,3));n.textContent=v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});if(p<1)requestAnimationFrame(f)}n.textContent='0';requestAnimationFrame(f)});io.observe(e)})()</script>`;
      return wrap(env, b, o.bare, `<div class="cnt" id="cn_${s}"><b>${prefix}<i style="font-style:normal">${shown}</i>${suffix}</b>${b.label ? `<span>${escapeHtml(String(b.label))}</span>` : ''}</div>${env.preview ? '' : script}`);
    },
  },
  {
    type: 'call',
    css: `.call{display:inline-flex;align-items:center;gap:.6em;padding:.8em 1.4em;border-radius:999px;background:var(--c-brand);color:#fff;font-weight:700;text-decoration:none}.call svg{flex:0 0 auto}.call small{display:block;font-weight:500;opacity:.85;font-size:.8em}`,
    render: (env, b, o) => {
      const phone = String(b.phone ?? '').replace(/[^\d+]/g, '').slice(0, 20);
      if (!phone) return env.preview ? wrap(env, b, o.bare, '<p class="muted">—</p>') : '';
      const label = escapeHtml(String(b.label || phone));
      return wrap(env, b, o.bare, `<a class="call" href="tel:${phone}">${iconSvg('phone', 20)}<span>${label}${b.note ? `<small>${escapeHtml(String(b.note))}</small>` : ''}</span></a>`);
    },
  },
  {
    type: 'icon_box',
    css: `.ibx{display:grid;gap:.6em}.ibx h3{margin:0}.ibx p{margin:0;opacity:.85}.ibx.side{grid-template-columns:auto 1fr;align-items:start;column-gap:1em}.ibx.side .ic{grid-row:span 3}`,
    render: (env, b, o) => {
      const color = colorCss(b.icon_color);
      const ic = `<span class="ic bgd"${color ? ` style="color:${color};font-size:28px"` : ' style="font-size:28px"'}>${iconSvg(b.icon || 'star', 28)}</span>`;
      const link = b.url && b.link_text ? `<a href="${escapeHtml(resolveHref(env, String(b.url)))}">${escapeHtml(String(b.link_text))} →</a>` : '';
      return wrap(env, b, o.bare, `<div class="ibx${b.layout === 'side' ? ' side' : ''}">${ic}${b.title ? `<h3>${escapeHtml(String(b.title))}</h3>` : ''}${b.text ? `<p>${escapeHtml(String(b.text))}</p>` : ''}${link}</div>`);
    },
  },
  {
    type: 'image_box',
    css: `.imx{display:grid;gap:.7em}.imx img{width:100%;height:auto;border-radius:var(--r-lg,16px);aspect-ratio:4/3;object-fit:cover}.imx h3,.imx p{margin:0}.imx p{opacity:.85}.imx .btn{justify-self:start}`,
    render: (env, b, o) => {
      const img = b.image ? imgTag(env, { src: b.image, alt: String(b.alt || b.title || ''), w: num(b.image_w, 0) || undefined, h: num(b.image_h, 0) || undefined }) : env.preview ? '<div style="aspect-ratio:4/3;background:var(--c-surface,#f3f4f6);border-radius:16px"></div>' : '';
      const btn = b.button_text && b.button_url ? `<a class="btn" href="${escapeHtml(resolveHref(env, String(b.button_url)))}">${escapeHtml(String(b.button_text))}</a>` : '';
      return wrap(env, b, o.bare, `<div class="imx">${img}${b.title ? `<h3>${escapeHtml(String(b.title))}</h3>` : ''}${b.text ? `<p>${escapeHtml(String(b.text))}</p>` : ''}${btn}</div>`);
    },
  },
];
