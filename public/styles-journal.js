'use strict';
// 다이어리: 연한 체크무늬 위에 바느질한 포토카드 케이스, 링 다이어리, 구멍 뚫린 메모지가 번갈아 나온다.
// 동물 친구가 케이스 위로 고개를 내밀고, 색연필 낙서가 손으로 그린 만화처럼 꼼지락거린다

const pencil = (color, w = 5) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const jotStar = (x, y, r) => `M${x} ${y - r}Q${n1(x + r * 0.16)} ${n1(y - r * 0.16)} ${n1(x + r * 0.8)} ${y}Q${n1(x + r * 0.16)} ${n1(y + r * 0.16)} ${x} ${y + r}Q${n1(x - r * 0.16)} ${n1(y + r * 0.16)} ${n1(x - r * 0.8)} ${y}Q${n1(x - r * 0.16)} ${n1(y - r * 0.16)} ${x} ${y - r}Z`;
/** 색연필 낙서. 너비와 높이는 모두 100 */
const JOTS = {
  spark: `<path d="${jotStar(34, 42, 30)}${jotStar(74, 24, 17)}${jotStar(72, 76, 20)}" ${pencil('#6db7e2', 4.5)}/>`,
  heart: `<path d="M52 90C18 68 6 46 13 28C21 12 42 15 50 34C56 14 78 9 88 25C97 44 84 68 52 90Z" fill="#7cc0e6"/><path d="M52 90C18 68 6 46 13 28C21 12 42 15 50 34C56 14 78 9 88 25C97 44 84 68 52 90Z" ${pencil('#5aa9d8', 4)}/><path d="M25 34Q27 27 33 26" ${pencil('#fff', 5)}/>`,
  love: `<path d="M40 78C14 60 6 42 12 28C19 15 35 18 41 34C46 17 63 13 70 27C76 42 66 60 40 78Z" ${pencil('#ee7fb5')}/><path d="M68 92C54 82 50 73 54 65C58 58 66 61 69 69C73 60 82 59 86 66C89 75 82 84 68 92Z" ${pencil('#8d8ae0', 4.5)}/>`,
  sun: `<path d="M50 6V17M50 83V94M6 50H17M83 50H94M19 19L27 27M73 73L81 81M81 19L73 27M27 73L19 81" ${pencil('#f29ad0', 6)}/><circle cx="50" cy="50" r="24" fill="#f7b4de"/><g fill="#8a4a78"><circle cx="42" cy="47" r="2.600"/><circle cx="58" cy="47" r="2.600"/></g><path d="M44 55Q50 61 56 55" ${pencil('#8a4a78', 2.8)}/>`,
  stars: '<g fill="#f3a3e0" stroke="#f3a3e0" stroke-width="6" stroke-linejoin="round"><path d="M38 20L46 40L68 42L51 56L57 78L38 66L19 78L25 56L8 42L30 40Z"/><path d="M78 8L82 18L92 19L84 26L87 36L78 31L69 36L72 26L64 19L74 18Z"/><path d="M80 62L83 70L92 71L85 77L87 86L80 81L73 86L75 77L68 71L77 70Z"/></g>',
  cloud: `<path d="M22 74C6 74 4 54 20 52C18 34 40 26 50 40C58 22 84 30 80 50C98 50 98 74 80 74Z" ${pencil('#b9a3ee')}/>`,
  plane: `<path d="M6 46L94 14L66 84L44 60L94 14M44 60L40 86L54 70M6 46L44 60" ${pencil('#ee7fb5', 4.5)}/>`,
  curl: `<path d="M8 74C28 80 40 58 30 50C20 44 14 60 28 66C48 72 60 48 50 40C40 34 34 50 48 56C68 62 80 38 70 28C60 22 54 38 68 44Q82 48 92 30" ${pencil('#f6b13f', 5)}/>`,
  bolt: `<path d="M62 6L24 52L52 50L34 94L78 40L50 42Z" ${pencil('#f6c23f')}/>`,
  bloom: `<g fill="#f58fcb">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="26" rx="17" ry="20" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="12" fill="#ffe27a"/>`,
  note: `<path d="M34 74V24L78 14V64" ${pencil('#6db7e2', 5.5)}/><path d="M34 38L78 28" ${pencil('#6db7e2', 5.5)}/><ellipse cx="25" cy="76" rx="11" ry="8" fill="#6db7e2" transform="rotate(-16 25 76)"/><ellipse cx="69" cy="66" rx="11" ry="8" fill="#6db7e2" transform="rotate(-16 69 66)"/>`,
  crayon: '<g transform="rotate(42 50 50)"><path d="M40 10Q40 2 50 2Q60 2 60 10V18H40Z" fill="#f79fc4"/><path d="M40 17H60V24H40Z" fill="#cfd9e6"/><path d="M40 24H60V76H40Z" fill="#ffdc70"/><path d="M53 24H60V76H53Z" fill="#f6c23f"/><path d="M40 76H60L50 98Z" fill="#fbe6c8"/><path d="M46.500 90H53.500L50 98Z" fill="#5d5a78"/></g>',
  milk: '<path d="M24 34L36 12H72L84 34V94H24Z" fill="#fff"/><path d="M24 34H84V94H24Z" fill="#fbd0e8"/><path d="M24 34L36 12H72L84 34Z" fill="#f5a3cf"/><path d="M34 6H74V14H34Z" fill="#ee7fb5"/><path d="M54 82C40 73 36 64 40 57C44 51 51 53 54 61C57 53 64 51 68 57C72 64 68 73 54 82Z" fill="#fff"/><path d="M66 6L74-12L88-14" fill="none" stroke="#6db7e2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
};
const jot = (name, cx, cy, size, turn = 0) => art('float boil', cx - size / 2, cy - size / 2, size, size, `<g transform="scale(${n1(size) / 100})">${JOTS[name]}</g>`, turn);

