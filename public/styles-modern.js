'use strict';
// 현대미술 유리: 알갱이가 고운 청록과 자홍 그라데이션 위에 녹아내린 유리와 무지갯빛 조각을 띄우고, 글은 검은 띠에 얹는다.
// 유리 그림은 modern-art.js 에 들어 있다
(() => {
/** 떠다니는 유리 조각. (cx, cy) 가 가운데 */
function glassArt(name, cx, cy, size, turn = 0) {
  const n = place(el('art float holo'), cx - size / 2, cy - size / 2, size, size);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  n.append(Object.assign(new Image(), { src: MODERN[name], alt: '' }));
  return n;
}
function gallery() {
  const grain = el('bg grain');
  grain.style.backgroundImage = `url(${MODERN.grain})`;
  return [el('bg'), ...['one', 'two', 'three'].map((c) => place(el(`bg drift ${c}`), W / 2 - 900, -240, 1800, H + 480)), grain];
}
const spark = (cx, cy, r, points = 8) => {
  const d = Array.from({ length: points * 2 }, (_, i) => { const a = i / points * Math.PI, q = i % 2 ? 0.42 : i % 4 ? 0.74 : 1; return `${n1(r + Math.sin(a) * r * q)} ${n1(r - Math.cos(a) * r * q)}`; });
  return art('float twinkle', cx - r, cy - r, r * 2, r * 2, `<path d="M${d.join('L')}Z" fill="#fff"/>`);
};
/** 물결치는 흑백 체크무늬 바닥. 오른쪽이 높다 */
function checker(top, rise) {
  const over = 100, w = W + over * 2, h = H - top + 140, cols = Math.round(w / 74), rows = 9;
  const at = (i, j) => {
    const u = i / cols, v = j / rows, hill = rise * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, u * 1.15))) + 34 * Math.sin(u * 9 + 0.6);
    return `${n1(u * w + 34 * Math.sin(v * 5 + u * 7))} ${n1(rise + 50 - hill + (h - rise - 50 + hill) * v ** 1.25 + 16 * Math.sin(u * 14 + v * 4) * v)}`;
  };
  let edge = '', dark = '';
  for (let i = 0; i <= cols; i++) edge += `${i ? 'L' : 'M'}${at(i, 0)}`;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2) dark += `M${at(i, j)}L${at(i + 1, j)}L${at(i + 1, j + 1)}L${at(i, j + 1)}Z`;
  return art('float tide back stage', -over, top, w, h, `<path d="${edge}V${h}H0Z" fill="#fff"/><path d="${dark}" fill="#0b0a10"/>`);
}
/** 부제목을 검은 띠에 얹는다. 짧으면 낱말 묶음마다 엇갈려 기울인 띠, 길면 줄마다 이어지는 띠 */
function banded(box, scatter) {
  const sub = box.querySelector('.sub');
  if (!sub) return box;
  const text = sub.textContent;
  if (!scatter || text.length > 34 || text.includes('\n')) {
    const band = el('band', 'span');
    band.textContent = text;
    sub.replaceChildren(band);
    return box;
  }
  const groups = [];
  for (const w of text.split(/\s+/)) {
    const last = groups.at(-1);
    if (last && (last.length < 6 || w.length < 3)) groups[groups.length - 1] = `${last} ${w}`;
    else groups.push(w);
  }
  sub.classList.add('scatter');
  sub.replaceChildren(...groups.flatMap((g, i) => {
    const chip = el('chip', 'span');
    chip.textContent = g;
    chip.style.transform = `rotate(${[-2.4, 1.8, -1.4][i % 3]}deg)`;
    return i ? [' ', chip] : [chip];
  }));
  return box;
}

/** 화면마다 다른 유리: [글 아래에 놓는 큰 것, 사진 뒤 모서리로 내미는 것, 반대편 모서리에 걸치는 것] */
const SETS = [['bloom', 'drip', 'bead'], ['shard', 'fork', 'drip'], ['ring', 'bead', 'fork'], ['fork', 'shard', 'bead'], ['bloom', 'ring', 'drip'], ['shard', 'drip', 'fork']];

