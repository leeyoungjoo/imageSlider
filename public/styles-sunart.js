'use strict';
// 음악 해돋이, 그림 해돋이, 해돋이 우주. 캐릭터는 friends.js, 해와 물결 종이는 styles-sunrise.js 의 것을 함께 쓴다

/* ---------- 음악 해돋이: 물결 테를 두른 무대에서 친구들이 연주한다 ---------- */

const NIGHT = '#3d0d91', LILAC = '#cb6ce6', ROSE = '#f3c3c8', LEMON = '#ffde05';
/** 지부마다 다른 무대. wall 바탕과 seed 바탕의 낱알, panel 글이 놓이는 판, floor 아래 바닥, sun 해의 위아래 색 */
const STAGES = [
  { wall: LILAC, seed: LEMON, panel: ROSE, floor: LEMON, sun: ['#ffe95a', '#ffb52e'], ray: '#ffd21a' },
  { wall: LEMON, seed: '#ffffff', panel: '#dc9bf0', floor: ROSE, sun: ['#fff08a', '#ffc21a'], ray: '#fff3a6' },
  { wall: ROSE, seed: LILAC, panel: LEMON, floor: LILAC, sun: ['#ffb45c', '#ff7f4d'], ray: '#ff9a55' },
  { wall: '#a583f2', seed: ROSE, panel: '#fff0b8', floor: LEMON, sun: ['#ffd24a', '#ff9d3a'], ray: '#ffc03a' },
];
/** 흩뿌린 낱알 무늬 */
function seedsWall(color, seed) {
  const m = 140, w = W + m * 2, h = H + m * 2, d = dice(seed * 37 + 5), step = 74;
  let out = '';
  for (let y = 0, r = 0; y < h; y += step * 0.8, r++) for (let x = r % 2 * step / 2; x < w; x += step) {
    const px = x + (d() - 0.5) * 24, py = y + (d() - 0.5) * 22, a = -0.35 + d() * 0.7, k = 9 + d() * 4;
    out += `M${n1(px)} ${n1(py)}l${n1(Math.sin(a) * k)} ${n1(Math.cos(a) * k)}`;
  }
  return art('bg paper', -m, -m, w, h, `<path d="${out}" stroke="${color}" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/>`);
}
/** 반원이 이어진 한 줄. 지금 자리에서 (dx, dy) 만큼 가며 진행 방향의 왼쪽으로 부푼다 */
const scallops = (dx, dy, size) => { const n = Math.max(1, Math.round(Math.hypot(dx, dy) / size)), r = n1(size * 0.54); return `a${r} ${r} 0 0 1 ${(dx / n).toFixed(2)} ${(dy / n).toFixed(2)}`.repeat(n); };
/** 글 쪽을 덮는 판. 사진 쪽 가장자리가 물결친다 */
function sidePanel(x, flip, color) {
  const m = 60, h = H + m * 2, w = (flip ? x : W - x) + 200 + m;
  return art('float ground', flip ? x - w + m : x - m, -m, w, h, `<path d="${flip ? `M0 0H${n1(w - m)}${scallops(0, h, 88)}H0Z` : `M${w} ${h}H${m}${scallops(0, -h, 88)}H${w}Z`}" fill="${color}"/>`);
}
const scallopFloor = (y, color) => art('float ground', -PADX, y - 60, W + PADX * 2, H - y + 190, `<path d="M0 60${scallops(W + PADX * 2, 0, 96)}V${H - y + 190}H0Z" fill="${color}"/>`);

