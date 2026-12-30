'use strict';
// 필름: 샛노란 바탕에 검정과 흰색만 쓴다. 사진은 화면 끝까지 이어진 필름 위에 놓이고,
// 필름은 영사기처럼 계속 흘러간다. 남는 자리에는 영화 소품(팝콘, 카메라, 슬레이트, 릴)을 하나만 둔다

const CINE = { sun: '#ffc31f', ink: '#121212' };
const PITCH = 80; // 필름 구멍 한 칸. motion.js 의 feed 가 같은 크기로 흐른다

/** 화면 밖까지 이어진 필름. across 면 가로, 아니면 세로. (at, size) 는 필름의 자리와 폭, side 는 구멍이 뚫린 가장자리 폭 */
function filmStrip(across, at, size, side) {
  const long = (across ? W : H) + PITCH * 4, start = -PITCH * 2, hole = 40, wide = 48;
  let holes = '';
  for (let p = (PITCH - hole) / 2; p < long; p += PITCH) for (const c of size > side * 1.5 ? [side / 2, size - side / 2] : [side / 2])
    holes += across ? `<rect x="${n1(p)}" y="${n1(c - wide / 2)}" width="${hole}" height="${wide}" rx="9"/>` : `<rect x="${n1(c - wide / 2)}" y="${n1(p)}" width="${wide}" height="${hole}" rx="9"/>`;
  const [x, y, w, h] = across ? [start, at, long, size] : [at, start, size, long];
  return art(`float feed${across ? '' : ' down'}`, x, y, w, h, `<rect width="${n1(w)}" height="${n1(h)}" fill="${CINE.ink}"/><g fill="${CINE.sun}">${holes}</g>`);
}
/** 슬레이트의 줄무늬 막대. 왼쪽 끝을 축으로 박자에 맞춰 탁 닫힌다 */
function clapStripes(w, h, step) {
  let bars = '';
  for (let x = -h; x < w + h; x += step * 2) bars += `M${n1(x)} ${n1(h)}L${n1(x + h * 0.55)} 0h${n1(step)}L${n1(x + step)} ${n1(h)}Z`;
  const id = `clap${++shadeNo}`;
  return `<clipPath id="${id}"><rect width="${n1(w)}" height="${n1(h)}" rx="${step > 60 ? 0 : 6}"/></clipPath><g clip-path="url(#${id})"><rect width="${n1(w)}" height="${n1(h)}" fill="${CINE.ink}"/><path d="${bars}" fill="#fff"/></g>`;
}
/** 구멍 뚫린 필름 릴 */
const spoolSvg = (r) => `<circle cx="${r}" cy="${r}" r="${r}" fill="${CINE.ink}"/><circle cx="${r}" cy="${r}" r="${n1(r * 0.93)}" fill="none" stroke="#fff" stroke-width="${n1(r * 0.03)}"/>${[0, 1, 2, 3, 4].map((i) => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return `<circle cx="${n1(r + Math.cos(a) * r * 0.56)}" cy="${n1(r + Math.sin(a) * r * 0.56)}" r="${n1(r * 0.25)}" fill="${CINE.sun}"/>`; }).join('')}<circle cx="${r}" cy="${r}" r="${n1(r * 0.13)}" fill="#fff"/>`;
/** 튀긴 옥수수 한 알 */
const cornSvg = (x, y, r) => {
  const puffs = [[-0.55, 0.1, 0.62], [0.5, 0.15, 0.6], [0, -0.45, 0.66], [0, 0.4, 0.55]].map(([a, b, c]) => [n1(x + a * r), n1(y + b * r), c * r]);
  return `<g fill="${CINE.ink}">${puffs.map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="${n1(c + 5)}"/>`).join('')}</g><g fill="#fff">${puffs.map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="${n1(c)}"/>`).join('')}</g><path d="M${n1(x - r * 0.3)} ${n1(y + r * 0.05)}q${n1(r * 0.28)} ${n1(r * 0.3)} ${n1(r * 0.6)} 0" fill="none" stroke="${CINE.ink}" stroke-width="4" stroke-linecap="round"/>`;
};

