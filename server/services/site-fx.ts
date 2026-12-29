import { FONT_STACKS, cid, colorCss, fontFacesCss, isColor } from './site-style.js';
import type { BlockEnv } from './site-blocks.js';

/**
 * Finer design per element (`fx` on a block, section or column), the part of Elementor / GoHighLevel the classic options
 * don't cover: its own font, weight, line height and letter spacing, a gradient, the look of its buttons, an entrance
 * animation, a hover effect and the owner's own CSS declarations. Everything is validated here; the rules are printed once
 * per element under its class, so nothing reaches the page as markup.
 */

export interface Fx {
  font?: string;
  weight?: number;
  lh?: number;
  ls?: number;
  grad?: { a: string; b: string; deg: number };
  btn?: { bg?: string; color?: string; radius?: number; size?: 'sm' | 'md' | 'lg'; full?: boolean };
  anim?: string;
  delay?: number;
  hover?: string;
  css?: string;
}

export const ANIMS = ['fade', 'fade-up', 'fade-down', 'zoom', 'slide-start', 'slide-end'] as const;
export const HOVERS = ['lift', 'grow', 'glow'] as const;

const num = (v: unknown, min: number, max: number): number | undefined => {
  const n = Number(v);
  return v === '' || v === null || v === undefined || !Number.isFinite(n) ? undefined : Math.min(max, Math.max(min, n));
};

