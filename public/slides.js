'use strict';
// 재생 화면과 영상 내보내기가 함께 쓰는 슬라이드 그리기
const H = 1080;
let W = 1920;
let forExport = false;
let screenScale = 1; // 무대 1px 이 실제 화면에서 차지하는 점의 수
/** HTML 파일로 내보냈을 때 그 안에 함께 담긴 자료 { data, media, fonts }. 서버에서 열면 없다 */
const BUNDLE = window.SLIDER_BUNDLE || null;
const unpacked = new Map();
function media(rel) {
  if (!BUNDLE) return 'media/' + rel.split('/').map(encodeURIComponent).join('/');
  if (!unpacked.has(rel)) {
    const m = BUNDLE.media[rel];
    unpacked.set(rel, URL.createObjectURL(new Blob([fromBase64(m.data)], { type: m.type })));
  }
  return unpacked.get(rel);
}
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** 담아 온 글꼴을 쓸 수 있게 한다. 글 크기를 재기 전에 끝나야 한다 */
async function loadFonts() {
  await Promise.all((BUNDLE?.fonts || []).map(async (f) => {
    const raw = new Blob([fromBase64(f.data)]).stream().pipeThrough(new DecompressionStream('deflate'));
    const face = new FontFace(f.family, await new Response(raw).arrayBuffer(), { weight: f.weight });
    document.fonts.add(await face.load());
  }).map((p) => p.catch((e) => console.warn('글꼴을 불러오지 못했습니다:', e))));
}
const el = (cls, tag = 'div') => Object.assign(document.createElement(tag), { className: cls });

/*
 * 화면에 쓰는 글꼴. 컴퓨터에 설치되어 있으면(local) 그것을 쓰고, 없으면 fonts 폴더의 파일을 쓴다.
 * styles 가 있으면 그 스타일에서만, sunny 면 해돋이 스타일에서도 쓴다. 파일이 없는 글꼴은 설치된 컴퓨터에서만 보인다
 */
const FONTS = [
  { file: 'GmarketSansTTFMedium.woff', local: 'Gmarket Sans TTF Medium', family: 'Gmarket Sans TTF', weight: '100 900' },
  { file: 'GmarketSansTTFBold.woff', local: 'Gmarket Sans TTF Bold', family: 'Gmarket Sans TTF Bold', weight: '100 900' },
  { file: 'NanumMyeongjo-Regular.woff', local: 'NanumMyeongjo', family: 'NanumMyeongjo', weight: '100 600', styles: ['aurora', 'manuscriptdark'] },
  { file: 'NanumMyeongjo-ExtraBold.woff', local: 'NanumMyeongjoExtraBold', family: 'NanumMyeongjo', weight: '700 900', styles: ['aurora', 'oldphoto', 'neon2', 'postcard', 'award', 'trip', 'summerday', 'flowerglass'] },
  { file: 'NanumSquareRoundEB.woff', local: 'NanumSquareRound ExtraBold', family: 'NanumSquareRound ExtraBold', weight: '100 900', sunny: true, styles: ['retropop', 'retropop2', 'journal', 'party', 'springday', 'flora2'] },
  { file: 'Jalnan2TTF.ttf', installedOnly: true, family: 'Jalnan 2 TTF', weight: '100 900', sunny: true, styles: ['retropop', 'retropop2', 'party', 'oldphoto', 'cinema1', 'cinema2', 'winterday'] },
  { file: 'GyeonggiBatangBold.woff', local: 'GyeonggiBatang Bold', family: 'GyeonggiBatang', weight: '100 900', styles: ['office', 'flora2'] },
  { file: 'Gaegu-Bold.woff', local: 'Gaegu Bold', family: 'Gaegu', weight: '100 900', styles: ['manuscript', 'journal', 'photobook', 'photobook2', 'postcard', 'fallday'] },
];
const usesFont = (f, style) => !f.styles || f.styles.includes(style) || (f.sunny && style in SUNRISE);
/** 이 스타일들에 필요한 글꼴을 준비한다. 글 크기를 재기 전에 끝나야 한다 */
async function needFonts(styles) {
  if (BUNDLE) return;
  await Promise.all(FONTS.filter((f) => !f.installedOnly && styles.some((s) => usesFont(f, s))).map((f) => (f.ready ??= (async () => {
    if (await new FontFace('slider-check', `local("${f.local}")`).load().then(() => true, () => false)) return;
    const res = await fetch(`fonts/${f.file}`);
    if (!res.ok) throw new Error(f.file);
    f.data = await res.arrayBuffer();
    document.fonts.add(await new FontFace(f.family, f.data, { weight: f.weight }).load());
  })().catch((e) => { f.ready = null; console.warn('글꼴을 불러오지 못했습니다:', e); }))));
}