/** 악기: [높이(너비 100 기준), 그림, 움직임] */
const INK = `stroke="${NIGHT}" stroke-linejoin="round" stroke-linecap="round"`;
const maraca = (x, turn, belly) => `<g transform="translate(${x} 0) rotate(${turn} 0 60)"><path d="M-4 58H4L6 126Q0 132-6 126Z" fill="${NIGHT}"/><path d="M-5 84H5M-5.500 106H5.500" stroke="#fff" stroke-width="4"/><ellipse cy="34" rx="26" ry="31" fill="${belly}"/><path d="M-25 26H25M-25 42H25" stroke="${NIGHT}" stroke-width="4"/><path d="M-24 40L-16 29L-8 40L0 29L8 40L16 29L24 40Z" fill="${LILAC}"/><g fill="${NIGHT}"><circle cx="-13" cy="52" r="3"/><circle cy="54" r="3"/><circle cx="13" cy="52" r="3"/></g></g>`;
const INSTRUMENTS = {
  guitar: [212, `<rect x="44" y="26" width="12" height="104" fill="${NIGHT}"/><path d="M45 40H55M45 54H55M45 68H55M45 82H55" stroke="${LEMON}" stroke-width="2.500"/><path d="M38 4H62L58 30H42Z" fill="#ff8fa6" ${INK} stroke-width="3"/><g fill="${NIGHT}"><circle cx="35" cy="10" r="3.500"/><circle cx="36" cy="20" r="3.500"/><circle cx="65" cy="10" r="3.500"/><circle cx="64" cy="20" r="3.500"/></g><path d="M50 98C66 92 80 102 79 118C78 130 70 134 76 142C92 154 94 170 88 184C80 204 64 208 50 206C36 208 20 204 12 184C6 170 8 154 24 142C30 134 22 130 21 118C20 102 34 92 50 98Z" fill="#fffdf6" ${INK} stroke-width="4"/><path d="M50 104C63 99 73 107 72 119C71 131 64 135 70 146C84 158 86 170 81 181C74 197 62 201 50 199Z" fill="${LILAC}" fill-opacity=".45"/><circle cx="50" cy="136" r="13" fill="${LEMON}" ${INK} stroke-width="4"/><circle cx="50" cy="136" r="7" fill="${NIGHT}"/><rect x="34" y="174" width="32" height="8" rx="3" fill="${NIGHT}"/><path d="M46.500 30V174M50 30V174M53.500 30V174" stroke="#c9b8ec" stroke-width="1.200"/>`, 'sway'],
  drum: [136, `<path d="M10 20C10 62 34 72 34 86C34 104 22 116 20 128Q50 140 80 128C78 116 66 104 66 86C66 72 90 62 90 20Z" fill="${LILAC}" ${INK} stroke-width="4"/><path d="M12 34Q50 52 88 34L86 46Q50 64 14 46Z" fill="#fff"/><path d="M14 45L24 38L32 51L42 43L50 55L58 43L68 51L76 38L86 45" fill="none" stroke="#ff7f9c" stroke-width="4.500" stroke-linejoin="round"/><path d="M36 82Q50 88 64 82L65 92Q50 98 35 92Z" fill="${LEMON}"/><path d="M26 112Q50 122 74 112L79 126Q50 137 21 126Z" fill="${NIGHT}"/><g fill="#fff"><circle cx="34" cy="122" r="2.600"/><circle cx="50" cy="125" r="2.600"/><circle cx="66" cy="122" r="2.600"/></g><ellipse cx="50" cy="19" rx="42" ry="14" fill="#fffdf6" ${INK} stroke-width="4"/><ellipse cx="50" cy="18" rx="30" ry="8" fill="${LEMON}"/>`, 'sway'],
  maracas: [134, maraca(28, -13, '#fffdf6') + maraca(74, 15, ROSE), 'orbit'],
  trumpet: [70, `<path d="M4 27H62" ${INK} stroke-width="13"/><path d="M4 27H62" stroke="${LEMON}" stroke-width="7" stroke-linecap="round"/><path d="M58 22C76 22 84 14 92 4V50C84 40 76 32 58 32Z" fill="${LEMON}" ${INK} stroke-width="3.500"/><ellipse cx="92" cy="27" rx="5.500" ry="23" fill="#ff8fa6" ${INK} stroke-width="3.500"/><rect x="22" y="27" width="40" height="28" rx="14" fill="none" stroke="${NIGHT}" stroke-width="13"/><rect x="22" y="27" width="40" height="28" rx="14" fill="none" stroke="${LEMON}" stroke-width="7"/><g ${INK} stroke-width="2.500" fill="#fffdf6"><rect x="29" y="18" width="7" height="42" rx="3"/><rect x="38.500" y="18" width="7" height="42" rx="3"/><rect x="48" y="18" width="7" height="42" rx="3"/></g><g fill="${NIGHT}"><rect x="28" y="10" width="9" height="6" rx="3"/><rect x="37.500" y="10" width="9" height="6" rx="3"/><rect x="47" y="10" width="9" height="6" rx="3"/></g>`, 'sway'],
  tambourine: [100, `<circle cx="50" cy="50" r="40" fill="#fffdf6" ${INK} stroke-width="4"/><circle cx="50" cy="50" r="30" fill="${ROSE}"/><path d="M50 30L55 44L70 45L58 54L62 68L50 60L38 68L42 54L30 45L45 44Z" fill="${LILAC}"/>${[20, 80, 140, 200, 260, 320].map((a) => `<g transform="rotate(${a} 50 50)"><ellipse cx="50" cy="8" rx="11" ry="6" fill="${LEMON}" ${INK} stroke-width="3"/></g>`).join('')}`, 'spin'],
  notes: [92, `<path d="M32 70V20L82 8V58" fill="none" stroke="${NIGHT}" stroke-width="7" stroke-linejoin="round"/><path d="M32 18L82 6V22L32 34Z" fill="${NIGHT}"/><ellipse cx="21" cy="72" rx="15" ry="12" fill="${LEMON}" ${INK} stroke-width="5" transform="rotate(-18 21 72)"/><ellipse cx="71" cy="60" rx="15" ry="12" fill="${LEMON}" ${INK} stroke-width="5" transform="rotate(-18 71 60)"/>`, 'orbit'],
  note: [130, `<path d="M56 98V8" stroke="${NIGHT}" stroke-width="9" stroke-linecap="round"/><path d="M56 8Q62 34 88 44Q84 62 76 68Q80 48 56 40Z" fill="${NIGHT}"/><ellipse cx="38" cy="102" rx="22" ry="17" fill="#ff8fa6" ${INK} stroke-width="6" transform="rotate(-18 38 102)"/>`, 'balloon'],
  spark: [100, '<path d="M50 4Q56 44 96 50Q56 56 50 96Q44 56 4 50Q44 44 50 4Z" fill="#fff"/>', 'twinkle'],
};
function instrument(name, cx, cy, size, turn = 0) {
  const [tall, inner, move] = INSTRUMENTS[name], h = size * tall / 100;
  return art(`float ${move}`, cx - size / 2, cy - h / 2, size, h, `<g transform="scale(${n1(size) / 100})">${inner}</g>`, turn);
}
/** 화면마다 다른 연주: [두 친구 사이의 악기와 크기 비율, 사진 위쪽 귀퉁이, 사진 아래쪽 귀퉁이] */
const SONGS = [['drum', 1, 'notes', 'guitar'], ['guitar', 0.72, 'note', 'tambourine'], ['tambourine', 0.9, 'notes', 'maracas'], ['maracas', 1.05, 'note', 'trumpet'], ['trumpet', 1.3, 'notes', 'drum']];
const SIZES = { guitar: 170, drum: 180, maracas: 190, trumpet: 230, tambourine: 170, notes: 150, note: 110 };
const TURNS = { guitar: 24, trumpet: -14 };
const stageOf = (root, s) => { const st = STAGES[(s.chapter || 0) % STAGES.length]; root.style.setProperty('--wall', st.wall); return st; };

