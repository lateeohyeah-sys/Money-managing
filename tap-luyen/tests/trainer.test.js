// Phần dẫn tập: chia set, xen kẽ, từng bên, nghỉ, ước lượng thời gian, gợi ý tăng tải, test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, buildDay, defaultProgram } from '../js/program.js';
import { EX, BEATS } from '../js/exercises.js';
import { doseText, parseDose, hold, reps } from '../js/moves.js';
import { addDays } from '../js/util.js';
import {
  DEFAULT_PREFS, buildSteps, estimateMinutes, partsOf, needOf, phasesOf, beatAt, repSeconds,
  nextStep, itemProgress, pushSet, fixSet, popSet, clearItem, historyOf, resultText, resultLines, progressOf, trainedEx, daySessions, suggest, advise,
  testFromWork, sessionStats, moveDone, loadText, easierOf, resumeStep, outsideSets, tickedByHand,
} from '../js/trainer-core.js';

const TODAY = '2026-12-18';
const START = '2026-12-21';
const prog = (x = {}) => ({ ...defaultProgram(TODAY), ...x });
const env = (days = [], p = prog(), today = TODAY) => makeEnv({ prog: p, days, today });
const sess = (k, type, days = [], p) => buildDay(k, env(days, p)).sessions.find((s) => s.type === type);
const open = (s) => s.items.filter((i) => !i.blocked);
const m1 = (o) => ({ id: 'A.x.' + o.ex, ...o });

test('mọi bài trong 12 tuần đều có động tác, hình, và mã động tác không trùng trong buổi', () => {
  const levels = [
    [],
    [{ id: '2027-01-16', test: { kind: 'gate', tuckPara: 8, nowMax: 20, lean20: true } }, { id: '2027-01-17', pain: 1 }],
  ];
  for (const days of levels) {
    for (let i = -7; i < 84; i++) {
      for (const s of buildDay(addDays(START, i), env(days, prog(), '2027-03-20')).sessions) {
        const seen = new Set();
        for (const it of s.items) {
          assert.ok(it.moves.length, `${it.id} chưa có động tác`);
          for (const m of it.moves) {
            assert.ok(EX[m.ex], m.ex);
            assert.equal(m.id, `${it.id}.${m.ex}`);
            assert.match(m.id, /^[A-Za-z0-9_.-]{1,60}$/);
            assert.ok(!seen.has(m.id), `trùng ${m.id}`);
            seen.add(m.id);
            assert.ok(m.sets >= 1 && doseText(m), m.id);
            for (const a of m.alt || []) assert.ok(EX[a], a);
          }
        }
      }
    }
  }
});

test('số set và giây của động tác đúng với liều ghi trên bài', () => {
  const s = sess(START, 'A', [{ id: '2026-12-19', test: { kind: 'entry', tuckPara: 2, nowMax: 16, hspu: 2 } }]);
  const mv = (key, i = 0) => s.items.find((x) => x.key === key).moves[i];
  assert.deepEqual([mv('next').ex, mv('next').sets, mv('next').sec], ['tuck_para', 6, [2, 3]]);
  assert.deepEqual([mv('now').ex, mv('now').sets, mv('now').sec], ['tuck_touch', 4, [8, 8]]); // 50% của 16 s
  assert.deepEqual([mv('pppu').sets, mv('pppu').reps], [3, [5, 5]]);
  assert.equal(doseText(mv('row')), '3 × 10–12 mỗi bên');
  // Tuần 3: 8 × 2–4 s, 5 × 11 s, PPPU 4 × 6–8
  const w3 = sess('2027-01-04', 'A', [{ id: '2026-12-19', test: { kind: 'entry', nowMax: 16 } }]);
  assert.equal(doseText(w3.items.find((x) => x.key === 'next').moves[0]), '8 × 2–4 s');
  assert.equal(doseText(w3.items.find((x) => x.key === 'now').moves[0]), '5 × 11 s');
  assert.equal(doseText(w3.items.find((x) => x.key === 'pppu').moves[0]), '4 × 6–8');
  // Chưa có test: tạm tính theo max 15 s
  assert.deepEqual(sess(START, 'A').items.find((x) => x.key === 'now').moves[0].sec, [8, 8]);
  // Đổi bản "mức hiện tại"
  assert.equal(sess(START, 'A', [], prog({ nowVariant: 'chair' })).items.find((x) => x.key === 'now').moves[0].ex, 'tuck_chair');
  // HSPU: 5 × 1 rồi 3 lần hạ 5 s
  const b = sess('2026-12-23', 'B').items.find((x) => x.key === 'hspu');
  assert.deepEqual(b.moves.map(doseText), ['5 × 1', '3 × 5 s']);
  assert.equal(b.moves[0].act, 'hspu');
  assert.equal(b.moves[0].sets * b.moves[0].reps[1], b.counter.target);
  const hop = sess('2026-12-26', 'BM').items.find((x) => x.key === 'hop');
  assert.equal(hop.moves[0].sets * hop.moves[0].reps[1], hop.counter.target);
  assert.deepEqual(parseDose('4 × 6–8'), { sets: 4, n: [6, 8] });
});

