// Kiểm tra tĩnh + service worker chạy trong môi trường giả lập:
// - mọi file của app đều được lưu để chạy ngoại tuyến, phiên bản khớp nhau;
// - không có lệnh gửi dữ liệu ra ngoài, font đủ chữ;
// - Karuta, Ví Yên, Sổ Tập và Cổ Hoặc Tử (dùng chung địa chỉ) không giẫm lên nhau.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';
import vm from 'node:vm';
import { MEDIA_CACHE, mediaList } from '../js/media.js';
import { APP_VERSION } from '../js/version.js';
import { artifactFiles, artifactHtml } from '../tools/build-artifact.mjs';
import { brushGlyphs, textGlyphs } from '../tools/glyphs.mjs';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(APP, '..');
const read = (p) => readFileSync(join(APP, p), 'utf8');

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const swSource = read('sw.js');
const ASSETS = JSON.parse(swSource.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));

test('mọi file của app đều nằm trong danh sách lưu ngoại tuyến', () => {
  const files = [...walk(join(APP, 'js')), ...walk(join(APP, 'css')), ...walk(join(APP, 'fonts'))].filter((p) => !/\.txt$/.test(p)).map((p) => `./${relative(APP, p)}`);
  for (const f of files) assert.ok(ASSETS.includes(f), `thiếu trong sw.js: ${f}`);
  for (const a of ASSETS) assert.ok(existsSync(join(APP, a === './' ? 'index.html' : a)), `sw.js liệt kê file không tồn tại: ${a}`);
  assert.equal(new Set(ASSETS).size, ASSETS.length);
  for (const icon of JSON.parse(read('manifest.json')).icons) assert.ok(ASSETS.includes(`./${icon.src}`), `icon chưa lưu: ${icon.src}`);
});