LAYOUTS.sunmusic = (root, s, pic, ratio) => {
  const st = stageOf(root, s), n = s.order, flip = n % 2 === 1, narrow = W < 1600, e = 8, edge = [e, e, e, e], [lead, k, top, low] = SONGS[n % SONGS.length], pair = PAIRS[n % PAIRS.length];
  const face = { from: st.sun[0], to: st.sun[1], rays: st.ray, glow: '#fff6c4', face: true };
  const corner = (frame) => { // 사진 바깥 귀퉁이에서 고개를 내미는 악기. 사진보다 먼저 놓아 사진을 가리지 않는다
    const far = flip ? frame.x + frame.w : frame.x, o = flip ? 1 : -1;
    return [instrument(top, far + o * 60, frame.y + 90, SIZES[top], o * 8), instrument(low, far + o * 58, frame.y + frame.h - 90, SIZES[low], TURNS[low] ? o * TURNS[low] : o * 10)];
  };
  root.append(seedsWall(st.seed, n));
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) { // 넓은 사진: 아래 무대에 글과 친구들이 나란히
    const f = contain(ratio, W - 230 - e * 2, 670 - e * 2), frame = { x: (W - f.w) / 2 - e, y: 48 + (670 - f.h - e * 2) / 2, w: f.w + e * 2, h: f.h + e * 2 }, bw = narrow ? 360 : 440, mid = W - 50 - bw / 2;
    root.append(scallopFloor(790, st.panel), risingSun(mid, 900, bw * 0.2, face), scallopFloor(1010, st.floor), ...corner(frame), wavyMat(frame, 22, NIGHT, n), mounted('sheet', pic, { frame, edge }),
      ...pair.map((name, i) => friend(name, mid + (i ? 1 : -1) * bw * 0.33, 1052, narrow ? 190 : 215, { wide: bw * 0.38, flip: name === 'rabbit' && !i })),
      place(textBlock(s, 92, { center: true, row: true }), 60, 812, W - bw - 160, 190));
    return;
  }
  const pad = narrow ? 70 : 92, gap = narrow ? 84 : 110, side = narrow ? 380 : 490;
  const f = contain(ratio, W - pad * 2 - gap - side - e * 2, 880 - e * 2), fw = f.w + e * 2, fh = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - fw, 640), left = (W - fw - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: (H - fh) / 2 - 14, w: fw, h: fh }, tx = flip ? left : left + fw + gap, mid = tx + tw / 2 - out(flip) * 6;
  const h = Math.min(330, tw * 0.62), size = tw * 0.25 * k;
  root.append(sidePanel(flip ? tx + tw + gap * 0.3 : tx - gap * 0.3, flip, st.panel), risingSun(mid, 768, tw * 0.23, face), instrument('spark', mid - tw * 0.42, 640, 60), instrument('spark', mid + tw * 0.43, 700, 40),
    scallopFloor(972, st.floor), ...corner(frame), wavyMat(frame, 24, NIGHT, n), mounted('sheet', pic, { frame, edge }),
    ...pair.map((name, i) => friend(name, mid + (i ? 1 : -1) * tw * 0.31, 1048, h, { wide: tw * 0.42, flip: name === 'rabbit' && !i })),
    instrument(lead, mid, 1056 - size * INSTRUMENTS[lead][0] / 200, size, lead === 'trumpet' ? -10 : 0),
    place(textBlock(s, 122, { center: true }), tx, 54, tw, 768 - tw * 0.33 - 80));
};
/** 글 쪽이 화면의 어느 쪽인가 */
function out(flip) { return flip ? -1 : 1; }
PAGES.sunmusic = (root, s) => {
  const st = stageOf(root, s), pw = Math.min(1500, W * 0.68), x = (W - pw) / 2, ph = 560, h = Math.min(330, W * 0.18);
  // 위에서 드리운 무대 막. 아랫단이 물결치고 노란 단이 한 겹 비친다
  const drape = (dy, color) => `<path d="M0 0H${pw}V${ph + dy - 60}${scallops(-pw, 0, pw / 9)}Z" fill="${color}"/>`;
  root.append(seedsWall(st.seed, 1), risingSun(W / 2, 806, 170, { from: st.sun[0], to: st.sun[1], rays: st.ray, glow: '#fff6c4', face: true }), scallopFloor(930, st.floor), art('float ground', x, 0, pw, ph + 120, drape(30, NIGHT) + drape(6, st.panel)),
    instrument('guitar', W * 0.915, 740, W * 0.1, 22), instrument('maracas', W * 0.075, 760, W * 0.11, -6), instrument('notes', x * 0.52, 230, x * 0.62, -8), instrument('note', W - x * 0.5, 230, x * 0.46, 8),
    instrument('spark', x * 0.24, 430, 70), instrument('spark', W - x * 0.2, 450, 54), instrument('spark', x * 0.86, 96, 48),
    ...['bear', 'rabbit', 'lion', 'raccoon'].map((name, i) => friend(name, W * [0.2, 0.345, 0.655, 0.8][i], 1050, h * (name === 'rabbit' ? 1.1 : 1), { wide: W * 0.135 })),
    instrument('drum', W / 2, 978, 142), instrument('tambourine', W * 0.27, 1010, 104, -8), instrument('trumpet', W * 0.728, 1010, 150, -12));
  root.append(place(textBlock(s, 158, { center: true }), x + 70, 44, pw - 140, ph - 110));
  return true;
};

/* ---------- 그림 해돋이: 모눈종이에 크레용으로 그린 아침 ---------- */

