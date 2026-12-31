'use strict';
/*
 * 이 컴퓨터의 서버(server.js)와 웹 방식(sw.js)이 함께 쓰는 부분.
 * 파일을 읽고 저장하는 일만 바깥에서 받고, 순서·재생목록·프로젝트 규칙은 모두 여기에 있다.
 */
((root, make) => {
  const m = make();
  if (typeof module === 'object') module.exports = m; else root.CORE = m;
})(globalThis, () => {
/* ---------- 이름 규칙 ---------- */

const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }); // 가나다 → abc

/** 이름 맨 앞의 숫자. 없으면 null */
function leadingNumber(name) {
  const m = name.normalize('NFC').match(/^\s*[\[(]?(\d+)/);
  return m ? Number(m[1]) : null;
}

/** 넘버링이 있으면 숫자 순서로 먼저, 없으면 가나다·abc 순서로 뒤에 */
function compareNames(a, b) {
  const na = leadingNumber(a);
  const nb = leadingNumber(b);
  if (na !== null && nb !== null && na !== nb) return na - nb;
  if ((na === null) !== (nb === null)) return na === null ? 1 : -1;
  return collator.compare(a.normalize('NFC'), b.normalize('NFC')) || (a < b ? -1 : a > b ? 1 : 0);
}

const stripExt = (name) => name.replace(/\.[^.]+$/, '');

/** "00_봄소풍" → "봄소풍". "3.1운동"이나 "2027년"처럼 이름의 일부인 숫자는 남긴다 */
function cleanName(name) {
  const n = name.normalize('NFC').trim();
  return n.replace(/^[\[(]?\d{1,3}[\])]?(?:[._\-)]\s*|\s+)(?=\D)/, '').replace(/_/g, ' ').trim() || n;
}

/** 비교용 열쇠: 넘버링·띄어쓰기·대소문자를 무시 */
const keyOf = (name) => cleanName(name).toLowerCase().replace(/\s+/g, '');

/** IMG_1234, 20261225_101010, 1 처럼 제목으로 쓸 수 없는 파일명 */
const isMeaningless = (name) =>
  /^(img|image|dsc[nf]?|pxl|photo|kakaotalk|screenshot|사진|스크린샷)?[\s_\-.()\d]*$/i.test(name.normalize('NFC'));


/* ---------- 재생목록 ---------- */

const IMAGE = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const MUSIC = /\.(mp3|m4a|ogg|wav)$/i;
const hidden = (n) => n.startsWith('.') || n.startsWith('~');

/** 폴더 하나와 그 아래 전부를 읽는다. rel 은 사진 폴더 기준 경로('/' 구분), list(rel) 은 그 안의 [{ name, dir }] */
async function readFolder(list, rel) {
  const node = { rel, name: rel.split('/').pop(), images: [], dirs: [], music: [], sections: [], plain: '' };
  const dirs = [];
  for (const e of await list(rel)) {
    if (hidden(e.name)) continue;
    if (e.dir) dirs.push(e.name);
    else if (IMAGE.test(e.name)) node.images.push(e.name);
    else if (MUSIC.test(e.name)) node.music.push(`${rel}/${e.name}`);
  }
  node.music.sort(compareNames);
  node.dirs = await Promise.all(dirs.sort(compareNames).map((n) => readFolder(list, `${rel}/${n}`)));
  node.imageKeys = new Set(node.images.map((n) => keyOf(stripExt(n))));
  node.dirKeys = new Set();
  for (const d of node.dirs) {
    node.dirKeys.add(keyOf(d.name));
    d.imageKeys.forEach((k) => node.imageKeys.add(k));
    d.dirKeys.forEach((k) => node.dirKeys.add(k));
  }
  return node;
}

const stripImageExt = (n) => (IMAGE.test(n) ? stripExt(n) : n);

/** 넘버링은 사진·폴더를 섞어 숫자 순, 넘버링이 없으면 사진 다음에 폴더 */
function orderItems(node) {
  const folderKey = keyOf(node.name);
  const items = [
    ...node.images.map((name) => ({ name, cover: keyOf(stripExt(name)) === folderKey })),
    ...node.dirs.map((dir) => ({ name: dir.name, dir })),
  ];
  return items.sort((a, b) => {
    // 폴더와 이름이 같은 사진은 그 폴더의 대표 사진이므로 맨 앞
    if (!!a.cover !== !!b.cover) return a.cover ? -1 : 1;
    if (leadingNumber(a.name) === null && leadingNumber(b.name) === null && !a.dir !== !b.dir) return a.dir ? 1 : -1;
    return compareNames(a.dir ? a.name : stripExt(a.name), b.dir ? b.name : stripExt(b.name));
  });
}

/** 입력하지 않았을 때 쓰는 제목: 파일 이름, 이름이 IMG_1234 같으면 폴더 이름 */
function defaultTitle(src) {
  const parts = src.split('/');
  const own = cleanName(stripExt(parts.pop()));
  return isMeaningless(own) ? cleanName(parts.pop() || own) : own;
}

const looseKey = (rel) => rel.split('/').map((p) => keyOf(stripImageExt(p))).join('/');

/**
 * 경로로 저장된 것을 찾는다. 넘버링만 바꾼 경우(01_가 → 05_가)에도 입력한 문구가 따라오도록,
 * 주인을 잃은 저장 경로 가운데 이름이 같은 것이 하나뿐이면 그것으로 본다.
 * @returns {(saved: string) => string} 저장된 경로 → 지금 경로
 */
function relocator(savedPaths, currentPaths) {
  const now = new Set(currentPaths);
  const taken = new Set(savedPaths.filter((s) => now.has(s)));
  const group = (list) => {
    const m = new Map();
    for (const x of new Set(list)) m.set(looseKey(x), [...(m.get(looseKey(x)) || []), x]);
    return m;
  };
  const lost = group(savedPaths.filter((s) => !now.has(s)));
  const free = group(currentPaths.filter((c) => !taken.has(c)));
  return (saved) => {
    if (now.has(saved)) return saved;
    const key = looseKey(saved);
    return lost.get(key)?.length === 1 && free.get(key)?.length === 1 ? free.get(key)[0] : saved;
  };
}

/**
 * 등록 폴더의 슬라이드 목록 { path, title, slides, music }
 * store.texts: { 사진경로: { title, sub } }, store.pages: [{ id, folder, before, title, sub }]
 * before 는 사진 경로, 또는 폴더의 'start' / 'end'
 */
async function buildPlaylist(list, rel, store = {}) {
  const { texts = {}, pages = [] } = store;
  const root = await readFolder(list, rel);
  const images = [];
  const folders = [];
  const collect = (n) => {
    folders.push(n.rel);
    images.push(...n.images.map((i) => `${n.rel}/${i}`));
    n.dirs.forEach(collect);
  };
  collect(root);

  const toImage = relocator([...Object.keys(texts), ...pages.map((p) => p.before).filter((b) => b.includes('/'))], images);
  const textOf = new Map();
  for (const [src, t] of Object.entries(texts)) if (toImage(src) !== src || !textOf.has(src)) textOf.set(toImage(src), t);
  const toFolder = relocator(pages.map((p) => p.folder), folders);
  const known = new Set(images);
  const spot = new Map();
  for (const p of pages) {
    const image = toImage(p.before);
    // 기준이던 사진이 없어지면 그 폴더의 맨 앞으로
    const at = known.has(image) ? image : `${toFolder(p.folder)}|${p.before === 'end' ? 'end' : 'start'}`;
    spot.set(at, [...(spot.get(at) || []), p]);
  }

  const slides = [];
  const music = [];
  const visit = (node, chapter) => {
    const base = { folder: node.rel, chapter };
    const addPages = (at) => {
      for (const p of spot.get(at) || []) slides.push({ type: 'text', ...base, src: null, id: p.id, title: p.title, sub: p.sub });
    };
    // 사진과 이름이 (앞의 숫자까지) 같은 소리 파일은 그 사진의 설명 음성이다
    const stem = (name) => stripExt(name).normalize('NFC').toLowerCase();
    const voices = new Map(node.music.map((m) => [stem(m.split('/').pop()), m]));
    const voiceOf = (name) => voices.get(stem(name)) || null;
    const spoken = new Set(node.images.map(voiceOf));
    music.push(...node.music.filter((m) => !spoken.has(m)));
    addPages(`${node.rel}|start`);
    let dirNo = 0;
    for (const item of orderItems(node)) {
      if (item.dir) {
        visit(item.dir, node === root ? dirNo++ : chapter);
        continue;
      }
      const src = `${node.rel}/${item.name}`;
      const fallback = defaultTitle(src);
      const t = textOf.get(src) || {};
      const title = t.title ?? fallback;
      addPages(src);
      slides.push({ type: 'image', ...base, src, voice: voiceOf(item.name), title, sub: t.sub || '', defaultTitle: fallback });
    }
    addPages(`${node.rel}|end`);
  };
  visit(root, 0);
  return { path: rel, title: cleanName(root.name), slides, music };
}

/** 관리자용 폴더 목록 (깊이 포함, 사진 수는 하위 전체). tops 를 주면 그 폴더만 */
async function listFolders(list, tops = null) {
  const out = [];
  const walk = async (rel, depth, only) => {
    const entries = (await list(rel)).filter((e) => !hidden(e.name));
    const row = { path: rel, name: rel.split('/').pop(), depth, images: entries.filter((e) => !e.dir && IMAGE.test(e.name)).length };
    if (rel) out.push(row);
    for (const d of entries.filter((e) => e.dir && (!only || only.includes(e.name))).map((e) => e.name).sort(compareNames)) {
      row.images += (await walk(rel ? `${rel}/${d}` : d, depth + 1)).images;
    }
    return row;
  };
  await walk('', -1, tops);
  return out;
}

/* ---------- 설정 ---------- */

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const CHOICES = {
  style: ['auto', 'mix-cute', 'mix-sleek', 'mix-photo', 'mix-sunrise', 'mix-season', 'springday', 'summerday', 'fallday', 'winterday', 'award',
    'retropop', 'retropop2', 'journal', 'film', 'oldphoto',
    'flora', 'aurora', 'modernglass', 'flowerglass', 'flora2', 'trip', 'cinema1', 'cinema2', 'party', 'vibrant', 'office', 'neon', 'neon2',
    'suncamp', 'sunstudy', 'sunmusic', 'sundraw', 'sunspace', 'manuscript', 'manuscriptdark', 'photobook', 'photobook2', 'postcard'],
  transition: ['auto', 'fade', 'push', 'wipe', 'iris', 'zoom', 'turn', 'whip', 'dolly', 'gallery', 'ink', 'cascade', 'spring', 'match', 'glide'],
  motion: ['auto', 'calm', 'cinematic', 'lively', 'trendy', 'none'],
  camera: ['auto', 'kenburns', 'parallax', 'drift', 'dolly', 'none'],
  entrance: ['auto', 'stagger', 'cascade', 'pop', 'drop', 'fly', 'glide', 'grow', 'fade', 'none'],
  easing: ['auto', 'linear', 'easeIn', 'easeOut', 'easeInOut', 'spring', 'ramp'],
};
const DEFAULTS = {
  style: 'auto', motion: 'auto', camera: 'auto', entrance: 'auto', easing: 'auto', transition: 'auto', beat: false, sfx: false, seconds: 6, textSeconds: 9, zoom: true, loop: true, music: 'auto', volume: 60,
};
/** 저장된 설정에 기본값을 채운다. 없어진 스타일이 남아 있으면 '모두 섞기'로 보여 준다 */
function fullSettings(saved) {
  const s = { ...DEFAULTS, ...saved };
  if (!CHOICES.style.includes(s.style)) s.style = DEFAULTS.style;
  return s;
}

/** 사진 폴더 밖으로 나가는 경로를 막는다 */
function safeRel(rel) {
  if (typeof rel !== 'string' || !rel || /[\0:]/.test(rel)) throw new HttpError(400, '폴더 경로가 올바르지 않습니다.');
  const parts = rel.split(/[\\/]+/).filter((p) => p && p !== '.');
  if (!parts.length || /^[\\/]/.test(rel) || parts.includes('..')) throw new HttpError(400, '사진 폴더 안의 경로만 쓸 수 있습니다.');
  return parts.join('/');
}

/**
 * 사진 폴더 밖에 따로 둔 음악.
 * @music/이름 은 가져온 곡, @edit/이름 은 편집을 마친 음악, @library/이름 은 _music 폴더의 곡
 */
const OWN_MUSIC = /^@(music|edit|library)\/([^\\/:*?"<>|\x00-\x1f]+)$/;
function ownMusic(rel) {
  const m = typeof rel === 'string' && MUSIC.test(rel) && OWN_MUSIC.exec(rel);
  return m ? { kind: m[1], name: m[2] } : null;
}
/** 겹치지 않는 음악 이름. 편집한 음악은 새 번호를 쓴다 */
async function freeMusicName(kind, given, has) {
  const name = (given || '').normalize('NFC');
  if (!MUSIC.test(name)) throw new HttpError(400, 'MP3, M4A, OGG, WAV 파일만 쓸 수 있습니다.');
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  if (kind === 'edit') return `${crypto.randomUUID()}${ext}`;
  const base = stripExt(name).replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || '음악';
  let out = `${base}${ext}`;
  for (let i = 2; await has(`@${kind}/${out}`); i++) out = `${base} (${i})${ext}`;
  return out;
}

function comparePaths(a, b) {
  const x = a.split('/'), y = b.split('/');
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const c = compareNames(x[i], y[i]);
    if (c) return c;
  }
  return x.length - y.length;
}

function cleanSettings(input) {
  const out = {};
  for (const k of Object.keys(CHOICES)) if (CHOICES[k].includes(input[k])) out[k] = input[k];
  if (out.camera) out.zoom = true; // 예전의 '천천히 확대' 끄기는 카메라 설정이 대신한다
  const num = (k, lo, hi) => {
    if (input[k] !== undefined && Number.isFinite(Number(input[k]))) out[k] = Math.min(hi, Math.max(lo, Number(input[k])));
  };
  num('seconds', 2, 120);
  num('textSeconds', 2, 120);
  num('volume', 0, 100);
  for (const k of ['zoom', 'loop', 'beat', 'sfx']) if (typeof input[k] === 'boolean') out[k] = input[k];
  if (Array.isArray(input.tracks)) {
    const n = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
    out.tracks = input.tracks.slice(0, 30).filter((t) => typeof t?.src === 'string' && MUSIC.test(t.src))
      .map((t) => ({ src: ownMusic(t.src) ? t.src : safeRel(t.src), start: n(t.start, 0, 36000, 0), end: n(t.end, 0, 36000, 0), volume: n(t.volume, 0, 150, 100) }));
    out.mix = Object.fromEntries(['fadeIn', 'fadeOut', 'cross'].map((k) => [k, n(input.mix?.[k], 0, 10, 0)]));
  }
  if (typeof input.mixFile === 'string' && ownMusic(input.mixFile)?.kind === 'edit') out.mixFile = input.mixFile;
  if (['auto', 'none', 'edit'].includes(input.music)) out.music = input.music;
  else if (typeof input.music === 'string' && MUSIC.test(input.music)) out.music = ownMusic(input.music) ? input.music : safeRel(input.music);
  return out;
}


const cleanText = (v, max) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : undefined);
const projectName = (v) => cleanText(v, 80)?.replace(/\s+/g, ' ') || '';

/* ---------- 프로젝트 ---------- */

/** 프로젝트 하나 = { id, name, created, updated, shows: 등록 폴더와 화면 옵션, texts: 사진별 문구, pages: 글자 페이지, imported } */
const newProject = (name) => ({ id: crypto.randomUUID(), name, created: Date.now(), updated: Date.now(), shows: [], texts: {}, pages: [], imported: [] });
/** 상위 폴더가 등록돼 있으면 하위 폴더는 이미 포함되므로 건너뛴다 */
const topShows = (shows) => shows.filter((s) => !shows.some((o) => s.path.startsWith(`${o.path}/`)));
/** 이 프로젝트가 쓰는 맨 위 사진 폴더들 */
const rootsOf = (project) => [...new Set(project.shows.map((s) => s.path.split('/')[0]))];
const summary = (p) => {
  const top = topShows(p.shows);
  return { id: p.id, name: p.name, updated: p.updated, folders: top.map((s) => s.path), style: top[0] ? fullSettings(top[0].settings).style : null };
};
const goodId = (id) => {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(400, '프로젝트를 먼저 고르세요. 프로젝트 목록에서 다시 열어 주세요.');
  return id;
};

/**
 * env 는 저장 방식:
 *   files.list(rel)      폴더 안의 [{ name, dir }]. 없으면 code 가 ENOENT 인 오류
 *   projects.all()       { projects, problems }   projects.read(id) 없으면 null   projects.write(p)   projects.remove(id)
 *   music.names(kind)    음악 이름들   music.has(ref)   music.read(ref) base64   music.save(kind, name, base64) → ref   music.drop(ref)
 *   importOnce(p, rel)   옛 설명.txt 옮기기 (서버에서만)
 *   ownFoldersOnly       프로젝트가 쓰는 사진 폴더만 목록에 보인다 (웹 방식)
 */
function createApi(env) {
  let queue = Promise.resolve();
  /** 저장은 한 번에 하나씩 */
  function inTurn(fn) {
    const run = queue.then(fn);
    queue = run.catch(() => {});
    return run;
  }
  async function readProject(id) {
    const p = await env.projects.read(goodId(id));
    if (!p) throw new HttpError(404, '프로젝트를 찾을 수 없습니다. 이미 삭제했을 수 있습니다.');
    return p;
  }
  async function writeProject(project) {
    project.shows.sort((a, b) => comparePaths(a.path, b.path));
    await env.projects.write(project);
  }
  const changeProject = (id, fn) => inTurn(async () => {
    const project = await readProject(id);
    const result = await fn(project);
    project.updated = Date.now();
    await writeProject(project);
    return result;
  });
  const library = async () => {
    const kind = env.ownFoldersOnly ? 'music' : 'library';
    return (await env.music.names(kind)).filter((n) => ownMusic(`@${kind}/${n}`)).sort(compareNames).map((n) => `@${kind}/${n}`);
  };
  /** 프로젝트에 폴더를 등록한다. 옮기지 못한 옛 문구를 돌려준다 */
  async function addShow(project, rel) {
    if (project.shows.some((s) => s.path === rel)) return [];
    await env.files.list(rel).catch((e) => { throw e.code === 'ENOENT' ? new HttpError(404, '폴더를 찾을 수 없습니다.') : e; });
    project.shows.push({ path: rel, settings: {} });
    return env.importOnce ? env.importOnce(project, rel) : [];
  }
  async function playlistFor(show, project) {
    const settings = fullSettings(show.settings);
    try {
      const list = await buildPlaylist(env.files.list, show.path, project);
      const auto = list.music[0] || null;
      let music = settings.music === 'auto' ? auto : settings.music === 'none' ? null : settings.music;
      const warnings = [];
      if (settings.music === 'edit') {
        music = settings.mixFile && await env.music.has(settings.mixFile) ? settings.mixFile : auto;
        if (music !== settings.mixFile) warnings.push('편집한 배경음악 파일이 없습니다. [배경음악 편집]을 열어 다시 저장하세요.');
      } else if (ownMusic(music) && !await env.music.has(music)) {
        warnings.push(`배경음악 파일이 없습니다: ${ownMusic(music).name}`);
        music = auto;
      }
      return { ...list, settings, playMusic: music, warnings };
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      return { path: show.path, title: show.path.split('/').pop(), slides: [], music: [], settings, playMusic: null,
        warnings: ['폴더를 찾을 수 없습니다. 이름이 바뀌었거나 옮겨졌다면 [목록에서 빼기]를 누르고 새 폴더를 등록하세요.'] };
    }
  }
  /** 어느 프로젝트에서도 쓰지 않는 편집본을 지운다. 저장 방식이 더 남길지 정할 수 있다 */
  async function sweepEdits(current) {
    const { projects, problems } = await env.projects.all();
    if (problems.length) return; // 읽지 못한 프로젝트가 쓰는 음악일 수 있다
    const used = new Set([current, ...projects].flatMap((c) => c.shows.map((s) => s.settings?.mixFile)));
    for (const name of await env.music.names('edit')) if (!used.has(`@edit/${name}`)) await env.music.drop(`@edit/${name}`);
  }

  /* 프로젝트를 파일 하나로: 음악까지 담고 사진은 담지 않는다 */
  const musicRefs = (project) => [...new Set(project.shows.flatMap(({ settings: s = {} }) => [s.music, s.mixFile, ...(s.tracks || []).map((t) => t.src)]).filter(ownMusic))];
  async function toFile(project) {
    const music = {};
    for (const ref of musicRefs(project)) if (await env.music.has(ref)) music[ref] = await env.music.read(ref);
    const { name, shows, texts, pages } = project;
    // id 가 같은 파일은 [저장하기]가 덮어쓴다. 불러온 프로젝트는 불러온 파일에 이어서 저장한다
    return { app: 'image-slider', version: 1, id: project.fileId || project.id, project: { name, shows, texts, pages }, music };
  }
  /**
   * 프로젝트 파일이 놓인 폴더 here 를 사진 폴더로 삼는다. 파일에 적힌 경로를 지금 경로로 바꾸는 함수를 돌려준다.
   * 폴더 이름이 바뀌었거나 다른 곳으로 옮겨졌어도 문구와 설정이 따라간다
   */
  async function relocate(shows, here) {
    const last = (rel) => rel.split('/').pop();
    const tops = topShows(shows.map((s) => ({ path: safeRel(s.path) }))).map((s) => s.path);
    if (!here || !tops.length) return (rel) => rel;
    here = safeRel(here);
    // 이미 제자리에 있다 (하위 폴더에 넣어 둔 것도)
    if (tops.some((t) => here === t || here.startsWith(`${t}/`))) return (rel) => rel;
    const inside = new Set((await env.files.list(here).catch(() => [])).filter((e) => e.dir).map((e) => e.name.normalize('NFC')));
    const moves = new Map();
    const same = tops.find((t) => last(t) === last(here));
    if (same) moves.set(same, here);
    else for (const t of tops) if (inside.has(last(t).normalize('NFC'))) moves.set(t, `${here}/${last(t)}`); // 사진 폴더들을 담은 폴더에 있다
    if (!moves.size) moves.set(tops[0], here);
    return (rel) => {
      for (const [from, to] of moves) if (rel === from || rel?.startsWith?.(`${from}/`)) return to + rel.slice(from.length);
      return rel;
    };
  }
  async function fromFile(file) {
    const from = file?.project;
    if (file?.app !== 'image-slider' || !Array.isArray(from?.shows)) throw new HttpError(400, '이미지 슬라이더의 프로젝트 파일이 아닙니다.');
    const moved = new Map();
    for (const [ref, data] of Object.entries(file.music || {})) {
      const own = ownMusic(ref);
      if (!own || typeof data !== 'string') continue;
      if (await env.music.has(ref) && await env.music.read(ref) === data) continue;
      const kind = own.kind === 'edit' ? 'edit' : 'music';
      moved.set(ref, await env.music.save(kind, await freeMusicName(kind, own.name, env.music.has), data));
    }
    const place = await relocate(from.shows.slice(0, 500), file.here);
    const at = (ref) => moved.get(ref) || place(ref);
    const made = newProject(projectName(from.name) || '불러온 프로젝트');
    if (/^[0-9a-f-]{36}$/.test(file.id)) made.fileId = file.id;
    made.shows = from.shows.slice(0, 500).map(({ path, settings: s = {} }) => ({
      path: place(safeRel(path)),
      settings: cleanSettings({ ...s, music: at(s.music), mixFile: at(s.mixFile), ...(Array.isArray(s.tracks) && { tracks: s.tracks.map((t) => ({ ...t, src: at(t?.src) })) }) }),
    }));
    for (const [src, t] of Object.entries(from.texts || {})) {
      const title = cleanText(t?.title, 300);
      made.texts[place(safeRel(src))] = { ...(title !== undefined && { title }), sub: cleanText(t?.sub, 3000) ?? '' };
    }
    made.pages = (Array.isArray(from.pages) ? from.pages : []).map((x) => ({
      id: crypto.randomUUID(), folder: place(safeRel(x.folder)), before: ['start', 'end'].includes(x.before) ? x.before : place(safeRel(x.before)),
      title: cleanText(x.title, 300) ?? '', sub: cleanText(x.sub, 3000) ?? '' }));
    made.imported = made.shows.map((s) => s.path);
    await writeProject(made);
    return made;
  }

  /** 주소에 맞는 일을 하고 결과를 돌려준다. 맡지 않는 주소면 undefined */
  async function handle(method, path, query, body = {}) {
    const route = `${method} ${path}`;
    const id = query.get('project');
    switch (route) {
      case 'GET /api/projects': {
        const { projects, problems } = await env.projects.all();
        return { projects: projects.map(summary), problems };
      }
      case 'GET /api/folders':
        return { folders: await listFolders(env.files.list).catch((e) => { if (e.code === 'ENOENT') return []; throw e; }) };
      case 'POST /api/projects':
        return inTurn(async () => {
          const made = newProject(projectName(body.name));
          if (body.copyOf !== undefined) {
            const from = await readProject(body.copyOf);
            Object.assign(made, structuredClone(from), { id: made.id, created: made.created, updated: made.updated, name: made.name || `${from.name} 복사본` });
            delete made.fileId;
          } else {
            const picked = Array.isArray(body.folders) ? body.folders.slice(0, 500).map(safeRel) : [];
            for (const rel of picked) await addShow(made, rel);
            made.name ||= picked.length ? cleanName(picked[0].split('/').pop()) : '새 프로젝트';
          }
          await writeProject(made);
          return summary(made);
        });
      case 'PATCH /api/projects': {
        const name = projectName(body.name);
        if (!name) throw new HttpError(400, '프로젝트 이름을 입력하세요.');
        return changeProject(body.id, (p) => { p.name = name; return summary(p); });
      }
      case 'DELETE /api/projects':
        return inTurn(async () => { await readProject(body.id); await env.projects.remove(body.id); return { id: body.id }; });
      case 'GET /api/projects/file': return toFile(await readProject(id));
      case 'POST /api/projects/file': return inTurn(async () => summary(await fromFile(body)));
      case 'GET /api/admin': {
        const p = await readProject(id);
        return {
          project: { id: p.id, name: p.name }, library: await library(),
          folders: await listFolders(env.files.list, env.ownFoldersOnly ? rootsOf(p) : null).catch((e) => { if (e.code === 'ENOENT') return []; throw e; }),
          shows: p.shows.map((s) => ({ path: s.path, settings: fullSettings(s.settings) })),
        };
      }
      case 'GET /api/playlist': {
        const p = await readProject(id);
        const want = query.get('show');
        const picked = want ? p.shows.filter((s) => s.path === want) : topShows(p.shows);
        if (want && !picked.length) throw new HttpError(404, '등록되지 않은 폴더입니다. 편집 화면에서 먼저 등록하세요.');
        const lists = await Promise.all(picked.map((s) => playlistFor(s, p)));
        return { title: want ? lists[0].title : p.name, shows: lists };
      }
      case 'POST /api/shows': case 'PATCH /api/shows': case 'DELETE /api/shows': {
        const rel = safeRel(body.path);
        return changeProject(id, async (p) => {
          if (method === 'POST') return { path: rel, warnings: await addShow(p, rel) };
          const i = p.shows.findIndex((s) => s.path === rel);
          if (i < 0) throw new HttpError(404, '등록되지 않은 폴더입니다.');
          if (method === 'DELETE') return p.shows.splice(i, 1)[0];
          Object.assign((p.shows[i].settings ??= {}), cleanSettings(body.settings || {}));
          if (body.settings?.mixFile) await sweepEdits(p);
          return p.shows[i];
        });
      }
      case 'GET /api/music': {
        const own = (await env.music.names('music')).filter((n) => MUSIC.test(n)).sort(compareNames).map((n) => `@music/${n}`);
        return { music: [...new Set([...await library(), ...own])] };
      }
      case 'PATCH /api/texts': {
        const src = safeRel(body.src);
        if (!IMAGE.test(src)) throw new HttpError(400, '사진 경로가 올바르지 않습니다.');
        return changeProject(id, (p) => {
          const title = cleanText(body.title, 300);
          const sub = cleanText(body.sub, 3000) ?? '';
          // title 이 null 이면 파일 이름을 제목으로 쓴다. 빈 글은 제목을 숨긴다는 뜻
          p.texts[src] = title === undefined ? { sub } : { title, sub };
          return p.texts[src];
        });
      }
      case 'POST /api/pages': case 'PATCH /api/pages': case 'DELETE /api/pages':
        return changeProject(id, (p) => {
          const find = (want) => {
            const i = p.pages.findIndex((x) => x.id === want);
            if (i < 0) throw new HttpError(404, '글자 페이지를 찾을 수 없습니다. 새로고침해 주세요.');
            return i;
          };
          if (method === 'DELETE') return p.pages.splice(find(body.id), 1)[0];
          if (method === 'PATCH') return Object.assign(p.pages[find(body.id)], { title: cleanText(body.title, 300) ?? '', sub: cleanText(body.sub, 3000) ?? '' });
          const page = { id: crypto.randomUUID(), folder: '', before: 'end', title: '', sub: '' };
          if (body.beforePage) {
            const i = find(body.beforePage);
            p.pages.splice(i, 0, Object.assign(page, { folder: p.pages[i].folder, before: p.pages[i].before }));
          } else {
            if (body.beforeImage) {
              page.before = safeRel(body.beforeImage);
              page.folder = page.before.split('/').slice(0, -1).join('/');
            } else page.folder = safeRel(body.folder);
            p.pages.push(page);
          }
          return page;
        });
    }
    return undefined;
  }
  return { handle, inTurn, writeProject };
}

return {
  compareNames, leadingNumber, cleanName, keyOf, stripExt, isMeaningless,
  IMAGE, MUSIC, hidden, readFolder, stripImageExt, orderItems, defaultTitle, buildPlaylist, listFolders,
  HttpError, safeRel, ownMusic, freeMusicName, newProject, topShows, rootsOf, createApi,
};
});
