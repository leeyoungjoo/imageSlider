'use strict';
// 네온 싸인: 밤거리처럼 짙은 남보라 바탕에 자홍색 격자가 끝없이 다가오고,
// 사진 둘레와 간판에 네온관이 켜진다. 간판은 화면마다 하나만 단다

const TUBES = { cyan: '#3fe9ff', pink: '#ff3fd8', lime: '#d8ff2a', violet: '#9a7bff', red: '#ff4a6e' };
const GRID_STEP = 1.34; // 가로줄이 한 칸씩 멀어지는 비율. motion.js 의 neongrid 가 이만큼 커지면 처음과 같아진다

/** 유리관 한 줄: 색 있는 굵은 선 위에 밝은 심을 겹치고 둘레로 빛이 번진다 */
const tubeLine = (d, color, w = 9) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px ${color}) drop-shadow(0 0 18px ${color})"><path d="${d}" stroke="${color}" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-opacity=".82" stroke-width="${n1(w * 0.34)}"/></g>`;

const starTube = (cx, cy, r, dip, n) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, k = i % 2 ? r * dip : r; return `${n1(cx + Math.cos(a) * k)} ${n1(cy + Math.sin(a) * k)}`; }).join('L')}Z`;
const { cyan, pink, lime, violet, red } = TUBES;
/** 간판 그림. 모두 200 × 200 안에 그린다 */
const NEON_SIGNS = [
  () => tubeLine(starTube(100, 104, 84, 0.45, 5), lime) + tubeLine(starTube(100, 104, 46, 0.45, 5), pink, 6),
  () => tubeLine('M100 176C40 132 18 100 18 68C18 38 40 22 62 22C80 22 93 32 100 48C107 32 120 22 138 22C160 22 182 38 182 68C182 100 160 132 100 176Z', pink) + tubeLine('M48 74C48 60 56 52 66 51', cyan, 6),
  () => tubeLine('M22 142A78 78 0 0 1 178 142', red) + tubeLine('M46 142A54 54 0 0 1 154 142', lime) + tubeLine('M70 142A30 30 0 0 1 130 142', cyan) + tubeLine('M16 172H184', violet, 7),
  () => tubeLine('M116 14L44 112H94L82 186L158 82H106Z', lime),
  () => tubeLine('M66 150V42L160 24V132', cyan) + tubeLine('M66 74L160 56', cyan, 7) + tubeLine('M66 150A23 18 0 1 1 66 149.500M160 132A23 18 0 1 1 160 131.500', pink),
  () => tubeLine('M34 134A66 66 0 1 1 166 134', pink) + tubeLine('M14 134H186M38 156H162M66 178H134', cyan, 7),
];
function neonSign(k, cx, cy, size) {
  const n = art('float neon', cx - size / 2, cy - size / 2, size, size, '');
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(size)}" height="${n1(size)}" viewBox="0 0 200 200">${NEON_SIGNS[k % NEON_SIGNS.length]()}</svg>`;
  return n;
}

/** 야자수 그림자. (x, y) 는 뿌리, lean 은 기우는 쪽 */
function neonPalm(x, y, h, lean) {
  const w = h * 0.95, bx = w / 2, tx = bx + lean * h * 0.1, ty = h * 0.3, len = h * 0.42, mid = bx - lean * h * 0.035, id = `palm${++shadeNo}`;
  let out = `<path d="M${n1(bx - h * 0.02)} ${h}Q${n1(mid - h * 0.013)} ${n1(h * 0.62)} ${n1(tx - h * 0.01)} ${n1(ty)}L${n1(tx + h * 0.01)} ${n1(ty)}Q${n1(mid + h * 0.013)} ${n1(h * 0.62)} ${n1(bx + h * 0.02)} ${h}Z" fill="url(#${id})"/>`;
  for (const [a, k] of [[-172, 0.86], [-150, 1], [-122, 0.86], [-92, 0.66], [-60, 0.86], [-30, 1], [-8, 0.86], [22, 0.6], [158, 0.6]]) {
    const r = a * Math.PI / 180, L = len * k, at2 = (t) => [tx + Math.cos(r) * L * t, ty + Math.sin(r) * L * t * 0.85 + L * 0.62 * t * t];
    let d = `M${at2(0).map(n1).join(' ')}`, hair = '';
    for (let i = 1; i <= 16; i++) {
      const p = at2(i / 16), q = at2((i - 1) / 16), turn = Math.atan2(p[1] - q[1], p[0] - q[0]), leaf = L * 0.3 * Math.sin(Math.PI * (0.16 + 0.8 * i / 16));
      d += `L${p.map(n1).join(' ')}`;
      for (const side of [-0.75, 0.75]) hair += `M${p.map(n1).join(' ')}l${n1(Math.cos(turn + side) * leaf)} ${n1(Math.sin(turn + side) * leaf + leaf * 0.25)}`;
    }
    out += `<path d="${d}${hair}" fill="none" stroke="url(#${id})" stroke-width="${n1(h * 0.0085)}" stroke-linecap="round"/>`;
  }
  return art('float sprouting', x - w / 2, y - h, w, h, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}"><stop stop-color="#ff4be0"/><stop offset=".55" stop-color="#c81fe0"/><stop offset="1" stop-color="#5a1fae"/></linearGradient>${out}`);
}

