'use strict';
// 꽃 유리: 유화로 그린 봄 들판 위에 비눗방울 같은 유리를 띄우고, 유리 방울 안에 꽃을 담는다.
// 그림은 flower-art.js 에 들어 있다
(() => {
const image = (name) => Object.assign(new Image(), { src: MEADOW[name], alt: '' });
/** 유화 풍경. 천천히 다가오고 물러나므로 화면보다 넉넉히 깐다 */
function painting(name) {
  const n = place(el('bg canvas'), -70, -70, W + 140, H + 140);
  n.append(image(name));
  return n;
}
function drop(name, cx, cy, size, turn = 0) {
  const n = place(el('art float holo'), cx - size / 2, cy - size / 2, size, size);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  n.append(image(name));
  return n;
}
/** 흐릿하게 번지는 분홍 빛 */
const glowDot = (cx, cy, r) => place(el('float light glowdot'), cx - r, cy - r, r * 2, r * 2);
const SCENES = ['meadow', 'lake', 'garden', 'blush'], FLOWERS = ['rose', 'hyacinth', 'daisy', 'tulips'];
/** 글을 얹는 파스텔 유리판 */
function pane(x, y, w, h, n) {
  const p = place(el(`float still stage flowerpane tone${n % 3}`), x, y, w, h);
  p.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(w)}" height="${n1(h)}"><g fill="#fff"><path d="M${n1(w * 0.62)} 0h${n1(w * 0.2)}L${n1(w * 0.34)} ${n1(h)}h${n1(-w * 0.2)}Z" fill-opacity=".16"/><path d="M${n1(w * 0.88)} 0h${n1(w * 0.05)}L${n1(w * 0.45)} ${n1(h)}h${n1(-w * 0.05)}Z" fill-opacity=".2"/></g></svg>`;
  return p;
}

LAYOUTS.flowerglass = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 0, long = (s.sub || '').length, scene = SCENES[n % 4], flower = FLOWERS[n % 4], e = 16;
  const wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50), print = (f) => mounted('meadowprint', pic, { frame: f, edge: [e, e, e, e] });
  if (wide) {
    const foot = s.sub ? 206 : 172, f = contain(ratio, W - 220 - e * 2, H - foot - 96 - e * 2), w = f.w + e * 2, h = f.h + e * 2, x = (W - w) / 2, y = (H - foot - h) / 2 + 8, top = H - foot, size = foot + 26;
    root.append(painting(scene), pane(-10, top, W + 20, foot + 10, n), glowDot(flip ? W - 90 : 90, 130, 170), drop('bub1', flip ? x : x + w, y + 70, 240), print({ x, y, w, h }),
      drop(flower, flip ? W - 70 - size / 2 : 70 + size / 2, H - size / 2 - 12, size), drop('bub2', flip ? 130 : W - 130, H - foot * 0.52, 120, 20),
      place(textBlock(s, narrow ? 84 : 98, { row: true, center: true }), flip ? 220 : 100 + size, top + 12, W - 320 - size, foot - 30));
    return;
  }
  const pad = narrow ? 64 : 84, side = narrow ? 440 : 560, inner = narrow ? 44 : 60, f = contain(ratio, W - side - pad * 2 - e * 2, H - 150 - e * 2), w = f.w + e * 2, h = f.h + e * 2;
  // 사진 쪽 여백이 지나치게 넓으면 유리판을 넓혀 채운다
  const pw = Math.min(W - w - pad * 2, side + 220), px = flip ? 0 : W - pw, area = W - pw, x = (flip ? pw : 0) + (area - w) / 2, y = (H - h) / 2, tw = pw - inner * 2, edge = flip ? pw : W - pw;
  const box = place(textBlock(s, narrow ? 100 : 124, { center: true }), px + inner, 76, tw, H - 152);
  root.append(painting(scene), glowDot(flip ? W - 130 : 130, 110, 190), pane(px - (flip ? 20 : 0), -20, pw + 20, H + 40, n), drop('bub1', flip ? x + w - 20 : x + 20, y + 40, narrow ? 220 : 270), drop('bub2', edge + (flip ? 30 : -30), H - 74, narrow ? 140 : 170, n * 40), print({ x, y, w, h }), box);
  root.refit = () => {
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, size = Math.min(H - 152 - tall - 44, tw * 0.94, 480), has = size >= 170, y0 = (H - tall - (has ? size + 44 : 0)) / 2;
    box.style.top = `${y0 - first}px`;
    if (has) box.before(drop(flower, px + pw / 2, y0 + tall + 44 + size / 2, size));
  };
};
PAGES.flowerglass = (root, s) => {
  const u = Math.min(1, W / 1920), last = s.order > 0, tw = W * 0.72;
  root.append(painting(last ? 'lake' : 'meadow'), glowDot(W * 0.2, 170, 260 * u), glowDot(W * 0.07, 330, 110 * u), drop('bub1', W - 230 * u, 110, 380 * u), drop('bub2', W - 150 * u, H * 0.56, 190 * u, 50),
    drop(last ? 'hyacinth' : 'rose', 215 * u, H - 185 * u - 16, 370 * u), drop(last ? 'daisy' : 'tulips', W - 190 * u, H - 150 * u - 16, 300 * u), drop('bub1', 110 * u, H * 0.4, 130 * u),
    place(textBlock(s, last ? (W < 1600 ? 124 : 156) : 200, { center: true }), (W - tw) / 2, 190, tw, 640));
  return true;
};
CENTERED.add('flowerglass');
})();
