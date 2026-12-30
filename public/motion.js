'use strict';
// 모션 엔진. "몇 초에 무엇이 어디에 있는가"를 계산만 한다.
// 재생 화면은 이 값을 화면 요소에, 내보내기는 같은 값을 캔버스에 적용하므로 둘의 움직임이 똑같다.

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

/* ---------- 이징 ---------- */

const EASES = {
  linear: (x) => x,
  easeIn: (x) => x ** 3,
  easeOut: (x) => 1 - (1 - x) ** 3,
  easeInOut: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2),
  spring: (x) => (x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(11 * x)),
  // 스피드 램프: 느리게 머물다 순식간에 지나가고 다시 느려진다
  ramp: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - (2 - 2 * x) ** 5 / 2),
};
const ease = (name, x) => EASES[name](clamp(x));

/* ---------- 모션 묶음: [카메라, 등장, 이징, 전환] ---------- */

const PACKS = {
  calm: [['kenburns', 'stagger', 'easeInOut', 'fade'], ['drift', 'fade', 'easeInOut', 'match'], ['kenburns', 'stagger', 'easeOut', 'fade'], ['parallax', 'fade', 'easeInOut', 'match']],
  cinematic: [['parallax', 'stagger', 'easeInOut', 'gallery'], ['dolly', 'fade', 'easeInOut', 'match'], ['kenburns', 'cascade', 'easeOut', 'ink'], ['parallax', 'stagger', 'easeOut', 'dolly'], ['drift', 'cascade', 'easeInOut', 'iris']],
  lively: [['drift', 'pop', 'spring', 'spring'], ['parallax', 'drop', 'easeOut', 'cascade'], ['kenburns', 'fly', 'easeOut', 'wipe'], ['drift', 'pop', 'spring', 'zoom'], ['parallax', 'drop', 'easeOut', 'ink'], ['kenburns', 'pop', 'spring', 'turn']],
  trendy: [['kenburns', 'cascade', 'ramp', 'whip'], ['dolly', 'fly', 'easeOut', 'cascade'], ['parallax', 'stagger', 'ramp', 'gallery'], ['kenburns', 'pop', 'spring', 'dolly'], ['drift', 'cascade', 'ramp', 'whip']],
  none: [['none', 'none', 'linear', 'fade']],
};
PACKS.auto = [PACKS.cinematic[0], PACKS.lively[1], PACKS.calm[1], PACKS.trendy[0], PACKS.cinematic[2], PACKS.lively[0], PACKS.cinematic[3],
  PACKS.lively[2], PACKS.trendy[1], PACKS.cinematic[1], PACKS.lively[5], PACKS.trendy[2], PACKS.lively[4], PACKS.calm[0]];

/** 자동일 때 묶음 대신 쓰는, 그 스타일만의 움직임 */
const OWN = { flowerglass: [['kenburns', 'stagger', 'easeOut', 'match']], flora2: [['kenburns', 'stagger', 'easeOut', 'cascade']], modernglass: [['kenburns', 'stagger', 'easeOut', 'spring']], springday: [['kenburns', 'stagger', 'easeOut', 'spring']], summerday: [['kenburns', 'stagger', 'easeOut', 'push']], fallday: [['kenburns', 'stagger', 'easeOut', 'cascade']], winterday: [['kenburns', 'stagger', 'easeOut', 'glide']], cinema2: [['kenburns', 'stagger', 'easeOut', 'push']], cinema1: [['kenburns', 'stagger', 'easeOut', 'dolly']], trip: [['kenburns', 'stagger', 'easeOut', 'glide']], award: [['kenburns', 'stagger', 'easeInOut', 'iris']], film: [['kenburns', 'stagger', 'easeOut', 'push']], postcard: [['kenburns', 'stagger', 'easeOut', 'glide']], photobook2: [['kenburns', 'stagger', 'easeInOut', 'gallery']], photobook: [['kenburns', 'stagger', 'easeOut', 'turn']], neon2: [['kenburns', 'stagger', 'ramp', 'whip']], neon: [['kenburns', 'stagger', 'easeOut', 'dolly']], office: [['kenburns', 'stagger', 'easeInOut', 'push']], retropop2: [['kenburns', 'stagger', 'easeOut', 'zoom']], journal: [['kenburns', 'stagger', 'easeOut', 'turn']], retropop: [['kenburns', 'stagger', 'easeOut', 'iris']], aurora: [['kenburns', 'stagger', 'easeInOut', 'fade']], flora: [['kenburns', 'stagger', 'easeOut', 'wipe']], sunspace: [['kenburns', 'stagger', 'easeInOut', 'iris']], sunmusic: [['kenburns', 'stagger', 'easeInOut', 'cascade']], sundraw: [['kenburns', 'stagger', 'easeInOut', 'ink']], oldphoto: [['drift', 'grow', 'easeInOut', 'album']], sunstudy: [['kenburns', 'stagger', 'easeInOut', 'turn']], suncamp: [['kenburns', 'stagger', 'easeInOut', 'push']], party: [['drift', 'glide', 'easeOut', 'glide']] };

/** 관리자에서 고른 값이 있으면 그것을, 자동이면 묶음의 값을 쓴다 */
function recipeFor(settings, i, calm = false, style = '') {
  const pack = (settings.motion === 'auto' && OWN[style]) || PACKS[settings.motion] || PACKS.auto;
  const [camera, entrance, easing, transition] = pack[i % pack.length];
  const use = (key, value) => (settings[key] && settings[key] !== 'auto' ? settings[key] : value);
  // 움직임 줄이기를 켠 컴퓨터에서는 자동일 때 서서히 나타나기만 한다
  if (calm && settings.motion === 'auto') return { camera: use('camera', 'none'), entrance: use('entrance', 'fade'), easing: use('easing', 'easeInOut'), transition: use('transition', 'fade') };
  return {
    camera: settings.zoom === false && (!settings.camera || settings.camera === 'auto') ? 'none' : use('camera', camera),
    entrance: use('entrance', entrance), easing: use('easing', easing), transition: use('transition', transition),
  };
}

/* ---------- 층 나누기 ---------- */

