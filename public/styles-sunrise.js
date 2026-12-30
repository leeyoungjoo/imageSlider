'use strict';
// 캠핑장 해돋이와 공부 해돋이, 그리고 해돋이 스타일이 함께 쓰는 해와 땅, 캐릭터. 캐릭터 그림은 friends.js 에 있다.
// 음악 해돋이, 그림 해돋이, 해돋이 우주는 styles-sunart.js 에서 그린다.
// 글자는 하늘이나 밝은 땅 위에 두고, 해와 캐릭터는 글자와 사진을 피해 놓는다

const SUNRISE = {
  suncamp: { tint: '#ffe0b8', deep: '#b7a6ee', pop: '#ffa14f', pop2: '#a4d98f', pop3: '#ff7a4d', strong: '#6a3fa0', ink: '#3b2a57' },
  sunmusic: { tint: '#f3c3c8', deep: '#cb6ce6', pop: '#ffde05', pop2: '#dc9bf0', pop3: '#ff8fa6', strong: '#3d0d91', ink: '#3d0d91' },
  sundraw: { tint: '#fff4e6', deep: '#0f9f98', pop: '#fbcf07', pop2: '#ff5f8d', pop3: '#ff5b3a', strong: '#163f6b', ink: '#163f6b' },
  sunspace: { tint: '#e3e9ed', deep: '#7fc3da', pop: '#ffb800', pop2: '#5fb878', pop3: '#ff7038', strong: '#203864', ink: '#203864' },
  sunstudy: { tint: '#fdeea0', deep: '#a98bfa', pop: '#ffc21a', pop2: '#bea7fd', pop3: '#ff7f9c', strong: '#5a2fc4', ink: '#33265c' },
};

let sunNo = 0;
/** 캐릭터 한 명. x 는 가운데, bottom 은 발끝의 높이. 팔을 벌린 너비가 wide 를 넘지 않게 줄인다 */
function friend(name, x, bottom, h, { flip = false, wide = Infinity } = {}) {
  const { box, svg } = FRIENDS[name], id = `pal${++sunNo}`;
  const w = Math.min(wide, h * box[2] / box[3]), tall = w * box[3] / box[2];
  const n = place(el('friend float'), x - w / 2, bottom - tall, w, tall);
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}"${flip ? ' style="transform:scaleX(-1)"' : ''}>${svg.replaceAll('@', id)}</svg>`;
  return n;
}
/** 화면 밖까지 이어진 땅. 위쪽 둘레만 path 로 받는다 */
const PADX = 130;
function ground(y, top, fill, extra = '', cls = '') {
  const w = W + PADX * 2, h = H - y + 130, id = `sun${++sunNo}`;
  const [a, b] = [].concat(fill);
  return art(`float ground ${cls}`, -PADX, y, w, h, `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b || a}"/></linearGradient><path d="${top(w)}V${n1(h)}H0Z" fill="url(#${id})"/>${extra}`);
}
/** 완만한 언덕 */
const hill = (rise, seed, bumps = 2.2) => (w) => {
  let d = '';
  for (let i = 0; i <= 60; i++) { const t = i / 60; d += `${i ? 'L' : 'M'}${n1(w * t)} ${n1(rise * (1 - (0.62 * (0.5 + 0.5 * Math.sin(t * Math.PI * bumps + seed)) + 0.38 * (0.5 + 0.5 * Math.sin(t * Math.PI * bumps * 1.9 + seed * 2.1)))))}`; }
  return d;
};
/** 둥근 덤불이나 뭉게구름이 이어진 둘레 */
const puffs = (r, seed) => (w) => {
  const d = dice(seed * 77 + 3);
  let x = -r * 0.4, out = `M${n1(x)} ${n1(r)}`;
  while (x < w + r * 0.4) { const k = r * (0.75 + d() * 0.75), y = r * 1.05 - (d() - 0.5) * r * 0.3; out += `A${n1(k * 0.56)} ${n1(k * 0.56)} 0 0 1 ${n1(x += k)} ${n1(y)}`; }
  return out;
};
/** 뾰족한 산줄기. 봉우리에는 아침 햇살이 닿는다 */
function peaks(y, tall, n, seed, color, light) {
  const w = W + PADX * 2, d = dice(seed * 91 + 5), step = w / n, tops = [];
  for (let i = 0; i <= n; i++) tops.push([step * i + (d() - 0.5) * step * 0.3, tall * (0.02 + d() * 0.4)]);
  let line = `M0 ${n1(tall * 0.7)}`, caps = '';
  tops.forEach(([x, t], i) => {
    line += `L${n1(x)} ${n1(t)}`;
    const next = tops[i + 1];
    if (next) line += `L${n1((x + next[0]) / 2)} ${n1(tall * (0.72 + d() * 0.16))}`;
    const s = tall * 0.2, half = step * 0.17;
    caps += `<path d="M${n1(x)} ${n1(t)}L${n1(x + half)} ${n1(t + s)}L${n1(x + half * 0.45)} ${n1(t + s * 0.8)}L${n1(x)} ${n1(t + s * 1.15)}L${n1(x - half * 0.5)} ${n1(t + s * 0.78)}L${n1(x - half)} ${n1(t + s)}Z" fill="${light}"/>`;
  });
  const h = H - y + 130;
  return art('float ground', -PADX, y, w, h, `<path d="${line}L${w} ${n1(tall * 0.7)}V${h}H0Z" fill="${color}" stroke="${color}" stroke-width="10" stroke-linejoin="round"/>${caps}`);
}
/** 떠오르는 해. 둘레의 은은한 빛까지 한 장이라 함께 떠오른다 */
function risingSun(cx, cy, r, { from = '#fff2a8', to = '#ffa04a', glow = '#fff0b0', face = false, rays = '' } = {}) {
  const R = r * 2, id = `sun${++sunNo}`;
  const beams = rays ? `<path d="${Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2, k = i % 2 ? r * 1.1 : r * 1.36; return `${i ? 'L' : 'M'}${n1(R + Math.cos(a) * k)} ${n1(R + Math.sin(a) * k)}`; }).join('')}Z" fill="${rays}" stroke="${rays}" stroke-width="${n1(r * 0.07)}" stroke-linejoin="round"/>` : '';
  const smile = face ? `<g transform="translate(${R} ${R}) scale(${r / 100})"><g fill="none" stroke="#6b2f10" stroke-width="6" stroke-linecap="round"><path d="M-38 -14q9 -13 18 0M20 -14q9 -13 18 0"/></g><path d="M-20 8h40q-3 27 -20 27t-20 -27z" fill="#a5263c"/><path d="M-11 27q11 -9 22 0q-5 8 -11 8t-11 -8z" fill="#ff8f8f"/><g fill="#ff7d5a" fill-opacity=".55"><ellipse cx="-50" cy="12" rx="13" ry="9"/><ellipse cx="50" cy="12" rx="13" ry="9"/></g></g>` : '';
  return art('float sunup', cx - R, cy - R, R * 2, R * 2, `<radialGradient id="${id}g"><stop offset=".45" stop-color="${glow}" stop-opacity=".9"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient><circle cx="${R}" cy="${R}" r="${R}" fill="url(#${id}g)"/>${beams}<circle cx="${R}" cy="${R}" r="${r}" fill="url(#${id})"/>${smile}`);
}
function cloud(x, y, w, color = '#fff', o = 0.92) {
  const h = w * 0.42;
  return art('float cloud', x - w / 2, y - h / 2, w, h, `<g fill="${color}" fill-opacity="${o}"><path d="M${n1(w * 0.14)} ${n1(h)}A${n1(w * 0.13)} ${n1(w * 0.13)} 0 0 1 ${n1(w * 0.17)} ${n1(h * 0.42)}A${n1(w * 0.16)} ${n1(w * 0.16)} 0 0 1 ${n1(w * 0.46)} ${n1(h * 0.22)}A${n1(w * 0.17)} ${n1(w * 0.17)} 0 0 1 ${n1(w * 0.79)} ${n1(h * 0.4)}A${n1(w * 0.125)} ${n1(w * 0.125)} 0 0 1 ${n1(w * 0.86)} ${n1(h)}Z"/></g>`);
}
/** 해 아래 물결에 부서지는 빛 */
function glint(cx, y, h, r) {
  const d = dice(31), rows = 7, w = r * 3;
  return art('float light', cx - w / 2, y, w, h, Array.from({ length: rows }, (_, i) => { const k = (0.95 - i * 0.09) * w * (0.55 + d() * 0.4), yy = h * (i + 0.5) / rows; return `<rect x="${n1(w / 2 - k / 2 + (d() - 0.5) * w * 0.12)}" y="${n1(yy)}" width="${n1(k)}" height="${n1(h * 0.045)}" rx="${n1(h * 0.0225)}" fill="#fff3bd" fill-opacity="${(0.95 - i * 0.07).toFixed(2)}"/>`; }).join(''));
}
const gull = (x, y, w) => art('float cloud', x - w / 2, y - w * 0.2, w, w * 0.4, `<path d="M${w * 0.06} ${w * 0.2}Q${w * 0.28} ${w * 0.02} ${w * 0.5} ${w * 0.26}Q${w * 0.72} ${w * 0.02} ${w * 0.94} ${w * 0.2}" fill="none" stroke="#fff" stroke-width="${n1(w * 0.075)}" stroke-linecap="round"/>`);
/** 줄지어 선 전나무 */
function pines(y, h, n, seed, color) {
  const w = W + PADX * 2, d = dice(seed * 61 + 7);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5 + (d() - 0.5) * 0.5) / n, k = h * (0.55 + d() * 0.45), b = k * 0.24;
    for (const [t, m] of [[0, 0.62], [0.24, 0.82], [0.5, 1]]) out += `<path d="M${n1(x)} ${n1(h - k + k * t)}L${n1(x + b * m)} ${n1(h - k + k * (t + 0.5))}H${n1(x - b * m)}Z"/>`;
  }
  return art('float ground', -PADX, y - h, w, h + 40, `<g fill="${color}" stroke="${color}" stroke-width="8" stroke-linejoin="round">${out}</g>`);
}

