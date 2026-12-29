// Lịch đi chơi: xếp giờ cho một ngày. Chỉ có phép tính, không có màn hình; mọi chặng đi do bộ tìm đường của app trả lời.
/* Một lịch: {id, name, rev, home, days: [{date, name, why, start: {p, min, left}, stops: [...], end: {p}}], later: [{t, why, p}], tips: [...], src: [[tên, địa chỉ]]}
   Một chỗ: {p: nơi (hoặc 'home'), t: tên, s: dòng phụ, k: loại, stay: ở bao lâu, at: hẹn lúc, open: [mở, đóng], lo: nhận khách tới lúc, sure: 2 chắc | 1 theo nếp cũ | 0 chưa rõ, note, list, alt, tel, ad, dish, off: đang bỏ qua, done: đã rời lúc}
   Giờ là phút của ngày khai thác (24:30 = 1470). */
export const KINDS = ['an', 'uong', 'mua', 'choi', 'nghi'];
export const placeOf = (trip, x) => (x === 'home' ? trip.home : x);
const same = (a, b) => (a.id || b.id ? a.id === b.id : Math.abs(a.lat - b.lat) < 3e-4 && Math.abs(a.lon - b.lon) < 3e-4);
const EARLY = 10; // tới sớm hơn giờ mở cửa/giờ hẹn từ chừng này phút thì đi chuyến sau, thà ở lại chỗ trước

/** Chọn cách đi trong câu trả lời của bộ tìm đường: đường cân bằng. Đi bộ thẳng tới mà không muộn hơn thì đi bộ, miễn là gần, hoặc đi tàu cũng phải cuốc bộ gần bằng ấy. */
export function pickLeg(p, longWalk = 600, min = p.t) {
  const w = p.walk, foot = w && { walk: w, R: null, depart: p.rev ? p.t - w.min : p.t, arrive: p.rev ? p.t : p.t + w.min };
  if (!p.ok) return p.reason === 'same-place' ? { walk: { m: 0, min: 0 }, R: null, depart: min, arrive: min } : p.reason === 'walk-only' && foot ? foot : null;
  const R = p.routes[p.pick.balanced.route]; if (foot && w.m <= Math.max(longWalk || 600, 600, R.walkM * 1.5) && (p.rev ? foot.depart >= R.depart : foot.arrive <= R.arrive)) return w.m >= 600 ? { ...foot, rail: Math.round(R.walkM) } : foot;
  const last = p.lastAny && !p.lastAny.long ? p.lastAny.leave : R.last?.leave; return { walk: null, R, depart: R.depart, arrive: R.arrive, last: last ?? null };
}

