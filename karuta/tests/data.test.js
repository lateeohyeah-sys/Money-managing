// Nội dung học: đủ 150 thẻ như trong PDF và 100 thẻ lời thoại, đúng cách ghi, có hình, có giọng đọc, lộ trình hợp lệ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, CONFUSABLES, FLOORS, OFFICE_TOTAL, SETS, SITUATIONS, STORY_FLOORS, STORY_TOTAL, TOTAL, WORDY_ART, card, cardsOf, comboOf, easyOf, extras, floorsBy, imgOf, isPattern, isStory, jpOf, mainJp, pdfPage, skyOf } from '../js/cards.js';
import { READINGS } from '../js/data/am-doc.js';
import { CLIPS, PACKS } from '../js/data/am-thanh.js';
import { EASY } from '../js/data/de-hon.js';
import { CREDITS, SCIENCE } from '../js/data/khoa-hoc.js';
import { duration, frames, has, join as splice, marksOf, packUrl, silence } from '../js/audio.js';
import { mediaList } from '../js/media.js';
import { RANKS, nextRank, rankAt } from '../js/rank.js';
import { search } from '../js/search.js';
import { fold, kana, looseRomaji, parts, plain, romaji, rubyRuns } from '../js/text.js';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Mọi đoạn tiếng Nhật của một thẻ. */
const japanese = (c) => [c.jp, ...(c.k === 'p' ? [c.sj.map((x) => x[1]).join(''), ...c.alt.map((x) => x[0])] : [c.ex[0], ...c.col.map((x) => x[0]), ...(c.ant ? [c.ant[0]] : [])]), ...(easyOf(c.n) ? [easyOf(c.n).jp] : [])];
const vietnamese = (c) => [c.vi, ...(c.k === 'p' ? [c.st.map((x) => x[1]).join(''), ...c.alt.map((x) => x[1]), c.tip] : [c.ex[1], c.mn, ...c.col.map((x) => x[1]), ...(c.ant ? [c.ant[1]] : [])]), ...(easyOf(c.n) ? [easyOf(c.n).vi] : [])];

test('đủ 250 thẻ: 50 mẫu câu, 100 từ, 100 lời thoại, đánh số liền', () => {
  assert.deepEqual([OFFICE_TOTAL, STORY_TOTAL, TOTAL], [150, 100, 250]);
  assert.deepEqual(CARDS.map((c) => c.n), Array.from({ length: 250 }, (_, i) => i + 1));
  assert.equal(CARDS.filter((c) => c.k === 'p').length, 50);
  assert.ok(CARDS.slice(0, 50).every((c) => c.k === 'p') && CARDS.slice(50).every((c) => c.k === 'w'));
  assert.deepEqual(CARDS.filter((c) => c.star).map((c) => c.n), [5, 27, 40, 52, 53, 61, 71, 72, 73, 103, 121, 140, 150]);
  assert.equal(new Set(CARDS.map((c) => plain(c.jp))).size, 250, 'không có thẻ trùng');
  assert.deepEqual(CARDS.filter((c) => isStory(c.n)).map((c) => c.n), Array.from({ length: 100 }, (_, i) => i + 151));
  assert.deepEqual(SETS.flatMap(cardsOf), CARDS.map((c) => c.n), '25 bộ, mỗi bộ 10 thẻ liền nhau');
});

test('thẻ lời thoại: mỗi thẻ ghi rõ chap và tình huống, câu ngắn vừa một hơi', () => {
  for (const c of CARDS.filter((x) => isStory(x.n))) {
    const [chap, sit] = c.src;
    assert.ok(Number.isInteger(chap) && chap > 0 && chap < 3000, `thẻ ${c.n}: số chap`);
    assert.ok(sit && sit.length <= 110, `thẻ ${c.n}: tình huống`);
    assert.ok(c.ex[1].length <= 130, `thẻ ${c.n}: lời thoại dài ${c.ex[1].length} chữ`);
    assert.ok(plain(c.ex[0]).length <= 62, `thẻ ${c.n}: câu Nhật dài ${plain(c.ex[0]).length} chữ`);
    assert.equal(c.col.length, 2, `thẻ ${c.n}: một câu ở công ty, một câu đời thường`);
  }
  assert.ok(CARDS.filter((c) => !isStory(c.n)).every((c) => !c.src));
});