for (const style of Object.keys(SUNRISE)) CENTERED.add(style);

/* ---------- 캠핑장 해돋이: 캐릭터를 태운 캠핑카가 여행지의 간판 사이를 달린다 ---------- */

/** 여행지마다 다른 하늘과 간판. face 간판, tone 간판의 겹색, title·drop 제목과 그 두께, say 작은 글 */
const TRIPS = [
  { sky: '#58b1e8', ray: '#7cc7f2', face: '#1d57c4', tone: '#1746a6', title: '#ffcb2e', drop: '#ef4136', say: '#ffffff' },
  { sky: '#ff9f80', ray: '#ffb698', face: '#ffc22e', tone: '#ffd666', title: '#d92f2b', drop: '#ffffff', say: '#4a2410' },
  { sky: '#43bcc3', ray: '#6cd0d2', face: '#e53a37', tone: '#cb2a2e', title: '#ffffff', drop: '#7f1620', say: '#ffffff' },
  { sky: '#8c9bee', ray: '#a7b4f6', face: '#0c7f64', tone: '#0a6b55', title: '#ffe14a', drop: '#06443a', say: '#ffffff' },
];
const ROAD = 926;
/** 해에서 온 하늘로 퍼지는 빛살. 해 둘레는 아침빛으로 물든다 */
function burst(cx, cy, trip) {
  const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 160, n = 16, id = `sun${++sunNo}`;
  const at = (a) => `${n1(R + Math.cos(a) * R * 1.05)} ${n1(R + Math.sin(a) * R * 1.05)}`;
  const rays = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return `M${n1(R)} ${n1(R)}L${at(a)}L${at(a + Math.PI / n)}Z`; }).join('');
  return art('bg burst', cx - R, cy - R, R * 2, R * 2, `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${R}" cy="${R}" r="900"><stop offset=".1" stop-color="#fff0b0"/><stop offset=".45" stop-color="#ffe3a6" stop-opacity=".6"/><stop offset="1" stop-color="#ffe3a6" stop-opacity="0"/></radialGradient><path d="${rays}" fill="${trip.ray}"/><circle cx="${R}" cy="${R}" r="900" fill="url(#${id})"/>`);
}
/** 오려 붙인 듯 푸른 테가 비치는 구름 */
function cutCloud(x, y, w) {
  const h = w * 0.46;
  const d = 'M17 46C6 46 2 38 5 31C7 25 13 23 18 24C19 14 28 8 37 11C42 2 58 0 64 10C74 6 84 13 83 22C93 22 99 29 97 37C95 44 88 46 82 46Z';
  return art('float cloud', x - w / 2, y - h / 2, w, h, `<g transform="scale(${w / 100})" stroke-linejoin="round"><path d="${d}" transform="translate(1 1.4)" fill="#2f86cf" stroke="#2f86cf" stroke-width="3.4"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width="2.4"/><path d="M17 45C8 45 4 39 5 33C14 40 25 35 31 38C42 43 52 35 61 38C73 42 86 40 96 33C97 41 90 45 82 45Z" fill="#d6e9f9"/></g>`);
}
/** 캠핑카. 바퀴는 따로 굴러가도록 떼어 놓는다. riders 는 뒤에서부터 창가에 앉은 친구들 */
function camper(x, bottom, w, riders) {
  const k = w / 640, top = bottom - 322 * k, id = `van${++sunNo}`;
  const wins = ['M62 70H190Q198 70 198 78V166H54V78Q54 70 62 70Z', 'M226 70H350Q358 70 358 78V166H218V78Q218 70 226 70Z', 'M388 70H474Q494 70 505 90L541 166H380V78Q380 70 388 70Z'];
  const seat = [[126, 152], [288, 152], [450, 148]];
  const heads = riders.map((name, i) => {
    const { box, svg } = FRIENDS[name], wide = seat[i][1] * (name === 'rabbit' ? 0.86 : 1), tall = wide * box[3] / box[2];
    return `<g clip-path="url(#${id}w${i})"><svg x="${seat[i][0] - wide / 2}" y="${name === 'rabbit' ? 14 : 74}" width="${wide}" height="${tall}" viewBox="${box.join(' ')}">${svg.replaceAll('@', `${id}r${i}`)}</svg></g>`;
  }).join('');
  const shell = 'M30 98Q30 42 86 42H480Q524 42 546 84L584 166Q610 172 612 200V262Q612 280 594 280H48Q30 280 30 262Z';
  const cargo = '<rect x="96" y="6" width="92" height="38" rx="9" fill="#1fa79a"/><path d="M96 24H188M122 6V44M162 6V44" stroke="#0f7f78" stroke-width="5"/><rect x="198" y="14" width="120" height="30" rx="15" fill="#ff8b3d"/><path d="M228 14V44M288 14V44" stroke="#fff3d6" stroke-width="7"/><circle cx="211" cy="29" r="7" fill="none" stroke="#c95a1c" stroke-width="4"/><rect x="330" y="2" width="76" height="42" rx="8" fill="#f04e7c"/><path d="M352 2Q352-8 368-8Q384-8 384 2" fill="none" stroke="#8f2348" stroke-width="5"/><path d="M330 22H406" stroke="#ffd0dd" stroke-width="5"/>';
  const flags = Array.from({ length: 12 }, (_, i) => `<path d="M${40 + i * 44} 186h44l-22 26z" fill="${['#ffcb2e', '#ffffff', '#2f9be0'][i % 3]}"/>`).join('');
  const petalSun = (cx, cy, r) => `<g transform="translate(${cx} ${cy})">${Array.from({ length: 12 }, (_, i) => `<path d="M-${r * 0.2} -${r * 0.62}L0 -${r}L${r * 0.2} -${r * 0.62}Z" fill="#ffcb2e" transform="rotate(${i * 30})"/>`).join('')}<circle r="${r * 0.52}" fill="#ffcb2e"/><circle r="${r * 0.3}" fill="#ff8b3d"/></g>`;
  const van = art('float van', x - w / 2, top, w, 322 * k, `<g transform="scale(${k})"><defs>${wins.map((d, i) => `<clipPath id="${id}w${i}"><path d="${d}"/></clipPath>`).join('')}<clipPath id="${id}b"><path d="${shell}"/></clipPath></defs>
    <g fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round"><path d="${shell}"/>${cargo.replace(/fill="[^"]*"|stroke="[^"]*"|stroke-width="[^"]*"/g, '')}<circle cx="150" cy="280" r="42"/><circle cx="478" cy="280" r="42"/></g>
    ${cargo}<path d="M78 46H440" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round"/>
    <path d="${shell}" fill="#fff2d2"/><g clip-path="url(#${id}b)"><rect x="20" y="180" width="610" height="110" fill="#ea3f37"/><rect x="20" y="176" width="610" height="10" fill="#1d57c4"/>${flags}<rect x="20" y="256" width="610" height="8" fill="#ffcb2e"/><rect x="20" y="264" width="610" height="20" fill="#b9282c"/><path d="M86 42H480Q500 42 514 54H50Q62 42 86 42Z" fill="#1fa79a"/></g>
    ${petalSun(300, 232, 25)}${petalSun(236, 234, 15)}${petalSun(364, 234, 15)}
    ${wins.map((d) => `<path d="${d}" fill="#bfe8fb"/>`).join('')}${heads}${wins.map((d) => `<path d="${d}" fill="none" stroke="#1d57c4" stroke-width="8" stroke-linejoin="round"/>`).join('')}
    <path d="M369 62V262M530 178V262" stroke="#8f1f27" stroke-opacity=".55" stroke-width="3"/><rect x="386" y="194" width="30" height="8" rx="4" fill="#fff2d2"/>
    <path d="M548 128L566 122V96Q566 88 574 88Q582 88 582 96V124Q582 132 574 132" fill="#1fa79a"/>
    <circle cx="588" cy="212" r="17" fill="#fff"/><circle cx="588" cy="212" r="12" fill="#ffe27a"/><rect x="26" y="204" width="12" height="28" rx="5" fill="#ffb02e"/><rect x="552" y="258" width="74" height="20" rx="10" fill="#dfe7ee"/><rect x="16" y="258" width="66" height="20" rx="10" fill="#dfe7ee"/>
    <path d="M98 282a52 52 0 0 1 104 0zM426 282a52 52 0 0 1 104 0z" fill="#3b3550"/></g>`);
  const wheel = (cx) => art('float wheel', x - w / 2 + (cx - 38) * k, bottom - 76 * k, 76 * k, 76 * k, `<g transform="scale(${k}) translate(38 38)"><circle r="38" fill="#3b3550"/><circle r="24" fill="#f3f6f9"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-14" r="4.600" fill="#9aa8b8" transform="rotate(${a})"/>`).join('')}<circle r="8" fill="#ea3f37"/></g>`);
  return [van, wheel(150), wheel(478)];
}
/** 여행지 풍경: 솔숲, 눈 덮인 산, 둥근 언덕, 바닷가 */
const VIEWS = [
  () => [ground(690, hill(110, 1.4, 2.6), ['#a5e0cd', '#8bd3bb']), pines(880, 210, 19, 3, '#3fa186'), ground(842, hill(36, 3, 3), ['#b4e384', '#8fd26c'])],
  () => [peaks(560, 330, 6, 4, '#8f9fe6', '#ffffff'), ground(764, hill(80, 2.2, 3), ['#8bd3a4', '#6fc48e']), ground(846, hill(30, 0.4, 3), ['#bfe98a', '#97d770'])],
  () => [ground(650, puffs(300, 4), ['#ffb55a', '#f0913c']), ground(752, puffs(190, 9), ['#ffcf74', '#f7a748']), ground(858, hill(26, 1, 3), ['#b4e07a', '#8ecf62'])],
  (sun) => [ground(742, () => 'M0 0H4000', ['#35a9d6', '#8fe3dc']), glint(sun.x, 752, 90, sun.r), ground(842, hill(24, 1.2, 4), '#ffffff'), ground(852, hill(24, 1.2, 4), ['#fff1cf', '#ffe0a0']),
    art('float ground', 0, 780, W, 140, Array.from({ length: Math.ceil(W / 250) }, (_, i) => `<g transform="translate(${70 + i * 250} 0)"><path d="M0 44V128" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-68 52Q-54 0 0 0Q54 0 68 52Q34 38 0 52Q-34 38-68 52Z" fill="${i % 2 ? '#ffcb2e' : '#ff7a59'}"/><path d="M-26 45Q-20 6 0 0Q20 6 26 45Q12 44 0 52Q-12 44-26 45Z" fill="#fff"/></g>`).join(''))],
];
const lane = () => art('float ground', -PADX, ROAD - 34, W + PADX * 2, H - ROAD + 164, `<rect width="100%" height="34" fill="#fff3dc"/><rect y="24" width="100%" height="10" fill="#e6d3b4"/><rect y="34" width="100%" height="130" fill="#7c8ba3"/><rect y="164" width="100%" height="60" fill="#7c8ba3"/><path d="M0 142H${W + PADX * 2}" stroke="#fff" stroke-width="9" stroke-dasharray="90 62"/>`);
const post = (x, y) => `<rect x="${n1(x - 11)}" y="${n1(y)}" width="22" height="${n1(Math.max(0, ROAD - 8 - y))}" fill="#fff6e4"/><rect x="${n1(x + 3)}" y="${n1(y)}" width="8" height="${n1(Math.max(0, ROAD - 8 - y))}" fill="#dcc7a4"/>`;
const posts = (x, w, y) => art('posts', 0, 0, W, H, post(x + w * 0.2, y) + post(x + w * 0.8, y));
/** 간판. 글 크기가 정해진 뒤 그 높이에 맞춰 다시 그린다 */
function signboard(root, text, r, trip, { legs = true, pad = 46 } = {}) {
  const box = put(text, { x: r.x + 34, y: r.y + pad, w: r.w - 68, h: r.h - pad * 2 });
  const board = art('board', 0, 0, W, H, ''), id = `sun${++sunNo}`;
  root.refit = () => {
    const parts = [...box.children], from = Math.min(...parts.map((n) => n.offsetTop)), to = Math.max(...parts.map((n) => n.offsetTop + n.offsetHeight));
    const y = r.y + from, h = to - from + pad * 2, { x, w } = r;
    board.firstElementChild.innerHTML = `${legs ? post(x + w * 0.2, y + h - 20) + post(x + w * 0.8, y + h - 20) : ''}<clipPath id="${id}"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="26"/></clipPath><rect x="${n1(x - 9)}" y="${n1(y - 1)}" width="${n1(w + 18)}" height="${n1(h + 18)}" rx="34" fill="#2b3a5c" fill-opacity=".16"/><rect x="${n1(x - 9)}" y="${n1(y - 9)}" width="${n1(w + 18)}" height="${n1(h + 18)}" rx="35" fill="#fff"/><g clip-path="url(#${id})"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${trip.face}"/><ellipse cx="${n1(x + w / 2)}" cy="${n1(y + h * 1.02)}" rx="${n1(w * 0.56)}" ry="${n1(h * 0.62)}" fill="${trip.tone}"/></g><rect x="${n1(x + 11)}" y="${n1(y + 11)}" width="${n1(w - 22)}" height="${n1(h - 22)}" rx="17" fill="none" stroke="${trip.title}" stroke-width="3.500"/>`;
  };
  // 다리가 있으면 차가 그 앞으로, 낮게 선 간판이면 글을 가리지 않게 그 뒤로 지나간다
  if (legs) root.insertBefore(board, root.querySelector('.van')); else root.append(board);
  root.append(box);
}
const tripOf = (root, s) => {
  const no = (s.chapter || 0) % TRIPS.length, trip = TRIPS[no];
  for (const k of ['sky', 'title', 'drop', 'say']) root.style.setProperty(`--${k}`, trip[k]);
  return [trip, VIEWS[no]];
};
/** 뒤에서부터: 뒷자리, 가운데, 운전석. 화면마다 자리를 바꿔 앉는다 */
const CREWS = [['rabbit', 'monkey', 'tiger'], ['mouse', 'lion', 'bear'], ['raccoon', 'rabbit', 'monkey'], ['tiger', 'mouse', 'lion']];

