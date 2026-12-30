// Lịch đi chơi: xếp giờ cho một ngày. Chỉ có phép tính, không có màn hình; mọi chặng đi do bộ tìm đường của app trả lời.
/* Một lịch: {id, name, rev, home, days: [{date, name, hi: điểm nhấn của ngày, why, wx: thời tiết, wxu: trang dự báo, start: {p, min, left}, stops: [...], end: {p}}], musts: [{k, t: tên, why: vì sao không đi được, got: tự đánh dấu đã đi}], later: [{t, why, p}], tips: [...], src: [[tên, địa chỉ]]}
   Một chỗ: {p: nơi (hoặc 'home'), t: tên, s: dòng phụ, k: loại, stay: ở bao lâu, at: hẹn lúc, early: muốn có mặt trước giờ hẹn mấy phút (lấy số, gửi đồ), open: [mở, đóng], lo: nhận khách tới lúc, sure: 2 chắc | 1 theo nếp cũ | 0 chưa rõ, note, list, alt, tel, ad, dish, off: đang bỏ qua, done: đã rời lúc, miss: tới nơi mà tiệm nghỉ,
     book: 'can' cần đặt trước | 'nen' nên đặt | 'khong' không nhận đặt, how: đặt hoặc hỏi thế nào, url: trang đặt chỗ, ok: tên quán đã đặt (đã hỏi) xong, opts: các quán để chọn cho bữa này (mỗi quán có thể có stay riêng), pick: đang chọn quán thứ mấy, must: khoá của một chỗ phải đi trong musts, add: chỗ (hay quán) do app tự thêm, không phải khách yêu cầu}
   Giờ là phút của ngày khai thác (24:30 = 1470). */
export const KINDS = ['an', 'uong', 'mua', 'choi', 'nghi'];
export const placeOf = (trip, x) => (x === 'home' ? trip.home : x);
const same = (a, b) => (a.id || b.id ? a.id === b.id : Math.abs(a.lat - b.lat) < 3e-4 && Math.abs(a.lon - b.lon) < 3e-4);
/** Những gì thuộc về một quán: đổi quán là đổi hết các mục này, còn bữa ăn (tên, giờ hẹn, ở bao lâu) giữ nguyên. */
const OPT = ['p', 's', 'dish', 'open', 'lo', 'hours', 'tel', 'ad', 'sure', 'book', 'how', 'url', 'note', 'alt', 'add'], BOOK = ['can', 'nen', 'khong'];
export function choose(s, k) { const o = s.opts?.[k]; if (!o) return s; const z = { ...s, pick: k }; for (const f of OPT) if (o[f] !== undefined) z[f] = o[f]; else delete z[f]; if (o.stay) z.stay = o.stay; return z; }
export const shop = s => (s.opts ? s.s : s.t); // quán đang chọn cho bữa này, hay chính chỗ đó
/** Đang ở đâu trong ngày. Chỗ nào bấm "Rời bây giờ" thì theo đó, còn lại suy theo đồng hồ. at: thứ tự chỗ đang ở (on 1) hay đang đi tới (on 2); bằng số chỗ nghĩa là đang về. */
export function spot(P, now) { const i = P.rows.findIndex(r => !r.done && r.leave > now); return i < 0 ? { at: P.rows.length, on: 2 } : { at: i, on: now >= P.rows[i].arrive ? 1 : 2 }; }
/** Việc phải làm ngay lúc này, đủ cho một dòng liếc qua là biết. k: at (đang ở chỗ r, sau đó tới next) | go (chưa tới giờ đi chặng L) | board (đang đi bộ ra ga hoặc đang đổi tàu: sắp lên tàu s)
    | ride (đang ngồi trên tàu s; last: xuống luôn, không thì đổi) | walk (đang đi bộ tới nơi) | over (xong ngày, hoặc không có gì để nói). r: chỗ đang tới, không có nghĩa là đang về. */
