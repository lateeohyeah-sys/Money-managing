// FSRS-6: mô hình trí nhớ tính xem mỗi thẻ còn nhớ được bao lâu.
// Viết lại gọn từ thuật toán mở của nhóm Open Spaced Repetition, tham số mặc định của họ.
// tests/fsrs.test.js đối chiếu với kết quả của thư viện ts-fsrs 5.4.2.
//
//  s (độ bền): số ngày để khả năng nhớ tụt còn 90%
//  d (độ khó): 1 dễ … 10 khó
//  chấm: 1 quên · 2 ngập ngừng · 3 bật ra · 4 đã biết từ trước

const W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014,
  1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];
const DECAY = -W[20];
const FACTOR = 0.9 ** (1 / DECAY) - 1;
const S_MIN = 0.001;
const S_MAX = 36500;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Khả năng nhớ (0…1) sau `days` ngày với độ bền `s`. */
export const recallChance = (days, s) => (1 + (FACTOR * Math.max(0, days)) / s) ** DECAY;

/** Sau bao nhiêu ngày thì khả năng nhớ tụt còn `keep`. */
export const intervalFor = (s, keep = 0.9) => (s / FACTOR) * (keep ** (1 / DECAY) - 1);

const initD = (g) => W[4] - Math.exp(W[5] * (g - 1)) + 1;

export const first = (g) => ({ s: Math.max(S_MIN, W[g - 1]), d: clamp(initD(g), 1, 10) });

function nextD(d, g) {
  const step = -W[6] * (g - 3);
  const damped = d + (step * (10 - d)) / 9;
  return clamp(W[7] * initD(4) + (1 - W[7]) * damped, 1, 10);
}

/** Trạng thái mới sau một lần ôn cách lần trước `days` ngày. */
export function next({ s, d }, g, days) {
  if (days < 1) {
    // Ôn lại trong cùng ngày: độ bền chỉ nhích nhẹ
    let k = Math.exp(W[17] * (g - 3 + W[18])) * s ** -W[19];
    if (g >= 3) k = Math.max(1, k);
    return { s: clamp(s * k, S_MIN, S_MAX), d: nextD(d, g) };
  }
  const r = recallChance(days, s);
  if (g === 1) {
    const f = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp(W[14] * (1 - r));
    return { s: clamp(Math.min(f, s), S_MIN, S_MAX), d: nextD(d, g) };
  }
  const up =
    Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1);
  return { s: clamp(s * (1 + up), S_MIN, S_MAX), d: nextD(d, g) };
}
