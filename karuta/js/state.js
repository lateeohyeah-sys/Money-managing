// Toàn bộ tiến độ của người học nằm trong một đối tượng JSON nhỏ (vài chục KB).
// File này chỉ có phép tính thuần: tạo, làm sạch, gộp. Việc ghi xuống máy nằm ở store.js.
import { SETS, SITUATIONS, TOTAL } from './cards.js';
import { RANKS } from './rank.js';

export const STATE_VERSION = 1;

export const DEFAULTS = {
  pace: 15, // thẻ mới mỗi ngày
  order: 'mix', // 'mix' lộ trình trộn · 'pdf' đúng thứ tự 15 bộ
  deck: '', // thẻ mới lấy từ bộ nào: 'both' xen kẽ · 'cs' công sở trước · 'cht' lời thoại trong truyện trước · '' chưa chọn (như xen kẽ)
  keep: 0.9, // muốn nhớ được bao nhiêu phần khi tới hạn ôn
  sound: true, // giọng đọc
  sfx: true, // tiếng gõ thẻ, tiếng đóng dấu
  rate: 1, // tốc độ đọc
  furi: true, // hiện furigana
  theme: 'auto', // 'auto' | 'light' | 'dark'
};
/** Thẻ mới lấy từ bộ nào trước. '' là chưa chọn, học như xen kẽ. */
export const DECK_NAMES = { both: 'Xen kẽ', cs: 'Công sở', cht: 'Truyện' };
const DECKS = ['', ...Object.keys(DECK_NAMES)];
export const PACES = [10, 15, 20, 30];
export const KEEPS = [0.85, 0.9, 0.95];
export const RATES = [0.8, 1, 1.15];

export const emptyState = () => ({
  v: STATE_VERSION,
  at: 0, // lần sửa cuối (ms), dùng khi gộp dữ liệu hai máy
  cut: 0, // lần xoá làm lại gần nhất (ms): dữ liệu trước đó không gộp trở lại
  start: 0, // ngày bắt đầu học (0 = chưa bắt đầu)
  cards: {}, // số thẻ → trạng thái nhớ
  more: {}, // 'b1'… câu ghép của từng bộ, 't1'… tình huống
  reads: {}, // chữ trong bẫy âm đọc, và 'hv:từ' trong bẫy Hán Việt → [số lần đúng liên tiếp, số lần sai]
  used: {}, // số thẻ → ngày đã nói thật ở công ty
  tips: {}, // số thẻ → mẹo nhớ tự viết
  log: {}, // ngày → nhật ký
  games: { best: {}, wins: {}, groups: {} },
  speed: {}, // giây trung bình cho mỗi kiểu bài
  rank: 0, // chức cao nhất đã được trao (thứ tự trong rank.js)
  set: { ...DEFAULTS },
  setAt: 0,
  session: null, // lượt đang học
  aside: null, // lượt học dở, cất tạm trong lúc luyện thêm
});

export const TIP_MAX = 200;

export const emptyLog = () => ({ nw: 0, rv: 0, ok: 0, ms: 0, trip: 0, play: 0 }); // trip: bit 1 = lượt đi, bit 2 = lượt về

/** Độ bền và độ khó chỉ giữ ba số lẻ cho gọn. */
export const round3 = (x) => Math.round(x * 1000) / 1000;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const DAY_MAX = 60000;

function cleanCard(c) {
  if (!isObj(c)) return null;
  const s = num(c.s, 0.001, 36500, 0);
  if (!s) return null;
  const out = {
    s: round3(s),
    d: round3(num(c.d, 1, 10, 5)),
    due: int(c.due, 0, DAY_MAX, 0),
    last: int(c.last, 0, DAY_MAX, 0),
    first: int(c.first, 0, DAY_MAX, 0),
    reps: int(c.reps, 0, 9999, 0),
    lapses: int(c.lapses, 0, 9999, 0),
    lay: int(c.lay, 0, 31, 0),
  };
  if (c.raw) out.raw = 1; // mới xem mặt, chưa bật ra được lần nào
  if (c.weak) out.weak = 1; // vừa quên, lần tới hỏi lại từ câu dễ
  if (int(c.ed, 1, 99, 1) > 1) out.ed = int(c.ed, 1, 99, 1); // học câu của lần soạn thứ mấy, trống là lần đầu
  return out;
}

