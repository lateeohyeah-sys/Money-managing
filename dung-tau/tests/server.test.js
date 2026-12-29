// Máy chủ API: mở thật trên 127.0.0.1, hỏi thật, đối chiếu từng câu trả lời với server/openapi.json (thừa hay thiếu trường đều báo lỗi).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { createServer, config } from '../server/server.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), DOC = JSON.parse(read('server/openapi.json')), open = [];
async function start(env = {}, opt) { const s = await createServer(config({ RATE_LIMIT_PER_MIN: '0', ...env }), opt); await new Promise(r => s.listen(0, '127.0.0.1', r)); open.push(s); return `http://127.0.0.1:${s.address().port}`; }
after(() => { for (const s of open) { s.closeAllConnections(); s.close(); } });
const base = await start(), get = async (p, o) => { const r = await fetch(`${base}/api/v1${p}`, o), t = await r.text(); return { status: r.status, h: r.headers, j: t ? JSON.parse(t) : null }; };

/** Bộ kiểm JSON Schema nhỏ, đủ cho các từ khoá dùng trong openapi.json. */
function check(s, v, at = '$') {
  if (s.$ref) return check(s.$ref.split('/').slice(1).reduce((o, k) => o[k], DOC), v, at); const kind = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v, e = [];
  for (const k of Object.keys(s)) assert.ok(['type', 'description', 'examples', 'default', 'format', 'pattern', 'enum', 'const', 'not', 'oneOf', 'anyOf', 'items', 'properties', 'required', 'additionalProperties', 'minimum', 'maximum', 'maxLength'].includes(k), `bộ kiểm chưa biết từ khoá ${k}`);
  if (s.oneOf || s.anyOf) { const L = (s.oneOf || s.anyOf).map(x => check(x, v, at)), n = L.filter(x => !x.length).length, near = L.filter(x => x.length).sort((p, q) => /cần \w+, nhận|phải là/.test(p[0]) - /cần \w+, nhận|phải là/.test(q[0]) || p.length - q.length)[0]; if (s.oneOf ? n !== 1 : !n) e.push(...(n ? [`${at}: khớp ${n} dạng`] : near)); }
  if (s.type) { const T = [].concat(s.type); if (!T.includes(kind) && !(T.includes('integer') && kind === 'number' && Number.isInteger(v))) return [`${at}: cần ${T}, nhận ${kind} ${JSON.stringify(v)?.slice(0, 60)}`]; }
  if ('const' in s && v !== s.const) e.push(`${at}: phải là ${s.const}`); if (s.enum && !s.enum.includes(v)) e.push(`${at}: ${v} không có trong danh sách`); if (s.not && !check(s.not, v, at).length) e.push(`${at}: không được là ${v}`); if (s.pattern && !new RegExp(s.pattern).test(v)) e.push(`${at}: ${v} sai mẫu`);
  if (s.format === 'date' && !/^\d{4}-\d\d-\d\d$/.test(v)) e.push(`${at}: ${v} không phải ngày`); if (s.format === 'date-time' && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00$/.test(v)) e.push(`${at}: ${v} không phải ngày giờ`);
  if (kind === 'array' && s.items) v.forEach((x, i) => e.push(...check(s.items, x, `${at}[${i}]`)));
  if (kind === 'object' && s.properties) { for (const k of s.required || []) if (!(k in v)) e.push(`${at}: thiếu ${k}`); for (const [k, x] of Object.entries(v)) if (s.properties[k]) e.push(...check(s.properties[k], x, `${at}.${k}`)); else if (s.additionalProperties === false) e.push(`${at}: ${k} chưa có trong tài liệu`); }
  return e;
}
const fits = (path, j, status = 200, method = 'get') => { const e = check(DOC.paths[path][method].responses[status].content['application/json'].schema, j); assert.deepEqual(e.slice(0, 5), [], path); };
const N = 'TokyoMetro.Yurakucho.ChikatetsuNarimasu', I = 'TokyoMetro.Yurakucho.Iidabashi', PASS = `${N}~${I}`;

test('mọi địa chỉ trong openapi.json đều trả lời đúng dạng đã ghi', async () => {
  const ask = { '/health': '/health', '/info': '/info', '/lines': '/lines', '/openapi.json': '/openapi.json', '/search': '/search?q=iidabashi', '/stations/near': '/stations/near?lat=35.70&lon=139.75', '/stations/{id}': `/stations/${I}`, '/stations/{id}/departures': `/stations/${I}/departures?date=2026-12-23&time=09:00`, '/plan': `/plan?from=${N}&to=${I}&when=depart&date=2026-12-23&time=09:00` };
  assert.deepEqual(Object.keys(ask).sort(), Object.keys(DOC.paths).sort()); for (const [p, u] of Object.entries(ask)) { const r = await get(u); assert.equal(r.status, 200, p); assert.match(r.h.get('content-type'), /^application\/json/); assert.equal(r.h.get('x-content-type-options'), 'nosniff'); fits(p, r.j); }
});

