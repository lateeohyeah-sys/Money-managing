// Tiện ích chung: ngày tháng, định dạng tiền, escape HTML, ID.
// Mọi ngày được lưu dạng chuỗi 'YYYY-MM-DD' theo giờ địa phương của máy.

export const pad = (n) => String(n).padStart(2, '0');

/** Chuỗi ngày 'YYYY-MM-DD' của một Date theo giờ địa phương. */
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return { y, m, d };
}

/** Tạo khoá ngày, tự chuẩn hoá tràn (vd. ngày 32 -> tháng sau). Tính theo UTC để tránh lỗi giờ mùa hè. */
export function keyOf(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(k, n) {
  const { y, m, d } = parseKey(k);
  return keyOf(y, m, d + n);
}

/** Số ngày từ a đến b (b - a). */
export function diffDays(a, b) {
  const A = parseKey(a);
  const B = parseKey(b);
  return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 86400000);
}

/** 0 = Chủ nhật ... 6 = Thứ bảy */
export function weekday(k) {
  const { y, m, d } = parseKey(k);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isValidKey(k) {
  if (typeof k !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  const { y, m, d } = parseKey(k);
  if (y < 1970 || y > 2200 || m < 1 || m > 12 || d < 1) return false;
  return d <= daysInMonth(y, m);
}

export const minKey = (a, b) => (a < b ? a : b);
export const maxKey = (a, b) => (a > b ? a : b);

// ---------- Định dạng ----------
const nf = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 0 });

/** ¥1,234 — số âm dùng dấu trừ "−". sign:true thêm "+" cho số dương. */
export function yen(n, { sign = false } = {}) {
  const r = Math.round(Number(n) || 0);
  const s = r < 0 ? '−' : sign && r > 0 ? '+' : '';
  return `${s}¥${nf.format(Math.abs(r))}`;
}

export function num(n) {
  return nf.format(Math.round(Number(n) || 0));
}

/** Rút gọn cho trục biểu đồ: ¥12k, ¥1.2M */
export function yenShort(n) {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 1e6) return `${s}¥${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (a >= 1e3) return `${s}¥${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${s}¥${Math.round(a)}`;
}

export function pct(ratio, digits = 0) {
  if (!Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toFixed(digits)}%`;
}

export const WD_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const WD_FULL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export function dayLabel(k, today = todayKey()) {
  const dd = diffDays(k, today);
  const { m, d } = parseKey(k);
  if (dd === 0) return 'Hôm nay';
  if (dd === 1) return 'Hôm qua';
  if (dd === -1) return 'Ngày mai';
  const { y } = parseKey(k);
  const ty = parseKey(today).y;
  return `${WD_FULL[weekday(k)]}, ${d}/${m}${y !== ty ? '/' + y : ''}`;
}

export function shortDate(k) {
  const { m, d } = parseKey(k);
  return `${d}/${m}`;
}

export function fullDate(k) {
  const { y, m, d } = parseKey(k);
  return `${d}/${m}/${y}`;
}

// ---------- An toàn ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  const a = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Giới hạn độ dài theo ký tự (grapheme gần đúng) và loại bỏ ký tự điều khiển. */
export function cleanText(s, max) {
  return String(s ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