/* ---------- 목록 ---------- */

/** 섞어 쓰는 순서. 느낌이 다른 스타일이 번갈아 나온다 */
const MIXES = {
  auto: ['cinema1', 'party', 'vibrant', 'film', 'photobook', 'flora', 'trip', 'flowerglass', 'retropop', 'aurora', 'postcard', 'modernglass', 'oldphoto', 'journal', 'retropop2', 'office', 'neon', 'award', 'neon2', 'cinema2', 'flora2', 'photobook2'],
  'mix-sunrise': ['suncamp', 'sunmusic', 'sundraw', 'sunspace', 'sunstudy'],
  'mix-season': ['springday', 'summerday', 'fallday', 'winterday'],
  'mix-cute': ['retropop', 'party', 'journal', 'retropop2', 'flora', 'flora2'],
  'mix-sleek': ['aurora', 'vibrant', 'modernglass', 'office', 'neon', 'flowerglass', 'neon2'],
  'mix-photo': ['trip', 'cinema1', 'film', 'oldphoto', 'cinema2', 'award'],
};

async function fetchSlides(show, { keepEmpty = false, calm = false, project = new URLSearchParams(location.search).get('project') } = {}) {
  let data = BUNDLE?.data;
  if (!data) {
    await appReady;
    const res = await fetch('api/playlist?' + new URLSearchParams({ ...(project && { project }), ...(show && { show }) }));
    data = await res.json();
    if (!res.ok) throw new Error(data.error);
  }
  const list = [];
  for (const s of data.shows) {
    // 아직 글을 입력하지 않은 글자 페이지는 재생에서 건너뛴다
    const shown = keepEmpty ? s.slides : s.slides.filter((x) => x.src || x.title || x.sub);
    const mix = MIXES[s.settings.style];
    const photos = shown.filter((x) => x.src);
    shown.forEach((slide, i) => {
      const style = mix ? mix[i % mix.length] : s.settings.style;
      list.push({
        ...slide, order: i, settings: s.settings, playMusic: s.playMusic, style,
        ...recipeFor(s.settings, i, calm, style),
        near: nearOf(shown, photos, i),
      });
    });
  }
  await needFonts(list.map((s) => s.style));
  return { title: data.title, list, data };
}
/** 이 화면 다음에 오는 사진부터 차례로. 여러 장을 함께 보여 주는 스타일이 쓴다 */
function nearOf(shown, photos, i) {
  const next = photos.findIndex((p) => shown.indexOf(p) > i);
  const from = next < 0 ? 0 : next;
  return [...photos.slice(from), ...photos.slice(0, from)].map((p) => p.src).filter((src) => src !== shown[i].src).slice(0, 12);
}
/** 머무는 시간(ms). 설명 음성이 있으면 말이 끝난 뒤에 넘어간다 */
const holdOf = (s) => Math.max(1000 * (s.type === 'text' || s.sub ? s.settings.textSeconds : s.settings.seconds), s.voiceMs ? s.voiceMs + 800 : 0);

/* ---------- 사진 ---------- */

