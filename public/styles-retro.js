'use strict';
// 레트로 팝: 점무늬 바탕에 굵은 먹선, 옛 만화영화처럼 눈이 큰 친구들. 사진 뒤에는 색종이가 몇 장 겹쳐 있다

const INKED = 'stroke="#191716" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"';
/** 한 조각 베어 낸 동그란 눈. look 은 눈동자가 쏠리는 쪽 */
function pieEye(x, y, r, look, lash) {
  const px = x + look * r * 0.24, py = y + r * 0.16, a = r * 0.6, b = r * 0.74;
  const lashes = lash ? [-0.9, -0.45, 0].map((k) => { const t = -Math.PI / 2 + (k + 0.45) * 0.9 + lash * 0.55; return `M${n1(x + Math.cos(t) * r * 0.86)} ${n1(y + Math.sin(t) * r)}L${n1(x + Math.cos(t) * r * 1.3)} ${n1(y + Math.sin(t) * r * 1.42)}`; }).join('') : '';
  return `<path d="${lashes || 'M0 0'}" fill="none" ${INKED}/><ellipse cx="${x}" cy="${y}" rx="${n1(r * 0.86)}" ry="${r}" fill="#fff" ${INKED}/><ellipse cx="${n1(px)}" cy="${n1(py)}" rx="${n1(a)}" ry="${n1(b)}" fill="#191716"/><path d="M${n1(px)} ${n1(py)}L${n1(px + a * 1.1)} ${n1(py - b * 0.95)}L${n1(px + a * 1.25)} ${n1(py - b * 0.1)}Z" fill="#fff"/>`;
}
const MOUTHS = {
  smile: `<path d="M-10 9Q0 20 10 9" fill="none" ${INKED}/><path d="M-12 10l3-2M12 10l-3-2" fill="none" ${INKED}/>`,
  grin: `<path d="M-13 9Q0 13 13 9Q13 20 0 20Q-13 20-13 9Z" fill="#fff" ${INKED}/><path d="M-5 11V19.500M5 11V19.500" ${INKED} stroke-width="1.2"/>`,
  tongue: `<path d="M-5 14Q-5 24 0 24Q5 24 5 14Z" fill="#f2646b" ${INKED}/><path d="M-11 9Q0 19 11 9" fill="none" ${INKED}/>`,
};
function popFace(x, y, k, mouth, { look = 1, lash = false, cheek = '' } = {}) {
  return `<g transform="translate(${x} ${y}) scale(${k})">${cheek ? `<circle cx="-19" cy="10" r="4.500" fill="${cheek}"/><circle cx="19" cy="10" r="4.500" fill="${cheek}"/>` : ''}${MOUTHS[mouth]}${pieEye(-8.5, -5, 9, look, lash ? -1 : 0)}${pieEye(8.5, -5, 9, look, lash ? 1 : 0)}<ellipse cx="0" cy="6" rx="3.600" ry="2.400" fill="#efc31a" ${INKED} stroke-width="1.3"/></g>`;
}
const popPetals = (n, d, rx, ry, color) => Array.from({ length: n }, (_, i) => `<ellipse cx="50" cy="${50 - d}" rx="${rx}" ry="${ry}" fill="${color}" ${INKED} transform="rotate(${n1(360 / n * i)} 50 50)"/>`).join('');
const sunRays = Array.from({ length: 24 }, (_, i) => { const t = Math.PI * i / 12, r = i % 2 ? 33 : 48; return `${n1(50 + Math.sin(t) * r)} ${n1(50 - Math.cos(t) * r)}`; }).join('L');
const PUFFY = 'M12 84C0 82 0 66 12 64C10 48 28 40 38 48C44 30 72 30 78 50C92 46 102 60 95 70C102 80 94 86 86 84Z';
const popLeaf = (x, y, turn, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><path d="M0 0C4-14 18-18 30-12C26 0 14 6 0 0Z" fill="#3f9a63" ${INKED}/><path d="M2 0Q14-3 24-10" fill="none" ${INKED} stroke-width="1.200"/></g>`;

/** 친구들. 너비와 높이는 모두 100 */
const POPS = {
  sun: `<path d="M${sunRays}Z" fill="#f2c91d" ${INKED}/><circle cx="50" cy="50" r="28" fill="#f7d63e" ${INKED}/>${popFace(50, 48, 1.02, 'grin', { look: -1, lash: true })}`,
  rose: `${popPetals(9, 31, 10.5, 17, '#ef9a9f')}<circle cx="50" cy="50" r="25" fill="#f2c91d" ${INKED}/>${popFace(50, 47, 0.94, 'tongue', { look: 1 })}`,
  daisy: `${popPetals(8, 30, 12.5, 18, '#fffaf0')}<circle cx="50" cy="50" r="23" fill="#f2c91d" ${INKED}/>${popFace(50, 48, 0.86, 'smile', { look: -1, cheek: '#ee7a4b' })}`,
  lime: `${popPetals(13, 33, 7.5, 15, '#a9d25e')}<circle cx="50" cy="50" r="27" fill="#f7ac62" ${INKED}/>${popFace(50, 47, 1, 'smile', { look: 1, lash: true })}`,
  apple: `<path d="M51 24Q50 12 43 5L48 3Q55 11 56 24Z" fill="#7b4a2a" ${INKED}/><path d="M50 26C34 14 8 22 8 52C8 80 28 97 42 95Q50 92 58 95C72 97 92 80 92 52C92 22 66 14 50 26Z" fill="#e94b35" ${INKED}/><path d="M17 44Q19 32 29 29" fill="none" stroke="#ffb3a0" stroke-width="4" stroke-linecap="round"/>${popLeaf(55, 17, -4, 1.05)}${popFace(50, 54, 1.24, 'smile', { look: 1, lash: true, cheek: '#ff8f72' })}`,
  cherry: `<path d="M31 56Q36 26 62 8M71 60Q72 30 62 8" fill="none" stroke="#191716" stroke-width="5.400" stroke-linecap="round"/><path d="M31 56Q36 26 62 8M71 60Q72 30 62 8" fill="none" stroke="#4aa36a" stroke-width="2.200" stroke-linecap="round"/>${popLeaf(62, 9, 14, 1.05)}<circle cx="28" cy="70" r="22" fill="#ee5148" ${INKED}/><circle cx="73" cy="75" r="22" fill="#e23f3f" ${INKED}/>${popFace(28, 68, 0.74, 'smile', { look: 1 })}${popFace(73, 73, 0.74, 'tongue', { look: -1 })}`,
  shroom: `<path d="M36 52Q40 76 31 90Q50 99 69 90Q60 76 64 52Z" fill="#fff6e2" ${INKED}/><path d="M6 54C4 24 26 8 50 8C74 8 96 24 94 54Q50 68 6 54Z" fill="#e94b35" ${INKED}/><g fill="#fff6e2" ${INKED}><ellipse cx="24" cy="27" rx="7" ry="5.500" transform="rotate(-34 24 27)"/><ellipse cx="52" cy="17" rx="9" ry="4.500"/><ellipse cx="79" cy="31" rx="6" ry="7.500" transform="rotate(-30 79 31)"/><ellipse cx="16" cy="48" rx="4" ry="5"/></g>${popFace(50, 42, 0.92, 'smile', { look: -1, lash: true })}`,
  bow: `<path d="M8 80V54A42 42 0 0 1 92 54V80H72V54A22 22 0 0 0 28 54V80Z" fill="#e94b35" ${INKED}/><path d="M15 80V54A35 35 0 0 1 85 54V80H72V54A22 22 0 0 0 28 54V80Z" fill="#f2c91d" ${INKED}/><path d="M21.500 80V54A28.500 28.500 0 0 1 78.500 54V80H72V54A22 22 0 0 0 28 54V80Z" fill="#8cc58f" ${INKED}/><g transform="translate(17 31) scale(.66)"><path d="${PUFFY}" fill="#fffaf0" ${INKED}/></g>${popFace(50, 72, 0.78, 'smile', { look: 1, cheek: '#f58a80' })}`,
  ball: `<circle cx="50" cy="50" r="45" fill="#b5d17c" ${INKED}/>${popFace(50, 47, 1.42, 'smile', { look: 1, cheek: '#ee6a3c' })}`,
  heart: `<path d="M50 92C12 66 4 44 12 27C22 9 44 14 50 31C56 14 78 9 88 27C96 44 88 66 50 92Z" fill="#f2c91d" ${INKED}/>${popFace(50, 46, 1.14, 'tongue', { look: -1, cheek: '#f58a4b' })}`,
};
const pal = (name, cx, cy, size, turn = 0) => art('float rubber', cx - size / 2, cy - size / 2, size, size, `<g transform="scale(${n1(size) / 100})">${POPS[name]}</g>`, turn);
/** 먹선을 두 겹 두른 뭉게구름 */
const popCloud = (cx, cy, w) => art('float cloud', cx - w / 2, cy - w * 0.32, w, w * 0.64, `<g transform="scale(${n1(w) / 100}) translate(0 -26)"><path d="${PUFFY}" fill="#ece7d6" stroke="#191716" stroke-width=".9" stroke-linejoin="round" transform="translate(3 -4) scale(.95)"/><path d="${PUFFY}" fill="#ece7d6" stroke="#191716" stroke-width=".9" stroke-linejoin="round" transform="translate(0 6) scale(.95)"/></g>`);

/** 화면마다 다른 친구: [글 아래 큰 친구, 사진 뒤에서 내다보는 친구] */
const PALS = [['apple', 'rose'], ['ball', 'sun'], ['shroom', 'lime'], ['bow', 'daisy'], ['cherry', 'sun'], ['heart', 'rose'], ['daisy', 'lime']];

LAYOUTS.retropop = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 1, o = flip ? 1 : -1, [big, peek] = PALS[n % PALS.length]; // o: 사진에서 화면 바깥쪽
  const a = arrange(s, ratio, { pad: 92, gap: 70, side: W < 1600 ? 410 : 500, foot: 200, bare: 160, edge: [5, 5, 5, 5], flip: !flip, under: ratio > 2.1 || (ratio >= 1.55 && W < 1600) });
  const { x, y, w, h } = a.frame, t = a.text, far = flip ? x + w : x, near = flip ? 0 : W;
  root.append(el('bg pattern'));
  if (a.under) root.append(popCloud(near - o * -40, 210, 380), pal(peek, far, y + 40, 260, o * 12), pal(big, near + o * 170, H - 140, 240, o * -6));
  else {
    const size = Math.min(330, t.w * 0.62);
    root.append(popCloud(near + o * 30, 120, 420), pal(peek, far - o * 24, y + 6, 280, o * 14), pal(big, t.x + t.w / 2, H - 74 - size / 2, size, o * -5));
  }
  for (const [turn, dx] of [[2.6, 22], [1.4, 11]]) {
    const sheet = put(el('card-back'), { x: x - o * dx, y, w, h });
    sheet.style.transform = `rotate(${-o * turn}deg)`;
    root.append(sheet);
  }
  root.append(mounted('plate', pic, a)); // 먹선은 사진 바깥에 둘러 사진을 가리지 않는다
  if (a.under) root.append(place(textBlock(s, 96, { row: true, center: true }), flip ? 320 : 70, t.y + 6, W - 390, t.h));
  else root.append(place(textBlock(s, 124, { center: true }), t.x, Math.max(236, y + 100), t.w, H - Math.max(236, y + 100) - 74 - Math.min(330, t.w * 0.62) - 30));
};
PAGES.retropop = (root, s) => {
  const u = W / 1920, arch = 860 * u;
  const band = (r, color) => `<path d="M${n1(arch / 2 - r)} ${n1(arch / 2)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(arch / 2 + r)} ${n1(arch / 2)}Z" fill="${color}" stroke="#191716" stroke-width="5" stroke-linejoin="round"/>`;
  root.append(el('bg pattern'), popCloud(190 * u, 250, 720 * u), popCloud(W - 170 * u, H - 150, 760 * u),
    art('float still', W / 2 - arch / 2, 600 - arch / 2, arch, arch / 2 + 6, band(arch * 0.49, 'var(--pop)') + band(arch * 0.38, 'var(--pop2)') + band(arch * 0.27, 'var(--pop3)') + band(arch * 0.16, 'var(--tint)')),
    pal('sun', W - 190 * u, 190, 520 * u, 6), pal('ball', 190 * u, H - 190, 400 * u, -10),
    pal('rose', W * 0.27, H - 70, 250 * u, -8), pal('cherry', W * 0.735, H - 110, 230 * u, 6),
    place(textBlock(s, 210, { center: true }), W * 0.12, 400, W * 0.76, 480));
  return true;
};
CENTERED.add('retropop');
