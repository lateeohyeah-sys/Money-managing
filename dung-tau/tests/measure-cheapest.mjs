// Vét cạn: có đường nào rẻ hơn "Rẻ nhất", hay điểm tốt hơn "Cân bằng" không?
// node tests/measure-cheapest.mjs [số câu] [hạt giống] [giây tối đa] [có vé tháng 0/1] [cheapest|balanced] [đến trước 0/1]
import { load } from './load.mjs';
import { Checker, rng } from './csa.mjs';
import { Cheaper } from './cheaper.mjs';
import { FLIP } from '../js/engine/timetable.js';
const N = +process.argv[2] || 40, seed = +process.argv[3] || 1, stop = Date.now() + (+process.argv[4] || 45) * 1000, withPass = process.argv[5] === '1', what = process.argv[6] || 'cheapest', rev = process.argv[7] === '1';
const e = await load(), { net, tt, planner } = e, ck = new Checker(net, tt, planner.isPaid), ch = new Cheaper({ net, tt, fares: e.fares, planner }, ck), R = rng(seed);
const live = [], big = []; { const w = new Float64Array(net.nSta); for (let p = 0; p < tt.P; p++) for (let i = 0; i < tt.len[p]; i++) w[net.sta[tt.nodes[tt.pOff[p] + i] >> 1]] += tt.tOff[p + 1] - tt.tOff[p]; w.forEach((x, s) => { if (x > 0) live.push(s); if (x > 2500) big.push(s); }); }
const Y = 'TokyoMetro.Yurakucho.', pass = withPass ? { stops: ['ChikatetsuNarimasu', 'ChikatetsuAkatsuka', 'Heiwadai', 'Hikawadai', 'KotakeMukaihara', 'Senkawa', 'Kanamecho', 'Ikebukuro', 'HigashiIkebukuro', 'Gokokuji', 'Edogawabashi', 'Iidabashi'].map(x => Y + x) } : null;
const out = { what, rev, n: 0, ok: 0, timeout: 0, skip: 0, ms: 0, bad: [] }, near = withPass ? ['ChikatetsuNarimasu', 'Iidabashi', 'Ikebukuro'].map(x => net.sta[net.stopIx.get(Y + x)]) : null, nd = (p, i) => tt.nodes[tt.pOff[p] + i];
while (out.n < N && Date.now() < stop) {
  const pick = () => { const L = R() < .75 ? big : live; return L[Math.floor(R() * L.length)]; }, from = { sta: near && R() < .7 ? near[Math.floor(R() * 3)] : pick() }, to = { sta: pick() }; if (from.sta === to.sta) continue;
  const [date, bit] = [['2026-12-23', 1], ['2026-12-26', 2], ['2026-12-27', 4]][Math.floor(R() * 3)], t = (rev ? 480 : 330) + Math.floor(R() * 900), q = { from, to, date, t, rev, opts: { pass } }, r = planner.plan(q); if (!r.ok) continue;
  const J = r[what].j, t0 = rev ? FLIP - t : t, at = j => rev ? FLIP - j.depart : j.arrive, g = at(r.fastest.j), slack = Math.max(45, Math.min(150, Math.round((g - t0) * .75 + 30))); if (J.fare.missing.length || g - t0 > 200) { out.skip++; continue; }
  const ctx = planner.context(q), o = ctx.o, mode = { rev, t }, low = what === 'cheapest' && r.floor || { dt: 0, dy: 0 } /* đường rẻ hơn vài yên mà app biết nhưng không chọn vì không đáng: so theo đúng giá đó */, max = what === 'cheapest' ? J.yen + low.dy : J.score, tMax = what === 'cheapest' ? Math.max(g + slack, at(J) + low.dt) : Math.min(g + slack, t0 + Math.floor((J.score - r.cheapest.j.yen) / o.vot));
  const check = rides => { if (rides.length > 7) return null; // app xét tối đa 7 chuyến tàu
    if (what === 'cheapest') { const p = planner.price(rides, o); return p.missing.length ? null : { v: p.yen }; } const j = planner.assemble(ctx, rides.map(x => [nd(x.p, x.i), nd(x.p, x.j)]), mode); return j && !j.fare.missing.length ? { v: planner.score(j, mode, o), j } : null; };
  const x = ch.find(bit, ctx, t0, tMax, max, { rev, check, maxMs: 25000, sc: what === 'cheapest' ? null : { vot: o.vot, per: o.perTransfer, walk: o.walkYen, g } }); out.n++; out.ms += x.ms || 0;
  const name = `${net.meta.ja[from.sta]}→${net.meta.ja[to.sta]} ${date} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, line = k => tt.desc[tt.pk.desc[k.id]].map(l => net.lines[l.line].ja).join('=') + ` ${net.nodeName(nd(k.p, k.i))}→${net.nodeName(nd(k.p, k.j))}`;
  if (x.best) out.bad.push(`${name}: app ${max} [${J.rides.map(line).join(' › ')}] | có ${x.best.v} [${x.best.rides.map(line).join(' › ')}]${r.stats.cut ? ' (đã cắt)' : ''}`); else if (x.timeout) out.timeout++; else out.ok++;
}
out.nBad = out.bad.length; out.bad = out.bad.slice(0, 8); console.log(JSON.stringify(out, null, 1));
