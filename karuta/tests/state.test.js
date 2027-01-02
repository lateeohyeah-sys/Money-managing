// Tiến độ của người học: làm sạch, gộp hai máy, sao lưu, lưu trên máy và lưu trong Claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { count, fileName, pack, unpack } from '../js/backup.js';
import { TOTAL } from '../js/cards.js';
import { RANKS } from '../js/rank.js';
import { answer, compose, composePractice, seeded } from '../js/session.js';
import { DEFAULTS, TIP_MAX, cleanSettings, cleanState, dropPractice, emptyLog, emptyState, mergeStates } from '../js/state.js';

const DAY = 20800;
const copy = (x) => JSON.parse(JSON.stringify(x));

/** Một tiến độ có đủ mọi loại dữ liệu, đang học dở một lượt. */
function sample(seed = 3, at = 1000) {
  const st = emptyState();
  const rnd = seeded(seed);
  for (const hour of [8, 18]) {
    st.session = compose(st, DAY, { hour, rnd });
    while (!st.session.done) {
      const it = st.session.q[st.session.i];
      answer(st, { g: it.k === 'intro' ? 3 : 1 + Math.floor(rnd() * 3), known: rnd() < 0.1, ms: 4000, hour, wrong: [] });
    }
  }
  st.session = compose(st, DAY + 1, { hour: 8, rnd });
  for (let i = 0; i < 7; i++) answer(st, { g: 3, ms: 3000 });
  Object.assign(st, { at, reads: { 目処: [2, 1] }, used: { 71: DAY }, tips: { 53: 'めど = mục đích gần' }, rank: 1, setAt: at });
  st.games = { best: { tu: 61000 }, wins: { 'shin-tu': 2 }, groups: { 0: 80 } };
  return st;
}

test('làm sạch: dữ liệu đúng đi qua nguyên vẹn', () => {
  const st = sample();
  assert.deepEqual(cleanState(copy(st)), st);
  st.aside = st.session;
  st.session = composePractice(st, DAY + 1, [10, 62]);
  assert.deepEqual(cleanState(copy(st)), st, 'cả lượt học dở đang cất tạm');
  assert.deepEqual(cleanState(copy(emptyState())), emptyState());
});

test('làm sạch: dữ liệu hỏng thì bỏ phần hỏng, không ném lỗi', () => {
  for (const bad of [null, undefined, 5, 'x', [], { cards: 7, log: 'a', set: null, session: 3, games: [] }]) {
    assert.deepEqual(cleanState(bad), emptyState());
  }
  const st = cleanState({
    at: 'hôm qua',
    cards: { 1: { s: 5, d: 99, due: 1.4, last: -3, reps: 'x' }, 2: { s: 'NaN' }, 351: { s: 5 }, __proto__: { s: 1 }, '01a': { s: 2 } },
    more: { b1: { s: 2, d: 3 }, b36: { s: 2 }, t33: { s: 2 }, x: { s: 1 } },
    used: { 3: 'x', 4: DAY },
    tips: { 5: '   ', 6: 'y'.repeat(999), 7: 5 },
    log: { [DAY]: { nw: 3, rv: null, la: 9 }, abc: {} },
    set: { pace: 17, keep: 0.9, theme: 'tím', sound: 'có', rate: 0.8 },
    session: { q: [{ k: 'intro', n: 900 }], i: 0 },
    rank: 99,
  });
  assert.deepEqual(Object.keys(st.cards), ['1']);
  assert.deepEqual(st.cards[1], { s: 5, d: 10, due: 1, last: 0, first: 0, reps: 0, lapses: 0, lay: 0 });
  assert.deepEqual(Object.keys(st.more), ['b1']);
  assert.deepEqual(st.used, { 4: DAY });
  assert.equal(st.tips[6].length, TIP_MAX);
  assert.deepEqual(Object.keys(st.tips), ['6']);
  assert.deepEqual(st.log, { [DAY]: { ...emptyLog(), nw: 3 } });
  assert.deepEqual(st.set, { ...DEFAULTS, rate: 0.8 });
  assert.equal(st.session, null, 'lượt học có bước không hợp lệ thì bỏ cả lượt');
  assert.equal(st.rank, RANKS.length - 1);
  assert.deepEqual(cleanSettings({ pace: 30, order: 'pdf', furi: false }), { ...DEFAULTS, pace: 30, order: 'pdf', furi: false });
});

