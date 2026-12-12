// Kiểm tra tĩnh + service worker chạy trong môi trường giả lập:
// - mọi file của app đều được lưu để chạy ngoại tuyến, phiên bản khớp nhau;
// - không có lệnh gửi dữ liệu ra ngoài;
// - Cổ Hoặc Tử, Ví Yên và Sổ Tập (dùng chung địa chỉ) không giẫm lên nhau.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { APP_VERSION } from '../js/version.js';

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
  const files = [...walk(join(APP, 'js')), ...walk(join(APP, 'css')), ...walk(join(APP, 'fonts'))]
    .filter((p) => !/\.txt$/.test(p))
    .map((p) => `./${relative(APP, p)}`);
  for (const f of files) assert.ok(ASSETS.includes(f), `thiếu trong sw.js: ${f}`);
  for (const a of ASSETS) {
    const p = a === './' ? 'index.html' : a;
    assert.ok(existsSync(join(APP, p)), `sw.js liệt kê file không tồn tại: ${a}`);
  }
  for (const icon of JSON.parse(read('manifest.json')).icons) {
    assert.ok(ASSETS.includes(`./${icon.src}`), `icon chưa lưu: ${icon.src}`);
  }
});

test('phiên bản trong sw.js khớp với version.js', () => {
  assert.equal(swSource.match(/const CACHE = '([^']+)'/)[1], `co-hoac-tu-v${APP_VERSION}`);
});

test('trang chính: đánh dấu Cổ Hoặc Tử, CSP chặt, chỉ dùng file nội bộ', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="vi" data-app="co-hoac-tu">/);
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  for (const rule of ["default-src 'self'", "script-src 'self'", "connect-src 'self'", "font-src 'self'", "object-src 'none'", "form-action 'none'", "frame-src 'none'"]) {
    assert.ok(csp.includes(rule), rule);
  }
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'không có script viết thẳng trong trang');
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, 'không tải gì từ bên ngoài');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    assert.ok(existsSync(join(APP, ref)), `index.html trỏ tới file không có: ${ref}`);
  }
});