test('các bước: bài xen kẽ đi luân phiên, từng bên trái trước, hết cặp thì nghỉ dài hơn', () => {
  const s = sess(START, 'A');
  const st = buildSteps(open(s));
  const seq = st.filter((x) => ['A.pppu', 'A.row'].includes(x.item)).map((x) => `${x.move.ex}${x.set + 1}${partsOf(x.move)[x.part].label.slice(4, 6)}`);
  assert.deepEqual(seq, ['pppu1', 'row1tr', 'row1ph', 'pppu2', 'row2tr', 'row2ph', 'pppu3', 'row3tr', 'row3ph']);
  // Giữa hai bên: sang tay ngay; giữa hai bài xen kẽ: 45 s
  const row1 = st.filter((x) => x.move.ex === 'row' && x.set === 0);
  assert.deepEqual(row1.map((x) => x.rest), [0, 45]);
  // Giữ tĩnh: theo cài đặt nghỉ
  assert.ok(st.filter((x) => x.item === 'A.next').every((x) => x.rest === 120));
  assert.ok(buildSteps(open(s), { ...DEFAULT_PREFS, rest: 180 }).filter((x) => x.item === 'A.next').every((x) => x.rest === 180));
  assert.equal(st[st.length - 1].rest, 0);
  // Buổi B: row nhiều hơn pike một set → set cuối nghỉ như bài đơn
  const b = buildSteps(open(sess('2026-12-23', 'B')));
  const pr = b.filter((x) => x.move.group === 'pr' && x.part === partsOf(x.move).length - 1);
  assert.deepEqual(pr.map((x) => x.move.ex), ['pike', 'row', 'pike', 'row', 'row']);
  // Chỉ còn một bài của cặp (bài kia đã xong) → nghỉ như bài đơn
  const only = buildSteps([s.items.find((x) => x.key === 'pppu')]);
  assert.deepEqual(only.map((x) => x.rest), [90, 90, 0]);
  // Vị trí n tăng đều trong từng động tác
  for (const id of new Set(st.map((x) => x.move.id))) {
    const list = st.filter((x) => x.move.id === id);
    assert.deepEqual(list.map((x) => x.n), list.map((_, i) => i));
    assert.equal(list.length, needOf(list[0].move));
  }
});

test('thời lượng ghi trên lịch sát với thời gian cộng từ từng set', () => {
  const at = [];
  for (let w = 0; w < 4; w++) for (let i = 0; i < 7; i++) at.push(addDays(START, 7 * w + i));
  for (const k of at) {
    for (const s of buildDay(k, env()).sessions) {
      const min = estimateMinutes(buildSteps(open(s)));
      const slack = s.type.startsWith('B') && s.type !== 'B' ? 10 : 6; // buổi breaking có phần tự do
      assert.ok(Math.abs(min - s.minutes) <= slack, `${k} ${s.type} ${s.variant}: ghi ${s.minutes}, cộng ${min}`);
    }
  }
  for (const k of [START, '2026-12-23']) {
    const q = sess(k, k === START ? 'A' : 'B', [{ id: k, quick: true }]);
    assert.ok(estimateMinutes(buildSteps(open(q))) <= 34, `bản 30 phút ${k}`);
  }
});

