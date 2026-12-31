'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { compareNames, cleanName } = require('../lib/order');
const { parseDescription, splitBody, decodeText } = require('../lib/describe');
const { buildPlaylist } = require('../lib/playlist');
const { readTextSlides, importTexts } = require('../lib/importer');

function tree(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slider-'));
  for (const [name, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), body);
  }
  return dir;
}
const names = (list) => list.slides.map((s) => s.title);

test('넘버링이 먼저, 그다음 가나다, abc', () => {
  assert.deepEqual(['b', '나', '10_a', '2_z', 'a', '가', '가10', '가2'].sort(compareNames),
    ['2_z', '10_a', '가', '가2', '가10', '나', 'a', 'b']);
});

test('표시할 이름에서 넘버링만 뗀다', () => {
  assert.equal(cleanName('00_봄소풍'), '봄소풍');
  assert.equal(cleanName('3. 바다'), '바다');
  assert.equal(cleanName('3.1운동'), '3.1운동');
  assert.equal(cleanName('2027년'), '2027년');
});

test('[이름] ~ // 구간', () => {
  const r = parseDescription('[a]\r\n첫 줄\r\n둘째 줄//\r\n무시 아님\r\n[b.jpg] 한 줄 // [c] http://x.kr 참고\n//');
  assert.deepEqual(r.sections, [
    { name: 'a', body: '첫 줄\n둘째 줄' }, { name: 'b.jpg', body: '한 줄' }, { name: 'c', body: 'http://x.kr 참고' }]);
  assert.equal(r.plain, '무시 아님');
});

test('// 가 없으면 다음 [이름]에서 끝난다', () => {
  assert.deepEqual(parseDescription('[a] \n가\n\n[b]\n나\n').sections, [{ name: 'a', body: '가' }, { name: 'b', body: '나' }]);
});

test('제목과 서브텍스트 나누기', () => {
  assert.deepEqual(splitBody('한 줄'), { title: '', sub: '한 줄' });
  assert.deepEqual(splitBody('제목 줄\n\n내용 1\n내용 2'), { title: '제목 줄', sub: '내용 1\n내용 2' });
  assert.deepEqual(splitBody('내용: 나\n제목: 가'), { title: '가', sub: '나' });
});

test('옛 메모장(CP949) 파일도 읽는다', () => {
  assert.equal(decodeText(Buffer.from([0xb0, 0xa1, 0xb3, 0xaa])), '가나');
  assert.equal(decodeText(Buffer.from('\uFEFF가', 'utf16le')), '가');
});

test('순서, 대표 사진, 가까운 설명 우선, 상위 설명 참고', async () => {
  const dir = tree({
    'S/설명.txt': '[갑]\n먼 설명\n//\n[을]\n을 설명//',
    'S/02_둘/을.jpg': '', 'S/01_하나/하나.jpg': '', 'S/01_하나/가지/00_가지.jpg': '', 'S/01_하나/가지/갑.jpg': '',
    'S/01_하나/설명.txt': '[갑]\n가까운 설명//\n[가지] 구호//',
  });
  const r = await readTextSlides(dir, 'S');
  assert.deepEqual(names(r), ['하나', '가지', '갑', '을']);
  assert.deepEqual(r.slides.map((s) => s.sub), ['', '구호', '가까운 설명', '을 설명']);
  assert.deepEqual(r.slides.map((s) => s.chapter), [0, 0, 0, 1]);
  assert.deepEqual(r.warnings, []);
  assert.equal((await readTextSlides(dir, 'S/02_둘')).slides[0].sub, '을 설명');
});

test('사진 없이 설명.txt만 있으면 글자 페이지', async () => {
  const dir = tree({ 'S/01_인사/설명.txt': '환영합니다\n함께해요', 'S/02_둘/설명.txt': '[하나]\n가//\n[둘째]\n나//', 'S/03_셋/a.jpg': '' });
  const r = await readTextSlides(dir, 'S');
  assert.deepEqual(r.slides.map((s) => [s.type, s.title, s.sub]),
    [['text', '환영합니다', '함께해요'], ['text', '하나', '가'], ['text', '둘째', '나'], ['image', 'a', '']]);
});

test('이름 표시 없는 설명은 첫 사진에, 짝 없는 구간은 알림', async () => {
  const dir = tree({ 'S/IMG_1.jpg': '', 'S/IMG_2.jpg': '', 'S/설명.txt': '우리 모임\n즐거운 하루//\n[없는사진]\n글//' });
  const r = await readTextSlides(dir, 'S');
  assert.deepEqual(r.slides.map((s) => [s.title, s.sub]), [['우리 모임', '즐거운 하루'], ['S', '']]);
  assert.equal(r.warnings.length, 1);
});

