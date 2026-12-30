'use strict';
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const FPS = 30;
const RATE = 48000;
const END_FADE = 1200;
forExport = true;

const canvas = $('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
let project = null;
const HINTS = {
  mp4: 'TV, 유튜브, 카카오톡 등 어디서나 재생됩니다. 높음은 1920 × 1080, 보통은 1280 × 720입니다.',
  html: '사진과 음악, 글꼴까지 파일 하나에 담깁니다. 인터넷이나 이 프로그램이 없어도 브라우저로 열면 전체 화면 슬라이드가 됩니다.',
};
let job = null; // { cancelled }

/* ---------- 시간표: 재생 화면과 똑같이 전환이 끝난 뒤부터 시간을 센다 ---------- */

/** tunes: 음악 경로 → { seconds, beats }. 주면 박자에 맞춰 넘어가는 시간을 조절한다 */
function timeline(slides, tunes = new Map()) {
  let at = 0, tune = null, tuneStart = 0;
  const items = slides.map((s, i) => {
    if (!i || s.playMusic !== tune) { tune = s.playMusic; tuneStart = at; }
    const item = Object.assign(planItem(s, !i), { start: at, flow: at, tuneStart });
    const info = tunes.get(tune);
    if (info && s.settings.beat) item.hold = snapHold(info.beats, info.seconds, (at - tuneStart) / 1000 % info.seconds, item.enter, item.hold);
    at += item.enter + item.hold;
    return item;
  });
  return { items, total: at + END_FADE, tunes };
}

/* ---------- 화면을 그림으로: 층마다 따로 떠서 매 프레임 움직인다 ---------- */

let cssText;
/** 그림으로 바꿀 때는 바깥 글꼴을 읽지 못한다. 컴퓨터에 설치되지 않은 글꼴은 이 화면의 글자만 추려 함께 담는다 */
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
let lastFonts = { key: null };
function fontCss(root) {
  const style = /\bs-([\w-]+)/.exec(root.className)?.[1];
  const fonts = FONTS.filter((f) => f.data && usesFont(f, style));
  if (!fonts.length) return '';
  const text = [...new Set(ASCII + '…·“”‘’「」『』、。' + root.textContent)].sort().join('');
  const key = `${style} ${text}`;
  if (lastFonts.key !== key) {
    lastFonts = { key, css: Promise.all(fonts.map(async (f) => {
      const cut = cutFont(await (f.tables ??= openFont(f.data)), text);
      return `${encodeURIComponent(`@font-face{font-family:'${f.family}';font-weight:${f.weight};src:url(data:font/ttf;base64,`)}${await toBase64(new Blob([cut]))}${encodeURIComponent(')}')}`;
    })).then((all) => `<style>${all.join('')}</style>`) };
  }
  return lastFonts.css;
}
const BLEED = 260; // 화면 밖으로 나가 있는 부분까지 담는 여유
async function snapshot(root, cls, bleed = 0) {
  cssText ??= await (await fetch('slides.css')).text();
  const k = canvas.width / W;
  const copy = root.cloneNode(true);
  copy.classList.add(cls);
  const [fw, fh] = [W + bleed * 2, H + bleed * 2];
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:${fw}px;height:${fh}px;overflow:hidden`;
  const inner = document.createElement('div');
  inner.style.cssText = `position:absolute;left:${bleed}px;top:${bleed}px;width:${W}px;height:${H}px`;
  inner.append(copy);
  wrap.append(Object.assign(document.createElement('style'), { textContent: cssText }), inner);
  const html = new XMLSerializer().serializeToString(wrap);
  const hand = await fontCss(root);
  const [w, h] = [Math.round(fw * k), Math.round(fh * k)];
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${fw} ${fh}">HAND<foreignObject width="${fw}" height="${fh}">${html}</foreignObject></svg>`).replace('HAND', () => hand);
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c;
}

/** 무대 안에서 사진 틀의 위치와 기울기 */
function frameMatrix(node, root) {
  let m = new DOMMatrix();
  for (let n = node; n !== root; n = n.offsetParent) {
    const css = getComputedStyle(n);
    const [ox, oy] = css.transformOrigin.split(' ').map(parseFloat);
    const own = new DOMMatrix().translate(n.offsetLeft, n.offsetTop);
    if (css.transform !== 'none') own.multiplySelf(new DOMMatrix().translate(ox, oy).multiply(new DOMMatrix(css.transform)).translate(-ox, -oy));
    m = own.multiply(m);
  }
  return m;
}

const PAD = { bg: 0, block: 60, float: 60, frame: 110, pin: 14, deco: 24 };
/** 서로 겹치지 않는 층끼리 모아 한 번에 그린 뒤 잘라 쓴다. 글자가 많아도 몇 번이면 된다 */
async function cutLayers(item, root) {
  const k = canvas.width / W;
  const sheets = [];
  item.layers.forEach((l, i) => {
    l.el.dataset.layer = i;
    const pad = PAD[l.kind] ?? parseFloat(getComputedStyle(l.el).fontSize) * 0.3;
    const x0 = Math.max(-BLEED, l.x - pad), y0 = Math.max(-BLEED, l.y - pad);
    const x1 = Math.min(W + BLEED, l.x + l.w + pad), y1 = Math.min(H + BLEED, l.y + l.h + pad);
    if (x1 <= x0 || y1 <= y0) return;
    const r = { l, x0, y0, x1, y1 };
    const free = sheets.find((s) => s.every((o) => o.x1 <= x0 || o.x0 >= x1 || o.y1 <= y0 || o.y0 >= y1));
    if (free) free.push(r); else sheets.push([r]);
  });
  await Promise.all(sheets.map(async (sheet) => {
    sheet.forEach((r) => { r.l.el.dataset.on = ''; });
    const shot = snapshot(root, 'shot-layer', BLEED);
    sheet.forEach((r) => { delete r.l.el.dataset.on; });
    const c = await shot;
    for (const r of sheet) {
      const sx = Math.floor((r.x0 + BLEED) * k), sy = Math.floor((r.y0 + BLEED) * k);
      const w = Math.min(c.width - sx, Math.ceil((r.x1 - r.x0) * k) + 1), h = Math.min(c.height - sy, Math.ceil((r.y1 - r.y0) * k) + 1);
      const piece = Object.assign(document.createElement('canvas'), { width: w, height: h });
      piece.getContext('2d').drawImage(c, sx, sy, w, h, 0, 0, w, h);
      r.l.sprite = { image: piece, x: sx / k - BLEED, y: sy / k - BLEED, w: w / k, h: h / k };
    }
  }));
}

async function prepare(item) {
  const { s } = item;
  const k = canvas.width / W;
  const picture = s.src ? await getPicture(s.src) : null;
  cssText ??= await (await fetch('slides.css')).text(); // 아래에서 층 표시를 바꾸는 동안 기다리지 않도록 먼저 읽는다
  const root = build(s, picture, await getNear(s));
  $('lab').replaceChildren(root);
  fitText(root);
  attach(item, root);
  const out = { item, base: null, photo: null };
  await cutLayers(item, root);
  out.base = await snapshot(root, 'shot-base');
  const frame = root.querySelector('.photo');
  if (frame) {
    const w = frame.offsetWidth, h = frame.offsetHeight;
    const cover = Math.max(w / picture.width, h / picture.height);
    // 화면에 쓰일 크기로 미리 줄여 두어 매 프레임을 가볍게 그린다
    const scale = Math.min(1, cover * k * 1.08);
    out.photo = {
      image: paint(picture, picture.width * scale, picture.height * scale), w, h,
      dw: picture.width * cover, dh: picture.height * cover,
      radius: ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((c) => parseFloat(getComputedStyle(frame)[`border${c}Radius`]) || 0),
      matrix: frameMatrix(frame, root),
    };
  }
  $('lab').replaceChildren();
  for (const l of item.layers) l.el = { classList: l.el.classList }; // 등장 계산에 필요한 이름만 남긴다
  return out;
}

function drawSlide(g, p, ms, env) {
  const k = canvas.width / W;
  const { item, photo } = p;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.clearRect(0, 0, canvas.width, canvas.height); // 바탕이 비치는 화면에 앞 장면이 남지 않게
  g.drawImage(p.base, 0, 0);
  g.imageSmoothingQuality = 'high';
  for (const l of item.layers) {
    const st = poseOf(l, item, ms, env);
    if (st.o <= 0.002 || !l.sprite || !st.sx || !st.sy) continue;
    const m = new DOMMatrix().scale(k).translate(l.cx + st.x, l.cy + st.y).rotate(st.r).scale(st.sx, st.sy).translate(-l.cx, -l.cy);
    g.save();
    g.setTransform(m);
    g.globalAlpha = st.o;
    if (st.wipe !== undefined) { g.beginPath(); if (l.el.classList.contains('down')) g.rect(l.x, l.y, l.w, l.h * st.wipe); else g.rect(l.x, l.y, l.w * st.wipe, l.h); g.clip(); }
    const f = l.sprite;
    g.drawImage(f.image, f.x, f.y, f.w, f.h);
    if (l.kind === 'frame' && photo) {
      const c = photoCamera(item, progressOf(item, ms));
      const z = c.s + st.inner;
      g.setTransform(m.multiply(photo.matrix));
      g.beginPath();
      g.roundRect(0, 0, photo.w, photo.h, photo.radius);
      g.clip();
      g.drawImage(photo.image, photo.w * (0.5 + c.x) - photo.dw * z / 2, photo.h * (0.5 + c.y) - photo.dh * z / 2, photo.dw * z, photo.dh * z);
    }
    g.restore();
  }
}

/* ---------- 전환 효과 ---------- */

const PERSPECTIVE = 2600;
/** 화면 한 장을 transitionAt 이 알려 준 자리에 놓는다 */
function drawPlaced(g, image, st) {
  const { width: w, height: h } = canvas;
  const k = w / W;
  const { x = 0, y = 0, s = 1, ry = 0, o = 1, blur = 0, smear = 0 } = st;
  if (o <= 0.002) return;
  g.save();
  g.globalAlpha = o;
  if (st.clip !== undefined) { g.scale(k, k); g.clip(new Path2D(st.clip)); g.setTransform(1, 0, 0, 1, 0, 0); }
  if (blur > 0.1) g.filter = `blur(${(blur * k).toFixed(2)}px)`;
  if (Math.abs(ry) > 0.01) {
    // 세로 조각으로 나누어 원근을 준다
    const a = ry * Math.PI / 180, depth = PERSPECTIVE * k, n = 320, step = w / n;
    const at = (px) => {
      const lx = (st.hinge ? px : px - w / 2) * s;
      const q = depth / (depth + lx * Math.sin(a));
      return { q, x: w / 2 + (lx * Math.cos(a) + x * k - (st.hinge ? w / 2 : 0)) * q };
    };
    for (let i = 0; i < n; i++) {
      const p = at(i * step), r = at((i + 1) * step);
      if (r.x <= p.x) continue;
      const q = (p.q + r.q) / 2 * s;
      g.drawImage(image, i * step, 0, step, h, p.x, h / 2 * (1 - q), r.x - p.x + 0.7, h * q);
    }
  } else {
    const dx = w / 2 * (1 - s) + x * k, dy = h / 2 * (1 - s) + y * k;
    // 가로로 번지는 흐림은 조금씩 밀어 겹쳐 그린다
    const n = smear > 0.3 ? 15 : 1;
    for (let i = 0; i < n; i++) {
      g.globalAlpha = o / (i + 1);
      g.drawImage(image, dx + (n > 1 ? (i / (n - 1) - 0.5) * smear * 3.2 * k : 0), dy, w * s, h * s);
    }
  }
  g.restore();
}

/* ---------- 소리 ---------- */

const decoded = new Map();
async function decode(src) {
  if (!decoded.has(src)) {
    const data = await (await fetch(media(src))).arrayBuffer();
    decoded.set(src, await new OfflineAudioContext(2, 1, RATE).decodeAudioData(data).catch(() => { throw new Error(`소리 파일을 열 수 없습니다: ${src.split('/').pop()}`); }));
  }
  return decoded.get(src);
}
const channel = (buffer, ch) => buffer.getChannelData(Math.min(ch, buffer.numberOfChannels - 1));

/** 배경음악(짧으면 되풀이) + 설명 음성 + 효과음. 음성이 나오는 동안 음악을 낮춘다 */
async function encodeSound(plan, writer, check) {
  const parts = [];
  const extras = []; // { from, to, gain, data: [왼쪽, 오른쪽], voice }
  const made = {};
  for (const item of plan.items) {
    const { s, start, enter, hold } = item;
    const last = parts.at(-1);
    const end = start + enter + hold;
    if (last && last.src === s.playMusic && last.volume === s.settings.volume / 100) last.end = end;
    else parts.push({ src: s.playMusic, volume: s.settings.volume / 100, start, end, tuneStart: item.tuneStart, begins: last?.src !== s.playMusic });
    const add = (at, gain, data, voice) => { const from = Math.round((start + at) / 1000 * RATE); extras.push({ from, to: from + data[0].length, gain, data, voice }); };
    if (s.voice) { const b = await decode(s.voice); add(enter, 1, [channel(b, 0), channel(b, 1)], true); }
    for (const x of item.sfx) { const d = (made[x.type] ??= makeSfx(x.type, RATE)); add(x.at, x.gain * SFX_LEVEL, [d, d], false); }
  }
  parts.at(-1).end = plan.total;
  parts.forEach((p, i) => { p.ends = !parts[i + 1] || parts[i + 1].begins; });
  if (!extras.length && !parts.some((p) => p.src && p.volume > 0)) return;
  const config = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 192000 };
  if (!(await AudioEncoder.isConfigSupported(config)).supported) throw new Error('이 브라우저는 소리를 넣을 수 없습니다. 최신 크롬이나 엣지에서 다시 시도하거나 소리 넣기를 끄세요.');
  let failure = null;
  const encoder = new AudioEncoder({ output: (c, m) => writer.addAudio(c, m, RATE), error: (e) => { failure = e; } });
  encoder.configure(config);
  let written = 0, duck = 1;
  const DUCK_STEP = 480;
  for (const part of parts) {
    const end = Math.round(part.end / 1000 * RATE);
    const buffer = part.src && part.volume > 0 ? await decode(part.src) : null;
    const first = written, length = end - first;
    const offset = Math.round((part.start - part.tuneStart) / 1000 * RATE);
    const fadeIn = part.begins ? RATE * 0.4 : 1, fadeOut = part.ends ? Math.min(length / 2, RATE * 2.5) : 1;
    while (written < end) {
      const n = Math.min(DUCK_STEP * 32, end - written);
      const data = new Float32Array(n * 2);
      for (let b = 0; b < n; b += DUCK_STEP) {
        const size = Math.min(DUCK_STEP, n - b), at = written + b;
        const talking = extras.some((x) => x.voice && x.from <= at && x.to > at);
        const next = duckStep(duck, talking ? DUCK : 1, size / RATE);
        if (buffer) {
          for (let ch = 0; ch < 2; ch++) {
            const from = channel(buffer, ch);
            for (let i = 0; i < size; i++) {
              const pos = at - first + i;
              data[ch * n + b + i] = from[(offset + pos) % from.length] * part.volume * mix(duck, next, i / size) * Math.min(1, (pos + 1) / fadeIn, (length - pos) / fadeOut);
            }
          }
        }
        duck = next;
      }
      for (const x of extras) {
        const from = Math.max(x.from, written), to = Math.min(x.to, written + n);
        for (let ch = 0; ch < 2 && from < to; ch++) for (let i = from; i < to; i++) data[ch * n + i - written] += x.data[ch][i - x.from] * x.gain;
      }
      for (let i = 0; i < data.length; i++) data[i] = clamp(data[i], -1, 1);
      const block = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(written / RATE * 1e6), data });
      encoder.encode(block);
      block.close();
      written += n;
      if (encoder.encodeQueueSize > 40) await drained(encoder, 10, () => failure);
      if (failure) throw failure;
      check();
    }
  }
  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
}