const PINNED = /\b(tape|clip|no|wear)\b/;
/** 화면을 배경·판·사진·장식·글로 나누고 원래 위치를 재어 둔다. 움직이기 전에 불러야 한다 */
function layersOf(root) {
  const found = [];
  const add = (node, kind, i = 0) => found.push({ el: node, kind, i });
  let deco = 0, floats = 0, friends = 0, drifts = 0;
  for (const node of root.children) {
    const cls = node.className;
    if (/\b(bg|backdrop)\b/.test(cls)) add(node, 'bg', /\bdrift\b/.test(cls) ? drifts++ : 0);
    else if (/\brule\b/.test(cls)) add(node, 'rule');
    else if (/\bpen\b/.test(cls)) { add(node, 'pen'); Object.assign(found.at(-1), { from: Number(node.dataset.from), n: Number(node.dataset.n), total: Number(node.dataset.total) }); }
    else if (node.classList.contains('text')) {
      for (const part of node.querySelectorAll('.title, .sub')) {
        add(part, part.classList.contains('title') ? 'title' : 'sub');
      }
    } else if (node.classList.contains('photo') || node.querySelector('.photo')) add(node, 'frame');
    else if (/\bfriend\b/.test(cls)) add(node, 'float', 2 + friends++); // 캐릭터는 왼쪽부터 차례로 나온다
    else if (/\bfloat\b/.test(cls)) add(node, 'float', floats++);
    else if (PINNED.test(cls)) add(node, 'pin', deco++);
    else if (/\bover\b/.test(cls)) add(node, 'deco', deco++);
    else add(node, 'block');
  }
  const box = root.getBoundingClientRect();
  const k = box.width / W || 1;
  for (const l of found) {
    const r = l.el.getBoundingClientRect();
    Object.assign(l, { x: (r.left - box.left) / k, y: (r.top - box.top) / k, w: r.width / k, h: r.height / k });
    l.cx = l.x + l.w / 2;
    l.cy = l.y + l.h / 2;
    l.base = Number(getComputedStyle(l.el).opacity);
  }
  const frame = found.find((l) => l.kind === 'frame');
  // 화면 끝에 붙은 사진을 통째로 움직이면 틈이 보이므로 틀은 두고 안쪽만 움직인다
  if (frame) frame.flush = frame.x < 12 || frame.y < 12 || frame.x + frame.w > W - 12 || frame.y + frame.h > H - 12;
  // 글자가 적힌 종이는 글자가 움직이지 않도록 그대로 두고 안의 사진만 움직인다
  if (frame?.el.querySelector('.text')) frame.flush = frame.still = true;
  return found;
}

/* ---------- 카메라: 화면이 머무는 동안의 움직임 ---------- */

/** 카메라 속도. 이즈 계열은 중간에 멈춘 듯 보이지 않도록 등속과 섞는다 */
function cameraProgress(name, u) {
  const x = clamp(u);
  if (name === 'ramp') return x + 0.8 * Math.sin(TAU * x) / TAU; // 빠르게 → 느리게 → 빠르게
  if (name === 'linear') return x;
  return mix(x, ease(name === 'spring' ? 'easeOut' : name, x), 0.45);
}

/** 거리(깊이)별 이동량. 먼 배경은 반대로, 가까운 장식은 더 많이 움직인다. 글자는 언제나 제자리에 있다 */
const DEPTH = { bg: -0.9, block: 0, float: -1.4, frame: 1, pin: 1, deco: 2.6, mark: 0, title: 0, sub: 0, rule: 0, pen: 0 };

function camera(kind, item, u, t) {
  const st = { x: 0, y: 0, s: 1, r: 0 };
  const way = item.order % 2 ? -1 : 1;
  const c = cameraProgress(item.easing, u);
  const depth = DEPTH[kind];
  if (item.camera === 'parallax') {
    st.x = way * mix(16, -16, c) * depth;
    st.y = mix(5, -5, c) * depth;
    if (kind === 'bg') st.s = 1.07;
  } else if (item.camera === 'drift') {
    // 슬로우 드리프트: 물 위에 뜬 듯 아주 천천히
    st.x = way * mix(-13, 13, u) * depth * 0.8;
    st.y = Math.sin(t / 1000 * 0.75) * 6 * depth;
    if (kind === 'frame' || kind === 'pin') st.r = way * mix(-0.35, 0.35, u);
    if (kind === 'bg') st.s = 1.06;
  } else if (item.camera === 'dolly') {
    // 돌리줌: 사진은 다가오는데 배경은 멀어진다 (홀수 화면은 반대)
    const p = way > 0 ? c : 1 - c;
    if (kind === 'bg') st.s = mix(1.13, 1, p);
    if (kind === 'frame' || kind === 'pin') st.s = mix(0.955, 1.02, p);
    if (kind === 'deco') st.s = mix(0.9, 1.12, p);
  } else if (item.camera === 'kenburns' && kind === 'bg') st.s = mix(1, 1.03, c);
  return st;
}

/** 틀 안에서 사진이 움직이는 정도. 얼굴이 잘리지 않도록 확대는 7% 이하 */
function photoCamera(item, u) {
  const c = cameraProgress(item.easing, u);
  const way = item.order % 4;
  let s = 1, px = 0, py = 0;
  if (item.camera === 'kenburns') {
    s = way % 2 ? mix(1.065, 1.005, c) : mix(1, 1.065, c);
    px = [0.6, -0.6, -0.6, 0.6][way];
    py = [0.3, -0.2, 0.3, -0.2][way];
  } else if (item.camera === 'parallax') { s = 1.045; px = (way % 2 ? 1 : -1) * mix(-0.85, 0.85, c); }
  else if (item.camera === 'dolly') s = way % 2 ? mix(1.05, 1, c) : mix(1, 1.05, c);
  else if (item.camera === 'drift') { s = 1.025; px = mix(-0.6, 0.6, u); }
  // px, py 는 확대로 생긴 여유(-1~1) 안에서만 움직이므로 틀에 빈 곳이 생기지 않는다
  return { s, x: px * (s - 1) / 2, y: py * (s - 1) / 2 };
}

/* ---------- 모티브: 배경의 도형, 선, 잎, 풍선, 무늬 ---------- */

/**
 * 화면이 머무는 동안 모티브마다 어울리는 방식으로 계속 움직이고, 박자가 오면 부풀며 튄다.
 * 함께 보여 주는 작은 사진(mini, card-back)은 박자에 튀지 않는다
 */
