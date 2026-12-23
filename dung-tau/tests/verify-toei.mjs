// Đối chiếu giờ tàu trong app với bảng giờ tại ga do Cục Giao thông Tokyo (都営) công bố qua API mở của ODPT (CC BY 4.0).
// Tải trước: curl "https://api-public.odpt.org/api/v4/odpt:StationTimetable?odpt:operator=odpt.Operator:Toei" -o st_Toei.json
// Chạy: node tests/verify-toei.mjs <đường dẫn st_Toei.json> [--json]
import fs from 'node:fs';
import { load } from './load.mjs';
const { net, tt } = await load(), D = JSON.parse(fs.readFileSync(process.argv[2]));
const bits = { Weekday: 1, Saturday: 2, Holiday: 4, SaturdayHoliday: 6 }, stat = {}, mm = s => { const [h, m] = s.split(':').map(Number); return (h < 3 ? h + 24 : h) * 60 + m; };
const stripT = s => s.replace(/^odpt\.(Station|Railway|TrainType|RailDirection|Calendar):/, '');
const cache = new Map();
function ours(stop, bit) { // mọi lượt rời ga (cả hai hướng) → "giờ|ga cuối"
  const k = stop * 8 + bit; if (cache.has(k)) return cache.get(k); const day = tt.day(bit, true), out = [];
  for (const v of [stop * 2, stop * 2 + 1]) for (let x = tt.nOff[v]; x < tt.nOff[v + 1]; x++) { const p = tt.nPat[x], i = tt.nPos[x], n = tt.len[p]; if (i >= n - 1) continue; for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) { const id = day.ids[q], L = tt.legAt(id, i); out.push({ t: day.dep[day.base[p] + (q - day.tStart[p]) * n + i], d: L.dest.map(z => net.terms[z].stop), v }); } }
  cache.set(k, out); return out;
}
for (const r of D) {
  const line = stripT(r['odpt:railway']), cal = r['odpt:calendar'].replace('odpt.Calendar:', ''), bit = bits[cal]; const s = stat[line] ||= { issued: new Set(), n: 0, time: 0, one: 0, dest: 0, ex: [], cal: new Set() }; s.issued.add(r['dct:issued']); s.cal.add(cal);
  if (!bit) continue; const id = stripT(r['odpt:station']), stop = net.stopIx.get(id); if (stop === undefined) { s.ex.push('không có ga ' + id); continue; }
  const O = ours(stop, bit & -bit);
  for (const o of r['odpt:stationTimetableObject']) {
    const t = mm(o['odpt:departureTime']), d = (o['odpt:destinationStation'] || []).map(stripT); s.n++;
    const hit = O.filter(x => x.t === t); if (!hit.length) { if (O.some(x => Math.abs(x.t - t) <= 1)) s.one++; else if (s.ex.length < 4) s.ex.push(`${id} ${cal} ${o['odpt:departureTime']} → ${d}`); continue; }
    s.time++; const ds = d.map(x => net.stopIx.get(x)).filter(x => x !== undefined).map(x => net.sta[x]); if (!d.length || hit.some(x => x.d.some(y => y >= 0 && ds.includes(net.sta[y])))) s.dest++; else if (s.ex.length < 4) s.ex.push(`${id} ${cal} ${o['odpt:departureTime']} ga cuối ${d} ≠ ${hit.map(x => x.d.map(y => y >= 0 ? net.stopId(y) : '?'))}`);
  }
}
const out = {}; for (const [l, s] of Object.entries(stat)) { out[l] = { issued: [...s.issued].sort().pop(), n: s.n, exact: +(100 * s.time / s.n).toFixed(2), within1: +(100 * (s.time + s.one) / s.n).toFixed(2), dest: +(100 * s.dest / s.n).toFixed(2) }; if (!process.argv.includes('--json')) console.log(l, JSON.stringify(out[l]), [...s.cal].join('/'), '\n    ', s.ex.join('\n     ')); }
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