test('mỗi thẻ đủ phần: nghĩa, câu, hai câu phụ, mẹo hoặc giải thích', () => {
  for (const c of CARDS) {
    for (const v of vietnamese(c)) assert.ok(v && v.trim(), `thẻ ${c.n} thiếu tiếng Việt`);
    for (const j of japanese(c)) assert.ok(j && j.trim(), `thẻ ${c.n} thiếu tiếng Nhật`);
    if (c.k === 'p') assert.equal(c.alt.length, 2, `thẻ ${c.n}`);
    else assert.ok(c.col.length >= 1 && c.col.length <= 2, `thẻ ${c.n}`);
    assert.ok(extras(c.n).length >= 2 || c.col, `thẻ ${c.n}`);
  }
  assert.equal(CARDS.flatMap((c) => c.alt || []).length, 100);
  assert.equal(CARDS.flatMap((c) => c.col || []).length, 350);
  assert.equal(CARDS.flatMap((c) => c.notes || []).length, 87);
});

test('nói dễ hơn: chỉ thẻ công sở, một câu ngắn có chỗ nhấn, khác câu chính', () => {
  assert.equal(Object.keys(EASY).length, 105);
  const seen = new Set();
  for (const n of Object.keys(EASY).map(Number)) {
    const { id, jp, vi } = easyOf(n);
    assert.ok(!isStory(n) && card(n), `thẻ ${n}`);
    assert.equal(id, `d${n}`);
    assert.equal((jp.match(/\*/g) || []).length, 2, `thẻ ${n}: một chỗ nhấn`);
    assert.match(jp, /[。？…]$/, `thẻ ${n}`);
    assert.match(vi, /[.?…]$/, `thẻ ${n}`);
    assert.ok(plain(jp).length <= 28, `thẻ ${n}: dài ${plain(jp).length} chữ`);
    assert.notEqual(plain(jp), plain(mainJp(n)), `thẻ ${n}`);
    assert.ok(!seen.has(plain(jp)), `thẻ ${n}: trùng câu`);
    seen.add(plain(jp));
  }
  assert.equal(easyOf(200), null, 'câu trong truyện vốn đã là câu hằng ngày');
});

test('thẻ đổi câu ở bản 1.5: ghi lại câu cũ, hình vẽ lại mang tên mới', () => {
  const edited = CARDS.filter((c) => c.ed);
  assert.equal(edited.length, 50);
  for (const c of edited) {
    assert.ok(isStory(c.n) && c.ed === 2, `thẻ ${c.n}`);
    assert.ok(c.was.length === 2 && c.was.every(Boolean), `thẻ ${c.n}: câu cũ`);
    assert.notEqual(plain(c.was[0]), plain(c.jp), `thẻ ${c.n}`);
    assert.ok(rubyRuns(c.was[0]).every((r) => r.r !== undefined || !/\p{Script=Han}/u.test(r.t)), `thẻ ${c.n}: furigana của câu cũ`);
  }
  assert.ok(CARDS.every((c) => !c.was || c.ed));
  const redrawn = CARDS.filter((c) => c.art).map((c) => c.n);
  assert.equal(redrawn.length, 9);
  for (const n of redrawn) {
    assert.equal(imgOf(n), `img/${n}-2.webp`);
    assert.ok(!existsSync(join(APP, `img/${n}.webp`)), `thẻ ${n}: hình cũ còn sót`);
  }
});

