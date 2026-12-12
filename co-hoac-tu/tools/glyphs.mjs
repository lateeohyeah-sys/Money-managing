// Các chữ Hán được vẽ bằng font Hán riêng (fonts/serif-tc.woff2): tên Hán, chữ triện, tên bang.
// tools/make-fonts.mjs cắt font theo danh sách này; tests/data.test.js kiểm tra font đã đủ chữ.
import { CHARACTERS } from '../js/data/index.js';
import { FACTIONS, COMIC } from '../js/data/the-gioi.js';

export function serifGlyphs() {
  const text = [
    COMIC.zh,
    ...Object.values(FACTIONS).map((f) => f.zh),
    ...CHARACTERS.flatMap((c) => [c.zh, c.sc, c.seal]),
  ].join('');
  const set = new Set();
  for (const ch of text) if (/\p{Script=Han}/u.test(ch)) set.add(ch);
  return [...set].sort();
}
