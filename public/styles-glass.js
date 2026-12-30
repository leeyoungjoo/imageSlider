'use strict';
// 오로라 유리: 천천히 흐르는 빛 위에 반투명한 유리판을 놓고, 무지갯빛 입체 오브제가 그 둘레를 떠다닌다.
// 오브제 그림은 holo.js 에 들어 있다

const holoImage = (name) => Object.assign(new Image(), { src: HOLO[name], alt: '' });
/** 떠다니는 오브제. haze 를 주면 유리 뒤에 있는 것처럼 뿌옇게 비친다 */
function holo(name, cx, cy, size, turn = 0, cls = '') {
  const n = place(el(`art float holo ${cls}`), cx - size / 2, cy - size / 2, size, size);
  if (turn) n.style.transform = `rotate(${turn}deg)`;
  n.append(holoImage(name));
  return n;
}
/** 유리판. 위쪽 모서리에 빛이 맺히고 비스듬한 빛줄기 두 가닥이 비친다 */
function glassPane(r) {
  const n = put(el('glass'), r), { w, h } = r;
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(w)}" height="${n1(h)}" viewBox="0 0 ${n1(w)} ${n1(h)}"><g fill="#fff"><path d="M${n1(w * 0.56)} 0h${n1(w * 0.13)}L${n1(w * 0.42)} ${n1(h)}h${n1(-w * 0.13)}Z" fill-opacity=".13"/><path d="M${n1(w * 0.72)} 0h${n1(w * 0.03)}L${n1(w * 0.48)} ${n1(h)}h${n1(-w * 0.03)}Z" fill-opacity=".16"/></g></svg>`;
  return n;
}
const flowing = () => [el('bg'), ...['one', 'two', 'three'].map((c) => place(el(`bg drift ${c}`), W / 2 - 1000, -260, 2000, H + 520))];
/** 화면마다 다른 오브제: [글 쪽 아래의 큰 것, 사진 쪽 위의 작은 것, 유리 뒤로 비치는 것] */
const HOLOS = [['petal', 'coil', 'fold'], ['puff', 'gem', 'petal'], ['fold', 'coil', 'puff'], ['petal', 'gem', 'fold'], ['puff', 'fold', 'petal'], ['fold', 'gem', 'puff']];
const HOLO_SIZE = { petal: 1, puff: 1, fold: 0.92, coil: 0.86, gem: 0.72 };

LAYOUTS.aurora = (root, s, pic, ratio) => {
  const n = s.order, flip = n % 2 === 1, o = flip ? -1 : 1, m = 34, [big, small, back] = HOLOS[n % HOLOS.length];
  const a = arrange(s, ratio, { pad: 90, gap: 0, side: 540, foot: 216, bare: 176, flip }), f = a.frame, t = a.text;
  const box = a.under ? { x: Math.min(f.x, t.x) - m, y: f.y - m, w: Math.max(f.w, t.w) + m * 2, h: f.h + t.h + 20 + m * 1.5 }
    : { x: Math.min(f.x, t.x) - m, y: f.y - m, w: f.w + t.w + m * 2, h: f.h + m * 2 };
  const near = flip ? box.x : box.x + box.w, far = flip ? box.x + box.w : box.x, low = box.y + box.h;
  const size = a.under ? 270 : Math.min(430, t.w * 0.72);
  root.append(...flowing(), holo(back, a.under ? box.x + box.w * 0.3 : t.x + t.w * 0.46, a.under ? low - 110 : box.y + 200, a.under ? 320 : 380, 20 + n * 31, 'haze'), glassPane(box),
    holo(small, far, box.y + (a.under ? 30 : 24), 250 * HOLO_SIZE[small], o * -14), holo(big, near - o * size * (a.under ? 0.16 : 0.2), low - size * (a.under ? 0.2 : 0.24), size * HOLO_SIZE[big], o * (8 + n * 17 % 40)),
    put(photoFrame(pic, 0, 0, 0, 0), f));
  if (a.under) root.append(place(textBlock(s, 88, { row: true, center: true }), (flip ? box.x + size * 0.62 : box.x + m + 14), t.y, box.w - size * 0.62 - m - 14, t.h));
  else root.append(place(textBlock(s, 108, { center: true }), t.x + (flip ? 0 : 60), f.y + 16, t.w - 60, f.h - size * 0.62 - 16));
};
PAGES.aurora = (root, s) => {
  const u = W / 1920, p = { x: 96 * u, y: 74, w: W - 192 * u, h: H - 148 };
  root.append(...flowing(), holo('fold', W * 0.62, 560, 620 * u, 30, 'haze'), glassPane(p), holo('petal', 130 * u, 150, 640 * u, -20), holo('coil', W - 170 * u, 150, 360 * u, 6), holo('gem', W * 0.315, 190, 190 * u, -4),
    holo('coil', 200 * u, H - 200, 300 * u, 78), holo('gem', W * 0.27, H - 170, 104 * u, 6), holo('puff', W * 0.655, H - 60, 400 * u, 8), holo('petal', W - 130 * u, H - 180, 520 * u, 120),
    place(textBlock(s, 168, { center: true }), W * 0.19, 280, W * 0.62, 460));
  return true;
};
CENTERED.add('aurora');
