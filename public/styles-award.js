'use strict';
// 어워드: 어두운 시상식 무대에 조명이 내려오고 금가루가 반짝인다. 표지는 월계관 안에 제목, 금빛 리본에 부제목을 적고,
// 사진은 금테 액자에 넣는다. 제목 위에는 월계관을 두른 상(트로피, 별, 메달)을 하나 둔다

const GILT = { night: '#0c0906', pale: '#fff0bd', light: '#f3d27a', mid: '#cf9b3e', deep: '#7c4f16' };

/** 금빛. 위에서 조명을 받은 것처럼 밝고 어두운 띠가 번갈아 온다 */
const giltDefs = (id, turn = 60) => `<linearGradient id="${id}" gradientTransform="rotate(${turn} .5 .5)"><stop offset="0" stop-color="${GILT.pale}"/><stop offset=".3" stop-color="${GILT.light}"/><stop offset=".55" stop-color="${GILT.mid}"/><stop offset=".75" stop-color="${GILT.light}"/><stop offset="1" stop-color="${GILT.deep}"/></linearGradient>`;

/** 무대: 검은 바탕, 천장 조명, 천천히 훑는 빛줄기 둘, 번갈아 반짝이는 금가루 세 겹 */
function gala(root, n) {
  const d = dice(n * 57 + 13), bg = el('bg paper');
  root.append(bg, art('float glow stage', 0, 0, W, H, `<radialGradient id="gala${++shadeNo}" cx=".5" cy="0" r=".75"><stop offset="0" stop-color="#e79a3c" stop-opacity=".62"/><stop offset=".35" stop-color="#8a4f16" stop-opacity=".36"/><stop offset="1" stop-color="#3a1f08" stop-opacity="0"/></radialGradient><rect width="${W}" height="${H}" fill="url(#gala${shadeNo})"/>`));
  for (const way of [-1, 1]) {
    const id = `beam${++shadeNo}`;
    root.append(art('float beam stage', W / 2 - 400 + way * W * 0.17, -60, 800, H + 60, `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".36"/><stop offset=".85" stop-color="#ffc861" stop-opacity="0"/></linearGradient><path d="M372 0H428L640 ${H}H160Z" fill="url(#${id})" style="filter:blur(22px)"/>`));
  }
  for (let k = 0; k < 3; k++) {
    let dust = '';
    for (let i = 0; i < 140; i++) {
      const x = d() * W, y = d() ** 1.35 * H, r = 1.3 + d() ** 3 * 5;
      dust += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${[GILT.pale, GILT.light, GILT.mid][i % 3]}" fill-opacity="${(0.35 + d() * 0.55).toFixed(2)}"/>`;
    }
    root.append(art('float glint stage', 0, 0, W, H, dust));
  }
}
/** 월계수 가지 하나. 타원 (rx, ry) 의 아래에서 위로 오르며 잎이 작아진다. way 가 1 이면 오른쪽 */
function laurelSvg(cx, cy, rx, ry, way, count, size, from = 0.1, to = 0.8) {
  const at = (u) => { const a = (from + (to - from) * u) * Math.PI; return [cx + way * rx * Math.sin(a), cy + ry * Math.cos(a), Math.atan2(-ry * Math.sin(a), way * rx * Math.cos(a)) * 180 / Math.PI]; };
  const leaf = (x, y, deg, l) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(deg)})"><path d="M0 0Q${n1(l * 0.4)} ${n1(-l * 0.3)} ${n1(l)} 0Z" fill="${GILT.light}"/><path d="M0 0Q${n1(l * 0.4)} ${n1(l * 0.3)} ${n1(l)} 0Z" fill="${GILT.mid}"/><path d="M0 0H${n1(l * 0.92)}" stroke="${GILT.deep}" stroke-width="${n1(Math.max(1, l * 0.022))}"/></g>`;
  let out = '', stem = '';
  for (let i = 0; i <= 24; i++) { const [x, y] = at(i / 24 * 0.97); stem += `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`; }
  for (let i = 0; i < count; i++) {
    const [x, y, a] = at(i / count), l = size * (1 - 0.36 * i / count);
    out += leaf(x, y, a - 38, l) + leaf(x, y, a + 38, l);
  }
  const [x, y, a] = at(0.97);
  return `<path d="${stem}" fill="none" stroke="${GILT.mid}" stroke-width="${n1(size * 0.055)}" stroke-linecap="round"/>${out}${leaf(x, y, a, size * 0.62)}`;
}
/** 월계관 안에 놓는 상. 200 × 200 */
const starFacets = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => {
  const p = (k) => { const a = k / 10 * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r * 0.42 : r; return `${n1(cx + Math.cos(a) * q)} ${n1(cy + Math.sin(a) * q)}`; };
  return `<path d="M${cx} ${cy}L${p(i)}L${p(i + 1)}Z" fill="${i % 2 ? GILT.light : [GILT.mid, '#b67f2b', '#a06d22', '#b67f2b', GILT.mid][i >> 1]}"/>`;
}).join('');
const PRIZES = [
  (g) => `<path d="M52 50H22Q18 96 66 104M148 50H178Q182 96 134 104" fill="none" stroke="url(#${g})" stroke-width="11" stroke-linecap="round"/><path d="M46 30H154Q156 112 112 128V150H88V128Q44 112 46 30Z" fill="url(#${g})"/><path d="M62 42Q62 96 88 114Q72 84 76 42Z" fill="#fff" fill-opacity=".45"/><path d="M40 22H160V36H40Z" rx="4" fill="${GILT.light}"/><path d="M74 148H126L134 166H66Z" fill="${GILT.mid}"/><path d="M54 166H146V188H54Z" fill="${GILT.deep}"/><path d="M54 166H146V171H54Z" fill="${GILT.light}"/>`,
  () => starFacets(100, 104, 92),
  (g) => `<path d="M58 8H92L112 78H84Z" fill="#a5282b"/><path d="M142 8H108L88 78H116Z" fill="#cf3b3b"/><circle cx="100" cy="126" r="64" fill="url(#${g})"/><circle cx="100" cy="126" r="51" fill="none" stroke="${GILT.deep}" stroke-opacity=".7" stroke-width="3"/>${starFacets(100, 128, 38)}`,
];
/** 상 하나를 월계관으로 감싼 것. (cx, cy) 가운데, 지름 size */
function emblem(kind, cx, cy, size) {
  const k = size / 320, g = `prize${++shadeNo}`, wrap = (inner) => `<g transform="scale(${k.toFixed(4)})">${inner}</g>`;
  return [art('float laurel', cx - size / 2, cy - size / 2, size, size, wrap([-1, 1].map((w) => laurelSvg(160, 156, 122, 126, w, 10, 50)).join(''))),
    art('float prize', cx - 88 * k, cy - 92 * k, 176 * k, 176 * k, `<defs>${giltDefs(g, 20)}</defs><g transform="scale(${(k * 0.88).toFixed(4)})">${PRIZES[kind % 3](g)}</g>`)];
}
/** 가운데 구슬이 있는 가는 금줄 */
const giltRule = (cx, cy, w) => art('rule', cx - w / 2, cy - 12, w, 24, `<path d="M10 12H${n1(w / 2 - 44)}M${n1(w / 2 + 44)} 12H${n1(w - 10)}" stroke="${GILT.mid}" stroke-width="2.500"/><g fill="${GILT.light}"><circle cx="8" cy="12" r="4.500"/><circle cx="${n1(w - 8)}" cy="12" r="4.500"/><circle cx="${n1(w / 2)}" cy="12" r="10"/></g><g fill="none" stroke="${GILT.light}" stroke-width="2.500"><circle cx="${n1(w / 2 - 30)}" cy="12" r="6"/><circle cx="${n1(w / 2 + 30)}" cy="12" r="6"/></g>`);