test('cách ghi furigana và chỗ nhấn đúng ở mọi câu', () => {
  const texts = [...CARDS.flatMap((c) => japanese(c).map((t) => [c.n, t])), ...SETS.map((s) => [`bộ ${s.n}`, s.combo.sj.map((x) => x[1]).join('')])];
  for (const [n, t] of texts) {
    assert.equal((t.match(/\*/g) || []).length % 2, 0, `${n}: dấu * lẻ: ${t}`);
    assert.ok(!/[{}|]/.test(plain(t)), `${n}: ngoặc furigana hỏng: ${t}`);
    for (const r of rubyRuns(t)) {
      if (r.r !== undefined) assert.match(r.r, /^[ぁ-ゖァ-ヺー、]+$/, `${n}: cách đọc phải là kana: ${t}`);
      else assert.ok(!/[\p{Script=Han}]/u.test(r.t.replace(/々/g, '')), `${n}: chữ Hán thiếu furigana: ${r.t} trong ${t}`);
    }
  }
});

test('câu chia màu: tiếng Nhật và tiếng Việt dùng đúng cùng bộ màu', () => {
  const colors = (list) => [...new Set(list.map((x) => x[0]).filter(Boolean))].sort().join();
  for (const c of CARDS.filter((x) => x.k === 'p')) assert.equal(colors(c.st), colors(c.sj), `thẻ ${c.n}`);
  for (const s of SETS) assert.equal(colors(s.combo.st), colors(s.combo.sj), `câu ghép ${s.n}`);
  for (const c of CARDS.filter((x) => x.k === 'w')) {
    assert.ok(parts(c.ex[0]).some((p) => p.hl), `thẻ ${c.n}: câu Nhật thiếu chỗ nhấn`);
    assert.ok(parts(c.ex[1]).some((p) => p.hl), `thẻ ${c.n}: câu Việt thiếu chỗ nhấn`);
  }
});

