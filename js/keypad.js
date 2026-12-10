// Bàn phím nhập tiền có cộng / trừ / nhân / chia.

import { esc, yen } from './util.js';
import { evalAmount, previewAmount, hasOperator, prettyExpr } from './expr.js';
import { I } from './icons.js';
import { openSheet } from './ui.js';

const OPS = ['+', '-', '*', '/'];

export function keypadHTML() {
  const k = (v, label, cls = '') => `<button type="button" class="key ${cls}" data-key="${v}" aria-label="${esc(label)}">${label}</button>`;
  return `<div class="keypad" data-nodrag>
    ${k('7', '7')}${k('8', '8')}${k('9', '9')}${k('/', '÷', 'op')}
    ${k('4', '4')}${k('5', '5')}${k('6', '6')}${k('*', '×', 'op')}
    ${k('1', '1')}${k('2', '2')}${k('3', '3')}${k('-', '−', 'op')}
    ${k('000', '000')}${k('0', '0')}<button type="button" class="key fn" data-key="back" aria-label="Xoá (giữ để xoá hết)">${I.backspace}</button>${k('+', '+', 'op')}
  </div>`;
}

export function displayHTML() {
  return `<div class="amount-display" data-drag>
    <div class="amount-expr" aria-live="polite"></div>
    <div class="amount-main"><span class="amount-value">¥0</span></div>
  </div>`;
}

/** Điều khiển việc nhập: liên kết khu hiển thị và bàn phím. */
export class AmountInput {
  constructor({ display, keypad, initial = '', allowNegative = false, onChange = () => {} }) {
    this.display = display;
    this.keypad = keypad;
    this.allowNegative = allowNegative;
    this.onChange = onChange;
    this.expr = initial ? String(initial) : '';
    this.fresh = !!this.expr; // giá trị có sẵn: gõ số mới sẽ thay thế, gõ phép tính sẽ tiếp nối
    this.exprEl = display.querySelector('.amount-expr');
    this.valueEl = display.querySelector('.amount-value');
    this.bind();
    this.render();
  }

  bind() {
    let holdTimer = null;
    let held = false;
    this.keypad.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (!b) return;
      if (held) {
        held = false;
        return;
      }
      this.press(b.dataset.key);
    });
    // Giữ nút xoá để xoá hết
    this.keypad.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-key="back"]');
      if (!b) return;
      held = false;
      holdTimer = setTimeout(() => {
        held = true;
        this.press('clear');
      }, 550);
    });
    const cancel = () => clearTimeout(holdTimer);
    this.keypad.addEventListener('pointerup', cancel);
    this.keypad.addEventListener('pointercancel', cancel);
    this.keypad.addEventListener('pointerleave', cancel);
  }

  press(key) {
    if (this.fresh) {
      this.fresh = false;
      if (/^\d$/.test(key) || key === '000') this.expr = '';
    }
    let s = this.expr;
    const last = s.slice(-1);
    const token = (s.match(/(\d+)$/) || [, ''])[1];
    if (/^\d$/.test(key)) {
      if (token === '0') s = s.slice(0, -1);
      if (token.length >= 11) return this.shake();
      s += key;
    } else if (key === '000') {
      if (!token || /^0+$/.test(token) || token.length > 8) return this.shake();
      s += '000';
    } else if (OPS.includes(key)) {
      if (!s) {
        if (key === '-' && this.allowNegative) s = '-';
        else return this.shake();
      } else if (OPS.includes(last)) {
        if (s.length === 1) return; // chỉ có dấu "-" ở đầu
        s = s.slice(0, -1) + key;
      } else s += key;
    } else if (key === 'back') {
      s = s.slice(0, -1);
    } else if (key === 'clear') {
      s = '';
    }
    if (s.length > 60) return this.shake();
    this.expr = s;
    this.render();
    this.onChange(this.preview());
  }

  shake() {
    this.display.classList.remove('shake');
    // eslint-disable-next-line no-unused-expressions
    this.display.offsetWidth;
    this.display.classList.add('shake');
  }

  preview() {
    return previewAmount(this.expr);
  }

  /** Kết quả cuối cùng (đã kiểm tra). */
  result(opts = {}) {
    return evalAmount(this.expr, { allowNegative: this.allowNegative, ...opts });
  }

  set(value) {
    this.expr = value ? String(value) : '';
    this.fresh = false;
    this.render();
  }

  /** Thay biểu thức bằng kết quả (sau khi bấm Lưu/Xong). */
  collapse() {
    const p = this.preview();
    if (p !== null && hasOperator(this.expr)) this.set(p);
  }

  render() {
    const p = this.preview();
    const showExpr = hasOperator(this.expr) || /[+\-*/]$/.test(this.expr);
    this.exprEl.textContent = showExpr ? prettyExpr(this.expr) : '';
    this.exprEl.classList.toggle('error', p === null);
    if (p === null) {
      this.valueEl.textContent = 'Lỗi phép tính';
      this.valueEl.classList.add('muted');
    } else {
      this.valueEl.textContent = yen(p);
      this.valueEl.classList.toggle('muted', !this.expr);
    }
    // Co chữ khi số quá dài
    const len = this.valueEl.textContent.length;
    this.valueEl.style.fontSize = len > 13 ? '34px' : len > 10 ? '42px' : '';
  }

  /** Hỗ trợ bàn phím vật lý (khi thử trên máy tính). */
  handleKey(e) {
    const map = { '*': '*', x: '*', '/': '/', '+': '+', '-': '-', Backspace: 'back', Delete: 'clear', Escape: null };
    if (/^\d$/.test(e.key)) this.press(e.key);
    else if (map[e.key]) this.press(map[e.key]);
    else return false;
    e.preventDefault();
    return true;
  }
}

/** Mở bàn phím để nhập một số tiền (dùng cho ngân sách, số dư, mục tiêu...). */
export function pickAmount({ title, initial = 0, allowZero = true, allowNegative = false, hint = '' }) {
  return new Promise((resolve) => {
    let result = null;
    const s = openSheet({
      title,
      className: 'sheet-amount',
      body: `${displayHTML()}${hint ? `<p class="hint center">${esc(hint)}</p>` : ''}${keypadHTML()}
        <div class="sheet-actions"><button type="button" class="btn primary block" data-done>Xong</button></div>`,
      onClose: () => {
        document.removeEventListener('keydown', onKey);
        resolve(result);
      },
    });
    const input = new AmountInput({
      display: s.body.querySelector('.amount-display'),
      keypad: s.body.querySelector('.keypad'),
      initial: initial ? String(initial) : '',
      allowNegative,
    });
    const done = () => {
      if (!input.expr && allowZero) {
        result = 0;
        return s.close();
      }
      const r = input.result({ allowZero });
      if (!r.ok) {
        input.shake();
        input.exprEl.textContent = r.error;
        input.exprEl.classList.add('error');
        return;
      }
      result = r.value;
      s.close();
    };
    s.body.querySelector('[data-done]').addEventListener('click', done);
    function onKey(e) {
      if (e.key === 'Enter') return done();
      input.handleKey(e);
    }
    document.addEventListener('keydown', onKey);
  });
}
