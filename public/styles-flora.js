'use strict';
// 보타니컬1. 동그라미와 반원, 잎 모양만으로 만든 꽃이 차례로 피어난다. 색은 견본에서 잰 그대로다

const CREAM = '#fffbe4', LIME = '#d6de00', RED = '#ff1a12', VIOLET = '#b070ff', ROSY = '#f08eea', FERN = '#049a58', ROYAL = '#4368f0', TANGO = '#f57320';

/** 가운데를 둘러 같은 모양을 n 번 돌려 놓는다 */
const ringOf = (n, one, from = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${n1(from + i * 360 / n)} 50 50)">${one}</g>`).join('');
const round = (r, fill, x = 50, y = 50) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** 양 끝이 뾰족한 잎. (0,0) 에서 위로 len 만큼 */
const blade = (len, fat, fill, x, y, turn) => `<path d="M0 0C${-fat} ${n1(-len * 0.3)} ${-fat} ${n1(-len * 0.7)} 0 ${-len}C${fat} ${n1(-len * 0.7)} ${fat} ${n1(-len * 0.3)} 0 0Z" fill="${fill}" transform="translate(${x} ${y}) rotate(${turn})"/>`;
/** 물결 테를 두른 둥근 꽃 */
const pompom = (fill, n = 8) => ringOf(n, `<ellipse cx="50" cy="20" rx="${n1(150 / n)}" ry="19" fill="${fill}"/>`) + round(33, fill);
/** 네모 안에서 도는 꽃무늬. 가로세로 100 */
const ROSETTES = [
  () => ringOf(4, `<path d="M50 50V8Q92 8 92 50Z" fill="${ROSY}" transform="rotate(0)"/>`.replace('V8Q92 8 92 50Z', 'C50 24 68 8 92 8C92 32 76 50 50 50Z')) + round(7, LIME),
  () => ringOf(6, round(17, LIME, 50, 21)) + round(29, ROSY) + round(17, RED) + round(7.5, ROYAL),
  () => ringOf(12, `<ellipse cx="50" cy="21" rx="7" ry="17" fill="${ROYAL}"/>`) + round(21, ROYAL) + round(18, LIME) + round(10.5, RED) + round(4.5, ROSY),
  () => ringOf(6, `<ellipse cx="50" cy="26" rx="10" ry="21" fill="${TANGO}"/>`) + round(9, CREAM),
  () => ringOf(4, round(20, FERN, 50, 26), 45) + ringOf(4, blade(34, 11, LIME, 50, 50, 0)) + round(8, RED),
  () => ringOf(5, round(18, VIOLET, 50, 24)) + round(20, VIOLET) + round(11, CREAM) + round(5, TANGO),
];
/** 땅에서 자란 꽃. 너비 100, 뿌리는 아래쪽 가운데. [높이, 그림] */
const stemOf = (from, to, fill = FERN) => `<rect x="47" y="${from}" width="6" height="${to - from}" fill="${fill}"/>`;
const STALKS = [
  [230, () => stemOf(88, 230) + blade(38, 15, FERN, 50, 176, -50) + blade(38, 15, FERN, 50, 206, 50) + ringOf(4, round(23, LIME, 50, 27)) + ringOf(4, blade(37, 13, ROSY, 50, 50, 0), 45) + round(16, VIOLET) + round(7, LIME)],
  [230, () => stemOf(100, 230) + blade(44, 16, FERN, 50, 200, -62) + blade(44, 16, FERN, 50, 200, 62) + `<path d="M30 86H70Q70 122 50 122Q30 122 30 86Z" fill="${VIOLET}"/><path d="M26 76H74Q72 106 50 106Q28 106 26 76Z" fill="${LIME}"/><path d="M50 96C24 90 2 62 4 42C6 30 20 28 26 32C24 14 40 6 50 16C60 6 76 14 74 32C80 28 94 30 96 42C98 62 76 90 50 96Z" fill="${RED}"/><path d="M50 30C62 46 68 56 66 66C64 78 56 82 50 82C44 82 36 78 34 66C32 56 38 46 50 30Z" fill="${VIOLET}"/><path d="M50 52V80" stroke="${LIME}" stroke-width="3"/><g fill="${LIME}"><circle cx="43" cy="60" r="2.200"/><circle cx="57" cy="60" r="2.200"/><circle cx="43" cy="68" r="2.200"/><circle cx="57" cy="68" r="2.200"/></g>`],
  [230, () => stemOf(104, 230, VIOLET) + `<path d="M8 164H50V196Q8 196 8 164ZM92 164H50V196Q92 196 92 164Z" fill="${LIME}"/><path d="M8 156Q46 156 48 190Q8 188 8 156ZM92 156Q54 156 52 190Q92 188 92 156Z" fill="${VIOLET}"/><path d="M8 20H92V60Q92 98 50 104Q8 98 8 60Z" fill="${LIME}"/><path d="M22 20H78V56Q76 90 50 98Q24 90 22 56Z" fill="#fff"/><path d="M39 20H61V60Q60 84 50 98Q40 84 39 60Z" fill="${ROSY}"/><path d="M8 52Q12 86 50 104Q22 98 8 76ZM92 52Q88 86 50 104Q78 98 92 76Z" fill="${ROSY}"/><path d="M40 104H60V112Q60 120 50 120Q40 120 40 112Z" fill="${VIOLET}"/>`],
  [230, () => stemOf(14, 230) + [[22, 20, 9], [54, 30, 12], [92, 38, 15], [136, 48, 19]].map(([y, w, h]) => `<path d="M50 ${y + h}H${50 - w + h * 0.6}A${n1(h * 0.6)} ${n1(h * 0.6)} 0 0 1 ${50 - w + h * 0.6} ${n1(y + h - h * 1.2)}Q50 ${n1(y + h - h * 1.2)} 50 ${y + h}Q50 ${n1(y + h - h * 1.2)} ${50 + w - h * 0.6} ${n1(y + h - h * 1.2)}A${n1(h * 0.6)} ${n1(h * 0.6)} 0 0 1 ${50 + w - h * 0.6} ${y + h}Z" fill="${RED}"/>${blade(h * 1.5, h * 0.5, LIME, 50, y + h, 0)}`).join('')],
  [230, () => stemOf(80, 230) + blade(46, 15, LIME, 50, 214, -36) + blade(46, 15, LIME, 50, 214, 36) + pompom(TANGO) + round(17, CREAM) + round(8, ROYAL)],
  [230, () => stemOf(80, 230, FERN) + blade(40, 14, FERN, 50, 190, 54) + blade(40, 14, FERN, 50, 164, -54) + ringOf(6, `<ellipse cx="50" cy="24" rx="12" ry="22" fill="${ROYAL}"/>`) + round(14, ROSY) + round(6, RED)],
];
/** 위에서 드리운 꽃. 너비 100, 매달린 곳은 위쪽 가운데 */
const DROPS = [
  (h) => `<rect x="48" width="4" height="${h - 96}" fill="${VIOLET}"/>${blade(92, 20, FERN, 54, h - 62, 16)}<path d="M50 ${h - 104}C84 ${h - 92} 90 ${h - 40} 78 ${h - 20}H22C10 ${h - 40} 16 ${h - 92} 50 ${h - 104}Z" fill="${ROSY}"/><path d="M22 ${h - 20}L30 ${h - 46}L42 ${h - 20}ZM78 ${h - 20}L70 ${h - 46}L58 ${h - 20}Z" fill="${RED}"/><ellipse cx="50" cy="${h - 28}" rx="15" ry="26" fill="${ROSY}"/>`,
  (h) => `<rect x="48" width="4" height="${h - 60}" fill="${TANGO}"/>${[150, 122, 94].map((k) => [-64, 64].map((a) => blade(40, 9, ROYAL, 50, h - k, a)).join('')).join('')}<path d="M50 ${h - 88}C76 ${h - 74} 80 ${h - 30} 70 ${h - 4}L50 ${h - 20}L30 ${h - 4}C20 ${h - 30} 24 ${h - 74} 50 ${h - 88}Z" fill="${VIOLET}"/><path d="M50 ${h - 70}C62 ${h - 54} 62 ${h - 20} 50 ${h - 4}C38 ${h - 20} 38 ${h - 54} 50 ${h - 70}Z" fill="${ROSY}"/>`,
  (h) => `<rect x="48" width="4" height="${h - 60}" fill="${RED}"/><g transform="translate(0 ${h - 98})">${ringOf(5, `<ellipse cx="50" cy="25" rx="13" ry="22" fill="${ROSY}"/>`, 36)}${ringOf(5, blade(26, 6, VIOLET, 50, 50, 0), 36)}${round(7, ROYAL)}</g>`,
];
/** 꽃병. 너비 100, 바닥은 아래. [높이, 그림] */
const VASES = [
  [120, (c) => `<path d="M42 0H58V10C58 20 74 26 74 42C74 56 60 58 60 66C60 74 86 76 86 96C86 112 72 120 50 120C28 120 14 112 14 96C14 76 40 74 40 66C40 58 26 56 26 42C26 26 42 20 42 10Z" fill="${c}"/>`],
  [120, (c) => `<path fill-rule="evenodd" d="M40 0H60V24C80 28 92 46 92 68C92 88 82 102 68 110V120H32V110C18 102 8 88 8 68C8 46 20 28 40 24ZM50 50A19 19 0 1 0 50.010 50Z" fill="${c}"/>`],
  [120, (c) => `<path d="M34 34H66Q66 46 80 52Q98 62 98 74Q94 96 72 104V120H28V104Q6 96 2 74Q2 62 20 52Q34 46 34 34Z" fill="${c}"/>`],
];