test('txt 문구를 옮긴 뒤에는 txt 없이 입력값으로만 만든다', async () => {
  const dir = tree({ 'S/설명.txt': '여는 글\n인사', 'S/01_가/가.jpg': '', 'S/01_가/IMG_1.jpg': '', 'S/01_가/설명.txt': '[가] 구호//' });
  const store = { texts: {}, pages: [] };
  assert.deepEqual(await importTexts(dir, 'S', store), []);
  fs.rmSync(path.join(dir, 'S/설명.txt'));
  fs.writeFileSync(path.join(dir, 'S/01_가/설명.txt'), '[가] 바뀐 글//');
  const r = await buildPlaylist(dir, 'S', store);
  assert.deepEqual(r.slides.map((s) => [s.type, s.title, s.sub]), [['text', '여는 글', '인사'], ['image', '가', '구호'], ['image', '가', '']]);
});

test('입력한 제목, 빈 제목, 글자 페이지 위치', async () => {
  const dir = tree({ 'S/1.a.jpg': '', 'S/2.b.jpg': '', 'S/9_하위/c.jpg': '' });
  const r = await buildPlaylist(dir, 'S', {
    texts: { 'S/1.a.jpg': { title: '새 제목', sub: '글' }, 'S/2.b.jpg': { title: '', sub: '' } },
    pages: [
      { id: 'e', folder: 'S', before: 'end', title: '끝', sub: '' }, { id: 'm', folder: 'S', before: 'S/2.b.jpg', title: '중간', sub: '' },
      { id: 's', folder: 'S', before: 'start', title: '처음', sub: '' }, { id: 'x', folder: 'S/9_하위', before: 'S/9_하위/없어짐.jpg', title: '남은 글', sub: '' }],
  });
  assert.deepEqual(names(r), ['처음', '새 제목', '중간', '', '남은 글', 'c', '끝']);
});

test('넘버링을 바꿔도 입력한 문구가 따라온다', async () => {
  const dir = tree({ 'S/05_폴더/07_가.jpg': '', 'S/05_폴더/01_나.jpg': '' });
  const store = {
    texts: { 'S/01_폴더/01_가.jpg': { sub: '가 글' }, 'S/01_폴더/02_나.jpg': { sub: '나 글' } },
    pages: [{ id: 'p', folder: 'S/01_폴더', before: 'S/01_폴더/01_가.jpg', title: '쪽', sub: '' }],
  };
  const r = await buildPlaylist(dir, 'S', store);
  assert.deepEqual(r.slides.map((s) => [s.title, s.sub]), [['나', '나 글'], ['쪽', ''], ['가', '가 글']]);
});

test('사진과 이름이 같은 소리는 설명 음성, 나머지는 배경음악', async () => {
  const dir = tree({ 'S/01_바다.jpg': '', 'S/01_바다.mp3': '', 'S/02_바다.jpg': '', 'S/배경음악.mp3': '' });
  const list = await buildPlaylist(dir, 'S');
  assert.deepEqual(list.slides.map((s) => s.voice), ['S/01_바다.mp3', null]);
  assert.deepEqual(list.music, ['S/배경음악.mp3']);
});

