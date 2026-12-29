// Máy chủ API tuỳ chọn của Đúng Tàu. Ứng dụng trên điện thoại KHÔNG cần nó: mọi phép tính đã chạy ngay trên máy.
// Dùng khi muốn hỏi đường từ chương trình khác (bot, trang web, đồng hồ…). Cùng một bộ máy, cùng một dữ liệu với ứng dụng.
//
//   node server/server.mjs            (cấu hình bằng biến môi trường, xem .env.example)
//   node --env-file=.env server/server.mjs
//
// Không cần cài gói nào. Không ghi lại nơi đi, nơi đến của người hỏi.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import cluster from 'node:cluster';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Core, tokyoNow } from '../js/engine/core.js';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), V = '/api/v1';
const flag = (v, d) => (v === undefined || v === '' ? d : /^(1|true|on|yes)$/i.test(v)), whole = (v, d, a, b) => { if (v === undefined || v === '') return d; const n = Number(v); if (!Number.isInteger(n) || n < a || n > b) throw new Error(`giá trị cấu hình không hợp lệ: ${v} (phải là số nguyên từ ${a} tới ${b})`); return n; };

/** Đọc cấu hình từ biến môi trường. Sai kiểu thì dừng ngay lúc khởi động, không chạy với giá trị đoán mò. */
export function config(env = process.env) {
  return {
    host: env.HOST || '127.0.0.1', port: whole(env.PORT, 8787, 0, 65535), workers: whole(env.WORKERS, 1, 1, 64), cors: (env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean),
    rate: whole(env.RATE_LIMIT_PER_MIN, 120, 0, 1e6), proxy: flag(env.TRUST_PROXY, false), gsi: flag(env.GSI_ADDRESS_SEARCH, false), app: flag(env.SERVE_APP, true), body: whole(env.MAX_BODY_KB, 64, 1, 1024) * 1024, log: flag(env.LOG_REQUESTS, false),
  };
}

// ---------- kiểm tra đầu vào
class Bad extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const bad = (code, message, status = 400) => { throw new Bad(status, code, message); };
const num = (v, name, a, b, d) => { if (v === undefined || v === null || v === '') return d; const n = Number(v); if (!Number.isFinite(n) || n < a || n > b) bad('invalid_parameter', `${name} must be a number from ${a} to ${b}`); return n; };
const bool = (v, name, d) => { if (v === undefined || v === null || v === '') return d; if (v === true || v === false) return v; if (/^(1|true|on|yes)$/i.test(v)) return true; if (/^(0|false|off|no)$/i.test(v)) return false; return bad('invalid_parameter', `${name} must be true or false`); };
function day(v) { if (v === undefined || v === null || v === '') return null; if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v) || !Number.isFinite(Date.parse(v + 'T00:00:00Z')) || new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) !== v) bad('invalid_parameter', 'date must be a real date as YYYY-MM-DD'); return v; }
function clock(v) { if (v === undefined || v === null || v === '') return null; const m = typeof v === 'string' && v.match(/^(\d{1,2}):(\d\d)$/); if (!m || +m[1] > 27 || +m[2] > 59) bad('invalid_parameter', 'time must be HH:MM (00:00 to 27:59; 24:15 means 0:15 after midnight)'); return +m[1] * 60 + +m[2]; }
const only = (o, names) => { for (const k of Object.keys(o)) if (!names.includes(k)) bad('unknown_parameter', `unknown parameter "${k}". Allowed: ${names.join(', ')}`); };
function point(core, v, name) {
  if (v === undefined || v === null || v === '') bad('missing_parameter', `${name} is required: a station id or "latitude,longitude"`);
  if (typeof v === 'object') { if (typeof v.id === 'string') v = v.id; else { const lat = num(v.lat, `${name}.lat`, 34, 38), lon = num(v.lon, `${name}.lon`, 137, 142); if (lat === undefined || lon === undefined) bad('invalid_parameter', `${name} needs id, or lat and lon`); return { lat, lon }; } }
  const m = String(v).match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/); if (m) { const lat = +m[1], lon = +m[2]; if (lat < 34 || lat > 38 || lon < 137 || lon > 142) bad('outside_area', `${name} is outside the covered area (Kanto)`); return { lat, lon }; }
  if (core.staOf(String(v)) < 0) bad('unknown_station', `${name}: no station with id "${String(v).slice(0, 80)}". Use ${V}/search to find ids`, 404); return { id: String(v) };
}
const at = (date, min) => { const d = new Date(Date.parse(date + 'T00:00:00Z') + min * 60000).toISOString(); return d.slice(0, 16) + ':00+09:00'; };