const rosette = (i, cx, cy, size) => art('float rosette', cx - size / 2, cy - size / 2, size, size, `<g transform="scale(${n1(size) / 100})">${ROSETTES[i % ROSETTES.length]()}</g>`);
/** 뿌리가 (x, base) 에 있는 꽃. tall 은 높이 */
function stalk(i, x, base, tall) {
  const [h, inner] = STALKS[i % STALKS.length], k = tall / h, w = 100 * k;
  return art('float sprouting', x - w / 2, base - tall, w, tall, `<g transform="scale(${k.toFixed(3)})">${inner()}</g>`);
}
function hangDrop(i, x, tall, w = 110) {
  const k = w / 100, n = art('float dangle', x - w / 2, -40, w, tall + 40, `<g transform="scale(${k})">${DROPS[i % DROPS.length](Math.round((tall + 40) / k))}</g>`);
  return n;
}
const pane = (x, y, w, h, fill) => art('float tile', x, y, w, h, `<rect width="${n1(w)}" height="${n1(h)}" fill="${fill}"/>`);
/** 물결치는 땅 */
function waveBed(x, y, w, fill) {
  const n = Math.max(2, Math.round(w / 120)), s = w / n;
  return art('float ground', x, y, w, H - y + 130, `<path d="M0 22${Array.from({ length: n }, () => `q${n1(s / 4)} -28 ${n1(s / 2)} 0t${n1(s / 2)} 0`).join('')}V${H - y + 130}H0Z" fill="${fill}"/>`);
}
/** 동글동글 이어진 구슬 줄 */
const beadRow = (x, y, w, colors) => { const n = Math.round(w / 62), s = w / n; return art('float tile', x, y - 22, w, 44, Array.from({ length: n }, (_, i) => `<rect x="${n1(i * s)}" width="${n1(s + 1)}" height="44" rx="22" fill="${colors[Math.floor(i / 2) % colors.length]}"/>`).join('')); };

