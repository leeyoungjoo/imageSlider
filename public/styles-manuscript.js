'use strict';
/** 화면 밖까지 넉넉히 뻗은 색 면. 조금 움직여도 끝이 보이지 않는다 */
const plane = (x, y, w, h, color) => art('float plane', x, y, w, h, `<rect width="${w}" height="${h}" fill="${color}"/>`);
// 원고지 스타일. 제목을 원고지 칸에 한 자씩 써 넣고, 사진 뒤에는 색 면을 어긋나게 깐다.
// 칸(rule)과 글자(pen)는 제자리에 있고 배경 빛과 색 면, 꽃만 움직인다

const letters = (text) => Array.from(text);
/** 낱말이 가운데에서 끊기지 않게 줄을 나눈다. 한 줄보다 긴 낱말만 칸에 맞춰 자른다 */
function linesOf(text, cols) {
  const out = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (let word of part.trim().split(/\s+/)) {
      if (line && letters(line).length + 1 + letters(word).length <= cols) { line += ` ${word}`; continue; }
      if (line) out.push(line);
      while (letters(word).length > cols) { out.push(letters(word).slice(0, cols).join('')); word = letters(word).slice(cols).join(''); }
      line = word;
    }
    if (line) out.push(line);
  }
  return out;
}
/** 주어진 자리에 들어가는 가장 큰 칸을 찾는다. 들어가지 않으면 null */
function fitCells(text, w, h, max, min = 34) {
  const one = Math.floor(w / letters(text).length); // 조금만 줄이면 한 줄에 들어가는 글은 나누지 않는다
  if (one < max && one >= max * 0.7 && !text.includes('\n')) max = one;
  for (let size = max; size >= min; size -= 2) {
    const cols = Math.floor(w / size), lines = linesOf(text, cols);
    if (lines.length * size * 1.2 - size * 0.2 <= h) return { size, lines, cols: Math.min(cols, Math.max(...lines.map((l) => letters(l).length)) + 2), h: lines.length * size * 1.2 - size * 0.2 };
  }
  return null;
}
/** 원고지 줄 하나하나와 그 위의 글자. down 이면 세로로 쓴다. 맨 앞뒤 줄 바깥에는 선을 하나 더 긋는다 */
function manuscript({ lines, cols, size }, x, y, down = false, draw = false) {
  const m = 14, step = size * 1.2, long = cols * size, deep = lines.length * step - size * 0.2, flat = (a, b) => (down ? `${n1(b)} ${n1(a)}` : `${n1(a)} ${n1(b)}`);
  let cells = '', ink = `M${flat(m, m - 8)}L${flat(m + long, m - 8)}M${flat(m, m + deep + 8)}L${flat(m + long, m + deep + 8)}`;
  lines.forEach((_, r) => {
    const t = m + r * step;
    cells += `M${flat(m, t)}L${flat(m + long, t)}L${flat(m + long, t + size)}L${flat(m, t + size)}Z`;
    for (let c = 1; c < cols; c++) ink += `M${flat(m + c * size, t)}L${flat(m + c * size, t + size)}`;
  });
  const [w, h] = down ? [deep, long] : [long, deep];
  const rule = art(draw ? `rule draw${down ? ' down' : ''}` : 'rule', x - m, y - m, w + m * 2, h + m * 2, `<path d="${cells}" fill="var(--cell, rgb(255 253 244 / .78))" stroke="var(--strong)" stroke-width="2.6"/><path d="${ink}" fill="none" stroke="var(--strong)" stroke-width="2.6"/>`);
  const total = lines.reduce((n, l) => n + letters(l).length, 0);
  let from = 0;
  const pens = lines.map((line, r) => {
    const chars = letters(line), start = Math.floor((cols - chars.length) / 2) * size;
    const pen = down ? place(el('pen down'), x + (lines.length - 1 - r) * step, y + start, size, chars.length * size) : place(el('pen'), x + start, y + r * step, chars.length * size, size);
    pen.style.fontSize = `${n1(size * (draw ? 0.82 : 1.04))}px`; // 바탕 글꼴은 글자가 칸을 꽉 채워 작게 쓴다
    pen.style.lineHeight = `${n1(size * 0.98)}px`;
    pen.append(...chars.map((c, i) => {
      const box = Object.assign(el(/[.,]/.test(c) ? 'dot' : '', 'span'), { textContent: c });
      return place(box, down ? 0 : i * size, down ? i * size : 0, size, size);
    }));
    Object.assign(pen.dataset, { from, n: chars.length, total });
    from += chars.length;
    return pen;
  });
  return [rule, ...pens];
}
/** 다섯 잎 꽃 */
function blossom(x, y, size, turn = 0) {
  const leaf = 'M50 47C36 38 33 20 40 10C45 5 48 9 50 12C52 9 55 5 60 10C67 20 64 38 50 47Z';
  return art('float sway', x - size / 2, y - size / 2, size, size, `<g transform="scale(${size / 100}) rotate(${turn} 50 50)"><g fill="var(--pop3)">${[0, 72, 144, 216, 288].map((a) => `<path d="${leaf}" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="8" fill="#ffd860"/></g>`);
}
/** 제목 말고 남은 글이 차지할 높이나 너비를 어림한다 */
const restSize = (s, w, px) => (s.sub || '').split('\n').filter(Boolean).reduce((n, l) => n + Math.ceil(letters(l).length * px * 0.8 / w), 0) * px * 1.36;

LAYOUTS.manuscript = (root, s, pic, ratio) => {
  const a = arrange(s, ratio, { pad: 88, gap: 96, side: 430, foot: 216, bare: 178, flip: s.order % 2 === 1 }), { x, y, w, h } = a.frame, off = 32;
  root.append(el('bg'), plane(x + off, y + off, w, h, 'var(--pop2)'), blossom(x + w + off, y + h * (a.under ? 0.3 : 0.8), 128, 12), photoFrame(pic, x, y, w, h));
  const t = a.text, rest = { parts: ['sub'] };
  if (!s.title && !s.sub) return;
  if (!s.title) { root.append(put(textBlock(s, 110, { ...rest, center: true }), t)); return; }
  const count = letters(s.title).length;
  if (a.under) {
    const top = t.y + 26, tall = t.h - 26, more = s.sub;
    const g = fitCells(s.title, more ? W * 0.5 : W - 200, tall, 100) || fitCells(s.title, W - 200, tall, 60, 20), gw = g.cols * g.size;
    const longest = Math.max(0, ...(s.sub || '').split('\n').map((l) => letters(l).length));
    const rw = more ? Math.min(W - 160 - gw - 56, longest * 60 + 20) : 0, left = (W - gw - (more ? rw + 56 : 0)) / 2;
    root.append(...manuscript(g, left, top + (tall - g.h) / 2 - 6));
    if (more) root.append(place(textBlock(s, 100, rest), left + gw + 56, top - 10, rw, tall + 8));
    return;
  }
  const more = Math.min(t.h * 0.5, restSize(s, t.w, 70)), room = t.h - (more ? more + 56 : 0);
  // 짧은 제목은 세로로 쓰고, 긴 제목은 가로로 여러 줄에 나눠 쓴다
  const down = count <= 8;
  const g = down ? { size: Math.min(124, Math.floor(room / count)), lines: [s.title], cols: count } : fitCells(s.title, t.w, room, 104) || fitCells(s.title, t.w, t.h * 0.5, 34, 16);
  const long = g.cols * g.size, gw = down ? g.size : long, gh = down ? long : g.h, gx = t.x + (t.w - gw) / 2, gy = t.y + (t.h - gh - (more ? more + 56 : 0)) / 2;
  root.append(...manuscript(g, gx, gy, down), blossom(gx + gw + 40, gy - 14, 84, -10));
  if (more) root.append(place(textBlock(s, 108, { ...rest, center: true }), t.x, gy + gh + 44, t.w, t.y + t.h - gy - gh - 44));
};
const sheet = (root, s, dark) => {
  const x = 150, y = 120, w = W - x * 2, h = H - y * 2, pad = 120;
  if (dark) { // 흐르는 배경이 보이도록 종이는 비우고, 어긋난 색 면의 오른쪽과 아래만 ㄴ 자로 남긴다
    const edge = plane(x + 74, y + 84, w, h - 34, 'var(--pop2)');
    edge.style.clipPath = `polygon(${w - 74}px 0, ${w}px 0, ${w}px ${h - 34}px, 0 ${h - 34}px, 0 ${h - 84}px, ${w - 74}px ${h - 84}px)`;
    root.append(...aurora(), edge);
  }
  else root.append(el('bg'), place(el('card'), x, y, w, h), blossom(x + w - 130, y + 6, 156, 8), blossom(x + 4, y + h - 150, 118, -14));
  // 제목이 없으면 글 전체를 원고지에 쓴다. 너무 길면 원고지 없이 보여 준다
  const main = s.title || s.sub, below = s.title && s.sub;
  const g = fitCells(main, w - pad * 2, h * (below ? 0.5 : 0.74), s.title ? 138 : 96, s.title ? 40 : 46);
  if (!g) { root.append(place(textBlock(s, 120, { center: true }), x + pad, y + 70, w - pad * 2, h - 140)); return true; }
  const more = below ? Math.min(h - g.h - 230, restSize(s, w - pad * 2, 82)) : 0;
  const gy = y + (h - g.h - (more ? more + 64 : 0)) / 2;
  root.append(...manuscript(g, x + (w - g.cols * g.size) / 2, gy, false, dark));
  if (below) root.append(place(textBlock(s, 122, { parts: ['sub'], center: true }), x + pad, gy + g.h + 46, w - pad * 2, y + h - gy - g.h - 86));
  return true;
};
PAGES.manuscript = (root, s) => sheet(root, s, false);

/* ---------- 원고지 다크: 짙은 바탕에 흰 선의 세로 원고지, 그 왼쪽에 세로로 쓴 작은 설명 ---------- */

/** 바탕색 위에 커다란 빛 세 겹을 놓는다. 시간이 흐르면 서로 다른 속도로 돌며 짙어졌다 옅어져 색이 바뀐다 */
const aurora = () => [el('bg'), ...['drift warm', 'drift cool', 'drift hue'].map((c) => place(el(`bg ${c}`), W / 2 - Math.min(1200, W * 0.62), -200, Math.min(2400, W * 1.24), H + 400))];
/** 높이 h 를 꽉 채우는 세로 원고지. 짧은 제목은 위아래에 빈 칸을 둔다 */
function column(title, h) {
  const count = letters(title).length;
  if (h / count >= 60) {
    const cols = Math.max(count, Math.round(h / 104));
    return { size: h / cols, cols, lines: [title], w: h / cols };
  }
  const g = fitCells(title, h, 330, 84) || fitCells(title, h, 330, 34, 16), cols = Math.floor(h / g.size), size = h / cols;
  return { ...g, cols, size, w: g.lines.length * size * 1.2 - size * 0.2 };
}
/** 세로로 쓴 설명의 글자 크기와 너비 */
function captionOf(sub, h) {
  for (let px = 52; ; px -= 2) {
    const rows = sub.split('\n').reduce((n, l) => n + Math.ceil(letters(l).length * px / (h - px * 2)), 0);
    if (rows * px * 1.42 <= 400 || px <= 24) return { px, rows, w: rows * px * 1.42 + 6 };
  }
}
LAYOUTS.manuscriptdark = (root, s, pic, ratio) => {
  root.classList.add('s-manuscript');
  const pad = Math.min(100, W * 0.05), dx = 76, gap = 84, flip = s.order % 2 === 0;
  // 사진 높이에 따라 글 너비가, 글 너비에 따라 사진 크기가 정해지므로 몇 번 맞춰 본다
  let f = { w: 0, h: 820 }, th, g, c, need;
  for (let i = 0; i < 4; i++) {
    th = Math.max(f.h, 780); // 납작한 사진 옆에서는 글을 더 길게 내려 써서 사진 자리를 넓힌다
    g = s.title ? column(s.title, th) : null;
    c = s.sub ? captionOf(s.sub, th) : null;
    need = (g ? g.w + 20 : 0) + (c ? c.w : 0) + (g && c ? 40 : 0);
    if (i < 3) f = contain(ratio, W - pad * 2 - gap - dx - need, H - 210);
  }
  const x0 = (W - need - gap - f.w - dx) / 2, y = (H - f.h - 46) / 2, ty = f.h < th ? (H - th) / 2 : y;
  const x = flip ? x0 + dx : x0 + need + gap, tx = flip ? x + f.w + gap : x0;
  root.append(...aurora(), plane(flip ? x - dx : x + dx, y + 92, f.w, f.h - 46, 'var(--pop2)'), photoFrame(pic, x, y, f.w, f.h));
  if (g) root.append(...manuscript(g, tx + need - g.w - 10, ty, true, true));
  if (c) {
    const box = textBlock(s, c.px, { parts: ['sub'] });
    box.classList.add('tall');
    if (c.rows === 1) box.classList.add('low');
    root.append(place(box, tx, ty, c.w, th));
  }
};
PAGES.manuscriptdark = (root, s) => { root.classList.add('s-manuscript'); return sheet(root, s, true); };
