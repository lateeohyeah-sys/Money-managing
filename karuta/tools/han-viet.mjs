// Tạo js/data/chu-han.js từ bảng tools/han-viet.txt.
//   node karuta/tools/han-viet.mjs
// Kèm thư mục node_modules có ba bộ từ điển thì đối chiếu luôn từng âm, và đo lại quy tắc đoán âm On trên các chữ Jōyō:
//   npm i kanjidic2-json unicode-vietnamese-readings hanviet-pinyin-words
//   node karuta/tools/han-viet.mjs <node_modules>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const OUT = join(HERE, '..', 'js', 'data', 'chu-han.js');
export const rows = () =>
  readFileSync(join(HERE, 'han-viet.txt'), 'utf8')
    .split('\n')
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.split('|'));

export const build = (list) =>
  `// Tạo bởi tools/han-viet.mjs từ tools/han-viet.txt, đừng sửa tay.\n// chữ | âm Hán Việt | âm On | nghĩa | từ tiếng Việt quen có chữ đó\nexport const CHU = \`\n${list.map((r) => r.slice(0, 5).join('|')).join('\n')}\n\`;\n`;

/** Bỏ khác biệt cách viết: hoà/hòa, thuỷ/thủy, lý/lí. */
export function norm(s) {
  let tone = '';
  const base = s.toLowerCase().normalize('NFC').normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, (c) => ((tone = c), ''));
  return base.normalize('NFC').replace(/y$/, 'i') + tone;
}

async function check(list, nm) {
  const K = new Map(JSON.parse(readFileSync(join(nm, 'kanjidic2-json/KANJIS.json'), 'utf8')).map((k) => [k.literal, k]));
  const { getVietnameseReadings } = await import(pathToFileURL(join(nm, 'unicode-vietnamese-readings/index.mjs')));
  const { hanvietData } = await import(pathToFileURL(join(nm, 'hanviet-pinyin-words/src/hanvietData.js')));
  const known = (c) => new Set([...(K.get(c)?.readings.vietnam || []), ...(getVietnameseReadings(c.codePointAt(0)) || []), ...Object.values(hanvietData[c] || {}).flat()].flatMap((x) => x.split(/[,/ ]+/)).map(norm));
  const mine = new Map(list.map((r) => [r[0], norm(r[1])]));
  let bad = 0;
  const say = (...x) => ((bad += 1), console.log(...x));
  for (const [c, am, on, , vd, han] of list) {
    if (am && !known(c).has(norm(am))) say('âm chưa thấy trong từ điển:', c, am, [...known(c)].join(' '));
    const ons = (K.get(c)?.readings.ja_on || []).map((x) => x.replace(/[.-]/g, ''));
    for (const o of on ? on.split('・') : []) if (!ons.includes(o)) say('âm On chưa thấy trong từ điển:', c, o, ons.join(' '));
    if (!vd) continue;
    const syl = vd.split(' ');
    [...han].forEach((h, i) => h !== '?' && !known(h).has(norm(syl[i])) && mine.get(h) !== norm(syl[i]) && say('từ ví dụ:', c, vd, han, h));
  }
  // Bốn chỗ đã xem: 予 là 豫 (dự), 払 là 拂 (phất), 条 là 條 (điều), 中 đọc じゅう trong 今日中.
  console.log(`Đối chiếu ${list.length} chữ, ${bad} chỗ cần xem lại bằng mắt (4 chỗ đã biết là đúng)`);

  const { TAILS, tailOf } = await import('../js/han.js');
  const seen = new Map();
  for (const k of K.values()) {
    if (!(k.grade <= 8) || !k.readings.vietnam?.length || !k.readings.ja_on?.length) continue;
    const t = tailOf(k.readings.vietnam[0]);
    if (!t) continue;
    const s = seen.get(t) || seen.set(t, [0, 0]).get(t);
    s[1]++;
    if (k.readings.ja_on.some((o) => t.fits(o.replace(/[.-]/g, '')))) s[0]++;
  }
  for (const t of TAILS) console.log(`đuôi ${t.vi} → ${t.ja}: ${seen.get(t).join('/')} = ${Math.round((seen.get(t)[0] / seen.get(t)[1]) * 100)}%, app đang ghi ${t.pct}%`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = rows();
  writeFileSync(OUT, build(list));
  console.log(`✓ ${OUT}: ${list.length} chữ`);
  if (process.argv[2] && existsSync(process.argv[2])) await check(list, resolve(process.argv[2]));
}
