'use strict';
/*
 * 모든 화면이 먼저 기다리는 준비. 시작.bat 으로 켰을 때는 할 일이 없다.
 * 웹 방식에서는 서버를 대신할 sw.js 를 켜고, 이 프로젝트의 사진 폴더를 읽을 수 있는지 확인한다.
 */
const OFFLINE = WEB ? '연결이 끊겼습니다. 페이지를 새로고침해 주세요.' : '서버에 연결할 수 없습니다. 시작.bat 창이 켜져 있는지 확인하세요.';

/** 사용자가 고른 사진 폴더. 폴더의 위치만 기억하고 사진은 복사하지 않는다 */
const WebFolders = {
  /** 폴더를 고른다. 이미 아는 폴더면 그 이름을 돌려준다. as 를 주면 그 이름의 폴더로 다시 잇는다 */
  async pick(as) {
    let handle;
    try { handle = await showDirectoryPicker({ id: 'photos', mode: 'read' }); } catch (e) { if (e.name === 'AbortError') return null; throw e; }
    if (as) { navigator.storage?.persist?.().catch(() => {}); await WebStore.put('roots', handle, as); return as; }
    return this.add(handle);
  },
  /** 폴더를 기억하고 이 브라우저에서 부를 이름을 돌려준다 */
  async add(handle) {
    navigator.storage?.persist?.().catch(() => {});
    const names = await WebStore.keys('roots');
    for (const n of names) if (await (await WebStore.get('roots', n)).isSameEntry(handle)) { await WebStore.put('roots', handle, n); return n; }
    const base = handle.name.replace(/[\\/:]/g, '').trim() || '사진';
    let name = base;
    for (let i = 2; names.includes(name); i++) name = `${base} (${i})`;
    await WebStore.put('roots', handle, name);
    return name;
  },
  /** 폴더 이름들 가운데 허락이 필요한 것과 아직 모르는 것 */
  async check(names) {
    const locked = [], missing = [];
    for (const n of new Set(names)) {
      const handle = await WebStore.get('roots', n);
      if (!handle) missing.push(n);
      else if (await (handle.queryPermission?.({ mode: 'read' }) ?? 'granted') !== 'granted') locked.push(n);
    }
    return { locked, missing };
  },
  /** 누름단추를 눌렀을 때만 부를 수 있다 */
  async unlock(names) {
    for (const n of names) await (await WebStore.get('roots', n)).requestPermission({ mode: 'read' });
  },
  /** 어느 프로젝트에서도 쓰지 않는 폴더는 잊는다 */
  async tidy() {
    const used = new Set((await WebStore.all('projects')).flatMap((p) => p.shows.map((s) => s.path.split('/')[0])));
    for (const n of await WebStore.keys('roots')) if (!used.has(n)) await WebStore.remove('roots', n);
  },
  rootsOf: (paths) => [...new Set(paths.map((p) => p.split('/')[0]))],
};