LAYOUTS.suncamp = (root, s, pic, ratio) => {
  const [trip, view] = tripOf(root, s), e = 14, narrow = W < 1600, crew = CREWS[s.order % CREWS.length];
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) { // 넓은 사진: 글 간판과 캠핑카가 사진 아래에 나란히 선다
    const f = contain(ratio, W - 120 - e * 2, 690 - e * 2), frame = { x: (W - f.w) / 2 - e, y: 44 + (690 - f.h - e * 2) / 2, w: f.w + e * 2, h: f.h + e * 2 };
    const sun = { x: W - 170, y: 640, r: 110 }, van = narrow ? 340 : 400, r = { x: 60, y: 776, w: W - 120 - van - 90, h: 268 };
    root.append(burst(sun.x, sun.y, trip), cutCloud(90, 150, 250), cutCloud(W - 70, 250, 230), risingSun(sun.x, sun.y, sun.r, { from: '#ffe262', to: '#ffb02e', rays: '#ffcb2e' }), ...view(sun),
      posts(frame.x, frame.w, frame.y + frame.h - 20), lane(), ...camper(W - 60 - van / 2 - 50, 1046, van, crew));
    signboard(root, textBlock(s, 84, { row: true, center: true }), r, trip, { legs: false, pad: 34 });
    root.append(mounted('sheet', pic, { frame, edge: [e, e, e, e] }));
    return;
  }
  const pad = narrow ? 44 : 60, gap = narrow ? 48 : 64, side = narrow ? 390 : 510, flip = s.order % 2 === 1;
  const f = contain(ratio, W - pad * 2 - gap - side - e * 2, 812 - e * 2), fw = f.w + e * 2, fh = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - fw, 640), left = (W - fw - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: 40 + (812 - fh) * 0.45, w: fw, h: fh }, tx = flip ? left : left + fw + gap, mid = tx + tw / 2;
  const sun = { x: mid, y: 706, r: 118 };
  root.append(burst(sun.x, sun.y, trip), cutCloud(flip ? 40 : W - 40, 96, 270), cutCloud(flip ? W - 60 : 60, 130, 280), cutCloud(mid + (flip ? -1 : 1) * tw * 0.42, 660, 170),
    risingSun(sun.x, sun.y, sun.r, { from: '#ffe262', to: '#ffb02e', rays: '#ffcb2e' }), ...view(sun), posts(frame.x, frame.w, frame.y + frame.h - 20), lane(), ...camper(mid - 30, 1046, Math.min(460, tw - 60), crew));
  signboard(root, textBlock(s, 116, { center: true }), { x: tx, y: 60, w: tw, h: 560 }, trip);
  root.append(mounted('sheet', pic, { frame, edge: [e, e, e, e] }));
};
PAGES.suncamp = (root, s) => {
  const [trip, view] = tripOf(root, s), sun = { x: W * 0.8, y: 640, r: 160 }, van = Math.min(800, W * 0.5), w = Math.min(1240, W * 0.74);
  root.append(burst(sun.x, sun.y, trip), cutCloud(W * 0.07, 170, 330), cutCloud(W * 0.95, 120, 340), cutCloud(W * 0.12, 560, 240), gull(W * 0.9, 330, 90), gull(W * 0.85, 400, 60),
    risingSun(sun.x, sun.y, sun.r, { from: '#ffe262', to: '#ffb02e', rays: '#ffcb2e' }), ...view(sun), lane(), ...camper(W * 0.43, 1050, van, CREWS[0]));
  signboard(root, textBlock(s, 160, { center: true }), { x: (W - w) / 2, y: 40, w, h: 560 }, trip, { legs: false, pad: 56 });
  return true;
};

