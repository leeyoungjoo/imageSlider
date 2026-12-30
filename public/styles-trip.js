'use strict';
// 여행사진: 구름이 흐르는 하늘색 바탕에 폴라로이드를 겹쳐 쌓는다. 제목은 노란 레트로 글자,
// 부제목은 기차표에 적는다. 부제목이 없으면 여행 소품(가방, 승차권, 나침반, 카메라)을 하나 놓는다

const VOYAGE = { sky: '#57addc', sun: '#ffd94f', rust: '#e8742c', navy: '#22557f', cream: '#fffaea', red: '#d8432f', bark: '#3f2a20' };

/** 납작한 뭉게구름 */
function skyCloud(x, y, w, o) {
  const h = w * 0.42, k = w / 300;
  return art('float cloud', x, y, w, h, `<g transform="scale(${k.toFixed(3)})" fill="#fff" fill-opacity="${o}"><path d="M46 122Q4 122 4 88Q4 56 40 54Q46 14 92 14Q122 14 138 36Q154 22 178 26Q210 32 214 62Q222 56 238 58Q296 64 292 96Q288 122 252 122Z"/></g>`);
}
function sky(root, n) {
  const d = dice(n * 43 + 17);
  root.append(el('bg paper'));
  for (const [x, y, w, o] of [[0.02, 0.04, 420, 0.5], [0.66, 0.02, 340, 0.42], [0.36, 0.72, 460, 0.38], [0.8, 0.62, 380, 0.45]]) root.append(skyCloud(W * x + (d() - 0.5) * 160, H * y + (d() - 0.5) * 90, w * (0.85 + d() * 0.35), o));
  if (n % 3 === 1) root.append(art('float still stage', 0, 0, W, H, `<path d="M0 0H${W}V${H}H0ZM30 30V${H - 30}H${W - 30}V30Z" fill="${VOYAGE.sun}" fill-rule="evenodd"/>`)); // 견본의 노란 테두리
}

/** 기차표. bars 는 오른쪽에 바코드를 넣을지 */
const RAIL = { top: 40, foot: 16, code: 104 };
function railTicket(w, h, bars) {
  const id = `rail${++shadeNo}`, cut = w - RAIL.code, my = (h + RAIL.top - RAIL.foot) / 2;
  let code = '';
  if (bars) for (let y = RAIL.top + 24, i = 0; y < h - RAIL.foot - 26; i++) { const t = [5, 3, 8, 3, 4, 7, 3][i % 7]; code += `<rect x="${n1(cut + 30)}" y="${n1(y)}" width="46" height="${t}"/>`; y += t + [4, 6, 4, 3][i % 4]; }
  return bookSvg(w, h, `<mask id="${id}"><rect width="${n1(w)}" height="${n1(h)}" rx="16" fill="#fff"/>${bars ? `<circle cx="${n1(cut)}" cy="0" r="13"/><circle cx="${n1(cut)}" cy="${n1(h)}" r="13"/>` : `<circle cx="0" cy="${n1(my)}" r="13"/><circle cx="${n1(w)}" cy="${n1(my)}" r="13"/>`}</mask><g mask="url(#${id})"><rect width="${n1(w)}" height="${n1(h)}" fill="${VOYAGE.cream}"/><rect width="${n1(w)}" height="${RAIL.top}" fill="${VOYAGE.navy}"/><rect y="${n1(h - RAIL.foot)}" width="${n1(w)}" height="${RAIL.foot}" fill="${VOYAGE.red}"/><path d="M28 20h34m-10-8l10 8-10 8M76 20h${n1(Math.min(110, w * 0.2))}" fill="none" stroke="${VOYAGE.cream}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${bars ? `<path d="M${n1(cut)} 18V${n1(h - 14)}" stroke="${VOYAGE.navy}" stroke-opacity=".55" stroke-width="3" stroke-dasharray="4 9"/>` : ''}<g fill="${VOYAGE.bark}">${code}</g></g>`);
}

