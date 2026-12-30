'use strict';
// 레트로 팝2: 흰 모눈 위에 분홍 풍선 글씨와 비스듬한 띠, 여러 색 테를 겹친 사이키델릭 액자. 미러볼이 매달려 흔들린다.
// 먹선과 얼굴은 styles-retro.js 의 것을 함께 쓴다

const PROM = { blue: '#1c95f3', royal: '#5b7cf0', yellow: '#f7c21e', pink: '#fd86cf', pale: '#fde3ee', red: '#ff5a2a', ink: '#151515' };
/** 미러볼: 둥근 면을 따라 조각을 붙인다 */
const promTiles = (() => {
  const rows = 6, cols = 7, colors = [PROM.pink, '#fff3d2', PROM.yellow], at = (i, j) => {
    const lat = Math.PI * (i / rows - 0.5), lon = Math.PI * (j / cols - 0.5);
    return `${n1(50 + 36 * Math.sin(lon) * Math.cos(lat))} ${n1(58 + 36 * Math.sin(lat))}`;
  };
  let out = '';
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) out += `<path d="M${at(i, j)}L${at(i, j + 1)}L${at(i + 1, j + 1)}L${at(i + 1, j)}Z" fill="${colors[(i * 2 + j) % 3]}" stroke="${PROM.ink}" stroke-width=".9" stroke-linejoin="round"/>`;
  return out;
})();
const promSpark = (x, y, r) => `<path d="${jotStar(x, y, r)}" fill="${PROM.yellow}" ${INKED}/>`;
const promHeart = (k, fill) => `<path transform="translate(50 50) scale(${k})" d="M0 42C-40 14-50-10-40-28C-29-45-8-40 0-22C8-40 29-45 40-28C50-10 40 14 0 42Z" fill="${fill}" stroke="${PROM.ink}" stroke-width="${n1(1.7 / k)}" stroke-linejoin="round"/>`;
/** 소품: [그림, 움직임]. 너비와 높이는 모두 100 */
const PROMS = {
  disco: [`<path d="M50 0V22" ${INKED} stroke-width="2.400"/><path d="M44 17H56V24H44Z" fill="${PROM.pale}" ${INKED}/><circle cx="50" cy="58" r="36" fill="${PROM.pink}"/>${promTiles}<circle cx="50" cy="58" r="36" fill="none" ${INKED}/><path d="M27 50Q29 38 38 33" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/>`, 'dangle'],
  face: [`${popPetals(8, 30, 13, 18.5, PROM.pink)}<circle cx="50" cy="50" r="24" fill="${PROM.yellow}" ${INKED}/>${popFace(50, 47, 0.9, 'smile', { look: -1, lash: true, cheek: '#ff8f5a' })}`, 'rubber'],
  petals: [`${popPetals(8, 27, 13.5, 21, PROM.pale)}${popPetals(8, 20, 4, 10, PROM.pink)}<circle cx="50" cy="50" r="12" fill="${PROM.yellow}" ${INKED}/>`, 'spin'],
  love: [`${promHeart(1, PROM.blue)}${promHeart(0.8, PROM.yellow)}${promHeart(0.62, PROM.pink)}${popFace(50, 45, 0.78, 'smile', { look: 1 })}`, 'rubber'],
  thumb: [`<path d="M12 50H28V92H12Z" fill="${PROM.pink}" ${INKED}/><path d="M28 54C38 48 44 34 44 18C44 6 60 6 61 20C62 30 59 37 57 43H80C90 43 91 55 83 57C92 58 91 70 82 71C89 73 87 84 78 84C82 88 79 95 72 95H46C38 95 34 91 28 90Z" fill="${PROM.yellow}" ${INKED}/><path d="M66 57H83M65 71H82M64 84H78" fill="none" ${INKED}/><path d="M50 15Q53 11 56 16" fill="none" ${INKED}/>`, 'rubber'],
  berry: [`<path d="M50 96C24 90 6 58 12 38C20 22 42 24 50 30C58 24 80 22 88 38C94 58 76 90 50 96Z" fill="${PROM.pink}" ${INKED}/><g fill="#fff0b8">${[[22, 48], [78, 48], [28, 70], [72, 70], [40, 84], [60, 84], [50, 38]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.600" ry="2.800"/>`).join('')}</g><path d="M50 32L34 38L36 28L18 26L34 18L30 8L46 16L50 4L54 16L70 8L66 18L82 26L64 28L66 38Z" fill="#23a566" ${INKED}/>${popFace(50, 60, 1.02, 'grin', { look: 1, lash: true })}`, 'rubber'],
  bow: [[[48, PROM.pink], [38, PROM.yellow], [28, PROM.red], [18, PROM.blue], [8, '#fff']].map(([r, c]) => `<path d="M${50 - r} 76V62A${r} ${r} 0 0 1 ${50 + r} 62V76Z" fill="${c}" ${INKED}/>`).join(''), 'rubber'],
  comet: [`<path d="M98 4C74 8 56 22 44 42L60 58C70 42 82 30 98 26Z" fill="${PROM.blue}" ${INKED}/><path d="M98 11C78 16 62 28 50 46L56 53C66 38 80 25 98 19Z" fill="${PROM.pink}" ${INKED}/><path d="M36 34L43 52L62 50L51 65L60 82L42 76L28 90L27 71L9 63L27 55Z" fill="${PROM.yellow}" ${INKED}/>`, 'sway'],
  smile: [`<path d="M5 34Q24 26 34 32Q50 40 66 32Q76 26 95 34Q88 80 50 82Q12 80 5 34Z" fill="${PROM.yellow}" ${INKED}/><path d="M16 40Q50 52 84 40Q76 70 50 71Q24 70 16 40Z" fill="${PROM.ink}"/><path d="M19 42Q50 53 81 42L78 50Q50 59 22 50Z" fill="#fff"/><path d="M32 66Q50 50 68 66Q50 74 32 66Z" fill="${PROM.pink}"/>`, 'rubber'],
  bolt: [`<path d="M58 4L20 54L44 52L32 96L80 38L54 42L72 8Z" fill="${PROM.yellow}" ${INKED}/><path d="M58 4L20 54L30 53L64 8Z" fill="${PROM.pink}" ${INKED}/>`, 'sway'],
  sparks: [`${promSpark(38, 40, 32)}${promSpark(78, 20, 17)}${promSpark(74, 76, 20)}`, 'twinkle'],
  wiggle: [`<path d="M8 62Q20 34 33 50T58 50T92 34" fill="none" stroke="${PROM.ink}" stroke-width="13" stroke-linecap="round"/><path d="M8 62Q20 34 33 50T58 50T92 34" fill="none" stroke="${PROM.royal}" stroke-width="9.600" stroke-linecap="round"/>`, 'sway'],
};
const promo = (name, cx, cy, size, turn = 0) => art(`float ${PROMS[name][1]}`, cx - size / 2, cy - size / 2, size, size, `<g transform="scale(${n1(size) / 100})">${PROMS[name][0]}</g>`, turn);

/** 액자 테 한 겹. e 는 바깥에서 들어온 거리 */
const HOOPED = {
  // 네 귀가 뾰족하게 당겨진 테
  pinch: (w, h, e) => { const d = 44, a = n1(w / 2), b = n1(h / 2), r = n1(w - e), t = n1(h - e); return `M${e} ${e}Q${a} ${e + d} ${r} ${e}Q${n1(w - e - d)} ${b} ${r} ${t}Q${a} ${n1(h - e - d)} ${e} ${t}Q${e + d} ${b} ${e} ${e}Z`; },
  // 귀퉁이를 둥글게 파낸 표 모양 테
  ticket: (w, h, e) => { const r = 34, x = n1(w - e), y = n1(h - e); return `M${e + r} ${e}H${n1(w - e - r)}A${r} ${r} 0 0 0 ${x} ${e + r}V${n1(h - e - r)}A${r} ${r} 0 0 0 ${n1(w - e - r)} ${y}H${e + r}A${r} ${r} 0 0 0 ${e} ${n1(h - e - r)}V${e + r}A${r} ${r} 0 0 0 ${e + r} ${e}Z`; },
  // 물결치는 테
  wave: (w, h, e) => {
    const i = e + 9, sw = w - i * 2, sh = h - i * 2, nx = Math.round(sw / 150), ny = Math.round(sh / 150), pts = [];
    const side = (len, n, f) => { const steps = n * 12; for (let k = 0; k < steps; k++) pts.push(f(len * k / steps, 9 * Math.sin(Math.PI * 2 * n * k / steps))); };
    side(sw, nx, (u, v) => [i + u, i + v]); side(sh, ny, (u, v) => [w - i - v, i + u]); side(sw, nx, (u, v) => [w - i - u, h - i - v]); side(sh, ny, (u, v) => [i + v, h - i - u]);
    return `M${pts.map((p) => p.map(n1).join(' ')).join('L')}Z`;
  },
};
const HOOP_COLORS = { pinch: [PROM.blue, PROM.yellow, PROM.pink, PROM.ink], ticket: [PROM.ink, PROM.pink, PROM.yellow, PROM.blue], wave: [PROM.pink, PROM.yellow, PROM.blue, PROM.ink] };
const HOOP_KINDS = ['pinch', 'party', 'wave', 'ticket'];
function promFrame(kind, w, h, seed) {
  const line = `stroke="${PROM.ink}" stroke-width="4" stroke-linejoin="round"`;
  let out = '';
  if (kind === 'party') { // 무늬를 뿌린 옅은 분홍 인화지
    const r = dice(seed + 5), id = `prom${clipNo++}`, colors = [PROM.blue, PROM.yellow, PROM.pink, PROM.red], n = Math.round((w + h) / 130);
    const spots = [...Array.from({ length: n }, (_, i) => [w * (i + 0.5) / n, i % 2 ? 26 : h - 28]), ...Array.from({ length: Math.round(n / 2) }, (_, i) => [i % 2 ? 28 : w - 28, h * (i + 1) / (Math.round(n / 2) + 1)])];
    out = `<clipPath id="${id}"><rect x="4" y="4" width="${n1(w - 8)}" height="${n1(h - 8)}"/></clipPath><rect x="3" y="3" width="${n1(w - 6)}" height="${n1(h - 6)}" fill="${PROM.pale}" ${line}/><g clip-path="url(#${id})">${spots.map(([x, y], i) => {
      const c = colors[i % 4], g = `translate(${n1(x)} ${n1(y)}) rotate(${n1(r() * 360)})`, thin = `stroke="${PROM.ink}" stroke-width="3" stroke-linejoin="round"`;
      return `<g transform="${g}">${[`<path d="M-15 11L0-15L15 11Z" fill="${c}" ${thin}/>`, `<circle r="12" fill="${c}" ${thin}/>`, `<path d="M-24 12A24 24 0 0 1 24 12H13A13 13 0 0 0-13 12Z" fill="${c}" ${thin}/>`, `<path d="M-20-5H20V5H-20Z" fill="${c}" ${thin}/>`][Math.floor(r() * 4)]}</g>`;
    }).join('')}</g><rect x="54" y="54" width="${n1(w - 108)}" height="${n1(h - 108)}" fill="${PROM.ink}"/>`;
  } else HOOP_COLORS[kind].forEach((c, i) => { out += `<path d="${HOOPED[kind](w, h, [4, 17, 29, 39][i])}" fill="${c}" ${line}/>`; });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(w)}" height="${n1(h)}" viewBox="0 0 ${n1(w)} ${n1(h)}">${out}</svg>`;
}