test('nhịp đếm khớp với chuyển động của hình', () => {
  for (const id of Object.keys(BEATS)) {
    const p = phasesOf(id);
    assert.ok(p.length >= 3 && p.every((x) => x.sec > 0), id);
    assert.ok(Math.abs(p.reduce((n, x) => n + x.sec, 0) - repSeconds(id)) < 1e-9);
  }
  const say = (t) => beatAt('pppu', t);
  assert.equal(say(1).label, 'Hạ');
  assert.equal(say(4.5).label, 'Đẩy');
  assert.equal(say(0).rep, 0);
  assert.equal(say(repSeconds('pppu') * 3 + 1).rep, 3);
  // Hạ 3 giây, đẩy 1 giây; curl lên 1 hạ 3
  const sec = (ex, label) => phasesOf(ex).find((x) => x.label === label).sec;
  assert.deepEqual([sec('pppu', 'Hạ'), sec('pppu', 'Đẩy'), sec('curl', 'Lên'), sec('curl', 'Hạ'), sec('row', 'Siết')], [3, 1, 1, 3, 1]);
  assert.equal(beatAt('tuck_para', 1), null);
});

test('ghi, sửa, bỏ từng lượt; tìm bước tiếp theo', () => {
  const s = sess(START, 'A');
  const items = open(s);
  const st = buildSteps(items);
  let w = {};
  assert.equal(nextStep(st, w), 0);
  const nextItem = s.items.find((x) => x.key === 'next');
  const m = nextItem.moves[0];
  const first = st.findIndex((x) => x.move.id === m.id);
  w = pushSet(w, m, 3);
  w = pushSet(w, m, 2.4, false);
  assert.deepEqual(w[m.id], { v: [3, 2], f: [1, 0] });
  assert.equal(nextStep(st, w, first), first + 2);
  assert.deepEqual(itemProgress(nextItem, w), { done: 2, need: 6 });
  w = fixSet(w, m, { value: 3, good: true });
  assert.deepEqual(w[m.id].v, [3, 3]);
  w = popSet(w, m);
  assert.deepEqual(w[m.id].v, [3]);
  assert.equal(popSet(w, m)[m.id], undefined);
  for (let i = 0; i < 5; i++) w = pushSet(w, m, 3);
  assert.ok(moveDone(w, m));
  assert.deepEqual(clearItem(w, nextItem), {});
  // Xong hết phía sau thì quay lại phần còn thiếu ở đầu
  assert.equal(nextStep(st, w, st.length - 1), st.length - 1);
  let all = {};
  for (const x of st) all = pushSet(all, x.move, 1);
  assert.equal(nextStep(st, all), -1);
  // Sửa một lượt ở giữa; lượt không có thì giữ nguyên
  assert.deepEqual(fixSet(w, m, { at: 1, value: 7, good: false })[m.id], { v: [3, 7, 3, 3, 3, 3], f: [1, 0, 1, 1, 1, 1] });
  assert.equal(fixSet(w, m, { at: 9, value: 7 }), w);
});

test('tập tiếp buổi đang dở: không quay lại bài đã bỏ qua, tôn trọng bài tích tay và set ghi ngoài', () => {
  const s = sess(START, 'A');
  const st = buildSteps(open(s));
  const primer = s.items.find((x) => x.key === 'primer');
  const next = s.items.find((x) => x.key === 'next');
  // Bỏ khởi động, đang ở set 3 của mức tiếp
  let w = pushSet(pushSet({}, next.moves[0], 3), next.moves[0], 3);
  const i = resumeStep(st, w);
  assert.deepEqual([st[i].move.ex, st[i].set], ['tuck_para', 2]);
  // Coi như xong (đã tích tay): bỏ qua các bước của bài đó
  assert.equal(st[nextStep(st, {}, 0, (x) => x.item === 'A.warm')].item, 'A.primer');
  assert.equal(tickedByHand(primer, {}, ['A.primer']), true);
  assert.equal(tickedByHand(primer, {}, []), false);
  for (let n = 0; n < 3; n++) w = pushSet(w, primer.moves[0], 3);
  assert.equal(tickedByHand(primer, w, ['A.primer']), false); // đủ set rồi thì dấu tích là của phần dẫn tập
  // Hop: đã bấm +3 hai lần ở Hôm nay, trong phần dẫn tập ghi thêm một set 3 cái
  const hop = sess('2026-12-26', 'BM').items.find((x) => x.key === 'hop');
  assert.equal(outsideSets({ ...hop, count: 6 }, {}), 2);
  assert.equal(outsideSets({ ...hop, count: 9 }, pushSet({}, hop.moves[0], 3)), 2);
  assert.equal(outsideSets({ ...hop, count: 0 }, pushSet({}, hop.moves[0], 3)), 0);
  assert.equal(outsideSets(next, w), 0);
});

