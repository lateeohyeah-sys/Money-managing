// Ngày học tính từ 4 giờ sáng: học khuya vẫn thuộc về hôm đó. Mỗi ngày là một số nguyên (số ngày từ 1/1/1970).
const START_HOUR = 4;

export function dayOf(ts = Date.now()) {
  const d = new Date(ts - START_HOUR * 3600e3);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
}
const at = (day) => new Date(day * 864e5);
const WEEK = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const WEEK_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const weekday = (day) => WEEK[at(day).getUTCDay()];
export const weekdayShort = (day) => WEEK_SHORT[at(day).getUTCDay()];
/** 0 = thứ hai … 6 = chủ nhật */
export const weekIndex = (day) => (at(day).getUTCDay() + 6) % 7;
export const dayMonth = (day) => `${at(day).getUTCDate()}/${at(day).getUTCMonth() + 1}`;
export const fullDate = (day) => `${weekday(day)}, ${dayMonth(day)}/${at(day).getUTCFullYear()}`;
/** Ngày kiểu Nhật cho con dấu và tờ nhật báo: 2026年12月22日 */
export const jpDate = (day) => `${at(day).getUTCFullYear()}年${at(day).getUTCMonth() + 1}月${at(day).getUTCDate()}日`;
export const isoDay = (day) => at(day).toISOString().slice(0, 10);