const SEA = '#0f9f98', NAVY = '#163f47', CORAL = '#ff5b3a', PINK = '#ff5f8d', GRAPE = '#b13fb0', SUNNY_Y = '#fbcf07';
/** 지부마다 다른 크레용. blob 귀퉁이 색 면과 rim 그 테두리, hill 언덕, say 설명 글자 */
const CRAYONS = [
  { blob: GRAPE, rim: SUNNY_Y, hill: SEA, say: '#e0386c' },
  { blob: SEA, rim: '#ff8a5c', hill: '#ff83a6', say: '#0b7f7a' },
  { blob: PINK, rim: SEA, hill: SUNNY_Y, say: '#9a2f9a' },
  { blob: '#ff7a4d', rim: GRAPE, hill: '#5fbf6a', say: '#d3401f' },
];
let waxTile = null;
/** 크레용이 종이 결에 걸려 비는 자리. 한 번만 만들어 두고 어디에나 겹쳐 쓴다 */
function wax() {
  if (waxTile) return waxTile;
  const n = 420, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), data = g.createImageData(n, n), { at, f } = blotch(23);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x * 0.94 + y * 0.34, v = y * 0.94 - x * 0.34 + 200; // 비스듬히 그은 결
    const k = 0.34 * at(x, y) + 0.36 * f(u / 2.2 + 90, v / 5 + 90) + 0.42 * f(u / 34 + 90, v / 46 + 90);
    data.data[(y * n + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (k - 0.7) * 7));
  }
  g.putImageData(data, 0, 0);
  return (waxTile = c);
}
/**
 * 크레용 그림. parts 는 [path, 칠, 선, 선 굵기] 를 뒤에서부터. unit 은 path 의 너비 기준.
 * 칠은 선에서 조금 비켜나고, 결 사이로 옅은 색이 비친다. 움직일 때마다 새로 그리지 않도록 그림 한 장으로 굳힌다
 */