export function step(P, now) {
  const { at, on } = spot(P, now), r = P.rows[at], L = r ? r.leg : P.end?.leg; if (!P.rows.length || (!r && (!L || now >= P.end.arrive))) return { k: 'over' };
  if (on === 1) return { k: 'at', r, next: P.rows[at + 1] }; if (!L || now <= L.depart) return { k: 'go', r, L };
  const Z = L.R ? L.R.segs.filter(x => x.kind === 'ride') : [], s = Z.find(x => x.arr > now); return s ? { k: s.dep > now ? 'board' : 'ride', r, L, s, last: s === Z[Z.length - 1] } : { k: 'walk', r, L };
}
/** Trong ngày có mấy chỗ của khách (own), mấy chỗ app tự thêm (add). Lịch không ghi chỗ nào do app thêm thì không có gì để nói: null. */
export function mix(trip, day) { const made = s => s.add || s.opts?.some(o => o.add); if (!trip.days.some(d => d.stops.some(made))) return null; const L = day.stops.filter(s => !s.off && s.p !== 'home' && s.k !== 'nghi'), add = L.filter(s => s.add).length; return { own: L.length - add, add }; }
/** Việc phải làm trước: đặt bàn, hỏi giờ mở cửa. Từ ngày `from` trở đi, chỗ nào đã bỏ qua hay đã đi rồi thì thôi. */
export const todo = (trip, from) => trip.days.flatMap((d, kd) => (d.date < from ? [] : d.stops.map((s, i) => ({ kd, i, s, date: d.date, ok: s.ok === shop(s) })).filter(({ s }) => !s.off && s.done == null && (s.book === 'can' || s.book === 'nen' || (s.sure === 0 && s.how)))));
/* Chỗ phải đi bằng được. Một khoá có thể nằm ở nhiều ngày: lần chính để trong lịch, các lần sau để ngoài (off) làm dự phòng.
   done: đã ghé | at: lần đang nằm trong lịch | back: các lần dự phòng còn dùng được, sau lần đó hoặc kể từ ngày `from`. */
const visits = (trip, k) => trip.days.flatMap((d, kd) => d.stops.map((s, i) => ({ kd, i, s, date: d.date })).filter(x => x.s.must === k)), after = (kd, i) => x => x.kd > kd || (x.kd === kd && x.i > i), live = x => !x.s.off && !x.s.miss;
export const musts = (trip, from) => (trip.musts || []).map(m => {
  const L = visits(trip, m.k), on = L.filter(live), at = on.find(x => x.s.done != null) || on.find(x => x.date >= from) || on.at(-1) || null, done = !!m.got || at?.s.done != null, since = at && at.date > from ? at.date : from;
  return { ...m, done, at, back: done ? [] : L.filter(x => x.s.off && x.date >= since) };
});
// một lần của chỗ phải đi vừa hỏng: lần dự phòng kế tiếp (kể từ ngày `from`) vào lịch thay. Trả về lần đó, nếu có
function stand(trip, kd, i, from) {
  const k = trip.days[kd].stops[i].must; if (!k || trip.musts?.some(m => m.k === k && m.got)) return null;
  const L = visits(trip, k), n = L.some(live) ? null : L.filter(after(kd, i)).find(x => x.s.off && x.date >= from); if (n) delete n.s.off; return n || null;
}
/** Bỏ qua, không tới nữa: phần sau tính từ chỗ đứng trước nó. */
export function skip(trip, kd, i, from = '') { const s = trip.days[kd].stops[i]; s.off = 1; delete s.done; delete s.miss; return stand(trip, kd, i, from); }
/** Tới nơi rồi mà tiệm nghỉ: rời luôn lúc `now`, phần sau tính từ chính chỗ đó. */
export function shut(trip, kd, i, now, from = '') { const s = trip.days[kd].stops[i]; s.done = now; s.miss = 1; return stand(trip, kd, i, from); }
/** Thêm một chỗ trở lại (hoặc bỏ dấu tiệm nghỉ). Là chỗ phải đi mà lần sau đã vào lịch thay thì cất lần sau đó đi, trừ khi đã ghé rồi. */
export function bring(trip, kd, i) { const s = trip.days[kd].stops[i]; delete s.off; delete s.miss; if (s.must) for (const x of visits(trip, s.must).filter(after(kd, i))) if (x.s.done == null) x.s.off = 1; }
/** Tự đánh dấu đã ghé một chỗ phải đi: các lần của những ngày sau `from` thôi nằm trong lịch. Bỏ dấu thì phải còn một lần nằm trong lịch. */
export function got(trip, k, from) {
  const m = trip.musts.find(x => x.k === k), L = visits(trip, k); if (!m.got) { m.got = 1; for (const x of L) if (x.date > from && x.s.done == null) x.s.off = 1; return; }
  delete m.got; if (!L.some(live)) { const n = L.find(x => x.s.off && x.date > from) || L.find(x => x.s.off && x.date >= from); if (n) delete n.s.off; }
}
const EARLY = 10; // tới sớm hơn giờ mở cửa/giờ hẹn từ chừng này phút thì đi chuyến sau, thà ở lại chỗ trước

