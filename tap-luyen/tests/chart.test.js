import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axisOf, niceStep, sparkline } from '../js/chart.js';

test('trục biểu đồ: vạch tròn số, ít vạch, luôn chứa đủ dữ liệu và vạch mục tiêu', () => {
  for (const [values, o] of [
    [[2, 3, 3, 5], { goal: 5 }],
    [[1], {}],
    [[0], {}],
    [[1, 2, 1], { goal: 3 }],
    [[15, 18, 21], { zero: false }],
    [[6, 6.5, 7], { zero: false }],
    [[2], { zero: false }],
    [[30, 45, 60], {}],
    [[8, 12, 25], { goal: 5 }],
    [[180, 240], {}],
  ]) {
    const a = axisOf(values, o);
    const label = JSON.stringify([values, o, a]);
    assert.ok(a.ticks.length >= 2 && a.ticks.length <= 6, label);
    assert.ok(a.lo <= Math.min(...values) && a.hi >= Math.max(...values, o.goal ?? 0), label);
    assert.ok(a.lo >= 0, label);
    if (o.zero !== false) {
      assert.equal(a.lo, 0, label);
      assert.ok(a.ticks.every(Number.isInteger), label); // giây và số lần không có vạch lẻ
    }
  }
  assert.equal(niceStep(30), 10);
  assert.equal(niceStep(6), 2);
});

test('đường nhỏ: cần từ hai buổi, chỉ lấy 12 buổi gần nhất', () => {
  assert.equal(sparkline([]), '');
  assert.equal(sparkline([4]), '');
  assert.match(sparkline([4, 4]), /^<svg class="spark"/);
  const path = sparkline(Array.from({ length: 40 }, (_, i) => i)).match(/ d="([^"]+)"/)[1];
  assert.equal(path.match(/[ML]/g).length, 12);
});
