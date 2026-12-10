import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, evalAmount, previewAmount, prettyExpr, hasOperator } from '../js/expr.js';

test('cộng trừ nhân chia đúng thứ tự ưu tiên', () => {
  assert.equal(evaluate('1200+350*2'), 1900);
  assert.equal(evaluate('1000-200-300'), 500);
  assert.equal(evaluate('3500/2'), 1750);
  assert.equal(evaluate('(1000+500)*2'), 3000);
  assert.equal(evaluate('10-2*3+4/2'), 6);
});

test('ký hiệu toán học và định dạng nhập', () => {
  assert.equal(evaluate('1,200 × 3'), 3600);
  assert.equal(evaluate('¥5,000 ÷ 4'), 1250);
  assert.equal(evaluate('2000 − 500'), 1500);
  assert.equal(evaluate('1.000'), 1000); // kiểu Việt Nam
  assert.equal(evaluate('12.500.000'), 12500000);
  assert.equal(evaluate('1.5*2'), 3);
  assert.equal(evaluate('-5+10'), 5);
});

test('số tiền làm tròn đến yên', () => {
  assert.deepEqual(evalAmount('1000/3'), { ok: true, value: 333 });
  assert.deepEqual(evalAmount('2000/3'), { ok: true, value: 667 });
  assert.equal(evalAmount('100-200').ok, false);
  assert.equal(evalAmount('100-200', { allowNegative: true }).value, -100);
  assert.equal(evalAmount('0').ok, false);
  assert.equal(evalAmount('0', { allowZero: true }).ok, true);
});

test('lỗi được bắt, không ném ra ngoài', () => {
  assert.equal(evalAmount('5/0').ok, false);
  assert.equal(evalAmount('5/0').error, 'Không thể chia cho 0');
  assert.equal(evalAmount('').ok, false);
  assert.equal(evalAmount('1++').ok, false);
  assert.equal(evalAmount('alert(1)').ok, false);
  assert.equal(evalAmount('constructor').ok, false);
  assert.equal(evalAmount('(((1)').ok, false);
  assert.equal(evalAmount('999999999999').ok, false); // quá lớn
});

test('xem trước khi đang gõ', () => {
  assert.equal(previewAmount('1200+'), 1200);
  assert.equal(previewAmount('1200+300*'), 1500);
  assert.equal(previewAmount(''), 0);
  assert.equal(hasOperator('1200+3'), true);
  assert.equal(hasOperator('1200'), false);
  assert.equal(prettyExpr('1200+350*2-100/4'), '1,200 + 350 × 2 − 100 ÷ 4');
});