/** Chọn cách đi trong câu trả lời của bộ tìm đường: đường cân bằng, hay đường nhanh nhất khi đang vội (fast). Đi bộ thẳng tới mà không muộn hơn thì đi bộ, miễn là gần, hoặc đi tàu cũng phải cuốc bộ gần bằng ấy. */
export function pickLeg(p, longWalk = 600, min = p.t, fast = false) {
  const w = p.walk, foot = w && { walk: w, R: null, depart: p.rev ? p.t - w.min : p.t, arrive: p.rev ? p.t : p.t + w.min };
  if (!p.ok) return p.reason === 'same-place' ? { walk: { m: 0, min: 0 }, R: null, depart: min, arrive: min } : p.reason === 'walk-only' && foot ? foot : null;
  const R = p.routes[p.pick[fast ? 'fastest' : 'balanced'].route]; if (foot && w.m <= Math.max(longWalk || 600, 600, R.walkM * 1.2) && (p.rev ? foot.depart >= R.depart : foot.arrive <= R.arrive)) return w.m >= 600 ? { ...foot, rail: Math.round(R.walkM) } : foot;
  const last = p.lastAny && !p.lastAny.long ? p.lastAny.leave : R.last?.leave; return { walk: null, R, depart: R.depart, arrive: R.arrive, last: last ?? null };
}

