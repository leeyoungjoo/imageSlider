'use strict';
// 사무용 문서: 색지 한 장에 점선과 크림색 라벨, 오른쪽 가장자리에는 서류철처럼 색인 탭이 꽂혀 있다.
// 장식은 이것뿐이다. 점선은 조용히 흘러가고 탭은 살짝 밀려 나왔다 들어간다

const FOLDERS = ['#ecc1a3', '#b9c5e8', '#6f9f83', '#ebe599'];
const MANILA = '#f4f4ef', TYPED = '#26262a';
/** 화면을 가로질러 흐르는 점선 */
const dashLine = (y, back) => art(`float march${back ? ' back' : ''}`, -80, y - 2, W + 160, 4, `<path d="M0 2H${W + 160}" stroke="${TYPED}" stroke-width="3" stroke-dasharray="14 10"/>`);
/** 오른쪽에 꽂힌 색인 탭. 넓은 것부터 겹쳐 놓아 움직여도 틈이 보이지 않는다 */
const indexTabs = (colors, wide) => colors.map((c, i) => {
  const n = place(el('art float filetab'), W - wide * (colors.length - i), 0, wide * (colors.length - i) + 90, H);
  n.style.background = c;
  return n;
});
const others = (n) => [1, 2, 3].map((k) => FOLDERS[(n + k) % 4]);

/** 제목을 적는 흰 라벨. from·to 는 라벨의 왼쪽과 오른쪽 끝이고, 비워 두면 제목 둘레만 감싼다. 높이는 언제나 제목에 맞춘다 */
function titleLabel(root, box, cls, from, to) {
  const label = art(`mat ${cls}`, 0, 0, 10, 10, '');
  root.refit = () => {
    const head = box.querySelector('.title');
    if (!head) return label.remove();
    const px = box.offsetLeft, pad = 34, x = from ?? px + head.offsetLeft - 40, w = (to ?? px + head.offsetLeft + head.offsetWidth + 40) - x, y = box.offsetTop + head.offsetTop - pad, h = head.offsetHeight + pad * 2;
    put(label, { x, y, w, h });
    label.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${n1(w)}" height="${n1(h)}" viewBox="0 0 ${n1(w)} ${n1(h)}"><rect x="2" y="2" width="${n1(w - 4)}" height="${n1(h - 4)}" rx="26" fill="${MANILA}" stroke="${TYPED}" stroke-width="3" stroke-dasharray="14 10"/></svg>`;
  };
  return label;
}

LAYOUTS.office = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), kind = ['tabs', 'label', 'panel'][n % 3];
  const m = 16, side = narrow ? 430 : 520, big = narrow ? 104 : 124, flip = n % 2 === 0, edge = [m, m, m, m];
  root.style.setProperty('--sheet', FOLDERS[n % 4]);
  if (under) {
    const a = arrange(s, ratio, { pad: 84, foot: 210, bare: 190, edge, under }), t = a.text, box = place(textBlock(s, 92, { row: true, center: true }), 130, t.y + 44, W - 260, t.h - 78);
    root.append(el('bg paper'), dashLine(42), dashLine(H - 42, true), ...indexTabs(others(n), 26), mounted('filecard', pic, a), titleLabel(root, box, ''), box);
    return;
  }
  // 글은 언제나 사진 옆에 둔다. 라벨은 글 쪽 화면 끝에서 뻗어 나온다
  const wide = kind === 'tabs' ? (narrow ? 40 : 58) : 0, room = wide * 3;
  const a = arrange(s, ratio, { pad: kind === 'panel' ? 90 : 80, gap: kind === 'panel' ? 130 : 90, side: side + room, edge: kind === 'panel' ? undefined : edge, flip, under });
  const f = a.frame, t = a.text;
  t.w -= room;
  if (flip) f.x -= room;
  const box = place(textBlock(s, big), flip ? t.x : t.x + 24, t.y + 100, t.w - 24, t.h - 200);
  const label = titleLabel(root, box, flip ? 'spine' : 'block', flip ? -40 : t.x - 18, flip ? t.x + t.w + 8 : W + 40), lines = [dashLine(t.y + 40), dashLine(H - t.y - 40, true)];
  if (kind === 'panel') { // 색지 위에 크림색 종이를 반쯤 겹치고, 사진 뒤로 둥근 색지가 내다보인다
    const from = flip ? f.x - 64 : -40, w = flip ? W + 40 - from : f.x + f.w + 64 + 40, d = Math.min(560, f.h * 0.66), out = flip ? f.x + f.w : f.x;
    root.append(el('bg paper'), ...lines,
      art(`mat ${flip ? 'block' : 'spine'}`, from, -20, w, H + 40, `<rect width="${n1(w)}" height="${H + 40}" fill="${MANILA}"/><path d="M${n1(flip ? 2 : w - 2)} 0V${H + 40}" stroke="${TYPED}" stroke-width="3" stroke-dasharray="14 10"/>`),
      art('float drifting', out - d / 2 - (flip ? 40 : -40), f.y + f.h - d * 0.86, d, d, `<circle cx="${n1(d / 2)}" cy="${n1(d / 2)}" r="${n1(d / 2 - 3)}" fill="${others(n)[0]}" stroke="${TYPED}" stroke-width="3" stroke-dasharray="14 10"/>`),
      label, put(photoFrame(pic, 0, 0, 0, 0), f), box);
  } else root.append(el('bg paper'), ...lines, label, ...(wide ? indexTabs(others(n), wide) : []), mounted('filecard', pic, a), box); // tabs: 라벨 끝은 색인 탭 뒤로 들어간다
};
PAGES.office = (root, s) => {
  const wide = 128 * W / 1920, room = wide * 3, x = 130 * W / 1920, box = place(textBlock(s, 180), x, 190, W - room - x * 2.2, H - 380);
  root.style.setProperty('--sheet', FOLDERS[1]);
  root.append(el('bg paper'), dashLine(110), dashLine(H - 110, true), ...indexTabs(others(1), wide), titleLabel(root, box, 'spine', -40, W - room - x * 0.7), box);
  return true;
};
