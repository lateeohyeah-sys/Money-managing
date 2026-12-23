// Lịch Nhật: ngày lễ, loại ngày chạy tàu. Mọi thứ theo giờ Tokyo (không có giờ mùa hè).
export const WEEKDAY = 1, SATURDAY = 2, HOLIDAY = 4;
const DAY = 86400000;
export const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const addDays = (s, n) => new Date(utc(s) + n * DAY).toISOString().slice(0, 10);
export const weekday = s => new Date(utc(s)).getUTCDay(); // 0 = chủ nhật
// bây giờ ở Tokyo: {date, min}
export function tokyoNow(t = Date.now()) { const d = new Date(t + 9 * 3600000); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }

const nth = (y, m, w, n) => { const f = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + (w - f + 7) % 7 + (n - 1) * 7; };
// công thức xuân phân/thu phân dùng tới năm 2099 (国立天文台 công bố hằng năm; công thức cho kết quả trùng khớp)
const spring = y => Math.floor(20.8431 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
const autumn = y => Math.floor(23.2488 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
const cache = new Map();
export function holidays(y) {
  if (cache.has(y)) return cache.get(y);
  const H = new Map(), add = (m, d, n) => H.set(ymd(y, m, d), n);
  add(1, 1, '元日'); add(1, nth(y, 1, 1, 2), '成人の日'); add(2, 11, '建国記念の日'); add(2, 23, '天皇誕生日'); add(3, spring(y), '春分の日'); add(4, 29, '昭和の日');
  add(5, 3, '憲法記念日'); add(5, 4, 'みどりの日'); add(5, 5, 'こどもの日'); add(7, nth(y, 7, 1, 3), '海の日'); add(8, 11, '山の日'); add(9, nth(y, 9, 1, 3), '敬老の日'); add(9, autumn(y), '秋分の日');
  add(10, nth(y, 10, 1, 2), 'スポーツの日'); add(11, 3, '文化の日'); add(11, 23, '勤労感謝の日');
  for (const d of [...H.keys()].sort()) { // 振替休日: lễ rơi vào chủ nhật → ngày kế tiếp không phải lễ
    if (weekday(d) === 0) { let e = addDays(d, 1); while (H.has(e)) e = addDays(e, 1); H.set(e, '振替休日'); }
  }
  for (const d of [...H.keys()].sort()) { const e = addDays(d, 2), m = addDays(d, 1); if (H.has(e) && !H.has(m) && weekday(m) !== 0) H.set(m, '国民の休日'); }
  cache.set(y, H); return H;
}
export const holidayName = s => holidays(+s.slice(0, 4)).get(s) || null;
/* Loại ngày chạy tàu. Cuối năm–đầu năm (30/12–3/1) đa số hãng chạy lịch ngày nghỉ:
   trả note 'yearend' để giao diện nhắc kiểm tra thông báo của hãng. */
export function serviceDay(s) {
  const md = s.slice(5), h = holidayName(s), w = weekday(s);
  if (md >= '12-30' || md <= '01-03') return { bit: HOLIDAY, note: 'yearend', holiday: h };
  if (h) return { bit: HOLIDAY, holiday: h };
  return { bit: w === 0 ? HOLIDAY : w === 6 ? SATURDAY : WEEKDAY, holiday: null };
}
// giờ đồng hồ trước 3:00 thuộc ngày khai thác hôm trước (1:10 → 25:10)
export const serviceTime = (date, min) => min < 180 ? { date: addDays(date, -1), min: min + 1440 } : { date, min };
export const hm = t => { const m = ((t % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
