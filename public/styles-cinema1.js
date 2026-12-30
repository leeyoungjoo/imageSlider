'use strict';
// 씨네마1: 검은 바탕의 영화 무드보드. 모서리가 둥근 필름 사진들을 늘어놓고, 금빛 제목 둘레에
// 노란 펜으로 그린 낙서(화살표, 하트, 왕관, 별, 나무 ...)를 얹는다. 낙서는 손으로 그린 만화처럼 가볍게 떨린다

const REEL = { night: '#0d0b0a', film: '#1d1814', print: '#f08a3a', pen: '#ffd84d' };

/** 펜 낙서. 200 × 200 안의 선 */
const PENWORK = {
  arrow: 'M14 78H92V44L156 100L92 156V122H14ZM166 40L186 22M176 72L198 66M174 128L196 138',
  heart: 'M100 166C34 116 28 74 56 56C80 42 96 60 100 82C106 58 126 42 148 56C174 76 164 118 100 166M22 48L8 32M100 24V6M178 48L194 32',
  crown: 'M26 150L16 62L62 104L100 38L138 104L184 62L174 150ZM30 172H170',
  star: 'M100 20L122 78L184 80L134 116L154 176L100 140L46 176L66 116L16 80L78 78Z',
  tree: 'M100 196V16M100 40L72 66M100 40L128 66M100 78L58 112M100 78L142 112M100 118L44 158M100 118L156 158',
  sun: 'M100 62A38 38 0 1 1 99 62M100 14V38M100 162V186M14 100H38M162 100H186M40 40L56 56M144 144L160 160M160 40L144 56M56 144L40 160',
  smile: 'M100 20A80 80 0 1 1 99 20M70 74V94M130 74V94M58 118Q100 168 142 118',
  flower: 'M100 62C84 20 128 18 112 62C152 40 166 80 122 84C154 112 118 134 104 96C90 136 52 112 86 84C42 82 54 40 100 62M104 98Q92 150 104 194M100 158Q66 154 60 128M102 170Q136 164 142 140',
  swirl: 'M22 58Q100 4 148 60Q176 104 128 132Q92 146 86 112Q88 84 118 92M22 58L30 24M22 58L56 66',
};
const CORNERWORK = {
  grid: 'M20 6V194M60 6V194M100 6V194M140 6V194M180 6V194M6 20H194M6 60H194M6 100H194M6 140H194M6 180H194',
  arcs: 'M20 190A80 80 0 0 1 180 190M48 190A52 52 0 0 1 152 190M76 190A24 24 0 0 1 124 190M6 190A94 104 0 0 1 194 190',
  loops: 'M4 130Q30 40 54 84Q66 140 34 140Q26 80 82 74Q112 90 88 138Q62 120 104 70Q146 60 138 128Q112 136 128 86Q156 44 196 78',
  waves: 'M6 60q16-26 32 0t32 0 32 0 32 0 32 0 28-6M6 104q16-26 32 0t32 0 32 0 32 0 32 0 28-6M6 148q16-26 32 0t32 0 32 0 32 0 32 0 28-6',
};
const penMark = (d, x, y, size, turn = 0, weight = 8) => art('float boil', x, y, size, size, `<g transform="scale(${(size / 200).toFixed(3)}) rotate(${turn} 100 100)"><path d="${d}" fill="none" stroke="${REEL.pen}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/></g>`);
const penOf = (n) => Object.values(PENWORK)[n % Object.keys(PENWORK).length];

/** 필름 가장자리에 찍힌 주황색 글자와 눈금 */
function filmEdge(w, h, no) {
  let out = '';
  for (let x = 40, i = 0; x < w - 60; x += 250, i++) out += [27, h - 13].map((y, k) => x + k * 90 + 115 > w ? "" : `<text x="${n1(x + k * 90)}" y="${n1(y)}">${(no + i) % 36 + 1}${k ? 'A' : ''}</text><path d="M${n1(x + k * 90 + 48)} ${n1(y - 15)}l12 7-12 7zM${n1(x + k * 90 + 78)} ${n1(y - 14)}h7v14h-7zM${n1(x + k * 90 + 91)} ${n1(y - 14)}h3v14h-3zM${n1(x + k * 90 + 100)} ${n1(y - 14)}h9v14h-9z"/>`).join('');
  return `<rect width="${n1(w)}" height="${n1(h)}" rx="6" fill="${REEL.film}"/><g fill="${REEL.print}" font-family="Gmarket Sans TTF, sans-serif" font-weight="700" font-size="21">${out}</g>`;
}
const EDGE = 42; // 필름 위아래 띠의 폭

