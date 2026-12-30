'use strict';
// 템플릿 느낌의 화면 스타일. 그림은 모두 여기서 계산해 그리므로 바깥 파일이 필요 없다

/** 늘 같은 모양이 나오는 난수 */
const dice = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
/** 무대 위의 그림 한 장. 좌표는 무대 기준이고 x, y, w, h 만큼만 자리를 차지한다 */
function art(cls, x, y, w, h, inner, turn = 0) {
  const n = place(el(`art ${cls}`), x, y, w, h);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
  return n;
}
const n1 = (v) => v.toFixed(1);

/** 둘레를 부드럽게 이은 물방울 모양 */
function dropPath(cx, cy, rx, ry, seed) {
  const pts = Array.from({ length: 40 }, (_, i) => {
    const a = i / 40 * Math.PI * 2;
    const k = 1 + 0.13 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 3 + seed * 1.7);
    return [cx + Math.cos(a) * rx * k * 0.82, cy + Math.sin(a) * ry * k * 0.82];
  });
  const half = pts.map((p, i) => { const q = pts[(i + 1) % 40]; return `${n1((p[0] + q[0]) / 2)} ${n1((p[1] + q[1]) / 2)}`; });
  return `M${half[39]}${pts.map((p, i) => `Q${n1(p[0])} ${n1(p[1])} ${half[i]}`).join('')}Z`;
}

/** 잎이 마주 난 가지. 아래쪽 가운데에서 위로 자란다 */
function branch(x, y, size, turn, seed, { leaf = '#8db59d', dark = '#5b8f7b', berry = true } = {}) {
  const w = size * 0.8, h = size, r = dice(seed);
  let out = `<path d="M${n1(w / 2)} ${h}Q${n1(w * 0.44)} ${n1(h * 0.5)} ${n1(w / 2)} ${n1(h * 0.05)}" fill="none" stroke="${dark}" stroke-width="${n1(size * 0.012)}" stroke-linecap="round"/>`;
  for (let i = 0; i < 7; i++) {
    const t = 0.1 + i * 0.125, yy = h * (0.95 - t * 0.93), len = size * (0.36 - i * 0.03), fat = len * 0.34;
    const xx = w / 2 - Math.sin(Math.PI * (yy / h)) * w * 0.03;
    for (const side of [-1, 1]) {
      const a = side * (58 - i * 5 + r() * 8);
      const fill = (i + (side > 0 ? 1 : 0)) % 3 ? leaf : dark;
      out += `<g transform="translate(${n1(xx)} ${n1(yy)}) rotate(${n1(a)})"><path d="M0 0C${n1(-fat)} ${n1(-len * 0.3)} ${n1(-fat * 0.8)} ${n1(-len * 0.75)} 0 ${n1(-len)}C${n1(fat * 0.8)} ${n1(-len * 0.75)} ${n1(fat)} ${n1(-len * 0.3)} 0 0Z" fill="${fill}"/><path d="M0 0V${n1(-len * 0.86)}" stroke="#fff" stroke-opacity=".28" stroke-width="${n1(size * 0.006)}"/></g>`;
    }
    if (berry && i % 2) out += `<circle cx="${n1(xx + (i % 4 === 1 ? 1 : -1) * size * 0.07)}" cy="${n1(yy - size * 0.05)}" r="${n1(size * 0.022)}" fill="var(--pop3)"/>`;
  }
  out += `<path d="M${n1(w / 2)} ${n1(h * 0.12)}q${n1(-size * 0.06)} ${n1(-size * 0.06)} 0 ${n1(-size * 0.12)}q${n1(size * 0.06)} ${n1(size * 0.06)} 0 ${n1(size * 0.12)}z" fill="${leaf}"/>`;
  return art('float sway', x - w / 2, y - h / 2, w, h, out, turn);
}

/** 은은하게 떠 있는 빛망울. 어두운 바탕이나 사진 바탕에 쓴다 */
function bokeh(seed, colors = ['var(--pop, #ffe2a8)', '#fff', 'var(--pop2, #ffd0c0)'], strength = 0.2) {
  const d = dice(seed * 31 + 5);
  return colors.map((color) => art('float', 0, 0, W, H, Array.from({ length: 6 }, () => `<circle cx="${n1(d() * W)}" cy="${n1(d() * H)}" r="${n1(26 + d() * 84)}" fill="${color}" fill-opacity="${(strength * (0.5 + d() * 0.7)).toFixed(2)}"/>`).join('')));
}
const at = (cls, x, y, w, h) => place(el(cls), x, y, w, h);