/** 만든 파일을 프로젝트의 사진 폴더 안에 저장한다. 폴더에 쓸 수 없으면 브라우저의 다운로드 폴더로 내려받는다 */
const sameProject = async (dir, file, id) => {
  let old;
  try { old = await dir.getFileHandle(file); } catch (e) { if (e.name === 'NotFoundError') return true; throw e; }
  try { return JSON.parse(await (await old.getFile()).text()).id === id; } catch { return false; }
};
const FolderSave = {
  /** 웹 방식: 폴더에 저장해도 되는지 브라우저가 묻는다. 단추를 누른 바로 그때 불러야 한다 */
  async allow(folder) {
    if (!WEB) return true;
    try {
      const root = await WebStore.get('roots', folder.split('/')[0]);
      return !!root && (await root.requestPermission?.({ mode: 'readwrite' }) ?? 'granted') === 'granted';
    } catch { return false; }
  },
  /** 저장한 이름과 곳을 돌려준다. folder 가 비면 다운로드 폴더에 저장한 것이다. id 를 주면 같은 프로젝트의 파일을 덮어쓴다 */
  async save(blob, title, folder, allowed, id = '') {
    if (!WEB) {
      const res = await fetch(`api/export?name=${encodeURIComponent(title)}&folder=${encodeURIComponent(folder)}&id=${id}`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return { file: data.file, folder };
    }
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const ext = { 'text/html': 'html', 'application/json': 'slider.json' }[blob.type] || 'mp4';
    const base = title.normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || '슬라이드';
    let file = id ? `${base}.${ext}` : `${base}_${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.${ext}`;
    if (allowed) {
      let dir = null;
      try {
        const [top, ...rest] = folder.split('/');
        dir = await WebStore.get('roots', top);
        for (const name of rest) dir = await dir.getDirectoryHandle(name);
        // 이름이 같아도 다른 프로젝트의 파일이면 건드리지 않고 (2), (3)을 붙인다
        for (let i = 2; id && !await sameProject(dir, file, id); i++) file = `${base} (${i}).${ext}`;
        const out = await (await dir.getFileHandle(file, { create: true })).createWritable();
        await out.write(blob);
        await out.close();
        return { file, folder };
      } catch (e) { console.warn(e); if (!id) await dir?.removeEntry(file).catch(() => {}); }
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: file }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { file, folder: '' };
  },
  where: ({ folder }) => (folder ? `"${folder.split('/').pop()}" 사진 폴더에` : '사진 폴더에 저장할 수 없어 브라우저의 다운로드 폴더에'),
};

const appReady = (async () => {
  if (!WEB) {
    // 같은 주소에서 웹 방식을 연 적이 있으면 그 처리기가 서버를 가로채지 않게 치운다
    const old = await navigator.serviceWorker?.getRegistrations().catch(() => []) ?? [];
    if (old.length) { await Promise.all(old.map((r) => r.unregister())); if (navigator.serviceWorker.controller) { location.reload(); await new Promise(() => {}); } }
    return;
  }
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  /** 화면을 덮는 안내. draw 가 돌려준 내용으로 채운다 */
  const cover = (...kids) => {
    const box = make('div', { id: 'webgate' }, make('style', { textContent: `
      #webgate { position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center; padding: 24px; background: #eef2f8; color: #18202e; font: 16px/1.6 'Malgun Gothic', sans-serif; word-break: keep-all; }
      #webgate > div { width: min(520px, 100%); display: grid; gap: 14px; justify-items: start; }
      #webgate h1 { margin: 0; font-size: 25px; line-height: 1.35; } #webgate p { margin: 0; overflow-wrap: anywhere; }
      #webgate button { font: inherit; font-weight: 700; padding: 11px 22px; border: 0; border-radius: 5px; background: #ffc21a; color: #2e2000; cursor: pointer; }
      #webgate button:focus-visible, #webgate a:focus-visible { outline: 3px solid #5b8def; outline-offset: 2px; }
      #webgate a { color: #17479e; } #webgate .bad { color: #b3202c; }` }), make('div', {}, ...kids));
    document.getElementById('webgate')?.remove();
    document.body.append(box);
    box.querySelector('button')?.focus();
  };
  if (document.readyState === 'loading') await new Promise((r) => addEventListener('DOMContentLoaded', r, { once: true }));
  if (!('serviceWorker' in navigator) || !window.showDirectoryPicker) {
    cover(make('h1', { textContent: '컴퓨터의 크롬이나 엣지에서 열어 주세요' }), make('p', { textContent: '내 컴퓨터의 사진 폴더를 바로 읽는 기능이 이 브라우저에는 없습니다.' }));
    return new Promise(() => {});
  }
  await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await Promise.race([new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise((r) => setTimeout(r, 2500))]);
    // 강력 새로고침(Ctrl+Shift+R)을 하면 이번 한 번은 맡지 못하므로 다시 연다
    if (!navigator.serviceWorker.controller) { location.reload(); return new Promise(() => {}); }
  }
  const id = new URLSearchParams(location.search).get('project');
  const project = id && window === top ? await WebStore.get('projects', id) : null;
  if (!project) return;
  const names = WebFolders.rootsOf(project.shows.map((s) => s.path));
  for (let note = ''; ;) {
    const { locked, missing } = await WebFolders.check(names);
    if (!locked.length && !missing.length) break;
    const name = missing[0];
    note = await new Promise((done) => {
      const go = make('button', { type: 'button', textContent: locked.length ? '사진 폴더 연결하기' : '폴더 고르기', onclick: async () => {
        try {
          if (locked.length) { await WebFolders.unlock(locked); return done((await WebFolders.check(locked)).locked.length ? '폴더 보기를 허용해야 사진이 나옵니다. 브라우저가 물으면 [허용]을 누르세요.' : ''); }
          done(await WebFolders.pick(name) ? '' : '폴더를 고르지 않았습니다.');
        } catch (e) { done(`폴더를 열지 못했습니다. ${e.message}`); }
      } });
      cover(make('h1', { textContent: locked.length ? '사진 폴더를 다시 연결해 주세요' : `"${name}" 폴더를 골라 주세요` }),
        make('p', { textContent: locked.length ? `폴더: ${locked.join(', ')}` : `이 프로젝트는 "${name}" 폴더의 사진을 씁니다. 이 컴퓨터에서 그 폴더를 골라 주세요.` }),
        make('p', { textContent: '사진은 이 컴퓨터 안에서만 읽고 인터넷으로 보내지 않습니다.' }),
        ...(note ? [make('p', { className: 'bad', textContent: note })] : []), go, make('a', { href: './', textContent: '프로젝트 목록으로' }));
    });
  }
  document.getElementById('webgate')?.remove();
})();
appReady.catch((e) => console.error(e));