LAYOUTS.cinema1 = (root, s, pic, ratio, near = []) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 0, long = (s.sub || '').length, wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50);
  root.append(el('bg paper'));
  const cell = (p, x, y, w, h) => { const c = place(el('float still filmcut'), x, y, w, h); c.append(mini(p, 0, 0, w, h)); return c; };
  if (wide) { // 필름 한 줄: 양옆에 다음 사진들이 이어진다
    const foot = s.sub ? 250 : 200, f = contain(ratio, W - 200, H - foot - 60 - EDGE * 2), x = (W - f.w) / 2, y = (H - foot - f.h) / 2 + 6, gap = 24;
    root.append(art('float still stage', -20, y - EDGE, W + 40, f.h + EDGE * 2, filmEdge(W + 40, f.h + EDGE * 2, n)));
    near.slice(0, 2).forEach((p, i) => { const w = f.h * p.width / p.height; root.append(cell(p, i ? x - gap - w : x + f.w + gap, y, w, f.h)); });
    const box = place(textBlock(s, 104, { row: true, center: true }), 230, y + f.h + EDGE + 18, W - 460, H - y - f.h - EDGE - 50);
    root.append(put(photoFrame(pic, 0, 0, 0, 0), { x, y, w: f.w, h: f.h }), box);
    const by = y + f.h + EDGE + (H - y - f.h - EDGE) / 2 - 68;
    root.append(penMark(penOf(n), 70, by, 136, -8), penMark(penOf(n + 4), W - 206, by, 136, 8));
    return;
  }
  const kind = n % 3, m = 64, gap = narrow ? 56 : 76, side = narrow ? 430 : 560, peek = kind ? 0 : narrow ? 76 : 150, e = kind ? 0 : EDGE;
  const f = contain(ratio, W - m * 2 - gap - side - peek, H - 116 - e * 2), tw = Math.min(W - m * 2 - gap - f.w - peek, 640);
  const x0 = kind ? (W - f.w - gap - tw) / 2 : peek + 24, y = (H - f.h) / 2, tx0 = kind ? x0 + f.w + gap : x0 + f.w + gap + Math.max(0, (W - m - x0 - f.w - gap - tw) / 2);
  const x = flip ? W - x0 - f.w : x0, tx = flip ? W - tx0 - tw : tx0;
  if (!kind) { // 화면 끝에서 이어져 들어오는 필름
    const len = x0 + f.w + 24 + 20;
    root.append(art('float still stage', flip ? W - len + 20 : -20, y - e, len, f.h + e * 2, filmEdge(len, f.h + e * 2, n)));
    if (near[0]) { const w = f.h * near[0].width / near[0].height; root.append(cell(near[0], flip ? x + f.w + 24 : x - 24 - w, y, w, f.h)); }
  }
  const box = place(textBlock(s, narrow ? 100 : 122), tx, 90, tw, H - 180);
  root.append(put(photoFrame(pic, 0, 0, 0, 0), { x, y, w: f.w, h: f.h }), box);
  // 글 아래 남는 자리: 작은 사진들이나 큰 낙서 하나
  root.refit = () => {
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, room = H - 150 - tall - 44;
    const mw = (tw - 16) / 2, mh = mw * 0.72, rows = kind === 1 ? Math.min(2, Math.floor((room + 16) / (mh + 16)), Math.floor(near.length / 2)) : 0;
    const size = rows > 0 ? 0 : Math.min(room, tw * 0.6, long ? 230 : 340), extra = rows > 0 ? rows * (mh + 16) - 16 : size >= 120 ? size : 0, top = (H - tall - (extra ? extra + 44 : 0)) / 2, y1 = top + tall + 44;
    box.style.top = `${top - first}px`;
    if (rows > 0) for (let i = 0; i < rows * 2; i++) box.before(cell(near[i], tx + (i % 2) * (mw + 16), y1 + Math.floor(i / 2) * (mh + 16), mw, mh));
    else if (extra) box.before(penMark(penOf(n), tx + (long ? 0 : (tw - size) / 2 - tw * 0.08), y1, size, n % 2 ? 6 : -6, 7));
    // 글 쪽 구석의 무늬
    const c = 170, cy = top > c + 70 ? 36 : 0;
    if (cy) box.before(penMark(Object.values(CORNERWORK)[n % 4], flip ? 40 : W - 40 - c, cy, c, 0, 6));
  };
};
/** 표지: 위아래로 사진 줄이 엇갈려 흐르고 가운데에 제목 */
PAGES.cinema1 = (root, s, near = []) => {
  const over = 230, cols = W < 1600 ? 5 : 6, gap = 20, w = (W + over * 2 + gap) / cols - gap, h = w * 0.74, show = Math.min(h, 262);
  root.append(el('bg paper'));
  if (near.length) for (const [k, y] of [[0, show - h], [1, H - show]]) {
    const row = place(el(`float filmrow stage${k ? ' back' : ''}`), -over, y, W + over * 2, h);
    for (let i = 0; i < cols; i++) row.append(mini(near[(i + k * cols) % near.length], i * (w + gap), 0, w, h));
    root.append(row);
  }
  const k = Math.min(1, W / 1920), d = 190 * k, tw = W - 2 * (d + 110 * k);
  root.append(penMark(penOf(s.order ? 1 : 0), 64 * k, H / 2 - d / 2, d, s.order ? -8 : 0), penMark(penOf(s.order ? 2 : 3), W - 64 * k - d, H / 2 - d / 2, d, 8),
    place(textBlock(s, 172, { center: true }), (W - tw) / 2, show + 34, tw, H - show * 2 - 68));
  return true;
};
NEAR.cinema1 = [4, 12];
CENTERED.add('cinema1');
