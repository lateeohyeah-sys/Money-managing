// Trạng thái chung giữa các màn hình: ô tìm kiếm đang điền, kết quả gần nhất, vùng vé tháng.
import { call } from './rpc.js';
import { S, planOpts, slim } from './store.js';
import { tokyoNow, serviceTime } from './engine/calendar.js';

export const app = { form: { from: null, to: null, mode: 'now', date: null, min: null }, info: null, pass: [], plan: null, planQ: '', planAt: 0, loc: null };

// các ga nằm trong vé tháng (theo cài đặt)
export async function refreshPass() {
  const z = []; for (const s of S.pass.segs) { const r = await call('zone', s.a, s.b).catch(() => null); if (r) for (const x of r) if (!z.includes(x)) z.push(x); }
  app.pass = z; return z;
}
// câu hỏi ⇄ địa chỉ trang, để tải lại hay chia sẻ vẫn ra đúng kết quả
export const enc = q => encodeURIComponent(JSON.stringify({ f: slim(q.from), t: slim(q.to), m: q.mode, ...(q.mode !== 'now' ? { d: q.date, n: q.min } : {}) }));
export function dec(s) {
  try { const x = JSON.parse(s), ok = p => p && (typeof p.id === 'string' || (Number.isFinite(p.lat) && Number.isFinite(p.lon))); if (!ok(x.f) || !ok(x.t)) return null; const m = ['now', 'depart', 'arrive', 'first', 'last'].includes(x.m) ? x.m : 'now'; return { from: x.f, to: x.t, mode: m, date: /^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : null, min: Number.isFinite(x.n) ? x.n : null }; } catch { return null; }
}
export function when(q) { // giờ Tokyo hiện tại nếu "đi ngay"; tàu đầu/cuối chỉ cần ngày khai thác
  const n = tokyoNow(); if (q.mode === 'now') return { mode: 'depart', date: n.date, min: n.min };
  const d = q.date || serviceTime(n.date, n.min).date; return { mode: q.mode, date: d, min: q.min ?? n.min };
}
export async function getPlan(q, fresh) {
  const e = enc(q), o = planOpts(app.pass), key = e + JSON.stringify(o); if (!fresh && app.plan && app.planQ === key) return app.plan;
  const p = await call('plan', { from: slim(q.from), to: slim(q.to), ...when(q), opts: o }); app.plan = p; app.planQ = key; app.planAt = Date.now(); p.q = q; return p;
}
