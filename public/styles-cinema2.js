'use strict';
// 씨네마2: 그림으로 그린 동네 극장. 연분홍 스크린을 붉은 커튼과 전구 달린 차양이 감싸고, 굵은 검정 선으로 그린
// 영화 소품을 화면마다 하나만 놓는다. 표지에서는 커튼이 양옆으로 걷히며 시작한다

const PLAYHOUSE = { pink: '#ffdfe0', red: '#ea231f', deep: '#a90f14', rose: '#e8476a', gold: '#ffc94f', cream: '#fff1c4', teal: '#2f8f9d', ink: '#16100f' };
const inkLine = (w = 8) => `stroke="${PLAYHOUSE.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** 소품. 400 × 400 안에 그린다. 움직이는 부분은 따로 떼어 둔다 */
const PLAYHOUSE_PROPS = {
  masks(bit) {
    const face = (fill, mouth, eyes) => `<path d="M12 34Q110 74 208 20Q240 178 146 246Q28 224 12 34Z" fill="${fill}" ${inkLine()}/>${eyes}${mouth}`;
    return [bit('rubber', 160, 110, 236, 260, `<g transform="rotate(8 118 130)">${face('#f0a92c', `<path d="M84 196Q124 138 176 176Q134 166 84 196Z" fill="${PLAYHOUSE.ink}"/>`, `<path d="M48 104q28-22 54 4M134 90q24-26 54-8" fill="none" ${inkLine(11)}/>`)}</g>`),
      bit('rubber', 4, 40, 236, 260, `<g transform="rotate(-7 118 130)">${face(PLAYHOUSE.gold, `<path d="M62 142Q122 170 184 122Q180 204 134 210Q82 204 62 142Z" fill="${PLAYHOUSE.ink}"/>`, `<path d="M46 104q22-34 52-10M132 84q20-36 52-16" fill="none" ${inkLine(11)}/>`)}</g>`)];
  },
  tickets(bit) {
    const one = (fill, line) => `<path d="M8 8H292V52a24 24 0 0 0 0 48V152H8V100a24 24 0 0 0 0-48Z" fill="${fill}" ${inkLine()}/><path d="M46 32H254V128H46Z" fill="none" stroke="${line}" stroke-width="6"/><path d="M150 46l10 21 23 3-17 16 4 23-20-11-20 11 4-23-17-16 23-3z" fill="${line}"/><path d="M66 62h38M66 80h38M66 98h38M196 62h38M196 80h38M196 98h38" stroke="${line}" stroke-width="7" stroke-linecap="round"/>`;
    return [bit('rubber', 76, 60, 320, 260, `<g transform="translate(8 70) rotate(-14 150 80)">${one(PLAYHOUSE.gold, PLAYHOUSE.deep)}</g>`), bit('rubber', 4, 150, 320, 230, `<g transform="translate(10 34) rotate(8 150 80)">${one(PLAYHOUSE.red, PLAYHOUSE.cream)}</g>`)];
  },
  popcorn(bit) {
    const corn = (x, y, r) => cornSvg(x, y, r).replaceAll('#fff', '#ffe48e').replaceAll(CINE.ink, PLAYHOUSE.ink);
    let bars = '', heap = '';
    for (let i = 1; i < 7; i += 2) { const a = 72 + i * 36.6, b = 104 + i * 27.4; bars += `M${n1(a)} 178H${n1(a + 36.6)}L${n1(b + 27.4)} 390H${n1(b)}Z`; }
    for (const [x, y] of [[204, 60], [156, 68], [250, 68], [122, 114], [176, 100], [232, 102], [282, 116], [96, 162], [150, 150], [204, 158], [256, 150], [304, 162]]) heap += corn(x, y, 33);
    return [bit('kernel', 28, 30, 80, 80, corn(40, 42, 24)), bit('kernel', 300, 6, 80, 80, corn(40, 42, 24)),
      bit('rubber', 50, 0, 300, 400, `<g transform="translate(-50 0)">${heap}<path d="M72 178H328L296 392H104Z" fill="${PLAYHOUSE.red}"/><path d="${bars}" fill="${PLAYHOUSE.cream}"/><path d="M72 178H328L296 392H104Z" fill="none" ${inkLine()}/></g>`)];
  },
  glasses: (bit) => [bit('rubber', 0, 90, 400, 230, `<path d="M36 74L92 12L116 26M364 74L330 6L304 18" fill="none" ${inkLine(18)}/><path d="M36 74L92 12L116 26M364 74L330 6L304 18" fill="none" stroke="${PLAYHOUSE.teal}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 66Q200 44 386 66L372 186Q366 208 340 208H252Q230 208 224 188L212 150Q200 136 188 150L176 188Q170 208 148 208H60Q34 208 28 186Z" fill="${PLAYHOUSE.teal}" ${inkLine()}/><path d="M50 92Q110 82 166 86L152 178H64Z" fill="#ff6d63" ${inkLine(6)}/><path d="M234 86Q290 82 350 92L336 178H248Z" fill="#8fe3ee" ${inkLine(6)}/><path d="M78 108l-8 38M262 104l4 38" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`)],
  cup: (bit) => [bit('rubber', 80, 0, 250, 400, `<path d="M128 108L150 12L214 26" fill="none" ${inkLine(28)}/><path d="M128 108L150 12L214 26" fill="none" stroke="#fff" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><path d="M34 128H206L184 390H56Z" fill="${PLAYHOUSE.red}" ${inkLine()}/><path d="M39 190H201L193 284H47Z" fill="${PLAYHOUSE.cream}" ${inkLine(6)}/><path d="M120 204l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="${PLAYHOUSE.gold}" ${inkLine(5)}/><rect x="18" y="98" width="204" height="34" rx="14" fill="#fff" ${inkLine()}/>`)],
  reel: (bit) => [bit('still', 120, 262, 280, 130, `<path d="M20 96C80 128 120 10 186 24C240 36 200 104 270 96V44C250 48 262 -14 190 4C110 24 96 72 30 44Z" fill="${PLAYHOUSE.red}" ${inkLine()}/><path d="M60 80l8-14M88 68l8-14M116 48l6-14M146 32l4-14" stroke="${PLAYHOUSE.cream}" stroke-width="9" stroke-linecap="round"/>`),
    bit('spool', 20, 20, 310, 310, `<circle cx="155" cy="155" r="150" fill="${PLAYHOUSE.red}" ${inkLine(9)}/>${[0, 1, 2, 3, 4].map((i) => { const a = i / 5 * TAU; return `<circle cx="${n1(155 + Math.cos(a) * 88)}" cy="${n1(155 + Math.sin(a) * 88)}" r="37" fill="${PLAYHOUSE.pink}" ${inkLine(7)}/>`; }).join('')}<circle cx="155" cy="155" r="17" fill="${PLAYHOUSE.ink}"/>`)],
  seats(bit) {
    const one = (x) => `<path d="M${x + 24} 300V372M${x + 136} 300V372" ${inkLine(16)}/><rect x="${x + 14}" y="8" width="132" height="196" rx="30" fill="${PLAYHOUSE.red}" ${inkLine()}/><path d="M${x + 44} 48V168M${x + 80} 44V168M${x + 116} 48V168" stroke="${PLAYHOUSE.deep}" stroke-width="7" stroke-linecap="round"/><rect x="${x + 6}" y="204" width="148" height="62" rx="24" fill="${PLAYHOUSE.red}" ${inkLine()}/><path d="M${x + 16} 270H${x + 144}V304H${x + 16}Z" fill="${PLAYHOUSE.deep}" ${inkLine()}/>`;
    const arm = (x) => `<path d="M${x} 172h34v24h-10v116h-16V196h-8z" fill="${PLAYHOUSE.ink}" ${inkLine(6)}/>`;
    return [bit('rubber', 12, 10, 376, 390, `<g transform="translate(6 2)">${one(22)}${one(182)}${arm(4)}${arm(165)}${arm(326)}</g>`)];
  },
};
const propAt = (n) => Object.keys(PLAYHOUSE_PROPS)[n % 7];
function playhouseProp(name, x, y, size) {
  const k = size / 400;
  return PLAYHOUSE_PROPS[name]((cls, bx, by, bw, bh, inner) => art(`float ${cls}`, x + bx * k, y + by * k, bw * k, bh * k, `<g transform="scale(${k.toFixed(4)})">${inner}</g>`));
}