test('lần trước và gợi ý tăng tải', () => {
  const row = m1(reps('row', 3, [10, 12], { side: true }));
  const day = (id, v, load, f = v.map(() => 1), key = 'A.row.row') => ({ id, work: { [key]: { v, f, load } } });
  const full = [12, 12, 12, 12, 12, 12];
  const days = [day('2026-12-21', [12, 12, 12, 11, 11, 10], 6), day('2026-12-26', full, 6, undefined, 'C.rowcore.row')];
  const h = historyOf('row', days, { before: '2026-12-28' });
  assert.deepEqual(h.map((x) => x.date), ['2026-12-26', '2026-12-21']);
  assert.equal(resultText(h[1], row), 'trái 12 · 12 · 11 | phải 12 · 11 · 10 lần · 6 kg');
  assert.deepEqual(resultLines(h[1], row), ['trái 12 · 12 · 11', 'phải 12 · 11 · 10 lần']);
  const up = suggest(row, h);
  assert.deepEqual([up.load, up.up], [7, true]);
  assert.match(up.text, /thêm 1 kg/);
  const keep = suggest(row, h.slice(1));
  assert.deepEqual([keep.load, keep.up], [6, false]);
  assert.equal(suggest(row, historyOf('row', [day('2026-12-21', [7, 7, 6, 6, 6, 5], 6)])).load, 5);
  assert.equal(suggest(row, []).load, null);
  assert.match(suggest(row, []).text, /Chai nước 1 L/);
  // Hỏng dáng thì chưa tăng
  assert.equal(suggest(row, historyOf('row', [day('2026-12-26', full, 6, [1, 1, 1, 1, 0, 1])])).up, false);
  // Lean: cần hai buổi liền đủ giây
  const lean = m1(hold('lean', 4, 15));
  const ld = (id, load) => day(id, [15, 15, 15, 15], load, undefined, 'B.lean.lean');
  assert.equal(suggest(lean, historyOf('lean', [ld('2026-12-23', 20)])).up, false);
  assert.equal(suggest(lean, historyOf('lean', [ld('2026-12-23', 20), ld('2026-12-30', 20)])).load, 22);
  // Set khởi động không tính vào lịch sử
  assert.equal(historyOf('lean', [day('2026-12-23', [10, 10], null, undefined, 'B.warm.lean')]).length, 0);
  // Bậc: hollow giữ đủ 30 s thì gợi ý lên bậc 2
  const hol = m1(hold('hollow', 3, [20, 30]));
  const hd = { id: '2026-12-23', work: { 'B.hollow.hollow': { v: [30, 30, 30], f: [1, 1, 1], stage: 0 } } };
  assert.equal(suggest(hol, historyOf('hollow', [hd]), 0).stageUp, true);
  assert.equal(suggest(hol, historyOf('hollow', [hd]), 1).stageUp, false);
  assert.equal(loadText('er', 0.75), '0,75 kg');
  // Đã đổi sang bản khác thì tính cho bản đó
  assert.equal(historyOf('frog_lift', [{ id: '2026-12-21', work: { 'A.next.tuck_para': { v: [3], f: [1], ex: 'frog_lift' } } }]).length, 1);
});

test('lời khuyên khi hai set liền hỏng dáng hoặc chưa đủ giây', () => {
  const m = sess(START, 'A').items.find((x) => x.key === 'next').moves[0];
  assert.equal(advise(m, { v: [3], f: [0] }), null);
  assert.equal(advise(m, { v: [3, 3], f: [0, 1] }), null);
  const a = advise(m, { v: [3, 3], f: [0, 0] });
  assert.equal(a.kind, 'form');
  assert.deepEqual(a.alt, ['frog_lift', 'tuck_touch']);
  assert.equal(advise(m, { v: [1, 1], f: [1, 1] }).kind, 'short');
});

test('bản dễ hơn: bài chỉ có gợi ý bằng chữ thì không có nút đổi, không lỗi', () => {
  for (const ex of Object.keys(EX)) {
    const m = m1(hold(ex, 3, [10, 15]));
    const a = advise(m, { v: [3, 3], f: [0, 0] });
    assert.equal(a.kind, 'form', ex);
    assert.ok(Array.isArray(a.alt) && a.alt.every((x) => EX[x] && x !== ex), ex);
  }
  assert.equal(typeof EX.wrist_palm.easier, 'string');
  assert.deepEqual(easierOf(m1(reps('wrist_palm', 1, 10))), []);
  assert.deepEqual(easierOf(m1(hold('tuck_para', 6, [2, 3], { alt: ['frog_lift', 'tuck_touch'] }))), ['frog_lift', 'tuck_touch']);
});