test('nhiều kiểu câu hỏi tìm đường khác nhau đều đúng dạng đã ghi', async () => {
  const Q = [`from=${N}&to=35.6595,139.7005&when=depart&date=2026-12-23&time=09:00&preferYurakucho=1&pass=${PASS}`, `from=${I}&to=${N}&when=last&date=2026-12-23`, `from=${N}&to=JR-East.Yokosuka.Kamakura&when=first&date=2026-12-26`, `from=JR-East.Tokaido.Odawara&to=JR-East.Joetsu.Minakami&when=arrive&date=2026-12-27&time=18:00&paidTrains=1&fare=ticket`, `from=JR-East.Yamanote.Shinjuku&to=Odakyu.Enoshima.Fujisawa&when=depart&date=2026-12-31&time=20:00`, `from=${N}&to=Moka.Moka.Motegi&when=depart&date=2026-12-24&time=08:00`, `from=${N}&to=${N}&when=depart&date=2026-12-24&time=08:00`, `from=35.777,139.6318&to=35.7780,139.6325`];
  const R = await Promise.all(Q.map(q => get('/plan?' + q))); R.forEach((r, i) => { assert.equal(r.status, 200, Q[i] + JSON.stringify(r.j).slice(0, 200)); fits('/plan', r.j); }); assert.ok(R.filter(r => r.j.ok).length >= 6); assert.equal(R[6].j.reason, 'same-place');
  const p = R[0].j, f = p.routes[p.pick.fastest.route], ride = f.segs.find(s => s.kind === 'ride'); assert.ok(ride.board.valid.some(g => g.own)); assert.equal(f.departAt.slice(0, 10), '2026-12-23'); assert.ok(f.last.leaveAt > f.departAt); assert.equal(R[5].j.routes[0].data.fareMissing, true, 'tuyến không có bảng giá: nói rõ là thiếu');
});