test('luyện thêm xong thì trả lại đúng lượt đang học dở', () => {
  const st = sample();
  const ride = copy(st.session);
  assert.equal(dropPractice(st), false, 'không phải luyện thêm thì giữ nguyên');
  st.aside = st.session;
  st.session = composePractice(st, DAY + 1, [10]);
  assert.equal(dropPractice(st), true);
  assert.deepEqual(copy(st.session), ride);
  assert.equal(st.aside, null);
});

test('gộp hai máy: thẻ học gần đây hơn được giữ, không cộng đôi, gộp chiều nào cũng như nhau', () => {
  const a = sample(3, 1000);
  const b = sample(4, 2000);
  a.cards[140] = { s: 9, d: 5, due: DAY + 9, last: DAY + 1, first: DAY, reps: 3, lapses: 0, lay: 1 };
  b.cards[10] = { ...b.cards[10], last: DAY + 1, s: 44 };
  a.cards[10] = { ...a.cards[10], last: DAY, s: 2 };
  a.log[DAY - 5] = { ...emptyLog(), nw: 4, trip: 1 };
  a.log[DAY].trip = 1;
  b.log[DAY].trip = 2;
  a.games.best.tu = 40000;
  a.used[12] = DAY - 1;
  const m = mergeStates(a, b);
  assert.equal(m.cards[140].s, 9, 'thẻ chỉ có ở một máy vẫn còn');
  assert.equal(m.cards[10].s, 44, 'thẻ học sau thắng');
  assert.equal(m.log[DAY - 5].nw, 4);
  assert.equal(m.log[DAY].trip, 3, 'máy này lượt đi, máy kia lượt về: đủ hai lượt');
  assert.equal(m.log[DAY].nw, Math.max(a.log[DAY].nw, b.log[DAY].nw));
  assert.equal(m.games.best.tu, 40000, 'kỷ lục nhanh hơn');
  assert.deepEqual(m.used, { 71: DAY, 12: DAY - 1 });
  assert.deepEqual(m, mergeStates(b, a));
  assert.deepEqual(mergeStates(m, m), m, 'gộp với chính nó thì không đổi');
  assert.deepEqual(mergeStates(m, a).cards, m.cards);
  assert.deepEqual(cleanState(copy(m)), m);
});

test('thẻ đã đổi câu: nhớ đã học câu của lần soạn nào, máy nào học câu mới thì theo máy đó', () => {
  const c = { s: 9, d: 5, due: DAY + 9, last: DAY, first: DAY - 9, reps: 3, lapses: 0, lay: 1 };
  const st = cleanState({ cards: { 153: { ...c, ed: 2 }, 156: c, 158: { ...c, ed: 1 }, 159: { ...c, ed: 'x' }, 160: { ...c, ed: 700 } } });
  assert.equal(st.cards[153].ed, 2);
  for (const n of [156, 158, 159]) assert.deepEqual(st.cards[n], c, `thẻ ${n}`);
  assert.equal(st.cards[160].ed, 99);

  const old = { ...emptyState(), at: 9, cards: { 153: { ...c, last: DAY + 5, reps: 8 } } };
  const learnt = { ...emptyState(), at: 5, cards: { 153: { ...c, ed: 2, reps: 1 } } };
  for (const m of [mergeStates(old, learnt), mergeStates(learnt, old)]) assert.deepEqual(m.cards[153], learnt.cards[153]);
  assert.equal(unpack(pack(learnt)).cards[153].ed, 2);

  // Mẹo và ngày đã nói ở máy còn học câu cũ là của câu cũ: gộp lại thì bỏ, thẻ khác thì giữ
  Object.assign(old, { tips: { 153: 'mẹo của câu cũ', 7: 'a' }, used: { 153: DAY, 7: DAY } });
  for (const at of [5, 20]) for (const flip of [0, 1]) {
    const now = { ...learnt, at };
    const m = flip ? mergeStates(now, old) : mergeStates(old, now);
    assert.deepEqual([m.tips, m.used], [{ 7: 'a' }, { 7: DAY }]);
    const own = { ...now, tips: { 153: 'mẹo của câu mới' } };
    assert.equal((flip ? mergeStates(own, old) : mergeStates(old, own)).tips[153], 'mẹo của câu mới');
  }
});

