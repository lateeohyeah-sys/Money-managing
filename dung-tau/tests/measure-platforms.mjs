// Bao nhiêu lượt tàu rời ga (ngày thường) có số sân, và số đó chắc tới đâu.
// node tests/measure-platforms.mjs [--json]
import { load } from './load.mjs';
const { net, tt, trains } = await load(), day = tt.day(1, true), o = { departures: 0, known: 0, agree: 0, one: 0, conflict: 0, n1: 0, n2: 0, n3: 0 }, by = new Map();
for (let p = 0; p < tt.P; p++) for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) for (let i = 0; i + 1 < tt.len[p]; i++) {
  const s = tt.nodes[tt.pOff[p] + i] >> 1; if (net.sta[s] === net.sta[tt.nodes[tt.pOff[p] + i + 1] >> 1]) continue; // cùng một ga, chỉ đổi tên tuyến: tàu chưa rời ga
  const op = net.ops[net.lines[net.line[s]].op].ja, b = by.get(op) || by.set(op, [0, 0]).get(op), f = trains.platform(day.ids[q], i); o.departures++; b[0]++;
  if (!f) continue; o.known++; b[1]++; o[['conflict', 'one', 'agree'][f.status]]++; const n = f.nums.length; o[n === 1 ? 'n1' : n === 2 ? 'n2' : 'n3']++;
}
const pc = x => +(100 * x / o.departures).toFixed(1), r = { departures: o.departures, known: pc(o.known), agree: pc(o.agree), one: pc(o.one), conflict: pc(o.conflict), single: pc(o.n1), two: pc(o.n2), more: pc(o.n3), byOp: Object.fromEntries([...by].map(([k, [n, y]]) => [k, +(100 * y / n).toFixed(1)]).sort((a, b) => a[1] - b[1])) };
console.log(process.argv.includes('--json') ? JSON.stringify(r) : r);