function motif(layer, item, ms, pulse) {
  const st = { x: 0, y: 0, r: 0, s: 1, sy: 1, o: 1 };
  const { kind } = layer;
  const has = (c) => layer.el.classList.contains(c);
  const hang = has('hang');
  if (!(kind === 'float' || kind === 'deco' || kind === 'bg' || (kind === 'block' && hang))) return st;
  if (has('mini') || has('veil') || has('backdrop')) return st;
  const alive = item.camera !== 'none' ? 1 : 0;
  const beat = alive || item.entrance !== 'none' ? pulse : 0;
  const t = ms / 1000;
  const wave = (seconds, shift = 0) => alive * Math.sin(TAU * t / seconds + layer.i * 2.1 + (item.order || 0) * 0.7 + shift);
  const side = layer.i % 2 ? 1 : -1;
  const half = Math.max(layer.w, layer.h, 1) / 2;
  if (has('pattern')) { // 무늬 한 칸(72px)마다 처음과 같아지므로 끝없이 흐른다
    st.x = st.y = alive * (t * 22 % 72) - 20 * beat;
    return st;
  }
  if (has('snap')) return st;
  if (has('twinkle')) return Object.assign(st, { s: 1 + 0.14 * wave(2.3) + 0.3 * beat, r: 8 * wave(4.6, 1), o: 0.78 + 0.22 * wave(1.9, 2) });
  if (has('paper')) return st;
  if (has('boil')) { // 손으로 한 장씩 그린 만화처럼 1초에 여섯 번 살짝 다르게 놓인다
    const k = Math.floor(t * 6), j = (n) => alive * (Math.abs(Math.sin((k + layer.i * 17) * n) * 43758.5453) % 1 - 0.5);
    return Object.assign(st, { x: 4 * j(12.9), y: 4 * j(78.2) - 10 * beat, r: 3 * j(37.7) + side * 4 * beat, s: 1 + 0.022 * j(93.9) + 0.09 * beat });
  }
  if (has('burst')) return Object.assign(st, { r: 2.2 * wave(13), s: 1 + 0.015 * beat });
  if (has('van')) return Object.assign(st, { y: 2.5 * wave(0.9) - 9 * beat, r: 0.25 * wave(1.3, 1) });
  if (has('wheel')) return st;
  if (has('blob')) return Object.assign(st, { x: 9 * wave(8), y: 7 * wave(6.4, 1), r: 0.35 * wave(9, 2), s: 1 + 0.012 * beat });
  if (has('drift')) { // 흐르는 그라데이션: 화면이 넘어가도 앞 화면에 이어서 흐른다
    const go = alive * (t + (item.flow || 0) / 1000);
    const turn = TAU * (go / [15, 12, 9.5][layer.i % 3] + [0.62, 0.12, 0.38][layer.i % 3]) * (layer.i % 2 ? -1 : 1);
    return Object.assign(st, { x: 620 * Math.cos(turn), y: 330 * Math.sin(turn), s: 1 + 0.03 * beat, o: 0.72 + 0.28 * Math.sin(turn * 1.3 + layer.i * 2) });
  }
  if (kind === 'bg') { // 번지는 색
    Object.assign(st, { x: 46 * wave(6), y: 34 * wave(5, 1.2), s: 1 + 0.12 * alive + 0.02 * wave(4.5) + 0.03 * beat });
    return st;
  }
  if (has('plane')) return Object.assign(st, { x: 18 * wave(7), y: 10 * wave(6, 1), s: 1 + 0.014 * beat });
  if (has('light')) return Object.assign(st, { x: 44 * wave(8), y: 10 * wave(6.4, 1), o: 0.86 + 0.14 * wave(4.6) - 0.16 * beat });
  if (has('shade')) return Object.assign(st, { x: 12 * wave(5.6), y: 8 * wave(4.8, 1), r: 2.6 * wave(5, 2) + 1.6 * beat, s: 1 + 0.02 * beat });
  if (has('glow')) { st.o = 0.55 + 0.15 * wave(2.4) + 0.3 * beat; return st; }
  if (hang) { // 위쪽은 붙어 있고 아래쪽만 늘었다 줄었다 한다
    st.sy = 1 + 0.045 * wave(2.8) + 0.1 * beat;
    st.y = layer.h / 2 * (st.sy - 1);
    return st;
  }
  if (has('sunup')) { // 해는 화면이 머무는 내내 천천히 떠오른다
    const up = alive ? 0.7 * ease('easeOut', ms / 3200) + 0.3 * clamp(ms / Math.max(1, item.enter + item.hold)) : 1;
    return Object.assign(st, { y: layer.h * 0.3 * (1 - up), s: 1 + 0.035 * beat + 0.008 * wave(3.6) });
  }
  if (has('ground') || has('tile') || has('still')) return st;
  if (has('sprouting') || has('dangle')) { // 뿌리나 매달린 곳을 축으로 살랑인다
    const top = has('dangle') ? -1 : 1, r = 2.4 * wave(3.6) + side * 3.2 * beat;
    return Object.assign(st, { r, x: top * Math.sin(r * Math.PI / 180) * layer.h / 2 });
  }
  if (has('rosette')) return Object.assign(st, { r: alive * side * t * 9, s: 1 + 0.07 * beat }); // 꽃무늬는 제자리에서 돈다
  if (has('globe')) return Object.assign(st, { r: alive * t * 1.8 }); // 발밑의 별은 내내 천천히 돈다
  if (has('neonray')) return st;
  if (has('airway')) return st;
  if (has('beam')) { // 천장에 매달린 조명이 무대를 천천히 훑는다
    const r = side * 5 + 9 * wave(9.5), a = r * Math.PI / 180;
    return Object.assign(st, { r, x: -Math.sin(a) * layer.h / 2, y: (Math.cos(a) - 1) * layer.h / 2, o: 0.72 + 0.14 * wave(4.3, 1) + 0.28 * beat });
  }
  if (has('glint')) return Object.assign(st, { x: 12 * wave(11), y: 14 * wave(9, 1), o: Math.min(1, 0.6 + 0.4 * wave(2.7) + 0.4 * beat) }); // 세 겹의 금가루가 번갈아 반짝인다
  if (has('bulbs')) return Object.assign(st, { o: Math.min(1, 0.64 + 0.36 * alive * Math.sin(TAU * t / 1.6 + (has('odd') ? Math.PI : 0)) + 0.4 * beat) }); // 전구가 하나 걸러 하나씩 켜진다
  if (has('laurel')) return Object.assign(st, { r: 0.7 * wave(5.2), s: 1 + 0.008 * wave(4.1, 1) + 0.022 * beat });
  if (has('prize')) return Object.assign(st, { y: 4 * wave(3.6), s: 1 + 0.1 * beat });
  if (has('sash')) return st;
  if (has('drape')) { // 가운데로 모여 있던 커튼이 걷히고, 걷힌 뒤에는 천천히 출렁인다
    const shut = alive * 340 * (1 - ease('easeInOut', clamp(ms / 1300)));
    return Object.assign(st, { x: (has('right') ? -1 : 1) * (shut + 9 * wave(5.2) + 12 * beat) });
  }
  if (has('downfall')) return Object.assign(st, { x: 12 * wave(6.3) + side * 10 * beat, y: alive * ((t + (item.flow || 0) / 1000) * (has('slow') ? 42 : 74) % H) }); // 화면 높이만큼 내려오면 처음과 같아져 끝없이 내린다
  if (has('tide')) return Object.assign(st, { x: (has('back') ? -1 : 1) * (44 * wave(7.5) + 22 * beat), y: 7 * wave(4.3, 1) - 8 * beat }); // 물결이 밀려왔다 밀려간다
  if (has('ball')) return Object.assign(st, { y: -34 * alive * Math.abs(Math.sin(t * 2.3)) - 16 * beat, r: 14 * wave(5.2) });
  if (has('flutter')) return Object.assign(st, { sx: 1 - 0.32 * alive * Math.abs(Math.sin(t * 5.2 + layer.i)), x: 22 * wave(6.7), y: 16 * wave(3.9, 1) - 16 * beat, r: 7 * wave(5.1, 2) }); // 나비가 날갯짓한다
  if (has('steamy')) return Object.assign(st, { y: -7 * wave(3.4) - 8 * beat, sx: 1 + 0.1 * wave(2.7, 1), o: 0.72 + 0.28 * wave(4.1) }); // 모락모락 오르는 김
  if (has('bench')) return Object.assign(st, { y: 2 * wave(4.2) + 2 - 9 * beat }); // 앞뒤 객석이 박자에 들썩인다
  if (has('awning')) { const sy = 1 + 0.05 * wave(3.1) + 0.16 * beat; return Object.assign(st, { sy, y: layer.h / 2 * (sy - 1) }); } // 차양 자락이 위를 축으로 하늘거린다
  if (has('filmrow')) return Object.assign(st, { x: (has('back') ? -1 : 1) * (alive * 150 * (clamp(ms / Math.max(1, item.enter + item.hold + 1500)) - 0.5) + 14 * beat) }); // 위아래 사진 줄이 엇갈려 흐른다
  if (has('needle')) return Object.assign(st, { r: 34 * wave(4.8) + 10 * wave(1.9, 1) + side * 24 * beat }); // 나침반 바늘
  if (has('feed')) return Object.assign(st, { [has('down') ? 'y' : 'x']: alive * -((t + (item.flow || 0) / 1000) * 46 % 80) }); // 필름 구멍 한 칸(80px)마다 처음과 같아져 끝없이 흐른다
  if (has('spool')) return Object.assign(st, { r: alive * (t + (item.flow || 0) / 1000) * 34, s: 1 + 0.05 * beat }); // 필름을 감는 릴
  if (has('kernel')) return Object.assign(st, { y: -46 * alive * Math.abs(Math.sin(t * 2.1 + layer.i * 1.7)) - 26 * beat, r: 26 * wave(2.6) }); // 톡톡 튀는 팝콘
  if (has('clapper')) { // 왼쪽 끝을 축으로 벌어져 있다가 박자에 탁 닫힌다
    const r = -(layer.w > 900 ? 1.1 : 11) * alive * (1 + 0.25 * wave(3.2)) * (1 - beat), a = r * Math.PI / 180;
    return Object.assign(st, { r, x: layer.w / 2 * (Math.cos(a) - 1), y: layer.w / 2 * Math.sin(a) });
  }
  if (has('jet')) { // 점선 길(420 × 80)을 따라 화면이 머무는 동안 천천히 날아간다
    const u = alive ? 0.06 + 0.86 * ease('easeInOut', clamp(ms / Math.max(1, item.enter + item.hold))) : 0.5;
    return Object.assign(st, { x: 420 * u, y: -320 * u * (1 - u) + 3 * wave(1.8), r: Math.atan2(-320 * (1 - 2 * u), 420) * 180 / Math.PI, s: 1 + 0.1 * beat });
  }
  if (has('breezy')) return Object.assign(st, { x: 9 * wave(7.5), y: 6 * wave(6.1, 1), r: 1.1 * wave(6.8, 2) + side * 1.5 * beat, s: 1 + 0.02 * beat }); // 덜 붙은 종이가 바람에 들썩인다
  if (has('silk')) return Object.assign(st, { x: 110 * wave(9.5) + side * 24 * beat, y: 18 * wave(6.2, 1), sy: 1 + 0.16 * wave(7.4, 2) + 0.12 * beat }); // 두 장이 엇갈려 흐르며 비단처럼 일렁인다
  if (has('neongrid')) return Object.assign(st, { s: 1.34 ** (alive * (t + (item.flow || 0) / 1000) / 2.6 % 1) }); // 한 칸(1.34배) 커지면 처음과 같아져 끝없이 다가온다
  if (has('neon')) { // 네온관은 제자리에서 미세하게 떨리고, 가끔 한 번 깜빡인다
    const dip = alive && (t + layer.i * 1.3 + 1.6) % 4.8 < 0.09 ? 0.45 : 0;
    return Object.assign(st, { o: 0.88 + 0.04 * wave(0.7) + 0.08 * beat - dip, s: 1 + 0.07 * beat });
  }
  if (has('march')) return Object.assign(st, { x: alive * (has('back') ? 1 : -1) * (t * 16 % 24) }); // 점선 한 마디(24px)마다 처음과 같아진다
  if (has('filetab')) return Object.assign(st, { x: 9 * wave(5.5) - 16 * beat }); // 색인 탭이 살짝 밀려 나왔다 들어간다
  if (has('drifting')) return Object.assign(st, { x: 16 * wave(8), y: 14 * wave(6.4, 1), s: 1 + 0.03 * beat });
  if (has('rubber')) { // 고무처럼 말랑말랑 눌렸다 늘어나며 고개를 까딱인다. 바닥은 제자리에 둔다
    const k = 0.032 * wave(1.7) - 0.09 * beat;
    return Object.assign(st, { sx: 1 - k, sy: 1 + k, y: layer.h / 2 * -k, r: 4.5 * wave(3.4, 1) + side * 3 * beat });
  }
  if (has('holo')) return Object.assign(st, { x: 10 * wave(7.4, 1), y: 20 * wave(5.2), r: 5 * wave(8.2, 2) + side * 3 * beat, s: 1 + 0.018 * wave(6, 1) + 0.06 * beat }); // 물속처럼 느리게 떠다닌다
  if (has('cloud')) return Object.assign(st, { x: 34 * wave(11), y: 7 * wave(6, 1) });
  if (has('friend')) { // 발은 땅에 붙인 채 숨 쉬듯 갸웃거리고, 박자가 오면 폴짝 뛴다
    st.sy = 1 + 0.014 * wave(2.6) - 0.03 * beat;
    return Object.assign(st, { r: 1.7 * wave(3.8, 1), y: layer.h / 2 * (1 - st.sy) - 16 * beat });
  }
  if (has('card-back')) return Object.assign(st, { y: 9 * wave(4.4), r: 1.5 * wave(5.2, 1) });
  if (has('whirl')) Object.assign(st, { r: alive * side * t * (5 + layer.i % 3 * 2.5), y: 10 * wave(4.6), s: 1 + 0.02 * wave(4, 1) }); // 둥근 네모와 더하기는 한쪽으로 계속 돈다
  else if (has('tone')) Object.assign(st, { x: 26 * wave(5.4), y: 16 * wave(4.4, 1), r: 2.4 * wave(6, 2), s: 1 + 0.02 * wave(4.8) });
  else if (has('spin')) Object.assign(st, { r: 22 * wave(7), s: 1 + 0.04 * wave(4, 1) });
  else if (has('orbit')) Object.assign(st, { r: 16 * wave(6.5), y: 20 * wave(4.6, 1) });
  else if (has('balloon')) Object.assign(st, { x: 12 * wave(4.8, 1), y: 32 * wave(3.8), r: 5 * wave(3.2, 2) });
  else if (has('sway')) Object.assign(st, { y: 8 * wave(4.2, 1), r: 7 * wave(3.6) });
  else if (kind === 'deco') Object.assign(st, { y: 9 * wave(2.9), r: 8 * wave(3.4, 1) });
  else Object.assign(st, { x: 30 * wave(5), y: 24 * wave(4.1, 1.3), r: 6 * wave(5.8, 2), s: 1 + 0.045 * wave(4.4, 0.6) });
  // 큰 것은 적게, 작은 것은 많이 부풀어 눈에 보이는 세기가 비슷하다
  st.s *= 1 + clamp(38 / half, 0.035, 0.22) * beat;
  st.r += side * clamp(900 / half, 0.6, 6) * beat;
  st.y -= 12 * beat;
  return st;
}

