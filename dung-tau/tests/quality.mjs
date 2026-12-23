// Chạy mọi phép đo, ghi số thật vào data/quality.json (màn hình "Dữ liệu & độ đúng"), docs/quality-full.json và docs/ACCURACY.md.
// node tests/quality.mjs [phần…]   phần: fares times stops platforms places routes cheapest balanced (bỏ trống = tất cả)
// Cần cho fares: SRC_FARECHART; cho times: SRC_TOEI (st_Toei.json tải từ API mở của ODPT). Thiếu thì giữ số đo lần trước.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { accuracy } from './write-accuracy.mjs';
const here = f => new URL(f, import.meta.url), OUT = here('../data/quality.json'), FULL = here('../docs/quality-full.json'), old = f => { try { return JSON.parse(fs.readFileSync(f)); } catch { return {}; } };
const run = (f, ...a) => new Promise((ok, no) => { const p = spawn(process.execPath, [here(f).pathname, ...a.map(String)]), o = []; let e = ''; p.stdout.on('data', x => o.push(x)); p.stderr.on('data', x => { e += x; }); p.on('close', c => { const s = Buffer.concat(o).toString(); if (c) no(new Error(`${f}: ${e.slice(-400)}`)); else ok(JSON.parse(s)); }); });
const want = process.argv.slice(2).filter(x => !x.startsWith('-')), on = k => !want.length || want.includes(k), full = old(FULL), Q = [];
const add = (k, f) => { if (on(k)) Q.push([k, f]); }, SEC = 50, sum = L => L.reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok, timeout: a.timeout + (r.timeout || 0), bad: [...a.bad, ...r.bad] }), { n: 0, ok: 0, timeout: 0, bad: [] });
add('fares', () => run('verify-fares.mjs', '--json')); add('stops', () => run('verify-stops.mjs', '--json')); add('platforms', () => run('measure-platforms.mjs', '--json'));
if (process.env.SRC_TOEI) add('times', () => run('verify-toei.mjs', process.env.SRC_TOEI, '--json'));
for (const s of [1, 2, 3]) add('places', () => run('measure-places.mjs', s, '--json'));
for (const s of [11, 12, 13]) add('routes', () => run('measure-routes.mjs', 400, s, SEC));
for (const [s, pass, rev] of [[21, 0, 0], [22, 1, 0], [23, 0, 1], [24, 1, 1]]) for (const k of ['cheapest', 'balanced']) add(k, () => run('measure-cheapest.mjs', 60, s, SEC, pass, k, rev));
const got = {}, work = async () => { for (let j; (j = Q.shift());) { const t = Date.now(); try { (got[j[0]] ||= []).push(await j[1]()); console.error(j[0], 'xong', ((Date.now() - t) / 1000).toFixed(0) + ' s'); } catch (e) { console.error('LỖI', j[0], e.message); process.exitCode = 1; } } };
await Promise.all([work(), work(), work()]); // 3 việc một lúc, chừa 1 nhân
Object.assign(full, { measured: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10) }, Object.fromEntries(Object.entries(got).map(([k, L]) => [k, L.length === 1 ? L[0] : L])));
full.changes = old(here('../pipeline/facts/change_check.json')); // do pipeline/change_times.py --check chấm lúc dựng gói mạng lưới
fs.writeFileSync(FULL, JSON.stringify(full, null, 1) + '\n');
const F = full, q = { measured: F.measured }, arr = x => (Array.isArray(x) ? x : [x]);
if (F.fares) { const use = Object.entries(F.fares).filter(([k, r]) => r.pairs && k !== 'MIR' && !r.cross); const n = use.reduce((a, [, r]) => a + r.pairs, 0), ok = use.reduce((a, [, r]) => a + r.ic, 0); q.fares = { pct: Math.floor(1e4 * ok / n) / 100, pairs: n, nets: use.length }; }
if (F.times) { const L = Object.values(F.times), n = L.reduce((a, r) => a + r.n, 0); q.times = { pct: Math.floor(L.reduce((a, r) => a + r.exact * r.n, 0) / n * 10) / 10, n }; }
if (F.stops) q.stops = { pct: F.stops.agreePct, n: F.stops.cells }; if (F.platforms) q.platforms = { known: F.platforms.known, single: F.platforms.single };
if (F.routes) { const L = arr(F.routes); q.routes = { ok: L.reduce((a, r) => a + r.fast + r.late, 0), n: L.reduce((a, r) => a + r.n, 0) }; q.last = { ok: L.reduce((a, r) => a + r.any, 0), n: L.reduce((a, r) => a + r.anyN, 0) }; q.ms = { p50: Math.round(L.reduce((a, r) => a + r.ms.p50, 0) / L.length), p99: Math.max(...L.map(r => r.ms.p99)) }; }
for (const k of ['cheapest', 'balanced']) if (F[k]) { const s = sum(arr(F[k])); q[k] = { ok: s.ok, n: s.n - s.timeout }; }
if (F.places) { const L = arr(F.places); q.places = { ok: L.reduce((a, r) => a + r.top3, 0), n: L.reduce((a, r) => a + r.n, 0) }; }
fs.writeFileSync(OUT, JSON.stringify(q) + '\n'); fs.writeFileSync(here('../docs/ACCURACY.md'), accuracy(full)); console.log(q);
