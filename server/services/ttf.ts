/**
 * Just enough of a TrueType font to embed it in a PDF (services/canvas-pdf.ts): units per em, metrics for the font descriptor,
 * the character → glyph map (cmap format 4 and 12) and the advance width of every glyph. Pure code, no library.
 */
export interface TtfFont {
  data: Uint8Array;
  name: string;
  unitsPerEm: number;
  ascent: number;
  descent: number;
  capHeight: number;
  bbox: [number, number, number, number];
  numGlyphs: number;
  glyph(cp: number): number;
  /** Advance width in 1/1000 em. */
  advance(gid: number): number;
}

export function parseTtf(data: Uint8Array): TtfFont {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const u16 = (o: number) => v.getUint16(o);
  const i16 = (o: number) => v.getInt16(o);
  const u32 = (o: number) => v.getUint32(o);
  const tables = new Map<string, number>();
  for (let i = 0, n = u16(4); i < n; i++) {
    const o = 12 + i * 16;
    tables.set(String.fromCharCode(data[o], data[o + 1], data[o + 2], data[o + 3]), u32(o + 8));
  }
  const need = (t: string) => {
    const o = tables.get(t);
    if (o === undefined) throw new Error(`TrueType: table ${t} missing`);
    return o;
  };
  const head = need('head');
  const unitsPerEm = u16(head + 18);
  const bbox: [number, number, number, number] = [i16(head + 36), i16(head + 38), i16(head + 40), i16(head + 42)];
  const hhea = need('hhea');
  const numHMetrics = u16(hhea + 34);
  const numGlyphs = u16(need('maxp') + 4);
  const hmtx = need('hmtx');
  const os2 = tables.get('OS/2');
  const ascent = os2 !== undefined ? i16(os2 + 68) : i16(hhea + 4);
  const descent = os2 !== undefined ? i16(os2 + 70) : i16(hhea + 6);
  const capHeight = os2 !== undefined && u16(os2) >= 2 ? i16(os2 + 88) : ascent;
  const adv = new Uint16Array(numGlyphs);
  let last = 0;
  for (let g = 0; g < numGlyphs; g++) {
    if (g < numHMetrics) last = u16(hmtx + g * 4);
    adv[g] = last;
  }
  // cmap: the Unicode subtable (format 12 if there, else 4)
  const cmap = need('cmap');
  const map = new Map<number, number>();
  let best = -1;
  let bestFmt = 0;
  for (let i = 0, n = u16(cmap + 2); i < n; i++) {
    const pid = u16(cmap + 4 + i * 8);
    const eid = u16(cmap + 6 + i * 8);
    const st = cmap + u32(cmap + 8 + i * 8);
    const fmt = u16(st);
    const unicode = pid === 0 || (pid === 3 && (eid === 1 || eid === 10));
    if (unicode && (fmt === 12 || (fmt === 4 && bestFmt !== 12))) {
      best = st;
      bestFmt = fmt;
    }
  }
  if (best < 0) throw new Error('TrueType: no Unicode cmap');
  if (bestFmt === 4) {
    const segX2 = u16(best + 6);
    const ends = best + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ranges = deltas + segX2;
    for (let s = 0; s < segX2 / 2; s++) {
      const end = u16(ends + s * 2);
      const start = u16(starts + s * 2);
      const delta = i16(deltas + s * 2);
      const ro = u16(ranges + s * 2);
      for (let ch = start; ch <= end && ch !== 0xffff; ch++) {
        let g: number;
        if (ro === 0) g = (ch + delta) & 0xffff;
        else {
          g = u16(ranges + s * 2 + ro + (ch - start) * 2);
          if (g) g = (g + delta) & 0xffff;
        }
        if (g) map.set(ch, g);
      }
    }
  } else {
    for (let i = 0, n = u32(best + 12); i < n; i++) {
      const o = best + 16 + i * 12;
      const s0 = u32(o);
      const e0 = u32(o + 4);
      const g0 = u32(o + 8);
      for (let ch = s0; ch <= e0; ch++) map.set(ch, g0 + (ch - s0));
    }
  }
  // the PostScript name (name id 6), for the font dictionary
  let name = 'EmbeddedFont';
  const nt = tables.get('name');
  if (nt !== undefined) {
    const count = u16(nt + 2);
    const strs = nt + u16(nt + 4);
    for (let i = 0; i < count; i++) {
      const r = nt + 6 + i * 12;
      if (u16(r + 6) !== 6) continue;
      const len = u16(r + 8);
      const off = strs + u16(r + 10);
      const pid = u16(r);
      let s = '';
      if (pid === 3 || pid === 0) for (let k = 0; k < len; k += 2) s += String.fromCharCode(u16(off + k));
      else for (let k = 0; k < len; k++) s += String.fromCharCode(data[off + k]);
      s = s.replace(/[^A-Za-z0-9-]/g, '');
      if (s) {
        name = s;
        break;
      }
    }
  }
  const k = 1000 / unitsPerEm;
  return {
    data,
    name,
    unitsPerEm,
    ascent: Math.round(ascent * k),
    descent: Math.round(descent * k),
    capHeight: Math.round(capHeight * k),
    bbox: bbox.map((x) => Math.round(x * k)) as [number, number, number, number],
    numGlyphs,
    glyph: (cp) => map.get(cp) ?? 0,
    advance: (gid) => Math.round((adv[gid] ?? 0) * k),
  };
}