function crayon(cls, x, y, w, h, parts, { unit = 100, turn = 0, mirror = false } = {}) {
  const res = 1.4, m = 16, k = w / unit * res, cw = Math.ceil((w + m * 2) * res), ch = Math.ceil((h + m * 2) * res);
  const make = () => Object.assign(document.createElement('canvas'), { width: cw, height: ch }), c = make(), g = c.getContext('2d'), layer = make(), l = layer.getContext('2d');
  parts.forEach(([d, fill, stroke, sw = 3.4], i) => {
    const p = new Path2D(d);
    for (const [color, isLine] of [[fill, false], [stroke, true]]) {
      if (!color) continue;
      const plain = color.endsWith('!'), ink = plain ? color.slice(0, -1) : color; // 느낌표가 붙은 색은 결 없이 칠한다
      const move = isLine ? 0 : 1.1 / k * res;
      const draw = (q) => { q.setTransform(k, 0, 0, k, m * res + move * k, m * res - move * k); q.fillStyle = q.strokeStyle = ink; q.lineWidth = sw; q.lineJoin = q.lineCap = 'round'; if (isLine) q.stroke(p); else q.fill(p); };
      if (plain) { draw(g); continue; }
      if (!isLine) { draw(g); g.fillStyle = 'rgba(255,250,238,.5)'; g.fill(p); }
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = 'source-over';
      l.clearRect(0, 0, cw, ch);
      draw(l);
      l.setTransform(1, 0, 0, 1, i * 97 % 400, i * 61 % 400);
      l.globalCompositeOperation = 'destination-out';
      l.globalAlpha = isLine ? 0.45 : 0.95;
      l.fillStyle = l.createPattern(wax(), 'repeat');
      l.fillRect(-420, -420, cw + 840, ch + 840);
      l.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(layer, 0, 0);
    }
  });
  const n = place(el(`art ${cls}`), x, y, w, h), pic = forExport ? Object.assign(new Image(), { src: c.toDataURL() }) : c;
  pic.style.cssText = `position:absolute;left:${-m}px;top:${-m}px;width:${w + m * 2}px;height:${h + m * 2}px${mirror ? ';transform:scaleX(-1)' : ''}`;
  n.append(pic);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  return n;
}
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const oval = (cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => `${n1(cx + u * c - v * s)} ${n1(cy + u * s + v * c)}`; return `M${p(-rx, 0)}C${p(-rx, -ry * 1.3)} ${p(rx, -ry * 1.3)} ${p(rx, 0)}C${p(rx, ry * 1.3)} ${p(-rx, ry * 1.3)} ${p(-rx, 0)}Z`; };
/** 낙서들: [높이(너비 100 기준), 조각] */
const DOODLES = {
  tulip: [128, [['M48 74Q46 100 50 124', null, NAVY, 4], [oval(29, 104, 21, 9, 0.6), '#2f9a4d', NAVY], [oval(72, 102, 21, 9, -0.6), '#2f9a4d', NAVY], ['M16 20L34 34L50 8L64 34L86 18Q92 78 50 78Q10 78 16 20Z', '#f2352b', NAVY], [`${dot(38, 48, 2.8)}${dot(62, 48, 2.8)}`, `${NAVY}!`], ['M40 58Q50 68 60 58', null, `${NAVY}!`, 3]]],
  puff: [138, [['M38 84L30 126L16 130M60 84L66 130H82', null, NAVY, 11], ['M38 84L30 126L16 130M60 84L66 130H82', null, `${SUNNY_Y}!`, 5.5], ['M30 80C12 84 4 66 14 54C2 42 12 22 28 26C32 6 60 4 66 20C84 14 98 32 88 48C100 60 88 82 70 78C62 94 38 94 30 80Z', SEA, NAVY], [`${dot(42, 34, 2.8)}${dot(62, 34, 2.8)}`, `${NAVY}!`], ['M32 46Q52 56 74 44Q72 72 52 70Q36 68 32 46Z', '#fffdf6!', `${NAVY}!`, 3.2], ['M42 65Q54 56 64 66Q54 73 42 65Z', `${PINK}!`]]],
  pot: [142, [['M50 100L42 14', null, NAVY, 4], [oval(38, 16, 20, 11, -1.9), SUNNY_Y, NAVY], [oval(24, 48, 20, 10, 0.35), SUNNY_Y, NAVY], [oval(66, 38, 20, 10, -0.75), SUNNY_Y, NAVY], [oval(26, 78, 18, 9, 0.3), SUNNY_Y, NAVY], [oval(70, 70, 19, 10, -0.55), SUNNY_Y, NAVY], ['M10 96H92Q88 138 50 138Q14 138 10 96Z', CORAL, NAVY], ['M34 108q4 5 8 0M58 108q4 5 8 0M36 120Q50 130 64 120', null, `${NAVY}!`, 3]]],
  star: [104, [['M50 8Q56 30 64 34Q82 32 94 40Q80 54 74 62Q82 82 80 94Q62 88 50 78Q36 90 20 94Q20 76 26 62Q12 52 6 38Q22 34 36 34Q42 20 50 8Z', PINK, NAVY], [`${dot(40, 46, 6)}${dot(60, 46, 6)}`, '#fffdf6!', `${NAVY}!`, 2.4], [`${dot(41, 47, 2.6)}${dot(59, 47, 2.6)}`, `${NAVY}!`], ['M43 60Q50 67 57 60', null, `${NAVY}!`, 3]]],
  curl: [92, [['M8 84C30 84 40 60 30 44C20 30 6 44 18 54C36 66 62 50 56 30C50 14 34 26 46 38C62 50 88 34 92 8', null, CORAL, 14], ['M8 84C30 84 40 60 30 44C20 30 6 44 18 54C36 66 62 50 56 30C50 14 34 26 46 38C62 50 88 34 92 8', null, '#a45cd6!', 9]]],
  burst: [100, [[[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 4 + 0.2, x = Math.cos(a) * 42, y = Math.sin(a) * 42; return `M${n1(50 - x)} ${n1(50 - y)}L${n1(50 + x)} ${n1(50 + y)}`; }).join(''), null, SUNNY_Y, 17], [[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 4 + 0.2, x = Math.cos(a) * 42, y = Math.sin(a) * 42; return `M${n1(50 - x)} ${n1(50 - y)}L${n1(50 + x)} ${n1(50 + y)}`; }).join(''), null, PINK, 11]]],
  bow: [62, [['M6 58A44 44 0 0 1 94 58H78A28 28 0 0 0 22 58Z', CORAL, NAVY], ['M22 58A28 28 0 0 1 78 58H64A14 14 0 0 0 36 58Z', SUNNY_Y, NAVY]]],
};
function doodle(name, cx, cy, size, turn = 0, mirror = false) {
  const [tall, parts] = DOODLES[name], h = size * tall / 100;
  return crayon('float boil', cx - size / 2, cy - h / 2, size, h, parts, { turn, mirror });
}
/** 크레용으로 칠한 해. 들쭉날쭉한 햇살과 웃는 얼굴 */
function crayonSun(cx, cy, r) {
  const rays = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2 + 0.1, p = (q, k) => `${n1(50 + Math.cos(q) * k)} ${n1(50 + Math.sin(q) * k)}`; return `M${p(a - 0.13, 35)}L${p(a, i % 2 ? 48 : 43)}L${p(a + 0.13, 35)}Z`; }).join(''), w = r * 100 / 31;
  return crayon('float sunup', cx - w / 2, cy - w / 2, w, w, [[rays, CORAL, CORAL, 2], [dot(50, 50, 31), SUNNY_Y, NAVY, 2], ['M35 43q4 -5 8 0M57 43q4 -5 8 0', null, `${NAVY}!`, 2], ['M39 52Q50 57 61 52Q59 67 50 67Q41 67 39 52Z', '#fffdf6!', `${NAVY}!`, 1.8], ['M44 63Q50 58 56 63Q50 69 44 63Z', `${PINK}!`], [`${dot(31, 51, 3.4)}${dot(69, 51, 3.4)}`, '#ff9a6b!']]);
}
/** 화면 끝까지 이어진 크레용 언덕 */
function crayonHill(y, color, seed) {
  const w = W + PADX * 2, h = H - y + 60, top = hill(54, seed, 3.2)(w);
  return crayon('float ground', -PADX, y, w, h, [[`${top}V${h}H0Z`, color], [top, null, NAVY, 7]], { unit: w });
}
/** 귀퉁이를 물들이는 물감 자국 */
function cornerBlob(color, rim, right, low, size) {
  const d = 'M-14 -14H98C98 10 84 12 72 9C58 6 52 14 52 28C52 42 40 46 28 42C14 40 14 56 10 64C6 74 -4 78 -14 78Z', h = size * 0.82, n = crayon('float ground', 0, 0, size, h, [[d, color, rim, 3]]);
  Object.assign(n.style, { left: `${right ? W - size : 0}px`, top: `${low ? H - h : 0}px`, transform: `scale(${right ? -1 : 1}, ${low ? -1 : 1})` });
  return n;
}
/** 모눈종이. 선은 종이 가장자리에 조금 못 미쳐 끝난다 */
function gridPaper() {
  const x = 84, y = 92, w = W - x * 2, h = H - y * 2, step = 64;
  let d = '';
  for (let i = step; i < w; i += step) d += `M${i} 0V${h}`;
  for (let i = step; i < h; i += step) d += `M0 ${i}H${w}`;
  return art('bg paper', x, y, w, h, `<path d="${d}" stroke="#f3b9aa" stroke-opacity=".75" stroke-width="2.500"/>`);
}
/** 글을 담는 흰 종이. 가장자리가 구름처럼 둥글둥글하고, 글 크기가 정해진 뒤 그 높이에 맞춘다 */
function puffCard(root, box, r) {
  const card = art('board', 0, 0, W, H, '');
  root.append(card, put(box, { x: r.x + 54, y: r.y + 54, w: r.w - 108, h: r.h - 108 }));
  root.refit = () => {
    const parts = [...box.children], from = box.offsetTop + Math.min(...parts.map((n) => n.offsetTop)) - 44, to = box.offsetTop + Math.max(...parts.map((n) => n.offsetTop + n.offsetHeight)) + 44;
    const x = r.x + 22, w = r.w - 44, h = to - from, q = 26, size = 66;
    const d = `M${n1(x + q)} ${n1(from)}${scallops(w - q * 2, 0, size)}${scallops(q, q, 99)}${scallops(0, h - q * 2, size)}${scallops(-q, q, 99)}${scallops(-(w - q * 2), 0, size)}${scallops(-q, -q, 99)}${scallops(0, -(h - q * 2), size)}${scallops(q, -q, 99)}Z`;
    card.firstElementChild.innerHTML = `<path d="${d}" transform="translate(5 9)" fill="#d9a48f" fill-opacity=".3"/><path d="${d}" fill="#fff"/>`;
  };
}
/** 화면마다 다른 낙서: [사진 위쪽 귀퉁이, 사진 아래쪽 귀퉁이, 글 쪽 가장자리] */
const SKETCHES = [['curl', 'tulip', 'burst'], ['star', 'pot', 'bow'], ['burst', 'puff', 'star'], ['bow', 'tulip', 'curl'], ['puff', 'star', 'burst'], ['curl', 'pot', 'star']];
const FRAMES = [SEA, PINK, SUNNY_Y, '#a45cd6', CORAL];
/** 사진을 두른 크레용 테두리 */
function crayonFrame(frame, color, seed) {
  const m = 26, w = frame.w + m * 2, h = frame.h + m * 2, d = dice(seed * 13 + 7), j = () => (d() - 0.5) * 9, a = 12;
  const p = `M${n1(a + 22)} ${n1(a + j())}L${n1(w / 2)} ${n1(a + j())}L${n1(w - a - 22)} ${n1(a + j())}Q${n1(w - a)} ${a} ${n1(w - a + j())} ${n1(a + 24)}L${n1(w - a + j())} ${n1(h / 2)}L${n1(w - a + j())} ${n1(h - a - 24)}Q${n1(w - a)} ${n1(h - a)} ${n1(w - a - 24)} ${n1(h - a + j())}L${n1(w / 2)} ${n1(h - a + j())}L${n1(a + 24)} ${n1(h - a + j())}Q${a} ${n1(h - a)} ${n1(a + j())} ${n1(h - a - 24)}L${n1(a + j())} ${n1(h / 2)}L${n1(a + j())} ${n1(a + 24)}Q${a} ${a} ${n1(a + 22)} ${n1(a)}Z`;
  return crayon('mat', frame.x - m, frame.y - m, w, h, [[p, color, color, 20]], { unit: w });
}
const setOf = (root, s) => { const c = CRAYONS[(s.chapter || 0) % CRAYONS.length]; root.style.setProperty('--say', c.say); return c; };

