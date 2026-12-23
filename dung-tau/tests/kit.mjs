// Đồ dùng chung của các tệp kiểm thử: nạp đúng dữ liệu, đúng bộ máy mà điện thoại chạy, và cách hỏi ngắn gọn.
import assert from 'node:assert/strict';
import { loadCore } from './load.mjs';
import { rng } from './csa.mjs';

export const core = await loadCore(), { net, tt, trains, planner } = core;
export const WED = '2026-12-23', SAT = '2026-12-26', SUN = '2026-12-27', Y = 'TokyoMetro.Yurakucho.';
export const PASS = { stops: core.zone(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi') };
export const at = (h, m = 0) => h * 60 + m, hm = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
export const id = ja => { const s = net.meta.ja.findIndex((x, i) => x === ja && core.live(i)); assert.ok(s >= 0, 'không có ga ' + ja); return core.stopId(s); };
/** Hỏi đường: tên ga chữ Nhật, mã ga×tuyến (có dấu chấm) hoặc toạ độ. */
export const go = (a, b, o = {}) => core.plan({ from: typeof a === 'string' ? { id: a.includes('.') ? a : id(a) } : a, to: typeof b === 'string' ? { id: b.includes('.') ? b : id(b) } : b, mode: o.mode || 'depart', date: o.date || WED, min: o.min ?? at(10), opts: o.opts || {} });
export const cat = (r, c) => r.routes[r.pick[c].route], rides = R => R.segs.filter(s => s.kind === 'ride');
export const live = [], big = []; { const w = new Float64Array(net.nSta); for (let p = 0; p < tt.P; p++) for (let i = 0; i < tt.len[p]; i++) w[net.sta[tt.nodes[tt.pOff[p] + i] >> 1]] += tt.tOff[p + 1] - tt.tOff[p]; w.forEach((x, s) => { if (x > 0) live.push(s); if (x > 2500) big.push(s); }); }
/** n câu hỏi ngẫu nhiên lặp lại được. */
export function* questions(n, seed) { const R = rng(seed), D = [WED, SAT, SUN]; while (n > 0) { const pick = () => { const L = R() < .5 ? big : live; return L[Math.floor(R() * L.length)]; }, a = pick(), b = pick(); if (a === b) continue; n--; yield { a, b, date: D[Math.floor(R() * 3)], t: 300 + Math.floor(R() * 1100), rev: R() < .3 }; } }
