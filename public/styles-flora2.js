'use strict';
// 보타니컬2: 꽃무늬 색지 위에 공책 종이를 마스킹테이프로 붙인 일기장. 색은 견본에서 고른 청록, 귤색, 겨자색, 하늘색
(() => {
const C = { teal: '#99bab6', deep: '#5f9d99', cream: '#fffaea', coral: '#ea7347', gold: '#dcc424', sky: '#c3d8dc', leaf: '#2f5a4c', blue: '#7fb6d8' };
const petal = (cx, cy, r, count, fill, core, from = 0, fat = 0.3) => Array.from({ length: count }, (_, i) => `<ellipse cx="${cx}" cy="${n1(cy - r * 0.62)}" rx="${n1(r * fat)}" ry="${n1(r * 0.4)}" fill="${fill}" transform="rotate(${n1(from + i * 360 / count)} ${cx} ${cy})"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="${n1(r * 0.34)}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${n1(r * 0.25)}" fill="${core}"/>`;
/** 제자리에서 천천히 도는 꽃 */
const daisy = (cx, cy, r, fill = C.cream, core = C.gold, count = 7) => art('float rosette', cx - r, cy - r, r * 2, r * 2, petal(r, r, r * 0.96, count, fill, core, 10, count > 6 ? 0.25 : 0.32));
/** 바닥에서 자란 들꽃 두 송이 */
function wild(x, base, tall, fill, core) {
  const k = tall / 300, w = 260 * k;
  return art('float sprouting', x - w / 2, base - tall, w, tall, `<g transform="scale(${k.toFixed(3)})"><g fill="none" stroke="${C.leaf}" stroke-width="7" stroke-linecap="round"><path d="M132 300Q128 210 104 118M134 300Q150 240 188 178"/></g><g fill="${C.leaf}"><path d="M126 250Q72 250 54 204Q110 200 126 250ZM138 268Q196 276 220 236Q164 222 138 268ZM116 190Q80 180 74 146Q112 148 116 190Z"/></g>${petal(100, 84, 82, 7, fill, core, 12, 0.26)}${petal(196, 156, 56, 7, fill, core, 0, 0.26)}</g>`);
}
const sprigLine = (x, base, tall) => { const k = tall / 300; return art('float sprouting', x - 60 * k, base - tall, 120 * k, tall, `<g transform="scale(${k.toFixed(3)})" fill="none" stroke="${C.leaf}" stroke-width="5" stroke-linecap="round"><path d="M60 300V20"/>${[60, 110, 160, 210].map((y) => `<path d="M60 ${y + 40}Q34 ${y + 26} 26 ${y}M60 ${y + 40}Q86 ${y + 26} 94 ${y}"/><circle cx="26" cy="${y - 5}" r="6" fill="${C.coral}" stroke="none"/><circle cx="94" cy="${y - 5}" r="6" fill="${C.coral}" stroke="none"/>`).join('')}<circle cx="60" cy="14" r="8" fill="${C.coral}" stroke="none"/></g>`); };

/** 화면마다 바뀌는 색지 네 가지 */
const M = 90;
const sheetOf = (inner) => art('bg', -M, -M, W + M * 2, H + M * 2, inner);
const GROUNDS = [
  () => { // 청록 바탕에 작은 꽃
    const d = dice(41), out = [], w = W + M * 2, h = H + M * 2;
    for (let y = 60, r = 0; y < h; y += 190, r++) for (let x = r % 2 ? 60 : 170; x < w; x += 220) out.push(petal(Math.round(x + d() * 30), Math.round(y + d() * 30), 26, 6, '#fff', C.gold, d() * 60, 0.27));
    return [`<rect width="${w}" height="${h}" fill="${C.teal}"/><g opacity=".34">${out.join('')}</g>`, []];
  },
  () => { // 굽이치는 색띠와 큰 꽃
    const w = W + M * 2, h = H + M * 2, band = (y, a, fill) => `<path d="M0 ${y}C${n1(w * 0.18)} ${y - a} ${n1(w * 0.3)} ${y + a} ${n1(w * 0.5)} ${y}S${n1(w * 0.84)} ${y - a} ${w} ${y - a * 0.3}V${h}H0Z" fill="${fill}"/>`;
    return [`<rect width="${w}" height="${h}" fill="${C.coral}"/>${band(250, 220, C.gold)}${band(520, 230, C.sky)}${band(800, 220, C.coral)}${band(1060, 200, C.gold)}`, [[0.08, 0.14, 100, C.sky], [0.93, 0.2, 120, C.cream], [0.05, 0.86, 120, C.cream], [0.95, 0.88, 96, C.sky]]];
  },
  () => { // 하늘색 바탕에 데이지 무늬
    const d = dice(17), out = [], w = W + M * 2, h = H + M * 2;
    for (let y = 70, r = 0; y < h + 60; y += 170, r++) for (let x = r % 2 ? 40 : 140; x < w + 60; x += 200) out.push(petal(Math.round(x + d() * 34), Math.round(y + d() * 34), Math.round(52 + d() * 22), 9, C.cream, C.gold, d() * 60, 0.2));
    return [`<rect width="${w}" height="${h}" fill="${C.deep}"/>${out.join('')}`, []];
  },
  () => { // 일렁이는 바둑판과 꽃
    const w = W + M * 2, h = H + M * 2, cols = Math.round(w / 150), rows = 9, at = (i, j) => `${n1(i * w / cols + 26 * Math.sin(j * 1.1 + i * 0.5))} ${n1(j * h / rows + 26 * Math.sin(i * 0.9 + j * 0.4))}`;
    let q = '';
    for (let i = -1; i <= cols; i++) for (let j = -1; j <= rows; j++) if ((i + j) % 2) q += `M${at(i, j)}L${at(i + 1, j)}L${at(i + 1, j + 1)}L${at(i, j + 1)}Z`;
    return [`<rect width="${w}" height="${h}" fill="${C.cream}"/><path d="${q}" fill="${C.gold}"/>`, [[0.07, 0.12, 110, C.deep], [0.94, 0.16, 96, C.deep], [0.04, 0.88, 96, C.deep], [0.94, 0.88, 120, C.deep]]];
  },
];
function ground(i) {
  const [inner, blooms] = GROUNDS[i % 4]();
  return [sheetOf(inner), ...blooms.map(([x, y, r, fill], k) => daisy(W * x, H * y, r, fill, fill === C.deep ? C.cream : C.gold, k % 2 ? 6 : 5))];
}
/** 마스킹테이프. 양 끝이 톱니로 뜯겨 있다 */
const TAPES = [
  (w, h, id) => `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(0)"><rect width="26" height="26" fill="${C.gold}"/><rect width="26" height="9" fill="#efe07c"/></pattern>`,
  (w, h, id) => `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="${C.coral}"/><circle cx="8" cy="8" r="4" fill="#fbd9c4"/><circle cx="23" cy="23" r="4" fill="#fbd9c4"/></pattern>`,
  (w, h, id) => `<pattern id="${id}" width="58" height="${h}" patternUnits="userSpaceOnUse"><rect width="58" height="${h}" fill="#6f87b8"/>${petal(29, Math.round(h / 2), 20, 6, '#fff', C.coral, 0, 0.27)}</pattern>`,
  (w, h, id) => `<pattern id="${id}" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="${C.sky}"/><path d="M0 7H28M7 0V28" stroke="${C.deep}" stroke-width="6" stroke-opacity=".55"/></pattern>`,
];
function washi(cx, cy, w, i, turn) {
  const h = 54, id = `washi${++shadeNo}`, zig = (x, o) => Array.from({ length: 7 }, (_, k) => `${x + (k % 2 ? o : 0)} ${n1(k * h / 6)}`);
  return art('float still', cx - w / 2, cy - h / 2, w, h, `<defs>${TAPES[i % 4](w, h, id)}</defs><path d="M${zig(1, 8).join('L')}L${zig(w - 1, -8).reverse().join('L')}Z" fill="url(#${id})" fill-opacity=".94"/>`, turn);
}
/** 위쪽에 스프링 구멍이 뚫린 공책 종이 */
function note(x, y, w, h, holes) {
  const r = 22, n = Math.max(4, Math.round((w - 60) / 78)), step = (w - 60) / n;
  let d = `M0 ${r}Q0 0 ${r} 0`;
  if (holes) for (let i = 0; i < n; i++) { const c = 30 + step * (i + 0.5); d += `H${n1(c - 13)}V26A21 21 0 1 0 ${n1(c + 13)} 26V0`; }
  return art('float still note', x, y, w, h, `<path d="${d}H${n1(w - r)}Q${n1(w)} 0 ${n1(w)} ${r}V${n1(h - r)}Q${n1(w)} ${n1(h)} ${n1(w - r)} ${n1(h)}H${r}Q0 ${n1(h)} 0 ${n1(h - r)}Z" fill="${C.cream}"/>`);
}

LAYOUTS.flora2 = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 0, long = (s.sub || '').length, e = 22, foot0 = 30;
  const wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50), print = (f) => mounted('pasted', pic, { frame: f, edge: [e + 12, e, e, e] });
  const fills = [[C.cream, C.gold], [C.cream, C.gold], [C.coral, C.cream], [C.coral, C.cream]][n % 4];
  if (wide) {
    const foot = s.sub ? 220 : 186, f = contain(ratio, W - 200 - e * 2, H - foot - 70 - e * 2 - 12), w = f.w + e * 2, h = f.h + e * 2 + 12, x = (W - w) / 2, y = 44 + (H - foot - 70 - h) / 2, cw = Math.min(W - 460, s.sub ? 1300 : 760), cx = (W - cw) / 2, cy = H - foot + 4, ch = foot - 36;
    root.append(...ground(n), print({ x, y, w, h }), washi(x + w / 2, y + 4, 210, n, -2), wild(120, H + 8, foot + 40, ...fills), wild(W - 120, H + 8, foot + 10, ...fills), note(cx, cy, cw, ch, false),
      place(textBlock(s, narrow ? 80 : 92, { row: true, center: true }), cx + 40, cy + 10, cw - 80, ch - 20));
    return;
  }
  const pad = narrow ? 70 : 96, gap = narrow ? 56 : 80, side = narrow ? 430 : 550, f = contain(ratio, W - pad * 2 - gap - side - e * 2, H - 130 - e * 2 - 12), w = f.w + e * 2, h = f.h + e * 2 + 12;
  const cw = Math.min(W - pad * 2 - gap - w, 660), left = (W - w - gap - cw) / 2, x = flip ? left + cw + gap : left, cx = flip ? left : left + w + gap, y = (H - h) / 2 + 10, inner = narrow ? 34 : 48;
  const box = place(textBlock(s, narrow ? 92 : 112, { center: true }), cx + inner, 150, cw - inner * 2, H - 270);
  root.append(...ground(n), print({ x, y, w, h }), washi(x + w * (flip ? 0.7 : 0.3), y + 4, 200, n, flip ? 3 : -3), box);
  root.refit = () => {
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, ch = Math.max(tall + 170, 300), room = H - 60 - ch, tallest = Math.min(room - 40, 380), grow = tallest >= 190;
    const cy = grow ? Math.max(66, (H - ch - tallest) / 2 - 6) : (H - ch) / 2;
    box.style.top = `${cy + 88 + (ch - 150 - tall) / 2 - first}px`;
    if (grow) { // 종이 뒤에서 들꽃이 자란다
      const t = H - cy - ch + 60;
      box.before(wild(cx + cw * 0.36, H + 8, Math.min(t, 470), ...fills), sprigLine(cx + cw * 0.8, H + 8, Math.min(t, 470) * 0.86));
    }
    box.before(note(cx, cy, cw, ch, true), washi(cx + cw * (flip ? 0.16 : 0.84), cy + ch - 6, 170, n + 1, flip ? 18 : -18));
    if (!grow) box.before(daisy(cx + (flip ? cw - 8 : 8), cy + ch - 4, 62, ...fills));
  };
};
PAGES.flora2 = (root, s) => {
  const u = Math.min(1, W / 1920), last = s.order > 0, cw = Math.min(1250, W * 0.76), x = (W - cw) / 2, y = 150, ch = 740;
  const base = last ? ground(1) : [sheetOf(`<defs><linearGradient id="fl2sky" x2="0" y2="1"><stop stop-color="#6fb0d6"/><stop offset="1" stop-color="#a5d3e6"/></linearGradient></defs><rect width="${W + M * 2}" height="${H + M * 2}" fill="url(#fl2sky)"/>`),
    daisy(W - 90 * u, 110, 230 * u, '#fff', C.gold, 13), daisy(W - 30 * u, 590, 150 * u, '#fff', C.gold, 12), wild(230 * u, H + 60, 470 * u, '#fff', C.gold), wild(W - 330 * u, H + 90, 420 * u, '#fff', C.gold), daisy(150 * u, 170, 96 * u, C.cream, C.gold, 7), daisy(104 * u, 390, 68 * u, C.cream, C.gold, 7)];
  root.append(...base, note(x, y, cw, ch, true), washi(x + cw - 70, y + ch - 30, 300 * Math.max(u, 0.8), 0, -24), daisy(W / 2, y + 150, 62, last ? C.coral : C.gold, C.cream, 6),
    place(textBlock(s, last ? (W < 1600 ? 118 : 138) : 178, { center: true }), x + 70, y + 222, cw - 140, ch - 290));
  return true;
};
CENTERED.add('flora2');
})();
