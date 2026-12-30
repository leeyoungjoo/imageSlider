'use strict';
// 소리: 박자 찾기(미키마우징), 효과음, 덕킹

const BEAT_RATE = 11025;

/** 음악 파일에서 박자 시각(초) 목록을 찾는다. 뚜렷한 박자가 없으면 빈 목록 */
async function findBeats(url) {
  const data = await (await fetch(url)).arrayBuffer();
  const sound = await new OfflineAudioContext(1, 1, BEAT_RATE).decodeAudioData(data);
  const wave = sound.getChannelData(0).slice();
  // 계산이 0.5초쯤 걸리므로 화면이 멈칫하지 않게 따로 돌린다. 안 되는 환경에서는 바로 계산한다
  try {
    return await new Promise((done, stop) => {
      const code = `const TAU = Math.PI * 2;${beatsOf}\nonmessage = (e) => postMessage(beatsOf(e.data, ${BEAT_RATE}));`;
      const link = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      const worker = new Worker(link);
      const end = (fn) => (v) => { worker.terminate(); URL.revokeObjectURL(link); fn(v); };
      worker.onmessage = end((e) => done(e.data));
      worker.onerror = end(stop);
      worker.postMessage(wave);
    });
  } catch { return beatsOf(wave, BEAT_RATE); }
}

function beatsOf(wave, rate) {
  const hop = Math.round(rate / 86), fps = rate / hop;
  const n = Math.floor(wave.length / hop);
  if (n < fps * 4) return [];
  // 1) 낮은 소리(북·베이스)와 높은 소리(심벌·현)가 갑자기 커지는 순간
  const onset = new Float32Array(n);
  let low = 0, lastLow = 0, lastHigh = 0;
  const k = 1 - Math.exp(-TAU * 160 / rate);
  for (let i = 0; i < n; i++) {
    let a = 0, b = 0;
    for (let j = i * hop; j < (i + 1) * hop; j++) { low += k * (wave[j] - low); a += low * low; const h = wave[j] - low; b += h * h; }
    a = Math.log(1e-5 + a / hop); b = Math.log(1e-5 + b / hop);
    if (i) onset[i] = Math.max(0, a - lastLow) * 1.3 + Math.max(0, b - lastHigh);
    lastLow = a; lastHigh = b;
  }
  const smooth = onset.map((_, i) => (onset[i - 1] || 0) * 0.25 + onset[i] * 0.5 + (onset[i + 1] || 0) * 0.25);
  let mean = 0, dev = 0;
  for (const v of smooth) mean += v / n;
  for (const v of smooth) dev += (v - mean) ** 2 / n;
  dev = Math.sqrt(dev);
  if (dev < 1e-4) return [];
  const o = smooth.map((v) => (v - mean) / dev);
  // 2) 빠르기: 분당 70~160박 가운데 가장 잘 되풀이되는 간격
  let period = 0, best = 0;
  for (let lag = Math.round(fps * 60 / 160); lag <= Math.round(fps * 60 / 70); lag++) {
    let sum = 0;
    for (let i = lag; i < n; i++) sum += o[i] * o[i - lag];
    const score = sum / (n - lag) * Math.exp(-0.5 * (Math.log2(60 * fps / lag / 108) / 0.7) ** 2);
    if (score > best) { best = score; period = lag; }
  }
  if (!period || best < 0.03) return [];
  // 3) 그 간격을 지키면서 소리가 커지는 순간을 지나는 길을 고른다
  const score = new Float32Array(n), prev = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    let top = 0, from = -1;
    for (let j = Math.max(0, i - 2 * period); j <= i - Math.ceil(period / 2); j++) {
      const v = score[j] - 90 * Math.log((i - j) / period) ** 2;
      if (v > top) { top = v; from = j; }
    }
    score[i] = o[i] + top;
    prev[i] = from;
  }
  let at = n - 1;
  for (let i = Math.max(0, n - period); i < n; i++) if (score[i] > score[at]) at = i;
  const beats = [];
  for (; at >= 0; at = prev[at]) beats.push(Math.round(at / fps * 1000) / 1000);
  return beats.reverse();
}

/** pos(초) 바로 앞 박자에서 얼마나 지났는지로 0~1 의 맥박을 만든다 */
function pulseAt(beats, pos) {
  if (!beats?.length || !(pos >= beats[0])) return 0;
  let lo = 0, hi = beats.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (beats[m] <= pos) lo = m; else hi = m - 1; }
  // 0.07초에 걸쳐 부풀고 천천히 가라앉는다. 앞 박자의 남은 힘에서 이어져 튀지 않는다
  const at = (i) => { const d = pos - beats[i]; return Math.exp(-Math.max(0, d - 0.07) * 5); };
  const rise = Math.min(1, (pos - beats[lo]) / 0.07);
  return at(lo) * rise + (lo ? at(lo - 1) : 0) * (1 - rise);
}

