'use strict';
// 사계절. 자리 잡는 법은 넷이 같고, 풍경과 사진 틀, 글자, 바닥에 서는 소품이 철마다 다르다
//   봄: 색종이를 오려 붙인 꽃과 나비     여름: 하늘과 바다와 모래밭
//   가을: 체크무늬 식탁보와 단풍, 수확   겨울: 눈 내리는 숲과 눈사람
(() => {
let no = 0;
const uid = (name) => `${name}${++no}`;
const ring = (n, make) => Array.from({ length: n }, (_, i) => make(i / n * 360, i)).join('');
/** 400 × 400 안에 그린 소품을 (x, y) 에 size 크기로 놓는다. 움직이는 부분은 따로 떼어 둔다 */
const stand = (draw, x, y, size) => {
  const k = size / 400;
  return draw((cls, bx, by, bw, bh, inner) => art(`float ${cls}`, x + bx * k, y + by * k, bw * k, bh * k, `<g transform="scale(${k.toFixed(4)})">${inner}</g>`));
};
/** 하늘에서 내리는 것들. 같은 그림을 위아래로 두 벌 이어 끝없이 내린다 */
function downfall(cls, count, seed, make) {
  const d = dice(seed);
  let one = '';
  for (let i = 0; i < count; i++) one += make(d() * (W + 40), 30 + d() * (H - 60), d);
  return art(`float downfall stage ${cls}`, -20, -H, W + 40, H * 2, `${one}<g transform="translate(0 ${H})">${one}</g>`);
}

/**
 * 네 계절이 함께 쓰는 자리 잡기. 사진 옆(또는 아래)에 글을 두고, 글 아래 남는 자리의 바닥에 소품을 하나 세운다.
 * set: room 쓸 수 있는 칸, edge 사진 틀 폭, floor 소품이 서는 높이, scene 풍경, frame 사진 틀 그림, props 소품들
 */
const season = (style, set) => {
  LAYOUTS[style] = (root, s, pic, ratio) => {
    const n = s.order, narrow = W < 1600, flip = n % 2 === 0, long = (s.sub || '').length, wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50);
    const { x: x0, y: y0, w: rw, h: rh } = set.room(wide), edge = set.edge, [t, r, b, l] = edge, size0 = narrow ? set.size * 0.82 : set.size;
    const print = (f) => { const m = mounted('seasonprint', pic, { frame: f, edge }); m.insertAdjacentHTML('afterbegin', `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(f.w)}" height="${n1(f.h)}">${set.frame(f.w, f.h, n)}</svg>`); return m; };
    const prop = (i) => set.props[i % set.props.length];
    if (wide) {
      const foot = s.sub ? 216 : 176, f = contain(ratio, rw - l - r, rh - foot - t - b), w = f.w + l + r, h = f.h + t + b, frame = { x: (W - w) / 2, y: y0 + (rh - foot - h) / 2, w, h };
      const low = frame.y + h, size = Math.min(H - low - 30, 190);
      root.append(...set.scene(n, { wide, flip, frame, split: low - h * 0.3 }), print(frame), ...stand(prop(n), x0, H - 24 - size, size), ...stand(prop(n + 2), W - x0 - size, H - 24 - size, size),
        place(textBlock(s, size0 * 0.84, { row: true, center: true }), x0 + size + 36, low + 14, rw - size * 2 - 72, H - low - 44));
      return;
    }
    const gap = narrow ? 56 : 84, side = narrow ? 410 : 520, f = contain(ratio, rw - gap - side - l - r, rh - t - b), w = f.w + l + r, h = f.h + t + b, tw = Math.min(rw - gap - w, 640), left = (W - w - gap - tw) / 2;
    const frame = { x: flip ? left + tw + gap : left, y: y0 + (rh - h) / 2, w, h }, tx = flip ? left : left + w + gap;
    const box = place(textBlock(s, size0, { center: true }), tx, y0, tw, rh);
    root.append(...set.scene(n, { wide, flip, frame, split: flip ? left + tw + gap / 2 : left + w + gap / 2 }), print(frame), box);
    root.refit = () => {
      const parts = [...box.children];
      if (root.laid || !parts.length) return;
      root.laid = true;
      const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, floor = set.floor, size = Math.min(floor - y0 - tall - 54, tw * 0.86, s.sub ? 380 : 470), has = size >= 140;
      box.style.top = `${y0 + Math.max(0, ((has ? floor - size - 34 : y0 + rh) - y0 - tall) / 2) - first}px`;
      if (has) box.before(...stand(prop(n), tx + (tw - size) / 2, floor - size, size));
    };
  };
  PAGES[style] = (root, s) => { set.page(root, s, Math.min(1, W / 1920), s.order > 0); return true; };
  CENTERED.add(style);
};

/** 표지 글을 화면 가운데(mid)로 내린다. 양옆 소품(높이 top 부터, 사이 폭 gap)보다 넓은 줄은 소품 위까지만 내려온다 */
function settle(root, box, mid, top, gap) {
  root.refit = () => {
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, unit = box.offsetWidth / (box.getBoundingClientRect().width || box.offsetWidth);
    let y = mid - tall / 2;
    for (const p of parts) {
      const r = document.createRange();
      r.selectNodeContents(p);
      const pad = parseFloat(getComputedStyle(p).paddingLeft) * 2;
      if (r.getBoundingClientRect().width * unit + pad > gap - 60) y = Math.min(y, top - 30 - (p.offsetTop - first + p.offsetHeight));
    }
    box.style.top = `${Math.max(60, y) - first}px`;
  };
}

/* ---------- 봄 ---------- */
const SPRING = { paper: '#f2f1ec', sky: '#a9d4f9', sun: '#fbd235', green: '#6f9f7c', deep: '#3f7350', leaf: '#4a7d5a', pink: '#f7b3cf', rose: '#e8638f', coral: '#ee5a3a', blue: '#aebfec', violet: '#a678b8' };
/** 결이 있는 색종이를 오린 모양 */
function cut(shape, fill) {
  const id = uid('cut');
  return `<defs><pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="9" height="9" fill="${fill}"/><path d="M0 2H9" stroke="#fff" stroke-opacity=".2" stroke-width="2.200"/><path d="M4 0V9" stroke="#000" stroke-opacity=".035" stroke-width="2"/></pattern></defs>${shape(`url(#${id})`)}`;
}
const bloomHead = (cx, cy, r, count, fill, core) => cut((f) => ring(count, (a) => `<ellipse cx="${cx}" cy="${n1(cy - r * 0.6)}" rx="${n1(r * 2.1 / count + r * 0.05)}" ry="${n1(r * 0.46)}" fill="${f}" transform="rotate(${a} ${cx} ${cy})"/>`) + `<circle cx="${cx}" cy="${cy}" r="${n1(r * 0.4)}" fill="${f}"/>`, fill) + `<circle cx="${cx}" cy="${cy}" r="${n1(r * 0.27)}" fill="${core}"/>` + ring(6, (a) => `<circle cx="${cx}" cy="${n1(cy - r * 0.14)}" r="${n1(r * 0.03)}" fill="#fff" transform="rotate(${a} ${cx} ${cy})"/>`);
const stalk = (d, w = 11) => `<path d="${d}" fill="none" stroke="${SPRING.leaf}" stroke-width="${w}" stroke-linecap="round"/>`;
const blade = (x, y, turn, len, fat = 24) => `<path d="M0 0C${-fat} ${n1(-len * 0.35)} ${-fat} ${n1(-len * 0.75)} 0 ${-len}C${fat} ${n1(-len * 0.75)} ${fat} ${n1(-len * 0.35)} 0 0Z" fill="${SPRING.leaf}" transform="translate(${x} ${y}) rotate(${turn})"/>`;
const SPRING_PROPS = [
  (bit) => [bit('sprouting', 40, 0, 320, 400, stalk('M160 400C152 320 166 240 158 130') + blade(158, 330, -48, 130) + blade(158, 300, 46, 130) + bloomHead(158, 104, 100, 8, SPRING.coral, SPRING.sun))],
  (bit) => [bit('sprouting', 20, 0, 360, 400, stalk('M176 400C180 320 140 250 104 176') + stalk('M178 340C190 270 230 230 266 156') + blade(170, 330, -64, 96, 18) + blade(184, 310, 66, 96, 18) + blade(140, 250, -72, 70, 15) + bloomHead(100, 122, 92, 7, SPRING.pink, SPRING.rose) + bloomHead(268, 96, 88, 7, SPRING.pink, SPRING.rose))],
  (bit) => [bit('sprouting', 50, 0, 300, 400, stalk('M150 400V150') + [340, 280, 222].map((y, i) => blade(150, y, -72, 118 - i * 16, 19) + blade(150, y, 72, 118 - i * 16, 19)).join('') + cut((f) => `<path d="M58 20Q78 48 100 26Q122 4 150 26Q178 4 200 26Q222 48 242 20Q262 60 214 108Q190 134 186 168H114Q110 134 86 108Q38 60 58 20Z" fill="${f}"/>`, SPRING.sun))],
  (bit) => [bit('sprouting', 50, 0, 300, 400, stalk('M150 400C142 320 156 250 150 180') + blade(148, 390, -34, 200, 30) + blade(152, 390, 34, 200, 30) + cut((f) => `<path d="M64 60C84 40 96 60 104 78C112 40 130 14 150 8C170 14 188 40 196 78C204 60 216 40 236 60C250 130 214 198 150 200C86 198 50 130 64 60Z" fill="${f}"/>`, SPRING.rose) + `<path d="M104 80C104 130 124 170 150 196M196 80C196 130 176 170 150 196" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/>`)],
  (bit) => [bit('sprouting', 20, 20, 360, 380, [[90, 128, -16], [270, 118, 16], [180, 70, 0]].map(([x, y, r]) => stalk(`M180 380Q${(x + 180) / 2} 280 ${x} ${y + 40}`, 9) + `<g transform="rotate(${r} ${x} ${y})">${cut((f) => `<path d="M${x - 62} ${y - 34}q20-22 36 0q26-30 52 0q16-22 36 0q8 78-62 88q-70-10-62-88z" fill="${f}"/>`, SPRING.violet)}</g>`).join('') + blade(176, 380, -58, 170, 26) + blade(184, 380, 58, 170, 26))],
];
const butterfly = (x, y, size, wing, spot, turn) => art('float flutter', x, y, size, size, `<g transform="scale(${n1(size / 20)}) scale(.1) rotate(${turn} 100 100)">${cut((f) => `<path d="M100 96C74 30 16 26 18 70C20 104 66 112 98 104C60 110 40 140 56 162C76 180 98 146 100 112C102 146 124 180 144 162C160 140 140 110 102 104C134 112 180 104 182 70C184 26 126 30 100 96Z" fill="${f}"/>`, wing)}<g fill="${spot}"><circle cx="50" cy="70" r="13"/><circle cx="150" cy="70" r="13"/><circle cx="76" cy="146" r="8"/><circle cx="124" cy="146" r="8"/></g><path d="M100 78V138" stroke="${SPRING.deep}" stroke-width="9" stroke-linecap="round"/><path d="M98 76Q88 52 74 50M102 76Q112 52 126 50" fill="none" stroke="${SPRING.deep}" stroke-width="5" stroke-linecap="round"/></g>`);
/** 꽃마다 나비가 한 마리씩 맴돈다 */
const SPRING_STANDS = SPRING_PROPS.map((draw, i) => (bit) => { const b = butterfly(0, 0, 104, [SPRING.sun, '#8fb8ee', SPRING.coral, '#8fb8ee', SPRING.coral][i], '#fff', i % 2 ? 18 : -18); return [...draw(bit), bit('flutter', i % 2 ? 0 : 296, i === 1 ? 176 : 6, 104, 104, b.firstElementChild.innerHTML)]; });
const blot = (cx, cy, r, seed, fill) => art('float blob stage', cx - r, cy - r, r * 2, r * 2, cut((f) => `<path d="${dropPath(r, r, r, r, seed)}" fill="${f}"/>`, fill));
const petalFall = (seed) => downfall('slow', 13, seed, (x, y, d) => `<path d="M0 0C-9-8-9-20 0-26C9-20 9-8 0 0Z" fill="${d() > 0.5 ? SPRING.pink : '#fff'}" fill-opacity=".85" transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(d() * 360)})"/>`);

season('springday', {
  size: 128, edge: [44, 44, 44, 44], floor: H + 6, props: SPRING_STANDS,
  room: () => ({ x: 64, y: 58, w: W - 128, h: H - 116 }),
  scene(n, { flip, wide }) {
    const [ground, a, b] = [[SPRING.paper, '#ffd98a', SPRING.blue], [SPRING.sky, SPRING.sun, '#c7e5b0'], [SPRING.paper, SPRING.pink, SPRING.sun], [SPRING.sun, '#ffe58a', SPRING.sky]][n % 4];
    const base = el('bg paper');
    base.style.background = ground;
    const far = flip ? W - 30 : 30, near = W - far;
    return [base, blot(far, H - 40, 330, n + 1, a), blot(near, 10, wide ? 200 : 190, n + 4, b), petalFall(n * 7 + 3)];
  },
  frame(w, h, n) { // 구름처럼 둘레를 둥글게 오린 색종이
    const r = 38, nx = Math.round((w - r * 2) / 78), ny = Math.round((h - r * 2) / 78), dots = [];
    for (let i = 0; i <= nx; i++) for (const y of [r, h - r]) dots.push([r + i * (w - r * 2) / nx, y]);
    for (let i = 1; i < ny; i++) for (const x of [r, w - r]) dots.push([x, r + i * (h - r * 2) / ny]);
    return cut((f) => `<g fill="${f}"><rect x="${r}" y="${r}" width="${n1(w - r * 2)}" height="${n1(h - r * 2)}"/>${dots.map(([x, y]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}"/>`).join('')}</g>`, [SPRING.green, '#ffffff', '#8fb8ee', SPRING.coral][n % 4]);
  },
  page(root, s, k, last) {
    const base = el('bg paper'), size = 430 * k, tw = W * (W < 1600 ? 0.62 : 0.6);
    base.style.background = last ? SPRING.sun : SPRING.sky;
    const box = place(textBlock(s, last ? (W < 1600 ? 114 : 146) : 176, { center: true }), (W - tw) / 2, 84, tw, H - 84 - size), title = box.querySelector('.title');
    if (title) { // 낱말마다 색종이 색을 바꾼다
      const words = title.textContent.split(/\s+/), inks = last ? [SPRING.deep, '#c0392b', SPRING.deep] : [SPRING.deep, '#d9457b', SPRING.deep];
      title.replaceChildren(...words.flatMap((w, i) => { const b = el('word', 'span'); b.textContent = w; b.style.color = inks[i % 3]; return i ? [' ', b] : [b]; }));
    }
    root.append(base, blot(0, 60, 250, 2, last ? '#ffe68f' : '#c9e6fb'), blot(W, H, 330, 5, last ? '#ffe68f' : '#c9e6fb'), petalFall(last ? 41 : 17),
      butterfly(150 * k, 90 * k, 190 * k, last ? SPRING.coral : SPRING.sun, '#fff', -16), butterfly(W - 340 * k, 120 * k, 170 * k, last ? '#8fb8ee' : SPRING.coral, SPRING.sun, 18),
      ...stand(SPRING_PROPS[last ? 3 : 0], 20 * k, H - size + 6, size), ...stand(SPRING_PROPS[last ? 4 : 1], W - size - 20 * k, H - size + 6, size), box);
    settle(root, box, H * 0.47, H - size, W - size * 2 - 40 * k);
  },
});

/* ---------- 여름 ---------- */
const SUMMER = { sky: '#74c6eb', sea: '#2b95ea', deep: '#1b78cf', sand: '#eed777', ink: '#16335e', coral: '#e9694a', sun: '#ffe27a', foam: '#d6f0fb', white: '#fffdf4' };
const pen = (w = 7) => `stroke="${SUMMER.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const SUMMER_PROPS = [
  // 파라솔과 의자
  (bit) => [bit('still', 90, 150, 300, 250, `<path d="M126 -20L104 244" ${pen(12)}/><path d="M150 92L186 190H282" fill="none" ${pen(9)}/><path d="M146 84L176 78L212 182L184 192Z" fill="${SUMMER.coral}" ${pen(6)}/><path d="M184 176H280V194H190Z" fill="${SUMMER.coral}" ${pen(6)}/><path d="M194 194L174 246M266 194L284 246" ${pen(9)}/>`),
    bit('rubber', 10, 6, 390, 190, `<g transform="rotate(-9 200 110)"><path d="M14 172C24 60 104 14 200 12C296 14 376 60 386 172Z" fill="${SUMMER.white}" ${pen()}/><path d="M14 172C24 60 104 14 200 12C130 40 98 96 92 172ZM162 172C164 96 176 40 200 12C224 40 236 96 238 172ZM308 172C302 96 270 40 200 12C296 14 376 60 386 172Z" fill="${SUMMER.coral}" ${pen(5)}/></g>`)],
  // 비치볼
  (bit) => [bit('still', 70, 360, 260, 36, `<ellipse cx="130" cy="18" rx="118" ry="14" fill="${SUMMER.ink}" fill-opacity=".16"/>`),
    bit('ball', 50, 76, 300, 300, `<circle cx="150" cy="150" r="142" fill="${SUMMER.white}"/><path d="M150 150L150 8A142 142 0 0 1 273 79ZM150 150L273 221A142 142 0 0 1 150 292ZM150 150L27 221A142 142 0 0 1 27 79Z" fill="${SUMMER.coral}"/><path d="M150 150L273 79A142 142 0 0 1 273 221Z" fill="${SUMMER.sun}"/><path d="M150 150L150 292A142 142 0 0 1 27 221Z" fill="${SUMMER.sea}"/><path d="M150 8V292M27 79L273 221M273 79L27 221" ${pen(5)}/><circle cx="150" cy="150" r="142" fill="none" ${pen()}/><circle cx="150" cy="150" r="24" fill="${SUMMER.white}" ${pen(5)}/>`)],
  // 서프보드 두 장
  (bit) => [bit('still', 60, 0, 290, 400, [[86, -8, SUMMER.coral, SUMMER.white], [196, 9, SUMMER.white, SUMMER.sea]].map(([x, r, a, b]) => `<g transform="rotate(${r} ${x} 390)"><path d="M${x} 14C${x + 62} 90 ${x + 64} 290 ${x + 34} 388H${x - 34}C${x - 64} 290 ${x - 62} 90 ${x} 14Z" fill="${a}" ${pen()}/><path d="M${x - 52} 190Q${x} 236 ${x + 52} 190V236Q${x} 282 ${x - 52} 236Z" fill="${b}" ${pen(5)}/><path d="M${x} 24V384" ${pen(5)}/></g>`).join(''))],
  // 튜브
  (bit) => [bit('rubber', 20, 50, 360, 350, `<circle cx="180" cy="175" r="116" fill="none" stroke="${SUMMER.ink}" stroke-width="112"/><circle cx="180" cy="175" r="116" fill="none" stroke="${SUMMER.white}" stroke-width="98"/>${[0, 90, 180, 270].map((a) => `<path d="M${n1(180 + Math.cos((a - 22) * Math.PI / 180) * 116)} ${n1(175 + Math.sin((a - 22) * Math.PI / 180) * 116)}A116 116 0 0 1 ${n1(180 + Math.cos((a + 22) * Math.PI / 180) * 116)} ${n1(175 + Math.sin((a + 22) * Math.PI / 180) * 116)}" fill="none" stroke="${SUMMER.coral}" stroke-width="98"/>`).join('')}<path d="M92 110Q122 66 172 60" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="12" stroke-linecap="round"/>`)],
  // 시원한 음료
  (bit) => [bit('rubber', 80, 0, 260, 400, `<path d="M150 150L190 14" ${pen(20)}/><path d="M150 150L190 14" stroke="${SUMMER.coral}" stroke-width="9" stroke-linecap="round"/><path d="M34 112H206L180 392H60Z" fill="${SUMMER.white}" ${pen()}/><path d="M44 172Q78 152 120 172T196 172L177 384H64Z" fill="#ffb23e"/><rect x="78" y="196" width="44" height="44" rx="8" fill="#fff" fill-opacity=".6" transform="rotate(-12 100 218)"/><rect x="124" y="240" width="40" height="40" rx="8" fill="#fff" fill-opacity=".6" transform="rotate(16 144 260)"/><path d="M34 112H206L180 392H60Z" fill="none" ${pen()}/><circle cx="52" cy="100" r="50" fill="${SUMMER.sun}" ${pen(6)}/><circle cx="52" cy="100" r="33" fill="#fff6c4"/><path d="M52 68V132M24 84L80 116M80 84L24 116" ${pen(4)}/>`)],
];
/** 물결 윗선을 가진 띠. 옆으로 밀려도 끝이 보이지 않게 넉넉히 뻗는다 */
function tide(cls, x, y, w, h, fill, len, high, crest = SUMMER.foam) {
  const over = 90, all = w + over * 2;
  let d = `M0 ${high}`;
  for (let p = 0; p < all; p += len) d += `q${len / 4} ${-high} ${len / 2} 0t${len / 2} 0`;
  return art(`float tide stage ${cls}`, x - over, y, all, h, `<path d="${d}V${h}H0Z" fill="${fill}"/><path d="${d}" fill="none" stroke="${crest}" stroke-width="7" stroke-linecap="round"/>`);
}
/** 칸 안에서만 보이는 물결 */
const inside = (x, w, ...waves) => { const c = place(el('float still stage summerpane'), x, 0, w, H); c.append(...waves); return c; };
const slabOf = (x, y, w, h, fill) => art('float still stage', x, y, w, h, `<rect width="${n1(w)}" height="${n1(h)}" fill="${fill}"/>`);
const sunburst = (cx, cy, r) => art('float rosette stage', cx - r, cy - r, r * 2, r * 2, `<g stroke="${SUMMER.sun}" stroke-linecap="round" stroke-width="${n1(r * 0.05)}">${ring(20, (a, i) => `<path d="M${r} ${n1(r * (i % 2 ? 0.22 : 0.06))}V${n1(r * 0.36)}" transform="rotate(${a} ${r} ${r})"/>`)}</g><circle cx="${r}" cy="${r}" r="${n1(r * 0.54)}" fill="${SUMMER.sun}"/>`);
const gull = (x, y, k) => art('float drifting', x, y, 120 * k, 50 * k, `<path d="M6 34Q30 4 60 36Q90 4 114 34" fill="none" stroke="${SUMMER.white}" stroke-width="8" stroke-linecap="round" transform="scale(${k})"/>`);

season('summerday', {
  size: 124, edge: [14, 14, 14, 14], floor: H - 62, props: SUMMER_PROPS,
  room: () => ({ x: 76, y: 70, w: W - 152, h: H - 140 }),
  scene(n, { wide, flip, frame, split }) {
    const base = el('bg paper');
    base.style.background = SUMMER.sky;
    if (wide) return [base, sunburst(flip ? W - 60 : 60, 60, 230), gull(flip ? 90 : W - 230, 130, 1), tide('', 0, split - 160, W, H, SUMMER.sea, 260, 20), tide('back', 0, split - 40, W, H, SUMMER.sand, 420, 22)];
    const px = flip ? split : 0, pw = flip ? W - split : split, tx = flip ? 0 : split, sandy = n % 3 !== 1, [a, b, c] = sandy ? [SUMMER.sky, SUMMER.sea, SUMMER.deep] : [SUMMER.sea, SUMMER.deep, '#1566b8'];
    return [base, slabOf(tx, 0, W - pw, H, sandy ? SUMMER.sand : SUMMER.sky), sandy ? null : slabOf(tx, H - 150, W - pw, 150, SUMMER.sand), slabOf(px, 0, pw, H, a),
      inside(px, pw, tide('', 0, H * 0.52, pw, H, b, 300, 24), tide('back', 0, H * 0.76, pw, H, c, 240, 20))].filter(Boolean);
  },
  frame: (w, h) => `<rect width="${n1(w)}" height="${n1(h)}" rx="26" fill="${SUMMER.white}"/>`,
  page(root, s, k, last) {
    const base = el('bg paper'), size = 350 * k, tw = W * 0.86;
    base.style.background = SUMMER.sky;
    root.append(base, sunburst(W - 300 * k, 210, 230 * k), gull(170 * k, 90, 1.3 * k), gull(400 * k, 150, 0.9 * k),
      tide('', 0, 236, W, H, SUMMER.sea, 300, 24), tide('back', 0, 400, W, H, SUMMER.deep, 240, 18, SUMMER.sea), tide('', 0, 800, W, H, SUMMER.sand, 520, 30),
      ...stand(SUMMER_PROPS[last ? 2 : 0], 110 * k, H - 40 - size, size), ...stand(SUMMER_PROPS[last ? 4 : 1], W - 110 * k - size * 0.8, H - 40 - size * 0.8, size * 0.8),
      place(textBlock(s, last ? 150 : 178, { center: true }), (W - tw) / 2, 276, tw, Math.min(500, H - 40 - size - 276 + (W < 1600 ? 0 : 10))));
  },
});

/* ---------- 가을 ---------- */
const FALL = { cloth: '#fbdcb0', check: '#eeb678', cream: '#fff6df', orange: '#e2511b', brown: '#5b2d14', green: '#7f8f4e' };
const LEAVES = ['#e8682f', '#c93a22', '#f0a03a', '#b5522b', '#d98a3d'];
/** 단풍잎 하나. 겹쳐 번진 물감처럼 두 번 칠한다 */
function maple(x, y, r, turn, fill) {
  const half = [[0, 1], [9, 0.72], [17, 0.76], [27, 0.44], [40, 0.74], [52, 0.98], [61, 0.7], [72, 0.7], [80, 0.36], [98, 0.6], [110, 0.76], [122, 0.5], [150, 0.34], [176, 0.26]];
  const pts = [...half, ...half.slice(1).reverse().map(([a, q]) => [-a, q])].map(([a, q]) => `${n1(Math.sin(a * Math.PI / 180) * q * r)} ${n1(-Math.cos(a * Math.PI / 180) * q * r)}`);
  const vein = [0, 52, -52, 110, -110].map((a) => `M0 0L${n1(Math.sin(a * Math.PI / 180) * r * 0.7)} ${n1(-Math.cos(a * Math.PI / 180) * r * 0.7)}`).join('');
  return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})"><path d="M${pts.join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="${n1(r * 0.09)}" stroke-linejoin="round"/><path d="M${pts.join('L')}Z" fill="#fff" fill-opacity=".16" transform="scale(.72) translate(${n1(r * 0.1)} ${n1(-r * 0.06)})"/><path d="${vein}M0 0V${n1(r * 0.72)}" fill="none" stroke="#7a2c12" stroke-opacity=".5" stroke-width="${n1(r * 0.045)}" stroke-linecap="round"/></g>`;
}
const sprig = (x, y, len, turn, fill) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})"><path d="M0 0V${n1(-len)}" stroke="#7a5a2c" stroke-width="4" stroke-linecap="round"/>${[0.25, 0.45, 0.65, 0.85].map((t) => [-1, 1].map((q) => `<ellipse cx="${n1(q * len * 0.12)}" cy="${n1(-len * t - len * 0.06)}" rx="${n1(len * 0.065)}" ry="${n1(len * 0.14)}" fill="${fill}" transform="rotate(${q * 46} ${n1(q * len * 0.12)} ${n1(-len * t - len * 0.06)})"/>`).join('')).join('')}<ellipse cx="0" cy="${n1(-len * 1.05)}" rx="${n1(len * 0.065)}" ry="${n1(len * 0.13)}" fill="${fill}"/></g>`;
/** 화면 구석에 드리운 단풍 다발 */
function garland(right, bottom, size, seed) {
  const d = dice(seed * 97 + 11);
  let out = '';
  for (const [x, y, len, a] of [[0.5, 0.06, 0.34, 100], [0.08, 0.5, 0.34, 172], [0.3, 0.16, 0.36, 124], [0.16, 0.3, 0.32, 150]]) out += sprig(x * size, y * size, len * size, a, [FALL.green, '#c9a04a'][Math.floor(d() * 2)]);
  for (const [x, y, r] of [[0.7, 0.05, 0.085], [0.05, 0.72, 0.085], [0.52, 0.09, 0.11], [0.09, 0.53, 0.11], [0.35, 0.09, 0.14], [0.1, 0.35, 0.13], [0.26, 0.24, 0.11], [0.15, 0.14, 0.18]]) out += maple(x * size, y * size, r * size, 90 + d() * 100, LEAVES[Math.floor(d() * 5)]);
  return art('float breezy stage', right ? W - size + 26 : -26, bottom ? H - size + 26 : -26, size, size, `<g transform="translate(${right ? size : 0} ${bottom ? size : 0}) scale(${right ? -1 : 1} ${bottom ? -1 : 1})">${out}</g>`);
}
const paint = (id, a, b) => `<radialGradient id="${id}" cx=".38" cy=".3" r=".85"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const sunflower = (x, y, r) => ring(14, (a) => `<ellipse cx="${x}" cy="${n1(y - r * 0.7)}" rx="${n1(r * 0.19)}" ry="${n1(r * 0.34)}" fill="${a % 2 > 1 ? '#f2a32c' : '#f8bd42'}" stroke="#d9821e" stroke-width="2" transform="rotate(${n1(a)} ${x} ${y})"/>`) + `<circle cx="${x}" cy="${y}" r="${n1(r * 0.42)}" fill="#6b3a1a"/><circle cx="${x}" cy="${y}" r="${n1(r * 0.24)}" fill="#8f5527"/>`;
const FALL_PROPS = [
  // 호박
  (bit) => { const [a, b] = [uid('gourd'), uid('gourd')]; return [bit('rubber', 10, 70, 380, 330, `<defs>${paint(a, '#f9a94a', '#d9621c')}${paint(b, '#ffbd62', '#e67826')}</defs><path d="M176 74C172 40 184 18 214 6L232 24C212 36 208 52 212 76Z" fill="#7f8f4e" stroke="#59682f" stroke-width="4" stroke-linejoin="round"/><g stroke="#b94c12" stroke-opacity=".55" stroke-width="4"><ellipse cx="82" cy="198" rx="74" ry="112" fill="url(#${a})"/><ellipse cx="298" cy="198" rx="74" ry="112" fill="url(#${a})"/><ellipse cx="134" cy="196" rx="78" ry="124" fill="url(#${b})"/><ellipse cx="246" cy="196" rx="78" ry="124" fill="url(#${b})"/><ellipse cx="190" cy="194" rx="62" ry="128" fill="url(#${b})"/></g><path d="M150 110Q138 170 146 230" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="10" stroke-linecap="round"/>`)]; },
  // 책과 찻잔
  (bit) => [bit('still', 10, 150, 380, 250, [[24, 186, 332, 60, '#8c3a24', '#6f2a18'], [50, 122, 300, 64, '#6e7f45', '#55642f'], [36, 66, 286, 56, '#d9822e', '#b5641a']].map(([x, y, w, h, c, e]) => `<rect x="${x + 14}" y="${y + 9}" width="${w - 6}" height="${h - 18}" fill="#fff3d8"/><path d="M${x + 24} ${y + h / 2}H${x + w}M${x + 24} ${y + h / 2 + 9}H${x + w}M${x + 24} ${y + h / 2 - 9}H${x + w}" stroke="#d9bf92" stroke-width="2.500"/><path d="M${x + w + 8} ${y}H${x + 18}Q${x} ${y} ${x} ${y + h / 2}T${x + 18} ${y + h}H${x + w + 8}V${y + h - 11}H${x + 24}Q${x + 13} ${y + h - 11} ${x + 13} ${y + h / 2}T${x + 24} ${y + 11}H${x + w + 8}Z" fill="${c}" stroke="${e}" stroke-width="4" stroke-linejoin="round"/>`).join('')),
    bit('steamy', 120, 0, 130, 110, `<path d="M36 104Q14 78 36 54T36 8M88 104Q66 78 88 54T88 8" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="11" stroke-linecap="round"/>`),
    bit('still', 80, 104, 230, 116, `<path d="M166 30Q216 22 210 58Q204 88 154 84" fill="none" stroke="#e9c79a" stroke-width="13"/><path d="M18 8H174Q176 98 96 104Q16 98 18 8Z" fill="#fff9ea" stroke="#d9b98c" stroke-width="4"/><ellipse cx="96" cy="10" rx="78" ry="11" fill="#a85a25" stroke="#d9b98c" stroke-width="4"/>${maple(96, 62, 24, 0, FALL.orange)}`)],
  // 해바라기 양동이
  (bit) => [bit('sprouting', 30, 0, 340, 240, [[74, 150, -20], [270, 146, 22], [170, 84, 0]].map(([x, y, r]) => `<path d="M170 240Q${(x + 170) / 2} 190 ${x} ${y}" fill="none" stroke="#6e7f45" stroke-width="10"/>`).join('') + [[30, 190, -60], [310, 190, 60], [110, 70, -20], [236, 64, 24]].map(([x, y, r]) => sprig(170 + (x - 170) * 0.55, 210, 110, r, '#7f8f4e')).join('') + sunflower(74, 142, 70) + sunflower(268, 138, 70) + sunflower(170, 80, 78)),
    bit('still', 80, 206, 240, 194, `<path d="M14 26H226L200 188H40Z" fill="#c9d3d2" stroke="#8a9a9b" stroke-width="5" stroke-linejoin="round"/><path d="M40 40L62 180M90 40L98 180" stroke="#fff" stroke-opacity=".7" stroke-width="12" stroke-linecap="round"/><path d="M26 100H214M34 146H206" stroke="#8a9a9b" stroke-width="4"/><rect x="4" y="10" width="232" height="26" rx="13" fill="#dde4e2" stroke="#8a9a9b" stroke-width="5"/>`)],
  // 체리 파이
  (bit) => { const id = uid('pie'); return [bit('rubber', 10, 40, 380, 360, `<defs><clipPath id="${id}"><circle cx="190" cy="180" r="134"/></clipPath></defs>${ring(24, (a) => `<circle cx="190" cy="22" r="24" fill="#e6a95c" stroke="#b9732e" stroke-width="4" transform="rotate(${a} 190 180)"/>`)}<circle cx="190" cy="180" r="150" fill="#e6a95c"/><circle cx="190" cy="180" r="134" fill="#b32020" stroke="#b9732e" stroke-width="4"/><g clip-path="url(#${id})"><g fill="#d63a34">${ring(9, (a) => `<circle cx="190" cy="100" r="22" transform="rotate(${a} 190 180)"/>`)}${ring(5, (a) => `<circle cx="190" cy="142" r="20" transform="rotate(${a} 190 180)"/>`)}</g><g stroke="#b9732e" stroke-width="3" fill="#f3c27c">${[-100, -40, 20, 80].map((q) => `<rect x="${190 + q}" y="20" width="26" height="320" transform="rotate(38 190 180)"/>`).join('')}${[-100, -40, 20, 80].map((q) => `<rect x="${190 + q}" y="20" width="26" height="320" transform="rotate(-52 190 180)"/>`).join('')}</g></g>`)]; },
  // 도토리와 버섯
  (bit) => [bit('rubber', 10, 60, 230, 340, `<path d="M84 160Q80 260 60 324Q112 344 166 324Q146 260 142 160Z" fill="#fff3dc" stroke="#c79a68" stroke-width="5"/><path d="M8 168C10 70 60 12 114 12C168 12 216 70 220 168Q114 206 8 168Z" fill="#cf3d22" stroke="#8f2410" stroke-width="5"/><g fill="#fff3dc"><ellipse cx="82" cy="74" rx="20" ry="16"/><ellipse cx="150" cy="96" rx="24" ry="18"/><ellipse cx="50" cy="130" rx="18" ry="13"/><ellipse cx="112" cy="146" rx="19" ry="12"/><ellipse cx="190" cy="146" rx="13" ry="12"/></g>`),
    bit('rubber', 230, 190, 160, 210, `<path d="M18 74H142C150 142 112 186 80 204C48 186 10 142 18 74Z" fill="#c9772f" stroke="#7a4215" stroke-width="5"/><path d="M50 100Q50 140 70 166" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="9" stroke-linecap="round"/><path d="M8 78C6 34 50 24 80 24C110 24 154 34 152 78Q80 100 8 78Z" fill="#7d4a20" stroke="#5b2d14" stroke-width="5"/><path d="M78 24Q76 10 90 4" fill="none" stroke="#5b2d14" stroke-width="9" stroke-linecap="round"/><path d="M34 46L52 84M66 36L84 90M100 36L112 88M24 72L58 36M58 88L98 34M96 88L130 44" stroke="#5b2d14" stroke-opacity=".5" stroke-width="3"/>`)],
];
/** 체크무늬 식탁보 */
function gingham() {
  const id = uid('cloth');
  return art('bg paper', 0, 0, W, H, `<defs><pattern id="${id}" width="180" height="180" patternUnits="userSpaceOnUse"><rect width="180" height="180" fill="${FALL.cloth}"/><g fill="${FALL.check}"><path d="M0 0H60V180H0Z" fill-opacity=".3"/><path d="M0 0H180V60H0Z" fill-opacity=".3"/><path d="M104 0h8V180h-8zM126 0h8V180h-8z" fill-opacity=".34"/><path d="M0 104V112H180V104ZM0 126V134H180V126Z" fill-opacity=".34"/></g></pattern></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`);
}
const leafFall = (seed) => downfall('slow', 9, seed, (x, y, d) => `<g opacity=".42">${maple(x, y, 20 + d() * 14, d() * 360, LEAVES[Math.floor(d() * 5)])}</g>`);

season('fallday', {
  size: 150, edge: [20, 20, 20, 20], floor: H - 40, props: FALL_PROPS,
  room: () => ({ x: 84, y: 64, w: W - 168, h: H - 128 }),
  scene: (n, { wide, flip }) => [gingham(), leafFall(n * 5 + 7), garland(!flip, false, wide ? 330 : 300, n + 1), garland(flip, false, 420, n + 2), ...(wide ? [] : [garland(flip, true, 380, n + 3)])],
  frame: (w, h) => `<rect width="${n1(w)}" height="${n1(h)}" rx="8" fill="${FALL.cream}"/><rect x="8" y="8" width="${n1(w - 16)}" height="${n1(h - 16)}" rx="5" fill="none" stroke="${FALL.orange}" stroke-opacity=".75" stroke-width="3" stroke-dasharray="14 9" stroke-linecap="round"/>`,
  page(root, s, k, last) {
    const size = 370 * k, tw = W * 0.68;
    const box = place(textBlock(s, last ? 160 : 196, { center: true }), (W - tw) / 2, 110, tw, H - 44 - size - 130);
    settle(root, box, H * 0.46, H - 44 - size, W - size * 2 - 180 * k);
    root.append(gingham(), leafFall(last ? 23 : 9), garland(false, false, 560 * k, 1), garland(true, false, 560 * k, 2),
      ...stand(FALL_PROPS[last ? 1 : 0], 90 * k, H - 44 - size, size), ...stand(FALL_PROPS[last ? 3 : 2], W - 90 * k - size, H - 44 - size, size), box);
  },
});

/* ---------- 겨울 ---------- */
const WINTER = { top: '#6d98c9', low: '#b4cfeb', snow: '#f3f8ff', shade: '#d3e2f6', ink: '#1f4070', pine: '#6c93c4', pine2: '#557fb5', red: '#d23434', green: '#2e7d57', gold: '#ffd23f' };
const line = (w = 6) => `stroke="${WINTER.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const WINTER_PROPS = [
  // 눈사람
  (bit) => [bit('rubber', 40, 0, 320, 400, `<path d="M52 220L4 176M22 194L6 210M268 220L316 176M298 194L314 210" fill="none" stroke="#7a4a2a" stroke-width="11" stroke-linecap="round"/><circle cx="160" cy="288" r="110" fill="${WINTER.snow}" ${line()}/><path d="M66 320Q130 392 236 366" fill="none" stroke="${WINTER.shade}" stroke-width="16" stroke-linecap="round"/><circle cx="160" cy="138" r="82" fill="${WINTER.snow}" ${line()}/><path d="M78 118Q70 40 146 34Q234 30 246 106Q258 116 254 142" fill="${WINTER.red}" ${line()}/><path d="M66 122Q160 78 250 116L246 88Q160 52 72 94Z" fill="#fff" ${line()}/><circle cx="256" cy="150" r="17" fill="#fff" ${line(5)}/><circle cx="130" cy="140" r="9" fill="${WINTER.ink}"/><circle cx="192" cy="140" r="9" fill="${WINTER.ink}"/><path d="M160 154L226 170L160 174Z" fill="#ff8a34" ${line(4)}/><path d="M124 180Q156 204 190 184" fill="none" ${line(6)}/><path d="M84 200Q160 240 236 200L240 226Q160 266 82 226Z" fill="${WINTER.red}" ${line()}/><path d="M206 234L238 312L206 322L180 242Z" fill="${WINTER.red}" ${line()}/><path d="M204 262l24-8M212 288l24-8" stroke="#fff" stroke-width="8"/><circle cx="142" cy="286" r="8" fill="${WINTER.ink}"/><circle cx="142" cy="326" r="8" fill="${WINTER.ink}"/>`)],
  // 펭귄
  (bit) => [bit('rubber', 70, 10, 260, 390, `<path d="M70 372Q88 350 120 372ZM140 372Q172 350 190 372Z" fill="#ffab3d" ${line()}/><path d="M36 220Q-6 262 14 306Q40 296 52 258ZM224 220Q266 262 246 306Q220 296 208 258Z" fill="${WINTER.ink}"/><path d="M130 30C214 30 226 120 224 214C222 320 190 368 130 368C70 368 38 320 36 214C34 120 46 30 130 30Z" fill="${WINTER.ink}"/><path d="M130 122C186 74 206 122 196 212C190 306 170 350 130 350C90 350 70 306 64 212C54 122 74 74 130 122Z" fill="${WINTER.snow}"/><circle cx="98" cy="128" r="10" fill="${WINTER.ink}"/><circle cx="162" cy="128" r="10" fill="${WINTER.ink}"/><path d="M112 146H148L130 168Z" fill="#ffab3d" ${line(4)}/><g fill="#ff9fae"><circle cx="82" cy="154" r="11"/><circle cx="178" cy="154" r="11"/></g><path d="M40 190Q130 226 220 190L222 220Q130 256 38 220Z" fill="${WINTER.red}" ${line(5)}/><path d="M76 226L66 304H102L106 234Z" fill="${WINTER.red}" ${line(5)}/><path d="M70 266H104M68 286H103" stroke="#fff" stroke-width="7"/>`)],
  // 스노볼
  (bit) => [bit('still', 30, 0, 340, 400, `<circle cx="170" cy="172" r="164" fill="#dcebfb" ${line()}/><path d="M18 236Q90 196 170 226T322 232A164 164 0 0 1 60 292Q34 268 18 236Z" fill="#fff"/><path d="M158 250h24v36h-24z" fill="#7a4a2a"/><g fill="${WINTER.green}" ${line(5)}><path d="M170 150L252 256H88Z"/><path d="M170 104L238 196H102Z"/><path d="M170 58L220 134H120Z"/></g><path d="M170 58L194 96Q182 108 170 98Q158 108 146 96ZM122 170Q138 186 154 174Q170 188 186 174Q202 186 218 170M108 232Q130 250 150 236Q170 252 190 236Q210 250 232 232" fill="#fff" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill-opacity=".95"/><path d="M170 30l7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2z" fill="${WINTER.gold}" ${line(4)}/><path d="M50 120Q74 60 126 38" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M62 318H278L304 394H36Z" fill="#8a5432" ${line()}/><path d="M78 340H262" stroke="#b67b50" stroke-width="8" stroke-linecap="round"/>`),
    bit('twinkle', 110, 90, 30, 30, `<circle cx="15" cy="15" r="8" fill="#fff"/>`), bit('twinkle', 262, 120, 30, 30, `<circle cx="15" cy="15" r="9" fill="#fff"/>`), bit('twinkle', 92, 176, 30, 30, `<circle cx="15" cy="15" r="7" fill="#fff"/>`)],
  // 핫초코
  (bit) => [bit('steamy', 110, 0, 130, 110, `<path d="M36 104Q14 78 36 54T36 8M88 104Q66 78 88 54T88 8" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="11" stroke-linecap="round"/>`),
    bit('rubber', 40, 90, 330, 310, `<path d="M196 100L226 30Q242 -2 270 14T278 60" fill="none" ${line(32)}/><path d="M196 100L226 30Q242 -2 270 14T278 60" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M196 100L226 30Q242 -2 270 14T278 60" fill="none" stroke="${WINTER.red}" stroke-width="20" stroke-dasharray="13 14"/><path d="M230 136Q318 122 306 196Q296 258 216 250" fill="none" ${line(38)}/><path d="M230 136Q318 122 306 196Q296 258 216 250" fill="none" stroke="${WINTER.red}" stroke-width="25"/><path d="M16 96H250Q258 220 226 288Q216 304 194 304H72Q50 304 40 288Q8 220 16 96Z" fill="${WINTER.red}" ${line()}/><path d="M18 172L52 146L86 172L120 146L154 172L188 146L222 172L248 152V188L222 206L188 180L154 206L120 180L86 206L52 180L20 204Z" fill="#fff"/><g fill="#fff" ${line(5)}><rect x="50" y="58" width="56" height="48" rx="14" transform="rotate(-12 78 82)"/><rect x="116" y="50" width="58" height="50" rx="14" transform="rotate(9 145 75)"/></g><ellipse cx="133" cy="98" rx="116" ry="17" fill="#7b4527" ${line()}/><g fill="#fff"><ellipse cx="92" cy="95" rx="26" ry="9"/><ellipse cx="152" cy="93" rx="28" ry="9"/></g>`)],
  // 이글루
  (bit) => [bit('still', 0, 90, 400, 310, `<path d="M14 306C14 120 96 14 200 14C304 14 386 120 386 306Z" fill="${WINTER.snow}" ${line()}/><path d="M24 226H376M50 142H350M104 68H296M200 14V68M130 68V142M270 68V142M200 142V226M86 142V226M314 142V226M54 226V306M346 226V306" fill="none" stroke="#8fb1dc" stroke-width="5"/><path d="M106 306V252C106 200 150 176 200 176S294 200 294 252V306Z" fill="${WINTER.shade}" ${line()}/><path d="M142 306V262C142 228 168 212 200 212S258 228 258 262V306Z" fill="${WINTER.ink}"/>`)],
];
/** 눈 쌓인 언덕과 전나무 숲 */
function snowland(seed, line0 = 700) {
  const d = dice(seed * 53 + 9), gap = 62, sky = el('bg paper');
  sky.style.background = `linear-gradient(${WINTER.top}, ${WINTER.low} 78%)`;
  const wood = (y, k, fill) => { let out = ''; for (let x = -30; x < W + 60; x += gap * k * (0.8 + d() * 0.7)) { const h = (150 + d() * 110) * k, w = h * 0.5, b = y + 60; out += [0, 1, 2].map((i) => `M${n1(x)} ${n1(b - h + h * 0.24 * i)}L${n1(x + w * (0.28 + i * 0.12))} ${n1(b - h * 0.5 + h * 0.24 * i)}H${n1(x - w * (0.28 + i * 0.12))}Z`).join(''); } return `<path d="${out}" fill="${fill}"/>`; };
  const bank = (y, high, fill, shift) => { let p = `M-20 ${H + 20}V${y}`; for (let x = -20, i = shift; x < W + 40; x += 420, i++) p += `q210 ${i % 2 ? high : -high} 420 0`; return `<path d="${p}V${H + 20}Z" fill="${fill}"/>`; };
  return [sky, art('float still stage', 0, 0, W, H + 10, wood(line0, 0.8, '#8fb0d8') + wood(line0 + 46, 1.05, WINTER.pine) + bank(line0 + 90, 60, WINTER.shade, seed % 2) + bank(line0 + 190, 70, WINTER.snow, seed % 2 + 1))];
}
const snowFall = (seed) => [downfall('slow', 46, seed + 3, (x, y, d) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(2.5 + d() * 3)}" fill="#fff" fill-opacity=".75"/>`),
  downfall('', 20, seed + 91, (x, y, d) => { const r = 9 + d() * 9; return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(d() * 60)})" stroke="#fff" stroke-opacity=".8" stroke-width="2.500" stroke-linecap="round">${ring(6, (a) => `<path d="M0 0V${n1(-r)}M0 ${n1(-r * 0.62)}L${n1(r * 0.24)} ${n1(-r * 0.86)}M0 ${n1(-r * 0.62)}L${n1(-r * 0.24)} ${n1(-r * 0.86)}" fill="none" transform="rotate(${a})"/>`)}</g>`; })];

season('winterday', {
  size: 128, edge: [18, 18, 18, 18], floor: H - 34, props: WINTER_PROPS,
  room: () => ({ x: 84, y: 92, w: W - 168, h: H - 160 }),
  scene: (n) => [...snowland(n), ...snowFall(n * 3)],
  frame(w, h, n) { // 흰 틀 위에 소복이 쌓인 눈
    const d = dice(n * 31 + 5);
    let p = `M-14 16C-20 -18 10 -30 34 -26`, x = 34;
    for (; x < w - 150; x += 110) p += `q${n1(30 + d() * 20)} ${n1(-10 - d() * 12)} 55 0t55 ${n1(0)}`;
    p += `L${n1(w - 34)} -26C${n1(w - 8)} -30 ${n1(w + 20)} -18 ${n1(w + 14)} 16`;
    return `<rect width="${n1(w)}" height="${n1(h)}" rx="22" fill="#fff"/><path d="${p}Q${n1(w + 8)} 34 ${n1(w - 4)} 14H4Q-8 34 -14 16Z" fill="#fff"/><path d="M10 14H${n1(w - 10)}" stroke="${WINTER.shade}" stroke-width="5" stroke-linecap="round"/>`;
  },
  page(root, s, k, last) {
    const size = 380 * k, tw = W * 0.82;
    const box = place(textBlock(s, last ? 150 : 184, { center: true }), (W - tw) / 2, 84, tw, H - 84 - size - 46);
    settle(root, box, H * 0.47, H - 36 - size, W - 2 * (60 * k + size * (last ? 1 : 0.9)));
    root.append(...snowland(last ? 5 : 2, 640), ...snowFall(last ? 12 : 4), ...stand(WINTER_PROPS[last ? 4 : 0], 60 * k, H - 36 - size, size),
      ...stand(WINTER_PROPS[last ? 3 : 1], W - 70 * k - size * 0.82, H - 36 - size * 0.82, size * 0.82), box);
  },
});
})();