/* ---------- 등장 ---------- */

const TEXT = { mark: 560, title: 260, sub: 260, rule: 60, pen: 0 };
/** 순서대로 나오는 간격. 글자는 한꺼번에 제자리에서 나타난다 */
function delayOf(layer, entrance) {
  const { kind, i } = layer;
  if (kind === 'bg') return 0;
  if (kind === 'block') return layer.el.classList.contains('label') ? 220 : 0;
  if (kind === 'frame') return 60;
  if (kind === 'float' && ['sprouting', 'dangle', 'rosette', 'tile'].some((c) => layer.el.classList.contains(c))) return 60 + (i % 14) * 85; // 하나씩 차례로 피어난다
  if (kind === 'float') return 80 + (i % 12) * (entrance === 'cascade' ? 95 * (1 - (i % 12) / 24) : 65);
  if (kind === 'pin') return 620 + i * 90;
  if (kind === 'deco') return 480 + (i % 6) * 110;
  return TEXT[kind] + (entrance === 'glide' && kind !== 'pen' ? 560 : 0); // 지나가는 사진과 겹치지 않게 글은 나중에
}
const LENGTH = { fade: 800, stagger: 700, cascade: 760, pop: 800, drop: 980, fly: 900, glide: 1500, grow: 2000, none: 1 };
/** 전환이 시작되고 이만큼 지나면 모든 등장이 끝난다 */
const settledAt = (item) => item.enter * 0.35 + 2300;