LAYOUTS.sundraw = (root, s, pic, ratio) => {
  const c = setOf(root, s), n = s.order, flip = n % 2 === 1, narrow = W < 1600, e = 8, edge = [e, e, e, e], [top, low, tiny] = SKETCHES[n % SKETCHES.length], pair = PAIRS[n % PAIRS.length], color = FRAMES[n % FRAMES.length];
  const corner = (frame) => { const far = flip ? frame.x + frame.w : frame.x, o = flip ? 1 : -1; return [doodle(top, far + o * 56, frame.y + 80, 180, o * 8, flip), doodle(low, far + o * 58, frame.y + frame.h - 110, 170, o * -6)]; };
  root.append(gridPaper());
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) {
    const f = contain(ratio, W - 230 - e * 2, 680 - e * 2), frame = { x: (W - f.w) / 2 - e, y: 52 + (680 - f.h - e * 2) / 2, w: f.w + e * 2, h: f.h + e * 2 }, bw = narrow ? 350 : 430, mid = W - 46 - bw / 2;
    root.append(cornerBlob(c.blob, c.rim, false, false, 380), crayonSun(mid, 900, bw * 0.23), crayonHill(1000, c.hill, n + 1), ...corner(frame), crayonFrame(frame, color, n), mounted('sheet', pic, { frame, edge }),
      ...pair.map((name, i) => friend(name, mid + (i ? 1 : -1) * bw * 0.29, 1056, narrow ? 185 : 210, { wide: bw * 0.42, flip: name === 'rabbit' && !i })));
    puffCard(root, textBlock(s, 84, { center: true, row: true }), { x: 40, y: 776, w: W - bw - 120, h: 276 });
    return;
  }
  const pad = narrow ? 66 : 88, gap = narrow ? 60 : 80, side = narrow ? 390 : 510;
  const f = contain(ratio, W - pad * 2 - gap - side - e * 2, 880 - e * 2), fw = f.w + e * 2, fh = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - fw, 660), left = (W - fw - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: (H - fh) / 2 - 10, w: fw, h: fh }, o = out(flip), tx = (flip ? left : left + fw + gap) + o * 26, mid = tx + tw / 2, r = Math.min(150, tw * 0.25);
  root.append(cornerBlob(c.blob, c.rim, !flip, false, 330), crayonSun(mid, 838, r), crayonHill(938, c.hill, n + 1), ...corner(frame), crayonFrame(frame, color, n), mounted('sheet', pic, { frame, edge }),
    doodle(tiny, mid + o * tw * 0.4, 730, 96, 10), ...pair.map((name, i) => friend(name, mid + (i ? 1 : -1) * tw * 0.3, 1050, Math.min(300, tw * 0.56), { wide: tw * 0.42, flip: name === 'rabbit' && !i })));
  puffCard(root, textBlock(s, 116, { center: true }), { x: tx, y: 44, w: tw, h: 838 - r * 1.5 - 60 });
};
PAGES.sundraw = (root, s) => {
  const c = setOf(root, s), cw = Math.min(1360, W * 0.64), x = (W - cw) / 2, h = Math.min(320, W * 0.175), g = Math.min(230, x * 0.62);
  root.append(gridPaper(), cornerBlob(c.blob, c.rim, false, false, Math.min(560, W * 0.3)), crayonSun(W / 2, 806, 175), crayonHill(910, c.hill, 2),
    doodle('curl', W - x * 0.5, 150, g * 1.3, 10, true), doodle('star', W - x * 0.42, 500, g, 6), doodle('puff', x * 0.46, 560, g * 1.05, -4),
    doodle('tulip', W * 0.065, 940, 180, -5), doodle('pot', W * 0.935, 930, 190, 5),
    ...['monkey', 'mouse', 'tiger', 'rabbit'].map((name, i) => friend(name, W * [0.195, 0.345, 0.655, 0.805][i], 1052, h * (name === 'rabbit' ? 1.1 : 1), { wide: W * 0.14 })));
  puffCard(root, textBlock(s, 156, { center: true }), { x, y: 40, w: cw, h: 580 });
  return true;
};