/** 인코더가 밀린 일을 처리할 때까지 기다린다. 다른 탭을 보고 있어도 느려지지 않는다 */
async function drained(encoder, limit, failed) {
  while (encoder.encodeQueueSize > limit && !failed()) await new Promise((r) => encoder.addEventListener('dequeue', r, { once: true }));
}

/* ---------- 만들기 ---------- */

async function render({ height, music }, report, check) {
  canvas.height = height;
  canvas.width = Math.round(height * 16 / 9);
  const { width } = canvas;
  pictures.clear();
  const slides = [];
  report(0, '사진을 확인하고 있습니다');
  // 열 수 없는 사진은 재생할 때처럼 건너뛴다
  for (const s of project.list) {
    check();
    if (s.src && !(await getPicture(s.src).then(() => true, () => false))) { console.warn('사진을 열 수 없어 건너뜁니다:', s.src); continue; }
    slides.push(s);
    report(0.05 * slides.length / project.list.length, '사진을 확인하고 있습니다');
  }
  if (!slides.length) throw new Error('영상에 넣을 화면이 없습니다.');
  const skipped = project.list.length - slides.length;
  const tunes = new Map();
  if (music) {
    report(0.05, '음악의 박자를 찾고 있습니다');
    for (const s of slides) {
      if (!s.settings.beat || !s.playMusic || tunes.has(s.playMusic)) continue;
      tunes.set(s.playMusic, { seconds: (await decode(s.playMusic)).duration, beats: await findBeats(media(s.playMusic)).catch(() => []) });
      check();
    }
  }
  const plan = timeline(slides, tunes);
  const writer = new Mp4Writer({ width, height, fps: FPS });
  let soundDone = !music;

  let config = null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const c = { codec, width, height, framerate: FPS, bitrate: height >= 1080 ? 6e6 : 3e6, avc: { format: 'avc' } };
    if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { config = c; break; }
  }
  if (!config) throw new Error('이 브라우저는 MP4 영상을 만들 수 없습니다. 최신 크롬이나 엣지에서 이 페이지를 여세요.');
  let failure = null;
  const encoder = new VideoEncoder({ output: (c, m) => writer.addVideo(c, m), error: (e) => { failure = e; } });
  encoder.configure(config);

  const layers = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width, height }));
  const [a, b] = layers.map((c) => c.getContext('2d'));
  const frames = Math.round(plan.total / 1000 * FPS);
  const begun = performance.now();
  let at = -1, now = null, before = null;
  try {
    for (let f = 0; f < frames; f++) {
      const ms = f / FPS * 1000;
      while (at + 1 < plan.items.length && plan.items[at + 1].start <= ms) {
        before = now;
        now = await prepare(plan.items[++at]);
        if (!soundDone) now.item.sfx = sfxOf(now.item, !at);
      }
      const t = ms - now.item.start;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const tune = now.item.s.settings.beat && plan.tunes.get(now.item.s.playMusic);
      const pulse = tune ? pulseAt(tune.beats, (ms - now.item.tuneStart) / 1000 % tune.seconds) : 0;
      if (before && t < now.item.enter) {
        const tr = transitionAt(before.item, now.item, t / now.item.enter);
        drawSlide(a, before, ms - before.item.start, { pulse, morph: tr.morphA, leave: tr.leave });
        drawSlide(b, now, t, { pulse, morph: tr.morphB });
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);
        const pair = [[layers[0], tr.a], [layers[1], tr.b]];
        for (const [image, st] of tr.top === 'a' ? pair.reverse() : pair) drawPlaced(ctx, image, st);
      } else {
        before = null;
        drawSlide(ctx, now, t, { pulse });
      }
      // 맨 처음은 검은 화면에서 밝아지고 맨 끝은 어두워진다
      const dark = at === 0 && t < now.item.enter ? 1 - t / now.item.enter : Math.max(0, 1 - (plan.total - ms) / END_FADE);
      if (dark > 0) { ctx.globalAlpha = Math.min(1, dark); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height); ctx.globalAlpha = 1; }

      const frame = new VideoFrame(canvas, { timestamp: Math.round(f / FPS * 1e6), duration: Math.round(1e6 / FPS) });
      encoder.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
      frame.close();
      if (encoder.encodeQueueSize > 6) await drained(encoder, 3, () => failure);
      if (failure) throw failure;
      check();
      if (f % 10 === 0) {
        const left = (performance.now() - begun) / (f + 1) * (frames - f) / 1000;
        report(0.1 + 0.88 * f / frames, `화면 ${at + 1} / ${slides.length}${f > 60 ? `, 약 ${clock(left)} 남음` : ''}`);
        await breathe();
      }
    }
    await encoder.flush();
    if (failure) throw failure;
    // 효과음은 화면을 모두 그려 봐야 때를 알 수 있으므로 소리는 마지막에 넣는다
    if (!soundDone) { report(0.98, '소리를 넣고 있습니다'); await encodeSound(plan, writer, check); soundDone = true; }
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  report(0.99, '파일을 저장하고 있습니다');
  return { blob: writer.finish(), skipped };
}
/** 진행 표시와 취소 단추가 반응하도록 잠깐 쉰다 (숨은 탭에서도 늦춰지지 않는 방식) */
const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

