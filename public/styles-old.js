'use strict';
// 옛날 사진: 같은 사진을 흐리게 깐 위에, 가장자리가 바래고 긁힌 종이 사진을 놓는다.
// 제목은 신문에서 오려 붙인 글자, 설명은 종이띠에 적는다

/** 칸마다 정해진 값을 부드럽게 이은 얼룩 (0~1) */
function blotch(seed) {
  const at = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const f = (x, y) => {
    const a = Math.floor(x), b = Math.floor(y), u = (x - a) ** 2 * (3 - 2 * (x - a)), v = (y - b) ** 2 * (3 - 2 * (y - b));
    return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v;
  };
  return { at, f };
}
const WORN = 15; // 사진 둘레 종이의 두께. 해진 자국만 사진 끝을 조금 덮는다
/** 바랜 종이 테두리와 긁힌 자국. 사진 위에 얹는다 */
function worn(w, h, seed, band = 20) {
  const cw = Math.round(w), ch = Math.round(h), c = Object.assign(document.createElement('canvas'), { width: cw, height: ch }), g = c.getContext('2d');
  const d = dice(seed * 29 + 11), { at, f } = blotch(seed + 5), reach = band * 3;
  // 네 귀퉁이로 갈수록 누렇게 바랜다
  const shade = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.42, cw / 2, ch / 2, Math.hypot(cw, ch) / 2);
  shade.addColorStop(0, 'rgba(150,104,48,0)');
  shade.addColorStop(1, 'rgba(150,104,48,.2)');
  g.fillStyle = shade;
  g.fillRect(0, 0, cw, ch);
  // 먼지와 긁힌 자국은 얼굴이 있는 가운데를 비우고 가장자리 쪽에만 둔다
  const rim = () => { const k = d(), s = d() ** 1.6 * 0.13; return k < 0.25 ? [d() * cw, s * ch] : k < 0.5 ? [d() * cw, ch * (1 - s)] : k < 0.75 ? [s * cw, d() * ch] : [cw * (1 - s), d() * ch]; };
  for (let i = 0; i < 90; i++) { const [x, y] = rim(); g.fillStyle = `rgba(255,252,240,${(0.25 + d() * 0.5).toFixed(2)})`; g.beginPath(); g.arc(x, y, 0.5 + d() ** 3 * 2, 0, 7); g.fill(); }
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const [x, y] = rim(), a = d() * 6.3, n = 14 + d() * 46; g.strokeStyle = `rgba(255,252,240,${(0.2 + d() * 0.3).toFixed(2)})`; g.lineWidth = 0.6 + d() * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * n / 2 + d() * 6, y + Math.sin(a) * n / 2, x + Math.cos(a) * n, y + Math.sin(a) * n); g.stroke(); }
  const pic = g.getImageData(0, 0, cw, ch), p = pic.data;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const near = Math.min(x, y, cw - 1 - x, ch - 1 - y);
    if (near > reach) { x = Math.max(x, cw - 1 - reach); continue; }
    const grain = at(x, y), edge = near - band * (0.88 + 0.36 * f(x / 46, y / 46) + 0.2 * f(x / 9, y / 9) - 0.2), i = (y * cw + x) * 4;
    let a = 0;
    if (near < 1.8 * f(x / 26, y / 26) - 0.7) a = -1; // 종이 끝이 아주 조금 닳았다
    else if (edge < 0) a = 1;
    else if (0.55 * grain + 0.45 * f(x / 3.2, y / 3.2) < 0.72 * Math.exp(-edge / (band * 0.34))) a = 0.82;
    if (a < 0) p[i + 3] = 0;
    else if (a) {
      const tone = (f(x / 60, y / 60) - 0.5) * 22 + (grain - 0.5) * 16 - (near < 3 ? 14 : 0) - (f(x / 14 + 40, y / 14) > 0.86 ? 16 : 0);
      p[i] = 224 + tone; p[i + 1] = 217 + tone; p[i + 2] = 200 + tone * 1.1; p[i + 3] = 255 * a;
    }
  }
  g.putImageData(pic, 0, 0);
  return forExport ? Object.assign(new Image(), { src: c.toDataURL() }) : c;
}
/** 큰 사진 한 장. 해진 테두리는 사진과 함께 움직이는 별도의 층이다 */
function oldPrint(pic, frame, seed) {
  const edge = put(el('wear'), frame);
  edge.append(worn(frame.w, frame.h, seed));
  return [mounted('aged', pic, { frame, edge: [WORN, WORN, WORN, WORN] }), edge];
}
function smallPrint(pic, x, y, w, seed, turn) {
  const ratio = Math.min(1.5, Math.max(0.8, pic.width / pic.height)), h = w / ratio, n = place(el('float snap'), x, y - h / 2, w, h), edge = place(el('wear'), 0, 0, w, h);
  edge.append(worn(w, h, seed, 13));
  n.append(mini(pic, 8, 8, w - 16, h - 16), edge);
  n.style.transform = `rotate(${turn}deg)`;
  return n;
}
/** 제목을 한 글자씩 오려 붙인 모양으로 바꾼다. 낱말 가운데서는 줄이 바뀌지 않는다 */
function cutLetters(box, seed) {
  const d = dice(seed * 41 + 17), title = box.querySelector('.title');
  if (!title) return box;
  let last = -1;
  const words = title.textContent.split(/\s+/).filter(Boolean).map((word) => {
    const w = el('word', 'span');
    for (const ch of word) {
      let kind = Math.floor(d() * 6);
      if (kind === last) kind = (kind + 1 + Math.floor(d() * 4)) % 6;
      last = kind;
      const n = Object.assign(el(`glyph c${kind}`, 'span'), { textContent: ch }), j = () => n1(d() * 7);
      n.style.transform = `translateY(${n1((d() - 0.5) * 9)}%) rotate(${n1((d() - 0.5) * 13)}deg)`;
      n.style.clipPath = `polygon(${j()}% ${j()}%, 48% ${n1(d() * 3)}%, ${n1(100 - d() * 7)}% ${j()}%, ${n1(100 - d() * 4)}% 52%, ${n1(100 - d() * 7)}% ${n1(100 - d() * 7)}%, 54% ${n1(100 - d() * 3)}%, ${j()}% ${n1(100 - d() * 7)}%)`;
      w.append(n);
    }
    return w;
  });
  title.replaceChildren(...words.flatMap((w, i) => (i ? [' ', w] : [w])));
  return box;
}
function paperStrip(box) {
  const sub = box.querySelector('.sub');
  if (sub) { const n = Object.assign(el('tag', 'span'), { textContent: sub.textContent }); sub.replaceChildren(n); }
  return box;
}
const oldText = (s, size, opt) => paperStrip(cutLetters(textBlock(s, size, opt), s.order + 1));