/** ask({from, to, mode, date, min}) → câu trả lời của bộ tìm đường. */
export async function schedule(trip, day, ask, { longWalk } = {}) {
  const leg = async (from, to, min, mode = 'depart') => {
    if (!from || !to) return null; if (same(from, to)) return { from, to, walk: { m: 0, min: 0 }, R: null, depart: min, arrive: min, mode, min };
    const g = pickLeg(await ask({ from, to, mode, date: day.date, min }), longWalk, min); return g && { ...g, from, to, mode, min };
  };
  const rows = [], live = day.stops.map((s, i) => ({ s, i })).filter(x => !x.s.off), lastDone = live.reduce((k, x, j) => (x.s.done != null ? j : k), -1);
  let at = placeOf(trip, day.start.p), t = day.start.left ?? day.start.min; const start = { p: at, min: t, left: day.start.left != null };
  for (let j = 0; j < live.length; j++) {
    const { s, i } = live[j], to = placeOf(trip, s.p), prev = rows[j - 1], row = { i, s, p: to, leg: null, arrive: null, wait: 0, begin: null, leave: null, warn: [] }; rows.push(row);
    if (j <= lastDone) { row.done = true; row.arrive = row.begin = t; t = row.leave = Math.max(t, s.done ?? t); if (s.done != null) row.leave = t = s.done; at = to || at; continue; } // đã đi qua: tính tiếp từ lúc rời chỗ đó
    const goal = Math.max(s.at ?? -1, s.open?.[0] ?? -1); let L = await leg(at, to, t);
    if (L && goal - L.arrive >= EARLY && !prev?.done && !(j === 0 && start.left)) { // tới quá sớm: ở lại chỗ trước thêm, đi chuyến sau cho vừa giờ
      let M = await leg(at, to, goal, 'arrive'); const shut = prev?.s.open ? Math.max(prev.leave, prev.s.open[1]) : Infinity;
      if (M && M.depart > shut) M = await leg(at, to, shut); // chỗ trước đóng cửa rồi thì không ở lại được nữa
      if (M && M.depart > L.depart && M.arrive <= goal) { if (prev) { prev.more = M.depart - t; prev.leave = M.depart; } else start.min = M.depart; L = M; }
    }
    row.leg = L; if (!L) { row.warn.push('noway'); row.arrive = t; } else row.arrive = L.arrive;
    row.begin = Math.max(row.arrive, goal); row.wait = row.begin - row.arrive; row.leave = row.begin + s.stay;
    if (s.open) { const end = s.open[1]; if (row.begin >= end || row.begin > (s.lo ?? end)) row.warn.push('shut'); else if (row.leave > end) { row.warn.push('short'); row.left = end - row.begin; } }
    if (s.at != null && row.arrive > s.at + 5) { row.warn.push('late'); row.lateBy = row.arrive - s.at; }
    t = row.leave; at = to || at;
  }
  const end = day.end && placeOf(trip, day.end.p), back = end ? await leg(at, end, t) : null, legs = [...rows.map(r => r.leg), back].filter(Boolean);
  return { date: day.date, start, rows, end: end ? { p: end, leg: back, arrive: back ? back.arrive : null } : null, yen: legs.reduce((a, L) => a + (L.R?.yen || 0), 0), full: legs.reduce((a, L) => a + (L.R ? L.R.full ?? L.R.yen : 0), 0), hole: legs.some(L => L.R?.data.fareMissing), walk: legs.reduce((a, L) => a + (L.R ? L.R.walkM : L.walk.m), 0) };
}
/** Muộn nhất phải rời từng chỗ để mọi chỗ sau vẫn còn đủ giờ và còn tàu về: Map(số thứ tự chỗ → phút). */
export async function latest(plan, ask, { longWalk } = {}) {
  const out = new Map(), rows = plan.rows.filter(r => !r.done), back = plan.end?.leg; let L = back ? (back.R ? back.last : back.walk ? 1740 - back.walk.min : null) : null;
  for (let j = rows.length - 1; j >= 0; j--) {
    const r = rows[j]; if (L != null) out.set(r.i, L); if (!j && plan.rows[0] === r) break; if (!r.leg) { L = null; continue; }
    const A = Math.min(L != null ? L - r.s.stay : Infinity, r.s.open ? Math.max(r.s.open[1] - r.s.stay, r.s.open[0]) : Infinity, r.s.at ?? Infinity, r.s.lo ?? Infinity); if (!Number.isFinite(A)) { L = null; continue; }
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
function cleanStop(s) {
  if (!s || typeof s !== 'object' || !isP(s.p)) return null; const o = { p: s.p, t: str(s.t, 120), stay: Math.min(600, Math.max(0, Math.round(+s.stay) || 0)), k: KINDS.includes(s.k) ? s.k : 'choi' };
  for (const k of ['s', 'note', 'alt', 'tel', 'ad', 'hours', 'dish']) if (str(s[k])) o[k] = str(s[k]); for (const k of ['at', 'done']) if (min(s[k])) o[k] = night(s[k]);
  if (Array.isArray(s.open) && min(s.open[0]) && min(s.open[1]) && s.open[0] < s.open[1]) { o.open = [s.open[0], s.open[1]]; if (min(s.lo) && s.lo > s.open[0] && s.lo < s.open[1]) o.lo = s.lo; } if ([0, 1, 2].includes(s.sure)) o.sure = s.sure; if (s.off) o.off = 1; const L = list(s.list).filter(x => typeof x === 'string').map(x => x.slice(0, 200)).slice(0, 12); if (L.length) o.list = L; return o;
}
export function cleanTrip(x) {
  try {
    if (!x || typeof x !== 'object') return null; const home = isP(x.home) && x.home !== 'home' ? x.home : null, ok = p => isP(p) && (p !== 'home' || home);
    const days = list(x.days).filter(d => d && isDate(d.date) && d.start && ok(d.start.p) && Array.isArray(d.stops)).slice(0, 31).map(d => ({ date: d.date, name: str(d.name, 80), ...(str(d.why) ? { why: str(d.why) } : {}), start: { p: d.start.p, min: min(d.start.min) ? night(d.start.min) : 600, ...(min(d.start.left) ? { left: night(d.start.left) } : {}) }, stops: d.stops.map(cleanStop).filter(s => s && ok(s.p)).slice(0, 40), end: d.end && ok(d.end.p) ? { p: d.end.p } : null }));
    if (!days.length) return null;
    return { id: str(x.id, 40) || newId(), name: str(x.name, 80), rev: Number.isInteger(x.rev) ? x.rev : 1, ...(str(x.code, 40) ? { code: str(x.code, 40) } : {}), home, days, later: list(x.later).filter(l => l && typeof l.t === 'string').slice(0, 60).map(l => ({ t: str(l.t, 120), why: str(l.why), ...(isP(l.p) && l.p !== 'home' ? { p: l.p } : {}) })), tips: list(x.tips).filter(s => typeof s === 'string').map(s => str(s)).slice(0, 30), src: list(x.src).filter(s => Array.isArray(s) && /^https?:\/\//.test(s[1])).map(s => [str(s[0], 160), str(s[1], 400)]).slice(0, 60) };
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
/** Bản lịch mới về máy: giữ lại các chỗ đã đánh dấu đi rồi, đã bỏ qua hay đã thêm vào. */
export function mergeDone(old, fresh) {
  for (const d of fresh.days) { const o = old.days.find(x => x.date === d.date); if (!o) continue; if (o.start.left != null) d.start.left = o.start.left; for (const s of d.stops) { const q = o.stops.find(x => x.t === s.t); if (!q) continue; if (q.done != null) s.done = q.done; if (q.off) s.off = 1; else delete s.off; } }
  return { ...fresh, id: old.id };
}