test('test có hướng dẫn: lấy lần tốt nhất đúng dáng, bài 5 × 20 s thì đạt / chưa', () => {
  const s = sess('2027-01-16', 'C');
  assert.equal(s.variant, 'test');
  const it = s.items.find((x) => x.key === 'test');
  const id = (ex) => it.moves.find((m) => m.ex === ex).id;
  let w = {
    [id('tuck_para')]: { v: [6, 9], f: [1, 0] },
    [id('tuck_touch')]: { v: [18, 21], f: [1, 1] },
    [id('lean')]: { v: [20, 20, 20, 20, 20], f: [1, 1, 1, 1, 1] },
  };
  assert.deepEqual(testFromWork(it, w), { tuckPara: 6, nowMax: 21, lean20: true });
  w = { ...w, [id('lean')]: { v: [20, 20, 20, 18, 20], f: [1, 1, 1, 1, 1] } };
  assert.equal(testFromWork(it, w).lean20, false);
  assert.deepEqual(testFromWork(it, {}), {});
  assert.deepEqual(itemProgress(it, w).need, 1 + 2 + 2 + 5); // phần "nếu còn sức" không bắt buộc
});

test('tổng kết buổi: số lượt, tỉ lệ đúng dáng, kỷ lục mới', () => {
  const s = sess('2026-12-28', 'A');
  const m = s.items.find((x) => x.key === 'next').moves[0];
  const r = s.items.find((x) => x.key === 'row').moves[0];
  const before = [{ id: START, work: { [m.id]: { v: [2, 3], f: [1, 1] }, [r.id]: { v: [12, 12], f: [1, 1], load: 6 } } }];
  const w = { [m.id]: { v: [4, 5, 0], f: [1, 0, 1] }, [r.id]: { v: [10, 10], f: [1, 1], load: 7 } };
  const st = sessionStats(s.items, w, before, '2026-12-28');
  assert.deepEqual([st.sets, st.good, st.holdSec], [4, 3, 9]);
  assert.deepEqual(st.bests.map((b) => b.text), ['Tuck planche trên para: 4 s (trước 3 s)', 'Row ba lô một tay: 7 kg (trước 6 kg)']);
});

test('tiến bộ từng động tác: số tốt nhất đúng dáng mỗi buổi, bài có tạ thì theo kg, khởi động không tính', () => {
  const days = [
    { id: '2026-12-26', work: { 'C.main.tuck_para': { v: [4, 6, 5], f: [1, 0, 1] }, 'C.row.row': { v: [12, 12], f: [1, 1], load: 6 } } },
    { id: '2026-12-21', work: { 'A.warm.tuck_para': { v: [9], f: [1] }, 'A.main.tuck_para': { v: [3, 3], f: [1, 1] }, 'A.row.row': { v: [12, 11], f: [1, 1], load: 5.5 } } },
    { id: '2026-12-23', work: { 'B.warm.lean': { v: [10], f: [1] } } },
  ];
  const p = progressOf('tuck_para', days);
  assert.deepEqual(p.points.map((x) => [x.date, x.value]), [['2026-12-21', 3], ['2026-12-26', 5]]); // set 6 giây hỏng dáng: không tính
  assert.equal(p.unit, 's');
  assert.equal(p.best, 5);
  assert.equal(p.last, 5);
  assert.equal(p.zero, true);
  assert.equal(p.goal.value, 5);
  const r = progressOf('row', days);
  assert.deepEqual([r.unit, r.zero, r.points.map((x) => x.value)], ['kg', false, [5.5, 6]]);
  assert.equal(progressOf('lean', days), null); // chỉ mới khởi động
  assert.equal(progressOf('film', days), null);
  assert.deepEqual(trainedEx(days), ['tuck_para', 'row']);
});

test('các buổi trong một ngày: số set, số set đúng dáng, không đếm bài theo phút và set bằng 0', () => {
  const work = {
    'C.warm.wrist_rock': { v: [240], f: [1] },
    'C.main.tuck_para': { v: [3, 0, 4], f: [1, 1, 0] },
    'BM.hop.hop2': { v: [3, 3], f: [1, 1] },
  };
  assert.deepEqual(daySessions(work), [
    { type: 'C', sets: 2, good: 1, moves: 2 },
    { type: 'BM', sets: 2, good: 2, moves: 1 },
  ]);
  assert.deepEqual(daySessions(undefined), []);
});
