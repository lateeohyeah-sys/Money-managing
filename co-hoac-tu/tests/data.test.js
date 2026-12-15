// Kiểm tra dữ liệu nhân vật: đủ trường, liên kết trỏ đúng người, bản tiếng Nhật đủ và đúng khuôn,
// font chữ Hán đủ chữ, và bản artifact một-file ghép được.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { CHARACTERS, BY_ID, JA } from '../js/data/index.js';
import { FACTIONS, FACTION_ORDER, EVENTS, LINEAGE, GLOSSARY, SOURCES, COMIC } from '../js/data/the-gioi.js';
import { serifGlyphs } from '../tools/glyphs.mjs';
import { artifactScript, buildArtifact, MODULES } from '../tools/build-artifact.mjs';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const LINK = /\{([a-z0-9-]+)(?:\|[^{}]*)?\}/g;
const HAN = /^\p{Script=Han}$/u;
const KANA = /[\u3040-\u30ff]/;
const VI_MARK = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

// Mọi đoạn chữ có thể chứa liên kết {ma}.
function texts(c) {
  return [
    c.lead,
    c.film,
    ...c.facts.map(([, v]) => v),
    ...c.life.flatMap((s) => s.p),
    ...(c.notes || []),
  ].filter(Boolean);
}

function checkLinks(text, where) {
  for (const [, id] of text.matchAll(LINK)) assert.ok(BY_ID.has(id), `${where}: liên kết tới người không có: ${id}`);
  assert.doesNotMatch(text.replace(LINK, ''), /[{}]/, `${where}: dấu ngoặc nhọn thừa`);
}

test('mỗi nhân vật có mã riêng và đủ các phần của trang tiểu sử', () => {
  assert.ok(CHARACTERS.length >= 30, 'ít nhất 30 nhân vật');
  assert.equal(BY_ID.size, CHARACTERS.length, 'mã nhân vật bị trùng');
  const reserved = ['su-kien', 'gioi-thieu', 'settings', 'sidebar', 'customize', 'upgrade', 'downloads'];
  for (const c of CHARACTERS) {
    assert.match(c.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, c.id);
    assert.ok(!reserved.includes(c.id) && !c.id.startsWith('comment-'), `mã dành riêng: ${c.id}`);
    for (const k of ['name', 'zh', 'sc', 'short', 'fateText', 'lead']) {
      assert.equal(typeof c[k], 'string', `${c.id}.${k}`);
      assert.ok(c[k].trim(), `${c.id}.${k} trống`);
    }
    assert.ok(FACTIONS[c.faction], `${c.id}: bang lạ ${c.faction}`);
    assert.ok(['alive', 'dead', 'unknown'].includes(c.fate), `${c.id}: số phận lạ ${c.fate}`);
    assert.match(c.seal, HAN, `${c.id}: chữ triện phải là một chữ Hán`);
    assert.ok([...c.zh].every((ch) => HAN.test(ch) || /[A-Z]/.test(ch)), `${c.id}: tên Hán lạ`);
    assert.ok(Array.isArray(c.facts) && c.facts.length >= 1, `${c.id}: thiếu thông tin`);
    for (const f of c.facts) assert.ok(f.length === 2 && f.every((x) => typeof x === 'string' && x.trim()), `${c.id}: dòng thông tin hỏng`);
    assert.ok(c.life.length >= 2, `${c.id}: cuộc đời quá ngắn`);
    for (const s of c.life) {
      assert.ok(s.h?.trim(), `${c.id}: đoạn đời thiếu tiêu đề`);
      assert.ok(Array.isArray(s.p) && s.p.length && s.p.every((p) => typeof p === 'string' && p.trim()), `${c.id}: “${s.h}” trống`);
    }
    assert.equal(typeof c.film, 'string', `${c.id}.film`);
    assert.ok(Array.isArray(c.notes), `${c.id}.notes`);
  }
});

test('liên kết và quan hệ đều trỏ tới nhân vật có thật', () => {
  for (const c of CHARACTERS) {
    for (const t of texts(c)) checkLinks(t, c.id);
    const seen = new Set();
    for (const [id, label] of c.rel) {
      assert.ok(BY_ID.has(id), `${c.id}: quan hệ với người không có: ${id}`);
      assert.notEqual(id, c.id, `${c.id}: quan hệ với chính mình`);
      assert.ok(!seen.has(id), `${c.id}: quan hệ lặp ${id}`);
      seen.add(id);
      assert.ok(label?.trim(), `${c.id}: quan hệ ${id} thiếu mô tả`);
    }
  }
  for (const e of EVENTS) {
    assert.ok(e.t?.trim() && e.p?.trim(), 'mốc sự kiện thiếu chữ');
    checkLinks(e.p, `sự kiện “${e.t}”`);
    assert.ok(e.yk === undefined || ['issue', 'reader'].includes(e.yk), `sự kiện “${e.t}”: loại năm lạ ${e.yk}`);
    assert.ok(!(e.pub && e.yk), `sự kiện “${e.t}”: chuyện ngoài đời không cần loại năm`);
    assert.ok(e.yk === undefined || e.y, `sự kiện “${e.t}”: có loại năm mà không có năm`);
    assert.ok(e.arc === undefined || (typeof e.arc === 'string' && e.arc.trim() && !/[{}]/.test(e.arc)), `sự kiện “${e.t}”: tên chặng truyện`);
  }
  for (const list of Object.values(LINEAGE)) for (const [who, note] of list) {
    checkLinks(who, 'Long Đầu');
    assert.ok(note.trim());
  }
});