test('học lại từ đầu trên một máy: máy kia không kéo tiến độ cũ về', () => {
  const old = sample(3, 5000);
  const wiped = { ...emptyState(), at: 9000, cut: 9000 };
  assert.deepEqual(mergeStates(old, wiped), wiped);
  assert.deepEqual(mergeStates(wiped, old), wiped);
  const again = { ...sample(4, 9500), cut: 9000 };
  assert.deepEqual(mergeStates(wiped, again).cards, again.cards, 'học tiếp sau khi xoá thì gộp như thường');
});

test('cài đặt: đổi sau thì theo', () => {
  const a = { ...emptyState(), at: 10, setAt: 50, set: { ...DEFAULTS, pace: 30 } };
  const b = { ...emptyState(), at: 20, setAt: 5, set: { ...DEFAULTS, pace: 10 } };
  assert.equal(mergeStates(a, b).set.pace, 30);
  assert.equal(mergeStates(b, a).set.pace, 30);
});

test('sao lưu rồi khôi phục: giữ mọi thứ trừ lượt đang học dở', () => {
  const st = sample();
  const text = pack(st);
  const back = unpack(text);
  assert.deepEqual(back, { ...st, session: null, aside: null });
  assert.equal(count(back), Object.keys(st.cards).length);
  assert.equal(fileName(DAY), 'karuta-cong-so-2026-12-13.json');
  assert.ok(!/session/.test(text));
  assert.throws(() => unpack('{'), /không đọc được/);
  assert.throws(() => unpack('{"app":"vi-yen","data":{}}'), /không phải file sao lưu/);
  assert.throws(() => unpack('null'), /không phải file sao lưu/);
});

test('học kín 350 thẻ thì tiến độ vẫn nhỏ, vừa một bản ghi trong Claude', () => {
  const st = emptyState();
  for (let n = 1; n <= TOTAL; n++) {
    st.cards[n] = { s: 123.456, d: 5.678, due: DAY + 100, last: DAY, first: DAY - 90, reps: 12, lapses: 3, lay: 31, weak: 1 };
    st.tips[n] = 'mẹo nhớ của mình '.repeat(12).slice(0, TIP_MAX);
    st.used[n] = DAY;
  }
  for (let d = 0; d < 730; d++) st.log[DAY - d] = { nw: 15, rv: 88, ok: 80, ms: 1500000, trip: 3, play: 2 };
  const size = Buffer.byteLength(JSON.stringify({ json: JSON.stringify(cleanState(st)), at: 1 }));
  assert.ok(size < 240e3, `hai năm học, mẹo nhớ kín 350 thẻ: ${size} byte (giới hạn 256 KB)`);
});

// ---------- store.js với window giả ----------

/** Nơi cất dữ liệu giả của Claude: nhớ các lần ghi, tự báo khi có dữ liệu mới. */
function fakeClaude({ data = null, fail = 0 } = {}) {
  const box = { data, writes: [], listeners: [], path: '' };
  const snap = (extra = {}) => ({ exists: box.data !== null, data: () => box.data, metadata: { fromCache: false, hasPendingWrites: false, ...extra } });
  box.emit = (extra) => box.listeners.forEach((fn) => fn(snap(extra)));
  const doc = {
    onSnapshot(fn) {
      box.listeners.push(fn);
      return () => {};
    },
    async set(v) {
      if (fail-- > 0) throw Object.assign(new Error('chậm'), { code: 'unavailable' });
      box.writes.push(v);
      box.data = v;
    },
  };
  box.claude = { use: async (name) => ({ db: { doc: (p) => ((box.path = p), doc) }, user: { id: async () => 'nguoi-hoc' } })[name] || null };
  return box;
}

// store.js cứ 15 giây thử ghi lại một lần; đừng để các hẹn giờ ấy giữ tiến trình kiểm thử chạy mãi
const realTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => {
  const t = realTimeout(fn, ms);
  t.unref();
  return t;
};
const wait = (ms) => new Promise((r) => realTimeout(r, ms));
let round = 0;
/** Nạp store.js mới tinh trong một trình duyệt giả. saved: tiến độ có sẵn trên máy. */
async function openStore({ saved = null, claude = null } = {}) {
  const box = new Map(saved ? [['karuta-tien-do', JSON.stringify(saved)]] : []);
  const events = [];
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
  globalThis.window = { claude, addEventListener() {}, dispatchEvent: (e) => events.push(e.type) };
  globalThis.indexedDB = { open: () => { throw new Error('không có'); } };
  const id = ++round;
  const store = await import(`../js/store.js?lan=${id}`);
  return { store, events, disk: () => JSON.parse(box.get('karuta-tien-do') ?? 'null') };
}

