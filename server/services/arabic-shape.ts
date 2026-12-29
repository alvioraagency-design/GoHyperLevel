/**
 * Arabic text for drawing with a plain glyph-by-glyph renderer (the PDF writer): contextual letter forms (Unicode presentation
 * forms B, lam-alef ligatures) and a simplified bidi pass that turns the logical order into the visual order (left to right on the
 * page). Latin words and numbers inside Arabic keep their own order. Pure code.
 */

// isolated, final, initial, medial (0 = the letter has no such form)
const FORMS: Record<number, [number, number, number, number]> = {
  0x0621: [0xfe80, 0, 0, 0],
  0x0622: [0xfe81, 0xfe82, 0, 0],
  0x0623: [0xfe83, 0xfe84, 0, 0],
  0x0624: [0xfe85, 0xfe86, 0, 0],
  0x0625: [0xfe87, 0xfe88, 0, 0],
  0x0626: [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c],
  0x0627: [0xfe8d, 0xfe8e, 0, 0],
  0x0628: [0xfe8f, 0xfe90, 0xfe91, 0xfe92],
  0x0629: [0xfe93, 0xfe94, 0, 0],
  0x062a: [0xfe95, 0xfe96, 0xfe97, 0xfe98],
  0x062b: [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c],
  0x062c: [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0],
  0x062d: [0xfea1, 0xfea2, 0xfea3, 0xfea4],
  0x062e: [0xfea5, 0xfea6, 0xfea7, 0xfea8],
  0x062f: [0xfea9, 0xfeaa, 0, 0],
  0x0630: [0xfeab, 0xfeac, 0, 0],
  0x0631: [0xfead, 0xfeae, 0, 0],
  0x0632: [0xfeaf, 0xfeb0, 0, 0],
  0x0633: [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4],
  0x0634: [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8],
  0x0635: [0xfeb9, 0xfeba, 0xfebb, 0xfebc],
  0x0636: [0xfebd, 0xfebe, 0xfebf, 0xfec0],
  0x0637: [0xfec1, 0xfec2, 0xfec3, 0xfec4],
  0x0638: [0xfec5, 0xfec6, 0xfec7, 0xfec8],
  0x0639: [0xfec9, 0xfeca, 0xfecb, 0xfecc],
  0x063a: [0xfecd, 0xfece, 0xfecf, 0xfed0],
  0x0641: [0xfed1, 0xfed2, 0xfed3, 0xfed4],
  0x0642: [0xfed5, 0xfed6, 0xfed7, 0xfed8],
  0x0643: [0xfed9, 0xfeda, 0xfedb, 0xfedc],
  0x0644: [0xfedd, 0xfede, 0xfedf, 0xfee0],
  0x0645: [0xfee1, 0xfee2, 0xfee3, 0xfee4],
  0x0646: [0xfee5, 0xfee6, 0xfee7, 0xfee8],
  0x0647: [0xfee9, 0xfeea, 0xfeeb, 0xfeec],
  0x0648: [0xfeed, 0xfeee, 0, 0],
  0x0649: [0xfeef, 0xfef0, 0xfbe8, 0xfbe9],
  0x064a: [0xfef1, 0xfef2, 0xfef3, 0xfef4],
};
// lam + alef → [isolated, final]
const LAM_ALEF: Record<number, [number, number]> = { 0x0622: [0xfef5, 0xfef6], 0x0623: [0xfef7, 0xfef8], 0x0625: [0xfef9, 0xfefa], 0x0627: [0xfefb, 0xfefc] };
const TATWEEL = 0x0640;

const isMark = (c: number) => (c >= 0x064b && c <= 0x065f) || c === 0x0670 || (c >= 0x06d6 && c <= 0x06ed);
const joinsNext = (c: number) => c === TATWEEL || (FORMS[c]?.[2] ?? 0) !== 0;
const joinsPrev = (c: number) => c === TATWEEL || (FORMS[c] ? FORMS[c][1] !== 0 : false);

export const HAS_RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const isRtl = (c: number) => (c >= 0x0590 && c <= 0x08ff && !(c >= 0x0660 && c <= 0x0669) && !(c >= 0x06f0 && c <= 0x06f9)) || (c >= 0xfb1d && c <= 0xfdff) || (c >= 0xfe70 && c <= 0xfeff);
const isLtr = (c: number) => (c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || (c >= 0xc0 && c <= 0x24f) || (c >= 0x0660 && c <= 0x0669) || (c >= 0x06f0 && c <= 0x06f9) || c === 0x20ac;
const MIRROR: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«' };

/** Contextual forms, in logical order. `has(cp)` says whether the font has a glyph (else the plain letter is kept). */
export function shapeArabic(text: string, has: (cp: number) => boolean = () => true): string {
  const cps = [...text].map((c) => c.codePointAt(0)!).filter((c) => !isMark(c));
  const out: number[] = [];
  const pick = (base: number, form: number) => (form && has(form) ? form : base);
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    const prev = i > 0 ? cps[i - 1] : 0;
    const next = i + 1 < cps.length ? cps[i + 1] : 0;
    const fromPrev = !!prev && joinsNext(prev) && joinsPrev(c);
    if (c === 0x0644 && LAM_ALEF[next]) {
      const lig = LAM_ALEF[next][fromPrev ? 1 : 0];
      if (has(lig)) {
        out.push(lig);
        i++;
        continue;
      }
    }
    const f = FORMS[c];
    if (!f) {
      out.push(c);
      continue;
    }
    const toNext = !!next && joinsNext(c) && joinsPrev(next);
    const form = fromPrev && toNext ? f[3] : fromPrev ? f[1] : toNext ? f[2] : f[0];
    out.push(pick(c, form));
  }
  return String.fromCodePoint(...out);
}

/** Logical → visual order (left to right) of one line. */
export function visualOrder(text: string): string {
  const chars = [...text];
  const type = chars.map((ch) => {
    const c = ch.codePointAt(0)!;
    return isRtl(c) ? 'R' : isLtr(c) ? 'L' : 'N';
  });
  const first = type.find((t) => t !== 'N');
  const para: 'R' | 'L' = first === 'R' ? 'R' : 'L';
  // neutrals take the direction of the strong letters around them when both sides agree, else the paragraph's
  const res = type.slice();
  for (let i = 0; i < res.length; i++) {
    if (res[i] !== 'N') continue;
    let j = i;
    while (j < res.length && type[j] === 'N') j++;
    const before = i > 0 ? res[i - 1] : para;
    const after = j < res.length ? type[j] : para;
    const d = before === after ? before : para;
    for (let k = i; k < j; k++) res[k] = d;
    i = j - 1;
  }
  const runs: { d: string; s: string[] }[] = [];
  chars.forEach((ch, i) => {
    const last = runs[runs.length - 1];
    if (last && last.d === res[i]) last.s.push(ch);
    else runs.push({ d: res[i], s: [ch] });
  });
  const draw = runs.map((r) => (r.d === 'R' ? r.s.reverse().map((c) => MIRROR[c] ?? c).join('') : r.s.join('')));
  return (para === 'R' ? draw.reverse() : draw).join('');
}

/** Shaped and in visual order: ready to be drawn glyph after glyph from left to right. */
export function arabicForDrawing(text: string, has?: (cp: number) => boolean): string {
  return visualOrder(shapeArabic(text, has));
}