/** 화면마다 다른 소품: [글 아래 큰 것, 액자 뒤에서 내다보는 것, 글 위] */
const PROM_SETS = [['love', 'face', 'sparks'], ['berry', 'petals', 'disco'], ['thumb', 'comet', 'wiggle'], ['face', 'love', 'disco'], ['bow', 'petals', 'sparks'], ['smile', 'face', 'bolt'], ['petals', 'berry', 'disco']];

LAYOUTS.retropop2 = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 0, o = flip ? 1 : -1, m = 60, [big, peek, high] = PROM_SETS[n % PROM_SETS.length]; // o: 사진에서 화면 바깥쪽
  const a = arrange(s, ratio, { pad: 62, gap: 64, side: narrow ? 410 : 500, foot: 200, bare: 160, edge: [m, m, m, m], flip, under: ratio > 2.1 || (ratio >= 1.55 && narrow) });
  const { x, y, w, h } = a.frame, t = a.text, far = flip ? x + w : x, near = flip ? 0 : W;
  root.append(el('bg pattern'));
  const frame = mounted('groovy', pic, a);
  frame.insertAdjacentHTML('afterbegin', promFrame(HOOP_KINDS[n % 4], w, h, n));
  if (a.under) root.append(promo('wiggle', near + o * 60, 300, 230, 20), promo(peek, far - o * 30, y + 40, 250, o * 12), promo(big, near + o * 160, H - 130, 230, -o * 6), frame,
    place(textBlock(s, 96, { row: true, center: true }), flip ? 300 : 70, t.y, W - 370, t.h));
  else {
    const size = Math.min(320, t.w * 0.6), cx = t.x + t.w / 2, hung = high === 'disco';
    root.append(promo('wiggle', near - o * 30, H * 0.68, 230, -24), promo(peek, far - o * 20, y + 40, 270, o * 12), promo(high, cx - o * t.w * (hung ? 0.2 : 0.22), hung ? 105 : 150, hung ? 210 : 170, hung ? 0 : -o * 6),
      promo(big, cx + o * t.w * 0.06, H - 62 - size / 2, size, -o * 5), frame, place(textBlock(s, 132, { center: true }), t.x, 240, t.w, H - 240 - 62 - size - 24));
  }
};
PAGES.retropop2 = (root, s) => {
  const u = W / 1920;
  root.append(el('bg pattern'), promo('wiggle', 90 * u, 560, 340 * u, -8), promo('wiggle', W * 0.72, H - 90, 300 * u, 14), promo('disco', 290 * u, 215 * u, 430 * u), promo('sparks', W * 0.735, 170, 210 * u, 4),
    promo('thumb', W - 210 * u, 260, 380 * u, 10), promo('petals', 230 * u, H - 210, 360 * u, -8), promo('face', W - 220 * u, H - 230, 420 * u, 8), promo('love', W * 0.3, H - 110, 190 * u, -10),
    place(textBlock(s, 250, { center: true }), W * 0.17, 210, W * 0.66, 650));
  return true;
};
CENTERED.add('retropop2');