/** 오려 붙인 옛 물건: [높이(너비 100 기준), 흰 테가 될 둘레, 그림] */
const KEEPSAKES = {
  camera: [74, 'M10 20H28L32 10H42L45 5H72L76 14H90Q97 14 97 22V62Q97 69 90 69H10Q3 69 3 62V28Q3 20 10 20Z', '<path d="M10 20H28L32 10H42L45 5H72L76 14H90Q97 14 97 22V62Q97 69 90 69H10Q3 69 3 62V28Q3 20 10 20Z" fill="#cfccc4"/><path d="M3 32H97V60H3Z" fill="#33302d"/><path d="M3 34H97M3 38H97M3 42H97M3 46H97M3 50H97M3 54H97M3 58H97" stroke="#46413c" stroke-width="1.200"/><path d="M45 5H72L76 14V28H42V10Z" fill="#dedbd3"/><rect x="50" y="10" width="20" height="10" rx="2" fill="#2a2725"/><rect x="53" y="12" width="14" height="6" rx="1" fill="#7f95a6"/><rect x="12" y="14" width="13" height="7" rx="2" fill="#a9a59b"/><rect x="82" y="9" width="10" height="6" rx="2" fill="#a9a59b"/><circle cx="16" cy="27" r="3" fill="#b5422e"/><circle cx="58" cy="45" r="21" fill="#b9b5ab"/><circle cx="58" cy="45" r="18" fill="#1f1d1c"/><circle cx="58" cy="45" r="14.500" fill="none" stroke="#8d887d" stroke-width="1.600" stroke-dasharray="2 2.500"/><circle cx="58" cy="45" r="10" fill="#2e4257"/><circle cx="58" cy="45" r="5.500" fill="#141a22"/><path d="M51 41Q53 36 58 36" fill="none" stroke="#d8e6f0" stroke-width="2.200" stroke-linecap="round"/><path d="M80 25H93" stroke="#8d887d" stroke-width="2.400"/>'],
  film: [84, 'M8 14H46V8H26V2H46V14H52V24H98V72H52V80H8Z', '<path d="M50 24H98V72H50Z" fill="#5a3c26"/><path d="M56 29H98M56 67H98" stroke="#efe3c8" stroke-width="4.500" stroke-dasharray="4.500 4"/><rect x="58" y="36" width="17" height="24" fill="#c98f55"/><rect x="79" y="36" width="19" height="24" fill="#a86f3c"/><rect x="8" y="16" width="44" height="62" rx="2" fill="#f0b323"/><rect x="8" y="16" width="44" height="17" fill="#c23a2b"/><path d="M14 56H46M14 62H38M14 68H42" stroke="#7a4a12" stroke-width="2.400"/><path d="M14 42L20 38L26 42L20 46Z" fill="#c23a2b"/><rect x="6" y="11" width="48" height="7" rx="2" fill="#3a3633"/><rect x="6" y="75" width="48" height="7" rx="2" fill="#3a3633"/><rect x="24" y="3" width="12" height="9" rx="2" fill="#5b5550"/>'],
  stamp: [116, 'M6 6H94V110H6Z', '<path d="M6 6H94V110H6Z" fill="#fbf6e8" stroke="#fbf6e8" stroke-width="7" stroke-dasharray="5 5"/><rect x="14" y="14" width="72" height="88" fill="#8fc0cf"/><circle cx="64" cy="38" r="11" fill="#f6d77a"/><path d="M14 74Q34 50 52 66Q68 54 86 70V102H14Z" fill="#5d9a86"/><path d="M14 86Q42 74 86 88V102H14Z" fill="#e3d2a4"/><g fill="none" stroke="#3a3f55" stroke-opacity=".55" stroke-width="2"><circle cx="20" cy="22" r="20"/><circle cx="20" cy="22" r="14"/><path d="M38 14q8-5 16 0t16 0 16 0M39 22q8-5 16 0t16 0 16 0M38 30q8-5 16 0t16 0 16 0"/></g>'],
};
function keepsake(name, cx, cy, size, turn) {
  const [tall, edge, inner] = KEEPSAKES[name], h = size * tall / 100;
  return art('float sway keep', cx - size / 2, cy - h / 2, size, h, `<g transform="scale(${n1(size) / 100})"><path d="${edge}" fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round"/>${inner}</g>`, turn);
}
const gleam = (x, y, size) => art('float twinkle', x - size / 2, y - size / 2, size, size, `<path transform="scale(${size / 100})" d="M50 8L61 37L92 39L68 59L76 89L50 72L24 89L32 59L8 39L39 37Z" fill="#fff6cf" stroke="#fff6cf" stroke-width="9" stroke-linejoin="round"/>`);