const petFace = (ink, cheek) => `<g fill="${ink}"><ellipse cx="78" cy="82" rx="5" ry="6.500"/><ellipse cx="122" cy="82" rx="5" ry="6.500"/></g><path d="M93 92Q96.500 97 100 92Q103.500 97 107 92" ${pencil(ink, 3.4)}/><ellipse cx="100" cy="88" rx="4.500" ry="3.200" fill="${ink}"/><ellipse cx="60" cy="94" rx="10" ry="6.500" fill="${cheek}"/><ellipse cx="140" cy="94" rx="10" ry="6.500" fill="${cheek}"/>`;
const PETS = {
  bunny: ['#fbbcd3', `<g fill="#fbbcd3"><ellipse cx="72" cy="34" rx="16" ry="33" transform="rotate(-8 72 34)"/><ellipse cx="128" cy="34" rx="16" ry="33" transform="rotate(8 128 34)"/><ellipse cx="100" cy="106" rx="68" ry="52"/></g><g fill="#f490b4"><ellipse cx="72" cy="36" rx="7" ry="21" transform="rotate(-8 72 36)"/><ellipse cx="128" cy="36" rx="7" ry="21" transform="rotate(8 128 36)"/></g>${petFace('#8c4867', '#f79dbd')}`],
  bear: ['#c9c6d2', `<g fill="#c9c6d2"><circle cx="46" cy="50" r="25"/><circle cx="154" cy="50" r="25"/><ellipse cx="100" cy="108" rx="74" ry="66"/></g><g fill="#f9b6cf"><circle cx="46" cy="50" r="13"/><circle cx="154" cy="50" r="13"/></g>${petFace('#5f5a73', '#f5b3cb')}`],
  kitty: ['#ffd98f', `<g fill="#ffd98f" stroke="#ffd98f" stroke-width="12" stroke-linejoin="round"><path d="M36 72L42 22L84 48Z"/><path d="M164 72L158 22L116 48Z"/></g><ellipse cx="100" cy="106" rx="74" ry="60" fill="#ffd98f"/><g fill="#f9a9c6"><path d="M46 56L49 34L67 46Z"/><path d="M154 56L151 34L133 46Z"/></g><path d="M100 48V60M88 50V58M112 50V58" ${pencil('#f0b95a', 5)}/>${petFace('#7a5630', '#fbb08f')}`],
};
/** 케이스 위로 고개를 내민 동물. 머리는 케이스 뒤에, 앞발은 케이스 테두리에 걸친다 */
function petPeek(name, cx, edge) {
  const [fur, head] = PETS[name], paw = (x) => `<ellipse cx="${x}" cy="17" rx="19" ry="15" fill="${fur}"/><path d="M${x - 6} 23v6M${x + 6} 23v6" ${pencil('#00000033', 2.6)}/>`;
  return { head: art('float rubber', cx - 100, edge - 104, 200, 124, head), paws: art('over still', cx - 100, edge - 14, 200, 34, paw(42) + paw(158)) };
}

