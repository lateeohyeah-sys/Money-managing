// Những chữ Nhật thật sự có trong app. tools/make-fonts.mjs cắt font theo danh sách này;
// tests/static.test.js kiểm tra font đã đủ chữ (thêm câu có chữ mới thì chạy lại make-fonts).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const JS = join(dirname(fileURLToPath(import.meta.url)), '..', 'js');
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i));
const ASCII = range(0x20, 0x7e);
const KANA = [...range(0x3041, 0x3094), ...range(0x30a1, 0x30fa), 'ー', '・', '「', '」', '、', '。', '〜', '々', '…', '？', '！', '（', '）', '：'];

/** Chữ cho font thân bài (Zen Maru Gothic): mọi chữ Hán, kana, dấu câu Nhật có trong mã nguồn. */
export function textGlyphs() {
  const set = new Set([...ASCII, ...KANA]);
  for (const p of walk(JS)) for (const ch of readFileSync(p, 'utf8')) if (/[\p{Script=Han}\u3000-\u30ff\uff00-\uffef①-⑳○×]/u.test(ch)) set.add(ch);
  return [...set].sort();
}

/** Chữ cho font bút lông (Yuji Syuku): kana gợi ý đầu và các con dấu. */
export const BRUSH = '仕事札承認検済合格新人先輩主任係長課長部長社長会長勝負引分日報お手つき空札辞令命貴殿一二三四五六七八九十月年階かるた株式会社';
export const brushGlyphs = () => [...new Set([...range(0x3041, 0x3093), 'ー', ...BRUSH])].sort();
