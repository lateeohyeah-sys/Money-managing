// Kiểm tra tĩnh + service worker chạy trong môi trường giả lập:
// - mọi tệp của app đều được lưu để chạy ngoại tuyến, phiên bản khớp nhau;
// - chỉ gọi ra ngoài đúng ba nơi đã công bố, không có lệnh gửi dữ liệu người dùng đi;
// - bản dịch Việt / Nhật / Anh đủ khoá, đủ chỗ điền;
// - Đúng Tàu, Ví Yên, Sổ Tập, Cổ Hoặc Tử và Karuta (chung địa chỉ web) không giẫm lên nhau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { APP_VERSION } from '../js/version.js';
import { POI_CACHE } from '../js/offline.js';
import { KEYS, CAT_KEYS } from '../js/i18n.js';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..'), ROOT = join(APP, '..');
const read = p => readFileSync(join(APP, p), 'utf8');
const walk = dir => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const swSource = read('sw.js'), JS = walk(join(APP, 'js'));
const ASSETS = JSON.parse(swSource.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
const HOSTS = ['https://msearch.gsi.go.jp', 'https://tiles.openfreemap.org', 'https://routing.openstreetmap.de'];

test('mọi tệp của app đều nằm trong danh sách lưu ngoại tuyến', () => {
  const files = [...JS, ...walk(join(APP, 'css')), ...walk(join(APP, 'vendor')), ...walk(join(APP, 'icons')), ...readdirSync(join(APP, 'data')).map(f => join(APP, 'data', f)).filter(p => statSync(p).isFile())].filter(p => !/\.txt$/.test(p)).map(p => `./${relative(APP, p)}`);
  for (const f of files) assert.ok(ASSETS.includes(f), `thiếu trong sw.js: ${f}`);
  for (const a of ASSETS) assert.ok(existsSync(join(APP, a === './' ? 'index.html' : a)), `sw.js liệt kê tệp không tồn tại: ${a}`);
  assert.equal(new Set(ASSETS).size, ASSETS.length);
  for (const icon of JSON.parse(read('manifest.json')).icons) assert.ok(ASSETS.includes(`./${icon.src}`), `biểu tượng chưa lưu: ${icon.src}`);
  assert.ok(!ASSETS.some(a => a.includes('/poi/')), 'dữ liệu địa điểm nằm ngăn riêng, có bản mới không phải tải lại');
  const kb = ASSETS.reduce((n, a) => n + statSync(join(APP, a === './' ? 'index.html' : a)).size, 0) / 1024; assert.ok(kb < 9000, `lần cài đầu nặng ${kb.toFixed(0)} KB`);
});

test('dữ liệu địa điểm: đủ mọi mảnh mà danh mục nhắc tới', () => {
  const m = JSON.parse(read('data/places.json')), have = new Set(walk(join(APP, 'data/poi')).map(p => relative(join(APP, 'data/poi'), p)));
  for (let i = 0; i < m.shards; i++) assert.ok(have.has(`s/${i.toString(16).padStart(3, '0')}.bin.gz`), `thiếu mảnh tên ${i}`); for (const c of m.cells) assert.ok(have.has(`n/${c}.bin.gz`), `thiếu ô ${c}`);
  assert.equal(have.size, m.shards + m.cells.length);
});

test('phiên bản khớp nhau; tên ngăn nhớ địa điểm khớp với js/offline.js', () => {
  assert.equal(swSource.match(/const CACHE = '([^']+)'/)[1], `dung-tau-v${APP_VERSION}`); assert.equal(swSource.match(/const POI = '([^']+)'/)[1], POI_CACHE);
});

test('docs/ACCURACY.md và data/quality.json đúng là số của lần đo gần nhất', async () => {
  const { accuracy } = await import('./write-accuracy.mjs'), F = JSON.parse(readFileSync(join(APP, 'docs/quality-full.json'), 'utf8')), q = JSON.parse(readFileSync(join(APP, 'data/quality.json'), 'utf8'));
  assert.equal(readFileSync(join(APP, 'docs/ACCURACY.md'), 'utf8'), accuracy(F), 'chạy: node tests/write-accuracy.mjs'); assert.equal(q.measured, F.measured); assert.equal(q.stops.n, F.stops.cells);
});

test('tài liệu: mọi đường dẫn nội bộ đều có tệp', () => {
  for (const f of ['README.md', ...readdirSync(join(APP, 'docs')).filter(x => x.endsWith('.md')).map(x => 'docs/' + x)]) for (const m of readFileSync(join(APP, f), 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(existsSync(join(APP, f, '..', m[1])), `${f} → ${m[1]}`);
});

test('trang chính: đánh dấu app, CSP chặt, chỉ ba nơi ngoài được phép', () => {
  const html = read('index.html'), csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(html, /<html lang="vi" data-app="dung-tau">/);
  for (const rule of ["default-src 'self'", "script-src 'self'", "worker-src 'self'", "font-src 'self'", "object-src 'none'", "form-action 'none'", "frame-src 'none'", "base-uri 'none'"]) assert.ok(csp.includes(rule), rule);
  assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe|blob|data:|\*|https/);
  assert.deepEqual(csp.match(/connect-src ([^;]*)/)[1].split(' ').sort(), ["'self'", ...HOSTS].sort());
  assert.deepEqual([...new Set(csp.match(/https:\/\/[^\s;"]+/g))].sort(), [...HOSTS].sort());
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'không có script viết thẳng trong trang'); assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, 'không tải gì từ bên ngoài');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(existsSync(join(APP, ref)), `index.html trỏ tới tệp không có: ${ref}`);
  assert.match(html, /name="referrer" content="no-referrer"/);
});

test('không gửi dữ liệu người dùng đi đâu; mọi lời gọi ra ngoài đều tắt được', () => {
  const LINKS = ['https://github.com/lateeohyeah-sys/Money-managing/tree/main/dung-tau/docs', 'https://github.com/nagix/mini-tokyo-3d', 'https://github.com/smartfoloo/farechart', 'https://docs.overturemaps.org/attribution/', 'https://www.openstreetmap.org/copyright', 'https://openfreemap.org', 'https://www.google.com/maps/dir/', 'https://www.google.com/maps/search/' /* chỉ là đường dẫn, khách bấm mới mở */, 'http://www.w3.org/2000/svg'];
  for (const p of JS) {
    const src = readFileSync(p, 'utf8'), name = relative(APP, p);
    assert.doesNotMatch(src, /XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|watchPosition|getUserMedia|\beval\(|new Function|document\.cookie/, name);
    if (!['js/worker.js', 'js/offline.js', 'js/ui/map.js', 'js/ui/about.js', 'js/ui/trip.js'].includes(name)) assert.doesNotMatch(src, /\bfetch\s*\(/, name);
    if (name !== 'js/geo.js') assert.doesNotMatch(src, /geolocation\./, name);
    for (const [u] of src.matchAll(/https?:\/\/[a-zA-Z0-9./_-]+/g)) assert.ok(LINKS.includes(u) || HOSTS.some(h => u.startsWith(h)), `${name}: ${u}`);
    assert.doesNotMatch(src, /method:\s*['"](POST|PUT)/, name);
  }
  const css = read('css/app.css'); assert.doesNotMatch(css, /url\(\s*['"]?(https?:)?\/\/|@import/);
});

test('không dùng hộp thoại của trình duyệt', () => { for (const p of JS) assert.equal(readFileSync(p, 'utf8').match(/window\.confirm|(?<![\w.])(alert|confirm|prompt)\s*\(/)?.[0], undefined, relative(APP, p)); });

test('không có khoá API hay mật khẩu trong kho mã', () => {
  const skip = /\.(gz|png|svg)$|vendor|__pycache__|platforms_|stations_wiki|wiki_lines|fares\.json|landmark_gsi/;
  for (const p of walk(APP).filter(p => !skip.test(p))) assert.doesNotMatch(readFileSync(p, 'utf8'), /acl:consumerKey=[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9_-]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY/, relative(APP, p));
});

// ---------- Bản dịch ----------

test('bản dịch: đủ ba thứ tiếng, chỗ điền giống nhau, khoá nào cũng có thật và có dùng', () => {
  const src = JS.filter(p => !p.endsWith('i18n.js')).map(p => readFileSync(p, 'utf8')).join('\n') + read('js/i18n.js').split('\nconst IX')[1], slots = s => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
  for (const [k, v] of Object.entries(KEYS)) {
    assert.equal(v.length, 3, k); assert.ok(v[0] && v[2], `${k} thiếu chữ`); if (!/^ar[A-Z]$/.test(k)) assert.ok(v[1], `${k} thiếu tiếng Nhật`); // arX: chú nghĩa khu sân, tiếng Nhật không cần
    const a = slots(v[0]); if (v[1] && !/^(plat|arr)Side$/.test(k)) assert.equal(slots(v[1]), a, `${k} (ja)`); assert.equal(slots(v[0].includes('{s}') ? v[2] : v[2].replaceAll('{s}', '')), a, `${k} (en)`); // tiếng Anh: {s} thừa là đuôi số nhiều
    assert.doesNotMatch(v[0] + v[2], /—| – /, `${k}: bỏ gạch ngang dài`);
  }
  for (const [, k] of src.matchAll(/(?<![\w.$])t\('(\w+)'/g)) assert.ok(KEYS[k], `t('${k}') không có trong bảng chữ`);
  const words = new Set(src.match(/(?<=['"`])\w+(?=['"`])/g)); for (const k of Object.keys(KEYS)) assert.ok(words.has(k) || src.includes(`'${k}'`), `chữ '${k}' không còn ai dùng`);
  for (const [k, v] of Object.entries(CAT_KEYS)) assert.ok(v.length === 3 && v.every(Boolean), `loại địa điểm ${k}`);
});

// ---------- Service worker trong môi trường giả lập ----------

const ORIGIN = 'https://example.github.io', BASE = `${ORIGIN}/Money-managing/`, HERE = `${BASE}dung-tau/`;
class FakeCache {
  constructor(env) { this.map = new Map(); this.env = env; }
  key(req) { return new URL(typeof req === 'string' ? req : req.url, this.env.base); }
  async match(req, opts = {}) { const u = this.key(req); if (opts.ignoreSearch) u.search = ''; return this.map.get(u.href); }
  async put(req, res) { this.map.set(this.key(req).href, res); }
  async addAll(reqs) { for (const r of reqs) { const res = await this.env.fetch(r); if (!res.ok) throw new Error(`addAll: ${r.url} ${res.status}`); this.map.set(r.url, res); } }
}
function loadSW(file, scriptURL) {
  const listeners = {}, stores = new Map(), env = {
    base: scriptURL, online: true,
    async fetch(req) {
      const url = new URL(typeof req === 'string' ? req : req.url); if (!env.online) throw new TypeError('offline'); if (!url.href.startsWith(BASE)) return { ok: false, status: 404, type: 'cors', body: '' };
      let rel = decodeURIComponent(url.pathname.slice('/Money-managing/'.length)); if (rel === '' || rel.endsWith('/')) rel += 'index.html'; const p = join(ROOT, rel);
      if (!existsSync(p)) return { ok: false, status: 404, type: 'basic', body: '' }; const body = readFileSync(p, 'utf8'); return { ok: true, status: 200, type: 'basic', url: url.href, body, clone: () => ({ body }) };
    },
  };
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new FakeCache(env)); return stores.get(name); },
    keys: async () => [...stores.keys()], delete: async name => stores.delete(name),
    async match(req, opts) { for (const c of stores.values()) { const hit = await c.match(req, opts); if (hit) return hit; } return undefined; },
  };
  const self = { location: new URL(scriptURL), addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting: () => { self.skipped = true; }, clients: { claim: async () => {} } };
  class Request { constructor(u, init = {}) { this.url = new URL(u, scriptURL).href; this.method = init.method || 'GET'; this.mode = init.mode || 'cors'; this.cache = init.cache; } }
  vm.runInContext(readFileSync(file, 'utf8'), vm.createContext({ self, caches, fetch: env.fetch, URL, Request, Promise, console }), { filename: file });
  return {
    env, stores, caches, self,
    run: async (type, event = {}) => { let waited = null; listeners[type]({ ...event, waitUntil: p => { waited = p; } }); await waited; },
    request: async (url, init = {}) => { let responded = null; const later = []; listeners.fetch({ request: new Request(url, init), respondWith: p => { responded = p; }, waitUntil: p => later.push(p) }); const response = responded ? await responded : null; await Promise.all(later); return { handled: !!responded, response }; },
  };
}
const mine = () => loadSW(join(APP, 'sw.js'), `${HERE}sw.js`), CACHE = `dung-tau-v${APP_VERSION}`;
const others = { 'Ví Yên': ['sw.js'], 'Sổ Tập': ['tap-luyen/sw.js'], 'Cổ Hoặc Tử': ['co-hoac-tu/sw.js'], Karuta: ['karuta/sw.js'] };

test('cài đặt đủ tệp rồi chạy được khi mất mạng, địa điểm đã xem cũng còn', async () => {
  const sw = mine(); await sw.run('install'); assert.equal(sw.stores.get(CACHE).map.size, ASSETS.length);
  const shard = `${HERE}data/poi/s/000.bin.gz`; await sw.request(shard); sw.env.online = false;
  for (const url of ['', '?from=homescreen#kq?q=x', 'index.html']) assert.match((await sw.request(HERE + url, { mode: 'navigate' })).response.body, /data-app="dung-tau"/, url);
  assert.match((await sw.request(`${HERE}js/engine/planner.js?v=1`)).response.body, /export class Planner/); assert.ok((await sw.request(`${HERE}data/timetable.bin.gz`)).response.body); assert.ok((await sw.request(shard)).response.body);
  assert.deepEqual([...sw.stores.get(POI_CACHE).map.keys()], [shard], 'địa điểm vào ngăn riêng');
});

test('tệp lỗi không bị lưu lại; tải sẵn địa điểm thì service worker không cất trùng', async () => {
  const sw = mine(); await sw.request(`${HERE}data/poi/s/khong-co.bin.gz`); assert.equal(sw.stores.get(POI_CACHE)?.map.size || 0, 0);
  assert.equal((await sw.request(`${HERE}data/poi/s/001.bin.gz?tai`, { cache: 'reload' })).handled, false); assert.match(read('js/offline.js'), /\?tai`/);
  assert.equal((await sw.request(`${HERE}data/poi/s/001.bin.gz`, { cache: 'reload' })).handled, true, 'trang tải lại kiểu bỏ qua bộ nhớ đệm: vẫn phải đọc mảnh đã lưu');
});

test('lên bản mới: xoá bản cũ của mình, giữ địa điểm đã lưu, không đụng tới app khác', async () => {
  const sw = mine(), keep = [POI_CACHE, 'vi-yen-v1.2.2', 'so-tap-v2.0.2', 'co-hoac-tu-v1.3.0', 'karuta-v1.0.0', 'karuta-media-v1']; for (const k of ['dung-tau-v0.9.0', 'dung-tau-poi-v0', ...keep]) await sw.caches.open(k);
  await sw.run('install'); await sw.run('activate'); assert.deepEqual((await sw.caches.keys()).sort(), [...keep, CACHE].sort()); await sw.run('message', { data: 'skipWaiting' }); assert.equal(sw.self.skipped, true);
});

test('Đúng Tàu chỉ trả lời trong thư mục của mình, không chạm vào yêu cầu ra ngoài', async () => {
  const sw = mine(); await sw.run('install');
  for (const url of [BASE, `${BASE}dung-tau`, `${BASE}dung-taux/`, `${BASE}karuta/`, `${BASE}tap-luyen/`, `${BASE}js/app.js`, ...HOSTS.map(h => h + '/x')]) assert.equal((await sw.request(url, { mode: 'navigate' })).handled, false, url);
  assert.equal((await sw.request(`${HERE}x`, { method: 'POST' })).handled, false);
});

for (const [name, [file]] of Object.entries(others)) {
  test(`${name} nhường thư mục dung-tau và không xoá bộ nhớ đệm của Đúng Tàu`, async () => {
    const sw = loadSW(join(ROOT, file), BASE + file); await sw.run('install');
    for (const url of [HERE, `${BASE}dung-tau`, `${HERE}index.html`, `${HERE}?a=1`]) assert.equal((await sw.request(url, { mode: 'navigate' })).handled, false, url);
    for (const url of ['js/app.js', 'data/network.bin.gz', 'data/poi/s/000.bin.gz']) assert.equal((await sw.request(HERE + url)).handled, false, url);
    for (const k of [CACHE, POI_CACHE]) await sw.caches.open(k); await sw.run('activate'); const keys = await sw.caches.keys(); for (const k of [CACHE, POI_CACHE]) assert.ok(keys.includes(k), k);
  });
}
