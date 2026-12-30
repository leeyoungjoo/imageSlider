'use strict';
// 포토북2: 은은한 파스텔 색지에 무늬 종이를 찢어 모서리마다 붙인 콜라주.
// 제목은 화면 끝에서 이어져 나온 종이에 벽돌색 손글씨로 적고, 오려 붙인 그림은 하나만 둔다

const GROUNDS = ['#d3beb5', '#e7e6cd', '#d0dcd8', '#ecd5d3'];
/** 찢어 붙이는 무늬 종이. id 로 채움 무늬를 만든다 */
const SCRAPS = {
  gingham: (id) => `<pattern id="${id}" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="#fbfaf3"/><rect width="28" height="56" fill="#4b9a70" fill-opacity=".55"/><rect width="56" height="28" fill="#4b9a70" fill-opacity=".55"/></pattern>`,
  ochre: (id) => `<pattern id="${id}" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#e6c878"/><circle cx="9" cy="9" r="3.6" fill="#6d5a2c"/><circle cx="26" cy="26" r="3.6" fill="#6d5a2c"/></pattern>`,
  mint: (id) => `<pattern id="${id}" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#bcd8cf"/><path d="M0 1H34M1 0V34" stroke="#f4fbf8" stroke-opacity=".75" stroke-width="2"/></pattern>`,
  stitch: (id) => `<pattern id="${id}" width="44" height="50" patternUnits="userSpaceOnUse"><rect width="44" height="50" fill="#fbf3d2"/><path d="M4 25H26" stroke="#4a453c" stroke-width="3" stroke-linecap="round"/><circle cx="37" cy="25" r="3" fill="#4a453c"/></pattern>`,
  coral: (id) => `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#fdf0e6"/><rect width="15" height="30" fill="#e58f6c" fill-opacity=".5"/><rect width="30" height="15" fill="#e58f6c" fill-opacity=".5"/></pattern>`,
  blue: (id) => `<pattern id="${id}" width="46" height="40" patternUnits="userSpaceOnUse"><rect width="46" height="40" fill="#8fb9d4"/><rect width="12" height="40" fill="#f6f4e8"/><rect x="26" width="5" height="40" fill="#5f93b5"/></pattern>`,
};
const SCRAP_PAIRS = [['gingham', 'stitch'], ['ochre', 'mint'], ['coral', 'blue'], ['mint', 'gingham'], ['stitch', 'coral']];
/** 찢은 자리에 흰 속살이 드러난 종이. w × h 의 svg 를 돌려준다 */
function rippedSvg(w, h, seed, fill, { rough = [12, 12, 12, 12], rim = 15, defs = '' } = {}) {
  const inner = rough.map((v) => (v ? rim : 0)), [t, r, b, l] = inner;
  return bookSvg(w, h, `${defs}<path d="${tornPath(w, h, seed, rough)}" fill="#fdfcf8"/><path d="${tornPath(w - l - r, h - t - b, seed + 5, rough.map((v) => v * 1.1))}" transform="translate(${l} ${t})" fill="${fill}"/>`);
}
function scrap(kind, seed, x, y, w, h, turn) {
  const id = `scrap${++shadeNo}`, n = art('float breezy', x, y, w, h, '', turn);
  n.innerHTML = rippedSvg(w, h, seed, `url(#${id})`, { defs: SCRAPS[kind](id), rough: [16, 16, 16, 16], rim: 17 });
  return n;
}
/** 마주 보는 두 모서리에 무늬 종이를 붙인다. 바깥쪽은 화면 밖으로 넉넉히 나가 있다 */
function scrapCorners(n) {
  const [p, q] = SCRAP_PAIRS[n % SCRAP_PAIRS.length], k = Math.min(1, W / 1920);
  return n % 2 ? [scrap(p, n + 1, -160, -150, 640 * k, 420, -7), scrap(q, n + 2, W - 470 * k, H - 280, 640 * k, 430, -6)]
    : [scrap(p, n + 1, W - 470 * k, -160, 640 * k, 420, 8), scrap(q, n + 2, -170, H - 270, 660 * k, 420, 6)];
}

