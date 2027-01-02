// Hán Việt và cao độ: đủ cho 150 thẻ, khớp với chữ trên thẻ, file tạo sẵn khớp với nguồn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARDS, easyOf, isPattern } from '../js/cards.js';
import { PITCH } from '../js/data/cao-do.js';
import { HEADS, HUBS, KANJI, TAILS, TRAPS, WORD, amLine, amOf, cardsWith, faceParts, kanjiIn, piecesOf, tailOf, wordsIn } from '../js/han.js';
import { search } from '../js/search.js';
import { fold, morae, pitchRuns, plain } from '../js/text.js';
import { OUT as PITCH_OUT, build as buildPitch } from '../tools/cao-do.mjs';
import { OUT, build, rows } from '../tools/han-viet.mjs';

const japanese = (c) => [c.jp, ...(isPattern(c.n) ? [c.sj.map((x) => x[1]).join('')] : [c.ex[0]]), ...(c.alt || c.col).map((x) => x[0]), ...(c.ant ? [c.ant[0]] : []), ...(easyOf(c.n) ? [easyOf(c.n).jp] : [])];

test('file tạo sẵn khớp với nguồn (sửa nguồn thì chạy lại tools/han-viet.mjs, tools/cao-do.mjs)', () => {
  assert.equal(readFileSync(OUT, 'utf8'), build(rows()));
  assert.equal(readFileSync(PITCH_OUT, 'utf8'), buildPitch());
});

test('chữ Hán nào trên thẻ cũng có âm Hán Việt, âm On hoặc nghĩa', () => {
  const aside = (c) => [c.mn, c.tip, c.more, c.warn].filter(Boolean); // mẹo và lời dặn cũng có chữ Nhật
  const missing = new Set(CARDS.flatMap((c) => [...[...japanese(c), ...aside(c)].map(plain).join('')].filter((x) => /\p{Script=Han}/u.test(x) && x !== '々' && x !== '〆' && !KANJI.has(x))));
  assert.deepEqual([...missing], []);
  assert.equal(new Set(rows().map((r) => r[0])).size, rows().length, 'mỗi chữ một dòng');
  for (const [c, k] of KANJI) {
    assert.ok(k.ng, `${c} thiếu nghĩa`);
    assert.ok(k.am || '込捗辿'.includes(c), `${c} thiếu âm Hán Việt`);
    if (k.vd) assert.ok(` ${fold(k.vd)} `.includes(` ${fold(k.am)} `), `${c}: từ "${k.vd}" không có âm ${k.am}`);
  }
});

test('gỡ từng chữ: đủ mọi thẻ, ghép các mảnh lại đủ mọi chữ Hán của mặt thẻ', () => {
  for (const c of CARDS) {
    const { list, whole } = piecesOf(c.n);
    assert.ok(list.length && (whole || list.length === 1), `thẻ ${c.n} nhiều mảnh thì phải có câu ghép lại`);
    assert.ok(list.length === 1 || whole.length <= 60, `thẻ ${c.n}: câu ghép lại chỉ nói nghĩa đen, thật ngắn`);
    const shown = list.map((p) => plain(p.jp) + p.han).join('');
    for (const x of kanjiIn(plain(c.jp))) assert.ok(shown.includes(x), `thẻ ${c.n} thiếu ${x}`);
    for (const p of list) {
      assert.ok(p.ng, `thẻ ${c.n}: ${p.jp} thiếu nghĩa`);
      if (p.am) for (const x of kanjiIn(p.han)) assert.ok(KANJI.get(x).vd, `thẻ ${c.n}: âm của ${x} không có từ quen đi kèm thì đừng hiện`);
      if (p.like) assert.ok(kanjiIn(p.han).some((x) => ` ${fold(p.like)} `.includes(` ${fold(KANJI.get(x).am)} `)), `thẻ ${c.n}: "${p.like}" không có âm nào của ${p.han}`);
    }
  }
  assert.equal(amLine(123), 'dung thông · lợi');
  assert.equal(amLine(146), '', 'mặt thẻ chỉ có kana thì không gợi âm');
  assert.equal(amLine(100), '', 'âm không có từ quen đi kèm (tà ma) thì không gợi');
  assert.equal(amLine(34), '', 'mẫu câu thì không gợi');
  assert.equal(amOf('部長'), 'bộ trưởng', 'âm quen dùng của người Việt, không ghép từng chữ');
});

