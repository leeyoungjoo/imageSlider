'use strict';
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const PREVIEW = params.has('preview');
pictureSize = PREVIEW ? 1100 : 2560;

const stage = $('stage');
const music = $('music');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const loadSlides = () => fetchSlides(params.get('show'), { keepEmpty: PREVIEW, calm: still.matches });

let slides = [];      // 모든 등록 폴더의 슬라이드를 이은 것. 각각 settings, playMusic 을 가진다
let index = -1;
let target = 0;       // 불러오는 중이라도 연달아 누른 만큼 이동하기 위한 목표
let now = null;       // 지금 화면 { item, root, t, photo, sounds, voice }
let before = null;    // 전환이 끝날 때까지 남아 있는 앞 화면
let paused = false;
let muted = false;
let started = false;
let ticket = 0;       // 늦게 끝난 이동을 무시하기 위한 번호
let moving = false;   // 다음 화면을 준비하는 중
let demo = params.has('demo'); // 관리자에서 모션을 바꿨을 때 앞 화면부터 넘김까지 짧게 보여 준다

/* ---------- 움직임을 화면에 적용 ---------- */

const px = (v) => `${v.toFixed(2)}px`;
function setStyle(node, key, value) {
  const seen = (node.seen ??= {});
  if (seen[key] !== value) { seen[key] = value; node.style[key] = value; }
}
function pose(view, env) {
  for (const l of view.item.layers) {
    const p = poseOf(l, view.item, view.t, env);
    setStyle(l.el, 'translate', `${px(p.x)} ${px(p.y)}`);
    setStyle(l.el, 'rotate', `${p.r.toFixed(3)}deg`);
    setStyle(l.el, 'scale', `${p.sx.toFixed(4)} ${p.sy.toFixed(4)}`);
    setStyle(l.el, 'opacity', (p.o * l.base).toFixed(3));
    if (p.wipe !== undefined) { const left = `${((1 - p.wipe) * 100).toFixed(1)}%`; setStyle(l.el, 'clipPath', l.el.classList.contains('down') ? `inset(0 0 ${left} 0)` : `inset(0 ${left} 0 0)`); }
    if (l.kind === 'frame' && view.photo) {
      const c = photoCamera(view.item, progressOf(view.item, view.t));
      setStyle(view.photo, 'transform', `translate(${(c.x * 100).toFixed(3)}%, ${(c.y * 100).toFixed(3)}%) scale(${(c.s + p.inner).toFixed(4)})`);
    }
  }
}
function placeRoot(root, st = {}, z = 1) {
  const { x = 0, y = 0, s = 1, ry = 0, o = 1, blur = 0, smear = 0 } = st;
  root.style.zIndex = z;
  root.style.transformOrigin = st.hinge ? '0 50%' : '';
  root.style.transform = x || y || ry || s !== 1 ? `translate(${px(x)}, ${px(y)}) rotateY(${ry.toFixed(3)}deg) scale(${s.toFixed(4)})` : '';
  root.style.opacity = o;
  root.style.clipPath = st.clip !== undefined ? `path('${st.clip || 'M0 0'}')` : '';
  root.style.filter = smear > 0.3 ? 'url(#smear)' : blur > 0.1 ? `blur(${px(blur)})` : '';
  if (smear > 0.3) document.querySelector('#smear feGaussianBlur').setAttribute('stdDeviation', `${smear.toFixed(1)} 0`);
}
function draw() {
  const { item, t } = now;
  const beats = item.s.settings.beat && !paused && !music.paused ? beatsBy.get(item.s.playMusic) : null;
  const pulse = Array.isArray(beats) ? pulseAt(beats, music.currentTime) : 0;
  if (before && t >= item.enter) dropBefore();
  const tr = before && transitionAt(before.item, item, t / item.enter);
  pose(now, { pulse, morph: tr?.morphB });
  if (!tr) return;
  pose(before, { pulse, morph: tr.morphA, leave: tr.leave });
  placeRoot(before.root, tr.a, tr.top === 'a' ? 2 : 0);
  placeRoot(now.root, tr.b, 1);
}
function dropBefore() {
  before?.root.remove();
  before = null;
  if (now) placeRoot(now.root);
}

/* ---------- 시계 ---------- */

let last = performance.now();
function tick(time) {
  const dt = Math.min(document.hidden ? 1500 : 200, Math.max(0, time - last));
  last = time;
  if (!now || !started) return;
  // 멈춤 중에도 등장하던 움직임은 제자리를 찾을 때까지 마친다
  if (!paused || now.t < settledAt(now.item)) {
    now.t += dt;
    if (before) before.t += dt;
    draw();
    playSounds();
    // 다음 사진은 움직임이 잦아든 뒤에 미리 읽는다
    if (!now.ahead && now.t >= Math.min(settledAt(now.item), now.item.enter + now.item.hold - 1200)) {
      now.ahead = true;
      const after = slides[(index + 1) % slides.length];
      if (after.src) getPicture(after.src).catch(() => {});
      getNear(after);
    }
  }
  mixSound(dt / 1000);
  if (!paused && !moving && now.t >= now.item.enter + now.item.hold) {
    if (index === slides.length - 1 && !slides[index].settings.loop) return setPaused(true);
    demo = false;
    go(index + 1);
  }
}
(function loop(time) { requestAnimationFrame(loop); if (time) tick(time); })();
// 다른 탭을 보는 동안에도 순서는 계속 진행한다
setInterval(() => { if (document.hidden) tick(performance.now()); }, 500);

