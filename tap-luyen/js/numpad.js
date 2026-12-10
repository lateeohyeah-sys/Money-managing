// Bàn phím số để nhập số cái / số giây / số phút (không bật bàn phím hệ thống).

import { esc, num } from './util.js';
import { I } from './icons.js';
import { openSheet } from './ui.js';

export function numpadHTML() {
  const k = (v, label = v, cls = '', aria = label) =>
    `<button type="button" class="key ${cls}" data-key="${v}" aria-label="${esc(aria)}">${label}</button>`;
  return `<div class="keypad" data-nodrag>
    ${k('1')}${k('2')}${k('3')}
    ${k('4')}${k('5')}${k('6')}
    ${k('7')}${k('8')}${k('9')}
    ${k('clear', 'C', 'fn', 'Xoá hết')}${k('0')}<button type="button" class="key fn" data-key="back" aria-label="Xoá một số">${I.backspace}</button>
  </div>`;
}

/**
 * Điều khiển nhập số. Giá trị có sẵn đang "mới": gõ số sẽ thay thế thay vì viết tiếp.
 * onChange(value, reason) — reason = 'max' khi vượt giới hạn (để rung báo).
 */
export class CountInput {
  constructor({ keypad, initial = null, max = 9999, onChange = () => {} }) {
    this.max = max;
    this.onChange = onChange;
    this.s = initial != null && initial >= 0 ? String(initial) : '';
    this.fresh = this.s !== '';
    keypad.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (b) this.press(b.dataset.key);
    });
  }

  /** null khi chưa nhập gì. */
  get value() {
    return this.s === '' ? null : Number(this.s);
  }

  set(v) {
    this.s = v != null && v >= 0 ? String(v) : '';
    this.fresh = this.s !== '';
    this.onChange(this.value);
  }

  press(k) {
    if (k === 'back') {
      this.s = this.s.slice(0, -1);
    } else if (k === 'clear') {
      this.s = '';
    } else if (/^\d$/.test(k)) {
      const next = (this.fresh ? k : this.s + k).replace(/^0+(?=\d)/, '');
      if (Number(next) > this.max) {
        this.onChange(this.value, 'max');
        return;
      }
      this.s = next;
    } else {
      return;
    }
    this.fresh = false;
    this.onChange(this.value);
  }
}

export function shake(el) {
  el.classList.remove('shake');
  // eslint-disable-next-line no-unused-expressions
  el.offsetWidth;
  el.classList.add('shake');
}

/** Bảng nhập một con số. Trả về Promise<number|null> (null khi đóng mà không chọn). */
export function pickNumber({ title, value = null, min = 0, max = 9999, unit = '', hint = '' }) {
  return new Promise((resolve) => {
    let result = null;
    const s = openSheet({
      title,
      className: 'sheet-num',
      body: `
        <div class="count-display" data-drag>
          <div class="count-value"></div>
          <div class="count-unit">${esc(unit)}</div>
        </div>
        ${hint ? `<p class="hint center">${esc(hint)}</p>` : ''}
        ${numpadHTML()}
        <div class="sheet-actions"><button type="button" class="btn primary block" data-act="ok">Xong</button></div>`,
      onClose: () => resolve(result),
    });
    const disp = s.body.querySelector('.count-display');
    const valEl = s.body.querySelector('.count-value');
    const input = new CountInput({
      keypad: s.body.querySelector('.keypad'),
      initial: value,
      max,
      onChange: (v, why) => {
        if (why === 'max') return shake(disp);
        render(v);
      },
    });
    const render = (v) => {
      valEl.textContent = v == null ? '0' : num(v);
      valEl.classList.toggle('muted', v == null);
    };
    render(input.value);
    s.body.querySelector('[data-act="ok"]').addEventListener('click', () => {
      const v = input.value ?? 0;
      if (v < min) return shake(disp);
      result = v;
      s.close();
    });
  });
}
