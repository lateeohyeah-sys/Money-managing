// Dự báo: chạy thử những ngày sắp tới bằng đúng bộ lịch ôn của app, để biết bao giờ xong và mỗi ngày tốn mấy phút.
// Trí nhớ có may rủi nên chạy vài kịch bản rồi lấy giá trị ở giữa, con số trên màn hình khỏi nhảy lung tung.
import { SETS, SITUATIONS, TOTAL, card } from './cards.js';
import { first } from './fsrs.js';
import { BACKLOG, SECONDS, chance, changed, dueCards, formatFor, isSolid, review, seeded, unseen } from './session.js';

const PER_NEW = ['intro', 'recall', 'cloze'];
const RUNS = 5;
const HORIZON = 200;

/** Một kịch bản. */
function run(st, day, pace, seed) {
  const s = { cards: structuredClone(st.cards), set: { ...st.set, pace }, log: {} };
  const rnd = seeded(seed);
  const rest = [...changed(st), ...unseen(st)];
  const speed = (k) => st.speed[k] || SECONDS[k];
  const newCost = PER_NEW.reduce((a, k) => a + speed(k), 0) + speed('grab') / 5 + 4;
  let today = st.log[day]?.nw || 0;
  let met = rest.length ? null : day;
  let solid = null;
  const days = [];
  for (let d = day; d < day + HORIZON; d++) {
    let sec = 0;
    const due = dueCards(s, d);
    for (const n of due) {
      const c = s.cards[n];
      const ok = rnd() < chance(c, d);
      sec += speed(formatFor(n, c).k) + (ok ? 0 : speed('recall'));
      review(s, n, ok ? (rnd() < 0.8 ? 3 : 2) : 1, d);
    }
    const quota = due.length > BACKLOG ? 0 : Math.max(0, pace - today);
    const fresh = rest.splice(0, quota);
    today = 0;
    for (const n of fresh) {
      const g = rnd() < 0.7 ? 3 : 2;
      s.cards[n] = { ...first(g), due: d + 1, last: d, first: d, reps: 1, lapses: 0, lay: 1, ed: card(n).ed };
      sec += newCost;
    }
    // câu ghép và tình huống: mỗi mục gặp chừng ba lần trong thời gian đầu
    if (fresh.length) sec += ((SETS.length + SITUATIONS.length) * 3 * 26 * pace) / TOTAL / 2;
    days.push({ day: d, due: due.length, nw: fresh.length, mins: sec / 60 });
    if (met === null && !rest.length) met = d;
    if (solid === null && met !== null && Object.values(s.cards).filter(isSolid).length >= TOTAL * 0.9) solid = d;
    if (met !== null && solid !== null && days.length >= 14) break;
  }
  const busy = days.filter((x) => x.nw);
  const list = busy.length > 1 ? busy.slice(0, -1) : days.slice(0, 7);
  return { met, solid, mins: list.reduce((a, x) => a + x.mins, 0) / list.length, days };
}

const middle = (list) => [...list].sort((a, b) => (a ?? Infinity) - (b ?? Infinity))[Math.floor(list.length / 2)];
const mean = (list) => list.reduce((a, x) => a + x, 0) / list.length;

let memo = new Map();
/**
 * met: ngày gặp đủ mọi thẻ · solid: ngày 9/10 số thẻ đã vững · mins: phút mỗi ngày trong lúc còn thẻ mới
 * days: [{ day, due, nw }] cho hai tuần tới
 */
export function forecast(st, day, pace = st.set.pace) {
  const mark = Object.entries(st.cards).reduce((a, [n, c]) => a + n * c.due + c.s, 0);
  const key = [day, pace, st.set.order, st.set.deck, st.set.keep, mark, changed(st).length, st.log[day]?.nw || 0, ...Object.values(st.speed)].join('|');
  if (memo.has(key)) return memo.get(key);
  const runs = Array.from({ length: RUNS }, (_, i) => run(st, day, pace, 150 + i * 31));
  const days = runs[0].days.slice(0, 14).map((d, i) => ({ day: d.day, due: Math.round(mean(runs.map((r) => r.days[i].due))), nw: Math.round(mean(runs.map((r) => r.days[i].nw))) }));
  const out = { met: middle(runs.map((r) => r.met)), solid: middle(runs.map((r) => r.solid)), mins: Math.max(1, Math.round(mean(runs.map((r) => r.mins)))), days };
  if (memo.size > 40) memo = new Map();
  memo.set(key, out);
  return out;
}