/** 스크린 둘레의 붉은 틀 */
const stageRim = (side, top, foot) => art('float still stage', 0, 0, W, H + 8, `<path d="M0 0H${W}V${H + 8}H0ZM${side} ${top}V${H - foot}H${W - side}V${top}Z" fill="${PLAYHOUSE.deep}" fill-rule="evenodd"/><rect x="${side}" y="${top}" width="${W - side * 2}" height="${H - top - foot}" fill="none" ${inkLine(9)}/>`);
/** 전구가 달린 간판과 물결 차양 */
function marquee(root) {
  const n = Math.round(W / 74), w = W / n;
  let frill = '';
  for (let i = 0; i < n; i++) frill += `<path d="M${n1(i * w)} 0V26A${n1(w / 2)} 38 0 0 0 ${n1((i + 1) * w)} 26V0Z" fill="${PLAYHOUSE.gold}" stroke="#d98f22" stroke-width="3"/><path d="M${n1(i * w + w * 0.24)} 6V24A${n1(w * 0.26)} 20 0 0 0 ${n1((i + 1) * w - w * 0.24)} 24V6Z" fill="${PLAYHOUSE.cream}"/>`;
  root.append(art('float awning stage', 0, 42, W, 72, frill), art('float still stage', 0, 0, W, 48, `<rect width="${W}" height="48" fill="${PLAYHOUSE.rose}"/><path d="M0 46H${W}" ${inkLine(5)}/>`));
  for (const odd of [0, 1]) {
    let dots = '';
    for (let i = odd; i < n; i += 2) dots += `<circle cx="${n1((i + 0.5) * w)}" cy="22" r="15" fill="#ffe9a0" fill-opacity=".35"/><circle cx="${n1((i + 0.5) * w)}" cy="22" r="9" fill="#fff6d2"/>`;
    root.append(art(`float bulbs stage${odd ? ' odd' : ''}`, 0, 0, W, 48, dots));
  }
}
/** 한쪽으로 걷어 묶은 커튼. 안쪽으로 밀려 있다가 열리므로 화면 밖까지 넉넉히 그린다 */
function curtain(right) {
  const k = Math.min(1.1, W / 1920), out = 420, w = 470 * k + out, X = (x) => n1(out + x * k);
  const cloth = `M0 -10H${X(450)}C${X(440)} 210 ${X(310)} 420 ${X(96)} 560C${X(120)} 720 ${X(108)} 900 ${X(120)} ${H + 10}H0Z`;
  const folds = [[340, 220, 60], [230, 140, 34], [120, 66, 12]].map(([a, b, c]) => `M${X(a)} 0C${X(a - 14)} 210 ${X(b)} 400 ${X(c)} 552`).join('') + `M${X(66)} 590C${X(82)} 760 ${X(70)} 920 ${X(78)} ${H}M${X(26)} 590V${H}`;
  const inner = `<path d="${cloth}" fill="${PLAYHOUSE.red}" ${inkLine(9)}/><path d="${folds}" fill="none" stroke="${PLAYHOUSE.deep}" stroke-width="13" stroke-linecap="round"/><path d="M0 540H${X(100)}V582H0Z" fill="${PLAYHOUSE.gold}" ${inkLine(7)}/>`;
  return art(`float drape stage${right ? ' right' : ''}`, right ? W - 470 * k : -out, 0, w, H, right ? `<g transform="translate(${n1(w)} 0) scale(-1 1)">${inner}</g>` : inner);
}
/** 앞줄 객석 */
function seatRow(back) {
  const n = Math.round(W / 270), w = W / n, h = back ? 190 : 120, y = back ? H - 172 : H - 92;
  let out = '';
  for (let i = back ? 0 : -1; i < n; i++) { const x = (i + (back ? 0 : 0.5)) * w + w * 0.09, bw = w * 0.82; out += `<path d="M${n1(x)} ${h}V52Q${n1(x)} 8 ${n1(x + 46)} 8H${n1(x + bw - 46)}Q${n1(x + bw)} 8 ${n1(x + bw)} 52V${h}Z" fill="${back ? PLAYHOUSE.red : PLAYHOUSE.ink}" ${inkLine()}/>${back ? `<path d="M${n1(x + 34)} 48V${h}M${n1(x + bw / 2)} 44V${h}M${n1(x + bw - 34)} 48V${h}" stroke="${PLAYHOUSE.deep}" stroke-width="8" stroke-linecap="round"/>` : ''}`; }
  return art('float bench stage', 0, y, W, h, out);
}

