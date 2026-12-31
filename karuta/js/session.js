// Bộ ghép một lượt học và chấm từng bước. Chỉ có phép tính, không đụng tới giao diện.
//
// Một lượt: ôn khởi động → nhóm 5 thẻ mới (xem mặt, nghe rồi chạm hình, tự nhớ ra) → ôn xen vào giữa
// → gặp lại thẻ mới lần cuối trong câu → câu ghép, tình huống nếu đã đủ thẻ.
// Quên thì vài thẻ sau hỏi lại cho tới khi nhớ được. Lần ôn sau cùng của mỗi ngày quyết định bởi FSRS.
import { CONFUSABLES, SETS, SITUATIONS, TOTAL, card, comboOf, extras, floorsBy, isPattern, isStory, sceneOf } from './cards.js';
import { first, intervalFor, next, recallChance } from './fsrs.js';
import { emptyLog, round3 } from './state.js';

export const BATCH = 5; // số thẻ mới mỗi nhóm
export const DUE_CAP = 30; // nhiều nhất bao nhiêu thẻ ôn mỗi lượt
export const BACKLOG = 60; // ôn dồn quá mức này thì tạm ngừng thẻ mới
export const SOLID = 7; // độ bền (ngày) từ đó coi là vững: để yên một tuần vẫn nhớ khoảng 9/10
export const DEEP = 21; // ăn sâu: ba tuần không ôn vẫn nhớ
const NOON = 14; // trước 14 giờ là lượt đi, sau đó là lượt về

/** Kiểu bài → bit trong `lay` (những cách thẻ đã được hỏi và nhớ ra). */
export const LAYER = { recall: 1, listen: 2, build: 4, cloze: 4, swap: 8, say: 16 };

/** Số giây trung bình mỗi bước khi chưa đo được tốc độ của người học. */
export const SECONDS = { intro: 20, grab: 20, recall: 9, listen: 8, build: 11, cloze: 8, swap: 11, say: 13, combo: 28, scene: 25 };

// ---------- Tiện ích ----------

/** Bộ số ngẫu nhiên có hạt giống: cùng hạt thì cùng kết quả (dự báo và kiểm thử cần vậy). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const RIVALS = new Map();
for (const g of CONFUSABLES) {
  for (const a of g.ids) {
    if (!RIVALS.has(a)) RIVALS.set(a, new Set());
    for (const b of g.ids) if (b !== a) RIVALS.get(a).add(b);
  }
}
/** Hai thẻ dễ lẫn với nhau? */
export const rivals = (a, b) => RIVALS.get(a)?.has(b) || false;
export const rivalsOf = (n) => [...(RIVALS.get(n) || [])];

