// Toán vector 3D tối giản cho phần dựng hình. X: ra trước (đầu người tập khi planche), Y: lên trên,
// Z: về phía người xem (bên phải của người đang quay mặt về +X). Đơn vị: cm; góc: độ.

export const RAD = Math.PI / 180;
export const sin = (d) => Math.sin(d * RAD);
export const cos = (d) => Math.cos(d * RAD);

export const V = (x = 0, y = 0, z = 0) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a) => {
  const l = len(a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
};
/** a + b·k */
export const along = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Tổ hợp tuyến tính: comb([v1, k1], [v2, k2], …) */
export const comb = (...t) => t.reduce((s, [v, k]) => [s[0] + v[0] * k, s[1] + v[1] * k, s[2] + v[2] * k], [0, 0, 0]);
export const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Quay v quanh trục đơn vị k một góc d (độ), quy tắc bàn tay phải. */
export function rot(v, k, d) {
  if (!d) return v;
  const c = cos(d);
  const s = sin(d);
  const kv = cross(k, v);
  const kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
}

/** Góc (độ) giữa hai vector, 0–180. */
export function angle(a, b) {
  const m = len(a) * len(b);
  if (m < 1e-9) return 0;
  return Math.acos(Math.min(1, Math.max(-1, dot(a, b) / m))) / RAD;
}

/** Góc (độ) của đoạn a→b so với mặt phẳng ngang; dương là đi lên. */
export function pitchOf(a, b) {
  const d = sub(b, a);
  return Math.atan2(d[1], Math.hypot(d[0], d[2])) / RAD;
}

/** Phần của v vuông góc với trục đơn vị k, chuẩn hoá. */
export const perp = (v, k) => norm(along(v, k, -dot(v, k)));