test('mặt thẻ dài xuống dòng giữa các mảnh nghĩa, không gãy giữa từ', () => {
  for (const c of CARDS) {
    const parts = faceParts(c.n);
    assert.equal(parts.join(''), c.jp, `thẻ ${c.n}: ghép lại phải đúng mặt thẻ, kể cả furigana`);
    for (const p of parts) assert.ok(plain(p).length <= 11, `thẻ ${c.n}: "${p}" dài quá một dòng trên màn hình nhỏ`);
    for (const p of parts.slice(1)) assert.ok(!/^[〜、]*[ぁ-ん]?[〜、]*$/.test(plain(p)), `thẻ ${c.n}: "${p}" quá ngắn để xuống dòng riêng`);
  }
  assert.deepEqual(faceParts(298).map(plain), ['そんな', 'つもり', 'じゃない']);
  assert.deepEqual(faceParts(32).map(plain), ['〜って', 'ことで', 'いいですか'], 'một chữ kana lẻ thì dính với chữ trước');
  assert.deepEqual(faceParts(283).map(plain), ['それはそれ、', 'これはこれ'], 'dấu 、 ở lại dòng trên');
  assert.equal(faceParts(123).length, 1, 'mặt thẻ ngắn thì để nguyên');
});

test('từ trong câu: có cách đọc, từ lệch nghĩa thì có lời giải', () => {
  for (const x of WORD.values()) {
    assert.ok(x.rd && x.ng && x.am, `${x.w} thiếu cách đọc, nghĩa hoặc âm`);
    if (x.rel === '!') assert.ok(x.note.length > 20, `${x.w} lệch nghĩa mà chưa giải thích`);
    if (x.rel === '~') assert.ok(x.note, x.w);
  }
  const off = [...WORD.values()].filter((x) => x.rel === '!').map((x) => x.w);
  for (const w of ['大丈夫', '必要', '下手']) assert.ok(off.includes(w), w);
  assert.ok(wordsIn(5).words.some((x) => x.w === '大丈夫' && x.rel === '!'));
});

test('bẫy Hán Việt: câu nào cũng có trong app, đủ hai loại', () => {
  const all = CARDS.flatMap((c) => japanese(c).map(plain));
  for (const x of TRAPS) assert.ok(all.some((t) => t.includes(x.w)), x.w);
  assert.ok(TRAPS.filter((x) => x.rel === '!').length >= 20 && TRAPS.filter((x) => x.rel === '=').length >= 20);
});

test('chữ nối nhiều thẻ: mỗi chữ từ hai thẻ trở lên', () => {
  assert.ok(HUBS.length >= 30);
  for (const x of HUBS) assert.ok(x.cards.length >= 2 && x.cards.every((n) => cardsWith(x.c).includes(n)), x.c);
});

test('quy tắc đoán âm On: ví dụ nào cũng đúng quy tắc', () => {
  for (const r of TAILS) for (const c of r.ex) assert.ok(tailOf(KANJI.get(c).am) === r && KANJI.get(c).on.some((o) => r.fits(o)), `${r.vi} ${c}`);
  const row = { r: 'らりるれろ', g: 'がぎぐげご', k: 'かきくけこ', h: 'はひふへほ', b: 'ばびぶべぼ', m: 'まみむめも', t: 'たちつてと', d: 'だぢづでど', s: 'さしすせそ', z: 'ざじずぜぞ' };
  for (const r of HEADS) {
    for (const c of r.ex) {
      const { am, on } = KANJI.get(c);
      assert.ok(r.vi.split(/, ?/).some((x) => am.startsWith(x)), `${r.vi} ${c} ${am}`);
      assert.ok(r.ja.split(/, ?/).some((x) => row[x]?.includes(on[0][0])), `${r.ja} ${c} ${on[0]}`);
    }
  }
});

test('tìm thẻ bằng âm Hán Việt, có dấu hoặc không', () => {
  assert.equal(search('dung thong')[0], 123);
  assert.equal(search('dung thông')[0], 123);
  assert.equal(search('thoả hiệp')[0], 64);
  assert.equal(search('chi chướng')[0], 98, 'âm không hiện trên thẻ vẫn tìm được');
});

test('cao độ: đủ 100 từ, đúng phách cao', () => {
  assert.deepEqual(Object.keys(PITCH).map(Number), CARDS.filter((c) => !isPattern(c.n)).map((c) => c.n));
  assert.deepEqual(morae('きゃっか'), ['きゃ', 'っ', 'か']);
  assert.deepEqual(pitchRuns("ねま'わし"), [[{ t: 'ね' }, { t: 'ま', up: true, drop: true }, { t: 'わし' }]]);
  assert.deepEqual(pitchRuns("かど' たつ'"), [[{ t: 'か' }, { t: 'ど', up: true, drop: false }], [{ t: 'た' }, { t: 'つ', up: true, drop: false }]]);
  assert.deepEqual(pitchRuns("そ'ご"), [[{ t: 'そ', up: true, drop: true }, { t: 'ご' }]]);
});
