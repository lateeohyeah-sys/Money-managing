// Bộ tính biểu thức cộng/trừ/nhân/chia an toàn — KHÔNG dùng eval().
// Hỗ trợ: + − × ÷ (và * / -), ngoặc đơn, số thập phân, dấu phân cách hàng nghìn.

export const MAX_AMOUNT = 100_000_000_000; // ¥100 tỷ — giới hạn hợp lý

function normalize(src) {
  let s = String(src ?? '')
    .replace(/[×xX＊*]/g, '*')
    .replace(/[÷／/:]/g, '/')
    .replace(/[−–—ー－]/g, '-')
    .replace(/[＋]/g, '+')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[\s¥￥円,，]/g, '');
  // "1.000" hoặc "12.500.000" (kiểu Việt Nam) -> dấu chấm là phân cách hàng nghìn
  s = s.replace(/\d{1,3}(?:\.\d{3})+(?![\d.])/g, (m) => m.replace(/\./g, ''));
  return s;
}

/** Trả về số (có thể lẻ) hoặc ném lỗi nếu biểu thức sai. */
export function evaluate(src) {
  const s = normalize(src);
  if (!s) throw new Error('empty');
  if (s.length > 200) throw new Error('too-long');
  let i = 0;
  let depth = 0;

  function expr() {
    let v = term();
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++];
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term() {
    let v = factor();
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++];
      const r = factor();
      if (op === '/') {
        if (r === 0) throw new Error('div0');
        v /= r;
      } else v *= r;
    }
    return v;
  }
  function factor() {
    if (s[i] === '-') {
      i++;
      return -factor();
    }
    if (s[i] === '+') {
      i++;
      return factor();
    }
    if (s[i] === '(') {
      if (++depth > 20) throw new Error('deep');
      i++;
      const v = expr();
      if (s[i] !== ')') throw new Error('paren');
      i++;
      depth--;
      return v;
    }
    const m = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('syntax');
    i += m[0].length;
    return parseFloat(m[0]);
  }

  const v = expr();
  if (i !== s.length) throw new Error('syntax');
  if (!Number.isFinite(v)) throw new Error('nan');
  return v;
}

/**
 * Tính số tiền (yên, số nguyên). Làm tròn đến 1 yên.
 * @returns {{ok:boolean, value:number, error?:string}}
 */
export function evalAmount(src, { allowNegative = false, allowZero = false } = {}) {
  try {
    const raw = evaluate(src);
    const value = Math.round(raw);
    if (Math.abs(value) > MAX_AMOUNT) return { ok: false, value, error: 'Số tiền quá lớn' };
    if (!allowNegative && value < 0) return { ok: false, value, error: 'Kết quả âm' };
    if (!allowZero && value === 0) return { ok: false, value, error: 'Số tiền phải lớn hơn 0' };
    return { ok: true, value: value === 0 ? 0 : value };
  } catch (e) {
    const map = { div0: 'Không thể chia cho 0', empty: 'Chưa nhập số tiền' };
    return { ok: false, value: 0, error: map[e.message] || 'Phép tính chưa đúng' };
  }
}

/** Xem trước khi đang gõ: bỏ qua phép toán còn dở ở cuối. */
export function previewAmount(src) {
  const s = String(src ?? '').replace(/[+\-−×÷*/.\s]+$/, '');
  if (!s) return 0;
  try {
    return Math.round(evaluate(s));
  } catch {
    return null;
  }
}

export const hasOperator = (src) => /\d\s*[+\-−×÷*/]\s*\d/.test(String(src ?? ''));

/** Hiển thị biểu thức đẹp: 1200+350*2 -> 1,200 + 350 × 2 */
export function prettyExpr(src) {
  return String(src ?? '')
    .replace(/\d+/g, (d) => (d.length > 3 ? Number(d).toLocaleString('ja-JP') : d))
    .replace(/\*/g, ' × ')
    .replace(/\//g, ' ÷ ')
    .replace(/\+/g, ' + ')
    .replace(/([\d)])-/g, '$1 − '); // không dùng lookbehind để tương thích iOS cũ
}
