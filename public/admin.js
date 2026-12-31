'use strict';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter((k) => k !== null && k !== undefined));
  return n;
};
const media = (rel) => 'media/' + rel.split('/').map(encodeURIComponent).join('/');

const PROJECT = new URLSearchParams(location.search).get('project');
if (!PROJECT) location.replace('./');
/** 이 프로젝트의 화면 주소 */
const page = (name, query = '') => `${name}.html?project=${PROJECT}${query}`;
let state = { project: {}, library: [], folders: [], shows: [] };
let selected = decodeURIComponent(location.hash.slice(1)) || null;
let drawn = 0;

/** 아직 끝나지 않은 저장. [저장하기]는 이것들이 끝난 뒤의 내용을 담는다 */
const saving = new Set();
function api(...a) {
  const job = request(...a);
  saving.add(job);
  const over = () => saving.delete(job);
  job.then(over, over);
  return job;
}
async function request(method, url, body) {
  let res;
  try {
    await appReady;
    res = await fetch(`${url.slice(1)}${url.includes('?') ? '&' : '?'}project=${PROJECT}`, { method, headers: body && { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error(OFFLINE);
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 3200);
}
const attempt = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };

function drawProject() {
  $('#projectName').value = state.project.name;
  document.title = `${state.project.name} - 이미지 슬라이더`;
}
const load = attempt(async () => {
  try { state = await api('GET', '/api/admin'); } catch (e) {
    $('#detail').replaceChildren(h('div', { className: 'empty' }, h('h2', { textContent: '프로젝트를 열지 못했습니다' }), h('p', { textContent: e.message }), h('a', { className: 'button', href: './', textContent: '프로젝트 목록으로' })));
    return;
  }
  if (document.activeElement !== $('#projectName')) drawProject();
  if (!state.shows.some((s) => s.path === selected)) selected = state.shows[0]?.path || null;
  drawFolders();
  await drawDetail();
});

function select(path) {
  selected = path;
  history.replaceState(null, '', path ? `#${encodeURIComponent(path)}` : page('admin'));
  drawFolders();
  return drawDetail();
}
const register = attempt(async (path) => {
  const { warnings } = await api('POST', '/api/shows', { path });
  state = await api('GET', '/api/admin');
  await select(path);
  toast(warnings.length ? `등록했습니다. 설명.txt의 문구 ${warnings.length}개는 맞는 사진이 없어 옮기지 못했습니다.` : '폴더를 등록했습니다.');
});
const unregister = attempt(async (path) => {
  await api('DELETE', '/api/shows', { path });
  selected = null;
  await load();
  toast('목록에서 뺐습니다. 입력한 문구는 그대로 있습니다.');
});

function drawFolders() {
  const reg = new Set(state.shows.map((s) => s.path));
  const known = new Set(state.folders.map((f) => f.path));
  const missing = state.shows.filter((s) => !known.has(s.path)).map((s) => ({ path: s.path, name: s.path.split('/').pop(), depth: 0, missing: true }));
  $('#playAll').hidden = !reg.size;
  $('#folders').replaceChildren(...[...state.folders, ...missing].map((f) => {
    const on = reg.has(f.path);
    const li = h('li', { className: `${on ? 'reg' : ''} ${on && f.path === selected ? 'on' : ''}` },
      on ? h('button', { type: 'button', className: 'name', textContent: f.name, onclick: attempt(() => select(f.path)) })
        : h('span', { className: 'name', textContent: f.name }),
      h('small', { textContent: f.missing ? '없음' : f.images ? `${f.images}장` : '비어 있음' }),
      on ? null : h('button', { type: 'button', className: 'add', textContent: '등록', ariaLabel: `${f.name} 등록`, onclick: () => register(f.path) }));
    li.style.setProperty('--d', f.depth);
    return li;
  }));
  if (!state.folders.length && !missing.length) $('#folders').append(h('li', { textContent: WEB ? '아래 단추로 사진 폴더를 고르세요.' : 'source 폴더에 사진 폴더를 넣고 새로고침하세요.' }));
}

const MOTIONS = { auto: '모두 섞기', calm: '차분하게', cinematic: '영화처럼', lively: '발랄하게', trendy: '트렌디하게', none: '움직임 없음' };
const MOTION_HINTS = {
  auto: '아래 네 가지 느낌을 화면마다 번갈아 씁니다. 글자는 제자리에 있고 배경 무늬가 움직입니다.',
  calm: '켄 번스와 슬로우 드리프트로 천천히 흐르고 서서히 넘어갑니다.',
  cinematic: '패럴랙스와 돌리줌으로 깊이를 주고 매치컷, 전시장, 잉크로 넘어갑니다.',
  lively: '사진이 통통 튀며 나타나고 스프링으로 넘어갑니다.',
  trendy: '스피드 램프로 빠르게 휙 지나가고 배경 무늬가 연달아 피어납니다.',
  none: '사진과 배경 무늬가 움직이지 않고 서서히 바뀝니다.',
};
const AUTO = '자동 (모션 느낌대로)';
const CAMERAS = { auto: AUTO, kenburns: '켄 번스 (천천히 확대)', parallax: '패럴랙스 (앞뒤 깊이)', drift: '슬로우 드리프트 (둥둥 흐름)', dolly: '돌리줌 (배경과 반대로)', none: '움직이지 않음' };
const ENTRANCES = { auto: AUTO, stagger: '스태거 (사진과 무늬가 차례로)', cascade: '캐스케이드 (무늬가 연달아 내려옴)', pop: '팝 (움츠렸다 커짐)', drop: '떨어져 통통 (찌그러짐과 늘어남)', fly: '날아오기 (호를 그림)', glide: '미끄러져 들어오기 (소품마다 다른 속도)', grow: '작게 나타나 천천히 커지기', fade: '서서히', none: '바로 나타남' };
const EASINGS = { auto: AUTO, linear: '리니어 (일정한 속도)', easeIn: '이즈인 (점점 빠르게)', easeOut: '이즈아웃 (점점 느리게)', easeInOut: '이즈인아웃 (부드럽게)', spring: '스프링 (탄력 있게)', ramp: '스피드 램프 (느리다 확 빠르게)' };
const EFFECTS = {
  auto: AUTO,
  '기본': { fade: '서서히', push: '밀기', wipe: '닦아내기', iris: '원으로 열기', zoom: '확대', turn: '책장 넘기기' },
  '영화 느낌': { match: '매치컷 (사진이 이어짐)', gallery: '3D 전시장', ink: '잉크 번짐', dolly: '돌리 인 (빨려 들어감)' },
  '역동적': { whip: '휙 넘기기', glide: '옆으로 흘려보내기', cascade: '블라인드 캐스케이드', spring: '스프링으로 튀어오름' },
};

async function drawDetail({ at = 0, focusPage } = {}) {
  const my = ++drawn;
  const box = $('#detail');
  if (!selected) {
    box.replaceChildren(h('div', { className: 'empty' }, h('h2', { textContent: '슬라이드로 만들 폴더를 등록하세요' }),
      h('p', { textContent: '왼쪽 목록에서 폴더 옆의 등록을 누르면, 그 폴더와 하위 폴더의 사진이 순서대로 이어집니다. 화면마다 제목과 설명을 바로 입력할 수 있습니다.' })));
    return;
  }
  const path = selected;
  const { shows: [show] } = await api('GET', `/api/playlist?show=${encodeURIComponent(path)}`);
  if (my !== drawn) return;
  const s = show.settings;
  const frameUrl = (i, extra) => `${page('play', `&preview&show=${encodeURIComponent(path)}&at=${i}`)}${extra === true ? '&hold' : extra || ''}`;
  let current = at;
  const frame = h('iframe', { title: '미리보기', src: frameUrl(at, focusPage) });

  const options = (map, value) => Object.entries(map).map(([v, t]) => (typeof t === 'object'
    ? h('optgroup', { label: v }, ...options(t, value)) : h('option', { value: v, textContent: t, selected: v === value })));
  const pick = (name, map) => h('select', { name }, ...options(map, s[name]));
  const number = (name) => h('span', { className: 'unit' }, h('input', { type: 'number', name, min: 2, max: 120, step: 0.1, value: s[name], required: true }), '초');
  const row = (text, input) => h('label', {}, h('span', { textContent: text }), input);
  const check = (name, text) => h('label', { className: 'check' }, h('input', { type: 'checkbox', name, checked: s[name] }), text);
  const tunes = { auto: show.music.length ? '자동 (폴더 안의 음악)' : '자동 (음악 파일 없음)', none: '사용 안 함' };
  for (const m of show.music) tunes[m] = m.split('/').pop();
  if (s.tracks?.length) tunes.edit = `편집한 음악 (${s.tracks.length}곡)`;
  if (state.library.length) tunes[WEB ? '가져온 음악' : '_music 폴더'] = Object.fromEntries(state.library.map((m) => [m, m.split('/').pop()]));
  // 고른 파일이 지워졌으면 다른 항목이 고른 것처럼 보이지 않게 그대로 알린다
  if (!(s.music in tunes) && !state.library.includes(s.music)) tunes[s.music] = `${s.music.split('/').pop()} (파일 없음)`;
  const hint = h('p', { className: 'note', textContent: MOTION_HINTS[s.motion] });
  const tuned = ['camera', 'entrance', 'easing', 'transition'].some((k) => s[k] !== 'auto');
  /** 지금 목록에서 고른 곡. 자동이나 편집한 음악이면 null */
  const chosenSong = () => (form.elements.music.value.includes('/') ? form.elements.music.value : null);
  const form = h('form', { onsubmit: (e) => e.preventDefault() },
    row('화면 스타일', pick('style', STYLES)), h('button', { type: 'button', className: 'look', textContent: '디자인 보고 고르기', onclick: () => openDesigns(path, current, $('select[name=style]').value) }), row('모션', pick('motion', MOTIONS)), hint,
    h('details', { open: tuned || motionOpen, ontoggle: (e) => { motionOpen = e.target.open; } }, h('summary', { textContent: '모션 직접 고르기' }),
      row('카메라', pick('camera', CAMERAS)), row('등장', pick('entrance', ENTRANCES)), row('속도 변화', pick('easing', EASINGS)), row('넘김 효과', pick('transition', EFFECTS))),
    row('사진 시간', number('seconds')), row('글 있는 화면', number('textSeconds')),
    h('div', { className: 'total' }, h('span', { textContent: '전체 재생시간' }), h('output', { textContent: '계산 중' })),
    row('배경음악', pick('music', tunes)), h('button', { type: 'button', className: 'look', textContent: '배경음악 편집', onclick: () => openMusicEditor({
      path, settings: { ...s, volume: Number(form.elements.volume.value), tracks: chosenSong() && !s.tracks?.some((x) => x.src === chosenSong()) ? null : s.tracks }, songs: show.music, current: chosenSong() || show.music[0] || null,
      showLength: () => frame.contentWindow?.showLength?.() || 0, saved: () => redraw({ at: current }),
    }) }), row('음악 크기', h('input', { type: 'range', name: 'volume', min: 0, max: 100, step: 5, value: s.volume })),
    check('beat', '음악 박자에 맞추기 (배경 무늬가 박자에 반응)'), check('sfx', '넘길 때 효과음'), check('loop', '끝나면 처음부터 반복'));
  form.addEventListener('change', attempt(async (e) => {
    const f = e.target;
    if (!f.reportValidity()) return;
    const value = f.type === 'checkbox' ? f.checked : f.type === 'number' || f.type === 'range' ? Number(f.value) : f.value;
    await api('PATCH', '/api/shows', { path, settings: { [f.name]: value } });
    toast('저장했습니다.');
    if (f.name === 'motion') hint.textContent = MOTION_HINTS[value];
    // 모션을 바꾸면 앞 화면부터 넘어가는 모습을 보여 준다
    const moves = ['motion', 'camera', 'entrance', 'easing', 'transition'].includes(f.name) && show.slides.length > 1;
    if (moves) frame.src = frameUrl(Math.max(0, current - 1), '&demo');
    else if (!['music', 'volume', 'loop', 'beat', 'sfx'].includes(f.name)) frame.src = frameUrl(current);
  }));

  const tell = (data) => frame.contentWindow?.postMessage({ type: 'go', ...data }, location.origin);
  const editing = () => list.contains(document.activeElement) && document.activeElement.matches('input, textarea');
  const redraw = async (options) => {
    const y = scrollY;
    await drawDetail(options);
    scrollTo(0, y);
  };
  const addPage = attempt(async (where, i) => {
    const page = await api('POST', '/api/pages', where);
    await redraw({ at: i, focusPage: page.id });
  });

  const list = h('div', { className: 'list' }, h('h2', { textContent: `화면 ${show.slides.length}장` }),
    h('p', { className: 'note', textContent: '제목과 설명은 입력하고 칸을 벗어나면 저장됩니다. 사진을 누르면 미리보기가 그 화면으로 이동합니다.' }));
  let folder = null;
  const items = show.slides.map((sl, i) => {
    if (sl.folder !== folder) {
      folder = sl.folder;
      list.append(h('h3', { textContent: folder.split('/').join(' › ') }));
    }
    const thumb = h('button', { type: 'button', className: 'thumb', textContent: sl.src ? '' : '글자만', ariaLabel: `${i + 1}번 화면 미리보기`, onclick: () => tell({ index: i }) });
    if (sl.src) {
      thumb.dataset.src = sl.src;
      if (thumbs.has(sl.src)) thumb.replaceChildren(thumbs.get(sl.src)); else watcher.observe(thumb);
    }
    const title = h('input', { type: 'text', value: sl.title, maxLength: 300, placeholder: '제목 없음', ariaLabel: `${i + 1}번 제목` });
    const sub = h('textarea', { value: sl.sub, maxLength: 3000, rows: 1, placeholder: '설명 입력', ariaLabel: `${i + 1}번 설명` });
    const save = attempt(async () => {
      if (sl.src) {
        // 파일 이름 그대로면 저장하지 않아, 나중에 파일 이름을 바꾸면 제목도 따라간다
        const same = title.value.trim() === sl.defaultTitle;
        await api('PATCH', '/api/texts', { src: sl.src, title: same ? null : title.value, sub: sub.value });
      } else await api('PATCH', '/api/pages', { id: sl.id, title: title.value, sub: sub.value });
      toast('저장했습니다.');
      if (my === drawn) frame.src = frameUrl(editing() ? current : i, editing());
    });
    const row = h('div', { className: 'item' }, h('span', { className: 'no', textContent: i + 1 }), thumb,
      h('div', { className: 'fields' }, title, sub),
      h('div', { className: 'side' },
        sl.voice ? h('small', { textContent: '음성 있음', title: sl.voice.split('/').pop() }) : null,
        h('button', { type: 'button', textContent: '앞에 글 추가', title: '이 화면 앞에 사진 없는 글자 페이지를 넣습니다', onclick: () => addPage(sl.src ? { beforeImage: sl.src } : { beforePage: sl.id }, i) }),
        sl.src ? null : h('button', { type: 'button', textContent: '삭제', ariaLabel: `${i + 1}번 글자 페이지 삭제`, onclick: attempt(async () => {
          if ((title.value || sub.value) && !confirm(`"${title.value || sub.value}" 글자 페이지를 삭제할까요?`)) return;
          await api('DELETE', '/api/pages', { id: sl.id });
          await redraw({ at: Math.max(0, i - 1) });
          toast('글자 페이지를 삭제했습니다.');
        }) })));
    row.addEventListener('focusin', (e) => {
      if (!e.target.matches('input, textarea')) return;
      markCurrent(i);
      tell({ index: i, hold: true });
    });
    row.addEventListener('focusout', () => setTimeout(() => { if (my === drawn && !editing()) tell({ hold: false }); }));
    title.addEventListener('change', save);
    sub.addEventListener('change', save);
    if (sl.id && sl.id === focusPage) setTimeout(() => title.focus({ preventScroll: true }));
    list.append(row);
    return row;
  });
  list.append(h('button', { type: 'button', className: 'addEnd', textContent: '맨 끝에 글자 페이지 추가', onclick: () => addPage({ folder: path }, items.length) }));
  markCurrent = (i) => {
    items[current]?.classList.remove('now');
    current = i;
    items[i]?.classList.add('now');
  };

  box.replaceChildren(
    h('div', { className: 'top' }, h('h2', { textContent: show.title }),
      h('a', { className: 'button strong', href: page('play', `&show=${encodeURIComponent(path)}`), target: '_blank', textContent: '이 폴더 재생' }),
      h('a', { className: 'button', href: page('export', `&show=${encodeURIComponent(path)}`), target: '_blank', textContent: '내보내기' }),
      // 폴더가 사라졌을 때만 목록에서 뺄 수 있게 한다
      state.folders.some((f) => f.path === path) ? null : h('button', { type: 'button', textContent: '목록에서 빼기', onclick: () => unregister(path) })),
    ...(show.warnings.length ? [h('ul', { className: 'warn' }, ...show.warnings.map((w) => h('li', { textContent: w })))] : []),
    h('div', { className: 'work' }, list, h('div', { className: 'stick' }, frame, form)));
}
/** 지금 화면을 모든 스타일로 보여 주는 창 */
function openDesigns(path, at, now) {
  $('#designs iframe')?.remove();
  $('#designs').append(h('iframe', { title: '디자인 목록', src: page('styles', `&show=${encodeURIComponent(path)}&at=${at}&now=${now}`) }));
  $('#designs').showModal();
}
$('#closeDesigns').onclick = () => $('#designs').close();
$('#designs').addEventListener('close', () => $('#designs iframe')?.remove());
$('#designs').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.data?.type !== 'style' || e.source !== $('#designs iframe')?.contentWindow) return;
  const list = $('select[name=style]');
  list.value = e.data.value;
  list.dispatchEvent(new Event('change', { bubbles: true }));
  $('#designs').close();
});
let markCurrent = () => {};
let motionOpen = false;
const clock = (sec) => {
  const s = Math.round(sec), parts = [[Math.floor(s / 3600), '시간'], [Math.floor(s / 60) % 60, '분'], [s % 60, '초']];
  return parts.filter(([n]) => n).map(([n, unit]) => n + unit).join(' ') || '0초';
};
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== $('.stick iframe')?.contentWindow) return;
  if (e.data?.type === 'slide') markCurrent(e.data.index);
  // 넘기는 시간과 음성 길이까지 더한 값을 미리보기가 알려 준다
  if (e.data?.type === 'length') $('.total output').textContent = clock(e.data.seconds);
});