test('bản tiếng Nhật: đủ mọi nhân vật, đúng khuôn, liên kết trỏ đúng người', async () => {
  assert.deepEqual(Object.keys(JA).sort(), CHARACTERS.map((c) => c.id).sort(), 'bản tiếng Nhật phải có đúng các nhân vật trong danh sách');
  let parts = 0;
  for (const f of readdirSync(join(APP, 'js/data')).filter((x) => /^ja-.*\.js$/.test(x))) {
    for (const obj of Object.values(await import(`../js/data/${f}`))) parts += Object.keys(obj).length;
  }
  assert.equal(parts, Object.keys(JA).length, 'một nhân vật có bản tiếng Nhật ở hai nơi, hoặc có file ja-*.js chưa gộp vào JA');
  for (const c of CHARACTERS) {
    const { t, p } = JA[c.id];
    const where = `${c.id} (tiếng Nhật)`;
    assert.ok(typeof t === 'string' && t.trim() && !/[{}]/.test(t), `${where}: tiêu đề`);
    assert.ok(Array.isArray(p) && p.filter((x) => typeof x === 'string').length >= 3, `${where}: quá ngắn`);
    p.forEach((x, i) => {
      if (typeof x === 'string') {
        assert.ok(x.trim(), `${where}: đoạn trống`);
        checkLinks(x, where);
        for (const [, id] of x.matchAll(LINK)) assert.notEqual(id, c.id, `${where}: tự dẫn tới chính mình`);
      } else {
        assert.ok(x && Object.keys(x).length === 1 && typeof x.h === 'string' && x.h.trim() && !/[{}]/.test(x.h), `${where}: tiêu đề nhỏ hỏng`);
        assert.equal(typeof p[i + 1], 'string', `${where}: sau tiêu đề nhỏ “${x.h}” không có đoạn nào`);
      }
    });
    const all = [t, ...p.map((x) => (typeof x === 'string' ? x : x.h))].join('\n');
    assert.match(all, KANA, `${where}: không có chữ kana`);
    assert.doesNotMatch(all, VI_MARK, `${where}: còn chữ tiếng Việt`);
    assert.doesNotMatch(all, /["']/, `${where}: dùng dấu nháy ASCII`);
  }
});

test('mỗi nhân vật đều được nhắc tới từ ít nhất một trang khác', () => {
  const linked = new Set();
  for (const c of CHARACTERS) {
    for (const t of texts(c)) for (const [, id] of t.matchAll(LINK)) if (id !== c.id) linked.add(id);
    for (const [id] of c.rel) linked.add(id);
  }
  for (const c of CHARACTERS) assert.ok(linked.has(c.id), `không trang nào dẫn tới ${c.id}`);
});

test('bang, từ lóng, nguồn hợp lệ', () => {
  assert.deepEqual([...FACTION_ORDER].sort(), Object.keys(FACTIONS).sort());
  for (const f of FACTION_ORDER) assert.ok(CHARACTERS.some((c) => c.faction === f), `bang không có ai: ${f}`);
  for (const g of GLOSSARY) assert.ok(g.length === 3 && g.every((x) => x.trim()));
  for (const [title, url] of SOURCES) {
    assert.ok(title.trim());
    assert.match(url, /^https:\/\/[^\s"'<>]+$/, url);
  }
  assert.ok(COMIC.zh && COMIC.run);
});

test('font chữ Hán đã cắt đủ mọi chữ đang dùng (chạy lại tools/make-fonts.mjs nếu thiếu)', () => {
  const have = new Set(readFileSync(join(APP, 'fonts/glyphs.txt'), 'utf8').trim());
  const missing = serifGlyphs().filter((ch) => !have.has(ch));
  assert.deepEqual(missing, []);
});

test('bản artifact một-file gồm đủ mọi file dữ liệu và ra đúng số nhân vật', () => {
  for (const f of readdirSync(join(APP, 'js/data')).filter((x) => x.endsWith('.js'))) {
    assert.ok(MODULES.includes(`js/data/${f}`), `build-artifact chưa gói js/data/${f}`);
  }
  const data = artifactScript(MODULES.filter((m) => m.startsWith('js/data/')));
  assert.equal(vm.runInNewContext(`${data}\nCHARACTERS.length`), CHARACTERS.length);
});

test('bản artifact một-file: mã ghép lại chạy được, không còn import/export', () => {
  const js = artifactScript();
  assert.doesNotThrow(() => new vm.Script(`{\n${js}\n}`), 'trùng tên biến giữa các file hoặc lỗi cú pháp');
  assert.doesNotMatch(js, /import\.meta/, 'import.meta không dùng được trong bản một-file');
  const html = buildArtifact();
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /<title>Nhân vật Cổ Hoặc Tử<\/title>\n<meta name="claude:search" content="[^"]{80,600}">/);
  assert.match(html, /data-app="co-hoac-tu-artifact"/);
  assert.doesNotMatch(html, /fonts\/(oswald|serif-tc)\.woff2/, 'bản artifact không có thư mục fonts/');
  assert.doesNotMatch(html, /serviceWorker\.register\(new URL\('\.\.\/sw\.js'/, 'không kèm app.js');
});