/** 떨어지기 → 늘어남 → 바닥에서 찌그러짐 → 되튐 (예비 동작, 스쿼시와 스트레치) */
function dropShape(x, height, amount) {
  if (x < 0.42) {
    const f = (x / 0.42) ** 2;
    return { y: -height * (1 - f), sx: 1 - 0.5 * amount * f, sy: 1 + amount * f };
  }
  const q = (x - 0.42) / 0.58;
  const wave = Math.exp(-4.4 * q) * Math.cos(q * 15) * (1 - q ** 3);
  return { y: 0, sx: 1 + amount * wave, sy: 1 - amount * 1.1 * wave };
}

function entrance(layer, item, ms) {
  if (layer.kind === 'pin' && item.frame && layer.el.classList.contains('wear')) return entrance(item.frame, item, ms); // 해진 테두리는 사진과 한 몸이다
  const { kind } = layer;
  const st = { x: 0, y: 0, sx: 1, sy: 1, r: 0, o: 1 };
  const type = item.entrance;
  if (type === 'none' || kind === 'bg') return st;
  if (layer.el.classList.contains('leaf')) { // 책장: 책등을 축으로 오른쪽에서 왼쪽으로 넘어가고, 잠시 쉬었다 다음 장이 넘어간다
    st.sx = Math.cos(Math.PI * ease('easeInOut', ((Math.max(0, ms - 900)) % 3000) / 1100));
    return st;
  }
  const van = layer.el.classList.contains('van');
  if (van || layer.el.classList.contains('wheel')) { // 캠핑카: 새 화면이 들어온 뒤 왼쪽에서 달려와 멈출 듯 천천히 나아간다. 바퀴는 간 거리만큼 구른다
    const t = ms - item.enter * 0.45, q = t / 2100;
    st.o = t < 0 ? 0 : 1;
    st.x = -W * (1 - ease('easeOut', q)) + 60 * clamp(t / (item.hold + 1500));
    if (!van) st.r = st.x / (layer.w / 2) * 180 / Math.PI;
    else if (q > 0.45) st.r = 1.7 * Math.exp(-3.2 * (q - 0.45)) * Math.sin((q - 0.45) * 11); // 속도를 줄이며 앞뒤로 출렁인다
    return st;
  }
  // 밀려 들어오는 전환에서는 사진과 판이 이미 자리에 있다
  if (item.carried && (kind === 'frame' || kind === 'block')) return st;
  const text = TEXT[kind] !== undefined;
  const raw = (ms - delayOf(layer, type)) / (text ? 700 : LENGTH[type === 'grow' && kind !== 'frame' ? 'stagger' : type]);
  const x = clamp(raw);
  if (layer.el.classList.contains('snap')) { // 옛날 사진: 가까운 쪽에서 한 장씩 미끄러져 와 쌓인다. 가운데 글자 위로는 지나가지 않는다
    const p = ease('easeOut', (ms - 120 - layer.i * 210) / 1100);
    return Object.assign(st, layer.cx < W / 2 ? { x: -(layer.x + layer.w + 80) * (1 - p), r: -7 * (1 - p) } : { x: (W - layer.x + 80) * (1 - p), r: 7 * (1 - p) });
  }
  if (type === 'glide' && !text) { // 저마다 다른 거리에서 미끄러져 들어와 조금씩 늦게 멈춘다
    const lag = kind === 'float' || kind === 'deco' || kind === 'pin' ? 1 + layer.i % 5 : kind === 'frame' ? 1 : 0;
    const rest = 1 - ease('easeOut', (ms + 260 - lag * 60) / LENGTH.glide) ** 1.35;
    if (layer.el.classList.contains('blob')) st.x = W * 1.04 * (1 - ease('easeOut', (ms + 260) / LENGTH.glide) ** 1.35);
    else { st.x = W * (1.02 + 0.13 * lag) * rest; if (kind !== 'frame') st.r = 16 * rest; }
    return st;
  }
  if (kind === 'rule' && layer.el.classList.contains('draw')) { // 원고지 다크: 칸을 글자보다 한발 먼저 그어 내려간다
    st.wipe = ease('easeInOut', clamp((ms - 120) / 900));
    return st;
  }
  if (kind === 'pen') { // 원고지: 글자 수가 많으면 빨리 써서 언제나 2초 남짓에 끝낸다
    const each = Math.min(120, 1700 / layer.total), done = clamp((ms - 420) / each - layer.from, 0, layer.n), whole = Math.floor(done);
    st.wipe = whole >= layer.n ? 1 : (whole + ease('easeOut', (done - whole) * 1.5)) / layer.n;
    return st;
  }
  // 글자는 움직이지 않고 서서히 진해지기만 한다. 형광펜은 글자 뒤에서 그어진다
  if (text) { st.o = ease('easeInOut', x); return st; }
  const e = ease(item.easing === 'ramp' ? 'easeOut' : item.easing, x);
  const seen = clamp(raw * 3);
  const side = layer.i % 2 ? 1 : -1;

  if (kind === 'block') {
    const slide = 1 - ease(item.easing === 'spring' ? 'easeOut' : item.easing === 'linear' ? 'linear' : 'easeInOut', x);
    const cls = layer.el.classList;
    if (cls.contains('hang')) st.y = -360 * (1 - e);
    else if (cls.contains('band')) st.y = layer.h * slide;
    else if (cls.contains('block')) st.x = layer.w * slide;
    else if (cls.contains('slab')) st.x = -W * slide;
    else if (cls.contains('spine')) st.x = -layer.w * slide;
    else { st.o = seen; st.sx = st.sy = mix(0.94, 1, e); }
    return st;
  }
  if (kind === 'pin' || kind === 'deco') {
    // 사진이 자리 잡은 뒤 한 박자 늦게 따라온다 (겹침 동작)
    if (type === 'fade') { st.o = x; return st; }
    const p = ease('spring', x);
    st.o = clamp(raw * 5);
    if (kind === 'pin') { st.sx = st.sy = mix(1.5, 1, p); return st; }
    st.sx = st.sy = p;
    st.r = side * 50 * (1 - p);
    return st;
  }
  if (kind === 'float') {
    // 뒤에 깔린 도형과 사진은 부드럽게 피어난다
    const soft = ease('easeOut', x);
    st.o = clamp(raw * 2.2);
    if (['ground', 'globe', 'sunup', 'neonray', 'neongrid', 'silk', 'feed', 'pillar', 'stage'].some((c) => layer.el.classList.contains(c))) { st.o = 1; return st; } // 풍경은 처음부터 있다
    if (['sprouting', 'dangle'].some((c) => layer.el.classList.contains(c))) { // 뿌리에서 자라 오르고, 위에서 돋아 내린다
      st.o = clamp(raw * 5);
      if (type !== 'fade') { st.sx = st.sy = mix(0.05, 1, ease('spring', x)); st.y = (layer.el.classList.contains('dangle') ? -1 : 1) * layer.h / 2 * (1 - st.sy); }
      return st;
    }
    if (layer.el.classList.contains('tile')) { if (type !== 'fade') st.y = 70 * (1 - soft); return st; }
    if (layer.el.classList.contains('friend')) { if (type !== 'fade') { st.o = clamp(raw * 5); st.y = layer.h * 0.55 * (1 - ease('spring', x)); } return st; }
    if (layer.el.classList.contains('neon')) { st.o = [0, 0.8, 0.12, 0.12, 0.9, 0.9, 0.3, 1][Math.min(7, Math.floor(raw * 12))]; return st; } // 깜빡, 깜빡 하고 켜진다
    if (layer.el.classList.contains('march')) return st;
    if (layer.el.classList.contains('filetab')) { st.o = 1; st.x = layer.w * (1 - ease('easeInOut', x)); return st; } // 오른쪽에서 차례로 꽂힌다
    if (type !== 'fade' && !['plane', 'light', 'shade'].some((c) => layer.el.classList.contains(c))) { st.sx = st.sy = mix(0.72, 1, soft); st.y = (type === 'cascade' ? -90 : 40) * (1 - soft); }
    if (layer.el.classList.contains('whirl')) { st.sx = st.sy = mix(0.4, 1, soft); st.y = 0; st.r = -side * 70 * (1 - soft); }
    return st;
  }
  // 사진
  if (type === 'fade' || layer.flush) { st.o = ease('easeInOut', x); st.inner = 0.06 * (1 - ease('easeOut', x)); return st; }
  if (type === 'grow') { st.o = clamp(raw * 4.5); st.sx = st.sy = mix(0.5, 1, 1 - (1 - x) ** 1.8); return st; } // 작게 나타나 눈앞까지 천천히 다가온다
  if (type === 'pop') { st.o = seen; st.sx = st.sy = mix(0.55, 1, e); } else if (type === 'drop') {
    const d = dropShape(x, H, 0.075);
    Object.assign(st, { y: d.y + layer.h / 2 * (1 - d.sy), sx: d.sx, sy: d.sy }); // 바닥을 기준으로 찌그러진다
  } else if (type === 'fly') {
    // 호를 그리며 날아와 살짝 지나쳤다가 자리를 잡는다
    const way = item.order % 2 ? 1 : -1;
    const back = 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
    st.x = way * W * 0.85 * (1 - back);
    st.y = -260 * Math.sin(Math.PI * clamp(back)) * (1 - x) + 220 * (1 - back);
    st.r = way * 24 * (1 - back);
    st.sx = st.sy = mix(1.25, 1, ease('easeOut', x));
  } else { st.o = seen; st.y = 70 * (1 - e); st.sx = st.sy = mix(0.96, 1, e); }
  return st;
}