function cleanMap(src, okKey, clean) {
  const out = {};
  if (!isObj(src)) return out;
  for (const [k, v] of Object.entries(src)) {
    if (!okKey(k)) continue;
    const c = clean(v);
    if (c !== null) out[k] = c;
  }
  return out;
}

const isCardKey = (k) => /^\d{1,3}$/.test(k) && Number(k) >= 1 && Number(k) <= TOTAL;
const MORE_KEYS = new Set([...SETS.map((s) => `b${s.n}`), ...SITUATIONS.map((_, i) => `t${i + 1}`)]);
const isMoreKey = (k) => MORE_KEYS.has(k);
const isDayKey = (k) => /^\d{4,5}$/.test(k);
const short = (k) => k.length <= 40;

export function cleanSettings(s) {
  const v = isObj(s) ? s : {};
  const pick = (k, list) => (list.includes(v[k]) ? v[k] : DEFAULTS[k]);
  const bool = (k) => (typeof v[k] === 'boolean' ? v[k] : DEFAULTS[k]);
  return {
    pace: pick('pace', PACES),
    order: pick('order', ['mix', 'pdf']),
    deck: pick('deck', DECKS),
    keep: pick('keep', KEEPS),
    sound: bool('sound'),
    sfx: bool('sfx'),
    rate: pick('rate', RATES),
    furi: bool('furi'),
    theme: pick('theme', ['auto', 'light', 'dark']),
  };
}

const KINDS = ['intro', 'grab', 'recall', 'listen', 'build', 'cloze', 'swap', 'say', 'combo', 'scene'];
const WHYS = ['new', 'final', 'due', 'again', 'cram'];
const okNum = (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL;
const nums = (list) => Array.isArray(list) && list.every(okNum);

function cleanItem(x) {
  if (!isObj(x) || !KINDS.includes(x.k)) return null;
  const small = (k) => (Number.isInteger(x[k]) && x[k] >= 0 && x[k] < 20 ? { [k]: x[k] } : {});
  if (x.k === 'grab') return nums(x.set) && nums(x.fill) ? { k: 'grab', set: [...x.set], fill: [...x.fill], ...(x.by === 's' ? { by: 's' } : {}) } : null;
  if (x.k === 'combo' || x.k === 'scene') return isMoreKey(x.id) ? { k: x.k, id: x.id, ...small('t') } : null;
  if (!okNum(x.n)) return null;
  if (x.k === 'intro') return { k: 'intro', n: x.n };
  return { k: x.k, ...small('v'), n: x.n, why: WHYS.includes(x.why) ? x.why : 'due', ...small('t') };
}

function cleanSession(s) {
  if (!isObj(s) || !Array.isArray(s.q) || s.q.length > 2000) return null;
  const q = s.q.map(cleanItem);
  if (q.includes(null) || !Number.isInteger(s.i) || s.i < 0 || s.i > q.length) return null;
  const out = {
    day: int(s.day, 0, DAY_MAX, 0),
    kind: ['ride', 'review', 'more', 'practice'].includes(s.kind) ? s.kind : 'ride',
    q,
    i: s.i,
    nw: cleanMap(s.nw, isCardKey, (v) => (isObj(v) ? { f: int(v.f, 0, 99, 0), k: v.k ? 1 : 0, l: int(v.l, 0, 31, 0), m: int(v.m, 1, 4, 3) } : null)),
    ok: int(s.ok, 0, 9999, 0),
    rv: int(s.rv, 0, 9999, 0),
    ms: int(s.ms, 0, 864e5, 0),
    bad: (Array.isArray(s.bad) ? s.bad : []).filter(okNum).slice(0, 200),
  };
  if (s.done) out.done = true;
  return out;
}

/** Xong (hoặc bỏ ngang) phần luyện thêm: trả lại lượt đang học dở. */
export function dropPractice(st) {
  if (st.session?.kind !== 'practice') return false;
  st.session = st.aside;
  st.aside = null;
  return true;
}

/** Làm sạch dữ liệu lạ (bản sao lưu, dữ liệu đồng bộ): sai kiểu thì bỏ, thiếu thì điền mặc định. */
export function cleanState(raw) {
  const out = emptyState();
  if (!isObj(raw)) return out;
  out.at = int(raw.at, 0, 1e14, 0);
  out.cut = int(raw.cut, 0, 1e14, 0);
  out.start = int(raw.start, 0, DAY_MAX, 0);
  out.cards = cleanMap(raw.cards, isCardKey, cleanCard);
  out.more = cleanMap(raw.more, isMoreKey, cleanCard);
  out.reads = cleanMap(raw.reads, short, (v) => (Array.isArray(v) ? [int(v[0], 0, 99, 0), int(v[1], 0, 999, 0)] : null));
  out.used = cleanMap(raw.used, isCardKey, (v) => int(v, 0, DAY_MAX, 0) || null);
  out.tips = cleanMap(raw.tips, isCardKey, (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, TIP_MAX) : null));
  out.log = cleanMap(raw.log, isDayKey, (v) => {
    if (!isObj(v)) return null;
    const l = emptyLog();
    for (const k of Object.keys(l)) l[k] = int(v[k], 0, 864e5, 0);
    return l;
  });
  const g = isObj(raw.games) ? raw.games : {};
  out.games.best = cleanMap(g.best, short, (v) => int(v, 0, 864e5, 0) || null);
  out.games.wins = cleanMap(g.wins, short, (v) => int(v, 0, 99999, 0) || null);
  out.games.groups = cleanMap(g.groups, short, (v) => int(v, 0, 100, 0));
  out.speed = cleanMap(raw.speed, short, (v) => num(v, 1, 120, 0) || null);
  out.rank = int(raw.rank, 0, RANKS.length - 1, 0);
  out.set = cleanSettings(raw.set);
  out.setAt = int(raw.setAt, 0, 1e14, 0);
  out.session = cleanSession(raw.session);
  out.aside = cleanSession(raw.aside);
  return out;
}

