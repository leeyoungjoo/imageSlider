'use strict';
// 여행엽서: 옅은 지도 위에 사진 엽서를 놓고, 제목은 항공우편 줄무늬를 두른 엽서 뒷면에 적는다.
// 엽서마다 우표와 소인이 찍혀 있고, 남는 자리에서 종이비행기가 점선 길을 따라 날아간다

const ATLAS = [['#c9dde0', '#ebe6d0'], ['#d3dfd2', '#efe9d6'], ['#dccfc6', '#efe5d8'], ['#c8d8e3', '#e8e3d6']];
const ROUTE = { w: 420, h: 80 }; // motion.js 의 jet 이 같은 크기의 길을 난다
const POST_RED = '#d2604c', POST_BLUE = '#4a7ba6', POST_INK = '#2f4a66';

/** 옅은 지도: 바다 위의 땅, 등고선, 위도와 경도 */
function atlas(root, n) {
  const r = dice(n * 71 + 29), [sea, land] = ATLAS[n % 4], g = el('bg paper');
  root.style.setProperty('--sheet', sea);
  let out = '';
  for (const [x, y, k] of [[0.08, 0.16, 1], [0.93, 0.9, 1.1], [0.62, 0.02, 0.7], [0.34, 1.0, 0.75]]) {
    const cx = x * W + (r() - 0.5) * 160, cy = y * H + (r() - 0.5) * 90, rx = W * 0.27 * k, ry = H * 0.36 * k, seed = r() * 9;
    out += `<path d="${dropPath(cx, cy, rx + 16, ry + 16, seed)}" fill="#fff" fill-opacity=".34"/><path d="${dropPath(cx, cy, rx, ry, seed)}" fill="${land}"/>`;
    for (const c of [0.78, 0.56, 0.34]) out += `<path d="${dropPath(cx, cy, rx * c, ry * c, seed + 0.35 * c)}" fill="none" stroke="#8a7a58" stroke-opacity=".2" stroke-width="2"/>`;
  }
  let lines = '';
  for (let i = 1; i < 8; i++) lines += `M${n1(W * i / 8)} 0Q${n1(W * i / 8 + (i - 4) * 26)} ${H / 2} ${n1(W * i / 8)} ${H}`;
  for (let i = 1; i < 5; i++) lines += `M0 ${n1(H * i / 5)}Q${W / 2} ${n1(H * i / 5 + 34)} ${W} ${n1(H * i / 5)}`;
  g.innerHTML = bookSvg(W, H, `${out}<path d="${lines}" fill="none" stroke="#5d7683" stroke-opacity=".17" stroke-width="2"/>`, false);
  root.append(g);
}

