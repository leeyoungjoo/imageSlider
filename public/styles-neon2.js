'use strict';
// 네온 싸인2: 검은 벽에 라임색 명조 네온 제목이 켜지고, 하늘빛 비단 물결이 위아래로 일렁인다.
// 글 위아래로는 하얀 네온 하나와 분필로 그린 듯한 낙서 하나만 둔다

const ICE = '#59dcf7', LIMED = '#e4ff3a';
/** 하얗게 달아오른 굵은 네온. 둘레는 하늘빛으로 번진다 */
const hotTube = (d) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px ${ICE}) drop-shadow(0 0 16px ${ICE}) drop-shadow(0 0 30px #1597c4)"><path d="${d}" stroke="#9beeff" stroke-width="11"/><path d="${d}" stroke="#fff" stroke-width="6"/></g>`;
const HOT = [
  hotTube('M100 178C36 132 16 102 16 70C16 38 38 22 62 22C80 22 93 32 100 50C107 32 120 22 138 22C162 22 184 38 184 70C184 102 164 132 100 178Z'),
  hotTube(starTube(100, 106, 88, 0.48, 5)),
  hotTube('M20 58L52 100L20 142M66 58L98 100L66 142M112 58L144 100L112 142M158 58L190 100L158 142'),
  hotTube('M122 14L42 114H92L74 188L160 82H108Z'),
  hotTube('M12 70Q34 40 56 70T100 70T144 70T188 70M12 116Q34 86 56 116T100 116T144 116T188 116M12 162Q34 132 56 162T100 162T144 162T188 162'),
];
/** 가는 선으로 쓱 그린 낙서 */
const SCRIBBLES = [
  'M100 84C74 40 88 16 102 18C118 18 126 44 100 84C146 58 170 72 168 88C168 104 140 112 100 90C140 122 136 150 122 154C106 160 92 130 100 90C76 134 50 142 42 128C32 114 58 92 100 88C52 86 34 64 44 52C56 38 84 56 100 84M88 88A12 12 0 1 0 112 88A12 12 0 1 0 88 88M101 146C96 164 98 178 104 192',
  'M74 124C28 90 26 46 54 42C70 40 78 54 80 66C86 52 100 44 112 54C130 70 104 104 74 124ZM136 178C104 156 104 126 122 122C134 120 140 130 142 138C146 128 158 124 166 132C176 146 160 166 136 178Z',
  'M22 150A78 84 0 0 1 178 146M46 150A54 60 0 0 1 154 147M70 150A30 36 0 0 1 130 148',
  'M16 132C40 60 70 58 66 96C62 128 40 122 48 98C62 50 104 46 100 86C96 120 74 114 82 88C96 42 136 40 132 78C128 110 108 104 116 80C128 44 160 34 184 44',
  'M52 186C76 140 104 92 148 24M74 146C48 140 36 122 34 102C56 106 72 122 74 146ZM76 142C100 146 120 138 130 120C108 114 88 122 76 142ZM98 106C76 96 66 80 68 60C88 68 100 84 98 106ZM100 102C122 104 140 94 148 76C126 72 108 82 100 102ZM122 66C108 56 104 42 108 28C122 36 128 50 122 66Z',
  'M100 18A82 82 0 1 0 104 18M70 66C64 72 64 84 70 92C76 84 76 72 70 66M130 66C124 72 124 84 130 92C136 84 136 72 130 66M54 116C70 160 130 160 146 114',
  'M100 14C104 78 122 96 186 100C122 104 104 122 100 186C96 122 78 104 14 100C78 96 96 78 100 14Z',
  'M26 154L20 62L64 104L100 40L134 104L180 60L172 154ZM30 174H168',
];
const drawn = (body, cls, cx, cy, size) => {
  const n = art(`float ${cls}`, cx - size / 2, cy - size / 2, size, size, '');
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 200 200">${body}</svg>`;
  return n;
};
const hotSign = (k, cx, cy, size) => drawn(HOT[k % HOT.length], 'neon', cx, cy, size);
const chalk = (k, cx, cy, size, color = ICE) => drawn(`<path d="${SCRIBBLES[k % SCRIBBLES.length]}" fill="none" stroke="${color}" stroke-width="${n1(860 / size)}" stroke-linecap="round" stroke-linejoin="round"/>`, 'boil', cx, cy, size);

/** 아주 가는 선을 겹쳐 만든 비단 물결. 두 장이 엇갈려 흐르며 결이 바뀐다 */
function silk(y, seed, sweep) {
  const r = dice(seed * 97 + 13), x0 = -250, w = W + 500, h = 340, p = [r() * 6, r() * 6, r() * 6];
  let d = '';
  for (let j = 0; j < 30; j++) {
    const k = j / 29 - 0.5;
    d += `M${Array.from({ length: 57 }, (_, i) => {
      const u = i / 56, X = u * w, far = Math.abs(u - 0.5) * 2; // 가운데로 갈수록 얇아져 사진과 글을 비켜 간다
      const mid = h / 2 + sweep * 95 * (far - 0.55) + 34 * Math.sin(X / 260 + p[0]);
      return `${n1(X)} ${n1(mid + k * (30 + 150 * far * far) * Math.sin(X / 330 + p[1] + k * 1.5) + 16 * k * Math.sin(X / 120 + p[2]))}`;
    }).join('L')}`;
  }
  return art('float silk', x0, y - h / 2, w, h, `<path d="${d}" fill="none" stroke="#4fd3e2" stroke-opacity=".3" stroke-width="1.3"/>`);
}
const silks = (n) => [silk(50, n % 5 + 1, 1), silk(40, n % 5 + 11, 1), silk(H - 50, n % 5 + 21, -1), silk(H - 40, n % 5 + 31, -1)];

LAYOUTS.neon2 = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0;
  const a = arrange(s, ratio, { pad: under ? 84 : 104, gap: 110, side: narrow ? 420 : 540, foot: 200, bare: 170, edge: [9, 9, 9, 9], flip, under }), t = a.text;
  const box = under ? place(textBlock(s, 96, { row: true, center: true }), 110, t.y + 8, W - 220, t.h - 16) : place(textBlock(s, narrow ? 112 : 134), t.x, 90, t.w, H - 180);
  const print = mounted('whiteprint', pic, a), big = narrow ? 180 : 220, small = narrow ? 130 : 160;
  if (!under) print.style.transform = `rotate(${flip ? 1.8 : -1.8}deg)`;
  const hot = hotSign(n, 0, 0, big), scribble = chalk(n * 3 + 1, 0, 0, small, n % 4 < 2 ? ICE : LIMED);
  root.append(el('bg paper'), ...silks(n), hot, scribble, print, box);
  // 글이 놓이고 남은 위아래 자리에 하나씩 둔다. 자리가 모자라면 두지 않는다
  root.refit = () => {
    const parts = [...box.children], first = parts[0], last = parts.at(-1);
    if (!first) return;
    if (under) {
      const left = box.offsetLeft + Math.min(...parts.map((p) => p.offsetLeft)), right = box.offsetLeft + Math.max(...parts.map((p) => p.offsetLeft + p.offsetWidth)), d = Math.min(130, t.h - 40), y = box.offsetTop + box.offsetHeight / 2 - d / 2;
      if (left < d + 120) hot.remove(); else put(hot, { x: left - d - 60, y, w: d, h: d });
      if (W - right < d + 120) scribble.remove(); else put(scribble, { x: right + 60, y, w: d, h: d });
      return;
    }
    const top = box.offsetTop + first.offsetTop, end = box.offsetTop + last.offsetTop + last.offsetHeight, [up, down] = n % 3 ? [hot, scribble] : [scribble, hot];
    const hUp = up.offsetWidth, hDown = down.offsetWidth;
    if (top - hUp - 40 < 60) up.remove(); else put(up, { x: up === hot ? t.x : t.x + t.w - hUp - 30, y: top - hUp - 40, w: hUp, h: hUp });
    if (end + hDown + 50 > H - 60) down.remove(); else put(down, { x: up === hot ? t.x + t.w - hDown - 30 : t.x, y: end + 50, w: hDown, h: hDown });
  };
};
PAGES.neon2 = (root, s) => {
  const k = Math.min(1, W / 1920), side = 330 * k;
  root.append(el('bg paper'), ...silks(3),
    hotSign(0, 185 * k, H - 175, 240 * k), hotSign(1, W - 190 * k, 190, 250 * k), hotSign(2, W - 200 * k, H - 160, 240 * k),
    chalk(5, 200 * k, 200, 200 * k), chalk(4, 160 * k, 540, 170 * k, LIMED), chalk(6, W - 170 * k, 560, 170 * k),
    ...(slimPage() ? [] : [chalk(2, 640, 130, 150), chalk(3, 470, H - 130, 160, LIMED), chalk(0, W - 500, H - 130, 150)]),
    place(textBlock(s, 190, { center: true }), side, 210, W - side * 2, H - 420));
  return true;
};
const slimPage = () => W < 1600;
CENTERED.add('neon2');
