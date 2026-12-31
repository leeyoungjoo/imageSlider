'use strict';
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pipeline } = require('node:stream');
const { pipeline: pipelineAsync } = require('node:stream/promises');
const { lister } = require('./lib/playlist');
const { importTexts } = require('./lib/importer');
const { IMAGE, MUSIC, HttpError, safeRel, ownMusic, freeMusicName, newProject, topShows, cleanName, createApi } = require('./public/core');
const { randomUUID } = require('node:crypto');

const SOURCE = path.resolve(process.env.SLIDER_SOURCE || path.join(__dirname, 'source'));
const CONFIG = path.resolve(process.env.SLIDER_CONFIG || path.join(__dirname, 'data', 'settings.json'));
const PUBLIC = path.join(__dirname, 'public');
// 화면과 HTML 내보내기에 쓰는 글꼴. 프로그램에 든 것이 먼저, 없으면 윈도우에 설치된 파일
const FONT_FILES = new Set(['GmarketSansTTFMedium.woff', 'GmarketSansTTFBold.woff', 'NanumMyeongjo-Regular.woff', 'NanumMyeongjo-ExtraBold.woff',
  'NanumSquareRoundEB.woff', 'GyeonggiBatangBold.woff', 'Gaegu-Bold.woff', 'Jalnan2TTF.ttf']);
const FONT_DIRS = [path.join(PUBLIC, 'fonts'), path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts'), path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')];
const MUSIC_DIR = path.join(path.dirname(CONFIG), 'music');
// 어느 프로젝트에서나 고를 수 있는 음악을 넣어 두는 폴더
const LIBRARY = path.resolve(process.env.SLIDER_MUSIC || path.join(__dirname, '_music'));
// 프로젝트마다 파일 하나
const PROJECTS = path.join(path.dirname(CONFIG), 'projects');
const PORT = Number(process.env.PORT) || 4321;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.gif': 'image/gif', '.bmp': 'image/bmp', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

/** 사진 폴더 밖에 따로 둔 음악 파일의 자리 */
function musicFile(ref) {
  const own = ownMusic(ref);
  if (!own) return null;
  return own.kind === 'library' ? path.join(LIBRARY, own.name) : path.join(MUSIC_DIR, own.kind, own.name);
}
const MUSIC_LIMIT = 300e6;

/* ---------- 프로젝트 저장 ---------- */