/** 글이 놓인 칸을 꾸미는 네 가지. x, w 는 칸의 자리. 글이 쓸 수 있는 [위, 아래] 도 함께 준다 */
const BEDS = [
  (x, w, n) => { // 꽃밭
    const tall = Math.min(430, w * 0.76);
    return [[64, H - tall - 100], [...[0.18, 0.5, 0.82].map((t, i) => stalk(n + i * 2 + (i > 1 ? 1 : 0), x + w * t, H - 14, tall * (i === 1 ? 1.06 : 0.86))), waveBed(-140, H - 62, W + 280, ROSY)]];
  },
  (x, w, n) => { // 꽃무늬 타일
    const q = Math.min(w / 2, 310), l = x + w / 2 - q, y = H - q - 60, two = [[ROYAL, 1], [ROSY, 2], [LIME, 5], [ROYAL, 3], [VIOLET, 4], [FERN, 0]], i = n % 3 * 2;
    return [[64, y - 40], [pane(l, y, q, q, two[i][0]), pane(l + q, y, q, q, two[i + 1][0]), rosette(two[i][1], l + q / 2, y + q / 2, q * 0.88), rosette(two[i + 1][1], l + q * 1.5, y + q / 2, q * 0.88)]];
  },
  (x, w, n) => [[430, H - 150], [...[[0.16, 300], [0.39, 220], [0.61, 220], [0.84, 300]].map(([t, h], i) => hangDrop(n + (i % 3 ? 1 : 0), x + w * t, h, Math.min(124, w * 0.22))), beadRow(x, H - 92, w, [FERN, LIME, LIME])]], // 드리운 꽃
  (x, w, n) => { // 꽃병
    const q = w / 3, tall = Math.min(430, w * 0.8), y = H - tall, v = q * 0.7;
    const three = [[ROSY, '#fff', 4], [LIME, VIOLET, 1], [ROYAL, LIME, 0]];
    return [[64, y - 40], three.flatMap(([bg, c], i) => { const cx = x + q * (i + 0.5), [h, inner] = VASES[i], top = H - 50 - v * h / 100; return [pane(x + q * i, y, q + 1, tall + 130, bg), stalk([5, 4, 3][(i + n) % 3], cx, top + 34, Math.min(tall * 0.72, top + 34 - y - 26)), art('float tile', cx - v / 2, top, v, v * h / 100, `<g transform="scale(${(v / 100).toFixed(3)})">${inner(c)}</g>`)]; })];
  },
];
const LEAVES = [ROSY, LIME, VIOLET, TANGO, FERN, ROYAL];
/** 마주 보는 두 귀만 둥근, 잎 모양 종이. 사진 귀퉁이는 가리지 않는다 */
function leafMat(f, fill, flip) {
  const m = 28, r = 92, w = f.w + m * 2, h = f.h + m * 2;
  const d = flip ? `M${r} 0H${n1(w)}V${n1(h - r)}Q${n1(w)} ${n1(h)} ${n1(w - r)} ${n1(h)}H0V${r}Q0 0 ${r} 0Z` : `M0 0H${n1(w - r)}Q${n1(w)} 0 ${n1(w)} ${r}V${n1(h)}H${r}Q0 ${n1(h)} 0 ${n1(h - r)}Z`;
  return art('mat', f.x - m, f.y - m, w, h, `<path d="${d}" fill="${fill}"/>`);
}

