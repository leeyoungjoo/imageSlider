'use strict';
// 포토북: 크라프트지 위에 인화한 사진을 테이프와 압정, 클립으로 붙이고
// 찢어 낸 종이에 손글씨로 제목을 적는다. 화면마다 오린 색종이는 하나만 붙인다

const BOOK_INK = '#5b4218';
/** 손으로 찢은 종이의 둘레. rough 는 [위, 오른쪽, 아래, 왼쪽] 이 뜯긴 정도 */
function tornPath(w, h, seed, rough = [5, 5, 5, 5]) {
  const r = dice(seed * 53 + 17), pts = [];
  const edge = (x0, y0, x1, y1, nx, ny, amp) => {
    const n = amp ? Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 17)) : 1;
    let run = 0;
    for (let i = 0; i < n; i++) {
      run = run * 0.6 + (r() - 0.5) * amp;
      const t = (i + (i && amp ? (r() - 0.5) * 0.6 : 0)) / n, k = Math.abs(run) + r() * amp * 0.35;
      pts.push(`${n1(x0 + (x1 - x0) * t + nx * k)} ${n1(y0 + (y1 - y0) * t + ny * k)}`);
    }
  };
  edge(0, 0, w, 0, 0, 1, rough[0]); edge(w, 0, w, h, -1, 0, rough[1]); edge(w, h, 0, h, 0, -1, rough[2]); edge(0, h, 0, 0, 1, 0, rough[3]);
  return `M${pts.join('L')}Z`;
}
const paperShade = 'filter:drop-shadow(0 3px 3px rgba(60,34,10,.28)) drop-shadow(0 10px 14px rgba(60,34,10,.22))';
const bookSvg = (w, h, body, shade = true) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(w)}" height="${n1(h)}" viewBox="0 0 ${n1(w)} ${n1(h)}"${shade ? ` style="${paperShade}"` : ''}>${body}</svg>`;
/** 종이 한 장: 민무늬, 줄, 모눈, 점 */
function sheetSvg(w, h, seed, kind, color, rough) {
  const id = `leaf${++shadeNo}`, d = tornPath(w, h, seed, rough);
  let lines = '';
  if (kind === 'lines') for (let y = 46; y < h; y += 38) lines += `M0 ${y}H${n1(w)}`;
  if (kind === 'grid') { for (let y = 26; y < h; y += 30) lines += `M0 ${y}H${n1(w)}`; for (let x = 26; x < w; x += 30) lines += `M${x} 0V${n1(h)}`; }
  const dots = kind === 'dots' ? `<pattern id="${id}d" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="2.6" fill="#fff"/></pattern><rect width="${n1(w)}" height="${n1(h)}" fill="url(#${id}d)" clip-path="url(#${id})"/>` : '';
  return bookSvg(w, h, `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${color}"/>${dots}<path d="${lines || 'M0 0'}" stroke="#7fb0cf" stroke-opacity=".38" stroke-width="2" clip-path="url(#${id})"/>`);
}