test('không có lệnh gửi dữ liệu ra ngoài; font và ảnh đều nội bộ', () => {
  for (const p of walk(join(APP, 'js'))) {
    const src = readFileSync(p, 'utf8');
    const name = relative(APP, p);
    assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|navigator\.geolocation|getUserMedia/, name);
    // Link ra ngoài chỉ có trong danh sách nguồn tham khảo (người dùng tự bấm mở)
    if (name !== 'js/data/the-gioi.js') assert.doesNotMatch(src, /https?:\/\//, name);
    // import.meta chỉ dùng ở app.js (bản artifact một-file không có nó)
    if (name !== 'js/app.js') assert.doesNotMatch(src, /import\.meta/, name);
  }
  const css = read('css/app.css');
  assert.doesNotMatch(css, /url\(\s*['"]?(https?:)?\/\/|@import/);
  for (const [, ref] of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(existsSync(join(APP, 'css', ref)), ref);
});

test('font kèm giấy phép SIL OFL', () => {
  for (const f of ['fonts/OFL-Oswald.txt', 'fonts/OFL-NotoSerifCJK.txt']) assert.match(read(f), /SIL Open Font License/);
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
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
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

  const run = async (type, event) => {
    let waited = null;
    listeners[type]({ ...event, waitUntil: (p) => (waited = p) });
    await waited;
  };
  const request = async (url, { mode = 'cors', method = 'GET' } = {}) => {
    let responded = null;
    listeners.fetch({ request: new Request(url, { mode, method }), respondWith: (p) => (responded = p) });
    return responded ? { handled: true, response: await responded } : { handled: false };
  };
  return { env, stores, caches, self, run, request };
}

const coHoacTu = () => loadSW(join(APP, 'sw.js'), `${BASE}co-hoac-tu/sw.js`);
const viYen = () => loadSW(join(ROOT, 'sw.js'), `${BASE}sw.js`);
const soTap = () => loadSW(join(ROOT, 'tap-luyen/sw.js'), `${BASE}tap-luyen/sw.js`);

test('Cổ Hoặc Tử cài đặt đủ file rồi chạy được khi mất mạng', async () => {
  const sw = coHoacTu();
  await sw.run('install', {});
  const cache = sw.stores.get(`co-hoac-tu-v${APP_VERSION}`);
  assert.equal(cache.map.size, ASSETS.length);
  sw.env.online = false;
  const page = await sw.request(`${BASE}co-hoac-tu/`, { mode: 'navigate' });
  assert.equal(page.handled, true);
  assert.match(page.response.body, /data-app="co-hoac-tu"/);
  const deep = await sw.request(`${BASE}co-hoac-tu/?from=homescreen#tran-hao-nam`, { mode: 'navigate' });
  assert.match(deep.response.body, /data-app="co-hoac-tu"/);
  const js = await sw.request(`${BASE}co-hoac-tu/js/data/index.js?v=1`);
  assert.match(js.response.body, /export const CHARACTERS/);
});

test('Cổ Hoặc Tử không đụng tới Ví Yên và Sổ Tập', async () => {
  const sw = coHoacTu();
  await sw.run('install', {});
  assert.equal((await sw.request(BASE, { mode: 'navigate' })).handled, false);
  assert.equal((await sw.request(`${BASE}js/app.js`)).handled, false);
  assert.equal((await sw.request(`${BASE}tap-luyen/`, { mode: 'navigate' })).handled, false);
  assert.equal((await sw.request(`${BASE}co-hoac-tu`, { mode: 'navigate' })).handled, false);
  assert.equal((await sw.request('https://zh.wikipedia.org/wiki/x')).handled, false);
  assert.equal((await sw.request(`${BASE}co-hoac-tu/x`, { method: 'POST' })).handled, false);
  // khi cập nhật: chỉ xoá bộ nhớ đệm cũ của Cổ Hoặc Tử
  await sw.caches.open('vi-yen-v1.2.1');
  await sw.caches.open('so-tap-v1.2.0');
  await sw.caches.open('co-hoac-tu-v0.9.0');
  await sw.run('activate', {});
  assert.deepEqual((await sw.caches.keys()).sort(), [`co-hoac-tu-v${APP_VERSION}`, 'so-tap-v1.2.0', 'vi-yen-v1.2.1']);
  sw.self.skipped = false;
  sw.run('message', { data: 'skipWaiting' });
  assert.equal(sw.self.skipped, true);
});

test('Ví Yên nhường thư mục co-hoac-tu cho Cổ Hoặc Tử', async () => {
  const sw = viYen();
  await sw.run('install', {});
  for (const url of [`${BASE}co-hoac-tu/`, `${BASE}co-hoac-tu`, `${BASE}co-hoac-tu/index.html`, `${BASE}co-hoac-tu/?a=1`]) {
    assert.equal((await sw.request(url, { mode: 'navigate' })).handled, false, url);
  }
  assert.equal((await sw.request(`${BASE}co-hoac-tu/js/app.js`)).handled, false);
  assert.equal((await sw.request(`${BASE}co-hoac-tu/fonts/oswald.woff2`)).handled, false);
  sw.env.online = false;
  const home = await sw.request(BASE, { mode: 'navigate' });
  assert.equal(home.handled, true);
  assert.doesNotMatch(home.response.body, /data-app="co-hoac-tu"/);
  assert.equal((await sw.request(`${BASE}co-hoac-tux/`, { mode: 'navigate' })).handled, true);
  // khi cập nhật Ví Yên: không xoá bộ nhớ đệm của Cổ Hoặc Tử
  await sw.caches.open(`co-hoac-tu-v${APP_VERSION}`);
  await sw.caches.open('vi-yen-v1.0.1');
  await sw.run('activate', {});
  const keys = await sw.caches.keys();
  assert.ok(keys.includes(`co-hoac-tu-v${APP_VERSION}`));
  assert.ok(!keys.includes('vi-yen-v1.0.1'));
});

test('Sổ Tập không trả lời thay cho Cổ Hoặc Tử', async () => {
  const sw = soTap();
  await sw.run('install', {});
  assert.equal((await sw.request(`${BASE}co-hoac-tu/`, { mode: 'navigate' })).handled, false);
  await sw.caches.open(`co-hoac-tu-v${APP_VERSION}`);
  await sw.run('activate', {});
  assert.ok((await sw.caches.keys()).includes(`co-hoac-tu-v${APP_VERSION}`));
});
