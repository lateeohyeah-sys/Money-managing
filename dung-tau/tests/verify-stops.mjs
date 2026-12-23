// Kiểm tra độc lập: ga dừng của từng loại tàu theo giờ tàu của app so với bảng 停車駅 trên ja.wikipedia (pipeline/facts/wiki_lines.json).
// Đơn vị đếm: (tuyến, loại tàu, ga). "dừng ở bảng nhưng app luôn chạy thẳng" và "bảng nói chạy thẳng nhưng app có dừng" đều là lệch.
// Chạy: node tests/verify-stops.mjs [--json] [--all]
import fs from 'node:fs';
import { load } from './load.mjs';
const { net, tt } = await load(), W = JSON.parse(fs.readFileSync(new URL('../pipeline/facts/wiki_lines.json', import.meta.url)));
const day = [1, 4].map(b => tt.day(b, true)), seen = new Map(); // tuyến|loại → {ga: [dừng, lướt]}
for (const d of day) for (let p = 0; p < tt.P; p++) for (let q = d.tStart[p]; q < d.tStart[p + 1]; q++) {
  const id = d.ids[q], n = tt.len[p], o = tt.pOff[p];
  for (let i = 0; i < n; i++) {
    const s = tt.nodes[o + i] >> 1, L = tt.legAt(id, Math.min(i, n - 2)), T = net.types[L.type].ja, k = net.line[s] + '|' + T; const m = seen.get(k) || seen.set(k, new Map()).get(k); const c = m.get(s) || m.set(s, [0, 0]).get(s); c[0]++;
    if (i) { const a = tt.nodes[o + i - 1] >> 1; if (net.line[a] === net.line[s] && !net.lines[net.line[s]].loop) for (let z = Math.min(a, s) + 1; z < Math.max(a, s); z++) { const e = m.get(z) || m.set(z, [0, 0]).get(z); e[1]++; } }
  }
}
const norm = s => s.replace(/[\s（）()・]/g, '').replace('各駅停車', '普通').replace('各停', '普通').replace('空港', 'エアポート'), SKIP = /線路|駅員|交換|備考|形態|構造|番線|ホーム/;
let cells = 0, good = 0, partial = 0, types = 0; const bad = [], unk = [];
for (const [line, v] of Object.entries(W)) {
  const li = net.lineIx.get(line); if (li === undefined || !v.stops) continue;
  for (const [ty, m] of Object.entries(v.stops)) {
    if (SKIP.test(ty)) continue; const key = [...seen.keys()].find(k => k.startsWith(li + '|') && norm(k.split('|')[1]) === norm(ty)); if (!key) { unk.push(line + ' ' + ty); continue; } types++;
    const S = seen.get(key);
    for (const [id, mark] of Object.entries(m)) {
      const s = net.stopIx.get(id), c = S.get(s); if (!c || c[0] + c[1] < 2) continue; // loại tàu này không chạy qua ga đó trong giờ tàu
      const stop = /^[●○◎◉■]/.test(mark), pass = /^[｜|∥↑↓レ－―–-]/.test(mark); if (!stop && !pass) continue; cells++;
      const share = c[0] / (c[0] + c[1]);
      if (stop ? share > .9 : share < .1) good++; else if (share >= .1 && share <= .9) partial++; else bad.push(`${line} ${ty} ${net.meta.ja[net.sta[s]]}: bảng "${mark}", app dừng ${c[0]} / lướt ${c[1]}`);
    }
  }
}
const r = { types, cells, agree: good, partial, disagree: bad.length, agreePct: Math.floor(1e4 * good / cells) / 100, unmatched: unk.length, badLines: [...new Set(bad.map(x => net.lines[net.lineIx.get(x.split(' ')[0])].ja))] };
if (process.argv.includes('--json')) console.log(JSON.stringify(r)); else { console.log(r); console.log(bad.slice(0, process.argv.includes('--all') ? 999 : 60).join('\n')); console.log('loại tàu không ghép được:', unk.length, unk.slice(0, 40).join(' | ')); }
