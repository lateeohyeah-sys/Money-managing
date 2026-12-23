// Đối chiếu giá tính được với bảng giá từng cặp ga do các hãng công bố qua ODPT.
// Dữ liệu đối chiếu KHÔNG nằm trong repo (giấy phép không cho phát lại): đặt đường dẫn qua SRC_FARECHART.
import fs from 'node:fs';
import { Fares } from '../js/engine/fares.js';
const SRC = process.env.SRC_FARECHART || '/home/user/smartfoloo/farechart';
const F = JSON.parse(fs.readFileSync(new URL('../pipeline/facts/fares.json', import.meta.url)));
const fares = new Fares(F);
const strip = s => s.replace('odpt.Station:', '');
const stat = {};
for (const f of ['RailwayFares.ODPT.json', 'RailwayFares.Challenge2026.json']) {
  for (const r of JSON.parse(fs.readFileSync(`${SRC}/data/${f}`))) {
    const a = strip(r['odpt:fromStation']), b = strip(r['odpt:toStation']), op = r['odpt:operator'].replace('odpt.Operator:', '');
    const s = stat[op] ||= { n: 0, ic: 0, tk: 0, skip: 0, bad: new Map(), iss: new Map(), un: new Set() };
    const A = F.stops[a], B = F.stops[b];
    s.iss.set(r['dct:issued'], (s.iss.get(r['dct:issued']) || 0) + 1);
    if (!A || !B || A[0] !== B[0]) { s.skip++; if (!A) s.un.add(a); if (!B) s.un.add(b); continue; }
    const [ic, tk] = fares.nets[A[0]].fare(A[1], B[1]);
    s.n++; const okI = ic === r['odpt:icCardFare'], okT = tk === r['odpt:ticketFare'];
    s.ic += okI; s.tk += okT;
    if (!okI) { const N = fares.nets[A[0]], k = `${N.nodes[A[1]]}–${N.nodes[B[1]]} tính ${ic}/${tk} thật ${r['odpt:icCardFare']}/${r['odpt:ticketFare']} km ${N.km(A[1], B[1])}`; s.bad.set(k, 1); }
  }
}
for (const [op, s] of Object.entries(stat)) {
  console.log(`${op.padEnd(18)} cặp ${s.n}  IC đúng ${(100 * s.ic / s.n).toFixed(2)}%  giấy đúng ${(100 * s.tk / s.n).toFixed(2)}%  bỏ ${s.skip}  ban hành ${[...s.iss.keys()]} ${s.un.size ? 'lạ: ' + [...s.un].slice(0, 5) : ''}`);
  for (const k of [...s.bad.keys()].slice(0, +process.argv[2] || 6)) console.log('    ', k);
}
