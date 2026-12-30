'use strict';
/*
 * 웹 방식에서 서버를 대신한다. 화면이 부르는 api/… 와 media/… 를 이 브라우저 안에서 처리하고,
 * 사진은 사용자가 고른 폴더에서 바로 읽는다. 어디로도 보내지 않는다.
 */
importScripts('core.js', 'web-store.js');
const { HttpError, MUSIC, IMAGE, safeRel, ownMusic, freeMusicName, createApi } = CORE;
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' };
const MUSIC_LIMIT = 300e6;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** 브라우저의 폴더 오류를 서버와 같은 뜻으로 바꾼다 */
function explain(e) {
  if (e.name === 'NotAllowedError') return new HttpError(403, '사진 폴더 연결이 필요합니다. 프로젝트를 다시 열어 주세요.');
  if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') return Object.assign(new Error('없음'), { code: 'ENOENT' });
  return e;
}
async function folderOf(parts) {
  let dir = await WebStore.get('roots', parts[0]);
  if (!dir) throw Object.assign(new Error('없음'), { code: 'ENOENT' });
  for (const name of parts.slice(1)) dir = await dir.getDirectoryHandle(name);
  return dir;
}
async function list(rel) {
  if (!rel) return (await WebStore.keys('roots')).map((name) => ({ name, dir: true }));
  try {
    const out = [];
    for await (const e of (await folderOf(rel.split('/'))).values()) out.push({ name: e.name, dir: e.kind === 'directory' });
    return out;
  } catch (e) { throw explain(e); }
}
async function photo(rel) {
  const parts = rel.split('/');
  const name = parts.pop();
  try { return await (await (await folderOf(parts)).getFileHandle(name)).getFile(); } catch (e) { throw explain(e); }
}
async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const out = [];
  for (let i = 0; i < bytes.length; i += 24576) out.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
  return out.join('');
}

const music = {
  names: async (kind) => (await WebStore.keys('music')).filter((k) => ownMusic(k)?.kind === kind).map((k) => ownMusic(k).name),
  has: async (ref) => !!ownMusic(ref) && (await WebStore.get('music', ref)) !== undefined,
  read: async (ref) => toBase64(await WebStore.get('music', ref)),
  save: async (kind, name, data) => {
    const ref = `@${kind}/${name}`;
    await WebStore.put('music', new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]), ref);
    return ref;
  },
  // 다른 탭에서 재생 중일 수 있다. 번호가 새로 붙으므로 바로 지워도 새 편집본과 섞이지 않는다
  drop: (ref) => WebStore.remove('music', ref),
};
const api = createApi({
  files: { list },
  projects: {
    all: async () => ({ projects: (await WebStore.all('projects')).sort((a, b) => b.updated - a.updated), problems: [] }),
    read: async (id) => (await WebStore.get('projects', id)) || null,
    write: (p) => WebStore.put('projects', p),
    remove: (id) => WebStore.remove('projects', id),
  },
  music,
  ownFoldersOnly: true,
});

const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function answer(req, path, query) {
  if (path.startsWith('/media/')) {
    let rel;
    try { rel = decodeURIComponent(path.slice(7)); } catch { throw new HttpError(400, '경로가 올바르지 않습니다.'); }
    const own = ownMusic(rel);
    if (!own && !IMAGE.test(rel) && !MUSIC.test(rel)) throw new HttpError(404, '파일을 찾을 수 없습니다.');
    const file = own ? await WebStore.get('music', rel) : await photo(safeRel(rel));
    if (!file) throw new HttpError(404, '파일을 찾을 수 없습니다.');
    return sendFile(req, file, TYPES[rel.split('.').pop().toLowerCase()]);
  }
  if (req.method === 'POST' && path === '/api/music') {
    const blob = await req.blob();
    if (!blob.size) throw new HttpError(400, '빈 파일입니다.');
    if (blob.size > MUSIC_LIMIT) throw new HttpError(413, '음악 파일이 너무 큽니다. 300MB까지 쓸 수 있습니다.');
    const kind = query.get('kind') === 'edit' ? 'edit' : 'music';
    const src = `@${kind}/${await freeMusicName(kind, query.get('name'), music.has)}`;
    await WebStore.put('music', blob, src);
    return json(200, { src });
  }
  const body = req.method === 'GET' ? undefined : await req.json().catch(() => { throw new HttpError(400, '파일이나 요청의 형식이 올바르지 않습니다.'); });
  const data = await api.handle(req.method, path, query, body ?? {});
  if (data === undefined) throw new HttpError(405, '지원하지 않는 요청입니다.');
  return json(200, data);
}
/** 소리 파일은 브라우저가 필요한 만큼씩 나누어 달라고 한다 */
function sendFile(req, file, type) {
  const headers = { 'content-type': type || 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return new Response(file, { headers: { ...headers, 'content-length': file.size } });
  const start = m[1] ? Number(m[1]) : Math.max(0, file.size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(file.size - 1, Number(m[2])) : file.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${file.size}` } });
  return new Response(file.slice(start, end + 1), { status: 206, headers: { ...headers, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${file.size}` } });
}

const BASE = new URL('./', self.location.href);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  const path = `/${url.pathname.slice(BASE.pathname.length)}`;
  if (!path.startsWith('/api/') && !path.startsWith('/media/')) return;
  e.respondWith(answer(e.request, path, url.searchParams).catch((err) => {
    if (err.code === 'ENOENT') return json(404, { error: '파일을 찾을 수 없습니다.' });
    if (err.name === 'QuotaExceededError') return json(507, { error: '브라우저의 저장 공간이 부족합니다.' });
    if (!err.status) console.error(err);
    return json(err.status || 500, { error: err.status ? err.message : '처리 중 문제가 생겼습니다. 페이지를 새로고침해 주세요.' });
  }));
});