// xếp thế này thì hỏng bao nhiêu: hết đường về, tới lúc đã đóng cửa, ở không đủ giờ, trễ hẹn (kể cả trễ mấy phút)
const harm = P => P.rows.reduce((a, r) => a + r.warn.reduce((b, w) => b + { noway: 4, shut: 2, short: 1 + (r.s.stay - r.left) / 1e3, late: 1 + r.lateBy / 1e3 }[w], 0), P.end && !P.end.leg ? 4 : 0);
/** ask({from, to, mode, date, min}) → câu trả lời của bộ tìm đường. Đi đường cân bằng mà có chỗ hỏng thì thử đi đường nhanh nhất tới chính chỗ đó, rồi tới mọi chỗ trước đó; đỡ hơn thì lấy. */
export async function schedule(trip, day, ask, o = {}) {
  let best = await lay(trip, day, ask, o), low = harm(best); if (!low || !best.rows.length) return best;
  const k = best.rows.findIndex(r => r.warn.length), j = k < 0 ? best.rows.length - 1 : k; for (const a of j ? [j, 0] : [0]) { const P = await lay(trip, day, ask, { ...o, fast: [a, j] }), x = harm(P); if (x < low) { best = P; low = x; } if (!low) break; }
  return best;
}
async function lay(trip, day, ask, { longWalk, fast }) {
  const leg = async (from, to, min, mode = 'depart', quick = false) => {
    if (!from || !to) return null; if (same(from, to)) return { from, to, walk: { m: 0, min: 0 }, R: null, depart: min, arrive: min, mode, min };
    const g = pickLeg(await ask({ from, to, mode, date: day.date, min }), longWalk, min, quick); return g && { ...g, from, to, mode, min };
  };
  const rows = [], live = day.stops.map((s, i) => ({ s, i })).filter(x => !x.s.off), lastDone = live.reduce((k, x, j) => (x.s.done != null ? j : k), -1);
  let at = placeOf(trip, day.start.p), t = day.start.left ?? day.start.min; const start = { p: at, min: t, left: day.start.left != null };
  for (let j = 0; j < live.length; j++) {
    const { s, i } = live[j], to = placeOf(trip, s.p), prev = rows[j - 1], row = { i, s, p: to, leg: null, arrive: null, wait: 0, begin: null, leave: null, warn: [] }; rows.push(row);
    if (j <= lastDone) { row.done = true; row.arrive = row.begin = t; t = row.leave = Math.max(t, s.done ?? t); if (s.done != null) row.leave = t = s.done; at = to || at; continue; } // đã đi qua: tính tiếp từ lúc rời chỗ đó
    const goal = Math.max(s.at != null ? s.at - (s.early || 0) : -1, s.open?.[0] ?? -1); const hurry = !!fast && j >= fast[0] && j <= fast[1]; let L = await leg(at, to, t, 'depart', hurry);
    if (L && goal - L.arrive >= EARLY && !prev?.done && !(j === 0 && start.left)) { // tới quá sớm: ở lại chỗ trước thêm, đi chuyến sau cho vừa giờ
      let M = await leg(at, to, goal, 'arrive'); const shut = prev?.s.open ? Math.max(prev.leave, prev.s.open[1]) : Infinity;
      if (M && M.depart > shut) { M = await leg(at, to, shut); if (M && M.depart > shut) M = await leg(at, to, M.arrive - 1, 'arrive'); if (M && M.depart > shut) M = null; } // chỗ trước đóng cửa rồi thì không ở lại được nữa: đi chuyến cuối trước giờ đóng cửa
      if (M && M.depart > L.depart && M.arrive <= goal) { if (prev) { prev.more = M.depart - t; prev.leave = M.depart; } else start.min = M.depart; L = M; }
    }
    row.leg = L; if (!L) { row.warn.push('noway'); row.arrive = t; } else row.arrive = L.arrive;
    row.begin = Math.max(row.arrive, goal, s.at ?? -1); row.wait = row.begin - row.arrive; row.leave = row.begin + s.stay;
    if (s.open) { const end = s.open[1]; if (row.begin >= end || row.begin > (s.lo ?? end)) row.warn.push('shut'); else if (row.leave > end) { row.warn.push('short'); row.left = end - row.begin; } }
    if (s.at != null && row.arrive > s.at + 5) { row.warn.push('late'); row.lateBy = row.arrive - s.at; }
    t = row.leave; at = to || at;
  }
  const end = day.end && placeOf(trip, day.end.p), back = end ? await leg(at, end, t) : null, legs = [...rows.map(r => r.leg), back].filter(Boolean);
  return { date: day.date, start, rows, end: end ? { p: end, leg: back, arrive: back ? back.arrive : null, ...(day.end.by != null ? { by: day.end.by, tooLate: !!back && back.arrive > day.end.by } : {}) } : null, yen: legs.reduce((a, L) => a + (L.R?.yen || 0), 0), full: legs.reduce((a, L) => a + (L.R ? L.R.full ?? L.R.yen : 0), 0), hole: legs.some(L => L.R?.data.fareMissing), walk: legs.reduce((a, L) => a + (L.R ? L.R.walkM : L.walk.m), 0) };
}
/** Muộn nhất phải rời từng chỗ để mọi chỗ sau vẫn còn đủ giờ và còn tàu về: Map(số thứ tự chỗ → phút). */
export async function latest(plan, ask, { longWalk } = {}) {
  const out = new Map(), rows = plan.rows.filter(r => !r.done), back = plan.end?.leg; let L = back ? (back.R ? back.last : back.walk ? 1740 - back.walk.min : null) : null;
  const by = plan.end?.by; if (back && by != null) { const g = back.R ? pickLeg(await ask({ from: back.from, to: back.to, mode: 'arrive', date: plan.date, min: by }), longWalk, by) : null; let B = back.R ? (g?.arrive <= by ? g.depart : null) : by - back.walk.min; if (back.arrive <= by) B = Math.max(B ?? 0, back.depart); if (B != null) L = L != null ? Math.min(L, B) : B; } // hẹn giờ phải về tới nơi
  for (let j = rows.length - 1; j >= 0; j--) {
    const r = rows[j]; if (L != null) out.set(r.i, L); if (!j && plan.rows[0] === r) break; if (!r.leg) { L = null; continue; }
    const A = Math.min(L != null ? L - r.s.stay : Infinity, r.s.open ? Math.max(r.s.open[1] - r.s.stay, r.s.open[0]) : Infinity, r.s.at ?? Infinity, r.s.lo ?? Infinity); if (!Number.isFinite(A)) { L = r.leg.R ? r.leg.last ?? null : null; continue; } // tới lúc nào cũng được, miễn là còn tàu tới
    if (r.leg.walk) L = A - r.leg.walk.min; else { const g = pickLeg(await ask({ from: r.leg.from, to: r.leg.to, mode: 'arrive', date: plan.date, min: A }), longWalk, A); L = g ? g.depart : null; }
  }
  return out;
}
/** Ngày nên xem: hôm nay nếu có, không thì ngày gần nhất sắp tới, hết rồi thì ngày cuối. */
export const dayNow = (trip, today) => { const k = trip.days.findIndex(d => d.date >= today); return k < 0 ? trip.days.length - 1 : k; };