const PLAN = ['from', 'to', 'when', 'date', 'time', 'preferYurakucho', 'yurakuchoMaxExtraMin', 'yurakuchoMaxExtraYen', 'pass', 'paidTrains', 'fare', 'walkSpeedKmh', 'transferBufferMin', 'safetyMarginMin', 'maxWalkM', 'maxTransferWalkM', 'longWalkM', 'sameStationOnly', 'yenPerMinute', 'boards'];
function plan(core, q) {
  only(q, PLAN); const mode = q.when ?? 'now'; if (!['now', 'depart', 'arrive', 'first', 'last'].includes(mode)) bad('invalid_parameter', 'when must be now, depart, arrive, first or last'); let date = day(q.date), min = clock(q.time); const now = tokyoNow();
  if (mode === 'now') { if (date || min !== null) bad('invalid_parameter', 'when=now does not take date or time; use when=depart'); date = now.date; min = now.min; } else if ((mode === 'depart' || mode === 'arrive') && min === null) bad('missing_parameter', `when=${mode} needs time (HH:MM)`);
  date ||= now.date; min ??= now.min; if (min >= 1440) { date = new Date(Date.parse(date + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10); min -= 1440; }
  let pass = null; if (q.pass) { const segs = Array.isArray(q.pass) ? q.pass : String(q.pass).split(','), stops = new Set(); if (segs.length > 6) bad('invalid_parameter', 'pass: at most 6 sections'); for (const s of segs) { const [a, b, more] = String(s).split('~'), z = a && b && !more ? core.zone(a.trim(), b.trim()) : null; if (!z) bad('invalid_parameter', `pass: "${String(s).slice(0, 120)}" must be two station ids of the same line joined by "~"`); z.forEach(x => stops.add(x)); } pass = { stops: [...stops] }; }
  if (q.fare !== undefined && q.fare !== '' && !['ic', 'ticket'].includes(q.fare)) bad('invalid_parameter', 'fare must be ic or ticket');
  const opts = { pass, prefY: bool(q.preferYurakucho, 'preferYurakucho', false), yMaxMin: num(q.yurakuchoMaxExtraMin, 'yurakuchoMaxExtraMin', 0, 120, 15), yMaxYen: num(q.yurakuchoMaxExtraYen, 'yurakuchoMaxExtraYen', 0, 5000, 200), paid: bool(q.paidTrains, 'paidTrains', false), kind: q.fare === 'ticket' ? 1 : 0, speedKmh: num(q.walkSpeedKmh, 'walkSpeedKmh', 2, 8, 4.5), buffer: num(q.transferBufferMin, 'transferBufferMin', 0, 30, 1), safety: num(q.safetyMarginMin, 'safetyMarginMin', 0, 60, 5), maxWalk: num(q.maxWalkM, 'maxWalkM', 100, 3000, 1000), maxLink: num(q.maxTransferWalkM, 'maxTransferWalkM', 0, 1500, 800), longWalk: num(q.longWalkM, 'longWalkM', 0, 3000, 600), oneStation: bool(q.sameStationOnly, 'sameStationOnly', false), vot: num(q.yenPerMinute, 'yenPerMinute', 1, 500, 25) };
  const boards = bool(q.boards, 'boards', true), p = core.plan({ from: point(core, q.from, 'from'), to: point(core, q.to, 'to'), mode: mode === 'now' ? 'depart' : mode, date, min, opts });
  if (!p.ok) return { ok: false, reason: p.reason, date: p.date ?? date, routes: [], pick: {} };
  p.routes.forEach((R, i) => { R.departAt = at(p.date, R.depart); R.arriveAt = at(p.date, R.arrive); if (R.last) { R.last.leaveAt = at(p.date, R.last.leave); R.last.adviseAt = at(p.date, R.last.advise); } let k = 0; for (const s of R.segs) if (s.kind === 'ride') { s.depAt = at(p.date, s.dep); s.arrAt = at(p.date, s.arr); if (boards) { const b = core.board(p.id, i, k, { from: s.dep - 1, span: 60, limit: 0 }); s.board = { valid: b.valid, invalid: b.invalid }; } k++; } });
  const { stats, id, mode: _m, ...out } = p; return { ...out, when: mode, dataRevision: core.info().revision };
}

// ---------- các địa chỉ của API: [mẫu, tên tham số được nhận, cách trả lời, số giây được lưu tạm]
const doc = () => JSON.parse(fs.readFileSync(new URL('./openapi.json', import.meta.url), 'utf8'));
const ROUTES = [
  ['/health', [], c => ({ ok: true, trips: c.info().trips }), 0],
  ['/info', [], c => c.info(), 3600],
  ['/lines', [], c => c.coverage(), 3600],
  ['/openapi.json', [], doc, 3600],
  ['/search', ['q', 'lat', 'lon', 'limit', 'quick'], async (c, q, cfg) => {
    const t = String(q.q ?? '').trim(); if (!t) bad('missing_parameter', 'q is required'); if (t.length > 120) bad('invalid_parameter', 'q is too long (120 characters at most)');
    const ctx = { lat: num(q.lat, 'lat', 34, 38), lon: num(q.lon, 'lon', 137, 142), limit: num(q.limit, 'limit', 1, 30, 10), online: cfg.gsi }; if ((ctx.lat === undefined) !== (ctx.lon === undefined)) bad('invalid_parameter', 'lat and lon go together');
    if (bool(q.quick, 'quick', false)) return { results: await c.quick(t, ctx) }; const r = await c.find(t, ctx); return { results: r.list };
  }, 300],
  ['/stations/near', ['lat', 'lon', 'limit'], async (c, q) => { const lat = num(q.lat, 'lat', 34, 38), lon = num(q.lon, 'lon', 137, 142); if (lat === undefined || lon === undefined) bad('missing_parameter', 'lat and lon are required'); return { results: await c.near(lat, lon, num(q.limit, 'limit', 1, 20, 6)) }; }, 300],
  ['/stations/:id', [], (c, q, cfg, id) => { const s = c.staOf(id); if (s < 0) bad('unknown_station', `no station with id "${id.slice(0, 80)}"`, 404); return c.station(s); }, 3600],
  ['/stations/:id/departures', ['date', 'time', 'span'], (c, q, cfg, id) => { if (c.staOf(id) < 0) bad('unknown_station', `no station with id "${id.slice(0, 80)}"`, 404); const n = tokyoNow(), date = day(q.date) || n.date, m = clock(q.time); return c.timetable(id, date, m ?? n.min, num(q.span, 'span', 1, 240, 60)); }, 30],
  ['/plan', PLAN, (c, q) => plan(c, q), 0],
];
function match(p) { for (const r of ROUTES) { const a = r[0].split('/'), b = p.split('/'); if (a.length === b.length && a.every((x, i) => x === b[i] || (x[0] === ':' && b[i]))) return [r, b[a.indexOf(':id')]]; } return null; }

// ---------- tệp của ứng dụng (để mở thẳng ứng dụng từ máy chủ này)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.gz': 'application/gzip' }, OPEN = /^(index\.html|manifest\.json|sw\.js|(css|js|icons|vendor|data)\/[\w./-]+)$/;
function file(req, res, p) {
  let rel; try { rel = decodeURIComponent(p).replace(/^\/+/, '') || 'index.html'; } catch { return false; } const full = path.join(APP, rel); if (!OPEN.test(rel) || rel.split('/').includes('..') || !full.startsWith(APP + path.sep)) return false;
  let st; try { st = fs.statSync(full); } catch { return false; } if (!st.isFile()) return false; const tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`, head = { 'content-type': MIME[path.extname(full)] || 'application/octet-stream', etag: tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' };
  if (req.headers['if-none-match'] === tag) { res.writeHead(304, head).end(); return true; } res.writeHead(200, { ...head, 'content-length': st.size }); if (req.method === 'HEAD') res.end(); else fs.createReadStream(full).on('error', () => res.destroy()).pipe(res); return true;
}

/** Tạo máy chủ (chưa lắng nghe). json: hàm gọi dịch vụ ngoài, chỉ dùng khi bật GSI_ADDRESS_SEARCH. */
export async function createServer(cfg = config(), { json } = {}) {
  const read = async (p, optional) => { try { const b = await fs.promises.readFile(path.join(APP, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } catch (e) { if (optional) return null; throw e; } };
  const ask = json || (async url => { const r = await fetch(url, { signal: AbortSignal.timeout(4500), redirect: 'error' }); return r.ok ? r.json() : null; }), core = new Core({ file: read, json: ask }); await core.init(); await core.search();
  const hits = new Map(); // địa chỉ mạng → [cửa sổ phút, số lần]; chỉ giữ trong bộ nhớ, dọn mỗi phút
  const over = ip => { if (!cfg.rate) return 0; const w = Math.floor(Date.now() / 60000), h = hits.get(ip); if (!h || h[0] !== w) { if (hits.size > 5000) for (const [k, x] of hits) if (x[0] !== w) hits.delete(k); hits.set(ip, [w, 1]); return 0; } return ++h[1] > cfg.rate ? 60 - Math.floor(Date.now() / 1000) % 60 : 0; };
  const body = req => new Promise((ok, no) => { const L = []; let n = 0; req.on('data', d => { n += d.length; if (n > cfg.body) { no(new Bad(413, 'too_large', `body is larger than ${cfg.body} bytes`)); req.pause(); } else L.push(d); }); req.on('end', () => ok(Buffer.concat(L).toString('utf8'))); req.on('error', no); });
  const server = http.createServer(async (req, res) => {
    const t = performance.now(), base = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }; let name = '-';
    const send = (status, data, more = {}) => { const s = JSON.stringify(data); res.writeHead(status, { ...base, 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(s), ...more }); res.end(req.method === 'HEAD' ? undefined : s); };
    try {
      const url = new URL(req.url, 'http://x'), p = url.pathname, o = req.headers.origin; if (o && (cfg.cors.includes('*') || cfg.cors.includes(o))) { base['access-control-allow-origin'] = cfg.cors.includes('*') ? '*' : o; base.vary = 'Origin'; }
      if (!p.startsWith(V + '/') && p !== V) { name = 'app'; if ((req.method === 'GET' || req.method === 'HEAD') && cfg.app && file(req, res, p)) return; bad('not_found', `no such address. The API is under ${V}`, 404); }
      const m = match(p.slice(V.length).replace(/\/+$/, '')); if (!m) bad('not_found', `no such address. See ${V}/openapi.json`, 404); const [[pat, names, run, ttl], raw] = m; name = pat; let id; try { id = raw && decodeURIComponent(raw); } catch { bad('invalid_parameter', 'broken station id'); }
      if (req.method === 'OPTIONS') { res.writeHead(204, { ...base, allow: pat === '/plan' ? 'GET, HEAD, POST, OPTIONS' : 'GET, HEAD, OPTIONS', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }).end(); return; }
      const post = req.method === 'POST'; if (post ? pat !== '/plan' : req.method !== 'GET' && req.method !== 'HEAD') bad('method_not_allowed', `${req.method} is not supported here`, 405);
      const ip = (cfg.proxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?', wait = pat === '/health' ? 0 : over(ip); if (wait) { send(429, { error: { code: 'rate_limited', message: `more than ${cfg.rate} requests a minute` } }, { 'retry-after': String(wait) }); return; }
      let q = {}; if (post) { if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) bad('unsupported_media_type', 'send the body as application/json', 415); try { q = JSON.parse(await body(req)); } catch (e) { if (e instanceof Bad) throw e; bad('invalid_json', 'the body is not valid JSON'); } if (!q || typeof q !== 'object' || Array.isArray(q)) bad('invalid_json', 'the body must be a JSON object'); } else for (const [k, v] of url.searchParams) { if (k in q) bad('invalid_parameter', `"${k}" is given twice`); q[k] = v; }
      only(q, names); send(200, await run(core, q, cfg, id), { 'cache-control': ttl ? `public, max-age=${ttl}` : 'no-store' });
    } catch (e) {
      if (res.headersSent) { res.destroy(); return; } if (e instanceof Bad) send(e.status, { error: { code: e.code, message: e.message } }, e.status === 413 ? { connection: 'close' } : {}); else { console.error(`lỗi ở ${name}:`, e?.stack || e); send(500, { error: { code: 'internal', message: 'internal error' } }); }
    } finally { if (cfg.log) console.log(`${new Date().toISOString()} ${req.method} ${name} ${res.statusCode} ${Math.round(performance.now() - t)}ms`); } // chỉ ghi tên địa chỉ, không ghi nơi đi/đến
  });
  server.requestTimeout = 15000; server.headersTimeout = 10000; server.keepAliveTimeout = 5000; server.core = core; return server;
}

// ---------- chạy thẳng bằng node
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const cfg = config();
  if (cfg.workers > 1 && cluster.isPrimary) { let stop = false, fresh = 0; const fork = () => { const t = Date.now(), w = cluster.fork(); w.on('exit', () => { if (stop) return; fresh = Date.now() - t < 5000 ? fresh + 1 : 0; if (fresh > cfg.workers * 3) { console.error('tiến trình con liên tục hỏng, dừng'); process.exit(1); } setTimeout(fork, Math.min(10000, 200 * 2 ** fresh)); }); }; for (let i = 0; i < cfg.workers; i++) fork(); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { stop = true; for (const w of Object.values(cluster.workers)) w.process.kill('SIGTERM'); setTimeout(() => process.exit(0), 5000).unref(); }); } else {
    const server = await createServer(cfg); server.listen(cfg.port, cfg.host, () => { const a = server.address(); console.log(`Đúng Tàu: http://${a.family === 'IPv6' ? `[${a.address}]` : a.address}:${a.port}${cfg.app ? '/' : V + '/info'}`); });
    for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 4000).unref(); });
  }
}
