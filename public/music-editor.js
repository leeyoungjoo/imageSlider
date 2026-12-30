'use strict';
// 배경음악 편집: 여러 곡을 잇고, 쓸 부분을 자르고, 크기와 이어지는 느낌을 정해 음악 파일 하나로 만든다.
// 원본 파일은 건드리지 않는다. 완성본만 따로 저장하므로 재생과 내보내기가 모두 같은 소리를 쓴다.

const MIX_RATE = 48000;
const MAX_MIX = 20 * 60; // 초
const MIN_CUT = 1;

const songName = (src) => src.split('/').pop();
const timeText = (sec) => { const t = Math.round(Math.max(0, sec) * 10); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}${t % 10 ? `.${t % 10}` : ''}`; };
/** '1:05.5' 또는 '65.5' 를 초로. 알아볼 수 없으면 null */
function readTime(text) {
  const m = /^\s*(?:(\d+)\s*:\s*)?(\d+(?:\.\d+)?)\s*$/.exec(text);
  return m ? Number(m[1] || 0) * 60 + Number(m[2]) : null;
}

/** 곡마다 놓일 자리. 겹치는 시간은 앞뒤 곡 길이의 절반을 넘지 않는다 */
function arrangeMix(tracks, cross) {
  let at = 0;
  const spots = tracks.map((t, i) => {
    const length = t.end - t.start, next = tracks[i + 1];
    const over = next ? Math.min(cross, length / 2, (next.end - next.start) / 2) : 0;
    const spot = { at, length, over };
    at += length - over;
    return spot;
  });
  return { spots, total: at };
}

async function renderMix(tracks, mix) {
  const { spots, total } = arrangeMix(tracks, mix.cross);
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.round(total * MIX_RATE)), MIX_RATE);
  const master = ctx.createGain();
  master.connect(ctx.destination);
  // 처음과 끝. 둘이 겹치지 않게 전체 길이의 절반까지만
  const fadeIn = Math.max(0.01, Math.min(mix.fadeIn, total / 2)), fadeOut = Math.max(0.01, Math.min(mix.fadeOut, total / 2));
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(1, fadeIn);
  master.gain.setValueAtTime(1, total - fadeOut);
  master.gain.linearRampToValueAtTime(0, total);
  // 겹치는 동안 소리가 꺼지거나 커지지 않는 곡선
  const curve = (up) => Float32Array.from({ length: 33 }, (_, i) => Math.sin((up ? i : 32 - i) / 32 * Math.PI / 2));
  tracks.forEach((t, i) => {
    const { at, length, over } = spots[i];
    const before = i ? spots[i - 1].over : 0;
    const level = new GainNode(ctx, { gain: t.volume / 100 }), join = ctx.createGain();
    const head = Math.max(0.01, before), tail = Math.max(0.01, over);
    if (i) join.gain.setValueCurveAtTime(curve(true), at, head * 0.999);
    if (i < tracks.length - 1) join.gain.setValueCurveAtTime(curve(false), at + length - tail, tail * 0.999);
    const src = new AudioBufferSourceNode(ctx, { buffer: t.song.buffer });
    src.connect(level).connect(join).connect(master);
    src.start(at, t.start, length);
  });
  return ctx.startRendering();
}

/** 소리를 파일로. 되면 M4A(작다), 브라우저가 못 하면 WAV */
async function packMix(buffer, report) {
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const config = { codec: 'mp4a.40.2', sampleRate: MIX_RATE, numberOfChannels: 2, bitrate: 192000 };
  const able = window.AudioEncoder && (await AudioEncoder.isConfigSupported(config).catch(() => ({}))).supported;
  if (!able) return { ext: 'wav', blob: wavOf(channels) };
  const writer = new Mp4Writer({ width: 0, height: 0, fps: 30 });
  let failure = null;
  const encoder = new AudioEncoder({ output: (c, m) => writer.addAudio(c, m, MIX_RATE), error: (e) => { failure = e; } });
  encoder.configure(config);
  const step = MIX_RATE / 2;
  for (let at = 0; at < buffer.length && !failure; at += step) {
    const n = Math.min(step, buffer.length - at), data = new Float32Array(n * 2);
    channels.forEach((c, ch) => { for (let i = 0; i < n; i++) data[ch * n + i] = Math.max(-1, Math.min(1, c[at + i])); });
    const block = new AudioData({ format: 'f32-planar', sampleRate: MIX_RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(at / MIX_RATE * 1e6), data });
    encoder.encode(block);
    block.close();
    while (encoder.encodeQueueSize > 20 && !failure) await new Promise((r) => setTimeout(r, 5));
    report(at / buffer.length);
  }
  if (!failure) await encoder.flush().catch((e) => { failure ??= e; });
  if (encoder.state !== 'closed') encoder.close();
  if (failure) throw failure;
  return { ext: 'm4a', blob: writer.finish() };
}
function wavOf(channels) {
  const n = channels[0].length, view = new DataView(new ArrayBuffer(44 + n * 4));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 2, true); view.setUint32(24, MIX_RATE, true); view.setUint32(28, MIX_RATE * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) channels.forEach((c, ch) => view.setInt16(44 + i * 4 + ch * 2, Math.max(-1, Math.min(1, c[i])) * 32767, true));
  return new Blob([view]);
}

/** 파형 그림에 쓸 높이 1000개 */
function peaksOf(buffer, count = 1000) {
  const data = buffer.getChannelData(0), size = data.length / count;
  const out = Float32Array.from({ length: count }, (_, i) => {
    let top = 0;
    const end = Math.min(data.length, Math.floor((i + 1) * size)), hop = Math.max(1, Math.floor(size / 200));
    for (let j = Math.floor(i * size); j < end; j += hop) top = Math.max(top, Math.abs(data[j]));
    return top;
  });
  const max = out.reduce((a, b) => Math.max(a, b), 0.01);
  return out.map((v) => v / max);
}

/**
 * 편집 창을 연다.
 * @param {{ path, settings, songs: string[], current: string|null, showLength: () => number|undefined, saved: () => void }} o
 */
function openMusicEditor({ path, settings, songs, current, showLength, saved }) {
  const dialog = $('#musicEditor');
  const decoded = new Map(); // 음악 경로 → { buffer, peaks }
  let tracks = [];
  let mix = { fadeIn: 1, fadeOut: 3, cross: 2, ...settings.mix };
  let dirty = false, busy = false, closed = false;
  let audio = null, playing = null; // { node, stop, track, from, began }
  let finished = null;              // 마지막으로 만든 완성본 { key, buffer }

  const list = h('ol', { className: 'tracks' });
  const status = h('p', { className: 'note', role: 'status' });
  const total = h('p', { className: 'total' });
  const pick = h('select', { ariaLabel: '추가할 곡' });
  const file = h('input', { type: 'file', accept: '.mp3,.m4a,.ogg,.wav', multiple: true, hidden: true });
  const seek = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, ariaLabel: '듣는 위치' });
  const clock = h('span', { className: 'clock' });
  const playAll = h('button', { type: 'button', textContent: '완성된 음악 들어보기' });
  const save = h('button', { type: 'button', className: 'strong', textContent: '저장하고 적용' });
  const fit = h('button', { type: 'button', textContent: '사진 길이에 맞추기', title: '사진이 모두 나오는 시간에 맞춰 음악 끝을 자릅니다' });

  const say = (text) => { status.textContent = text; };
  const length = () => arrangeMix(tracks, mix.cross).total;
  const usable = () => tracks.length > 0 && tracks.every((t) => t.song);

  function changed() {
    dirty = true;
    if (playing) stop();
    refresh();
  }
  function refresh() {
    const show = showLength(), sum = usable() ? length() : 0;
    const compare = !show || !sum ? '' : sum + 0.5 < show ? ` 음악이 ${timeText(Math.round(show - sum))} 짧아 처음부터 되풀이됩니다.` : sum > show + 0.5 ? ` 음악이 ${timeText(Math.round(sum - show))} 더 길어 남는 부분은 나오지 않습니다.` : ' 길이가 맞습니다.';
    total.textContent = sum ? `완성된 음악 ${timeText(Math.round(sum))}${show ? `, 사진이 모두 나오는 시간 약 ${timeText(Math.round(show))}.${compare}` : ''}` : '';
    seek.max = Math.max(1, sum);
    if (!playing) { seek.value = Math.min(seek.value, sum); clock.textContent = sum ? `${timeText(Math.floor(seek.value))} / ${timeText(Math.floor(sum))}` : ''; }
    for (const b of [playAll, save, fit, seek]) b.disabled = busy || !usable();
    fit.hidden = !show;
    for (const n of dialog.querySelectorAll('.adder button, .adder select, .tracks button, .tracks input, .blend input')) n.disabled = busy;
    for (const t of tracks) if (!t.song) for (const n of t.row.querySelectorAll('.cut button, .cut input')) n.disabled = true;
    tracks.forEach(({ row }, i) => {
      row.querySelector('.up').disabled = busy || i === 0;
      row.querySelector('.down').disabled = busy || i === tracks.length - 1;
    });
  }

  /* 듣기 */
  function stop() {
    if (!playing) return;
    const was = playing;
    playing = null;
    was.node.onended = null;
    try { was.node.stop(); } catch {}
    was.done();
  }
  function start(buffer, from, seconds, volume, { tick, done }) {
    stop();
    audio ??= new AudioContext();
    audio.resume();
    const gain = new GainNode(audio, { gain: volume * settings.volume / 100 });
    const node = new AudioBufferSourceNode(audio, { buffer });
    node.connect(gain).connect(audio.destination);
    node.onended = stop;
    node.start(0, from, seconds);
    const began = audio.currentTime;
    const me = playing = { node, done };
    (function loop() { if (playing !== me) return; tick(Math.min(from + seconds, from + audio.currentTime - began)); requestAnimationFrame(loop); })();
  }

  async function finish() {
    const key = JSON.stringify([tracks.map(({ src, start, end, volume }) => [src, start, end, volume]), mix]);
    if (finished?.key !== key) finished = { key, buffer: await renderMix(tracks, mix) };
    return finished.buffer;
  }
  async function listen(from) {
    if (length() > MAX_MIX) return say('음악은 20분까지 만들 수 있습니다. 길이를 줄여 주세요.');
    const buffer = await finish();
    if (closed) return;
    const at = from >= buffer.duration - 0.2 ? 0 : from;
    start(buffer, at, buffer.duration - at, 1, {
      tick: (t) => { seek.value = t; clock.textContent = `${timeText(Math.floor(t))} / ${timeText(Math.floor(buffer.duration))}`; },
      done: () => { playAll.textContent = '완성된 음악 들어보기'; },
    });
    playAll.textContent = '멈추기';
  }
  const listening = () => playAll.textContent === '멈추기';
  playAll.onclick = attempt(() => (listening() ? stop() : listen(Number(seek.value))));
  seek.oninput = () => { clock.textContent = `${timeText(Math.floor(seek.value))} / ${timeText(Math.floor(length()))}`; };
  seek.onchange = attempt(() => { if (listening()) return listen(Number(seek.value)); });

  /* 곡 한 줄 */
  function trackRow(t) {
    const wave = h('canvas', { className: 'wave', title: '양쪽 손잡이를 끌어 쓸 부분을 고릅니다. 가운데를 누르면 그 자리부터 들립니다.' });
    const startBox = h('input', { type: 'text', inputMode: 'decimal', ariaLabel: `${songName(t.src)} 시작` });
    const endBox = h('input', { type: 'text', inputMode: 'decimal', ariaLabel: `${songName(t.src)} 끝` });
    const volume = h('input', { type: 'range', min: 0, max: 150, step: 5, value: t.volume, ariaLabel: `${songName(t.src)} 크기` });
    const loud = h('span', { className: 'loud' });
    const used = h('small');
    const hear = h('button', { type: 'button', textContent: '들어보기' });
    let head = null; // 지금 들리는 자리(초)

    const draw = () => {
      if (!t.song || !wave.clientWidth) return;
      const k = devicePixelRatio, w = wave.width = Math.round(wave.clientWidth * k), H0 = wave.height = Math.round(wave.clientHeight * k);
      const g = wave.getContext('2d'), full = t.song.buffer.duration, x = (s) => s / full * w;
      const a = x(t.start), b = x(t.end);
      g.fillStyle = '#dfe9fb';
      g.fillRect(a, 0, b - a, H0);
      const bar = 3 * k, n = Math.floor(w / bar), { peaks } = t.song;
      for (let i = 0; i < n; i++) {
        const px = i * bar, v = Math.max(0.03, peaks[Math.floor(i / n * peaks.length)]) * H0 * 0.84;
        g.fillStyle = px >= a && px < b ? '#17479e' : '#b7c0d0';
        g.fillRect(px, (H0 - v) / 2, bar - k, v);
      }
      for (const [at, side] of [[a, 1], [b, -1]]) {
        g.fillStyle = '#ffc21a';
        g.fillRect(side > 0 ? at : at - 10 * k, 0, 10 * k, H0);
        g.fillStyle = '#2e2000';
        g.fillRect(at + side * 4 * k, H0 * 0.36, 2 * k * side, H0 * 0.28);
      }
      if (head !== null) { g.fillStyle = '#c2255c'; g.fillRect(x(head) - k, 0, 2 * k, H0); }
    };
    const show = () => {
      startBox.value = timeText(t.start);
      endBox.value = timeText(t.end);
      loud.textContent = `${t.volume}%`;
      used.textContent = t.song ? `${timeText(Math.round(t.song.buffer.duration))} 가운데 ${timeText(t.end - t.start)} 사용` : t.missing ? '파일을 찾을 수 없습니다. 이 곡을 빼 주세요.' : '음악을 읽고 있습니다.';
      for (const n of [hear, startBox, endBox, volume]) n.disabled = busy || !t.song;
      draw();
    };
    const setStart = (v) => { t.start = Math.round(Math.max(0, Math.min(v, t.end - MIN_CUT)) * 10) / 10; };
    const setEnd = (v) => { t.end = Math.min(t.song.buffer.duration, Math.round(Math.max(t.start + MIN_CUT, v) * 10) / 10); };

    const playFrom = (from) => {
      start(t.song.buffer, from, t.end - from, t.volume / 100, { tick: (s) => { head = s; draw(); }, done: () => { head = null; hear.textContent = '들어보기'; draw(); } });
      hear.textContent = '멈추기';
    };
    hear.onclick = () => (head !== null ? stop() : playFrom(t.start));

    let grip = null;
    const secondAt = (e) => { const r = wave.getBoundingClientRect(); return (e.clientX - r.left) / r.width * t.song.buffer.duration; };
    const near = (e) => {
      const r = wave.getBoundingClientRect(), px = e.clientX - r.left, x = (s) => s / t.song.buffer.duration * r.width;
      const [da, db] = [Math.abs(px - x(t.start) - 5), Math.abs(px - x(t.end) + 5)];
      return Math.min(da, db) > 14 ? null : da <= db ? 'start' : 'end';
    };
    wave.onpointerdown = (e) => {
      if (!t.song || busy) return;
      grip = near(e);
      if (grip) { wave.setPointerCapture(e.pointerId); stop(); return; }
      const s = secondAt(e);
      if (s > t.start && s < t.end) playFrom(s);
    };
    wave.onpointermove = (e) => {
      if (!t.song || busy) return;
      wave.style.cursor = grip || near(e) ? 'ew-resize' : 'pointer';
      if (!grip) return;
      (grip === 'start' ? setStart : setEnd)(secondAt(e));
      show();
    };
    wave.onpointerup = wave.onpointercancel = () => { if (grip) { grip = null; changed(); } };
    const typed = (box, set) => { box.onchange = () => { const v = readTime(box.value); if (v === null) say('시간은 1:05 또는 65처럼 입력하세요.'); else { say(''); set(v); changed(); } show(); }; };
    typed(startBox, setStart);
    typed(endBox, setEnd);
    volume.oninput = () => { t.volume = Number(volume.value); loud.textContent = `${t.volume}%`; };
    volume.onchange = changed;

    const move = (by) => { const i = tracks.indexOf(t); tracks.splice(i, 1); tracks.splice(i + by, 0, t); changed(); order(); };
    const li = h('li', {},
      h('div', { className: 'songhead' }, h('strong', { textContent: songName(t.src) }), used,
        h('button', { type: 'button', className: 'up', textContent: '위로', onclick: () => move(-1) }),
        h('button', { type: 'button', className: 'down', textContent: '아래로', onclick: () => move(1) }),
        h('button', { type: 'button', textContent: '빼기', ariaLabel: `${songName(t.src)} 빼기`, onclick: () => { tracks = tracks.filter((x) => x !== t); changed(); order(); } })),
      wave,
      h('div', { className: 'cut' }, hear, h('label', {}, '시작', startBox), h('label', {}, '끝', endBox), h('label', { className: 'level' }, '크기', volume, loud)));
    sizes.observe(wave);
    t.row = li;
    t.show = show;
    wave.redraw = draw;
    return li;
  }
  const sizes = new ResizeObserver((all) => { for (const e of all) e.target.redraw(); });
  function order() {
    list.replaceChildren(...tracks.map((t) => t.row ?? trackRow(t)));
    if (!tracks.length) list.append(h('li', { className: 'none', textContent: '아직 곡이 없습니다. 위에서 곡을 고르거나 내 컴퓨터에서 가져오세요.' }));
    refresh();
  }

  async function addTrack(src, saved = {}) {
    const t = { src, start: saved.start ?? 0, end: saved.end ?? 0, volume: saved.volume ?? 100, song: null };
    tracks.push(t);
    order();
    t.show();
    try {
      if (!decoded.has(src)) {
        decoded.set(src, (async () => {
          const res = await fetch(media(src));
          if (!res.ok) throw new Error('없음');
          const buffer = await new OfflineAudioContext(2, 1, MIX_RATE).decodeAudioData(await res.arrayBuffer());
          return { buffer, peaks: peaksOf(buffer) };
        })());
      }
      t.song = await decoded.get(src);
      const long = t.song.buffer.duration;
      t.end = t.end > 0 ? Math.min(t.end, long) : long;
      t.start = Math.max(0, Math.min(t.start, t.end - MIN_CUT));
    } catch { t.missing = true; decoded.delete(src); }
    if (closed) return;
    t.show();
    refresh();
  }

  /* 곡 추가 */
  function drawChoices() {
    pick.replaceChildren(h('option', { value: '', textContent: songs.length ? '곡을 골라 추가' : '폴더에 음악이 없습니다' }), ...songs.map((s) => h('option', { value: s, textContent: songName(s) })));
  }
  pick.onchange = () => { if (!pick.value) return; dirty = true; stop(); addTrack(pick.value); pick.value = ''; };
  file.onchange = attempt(async () => {
    const files = [...file.files];
    file.value = '';
    busy = true;
    refresh();
    try {
      for (const f of files) {
        say(`${f.name} 가져오는 중`);
        const { src } = await send(f, `name=${encodeURIComponent(f.name)}`);
        songs = [...songs, src];
        drawChoices();
        dirty = true;
        addTrack(src);
      }
      say('');
    } catch (e) { say(e.message); } finally { busy = false; refresh(); tracks.forEach((t) => t.show?.()); }
  });
  async function send(blob, query) {
    const res = await fetch(`api/music?${query}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: blob }).catch(() => { throw new Error(OFFLINE); });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  const blend = (key, text) => {
    const out = h('span', { className: 'loud', textContent: `${mix[key]}초` });
    return h('label', {}, text, h('input', { type: 'range', min: 0, max: 10, step: 0.5, value: mix[key], oninput: (e) => { mix = { ...mix, [key]: Number(e.target.value) }; out.textContent = `${mix[key]}초`; }, onchange: changed }), out);
  };

  fit.onclick = () => {
    const want = showLength();
    let over = length() - want;
    if (over <= 0.05) return say(`음악이 사진보다 ${timeText(Math.round(-over))} 짧습니다. 곡을 더 추가하거나, 그대로 두면 처음부터 되풀이됩니다.`);
    // 뒤에서부터 잘라 낸다. 남길 것이 거의 없는 곡은 뺀다
    while (over > 0.05 && tracks.length) {
      const t = tracks.at(-1);
      const alone = tracks.length > 1 ? length() - arrangeMix(tracks.slice(0, -1), mix.cross).total : Infinity;
      if (over > alone - MIN_CUT * 2) { tracks.pop(); over = length() - want; continue; }
      t.end = Math.max(t.start + MIN_CUT, Math.floor((t.end - over) * 10) / 10);
      break;
    }
    tracks.forEach((t) => t.show());
    changed();
    order();
    say('사진 길이에 맞춰 음악 끝을 잘랐습니다.');
  };

  save.onclick = async () => {
    if (length() > MAX_MIX) return say('음악은 20분까지 만들 수 있습니다. 길이를 줄여 주세요.');
    stop();
    busy = true;
    refresh();
    try {
      say('음악을 잇고 있습니다');
      const buffer = await finish();
      const { ext, blob } = await packMix(buffer, (v) => say(`파일로 만들고 있습니다 ${Math.round(v * 100)}%`));
      const { src } = await send(blob, `kind=edit&name=mix.${ext}`);
      await api('PATCH', '/api/shows', { path, settings: { music: 'edit', mixFile: src, mix, tracks: tracks.map(({ src, start, end, volume }) => ({ src, start, end, volume })) } });
      dirty = false;
      dialog.close();
      saved();
      toast('편집한 배경음악을 저장했습니다.');
    } catch (e) { say(`저장하지 못했습니다. ${e.message}`); } finally { busy = false; if (!closed) { refresh(); tracks.forEach((t) => t.show?.()); } }
  };

  const leave = () => { if (!busy && (!dirty || confirm('저장하지 않은 편집 내용이 있습니다. 닫을까요?'))) dialog.close(); };
  dialog.oncancel = (e) => { if (e.target !== dialog) return; e.preventDefault(); leave(); };
  dialog.onclose = () => { closed = true; stop(); audio?.close(); sizes.disconnect(); decoded.clear(); finished = null; dialog.replaceChildren(); };
  dialog.replaceChildren(
    h('div', { className: 'dialoghead' }, h('h2', { textContent: '배경음악 편집' }), h('button', { type: 'button', textContent: '닫기', onclick: leave })),
    h('div', { className: 'musicbody' },
      h('div', { className: 'adder' }, pick, h('button', { type: 'button', textContent: '내 컴퓨터에서 가져오기', onclick: () => file.click() }), file),
      list,
      h('div', { className: 'blend' }, blend('fadeIn', '처음에 서서히 커지기'), blend('cross', '곡 사이 겹치기'), blend('fadeOut', '끝에 서서히 작아지기'))),
    h('div', { className: 'musicfoot' }, total, h('div', { className: 'hear' }, playAll, seek, clock), h('div', { className: 'buttons' }, status, fit, save)));
  drawChoices();
  order();
  dialog.showModal();
  api('GET', '/api/music').then(({ music }) => { songs = [...new Set([...songs, ...music])]; if (!closed) drawChoices(); }).catch(() => {});
  const begin = settings.tracks?.length ? settings.tracks : current ? [{ src: current }] : [];
  for (const t of begin) addTrack(t.src, t);
}
