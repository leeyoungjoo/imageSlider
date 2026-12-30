'use strict';
// 폴더에 있던 설명.txt·슬로건.txt 의 문구를 관리자 입력값으로 한 번 옮긴다. 재생할 때는 txt 를 읽지 않는다.
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { compareNames, cleanName, keyOf, stripExt, isMeaningless } = require('./order');
const { decodeText, parseDescription, splitBody } = require('./describe');
const { readFolder, orderItems, defaultTitle, stripImageExt, hidden } = require('./playlist');

/** txt 를 분석해 만든 슬라이드 목록. 문구를 옮길 때만 쓴다 */
async function readTextSlides(sourceDir, rel) {
  const root = await readFolder(sourceDir, rel);
  const slides = [];
  const music = [];
  const warnings = [];

  // 등록 폴더보다 위에 있는 설명도 참고한다
  const above = [];
  const parts = rel.split('/');
  for (let i = parts.length - 1; i > 0; i--) {
    above.push(await readTextsOnly(sourceDir, parts.slice(0, i).join('/')));
  }

  const visit = (node, ancestors, chapter) => {
    const chain = [node, ...ancestors];
    // 가장 가까운 폴더의 설명이 우선
    const find = (key) => {
      for (const n of chain) {
        const hit = n.sections.find((s) => s.key === key && s.body);
        if (hit) return hit;
      }
      return null;
    };
    music.push(...node.music);
    const folderTitle = cleanName(node.name);
    const folderKey = keyOf(node.name);
    const hasImages = node.images.length > 0;
    const base = { folder: node.rel, chapter };
    const extras = []; // 사진 이름과 짝이 없는 글

    if (!node.imageKeys.has(folderKey)) {
      const s = find(folderKey);
      if (s) extras.push({ name: folderTitle, ...splitBody(s.body) });
    }
    if (node.plain) {
      const t = splitBody(node.plain);
      extras.push(t.title || hasImages ? { name: folderTitle, ...t } : { name: '', title: t.sub, sub: '' });
    }
    for (const s of node.sections) {
      if (s.key === folderKey || node.imageKeys.has(s.key) || node.dirKeys.has(s.key)) continue;
      if (hasImages) warnings.push(`${s.file}의 [${s.name}]에 맞는 사진이 없습니다.`);
      else if (s.body) extras.push({ name: s.name, ...splitBody(s.body) });
    }

    const pictures = [];
    const order = orderItems(node);
    for (const item of order) {
      if (item.dir) continue;
      const bare = stripExt(item.name);
      const s = find(keyOf(bare));
      const own = isMeaningless(cleanName(bare)) ? '' : cleanName(bare);
      const t = s ? splitBody(s.body) : { title: '', sub: '' };
      const parent = item.cover
        ? node === root ? '' : cleanName(node.rel.split('/').slice(-2)[0] || '')
        : folderTitle;
      const title = t.title || own || folderTitle;
      let group = t.title && own ? own : parent;
      if (keyOf(group || '-') === keyOf(title)) group = '';
      pictures.push({ type: 'image', ...base, src: `${node.rel}/${item.name}`, title, sub: t.sub, group });
    }

    for (const x of extras) {
      const target = pictures.find((p) => !p.sub);
      if (hasImages) {
        if (!target) {
          warnings.push(`${node.rel}의 설명을 넣을 사진이 없습니다: "${(x.title || x.sub).slice(0, 20)}"`);
          continue;
        }
        if (x.title) target.title = x.title;
        target.sub = x.sub;
      } else {
        const title = x.title || x.name;
        const group = x.title && x.name && x.name !== x.title ? x.name : '';
        slides.push({ type: 'text', ...base, src: null, title, sub: x.sub, group });
      }
    }

    let next = 0;
    let dirNo = 0;
    for (const item of order) {
      if (!item.dir) slides.push(pictures[next++]);
      else visit(item.dir, chain, node === root ? dirNo++ : chapter);
    }
  };
  visit(root, above, 0);
  return { path: rel, title: cleanName(root.name), slides, music, warnings };
}

async function readTextsOnly(sourceDir, rel) {
  const names = (await fs.readdir(path.join(sourceDir, rel))).filter((n) => /\.txt$/i.test(n) && !hidden(n));
  const sections = [];
  for (const t of names.sort(compareNames)) {
    const p = parseDescription(decodeText(await fs.readFile(path.join(sourceDir, rel, t))));
    sections.push(...p.sections.map((s) => ({ ...s, key: keyOf(stripImageExt(s.name)) })));
  }
  return { sections };
}


/** 이미 입력된 문구는 건드리지 않는다. 옮기지 못한 문구의 알림을 돌려준다 */
async function importTexts(sourceDir, rel, config) {
  const { slides, warnings } = await readTextSlides(sourceDir, rel);
  for (const s of slides) {
    if (s.type === 'text') {
      config.pages.push({ id: randomUUID(), folder: s.folder, before: 'start', title: s.title, sub: s.sub });
    } else if (!config.texts[s.src]) {
      const title = s.title === defaultTitle(s.src) ? undefined : s.title;
      if (title !== undefined || s.sub) config.texts[s.src] = { title, sub: s.sub };
    }
  }
  return warnings;
}

module.exports = { readTextSlides, importTexts };