/** Declarations only (no selectors, no at-rules, no markup): what the owner typed, minus anything that could leave the rule. */
export function cleanDecls(v: unknown): string {
  return String(v ?? '')
    .slice(0, 2000)
    .replace(/<\/?style|<|>|[{}]|@|\\|expression\s*\(|javascript:|url\s*\(\s*['"]?\s*data:text/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanFx(v: unknown): Fx | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const s = v as Record<string, any>;
  const out: Fx = {};
  if (typeof s.font === 'string' && Object.hasOwn(FONT_STACKS, s.font)) out.font = s.font;
  const weight = num(s.weight, 100, 900);
  if (weight !== undefined) out.weight = Math.round(weight / 100) * 100;
  const lh = num(s.lh, 0.8, 3);
  if (lh !== undefined) out.lh = Math.round(lh * 100) / 100;
  const ls = num(s.ls, -5, 20);
  if (ls !== undefined) out.ls = Math.round(ls * 10) / 10;
  if (s.grad && typeof s.grad === 'object' && isColor(s.grad.a) && isColor(s.grad.b)) out.grad = { a: s.grad.a, b: s.grad.b, deg: Math.round(num(s.grad.deg, 0, 360) ?? 135) };
  if (s.btn && typeof s.btn === 'object') {
    const b: NonNullable<Fx['btn']> = {};
    if (isColor(s.btn.bg)) b.bg = s.btn.bg;
    if (isColor(s.btn.color)) b.color = s.btn.color;
    const r = num(s.btn.radius, 0, 60);
    if (r !== undefined) b.radius = Math.round(r);
    if (['sm', 'md', 'lg'].includes(s.btn.size)) b.size = s.btn.size;
    if (s.btn.full === true) b.full = true;
    if (Object.keys(b).length) out.btn = b;
  }
  if (ANIMS.includes(s.anim)) out.anim = s.anim;
  const delay = num(s.delay, 0, 2000);
  if (out.anim && delay) out.delay = Math.round(delay / 50) * 50;
  if (HOVERS.includes(s.hover)) out.hover = s.hover;
  const css = cleanDecls(s.css);
  if (css) out.css = css;
  return Object.keys(out).length ? out : undefined;
}

const BASE_CSS =
  `@keyframes fx-fade{from{opacity:0}}@keyframes fx-fade-up{from{opacity:0;transform:translateY(42px)}}@keyframes fx-fade-down{from{opacity:0;transform:translateY(-42px)}}` +
  `@keyframes fx-zoom{from{opacity:0;transform:scale(.88)}}@keyframes fx-slide-start{from{opacity:0;transform:translateX(calc(var(--fxd,1) * -60px))}}@keyframes fx-slide-end{from{opacity:0;transform:translateX(calc(var(--fxd,1) * 60px))}}` +
  `[dir=rtl] .fxa{--fxd:-1}` +
  // Scroll-driven where the browser has it (no script); elsewhere the element simply shows. Never for people who ask for less motion.
  `@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){.fxa{animation:var(--fxa) linear both;animation-timeline:view();animation-range:entry 0% cover 26%}}}` +
  `.fxh-lift,.fxh-grow,.fxh-glow{transition:transform .25s ease,box-shadow .25s ease}` +
  `@media (hover:hover){.fxh-lift:hover{transform:translateY(-6px);box-shadow:var(--sh-lg)}.fxh-grow:hover{transform:scale(1.04)}.fxh-glow:hover{box-shadow:0 0 0 4px color-mix(in srgb,var(--c-brand) 35%,transparent),var(--sh-md)}}` +
  `@media (prefers-reduced-motion:reduce){.fxh-lift:hover,.fxh-grow:hover{transform:none}}`;

const PAD = { sm: '.55em 1.1em', md: '.8em 1.6em', lg: '1.05em 2.2em' } as const;

/** The class of an element with finer design (its rules go into the page once); '' when it has none. */
export function fxClass(env: BlockEnv, node: { id?: unknown; fx?: unknown }): string {
  const fx = node.fx && typeof node.fx === 'object' ? (node.fx as Fx) : undefined;
  if (!fx) return '';
  const c = `f${cid(node.id)}`;
  const cls = [c];
  const decl: string[] = [];
  const typo: string[] = [];
  if (fx.font && FONT_STACKS[fx.font]) {
    env.rules.once(`face:${fx.font}`, 'desktop', fontFacesCss({ body: fx.font, heading: fx.font }));
    typo.push(`font-family:${FONT_STACKS[fx.font].css}`);
  }
  if (fx.weight) typo.push(`font-weight:${fx.weight}`);
  if (fx.lh) typo.push(`line-height:${fx.lh}`);
  if (fx.ls !== undefined) typo.push(`letter-spacing:${fx.ls}px`);
  if (typo.length) env.rules.add('desktop', `.${c},.${c} :is(h1,h2,h3,h4,h5,p,li,blockquote,label,.btn){${typo.join(';')}}`);
  if (fx.grad) {
    const a = colorCss(fx.grad.a);
    const b = colorCss(fx.grad.b);
    if (a && b) env.rules.add('desktop', `.${c}{background-image:linear-gradient(${fx.grad.deg}deg,${a},${b})!important}`);
  }
  if (fx.btn) {
    const b = fx.btn;
    if (b.bg) decl.push(`background:${colorCss(b.bg)}`, `border-color:${colorCss(b.bg)}`);
    if (b.color) decl.push(`color:${colorCss(b.color)}`);
    if (b.radius !== undefined) decl.push(`border-radius:${b.radius}px`);
    if (b.size) decl.push(`padding:${PAD[b.size]}`, `font-size:${b.size === 'sm' ? '.92em' : b.size === 'lg' ? '1.12em' : '1em'}`);
    if (b.full) decl.push('display:block', 'width:100%', 'text-align:center', 'box-sizing:border-box');
    if (decl.length) env.rules.add('desktop', `.${c} .btn{${decl.join(';')}}`);
  }
  if (fx.anim || fx.hover) env.rules.once('fx-base', 'desktop', BASE_CSS);
  if (fx.anim) {
    cls.push('fxa');
    env.rules.add('desktop', `.${c}.fxa{--fxa:fx-${fx.anim} .7s ${fx.delay ? `${fx.delay}ms` : '0s'}}`);
  }
  if (fx.hover) cls.push(`fxh-${fx.hover}`);
  if (fx.css) env.rules.add('desktop', `.${c}{${fx.css}}`);
  return cls.join(' ');
}