LAYOUTS.cinema2 = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 0, long = (s.sub || '').length, wide = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50);
  const x0 = narrow ? 84 : 104, y0 = 142, rw = W - x0 * 2, rh = H - y0 - 66, e = 8, edge = [e, e, e, e];
  root.append(el('bg paper'), stageRim(46, 60, 26));
  marquee(root);
  if (wide) {
    const foot = s.sub ? 200 : 160, f = contain(ratio, rw - e * 2, rh - foot - e * 2), w = f.w + e * 2, h = f.h + e * 2, y = y0 + (rh - foot - h) / 2, size = Math.min(foot - 8, 180);
    const py = y + h + (H - 40 - y - h - size) / 2 + 4;
    root.append(mounted('still2', pic, { frame: { x: (W - w) / 2, y, w, h }, edge }), ...playhouseProp(propAt(n), x0 + 6, py, size), ...playhouseProp(propAt(n + 3), W - x0 - 6 - size, py, size),
      place(textBlock(s, 104, { row: true, center: true }), x0 + size + 40, y + h + 18, rw - size * 2 - 80, H - 58 - y - h));
    return;
  }
  const gap = narrow ? 50 : 72, side = narrow ? 400 : 520, f = contain(ratio, rw - gap - side - e * 2, rh - e * 2), w = f.w + e * 2, h = f.h + e * 2, tw = Math.min(rw - gap - w, 640), left = (W - w - gap - tw) / 2;
  const tx = flip ? left : left + w + gap, box = place(textBlock(s, narrow ? 100 : 124, { center: true }), tx, y0, tw, rh);
  root.append(mounted('still2', pic, { frame: { x: flip ? left + tw + gap : left, y: y0 + (rh - h) / 2, w, h }, edge }), box);
  root.refit = () => { // 글과 소품을 한 덩어리로 보고 가운데에 둔다
    const parts = [...box.children];
    if (root.laid || !parts.length) return;
    root.laid = true;
    const first = parts[0].offsetTop, tall = parts.at(-1).offsetTop + parts.at(-1).offsetHeight - first, room = rh - tall - 46, size = Math.min(room, tw * 0.8, s.sub ? 330 : 420), prop = size >= 130;
    const top = y0 + (rh - tall - (prop ? size + 46 : 0)) / 2;
    box.style.top = `${top - first}px`;
    if (prop) box.before(...playhouseProp(propAt(n), tx + (tw - size) / 2, top + tall + 46, size));
  };
};
/** 표지: 커튼이 걷힌 스크린과 객석. 마지막 장에는 객석 대신 릴과 팝콘을 세운다 */
PAGES.cinema2 = (root, s) => {
  const k = Math.min(1, W / 1920), last = s.order > 0, size = 350 * k, tw = W * (W < 1600 ? 0.58 : 0.6);
  root.append(el('bg paper'), stageRim(46, 46, last ? 40 : 60), curtain(false), curtain(true));
  if (last) root.append(...playhouseProp('reel', 130 * k, H - 66 - size, size), ...playhouseProp('popcorn', W - 130 * k - size, H - 66 - size, size));
  else root.append(seatRow(true), seatRow(false));
  root.append(place(textBlock(s, last ? (W < 1600 ? 108 : 140) : W < 1600 ? 156 : 172, { center: true }), (W - tw) / 2, 110, tw, H - 110 - (last ? size * 0.55 + 120 : 230)));
  return true;
};
CENTERED.add('cinema2');