/* ---------- 공부 해돋이: 펼친 책 뒤에서 해와 친구들이 떠오른다 ---------- */

/** 지부마다 다른 방 색. wall 벽, orb 벽의 큰 동그라미, mat 사진 뒤 물결 종이, band·tail 리본, word 제목, line 테두리 */
const ROOMS = [
  { wall: '#a98bfa', orb: '#bea7fd', mat: '#fdeea0', band: '#ffc21a', tail: '#ffe768', word: '#5a2fc4', line: '#8a63ee' },
  { wall: '#ff9d8d', orb: '#ffb5a7', mat: '#fff0a8', band: '#ffcb2e', tail: '#ffea80', word: '#c22f2b', line: '#ee6a5e' },
  { wall: '#ffc659', orb: '#ffd684', mat: '#fff8d8', band: '#8257ec', tail: '#b99bff', word: '#ffffff', line: '#8a63ee' },
  { wall: '#78bffb', orb: '#9bd1fd', mat: '#fdeea0', band: '#ffc21a', tail: '#ffe768', word: '#174fae', line: '#3f8fe0' },
];
/** 벽: 천천히 떠다니는 큰 동그라미 위에 모눈 */
function studyWall(room, seed) {
  const m = 140, w = W + m * 2, h = H + m * 2, r = W * 0.44, cx = seed % 2 ? W * 0.62 : W * 0.38;
  let d = '';
  for (let x = 0; x <= w; x += 54) d += `M${x} 0V${h}`;
  for (let y = 0; y <= h; y += 54) d += `M0 ${y}H${w}`;
  return [art('bg', cx - r, 60, r * 2, r * 2, `<circle cx="${r}" cy="${r}" r="${r}" fill="${room.orb}"/>`), art('bg paper', -m, -m, w, h, `<path d="${d}" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`)];
}
/** 펼친 책 한쪽. side 는 오른쪽이 1, 왼쪽이 -1 */
function bookPage(w, h, side) {
  const c = w / 2, p = (x, y) => `${n1(c + side * x * w)} ${n1(y * h)}`;
  const lines = [0.3, 0.44, 0.58].map((y) => `<path d="M${p(0.07, y + 0.01)}C${p(0.18, y - 0.13)} ${p(0.32, y - 0.13)} ${p(0.43, y - 0.06)}" fill="none" stroke="#cdbdf6" stroke-width="${n1(h * 0.034)}" stroke-linecap="round"/>`).join('');
  return `<path d="M${p(0, 0.2)}C${p(0.13, -0.03)} ${p(0.36, 0)} ${p(0.475, 0.09)}L${p(0.475, 0.82)}C${p(0.36, 0.72)} ${p(0.13, 0.7)} ${p(0, 0.93)}Z" fill="#fffdf4"/><path d="M${p(0, 0.2)}C${p(0.015, 0.165)} ${p(0.03, 0.135)} ${p(0.045, 0.115)}L${p(0.045, 0.835)}C${p(0.03, 0.86)} ${p(0.015, 0.89)} ${p(0, 0.93)}Z" fill="#e6dbc6" fill-opacity=".6"/>${lines}`;
}
/** 펼친 책과, 그 위에서 넘어가는 낱장 */
function openBook(cx, bottom, w, color) {
  const h = w * 0.36, x = cx - w / 2, y = bottom - h;
  const shell = `M${n1(w / 2)} ${n1(h * 0.24)}C${n1(w * 0.36)} 0 ${n1(w * 0.14)} ${n1(h * 0.02)} ${n1(w * 0.02)} ${n1(h * 0.13)}V${n1(h * 0.92)}C${n1(w * 0.14)} ${n1(h * 0.82)} ${n1(w * 0.38)} ${n1(h * 0.82)} ${n1(w / 2)} ${n1(h * 0.99)}C${n1(w * 0.62)} ${n1(h * 0.82)} ${n1(w * 0.86)} ${n1(h * 0.82)} ${n1(w * 0.98)} ${n1(h * 0.92)}V${n1(h * 0.13)}C${n1(w * 0.86)} ${n1(h * 0.02)} ${n1(w * 0.64)} 0 ${n1(w / 2)} ${n1(h * 0.24)}Z`;
  return [art('float ground', x, y, w, h, `<path d="${shell}" fill="${color}" stroke="${color}" stroke-width="${n1(w * 0.016)}" stroke-linejoin="round"/>${bookPage(w, h, -1)}${bookPage(w, h, 1)}`),
    art('float ground leaf', x, y, w, h, bookPage(w, h, 1))];
}
/** 방 안의 물건: [높이(너비 100 기준), 그림, 움직임] */
const SUPPLIES = {
  book: [118, '<g transform="rotate(14 50 60)"><path d="M12 14L70 4L88 16V104L30 114L12 102Z" fill="#fff6dc"/><path d="M12 14L70 4V92L12 102Z" fill="#ffb01f"/><path d="M12 14L20 12.600V100.600L12 102Z" fill="#e8930a"/><path d="M12 102L70 92L88 104L30 114Z" fill="#e8930a"/><path d="M76 14V94M82 17V98" stroke="#e5d5ae" stroke-width="2"/><rect x="30" y="27" width="28" height="18" rx="4" fill="#fff3c4" transform="skewY(-9.500)" transform-origin="44 36"/></g>', 'sway'],
  pile: [92, '<rect x="8" y="62" width="84" height="24" rx="5" fill="#53c7a5"/><path d="M24 66H92V82H24Z" fill="#fffaf0"/><path d="M28 71H92M28 77H92" stroke="#d9d2c0" stroke-width="1.600"/><rect x="16" y="38" width="76" height="24" rx="5" fill="#ff7f9c"/><path d="M16 42H78V58H16Z" fill="#fffaf0"/><path d="M16 47H74M16 53H74" stroke="#d9d2c0" stroke-width="1.600"/><rect x="12" y="16" width="72" height="22" rx="5" fill="#5a9df0"/><path d="M26 20H84V34H26Z" fill="#fffaf0"/><path d="M30 25H84M30 30H84" stroke="#d9d2c0" stroke-width="1.600"/>', 'sway'],
  plant: [168, '<path d="M50 104Q46 66 52 30M50 92Q34 74 18 70M51 84Q68 62 84 60" fill="none" stroke="#2f9a5a" stroke-width="4.500" stroke-linecap="round"/><path d="M52 36Q32 22 44 0Q70 12 52 36Z" fill="#46bd74"/><path d="M24 72Q0 74 -4 52Q22 46 24 72Z" fill="#3aad66"/><path d="M78 62Q80 36 106 38Q106 62 78 62Z" fill="#46bd74"/><path d="M50 60Q30 58 26 40Q48 38 50 60Z" fill="#5ccc87"/><path d="M34 98H66L64 108Q80 122 76 142Q72 166 50 166Q28 166 24 142Q20 122 36 108Z" fill="#4f97e6"/><path d="M58 98H66L64 108Q80 122 76 142Q72 166 50 166Q66 150 62 130Q60 116 56 108Z" fill="#2f74c4" fill-opacity=".55"/>', 'sway'],
  lamp: [130, '<path d="M50 60V112" stroke="#2f8f86" stroke-width="7" stroke-linecap="round"/><path d="M24 122Q24 108 50 108Q76 108 76 122Z" fill="#2f9f95"/><path d="M8 62Q8 8 50 8Q92 8 92 62Z" fill="#35b3a6"/><path d="M8 62Q50 74 92 62Q50 52 8 62Z" fill="#fff2a8"/><path d="M24 48Q26 24 42 18" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>', 'sway'],
  pencil: [170, '<path d="M30 40H70V134L50 168L30 134Z" fill="#ffcf3f"/><path d="M57 40H70V134L57 156Z" fill="#f2a91c"/><path d="M30 134L40 128L50 136L60 128L70 134L50 168Z" fill="#ffe7c4"/><path d="M44 158L50 168L56 158Q50 154 44 158Z" fill="#4a3a66"/><rect x="28" y="28" width="44" height="14" rx="3" fill="#cfd8e6"/><path d="M30 28V16Q30 4 50 4Q70 4 70 16V28Z" fill="#ff7f9c"/>', 'sway'],
  moon: [100, '<path d="M62 8A44 44 0 1 0 92 66A36 36 0 0 1 62 8Z" fill="#ffd84a"/>', 'sway'],
  star: [100, '<path d="M50 6L62 36L94 38L69 58L78 90L50 72L22 90L31 58L6 38L38 36Z" fill="#ffdd57" stroke="#ffdd57" stroke-width="8" stroke-linejoin="round"/>', 'spin'],
  curl: [70, '<path d="M8 20Q22 2 32 18Q40 34 26 38Q14 36 26 24Q44 10 54 26Q62 42 48 46Q36 44 48 32Q66 18 92 40" fill="none" stroke="#ffcf3f" stroke-width="8" stroke-linecap="round"/>', 'orbit'],
  ring: [100, '<circle cx="50" cy="50" r="32" fill="none" stroke="#ff9cc0" stroke-width="16"/>', 'orbit'],
};
function supply(name, cx, cy, size, turn = 0) {
  const [tall, inner, move] = SUPPLIES[name], h = size * tall / 100;
  return art(`float ${move}`, cx - size / 2, cy - h / 2, size, h, `<g transform="scale(${n1(size) / 100})">${inner}</g>`, turn);
}
/** 네모 둘레를 따라 물결치는 종이 */
function wavyMat({ x, y, w, h }, out, color, seed) {
  const m = 60, r = 46, pts = [], d = dice(seed * 17 + 3), a = d() * 6, b = d() * 6;
  const add = (px, py, nx, ny) => { const k = pts.length * 0.42, o = out + 9 * Math.sin(k + a) + 6 * Math.sin(k * 0.53 + b); pts.push([m + px + nx * o, m + py + ny * o]); };
  const side = (x1, y1, x2, y2, nx, ny) => { const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 46)); for (let i = 0; i <= n; i++) add(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, nx, ny); };
  side(r, 0, w - r, 0, 0, -1); add(w - r * 0.3, r * 0.3, 0.7, -0.7);
  side(w, r, w, h - r, 1, 0); add(w - r * 0.3, h - r * 0.3, 0.7, 0.7);
  side(w - r, h, r, h, 0, 1); add(r * 0.3, h - r * 0.3, -0.7, 0.7);
  side(0, h - r, 0, r, -1, 0); add(r * 0.3, r * 0.3, -0.7, -0.7);
  const mid = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return `${n1((p[0] + q[0]) / 2)} ${n1((p[1] + q[1]) / 2)}`; });
  const path = `M${mid.at(-1)}${pts.map((p, i) => `Q${n1(p[0])} ${n1(p[1])} ${mid[i]}`).join('')}Z`;
  return art('mat', x - m, y - m, w + m * 2, h + m * 2, `<path d="${path}" transform="translate(7 10)" fill="#3c2a7a" fill-opacity=".16"/><path d="${path}" fill="${color}"/>`);
}
/** 제목을 적는 리본. 몸통은 살짝 물결치고 양 끝이 뒤로 접힌다 */
function ribbon(x, y, w, h, room) {
  const t = 40, L = x + t, R = x + w - t, k = 9, cut = Math.min(34, h * 0.24);
  const tail = (a, dir) => `<path d="M${n1(a + dir * 46)} ${n1(y + 24)}L${n1(a - dir * t)} ${n1(y + 30)}L${n1(a - dir * (t - 22))} ${n1(y + h / 2 + 24)}L${n1(a - dir * t)} ${n1(y + h + 20)}L${n1(a + dir * 46)} ${n1(y + h + 14)}Z" fill="${room.tail}"/><path d="M${n1(a)} ${n1(y + h - 2)}L${n1(a + dir * 46)} ${n1(y + h + 14)}L${n1(a + dir * 46)} ${n1(y + h - 8)}Z" fill="${room.line}"/>`;
  const c = (L + R) / 2;
  return `${tail(L, 1)}${tail(R, -1)}<path d="M${n1(L)} ${n1(y + 4)}C${n1(L + (c - L) * 0.6)} ${n1(y - k)} ${n1(c + (R - c) * 0.4)} ${n1(y + k)} ${n1(R)} ${n1(y - 4)}L${n1(R)} ${n1(y + h - 4)}C${n1(c + (R - c) * 0.4)} ${n1(y + h + k)} ${n1(L + (c - L) * 0.6)} ${n1(y + h - k)} ${n1(L)} ${n1(y + h + 2)}Z" fill="${room.band}"/>`;
}
const note = (x, y, w, h, room) => `<rect x="${n1(x + 5)}" y="${n1(y + 8)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(Math.min(34, h / 2))}" fill="#3c2a7a" fill-opacity=".16"/><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(Math.min(34, h / 2))}" fill="#fff" stroke="${room.line}" stroke-width="5"/>`;
/** 제목은 리본에, 설명은 흰 쪽지에. 글 크기가 정해진 뒤 그 높이에 맞춰 판을 그린다. row 면 나란히 놓는다 */
function studyText(root, s, r, room, { row = false, size = 104, small = 104 } = {}) {
  const both = s.title && s.sub, box = {}, tw = row && both ? Math.min(r.w * 0.42, 560) : r.w, sx = row && both ? r.x + tw + 22 : r.x, sw = row && both ? r.w - tw - 22 : r.w;
  const board = art('board', 0, 0, W, H, '');
  root.append(board);
  if (s.title) box.title = place(textBlock(s, size, { center: true, parts: ['title'] }), r.x + 58, r.y + 14, tw - 116, (both && !row ? r.h * 0.42 : r.h) - 50);
  if (s.sub) box.sub = place(textBlock(s, small, { center: true, parts: ['sub'] }), sx + 26, r.y, sw - 52, (both && !row ? r.h * 0.58 : r.h) - 70);
  root.append(...Object.values(box));
  root.refit = () => {
    const tall = (b) => b?.firstElementChild.offsetHeight || 0, set = (b, y) => { b.style.top = `${y - b.firstElementChild.offsetTop}px`; };
    const th = box.title ? tall(box.title) + 28 : 0, sh = box.sub ? tall(box.sub) + 44 : 0, gap = both && !row ? 44 : 0;
    const total = row ? Math.max(th, sh) : th + gap + sh, y0 = r.y + (r.h - total) / 2;
    let out = '';
    if (box.title) { const y = row ? r.y + (r.h - th) / 2 : y0; set(box.title, y + 14); out += ribbon(r.x, y, tw, th, room); }
    if (box.sub) { const y = row ? r.y + (r.h - sh) / 2 : y0 + th + gap; set(box.sub, y + 22); out += note(sx, y, sw, sh, room); }
    board.firstElementChild.innerHTML = out;
  };
}
const PAIRS = [['lion', 'tiger'], ['raccoon', 'rabbit'], ['mouse', 'bear'], ['monkey', 'lion'], ['tiger', 'raccoon'], ['bear', 'monkey'], ['rabbit', 'mouse']];
/** 화면마다 다른 물건: [사진 쪽 위, 사진 쪽 아래, 글 쪽 가장자리] */
const DESKS = [['plant', 'book', 'curl'], ['lamp', 'pile', 'star'], ['pencil', 'plant', 'ring'], ['moon', 'book', 'star'], ['book', 'pencil', 'curl']];
const COVERS = ['#3fb79b', '#ff7f9c', '#4f97e6', '#ff9d2e'];
const roomOf = (root, s) => {
  const room = ROOMS[(s.chapter || 0) % ROOMS.length];
  for (const k of ['wall', 'word']) root.style.setProperty(`--${k}`, room[k]);
  return room;
};
/** 책 뒤에서 떠오르는 해와 두 친구 */
function reading(root, mid, bottom, w, s, room, tall = 330) {
  const pair = PAIRS[s.order % PAIRS.length], book = openBook(mid, bottom, w, COVERS[s.order % COVERS.length]), h = w * 0.36, foot = bottom - h * 0.42;
  const r = w * 0.29;
  root.append(risingSun(mid, foot - tall * 0.62, r, { from: '#ffe45e', to: '#ffb02e', rays: '#ffcb2e', glow: '#fff6c4' }),
    ...pair.map((name, i) => friend(name, mid + (i ? 1 : -1) * w * 0.235, foot, tall, { wide: w * 0.47, flip: name === 'rabbit' && !i })), ...book);
}