/* ---------- 한 화면의 한 순간 ---------- */

/** 화면이 나타나서 다음 화면에 가려질 때까지를 0~1 로 */
const progressOf = (item, ms) => clamp(ms / (item.enter + item.hold + 1500));

/**
 * item: { order, camera, entrance, easing, transition, enter, hold, carried, layers }
 * ms: 이 화면이 시작된 뒤 흐른 시간, env: { pulse: 박자(0~1), morph: 매치컷 { box, k } }
 */
function poseOf(layer, item, ms, env = {}) {
  const u = progressOf(item, ms);
  const cam = camera(layer.kind, item, u, ms);
  const frame = item.frame;
  const own = motif(layer, item, ms, env.pulse || 0);
  // 이음새 없이 흐르는 무늬는 카메라가 건드리지 않는다
  const free = ['pattern', 'neonray', 'neongrid', 'silk', 'airway', 'jet', 'feed', 'downfall', 'tide'].some((c) => layer.el.classList.contains(c));
  if (free || (layer.kind === 'frame' && layer.flush)) Object.assign(cam, { x: 0, y: 0, s: 1, r: 0 });
  const inn = entrance(layer, item, ms - item.enter * 0.35);
  let { x, y, r } = cam;
  let s = cam.s;
  if (layer.kind === 'pin' && frame) {
    // 테이프와 집게는 사진 틀에 붙어 함께 움직인다
    if (frame.flush) { x = y = r = 0; s = 1; }
    const a = r * Math.PI / 180, dx = layer.cx - frame.cx, dy = layer.cy - frame.cy;
    x += dx * (s * Math.cos(a) - 1) - dy * s * Math.sin(a);
    y += dy * (s * Math.cos(a) - 1) + dx * s * Math.sin(a);
  }
  s *= own.s;
  const out = { x: x + inn.x + own.x, y: y + inn.y + own.y, r: r + inn.r + own.r, sx: s * inn.sx * (own.sx ?? 1), sy: s * inn.sy * own.sy, o: inn.o * own.o, wipe: inn.wipe, inner: inn.inner || 0 };
  if (env.leave) { // 앨범: 사진만 왼쪽으로 빠지고, 흐린 배경과 글은 제자리에서 옅어진다
    const snap = layer.el.classList.contains('snap'), way = snap && layer.cx > W / 2 ? 1 : -1;
    if (layer.kind === 'frame' || layer.kind === 'pin' || snap) { out.x += way * W * env.leave; out.r += way * 4 * env.leave; } else out.o *= layer.kind === 'bg' ? 1 - env.leave : clamp(1 - env.leave * 5);
  }
  if (env.morph && !frame?.still && (layer.kind === 'frame' || layer.kind === 'pin') && frame) {
    // 매치컷: 앞 사진의 자리와 크기에서 이어진다
    const { box, k } = env.morph;
    const size = Math.sqrt(box.w * box.h / (frame.w * frame.h));
    const g = mix(1, size, k);
    out.x += (box.cx - frame.cx) * k + (layer.cx - frame.cx) * (g - 1);
    out.y += (box.cy - frame.cy) * k + (layer.cy - frame.cy) * (g - 1);
    out.sx *= g;
    out.sy *= g;
  }
  return out;
}

