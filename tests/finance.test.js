import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/finance.js';
import { addDays, diffDays, isValidKey } from '../js/util.js';

const tx = (o) => ({ id: Math.random().toString(36).slice(2), note: '', ...o });

test('kỳ tháng theo lịch và theo ngày nhận lương', () => {
  assert.deepEqual(F.periodFor('2026-12-09', 1), { start: '2026-12-01', end: '2026-12-31' });
  assert.deepEqual(F.periodFor('2026-02-15', 1), { start: '2026-02-01', end: '2026-02-28' });
  assert.deepEqual(F.periodFor('2028-02-15', 1), { start: '2028-02-01', end: '2028-02-29' });
  // Lương ngày 25
  assert.deepEqual(F.periodFor('2026-12-09', 25), { start: '2026-11-25', end: '2026-12-24' });
  assert.deepEqual(F.periodFor('2026-12-25', 25), { start: '2026-12-25', end: '2027-01-24' });
  assert.deepEqual(F.periodFor('2027-01-03', 25), { start: '2026-12-25', end: '2027-01-24' });
  // Dịch kỳ
  assert.deepEqual(F.shiftPeriod({ start: '2026-12-01', end: '2026-12-31' }, -1, 1), { start: '2026-11-01', end: '2026-11-30' });
  assert.deepEqual(F.shiftPeriod({ start: '2026-12-01', end: '2026-12-31' }, 1, 1), { start: '2027-01-01', end: '2027-01-31' });
  assert.deepEqual(F.shiftPeriod({ start: '2026-11-25', end: '2026-12-24' }, -11, 25), { start: '2025-12-25', end: '2026-01-24' });
  assert.equal(F.periodLabel(F.periodFor('2026-12-09', 25), 25).title, 'Tháng 12/2026');
});

test('tiện ích ngày', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(diffDays('2026-12-09', '2026-12-31'), 22);
  assert.equal(isValidKey('2026-02-29'), false);
  assert.equal(isValidKey('2028-02-29'), true);
  assert.equal(isValidKey('2026-13-01'), false);
});

test('chuyển tiền nội bộ không bị tính trùng vào thu/chi', () => {
  const accounts = [
    { id: 'cash', initialBalance: 10000 },
    { id: 'bank', initialBalance: 200000 },
    { id: 'card', initialBalance: 0 },
    { id: 'suica', initialBalance: 0 },
  ];
  const txs = [
    tx({ type: 'income', amount: 250000, accountId: 'bank', categoryId: 'salary', date: '2026-12-01' }),
    tx({ type: 'transfer', amount: 30000, accountId: 'bank', toAccountId: 'cash', date: '2026-12-02' }), // rút ATM
    tx({ type: 'transfer', amount: 5000, accountId: 'cash', toAccountId: 'suica', date: '2026-12-02' }), // nạp Suica
    tx({ type: 'expense', amount: 1200, accountId: 'suica', categoryId: 'train', date: '2026-12-03' }),
    tx({ type: 'expense', amount: 8000, accountId: 'card', categoryId: 'shop', date: '2026-12-04' }), // quẹt thẻ
    tx({ type: 'transfer', amount: 8000, accountId: 'bank', toAccountId: 'card', date: '2026-12-10' }), // trả nợ thẻ
  ];
  const p = { start: '2026-12-01', end: '2026-12-31' };
  const t = F.totals(txs, p);
  assert.equal(t.income, 250000);
  assert.equal(t.expense, 9200); // chỉ 1.200 + 8.000, không tính chuyển khoản / trả thẻ
  assert.equal(t.net, 240800);
  const b = F.accountBalances(accounts, txs);
  assert.equal(b.get('cash'), 10000 + 30000 - 5000);
  assert.equal(b.get('bank'), 200000 + 250000 - 30000 - 8000);
  assert.equal(b.get('card'), 0); // đã trả hết nợ
  assert.equal(b.get('suica'), 3800);
  // Tổng tài sản chỉ thay đổi bởi thu − chi
  assert.equal(F.netWorth(accounts, b), 210000 + 250000 - 9200);
});

