'use strict';
// 설명.txt 읽기와 분석

/** UTF-8, UTF-16, 옛 메모장(ANSI/CP949) 저장본을 모두 읽는다 */
function decodeText(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('euc-kr').decode(buf);
  }
}

/**
 * [이미지명] 으로 시작해 // 로 끝나는 구간을 나눈다.
 * // 를 빠뜨려도 다음 [이미지명] 앞에서 끝난 것으로 본다. http:// 의 // 는 끝표시가 아니다.
 * @returns {{sections: {name: string, body: string}[], plain: string}}
 */
function parseDescription(text) {
  const sections = [];
  const plain = [];
  let current = null;
  const lines = text.normalize('NFC').replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  for (let line of lines) {
    for (;;) {
      const head = line.match(/^\s*\[([^\[\]]+)\]/);
      if (head) {
        current = { name: head[1].trim(), lines: [] };
        sections.push(current);
        line = line.slice(head[0].length);
      }
      const end = line.search(/(?<!:)\/\//);
      const part = end < 0 ? line : line.slice(0, end);
      if (current) current.lines.push(part);
      else plain.push(part);
      if (end < 0) break;
      current = null;
      line = line.slice(end + 2);
      if (!line.trim()) break;
    }
  }
  return {
    sections: sections.map((s) => ({ name: s.name, body: s.lines.join('\n').trim() })),
    plain: plain.join('\n').trim(),
  };
}

/**
 * 구간 내용을 제목과 서브텍스트로 나눈다.
 * "제목:", "내용:" 표시가 있으면 그대로, 두 줄 이상이면 첫 줄이 제목, 한 줄이면 서브텍스트.
 */
function splitBody(body) {
  const lines = body.split('\n').map((l) => l.trim());
  const filled = lines.filter(Boolean);
  if (filled.some((l) => /^(제목|타이틀|title)\s*[:：]/i.test(l))) {
    let title = '';
    const sub = [];
    for (const l of filled) {
      const t = l.match(/^(?:제목|타이틀|title)\s*[:：]\s*(.*)$/i);
      if (t) title = t[1];
      else sub.push(l.replace(/^(?:내용|부제|부제목|서브|서브텍스트|설명|sub|subtitle)\s*[:：]\s*/i, ''));
    }
    return { title, sub: sub.join('\n') };
  }
  if (filled.length >= 2) {
    const first = lines.findIndex(Boolean);
    return { title: lines[first], sub: lines.slice(first + 1).join('\n').trim() };
  }
  return { title: '', sub: (filled[0] || '').replace(/^(?:내용|부제|서브|서브텍스트)\s*[:：]\s*/, '') };
}

module.exports = { decodeText, parseDescription, splitBody };