const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}" ${more}/>`;
/** 바느질한 표지에 흰 속지를 끼운 링 다이어리. ring 은 링이 지나는 자리(없으면 링을 그리지 않는다) */
function ringBook({ x, y, w, h }, ring, skin) {
  let out = rect(0, 14, w, h, 34, skin.dark) + rect(0, 0, w, h, 34, skin.main) + rect(13, 13, w - 26, h - 26, 24, 'none', 'stroke="#fff" stroke-width="4" stroke-dasharray="16 11" stroke-linecap="round" stroke-opacity=".85"')
    + rect(34, 40, w - 68, h - 74, 20, skin.dark, 'fill-opacity=".45"') + rect(34, 32, w - 68, h - 74, 20, '#fffefb');
  if (ring) {
    const c = ring - x;
    out += `<path d="M${n1(c)} 32V${n1(h - 42)}" stroke="${skin.main}" stroke-width="3" stroke-opacity=".7"/>`;
    for (const k of [0.13, 0.2, 0.46, 0.53, 0.79, 0.86]) {
      const v = h * k;
      out += `<circle cx="${n1(c - 26)}" cy="${n1(v)}" r="9" fill="${skin.dark}"/><circle cx="${n1(c + 26)}" cy="${n1(v)}" r="9" fill="${skin.dark}"/><path d="M${n1(c - 26)} ${n1(v)}Q${n1(c)} ${n1(v - 24)} ${n1(c + 26)} ${n1(v)}" fill="none" stroke="#f6a9cd" stroke-width="10" stroke-linecap="round"/><path d="M${n1(c - 20)} ${n1(v - 7)}Q${n1(c)} ${n1(v - 20)} ${n1(c + 12)} ${n1(v - 11)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
    }
  }
  return art('mat', x, y, w, h + 14, out);
}
/** 위에 구멍이 뚫리고 뜯는 선이 있는 메모지 */
function memoPad({ x, y, w, h }, skin) {
  const n = Math.max(3, Math.round(w / 420)), holes = Array.from({ length: n * 3 }, (_, i) => `<circle cx="${n1(w * (Math.floor(i / 3) + 0.5) / n + (i % 3 - 1) * 78)}" cy="36" r="14" fill="#fffefb"/>`).join('');
  return art('mat', x, y, w, h + 10, rect(0, 10, w, h, 12, skin.dark, 'fill-opacity=".5"') + rect(0, 0, w, h, 12, skin.main) + holes + `<path d="M22 66H${n1(w - 22)}" stroke="#fff" stroke-width="3.500" stroke-dasharray="3 11" stroke-linecap="round"/>` + rect(28, 84, w - 56, h - 112, 26, '#fffefb'));
}
const SKINS = { sky: { main: '#94cbe9', dark: '#5fa6d0' }, rose: { main: '#f9c4e6', dark: '#e795c6' }, lilac: { main: '#c9bdf2', dark: '#9d8bdc' } };
const SKIN_ORDER = ['sky', 'rose', 'lilac'];
/** 화면마다 다른 낙서: [글 위, 글 아래, 사진 바깥] */
const NOTES = [['spark', 'milk', 'love'], ['stars', 'crayon', 'curl'], ['cloud', 'sun', 'bolt'], ['note', 'bloom', 'spark'], ['love', 'heart', 'curl'], ['plane', 'stars', 'bolt'], ['curl', 'cloud', 'stars']];

LAYOUTS.journal = (root, s, pic, ratio) => {
  const n = s.order, narrow = W < 1600, under = ratio > 2.1 || (ratio >= 1.55 && narrow), flip = n % 2 === 0, o = flip ? 1 : -1; // o: 사진에서 화면 바깥쪽
  const kind = ['case', 'book', 'memo'][n % 3], skin = SKINS[SKIN_ORDER[(n + Math.floor(n / 3)) % 3]], [high, low, out] = NOTES[n % NOTES.length];
  const side = narrow ? 400 : 520;
  root.append(el('bg pattern'));
  if (kind === 'case' || (under && kind === 'book')) {
    const m = 36, a = arrange(s, ratio, { pad: 112, gap: 70, side, foot: 190, bare: 150, edge: [m, m, m, m], flip, under });
    const { x, y, w, h } = a.frame, t = a.text, far = flip ? x + w : x;
    const pet = petPeek(['bunny', 'bear', 'kitty'][Math.floor(n / 3) % 3], far - o * w * 0.24, y);
    const holder = mounted('holder', pic, a);
    holder.style.setProperty('--skin', skin.main);
    holder.style.setProperty('--seam', skin.dark);
    root.append(pet.head, jot(out, far - o * w * 0.52, y - 54, 100, o * 10));
    if (under) root.append(jot(low, flip ? 130 : W - 130, H - 130, 170, -o * 8));
    else root.append(jot(high, t.x + t.w * 0.5 - o * t.w * 0.2, 210, 140, -o * 6), jot(low, t.x + t.w * 0.5 + o * t.w * 0.14, H - 200, 200, o * 8));
    root.append(holder, pet.paws, under ? place(textBlock(s, 104, { row: true, center: true }), flip ? 230 : 60, t.y, W - 290, t.h) : place(textBlock(s, 148, { center: true }), t.x, 300, t.w, H - 300 - 320));
    return;
  }
  const book = kind === 'book', a = arrange(s, ratio, { pad: 118, gap: book ? 116 : 60, side: side - 40, foot: 190, bare: 150, flip, under });
  const f = a.frame, t = a.text;
  if (!book && !under) f.y += 22;
  const l = Math.min(f.x, t.x), r = Math.max(f.x + f.w, t.x + t.w), end = under ? t.y + t.h : f.y + f.h;
  const box = book ? { x: l - 62, y: f.y - 60, w: r - l + 124, h: end - f.y + 126 } : { x: l - 56, y: f.y - 112, w: r - l + 112, h: end - f.y + 168 };
  if (box.x > 120) root.append(jot(out, flip ? box.x + box.w - 10 : box.x + 10, box.y + box.h * 0.3, 120, o * 10), jot(high, flip ? box.x + 6 : box.x + box.w - 6, box.y + box.h * 0.72, 130, -o * 10));
  root.append(book ? ringBook(box, flip ? f.x - 58 : f.x + f.w + 58, skin) : memoPad(box, skin));
  if (under) {
    root.append(place(textBlock(s, 104, { row: true, center: true }), t.x + 10, t.y - 8, t.w - 20, t.h));
  } else root.append(jot(low, t.x + t.w * 0.5 + o * t.w * 0.1, f.y + f.h - 120, 190, o * 8), place(textBlock(s, 140, { center: true }), t.x, f.y + 30, t.w, f.h - 270));
  root.append(put(photoFrame(pic, 0, 0, 0, 0), f));
};
PAGES.journal = (root, s) => {
  const u = W / 1920, box = { x: 270 * u, y: 170, w: W - 540 * u, h: 760 }, pet = petPeek('bunny', W * 0.68, box.y), pal = petPeek('bear', W * 0.33, box.y);
  root.append(el('bg pattern'), pet.head, pal.head, jot('spark', 150 * u, 250, 210 * u, -6), jot('love', W - 140 * u, 330, 200 * u, 8), jot('sun', W - 150 * u, H - 250, 220 * u, 6), jot('curl', 140 * u, H - 480, 170 * u, 0), jot('milk', 170 * u, H - 210, 190 * u, -8),
    ringBook(box, 0, SKINS.sky), pet.paws, pal.paws, jot('stars', box.x + 150 * u, box.y + 170, 130 * u, -10), jot('crayon', box.x + box.w - 150 * u, box.y + 180, 170 * u, 4),
    place(textBlock(s, 210, { center: true }), box.x + 150 * u, box.y + 110, box.w - 300 * u, box.h - 230));
  return true;
};
CENTERED.add('journal');