/** 마스킹테이프. 양 끝은 톱니로 뜯겨 있다 */
const WASHI = [
  (id) => [`<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#fdfcf7"/><circle cx="5" cy="5" r="3.4" fill="#2c2a28"/><circle cx="14" cy="14" r="3.4" fill="#2c2a28"/></pattern>`, 0.94],
  (id) => [`<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff3ee"/><rect width="7" height="14" fill="#d9534f" fill-opacity=".55"/><rect width="14" height="7" fill="#d9534f" fill-opacity=".55"/></pattern>`, 0.92],
  (id) => [`<pattern id="${id}" width="26" height="40" patternUnits="userSpaceOnUse"><rect width="26" height="40" fill="#e8c93f"/><rect width="9" height="40" fill="#f1d85f"/></pattern>`, 0.88],
  (id) => [`<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#f2a3bd"/><circle cx="8" cy="8" r="2.8" fill="#fff"/></pattern>`, 0.92],
  (id) => [`<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="22" height="22" fill="#fbe9d6"/><rect width="9" height="22" fill="#e2784a"/></pattern>`, 0.92],
];
function washiBody(k, w, h = 40) {
  const id = `washi${++shadeNo}`, [pattern, o] = WASHI[k % WASHI.length](id), teeth = 5, s = h / teeth;
  let d = 'M0 0';
  d += `H${n1(w)}`;
  for (let i = 0; i < teeth; i++) d += `l-5 ${n1(s / 2)}l5 ${n1(s / 2)}`;
  d += 'H0';
  for (let i = 0; i < teeth; i++) d += `l5 ${n1(-s / 2)}l-5 ${n1(-s / 2)}`;
  return `${pattern}<path d="${d}Z" fill="url(#${id})" fill-opacity="${o}"/>`;
}
const washi = (k, cx, cy, w, turn) => {
  const n = art('tape', cx - w / 2, cy - 20, w, 40, washiBody(k, w), turn);
  n.style.filter = 'drop-shadow(0 2px 2px rgba(60,34,10,.25))';
  return n;
};
/** 압정. (cx, cy) 는 머리의 가운데 */
const tackPin = (cx, cy, color) => art('clip', cx - 32, cy - 32, 64, 72, `<ellipse cx="37" cy="43" rx="22" ry="20" fill="#3c220a" fill-opacity=".26"/><circle cx="32" cy="32" r="22" fill="${color}"/><circle cx="32" cy="32" r="22" fill="#000" fill-opacity=".07"/><circle cx="31" cy="30" r="17" fill="${color}"/><ellipse cx="25" cy="23" rx="7" ry="5" fill="#fff" fill-opacity=".5" transform="rotate(-35 25 23)"/>`);
const paperClip = (cx, y, turn) => art('clip', cx - 22, y, 44, 112, `<path d="M12 30V84A11 11 0 0 0 34 84V20A9 9 0 0 0 16 20V76A5 5 0 0 0 26 76V32" fill="none" stroke="#3c220a" stroke-opacity=".2" stroke-width="4.500" transform="translate(3 4)"/><path d="M12 30V84A11 11 0 0 0 34 84V20A9 9 0 0 0 16 20V76A5 5 0 0 0 26 76V32" fill="none" stroke="#b48a3c" stroke-width="4.500" stroke-linecap="round"/>`, turn);

/** 오린 색종이. 200 × 200 */
const heartCut = 'M100 176C38 132 18 104 18 72C18 42 40 26 62 26C80 26 93 36 100 52C107 36 120 26 138 26C160 26 182 42 182 72C182 104 162 132 100 176Z';
const CUTOUTS = [
  () => `<path d="${heartCut}" fill="#ef6a5b"/><path d="${heartCut}" fill="#f6a59c" transform="translate(122 0) scale(.34) rotate(14 100 100)"/><path d="${heartCut}" fill="#f9c0b8" transform="translate(132 132) scale(.28) rotate(-12 100 100)"/>`,
  () => `${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M92 92L76 18Q100 4 124 18L108 92Z" fill="#ee7f86" transform="rotate(${a} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="15" fill="#f6d466"/>`,
  () => '<path d="M34 92A24 24 0 0 1 60 62A34 34 0 0 1 122 56A26 26 0 0 1 152 92Z" fill="#efb3d4"/><path d="M20 156A26 26 0 0 1 48 124A40 40 0 0 1 122 112A32 32 0 0 1 180 156Z" fill="#a9a4dd"/>',
  () => `<path d="${starTube(100, 104, 90, 0.52, 5)}" fill="#f2c53d" stroke="#f2c53d" stroke-width="10" stroke-linejoin="round"/><path d="${starTube(100, 104, 42, 0.52, 5)}" fill="#fbe08a"/>`,
  () => '<path d="M40 40C84 10 112 40 82 62C52 84 66 112 98 92C134 70 160 98 128 122C98 146 112 176 150 158" fill="none" stroke="#6fb0ac" stroke-width="22" stroke-linecap="round"/>',
  () => `${Array.from({ length: 12 }, (_, i) => `<path d="M88 62L100 8L112 62Z" fill="#f3a93c" transform="rotate(${i * 30} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="46" fill="#f7c74b"/><circle cx="85" cy="94" r="5" fill="${BOOK_INK}"/><circle cx="115" cy="94" r="5" fill="${BOOK_INK}"/><path d="M84 110Q100 126 116 110" fill="none" stroke="${BOOK_INK}" stroke-width="4.500" stroke-linecap="round"/>`,
];
function cutout(k, cx, cy, size, turn = 0) {
  const n = art('float boil', cx - size / 2, cy - size / 2, size, size, '', turn);
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 200 200" style="filter:drop-shadow(0 4px 3px rgba(60,34,10,.32))">${CUTOUTS[k % CUTOUTS.length]()}</svg>`;
  return n;
}