// ---------- dữ liệu đưa từ ngoài vào (bộ nhớ máy, tệp mở bằng mã) phải sạch mới dùng
const isP = p => p === 'home' || (!!p && typeof p === 'object' && ((typeof p.id === 'string' && typeof p.ja === 'string') || (Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.name === 'string')));
/** 0:00–2:59 gõ vào là khuya của ngày đó, chưa phải sáng sớm: 1:30 = 25:30. */
export const night = v => (v < 180 ? v + 1440 : v);
const min = x => Number.isInteger(x) && x >= 0 && x < 1740, str = (x, n = 900) => (typeof x === 'string' ? x.slice(0, n) : ''), list = L => (Array.isArray(L) ? L : []);
const isDate = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && new Date(d + 'T00:00Z').toISOString?.().slice(0, 10) === d;
const stayOf = s => Math.min(600, Math.max(0, Math.round(+s.stay) || 0)), link = u => (/^https:\/\/[^\s"<>]+$/.test(str(u, 400)) ? str(u, 400) : '');
function facts(s, o) {
  for (const k of ['s', 'dish', 'note', 'alt', 'tel', 'ad', 'hours', 'how']) if (str(s[k])) o[k] = str(s[k]); if (link(s.url)) o.url = link(s.url); if (BOOK.includes(s.book)) o.book = s.book; if (s.add) o.add = 1;
  if (Array.isArray(s.open) && min(s.open[0]) && min(s.open[1]) && s.open[0] < s.open[1]) { o.open = [s.open[0], s.open[1]]; if (min(s.lo) && s.lo > s.open[0] && s.lo < s.open[1]) o.lo = s.lo; } if ([0, 1, 2].includes(s.sure)) o.sure = s.sure; return o;
}
function cleanStop(s) {
  if (!s || typeof s !== 'object') return null; const opts = list(s.opts).filter(x => x && isP(x.p) && x.p !== 'home').slice(0, 8).map(x => facts(x, { p: x.p, ...(stayOf(x) ? { stay: stayOf(x) } : {}) })), pick = Number.isInteger(s.pick) && opts[s.pick] ? s.pick : -1; if (opts.length && (pick < 0 || !isP(s.p))) s = choose({ ...s, opts }, Math.max(0, pick));
  if (!isP(s.p)) return null; const o = { p: s.p, t: str(s.t, 120), stay: stayOf(s), k: KINDS.includes(s.k) ? s.k : 'choi' };
  facts(s, o); if (str(s.ok)) o.ok = str(s.ok); for (const k of ['at', 'done']) if (min(s[k])) o[k] = night(s[k]);
  if (o.at != null && Number.isInteger(s.early) && s.early > 0 && s.early <= 120) o.early = s.early; if (s.off) o.off = 1; if (s.miss && o.done != null) o.miss = 1; const F = list(s.flip).filter(Number.isInteger).slice(0, 20); if (F.length) o.flip = F; if (str(s.must, 24)) o.must = str(s.must, 24); if (opts.length > 1) { o.opts = opts; o.pick = Math.max(0, pick); } const L = list(s.list).filter(x => typeof x === 'string').map(x => x.slice(0, 200)).slice(0, 12); if (L.length) o.list = L; return o;
}
export function cleanTrip(x) {
  try {
    if (!x || typeof x !== 'object') return null; const home = isP(x.home) && x.home !== 'home' ? x.home : null, ok = p => isP(p) && (p !== 'home' || home);
    const days = list(x.days).filter(d => d && isDate(d.date) && d.start && ok(d.start.p) && Array.isArray(d.stops)).slice(0, 31).map(d => ({ date: d.date, name: str(d.name, 80), ...(str(d.hi) ? { hi: str(d.hi, 160) } : {}), ...(str(d.why) ? { why: str(d.why) } : {}), ...(str(d.wx) ? { wx: str(d.wx, 240), ...(link(d.wxu) ? { wxu: link(d.wxu) } : {}) } : {}), start: { p: d.start.p, min: min(d.start.min) ? night(d.start.min) : 600, ...(min(d.start.left) ? { left: night(d.start.left) } : {}) }, stops: d.stops.map(cleanStop).filter(s => s && ok(s.p)).slice(0, 40), end: d.end && ok(d.end.p) ? { p: d.end.p, ...(min(d.end.by) ? { by: night(d.end.by) } : {}) } : null }));
    if (!days.length) return null; const must = list(x.musts).filter(m => m && str(m.k, 24) && str(m.t, 120)).slice(0, 40).map(m => ({ k: str(m.k, 24), t: str(m.t, 120), ...(str(m.why) ? { why: str(m.why) } : {}), ...(m.got ? { got: 1 } : {}) }));
    return { id: str(x.id, 40) || newId(), name: str(x.name, 80), rev: Number.isInteger(x.rev) ? x.rev : 1, ...(str(x.code, 40) ? { code: str(x.code, 40) } : {}), home, days, ...(must.length ? { musts: must } : {}), later: list(x.later).filter(l => l && typeof l.t === 'string').slice(0, 60).map(l => ({ t: str(l.t, 120), why: str(l.why), ...(isP(l.p) && l.p !== 'home' ? { p: l.p } : {}) })), tips: list(x.tips).filter(s => typeof s === 'string').map(s => str(s)).slice(0, 30), src: list(x.src).filter(s => Array.isArray(s) && /^https?:\/\//.test(s[1])).map(s => [str(s[0], 160), str(s[1], 400)]).slice(0, 60) };
  } catch { return null; }
}
export const newId = () => 't' + Math.floor(Math.random() * 1e12).toString(36);

// ---------- lịch khoá bằng mã: data/lich.json chỉ có chữ đã mã hoá, ai có mã mới đọc được
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const digits = s => String(s || '').normalize('NFKC').replace(/\D/g, '');
export async function keyOf(code, salt, iterations, use) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(digits(code)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, k, { name: 'AES-GCM', length: 256 }, false, [use]); }
/** Mở lịch bằng mã. Trả lịch, hoặc null khi mã không đúng. */
export async function unlock(file, code) {
  for (const x of list(file?.plans)) {
    try { const k = await keyOf(code, raw(x.salt), x.it, 'decrypt'), b = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(x.iv) }, k, raw(x.data)); const T = cleanTrip(JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text())); if (T) return { ...T, code: digits(code) }; } catch { /* không phải mã của lịch này */ }
  }
  return null;
}
/** Bản lịch mới về máy: giữ lại các chỗ đã đánh dấu đi rồi, đã bỏ qua hay đã bật lại, quán đã chọn, quán đã đặt, và những chỗ, những ngày người dùng tự thêm.
 *  flip: những bản đã đổi chỗ này giữa đi và để dự phòng, ví dụ [3, 6]; máy đang giữ bản 5 thì chỉ lần đổi ở bản 6 là tính. Người dùng chưa đụng tới thì theo bản mới; có đụng tới mới theo người dùng.
 *  Chỗ nay mới thành chỗ phải đi thì theo bản mới, dù trước đó người dùng đã bỏ qua. */