test('hình: đủ file, có màu nền', () => {
  for (let n = 1; n <= TOTAL; n++) {
    assert.ok(existsSync(join(APP, imgOf(n))), imgOf(n));
    const [top, edges] = skyOf(n);
    assert.match(top, /^#[0-9a-f]{6}$/, `màu thẻ ${n}`);
    for (const edge of edges.split('|')) {
      assert.match(edge, /^#[0-9a-f]{6}( [\d.]+ #[0-9a-f]{6})*$/, `mép hình ${n}`);
      const at = edge.split(' ').filter((x) => x[0] !== '#').map(Number);
      assert.ok(at.every((x, i) => x > (at[i - 1] ?? 0) && x < 100), `mốc màu ở mép hình ${n}`);
    }
  }
  for (const n of WORDY_ART) assert.ok(imgOf(n, true) !== imgOf(n) && existsSync(join(APP, imgOf(n, true))), `thẻ ${n}: thiếu bản hình đã xoá chữ`);
  assert.equal(imgOf(1, true), imgOf(1), 'hình không có chữ thì dùng luôn bản gốc');
  const say = SCIENCE.map((x) => x.text).join(' ') + CREDITS.join(' ');
  assert.equal(say.split(`${WORDY_ART.length} hình có`).length, 3, 'phần giải thích ghi đúng số hình đã xoá chữ');
  const cached = mediaList();
  for (const f of readdirSync(join(APP, 'img'))) assert.ok(cached.includes(`img/${f}`), `${f} chưa có trong danh sách tải sẵn`);
  for (const f of ['di-xe', 'an-mung', 'nguoi-moi', 'tien-boi', 'dong-khoa', 'truong-phong']) assert.ok(existsSync(join(APP, `img/${f}.webp`)), f);
});

test('giọng đọc: câu nào cũng có, vị trí cắt khớp file, mốc sáng khớp số mảnh', () => {
  const want = [];
  for (const c of CARDS) want.push(`h${c.n}`, `s${c.n}`, ...extras(c.n).map((x) => x.id), ...(easyOf(c.n) ? [`d${c.n}`] : []));
  for (const s of SETS) want.push(`b${s.n}`);
  for (const id of want) assert.ok(has(id), `thiếu giọng đọc ${id}`);
  assert.equal(Object.keys(CLIPS).length, want.length, 'không có giọng thừa');

  const packs = PACKS.map((_, i) => readFileSync(join(APP, packUrl(i + 1))));
  assert.equal(packs.length, 25);
  // Tên file mang mã nội dung: đọc lại câu nào thì tên đổi, máy đã cài mới biết đường tải bản mới
  packs.forEach((b, i) => assert.equal(PACKS[i], `${String(i + 1).padStart(2, '0')}-${createHash('sha256').update(b).digest('hex').slice(0, 8)}`));
  const end = new Array(26).fill(0);
  for (const [id, [p, off, len, ms, marks]] of Object.entries(CLIPS)) {
    assert.equal(off, end[p], `${id}: các câu phải nối liền nhau`);
    end[p] = off + len;
    const b = packs[p - 1].subarray(off, off + len);
    assert.ok(b[0] === 0xff && (b[1] & 0xe0) === 0xe0, `${id}: không bắt đầu bằng khung mp3`);
    assert.ok(Math.abs(frames(b) * 24 - ms) < 130, `${id}: độ dài ghi ${ms} ms, đếm khung ra ${frames(b) * 24} ms`);
    for (const m of marks || []) if (m) assert.ok(m[0] < m[1] && m[1] <= ms, `${id}: mốc sai`);
  }
  packs.forEach((b, i) => assert.equal(end[i + 1], b.length, `tầng ${i + 1}`));
  for (const c of CARDS) {
    assert.equal(marksOf(`s${c.n}`).length, c.k === 'p' ? c.sj.length : c.ex[0].split('*').length, `mốc của câu ${c.n}`);
    if (easyOf(c.n)) assert.equal(marksOf(`d${c.n}`).length, 3, `mốc của câu dễ ${c.n}`);
    assert.ok(duration(`h${c.n}`) > 300);
  }
  assert.ok(packs.reduce((a, b) => a + b.length, 0) < 16e6, 'tổng giọng đọc dưới 16 MB');
});

test('nghe rảnh tay: ghép nhiều câu thành một bản liền, đúng giây bắt đầu của từng câu', () => {
  const ids = ['h71', 's71', 'h5'];
  const cut = (id) => {
    const [p, off, len] = CLIPS[id];
    return readFileSync(join(APP, packUrl(p))).subarray(off, off + len);
  };
  const clips = [cut(ids[0]), silence(1800), cut(ids[1]), silence(900), cut(ids[2])];
  const { parts, at, total } = splice(clips);
  assert.ok(clips[0].includes('Info') && !parts.some((b) => Buffer.from(b).includes('Info')), 'không còn khung ghi độ dài riêng của từng câu');
  const real = [duration(ids[0]), 1800, duration(ids[1]), 900, duration(ids[2])];
  let t = 0;
  real.forEach((ms, i) => {
    assert.ok(Math.abs(at[i] * 1000 - t) < 130 * (i + 1), `đoạn ${i + 1} bắt đầu lúc ${at[i]} giây, mong khoảng ${t / 1000}`);
    t += ms;
  });
  assert.ok(Math.abs(total * 1000 - t) < 500);
  // Mọi khung cùng một tốc độ bit, nên máy tính được độ dài và tua đúng chỗ
  assert.equal(parts.reduce((a, b) => a + b.length, 0), Math.round((total / 0.024) * 120));
});

test('lộ trình trộn: mỗi thẻ một lần, thẻ dễ lẫn cách nhau ít nhất hai tầng, câu ghép nằm trọn trong tầng', () => {
  assert.equal(FLOORS.length, 15);
  assert.ok(FLOORS.every((f) => f.cards.length === 10));
  assert.equal(new Set(FLOORS.flatMap((f) => f.cards)).size, 150);
  const floor = new Map(FLOORS.flatMap((f, i) => f.cards.map((n) => [n, i])));
  const together = (a, b) => SETS.some((s) => s.combo.cards.includes(a) && s.combo.cards.includes(b)); // câu ghép của PDF dùng cả hai
  const near = CONFUSABLES.filter((g) => !g.ids.some(isStory)).flatMap((g) => g.ids.flatMap((a) => g.ids.filter((b) => a < b && !together(a, b) && Math.abs(floor.get(a) - floor.get(b)) < 2).map((b) => `${a}-${b}`)));
  assert.deepEqual(near, ['91-124'], 'chỉ một cặp phải nằm ở hai tầng liền nhau');
  const pairs = [...new Set(CONFUSABLES.filter((g) => !g.ids.some(isStory)).flatMap((g) => g.ids.flatMap((a) => g.ids.filter((b) => a < b).map((b) => `${a}-${b}`))))].map((x) => x.split('-').map(Number));
  const far = pairs.filter(([a, b]) => Math.abs(floor.get(a) - floor.get(b)) >= 2).length;
  assert.ok(SCIENCE.some((x) => x.text.includes(`${far} trên ${pairs.length} cặp dễ lẫn`)), `phần "Vì sao học kiểu này" phải ghi ${far} trên ${pairs.length}`);
  for (const f of FLOORS) for (const n of comboOf(`b${f.combo}`).cards) assert.ok(floor.get(n) <= FLOORS.indexOf(f), `câu ghép ${f.combo} cần thẻ ${n} ở tầng sau`);
  const pdf = floorsBy('pdf');
  assert.deepEqual(pdf.flatMap((f) => f.cards), CARDS.map((c) => c.n));
  for (const order of ['mix', 'pdf']) {
    const all = floorsBy(order);
    assert.equal(all.length, 25);
    assert.equal(new Set(all.flatMap((f) => f.cards)).size, 250);
    assert.deepEqual([...new Set(all.map((f) => f.combo))].sort((a, b) => a - b), SETS.map((s) => s.n));
    assert.ok(all.slice(0, 15).every((f) => f.cards.every((n) => !isStory(n))) && all.slice(15).every((f) => f.cards.every(isStory)), 'truyện nằm trên công sở');
  }
  assert.deepEqual(floorsBy('mix').slice(0, 15), FLOORS, 'thứ tự 15 tầng cũ không đổi');
  for (const f of STORY_FLOORS) assert.ok(comboOf(`b${f.combo}`).cards.every((n) => f.cards.includes(n)), `câu ghép ${f.combo} dùng thẻ của chính tầng đó`);
});

test('mỗi nhóm năm thẻ mới không có hai thẻ dễ lẫn', () => {
  const rival = new Set(CONFUSABLES.flatMap((g) => g.ids.flatMap((a) => g.ids.map((b) => `${a}-${b}`))));
  for (const f of [...FLOORS, ...STORY_FLOORS]) for (const half of [f.cards.slice(0, 5), f.cards.slice(5)]) for (const a of half) for (const b of half) if (a !== b) assert.ok(!rival.has(`${a}-${b}`), `${a} và ${b}`);
});

test('nhóm dễ lẫn, tình huống, câu ghép: chỉ nhắc tới thẻ có thật', () => {
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL;
  for (const g of CONFUSABLES) {
    assert.ok(g.ids.length >= 2 && g.ids.every(ok), g.title);
    assert.deepEqual(Object.keys(g.diff).map(Number).sort((a, b) => a - b), [...g.ids].sort((a, b) => a - b), g.title);
  }
  assert.equal(SITUATIONS.length, 24);
  for (const s of SITUATIONS) assert.ok(s.cards.length === 4 && s.cards.every(ok), s.title);
  for (const s of SETS) {
    assert.ok(s.combo.cards.length >= 2 && s.combo.cards.every(ok));
    const text = plain(s.combo.sj.map((x) => x[1]).join(''));
    assert.ok(text.length > 10 && s.combo.turn && s.combo.sit, `bộ ${s.n}`);
  }
});

test('bẫy âm đọc: đúng những chữ có chú thích, đáp án khớp chú thích', () => {
  const notes = new Map(CARDS.flatMap((c) => (c.notes || []).map(([w, r]) => [w, r])));
  assert.deepEqual(Object.keys(READINGS).sort(), [...notes.keys()].sort());
  for (const [w, [good, trap]] of Object.entries(READINGS)) {
    assert.equal(good, notes.get(w), w);
    assert.notEqual(good, trap, w);
    assert.match(good + trap, /^[ぁ-ゖァ-ヺー、]+$/, w);
  }
});

test('số trang trong PDF', () => {
  assert.equal(pdfPage(1), 7);
  assert.equal(pdfPage(10), 16);
  assert.equal(pdfPage(11), 21);
  assert.equal(pdfPage(150), 212);
});

test('tìm thẻ bằng chữ Nhật, kana, romaji, tiếng Việt có hoặc không dấu', () => {
  const first = (q) => search(q)[0];
  const id = (jp) => CARDS.find((c) => plain(c.jp) === jp).n;
  assert.equal(first('根回し'), id('根回し'));
  assert.equal(first('ねまわし'), id('根回し'));
  assert.equal(first('nemawashi'), id('根回し'));
  assert.equal(first('たたき台'), id('たたき台'));
  assert.equal(first('tatakidai'), id('たたき台'));
  assert.equal(first('todokooru'), id('滞る'));
  assert.ok(search('dinh tre').includes(id('滞る')));
  assert.ok(search('đình trệ').includes(id('滞る')));
  assert.equal(first('71'), 71);
  assert.deepEqual(search('không có thẻ này đâu nhé'), []);
  assert.deepEqual(search('   '), []);
});

test('đọc chữ: kana, romaji, bỏ dấu', () => {
  assert.equal(plain('{根回|ねまわ}し'), '根回し');
  assert.equal(kana('*{見切|みき}り*{発車|はっしゃ}'), 'みきりはっしゃ');
  assert.equal(romaji('みきりはっしゃ'), 'mikirihassha');
  assert.equal(romaji('ボールをもつ'), 'booruomotsu'.replace('oo', 'o'));
  assert.equal(looseRomaji('Tōkyō ou'), looseRomaji('tkyo'));
  assert.equal(fold('Hậu quả ĐẨY'), 'hau qua day');
});

test('chức vụ tăng dần theo số thẻ vững', () => {
  assert.equal(rankAt(0), 0);
  assert.equal(rankAt(14), 0);
  assert.equal(rankAt(15), 1);
  assert.equal(RANKS[rankAt(150)].jp, '社長');
  assert.equal(rankAt(250), RANKS.length - 1);
  assert.equal(RANKS.at(-1).jp, '会長');
  assert.equal(nextRank(RANKS.length - 1), null);
  for (let i = 1; i < RANKS.length; i++) assert.ok(RANKS[i].from > RANKS[i - 1].from && RANKS[i].from <= TOTAL);
});

test('phần giải thích có nguồn, phần ghi công có đủ giọng đọc và font', () => {
  for (const x of SCIENCE) {
    assert.ok(x.title && x.text && x.links.length, x.title);
    for (const [name, url] of x.links) assert.ok(name && /^https:\/\//.test(url), url);
  }
  const text = CREDITS.map((x) => x.join(' ')).join(' ');
  for (const need of ['VOICEVOX:玄野武宏', 'VOICEVOX:No.7', 'VOICEVOX:猫使アル', 'Be Vietnam Pro', 'Zen Maru Gothic', 'Yuji Syuku', 'FSRS']) assert.ok(text.includes(need), need);
});

test('ảnh và tiếng đủ nhẹ để tải sẵn trên điện thoại', () => {
  let img = 0;
  for (let n = 1; n <= TOTAL; n++) {
    const s = statSync(join(APP, imgOf(n))).size;
    assert.ok(s < 60e3, `${imgOf(n)} nặng ${s}`);
    img += s;
  }
  assert.ok(img < 5e6);
  assert.ok(mainJp(1).length && isPattern(1) && jpOf(71));
});