/** 변이 살짝 부푼 둥근 네모의 둘레 */
function puffPath(cx, cy, rx, ry) {
  const pow = (v) => Math.sign(v) * Math.abs(v) ** (2 / 3.5);
  return `M${Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2; return `${n1(cx + rx * pow(Math.cos(a)))} ${n1(cy + ry * pow(Math.sin(a)))}`; }).join('L')}Z`;
}
/** 빙글빙글 도는 둥근 네모. to 를 주면 두 색이 이어진다 */
let shadeNo = 0;
function puff(cx, cy, r, color, turn = 0, { o = 1, to } = {}) {
  const id = `shade${++shadeNo}`;
  const shade = to ? `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="${to}"/></linearGradient>` : '';
  return art('float whirl', cx - r, cy - r, r * 2, r * 2, `${shade}<path d="${puffPath(r, r, r, r)}" fill="${to ? `url(#${id})` : color}" fill-opacity="${o}"/>`, turn);
}
/** 같은 사진을 한 가지 색으로 비춘 큰 도형. 어두운 만큼만 남긴 그림을 미리 만들어 색 도형 위에 얹는다 */
function tone(picture, cx, cy, rx, ry) {
  const w = rx * 2, h = ry * 2, k = 0.5, path = puffPath(rx, ry, rx, ry);
  const n = art('float tone', cx - rx, cy - ry, w, h, `<linearGradient id="shade${++shadeNo}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--deep)"/><stop offset="1" stop-color="var(--deep2)"/></linearGradient><path d="${path}" fill="url(#shade${shadeNo})"/>`);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  const g = c.getContext('2d', { willReadFrequently: true });
  const z = Math.max(w / picture.width, h / picture.height);
  g.scale(k, k);
  g.clip(new Path2D(path));
  g.drawImage(picture, (w - picture.width * z) / 2, (h - picture.height * z) / 2, picture.width * z, picture.height * z);
  const image = g.getImageData(0, 0, c.width, c.height), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const light = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    d[i + 3] *= 0.42 * Math.min(1, Math.max(0, 1.075 - light * 1.15));
    d[i] = d[i + 1] = d[i + 2] = 0;
  }
  g.putImageData(image, 0, 0);
  n.append(forExport ? Object.assign(new Image(), { src: c.toDataURL() }) : c);
  return n;
}
const ring = (x, y, r, color, width = 13) => art('float', x - r, y - r, r * 2, r * 2, `<circle cx="${r}" cy="${r}" r="${r - width}" fill="none" stroke="${color}" stroke-width="${width}"/>`);
const plus = (x, y, r, color, turn = 0) => art('float whirl', x - r, y - r, r * 2, r * 2, `<path d="M${r} ${r * 0.18}V${r * 1.82}M${r * 0.18} ${r}H${r * 1.82}" stroke="${color}" stroke-width="${n1(r * 0.36)}" stroke-linecap="round"/>`, turn);

/** 함께 보여 주는 작은 사진 */
function mini(picture, x, y, w, h, cls = '', turn = 0) {
  const n = place(el(`mini ${cls}`), x, y, w, h);
  const k = Math.min(1, Math.max(w / picture.width, h / picture.height) * (forExport ? 1 : Math.max(1, screenScale)));
  const c = paint(picture, picture.width * k, picture.height * k);
  n.append(forExport ? Object.assign(new Image(), { src: c.toDataURL('image/jpeg', 0.9) }) : c);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  return n;
}
/** 폴라로이드 한 장. 긴 쪽이 size */
function polaroid(picture, cx, cy, size, turn) {
  const r = picture.width / picture.height, w = r > 1 ? size : size * r, h = r > 1 ? size / r : size;
  const card = place(el('float card-back'), cx - w / 2 - 16, cy - h / 2 - 16, w + 32, h + 76);
  card.style.transform = `rotate(${turn}deg)`;
  card.append(mini(picture, 16, 16, w, h));
  return card;
}
const textAt = (s, a, big, small, opt = {}) => put(textBlock(s, a.under ? small : big, { row: a.under, ...opt }), a.text);
/* ---------- 사진 화면 ---------- */

Object.assign(LAYOUTS, {
  vibrant(root, s, pic, ratio) {
    const flip = s.order % 2 === 1;
    const a = arrange(s, ratio, { pad: 90, gap: 90, side: 490, foot: 190, flip });
    const { x, y, w, h } = a.frame, out = flip ? 1 : -1;
    const outer = flip ? W : 0, far = flip ? 0 : W, edge = flip ? x + w : x;
    // 글 쪽으로는 조금만, 바깥쪽으로는 넉넉히 내민다
    const big = a.under ? tone(pic, x + w / 2, y + h * 0.36, w / 2 + 210, h * 0.64 + 14) : tone(pic, x + w / 2 + out * 50, H / 2, w / 2 + 90, Math.min(h / 2 + 130, H / 2 + 90));
    root.append(puff(outer, a.under ? H - 30 : H, 250, 'var(--pop)', 20), puff(far, 0, 220, 'var(--pop2)', 50), big,
      ring(edge + out * (a.under ? 90 : 30), a.under ? y + h - 90 : y - 34, 40, 'var(--pop3)'), plus(edge + out * (a.under ? 150 : 44), a.under ? y + h - 190 : y + 62, 32, 'var(--plus)', 14),
      plus(far - out * -110, H - 100, 26, 'var(--deep)', 30), ring(far - out * -190, H - 60, 24, 'var(--pop)', 9),
      put(photoFrame(pic, 0, 0, 0, 0), a.frame), textAt(s, a, 100, 80));
  },
});

/* ---------- 글자만 있는 화면 ---------- */

Object.assign(PAGES, {
  vibrant: (root) => root.append(puff(0, H, 250, 'var(--pop)', 20), puff(W, 0, 250, 'var(--deep)', 50),
    puff(W / 2, H / 2, 505, 'var(--deep)', 48, { o: 0.9 }), puff(W / 2, H / 2, 505, 'var(--mid)', 24, { o: 0.85 }), puff(W / 2, H / 2, 500, 'var(--pop)', 4, { o: 0.94, to: 'var(--pop2)' }),
    ring(W * 0.14, H * 0.3, 46, 'var(--pop3)'), plus(W * 0.19, H * 0.42, 34, 'var(--plus)', 14), plus(W * 0.86, H * 0.68, 40, 'var(--pop2)', 30), ring(W * 0.81, H * 0.8, 28, 'var(--strong)', 9)),
});
CENTERED.add('party');