/** 위아래로 펼쳐진 격자. 가로줄만 커지며 다가오고 세로줄은 소실점에서 뻗은 채 서 있다 */
function neonRoom(root) {
  const cx = W / 2, cy = H / 2, line = '#d42fe6';
  let rays = '', rows = '';
  for (let i = -14; i <= 14; i++) for (const y of [0, H]) rays += `M${n1(cx)} ${cy}L${n1(cx + (i + 0.5) * W * 0.135)} ${y}`;
  for (let k = 0, d = 70; d < H * 0.75; k++, d *= GRID_STEP) rows += `<path d="M${-W * 0.2} ${n1(cy - d)}H${W * 1.2}M${-W * 0.2} ${n1(cy + d)}H${W * 1.2}" stroke="${line}" stroke-width="${(d / 170).toFixed(2)}"/>`;
  root.append(el('bg paper'), art('float neonray', 0, 0, W, H, `<path d="${rays}" stroke="${line}" stroke-width="2" fill="none"/>`), art('float neongrid', 0, 0, W, H, rows), at('veil neonhaze', 0, 0, W, H));
}

LAYOUTS.neon = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0;
  const a = arrange(s, ratio, { pad: 88, gap: 100, side: narrow ? 430 : 540, foot: 200, bare: 170, edge: [8, 8, 8, 8], flip, under }), f = a.frame, t = a.text;
  const tube = [pink, lime, violet, cyan][n % 4], halo = 100;
  root.style.setProperty('--tube', tube);
  neonRoom(root);
  const box = under ? place(textBlock(s, 92, { row: true, center: true }), 110, t.y + 10, W - 220, t.h - 20) : place(textBlock(s, narrow ? 112 : 132), t.x, 90, t.w, H - 180);
  // 사진 뒤로 번지는 빛. 박자에 맞춰 밝아진다
  root.append(art('float glow', f.x - halo, f.y - halo, f.w + halo * 2, f.h + halo * 2, `<rect x="${halo - 8}" y="${halo - 8}" width="${n1(f.w + 16)}" height="${n1(f.h + 16)}" rx="26" fill="${tube}" fill-opacity=".85" style="filter:blur(30px)"/>`));
  const size = narrow ? 190 : 230, sign = neonSign(n, 0, 0, size);
  if (!under && n % 3 === 2) { // 길가의 야자수
    const x = t.x + t.w / 2, side = flip ? 1 : -1;
    const palms = [neonPalm(x - side * t.w * 0.26, H + 10, 330, -side), neonPalm(x + side * t.w * 0.22, H + 10, 250, side)];
    root.append(...palms);
    root.refit = () => { const e = box.lastElementChild; if (e && box.offsetTop + e.offsetTop + e.offsetHeight > H - 350) palms.forEach((p) => p.remove()); };
  } else {
    root.append(sign);
    // 간판은 글이 놓이고 남은 자리에 단다. 자리가 모자라면 달지 않는다
    root.refit = () => {
      const parts = [...box.children], first = parts[0], last = parts.at(-1);
      if (!first) return;
      if (under) {
        const left = box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)), d = Math.min(150, t.h - 50);
        if (left < d + 130) sign.remove(); else put(sign, { x: left - d - 60, y: box.offsetTop + box.offsetHeight / 2 - d / 2, w: d, h: d });
      } else {
        const top = box.offsetTop + first.offsetTop, end = box.offsetTop + last.offsetTop + last.offsetHeight;
        const over = top - size - 26, below = end + 44, fits = [over > 60, below + size < H - 60];
        if (!fits[0] && !fits[1]) return sign.remove();
        const y = (n % 3 ? fits[0] : !fits[1]) ? over : below;
        put(sign, { x: t.x, y, w: size, h: size });
      }
      const g = sign.firstElementChild;
      g.setAttribute('width', sign.offsetWidth); g.setAttribute('height', sign.offsetHeight);
    };
  }
  root.append(mounted('neonframe', pic, a), box);
};
PAGES.neon = (root, s) => {
  const k = Math.min(1, W / 1920), m = 330 * k;
  root.style.setProperty('--tube', pink);
  neonRoom(root);
  root.append(neonPalm(m * 0.38, H + 12, 620 * k, -1), neonPalm(m * 0.98, H + 12, 290 * k, 1), neonPalm(W - m * 0.38, H + 12, 620 * k, 1), neonPalm(W - m * 0.98, H + 12, 290 * k, -1),
    neonSign(0, W - 230 * k, 190, 200 * k), place(textBlock(s, 180, { center: true }), m * 1.5, 150, W - m * 3, H - 400));
  return true;
};
CENTERED.add('neon');
