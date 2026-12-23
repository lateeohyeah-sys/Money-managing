// Tiện ích chung: ngày tháng, định dạng số, escape HTML, ID.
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

// ---------- Định dạng số ----------
const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
export const num = (n) => nf.format(Math.round(Number(n) || 0));
/** Số có phần lẻ, dấu phẩy kiểu Việt Nam: 6,5 */
export const dec = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ',');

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

/** Như esc, thêm dấu cách không ngắt giữa số và đơn vị: "21 cm" không bị tách ra hai dòng. */
export const prose = (s) => esc(s).replace(/(\d) (?=(?:cm|mm|m|kg|L|giây|phút|giờ|tuần|buổi|set|lần|s)(?![\p{L}\d]))/gu, '$1\u00a0');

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

/** Như cleanText nhưng giữ xuống dòng (cho ghi chú dài). */
export function cleanMultiline(s, max) {
  return String(s ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

/**
 * Chỉ nhận link http/https (chặn javascript:, data:, file:…).
 * Trả về link đã chuẩn hoá, '' nếu để trống, hoặc null nếu không hợp lệ.
 */
export function safeLink(s) {
  const v = String(s ?? '').trim();
  if (!v) return '';
  if (v.length > 500 || /\s/.test(v)) return null;
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (!u.hostname || !u.hostname.includes('.') || u.username || u.password) return null;
  return u.href;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