LAYOUTS.flora = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 1, narrow = W < 1600, fill = LEAVES[(n + (s.chapter || 0) * 2) % LEAVES.length];
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) { // 넓은 사진: 아래 왼쪽에 글, 오른쪽에 꽃
    const f = contain(ratio, W - 250, 690), frame = { x: (W - f.w) / 2, y: 62 + (690 - f.h) / 2, w: f.w, h: f.h }, bw = narrow ? 330 : 430, x = W - bw - 60;
    root.append(...[0.16, 0.5, 0.84].map((t, i) => stalk(n + i * 2 + (i > 1 ? 1 : 0), x + bw * t, H - 14, i === 1 ? 262 : 232)), waveBed(-140, H - 58, W + 280, fill === ROSY ? LIME : ROSY), leafMat(frame, fill, flip), put(photoFrame(pic, 0, 0, 0, 0), frame),
      place(textBlock(s, 96, { center: true, row: true }), 70, 806, x - 130, 196));
    return;
  }
  const pad = narrow ? 76 : 100, gap = narrow ? 86 : 112, side = narrow ? 390 : 500;
  const f = contain(ratio, W - pad * 2 - gap - side, 872), tw = Math.min(W - pad * 2 - gap - f.w, 640), left = (W - f.w - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: (H - f.h) / 2, w: f.w, h: f.h }, tx = flip ? left : left + f.w + gap;
  const [[top, low], bed] = BEDS[n % BEDS.length](tx, tw, n);
  root.append(...bed, leafMat(frame, fill, flip), put(photoFrame(pic, 0, 0, 0, 0), frame), place(textBlock(s, 124, { center: true }), tx, top, tw, low - top));
};
PAGES.flora = (root, s) => {
  const near = W * 0.145, far = W * 0.065, r = W * 0.038, mid = Math.min(230, W * 0.12), list = [];
  const pom = (x, y, fill) => art('float rosette', x - r, y - r, r * 2, r * 2, `<g transform="scale(${(r / 50).toFixed(3)})">${pompom(fill)}</g>`);
  const pole = (x, y, h, fill) => art('float sprouting still', x - 4, y, 8, h, `<rect width="8" height="${n1(h)}" fill="${fill}"/>`);
  const fan = (x) => art('float sprouting', x - r * 1.35, 978 - r * 1.35, r * 2.7, r * 1.35, `<g transform="scale(${(r * 1.35 / 50).toFixed(3)})">${Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${-80 + i * 20} 50 50)"><ellipse cx="50" cy="26" rx="7.500" ry="25" fill="${ROSY}"/></g>`).join('')}</g>`);
  for (const at of [(x) => x, (x) => W - x]) list.push(pole(at(near), 128 + r * 1.3, 560, RED), pole(at(far), 128 + r * 3.7, 840 - r * 4.2, FERN), pom(at(far), 128, LIME), pom(at(near), 128, RED), pom(at(far), 128 + r * 2.25, VIOLET), fan(at(far)));
  root.append(...list, ...[0, 1, 2].map((i) => stalk(i, W / 2 + (i - 1) * mid * 1.25, 500, i === 1 ? 420 : 380)),
    ...[-1, 1].flatMap((side) => [0, 1, 2].map((i) => art('float rosette', W / 2 + side * (mid * 2 + i * 62) - 25, 446, 50, 50, `<g transform="scale(.5)">${ringOf(4, `<ellipse cx="50" cy="26" rx="17" ry="27" fill="${LIME}"/>`, 45)}</g>`))),
    place(textBlock(s, 170, { center: true }), W * 0.2, 540, W * 0.6, 460));
  return true;
};
CENTERED.add('flora');