/* 모션 엔진은 브라우저용 파일이라 따로 불러와 계산만 확인한다 */
const vm = require('node:vm');
const engine = vm.createContext({ W: 1920, H: 1080, console });
vm.runInContext(['motion.js', 'sound.js'].map((f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8')).join('\n')
  + ';this.api = { EASES, TRANSITIONS, PACKS, DEPTH, LENGTH, recipeFor, poseOf, photoCamera, transitionAt, settledAt, beatsOf, snapHold, pulseAt, duckStep }', engine);
const m = engine.api;

test('이징은 0에서 시작해 1에서 끝난다', () => {
  for (const [name, f] of Object.entries(m.EASES)) assert.deepEqual([f(0), f(1)].map((v) => Math.abs(Math.round(v * 1e6) / 1e6)), [0, 1], name);
});

test('등장은 정해진 시간 안에 모두 제자리에 온다', () => {
  const kinds = [...Object.keys(m.DEPTH)];
  for (const entrance of Object.keys(m.LENGTH)) for (const easing of Object.keys(m.EASES)) for (const kind of kinds) {
    const layer = { kind, i: 59, n: 60, from: 0, total: 60, x: 100, y: 100, w: 50, h: 50, cx: 125, cy: 125, el: { classList: { contains: () => false } } };
    const item = { order: 0, camera: 'none', entrance, easing, enter: 900, hold: 5000 };
    const p = m.poseOf({ ...layer, i: kind === 'pin' ? 3 : 59 }, item, m.settledAt(item));
    for (const [k, want] of [['x', 0], ['y', 0], ['sx', 1], ['sy', 1], ['o', 1]]) assert.ok(Math.abs(p[k] - want) < 0.01, `${entrance} ${easing} ${kind} ${k}=${p[k]}`);
  }
});

test('글자는 움직이지 않고 박자에는 모티브만 반응한다', () => {
  const make = (kind, cls = []) => ({ kind, i: 1, n: 5, from: 0, total: 5, x: 100, y: 100, w: 200, h: 200, cx: 200, cy: 200, el: { classList: { contains: (c) => cls.includes(c) } } });
  for (const camera of ['kenburns', 'parallax', 'drift', 'dolly']) for (const entrance of Object.keys(m.LENGTH)) {
    const item = { order: 1, camera, entrance, easing: 'spring', enter: 900, hold: 5000 };
    for (let ms = 0; ms < 6000; ms += 170) {
      for (const kind of ['title', 'sub', 'mark', 'rule', 'pen']) {
        const p = m.poseOf(make(kind), item, ms, { pulse: 1 });
        assert.deepEqual([p.x, p.y, p.r, p.sx, p.sy].map(Math.abs), [0, 0, 0, 1, 1], `${camera} ${entrance} ${kind}`);
      }
      for (const l of [make('frame'), make('float', ['mini']), make('float', ['card-back'])]) assert.deepEqual(m.poseOf(l, item, ms, { pulse: 1 }), m.poseOf(l, item, ms, { pulse: 0 }));
    }
    for (const l of [make('float'), make('deco'), make('bg'), make('block', ['hang'])]) assert.notDeepEqual(m.poseOf(l, item, 4000, { pulse: 1 }), m.poseOf(l, item, 4000, { pulse: 0 }));
  }
});

test('전환이 끝나면 들어오는 화면이 제자리에 온다', () => {
  for (const transition of Object.keys(m.TRANSITIONS)) for (const easing of Object.keys(m.EASES)) {
    const frame = { x: 0, y: 0, w: 100, h: 100, cx: 50, cy: 50 };
    const { b } = m.transitionAt({ frame }, { frame, transition, easing, pickedEasing: easing }, 1);
    for (const [k, want] of [['x', 0], ['y', 0], ['s', 1], ['ry', 0], ['o', 1]]) assert.ok(b[k] === undefined || Math.abs(b[k] - want) < 0.001, `${transition} ${easing} ${k}=${b[k]}`);
  }
});

test('사진은 틀에 빈 곳이 생기지 않고 7% 넘게 확대되지 않는다', () => {
  for (const camera of ['kenburns', 'parallax', 'drift', 'dolly', 'none']) for (let order = 0; order < 4; order++) for (let u = 0; u <= 1; u += 0.05) {
    const c = m.photoCamera({ camera, order, easing: 'ramp' }, u);
    assert.ok(c.s <= 1.07 && Math.abs(c.x) <= (c.s - 1) / 2 + 1e-9 && Math.abs(c.y) <= (c.s - 1) / 2 + 1e-9, `${camera} ${u}`);
  }
});

test('박자를 찾고 넘어가는 때를 맞춘다', () => {
  const rate = 11025, wave = new Float32Array(rate * 30);
  for (let t = 0.3; t < 30; t += 0.5) for (let i = 0; i < 900 && Math.round(t * rate) + i < wave.length; i++) wave[Math.round(t * rate) + i] += Math.sin(i * 0.06) * Math.exp(-i / 200);
  const beats = m.beatsOf(wave, rate);
  assert.ok(beats.length > 50);
  assert.ok(beats.slice(2).every((b) => Math.abs((b - 0.3) / 0.5 - Math.round((b - 0.3) / 0.5)) < 0.06));
  const hold = m.snapHold([4.2, 5], 30, 0, 1000, 3000);
  assert.equal(Math.round(hold), 3200);
  assert.equal(m.snapHold([9], 30, 0, 1000, 3000), 3000);
  assert.equal(m.beatsOf(new Float32Array(rate * 10), rate).length, 0);
});

test('스타일마다 배색이 다르고 글자가 또렷하다', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
  const { STYLES, STYLE_COLORS, PALETTES, colorsOf, contrast } = require('node:vm').runInNewContext(
    `${read('palettes.js')}\n${read('style-names.js').replace(/^export /gm, '')}\n;({ STYLES, STYLE_COLORS, PALETTES, colorsOf, contrast })`, {});
  const names = Object.entries(STYLES).filter(([g]) => g !== '섞어 쓰기').flatMap(([, s]) => Object.keys(s)).filter((s) => s !== 'vibrant' && s !== 'party' && s !== 'flora' && s !== 'aurora' && s !== 'modernglass' && s !== 'flowerglass' && s !== 'flora2' && !s.startsWith('retropop') && s !== 'office' && !s.startsWith('neon') && !s.startsWith('photobook') && s !== 'postcard' && s !== 'film' && s !== 'award' && s !== 'trip' && s !== 'cinema1' && s !== 'cinema2' && !s.endsWith('day') && s !== 'journal' && !s.startsWith('manuscript') && !s.startsWith('sun')); // 이것들은 정해진 색을 따로 쓴다
  assert.deepEqual(names.filter((s) => !STYLE_COLORS[s]), []);
  assert.equal(new Set(names.map((s) => STYLE_COLORS[s][0])).size, names.length);
  for (const s of names) {
    assert.equal(new Set(STYLE_COLORS[s]).size, 4, s);
    STYLE_COLORS[s].forEach((p, i) => {
      assert.ok(PALETTES[p], p);
      const c = colorsOf(s, i);
      for (const g of [c.deep, c.pop, c.pop2, c.tint]) assert.ok(contrast(c.ink, g) >= 6, `${s} ${p}`);
      assert.ok(contrast(c.strong, c.tint) >= 4.5, `${s} ${p}`);
    });
  }
});

test('프로젝트: 옛 설정 옮기기, 따로 저장, 복제, 삭제', async () => {
  const dir = tree({ 'source/1_가/a.jpg': '', 'source/1_가/나/b.jpg': '', 'source/다/c.jpg': '', '_music/노래.mp3': 'x', '_music/메모.txt': '' });
  const old = JSON.stringify({ shows: [{ path: '1_가', settings: { style: 'neon', seconds: 3.5 } }, { path: '1_가/나', settings: {} }], texts: { '1_가/a.jpg': { sub: '첫 글' } }, pages: [], imported: ['1_가'] });
  fs.mkdirSync(path.join(dir, 'data'));
  fs.writeFileSync(path.join(dir, 'data/settings.json'), old);
  Object.assign(process.env, { SLIDER_SOURCE: path.join(dir, 'source'), SLIDER_CONFIG: path.join(dir, 'data/settings.json'), SLIDER_MUSIC: path.join(dir, '_music') });
  const { server } = require('../server');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const call = async (method, url, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: body && { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: res.status, ...await res.json() };
  };
  try {
    const { projects: [first, ...none] } = await call('GET', '/api/projects');
    assert.deepEqual([first.name, first.folders, first.style, none.length], ['가', ['1_가'], 'neon', 0]);
    assert.equal(fs.readFileSync(path.join(dir, 'data/settings.json'), 'utf8'), old);
    const copy = await call('POST', '/api/projects', { copyOf: first.id });
    assert.equal(copy.name, '가 복사본');
    await call('PATCH', `/api/texts?project=${copy.id}`, { src: '1_가/a.jpg', title: '새 제목', sub: '바꾼 글' });
    await call('PATCH', `/api/shows?project=${copy.id}`, { path: '1_가', settings: { style: 'party' } });
    const see = async (id) => { const { title, shows: [s] } = await call('GET', `/api/playlist?project=${id}`); return [title, s.settings.style, s.settings.seconds, s.slides[0].sub, s.slides.length]; };
    assert.deepEqual(await see(first.id), ['가', 'neon', 3.5, '첫 글', 2]);
    assert.deepEqual(await see(copy.id), ['가 복사본', 'party', 3.5, '바꾼 글', 2]);
    const made = await call('POST', '/api/projects', { name: ' 모임  영상 ', folders: ['다', '1_가'] });
    assert.deepEqual([made.name, made.folders], ['모임 영상', ['1_가', '다']]);
    assert.equal((await call('POST', '/api/projects', { folders: ['../밖'] })).status, 400);
    assert.equal((await call('GET', '/api/playlist')).status, 400);
    assert.equal((await call('GET', '/api/playlist?project=../settings')).status, 400);
    // 만든 파일은 고른 사진 폴더 안에 저장된다
    const put = (folder) => fetch(`http://127.0.0.1:${server.address().port}/api/export?name=${encodeURIComponent('여름')}&folder=${encodeURIComponent(folder)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    const { file: kept } = await (await put('1_가/나')).json();
    assert.match(kept, /^여름_\d{8}_\d{6}\.slider\.json$/);
    assert.equal(fs.readFileSync(path.join(dir, 'source/1_가/나', kept), 'utf8'), '{}');
    // [저장하기]는 같은 프로젝트의 파일만 덮어쓴다
    const keep = async (id, text) => (await (await fetch(`http://127.0.0.1:${server.address().port}/api/export?name=a&folder=${encodeURIComponent('다')}&id=${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, text }) })).json()).file;
    assert.deepEqual([await keep('one', 1), await keep('two', 1), await keep('one', 2)], ['a.slider.json', 'a (2).slider.json', 'a.slider.json']);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'source/다/a.slider.json'), 'utf8')).text, 2);
    assert.deepEqual([(await put('../data')).status, (await put('없는 폴더')).status], [400, 404]);
    // _music 폴더의 음악
    assert.deepEqual((await call('GET', `/api/admin?project=${made.id}`)).library, ['@library/노래.mp3']);
    const tune = async () => { const { shows: [s] } = await call('GET', `/api/playlist?project=${made.id}&show=${encodeURIComponent('다')}`); return [s.settings.music, s.playMusic, s.warnings.length]; };
    await call('PATCH', `/api/shows?project=${made.id}`, { path: '다', settings: { music: '@library/노래.mp3' } });
    assert.deepEqual(await tune(), ['@library/노래.mp3', '@library/노래.mp3', 0]);
    assert.equal((await fetch(`http://127.0.0.1:${server.address().port}/media/${encodeURIComponent('@library')}/${encodeURIComponent('노래.mp3')}`)).status, 200);
    fs.rmSync(path.join(dir, '_music/노래.mp3'));
    assert.deepEqual(await tune(), ['@library/노래.mp3', null, 1]);
    // 파일로 저장했다가 불러오면 같은 프로젝트가 새로 생긴다
    const file = await call('GET', `/api/projects/file?project=${copy.id}`);
    delete file.status;
    const back = await call('POST', '/api/projects/file', file);
    assert.notEqual(back.id, copy.id);
    assert.deepEqual(await see(back.id), await see(copy.id));
    assert.equal((await call('POST', '/api/projects/file', { app: '다른 것' })).status, 400);
    // 프로젝트 파일이 있는 폴더가 사진 폴더가 된다. 폴더 이름이 바뀌었어도 문구가 따라간다
    fs.cpSync(path.join(dir, 'source/1_가'), path.join(dir, 'source/모음/새 이름'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'source/모음/새 이름/내 것.slider.json'), '');
    const moved = await call('POST', '/api/projects/file', { ...file, fileName: '내 것.slider.json' });
    assert.deepEqual(moved.folders, ['모음/새 이름']);
    assert.deepEqual(await see(moved.id), await see(copy.id));
    assert.deepEqual((await call('POST', '/api/projects/file', { ...file, fileName: '없는 것.slider.json' })).folders, ['1_가']);
    for (const p of (await call('GET', '/api/projects')).projects) if (p.id !== first.id && p.id !== made.id && p.id !== copy.id) await call('DELETE', '/api/projects', { id: p.id });
    await call('DELETE', '/api/projects', { id: copy.id });
    assert.deepEqual((await call('GET', '/api/projects')).projects.length, 2);
    assert.equal((await call('GET', `/api/admin?project=${copy.id}`)).status, 404);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'data')).sort(), ['projects', 'settings.json']);
    assert.equal((await see(first.id))[3], '첫 글');
  } finally { server.closeAllConnections(); server.close(); }
});

test('편집한 음악의 곡 자리와 시간 입력', () => {
  const code = fs.readFileSync(path.join(__dirname, '../public/music-editor.js'), 'utf8');
  const e = vm.runInNewContext(`${code}\n;({ arrangeMix, readTime, timeText })`, {});
  const mix = e.arrangeMix([{ start: 0, end: 8 }, { start: 30, end: 50 }, { start: 0, end: 2 }], 3);
  assert.deepEqual(Array.from(mix.spots, (s) => [s.at, s.over]), [[0, 3], [5, 1], [24, 0]]); // 짧은 곡은 절반까지만 겹친다
  assert.equal(mix.total, 26);
  assert.deepEqual(['1:05.5', '65', ' 0:07 ', 'abc', ''].map((t) => e.readTime(t)), [65.5, 65, 7, null, null]);
  assert.deepEqual([65.5, 7, 0].map((t) => e.timeText(t)), ['1:05.5', '0:07', '0:00']);
});