test('hình và giọng đọc: danh sách tải sẵn đúng bằng những file đang có', () => {
  const have = [...walk(join(APP, 'img')), ...walk(join(APP, 'audio'))].map((p) => relative(APP, p)).sort();
  assert.deepEqual([...mediaList()].sort(), have);
  assert.ok(!ASSETS.some((a) => /\/(img|audio)\//.test(a)), 'hình và tiếng nằm riêng, app có bản mới không phải tải lại');
});

test('phiên bản trong sw.js khớp với version.js và media.js', () => {
  assert.equal(swSource.match(/const CACHE = '([^']+)'/)[1], `karuta-v${APP_VERSION}`);
  assert.equal(swSource.match(/const MEDIA = '([^']+)'/)[1], MEDIA_CACHE);
});

test('bản chạy trong Claude: cùng mã, chỉ khác khung trang', () => {
  const html = artifactHtml(read('index.html'));
  assert.match(html, /^<!DOCTYPE html>\n<html lang="vi" data-app="karuta" data-host="claude">/);
  assert.doesNotMatch(html, /Content-Security-Policy|rel="manifest"|rel="(apple-touch-)?icon"|-web-app-|ngoại tuyến/);
  const about = html.match(/<title>Karuta công sở<\/title>\n\s*<meta name="claude:search" content="([^"]+)">/)[1];
  assert.ok(about.length > 100 && about.length < 600, `phần mô tả dài ${about.length} ký tự`);
  const files = artifactFiles();
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(files.includes(ref), `thiếu ${ref}`);
  for (const f of [...ASSETS.map((a) => a.slice(2)).filter((a) => /^(js|css|fonts)\//.test(a)), ...mediaList()]) assert.ok(files.includes(f), `thiếu ${f}`);
  assert.ok(files.length < 512, 'mỗi lần đăng tối đa 256 file, bản này đăng làm hai lần');
  assert.ok(files.every((f) => /\.(js|css|woff2|webp|mp3|txt)$/.test(f)), 'chỉ những kiểu file Claude nhận');
  const names = new Set(['settings', 'sidebar', 'customize', 'upgrade', 'downloads']);
  for (const [, name] of read('js/main.js').matchAll(/^ {2}'?([a-z-]+)'?: \[/gm)) assert.ok(!names.has(name), `claude.ai giữ riêng địa chỉ #${name}`);
});

test('trang chính: đánh dấu Karuta, CSP chặt, chỉ dùng file nội bộ', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="vi" data-app="karuta">/);
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  for (const rule of ["default-src 'self'", "script-src 'self'", "connect-src 'self'", "font-src 'self'", "object-src 'none'", "form-action 'none'", "frame-src 'none'", "media-src 'self' blob:"]) assert.ok(csp.includes(rule), rule);
  assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe|blob|data:|\*/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'không có script viết thẳng trong trang');
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, 'không tải gì từ bên ngoài');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(existsSync(join(APP, ref)), `index.html trỏ tới file không có: ${ref}`);
});

test('không có lệnh gửi dữ liệu ra ngoài', () => {
  for (const p of walk(join(APP, 'js'))) {
    const src = readFileSync(p, 'utf8');
    const name = relative(APP, p);
    assert.doesNotMatch(src, /XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|navigator\.geolocation|getUserMedia|\beval\(|new Function/, name);
    // fetch chỉ dùng để lấy hình và giọng đọc của chính app
    if (!['js/audio.js', 'js/media.js'].includes(name)) assert.doesNotMatch(src, /\bfetch\s*\(/, name);
    // Link ra ngoài chỉ có trong danh sách nguồn tham khảo (người dùng tự bấm mở)
    if (name !== 'js/data/khoa-hoc.js') assert.doesNotMatch(src.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//, name);
    if (name !== 'js/app.js') assert.doesNotMatch(src, /import\.meta/, name);
  }
  assert.match(read('js/audio.js'), /const packUrl = \(p\) => `audio\//);
  const css = read('css/app.css');
  assert.doesNotMatch(css, /url\(\s*['"]?(https?:)?\/\/|@import/);
  for (const [, ref] of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(existsSync(join(APP, 'css', ref)), ref);
});

test('không dùng hộp thoại của trình duyệt (trang trong Claude chặn chúng)', () => {
  for (const p of walk(join(APP, 'js'))) {
    const src = readFileSync(p, 'utf8');
    const own = /import \{[^}]*\bconfirm\b[^}]*\} from '[./]+\/ui\.js'/.test(src); // hộp hỏi tự làm trong ui.js
    const hit = src.match(own ? /window\.confirm|(?<![\w.])(alert|prompt)\s*\(/ : /window\.confirm|(?<![\w.])(alert|confirm|prompt)\s*\(/);
    assert.equal(hit?.[0], undefined, relative(APP, p));
  }
});

// ---------- Font ----------

/** Những ký tự một file WOFF2 vẽ được: giải nén rồi đọc bảng cmap. */
function coverage(file) {
  const b = readFileSync(file);
  assert.equal(b.toString('latin1', 0, 4), 'wOF2', file);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (;;) {
      const x = b[p++];
      v = v * 128 + (x & 127);
      if (!(x & 128)) return v;
    }
  };
  let off = 0;
  let cmap = -1;
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const flags = b[p++];
    const tag = flags & 63;
    let name = '';
    if (tag === 63) {
      name = b.toString('latin1', p, p + 4);
      p += 4;
    }
    let size = base128();
    const version = flags >> 6;
    const glyfOrLoca = tag === 10 || tag === 11;
    if (glyfOrLoca ? version !== 3 : version !== 0) size = base128();
    if (tag === 0 || name === 'cmap') cmap = off;
    off += size;
  }
  const t = brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))).subarray(cmap);
  const out = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.subarray(t.readUInt32BE(4 + i * 8 + 4));
    if (s.readUInt16BE(0) === 12) {
      for (let g = 0; g < s.readUInt32BE(12); g++) for (let c = s.readUInt32BE(16 + g * 12); c <= s.readUInt32BE(20 + g * 12); c++) out.add(c);
    } else if (s.readUInt16BE(0) === 4) {
      const n = s.readUInt16BE(6) / 2;
      for (let g = 0; g < n; g++) for (let c = s.readUInt16BE(16 + n * 2 + g * 2); c <= s.readUInt16BE(14 + g * 2) && c < 0xffff; c++) out.add(c);
    }
  }
  return out;
}
const missing = (file, chars) => {
  const has = coverage(join(APP, 'fonts', file));
  return chars.filter((c) => !has.has(c.codePointAt(0))).join('');
};

test('font đủ mọi chữ Nhật có trong app (thiếu thì chạy lại tools/make-fonts.mjs)', () => {
  const text = textGlyphs();
  assert.ok(text.length > 700, `${text.length} chữ`);
  for (const f of ['ja-500.woff2', 'ja-700.woff2']) assert.equal(missing(f, text), '', f);
  assert.equal(missing('but-long.woff2', brushGlyphs()), '');
  const vi = 'ạảãàáâậầấẩẫăắằặẳẵóòọõỏôộổỗồốơờớợởỡéèẻẹẽêếềệểễúùụủũưựữửừứíìịỉĩýỳỷỵỹđ';
  for (const w of [400, 600, 800]) {
    const la = coverage(join(APP, `fonts/la-${w}.woff2`));
    const v = coverage(join(APP, `fonts/vi-${w}.woff2`));
    const lost = [...vi + vi.toUpperCase()].filter((c) => !la.has(c.codePointAt(0)) && !v.has(c.codePointAt(0)));
    assert.equal(lost.join(''), '', `Be Vietnam Pro ${w}`);
  }
});

test('font kèm giấy phép SIL OFL', () => {
  for (const f of ['ZenMaruGothic', 'YujiSyuku', 'BeVietnamPro']) assert.match(read(`fonts/OFL-${f}.txt`), /SIL Open Font License/i, f);
});

// ---------- Service worker trong môi trường giả lập ----------

const ORIGIN = 'https://example.github.io';
const BASE = `${ORIGIN}/Money-managing/`;

class FakeCache {
  constructor() {
    this.map = new Map();
  }
  key(req) {
    return new URL(typeof req === 'string' ? req : req.url, this.env.base);
  }
  async match(req, opts = {}) {
    const u = this.key(req);
    if (opts.ignoreSearch) u.search = '';
    return this.map.get(u.href);
  }
  async put(req, res) {
    this.map.set(this.key(req).href, res);
  }
  async addAll(reqs) {
    for (const r of reqs) {
      const res = await this.env.fetch(r);
      if (!res.ok) throw new Error(`addAll: ${r.url} ${res.status}`);
      this.map.set(r.url, res);
    }
  }
}

function loadSW(file, scriptURL) {
  const listeners = {};
  const stores = new Map();
  const env = {
    base: scriptURL,
    online: true,
    fetched: [],
    async fetch(req) {
      const url = new URL(typeof req === 'string' ? req : req.url);
      env.fetched.push(url.href);
      if (!env.online) throw new TypeError('offline');
      if (!url.href.startsWith(BASE)) return { ok: false, status: 404, type: 'cors', body: '' };
      let rel = decodeURIComponent(url.pathname.slice('/Money-managing/'.length));
      if (rel === '' || rel.endsWith('/')) rel += 'index.html';
      const p = join(ROOT, rel);
      if (!existsSync(p)) return { ok: false, status: 404, type: 'basic', body: '' };
      const body = readFileSync(p, 'utf8');
      return { ok: true, status: 200, type: 'basic', url: url.href, body, clone: () => ({ body }) };
    },
  };
  const caches = {
    async open(name) {
      if (!stores.has(name)) {
        const c = new FakeCache();
        c.env = env;
        stores.set(name, c);
      }
      return stores.get(name);
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    async match(req, opts) {
      for (const c of stores.values()) {
        const hit = await c.match(req, opts);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const self = {
    location: new URL(scriptURL),
    addEventListener: (type, fn) => (listeners[type] = fn),
    skipWaiting: () => (self.skipped = true),
    clients: { claim: async () => {} },
  };
  class Request {
    constructor(u, init = {}) {
      this.url = new URL(u, scriptURL).href;
      this.method = init.method || 'GET';
      this.mode = init.mode || 'cors';
      this.cache = init.cache;
    }
  }
  const ctx = vm.createContext({ self, caches, fetch: env.fetch, URL, Request, Promise, console });
  vm.runInContext(readFileSync(file, 'utf8'), ctx, { filename: file });
  const run = async (type, event = {}) => {
    let waited = null;
    listeners[type]({ ...event, waitUntil: (p) => (waited = p) });
    await waited;
  };
  const request = async (url, { mode = 'cors', method = 'GET' } = {}) => {
    let responded = null;
    const later = [];
    listeners.fetch({ request: new Request(url, { mode, method }), respondWith: (p) => (responded = p), waitUntil: (p) => later.push(p) });
    const response = responded ? await responded : null;
    await Promise.all(later);
    return { handled: !!responded, response };
  };
  return { env, stores, caches, self, run, request };
}

const karuta = () => loadSW(join(APP, 'sw.js'), `${BASE}karuta/sw.js`);
const others = {
  'Ví Yên': () => loadSW(join(ROOT, 'sw.js'), `${BASE}sw.js`),
  'Sổ Tập': () => loadSW(join(ROOT, 'tap-luyen/sw.js'), `${BASE}tap-luyen/sw.js`),
  'Cổ Hoặc Tử': () => loadSW(join(ROOT, 'co-hoac-tu/sw.js'), `${BASE}co-hoac-tu/sw.js`),
};

test('cài đặt đủ file rồi chạy được khi mất mạng', async () => {
  const sw = karuta();
  await sw.run('install');
  assert.equal(sw.stores.get(`karuta-v${APP_VERSION}`).map.size, ASSETS.length);
  await sw.request(`${BASE}karuta/img/071.webp`);
  const voice = mediaList().find((x) => x.startsWith('audio/02-'));
  await sw.request(`${BASE}karuta/${voice}`);
  sw.env.online = false;
  for (const url of ['karuta/', 'karuta/?from=homescreen#tien-do', 'karuta/index.html']) {
    const page = await sw.request(BASE + url, { mode: 'navigate' });
    assert.match(page.response.body, /data-app="karuta"/, url);
  }
  assert.match((await sw.request(`${BASE}karuta/js/data/the.js?v=1`)).response.body, /export const CARDS/);
  assert.ok((await sw.request(`${BASE}karuta/img/071.webp`)).response.body);
  assert.ok((await sw.request(`${BASE}karuta/${voice}`)).response.body);
  assert.deepEqual([...sw.stores.get(MEDIA_CACHE).map.keys()], [`${BASE}karuta/img/071.webp`, `${BASE}karuta/${voice}`], 'hình và tiếng vào ngăn riêng');
});

test('file lỗi không bị lưu lại', async () => {
  const sw = karuta();
  await sw.request(`${BASE}karuta/img/999.webp`);
  assert.equal(sw.stores.get(MEDIA_CACHE)?.map.size || 0, 0);
});

test('lên bản mới: xoá bản cũ của mình, giữ hình và tiếng, không đụng tới app khác', async () => {
  const sw = karuta();
  const keep = [MEDIA_CACHE, 'vi-yen-v1.2.2', 'so-tap-v2.0.2', 'co-hoac-tu-v1.3.0'];
  for (const k of ['karuta-v0.9.0', 'karuta-media-v0', ...keep]) await sw.caches.open(k);
  await sw.run('install');
  await sw.run('activate');
  assert.deepEqual((await sw.caches.keys()).sort(), [...keep, `karuta-v${APP_VERSION}`].sort());
  await sw.run('message', { data: 'skipWaiting' });
  assert.equal(sw.self.skipped, true);
});

test('Karuta chỉ trả lời trong thư mục của mình', async () => {
  const sw = karuta();
  await sw.run('install');
  for (const url of [BASE, `${BASE}karuta`, `${BASE}karutax/`, `${BASE}tap-luyen/`, `${BASE}co-hoac-tu/`, `${BASE}js/app.js`, 'https://example.com/karuta/']) {
    assert.equal((await sw.request(url, { mode: 'navigate' })).handled, false, url);
  }
  assert.equal((await sw.request(`${BASE}karuta/x`, { method: 'POST' })).handled, false);
});

for (const [name, load] of Object.entries(others)) {
  test(`${name} nhường thư mục karuta cho Karuta và không xoá bộ nhớ đệm của nó`, async () => {
    const sw = load();
    await sw.run('install');
    for (const url of [`${BASE}karuta/`, `${BASE}karuta`, `${BASE}karuta/index.html`, `${BASE}karuta/?a=1`]) assert.equal((await sw.request(url, { mode: 'navigate' })).handled, false, url);
    for (const url of ['js/app.js', 'img/001.webp', mediaList().at(-1)]) assert.equal((await sw.request(`${BASE}karuta/${url}`)).handled, false, url);
    const mine = [`karuta-v${APP_VERSION}`, MEDIA_CACHE];
    for (const k of mine) await sw.caches.open(k);
    await sw.run('activate');
    const keys = await sw.caches.keys();
    for (const k of mine) assert.ok(keys.includes(k), k);
  });
}