/** 영화 소품. 400 × 400 안에 그려 (x, y) 에 size 크기로 놓는다. 움직이는 부분은 따로 떼어 둔다 */
const CINE_PROPS = {
  popcorn(bit) {
    const cup = [], heap = [];
    for (let i = 0; i < 7; i++) { const a = 72 + i * 36.6, b = 104 + i * 27.4; if (i % 2 === 0) cup.push(`M${n1(a)} 178H${n1(a + 36.6)}L${n1(b + 27.4)} 392H${n1(b)}Z`); }
    for (const [x, y] of [[96, 160], [150, 148], [204, 156], [256, 148], [304, 160], [122, 112], [176, 98], [232, 100], [282, 114], [204, 58], [156, 66], [250, 66]]) heap.push(cornSvg(x, y, 33));
    return [bit('kernel', 28, 30, 80, 80, cornSvg(40, 42, 24)), bit('kernel', 300, 6, 80, 80, cornSvg(40, 42, 24)),
      bit('rubber', 50, 0, 300, 400, `<g transform="translate(-50 0)">${heap.reverse().join('')}<path d="M72 178H328L296 392H104Z" fill="#fff" stroke="${CINE.ink}" stroke-width="7" stroke-linejoin="round"/><path d="${cup.join('')}" fill="${CINE.ink}"/><path d="M62 164H338V192H62Z" fill="${CINE.ink}"/></g>`)];
  },
  camera: (bit) => [bit('spool', 92, 8, 172, 172, spoolSvg(86)), bit('spool', 248, 44, 136, 136, spoolSvg(68)),
    bit('still', 0, 176, 400, 224, `<path d="M96 66L14 18V174L96 126Z" fill="${CINE.ink}"/><rect x="96" y="4" width="276" height="180" rx="16" fill="${CINE.ink}"/><rect x="118" y="26" width="232" height="136" rx="8" fill="none" stroke="#fff" stroke-width="6"/><path d="M142 62H250M142 94H250M142 126H214" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="304" cy="94" r="24" fill="${CINE.sun}"/><path d="M372 60h22v66h-22z" fill="${CINE.ink}"/><path d="M196 184H272L290 220H178Z" fill="${CINE.ink}"/>`)],
  slate: (bit) => [bit('clapper', 22, 74, 356, 56, clapStripes(356, 56, 40)),
    bit('still', 22, 134, 356, 256, `<rect width="356" height="256" rx="12" fill="${CINE.ink}"/><path d="M0 12Q0 0 12 0H344Q356 0 356 12V50H0Z" fill="#fff"/>${clapStripes(356, 50, 40)}<path d="M26 118H330M26 186H330M128 62V118M230 62V118" stroke="#fff" stroke-width="5"/><path d="M178 198l7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="${CINE.sun}"/>`)],
  reel: (bit) => [bit('still', 200, 318, 200, 72, `<path d="M0 0H200V72H0Z" fill="${CINE.ink}"/><g fill="${CINE.sun}">${[14, 54, 94, 134, 174].map((x) => `<rect x="${x}" y="9" width="20" height="14" rx="3"/><rect x="${x}" y="49" width="20" height="14" rx="3"/>`).join('')}</g>`), bit('spool', 10, 10, 380, 380, spoolSvg(190))],
};
function cineProp(name, x, y, size) {
  const k = size / 400;
  return CINE_PROPS[name]((cls, bx, by, bw, bh, inner) => art(`float ${cls}`, x + bx * k, y + by * k, bw * k, bh * k, `<g transform="scale(${k.toFixed(4)})">${inner}</g>`));
}
const cineStar = (cx, cy, r) => art('float twinkle', cx - r, cy - r, r * 2, r * 2, `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.44 : r; return `${i ? 'L' : 'M'}${n1(r + Math.cos(a) * q)} ${n1(r + Math.sin(a) * q)}`; }).join('')}Z" fill="${CINE.ink}"/>`);