/** 잔 섬유가 비치는 크라프트지 */
function kraftBoard(root) {
  const r = dice(4211), board = el('bg paper');
  const fleck = (n, color, o, w) => `<path d="${Array.from({ length: n }, () => { const a = r() * 6.28, l = 3 + r() * 15; return `M${n1(r() * W)} ${n1(r() * H)}q${n1(Math.cos(a) * l + 2)} ${n1(Math.sin(a) * l)} ${n1(Math.cos(a + 0.6) * l * 1.6)} ${n1(Math.sin(a + 0.6) * l * 1.6)}`; }).join('')}" fill="none" stroke="${color}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
  board.innerHTML = bookSvg(W, H, fleck(520, '#7d532a', 0.3, 1.5) + fleck(420, '#e3bd8f', 0.42, 1.7) + fleck(120, '#5f3c1a', 0.34, 2.4), false);
  root.append(board);
}
/** 사진 한 장을 붙인 종이. 어떤 종이든 사진과 함께 움직인다 */
function bookPrint(kind, pic, a, n, tilt) {
  const { w, h } = a.frame, m = mounted('bookprint', pic, a);
  let back = '';
  if (kind === 'polaroid') back = bookSvg(w, h, `<rect width="${n1(w)}" height="${n1(h)}" rx="5" fill="#f6f9f6"/>`);
  else if (kind === 'torn') back = sheetSvg(w, h, n + 3, 'plain', '#fffefa', [13, 13, 13, 13]);
  else {
    let holes = '';
    const count = Math.floor((w - 40) / 46), gap = (w - 40) / count;
    for (let i = 0; i < count; i++) holes += `<rect x="${n1(20 + gap * (i + 0.5) - 9)}" y="12" width="18" height="20" rx="4" fill="#ae8559"/>`;
    back = bookSvg(w, h, `<path d="${tornPath(w, h, n + 9, [0, 0, 9, 0])}" fill="#fdf3dc"/>${holes}`);
  }
  m.insertAdjacentHTML('afterbegin', back);
  if (tilt) m.style.transform = `rotate(${tilt}deg)`;
  return m;
}
/** 기울인 사진 틀의 한 점. fx, fy 는 0~1 */
function onPrint({ x, y, w, h }, tilt, fx, fy) {
  const a = tilt * Math.PI / 180, dx = (fx - 0.5) * w, dy = (fy - 0.5) * h;
  return [x + w / 2 + dx * Math.cos(a) - dy * Math.sin(a), y + h / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
}

LAYOUTS.photobook = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0, kind = ['polaroid', 'torn', 'note'][n % 3];
  const edge = { polaroid: [30, 28, under ? 30 : 84, 28], torn: [34, 34, 34, 34], note: [54, 30, 34, 30] }[kind], tilt = under ? 0 : flip ? 1.6 : -1.6;
  const a = arrange(s, ratio, { pad: under ? 58 : 84, gap: 96, side: narrow ? 440 : 560, foot: 214, bare: 190, edge, flip, under }), f = a.frame, t = a.text;
  kraftBoard(root);
  // 사진 뒤로 내다보이는 색종이 한 장
  const [kd, color] = [['lines', '#cfe6f3'], ['plain', '#f0c945'], ['dots', '#bfe0ee'], ['grid', '#fbf4e2']][n % 4], out = flip ? 1 : -1;
  if (!under) {
    const bw = f.w * 0.62, bh = f.h * 0.74, bx = flip ? f.x + f.w - bw + 42 : f.x - 42;
    const back = art('mat', bx, f.y + (n % 4 < 2 ? -34 : f.h - bh + 34), bw, bh, '', out * 3.4);
    back.innerHTML = sheetSvg(bw, bh, n + 21, kd, color, [4, 4, 11, 4]);
    root.append(back);
  }
  const note = art('mat', 0, 0, 10, 10, ''), sticker = cutout(n, 0, 0, narrow ? 130 : 156, out * 8);
  const box = under ? place(textBlock(s, 104, { row: true, center: true }), 170, t.y + 34, W - 340, t.h - 62) : place(textBlock(s, narrow ? 124 : 150), t.x + 46, 170, t.w - 92, H - 340);
  root.append(note, bookPrint(kind, pic, a, n, tilt));
  const spot = (fx, fy) => onPrint(f, tilt, fx, fy);
  if (kind === 'polaroid') root.append(tackPin(...spot(0.5, 0).map((v, i) => v + (i ? 6 : 0)), ['#d9481c', '#1f78c8', '#e0a021'][Math.floor(n / 3) % 3]));
  else if (kind === 'torn') root.append(washi(n, ...spot(0, 0), 150, -45 + tilt), washi(n, ...spot(1, 1), 150, -45 + tilt));
  else root.append(paperClip(...spot(flip ? 0.86 : 0.14, 0).map((v, i) => v - (i ? 58 : 0)), tilt));
  root.append(sticker, box);
  // 제목 종이는 글의 크기에 맞춰 찢는다
  root.refit = () => {
    const parts = [...box.children], first = parts[0], last = parts.at(-1);
    if (!first) { note.remove(); return; }
    const px = under ? 54 : 46, py = under ? 26 : 58;
    const x0 = under ? box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)) - px : t.x, x1 = under ? box.offsetLeft + Math.max(...parts.map((p) => p.offsetLeft + p.offsetWidth)) + px : t.x + t.w;
    const y0 = box.offsetTop + Math.min(...parts.map((p) => p.offsetTop)) - py, y1 = box.offsetTop + Math.max(...parts.map((p) => p.offsetTop + p.offsetHeight)) + py - (under ? 0 : 8);
    const w = x1 - x0, h = y1 - y0;
    put(note, { x: x0, y: y0, w, h });
    note.innerHTML = sheetSvg(w, h, n + 41, ['lines', 'plain', 'grid'][n % 3], '#fffdf4', [5, 5, 13, 5]);
    if (!under) note.firstElementChild.insertAdjacentHTML('beforeend', `<g transform="translate(${n1(w / 2 - 70)} -20) rotate(-3 70 20)">${washiBody(n + 2, 140)}</g>`);
    note.firstElementChild.style.overflow = 'visible';
    const d = sticker.offsetWidth;
    // 색종이는 라벨의 바깥 모서리에 걸친다
    if (under) { if (W - x1 < d + 30) sticker.remove(); else put(sticker, { x: x1 - 6, y: y0 + h / 2 - d / 2, w: d, h: d }); }
    else if (n % 2) put(sticker, { x: x1 - d * 0.62, y: y0 - d * 0.7, w: d, h: d });
    else put(sticker, { x: x0 - d * 0.3, y: Math.min(H - d - 20, y1 - d * 0.28), w: d, h: d });
  };
};
/** 표지: 양옆에 사진을 붙이고 크라프트지에 흰 펜으로 제목을 쓴다 */
PAGES.photobook = (root, s, near = []) => {
  const k = Math.min(1, W / 1920), side = near.length ? 470 * k : 250 * k;
  kraftBoard(root);
  const snap = (pic, cx, cy, size, turn) => {
    const r = pic.width / pic.height, w = r > 1 ? size : size * r, h = r > 1 ? size / r : size, cw = w + 36, ch = h + 84;
    const card = place(el('float card-back bookcard'), cx - cw / 2, cy - ch / 2, cw, ch);
    card.style.transform = `rotate(${turn}deg)`;
    card.append(mini(pic, 18, 18, w, h));
    return card;
  };
  const spots = [[250, 330, 370, -5], [W / k - 250, 350, 370, 4.5], [265, 770, 350, 4], [W / k - 262, 780, 350, -4]];
  near.slice(0, 4).forEach((pic, i) => {
    const [cx, cy, size, turn] = spots[i];
    root.append(snap(pic, cx * k, cy, size * k, turn));
  });
  const box = place(textBlock(s, 190, { center: true }), side + 40 * k, 250, W - side * 2 - 80 * k, H - 500), line = art('mat', 0, 0, 10, 10, '');
  root.append(line, cutout(0, W / 2 - 330 * k, H - 130, 170 * k, -8), cutout(3, W / 2 + 330 * k, 135, 150 * k, 10), cutout(4, W / 2 - 330 * k, 130, 140 * k), cutout(1, W / 2 + 330 * k, H - 130, 150 * k, 6), box);
  root.refit = () => {
    const head = box.querySelector('.title');
    if (!head) return line.remove();
    const w = Math.min(head.offsetWidth, W - side * 2 - 40), y = box.offsetTop + head.offsetTop + head.offsetHeight + 4;
    put(line, { x: W / 2 - w / 2, y, w, h: 22 });
    line.innerHTML = bookSvg(w, 22, `<path d="M6 13Q${n1(w * 0.3)} 4 ${n1(w * 0.55)} 11T${n1(w - 6)} 9" fill="none" stroke="#f0c945" stroke-width="11" stroke-linecap="round"/>`, false);
  };
  return true;
};
CENTERED.add('photobook');
NEAR.photobook = [0, 4];