export function mergeDone(old, fresh) {
  const own = s => s.sure == null && !['s', 'dish', 'note', 'alt', 'tel', 'ad', 'hours', 'how', 'url', 'book', 'list', 'opts', 'add'].some(k => s[k]);
  const days = fresh.days.map(d => {
    const o = old.days.find(x => x.date === d.date); if (!o) return d;
    const stops = d.stops.map(s => {
      const q = o.stops.find(x => x.t === s.t); if (!q) return s; const k = q.pick != null ? (s.opts || []).findIndex(x => x.s === q.s) : -1, z = k >= 0 ? choose(s, k) : { ...s }, turned = (s.flip || []).filter(r => r > (old.rev || 0)).length % 2 === 1, base = !!s.off !== turned;
      if (q.done != null) { z.done = q.done; if (q.miss) z.miss = 1; } if (q.ok) z.ok = q.ok; if (q.done == null && (!!q.off === base || (s.must && !q.must) ? s.off : q.off)) z.off = 1; else delete z.off; delete z.flip; return z;
    });
    o.stops.forEach((s, i) => { if (!own(s) || stops.some(x => x.t === s.t)) return; let at = stops.length; for (let j = i - 1; j >= 0; j--) { const n = stops.findIndex(x => x.t === o.stops[j].t); if (n >= 0) { at = n + 1; break; } } stops.splice(at, 0, { ...s }); });
    return { ...d, start: o.start.left != null ? { ...d.start, left: o.start.left } : d.start, stops };
  });
  for (const o of old.days) if (!days.some(d => d.date === o.date) && o.stops.length && o.stops.every(own)) days.push(o);
  return { ...fresh, days: days.sort((a, b) => (a.date < b.date ? -1 : 1)), ...(fresh.musts ? { musts: fresh.musts.map(m => (old.musts?.some(x => x.k === m.k && x.got) ? { ...m, got: 1 } : m)) } : {}), id: old.id };
}