/** 화면 둘레: 짝수 화면은 번갈아 켜지는 전구, 홀수 화면은 모서리 금장식과 늘어뜨린 술 */
function galaBorder(root, n) {
  if (n % 2 === 0) {
    const m = 30, rows = ['', ''], cols = Math.round((W - m * 2) / 48), lines = Math.round((H - m * 2) / 48);
    let i = 0;
    const bulb = (x, y) => { rows[i++ % 2] += `<circle cx="${n1(x)}" cy="${n1(y)}" r="13" fill="#ffb84a" fill-opacity=".24"/><circle cx="${n1(x)}" cy="${n1(y)}" r="5.500" fill="${GILT.pale}"/>`; };
    for (let k = 0; k < cols; k++) bulb(m + (W - m * 2) * k / cols, m);
    for (let k = 0; k < lines; k++) bulb(W - m, m + (H - m * 2) * k / lines);
    for (let k = 0; k < cols; k++) bulb(W - m - (W - m * 2) * k / cols, H - m);
    for (let k = 0; k < lines; k++) bulb(m, H - m - (H - m * 2) * k / lines);
    root.append(art('float stage still', 0, 0, W, H, `<rect x="52" y="52" width="${W - 104}" height="${H - 104}" fill="none" stroke="${GILT.mid}" stroke-opacity=".75" stroke-width="2"/>`), art('float bulbs stage', 0, 0, W, H, rows[0]), art('float bulbs odd stage', 0, 0, W, H, rows[1]));
    return;
  }
  const corner = `<path d="M40 40H330M40 40V250M40 84Q84 84 84 40M40 112Q112 112 112 40" fill="none" stroke="${GILT.mid}" stroke-width="2.500"/><g fill="${GILT.light}"><circle cx="40" cy="40" r="13"/><circle cx="330" cy="40" r="6"/><circle cx="230" cy="40" r="4.500"/><circle cx="40" cy="250" r="6"/></g>`;
  root.append(art('float stage still', 0, 0, W, H, `${corner}<g transform="translate(${W} 0) scale(-1 1)">${corner}</g><g transform="translate(0 ${H}) scale(1 -1)">${corner}</g><g transform="translate(${W} ${H}) scale(-1 -1)">${corner}</g>`));
  const tassel = `<path d="M22 0V26" stroke="${GILT.mid}" stroke-width="2.500"/><circle cx="22" cy="32" r="8" fill="${GILT.light}"/><path d="M14 42H30L34 60H10Z" fill="${GILT.mid}"/><path d="M12 60L4 128M16 60L12 136M22 60V142M28 60L32 136M32 60L40 128" stroke="${GILT.light}" stroke-width="2.200" stroke-linecap="round"/>`;
  root.append(art('float dangle', 18, 252, 44, 146, tassel), art('float dangle', W - 62, 252, 44, 146, tassel));
}