LAYOUTS.modernglass = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 1, long = (s.sub || '').length, [big, back, far] = SETS[n % SETS.length];
  const wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50), e = 10, pad = narrow ? 84 : 104, top = 82;
  const print = (f) => mounted('neonprint', pic, { frame: f, edge: [e, e, e, e] });
  if (wide) {
    const foot = s.sub ? 200 : 160, f = contain(ratio, W - pad * 2 - e * 2, H - top - foot - e * 2 - 20), w = f.w + e * 2, h = f.h + e * 2, x = (W - w) / 2, y = (H - foot - h) / 2 + 14, low = y + h, u = H - low;
    root.append(...gallery(), glassArt(back, flip ? x + w - 30 : x + 30, y + 40, 330, n * 47), glassArt(far, flip ? x + 10 : x + w - 10, low - 150, 300, 120 + n * 31), print({ x, y, w, h }),
      glassArt(big, flip ? W - pad - 70 : pad + 70, low + u * 0.52, Math.min(230, u * 1.02), n * 19), spark(flip ? pad + 40 : W - pad - 40, low + u * 0.45, 42),
      place(banded(textBlock(s, narrow ? 84 : 96, { row: true, center: true }), false), pad + 200, low + 16, W - pad * 2 - 400, u - 46));
    return;
  }
  const gap = narrow ? 54 : 84, side = narrow ? 420 : 540, f = contain(ratio, W - pad * 2 - gap - side - e * 2, H - top * 2 - e * 2), w = f.w + e * 2, h = f.h + e * 2;
  const tw = Math.min(W - pad * 2 - gap - w, 660), left = (W - w - gap - tw) / 2, fx = flip ? left + tw + gap : left, tx = flip ? left : left + w + gap, y = (H - h) / 2, out = flip ? fx + w : fx;
  const box = place(banded(textBlock(s, narrow ? 100 : 122, { center: true }), true), tx, top, tw, H - top * 2);
  root.append(...gallery(), glassArt(back, out, y + 50, narrow ? 330 : 400, n * 47), glassArt(far, flip ? fx + 60 : fx + w - 60, y + h - 10, narrow ? 300 : 360, 150 + n * 31), print({ x: fx, y, w, h }), box);
  root.refit = () => {
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, room = H - top * 2 - tall - 60, size = Math.min(room, tw * 0.8, 430), has = size >= 170;
    const y0 = has ? (H - tall - 50 - size) / 2 : (H - tall) / 2;
    box.style.top = `${y0 - first}px`;
    if (has) box.before(glassArt(big, tx + tw / 2, y0 + tall + 50 + size / 2, size, (n * 29) % 50 - 20), spark(tx + tw / 2 + (flip ? -1 : 1) * size * 0.52, y0 + tall + 50 + size * 0.2, size * 0.12));
  };
};
PAGES.modernglass = (root, s) => {
  const u = Math.min(1, W / 1920), last = s.order > 0, tw = W * 0.76;
  const box = place(banded(textBlock(s, last ? (W < 1600 ? 122 : 150) : 190, { center: true }), true), (W - tw) / 2, 215, tw, 550);
  root.append(...gallery(), glassArt(last ? 'ring' : 'shard', W - 110 * u, 120, 470 * u, last ? 20 : -12), glassArt('drip', 100 * u, 110, 470 * u, last ? 70 : -20), checker(690, 170),
    glassArt('fork', 210 * u, H - 170, 480 * u, last ? -30 : 0), glassArt(last ? 'shard' : 'bloom', W - 240 * u, H - 190, 400 * u, 14), glassArt('bead', W * 0.63, H - 70, 260 * u, 40),
    spark(190 * u, 470, 54 * u), box);
  return true;
};

CENTERED.add('modernglass');
})();
