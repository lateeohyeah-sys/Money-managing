// Trạng thái chung giữa các màn hình: ô tìm kiếm đang điền, kết quả gần nhất, vùng vé tháng.
import { born, call } from './rpc.js';
import { S, planOpts, slim } from './store.js';
import { addDays, tokyoNow, serviceTime } from './engine/calendar.js';

export const app = { form: { from: null, to: null, mode: 'now', date: null, min: null }, info: null, pass: [], plan: null, planQ: '', planAt: 0, loc: null, onPick: null, near: null, patch: null }; // onPick, near: màn hình lịch đang nhờ ô tìm chọn giúp một nơi; patch: điểm đi/đến vừa đổi ngay trên trang kết quả

// các ga nằm trong vé tháng (theo cài đặt)
export async function refreshPass() {
  const z = []; for (const s of S.pass.segs) { const r = await call('zone', s.a, s.b).catch(() => null); if (r) for (const x of r) if (!z.includes(x)) z.push(x); }
  app.pass = z; return z;
}
// câu hỏi ⇄ địa chỉ trang, để tải lại hay chia sẻ vẫn ra đúng kết quả
export const enc = q => encodeURIComponent(JSON.stringify({ f: slim(q.from), t: slim(q.to), m: q.mode, ...(q.mode !== 'now' ? { d: q.date, n: q.min } : {}) }));
export function dec(s) {
  try { const x = JSON.parse(s), ok = p => p && (typeof p.id === 'string' || (Number.isFinite(p.lat) && Number.isFinite(p.lon))); if (!ok(x.f) || !ok(x.t)) return null; const m = ['now', 'depart', 'arrive', 'first', 'last'].includes(x.m) ? x.m : 'now'; const d = /^20\d\d-\d\d-\d\d$/.test(x.d) && addDays(x.d, 0) === x.d ? x.d : null, n = Number.isInteger(x.n) && x.n >= 0 && x.n < 1620 ? x.n : null, bad = (m === 'depart' || m === 'arrive') && (!d || n === null); return { from: x.f, to: x.t, mode: bad ? 'now' : m, date: bad ? null : d, min: bad ? null : n }; } catch { return null; }
}
export function when(q) { // giờ Tokyo hiện tại nếu "đi ngay"; tàu đầu/cuối chỉ cần ngày khai thác
  const n = tokyoNow(); if (q.mode === 'now') return { mode: 'depart', date: n.date, min: n.min };
  const d = q.date || serviceTime(n.date, n.min).date; return { mode: q.mode, date: d, min: q.min ?? n.min };
}
/* at: "đi ngay" nhưng tính từ mốc này ("2026-12-23_500") — màn chi tiết, bản đồ, chế độ ở ga giữ đúng chuyến khách đã chọn, kể cả khi trang bị tải lại.
   Không có at thì "đi ngay" quá một phút là phải tính lại: để quên app tới hôm sau vẫn không được đưa ra tàu của hôm qua. */
export async function getPlan(q, { fresh, at, straight } = {}) {
  const now = q.mode === 'now', z = now && /^(\d{4}-\d\d-\d\d)_(\d{1,4})$/.exec(at || ''), o = { ...planOpts(app.pass), ...(straight ? { straight } : {}) }, key = `${born()} ${enc(q)} ${JSON.stringify(o)}`;
  if (!fresh && app.plan && app.planQ === key && (!now || (z ? app.plan.at === at : Date.now() - app.planAt < 60000))) return app.plan;
  const w = z ? { mode: 'depart', date: z[1], min: +z[2] } : when(q), p = await call('plan', { from: slim(q.from), to: slim(q.to), ...w, opts: o });
  if (now) p.at = `${w.date}_${w.min}`; app.plan = p; app.planQ = key; app.planAt = Date.now(); p.q = q; return p;
}
/** Chuyến đi đã xong hẳn: quá giờ tới nơi `more` phút. Đang đi giữa đường thì cho rộng tay (tàu có thể trễ). */
export const over = (p, R, more = 30, end = R.arrive) => { const n = tokyoNow(); return (Date.parse(n.date) - Date.parse(p.date)) / 60000 + n.min > end + more; };
