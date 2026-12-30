'use strict';
// 관리자와 디자인 고르기 화면이 함께 쓰는 스타일 이름
const STYLES = {
  '섞어 쓰기': { auto: '모두 섞기', 'mix-cute': '귀엽게 섞기', 'mix-sleek': '세련되게 섞기', 'mix-photo': '사진 느낌으로 섞기', 'mix-sunrise': '해돋이로 섞기', 'mix-season': '사계절로 섞기' },
  '해돋이': { suncamp: '캠핑장 해돋이', sunstudy: '공부 해돋이', sunmusic: '음악 해돋이', sundraw: '그림 해돋이', sunspace: '해돋이 우주' },
  '사계절': { springday: '봄', summerday: '여름', fallday: '가을', winterday: '겨울' },
  '귀여운 스타일': { party: '축하 파티', journal: '다이어리', flora: '보타니컬1', flora2: '보타니컬2', retropop: '레트로 팝', retropop2: '레트로 팝2' },
  '세련된 스타일': { vibrant: '생동감 도형', aurora: '오로라 유리', modernglass: '현대미술 유리', flowerglass: '꽃 유리', office: '사무용 문서', neon: '네온 싸인', neon2: '네온 싸인2' },
  '종이 느낌': { manuscript: '원고지', manuscriptdark: '원고지 다크', photobook: '포토북', photobook2: '포토북2', postcard: '여행엽서' },
  '사진 느낌': { trip: '여행사진', cinema1: '씨네마1', cinema2: '씨네마2', film: '필름', oldphoto: '옛날 사진', award: '어워드' },
};
