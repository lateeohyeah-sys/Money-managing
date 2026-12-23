// Đối chiếu bảng giá app đang dùng (data/fares.bin.gz) với bảng giá từng cặp ga do các hãng công bố qua ODPT.
// Dữ liệu đối chiếu KHÔNG nằm trong repo (giấy phép không cho phát lại): đặt đường dẫn qua SRC_FARECHART.
// Chạy: node tests/verify-fares.mjs [số ví dụ sai in ra] [--json]
import fs from 'node:fs';
import { load } from './load.mjs';
const SRC = process.env.SRC_FARECHART || new URL('../pipeline/.work/farechart', import.meta.url).pathname;
const { net, fares } = await load(), strip = s => s.replace('odpt.Station:', ''), stat = {}, show = +process.argv.find(x => /^\d+$/.test(x)) || 4;
for (const f of ['RailwayFares.ODPT.json', 'RailwayFares.Challenge2026.json']) {
  for (const r of JSON.parse(fs.readFileSync(`${SRC}/data/${f}`))) {
    const a = strip(r['odpt:fromStation']), b = strip(r['odpt:toStation']), op = r['odpt:operator'].replace('odpt.Operator:', '');
    const s = stat[op] ||= { n: 0, ic: 0, tk: 0, skip: 0, bad: [], iss: new Set() }; s.iss.add(r['dct:issued']);
    const A = net.stopIx.get(a), B = net.stopIx.get(b);
    if (A === undefined || B === undefined || fares.netOf[A] < 0 || fares.netOf[A] !== fares.netOf[B]) { s.skip++; continue; }
    const n = fares.netOf[A], ic = fares.fare(n, fares.nodeOf[A], fares.nodeOf[B], 0), tk = fares.fare(n, fares.nodeOf[A], fares.nodeOf[B], 1);
    s.n++; const ok = ic === r['odpt:icCardFare']; s.ic += ok; s.tk += tk === r['odpt:ticketFare'];
    if (!ok && s.bad.length < 5000) s.bad.push(`${a} → ${b}: app ${ic}/${tk}, công bố ${r['odpt:icCardFare']}/${r['odpt:ticketFare']}`);
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(Object.fromEntries(Object.entries(stat).map(([k, s]) => [k, { pairs: s.n, ic: s.ic, ticket: s.tk, skipped: s.skip, issued: [...s.iss] }]))));
else for (const [op, s] of Object.entries(stat)) {
  console.log(`${op.padEnd(18)} cặp ${String(s.n).padStart(6)}  IC đúng ${(100 * s.ic / s.n).toFixed(2)}%  vé giấy đúng ${(100 * s.tk / s.n).toFixed(2)}%  bỏ qua ${s.skip}  ban hành ${[...s.iss]}`);
  for (const k of s.bad.slice(0, show)) console.log('     ', k);
}
