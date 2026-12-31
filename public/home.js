'use strict';
// 프로젝트 목록: 만들기, 열기, 복제, 지우기. 표지는 그 프로젝트의 첫 화면을 고른 스타일 그대로 그린다
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter((k) => k !== null && k !== undefined));
    return n;
  };
  async function api(method, url, body) {
    let res;
    try {
      await appReady;
      res = await fetch(url.slice(1), { method, headers: body && { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    } catch { throw new Error(OFFLINE); }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }
  let timer;
  function toast(text) {
    $('#toast').textContent = text;
    $('#toast').classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => $('#toast').classList.remove('on'), 3600);
  }
  const attempt = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };
  const link = (page, id) => `${page}.html?project=${id}`;
  const styleNames = Object.assign({}, ...Object.values(STYLES));
  const when = (t) => {
    const d = new Date(t), now = new Date();
    const day = d.toDateString() === now.toDateString() ? '오늘' : `${d.getFullYear() === now.getFullYear() ? '' : `${d.getFullYear()}년 `}${d.getMonth() + 1}월 ${d.getDate()}일`;
    return `${day} ${d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })}에 고침`;
  };

  /* ---------- 표지 ---------- */
  pictureSize = 900;
  screenScale = 0.25;
  const fit = new ResizeObserver((all) => { for (const e of all) { const s = $('.stage', e.target); if (s) s.style.transform = `scale(${e.contentRect.width / 1920})`; } });
  const line = [];
  let drawing = false;
  const seen = new IntersectionObserver((all) => {
    for (const e of all) if (e.isIntersecting) { seen.unobserve(e.target); line.push(e.target); }
    drawCovers();
  }, { rootMargin: '300px' });
  async function drawCovers() {
    if (drawing) return;
    drawing = true;
    for (let cover; (cover = line.shift());) {
      if (!cover.isConnected) continue;
      try {
        if (WEB) {
          const { locked, missing } = await WebFolders.check(WebFolders.rootsOf(JSON.parse(cover.dataset.folders)));
          if (locked.length || missing.length) { cover.textContent = '사진 폴더 연결이 필요합니다'; continue; }
        }
        const { list } = await fetchSlides(null, { project: cover.dataset.id });
        const count = $('.count', cover.closest('li'));
        count.textContent = `화면 ${list.length}장, `;
        if (!list.length) { cover.textContent = '보여줄 화면이 없습니다'; continue; }
        const s = list[0];
        const picture = s.src ? await getPicture(s.src) : null;
        const root = build(s, picture, await getNear(s));
        const stage = h('span', { className: 'stage' }, root);
        cover.replaceChildren(stage);
        stage.style.transform = `scale(${cover.clientWidth / 1920})`;
        fit.observe(cover);
        fitText(root);
      } catch (e) { console.warn(e); cover.textContent = '첫 화면을 열 수 없습니다'; }
      await new Promise((r) => setTimeout(r));
    }
    drawing = false;
  }

  /* ---------- 목록 ---------- */
  function card(p) {
    const cover = h('a', { className: 'cover', href: link('admin', p.id), textContent: p.folders.length ? '' : '등록한 폴더가 없습니다', tabIndex: -1 });
    cover.setAttribute('aria-hidden', 'true');
    cover.dataset.id = p.id;
    cover.dataset.folders = JSON.stringify(p.folders);
    if (p.folders.length) seen.observe(cover);
    const named = h('div', { className: 'named' });
    const showName = () => named.replaceChildren(h('h3', {}, h('a', { href: link('admin', p.id), textContent: p.name })));
    showName();
    const rename = () => {
      const input = h('input', { type: 'text', value: p.name, maxLength: 80, ariaLabel: '프로젝트 이름' });
      let over = false;
      const finish = attempt(async (keep) => {
        if (over) return;
        over = true;
        const name = input.value.trim();
        try {
          if (keep && name && name !== p.name) { p.name = (await api('PATCH', '/api/projects', { id: p.id, name })).name; toast('이름을 바꿨습니다.'); }
        } finally { showName(); }
      });
      input.onblur = () => finish(true);
      input.onkeydown = (e) => { if (e.isComposing) return; if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); };
      named.replaceChildren(input);
      input.focus();
      input.select();
    };
    const names = p.folders.map((f) => f.split('/').pop());
    const plain = (text, onclick) => h('button', { type: 'button', className: 'plain', textContent: text, ariaLabel: `${p.name} ${text}`, onclick });
    return h('li', {}, cover, named,
      h('p', { className: 'about', title: p.folders.join('\n') }, names.length ? `폴더: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` 외 ${names.length - 2}개` : ''}` : '폴더 없음'),
      h('p', { className: 'about' }, h('span', { className: 'count' }), p.style ? `${styleNames[p.style]} 스타일` : ''),
      h('p', { className: 'about', textContent: when(p.updated) }),
      h('div', { className: 'acts' },
        h('a', { className: 'button', href: link('admin', p.id), textContent: '열기' }),
        p.folders.length ? h('a', { className: 'button', href: link('play', p.id), target: '_blank', textContent: '재생' }) : null,
        p.folders.length ? h('a', { className: 'button', href: link('export', p.id), target: '_blank', textContent: '내보내기' }) : null,
        h('span', { className: 'gap' }),
        plain('이름 바꾸기', rename),
        plain('복제', attempt(async () => { const made = await api('POST', '/api/projects', { copyOf: p.id }); await load(); toast(`"${made.name}"을 만들었습니다.`); })),
        !p.folders.length ? null : plain('파일로 저장', attempt(async () => {
          const allowed = await FolderSave.allow(p.folders[0]);
          const file = await api('GET', `/api/projects/file?project=${p.id}`);
          const saved = await FolderSave.save(new Blob([JSON.stringify(file)], { type: 'application/json' }), p.name, p.folders[0], allowed);
          toast(`${FolderSave.where(saved)} 저장했습니다: ${saved.file}`);
        })),
        plain('삭제', attempt(async () => {
          if (!confirm(`"${p.name}" 프로젝트를 완전히 삭제할까요?\n입력한 글과 화면 옵션이 지워지고 되돌릴 수 없습니다. 사진 원본은 그대로 있습니다.`)) return;
          await api('DELETE', '/api/projects', { id: p.id }); if (WEB) await WebFolders.tidy(); await load(); toast('삭제했습니다.');
        }))));
  }
  const load = attempt(async () => {
    const { projects, problems } = await api('GET', '/api/projects');
    $('#projects').replaceChildren(...projects.map(card));
    if (!projects.length) {
      $('#projects').append(h('li', { className: 'none' }, h('h3', { textContent: '첫 프로젝트를 만들어 보세요' }),
        h('p', { textContent: '사진 폴더, 화면마다 넣은 글, 화면 스타일과 음악을 프로젝트 하나에 저장합니다. 위의 새 프로젝트를 누르고 폴더를 고르세요.' })));
    }
    if (WEB) {
      const { locked } = await WebFolders.check(WebFolders.rootsOf(projects.flatMap((p) => p.folders)));
      $('#locked').hidden = !locked.length;
      $('#locked span').textContent = `브라우저를 새로 열어 사진 폴더 ${locked.length}개를 다시 연결해야 합니다.`;
      $('#locked button').onclick = attempt(async () => { await WebFolders.unlock(locked); await load(); });
    }
    $('#problems').hidden = !problems.length;
    $('#problems').replaceChildren(...problems.map((f) => h('li', { textContent: `프로젝트 파일이 손상되어 열 수 없습니다: ${f}` })));
  });

  /* ---------- 새 프로젝트 ---------- */
  const maker = $('#maker'), form = $('#maker form');
  const boxes = () => [...form.querySelectorAll('#choices input')];
  const choice = (f, checked) => h('li', {}, h('label', {}, h('input', { type: 'checkbox', value: f.path, checked }), h('span', { textContent: f.name }), h('small', { textContent: f.images ? `${f.images}장` : checked ? '' : '비어 있음' })));
  $('#new').onclick = attempt(async () => {
    form.reset();
    if (WEB) {
      await appReady;
      $('#choices').replaceChildren();
      maker.showModal();
      return form.elements.name.focus();
    }
    // source 바로 아래 폴더만 보여 준다. 하위 폴더는 저절로 들어간다
    const folders = (await api('GET', '/api/folders')).folders.filter((f) => f.depth === 0);
    $('#choices').replaceChildren(...folders.map((f) => choice(f, false)));
    if (!folders.length) $('#choices').append(h('li', { textContent: 'source 폴더에 사진 폴더를 넣고 다시 열어 주세요.' }));
    maker.showModal();
    form.elements.name.focus();
  });
  $('#closeMaker').onclick = () => maker.close();
  form.onsubmit = attempt(async (e) => {
    e.preventDefault();
    const go = $('.makerfoot button');
    if (go.disabled) return;
    go.disabled = true;
    try {
      const made = await api('POST', '/api/projects', { name: form.elements.name.value, folders: boxes().filter((b) => b.checked).map((b) => b.value) });
      location.href = link('admin', made.id);
    } catch (err) { maker.close(); throw err; } finally { go.disabled = false; }
  });

  /* ---------- 파일에서 불러오기, 웹 방식 ---------- */
  /** here = 파일이 있는 사진 폴더 (웹 방식). 시작.bat 방식은 서버가 파일 이름으로 찾는다 */
  async function bring(file, here) {
    let data;
    try { data = JSON.parse(await file.text()); } catch { throw new Error('이미지 슬라이더의 프로젝트 파일이 아닙니다.'); }
    const made = await api('POST', '/api/projects/file', { ...data, fileName: file.name, here });
    await load();
    toast(`프로젝트를 불러왔습니다: ${made.name}, 사진 폴더: ${made.folders.map((f) => f.split('/').pop()).join(', ') || '없음'}`);
  }
  $('#load').onclick = () => (WEB ? openLoader() : $('#loadFile').click());
  $('#loadFile').onchange = attempt(async (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (file) await bring(file);
  });

  // 브라우저는 고른 파일이 어느 폴더에 있는지 알려 주지 않으므로, 웹 방식에서는 폴더를 고르고 그 안의 파일을 찾는다
  const loader = $('#loader');
  const FIRST = '프로젝트 파일(.slider.json)이 들어 있는 사진 폴더를 고르세요.\n그 안의 프로젝트를 열고 사진도 바로 연결합니다.';
  const say = (text, found = []) => { $('#loaderText').textContent = text; $('#found').replaceChildren(...found); };
  const inLoader = (fn) => async () => { try { await fn(); } catch (e) { if (e.name !== 'AbortError') say(`열지 못했습니다. ${e.message}`); } };
  let picked = null; // 폴더보다 먼저 고른 프로젝트 파일
  function openLoader() {
    picked = null;
    say(FIRST);
    $('#loadOne').hidden = false;
    loader.showModal();
  }
  const finish = async (file, here) => { await bring(file, here); loader.close(); };
  $('#closeLoader').onclick = () => loader.close();
  $('#loadFolder').onclick = inLoader(async () => {
    // 파일을 먼저 골랐으면 그 파일이 있는 폴더에서 창이 열린다
    const dir = await showDirectoryPicker(picked ? { mode: 'read', startIn: picked } : { id: 'photos', mode: 'read' });
    if (picked) return finish(await picked.getFile(), await WebFolders.add(dir));
    const files = [];
    for await (const e of dir.values()) if (e.kind === 'file' && /\.slider\.json$/i.test(e.name)) files.push(await e.getFile());
    files.sort((a, b) => b.lastModified - a.lastModified);
    if (!files.length) return say(`"${dir.name}" 폴더에 프로젝트 파일(.slider.json)이 없습니다.\n파일이 들어 있는 폴더를 고르거나 프로젝트 파일을 직접 고르세요.`);
    const open = async (file) => finish(file, await WebFolders.add(dir));
    if (files.length === 1) return open(files[0]);
    say(`"${dir.name}" 폴더에 프로젝트 파일이 ${files.length}개 있습니다. 불러올 것을 고르세요.`,
      files.map((f, i) => h('li', {}, h('button', { type: 'button', textContent: f.name + (i ? '' : ' (가장 최근)'), onclick: inLoader(() => open(f)) }))));
  });
  $('#loadOne').onclick = inLoader(async () => {
    const [file] = await showOpenFilePicker({ id: 'photos', types: [{ description: '프로젝트 파일', accept: { 'application/json': ['.json'] } }] });
    const here = await WebFolders.holding(file);
    if (here) return finish(await file.getFile(), here);
    picked = file;
    $('#loadOne').hidden = true;
    say('이제 사진 폴더를 연결합니다. [사진 폴더 고르기]를 누르면 프로젝트 파일이 있는 폴더가 열립니다. 그대로 [폴더 선택]을 누르세요.');
  });
  if (WEB) {
    $('#webnote').hidden = false;
    $('#pickFolder').hidden = false;
    $('#pickFolder').onclick = attempt(async () => {
      const name = await WebFolders.pick().catch((e) => { maker.close(); throw e; });
      if (!name) return;
      const known = boxes().find((b) => b.value === name);
      if (known) known.checked = true; else $('#choices').append(choice({ path: name, name }, true));
    });
  }

  load();
  // 편집하고 뒤로 돌아왔을 때 옛 목록이 보이지 않게
  addEventListener('pageshow', (e) => { if (e.persisted) load(); });
})();