/**
 * 사진이 있는 폴더의 깊이(source 바로 아래가 1)로 정하는 상: 두 번째까지 우승컵, 세 번째 별, 네 번째부터 메달.
 * 세 번째 폴더에서는 폴더와 이름이 같은 대표 사진만 별이고, 나머지 사진은 그 폴더에 딸린 한 단계 아래로 보아 메달이다
 */
function prizeOf(src) {
  const parts = src.split('/'), name = parts.pop(), depth = parts.length;
  const key = (v) => v.normalize('NFC').trim().replace(/^[\[(]?\d{1,3}[\])]?(?:[._\-)]\s*|\s+)(?=\D)/, '').replace(/[_\s]/g, '').toLowerCase();
  if (depth <= 2) return 0;
  return depth === 3 && key(name.replace(/\.[^.]+$/, '')) === key(parts.at(-1)) ? 1 : 2;
}

LAYOUTS.award = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 4 > 1;
  const a = arrange(s, ratio, { pad: under ? 78 : 92, gap: 64, side: narrow ? 420 : 560, foot: 216, bare: 176, edge: [20, 20, 20, 20], flip, under }), f = a.frame, t = a.text;
  gala(root, n);
  galaBorder(root, n);
  const print = mounted('gilt', pic, a);
  print.prepend(el('rim'));
  const box = under ? place(textBlock(s, 96, { row: true, center: true }), 260, t.y + 2, W - 520, t.h - 14) : place(textBlock(s, narrow ? 108 : 128, { center: true }), t.x, 92, t.w, H - 184 - 200); // 상이 놓일 200 은 언제나 남긴다
  root.append(print, box);
  root.refit = () => {
    const parts = [...box.children];
    if (root.decked || !parts.length) return;
    root.decked = true;
    const prize = prizeOf(s.src);
    if (under) { // 글 왼쪽에 상을 놓고, 상과 글을 함께 가운데로 맞춘다
      const size = 160, x = box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)) + size / 2 + 12;
      box.style.left = `${box.offsetLeft + size / 2 + 12}px`;
      print.before(...emblem(prize, x - 24 - size / 2, box.offsetTop + box.offsetHeight / 2, size));
      return;
    }
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first;
    const size = Math.min(narrow ? 300 : 360, t.w * 0.8, H - 184 - tall - 34), top = (H - size - 34 - tall) / 2, cx = t.x + t.w / 2, y = top + size + 34 - first;
    box.style.top = `${y}px`;
    print.before(...emblem(prize, cx, top + size / 2, size));
    if (parts.length > 1) print.before(giltRule(cx, y + (parts[0].offsetTop + parts[0].offsetHeight + parts[1].offsetTop) / 2, Math.min(420, t.w * 0.8)));
  };
};
/** 표지: 큰 월계관 안에 제목, 아래 리본에 부제목 */
PAGES.award = (root, s) => {
  const k = Math.min(1, W / 1920), rx = 650 * k, ry = 400, cx = W / 2, cy = 486, size = 118 * (0.4 + 0.6 * k);
  gala(root, s.order);
  galaBorder(root, s.order ? 0 : 1);
  for (const way of [-1, 1]) {
    const x = way < 0 ? cx - rx - 100 : cx, w = rx + 100;
    root.append(art('float laurel', x, 60, w, 900, laurelSvg(cx - x, cy - 60, rx, ry, way, 15, size, 0.12, 0.83)));
  }
  root.append(place(textBlock(s, 172, { center: true, parts: ['title'] }), cx - rx * 0.71, 200, rx * 1.42, 500));
  if (s.sub) {
    const w = 1120 * k, h = 128, g = `sash${++shadeNo}`, y = 800, tail = 150 * k;
    root.append(art('float sash', cx - w / 2 - tail, y - 10, w + tail * 2, h + 60, `<defs>${giltDefs(g, 0)}</defs><g transform="translate(0 10)"><path d="M0 40H${n1(tail + 60)}V${h + 40}H0L${n1(54 * k)} ${h / 2 + 40}Z" fill="${GILT.mid}"/><path d="M${n1(w + tail * 2)} 40H${n1(w + tail - 60)}V${h + 40}H${n1(w + tail * 2)}L${n1(w + tail * 2 - 54 * k)} ${h / 2 + 40}Z" fill="${GILT.mid}"/><path d="M${n1(tail)} ${h}h60v40Z" fill="${GILT.deep}"/><path d="M${n1(w + tail)} ${h}h-60v40Z" fill="${GILT.deep}"/><rect x="${n1(tail)}" width="${n1(w)}" height="${h}" fill="url(#${g})"/><rect x="${n1(tail)}" width="${n1(w)}" height="${h}" fill="${GILT.light}" fill-opacity=".45"/><path d="M${n1(tail)} 9H${n1(w + tail)}M${n1(tail)} ${h - 9}H${n1(w + tail)}" stroke="${GILT.deep}" stroke-opacity=".6" stroke-width="2"/></g>`),
      place(textBlock(s, 62, { center: true, parts: ['sub'] }), cx - w / 2 + 40 * k, y + 8, w - 80 * k, h - 16));
  }
  return true;
};