/** 스티커처럼 흰 테두리를 두르고 오린 그림. 200 × 240 안에 그린다 */
const stickerCut = (shape, inside) => `<g stroke="#fff" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" fill="#fff">${shape}</g>${inside}`;
const CLIPPINGS = [
  (id) => { // 망점으로 찍은 튤립
    const bloom = 'M58 26C70 34 78 44 82 56C86 42 92 28 100 18C108 28 114 42 118 56C122 44 130 34 142 26C150 70 140 112 100 116C60 112 50 70 58 26Z', stem = 'M100 116V226', leaf = 'M102 206C104 164 124 146 150 136C154 172 136 200 102 206Z';
    const body = `<path d="${bloom}"/><path d="${leaf}"/><path d="${stem}" fill="none" stroke-width="ST"/>`;
    return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#3b4642"/><circle cx="4.5" cy="4.5" r="2.1" fill="#f4f1e6"/></pattern>` + stickerCut(body.replace('ST', '22'), `<g fill="url(#${id})">${body.replace('ST', '6').replace('fill="none"', 'fill="none" stroke="#3b4642"')}</g>`);
  },
  (id) => { // 체크 천으로 오린 하트
    const d = 'M100 206C44 164 20 134 20 98C20 66 42 48 66 48C82 48 94 58 100 74C106 58 118 48 134 48C158 48 180 66 180 98C180 134 156 164 100 206Z';
    return `${SCRAPS.coral(id)}${stickerCut(`<path d="${d}"/>`, `<path d="${d}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="#c9693f" stroke-width="3" stroke-dasharray="9 8" transform="translate(12 15) scale(.88)"/>`)}`;
  },
  () => { // 해가 그려진 우표
    let holes = '';
    for (let i = 0; i < 7; i++) holes += `M${34 + i * 22} 20a7 7 0 1 0 .1 0M${34 + i * 22} 206a7 7 0 1 0 .1 0`;
    for (let i = 0; i < 9; i++) holes += `M18 ${34 + i * 20}a7 7 0 1 0 .1 0M182 ${34 + i * 20}a7 7 0 1 0 .1 0`;
    return `<rect x="18" y="26" width="164" height="188" fill="#fffdf6"/><path d="${holes}" fill="var(--sheet)"/><rect x="38" y="46" width="124" height="148" fill="#9cc4c0"/><circle cx="100" cy="112" r="30" fill="#f0b35a"/><path d="M38 150Q70 122 104 148T162 142V194H38Z" fill="#6d9c7c"/><path d="M38 172Q84 148 162 176V194H38Z" fill="#4f7f63"/>`;
  },
  (id) => { // 신문지로 오린 꽃
    const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="100" cy="72" rx="31" ry="42" transform="rotate(${a} 100 118)"/>`).join('');
    return `<pattern id="${id}" width="40" height="12" patternUnits="userSpaceOnUse"><rect width="40" height="12" fill="#efe9d8"/><path d="M2 6H15M19 6H27M31 6H38" stroke="#6d685c" stroke-width="2.6"/></pattern>${stickerCut(petals, `<g fill="url(#${id})">${petals}</g><circle cx="100" cy="118" r="21" fill="#d9774a"/>`)}`;
  },
];
function clipping(k, cx, cy, h, turn = 0) {
  const w = h / 1.2, n = art('float sway', cx - w / 2, cy - h / 2, w, h, '', turn);
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 200 240" style="filter:drop-shadow(0 3px 3px rgba(60,44,34,.35))">${CLIPPINGS[k % CLIPPINGS.length](`cut${++shadeNo}`)}</svg>`;
  return n;
}
const letterPaper = ['#d3e4de', '#fbf8ea', '#f3dcd8', '#dcdcec'];
/** 제목 종이. 무늬는 모눈, 점, 줄 가운데 하나 */
const letterFill = (n, id) => { const c = letterPaper[n % 4], k = n % 3; return `<pattern id="${id}" width="36" height="${k === 2 ? 46 : 36}" patternUnits="userSpaceOnUse"><rect width="36" height="46" fill="${c}"/>${k === 0 ? '<path d="M0 1H36M1 0V36" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>' : k === 1 ? '<circle cx="18" cy="18" r="2" fill="#4a5550" fill-opacity=".28"/>' : '<path d="M0 45H36" stroke="#4a5550" stroke-opacity=".17" stroke-width="2"/>'}</pattern>`; };

LAYOUTS.photobook2 = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0, kind = ['ripped', 'plain', 'double'][n % 3];
  const edge = { ripped: [38, 38, 38, 38], plain: [24, 24, 24, 24], double: [26, 26, under ? 26 : 78, 26] }[kind], tilt = under ? 0 : (flip ? -1.4 : 1.4) * (kind === 'plain' ? 0.6 : 1);
  root.style.setProperty('--sheet', GROUNDS[n % 4]);
  const a = arrange(s, ratio, { pad: under ? 58 : 80, gap: 84, side: narrow ? 440 : 570, foot: 216, bare: 192, edge, flip, under }), f = a.frame, t = a.text;
  const letter = art(`mat ${under ? '' : flip ? 'spine' : 'block'}`, 0, 0, 10, 10, ''), sticker = clipping(n, 0, 0, narrow ? 170 : 210, flip ? 7 : -7);
  const box = under ? place(textBlock(s, 104, { row: true, center: true }), 180, t.y + 34, W - 360, t.h - 62) : place(textBlock(s, narrow ? 124 : 152), t.x + (flip ? 0 : 50), 190, t.w - 50, H - 380);
  const print = mounted('bookprint', pic, a);
  print.insertAdjacentHTML('afterbegin', kind === 'ripped' ? rippedSvg(f.w, f.h, n + 61, '#f1eee6', { rough: [17, 17, 17, 17], rim: 13 })
    : `${kind === 'double' ? `<div class="behind" style="transform:rotate(${flip ? 3 : -3}deg)"></div>` : ''}${bookSvg(f.w, f.h, `<rect width="${n1(f.w)}" height="${n1(f.h)}" rx="3" fill="#fefdf9"/>`)}`);
  if (tilt) print.style.transform = `rotate(${tilt}deg)`;
  root.append(el('bg paper'), ...scrapCorners(n), letter, print);
  if (kind === 'plain') root.append(washi(4, ...onPrint(f, tilt, flip ? 0 : 1, 0), 170, (flip ? -45 : 45) + tilt), washi(4, ...onPrint(f, tilt, flip ? 1 : 0, 1), 170, (flip ? -45 : 45) + tilt));
  if (kind === 'double') root.append(paperClip(...onPrint(f, tilt, flip ? 0.88 : 0.12, 0).map((v, i) => v - (i ? 84 : 0)), tilt));
  root.append(sticker, box);
  root.refit = () => {
    const parts = [...box.children], first = parts[0];
    if (!first) { letter.remove(); return; }
    const px = under ? 56 : 0, py = under ? 28 : 70, d = sticker.offsetWidth, dh = sticker.offsetHeight, id = `letter${++shadeNo}`;
    const x0 = under ? box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)) - px : flip ? -60 : t.x, x1 = under ? box.offsetLeft + Math.max(...parts.map((p) => p.offsetLeft + p.offsetWidth)) + px : flip ? t.x + t.w : W + 60;
    const y0 = box.offsetTop + Math.min(...parts.map((p) => p.offsetTop)) - py, y1 = box.offsetTop + Math.max(...parts.map((p) => p.offsetTop + p.offsetHeight)) + py - (under ? 0 : 6);
    const w = x1 - x0, h = y1 - y0;
    put(letter, { x: x0, y: y0, w, h });
    letter.innerHTML = rippedSvg(w, h, n + 81, `url(#${id})`, { defs: letterFill(n, id), rough: under ? [7, 7, 11, 7] : [7, flip ? 11 : 0, 12, flip ? 0 : 11], rim: 9 });
    if (!under) letter.firstElementChild.insertAdjacentHTML('beforeend', `<g transform="translate(${n1(t.x - x0 + t.w * 0.42 - 85)} -22) rotate(${flip ? 2 : -2} 85 20)">${washiBody([2, 4, 1, 3][n % 4], 170)}</g>`);
    // 오려 붙인 그림은 종이의 위나 아래 모서리에 걸친다
    if (under) { if (W - x1 < d + 20) sticker.remove(); else put(sticker, { x: x1 - 4, y: Math.min(H - dh - 8, y0 + h / 2 - dh / 2), w: d, h: dh }); return; }
    const x = t.x + t.w - d - (flip ? 24 : 6);
    const over = y0 - dh * 0.74, below = y1 - dh * 0.2, fits = [over > 16, below + dh < H - 16];
    if (!fits[0] && !fits[1]) sticker.remove(); // 글이 길어 자리가 없으면 붙이지 않는다
    else put(sticker, { x, y: (n % 4 < 2 ? fits[0] : !fits[1]) ? over : below, w: d, h: dh });
  };
};
/** 표지: 찢은 사진 두 장 옆에 제목 종이를 붙인다. 사진이 없으면 제목 종이만 가운데 놓는다 */
PAGES.photobook2 = (root, s, near = []) => {
  const k = Math.min(1, W / 1920), n = s.order, pics = near.slice(n % 3, n % 3 + 2), wide = pics.length ? 720 * k : 0;
  root.style.setProperty('--sheet', GROUNDS[0]);
  root.append(el('bg paper'), ...scrapCorners(1));
  const snap = (pic, cx, cy, size, turn, i) => {
    const r = pic.width / pic.height, w = r > 1 ? size : size * r, h = r > 1 ? size / r : size, cw = w + 64, ch = h + 64;
    const card = place(el('float card-back bookprint'), cx - cw / 2, cy - ch / 2, cw, ch);
    card.style.transform = `rotate(${turn}deg)`;
    card.innerHTML = rippedSvg(cw, ch, 91 + i, '#f1eee6', { rough: [15, 15, 15, 15], rim: 11 });
    card.append(mini(pic, 32, 32, w, h));
    return card;
  };
  if (pics[0]) root.append(snap(pics[0], 420 * k, H * 0.31, 560 * k, -2.5, 0));
  if (pics[1]) root.append(snap(pics[1], 500 * k, H * 0.735, 520 * k, 2.5, 1));
  const x = wide ? wide + 150 * k : W * 0.14, w = wide ? W + 60 - x : W * 0.72;
  const letter = art(`mat${wide ? ' block' : ''}`, x, 0, w, 10, ''), box = place(textBlock(s, 200, { center: true }), x + 60 * k, 240, (wide ? W - x : w) - 120 * k, H - 480), tulip = clipping(0, 0, 0, 270 * k, 8);
  root.append(letter, tulip, box);
  root.refit = () => {
    const parts = [...box.children], id = `letter${++shadeNo}`;
    if (!parts.length) return letter.remove();
    const y = box.offsetTop + parts[0].offsetTop - 100, h = box.offsetTop + parts.at(-1).offsetTop + parts.at(-1).offsetHeight + 80 - y;
    put(letter, { x, y, w, h });
    letter.innerHTML = rippedSvg(w, h, 83, `url(#${id})`, { defs: letterFill(0, id), rough: [8, wide ? 0 : 12, 14, 12], rim: 10 });
    letter.firstElementChild.insertAdjacentHTML('beforeend', `<g transform="translate(${n1(w * 0.36)} -26) rotate(-2 120 24)">${washiBody(4, 240, 50)}</g>`);
    const th = Math.min(tulip.offsetHeight, (y - 14) / 0.74), tw = th / 1.2; // 글이 길어 종이가 커지면 그림을 줄인다
    if (th < 110) return tulip.remove();
    put(tulip, { x: Math.min(W, x + w) - tw - 70 * k, y: y - th * 0.74, w: tw, h: th });
  };
  return true;
};
CENTERED.add('photobook2');
NEAR.photobook2 = [0, 6];
