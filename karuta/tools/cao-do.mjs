// Tạo js/data/cao-do.js: chỗ lên giọng, xuống giọng của từ và lời thoại (thẻ 51 tới 350), lấy từ cách đọc đã soát trong giong-doc.json.
//   node karuta/tools/cao-do.mjs
// Cách ghi giữ như giong-doc.json: dấu ' đứng sau phách cao cuối cùng, dấu cách chia cụm (kể cả chỗ nghỉ hơi). Chữ thì viết bằng kana của thẻ.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, isPattern } from '../js/cards.js';
import { kana, morae, toHira } from '../js/text.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const OUT = join(HERE, '..', 'js', 'data', 'cao-do.js');
const say = JSON.parse(readFileSync(join(HERE, 'giong-doc.json'), 'utf8'));
// ず và づ đọc như nhau; お kéo dài viết là う, え kéo dài viết là い; trợ từ を は へ đọc お わ え
const same = (a, b) => a === b || a === 'ー' || ['うお', 'いえ', 'をお', 'はわ', 'へえ', 'づず', 'ぢじ'].includes(a + b);

export function build() {
  const list = {};
  for (const c of CARDS) {
    if (isPattern(c.n)) continue;
    const face = morae(kana(c.jp).replace(/[〜、。？\s]/g, ''));
    let at = 0;
    list[c.n] = toHira(say[`h${c.n}`].replace(/[_？]/g, ''))
      .split(/[/、]/)
      .map((phrase) => {
        const high = morae(phrase.split("'")[0]).length;
        const out = morae(phrase.replace("'", '')).map((m) => {
          const f = face[at++];
          if (!f || !same(toHira(f), m)) throw new Error(`Thẻ ${c.n}: mặt thẻ ghi ${f}, giọng đọc ${m}`);
          return f;
        });
        return `${out.slice(0, high).join('')}'${out.slice(high).join('')}`;
      })
      .join(' ');
    if (at !== face.length) throw new Error(`Thẻ ${c.n}: giọng đọc thiếu ${face.slice(at).join('')}`);
  }
  return `// Tạo bởi tools/cao-do.mjs từ tools/giong-doc.json, đừng sửa tay.\n// Dấu ' đứng sau phách cao cuối cùng của mỗi cụm.\nexport const PITCH = ${JSON.stringify(list, null, 1).replace(/"(\d+)": /g, '$1: ')};\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, build());
  console.log('Đã ghi', OUT);
}
