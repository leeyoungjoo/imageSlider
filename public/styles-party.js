'use strict';
let clipNo = 0;
// 축하 파티: 얼룩진 종이 위에 물결 모양 색지를 깔고, 줄무늬 테를 두른 사진과 손그림 소품을 놓는다.
// 화면이 바뀔 때 앞 화면은 왼쪽으로 밀려 나가고 새 소품은 저마다 다른 속도로 오른쪽에서 미끄러져 들어온다

const petals = (n, inner, color, rx = 11, ry = 19, cx = 50, cy = 50) => Array.from({ length: n }, (_, i) => `<ellipse cx="${cx}" cy="${cy - inner}" rx="${rx}" ry="${ry}" fill="${color}" transform="rotate(${n1(360 / n * i)} ${cx} ${cy})"/>`).join('');
const tinyHeart = (x, y, s, color) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6 0-5-5-2-5C-.8-5 0-4 0-3C0-4 .8-5 2-5C5-5 6 0 0 4Z" fill="${color}"/>`;
const slice = (x, y, r, rind, flesh) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${rind}"/><circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="#fff6d2"/>${Array.from({ length: 6 }, (_, i) => `<path d="M${x} ${y - r * 0.1}L${x - r * 0.3} ${y - r * 0.66}Q${x} ${y - r * 0.84} ${x + r * 0.3} ${y - r * 0.66}Z" fill="${flesh}" transform="rotate(${i * 60} ${x} ${y})"/>`).join('')}`;
const inflated = (color) => [170, `<path d="M50 112q9 16 0 30t2 26" fill="none" stroke="#2b8f94" stroke-width="2.6" stroke-linecap="round"/><path d="M50 104l-8 9q8 4 16 0z" fill="${color}"/><path d="M51 4C82 4 97 30 94 56C91 84 68 106 50 106C30 106 8 84 6 56C4 28 22 4 51 4Z" fill="${color}"/><path d="M94 56C91 84 68 106 50 106C38 106 25 98 16 86C44 98 80 84 94 56Z" fill="#000" fill-opacity=".07"/><ellipse cx="70" cy="27" rx="6" ry="12" fill="#fff" fill-opacity=".62" transform="rotate(-42 70 27)"/><circle cx="83" cy="43" r="3.6" fill="#fff" fill-opacity=".62"/>`, 'balloon'];
const sweet = (body, wing, dot) => [100, `${[1, -1].map((k) => `<g transform="translate(50 50) scale(${k} 1)"><path d="M16 0L45-19Q39-9 46-2Q39 7 45 20Z" fill="${wing}"/><path d="M22-3L40-11M23 0L41 0M22 3L40 11" stroke="${body}" stroke-width="1.6" stroke-linecap="round"/></g>`).join('')}<circle cx="50" cy="50" r="23" fill="${body}"/>${[[42, 41], [57, 39], [50, 51], [38, 56], [62, 55], [49, 64]].map(([x, y]) => tinyHeart(x, y, 0.85, dot)).join('')}`, 'sway'];
/** 소품: [높이(너비 100 기준), 그림, 움직임] */
const TREATS = {
  hat: [100, `<path d="M50 12L15 82Q50 101 85 82Z" fill="#ff7a2c"/><g fill="none" stroke="#ffc928" stroke-width="7"><path d="M40.500 31Q50 36 59.500 31"/><path d="M32 48Q50 57 68 48"/><path d="M23.500 65Q50 78 76.500 65"/></g>${petals(8, 7, '#a06ae0', 2.8, 6, 50, 12)}<circle cx="50" cy="12" r="3" fill="#ffd95a"/>`, 'sway'],
  yellow: inflated('#fcd91f'), lime: inflated('#b9c832'), sky: inflated('#62b6e8'), coral: inflated('#ff7460'),
  candy: sweet('#f04e92', '#ffb524', '#ffd95a'), plum: sweet('#a32a54', '#f04e92', '#ff9ec4'), mint: sweet('#2fa79b', '#ffd23e', '#d8f4d8'),
  flower: [100, `${petals(8, 28, '#ff762b')}${petals(8, 25, '#ff944d', 4, 12)}<circle cx="50" cy="50" r="13" fill="#ffc928"/>`, 'spin'],
  violet: [100, `${petals(6, 26, '#c07bea', 15, 22)}${petals(6, 20, '#dca6f7', 5, 12)}<circle cx="50" cy="50" r="11" fill="#ffb524"/>`, 'spin'],
  tulip: [120, `<path d="M50 50Q52 86 48 118" fill="none" stroke="#2fa653" stroke-width="5" stroke-linecap="round"/><path d="M49 112Q20 106 14 70Q44 76 49 112Z" fill="#37b65f"/><path d="M50 108Q78 100 86 66Q56 72 50 108Z" fill="#2a9a4b"/><path d="M27 8Q34 18 40 23Q46 14 50 4Q54 14 60 23Q66 18 73 8Q82 50 50 56Q18 50 27 8Z" fill="#f4483f"/><path d="M50 4Q60 28 50 56Q82 50 73 8Q66 18 60 23Q54 14 50 4Z" fill="#d9342f" fill-opacity=".55"/>`, 'sway'],
  berry: [100, `<path d="M50 97C18 82 8 44 24 30Q50 18 76 30C92 44 82 82 50 97Z" fill="#f0433d"/><path d="M76 30C92 44 82 82 50 97C70 78 78 54 76 30Z" fill="#c92f35" fill-opacity=".5"/>${[[34, 44], [50, 40], [66, 45], [28, 58], [43, 56], [58, 57], [72, 60], [37, 71], [52, 72], [64, 74], [49, 86]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="3" fill="#ffdc6b"/>`).join('')}<path d="M50 32L25 27L38 20L30 7L46 15L51 2L58 15L73 8L65 20L78 28Z" fill="#37a853"/>`, 'sway'],
  heart: [100, '<path d="M50 90C8 60 4 34 20 19C35 8 48 18 50 31C52 18 67 8 82 20C96 35 91 61 50 90Z" fill="#f4443f"/><path d="M50 78C20 56 17 38 27 29C37 22 47 30 50 42C53 30 65 22 74 30C83 40 79 57 50 78Z" fill="none" stroke="#ff9b8e" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 5"/>', 'sway'],
  juice: [120, `<path d="M60 74L76 8L90 4" fill="none" stroke="#ff6f9f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 34L31 112Q50 119 69 112L78 34Z" fill="#fff" fill-opacity=".6"/><path d="M24 52Q50 60 76 52L69 110Q50 116 31 110Z" fill="#ffc21f"/><path d="M62 57Q70 56 76 52L69 110Q63 113 56 114Z" fill="#ff9d1f" fill-opacity=".6"/><rect x="36" y="64" width="13" height="13" rx="3" fill="#fff" fill-opacity=".5" transform="rotate(14 42 70)"/><rect x="47" y="84" width="12" height="12" rx="3" fill="#fff" fill-opacity=".42" transform="rotate(-18 53 90)"/><path d="M22 34L31 112Q50 119 69 112L78 34" fill="none" stroke="#2fa79b" stroke-width="3.2" stroke-linejoin="round"/><ellipse cx="50" cy="34" rx="28" ry="5.500" fill="none" stroke="#2fa79b" stroke-width="3.2"/>${slice(22, 30, 17, '#ff8a2b', '#ffa945')}`, 'sway'],
  cake: [120, `<rect x="46.500" y="12" width="7" height="24" rx="2" fill="#62b6e8"/><path d="M50 0Q57 7 50 13Q43 7 50 0Z" fill="#ffb524"/><path d="M22 72L31 116Q50 121 69 116L78 72Z" fill="#6a4fd6"/><path d="M33 76L38 116M50 76V118M67 76L62 116" stroke="#fff" stroke-opacity=".5" stroke-width="4"/><path d="M15 76C8 62 18 53 27 54C24 40 36 34 42 37C46 28 58 28 61 37C70 35 78 44 74 54C86 54 92 66 84 76Q50 88 15 76Z" fill="#ff8fb4"/><path d="M27 54Q48 66 70 52M42 37Q52 45 61 37" fill="none" stroke="#f7689a" stroke-width="3" stroke-linecap="round"/>${[[30, 66, '#ffd95a', 20], [44, 70, '#62b6e8', -30], [58, 66, '#fff', 40], [73, 65, '#ffd95a', -20], [40, 48, '#fff', 60], [60, 46, '#62b6e8', 10]].map(([x, y, c, a]) => `<rect x="${x - 3.5}" y="${y - 1.2}" width="7" height="2.600" rx="1.300" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')}`, 'sway'],
  gift: [100, `<path d="M50 30C36 4 14 8 20 22C23 30 38 31 50 31C62 31 77 30 80 22C86 8 64 4 50 30Z" fill="none" stroke="#ffc928" stroke-width="7" stroke-linejoin="round"/><path d="M17 46H83V90Q83 95 78 95H22Q17 95 17 90Z" fill="#62b6e8"/><path d="M60 46H83V90Q83 95 78 95H60Z" fill="#3c93cc" fill-opacity=".45"/><rect x="11" y="31" width="78" height="17" rx="4" fill="#3c93cc"/><path d="M43 31H57V95H43Z" fill="#ffc928"/>${[[29, 60], [72, 62], [30, 80], [71, 81]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff" fill-opacity=".75"/>`).join('')}`, 'sway'],
  spark: [100, '<path d="M50 3Q55 43 97 50Q55 57 50 97Q45 57 3 50Q45 43 50 3Z" fill="#ffd21f"/><path d="M97 50Q55 57 50 97Q50 70 50 50Z" fill="#ff9d1f" fill-opacity=".6"/>', 'sway'],
};
function treat(name, cx, cy, size, turn = 0) {
  const [tall, inner, move] = TREATS[name], h = size * tall / 100;
  return art(`float ${move}`, cx - size / 2, cy - h / 2, size, h, `<g transform="scale(${n1(size) / 100})">${inner}</g>`, turn);
}
/** 종이에 튄 흰 얼룩 */
function flecks(w, h, n, seed, o) {
  const r = dice(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = 1.2 + r() ** 4 * 8, k = s * (0.5 + r() * 0.8);
    d += `M${n1(x - s)} ${n1(y)}Q${n1(x - s * 0.4)} ${n1(y - k)} ${n1(x + s * 0.6)} ${n1(y - k * 0.7)}Q${n1(x + s * 1.2)} ${n1(y + k * 0.3)} ${n1(x)} ${n1(y + k)}Z`;
  }
  return `<path d="${d}" fill="#fff" fill-opacity="${o}"/>`;
}
const WAVE = 'M76 70C110 60 158 80 194 70C232 22 300 12 360 24C420 36 460 44 504 58C560 40 640 20 716 6C768-3 790 40 816 58C850 62 890 58 920 68C960 82 944 180 930 308C948 360 970 402 958 450C944 500 880 492 826 504C790 546 740 562 680 550C620 540 560 520 504 506C450 520 380 546 290 534C240 526 210 510 175 488C140 484 90 496 58 480C8 452 42 398 82 286C68 230 44 170 50 118C52 90 60 74 76 70Z';
/** 화면을 거의 채우는 물결 모양 색지 */
const wavy = (seed) => {
  const id = `wavy${clipNo++}`;
  return art('float blob', 0, 0, W, H, `<clipPath id="${id}"><path d="${WAVE}" transform="scale(${W / 1000} ${H / 562.5})"/></clipPath><g clip-path="url(#${id})"><rect width="${W}" height="${H}" fill="var(--pop)"/>${flecks(W, H, 420, seed + 31, 0.42)}</g>`);
};
const paper = (seed, dark) => art('bg paper', -120, -120, W + 240, H + 240, flecks(W + 240, H + 240, 520, seed + 7, dark ? 0.5 : 0.75));
/** 화면 위쪽 구석에 비스듬히 걸린 제비꼬리 깃발. left 이면 왼쪽 구석 */
function pennants(left) {
  const w = 600, h = 330, at = (t) => [w * t, 4 + 150 * t * t];
  const kinds = [['#ff86ab', 'M-60 28l15-13 15 13 15-13 15 13 15-13 15 13 15-13 15 13M-60 62l15-13 15 13 15-13 15 13 15-13 15 13 15-13 15 13M-60 96l15-13 15 13 15-13 15 13 15-13 15 13 15-13 15 13', '#fff'], ['#fcd91f', 'M-60 34L60 8M-60 60L60 34M-60 86L60 60M-60 112L60 86M-60 138L60 112', '#5cb3b0'], ['#74bfe8', 'M-60 24q10 13 20 0t20 0 20 0 20 0 20 0 20 0M-60 56q10 13 20 0t20 0 20 0 20 0 20 0 20 0M-60 88q10 13 20 0t20 0 20 0 20 0 20 0 20 0', '#fff'], ['#ff7a4a', 'M-60 30H60M-60 58H60M-60 86H60', '#ffd95a']];
  let out = '';
  [0.13, 0.38, 0.63, 0.88].forEach((t, i) => {
    const [x, y] = at(t), id = `flag${clipNo++}`, [color, lines, ink] = kinds[i], turn = Math.atan2(300 * t, w) * 57.3;
    out += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})"><clipPath id="${id}"><path d="M-50 0H50L55 142L4 104L-46 142Z"/></clipPath><g clip-path="url(#${id})"><rect x="-60" y="-2" width="120" height="150" fill="${color}"/><path d="${lines}" fill="none" stroke="${ink}" stroke-width="3.4"/></g></g>`;
  });
  const line = Array.from({ length: 13 }, (_, i) => at(i / 12).map(n1).join(' ')).join('L');
  return art('hang', left ? -24 : W - w + 24, -14, w, h, `<g${left ? ` transform="translate(${w} 0) scale(-1 1)"` : ''}>${out}<path d="M${line}" fill="none" stroke="#fffaf0" stroke-width="4.500"/></g>`);
}
/** 사진 테의 줄무늬 색 */
const HOOPS = [['#58b0e3', '#e0eca4'], ['#ff8f45', '#c945c9'], ['#f0483e', '#ffc83a'], ['#2fa79b', '#ffd6e2']];
/** 화면마다 다른 소품: [글 쪽 위, 사진 바깥 위, 글 쪽 아래, 사진 바깥 아래] */
const SETS = [['flags', 'hat', 'juice', 'heart'], ['yellow', 'flower', 'cake', 'candy'], ['violet', 'hat', 'gift', 'berry'], ['flags', 'flower', 'tulip', 'mint'], ['coral', 'hat', 'berry', 'plum'], ['sky', 'violet', 'cake', 'heart']];