/** Gộp hai bản tiến độ (hai máy, hoặc bản sao lưu với bản đang có): thẻ nào học gần đây hơn thì giữ. */
export function mergeStates(a, b) {
  // Một bên đã xoá làm lại sau lần gộp trước: theo bên đó, không kéo tiến độ cũ về
  if (a.cut !== b.cut) return structuredClone(a.cut > b.cut ? a : b);
  const [old, cur] = a.at <= b.at ? [a, b] : [b, a];
  const out = structuredClone(cur);
  // Máy nào đã học câu mới của thẻ thì theo máy đó, dù máy kia ôn câu cũ sau
  const later = (x, y) => !y || (x.ed || 1) > (y.ed || 1) || ((x.ed || 1) === (y.ed || 1) && (x.last > y.last || (x.last === y.last && x.reps > y.reps)));
  for (const part of ['cards', 'more']) {
    for (const [k, v] of Object.entries(old[part])) if (later(v, cur[part][k])) out[part][k] = structuredClone(v);
  }
  for (const [k, v] of Object.entries(old.reads)) {
    const c = out.reads[k];
    out.reads[k] = c ? [Math.max(c[0], v[0]), Math.max(c[1], v[1])] : [...v];
  }
  // Thẻ đổi câu: máy nào còn học câu cũ thì mẹo và ngày đã nói ở máy đó là của câu cũ, bỏ
  const stale = (x, k) => !!x.cards[k] && (x.cards[k].ed || 1) < (out.cards[k].ed || 1);
  for (const part of ['tips', 'used']) for (const k of Object.keys(out[part])) if (stale(cur, k)) delete out[part][k];
  for (const [k, v] of Object.entries(old.tips)) if (!out.tips[k] && !stale(old, k)) out.tips[k] = v;
  for (const [k, v] of Object.entries(old.used)) if (!stale(old, k)) out.used[k] = Math.max(v, out.used[k] || 0);
  for (const [k, v] of Object.entries(old.log)) {
    const l = out.log[k] || (out.log[k] = emptyLog());
    for (const f of Object.keys(l)) l[f] = f === 'trip' ? l[f] | v[f] : Math.max(l[f], v[f]);
  }
  for (const [k, v] of Object.entries(old.games.best)) out.games.best[k] = Math.min(v, out.games.best[k] || Infinity);
  for (const [k, v] of Object.entries(old.games.wins)) out.games.wins[k] = Math.max(v, out.games.wins[k] || 0);
  for (const [k, v] of Object.entries(old.games.groups)) out.games.groups[k] = Math.max(v, out.games.groups[k] || 0);
  for (const [k, v] of Object.entries(old.speed)) if (!out.speed[k]) out.speed[k] = v;
  out.rank = Math.max(old.rank, cur.rank);
  if (old.setAt > cur.setAt) {
    out.set = { ...old.set };
    out.setAt = old.setAt;
  }
  if (old.start && (!out.start || old.start < out.start)) out.start = old.start;
  return out;
}
