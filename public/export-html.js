'use strict';
// 재생 화면에 사진·음악·글꼴을 모두 담아 HTML 파일 하나로 만든다

const toBase64 = (blob) => new Promise((done, stop) => {
  const r = new FileReader();
  r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => stop(r.error);
  r.readAsDataURL(blob);
});
async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`파일을 읽지 못했습니다: ${decodeURIComponent(url.split('/').pop())}`);
  return res;
}

async function renderHtml({ height, music }, report, check) {
  const [long, quality] = height >= 1080 ? [2200, 0.86] : [1500, 0.8];
  const files = {};
  const broken = new Set();
  const sources = [...new Set(project.list.map((s) => s.src).filter(Boolean))];
  let n = 0;
  for (const src of sources) {
    check();
    report(0.02 + 0.78 * n / sources.length, `사진 ${++n} / ${sources.length}`);
    const picture = await getPicture(src).catch(() => null);
    if (!picture) { broken.add(src); continue; }
    const k = Math.min(1, long / Math.max(picture.width, picture.height));
    const blob = await new Promise((r) => paint(picture, picture.width * k, picture.height * k).toBlob(r, 'image/webp', quality));
    files[src] = { type: blob.type, data: await toBase64(blob) };
  }
  if (sources.length && broken.size === sources.length && !project.list.some((s) => !s.src)) throw new Error('열 수 있는 사진이 없습니다.');

  // 재생에 필요한 것만 담고 다른 폴더 정보나 알림은 넣지 않는다
  const shows = project.data.shows.map((s) => {
    const playMusic = music ? s.playMusic : null;
    return {
      title: s.title, settings: { ...s.settings, sfx: music && s.settings.sfx, tracks: undefined, mix: undefined, mixFile: undefined }, playMusic,
      slides: s.slides.filter((x) => !broken.has(x.src)).map(({ type, src, title, sub, chapter, voice }) => ({ type, src, title, sub, chapter, voice: music ? voice : null })),
    };
  });
  report(0.82, '소리를 담고 있습니다');
  for (const src of new Set(shows.flatMap((s) => [s.playMusic, ...s.slides.map((x) => x.voice)]).filter(Boolean))) {
    check();
    const blob = await (await load(media(src))).blob();
    files[src] = { type: blob.type, data: await toBase64(blob) };
  }
  report(0.88, '글꼴을 담고 있습니다');
  const used = new Set(project.list.map((s) => s.style));
  const fonts = [];
  for (const f of FONTS) {
    check();
    if (![...used].some((x) => usesFont(f, x)) || (WEB && f.installedOnly)) continue;
    const res = await fetch(`fonts/${f.file}`);
    if (!res.ok) continue; // 이 컴퓨터에 없는 글꼴이면 비슷한 기본 글꼴로 보인다
    const packed = await new Response(res.body.pipeThrough(new CompressionStream('deflate'))).blob();
    fonts.push({ family: f.family, weight: f.weight, data: await toBase64(packed) });
  }

  report(0.95, '파일을 묶고 있습니다');
  const [page, ...parts] = await Promise.all(['play.html', 'slides.css', 'play.css', 'palettes.js', 'slides.js', 'styles-more.js', 'friends.js', 'styles-sunrise.js', 'styles-manuscript.js', 'styles-party.js', 'styles-old.js', 'styles-flora.js', 'holo.js', 'styles-glass.js', 'styles-retro.js', 'styles-journal.js', 'styles-prom.js', 'styles-office.js', 'styles-neon.js', 'styles-neon2.js', 'styles-book.js', 'styles-book2.js', 'styles-postcard.js', 'styles-film.js', 'styles-award.js', 'styles-trip.js', 'styles-cinema1.js', 'styles-cinema2.js', 'styles-season.js', 'modern-art.js', 'styles-modern.js', 'flower-art.js', 'styles-flowerglass.js', 'styles-flora2.js', 'styles-sunart.js', 'motion.js', 'sound.js', 'play.js'].map(async (u) => (await load(u)).text()));
  const [slidesCss, playCss, colorsJs, slidesJs, moreJs, friendsJs, sunJs, paperJs, partyJs, oldJs, floraJs, holoJs, glassJs, retroJs, journalJs, promJs, officeJs, neonJs, neon2Js, bookJs, book2Js, postcardJs, filmJs, awardJs, tripJs, cinema1Js, cinema2Js, seasonJs, modernArtJs, modernJs, flowerArtJs, flowerJs, flora2Js, artJs, motionJs, soundJs, playJs] = parts;
  const bundle = JSON.stringify({ data: { title: project.title, shows }, media: files, fonts }).replace(/</g, '\\u003c');
  const swap = (html, from, to) => {
    if (!html.includes(from)) throw new Error(`재생 화면 구성이 달라 묶을 수 없습니다: ${from}`);
    return html.replace(from, () => to);
  };
  let html = page;
  const title = Object.assign(document.createElement('i'), { textContent: project.title }).innerHTML;
  html = swap(html, '<title>이미지 슬라이드</title>', `<title>${title}</title>`);
  html = swap(html, '<link rel="stylesheet" href="slides.css">', `<style>${slidesCss}</style>`);
  html = swap(html, '<link rel="stylesheet" href="play.css">', `<style>${playCss}</style>`);
  // 파일로 열 때는 서버도 웹 저장소도 필요 없다
  html = swap(html, '<script src="mode.js"></script>', '<script>const WEB = false, appReady = Promise.resolve();</script>');
  html = swap(html, '<script src="web-store.js"></script>\n<script src="web.js"></script>\n', '');
  // 뒤에서부터 넣어야 앞에 넣은 자료 속 글자와 헷갈리지 않는다
  html = swap(html, '<script src="play.js"></script>', `<script>${playJs}</script>`);
  html = swap(html, '<script src="sound.js"></script>', `<script>${soundJs}</script>`);
  html = swap(html, '<script src="motion.js"></script>', `<script>${motionJs}</script>`);
  html = swap(html, '<script src="styles-sunart.js"></script>', `<script>${artJs}</script>`);
  html = swap(html, '<script src="styles-flora2.js"></script>', `<script>${flora2Js}</script>`);
  html = swap(html, '<script src="styles-flowerglass.js"></script>', `<script>${flowerJs}</script>`);
  html = swap(html, '<script src="flower-art.js"></script>', `<script>${used.has('flowerglass') ? flowerArtJs : 'const MEADOW = {};'}</script>`);
  html = swap(html, '<script src="styles-modern.js"></script>', `<script>${modernJs}</script>`);
  html = swap(html, '<script src="modern-art.js"></script>', `<script>${used.has('modernglass') ? modernArtJs : 'const MODERN = {};'}</script>`);
  html = swap(html, '<script src="styles-season.js"></script>', `<script>${seasonJs}</script>`);
  html = swap(html, '<script src="styles-cinema2.js"></script>', `<script>${cinema2Js}</script>`);
  html = swap(html, '<script src="styles-cinema1.js"></script>', `<script>${cinema1Js}</script>`);
  html = swap(html, '<script src="styles-trip.js"></script>', `<script>${tripJs}</script>`);
  html = swap(html, '<script src="styles-award.js"></script>', `<script>${awardJs}</script>`);
  html = swap(html, '<script src="styles-film.js"></script>', `<script>${filmJs}</script>`);
  html = swap(html, '<script src="styles-postcard.js"></script>', `<script>${postcardJs}</script>`);
  html = swap(html, '<script src="styles-book2.js"></script>', `<script>${book2Js}</script>`);
  html = swap(html, '<script src="styles-book.js"></script>', `<script>${bookJs}</script>`);
  html = swap(html, '<script src="styles-neon2.js"></script>', `<script>${neon2Js}</script>`);
  html = swap(html, '<script src="styles-neon.js"></script>', `<script>${neonJs}</script>`);
  html = swap(html, '<script src="styles-office.js"></script>', `<script>${officeJs}</script>`);
  html = swap(html, '<script src="styles-prom.js"></script>', `<script>${promJs}</script>`);
  html = swap(html, '<script src="styles-journal.js"></script>', `<script>${journalJs}</script>`);
  html = swap(html, '<script src="styles-retro.js"></script>', `<script>${retroJs}</script>`);
  html = swap(html, '<script src="styles-glass.js"></script>', `<script>${glassJs}</script>`);
  html = swap(html, '<script src="holo.js"></script>', `<script>${used.has('aurora') ? holoJs : 'const HOLO = {};'}</script>`);
  html = swap(html, '<script src="styles-flora.js"></script>', `<script>${floraJs}</script>`);
  html = swap(html, '<script src="styles-old.js"></script>', `<script>${oldJs}</script>`);
  html = swap(html, '<script src="styles-party.js"></script>', `<script>${partyJs}</script>`);
  html = swap(html, '<script src="styles-manuscript.js"></script>', `<script>${paperJs}</script>`);
  html = swap(html, '<script src="styles-sunrise.js"></script>', `<script>${sunJs}</script>`);
  // 캐릭터 그림은 해돋이 스타일을 쓸 때만 담는다
  html = swap(html, '<script src="friends.js"></script>', `<script>${Object.keys(SUNRISE).some((x) => used.has(x)) ? friendsJs : 'const FRIENDS = {};'}</script>`);
  html = swap(html, '<script src="styles-more.js"></script>', `<script>${moreJs}</script>`);
  html = swap(html, '<script src="slides.js"></script>', `<script>window.SLIDER_BUNDLE=${bundle}</script>\n<script>${slidesJs}</script>`);
  html = swap(html, '<script src="palettes.js"></script>', `<script>${colorsJs}</script>`);
  return { blob: new Blob([html], { type: 'text/html' }), skipped: broken.size };
}