/* 작은 사진: 보이는 것만 하나씩 줄여서 그린다 */
const jobs = [];
let busy = false;
const thumbs = new Map();
const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { watcher.unobserve(e.target); jobs.push(e.target); }
  runJobs();
}, { rootMargin: '200px' });
async function runJobs() {
  if (busy) return;
  busy = true;
  for (let t; (t = jobs.shift());) {
    if (!t.isConnected) continue;
    try {
      const img = new Image();
      img.src = media(t.dataset.src);
      await img.decode();
      const k = Math.min(192 / img.naturalWidth, 128 / img.naturalHeight);
      const c = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, c.width, c.height);
      thumbs.set(t.dataset.src, c);
      t.replaceChildren(c);
    } catch { t.textContent = '열 수 없음'; }
  }
  busy = false;
}

$('#playAll').href = page('play');
if (WEB) {
  $('#navTitle').textContent = '사진 폴더';
  $('#addFolder').hidden = false;
  $('#addFolder').onclick = attempt(async () => { const name = await WebFolders.pick(); if (name) await register(name); });
}
$('#projectName').onchange = attempt(async (e) => {
  try {
    if (!e.target.value.trim()) return;
    state.project.name = (await api('PATCH', '/api/projects', { id: PROJECT, name: e.target.value })).name;
    toast('이름을 바꿨습니다.');
  } finally { drawProject(); }
});
$('#projectName').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); };
$('#save').onclick = attempt(async () => {
  const button = $('#save');
  if (button.disabled) return;
  const folder = state.shows.find((s) => !state.shows.some((o) => s.path.startsWith(`${o.path}/`)))?.path;
  if (!folder) return toast('사진 폴더를 먼저 등록하세요.');
  button.disabled = true;
  try {
    const allowed = await FolderSave.allow(folder);
    while (saving.size) await Promise.allSettled(saving);
    const file = await api('GET', '/api/projects/file');
    const saved = await FolderSave.save(new Blob([JSON.stringify(file)], { type: 'application/json' }), file.project.name, folder, allowed, file.id);
    toast(`${FolderSave.where(saved)} 저장했습니다: ${saved.file}`);
  } finally { button.disabled = false; }
});
$('#saveAs').onclick = attempt(async () => {
  const made = await api('POST', '/api/projects', { copyOf: PROJECT });
  location.href = `admin.html?project=${made.id}&copied${location.hash}`;
});
$('#refresh').onclick = load;
load().then(() => {
  if (!new URLSearchParams(location.search).has('copied') || !state.project.name) return;
  // 방금 다른 이름으로 저장했으면 이름부터 고칠 수 있게 한다
  history.replaceState(null, '', page('admin') + location.hash);
  $('#projectName').focus();
  $('#projectName').select();
  toast('새 프로젝트로 저장했습니다. 위에서 이름을 고치세요. 원래 프로젝트는 그대로 있습니다.');
});