/* ---------- 화면 ---------- */

const clock = (sec) => { const s = Math.max(1, Math.round(sec)); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
function view(name) {
  for (const id of ['form', 'working', 'done']) $(id).hidden = id !== name;
  const video = name === 'done' && $('form').kind.value === 'mp4';
  $('result').hidden = !video;
  canvas.hidden = video;
  $('view').hidden = name !== 'done' || video;
}
function fail(text) { $('error').textContent = text; $('error').hidden = !text; }

/** 이 컴퓨터의 서버가 '내보내기' 폴더에 저장한다 */
async function keep(blob) {
  const res = await fetch(`api/export?name=${encodeURIComponent(project.title)}`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return { file: data.file, url: `exports/${encodeURIComponent(data.file)}` };
}
/** 웹 방식: 브라우저가 내려받기로 저장한다. 파일은 이 컴퓨터에서 만든 것이다 */
let lastUrl = null;
function download(blob) {
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(blob);
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  const name = project.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim() || '슬라이드';
  const file = `${name}_${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.${blob.type === 'text/html' ? 'html' : 'mp4'}`;
  Object.assign(document.createElement('a'), { href: lastUrl, download: file }).click();
  return { file, url: lastUrl };
}
$('open').hidden = WEB;

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const html = e.target.kind.value === 'html';
  if (!html && !window.VideoEncoder) return fail('이 브라우저는 영상을 만들 수 없습니다. 크롬이나 엣지에서 이 페이지를 여세요.');
  const options = { height: Number(e.target.size.value), music: e.target.music.checked };
  const my = (job = { cancelled: false });
  fail('');
  view('working');
  try {
    const { blob, skipped } = await (html ? renderHtml : render)(options, (v, text) => {
      $('bar').value = v;
      $('status').textContent = text;
      document.title = `${Math.round(v * 100)}% 내보내는 중`;
    }, () => { if (my.cancelled) throw new Error('cancelled'); });
    const data = await (WEB ? download : keep)(blob);
    $('saved').textContent = `${WEB ? '브라우저의 다운로드 폴더에' : "'내보내기' 폴더에"} 저장했습니다: ${data.file} (${(blob.size / 1e6).toFixed(0)}MB)${skipped ? ` 열 수 없는 사진 ${skipped}장은 뺐습니다.` : ''}`;
    $(html ? 'view' : 'result')[html ? 'href' : 'src'] = data.url;
    document.title = '내보내기 완료';
    view('done');
  } catch (err) {
    document.title = '내보내기';
    view('form');
    if (err.message !== 'cancelled') { console.error(err); fail(err.message === 'Failed to fetch' ? OFFLINE : `파일을 만들지 못했습니다.\n${err.message}`); }
  } finally {
    job = null;
  }
});
$('form').kind.onchange = () => { $('hint').textContent = HINTS[$('form').kind.value]; };
$('form').kind.onchange();
$('cancel').onclick = () => { if (job) job.cancelled = true; };
$('again').onclick = () => { $('result').removeAttribute('src'); view('form'); };
$('open').onclick = () => fetch('api/export/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => fail('폴더를 열지 못했습니다.'));
addEventListener('beforeunload', (e) => { if (job) e.preventDefault(); });

(async () => {
  try {
    const from = params.get('project');
    if (from) $('back').href = `admin.html?project=${encodeURIComponent(from)}${params.get('show') ? `#${encodeURIComponent(params.get('show'))}` : ''}`;
    project = await fetchSlides(params.get('show'));
    await measureVoices(project.list);
    $('title').textContent = project.title;
    if (!project.list.length) return fail('이 폴더에는 내보낼 화면이 없습니다.');
    $('info').textContent = `화면 ${project.list.length}장, 길이 약 ${clock(timeline(project.list).total / 1000)}. 스타일과 시간은 편집 화면에서 정한 그대로 들어갑니다.`;
    $('musicRow').hidden = !project.list.some((s) => s.playMusic || s.voice || s.settings.sfx);
    view('form');
    const first = project.list[0];
    const shown = planItem(first, true);
    drawSlide(ctx, await prepare(shown), settledAt(shown));
  } catch (e) { fail(e.message); }
})();