LAYOUTS.party = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 0, dark = n % 3 === 2, m = 28;
  if (dark) root.classList.add('night');
  const a = arrange(s, ratio, { pad: 106, gap: 64, side: W < 1600 ? 400 : 490, foot: 190, bare: 150, edge: [m, m, m, m], flip, under: ratio > 2.1 || (ratio >= 1.55 && W < 1600) });
  const { x, y, w, h } = a.frame, t = a.text, out = flip ? 1 : -1; // out: 사진에서 화면 바깥쪽
  const [top, corner, big, small] = SETS[n % SETS.length], [c1, c2] = HOOPS[n % HOOPS.length];
  root.append(paper(n, dark), wavy(n));
  const far = flip ? W : 0, near = W - far, tx = t.x + t.w / 2, cx = flip ? x + w - 96 : x + 96;
  // 소품은 모두 사진보다 먼저 놓아 사진을 가리지 않는다
  root.append(corner === 'hat' ? treat('hat', cx, y - 34, 168, out * 14) : treat(corner, flip ? x + w - 6 : x + 6, y + 4, 176));
  if (a.under) {
    root.append(treat(small, far + out * -64, H - 96, 150, out * 12), treat(big, near + out * 74, H - 130, 160, out * -8), treat('spark', near + out * 96, 130, 92, 8));
    if (top === 'flags') root.append(pennants(flip)); else root.append(treat(top, near + out * 110, 330, 140, out * 6));
  } else {
    if (top === 'flags') root.append(pennants(flip)); else root.append(treat(top, near + out * (top === 'violet' ? 190 : 150), top === 'violet' ? 130 : 168, top === 'violet' ? 200 : 168, out * 6));
    root.append(treat(small, far + out * -54, H - 116, 158, out * 12), treat(big, near + out * 170, H - 122, 206, out * -7),
      treat('spark', tx + out * t.w * 0.26, H - 128, 64, -6));
    if (top !== 'flags') root.append(treat('spark', tx + out * t.w * 0.3, 150, 84, 8));
  }
  const hoop = mounted('hoop', pic, a);
  hoop.style.setProperty('--c1', c1);
  hoop.style.setProperty('--c2', c2);
  const box = a.under ? { x: t.x + 60, y: t.y, w: t.w - 120, h: t.h } : { x: t.x + (flip ? 46 : 0), y: 312, w: t.w - 46, h: H - 312 - 240 };
  root.append(hoop, put(textBlock(s, a.under ? 92 : 128, { row: a.under, center: true }), box));
};
PAGES.party = (root, s) => {
  root.classList.add('night');
  root.append(paper(s.order, true), wavy(s.order), ...[['flower', 0.64, 0.075, 200], ['plum', 0.36, 0.05, 178, -8], ['heart', 0.115, 0.15, 158, -14], ['yellow', 0.925, 0.27, 190, 5],
    ['cake', 0.075, 0.79, 224, -6], ['lime', 0.27, 0.955, 150], ['candy', 0.51, 0.945, 196, 8], ['berry', 0.72, 0.945, 140, 14], ['juice', 0.91, 0.83, 236, 9]].map(([name, x, y, size, turn]) => treat(name, W * x, H * y, size, turn)));
};