LAYOUTS.oldphoto = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 1, e = WORN, narrow = W < 1600, thing = Object.keys(KEEPSAKES)[n % 3];
  const a = arrange(s, ratio, { pad: narrow ? 54 : 70, gap: narrow ? 54 : 76, side: narrow ? 380 : 480, foot: 214, bare: 170, edge: [e, e, e, e], flip, under: ratio > 2.1 || (ratio >= 1.55 && narrow) });
  const { frame, text } = a, out = flip ? -1 : 1; // out: 사진에서 글 쪽
  root.append(backdrop(pic), ...oldPrint(pic, frame, n + 1));
  if (a.under) {
    const side = 210;
    root.append(keepsake(thing, W - 60 - side / 2, H - 122, thing === 'stamp' ? 128 : 178, 8), gleam(W * 0.035 + 20, 120, 54), gleam(W * 0.965 - 20, 210, 40),
      place(oldText(s, 84, { row: true, center: true }), 60, text.y + 6, W - 150 - side, text.h - 12));
    return;
  }
  const mid = text.x + text.w / 2;
  root.append(keepsake(thing, mid + out * text.w * 0.16, H - 178, thing === 'stamp' ? 168 : 246, out * 8), gleam(mid - out * text.w * 0.3, H - 210, 62), gleam(mid + out * text.w * 0.4, 96, 46), gleam(mid - out * text.w * 0.36, 150, 30),
    place(oldText(s, 124, { center: true }), text.x, 180, text.w, H - 180 - 330));
};
PAGES.oldphoto = (root, s, near) => {
  root.append(near.length ? backdrop(near[0]) : el('bg faded'));
  const w = Math.min(470, W * 0.235), m = Math.max(34, W * 0.028);
  // 사진이 왼쪽부터 한 장씩 미끄러져 들어와 양옆에 겹쳐 쌓인다. 가운데는 글자 자리로 비워 둔다
  const spots = [[m, 250, -3], [W - m - w, 270, 3], [m + w * 0.08, 590, 2.5], [W - m - w * 1.08, 600, -2.5], [m - w * 0.03, 880, -2], [W - m - w * 0.97, 890, 2]];
  root.append(...spots.slice(0, near.length >= 6 ? 6 : near.length).map(([x, y, turn], i) => smallPrint(near[i], x, y, w, i + 3, turn)));
  root.append(keepsake('camera', W / 2, H - 170, 260, -5), gleam(W * 0.36, 170, 56), gleam(W * 0.63, 120, 70), gleam(W * 0.62, H - 220, 40), gleam(W * 0.375, H - 150, 48));
  const x = near.length ? m + w * 1.12 : W * 0.16;
  root.append(place(oldText(s, 150, { center: true }), x, 210, W - x * 2, H - 210 - 340));
  return true;
};
CENTERED.add('oldphoto');