/* ---------- 해돋이 우주: 천천히 도는 지구와 달 위에서 해돋이를 맞는다 ---------- */

const SPACE = '#203864', PALE = '#e3e9ed', AMBER = '#ffb800', AIR = '#7fc3da', LEAF = '#5fb878', BLUSH = '#ff7038';
/** 테두리가 매끄럽게 울퉁불퉁한 덩어리. 땅덩이와 달의 얼룩에 쓴다 */
function lump(cx, cy, r, seed, rough = 1) {
  let d = '';
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, k = r * (1 + rough * (0.2 * Math.sin(a * 2 + seed) + 0.13 * Math.sin(a * 3 + seed * 2.3) + 0.08 * Math.sin(a * 5 + seed * 1.7))); d += `${i ? 'L' : 'M'}${n1(cx + Math.cos(a) * k)} ${n1(cy + Math.sin(a) * k * 0.86)}`; }
  return `${d}Z`;
}
/** 견본처럼 선이 색에서 조금 비켜난 그림 */
const inked = (d, fill, r) => `<path d="${d}" fill="${fill}"/><path d="${d}" transform="translate(${n1(r * 0.012 + 2)} ${n1(r * 0.008 + 1.500)})" fill="none" stroke="${SPACE}" stroke-width="${n1(1.6 + r * 0.003)}"/>`;
/** 지구나 달 한 덩이. move 는 움직임 이름 */
function planet(kind, cx, cy, r, seed, move) {
  const id = `sun${++sunNo}`, d = dice(seed * 53 + 11), earth = kind === 'earth', base = { earth: '#5aa9e0', moon: '#ffe3a0', bluemoon: AIR }[kind];
  let on = '';
  if (earth) { // 보이는 곳은 대개 가장자리라 둘레에 고루 놓는다
    const many = r > 800 ? 20 : r > 200 ? 10 : 6, size = many > 6 ? 2.3 / many : 0.19;
    for (let i = 0; i < many; i++) { const a = (i + d() * 0.4) / many * Math.PI * 2, k = r * (many > 6 ? 0.98 - size * (0.5 + d() * 0.6) : 0.66 + d() * 0.16); on += inked(lump(r + Math.cos(a) * k, r + Math.sin(a) * k, r * size * (0.75 + d() * 0.4), seed + i * 1.9), i % 2 ? LEAF : '#7dbb52', r); }
    on += inked(lump(r * 1.02, r * 0.96, r * 0.24, seed + 4), LEAF, r);
  } else for (let i = 0; i < 11; i++) { // 달의 우묵한 자리: 옅은 얼룩과 반만 그은 선
    const a = i * 2.4 + d(), k = r * Math.sqrt((i + 0.7) / 11) * 0.88, x = r + Math.cos(a) * k, y = r + Math.sin(a) * k, q = r * (0.05 + d() * 0.07);
    on += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(q)}" fill="${kind === 'moon' ? '#f6cd79' : '#69b1cb'}"/><path d="M${n1(x - q)} ${n1(y)}A${n1(q)} ${n1(q)} 0 0 0 ${n1(x + q * 0.7)} ${n1(y + q * 0.7)}" fill="none" stroke="${SPACE}" stroke-width="${n1(1.6 + r * 0.004)}" stroke-linecap="round"/>`;
  }
  return art(`float ${move}`, cx - r, cy - r, r * 2, r * 2, `<clipPath id="${id}"><circle cx="${n1(r)}" cy="${n1(r)}" r="${n1(r)}"/></clipPath><g clip-path="url(#${id})"><circle cx="${n1(r)}" cy="${n1(r)}" r="${n1(r)}" fill="${base}"/>${on}</g>`);
}
/** 뾰족한 햇살과 큰 눈을 가진 해 */
function spaceSun(cx, cy, r, glow) {
  const R = r * 1.9, n = 17, id = `sun${++sunNo}`;
  const rays = Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI - Math.PI / 2, k = i % 2 ? r * 1.18 : r * 1.58; return `${i ? 'L' : 'M'}${n1(R + Math.cos(a) * k)} ${n1(R + Math.sin(a) * k)}`; }).join('');
  const eye = (x) => `<ellipse cx="${x}" cy="-18" rx="17" ry="25" fill="#fff"/><ellipse cx="${x + 4}" cy="-15" rx="10" ry="18" fill="#1d2233"/><circle cx="${x + 7}" cy="-23" r="4" fill="#fff"/>`;
  return art('float sunup', cx - R, cy - R, R * 2, R * 2, `<radialGradient id="${id}"><stop offset=".6" stop-color="${AMBER}" stop-opacity="${glow}"/><stop offset="1" stop-color="${AMBER}" stop-opacity="0"/></radialGradient><circle cx="${n1(R)}" cy="${n1(R)}" r="${n1(R)}" fill="url(#${id})"/><path d="${rays}Z" fill="${AMBER}" stroke="${AMBER}" stroke-width="${n1(r * 0.05)}" stroke-linejoin="round"/><circle cx="${n1(R)}" cy="${n1(R)}" r="${n1(r)}" fill="${BLUSH}"/><g transform="translate(${n1(R)} ${n1(R)}) scale(${n1(r) / 100})">${eye(-29)}${eye(25)}<g fill="none" stroke="#1d2233" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-2 -2L-6 16H4"/><path d="M-32 28Q0 60 32 28"/></g><g fill="#ffb08a" fill-opacity=".8"><ellipse cx="-56" cy="18" rx="13" ry="8"/><ellipse cx="54" cy="18" rx="13" ry="8"/></g></g>`);
}
/** 네 갈래로 반짝이는 별 */
const spaceStar = (x, y, r, color = AMBER) => art('float twinkle', x - r, y - r, r * 2, r * 2, `<path d="M${r} 0Q${n1(r * 1.14)} ${n1(r * 0.86)} ${r * 2} ${r}Q${n1(r * 1.14)} ${n1(r * 1.14)} ${r} ${r * 2}Q${n1(r * 0.86)} ${n1(r * 1.14)} 0 ${r}Q${n1(r * 0.86)} ${n1(r * 0.86)} ${r} 0Z" fill="${color}"/>`, 12);
/** 밤하늘에는 별, 낮 하늘에는 구름. 글 자리(box)는 비워 둔다 */
function spaceSky(seed, night, box) {
  const d = dice(seed * 41 + 9), list = [], clear = (x, y, m) => x < box[0] - m || x > box[0] + box[2] + m || y < box[1] - m || y > box[1] + box[3] + m;
  if (!night) return [cloud(box[0] + box[2] * 0.1, 640, 210), cloud(box[0] + box[2] * 0.94, 720, 170)];
  let dots = '';
  for (let i = 0; i < 46; i++) { const x = d() * W, y = d() * H, r = 2.5 + d() * 3.5; if (clear(x, y, 14)) dots += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${i % 3 ? AMBER : '#fff'}" fill-opacity=".9"/>`; }
  for (let i = 0; i < 40 && list.length < 7; i++) { const x = d() * W, y = 30 + d() * 760; if (clear(x, y, 34)) list.push(spaceStar(x, y, 13 + d() * 13)); }
  return [art('bg paper', 0, 0, W, H, dots), ...list];
}
/** 별 위에 선 친구들. 둥근 땅을 따라 발끝 높이가 달라진다 */
const standOn = (names, cx, cy, r, gap, h, wide) => names.map((name, i) => { const x = cx + gap[i]; return friend(name, x, cy - Math.sqrt(r * r - gap[i] ** 2) + 14, name === 'rabbit' ? h * 1.08 : h, { wide, flip: name === 'rabbit' && gap[i] < 0 }); });
const MATS = [AMBER, AIR, LEAF, '#ff9a78'];

LAYOUTS.sunspace = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 1, narrow = W < 1600, night = Boolean(s.sub), e = 10, edge = [e, e, e, e], pair = PAIRS[n % PAIRS.length], home = n % 3 === 1 ? (night ? 'moon' : 'bluemoon') : 'earth', guest = home === 'earth' ? (night ? 'moon' : 'bluemoon') : 'earth';
  root.classList.add(night ? 'night' : 'day');
  const mat = (f) => art('mat', f.x - 24, f.y - 24, f.w + 48, f.h + 48, `<rect x="${flip ? 38 : 10}" y="38" width="${n1(f.w)}" height="${n1(f.h)}" rx="24" fill="${MATS[n % MATS.length]}"/>`);
  const visitor = (f) => planet(guest, flip ? f.x + f.w - 10 : f.x + 10, f.y + 44, narrow ? 92 : 112, n + 3, 'sway'); // 사진 뒤에서 고개를 내민 손님 별
  if (ratio > 2.1 || (ratio >= 1.55 && narrow)) { // 넓은 사진: 아래에 글과 별이 나란히
    const f = contain(ratio, W - 230 - e * 2, 690 - e * 2), frame = { x: (W - f.w) / 2 - e, y: 46 + (690 - f.h - e * 2) / 2, w: f.w + e * 2, h: f.h + e * 2 }, bw = narrow ? 360 : 440, mid = W - 60 - bw / 2, r = bw * 0.78, cy = 1000 + r;
    const box = [60, 806, W - bw - 170, 220];
    root.append(...spaceSky(n, night, box).filter((x) => night || !x.classList.contains('cloud')), spaceSun(mid, 896, bw * 0.17, night ? 0.45 : 0.3), planet(home, mid, cy, r, n + 1, 'globe'), visitor(frame), mat(frame), mounted('sheet', pic, { frame, edge }),
      ...standOn(pair, mid, cy, r, [-bw * 0.32, bw * 0.32], narrow ? 180 : 205, bw * 0.38), place(textBlock(s, 96, { center: true, row: true }), ...box));
    return;
  }
  const pad = narrow ? 72 : 96, gap = narrow ? 70 : 96, side = narrow ? 390 : 500;
  const f = contain(ratio, W - pad * 2 - gap - side - e * 2, 884 - e * 2), fw = f.w + e * 2, fh = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - fw, 660), left = (W - fw - gap - tw) / 2;
  const frame = { x: flip ? left + tw + gap : left, y: (H - fh) / 2 - 8, w: fw, h: fh }, tx = flip ? left : left + fw + gap, mid = tx + tw / 2, r = tw * 0.86, cy = 944 + r, sr = Math.min(140, tw * 0.21);
  const box = [tx, 54, tw, 770 - sr * 1.5 - 90];
  root.append(...spaceSky(n, night, box), spaceSun(mid, 780, sr, night ? 0.45 : 0.3), planet(home, mid, cy, r, n + 1, 'globe'), visitor(frame), mat(frame), mounted('sheet', pic, { frame, edge }),
    ...standOn(pair, mid, cy, r, [-tw * 0.31, tw * 0.31], Math.min(310, tw * 0.58), tw * 0.42), place(textBlock(s, 122, { center: true }), ...box));
};
PAGES.sunspace = (root, s) => {
  root.classList.add('night');
  const r = W * 0.62, cy = 872 + r, h = Math.min(310, W * 0.17), box = [W * 0.2, 60, W * 0.6, 470], m = W * 0.105;
  root.append(...spaceSky(3, true, box), planet('moon', m * 0.62, 150, m, 2, 'sway'), planet('bluemoon', W - m * 0.55, 420, m * 0.62, 6, 'sway'), spaceSun(W / 2, 778, 158, 0.5), planet('earth', W / 2, cy, r, 5, 'globe'),
    ...standOn(['lion', 'monkey', 'rabbit', 'bear'], W / 2, cy, r, [-0.32, -0.175, 0.175, 0.32].map((k) => k * W), h, W * 0.14), place(textBlock(s, 160, { center: true }), ...box));
  return true;
};
