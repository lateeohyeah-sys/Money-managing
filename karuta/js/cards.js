// Tra cứu dữ liệu tĩnh: thẻ, tầng, câu ghép, tình huống.
import { CARDS } from './data/the.js';
import { SETS, SITUATIONS } from './data/bo.js';
import { FLOORS } from './data/lo-trinh.js';
import { CONFUSABLES } from './data/phan-biet.js';
import { SKY } from './data/mau.js';
import { plain } from './text.js';

export { CARDS, SETS, SITUATIONS, FLOORS, CONFUSABLES };

export const TOTAL = CARDS.length;
export const card = (n) => CARDS[n - 1];
export const setOf = (n) => SETS[Math.ceil(n / 10) - 1];
export const isPattern = (n) => card(n).k === 'p';
export const jpOf = (n) => plain(card(n).jp);
export const shortVi = (n) => card(n).sv || card(n).vi;
// Hình của PDF có sẵn chữ Nhật của đáp án. Mỗi hình có thêm một bản đã xoá chữ (img/che-…), dùng lúc đang hỏi.
export const WORDY_ART = [12, 23, 27, 34, 40, 46, 77, 107, 111, 141, 149];
export const imgOf = (n, asking = false) => `img/${asking && WORDY_ART.includes(n) ? 'che-' : ''}${String(n).padStart(3, '0')}.webp`;
export const skyOf = (n) => SKY[n - 1];
/** Trang của thẻ trong file PDF gốc. */
export const pdfPage = (n) => 7 + 14 * (setOf(n).n - 1) + ((n - 1) % 10);

/** Câu chính của thẻ, viết liền có furigana: mẫu câu dùng sj, từ dùng ex. */
export const mainJp = (n) => (isPattern(n) ? card(n).sj.map(([, t]) => t).join('') : card(n).ex[0]);
export const mainVi = (n) => (isPattern(n) ? card(n).st.map(([, t]) => t).join('') : card(n).ex[1]);

/** Các câu phụ của thẻ: thay ruột (mẫu câu) hoặc hay đi với (từ), kèm mã giọng đọc. */
export function extras(n) {
  const c = card(n);
  if (c.k === 'p') return c.alt.map(([jp, vi], i) => ({ id: `a${n}_${i}`, jp, vi }));
  const list = c.col.map(([jp, vi], i) => ({ id: `c${n}_${i}`, jp, vi }));
  if (c.ant) list.push({ id: `o${n}`, jp: c.ant[0], vi: c.ant[1], ant: true });
  return list;
}

/** Tầng theo cách sắp đang chọn: 'mix' = lộ trình trộn, 'pdf' = đúng thứ tự 15 bộ. */
export function floorsBy(order) {
  if (order !== 'pdf') return FLOORS;
  return SETS.map((s) => ({ title: s.title, combo: s.n, cards: Array.from({ length: 10 }, (_, i) => (s.n - 1) * 10 + i + 1) }));
}

export const comboOf = (id) => SETS[Number(id.slice(1)) - 1].combo;
export const sceneOf = (id) => SITUATIONS[Number(id.slice(1)) - 1];