test('lưu trên máy: mở lại thấy đúng tiến độ, bài luyện thêm dang dở được bỏ', async () => {
  const st = sample();
  st.aside = st.session;
  st.session = composePractice(st, DAY + 1, [10]);
  const { store, disk } = await openStore({ saved: st });
  await store.load();
  assert.equal(store.state().session.kind, 'ride', 'trả lại lượt đang học dở');
  assert.deepEqual(store.state().cards, st.cards);
  store.state().tips[1] = 'thử';
  store.save();
  store.flush();
  await wait(5);
  assert.equal(disk().tips[1], 'thử');
  assert.ok(disk().at > 1000);
});

test('trong Claude: chưa đọc được bản cũ thì chưa ghi gì', async () => {
  const cloud = fakeClaude();
  const { store } = await openStore({ saved: sample(), claude: cloud.claude });
  await store.load();
  await wait(5);
  assert.equal(cloud.path, 'data/users/nguoi-hoc/tien-do');
  store.save();
  store.flush();
  await wait(20);
  assert.equal(cloud.writes.length, 0);
  cloud.emit({ fromCache: true });
  store.flush();
  await wait(20);
  assert.equal(cloud.writes.length, 0, 'dữ liệu tạm trong máy chưa phải câu trả lời chắc chắn');
});

test('trong Claude: máy mới trống trơn thì lấy tiến độ có sẵn về, không đè lên', async () => {
  const st = sample(3, 5000);
  const cloud = fakeClaude({ data: { json: JSON.stringify(st), at: 5000 } });
  const { store, disk } = await openStore({ claude: cloud.claude });
  await store.load();
  let told = 0;
  store.onChange(() => told++);
  await wait(5);
  cloud.emit();
  await wait(20);
  assert.deepEqual(store.state().cards, st.cards);
  assert.equal(told, 1, 'báo cho giao diện vẽ lại');
  assert.deepEqual(disk().cards, st.cards);
  for (const w of cloud.writes) assert.deepEqual(JSON.parse(w.json).cards, st.cards);
});

test('trong Claude: hai máy cùng học thì gộp rồi ghi lại bản gộp', async () => {
  const here = sample(3, 9000);
  const there = sample(4, 5000);
  there.cards[140] = { s: 9, d: 5, due: DAY + 9, last: DAY + 1, first: DAY, reps: 3, lapses: 0, lay: 1 };
  const cloud = fakeClaude({ data: { json: JSON.stringify(there), at: 5000 } });
  const { store } = await openStore({ saved: here, claude: cloud.claude });
  await store.load();
  await wait(5);
  cloud.emit();
  await wait(30);
  assert.equal(store.state().cards[140].s, 9);
  assert.equal(cloud.writes.length, 1);
  assert.equal(JSON.parse(cloud.writes[0].json).cards[140].s, 9);
  // Chính bản vừa ghi dội về: không vẽ lại, không ghi thêm
  let told = 0;
  store.onChange(() => told++);
  cloud.emit();
  await wait(20);
  assert.equal(told, 0);
  assert.equal(cloud.writes.length, 1);
  // Vừa ghi xong lại học thêm một thẻ thì bản dội về cũng không làm ghi dồn dập
  store.state().tips[2] = 'mới';
  store.save();
  cloud.emit();
  await wait(20);
  assert.equal(cloud.writes.length, 1, 'chờ tới hẹn mới ghi');
  store.flush();
  await wait(20);
  assert.equal(JSON.parse(cloud.writes[1].json).tips[2], 'mới');
});

test('trong Claude: ghi hỏng thì giữ trên máy và thử lại sau', async () => {
  const cloud = fakeClaude({ fail: 1 });
  const { store, disk } = await openStore({ saved: sample(), claude: cloud.claude });
  await store.load();
  await wait(5);
  cloud.emit(); // nơi cất còn trống → ghi bản trên máy lên
  await wait(20);
  assert.equal(cloud.writes.length, 0);
  assert.ok(disk().cards[10]);
  store.state().tips[3] = 'x';
  store.save();
  store.flush();
  await wait(20);
  assert.equal(cloud.writes.length, 1);
  assert.equal(JSON.parse(cloud.writes[0].json).tips[3], 'x');
});
