// Đổi câu thì hình và câu phụ phải đổi theo: câu phụ nào cũng dùng đúng mẫu của thẻ, hình nào cũng đã được xem cùng với câu đang có.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARDS } from '../js/cards.js';
import { plain } from '../js/text.js';

/** Phần không đổi của 50 mẫu câu: câu phụ nào không có là lạc mẫu. */
const CORE = {
  1: /次第/, 2: /によ[りっ]/, 3: /なく[はも]ない/, 4: /というほど/, 5: /できれば|最悪/, 6: /てみないと/, 7: /はず/, 8: /分には/, 9: /との兼ね合い/, 10: /[早遅]く(て|ても)/,
  11: /っていうか/, 12: /はわかる/, 13: /はいいんですけど/, 14: /逆に/, 15: /だけならいい/, 16: /って言っても/, 17: /強いて/, 18: /ならまだしも/, 19: /かといって/, 20: /言われてみれば/,
  21: /てからじゃないと/, 22: /このままだと|下手したら/, 23: /くらいなら|いっそ/, 24: /とりあえず|様子を見ながら/, 25: /ここまで来たら/, 26: /待ち/, 27: /から逆算/, 28: /はまだこれから/, 29: /前提で/, 30: /[ちじ]ゃっ/,
  31: /うまく言えない/, 32: /ってことで/, 33: /関係ない/, 34: /件/, 35: /からしたら/, 36: /わけじゃない/, 37: /までは(自分で)?できる/, 38: /つもりだった/, 39: /なんだかんだ/, 40: /そもそも/,
  41: /どっちみち/, 42: /となると/, 43: /その分|た分/, 44: /いざ/, 45: /お互い様/, 46: /万が一/, 47: /そこまで/, 48: /て損はない/, 49: /つもりで/, 50: /どうせ.*なら/,
};
const clean = (t) => plain(t).replaceAll('*', '');
/** Đoạn chữ dài nhất có trong cả hai. */
function shared(a, b) {
  let best = '';
  for (let i = 0; i < a.length; i++) for (let j = a.length; j > i + best.length; j--) if (b.includes(a.slice(i, j))) best = a.slice(i, j);
  return best;
}

test('mẫu câu: câu mẫu và cả hai câu phụ đều dùng đúng mẫu đó', () => {
  const pattern = CARDS.filter((c) => c.k === 'p');
  assert.deepEqual(pattern.map((c) => c.n), Object.keys(CORE).map(Number));
  for (const c of pattern) for (const t of [c.sj.map((x) => x[1]).join(''), ...c.alt.map((x) => x[0])]) assert.match(clean(t), CORE[c.n], `thẻ ${c.n} ${clean(c.jp)}: câu phụ lạc mẫu`);
});

test('từ: câu mẫu và các cụm đi kèm đều có chữ của chính từ đó', () => {
  for (const c of CARDS.filter((x) => x.k === 'w')) {
    for (const t of [c.ex[0], ...c.col.map((x) => x[0])]) {
      const s = shared(clean(c.jp).replace(/[〜、]/g, ''), clean(t));
      assert.ok(/[\p{Script=Han}\p{Script=Katakana}]/u.test(s) || s.length > 1, `thẻ ${c.n} ${clean(c.jp)}: "${clean(t)}"`);
    }
  }
});

test('hình: thẻ nào cũng đã xem hình cùng với câu đang có (đổi câu thì xem lại hình rồi ghi vào tools/ve/hinh-duyet.json)', () => {
  const seen = JSON.parse(readFileSync(new URL('../tools/ve/hinh-duyet.json', import.meta.url), 'utf8'));
  assert.deepEqual(seen, Object.fromEntries(CARDS.map((c) => [c.n, [clean(c.jp), c.art || 1]])));
});