const projectFile = (id, dir = PROJECTS) => path.join(dir, `${id}.json`);
async function readProject(file) {
  let text;
  try { text = await fsp.readFile(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  try {
    const p = { shows: [], texts: {}, pages: [], ...JSON.parse(text) };
    if (!Array.isArray(p.shows) || !Array.isArray(p.pages)) throw new Error();
    return p;
  } catch { throw new HttpError(500, `프로젝트 파일을 읽을 수 없습니다: ${file}`); }
}
async function writeProject(project, dir = PROJECTS) {
  const file = projectFile(project.id, dir);
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(`${file}.tmp`, JSON.stringify(project, null, 2));
  await fsp.rename(`${file}.tmp`, file);
}
/** 모든 프로젝트. 최근에 고친 것이 앞. 깨진 파일은 problems 로 알린다 */
async function allProjects() {
  const names = (await fsp.readdir(PROJECTS).catch((e) => { if (e.code === 'ENOENT') return []; throw e; })).filter((n) => /^[0-9a-f-]{36}\.json$/.test(n));
  const problems = [];
  const all = await Promise.all(names.map((n) => readProject(path.join(PROJECTS, n)).catch(() => { problems.push(path.join(PROJECTS, n)); return null; })));
  return { projects: all.filter(Boolean).sort((a, b) => b.updated - a.updated), problems };
}

const api = createApi({
  files: { list: lister(SOURCE) },
  projects: { all: allProjects, read: (id) => readProject(projectFile(id)), write: (p) => writeProject(p), remove: (id) => fsp.rm(projectFile(id)) },
  music: {
    names: (kind) => fsp.readdir(kind === 'library' ? LIBRARY : path.join(MUSIC_DIR, kind)).catch(() => []),
    has: async (ref) => !!musicFile(ref) && fs.existsSync(musicFile(ref)),
    read: async (ref) => (await fsp.readFile(musicFile(ref))).toString('base64'),
    save: async (kind, name, data) => {
      await fsp.mkdir(path.join(MUSIC_DIR, kind), { recursive: true });
      await fsp.writeFile(path.join(MUSIC_DIR, kind, name), Buffer.from(data, 'base64'));
      return `@${kind}/${name}`;
    },
    // 재생 중일 수 있으므로 하루는 남긴다
    drop: async (ref) => {
      const stat = await fsp.stat(musicFile(ref)).catch(() => null);
      if (stat && Date.now() - stat.mtimeMs > 864e5) await fsp.rm(musicFile(ref), { force: true });
    },
  },
  importOnce,
});

/** 프로젝트가 생기기 전의 설정(settings.json)을 첫 프로젝트로 옮긴다. 원래 파일은 그대로 둔다 */
async function migrate() {
  if (fs.existsSync(PROJECTS)) return;
  const stage = `${PROJECTS}.new`;
  await fsp.rm(stage, { recursive: true, force: true });
  await fsp.mkdir(stage, { recursive: true });
  let old = null;
  try { old = JSON.parse(await fsp.readFile(CONFIG, 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') throw new HttpError(500, `설정 파일을 읽을 수 없습니다: ${CONFIG}`);
  }
  if (old?.shows?.length || old?.pages?.length || Object.keys(old?.texts || {}).length) {
    const top = topShows(old.shows || []);
    const time = Math.trunc((await fsp.stat(CONFIG)).mtimeMs);
    const project = { ...newProject(top.length === 1 ? cleanName(top[0].path.split('/').pop()) : '첫 프로젝트'), ...old, created: time, updated: time };
    for (const s of project.shows) await importOnce(project, s.path).catch((e) => { if (e.code !== 'ENOENT') throw e; });
    await writeProject(project, stage);
  }
  await fsp.rename(stage, PROJECTS);
}
let ready = null;
const prepare = () => (ready ??= api.inTurn(migrate).catch((e) => { ready = null; throw e; }));

/** 기존 설명.txt 문구를 처음 등록할 때 한 번만 옮긴다 */
async function importOnce(config, rel) {
  config.imported ??= [];
  if (config.imported.some((x) => x === rel || rel.startsWith(`${x}/`))) return [];
  // 하위 폴더를 먼저 등록해 옮긴 글자 페이지가 겹치지 않게 한다
  const before = config.pages.length;
  const done = [...config.imported];
  const warnings = await importTexts(SOURCE, rel, config);
  config.pages = config.pages.filter((p, i) => i < before || !done.some((x) => p.folder === x || p.folder.startsWith(`${x}/`)));
  config.imported.push(rel);
  return warnings;
}

async function readBody(req, limit = 1e5) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new HttpError(415, 'JSON 요청만 받습니다.');
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new HttpError(413, '요청이 너무 큽니다.');
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}; } catch { throw new HttpError(400, 'JSON 형식이 올바르지 않습니다.'); }
}

/** 불러온 프로젝트 파일이 source 안의 어느 폴더에 있는지 이름으로 찾는다. 없으면 null */
async function folderOf(name) {
  if (typeof name !== 'string' || !name) return null;
  const list = lister(SOURCE);
  const look = async (rel) => {
    const entries = await list(rel).catch(() => []);
    if (rel && entries.some((e) => !e.dir && e.name.normalize('NFC') === name.normalize('NFC'))) return rel;
    for (const e of entries) if (e.dir) { const found = await look(rel ? `${rel}/${e.name}` : e.name); if (found) return found; }
    return null;
  };
  return look('');
}

/** 만든 파일을 저장할 사진 폴더. source 안에 이미 있는 폴더만 된다 */
async function photoFolder(rel) {
  const dir = path.join(SOURCE, safeRel(rel));
  if (!(await fsp.stat(dir).catch(() => null))?.isDirectory()) throw new HttpError(404, '저장할 사진 폴더를 찾을 수 없습니다.');
  return dir;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function sendFile(req, res, file, cache) {
  let stat;
  try { stat = await fsp.stat(file); } catch { throw new HttpError(404, '파일을 찾을 수 없습니다.'); }
  if (!stat.isFile()) throw new HttpError(404, '파일을 찾을 수 없습니다.');
  const etag = `"${stat.size}-${Math.trunc(stat.mtimeMs)}"`;
  const headers = {
    'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'cache-control': cache, etag, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff',
  };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
  let start = 0, end = stat.size - 1, status = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
    else start = Math.max(0, stat.size - Number(m[2]));
    if (start > end) { res.writeHead(416, { 'content-range': `bytes */${stat.size}` }); return res.end(); }
    status = 206;
    headers['content-range'] = `bytes ${start}-${end}/${stat.size}`;
  }
  headers['content-length'] = stat.size ? end - start + 1 : 0;
  res.writeHead(status, headers);
  if (req.method === 'HEAD' || !stat.size) return res.end();
  pipeline(fs.createReadStream(file, { start, end }), res, () => {});
}

async function handle(req, res) {
  // 다른 웹사이트가 이 컴퓨터의 관리자를 조작하지 못하게 한다
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) throw new HttpError(403, '이 컴퓨터에서만 접속할 수 있습니다.');
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  const route = `${req.method} ${p}`;

  if (p.startsWith('/api/')) await prepare();
  if (p.startsWith('/api/') && !['/api/export', '/api/export/open'].includes(p) && route !== 'POST /api/music') {
    // 프로젝트 파일에는 음악이 담겨 있어 크다
    const body = req.method === 'GET' ? undefined : await readBody(req, p === '/api/projects/file' ? 500e6 : undefined);
    if (route === 'POST /api/projects/file') body.here = await folderOf(body.fileName);
    const data = await api.handle(req.method, p, url.searchParams, body);
    if (data === undefined) throw new HttpError(405, '지원하지 않는 요청입니다.');
    return sendJson(res, 200, route === 'GET /api/projects' ? { ...data, source: SOURCE } : data);
  }
  if (route === 'POST /api/music') {
    // 다른 사이트에서 몰래 보낼 수 없는 형식만 받는다
    if (req.headers['content-type'] !== 'application/octet-stream') throw new HttpError(415, '음악 파일만 저장합니다.');
    const kind = url.searchParams.get('kind') === 'edit' ? 'edit' : 'music';
    const name = await freeMusicName(kind, url.searchParams.get('name'), async (ref) => fs.existsSync(musicFile(ref)));
    const dir = path.join(MUSIC_DIR, kind);
    await fsp.mkdir(dir, { recursive: true });
    const temp = path.join(dir, `${randomUUID()}.part`);
    let size = 0;
    try {
      await pipelineAsync(req, async function* (chunks) {
        for await (const c of chunks) { if ((size += c.length) > MUSIC_LIMIT) throw new HttpError(413, '음악 파일이 너무 큽니다. 300MB까지 쓸 수 있습니다.'); yield c; }
      }, fs.createWriteStream(temp));
      if (!size) throw new HttpError(400, '빈 파일입니다.');
      await fsp.rename(temp, path.join(dir, name));
      return sendJson(res, 200, { src: `@${kind}/${name}` });
    } catch (e) {
      await fsp.rm(temp, { force: true });
      if (e.code === 'ENOSPC') throw new HttpError(507, '디스크 공간이 부족해 음악을 저장하지 못했습니다.');
      throw e;
    }
  }
  if (route === 'POST /api/export') {
    // 둘 다 다른 사이트에서 몰래 보낼 수 없는 형식이라 그대로 확인 수단이 된다
    const ext = { 'video/mp4': 'mp4', 'text/html': 'html', 'application/json': 'slider.json' }[req.headers['content-type']];
    if (!ext) throw new HttpError(415, 'MP4, HTML, 프로젝트 파일만 저장합니다.');
    const dir = await photoFolder(url.searchParams.get('folder'));
    const base = (url.searchParams.get('name') || '').normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || '슬라이드';
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
    // [저장하기]는 같은 프로젝트의 파일을 덮어쓴다. 이름이 같아도 다른 프로젝트의 파일이면 (2), (3)을 붙인다
    const id = ext === 'slider.json' && url.searchParams.get('id');
    const mine = async (name) => {
      const old = await fsp.readFile(path.join(dir, name), 'utf8').catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
      if (old === null) return true;
      try { return JSON.parse(old).id === id; } catch { return false; }
    };
    let file = id ? `${base}.${ext}` : `${base}_${stamp}.${ext}`;
    for (let i = 2; id && !await mine(file); i++) file = `${base} (${i}).${ext}`;
    const temp = path.join(dir, `${file}.${randomUUID()}.part`);
    try {
      await pipelineAsync(req, fs.createWriteStream(temp));
      await fsp.rename(temp, path.join(dir, file));
    } catch (e) {
      await fsp.rm(temp, { force: true });
      if (e.code === 'ENOSPC') throw new HttpError(507, '디스크 공간이 부족해 파일을 저장하지 못했습니다.');
      throw e;
    }
    return sendJson(res, 200, { file });
  }
  if (route === 'POST /api/export/open') {
    const dir = await photoFolder((await readBody(req)).folder);
    if (process.platform === 'win32') spawn('explorer.exe', [dir], { stdio: 'ignore', detached: true }).unref();
    return sendJson(res, 200, { ok: true });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, '지원하지 않는 요청입니다.');
  if (p.startsWith('/media/')) {
    let rel;
    let own = null;
    try { own = musicFile(decodeURIComponent(p.slice(7))); } catch {}
    if (own) return sendFile(req, res, own, 'no-cache');
    try { rel = safeRel(decodeURIComponent(p.slice(7))); } catch { throw new HttpError(400, '경로가 올바르지 않습니다.'); }
    if (!IMAGE.test(rel) && !MUSIC.test(rel)) throw new HttpError(404, '파일을 찾을 수 없습니다.');
    return sendFile(req, res, path.join(SOURCE, rel), 'no-cache');
  }
  if (p.startsWith('/fonts/')) {
    let name;
    try { name = decodeURIComponent(p.slice(7)); } catch { name = ''; }
    if (!FONT_FILES.has(name)) throw new HttpError(404, '글꼴을 찾을 수 없습니다.');
    const found = FONT_DIRS.map((d) => path.join(d, name)).find((f) => fs.existsSync(f));
    if (!found) throw new HttpError(404, '글꼴이 설치되어 있지 않습니다.');
    return sendFile(req, res, found, 'no-cache');
  }
  if (p.startsWith('/exports/')) {
    let name = '';
    try { name = safeRel(decodeURIComponent(p.slice(9))); } catch {}
    if (!/\.html$/i.test(name)) throw new HttpError(404, '파일을 찾을 수 없습니다.');
    // 내보낸 HTML 은 관리자에 손댈 수 없도록 격리해서 연다
    res.setHeader('content-security-policy', 'sandbox allow-scripts');
    return sendFile(req, res, path.join(SOURCE, name), 'no-cache');
  }
  // 웹에 올린 것이 아니라 이 컴퓨터의 서버임을 화면에 알린다
  if (p === '/mode.js') { res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-store' }); return res.end('const WEB = false;\n'); }
  const pages = { '/': 'index.html', '/admin': 'admin.html', '/play': 'play.html', '/export': 'export.html', '/styles': 'styles.html' };
  const name = pages[p] || (/^\/[\w-]+\.(css|js|svg|html)$/.test(p) ? p.slice(1) : null);
  if (!name) throw new HttpError(404, '페이지를 찾을 수 없습니다.');
  return sendFile(req, res, path.join(PUBLIC, name), 'no-cache');
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    if (!e.status) console.error(e);
    if (res.headersSent) return res.destroy();
    sendJson(res, e.status || 500, { error: e.status ? e.message : '처리 중 문제가 생겼습니다. 서버 창의 기록을 확인하세요.' });
  });
});

function openBrowser(port) {
  if (process.argv.includes('--open') && process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', `http://localhost:${port}/`], { stdio: 'ignore', detached: true }).unref();
  }
}

if (require.main === module) {
  let port = PORT;
  server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE' || port >= PORT + 10) throw e;
    // 이미 켜져 있으면 그 화면을 열고, 다른 프로그램이 쓰는 번호면 다음 번호로
    const ours = await fetch(`http://127.0.0.1:${port}/api/projects`).then((r) => r.json()).then((d) => d.source === SOURCE).catch(() => false);
    if (ours) {
      console.log(`이미 실행 중입니다: http://localhost:${port}/`);
      return openBrowser(port);
    }
    server.listen(++port, '127.0.0.1');
  });
  server.on('listening', () => {
    console.log(`\n  이미지 슬라이더가 켜졌습니다.\n\n  프로젝트 목록   http://localhost:${port}/\n\n  끝내려면 이 창을 닫으세요.\n`);
    openBrowser(port);
  });
  prepare().catch((e) => console.error(e.message)).finally(() => server.listen(port, '127.0.0.1'));
}

module.exports = { server };