test('ngày phát sinh khoản định kỳ', () => {
  const monthly31 = { freq: 'monthly', startDate: '2026-01-31' };
  assert.deepEqual(F.occurrences(monthly31, '2026-01-01', '2026-04-30'), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  const weekly = { freq: 'weekly', startDate: '2026-12-01' };
  assert.deepEqual(F.occurrences(weekly, '2026-12-05', '2026-12-31'), ['2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29']);
  const yearly = { freq: 'yearly', startDate: '2024-02-29' };
  assert.deepEqual(F.occurrences(yearly, '2024-01-01', '2028-12-31'), ['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  const ended = { freq: 'monthly', startDate: '2026-01-10', endDate: '2026-03-10' };
  assert.deepEqual(F.occurrences(ended, '2026-01-01', '2026-12-31'), ['2026-01-10', '2026-02-10', '2026-03-10']);
});

test('tự ghi khoản định kỳ không bị lặp', () => {
  let rule = { id: 'r', active: true, freq: 'monthly', startDate: '2026-10-27', lastPosted: null };
  let due = F.duePostings(rule, '2026-12-09');
  assert.deepEqual(due.dates, ['2026-10-27', '2026-11-27']);
  rule = { ...rule, lastPosted: due.lastPosted };
  assert.equal(rule.lastPosted, '2026-12-09');
  assert.deepEqual(F.duePostings(rule, '2026-12-09').dates, []); // mở app lần nữa: không ghi lại
  assert.deepEqual(F.duePostings(rule, '2026-12-27').dates, ['2026-12-27']);
  // Quy tắc bắt đầu trong tương lai
  const fut = { active: true, freq: 'monthly', startDate: '2026-12-27', lastPosted: null };
  assert.deepEqual(F.duePostings(fut, '2026-12-09'), { dates: [], lastPosted: null });
  // Sắp tới trong kỳ
  const up = F.upcomingRecurring([{ ...fut, type: 'expense', amount: 70000 }], '2026-12-09', '2026-12-31');
  assert.equal(up.length, 1);
  assert.equal(up[0].date, '2026-12-27');
  // Tạm dừng
  assert.deepEqual(F.duePostings({ ...rule, active: false }, '2027-03-01').dates, []);
});

test('hạn mức mỗi ngày: trừ khoản cố định sắp tới và cập nhật sau khi nhập chi tiêu', () => {
  const period = { start: '2026-12-01', end: '2026-12-31' };
  const today = '2026-12-09';
  const rules = [{ id: 'rent', active: true, type: 'expense', amount: 70000, freq: 'monthly', startDate: '2026-11-27', lastPosted: '2026-12-09' }];
  const txs = [
    tx({ type: 'expense', amount: 60000, date: '2026-12-05', categoryId: 'food', accountId: 'a' }),
    tx({ type: 'transfer', amount: 99999, date: '2026-12-06', accountId: 'a', toAccountId: 'b' }), // không ảnh hưởng
    tx({ type: 'expense', amount: 1500, date: today, categoryId: 'food', accountId: 'a' }),
    tx({ type: 'expense', amount: 5000, date: '2026-11-30', categoryId: 'food', accountId: 'a' }), // kỳ trước
  ];
  const d = F.dailyPlan({ budget: 200000, period, today, txs, rules });
  assert.equal(d.daysLeft, 23);
  assert.equal(d.upcomingFixed, 70000);
  assert.equal(d.todayAllowance, Math.floor(70000 / 23)); // 3043
  assert.equal(d.todayLeft, 3043 - 1500);
  assert.equal(d.perDayAfter, Math.floor(68500 / 22)); // 3113
  assert.equal(d.remaining, 200000 - 61500);
  assert.equal(d.overBudget, false);

  // Nhập thêm chi tiêu hôm nay -> "từ mai mỗi ngày" giảm, hạn mức hôm nay giữ nguyên
  const d2 = F.dailyPlan({ budget: 200000, period, today, txs: [...txs, tx({ type: 'expense', amount: 6000, date: today })], rules });
  assert.equal(d2.todayAllowance, d.todayAllowance);
  assert.equal(d2.todayLeft, 3043 - 7500);
  assert.equal(d2.perDayAfter, Math.floor(62500 / 22));

  // Ngày cuối kỳ
  const last = F.dailyPlan({ budget: 1000, period, today: '2026-12-31', txs: [], rules: [] });
  assert.equal(last.daysLeft, 1);
  assert.equal(last.todayAllowance, 1000);
  assert.equal(last.perDayAfter, null);

  // Vượt ngân sách
  const over = F.dailyPlan({ budget: 50000, period, today, txs, rules });
  assert.equal(over.overBudget, true);
  assert.equal(over.todayAllowance, 0);
  assert.equal(over.perDayAfter, 0);
});

test('ngân sách theo kế hoạch: thu nhập − tiết kiệm', () => {
  assert.deepEqual(F.planBudget({ expectedIncome: 250000, savingsTarget: 50000 }, 0, 0), {
    incomeBasis: 250000, savingsTarget: 50000, budget: 200000, source: 'plan',
  });
  assert.equal(F.planBudget({ expectedIncome: 0, savingsTarget: 50000 }, 180000, 20000).budget, 150000);
  assert.equal(F.planBudget({ expectedIncome: 0, savingsTarget: 50000 }, 0, 0), null);
});

test('dự báo cuối tháng không nhân tiền nhà theo số ngày', () => {
  const period = { start: '2026-12-01', end: '2026-12-31' };
  const today = '2026-12-10'; // đã qua 10 ngày, còn 21 ngày sau hôm nay
  const catMap = new Map([['rent', { fixed: true }], ['food', { fixed: false }]]);
  const txs = [
    tx({ type: 'expense', amount: 70000, date: '2026-12-01', categoryId: 'rent' }),
    tx({ type: 'expense', amount: 20000, date: '2026-12-05', categoryId: 'food' }),
    tx({ type: 'income', amount: 260000, date: '2026-12-01', categoryId: 'salary' }),
  ];
  const rules = [{ active: true, type: 'expense', amount: 8000, freq: 'monthly', startDate: '2026-11-20', lastPosted: today }];
  const f = F.forecast({ settings: { expectedIncome: 250000 }, period, today, txs, rules, catMap });
  assert.equal(f.pace, 2000); // 20.000 / 10 ngày
  assert.equal(f.projectedSpend, 70000 + 20000 + 2000 * 21 + 8000); // 140.000
  assert.equal(f.projectedIncome, 260000); // thực tế lớn hơn dự kiến
  assert.equal(f.projectedLeft, 120000);
});

test('cảnh báo ngân sách danh mục', () => {
  const p = { start: '2026-12-01', end: '2026-12-31' };
  const cats = [
    { id: 'food', kind: 'expense', budget: 40000 },
    { id: 'fun', kind: 'expense', budget: 10000 },
    { id: 'shop', kind: 'expense', budget: 20000 },
    { id: 'none', kind: 'expense', budget: 0 },
  ];
  const txs = [
    tx({ type: 'expense', amount: 33000, categoryId: 'food', date: '2026-12-03' }),
    tx({ type: 'expense', amount: 12000, categoryId: 'fun', date: '2026-12-04' }),
    tx({ type: 'expense', amount: 1000, categoryId: 'shop', date: '2026-12-04' }),
    tx({ type: 'expense', amount: 99999, categoryId: 'fun', date: '2026-11-04' }),
  ];
  const s = F.budgetStatuses(cats, txs, p, 0.8);
  assert.deepEqual(s.map((x) => [x.category.id, x.status]), [['fun', 'over'], ['food', 'warn'], ['shop', 'ok']]);
  assert.equal(s[0].left, -2000);
});

test('tỷ lệ tiết kiệm, thiết yếu, so sánh cùng kỳ', () => {
  const p = { start: '2026-12-01', end: '2026-12-31' };
  const catMap = new Map([['food', { essential: true }], ['fun', { essential: false }]]);
  const txs = [
    tx({ type: 'income', amount: 200000, date: '2026-12-01' }),
    tx({ type: 'expense', amount: 30000, categoryId: 'food', date: '2026-12-02' }),
    tx({ type: 'expense', amount: 20000, categoryId: 'fun', date: '2026-12-03' }),
    tx({ type: 'expense', amount: 40000, categoryId: 'fun', date: '2026-11-02' }),
    tx({ type: 'expense', amount: 99000, categoryId: 'fun', date: '2026-11-20' }),
  ];
  assert.equal(F.totals(txs, p).rate, 0.75);
  assert.deepEqual(F.essentialSplit(txs, p, catMap), { essential: 30000, other: 20000, total: 50000 });
  const c = F.sameDayComparison(txs, p, 1, '2026-12-05');
  assert.equal(c.current, 50000);
  assert.equal(c.previous, 40000);
  assert.equal(c.change, 0.25);
  const h = F.history(txs, p, 1, 3);
  assert.deepEqual(h.map((x) => x.expense), [0, 139000, 50000]);
  const ds = F.dailySeries(txs, p);
  assert.equal(ds.length, 31);
  assert.equal(ds[1], 30000);
});

test('tiến độ mục tiêu tiết kiệm', () => {
  const g = F.goalProgress({ target: 300000, saved: 120000, deadline: '2027-06-09' }, new Map(), '2026-12-09');
  assert.equal(g.remaining, 180000);
  assert.equal(g.monthsLeft, 6);
  assert.equal(g.perMonth, 30000);
  assert.equal(g.ratio, 0.4);
  const linked = F.goalProgress({ target: 100000, accountId: 'sav' }, new Map([['sav', 150000]]), '2026-12-09');
  assert.equal(linked.done, true);
  assert.equal(linked.ratio, 1);
});

test('ngày khoản cố định được ghi: hạn mức liên tục, không báo vượt hạn mức hôm nay', () => {
  const period = { start: '2026-12-01', end: '2026-12-31' };
  const catMap = new Map([['rent', { fixed: true }], ['food', { fixed: false }], ['util', { fixed: true }]]);
  const food = tx({ type: 'expense', amount: 2300, date: '2026-12-09', categoryId: 'food' });
  const rule = { id: 'r', active: true, type: 'expense', amount: 70000, freq: 'monthly', startDate: '2026-12-27' };
  // Ngày 26: tiền nhà còn là khoản sắp tới
  const d26 = F.dailyPlan({ budget: 200000, period, today: '2026-12-26', txs: [food], rules: [{ ...rule, lastPosted: '2026-12-26' }], catMap });
  // Ngày 27: tiền nhà đã được tự ghi (recurringId)
  const rent = tx({ type: 'expense', amount: 70000, date: '2026-12-27', categoryId: 'rent', recurringId: 'r' });
  const d27 = F.dailyPlan({ budget: 200000, period, today: '2026-12-27', txs: [food, rent], rules: [{ ...rule, lastPosted: '2026-12-27' }], catMap });
  assert.equal(d26.dailyBase, 127700);
  assert.equal(d27.dailyBase, 127700); // không đổi khi khoản sắp tới chuyển thành đã trả
  assert.equal(d27.spentToday, 0);
  assert.equal(d27.todayAllowance, Math.floor(127700 / 5));
  assert.equal(d27.todayLeft, d27.todayAllowance);
  assert.equal(d27.spent, 72300);
  assert.equal(d27.remaining, 200000 - 72300);
  // Nhập tay hoá đơn điện (danh mục cố định, không có quy tắc): trừ vào ngân sách, chia đều cho các ngày còn lại
  const bill = tx({ type: 'expense', amount: 10000, date: '2026-12-27', categoryId: 'util' });
  const d27b = F.dailyPlan({ budget: 200000, period, today: '2026-12-27', txs: [food, rent, bill], rules: [{ ...rule, lastPosted: '2026-12-27' }], catMap });
  assert.equal(d27b.spentToday, 0);
  assert.equal(d27b.todayAllowance, Math.floor(117700 / 5));
});