/* ---------- 이동 ---------- */

async function go(to, { keep = null } = {}) {
  if (!slides.length) return;
  const my = ++ticket;
  moving = true;
  const forward = to >= index;
  let n = to;
  target = to;
  if (n >= slides.length) {
    // 한 바퀴 돌 때마다 다시 읽어 새로 넣은 사진과 고친 설명을 반영한다
    try {
      const fresh = await loadSlides();
      await measureVoices(fresh.list);
      if (my !== ticket) return;
      if (fresh.list.length) { slides = fresh.list; pictures.clear(); prepareSound(); }
    } catch {}
    if (my !== ticket) return;
    n = 0;
  }
  if (n < 0) n = slides.length - 1;

  target = n;
  const s = slides[n];
  let picture = null;
  const near = await getNear(s);
  if (my !== ticket) return;
  if (s.src) {
    try {
      picture = await getPicture(s.src);
    } catch {
      if (my !== ticket) return;
      console.warn('사진을 열 수 없어 건너뜁니다:', s.src);
      s.broken = true;
      if (slides.every((x) => x.broken)) return say('열 수 있는 사진이 없습니다.');
      return go(forward ? n + 1 : n - 1);
    }
    if (my !== ticket) return;
  }
  dropBefore();
  const root = build(s, picture, near);
  root.style.visibility = 'hidden';
  stage.append(root);
  fitText(root);
  const first = !now || keep !== null;
  const item = attach(planItem(s, first), root);
  if (now) item.flow = (now.item.flow || 0) + (first ? 0 : now.t); // 흐르는 배경이 앞 화면에 이어지도록 지나온 시간을 넘긴다
  if (first) now?.root.remove(); else before = now;
  now?.voice?.pause();
  playMusic(s);
  const beats = beatsBy.get(s.playMusic);
  if (s.settings.beat && Array.isArray(beats) && !music.paused) item.hold = snapHold(beats, music.duration, music.currentTime, item.enter, item.hold);
  now = { item, root, t: keep ?? 0, photo: root.querySelector('.photo canvas'), voice: null, sounds: PREVIEW || keep !== null ? [] : [...sfxOf(item, first), ...(s.voice ? [{ at: item.enter, voice: s.voice }] : [])] };
  if (demo && first) { now.t = settledAt(item); item.hold = now.t - item.enter + 700; }
  index = n;
  moving = false;
  draw();
  root.style.visibility = '';
  $('count').textContent = `${n + 1} / ${slides.length}`;
  if (PREVIEW) parent.postMessage({ type: 'slide', index: n }, location.origin);
}

function setPaused(v) {
  paused = v;
  document.querySelector('[data-do=toggle]').textContent = v ? '재생' : '멈춤';
  if (v) { music.pause(); now?.voice?.pause(); wake(); return; }
  if (now?.voice && !now.voice.ended) now.voice.play().catch(() => {});
  if (slides[index]) playMusic(slides[index]);
}

/* ---------- 소리 ---------- */

const beatsBy = new Map(); // 음악 경로 → 박자 목록 (분석이 끝나기 전에는 약속)
let duck = 1;
let speaker = null;
const effects = {};
function prepareSound() {
  if (PREVIEW) return;
  for (const s of slides) {
    if (!s.settings.beat || !s.playMusic || beatsBy.has(s.playMusic)) continue;
    beatsBy.set(s.playMusic, findBeats(media(s.playMusic)).catch((e) => { console.warn('박자를 찾지 못했습니다:', e); return []; }).then((b) => beatsBy.set(s.playMusic, b)));
  }
}
function playSounds() {
  while (now.sounds.length && now.sounds.some((x) => x.at <= now.t)) {
    const i = now.sounds.findIndex((x) => x.at <= now.t);
    const [x] = now.sounds.splice(i, 1);
    if (x.voice) {
      now.voice = Object.assign(new Audio(media(x.voice)), { muted });
      if (!paused) now.voice.play().catch((e) => console.warn('음성을 재생하지 못했습니다:', e));
    } else if (!muted && now.t - x.at < 300) {
      speaker ??= new AudioContext();
      if (!effects[x.type]) {
        const data = makeSfx(x.type, speaker.sampleRate);
        effects[x.type] = speaker.createBuffer(1, data.length, speaker.sampleRate);
        effects[x.type].copyToChannel(data, 0);
      }
      const gain = new GainNode(speaker, { gain: x.gain * SFX_LEVEL });
      gain.connect(speaker.destination);
      speaker.resume();
      const src = new AudioBufferSourceNode(speaker, { buffer: effects[x.type] });
      src.connect(gain);
      src.start();
    }
  }
}
/** 덕킹: 설명 음성이 나오는 동안 배경음악을 낮춘다 */
function mixSound(seconds) {
  const talking = now.voice && !now.voice.paused && !now.voice.ended;
  duck = duckStep(duck, talking ? DUCK : 1, seconds);
  // 반복하지 않는 슬라이드는 마지막에 음악도 서서히 잦아든다
  const { s, enter, hold } = now.item;
  const ending = !s.settings.loop && index === slides.length - 1 ? clamp((enter + hold - now.t) / 2500) : 1;
  music.volume = clamp(s.settings.volume / 100 * duck * ending);
}

