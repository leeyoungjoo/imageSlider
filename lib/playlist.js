'use strict';
// public/core.js 의 재생목록 만들기에 이 컴퓨터의 폴더를 이어 준다
const fs = require('node:fs/promises');
const path = require('node:path');
const core = require('../public/core');
const { decodeText, parseDescription } = require('./describe');
const { compareNames, keyOf, stripExt, stripImageExt, hidden } = core;

/** 폴더 안의 [{ name, dir }] 을 돌려주는 함수 */
const lister = (sourceDir) => async (rel) => (await fs.readdir(path.join(sourceDir, rel), { withFileTypes: true })).map((e) => ({ name: e.name, dir: e.isDirectory() }));

/** 폴더와 그 아래의 txt 문구까지 읽는다. 옛 설명.txt 를 옮길 때만 쓴다 */
async function readFolder(sourceDir, rel) {
  const root = await core.readFolder(lister(sourceDir), rel);
  const isMain = (n) => stripExt(n.normalize('NFC')) === '설명';
  const addTexts = async (node) => {
    // 설명.txt 가 먼저, 슬로건.txt 같은 다른 txt 는 그다음
    const texts = (await fs.readdir(path.join(sourceDir, node.rel))).filter((n) => /\.txt$/i.test(n) && !hidden(n))
      .sort((a, b) => isMain(b) - isMain(a) || compareNames(a, b));
    const plains = [];
    for (const t of texts) {
      const parsed = parseDescription(decodeText(await fs.readFile(path.join(sourceDir, node.rel, t))));
      node.sections.push(...parsed.sections.map((s) => ({ ...s, key: keyOf(stripImageExt(s.name)), file: `${node.rel}/${t}` })));
      if (parsed.plain) plains.push(parsed.plain);
    }
    node.plain = plains.join('\n');
    await Promise.all(node.dirs.map(addTexts));
  };
  await addTexts(root);
  return root;
}
const buildPlaylist = (sourceDir, rel, store) => core.buildPlaylist(lister(sourceDir), rel, store);

module.exports = { lister, readFolder, buildPlaylist, orderItems: core.orderItems, defaultTitle: core.defaultTitle, stripImageExt, hidden };