// 원본(최대 5700px)을 화면에 필요한 크기로 줄여 두어 전환이 끊기지 않게 한다
let pictureSize = 2560;
const pictures = new Map();
function getPicture(src) {
  let p = pictures.get(src);
  if (p) pictures.delete(src);
  else {
    p = shrink(src).catch(async () => {
      const img = new Image();
      img.src = media(src);
      await img.decode();
      const max = pictureSize;
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      return paint(img, img.naturalWidth * k, img.naturalHeight * k);
    });
    p.catch(() => pictures.delete(src));
  }
  pictures.set(src, p);
  while (pictures.size > 5) pictures.delete(pictures.keys().next().value);
  return p;
}
/** 사진을 풀고 줄인다. 움직임이 멈칫하지 않도록 따로 도는 작업자에게 맡긴다 */
async function resizeBitmap(blob, max) {
  const whole = await createImageBitmap(blob);
  const k = max / Math.max(whole.width, whole.height);
  if (k >= 1) return whole;
  const small = await createImageBitmap(whole, { resizeWidth: Math.round(whole.width * k), resizeHeight: Math.round(whole.height * k), resizeQuality: 'high' });
  whole.close();
  return small;
}
let resizer = null;
const waiting = new Map();
let jobNo = 0;
function startResizer() {
  const code = `${resizeBitmap}
onmessage = async ({ data: { id, blob, max } }) => {
  try { const bitmap = await resizeBitmap(blob, max); postMessage({ id, bitmap }, [bitmap]); } catch (e) { postMessage({ id, error: String(e) }); }
};`;
  resizer = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  resizer.onmessage = ({ data }) => {
    const [done, stop] = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.bitmap) done(data.bitmap); else stop(new Error(data.error));
  };
  resizer.onerror = () => { for (const [, stop] of waiting.values()) stop(new Error('worker')); waiting.clear(); };
}
async function shrink(src, max = pictureSize) {
  const blob = await (await fetch(media(src))).blob();
  if (!resizer) startResizer();
  return new Promise((done, stop) => {
    waiting.set(++jobNo, [done, stop]);
    resizer.postMessage({ id: jobNo, blob, max });
  });
}
/** 함께 보여 줄 작은 사진들. 필요한 스타일에서만 읽는다: [사진 화면, 글자 화면] 장수 */
const NEAR = { oldphoto: [0, 6] };
const smalls = new Map();
async function getNear(s) {
  const n = NEAR[s.style]?.[s.src ? 0 : 1] || 0;
  if (!n || (s.src && !s.title && !s.sub)) return [];
  const all = await Promise.all((s.near || []).slice(0, n).map((src) => {
    if (!smalls.has(src)) smalls.set(src, shrink(src, 640).catch(() => null)); // 열 수 없는 사진은 뺀다
    return smalls.get(src);
  }));
  return all.filter(Boolean);
}
function paint(source, w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

/* ---------- 화면 구성: 사진은 자르지 않고, 글은 사진 밖에 놓는다 ---------- */

const place = (node, x, y, w, h) => {
  Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  return node;
};
const contain = (ratio, w, h) => (ratio > w / h ? { w, h: w / ratio } : { w: h * ratio, h });
/** 여백이 아주 조금 남을 때만(잘리는 양 6% 이하) 칸을 꽉 채운다 */
const snug = (ratio, w, h) => {
  const f = contain(ratio, w, h);
  return f.w / w > 0.94 && f.h / h > 0.94 ? { w, h } : f;
};

function textBlock(s, size, { row = false, center = false, parts = ['title', 'sub'] } = {}) {
  const box = el(`text${row ? ' row' : ''}${center ? ' center' : ''}`);
  box.dataset.size = size;
  const make = (k) => {
    if (!parts.includes(k) || !s[k]) return null;
    const n = el(k, k === 'title' ? 'h2' : 'p');
    n.textContent = s[k];
    return n;
  };
  const [title, sub] = ['title', 'sub'].map(make);
  if (row && title && sub) {
    const name = el('name');
    name.append(title);
    box.append(name, sub);
  } else box.append(...[title, sub].filter(Boolean));
  return box;
}

function photoFrame(picture, x, y, w, h) {
  const f = place(el('photo'), x, y, w, h);
  // 영상으로 내보낼 때는 틀만 두고 사진은 캔버스에 따로 그린다
  if (!forExport) {
    const k = Math.min(1, Math.max(w / picture.width, h / picture.height) * screenScale * 1.08);
    f.append(w ? paint(picture, picture.width * k, picture.height * k) : paint(picture, picture.width, picture.height));
  }
  return f;
}
function backdrop(picture) {
  const b = el('backdrop');
  const small = paint(picture, 96, 96 * picture.height / picture.width);
  b.append(forExport ? Object.assign(new Image(), { src: small.toDataURL('image/jpeg', 0.9) }) : small);
  return b;
}

const LAYOUTS = {};

/* ---------- 귀여운·세련된·사진 느낌 스타일 ---------- */

/** 사진 틀과 글 자리를 나눈다. 4:3·세로 사진은 글을 옆에, 넓은 사진은 글을 아래에 둔다 */
function arrange(s, ratio, { pad = 70, gap = 60, side = 470, foot = 200, bare = 140, edge = [0, 0, 0, 0], flip = false, under = ratio >= 1.55 } = {}) {
  const [t, r, b, l] = edge;
  let frame, text;
  if (!under) {
    const f = contain(ratio, W - pad * 2 - gap - side - l - r, H - pad * 2 - t - b);
    const w = f.w + l + r, h = f.h + t + b;
    const tw = Math.min(W - pad * 2 - gap - w, 820);
    const x = (W - w - gap - tw) / 2;
    frame = { x: flip ? x + tw + gap : x, y: (H - h) / 2, w, h };
    text = { x: flip ? x : x + w + gap, y: pad, w: tw, h: H - pad * 2 };
  } else {
    const fh = s.sub ? foot : bare;
    const f = contain(ratio, W - pad * 2 - l - r, H - pad * 2 - t - b - fh);
    const w = f.w + l + r, h = f.h + t + b;
    const y = pad + (H - pad * 2 - fh - h) / 2;
    const tw = Math.max(w, Math.min(W - pad * 2, 1300));
    frame = { x: (W - w) / 2, y, w, h };
    text = { x: (W - tw) / 2, y: y + h + 20, w: tw, h: fh - 20 };
  }
  return { under, frame, text, edge };
}
const put = (node, r) => place(node, r.x, r.y, r.w, r.h);
/** 종이나 액자 안에 사진을 넣는다 */
function mounted(cls, pic, { frame: f, edge: [t, r, b, l] }) {
  const m = put(el(cls), f);
  m.append(photoFrame(pic, l, t, f.w - l - r, f.h - t - b));
  return m;
}

const PAGES = {};
const CENTERED = new Set(['vibrant', 'film']);

/** 글이 칸을 넘치면 들어갈 때까지 줄인다 */
function fitText(root) {
  for (const box of root.querySelectorAll('.text')) {
    let size = Number(box.dataset.size);
    const over = () => [box, ...box.querySelectorAll('*')].some((n) => n.scrollWidth > n.clientWidth + 2) || box.scrollHeight > box.clientHeight + 2
      || box.firstElementChild?.offsetTop < -2;
    do box.style.fontSize = `${size}px`; while (over() && (size *= 0.94) > 18);
  }
  root.refit?.(); // 간판처럼 글 높이에 맞춰야 하는 판
}

function build(s, picture, near = []) {
  const root = el(`slide s-${s.style}`);
  for (const [name, color] of Object.entries(paletteFor(s))) root.style.setProperty(`--${name}`, color);
  if (picture && !s.title && !s.sub) {
    // 글을 모두 지운 사진은 화면 가득 사진만
    root.className = 'slide s-cinema';
    const f = snug(picture.width / picture.height, W, H);
    root.append(backdrop(picture), ...bokeh(s.order), photoFrame(picture, (W - f.w) / 2, (H - f.h) / 2, f.w, f.h));
  } else if (picture) LAYOUTS[s.style](root, s, picture, picture.width / picture.height, near);
  else {
    root.classList.add('only');
    // 글까지 스스로 놓는 스타일은 true 를 돌려준다
    if (PAGES[s.style]?.(root, s, near) !== true) root.append(textBlock(s, 180, { center: CENTERED.has(s.style) }));
  }
  return root;
}
