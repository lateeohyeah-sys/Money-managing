// Câu tả hình và dấu chỉ: đủ 250 thẻ, ngắn, không mách nghĩa, dấu nằm gọn trong hình.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../js/cards.js';
import { LOOK } from '../js/data/nhin-hinh.js';
import { arrowPath, lookLine, marksOf } from '../js/marks.js';

const words = (t) => t.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [];

test('thẻ nào cũng có một câu tả hình, ngắn, bằng tiếng Việt', () => {
  assert.deepEqual(Object.keys(LOOK).map(Number), CARDS.map((c) => c.n));
  for (const { n } of CARDS) {
    const t = lookLine(n);
    assert.ok(t.length >= 20 && t.length <= 64, `${n}: ${t.length} chữ "${t}"`);
    assert.match(t, /^[\p{Lu}\d].*[.…]$/u, `${n}: "${t}"`);
    assert.doesNotMatch(t, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, `${n}: người đang đoán chưa cần thêm chữ Nhật`);
  }
  assert.equal(new Set(CARDS.map((c) => lookLine(c.n))).size, CARDS.length, 'không thẻ nào trùng câu');
});

test('câu tả hình không nói luôn nghĩa của thẻ', () => {
  for (const { n, vi } of CARDS) {
    const said = ` ${words(lookLine(n)).join(' ')} `;
    const mean = words(vi);
    for (let i = 0; i + 3 <= mean.length; i++) {
      const run = mean.slice(i, i + 3).join(' ');
      assert.ok(!said.includes(` ${run} `), `${n}: "${lookLine(n)}" mách "${run}"`);
    }
    for (const part of vi.split(/[,…]/).map((x) => words(x).join(' ')).filter((x) => x.includes(' '))) assert.ok(!said.includes(` ${part} `), `${n}: "${lookLine(n)}" mách "${part}"`);
  }
});

test('dấu chỉ nằm gọn trong hình và không rối', () => {
  const inside = (x, y, r) => x >= r && x <= 900 - r && y >= r && y <= 600 - r;
  for (const { n } of CARDS) {
    const list = marksOf(n);
    assert.ok(list.length <= 4, `${n}: nhiều dấu quá`);
    for (const m of list) {
      const [k, x, y, a, b] = m;
      if (k === '>') {
        assert.ok(inside(x, y, 16) && inside(a, b, 16), `${n}: mũi tên lòi ra ngoài`);
        assert.ok(b <= 560, `${n}: đầu mũi tên bị phần chữ che mất`);
        const len = Math.hypot(a - x, b - y);
        assert.ok(len >= 55 && len <= 420, `${n}: mũi tên dài ${Math.round(len)}`);
        for (const v of arrowPath(m).body.match(/-?[\d.]+/g)) assert.ok(Number.isFinite(Number(v)));
      } else if (k === 'o') assert.ok(inside(x - a, y - b, 6) && inside(x + a, y + b, 6), `${n}: vòng lòi ra ngoài`);
      else if (k === '|') assert.ok(inside(x, y, 10) && inside(a, b, 10), `${n}: vạch lòi ra ngoài`);
      else assert.ok('vx+-'.includes(k) && inside(x, y, 38), `${n}: dấu lạ ${k}`);
    }
  }
  assert.ok(CARDS.filter((c) => marksOf(c.n).length).length >= 30); // hình app tự vẽ thì mũi tên nằm sẵn trong hình
});
