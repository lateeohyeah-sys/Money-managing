// Mô hình trí nhớ, cách ghép một lượt học, cách chấm và dự báo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, FLOORS, SETS, SITUATIONS, TOTAL, card, isPattern, isStory } from '../js/cards.js';
import { dayOf, fullDate, jpDate, weekIndex, weekdayShort } from '../js/days.js';
import { first, intervalFor, next, recallChance } from '../js/fsrs.js';
import {
  BACKLOG, BATCH, DICH, DUE_CAP, SOLID, answer, chance, changed, compose, composePractice, composeTranslate, dueCards, estimate, firstGrade, flagWeak, formatFor,
  isSolid, mend, met, moreItems, nextRide, pickDue, preview, renewed, review, rivals, seeded, spread, takes, totals, unseen,
} from '../js/session.js';
import { forecast } from '../js/sim.js';
import { DEFAULTS, cleanState, emptyState } from '../js/state.js';

const DAY = 20800;
/** Số liệu của một thẻ đã học đúng câu đang có trong app. */
const rec = (n, c) => ({ ...c, ...(card(n).ed ? { ed: card(n).ed } : {}) });
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} ≠ ${b}`);
const fresh = (set = {}) => Object.assign(emptyState(), { set: { ...DEFAULTS, ...set } });

/** Trả lời hết một lượt. grade(item) → 1…3 (mặc định: bật ra). */
function play(st, { grade = () => 3, known = () => false, hour = 8, max = 1000 } = {}) {
  const seen = [];
  while (!st.session.done) {
    const item = st.session.q[st.session.i];
    seen.push(item);
    answer(st, { g: item.k === 'intro' ? 3 : grade(item, st), known: item.k === 'intro' && known(item.n), ms: 5000, hour });
    assert.ok(seen.length < max, 'lượt học không dừng');
  }
  return seen;
}
const ride = (st, day, opts = {}) => {
  st.session = compose(st, day, { rnd: seeded(day * 7 + (opts.hour || 8)), hour: 8, ...opts });
  return st.session;
};
/** Học trọn một ngày: lượt đi rồi lượt về. */
function fullDay(st, day, opts = {}) {
  for (const hour of [8, 18]) {
    const s = ride(st, day, { hour });
    if (s.q.length) play(st, { ...opts, hour });
  }
}

// ---------- FSRS ----------

test('FSRS-6 cho cùng kết quả với thư viện ts-fsrs 5.4.2', () => {
  // [chấm, cách lần trước mấy ngày, độ bền, độ khó, hẹn lại sau mấy ngày]
  const runs = [
    [[3, 0, 2.3065, 2.118104, 3], [3, 1, 7.315301, 2.111214, 7], [3, 4, 23.188957, 2.104331, 23], [3, 12, 62.926055, 2.097455, 63], [1, 30, 3.090654, 7.387716, 3], [3, 1, 5.115637, 7.375556, 5], [2, 3, 8.171657, 8.243, 8], [4, 8, 23.950071, 7.641121, 24]],
    [[1, 0, 0.212, 6.4133, 1], [3, 1, 1.886788, 6.402115, 3], [1, 2, 0.505065, 8.802628, 1], [3, 1, 1.554169, 8.789054, 3], [3, 2, 3.603149, 8.775493, 4]],
    [[4, 0, 8.2956, 1, 8], [3, 7, 36.056468, 1, 36], [2, 20, 77.109686, 4.010609, 77]],
  ];
  for (const run of runs) {
    let c = null;
    run.forEach(([g, days, s, d], i) => {
      c = c ? next(c, g, days) : first(g);
      near(c.s, s, s * 2e-4, `bước ${i + 1} độ bền`);
      near(c.d, d, 2e-3, `bước ${i + 1} độ khó`);
    });
  }
});

test('khả năng nhớ giảm dần, tới đúng độ bền thì còn 90%', () => {
  near(recallChance(0, 5), 1, 1e-9, 'vừa ôn');
  near(recallChance(5, 5), 0.9, 1e-9, 'sau đúng độ bền');
  for (let d = 1; d < 60; d++) assert.ok(recallChance(d, 5) < recallChance(d - 1, 5));
  near(intervalFor(12, 0.9), 12, 1e-9, 'khoảng cách ở mức 90%');
  assert.ok(intervalFor(12, 0.95) < 12 && intervalFor(12, 0.85) > 12);
  near(recallChance(intervalFor(12, 0.95), 12), 0.95, 1e-9, 'hẹn lại đúng mức muốn nhớ');
  assert.ok(SOLID >= 7 && recallChance(7, SOLID) >= 0.9, 'vững = để yên một tuần vẫn nhớ khoảng 9/10');
});

test('chấm cao hơn thì hẹn xa hơn, quên thì về gần', () => {
  const c = { s: 10, d: 5 };
  const [a, b, d] = [1, 2, 3].map((g) => next(c, g, 10).s);
  assert.ok(a < c.s && c.s < b && b < d);
});

// ---------- Ngày ----------

test('ngày học bắt đầu lúc 4 giờ sáng', () => {
  const at = (h, d = 22) => dayOf(new Date(2026, 11, d, h, 30).getTime());
  assert.equal(at(23), at(9));
  assert.equal(at(1, 23), at(9), 'học lúc 1 giờ đêm vẫn thuộc hôm trước');
  assert.equal(at(5, 23), at(9) + 1);
  assert.equal(jpDate(at(9)), '2026年12月22日');
  assert.equal(fullDate(at(9)), 'Thứ ba, 22/12/2026');
  assert.equal(weekIndex(at(9)), 1);
  assert.equal(weekdayShort(at(9)), 'T3');
});

// ---------- Ghép lượt ----------

test('lượt đầu tiên: mười thẻ của tầng 1, mỗi thẻ gặp ba lần trở lên theo ba kiểu', () => {
  const st = fresh({ deck: 'cs' });
  const s = ride(st, DAY);
  const news = s.q.filter((x) => x.k === 'intro').map((x) => x.n);
  assert.deepEqual(news, FLOORS[0].cards);
  for (const n of news) {
    const kinds = s.q.filter((x) => x.n === n).map((x) => x.k);
    assert.deepEqual(kinds, ['intro', 'recall', isPattern(n) ? 'build' : 'cloze'], `thẻ ${n}`);
  }
  // Xem mặt → tự nhớ, theo từng nhóm 5 thẻ
  const kinds = s.q.map((x) => x.k).join(' ');
  assert.ok(kinds.startsWith('intro intro intro intro intro recall recall recall recall recall intro'), kinds);
  assert.equal(s.q.at(-1).k, 'combo', 'cả tầng xong thì ghép câu');
  assert.equal(s.q.at(-1).id, `b${FLOORS[0].combo}`);
});

test('nhóm nào cũng không hỏi ngay thẻ vừa xem xong', () => {
  for (let i = 0; i < 40; i++) {
    const st = fresh();
    st.session = compose(st, DAY, { rnd: seeded(i) });
    st.session.q.forEach((x, k, q) => {
      if (x.k !== 'recall') return;
      const intro = q.findLastIndex((y, j) => j < k && y.k === 'intro' && y.n === x.n);
      const steps = k - intro - 1;
      assert.ok(steps >= 1 || q.filter((y) => y.k === 'intro').length < 2, `lượt ${i}: hỏi lại thẻ ${x.n} ngay sau khi xem`);
    });
  }
});

test('học hết ngày: đủ số thẻ mới, lượt đi và lượt về đều ghi nhận', () => {
  for (const [pace, first] of [[10, 5], [15, 10], [20, 10], [30, 15]]) {
    const st = fresh({ pace });
    assert.equal(nextRide(st, DAY, 8).nw, first, `nhịp ${pace}: lượt đi`);
    fullDay(st, DAY);
    assert.equal(st.log[DAY].nw, pace, `nhịp ${pace}`);
    assert.equal(st.log[DAY].trip, 3);
    assert.equal(nextRide(st, DAY, 20).nw, 0, 'đủ thẻ mới rồi thì thôi');
    assert.equal(st.start, DAY);
  }
});

test('lỡ lượt đi thì lượt về bù đủ số thẻ mới của ngày', () => {
  const st = fresh({ pace: 15 });
  ride(st, DAY, { hour: 19 });
  play(st, { hour: 19 });
  assert.equal(st.log[DAY].nw, 15);
  assert.equal(st.log[DAY].trip, 2);
});

test('lượt đi dừng giữa chừng: học tiếp đúng chỗ, số thẻ mới không tính hai lần', () => {
  const st = fresh({ pace: 15 });
  ride(st, DAY);
  for (let i = 0; i < 9; i++) answer(st, { g: 3, ms: 3000 });
  const back = cleanState(JSON.parse(JSON.stringify(st)));
  assert.equal(back.session.i, 9);
  assert.deepEqual(back.session.q, st.session.q);
  play(back);
  assert.equal(back.log[DAY].nw, 10);
});

test('ôn dồn quá nhiều thì tạm ngừng thẻ mới, mỗi lượt không quá giới hạn', () => {
  const st = fresh();
  for (let n = 1; n <= BACKLOG + 5; n++) st.cards[n] = rec(n, { s: 3, d: 5, due: DAY - 1, last: DAY - 4, first: DAY - 9, reps: 2, lapses: 0, lay: 1 });
  const r = nextRide(st, DAY, 8);
  assert.equal(r.paused, true);
  assert.equal(r.nw, 0);
  assert.equal(r.due, DUE_CAP);
  const s = ride(st, DAY);
  assert.equal(s.q.filter((x) => x.why === 'due').length, DUE_CAP);
  assert.equal(s.q.filter((x) => x.k === 'intro').length, 0);
});

test('thẻ ôn: thẻ sắp quên lên trước, thẻ dễ lẫn không đứng cạnh nhau', () => {
  const st = fresh();
  for (let n = 1; n <= 150; n++) st.cards[n] = rec(n, { s: 1 + ((n * 7) % 40), d: 5, due: DAY - (n % 5), last: DAY - 10, first: DAY - 20, reps: 3, lapses: 0, lay: 1 });
  const due = dueCards(st, DAY);
  for (let i = 1; i < due.length; i++) assert.ok(chance(st.cards[due[i - 1]], DAY) <= chance(st.cards[due[i]], DAY) + 1e-12);
  let close = 0;
  for (let i = 0; i < 60; i++) {
    const list = spread(due.slice(i, i + 30));
    assert.deepEqual([...list].sort((a, b) => a - b), due.slice(i, i + 30).sort((a, b) => a - b), 'không rơi thẻ nào');
    for (let k = 1; k < list.length; k++) if (rivals(list[k - 1], list[k])) close++;
  }
  assert.ok(close <= 3, `${close} cặp dễ lẫn đứng cạnh nhau trong 60 lượt`);
});

// ---------- Chấm ----------

test('điểm khởi đầu: đã biết 4, bật ra 3, ngập ngừng 2, trượt nhiều lần 1', () => {
  assert.equal(firstGrade({ f: 0, k: 1, l: 1, m: 3 }), 4);
  assert.equal(firstGrade({ f: 0, k: 1, l: 1, m: 2 }), 2, 'nói đã biết mà ngập ngừng thì không tính là biết');
  assert.equal(firstGrade({ f: 0, k: 0, l: 1, m: 3 }), 3);
  assert.equal(firstGrade({ f: 0, k: 0, l: 1, m: 2 }), 2);
  assert.equal(firstGrade({ f: 1, k: 1, l: 1, m: 3 }), 2);
  assert.equal(firstGrade({ f: 2, k: 0, l: 1, m: 3 }), 1);
});

test('thẻ mới hôm sau gặp lại; thẻ đã biết hẹn vài hôm nữa và khỏi hỏi lần cuối', () => {
  const st = fresh({ pace: 10 });
  ride(st, DAY);
  const [a, ...rest] = FLOORS[0].cards.slice(0, 5);
  const seen = play(st, { known: (n) => n === a });
  assert.ok(st.cards[a].due >= DAY + 5 && st.cards[a].due <= DAY + 8, `hẹn ${st.cards[a].due - DAY} ngày`);
  assert.ok(!seen.some((x) => x.n === a && x.why === 'final'));
  for (const n of rest) {
    assert.equal(st.cards[n].due, DAY + 1);
    assert.equal(st.cards[n].reps, 1);
    assert.ok(seen.some((x) => x.n === n && x.why === 'final'));
  }
});

test('quên thẻ mới: hỏi lại sau vài thẻ, tối đa ba lần, rồi hẹn ngày mai', () => {
  const st = fresh({ pace: 10 });
  ride(st, DAY);
  const bad = FLOORS[0].cards[2];
  const seen = play(st, { grade: (x) => (x.n === bad ? 1 : 3) });
  const tries = seen.filter((x) => x.n === bad && x.k !== 'intro');
  assert.equal(tries.length, 6, 'ba lần tự nhớ, ba lần trong câu');
  const at = seen.map((x, i) => (x.n === bad && x.k === 'recall' ? i : -1)).filter((i) => i >= 0);
  assert.ok(at[1] - at[0] >= 2 && at[1] - at[0] <= 4, `hỏi lại sau ${at[1] - at[0]} bước`);
  assert.equal(st.cards[bad].raw, 1, 'chưa bật ra lần nào');
  assert.equal(st.cards[bad].due, DAY + 1);
  assert.deepEqual(st.session.bad, [bad]);
});

test('ôn đúng hạn mà quên: hỏi lại trong lượt, lần quên chỉ tính một lần', () => {
  const st = fresh({ pace: 10 });
  fullDay(st, DAY);
  const n = FLOORS[0].cards[0];
  ride(st, DAY + 1, { nw: 0 });
  let missed = 0;
  play(st, { grade: (x) => (x.n === n && missed++ < 1 ? 1 : 3) });
  const c = st.cards[n];
  assert.equal(c.lapses, 1);
  assert.equal(c.weak, 1, 'lần tới hỏi lại từ câu dễ');
  assert.ok(c.due > DAY + 1 && c.due <= DAY + 4);
  assert.deepEqual(formatFor(n, c), { k: 'recall' });
});

test('mỗi lần ôn đổi một góc: thay ruột, nói ra, nghe, nhớ mặt chữ', () => {
  const at = (reps) => formatFor(71, { reps });
  assert.equal(at(1).k, 'recall');
  assert.deepEqual([2, 3, 4, 5, 6, 7].map((r) => at(r).k), ['swap', 'say', 'listen', 'recall', 'swap', 'say']);
  assert.deepEqual([at(2).v, at(6).v], [0, 1], 'mỗi vòng một câu phụ khác');
  assert.equal(formatFor(71, { reps: 9, weak: 1 }).k, 'recall');
});

test('ngày hẹn dàn đều, không dồn vào một ngày', () => {
  const st = fresh();
  for (let n = 1; n <= 100; n++) {
    st.cards[n] = rec(n, { s: 20, d: 5, due: 0, last: DAY, first: DAY, reps: 3, lapses: 0, lay: 1 });
    st.cards[n].due = pickDue(st, DAY, 20);
  }
  const by = {};
  for (const c of Object.values(st.cards)) by[c.due] = (by[c.due] || 0) + 1;
  assert.deepEqual(Object.keys(by).map(Number), [DAY + 19, DAY + 20, DAY + 21]);
  assert.ok(Math.max(...Object.values(by)) <= 40);
  assert.equal(pickDue(st, DAY, 0.3), DAY + 1, 'sớm nhất là ngày mai');
});

test('luyện thêm: nhớ thì không đổi lịch, quên thì kéo về ngày mai', () => {
  const st = fresh({ pace: 10 });
  fullDay(st, DAY);
  const [a, b] = FLOORS[0].cards;
  for (const n of [a, b]) Object.assign(st.cards[n], { due: DAY + 9, reps: 4 });
  const before = structuredClone(st.cards[a]);
  st.session = composePractice(st, DAY, [a, b], seeded(1));
  play(st, { grade: (x) => (x.n === b ? 1 : 3) });
  assert.deepEqual(st.cards[a], before);
  assert.equal(st.cards[b].due, DAY + 1);
  assert.equal(st.cards[b].weak, 1);
  assert.equal(st.log[DAY].trip, 3, 'luyện thêm không tính là lượt đi hay về');
  flagWeak(st, 149, DAY); // thẻ chưa học: không làm gì
  assert.equal(st.cards[149], undefined);
});

test('câu ghép mở khi đã học đủ thẻ của nó, tình huống mở khi mỗi thẻ đã nhớ ra hai lần', () => {
  const st = fresh();
  assert.deepEqual(moreItems(st, DAY), { due: [], fresh: [] });
  const set = SETS[0];
  for (const n of set.combo.cards) st.cards[n] = rec(n, { s: 3, d: 5, due: DAY + 3, last: DAY, first: DAY, reps: 1, lapses: 0, lay: 1 });
  assert.deepEqual(moreItems(st, DAY).fresh, ['b1']);
  for (const n of SITUATIONS[0].cards) st.cards[n] = rec(n, { s: 3, d: 5, due: DAY + 3, last: DAY, first: DAY, reps: 2, lapses: 0, lay: 1 });
  assert.ok(moreItems(st, DAY).fresh.includes('t1'));
  st.session = { ...compose(st, DAY, { kind: 'review' }), q: [{ k: 'combo', id: 'b1' }] };
  answer(st, { g: 1 });
  assert.equal(st.session.q.length, 2, 'trượt thì hỏi lại một lần trong lượt');
  answer(st, { g: 3 });
  assert.equal(st.session.done, true);
  assert.equal(st.more.b1.lapses, 1);
  assert.ok(st.more.b1.due > DAY);
});

test('số ngày ghi dưới nút chấm khớp với lịch thật', () => {
  const st = fresh({ pace: 10 });
  fullDay(st, DAY);
  ride(st, DAY + 1, { nw: 0 });
  const item = st.session.q.find((x) => x.why === 'due');
  const [hard, good] = preview(st, item, DAY + 1);
  assert.ok(hard >= 1 && good > hard);
  const c = structuredClone(st.cards[item.n]);
  const got = review({ ...st, cards: { [item.n]: c } }, item.n, 3, DAY + 1);
  assert.ok(Math.abs(got.due - (DAY + 1) - good) <= Math.max(1, Math.round(good * 0.07)));
});

test('đo tốc độ và thời gian: bỏ quên máy thì không tính', () => {
  const st = fresh();
  ride(st, DAY);
  answer(st, { ms: 12000 });
  answer(st, { ms: 600000 });
  assert.equal(st.speed.intro, 12);
  assert.equal(st.session.ms, 12000 + 90000);
  assert.ok(estimate(st.session.q, st.speed) > 60);
});

// ---------- Học thử cả chặng ----------

/** Người học giả: nhớ hay quên theo đúng khả năng nhớ mà FSRS tính. */
function learner(pace, days, { skip = () => false, seed = 5 } = {}) {
  const st = fresh({ pace });
  const rnd = seeded(seed);
  const peak = [];
  for (let d = DAY; d < DAY + days; d++) {
    if (skip(d - DAY)) continue;
    peak.push(dueCards(st, d).length);
    fullDay(st, d, {
      grade: (x) => {
        if (x.why === 'due') return rnd() < chance(st.cards[x.n], d) ? (rnd() < 0.8 ? 3 : 2) : 1;
        return rnd() < 0.85 ? (rnd() < 0.7 ? 3 : 2) : 1;
      },
    });
  }
  return { st, day: DAY + days, peak };
}

test('nhịp 15 thẻ: 24 ngày gặp hết 350 thẻ, sau 40 ngày gần hết đã vững và nhớ khoảng 9/10', () => {
  const { st, day, peak } = learner(15, 40);
  assert.equal(unseen(st).length, 0);
  const firsts = Object.values(st.cards).map((c) => c.first - DAY);
  assert.equal(Math.max(...firsts), 23, 'thẻ cuối gặp ở ngày thứ hai mươi tư');
  const t = totals(st, day);
  assert.equal(t.met, TOTAL);
  assert.ok(t.solid >= TOTAL * 0.87, `${t.solid} thẻ vững`);
  assert.ok(t.now >= TOTAL * 0.89, `còn nhớ khoảng ${t.now} thẻ`);
  assert.ok(Math.max(...peak) <= BACKLOG, `ngày nhiều nhất ${Math.max(...peak)} thẻ ôn`);
  assert.equal(Object.keys(st.more).length, SETS.length + SITUATIONS.length, 'mở đủ câu ghép và tình huống');
});

test('nghỉ một tuần giữa chừng rồi học tiếp vẫn không bị dồn nghẹt', () => {
  const { st } = learner(15, 45, { skip: (i) => i >= 8 && i < 15 });
  assert.equal(unseen(st).length, 0);
  assert.ok(dueCards(st, DAY + 45).length < BACKLOG);
});

test('dự báo: nhịp nhanh hơn thì xong sớm hơn, sát với kết quả học thử', () => {
  const st = fresh();
  const by = [10, 15, 20, 30].map((p) => forecast(st, DAY, p));
  assert.deepEqual(by.map((x) => x.met - DAY + 1), [35, 24, 18, 15]);
  for (let i = 1; i < by.length; i++) assert.ok(by[i].solid <= by[i - 1].solid && by[i].mins >= by[i - 1].mins);
  assert.ok(by[1].mins >= 10 && by[1].mins <= 25, `${by[1].mins} phút`);
  assert.equal(by[1].days.length, 14);
  assert.deepEqual(forecast(st, DAY, 15), by[1], 'cùng dữ liệu thì cùng dự báo');
  assert.deepEqual(st, fresh(), 'dự báo không đụng tới tiến độ thật');
  const { st: real } = learner(15, by[1].solid - DAY + 4);
  assert.ok(Object.values(real.cards).filter(isSolid).length >= TOTAL * 0.82);
});

test('hai bộ thẻ: xen kẽ từng nhóm 5, hoặc học hết bộ này mới tới bộ kia; tiến độ cũ giữ nguyên', () => {
  const kinds = (st, k) => unseen(st).slice(0, k).map((n) => (isStory(n) ? 't' : 'c')).join('');
  assert.equal(kinds(fresh(), 20), 'cccccttttt'.repeat(2));
  assert.equal(kinds(fresh({ deck: 'both' }), 20), 'cccccttttt'.repeat(2));
  assert.equal(kinds(fresh({ deck: 'cs' }), 151), `${'c'.repeat(150)}t`);
  assert.equal(kinds(fresh({ deck: 'cht' }), 201), `${'t'.repeat(200)}c`);
  for (const deck of ['', 'cs', 'cht']) assert.equal(new Set(unseen(fresh({ deck }))).size, TOTAL);

  // Người đã học 40 thẻ công sở ở bản cũ: thẻ cũ không đổi, thẻ mới bắt đầu có lời thoại
  const old = fresh();
  for (const f of FLOORS.slice(0, 4)) for (const n of f.cards) old.cards[n] = rec(n, { s: 9, d: 5, due: DAY + 3, last: DAY - 3, first: DAY - 9, reps: 3, lapses: 0, lay: 7 });
  const was = JSON.stringify(old.cards);
  assert.equal(kinds(cleanState(JSON.parse(JSON.stringify(old))), 10), 'cccccttttt');
  const s = ride(old, DAY);
  assert.ok(s.q.filter((x) => x.k === 'intro').every((x) => !JSON.parse(was)[x.n]), 'không học lại thẻ đã gặp');
  assert.equal(JSON.stringify(old.cards), was);

  // Dừng giữa nhóm: lượt sau học nốt nhóm đó rồi mới đổi bộ
  const half = fresh();
  for (const n of unseen(half).slice(0, 7)) half.cards[n] = rec(n, { s: 3, d: 5, due: DAY + 1, last: DAY, first: DAY, reps: 1, lapses: 0, lay: 1 });
  assert.equal(kinds(half, 8), 'tttccccc');
});

test('dịch lời thoại: chỉ hỏi câu trong truyện đã học, tám câu một ván, không câu nào trùng', () => {
  const st = fresh();
  assert.equal(composeTranslate(st, DAY).q.length, 0);
  for (let n = 141; n <= 175; n++) st.cards[n] = rec(n, { s: 3, d: 5, due: DAY + (n % 3), last: DAY - 1, first: DAY - 5, reps: 2, lapses: 0, lay: 1 });
  const { q } = composeTranslate(st, DAY, seeded(3));
  assert.equal(q.length, DICH);
  assert.ok(q.every((x) => x.k === 'say' && isStory(x.n) && st.cards[x.n]));
  assert.equal(new Set(q.map((x) => x.n)).size, DICH);
});

test('học theo bộ: đúng thứ tự bộ 1 tới 15, rồi tới lời thoại', () => {
  const st = fresh({ order: 'pdf', pace: 10, deck: 'cs' });
  assert.deepEqual(unseen(st).slice(0, 150), upTo(150));
  assert.deepEqual(unseen(st).slice(150).sort((a, b) => a - b), upTo(TOTAL).slice(150));
  fullDay(st, DAY);
  assert.deepEqual(Object.keys(st.cards).map(Number).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(BATCH, 5);
});

// ---------- Thẻ đổi câu ----------

const EDITED = CARDS.filter((c) => c.ed).map((c) => c.n);
/** Người đã học các thẻ này từ bản chưa đổi câu: tiến độ chưa có ed. */
function learnedBefore(nums, set = {}) {
  const st = fresh(set);
  for (const n of nums) st.cards[n] = { s: 30, d: 5, due: DAY + 9, last: DAY - 5, first: DAY - 20, reps: 3, lapses: 0, lay: 7 };
  st.start = DAY - 20;
  return st;
}
const upTo = (k) => Array.from({ length: k }, (_, i) => i + 1);

test('thẻ đổi câu: học lại trước thẻ mới, không bị hỏi như câu cũ, số thẻ đang nhớ không tụt', () => {
  const st = learnedBefore(upTo(TOTAL));
  for (const n of [...EDITED, 3, 4]) st.cards[n].due = DAY - 1; // thẻ 3 và 4 giữ nguyên câu
  const was = structuredClone(st);
  assert.deepEqual(EDITED.filter((n) => !renewed(st, n)), []);
  assert.deepEqual(dueCards(st, DAY), [3, 4], 'tới hạn thì cũng không hỏi câu chưa từng thấy');
  assert.equal(met(st).length, TOTAL - EDITED.length);
  assert.deepEqual([...changed(st)].sort((a, b) => a - b), EDITED);
  for (let i = 0; i < EDITED.length; i += BATCH) {
    const five = changed(st).slice(i, i + BATCH);
    assert.ok(!five.some((a) => five.some((b) => rivals(a, b))), `nhóm ${five} có thẻ dễ lẫn`);
  }
  const r = nextRide(st, DAY, 8);
  assert.deepEqual([r.nw, r.again, r.rest, r.due], [10, 10, EDITED.length, 2]);
  assert.deepEqual(totals(st, DAY), totals(was, DAY));
  assert.deepEqual([totals(st, DAY).met, totals(st, DAY).solid], [TOTAL, TOTAL]);
  forecast(st, DAY);
  assert.deepEqual(st, was, 'mới mở app thì chưa ghi gì');

  ride(st, DAY);
  const intros = st.session.q.filter((x) => x.k === 'intro').map((x) => x.n);
  assert.deepEqual(intros, changed(st).slice(0, 10));
  assert.ok(st.session.q.every((x) => x.why !== 'due' || x.n === 3 || x.n === 4));
  play(st);
  for (const n of intros) {
    assert.ok(!renewed(st, n));
    assert.equal(st.cards[n].ed, card(n).ed);
    assert.equal(st.cards[n].first, DAY - 20, 'vẫn nhớ ngày gặp thẻ lần đầu');
    assert.equal(st.cards[n].due, DAY + 1);
  }
  assert.equal(st.log[DAY].nw, 10);
  assert.equal(Object.keys(st.cards).length, TOTAL);
  const rest = changed(st);
  assert.equal(rest.length, EDITED.length - 10);
  for (const n of [...rest, ...met(st).filter((x) => x !== 3 && x !== 4 && !intros.includes(x))]) assert.deepEqual(st.cards[n], was.cards[n], `thẻ ${n} chưa học tới thì giữ nguyên số liệu`);

  // Mẹo và dấu "đã nói ở công ty" của câu cũ: còn chờ thì chưa đụng tới, học câu mới xong thì bỏ
  const [first] = rest;
  for (const n of [first, 3]) Object.assign(st, { tips: { ...st.tips, [n]: 'mẹo' }, used: { ...st.used, [n]: DAY - 9 } });

  let day = DAY;
  while (changed(st).length) fullDay(st, ++day);
  assert.ok(day - DAY <= Math.ceil(EDITED.length / DEFAULTS.pace) + 1, `học lại xong sau ${day - DAY} ngày`);
  assert.deepEqual([nextRide(st, day + 1, 8).nw, nextRide(st, day + 1, 8).rest], [0, 0]);
  assert.deepEqual([st.tips, st.used], [{ 3: 'mẹo' }, { 3: DAY - 9 }]);
});

test('thẻ đổi câu lẻ nhóm: thẻ chưa gặp vẫn vào tròn từng nhóm năm', () => {
  const office = FLOORS.slice(0, 2).flatMap((f) => f.cards);
  const st = learnedBefore([...office, ...EDITED.filter((n) => !office.includes(n)).slice(0, 3)], { pace: 15 });
  for (const n of office) st.cards[n] = rec(n, st.cards[n]);
  assert.equal(takes(st, BATCH), 3, 'học thêm thì gặp ba thẻ đổi câu trước');
  const r = nextRide(st, DAY, 8);
  assert.deepEqual([r.nw, r.again], [8, 3]);
  const q = ride(st, DAY).q.filter((x) => x.k === 'intro' || x.why === 'new');
  const five = (k) => Array(5).fill(k).join(' ');
  assert.equal(q.map((x) => x.k).join(' '), `intro intro intro recall recall recall ${five('intro')} ${five('recall')}`);
  fullDay(st, DAY);
  assert.equal(st.log[DAY].nw, 13);
  assert.equal(nextRide(st, DAY, 20).nw, 0, 'còn hai suất lẻ thì để mai');
  fullDay(st, DAY + 1);
  assert.equal(st.log[DAY + 1].nw, 15);
});

test('câu ghép và tình huống có thẻ đổi câu: đợi gặp lại thẻ đó rồi mới hỏi', () => {
  const set = SETS.find((x) => x.combo.cards.some((n) => EDITED.includes(n)));
  const id = `b${set.n}`;
  const st = learnedBefore(set.combo.cards);
  assert.deepEqual(moreItems(st, DAY), { due: [], fresh: [] });
  st.more[id] = { s: 3, d: 5, due: DAY, last: DAY - 3, first: DAY - 3, reps: 1, lapses: 0, lay: 0 };
  assert.deepEqual(moreItems(st, DAY).due, []);
  assert.ok(ride(st, DAY).q.some((x) => x.id === id), 'lượt nào học lại đủ thẻ thì cuối lượt có câu ghép');
  play(st);
  assert.ok(st.more[id].due > DAY);

  const k = SITUATIONS.findIndex((s) => s.cards.some((n) => EDITED.includes(n)));
  const two = learnedBefore(SITUATIONS[k].cards);
  assert.ok(!moreItems(two, DAY).fresh.includes(`t${k + 1}`));
  for (const n of SITUATIONS[k].cards) two.cards[n].ed = card(n).ed;
  assert.ok(moreItems(two, DAY).fresh.includes(`t${k + 1}`));
});

test('đang dở lượt của bản còn bước nghe rồi chạm hình: bỏ bước đó, chỗ đang học và kết quả giữ nguyên', () => {
  const grab = (set) => ({ k: 'grab', set, fill: [] });
  const [a, b, c] = [1, 2, 3].map((n) => ({ k: 'recall', n, why: 'due' }));
  const old = (q, i) => {
    const st = learnedBefore([1, 2, 3, 4]);
    st.session = { day: DAY, kind: 'ride', q, i, nw: {}, ok: 1, rv: 1, ms: 5000, bad: [1] };
    return cleanState(JSON.parse(JSON.stringify(st)));
  };
  let st = old([a, grab([1, 2]), b, grab([2, 3]), c], 2);
  assert.deepEqual([st.session.q, st.session.i], [[a, b, c], 1], 'đang ở thẻ 2 thì vẫn ở thẻ 2');
  assert.deepEqual([st.session.ok, st.session.rv, st.session.ms, st.session.bad], [1, 1, 5000, [1]]);
  st = old([a, grab([1, 2]), b], 1);
  assert.equal(st.session.q[st.session.i].n, 2, 'đang ở đúng bước đó thì sang bước kế');
  st = old([a, { ...grab([1, 2, 3, 4]), by: 's' }], 1);
  assert.equal(mend(st, 8), true, 'chỉ còn mỗi bước đó thì coi như xong lượt');
  assert.ok(st.session.done && st.log[DAY].trip === 1);
  assert.deepEqual(st.cards, learnedBefore([1, 2, 3, 4]).cards);
});

test('đang dở lượt học thì app lên bản đổi câu: bỏ bước hỏi câu cũ, phần còn lại học tiếp', () => {
  const [a, b] = EDITED;
  const set = SETS.find((x) => x.combo.cards.includes(179));
  const st = learnedBefore([5, 9, 12, a, b, ...set.combo.cards]);
  const q = [
    { k: 'recall', n: 5, why: 'due' },
    { k: 'recall', n: a, why: 'due' },
    { k: 'recall', n: b, why: 'new' },
    { k: 'recall', n: 9, why: 'new' },
    { k: 'cloze', n: b, why: 'final' },
    { k: 'combo', id: `b${set.n}` },
    { k: 'recall', n: 12, why: 'due' },
  ];
  st.session = { day: DAY, kind: 'ride', q, i: 1, nw: { [b]: { f: 0, k: 0, l: 0, m: 3 }, 9: { f: 0, k: 0, l: 0, m: 3 } }, ok: 1, rv: 1, ms: 0, bad: [] };
  const cards = structuredClone(st.cards);
  assert.equal(mend(st, 8), true);
  assert.deepEqual(st.session.q, [q[0], q[3], q[6]]);
  assert.deepEqual(Object.keys(st.session.nw), ['9']);
  assert.equal(st.session.i, 1);
  assert.deepEqual(st.cards, cards, 'không đụng tới số liệu của thẻ nào');
  assert.equal(mend(st, 8), false, 'lần sau mở thì không sửa nữa');
  assert.deepEqual(cleanState(JSON.parse(JSON.stringify(st))).session.q, st.session.q);
  play(st);

  st.session = { ...st.session, q: [q[0], q[1]], i: 1, done: false };
  assert.equal(mend(st, 8), true);
  assert.equal(st.session.done, true, 'không còn bước nào thì lượt đó xong');
});

test('luyện thêm và dịch lời thoại không lấy thẻ đổi câu chưa gặp lại', () => {
  const st = learnedBefore([3, 4, EDITED[0], ...upTo(TOTAL).slice(150)]);
  for (let i = 0; i < 20; i++) assert.ok(composeTranslate(st, DAY, seeded(i)).q.every((x) => !EDITED.includes(x.n)));
  assert.deepEqual(composePractice(st, DAY, [3, EDITED[0], 4]).q.map((x) => x.n).sort(), [3, 4]);
});

test('dự báo tính cả những thẻ phải học lại', () => {
  const st = learnedBefore(upTo(TOTAL), { pace: 10 });
  const days = forecast(st, DAY).met - DAY + 1;
  const least = Math.ceil(EDITED.length / 10);
  assert.ok(days >= least && days <= least + 1, `${days} ngày: thêm nhiều nhất một ngày dồn thẻ ôn nên tạm ngừng thẻ mới`);
  for (const n of EDITED) st.cards[n].ed = card(n).ed;
  assert.equal(forecast(st, DAY).met, DAY);
});
