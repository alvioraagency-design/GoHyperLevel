import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { setPdfUnicodeFont, type UnicodeFont } from './canvas-pdf.js';
import { setComplexTextWidth } from './canvas-text.js';
import { arabicForDrawing } from './arabic-shape.js';
import { parseTtf, type TtfFont } from './ttf.js';

/**
 * Arabic in the PDFs the server writes (invoices, quotes, contracts, certificates …): the base fonts have no Arabic letters, so
 * Arabic text is drawn with Tajawal (SIL Open Font License, web/public/fonts/ar/OFL-tajawal.txt), shaped and in visual order,
 * and measured with the same font so that wrapping and alignment fit. Loaded once when the server starts; without the files
 * nothing changes (such text prints as "?" like before).
 */
const here = dirname(fileURLToPath(import.meta.url));
const find = (file: string) =>
  [
    process.env.PGHL_WEB_DIR ? join(process.env.PGHL_WEB_DIR, 'fonts', 'ar', file) : '',
    join(process.cwd(), 'dist-web', 'fonts', 'ar', file),
    join(process.cwd(), 'web', 'public', 'fonts', 'ar', file),
    join(here, '..', '..', 'web', 'public', 'fonts', 'ar', file),
    join(here, '..', '..', '..', 'dist-web', 'fonts', 'ar', file),
  ].find((p) => p && existsSync(p));

function load(file: string): TtfFont | null {
  const path = find(file);
  if (!path) return null;
  try {
    return parseTtf(new Uint8Array(readFileSync(path)));
  } catch {
    return null;
  }
}

function asUnicodeFont(t: TtfFont): UnicodeFont {
  const has = (cp: number) => t.glyph(cp) !== 0;
  return { ...t, deflated: new Uint8Array(deflateSync(t.data, { level: 9 })), prepare: (text: string) => arabicForDrawing(text, has) };
}

const regular = load('tajawal-regular.ttf');
const bold = load('tajawal-bold.ttf');
if (regular) {
  const r = asUnicodeFont(regular);
  const b = bold ? asUnicodeFont(bold) : undefined;
  setPdfUnicodeFont({ regular: r, bold: b });
  setComplexTextWidth((s, isBold) => {
    const f = isBold && b ? b : r;
    let w = 0;
    for (const ch of f.prepare(s)) w += f.advance(f.glyph(ch.codePointAt(0)!));
    return w;
  });
}
