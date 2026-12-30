'use strict';
// 이름 규칙은 웹 방식과 함께 쓰므로 public/core.js 에 있다
const { compareNames, leadingNumber, cleanName, keyOf, stripExt, isMeaningless } = require('../public/core');
module.exports = { compareNames, leadingNumber, cleanName, keyOf, stripExt, isMeaningless };