LAYOUTS.sunstudy = (root, s, pic, ratio) => {
  const room = roomOf(root, s), e = 12, narrow = W < 1600, n = s.order, flip = n % 2 === 1, [top, low, tiny] = DESKS[n % DESKS.length];
  const outside = (frame) => { // 사진 바깥 모서리에서 고개를 내미는 물건. 사진보다 먼저 놓아 사진을 가리지 않는다
    const far = flip ? frame.x + frame.w : frame.x, k = flip ? 1 : -1;
    return [supply(top, far + k * 26, frame.y + 60, 190, k * 12), supply(low, far - k * 10, frame.y + frame.h - 10, 210, k * -10)];
  };
  root.append(...studyWall(room, n));
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) {
    const f = contain(ratio, W - 210 - e * 2, 690 - e * 2), frame = { x: (W - f.w) / 2 - e, y: 56 + (690 - f.h - e * 2) / 2, w: f.w + e * 2, h: f.h + e * 2 }, bw = narrow ? 330 : 400;
    reading(root, W - 50 - bw / 2, 1056, bw, s, room, narrow ? 190 : 215);
    root.append(...outside(frame), wavyMat(frame, 24, room.mat, n));
    studyText(root, s, { x: 46, y: 806, w: W - 46 - bw - 90, h: 250 }, room, { row: true, size: 88, small: 82 });
    root.append(mounted('sheet', pic, { frame, edge: [e, e, e, e] }));
    return;
  }
  const pad = narrow ? 64 : 84, gap = narrow ? 58 : 74, side = narrow ? 390 : 500;
  const f = contain(ratio, W - pad * 2 - gap - side - e * 2, 900 - e * 2), fw = f.w + e * 2, fh = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - fw, 640), left = (W - fw - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: (H - fh) / 2 - 6, w: fw, h: fh }, tx = (flip ? left : left + fw + gap) + (flip ? -24 : 24), mid = tx + tw / 2;
  const bw = Math.min(tw, 540), tall = bw * 0.6;
  reading(root, mid, 1056, bw, s, room, tall);
  root.append(supply(tiny, flip ? 54 : W - 54, 620, 84, 10), ...outside(frame), wavyMat(frame, 30, room.mat, n));
  studyText(root, s, { x: tx, y: 40, w: tw, h: 1056 - bw * 0.21 - tall - 76 }, room);
  root.append(mounted('sheet', pic, { frame, edge: [e, e, e, e] }));
};
PAGES.sunstudy = (root, s) => {
  const room = roomOf(root, s), cw = Math.min(1360, W * 0.8), bw = Math.min(1500, W * 0.86), h = Math.min(330, W * 0.19), sky = cloud(W / 2, 330, cw, '#ffffff', 1);
  sky.className = 'art board'; // 글을 담는 구름이라 떠다니지 않는다
  const team = ['bear', 'raccoon', 'lion', 'rabbit', 'tiger'];
  root.append(...studyWall(room, 1), risingSun(W / 2 + cw * 0.36, 170, 128, { from: '#ffe45e', to: '#ffb02e', rays: '#ffcb2e', glow: '#fff6c4' }), cloud(W * 0.07, 520, 260), cloud(W * 0.95, 470, 280),
    supply('plant', W * 0.05, H - 250, 210, -4), supply('lamp', W * 0.95, H - 210, 220, 4), sky,
    ...team.map((name, i) => friend(name, W / 2 + (i - 2) * bw * 0.165, H - 96 + (i % 2 ? 0 : -14), h * (name === 'rabbit' ? 1.12 : 1), { wide: bw * 0.19 })), ...openBook(W / 2, H - 200 + bw * 0.36, bw, '#3fb79b'),
    supply('star', W * 0.1, 160, 96, -10), supply('curl', W * 0.9, 120, 120, 8), supply('ring', W * 0.2, 90, 56));
  const box = textBlock(s, 150, { center: true });
  root.append(place(box, W / 2 - cw * 0.29, 130, cw * 0.58, 420));
  return true;
};