function playMusic(s) {
  if (PREVIEW) return;
  music.muted = muted;
  const src = s.playMusic ? media(s.playMusic) : '';
  if (music.dataset.src !== src) {
    music.dataset.src = src;
    if (src) music.src = src; else { music.pause(); music.removeAttribute('src'); }
  }
  // 브라우저가 자동 소리를 막으면 첫 클릭 때 다시 시도한다
  if (src && !paused && music.paused) music.play().catch(() => addEventListener('pointerdown', () => !paused && music.play().catch(() => {}), { once: true }));
}

/* ---------- 조작 ---------- */

const actions = {
  prev: () => go(target - 1),
  next: () => go(target + 1),
  toggle: () => setPaused(!paused),
  mute() {
    music.muted = muted = !muted;
    if (now?.voice) now.voice.muted = muted;
    document.querySelector('[data-do=mute]').textContent = muted ? '소리 켜기' : '소리 끄기';
  },
  full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  },
};
$('controls').addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  actions[b.dataset.do]();
  if (e.detail) b.blur(); // 마우스로 누른 뒤에는 조작판이 다시 숨도록
});
addEventListener('keydown', (e) => {
  if (!started || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  const map = { ArrowLeft: 'prev', PageUp: 'prev', ArrowRight: 'next', PageDown: 'next', ' ': 'toggle', KeyM: 'mute', KeyF: 'full' };
  const act = map[e.key] || map[e.code];
  if (act) { e.preventDefault(); actions[act](); }
});

let idle = 0;
function wake() {
  document.body.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.add('idle'), 2500);
}
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, wake);

function resize() {
  const ratio = Math.min(2.4, Math.max(1.25, innerWidth / innerHeight));
  const w = Math.round(H * ratio);
  const k = Math.min(innerWidth / w, innerHeight / H);
  stage.style.width = `${w}px`;
  stage.style.transform = `scale(${k}) translate(-50%, -50%)`;
  const sharper = k * devicePixelRatio > screenScale * 1.15;
  screenScale = Math.max(0.5, k * devicePixelRatio);
  if (w !== W || sharper) { W = w; if (index >= 0) go(index, { keep: now.t }); }
}
addEventListener('resize', resize);

/** 관리자의 음악 편집이 묻는다: 이 폴더를 끝까지 재생하는 시간(초) */
window.showLength = () => slides.filter((s) => s.src || s.title || s.sub).reduce((sum, s, i) => { const p = planItem(s, !i); return sum + p.enter + p.hold; }, 0) / 1000;

function say(text) {
  const m = $('message');
  m.replaceChildren(text);
  if (!PREVIEW && !BUNDLE) m.append(Object.assign(document.createElement('a'), { href: params.get('project') ? `admin.html?project=${encodeURIComponent(params.get('project'))}` : './', textContent: params.get('project') ? '편집 화면 열기' : '프로젝트 목록 열기' }));
  m.hidden = false;
}

if (PREVIEW) {
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'go') return;
    if (e.data.hold !== undefined && e.data.hold !== paused) setPaused(e.data.hold);
    if (e.data.index !== undefined && e.data.index !== target) go(e.data.index);
  });
}

(async () => {
  document.body.classList.add('waiting');
  document.body.classList.toggle('preview', PREVIEW);
  resize();
  try {
    await loadFonts();
    const { title, list } = await loadSlides();
    await measureVoices(list);
    slides = list;
    if (PREVIEW) parent.postMessage({ type: 'length', seconds: showLength() }, location.origin);
    document.title = title;
    if (!list.length) return say(params.get('show') ? '이 폴더에는 보여줄 사진이 없습니다.' : '등록된 폴더가 없거나 비어 있습니다.');
    const begin = () => {
      started = true;
      if (params.has('hold')) setPaused(true);
      $('start').hidden = true;
      document.body.classList.remove('waiting');
      wake();
      prepareSound();
      last = performance.now();
      go(Math.min(Math.max(0, Number(params.get('at')) || 0), list.length - 1));
    };
    if (PREVIEW || params.has('auto')) return begin();
    $('startTitle').textContent = title;
    $('startInfo').textContent = `화면 ${list.length}장${list.some((s) => s.playMusic) ? ', 배경음악 있음' : ''}`;
    $('start').hidden = false;
    $('startButton').onclick = () => { actions.full(); begin(); };
    $('startButton').focus();
    list[0].src && getPicture(list[0].src).catch(() => {});
    getNear(list[0]);
  } catch (e) {
    say(e.message === 'Failed to fetch' ? '서버에 연결할 수 없습니다. 시작.bat 창이 켜져 있는지 확인하세요.' : e.message);
  }
})();