/** 여행 소품. 320 × 320 안에 그려 (x, y) 에 size 크기로 놓는다 */
const VOYAGE_PROPS = [
  (bit) => [bit('rubber', 10, 20, 300, 290, `<path d="M104 62V30Q104 12 122 12H178Q196 12 196 30V62" fill="none" stroke="${VOYAGE.bark}" stroke-width="16"/><rect x="6" y="58" width="288" height="214" rx="26" fill="${VOYAGE.sun}"/><rect x="6" y="58" width="288" height="214" rx="26" fill="none" stroke="${VOYAGE.rust}" stroke-width="7"/><path d="M58 58H88V272H58ZM212 58H242V272H212Z" fill="${VOYAGE.rust}"/><path d="M52 146H94V178H52ZM206 146H248V178H206Z" fill="${VOYAGE.cream}" stroke="${VOYAGE.bark}" stroke-width="4"/><path d="M46 272h34v14h-34zM220 272h34v14h-34z" fill="${VOYAGE.bark}"/><g transform="rotate(-9 150 160)"><rect x="112" y="124" width="76" height="60" rx="6" fill="${VOYAGE.navy}"/><path d="M118 178L140 146L154 164L164 152L182 178Z" fill="${VOYAGE.cream}"/><circle cx="168" cy="140" r="8" fill="${VOYAGE.sun}"/></g><circle cx="150" cy="232" r="20" fill="${VOYAGE.red}"/><path d="M150 219l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${VOYAGE.cream}"/>`)],
  (bit) => [['sway', 34, 16, -9, VOYAGE.sun], ['sway', 158, 8, 8, '#ff9d3f']].map(([c, x, y, turn, fill]) => bit(c, x, y, 128, 300, `<g transform="rotate(${turn} 64 150)"><path d="M12 14H116V136a13 13 0 0 0 0 26V286H12V162a13 13 0 0 0 0-26Z" fill="${fill}"/><path d="M22 149H106" stroke="${VOYAGE.bark}" stroke-width="3" stroke-dasharray="5 7"/><path d="M28 32H100M28 266H100" stroke="${VOYAGE.red}" stroke-width="8"/><path d="M64 58l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z" fill="${VOYAGE.red}"/><path d="M32 186H96M32 204H82M32 222H90M32 240H70" stroke="${VOYAGE.bark}" stroke-width="6"/></g>`)),
  (bit) => [bit('still', 20, 0, 280, 320, `<rect x="122" y="6" width="36" height="34" rx="8" fill="${VOYAGE.rust}"/><circle cx="140" cy="178" r="136" fill="${VOYAGE.rust}"/><circle cx="140" cy="178" r="122" fill="${VOYAGE.sun}"/><circle cx="140" cy="178" r="102" fill="${VOYAGE.cream}"/><g fill="${VOYAGE.bark}">${[0, 90, 180, 270].map((a) => `<path d="M136 84h8v20h-8z" transform="rotate(${a} 140 178)"/>`).join('')}${[30, 60, 120, 150, 210, 240, 300, 330].map((a) => `<path d="M138 84h4v11h-4z" transform="rotate(${a} 140 178)"/>`).join('')}</g>`),
    bit('needle', 60, 78, 200, 200, `<path d="M100 22L118 100H82Z" fill="${VOYAGE.red}"/><path d="M100 178L118 100H82Z" fill="${VOYAGE.navy}"/><circle cx="100" cy="100" r="12" fill="${VOYAGE.sun}" stroke="${VOYAGE.bark}" stroke-width="5"/>`)],
  (bit) => [bit('rubber', 4, 56, 312, 220, `<path d="M96 34L112 6H200L216 34Z" fill="${VOYAGE.bark}"/><rect x="34" y="18" width="42" height="20" rx="5" fill="${VOYAGE.red}"/><rect y="32" width="312" height="184" rx="24" fill="${VOYAGE.bark}"/><path d="M0 74H312V176H0Z" fill="${VOYAGE.rust}"/><rect x="236" y="46" width="52" height="20" rx="5" fill="${VOYAGE.cream}"/><circle cx="156" cy="126" r="78" fill="${VOYAGE.cream}"/><circle cx="156" cy="126" r="62" fill="${VOYAGE.bark}"/><circle cx="156" cy="126" r="42" fill="${VOYAGE.navy}"/><path d="M130 118A28 28 0 0 1 152 98" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="36" cy="54" r="9" fill="${VOYAGE.sun}"/>`)],
];
function voyageProp(kind, x, y, size) {
  const k = size / 320;
  return VOYAGE_PROPS[kind % 4]((cls, bx, by, bw, bh, inner) => art(`float ${cls}`, x + bx * k, y + by * k, bw * k, bh * k, `<g transform="scale(${k.toFixed(4)})" style="filter:drop-shadow(0 8px 7px rgba(18,52,80,.28))">${inner}</g>`));
}
/** 글 상자 안의 글이 실제로 차지하는 자리 (상자 기준) */
const inkBox = (box) => { const n = box.firstElementChild; return n && { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }; };