/** 화면이 박자에 맞춰 넘어가도록 머무는 시간을 조금(최대 0.6초) 조절한다. 시간은 ms, startPos 는 화면이 시작될 때의 음악 위치(초) */
function snapHold(beats, duration, startPos, enter, hold) {
  if (!beats?.length || !duration) return hold;
  const end = (startPos + (enter + hold) / 1000) % duration;
  let gap = Infinity;
  for (const b of beats) if (Math.abs(b - end) < Math.abs(gap)) gap = b - end;
  return Math.abs(gap) <= 0.6 ? Math.max(1000, hold + gap * 1000) : hold;
}

/* ---------- 효과음: 파일 없이 계산해서 만든다 ---------- */

function makeSfx(type, rate) {
  const seconds = { whoosh: 0.6, pop: 0.16, thud: 0.3, sparkle: 0.5 }[type];
  const out = new Float32Array(Math.round(seconds * rate));
  let seed = 7, low = 0, band = 0, phase = 0;
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length;
    if (type === 'whoosh') {
      const f = 2 * Math.sin(Math.PI * (300 + 2400 * Math.sin(Math.PI * t) ** 2) / rate);
      low += f * band;
      band += f * (noise() - low - 0.7 * band);
      out[i] = band * Math.sin(Math.PI * t) ** 2 * 0.5;
    } else if (type === 'pop') { phase += TAU * (380 + 620 * t) / rate; out[i] = Math.sin(phase) * Math.exp(-5 * t) * Math.min(1, i / 60) * 0.5; } else if (type === 'thud') {
      phase += TAU * (55 + 75 * Math.exp(-7 * t)) / rate;
      out[i] = (Math.sin(phase) + noise() * 0.12 * Math.exp(-30 * t)) * Math.exp(-5.5 * t) * Math.min(1, i / 40) * 0.8;
    } else { phase += TAU * (t < 0.18 ? 1568 : t < 0.36 ? 2093 : 2637) / rate; out[i] = Math.sin(phase) * Math.exp(-3.5 * t) * Math.exp(-6 * (t % 0.18)) * 0.22; }
  }
  return out;
}

/** 화면 한 장에서 효과음이 나는 때(ms). 움직임이 닿는 순간과 맞춘다 */
function sfxOf(item, first) {
  if (!item.s.settings.sfx) return [];
  const list = [];
  if (!first && item.transition !== 'fade' && item.transition !== 'match') list.push({ at: Math.max(0, item.enter / 2 - 300), type: 'whoosh', gain: 0.55 });
  const zero = item.enter * 0.35;
  if (item.entrance === 'drop' && !item.carried && item.frame && !item.frame.flush) list.push({ at: zero + 60 + LENGTH.drop * 0.42, type: 'thud', gain: 0.8 });
  if (item.entrance === 'pop') list.push({ at: zero + 180, type: 'pop', gain: 0.6 });
  const deco = item.layers.filter((l) => l.kind === 'deco');
  if (deco.length && item.entrance !== 'none') list.push({ at: zero + 540, type: 'sparkle', gain: 0.5 });
  return list;
}

/* ---------- 덕킹: 설명 음성이 나올 때 배경음악을 낮춘다 ---------- */

const DUCK = 0.2;
const SFX_LEVEL = 0.5;
/** 목표 크기로 부드럽게 다가간다. 낮출 때는 빠르게(0.12초), 되돌릴 때는 천천히(0.6초) */
const duckStep = (now, target, seconds) => now + (target - now) * (1 - Math.exp(-seconds / (target < now ? 0.12 : 0.6)));

/** 사진과 이름이 같은 음성의 길이를 재어, 말이 끝나기 전에 넘어가지 않게 한다 */
async function measureVoices(list) {
  await Promise.all(list.filter((s) => s.voice).map((s) => new Promise((done) => {
    const a = new Audio();
    const end = () => { clearTimeout(limit); if (Number.isFinite(a.duration)) s.voiceMs = a.duration * 1000; else s.voice = null; done(); };
    const limit = setTimeout(end, 8000);
    a.onloadedmetadata = a.onerror = end;
    a.preload = 'metadata';
    a.src = media(s.voice);
  })));
}
