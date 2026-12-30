'use strict';
// 화면 스타일마다 다른 색 배합. colorhunt.co 의 인기 배색을 바탕으로 넓은 면에 어울리게 밝기를 고른 것이다.
// [넓은 면, 보조 1, 보조 2, 작은 포인트, 제목, 옅은 바탕]
const PALETTES = {
  mintpink: ['#7dccad', '#ffea88', '#f599c6', '#e45c9c', '#4d6787', '#f1faf5'],
  denim: ['#c8dfdb', '#66a3bf', '#f0d3b0', '#e08e5a', '#3368a0', '#f2efe7'],
  retro: ['#e9c46a', '#6dbfb4', '#f0987f', '#e76f51', '#1c7d72', '#fdf0d5'],
  lavender: ['#b9baff', '#d5e8e6', '#ffb3a8', '#ff7171', '#5557c9', '#fff3e3'],
  plum: ['#c9aecb', '#b7d0cc', '#ecd6a4', '#9a6c9c', '#774d78', '#faf4e8'],
  cherry: ['#9ed3dc', '#fcb7c7', '#e6f2b4', '#ca6180', '#a8446a', '#f7ffe0'],
  wine: ['#ddaead', '#f0d3b8', '#c98794', '#a65f70', '#713b4b', '#f7eee5'],
  olive: ['#c5c598', '#e8cf8a', '#a9ad72', '#a8683f', '#654d3e', '#f5eecd'],
  candy: ['#96e4d1', '#8abde5', '#c9b0ff', '#e85fcb', '#6b46c9', '#f0fbf8'],
  sunset: ['#ffbb91', '#ffd9a8', '#ffa1cb', '#ff55a2', '#b5480c', '#fff2e2'],
  ocean: ['#83d7ea', '#b9dcee', '#f7c9a0', '#4688bd', '#304b8e', '#f0efe0'],
  forest: ['#93d486', '#dcefa0', '#64b37c', '#f0a24b', '#2f6a38', '#f1f8e6'],
  meadow: ['#b8cfb3', '#f3c9d7', '#9fb99d', '#d98aa5', '#4f6f4d', '#fdf3f6'],
  latte: ['#f8bed7', '#fbdcb8', '#d3afc4', '#c092ad', '#7d5f47', '#fbf1e6'],
  coral: ['#9dbeb8', '#ffc2b4', '#ff9f99', '#ff6f68', '#194350', '#f3f8f7'],
  clay: ['#a9c8d2', '#e9b78d', '#f2d8bb', '#d98146', '#3f6f80', '#fff7ec'],
  autumn: ['#d9b894', '#aebcab', '#e5d9c4', '#b8763c', '#566b55', '#f6f3ee'],
  blush: ['#ffcdb2', '#f0b3b5', '#ffb4a2', '#d0666d', '#8a4f5b', '#fff4ec'],
  lilac: ['#c3c7ff', '#aee2ff', '#c2f0cb', '#8083f5', '#4c4fc0', '#f3f6ff'],
  honey: ['#ffe08a', '#b8d576', '#ffc9b0', '#d70654', '#9c0a45', '#fff8e4'],
  harbor: ['#8cb9bd', '#ecc27f', '#dba88f', '#b67352', '#2f666b', '#f8f4ec'],
  tropic: ['#8fd0b7', '#ffd97f', '#ffa6b4', '#fa6781', '#217256', '#fdf4e5'],
  mulberry: ['#dddeab', '#b5d6a0', '#eba6bd', '#d92c54', '#932f67', '#fafaee'],
  pistachio: ['#becf99', '#f1ebab', '#a5bfa7', '#e39a4c', '#4c6b4e', '#f9faec'],
  apricot: ['#ffb399', '#ffe49a', '#ffc9d2', '#f06a52', '#a33d28', '#fff7df'],
  // 차분한 스타일용. colorhunt.co 의 파스텔, 라이트, 봄 배색에서 앞의 네 색을 그대로 가져왔다
  clearsky: ['#c6e7ff', '#ffddae', '#d4f6ff', '#fbfbfb', '#2f6690', '#fbfbfb'],
  sunrise: ['#ffecc8', '#ffd09b', '#fff7d1', '#ffb0b0', '#a4502f', '#fffdf3'],
  petal: ['#fdcedf', '#f2bed1', '#f8e8ee', '#f9f5f6', '#9a3f63', '#fdfafb'],
  sprout: ['#cae8bd', '#b0db9c', '#ddf6d2', '#ecfae5', '#3d6f35', '#f8fdf5'],
  apricotsky: ['#ffddb0', '#ffbe91', '#cfebff', '#fffce1', '#9b4a22', '#fffef4'],
  wisteria: ['#e5d9f2', '#cdc1ff', '#f5efff', '#a594f9', '#5b46b5', '#fbf8ff'],
  coralcream: ['#f9dfdf', '#f5afaf', '#fbefef', '#fcf8f8', '#a4454b', '#fdfafa'],
  milktea: ['#f3d7ca', '#e6a4b4', '#fff8e3', '#f5eee6', '#8f4658', '#fffcf3'],
  berrymint: ['#cfecf3', '#f9b2d7', '#daf9de', '#f6ffdc', '#9a3570', '#fcfff3'],
  buttercloud: ['#d1e9f6', '#eecad5', '#f6eacb', '#f1d3ce', '#3a6484', '#fbfdfe'],
  citrus: ['#fcf9be', '#ffdca9', '#e8f3d6', '#faab78', '#8f4f12', '#fefef4'],
  peachsky: ['#ffe9d0', '#bbe9ff', '#fffed3', '#b1afff', '#4f4cae', '#fffdf6'],
  cloud: ['#bfecff', '#cdc1ff', '#fff6e3', '#ffccea', '#4a52a8', '#fffcf5'],
  dew: ['#bad7df', '#99ddcc', '#ffe2e2', '#f6f6f6', '#2b6377', '#f9fbfb'],
};
/** 스타일마다 네 벌. 상위 묶음(지부)이 바뀌면 다음 배색으로 넘어간다 */
const STYLE_COLORS = {
  oldphoto: ['cloud', 'sunrise', 'dew', 'berrymint'],
};