LAYOUTS.trip = (root, s, pic, ratio, near = []) => {
  const n = s.order, narrow = W < 1600, flip = n % 2 === 1, long = (s.sub || '').length, under = ratio > 2.3 || ((ratio >= 1.7 || (ratio >= 1.5 && narrow)) && long < 50); // 글이 길면 옆에 넉넉히 적는다
  const a = arrange(s, ratio, { pad: 84, gap: narrow ? 90 : 120, side: narrow ? 410 : 520, foot: 250, bare: 170, edge: [24, 24, 70, 24], flip, under }), { x, y, w, h } = a.frame, t = a.text;
  sky(root, n);
  // 함께 쌓인 사진들. 글 쪽으로는 살짝만, 바깥쪽으로는 넉넉히 내민다
  const size = Math.min(w, h) * 0.6, [inner, outer, into] = flip ? [x, x + w, 1] : [x + w, x, -1], peek = under ? 0.04 : 0.38;
  const spots = [[inner + into * size * peek, y + size * 0.34, 11], [outer, y + h - size * (under ? 0.66 : 0.42), under ? -9 : -13], [under ? outer : inner + into * size * peek, under ? y + size * 0.34 : y + h - size * 0.4, -8]];
  root.append(...near.slice(0, 3).map((p, i) => polaroid(p, ...spots[i].slice(0, 2), size, spots[i][2])).reverse());
  const card = place(el('float card-back sheet-back'), x - 6, y - 6, w + 12, h + 12), main = mounted('sheet', pic, a);
  card.style.transform = `rotate(${(flip ? -1 : 1) * (under ? 1.3 : 3.2)}deg)`;
  main.style.transform = `rotate(${under ? 0 : flip ? 1.2 : -1.2}deg)`;
  const bars = under || (!narrow && long < 26), padX = 34, extra = bars ? RAIL.code : 0;
  const title = place(textBlock(s, under ? 104 : narrow ? 112 : 136, { center: true, parts: ['title'] }), under ? 70 : t.x, under ? t.y + 6 : 100, under ? W * (s.sub ? 0.36 : 0.9) : t.w, under ? t.h - 12 : 340);
  const sub = s.sub && place(textBlock(s, under ? 46 : narrow ? 46 : 52, { center: true, parts: ['sub'] }), 0, 0, under ? W * 0.56 - 160 - extra : t.w - padX * 2 - extra, under ? t.h - 104 : 420);
  const ticket = art('mat', 0, 0, 10, 10, '');
  root.append(card, main, title);
  if (sub) root.append(ticket, sub);
  root.refit = () => {
    if (root.laid) return;
    root.laid = true;
    const a1 = inkBox(title), b1 = sub && inkBox(sub), tw = b1 ? b1.w + padX * 2 + extra : 0, th = b1 ? b1.h + RAIL.top + RAIL.foot + 44 : 0;
    const lay = (tx, ty, w0) => { put(ticket, { x: tx, y: ty, w: w0, h: th }); ticket.innerHTML = railTicket(w0, th, bars); sub.style.left = `${tx + padX - b1.x + (w0 - tw) / 2}px`; sub.style.top = `${ty + RAIL.top + 22 - b1.y}px`; };
    if (under) {
      if (!sub) return;
      const mid = t.y + t.h / 2 + 8, gap = a1 ? 56 : 0, x0 = (W - (a1 ? a1.w : 0) - gap - tw) / 2;
      if (a1) title.style.left = `${x0 - a1.x}px`;
      lay(x0 + (a1 ? a1.w : 0) + gap, mid - th / 2, tw);
      title.style.top = `${mid - title.offsetHeight / 2}px`;
      return;
    }
    const cx = t.x + t.w / 2, head = a1 ? a1.h : 0, room = H - 200 - head - 40, body = sub ? th : Math.min(room, t.w * 0.72, 380), y0 = (H - head - 40 - body) / 2;
    if (a1) title.style.top = `${y0 - a1.y}px`;
    if (sub) { const w0 = Math.max(tw, t.w * 0.86); lay(cx - w0 / 2, y0 + head + 40, w0); } else main.before(...voyageProp(n, cx - body / 2, y0 + head + 40, body));
  };
};
/** 표지: 가운데 제목과 기차표, 둘레에 폴라로이드 */
PAGES.trip = (root, s, near = []) => {
  const k = Math.min(1, W / 1920), size = 400 * (0.05 + 0.95 * k), spots = [[0.1, 0.2, -12], [0.9, 0.22, 10], [0.09, 0.79, 9], [0.91, 0.78, -11], [0.36, -0.03, 6], [0.64, 1, -5]];
  sky(root, s.order ? 1 : 0);
  root.append(...near.slice(0, 6).map((p, i) => polaroid(p, W * spots[i][0], H * spots[i][1], size, spots[i][2])).reverse());
  const w = W * (k < 0.85 ? 0.5 : 0.53), title = place(textBlock(s, 176, { center: true, parts: ['title'] }), (W - w) / 2, 250, w, s.sub ? 380 : 580);
  const sub = s.sub && place(textBlock(s, 56, { center: true, parts: ['sub'] }), 0, 0, w - 68 - RAIL.code, 150), ticket = art('mat', 0, 0, 10, 10, '');
  root.append(title);
  if (sub) root.append(ticket, sub);
  root.refit = () => {
    if (root.laid || !sub) return;
    root.laid = true;
    const a1 = inkBox(title), b1 = inkBox(sub), tw = Math.max(b1.w + 68 + RAIL.code, w * 0.6), th = b1.h + RAIL.top + RAIL.foot + 48, head = a1 ? a1.h : 0, y0 = (H - head - 48 - th) / 2 + 12, tx = (W - tw) / 2, ty = y0 + head + 48;
    if (a1) title.style.top = `${y0 - a1.y}px`;
    put(ticket, { x: tx, y: ty, w: tw, h: th });
    ticket.innerHTML = railTicket(tw, th, true);
    sub.style.left = `${tx + (tw - RAIL.code - b1.w) / 2 - b1.x}px`;
    sub.style.top = `${ty + RAIL.top + 24 - b1.y}px`;
  };
  return true;
};
NEAR.trip = [3, 6];