test('vé tháng, POST và GET cho cùng kết quả', async () => {
  const a = await get(`/plan?from=${N}&to=${I}&when=depart&date=2026-12-23&time=09:00&pass=${PASS}`), b = await get('/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ from: { id: N }, to: I, when: 'depart', date: '2026-12-23', time: '09:00', pass: [PASS] }) }), c = await get(`/plan?from=${N}&to=${I}&when=depart&date=2026-12-23&time=09:00`);
  assert.deepEqual(a.j, b.j); fits('/plan', b.j, 200, 'post'); assert.equal(a.j.routes[a.j.pick.cheapest.route].yen, 0); assert.equal(c.j.routes[c.j.pick.cheapest.route].yen, 252);
  const night = await get(`/plan?from=${I}&to=${N}&when=depart&date=2026-12-23&time=24:10`), same = await get(`/plan?from=${I}&to=${N}&when=depart&date=2026-12-24&time=0:10`); assert.deepEqual(night.j.routes, same.j.routes, '24:10 đêm 23 là 0:10 ngày 24'); assert.equal(night.j.routes[0]?.departAt.slice(0, 10), '2026-12-24');
});

test('sameStationOnly: chỉ đổi tàu trong cùng một ga; không bật thì vẫn như trước', async () => {
  const q = `/plan?from=${N}&to=JR-East.SobuRapid.NaritaAirportTerminal1&when=depart&date=2026-12-30&time=12:30`, out = r => r.j.routes.flatMap(R => R.segs).filter(s => s.how === 'out').length, [a, b] = await Promise.all([get(q), get(q + '&sameStationOnly=1')]);
  fits('/plan', b.j); assert.ok(out(a) > 0, 'bình thường có đường ra khỏi ga ở 船橋'); assert.equal(out(b), 0); assert.equal(b.j.onlyOut, false); assert.ok(b.j.routes.length);
  const [c, d] = await Promise.all([`from=${N}&to=JR-East.Utsunomiya.Omiya`, 'from=MIR.TsukubaExpress.Yashio&to=TokyoMetro.Ginza.Asakusa'].map(x => get(`/plan?${x}&when=depart&date=2027-01-07&time=10:00&sameStationOnly=1`))); fits('/plan', c.j); fits('/plan', d.j);
  assert.ok(c.j.skip.gain >= 10 && !Object.values(c.j.pick).some(p => p.route === c.j.skip.route) && c.j.routes[c.j.skip.route].long[0].out, 'nhắc đường ra khỏi ga mà sớm hơn'); assert.ok(d.j.routes[0].egress.lone.m > 250, '浅草 của つくばエクスプレス nằm riêng');
});
test('hỏi sai thì báo rõ sai ở đâu, không đoán', async () => {
  const bad = { '/plan': 400, [`/plan?from=${N}`]: 400, [`/plan?from=${N}&to=khong.co`]: 404, [`/plan?from=${N}&to=${I}&when=depart`]: 400, [`/plan?from=${N}&to=${I}&when=mai`]: 400, [`/plan?from=${N}&to=${I}&when=depart&date=2026-02-30&time=09:00`]: 400, [`/plan?from=${N}&to=${I}&when=depart&date=2026-13-45&time=09:00`]: 400, [`/plan?from=${N}&to=${I}&when=depart&time=9h`]: 400, [`/plan?from=${N}&to=${I}&time=09:00`]: 400, [`/plan?from=${N}&to=21.03,105.85`]: 400, [`/plan?from=${N}&to=${I}&pass=${N}`]: 400, [`/plan?from=${N}&to=${I}&pass=${N}~JR-East.Yamanote.Tokyo`]: 400, [`/plan?from=${N}&to=${I}&prefY=1`]: 400, [`/plan?from=${N}&from=${I}&to=${I}`]: 400, [`/plan?from=${N}&to=${I}&walkSpeedKmh=90`]: 400, '/search': 400, '/search?q=a&lat=35': 400, '/stations/near': 400, '/stations/khong.co': 404, '/stations/%E0%A4%A': 400, '/khong-co': 404 };
  for (const [u, st] of Object.entries(bad)) { const r = await get(u); assert.equal(r.status, st, u + ' ' + JSON.stringify(r.j)); assert.deepEqual(check({ $ref: '#/components/schemas/Error' }, r.j), [], u); assert.equal(r.h.get('cache-control'), null, u); }
  const post = (body, type = 'application/json') => get('/plan', { method: 'POST', headers: { 'content-type': type }, body }); assert.equal((await post('{')).status, 400); assert.equal((await post('[]')).status, 400); assert.equal((await post('a=1', 'text/plain')).status, 415); assert.equal((await post(JSON.stringify({ from: 'x'.repeat(80000), to: I })).catch(() => ({ status: 413 }))).status, 413); assert.equal((await get('/lines', { method: 'DELETE' })).status, 405);
});

test('giới hạn số lần hỏi, CORS chỉ khi được bật', async () => {
  const b = await start({ RATE_LIMIT_PER_MIN: '3', CORS_ORIGIN: 'https://vi-du.example' }), hit = o => fetch(`${b}/api/v1/info`, { headers: o ? { origin: o } : {} }), L = []; for (let i = 0; i < 9; i++) L.push((await hit('https://vi-du.example')).status); assert.ok(L.filter(s => s === 200).length >= 3 && L.includes(429), L.join()); const r = await hit('https://vi-du.example'); assert.equal(r.headers.get('access-control-allow-origin'), 'https://vi-du.example'); assert.equal((await hit('https://la.example')).headers.get('access-control-allow-origin'), null); if (r.status === 429) assert.ok(+r.headers.get('retry-after') > 0);
  assert.equal((await fetch(`${base}/api/v1/info`, { headers: { origin: 'https://vi-du.example' } })).headers.get('access-control-allow-origin'), null, 'mặc định không mở cho trang khác');
});

test('mở được ứng dụng từ máy chủ, nhưng không lộ tệp nào khác', async () => {
  const f = async u => (await fetch(base + u)).status; assert.equal(await f('/'), 200); assert.equal(await f('/js/app.js'), 200); assert.equal(await f('/data/poi/s/000.bin.gz'), 200);
  const raw = u => new Promise((ok, no) => http.get({ host: '127.0.0.1', port: new URL(base).port, path: u }, r => { r.resume(); ok(r.statusCode); }).on('error', no)); // gửi nguyên văn, không để trình khách rút gọn đường dẫn
  for (const u of ['/server/server.mjs', '/pipeline/lib/paths.py', '/tests/kit.mjs', '/.env', '/js/../server/server.mjs', '/js/%2e%2e/server/server.mjs', '/js/..%2fserver%2fserver.mjs', '/js/..%2f..%2fsw.js', '//etc/passwd', '/%00', '/js/', '/data']) assert.equal(await raw(u), 404, u); const no = await start({ SERVE_APP: '0' }); assert.equal((await fetch(no + '/')).status, 404);
});

test('tra địa chỉ ở 国土地理院 chỉ khi bật; cấu hình sai thì dừng ngay', async () => {
  let n = 0; const json = async () => { n++; return [{ geometry: { coordinates: [139.7528, 35.6938] }, properties: { title: '東京都千代田区九段南一丁目６番' } }]; }, u = '/api/v1/search?q=' + encodeURIComponent('千代田区九段南1-6'); const off = await start({}, { json }), on = await start({ GSI_ADDRESS_SEARCH: '1' }, { json }); await fetch(off + u); assert.equal(n, 0); const r = await (await fetch(on + u)).json(); assert.equal(n, 1); assert.equal(r.results[0].name, '千代田区九段南一丁目6番');
  assert.throws(() => config({ PORT: 'abc' })); assert.throws(() => config({ WORKERS: '0' })); const env = read('server/../.env.example'), used = new Set([...read('server/server.mjs').matchAll(/env\.([A-Z_]+)/g)].map(m => m[1])); for (const k of used) assert.match(env, new RegExp(`^#? ?${k}=`, 'm'), `${k} chưa có trong .env.example`);
});