LAYOUTS.film = (root, s, pic, ratio, near = []) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 1, under = ratio > 2.1 || (ratio >= 1.55 && narrow);
  if (under) { // 가로로 흐르는 필름 한 줄. 양옆 칸에는 다음 사진들이 어둡게 비친다
    const a = arrange(s, ratio, { pad: 50, edge: [84, 0, 84, 0], foot: 240, bare: 200, under }), f = a.frame, t = a.text, gap = 26;
    root.append(filmStrip(true, f.y, f.h, 84));
    near.slice(0, 2).forEach((p, i) => {
      const h = f.h - 168, w = h * p.width / p.height, cell = place(el('float still filmghost'), i ? f.x - gap - w : f.x + f.w + gap, f.y + 84, w, h);
      cell.append(mini(p, 0, 0, w, h));
      root.append(cell);
    });
    root.append(mounted('filmcell', pic, a), place(textBlock(s, 100, { row: true, center: true }), 110, t.y + 12, W - 220, t.h - 20));
    return;
  }
  const kind = n % 3, side = narrow ? 460 : 580;
  const a = arrange(s, ratio, { pad: 54, gap: 78, side, flip, under, edge: [[0, 88, 0, 88], [14, 14, 14, 14], [156, 12, 12, 12]][kind] }), f = a.frame, t = a.text;
  const print = mounted('filmcell', pic, a), box = place(textBlock(s, narrow ? 104 : 128), t.x, [170, 110, 236][kind], t.w, H - [230, 170, 296][kind]);
  const slab = art('slab', 0, 0, W, 10, '');
  root.classList.add(['roll', 'head', 'clap'][kind]);
  if (kind === 0) {
    root.append(filmStrip(false, f.x, f.w, 88));
    // 위아래 칸에는 다음 사진들이 어둡게 비친다
    near.slice(0, 2).forEach((p, i) => {
      const w = f.w - 176, h = w * p.height / p.width, cell = place(el('float still filmghost'), f.x + 88, i ? f.y - 26 - h : f.y + f.h + 26, w, h);
      cell.append(mini(p, 0, 0, w, h));
      root.append(cell);
    });
  }
  if (kind === 1) { print.prepend(place(el('mount'), 0, 0, f.w, f.h)); root.append(slab); }
  if (kind === 2) { print.prepend(place(el('mount dark'), 0, 144, f.w, f.h - 144)); root.append(art('float clapper', -30, -50, W + 90, 190, clapStripes(W + 90, 190, 150))); }
  root.append(print, box);
  // 글이 끝난 자리부터 바닥까지 비어 있으면 소품을 하나 세운다
  root.refit = () => {
    const parts = [...box.children], title = box.querySelector('.title');
    if (kind === 1) { if (title) { const h = box.offsetTop + title.offsetTop + title.offsetHeight + 44; put(slab, { x: 0, y: 0, w: W, h }); slab.innerHTML = bookSvg(W, h, `<rect width="${W}" height="${n1(h)}" fill="${CINE.ink}"/>`, false); } else slab.remove(); }
    if (root.propped) return;
    root.propped = true;
    const end = parts.length ? box.offsetTop + parts.at(-1).offsetTop + parts.at(-1).offsetHeight : 200, size = Math.min(H - 56 - end - 56, t.w * 0.84, 470);
    if (size < 190) return;
    print.before(...cineProp(['popcorn', 'camera', 'slate', 'reel'][n % 4], t.x + (t.w - size) / 2, H - 56 - size, size));
  };
};
/** 표지: 위아래로 필름이 흐르고, 가운데 한 칸에 제목이 들어간다 */
PAGES.film = (root, s) => {
  const k = Math.min(1, W / 1920), rim = 112, side = 425 * k, [left, right] = s.order ? ['camera', 'slate'] : ['popcorn', 'camera'];
  const pillar = (x) => art('float still pillar', x, rim - 1, 30, H - rim * 2 + 2, `<rect width="30" height="${H}" fill="${CINE.ink}"/>`), size = 384 * k;
  root.append(pillar(side - 15), pillar(W - side - 15), filmStrip(true, 0, rim, rim), filmStrip(true, H - rim, rim, rim),
    cineStar(side * 0.3, 270, 44 * k), cineStar(side * 0.62, 230, 62 * k), cineStar(W - side * 0.42, 250, 54 * k),
    ...cineProp(left, side / 2 - size / 2 - 4 * k, H - 74 - size, size), ...cineProp(right, W - side / 2 - size / 2 + 4 * k, H - 74 - size, size),
    place(textBlock(s, 168, { center: true }), side + 44 * k, rim + 50, W - side * 2 - 88 * k, H - rim * 2 - 100));
  return true;
};
NEAR.film = [2, 0];
