// So bộ tìm đường với máy kiểm tra độc lập trên nhiều câu hỏi ngẫu nhiên.
// node tests/measure-routes.mjs [số câu] [hạt giống] [giây tối đa]
import { load } from './load.mjs';
import { Checker, rng } from './csa.mjs';
const N = +process.argv[2] || 300, seed = +process.argv[3] || 1, stop = Date.now() + (+process.argv[4] || 45) * 1000;
const e = await load(), { net, tt, planner } = e, ck = new Checker(net, tt, planner.isPaid), R = rng(seed);
const live = [], big = []; { const w = new Float64Array(net.nSta); for (let p = 0; p < tt.P; p++) for (let i = 0; i < tt.len[p]; i++) w[net.sta[tt.nodes[tt.pOff[p] + i] >> 1]] += tt.tOff[p + 1] - tt.tOff[p]; w.forEach((x, s) => { if (x > 0) live.push(s); if (x > 2500) big.push(s); }); }
// "nhanh nhất" chịu trễ hơn tối đa 3 phút khi bớt được đi bộ (ít nhất 150 m cho mỗi phút), tối đa 4 phút khi khỏi phải đi quá rồi quay lại và trả thêm từ 50 yên; r.quick ghi lại đường sớm hơn đã bỏ qua, nên cộng vào rồi mới so.
// r.wide: thẻ lấy đường có đoạn đi bộ dài vì cả chuyến cũng chẳng đi bộ hơn bao nhiêu mà sớm hơn hẳn: phải không muộn hơn đường thường, và phải có thật
const qk = r => { const q = r.quick; if (!q) return 0; out.seat = (out.seat || 0) + 1; return (q.turn ? q.dt >= -4 && q.dy >= 50 : q.dt >= -3 && q.dw >= -150 * q.dt) ? q.dt : 1e4; };
const DAYS = [['2026-12-23', 1], ['2026-12-26', 2], ['2026-12-27', 4]], out = { n: 0, fast: 0, none: 0, late: 0, lateN: 0, any: 0, anyN: 0, dl: 0, dlN: 0, cheapProven: 0, cheapN: 0, bad: [], ms: [] };
while (out.n < N && Date.now() < stop) {
  const pick = () => { const L = R() < .5 ? big : live; return L[Math.floor(R() * L.length)]; }, from = { sta: pick() }, to = { sta: pick() }; if (from.sta === to.sta) continue;
  const [date, bit] = DAYS[Math.floor(R() * 3)], t = 290 + Math.floor(R() * 1130), rev = R() < .3, q = { from, to, date, t, rev }, a = performance.now(), r = planner.plan(q); out.ms.push(performance.now() - a); out.n++;
  const name = `${net.meta.ja[from.sta]}→${net.meta.ja[to.sta]} ${date} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}${rev ? ' đến trước' : ''}`, all = planner.context(q, true), C = !r.ok || r.onlyLong ? all : planner.context(q), via = X => x => ck.earliest(bit, X.A, X.E, X.foot, x, 1620), E0 = via(C); // app bỏ các đoạn đi bộ dài khi còn đường khác, nhưng "giờ muộn nhất" và "hết tàu" thì tính cả chúng
  if (!rev) { const b = E0(t); if (!r.ok) { if (b > 1e5) { out.fast++; out.none++; } else out.bad.push(`${name}: báo hết tàu nhưng đến được ${b}`); continue; } const F = r.fastest.j.arrive; if (r.wide.includes('fastest') ? (out.wide = (out.wide || 0) + 1, F <= b && via(all)(t) <= F) : F + qk(r) === b) out.fast++; else out.bad.push(`${name}: ${r.fastest.j.arrive} ≠ ${b}`); }
  else { out.lateN++; if (!r.ok) { const b = E0(180); if (b > t) { out.late++; out.none++; } else out.bad.push(`${name}: báo hết tàu nhưng đi 3:00 đến ${b}`); continue; } const d = r.fastest.j.depart - qk(r); if (E0(d + 1) > t && (r.wide.includes('fastest') ? (out.wide = (out.wide || 0) + 1, via(all)(d) <= t) : E0(d) <= t)) out.late++; else out.bad.push(`${name}: rời ${d}, máy kiểm tra ${E0(d)}/${E0(d + 1)}`); }
  if (r.lastAny) { out.anyN++; const d = r.lastAny.leave, E1 = via(all); if (E1(d) <= 1620 && E1(d + 1) > 1e5) out.any++; else out.bad.push(`${name}: lần cuối ${d} ${E1(d)} ${E1(d + 1)}`); }
  const J = r.cheapest.j; out.cheapN++; if (J.yen + (r.floor?.dy || 0) <= r.stats.lb + .5) out.cheapProven++;
}
out.ms.sort((a, b) => a - b); const q = p => +out.ms[Math.floor((out.ms.length - 1) * p)].toFixed(0); console.log(JSON.stringify({ ...out, bad: out.bad.slice(0, 12), nBad: out.bad.length, ms: { p50: q(.5), p90: q(.9), p99: q(.99), max: q(1) } }));
