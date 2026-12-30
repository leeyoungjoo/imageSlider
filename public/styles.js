'use strict';
// 디자인 고르기: 지금 보고 있는 화면을 모든 스타일로 그려 보여 준다
const params = new URLSearchParams(location.search);
pictureSize = 900;
screenScale = 0.35;

(async () => {
  const message = document.getElementById('message');
  try {
    const { list } = await fetchSlides(params.get('show'), { keepEmpty: true });
    const at = Math.min(Math.max(0, Number(params.get('at')) || 0), list.length - 1);
    if (!list.length) { message.textContent = '이 폴더에는 보여줄 화면이 없습니다.'; return; }
    const base = list[at];
    const slide = base.src || base.title || base.sub ? base : { ...base, title: '제목을 입력하세요' };
    const picture = slide.src ? await getPicture(slide.src) : null;
    await needFonts(Object.values(STYLES).flatMap((g) => Object.keys(g)));
    message.hidden = true;
    const scale = new ResizeObserver((all) => { for (const e of all) e.target.firstChild.style.transform = `scale(${e.contentRect.width / 1920})`; });
    for (const [group, styles] of Object.entries(STYLES)) {
      if (group === '섞어 쓰기') continue;
      const grid = el('grid');
      document.getElementById('groups').append(Object.assign(document.createElement('h2'), { textContent: group }), grid);
      for (const [style, name] of Object.entries(styles)) {
        const button = Object.assign(el('pick', 'button'), { type: 'button' });
        button.setAttribute('aria-pressed', style === params.get('now'));
        button.onclick = () => parent.postMessage({ type: 'style', value: style }, location.origin);
        const screen = el('screen', 'span'), stage = el('stage', 'span');
        screen.append(stage);
        button.append(screen, Object.assign(el('label-name', 'span'), { textContent: name }));
        grid.append(button);
        scale.observe(screen);
        const s = { ...slide, style };
        const root = build(s, picture, await getNear(s));
        stage.append(root);
        fitText(root);
        await new Promise((r) => setTimeout(r)); // 하나씩 바로바로 보이게
      }
    }
  } catch (e) { message.hidden = false; message.textContent = e.message; }
})();