/* ---------- 전환 ---------- */

const rects = (list) => list.map(([x, y, w, h]) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`).join('');
const disc = (cx, cy, r) => `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 1 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 1 ${(-2 * r).toFixed(1)} 0Z`;
/** 물에 떨어진 잉크처럼 가장자리가 불규칙한 얼룩 */
function blot(cx, cy, r, seed) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU;
    const wobble = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + seed * 2.3) + 0.045 * Math.sin(a * 13 + seed * 4.1);
    pts.push([cx + Math.cos(a) * r * wobble, cy + Math.sin(a) * r * wobble]);
  }
  // 점 사이를 곡선으로 이어 각지지 않게 한다
  const xy = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const middle = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return xy((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); });
  return `M${middle.at(-1)}${pts.map((p, i) => `Q${xy(...p)} ${middle[i]}`).join('')}Z`;
}
const INKS = [[0.5, 0.5, 1.15, 0, 1], [0.2, 0.28, 0.8, 0.1, 5], [0.8, 0.7, 0.85, 0.06, 9], [0.78, 0.2, 0.6, 0.2, 14], [0.18, 0.8, 0.62, 0.16, 21], [0.36, 0.62, 0.3, 0.02, 30], [0.64, 0.34, 0.26, 0.04, 40]];

/**
 * a: 나가는 화면, b: 들어오는 화면. x·y 는 px, s 크기, o 투명도, blur 흐림, smear 가로로 번지는 흐림, ry 는 세로축 회전(도), clip 은 보이는 모양
 * carried: 사진이 자리에 놓인 채 화면이 통째로 들어온다. easing 을 정해 두면 자동일 때 그 이징을 쓴다
 */
const TRANSITIONS = {
  fade: { ms: 900, run: (e) => ({ a: {}, b: { o: e } }) },
  push: { ms: 950, carried: true, run: (e) => ({ a: { x: -W * e }, b: { x: W * (1 - e) } }) },
  wipe: { ms: 1000, run: (e) => ({ a: { x: W * 0.12 * e }, b: { clip: rects([[0, 0, W * clamp(e), H]]) } }) },
  iris: { ms: 1100, run: (e) => ({ a: {}, b: { clip: disc(W / 2, H / 2, Math.hypot(W, H) / 2 * Math.max(0, e) * 1.03 + 0.1) } }) },
  zoom: { ms: 900, run: (e) => ({ a: { s: 1 + 0.12 * e, o: 1 - clamp(e) }, b: { s: 0.86 + 0.14 * e, o: clamp(e) } }) },
  turn: { ms: 1100, carried: true, top: 'a', easing: 'easeInOut', run: (e) => ({ a: { ry: -100 * e, hinge: true, o: e > 0.995 ? 0 : 1 }, b: {} }) },
  whip: { ms: 700, carried: true, easing: 'ramp', run: (e, t) => ({ a: { x: -W * e, smear: 60 * Math.sin(Math.PI * t) ** 2 }, b: { x: W * (1 - e), smear: 60 * Math.sin(Math.PI * t) ** 2 } }) },
  dolly: { ms: 950, carried: true, top: 'a', easing: 'easeInOut', run: (e) => ({ a: { s: 1 + 1.7 * e * e, o: 1 - clamp((e - 0.25) / 0.55), blur: 10 * clamp(e) }, b: { s: 0.62 + 0.38 * e } }) },
  // 앞 화면은 통째로 왼쪽으로 밀려 나가고, 아래에서는 새 화면의 소품이 따라 들어온다 (등장 glide 와 짝)
  glide: { ms: 1250, top: 'a', easing: 'easeInOut', run: (e) => ({ a: { x: -W * 1.02 * e }, b: {} }) },
  // 옛날 사진끼리만 쓴다. 바탕이 비치는 화면이라 앞 화면의 층을 하나씩 걷어 낸다 (poseOf 의 leave)
  album: { ms: 1300, leave: true, top: 'a', easing: 'easeInOut', run: () => ({ a: {}, b: {} }) },
  gallery: {
    ms: 1500, carried: true, easing: 'easeInOut',
    run(e, t) {
      // 카메라가 뒤로 물러나 두 작품을 함께 보여 준 뒤 다음 작품으로 다가간다
      const back = Math.sin(Math.PI * clamp(t)) ** 0.8;
      const s = 1 - 0.42 * back, gap = W * 1.05 * s;
      return { a: { x: -gap * e, s, ry: 26 * back * clamp(e * 1.6) }, b: { x: gap * (1 - e), s, ry: -26 * back * clamp((1 - e) * 1.6) } };
    },
  },
  ink: { ms: 1500, easing: 'easeInOut', run: (e) => ({ a: {}, b: { clip: INKS.map(([x, y, r, wait, seed]) => blot(W * x, H * y, Math.max(0.1, W * 0.62 * r * clamp((e - wait) / (1 - wait)) ** 1.25), seed + e * 0.7)).join('') } }) },
  cascade: {
    ms: 1200,
    run(e, t, name) {
      const n = 9, w = W / n;
      return { a: {}, b: { clip: rects(Array.from({ length: n }, (_, i) => { const h = H * clamp(ease(name, clamp((t - i * 0.055) / 0.56))); return [i * w - 0.5, i % 2 ? H - h : 0, w + 1, h]; })) } };
    },
  },
  spring: { ms: 1250, carried: true, easing: 'spring', run: (e, t) => ({ a: { s: 1 - 0.12 * clamp(t * 2), o: 1 - 0.6 * clamp(t * 2) }, b: { y: H * (1 - e) } }) },
  match: { ms: 1100, carried: true, morph: true, easing: 'easeInOut', run: (e, t) => ({ a: {}, b: { o: ease('easeInOut', t) } }) },
};

/** 전환 한 순간. from, to 는 poseOf 에 넘기는 item */
function transitionAt(from, to, t) {
  let kind = TRANSITIONS[to.transition];
  if (kind.leave && !(from.s?.style === 'oldphoto' && (from.s.title || from.s.sub))) kind = TRANSITIONS.fade; // 다른 스타일에서 넘어올 때
  const name = to.pickedEasing || kind.easing || (to.easing === 'spring' ? 'easeOut' : to.easing);
  const e = ease(name, t);
  const out = kind.run(e, clamp(t), name);
  out.top = kind.top || 'b';
  if (kind.leave) out.leave = Math.max(0.0001, e);
  if (kind.morph && from.frame && to.frame) {
    out.morphA = { box: to.frame, k: e };
    out.morphB = { box: from.frame, k: 1 - e };
  }
  return out;
}

/* ---------- 시간 ---------- */

/** 화면 한 장의 움직임 계획 */
function planItem(s, first) {
  const kind = TRANSITIONS[s.transition];
  const picked = s.settings.easing;
  return {
    s, order: s.order, camera: s.camera, entrance: s.entrance, easing: s.easing, transition: s.transition,
    pickedEasing: picked && picked !== 'auto' ? picked : null,
    enter: first ? 700 : kind.ms, hold: holdOf(s), carried: !first && !!kind.carried, layers: [], frame: null,
  };
}
function attach(item, root) {
  item.layers = layersOf(root);
  item.frame = item.layers.find((l) => l.kind === 'frame') || null;
  return item;
}