/** 우표에 그리는 여행지. 120 × 146 */
const STAMP_VIEWS = [
  '<rect width="120" height="146" fill="#a9d3df"/><circle cx="88" cy="34" r="15" fill="#f6c25b"/><path d="M-6 112L40 50Q52 40 64 50L128 112V146H-6Z" fill="#5f9a7c"/><path d="M40 50Q52 40 64 50L72 58Q52 66 32 61Z" fill="#fbf8ee"/><path d="M-6 118Q32 100 66 116T128 112V146H-6Z" fill="#e9c24f"/>',
  '<rect width="120" height="146" fill="#f6cfae"/><circle cx="60" cy="62" r="24" fill="#ee8a5c"/><rect y="84" width="120" height="62" fill="#4f8fae"/><path d="M58 40V98H26Z" fill="#fffaf0"/><path d="M64 52V98H92Z" fill="#d2604c"/><path d="M22 104H98Q90 120 76 120H44Q28 120 22 104Z" fill="#2f4a66"/><path d="M0 130q15-8 30 0t30 0 30 0 30 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>',
  '<rect width="120" height="146" fill="#bfe0e6"/><path d="M0 120Q34 100 70 114T120 108V146H0Z" fill="#6fa585"/><path d="M50 118L55 46H71L76 118Z" fill="#fffaf0"/><path d="M53.500 72L55 54H71L72.500 72ZM51 102L52.500 86H73.500L75 102Z" fill="#d2604c"/><rect x="54" y="32" width="18" height="14" fill="#f6c25b"/><path d="M50 32L63 18L76 32Z" fill="#2f4a66"/><path d="M76 34L120 20V50Z" fill="#fff3c4" fill-opacity=".75"/>',
  '<rect width="120" height="146" fill="#f3dfb4"/><path d="M60 22C86 22 98 42 94 62C90 78 76 88 70 98H50C44 88 30 78 26 62C22 42 34 22 60 22Z" fill="#d2604c"/><path d="M60 22C72 30 76 44 74 62C72 78 66 88 64 98H56C54 88 48 78 46 62C44 44 48 30 60 22Z" fill="#fffaf0"/><path d="M52 98L54 110M68 98L66 110" stroke="#2f4a66" stroke-width="2.500"/><rect x="51" y="110" width="18" height="13" rx="3" fill="#8a5f38"/><path d="M0 134Q30 122 62 132T120 128V146H0Z" fill="#7aa98c"/>',
];
/** 우표와 소인. 260 × 190 안에서 우표는 오른쪽, 소인의 물결은 왼쪽으로 뻗는다 */
function postage(k) {
  const id = `view${++shadeNo}`, x = 106, y = 10, w = 144, h = 170;
  let bites = '';
  for (let i = 0; i <= 9; i++) bites += [y, y + h].map((v) => `<circle cx="${n1(x + w * i / 9)}" cy="${v}" r="5"/>`).join('');
  for (let i = 1; i < 11; i++) bites += [x, x + w].map((v) => `<circle cx="${v}" cy="${n1(y + h * i / 11)}" r="5"/>`).join('');
  const waves = [0, 1, 2, 3].map((i) => `M4 ${62 + i * 17}q14-10 28 0t28 0 28 0 28 0`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 260 190"><mask id="${id}m"><rect width="260" height="190" fill="#fff"/><g fill="#000">${bites}</g></mask><clipPath id="${id}"><rect width="120" height="146"/></clipPath><g style="filter:drop-shadow(0 2px 2px rgba(50,44,34,.35))"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffdf6" mask="url(#${id}m)"/></g><g transform="translate(${x + 12} ${y + 12})" clip-path="url(#${id})">${STAMP_VIEWS[k % STAMP_VIEWS.length]}</g><g fill="none" stroke="${POST_INK}" stroke-opacity=".62" stroke-width="3"><circle cx="118" cy="88" r="46"/><circle cx="118" cy="88" r="33" stroke-width="2"/><path d="${waves}" stroke-width="2.600"/><path d="M118 70L122.500 82L135 82.500L125 90.500L128.500 103L118 95.500L107.500 103L111 90.500L101 82.500L113.500 82Z" stroke-width="2"/></g></svg>`;
}
/** 빨강과 파랑 빗금을 두른 엽서 뒷면. stamp 는 우표가 놓일 자리 */
function airmailSvg(w, h, stamp) {
  const id = `mail${++shadeNo}`, b = 17;
  return bookSvg(w, h, `<pattern id="${id}" width="84" height="84" patternUnits="userSpaceOnUse" patternTransform="skewX(-38)"><rect width="84" height="84" fill="#fffaf0"/><rect width="26" height="84" fill="${POST_RED}"/><rect x="42" width="26" height="84" fill="${POST_BLUE}"/></pattern><rect width="${n1(w)}" height="${n1(h)}" rx="10" fill="#fffaf0"/><rect width="${n1(w)}" height="${n1(h)}" rx="10" fill="url(#${id})"/><rect x="${b}" y="${b}" width="${n1(w - b * 2)}" height="${n1(h - b * 2)}" rx="4" fill="#fffaf0"/>${stamp ? `<path d="M${stamp}" stroke="${POST_INK}" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>` : ''}`);
}
/** 비행기가 날아갈 점선 길과 종이비행기. 자리는 (x, y) 부터 ROUTE 크기 */
function flight() {
  const { w, h } = ROUTE, road = art('float airway', 0, 0, w, h + 30, `<path d="M4 ${h + 15}Q${w / 2} ${15 - h} ${w - 4} ${h + 15}" fill="none" stroke="${POST_INK}" stroke-opacity=".5" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round"/><circle cx="8" cy="${h + 15}" r="7" fill="${POST_RED}"/><path d="M${w - 18} ${h + 5}l18 18m0-18l-18 18" stroke="${POST_RED}" stroke-width="5" stroke-linecap="round"/>`);
  const jet = art('float jet', 0, 0, 92, 72, `<g style="filter:drop-shadow(0 5px 4px rgba(50,44,34,.3))"><path d="M88 34L6 6L24 36Z" fill="#fffdf6"/><path d="M88 34L24 36L30 62L42 42Z" fill="#d9e2e6"/><path d="M88 34L42 42L52 56Z" fill="#fffdf6"/><path d="M88 34L24 36" stroke="${POST_RED}" stroke-width="3"/></g>`);
  const move = (x, y) => { put(road, { x, y, w, h: h + 30 }); put(jet, { x: x - 46, y: y + h + 15 - 36, w: 92, h: 72 }); };
  return { nodes: [road, jet], move, remove: () => { road.remove(); jet.remove(); } };
}

LAYOUTS.postcard = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0, tilt = under ? 0 : flip ? 1.5 : -1.5;
  const a = arrange(s, ratio, { pad: under ? 56 : 84, gap: 84, side: narrow ? 470 : 590, foot: 220, bare: 200, edge: [26, 26, 26, 26], flip, under }), f = a.frame, t = a.text;
  atlas(root, n);
  const print = mounted('postfront', pic, a), card = art('mat', 0, 0, 10, 10, ''), stamp = art('mat', 0, 0, 10, 10, ''), trip = flight();
  print.insertAdjacentHTML('afterbegin', `<div class="behind" style="transform:rotate(${flip ? -3 : 3}deg)"></div><div class="front"></div>`);
  if (tilt) print.style.transform = `rotate(${tilt}deg)`;
  stamp.innerHTML = postage(n);
  const box = under ? place(textBlock(s, 92, { row: true, center: true }), 130, t.y + 34, W - 460, t.h - 64) : place(textBlock(s, narrow ? 106 : 126), t.x + 56, 300, t.w - 104, H - 420);
  root.append(...trip.nodes, card, stamp, print);
  if (n % 3 === 1) root.append(tackPin(...onPrint(f, tilt, 0.5, 0), n % 2 ? POST_RED : POST_BLUE));
  else root.append(washi(n % 3 ? 2 : 4, ...onPrint(f, tilt, flip ? 0 : 1, 0), 160, (flip ? -45 : 45) + tilt));
  root.append(box);
  // 엽서는 글의 크기에 맞춰 늘어난다
  root.refit = () => {
    const parts = [...box.children];
    if (!parts.length) { card.remove(); stamp.remove(); trip.remove(); return; }
    const top = box.offsetTop + Math.min(...parts.map((p) => p.offsetTop)), end = box.offsetTop + Math.max(...parts.map((p) => p.offsetTop + p.offsetHeight));
    if (under) {
      const x = box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)) - 60, x1 = box.offsetLeft + Math.max(...parts.map((p) => p.offsetLeft + p.offsetWidth)) + 250;
      const mid = (top + end) / 2, h = Math.min(Math.max(end - top + 56, 164), t.h + 30), y = Math.min(mid - h / 2, H - h - 16);
      put(card, { x, y, w: x1 - x, h });
      card.innerHTML = airmailSvg(x1 - x, h);
      put(stamp, { x: x1 - 206, y: y + h / 2 - 64, w: 175, h: 128 });
      trip.remove();
      return;
    }
    const y = top - 214, h = end + 66 - y, title = box.querySelector('.title');
    put(card, { x: t.x, y, w: t.w, h });
    const rule = title && parts.length > 1 ? title.offsetTop + title.offsetHeight + box.offsetTop - y + (parts[1].offsetTop - title.offsetTop - title.offsetHeight) * 0.5 : 0;
    card.innerHTML = airmailSvg(t.w, h, rule ? `56 ${n1(rule)}H${n1(t.w - 56)}` : `56 ${n1(h - 58)}H${n1(t.w - 56)}`);
    put(stamp, { x: t.x + t.w - 280, y: y + 28, w: 246, h: 180 });
    const room = ROUTE.h + 70, x = t.x + (t.w - ROUTE.w) / 2;
    if (y > room + 50) trip.move(x, y - room - 6); else if (H - y - h > room + 40) trip.move(x, y + h + 34); else trip.remove();
  };
};
/** 표지: 큰 엽서 뒷면에 제목을 적고 양옆에 사진 엽서를 놓는다 */
PAGES.postcard = (root, s, near = []) => {
  const k = Math.min(1, W / 1920), n = s.order, from = near.length > 3 && n ? 2 : 0, pics = near.slice(from, from + 2), side = pics.length ? 500 * k : W * 0.17, w = W - side * 2;
  atlas(root, n);
  const snap = (pic, cx, cy, size, turn) => {
    const r = pic.width / pic.height, iw = r > 1 ? size : size * r, ih = r > 1 ? size / r : size, card = place(el('float card-back postcardlet'), cx - iw / 2 - 18, cy - ih / 2 - 18, iw + 36, ih + 36);
    card.style.transform = `rotate(${turn}deg)`;
    card.append(mini(pic, 18, 18, iw, ih));
    return card;
  };
  if (pics[0]) root.append(snap(pics[0], 252 * k, H * 0.36, 400 * k, -5));
  if (pics[1]) root.append(snap(pics[1], W - 252 * k, H * 0.66, 400 * k, 5));
  const card = art('mat', side, 0, w, 10, ''), stamp = art('mat', 0, 0, 10, 10, ''), trip = flight(), box = place(textBlock(s, 176, { center: true }), side + 80 * k, 330, w - 160 * k, H - 540);
  stamp.innerHTML = postage(n);
  root.append(...trip.nodes, card, stamp, box);
  root.refit = () => {
    const parts = [...box.children];
    if (!parts.length) { card.remove(); stamp.remove(); trip.remove(); return; }
    const y = box.offsetTop + parts[0].offsetTop - 226, h = box.offsetTop + parts.at(-1).offsetTop + parts.at(-1).offsetHeight + 84 - y;
    put(card, { x: side, y, w, h });
    card.innerHTML = airmailSvg(w, h);
    put(stamp, { x: side + w - 292, y: y + 30, w: 254, h: 186 });
    if (pics.length && side > ROUTE.w + 50) trip.move(W - side + (side - ROUTE.w) / 2 + 8, 190); // 오른쪽 사진 위의 하늘
    else if (H - y - h > 160) trip.move(W / 2 - ROUTE.w / 2, y + h + 26); else if (y > 150) trip.move(W / 2 - ROUTE.w / 2, y - 140); else trip.remove();
  };
  return true;
};
CENTERED.add('postcard');
NEAR.postcard = [0, 4];
