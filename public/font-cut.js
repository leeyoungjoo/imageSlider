'use strict';
// 글꼴 파일에서 화면에 나온 글자만 남긴다. 영상을 만들 때 그림마다 글꼴을 담아야 해서 작아야 한다

/** 글꼴 파일(WOFF, TTF)을 표로 나눈다 */
async function openFont(buffer) {
  const v = new DataView(buffer), tables = new Map();
  const woff = v.getUint32(0) === 0x774f4646;
  const n = v.getUint16(woff ? 12 : 4);
  for (let i = 0; i < n; i++) {
    const o = woff ? 44 + 20 * i : 12 + 16 * i;
    const tag = String.fromCharCode(...new Uint8Array(buffer, o, 4));
    const [at, size, full] = woff ? [v.getUint32(o + 4), v.getUint32(o + 8), v.getUint32(o + 12)] : [v.getUint32(o + 8), v.getUint32(o + 12), v.getUint32(o + 12)];
    const raw = new Uint8Array(buffer, at, size);
    tables.set(tag, size === full ? raw : new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()));
  }
  return tables;
}
const viewOf = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

/** 글자 번호 → 글리프 번호 */
function glyphFinder(cmap) {
  const v = viewOf(cmap);
  let wide = 0, plain = 0;
  for (let i = 0; i < v.getUint16(2); i++) {
    const at = v.getUint32(4 + 8 * i + 4), format = v.getUint16(at);
    if (format === 12) wide = at; else if (format === 4) plain = at;
  }
  if (wide) {
    return (c) => {
      for (let i = 0, n = v.getUint32(wide + 12); i < n; i++) {
        const o = wide + 16 + 12 * i;
        if (c >= v.getUint32(o) && c <= v.getUint32(o + 4)) return v.getUint32(o + 8) + c - v.getUint32(o);
      }
      return 0;
    };
  }
  const n = plain ? v.getUint16(plain + 6) / 2 : 0;
  return (c) => {
    for (let i = 0; i < n; i++) {
      const end = v.getUint16(plain + 14 + 2 * i);
      if (c > end) continue;
      const start = v.getUint16(plain + 16 + 2 * n + 2 * i);
      if (c < start) return 0;
      const delta = v.getUint16(plain + 16 + 4 * n + 2 * i), spot = plain + 16 + 6 * n + 2 * i, range = v.getUint16(spot);
      if (!range) return (c + delta) & 0xffff;
      const g = v.getUint16(spot + range + 2 * (c - start));
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
}

/** text 의 글자만 그릴 수 있는 TTF. 글리프 번호와 자간은 그대로라 줄이 바뀌는 자리도 같다 */
function cutFont(tables, text) {
  const find = glyphFinder(tables.get('cmap'));
  const glyf = tables.get('glyf'), g = viewOf(glyf), l = viewOf(tables.get('loca'));
  const long = viewOf(tables.get('head')).getInt16(50) === 1;
  const count = viewOf(tables.get('maxp')).getUint16(4);
  const at = (i) => (long ? l.getUint32(4 * i) : l.getUint16(2 * i) * 2);
  const keep = new Set([0]);
  const add = (i) => {
    if (i >= count || (i && keep.has(i))) return;
    keep.add(i);
    let o = at(i);
    if (at(i + 1) <= o || g.getInt16(o) >= 0) return;
    // 여러 글리프를 모아 만든 글자는 그 조각도 남긴다
    for (o += 10; ;) {
      const flags = g.getUint16(o);
      add(g.getUint16(o + 2));
      o += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0);
      if (!(flags & 32)) break;
    }
  };
  add(0);
  for (const c of new Set(text)) add(find(c.codePointAt(0)));
  const loca = new Uint8Array(4 * (count + 1)), lv = viewOf(loca), parts = [];
  let size = 0;
  for (let i = 0; i < count; i++) {
    lv.setUint32(4 * i, size);
    if (!keep.has(i)) continue;
    const part = glyf.subarray(at(i), at(i + 1));
    parts.push([size, part]);
    size += (part.length + 3) & ~3;
  }
  lv.setUint32(4 * count, size);
  const cut = new Uint8Array(size);
  for (const [o, part] of parts) cut.set(part, o);
  const head = tables.get('head').slice(), post = tables.get('post').slice(0, 32);
  viewOf(head).setInt16(50, 1);
  viewOf(post).setUint32(0, 0x00030000);
  const out = [...tables].filter(([t]) => t !== 'DSIG').map(([t, b]) => [t, { glyf: cut, loca, head, post }[t] || b]).sort(([a], [b]) => (a < b ? -1 : 1));
  const n = out.length, base = 12 + 16 * n;
  const file = new Uint8Array(out.reduce((s, [, b]) => s + ((b.length + 3) & ~3), base)), f = viewOf(file);
  const power = Math.floor(Math.log2(n));
  f.setUint32(0, 0x00010000);
  [n, 16 * 2 ** power, power, 16 * (n - 2 ** power)].forEach((x, i) => f.setUint16(4 + 2 * i, x));
  let o = base;
  out.forEach(([t, b], i) => {
    [...t].forEach((c, k) => { file[12 + 16 * i + k] = c.charCodeAt(0); });
    f.setUint32(12 + 16 * i + 8, o);
    f.setUint32(12 + 16 * i + 12, b.length);
    file.set(b, o);
    o += (b.length + 3) & ~3;
  });
  return file;
}
