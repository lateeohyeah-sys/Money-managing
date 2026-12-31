// Tra cứu dữ liệu tĩnh: thẻ, tầng, câu ghép, tình huống.
import { CARDS as OFFICE } from './data/the.js';
import { SETS as OFFICE_SETS, SITUATIONS as OFFICE_SITUATIONS } from './data/bo.js';
import { THOAI } from './data/thoai.js';
import { THOAI_SETS, THOAI_SITUATIONS } from './data/thoai-bo.js';
import { EASY } from './data/de-hon.js';
import { FLOORS } from './data/lo-trinh.js';
import { CONFUSABLES } from './data/phan-biet.js';
import { SKY } from './data/mau.js';
import { plain } from './text.js';

// Hai bộ thẻ nối nhau: 1–150 công sở (57 câu từ PDF, 93 câu app chọn thay các câu ít ai nói), từ 151 là lời thoại trong truyện Người Trong Giang Hồ.
export const CARDS = [...OFFICE, ...THOAI];
export const SETS = [...OFFICE_SETS, ...THOAI_SETS];
export const SITUATIONS = [...OFFICE_SITUATIONS, ...THOAI_SITUATIONS];
export { FLOORS, CONFUSABLES };

export const TOTAL = CARDS.length;
export const OFFICE_TOTAL = OFFICE.length;
export const STORY_TOTAL = THOAI.length;
/** Thẻ lời thoại trong truyện? */
export const isStory = (n) => n > OFFICE.length;
export const card = (n) => CARDS[n - 1];
export const setOf = (n) => SETS[Math.ceil(n / 10) - 1];
export const isPattern = (n) => card(n).k === 'p';
export const jpOf = (n) => plain(card(n).jp);
export const shortVi = (n) => card(n).sv || card(n).vi;
// Hình của PDF có sẵn chữ Nhật của đáp án. Mỗi hình có thêm một bản đã xoá chữ (img/che-…), dùng lúc đang hỏi.
export const WORDY_ART = [12, 23, 27, 40, 46, 141];
/** Hình vẽ lại thì mang tên mới (153-2.webp): máy cất hình theo tên, trùng tên là cứ thấy hình cũ. */
export const imgOf = (n, asking = false) => `img/${asking && WORDY_ART.includes(n) ? 'che-' : ''}${String(n).padStart(3, '0')}${card(n).art ? `-${card(n).art}` : ''}.webp`;
export const skyOf = (n) => SKY[n - 1];
/** Trang của thẻ trong file PDF gốc (chỉ có với thẻ công sở). */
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

/** Cùng ý với câu chính, nói bằng từ dễ hơn. Mặt thẻ vốn đã là câu hằng ngày thì không có. */
export const easyOf = (n) => (EASY[n] ? { id: `d${n}`, jp: EASY[n][0], vi: EASY[n][1] } : null);

/** Mười thẻ của một bộ, theo số thẻ. */
export const cardsOf = (s) => Array.from({ length: 10 }, (_, i) => (s.n - 1) * 10 + i + 1);
/** `order` của bộ (nếu có): thứ tự học, để hai thẻ dễ lẫn không vào cùng một nhóm năm thẻ mới. */
const floorOf = (s) => ({ title: s.title, combo: s.n, cards: s.order || cardsOf(s) });
/** Các tầng của bộ lời thoại: mỗi bộ một tầng, đi theo mạch truyện. */
export const STORY_FLOORS = THOAI_SETS.map(floorOf);
/** Mọi tầng, từ dưới lên. 'mix' = 15 tầng công sở theo lộ trình trộn, 'pdf' = đúng thứ tự 15 bộ; bên trên là các tầng của truyện. */
export const floorsBy = (order) => [...(order === 'pdf' ? OFFICE_SETS.map(floorOf) : FLOORS), ...STORY_FLOORS];

export const comboOf = (id) => SETS[Number(id.slice(1)) - 1].combo;
export const sceneOf = (id) => SITUATIONS[Number(id.slice(1)) - 1];