/** Xếp lại để hai thẻ dễ lẫn không đứng gần nhau và mẫu câu, từ vựng xen kẽ. */
export function spread(list) {
  const left = [...list];
  const out = [];
  while (left.length) {
    const a = out.at(-1);
    const b = out.at(-2);
    let best = 0;
    let cost = Infinity;
    for (let i = 0; i < Math.min(left.length, 12); i++) {
      const n = left[i];
      const c = (a && rivals(a, n) ? 40 : 0) + (b && rivals(b, n) ? 20 : 0) + (a && b && isPattern(a) === isPattern(n) && isPattern(b) === isPattern(n) ? 3 : 0) + i;
      if (c < cost) {
        cost = c;
        best = i;
      }
    }
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

export const logOf = (st, day) => (st.log[day] ||= emptyLog());

// ---------- Thẻ đổi câu ----------
// Bản mới có thể đổi hẳn câu của một thẻ (ed trong data/the.js, thoai.js tăng). Ai đã học thẻ đó thì trong đầu đang là câu cũ,
// nên thẻ được đưa lên đầu hàng thẻ mới và học lại từ lúc xem mặt. Chưa gặp lại thì số liệu cũ vẫn nằm yên.

/** Thẻ đã học mà câu vừa đổi, chưa gặp lại. */
export const renewed = (st, n) => !!st.cards[n] && (st.cards[n].ed || 1) < (card(n).ed || 1);
/** Các thẻ đã gặp và vẫn đúng câu đang có trong app: chỉ những thẻ này mới đem ra hỏi hay chơi. */
export const met = (st) =>
  Object.keys(st.cards)
    .map(Number)
    .filter((n) => !renewed(st, n));
const learned = (st, n) => !!st.cards[n] && !st.cards[n].raw && !renewed(st, n);

/** Thẻ đổi câu đang chờ gặp lại, theo lộ trình; trong mỗi nhóm 5 không để hai thẻ dễ lẫn. */
export function changed(st) {
  const left = floorsBy(st.set.order).flatMap((f) => f.cards).filter((n) => renewed(st, n));
  const out = [];
  while (left.length) {
    const group = out.slice(out.length - (out.length % BATCH));
    const i = left.findIndex((n) => !group.some((m) => rivals(m, n)));
    out.push(...left.splice(Math.max(0, i), 1));
  }
  return out;
}

// ---------- Lịch ôn ----------

/** Khả năng nhớ ra thẻ ngay lúc này (0…1). Thẻ chưa gặp là 0. */
export const chance = (c, day) => (c ? recallChance(day - c.last, c.s) : 0);

/** Chọn ngày ôn quanh khoảng cách đã tính, nghiêng về ngày đang ít thẻ để không dồn cục. */
export function pickDue(st, day, ivl) {
  const base = Math.max(1, Math.round(ivl));
  if (base < 3) return day + base;
  const pad = Math.max(1, Math.round(base * 0.07));
  const load = new Map();
  for (const c of Object.values(st.cards)) load.set(c.due, (load.get(c.due) || 0) + 1);
  let best = day + base;
  let cost = Infinity;
  for (let d = -pad; d <= pad; d++) {
    const at = day + base + d;
    const v = (load.get(at) || 0) + Math.abs(d) * 1.5;
    if (v < cost) {
      cost = v;
      best = at;
    }
  }
  return best;
}

/** Ghi kết quả một lần ôn đúng hạn. g: 1 quên · 2 ngập ngừng · 3 bật ra. */
export function review(st, n, g, day, bit = 0) {
  const c = st.cards[n];
  const m = next(c, g, day - c.last);
  c.s = round3(m.s);
  c.d = round3(m.d);
  const ivl = intervalFor(c.s, st.set.keep);
  if (g === 1) {
    c.lapses++;
    c.weak = 1;
    c.due = day + Math.max(1, Math.min(3, Math.round(ivl)));
  } else {
    c.reps++;
    c.lay |= bit;
    delete c.weak;
    delete c.raw;
    c.due = pickDue(st, day, ivl);
  }
  c.last = day;
  return c;
}

/** Điểm khởi đầu của thẻ mới, tính từ mọi lần hỏi trong lượt đầu tiên. */
export function firstGrade(w) {
  if (w.f >= 2) return 1;
  if (w.f === 1) return 2;
  if (w.k && w.m >= 3) return 4;
  return Math.min(3, w.m);
}

function commitNew(st, n, day) {
  const w = st.session.nw[n];
  const old = st.cards[n];
  const m = first(firstGrade(w));
  const c = { s: round3(m.s), d: round3(m.d), due: day + 1, last: day, first: old?.first || day, reps: w.l ? 1 : 0, lapses: 0, lay: w.l };
  if (card(n).ed > 1) c.ed = card(n).ed; // đã học đúng câu đang có
  // Đã biết từ trước: vài hôm nữa kiểm lại, không cần hỏi ngay ngày mai
  if (w.l && firstGrade(w) === 4) c.due = pickDue(st, day, Math.min(7, intervalFor(c.s, st.set.keep)));
  if (!w.l) c.raw = 1;
  if (old && renewed(st, n)) for (const part of ['tips', 'used']) delete st[part][n]; // mẹo và dấu "đã nói" là của câu cũ
  st.cards[n] = c;
}

/** Lần tới hỏi thẻ này kiểu gì: mỗi lần một góc khác, vừa quên thì về lại câu dễ nhất. */
export function formatFor(n, c) {
  if (c.weak || c.raw || c.reps < 2) return { k: 'recall' };
  const k = ['swap', 'say', 'listen', 'recall'][(c.reps - 2) % 4];
  return k === 'swap' ? { k, v: Math.floor((c.reps - 2) / 4) % extras(n).length } : { k };
}

// ---------- Việc của hôm nay ----------

/**
 * Thẻ chưa gặp, theo thứ tự sẽ học. deck: 'cs' hết bộ công sở mới tới lời thoại, 'cht' ngược lại,
 * còn lại là xen kẽ: cứ 5 thẻ bộ này rồi 5 thẻ bộ kia, bộ nào hết trước thì học nốt bộ còn lại.
 */
export function unseen(st) {
  const left = floorsBy(st.set.order).flatMap((f) => f.cards).filter((n) => !st.cards[n]);
  const office = left.filter((n) => !isStory(n));
  const story = left.filter(isStory);
  if (st.set.deck === 'cs') return [...office, ...story];
  if (st.set.deck === 'cht') return [...story, ...office];
  // Lượt sau nối tiếp lượt trước: đã gặp bao nhiêu thẻ thì biết đang tới phiên bộ nào
  const met = Object.keys(st.cards).length;
  const out = [];
  let turn = Math.floor(met / BATCH) % 2;
  let take = BATCH - (met % BATCH);
  while (office.length && story.length) {
    out.push(...(turn ? story : office).splice(0, take));
    turn ^= 1;
    take = BATCH;
  }
  return [...out, ...office, ...story];
}

export const dueCards = (st, day) =>
  met(st)
    .filter((n) => st.cards[n].due <= day)
    .sort((a, b) => chance(st.cards[a], day) - chance(st.cards[b], day) || a - b);

/** Thẻ học trong một lượt: thẻ đổi câu trước, rồi tới thẻ chưa gặp. Thẻ chưa gặp lấy tròn nhóm 5 để giữ đúng nhóm của lộ trình. */
function pick(st, count) {
  const again = changed(st).slice(0, count);
  const rest = unseen(st);
  const room = count - again.length;
  return { again, unmet: rest.slice(0, room >= rest.length ? rest.length : room - (room % BATCH)) };
}
/** Muốn học thêm count thẻ thì thật ra được mấy thẻ. */
export const takes = (st, count) => Object.values(pick(st, count)).flat().length;

const needs = (id) => (id[0] === 'b' ? comboOf(id) : sceneOf(id)).cards;

export function moreItems(st, day, coming = []) {
  const due = Object.keys(st.more).filter((id) => st.more[id].due <= day && needs(id).every((n) => !renewed(st, n) || coming.includes(n)));
  const fresh = [];
  for (const s of SETS) {
    const id = `b${s.n}`;
    if (!st.more[id] && s.combo.cards.every((n) => learned(st, n) || coming.includes(n))) fresh.push(id);
  }
  SITUATIONS.forEach((s, i) => {
    const id = `t${i + 1}`;
    if (!st.more[id] && s.cards.every((n) => learned(st, n) && st.cards[n].reps >= 2)) fresh.push(id);
  });
  return { due, fresh };
}

/** Lượt tiếp theo gồm những gì. hour: giờ hiện tại, để chia thẻ mới cho lượt đi và lượt về. */
export function nextRide(st, day, hour) {
  const log = st.log[day] || emptyLog();
  const due = dueCards(st, day);
  const quota = Math.max(0, st.set.pace - log.nw);
  const left = takes(st, quota);
  const morning = hour < NOON;
  const half = Math.ceil(st.set.pace / 2 / BATCH) * BATCH;
  const paused = due.length > BACKLOG;
  const nw = paused ? 0 : morning && !(log.trip & 1) ? takes(st, Math.min(quota, half)) : left;
  const { again, unmet } = pick(st, nw);
  const more = moreItems(st, day, [...again, ...unmet]);
  return {
    name: morning ? 'di' : 've',
    due: Math.min(due.length, DUE_CAP),
    dueAll: due.length,
    nw,
    again: again.length, // trong số thẻ mới của lượt này, bao nhiêu là thẻ cũ đổi câu
    left, // thẻ mới còn lại của cả ngày
    rest: changed(st).length + unseen(st).length, // thẻ chưa gặp, kể cả thẻ đổi câu chưa gặp lại
    paused,
    more: more.due.length + more.fresh.length,
  };
}

// ---------- Ghép lượt ----------

/**
 * kind: 'ride' (ôn + thẻ mới của lượt này) · 'review' (chỉ ôn) · 'more' (thêm một nhóm thẻ mới).
 * Trả về phiên học để cất vào st.session.
 */
export function compose(st, day, { kind = 'ride', hour = 8, nw = null, rnd = Math.random } = {}) {
  const ride = nextRide(st, day, hour);
  const due = dueCards(st, day).slice(0, DUE_CAP);
  const { again: back, unmet } = pick(st, kind === 'review' ? 0 : (nw ?? (kind === 'more' ? BATCH : ride.nw)));
  const fresh = [...back, ...unmet];

  const reviews = spread(shuffle(due, rnd)).map((n) => ({ ...formatFor(n, st.cards[n]), n, why: 'due' }));
  const batches = [];
  for (const list of [back, unmet]) for (let i = 0; i < list.length; i += BATCH) batches.push(list.slice(i, i + BATCH));

  // Thẻ ôn rải đều vào các khoảng trống quanh từng nhóm thẻ mới
  const gaps = batches.length + 1;
  const slices = Array.from({ length: gaps }, (_, i) => reviews.slice(Math.round((i * reviews.length) / gaps), Math.round(((i + 1) * reviews.length) / gaps)));

  const q = [...slices[0]];
  const known = met(st).filter((n) => learned(st, n));
  batches.forEach((b, i) => {
    q.push(...b.map((n) => ({ k: 'intro', n })));
    const fill = shuffle(known, rnd)
      .filter((n) => !b.some((m) => rivals(m, n)))
      .slice(0, Math.max(0, 6 - b.length));
    if (b.length > 1) q.push({ k: 'grab', set: shuffle(b, rnd), fill });
    // Tự nhớ ra: không bắt đầu bằng thẻ vừa xem xong
    let order = shuffle(b, rnd);
    if (order.length > 2 && order[0] === b.at(-1)) order = [...order.slice(1), order[0]];
    q.push(...order.map((n) => ({ k: 'recall', n, why: 'new' })));
    q.push(...slices[i + 1]);
  });
  // Gặp lại lần cuối, lần này nằm trong câu
  q.push(...batches.flatMap((b) => shuffle(b, rnd)).map((n) => ({ k: isPattern(n) ? 'build' : 'cloze', n, why: 'final' })));

  // Ván nghe câu với các thẻ vừa ôn, để tai cũng quen
  const heard = shuffle(due.filter((n) => learned(st, n)), rnd).slice(0, 6);
  if (heard.length === 6) q.push({ k: 'grab', set: heard, fill: [], by: 's' });

  if (kind !== 'more') {
    const more = moreItems(st, day, fresh);
    const ids = [...more.due.slice(0, 3), ...more.fresh.slice(0, 2)];
    q.push(...ids.map((id) => ({ k: id[0] === 'b' ? 'combo' : 'scene', id })));
  }
  return { day, kind, q, i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
}

/** Luyện riêng vài thẻ, không tính vào lịch ôn trừ khi quên. */
export function composePractice(st, day, list, rnd = Math.random) {
  const q = spread(shuffle(list.filter((n) => !renewed(st, n)), rnd)).map((n) => ({ k: 'recall', n, why: st.cards[n]?.due <= day ? 'due' : 'cram' }));
  return { day, kind: 'practice', q, i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
}

export const DICH = 8; // số câu mỗi ván dịch lời thoại
/** Dịch lời thoại: nhìn câu tiếng Việt trong truyện, nói trọn câu tiếng Nhật. Câu lâu chưa gặp hỏi trước. */
export function composeTranslate(st, day, rnd = Math.random) {
  const list = met(st).filter((n) => isStory(n) && learned(st, n));
  const old = shuffle(list, rnd).sort((a, b) => chance(st.cards[a], day) - chance(st.cards[b], day)).slice(0, DICH * 2);
  const q = spread(shuffle(old, rnd).slice(0, DICH)).map((n) => ({ k: 'say', n, why: st.cards[n].due <= day ? 'due' : 'cram' }));
  return { day, kind: 'practice', q, i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
}

/**
 * App vừa lên bản có đổi câu mà lượt học còn dở: bỏ những bước còn lại hỏi tới thẻ đổi câu, thẻ đó vào lượt sau như thẻ mới.
 * Có sửa thì trả về true. Bỏ hết bước thì coi như lượt đó đã xong.
 */
export function mend(st, hour) {
  const sess = st.session;
  const keep = (n) => !renewed(st, n);
  const used = (x) => (x.id ? needs(x.id) : x.set ? [...x.set, ...x.fill] : [x.n]);
  const left = sess.q.slice(sess.i);
  if (left.every((x) => used(x).every(keep))) return false;
  const rest = left.flatMap((x) => {
    if (!x.set) return used(x).every(keep) ? [x] : [];
    const set = x.set.filter(keep);
    return set.length > 1 ? [{ ...x, set, fill: x.fill.filter(keep) }] : [];
  });
  for (const n of Object.keys(sess.nw)) if (!keep(n)) delete sess.nw[n];
  sess.q = [...sess.q.slice(0, sess.i), ...rest];
  if (!rest.length) finish(st, hour);
  return true;
}

export const estimate = (q, speed = {}) => q.reduce((a, x) => a + (speed[x.k] || SECONDS[x.k]), 0);

// ---------- Chấm ----------

/** Hỏi lại sau vài bước nữa. */
function again(sess, item, gap) {
  sess.q.splice(Math.min(sess.q.length, sess.i + 1 + gap), 0, item);
}

const MAX_TRIES = 3;

/**
 * Ghi kết quả bước hiện tại rồi chuyển sang bước kế.
 * res: { g: 1…3, ms, known: đã biết từ trước, wrong: [số thẻ chạm sai trong ván karuta] }
 */
export function answer(st, res = {}) {
  const sess = st.session;
  const item = sess.q[sess.i];
  const { day } = sess;
  const log = logOf(st, day);
  const g = res.g || 3;
  if (res.ms) {
    const ms = Math.min(res.ms, 90e3); // bỏ quên máy thì không tính
    sess.ms += ms;
    log.ms += ms;
    if (res.ms < 90e3) st.speed[item.k] = Math.round((st.speed[item.k] ? st.speed[item.k] * 0.85 + (ms / 1000) * 0.15 : ms / 1000) * 10) / 10;
  }
  if (!st.start) st.start = day;

  switch (item.k) {
    case 'intro': {
      const { n } = item;
      sess.nw[n] = { f: 0, k: res.known ? 1 : 0, l: 0, m: 3 };
      if (!st.cards[n] || renewed(st, n)) {
        log.nw++;
        commitNew(st, n, day);
      }
      break;
    }
    case 'grab':
      for (const n of new Set(res.wrong || [])) {
        const w = sess.nw[n];
        if (w && w.m > 2) w.m = 2;
      }
      break;
    case 'combo':
    case 'scene':
      gradeMore(st, item.id, g, day);
      count(sess, log, g > 1);
      if (g === 1 && (item.t || 0) < 1) again(sess, { ...item, t: (item.t || 0) + 1 }, 3);
      break;
    default:
      gradeCard(st, item, g, day, log);
  }
  sess.i++;
  if (sess.i >= sess.q.length) finish(st, res.hour);
  return st;
}

function count(sess, log, ok) {
  sess.rv++;
  log.rv++;
  if (ok) {
    sess.ok++;
    log.ok++;
  }
}

function gradeCard(st, item, g, day, log) {
  const sess = st.session;
  const { n, why } = item;
  const t = item.t || 0;
  const miss = () => sess.bad.includes(n) || sess.bad.push(n);
  if (why === 'new' || why === 'final') {
    const w = (sess.nw[n] ||= { f: 0, k: 0, l: 0, m: 3 });
    if (!t) count(sess, log, g > 1);
    if (g === 1) {
      w.f++;
      miss();
      if (t + 1 < MAX_TRIES) again(sess, { ...item, t: t + 1 }, 3);
    } else {
      w.m = Math.min(w.m, g);
      w.l |= LAYER[item.k];
      // Nói đã biết và bật ra được thật thì thôi, khỏi hỏi thêm lần cuối
      if (why === 'new' && w.k && g === 3) sess.q = sess.q.filter((x, i) => i <= sess.i || !(x.n === n && x.why === 'final'));
    }
    commitNew(st, n, day);
    return;
  }
  if (why === 'due' && st.cards[n]) {
    count(sess, log, g > 1);
    review(st, n, g, day, LAYER[item.k]);
    if (g === 1) {
      miss();
      again(sess, { k: 'recall', n, why: 'again', t: 1 }, 4);
    }
    return;
  }
  // 'again' (vừa quên, hỏi lại) và 'cram' (luyện thêm): chỉ quên mới ảnh hưởng tới lịch
  if (why === 'cram') count(sess, log, g > 1);
  if (g === 1) {
    miss();
    if (why === 'cram' && st.cards[n]) flagWeak(st, n, day);
    if (t + 1 < MAX_TRIES) again(sess, { k: 'recall', n, why: 'again', t: t + 1 }, 4);
  }
}

/** Trượt ngoài lịch ôn (trong trò chơi, lúc luyện thêm): kéo ngày ôn về gần. */
export function flagWeak(st, n, day) {
  const c = st.cards[n];
  if (!c) return;
  c.weak = 1;
  if (c.due > day + 1) c.due = day + 1;
}

function gradeMore(st, id, g, day) {
  const c = st.more[id];
  const m = c ? next(c, g, day - c.last) : first(g);
  const ivl = intervalFor(m.s, st.set.keep);
  st.more[id] = {
    s: round3(m.s),
    d: round3(m.d),
    due: day + (g === 1 ? 1 : Math.max(1, Math.round(ivl))),
    last: day,
    first: c?.first || day,
    reps: (c?.reps || 0) + (g > 1 ? 1 : 0),
    lapses: (c?.lapses || 0) + (g === 1 ? 1 : 0),
    lay: 0,
  };
}

function finish(st, hour = 8) {
  const { day, kind } = st.session;
  if (kind !== 'practice') logOf(st, day).trip |= hour < NOON ? 1 : 2;
  st.session.done = true;
}

/** Nếu chấm Ngập ngừng / Bật ra thì bao nhiêu ngày nữa gặp lại, để ghi dưới nút. */
export function preview(st, item, day) {
  const c = item.id ? st.more[item.id] : item.why === 'due' ? st.cards[item.n] : null;
  if (!c) return item.id ? [2, 3].map((g) => Math.max(1, Math.round(intervalFor(first(g).s, st.set.keep)))) : [1, 1];
  return [2, 3].map((g) => Math.max(1, Math.round(intervalFor(next(c, g, day - c.last).s, st.set.keep))));
}

// ---------- Số liệu ----------

export const isSolid = (c) => !!c && !c.raw && c.s >= SOLID;

export function totals(st, day) {
  let met = 0;
  let solid = 0;
  let now = 0;
  for (let n = 1; n <= TOTAL; n++) {
    const c = st.cards[n];
    if (!c) continue;
    met++;
    if (isSolid(c)) solid++;
    if (!c.raw) now += chance(c, day);
  }
  return { met, solid, now: Math.round(now) };
}