const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const blend = (a, b, t) => { const [p, q] = [rgbOf(a), rgbOf(b)]; return hexOf(p.map((v, i) => v + (q[i] - v) * t)); };
function contrast(a, b) {
  const light = (hex) => { const [r, g, l] = rgbOf(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * l; };
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** 색이 있는 바탕에서도 또렷할 때까지 어둡게 한다 */
function darken(color, grounds, want) {
  let c = color;
  while (grounds.some((g) => contrast(c, g) < want) && c !== '#000000') c = blend(c, '#000000', 0.08);
  return c;
}
function colorsOf(style, chapter) {
  const set = STYLE_COLORS[style] || STYLE_COLORS.oldphoto;
  const [deep, pop, pop2, pop3, title, tint] = PALETTES[set[chapter % set.length]];
  return { deep, pop, pop2, pop3, tint, strong: darken(title, [tint, '#ffffff'], 4.6), ink: darken(blend(title, '#15191d', 0.55), [deep, pop, pop2, tint], 6.4) };
}

/**
 * 생동감 도형: 견본 영상에서 잰 색 그대로. 화면마다 조합이 바뀐다.
 * deep~deep2 는 사진을 비추는 큰 도형, bg~bg2 는 바탕, label~label2 는 제목 띠
 */
const VIVID = [
  { bg: '#ff5248', bg2: '#fe2e68', deep: '#f4c329', deep2: '#e7a423', pop: '#8016e8', pop2: '#57e68c', pop3: '#ffffff', plus: '#751acd', label: '#7a18dc', label2: '#a01cf0', ink: '#ffffff' },
  { bg: '#f8ebff', bg2: '#f3e0ff', deep: '#751acd', deep2: '#9a19e7', pop: '#ff5740', pop2: '#f4c329', pop3: '#d6063a', plus: '#22a061', label: '#ff5248', label2: '#fe2e68', ink: '#2c1247' },
  { bg: '#8016e8', bg2: '#9a19e7', deep: '#ece163', deep2: '#cfec62', pop: '#ff5740', pop2: '#42e1bb', pop3: '#f86077', plus: '#ece163', label: '#ff5248', label2: '#fe2e68', ink: '#ffffff' },
  { bg: '#f8ebff', bg2: '#ffe3ea', deep: '#ff5740', deep2: '#fe2e68', pop: '#48d9ba', pop2: '#8016e8', pop3: '#f4c329', plus: '#22a061', label: '#7a18dc', label2: '#a01cf0', ink: '#2c1247' },
  { bg: '#9c2ad0', bg2: '#ae0ef2', deep: '#4f9be0', deep2: '#5c81c8', pop: '#f4c329', pop2: '#ff5740', pop3: '#ffffff', plus: '#57e68c', label: '#ff5248', label2: '#fe2e68', ink: '#ffffff' },
];
const VIVID_PAGE = { mid: '#f4c329', bg: '#f0f0f4', bg2: '#ffffff', deep: '#57e68c', deep2: '#48d9ba', pop: '#ff5248', pop2: '#fe2e68', pop3: '#d6063a', plus: '#22a061', label: '#7a18dc', label2: '#a01cf0', ink: '#ffffff' };
/**
 * 원고지: 참고 영상의 분홍, 귤빛, 라벤더에 하늘과 바다색을 더했다. 상위 묶음마다 바뀐다.
 * deep·pop 은 바탕과 번지는 빛, pop2 는 사진 뒤 색 면, pop3 는 꽃, tint 는 종이, strong 은 칸을 그은 선
 */
const MANUSCRIPT = [
  { deep: '#ffb2ab', pop: '#ffd0bd', pop2: '#f0918b', pop3: '#ef5a3c', tint: '#f8f4e3', strong: '#ec8a81', ink: '#4c4038' },
  { deep: '#ffcf9f', pop: '#ffe6c2', pop2: '#eea566', pop3: '#e86f3a', tint: '#fbf5e4', strong: '#dd975a', ink: '#4b3d2e' },
  { deep: '#b8d4f0', pop: '#d8e9f9', pop2: '#86aede', pop3: '#ff8571', tint: '#f8f6ea', strong: '#7c9fd2', ink: '#33415a' },
  { deep: '#aedad2', pop: '#d2eee4', pop2: '#74b9ae', pop3: '#ff9162', tint: '#f8f6e8', strong: '#67aca1', ink: '#2f4a47' },
  { deep: '#d3c3ea', pop: '#eadff7', pop2: '#a98fd0', pop3: '#f07f5c', tint: '#f9f5ea', strong: '#a38ccf', ink: '#43375c' },
];
/** 원고지 다크: 첫 배색은 참고 영상 그대로(자주에서 남색). pop2 는 사진 뒤의 밝은 색 면 */
const PEN = { strong: '#eef2f5', ink: '#f8f9fa', cell: 'transparent', pop3: '#f3c9b4' };
const MANUSCRIPT_DARK = [
  { deep: '#5e2a4c', hue: '#2f3f86', pop: '#1c2a5c', tint: '#774b50', pop2: '#cfe1ea', ...PEN },
  { deep: '#1f3d68', hue: '#5a3a72', pop: '#134a55', tint: '#4b4c80', pop2: '#f6dcc4', ...PEN },
  { deep: '#1d4f4c', hue: '#28507a', pop: '#1d305c', tint: '#4d6b52', pop2: '#f3e3b4', ...PEN },
  { deep: '#413070', hue: '#1f5570', pop: '#1b2c60', tint: '#754673', pop2: '#dcd3f2', ...PEN },
  { deep: '#6b2d3c', hue: '#6a2f6c', pop: '#3a2458', tint: '#855340', pop2: '#f5d3cf', ...PEN },
];
/** 축하 파티: 첫 배색은 참고한 슬라이드의 크림, 보라, 분홍. deep 은 짙은 종이, pop 은 물결 색지, tint 는 밝은 종이 */
const PARTY = [
  { deep: '#5f45cd', pop: '#fbb5bd', pop2: '#58b0e3', pop3: '#ffc83a', tint: '#f8f1e3', strong: '#4f35bd', ink: '#2b2152' },
  { deep: '#3d93cf', pop: '#ffdf85', pop2: '#ff8f45', pop3: '#f04e92', tint: '#f8f3e6', strong: '#b52c5c', ink: '#43203a' },
  { deep: '#f07a5c', pop: '#bfe5cf', pop2: '#ffc83a', pop3: '#a06ae0', tint: '#fbf3e4', strong: '#4238ad', ink: '#24304f' },
  { deep: '#2f9f95', pop: '#d4c8f8', pop2: '#ff86ab', pop3: '#ffc83a', tint: '#f8f2e6', strong: '#5a2fae', ink: '#2c2352' },
];
/** 보타니컬1: 견본의 크림색 바탕과 파란 제목. 꽃의 색은 styles-flora.js 에 있다 */
const FLORA = { tint: '#fffbe4', deep: '#4368f0', pop: '#d6de00', pop2: '#f08eea', pop3: '#ff1a12', strong: '#345be6', ink: '#20224a' };
/** 오로라 유리: from~to 는 왼쪽에서 오른쪽으로 번지는 바탕, one·two·three 는 그 위를 흐르는 빛. 첫 벌은 견본에서 잰 색이다 */
const AURORA = [
  { from: '#c6c3e8', mid: '#b9dff1', to: '#8ed7ea', one: '#f3d3f4', two: '#b2e8dc', three: '#c9b8f6' },
  { from: '#f7cfe3', mid: '#dccff5', to: '#b0d2f8', one: '#ffe0d2', two: '#c3b6f7', three: '#f9bfe2' },
  { from: '#bfeada', mid: '#bde5f3', to: '#c5c8f6', one: '#f6f3c9', two: '#a5dcf2', three: '#e6c9f5' },
  { from: '#ffdccd', mid: '#f8cee2', to: '#cbc8f7', one: '#fff0c4', two: '#f7b9d9', three: '#bfe0f8' },
];
/** 레트로 팝: ground 는 바탕, dot 은 점무늬, sheet 는 사진 뒤 색종이. 첫 벌은 견본에서 잰 색이다 */
const RETRO = [
  { ground: '#4a9fd8', dot: '#3a86bf', strong: '#f4676b', sheet: '#f2c91d' },
  { ground: '#8ccba4', dot: '#70b38a', strong: '#f4676b', sheet: '#f7d63e' },
  { ground: '#f6cf55', dot: '#e3b533', strong: '#ee5f55', sheet: '#5fb0e0' },
  { ground: '#f4a3a6', dot: '#e38589', strong: '#f7d63e', sheet: '#7cc4e8' },
];
/** 다이어리: tint 는 종이, check 는 체크무늬, strong 은 제목. 첫 벌은 견본에서 잰 색이다 */
const JOURNAL = [
  { tint: '#f7f7f5', check: '#cfe5f3', strong: '#e4609f' },
  { tint: '#fffaf9', check: '#fbd9e8', strong: '#3d8fc6' },
  { tint: '#fbfcf4', check: '#d3eed9', strong: '#e4609f' },
  { tint: '#fffdf4', check: '#fdeaa8', strong: '#7f6bd0' },
];
/** 레트로 팝2: strong 은 풍선 글씨 속, edge 는 그 테두리, band·on2 는 띠와 띠 글자. 첫 벌은 견본에서 잰 색이다 */
const PROMCARD = [
  { ground: '#fefefe', line: '#ececf0', strong: '#fdb9de', edge: '#e0439d', band: '#3f5fdc', on2: '#ffe98a' },
  { ground: '#fffce9', line: '#f3ebc6', strong: '#a5d2fd', edge: '#1f7fe0', band: '#fd86cf', on2: '#151515' },
  { ground: '#f1f8ff', line: '#d9e8f7', strong: '#ffe06a', edge: '#e88a12', band: '#3f5fdc', on2: '#ffe98a' },
  { ground: '#fff3f8', line: '#f8dbe8', strong: '#d3c0fd', edge: '#7c55dc', band: '#f7c21e', on2: '#151515' },
];
function paletteFor(s) {
  if (s.style === 'modernglass') return { ink: '#0b0a10', strong: '#0b0a10', tint: '#45e2d6' };
  if (s.style === 'flowerglass') return { ink: '#7d2a5c', strong: '#3f6fd0', tint: '#cdd9f6' };
  if (s.style === 'flora2') return { ink: '#2f4a3c', strong: '#e2622f', tint: '#99bab6' };
  if (s.style === 'springday') return { ink: '#2f4a3a', strong: '#3f7350', tint: '#f2f1ec' };
  if (s.style === 'summerday') return { ink: '#16335e', strong: '#0f4f9e', tint: '#74c6eb' };
  if (s.style === 'fallday') return { ink: '#5b2d14', strong: '#d1450f', tint: '#fbdcb0' };
  if (s.style === 'winterday') return { ink: '#1f4070', strong: '#ffffff', tint: '#6d98c9' };
  if (s.style === 'cinema2') return { ink: '#16100f', strong: '#16100f', tint: '#ffdfe0' };
  if (s.style === 'cinema1') return { ink: '#f6f1e6', strong: '#f2b64a', tint: '#0d0b0a' };
  if (s.style === 'trip') return { ink: '#3f2a20', strong: '#ffd94f', tint: '#57addc' };
  if (s.style === 'award') return { ink: '#efe0b8', strong: '#f8dc92', tint: '#0c0906' };
  if (s.style === 'film') return { ink: '#121212', strong: '#121212', tint: '#ffc31f' };
  if (s.style === 'postcard') return { ink: '#4a4a44', strong: '#2f4a66', tint: '#fffaf0' };
  if (s.style === 'photobook2') return { ink: '#46524d', strong: '#bf5b33', tint: '#fbf8ea' }; // 색지는 styles-book2.js 가 화면마다 바꾼다
  if (s.style === 'photobook') return { ink: '#5b4218', strong: '#5b4218', tint: '#fffdf4' };
  if (s.style === 'neon2') return { ink: '#f1f8d8', strong: '#e4ff3a', tint: '#0b0c0e' };
  if (s.style === 'neon') return { ink: '#f4f0ff', strong: '#8ffbff', tint: '#1b1140' }; // 네온관 색은 styles-neon.js 에 있다
  if (s.style === 'office') return { ink: '#26262a', strong: '#26262a', tint: '#f4f4ef' }; // 색지는 styles-office.js 가 화면마다 바꿔 끼운다
  if (s.style === 'retropop2') return { ...PROMCARD[(s.chapter || 0) % PROMCARD.length], ink: '#151515', tint: '#fff' };
  if (s.style === 'journal') return { ...JOURNAL[(s.chapter || 0) % JOURNAL.length], ink: '#43597a' };
  if (s.style === 'retropop') return { ...RETRO[(s.chapter || 0) % RETRO.length], ink: '#191716', tint: '#ece7d6', pop: '#f4676b', pop2: '#f2c91d', pop3: '#9bb65c' };
  if (s.style === 'aurora') return { ...AURORA[(s.chapter || 0) % AURORA.length], strong: '#7448c8', ink: '#3b3260', tint: '#e8ecfa' };
  if (s.style === 'flora') return FLORA;
  if (s.style === 'party') return PARTY[(s.chapter || 0) % PARTY.length];
  if (s.style === 'manuscriptdark') return MANUSCRIPT_DARK[(s.chapter || 0) % MANUSCRIPT_DARK.length];
  if (s.style === 'manuscript') return MANUSCRIPT[(s.chapter || 0) % MANUSCRIPT.length];
  if (SUNRISE[s.style]) return SUNRISE[s.style];
  if (s.style === 'vibrant') { const v = s.src ? VIVID[(s.order || 0) % VIVID.length] : VIVID_PAGE; return { ...v, strong: v.label, tint: v.bg2 }; }
  return colorsOf(s.style, s.chapter || 0);
}
