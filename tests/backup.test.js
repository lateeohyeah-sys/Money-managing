import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, validateBackup, parseBackupText, parseMergeText, validateMerge, toCSV } from '../js/backup.js';

function sample() {
  return {
    accounts: [
      { id: 'a-cash', name: 'Tiền mặt', type: 'cash', icon: '💴', color: '#2f9e44', initialBalance: 5000, archived: false, order: 1 },
      { id: 'a-bank', name: 'Ngân hàng', type: 'bank', icon: '🏦', color: '#1d4ed8', initialBalance: 100000, archived: false, order: 2 },
    ],
    categories: [
      { id: 'c-food', name: 'Ăn uống', kind: 'expense', icon: '🍜', color: '#f47230', essential: true, fixed: false, budget: 30000 },
      { id: 'i-salary', name: 'Lương', kind: 'income', icon: '💴', color: '#257de0', essential: false, fixed: false, budget: 0 },
    ],
    transactions: [
      { id: 't1', type: 'expense', amount: 1200, accountId: 'a-cash', categoryId: 'c-food', date: '2026-12-01', note: '=HYPERLINK("x")', recurringId: null },
      { id: 't2', type: 'income', amount: 250000, accountId: 'a-bank', categoryId: 'i-salary', date: '2026-12-02', note: '' },
      { id: 't3', type: 'transfer', amount: 20000, accountId: 'a-bank', toAccountId: 'a-cash', categoryId: null, date: '2026-12-03', note: 'Rút "ATM", phí' },
    ],
    recurring: [
      { id: 'r1', type: 'expense', amount: 70000, accountId: 'a-bank', categoryId: 'c-food', freq: 'monthly', startDate: '2026-12-27', active: true, lastPosted: null, note: '' },
    ],
    goals: [{ id: 'g1', name: 'Về Việt Nam', icon: '✈️', color: '#257de0', target: 150000, saved: 20000, deadline: '2027-06-01', accountId: null }],
    settings: { expectedIncome: 250000, savingsTarget: 50000, monthStartDay: 25, theme: 'dark', warnThreshold: 80, lastAccount: { expense: 'a-cash', bogus: 'x' }, lastCategory: { expense: 'nope' } },
  };
}

test('sao lưu rồi khôi phục giữ nguyên dữ liệu', () => {
  const backup = JSON.parse(JSON.stringify(buildBackup(sample())));
  const r = validateBackup(backup);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.summary.transactions, 3);
  assert.equal(r.summary.from, '2026-12-01');
  assert.equal(r.data.settings.monthStartDay, 25);
  assert.deepEqual(r.data.settings.lastAccount, { expense: 'a-cash' }); // khoá lạ bị bỏ
  assert.deepEqual(r.data.settings.lastCategory, {}); // tham chiếu sai bị bỏ
  assert.equal(r.data.transactions[2].categoryId, null);
});

test('từ chối file sai hoặc bị sửa', () => {
  assert.equal(parseBackupText('không phải json').ok, false);
  assert.equal(validateBackup({ app: 'khac', version: 1, data: {} }).ok, false);
  assert.equal(validateBackup({ ...buildBackup(sample()), version: 99 }).ok, false);

  const mutate = (fn) => {
    const b = JSON.parse(JSON.stringify(buildBackup(sample())));
    fn(b.data);
    return validateBackup(b);
  };
  assert.equal(mutate((d) => (d.transactions[0].amount = -5)).ok, false);
  assert.equal(mutate((d) => (d.transactions[0].amount = 1.5)).ok, false);
  assert.equal(mutate((d) => (d.transactions[0].amount = '1200')).ok, false);
  assert.equal(mutate((d) => (d.transactions[0].date = '2026-02-30')).ok, false);
  assert.equal(mutate((d) => (d.transactions[0].accountId = 'ghost')).ok, false);
  assert.equal(mutate((d) => (d.transactions[0].categoryId = 'i-salary')).ok, false); // sai loại
  assert.equal(mutate((d) => (d.transactions[2].toAccountId = 'a-bank')).ok, false); // tự chuyển cho mình
  assert.equal(mutate((d) => (d.transactions[1].id = 't1')).ok, false); // trùng mã
  assert.equal(mutate((d) => (d.accounts[0].id = '<img src=x>')).ok, false);
  assert.equal(mutate((d) => (d.recurring[0].freq = 'daily')).ok, false);
  assert.equal(mutate((d) => (d.goals[0].target = 0)).ok, false);
  assert.equal(mutate((d) => delete d.transactions).ok, false);
  const bad = mutate((d) => {
    for (const t of d.transactions) t.amount = 'x';
  });
  assert.ok(bad.errors.length >= 3);
});

test('làm sạch chuỗi và bỏ trường lạ', () => {
  const b = JSON.parse(JSON.stringify(buildBackup(sample())));
  b.data.transactions[0].evil = '<script>';
  b.data.transactions[0].note = 'a\u0000b'.padEnd(500, 'x');
  const r = validateBackup(b);
  assert.equal(r.ok, true);
  assert.equal('evil' in r.data.transactions[0], false);
  assert.equal(r.data.transactions[0].note.length, 200);
  assert.equal(r.data.transactions[0].note.includes('\u0000'), false);
});

test('CSV có BOM, thoát dấu ngoặc và chống công thức', () => {
  const csv = toCSV(sample());
  assert.ok(csv.startsWith('﻿'));
  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines.length, 4);
  assert.ok(lines[1].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[3].includes('"Rút ""ATM"", phí"'));
  assert.ok(lines[3].startsWith('2026-12-03,Chuyển tiền,20000,,Ngân hàng,Tiền mặt'));
});

test('nhập thêm: thêm mới, cập nhật theo mã, giữ nguyên phần còn lại', () => {
  const cur = validateBackup(JSON.parse(JSON.stringify(buildBackup(sample())))).data;
  const file = {
    app: 'vi-yen',
    version: 1,
    data: {
      transactions: [
        { id: 't1', type: 'expense', amount: 950, accountId: 'a-cash', categoryId: 'c-food', date: '2026-12-01', note: 'Quán phở' },
        { id: 'n1', type: 'expense', amount: 270, accountId: 'a-cash', categoryId: 'c-food', date: '2026-12-04', note: 'Lawson' },
      ],
      recurring: [
        { id: 'r-salary', type: 'income', amount: 200000, accountId: 'a-bank', categoryId: 'i-salary', note: 'Lương', freq: 'monthly', startDate: '2026-11-25', endDate: null, active: true, lastPosted: null },
      ],
    },
  };
  const r = validateMerge(cur, file);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.summary.counts.transactions, { added: 1, updated: 1 });
  assert.deepEqual(r.summary.counts.recurring, { added: 1, updated: 0 });
  assert.equal(r.summary.counts.accounts.added + r.summary.counts.accounts.updated, 0);
  assert.equal(r.items.transactions.length, 2); // chỉ trả về các mục trong file
  assert.equal(r.items.transactions.find((t) => t.id === 't1').amount, 950);
  assert.equal(r.summary.newRules.length, 1);
  assert.equal(r.summary.newRules[0].amount, 200000);
  // Tham chiếu tới tài khoản/danh mục đã có trên máy (không nằm trong file) vẫn hợp lệ
  assert.equal(r.items.recurring[0].accountId, 'a-bank');
});

test('nhập thêm: từ chối file sai', () => {
  const cur = validateBackup(JSON.parse(JSON.stringify(buildBackup(sample())))).data;
  const tx = { id: 'n1', type: 'expense', amount: 100, accountId: 'a-cash', categoryId: 'c-food', date: '2026-12-04', note: '' };
  assert.equal(parseMergeText(cur, 'không phải json').ok, false);
  assert.equal(validateMerge(cur, { app: 'khac', version: 1, data: { transactions: [tx] } }).ok, false);
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 1, data: {} }).ok, false); // không có gì để nhập
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 1, data: { transactions: [{ ...tx, accountId: 'a-khong-co' }] } }).ok, false);
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 1, data: { transactions: [{ ...tx, amount: -5 }] } }).ok, false);
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 1, data: { transactions: [tx, tx] } }).ok, false); // trùng mã trong file
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 1, data: { transactions: 'x' } }).ok, false);
});

test('khôi phục: nhận ra file nhập thêm (chỉ có một phần dữ liệu)', () => {
  const tx = { id: 'n1', type: 'expense', amount: 100, accountId: 'a-cash', categoryId: 'c-food', date: '2026-12-04', note: '' };
  const partial = validateBackup({ app: 'vi-yen', version: 1, data: { transactions: [tx] } });
  assert.equal(partial.ok, false);
  assert.equal(partial.partial, true);
  // Thiếu hết dữ liệu thì không coi là file nhập thêm
  assert.equal(validateBackup({ app: 'vi-yen', version: 1, data: {} }).partial, false);
  // Bản sao lưu đầy đủ nhưng sai thì vẫn là lỗi thường
  const bad = JSON.parse(JSON.stringify(buildBackup(sample())));
  bad.data.transactions[0].amount = -1;
  assert.notEqual(validateBackup(bad).partial, true);
});

test('nhập thêm: nhập lại cùng file không làm khoản định kỳ ghi bù lần nữa', () => {
  const cur = validateBackup(JSON.parse(JSON.stringify(buildBackup(sample())))).data;
  const rule = { id: 'r-salary', type: 'income', amount: 200000, accountId: 'a-bank', categoryId: 'i-salary', note: 'Lương', freq: 'monthly', startDate: '2026-11-25', endDate: null, active: true, lastPosted: null };
  // Lần đầu đã nhập và đã ghi bù đến 11/12
  cur.recurring.push({ ...rule, lastPosted: '2026-12-11', createdAt: '2026-12-11T00:00:00.000Z' });
  const r = validateMerge(cur, { app: 'vi-yen', version: 1, data: { recurring: [rule] } });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.items.recurring[0].lastPosted, '2026-12-11');
  assert.equal(r.summary.newRules.length, 0);
  // File có mốc mới hơn thì lấy mốc trong file
  const r2 = validateMerge(cur, { app: 'vi-yen', version: 1, data: { recurring: [{ ...rule, lastPosted: '2026-12-25' }] } });
  assert.equal(r2.items.recurring[0].lastPosted, '2026-12-25');
});

function cardSample() {
  const s = sample();
  s.accounts.push({
    id: 'a-card', name: 'Thẻ', type: 'credit', icon: '💳', color: '#c2410c', initialBalance: 0, archived: false, order: 3,
    billing: { payDay: 27, fixDay: 12, payFrom: 'a-bank', autoPay: true, paidThrough: '2026-11' },
  });
  s.transactions.push(
    { id: 'p1', type: 'expense', amount: 50400, accountId: 'a-card', categoryId: 'c-food', date: '2026-12-28', note: 'Máy tính', installment: { index: 1, count: 2, total: 100800, purchaseDate: '2026-11-01' } },
    { id: 'pay1', type: 'transfer', amount: 50400, accountId: 'a-bank', toAccountId: 'a-card', date: '2026-12-28', note: 'Trả thẻ', stmt: '2026-12' },
  );
  return s;
}

test('thẻ tín dụng: lịch trả thẻ, trả góp và kỳ của khoản trả được sao lưu / khôi phục', () => {
  const backup = JSON.parse(JSON.stringify(buildBackup(cardSample())));
  assert.equal(backup.version, 2);
  const r = validateBackup(backup);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  const card = r.data.accounts.find((a) => a.id === 'a-card');
  assert.deepEqual(card.billing, { payDay: 27, fixDay: 12, payFrom: 'a-bank', autoPay: true, paidThrough: '2026-11' });
  assert.deepEqual(r.data.transactions.find((t) => t.id === 'p1').installment, { index: 1, count: 2, total: 100800, purchaseDate: '2026-11-01' });
  assert.equal(r.data.transactions.find((t) => t.id === 'pay1').stmt, '2026-12');
  assert.equal('installment' in r.data.transactions.find((t) => t.id === 't1'), false);
  // Bản sao lưu cũ (phiên bản 1) vẫn khôi phục được; bản từ phiên bản mới hơn thì báo cập nhật
  assert.equal(validateBackup({ ...JSON.parse(JSON.stringify(buildBackup(sample()))), version: 1 }).ok, true);
  assert.match(validateBackup({ ...backup, version: 3 }).errors[0], /cập nhật/);
});

test('thẻ tín dụng: từ chối thông tin trả góp / kỳ sai, bỏ liên kết tài khoản trả không hợp lệ', () => {
  const bad = (mut) => {
    const b = JSON.parse(JSON.stringify(buildBackup(cardSample())));
    mut(b.data);
    return validateBackup(b);
  };
  const p1 = (d) => d.transactions.find((t) => t.id === 'p1');
  assert.equal(bad((d) => (p1(d).installment.index = 3)).ok, false);
  assert.equal(bad((d) => (p1(d).installment.count = 1)).ok, false);
  assert.equal(bad((d) => (p1(d).installment.purchaseDate = '2026-02-30')).ok, false);
  assert.equal(bad((d) => (d.transactions.find((t) => t.id === 'pay1').stmt = '2026-13')).ok, false);
  assert.equal(bad((d) => (d.transactions.find((t) => t.id === 't1').stmt = '2026-12')).ok, false); // chỉ khoản chuyển tiền mới có kỳ
  assert.equal(bad((d) => (d.accounts[2].billing.payDay = 31)).ok, false);
  assert.equal(bad((d) => (d.accounts[2].billing = 'x')).ok, false);
  const r = bad((d) => (d.accounts[2].billing.payFrom = 'a-card'));
  assert.equal(r.ok, true);
  assert.equal(r.data.accounts[2].billing.payFrom, null);
  assert.equal(r.data.accounts[2].billing.autoPay, false);
  // Tài khoản không phải thẻ tín dụng thì bỏ lịch trả thẻ
  const r2 = bad((d) => (d.accounts[1].billing = { payDay: 27 }));
  assert.equal('billing' in r2.data.accounts[1], false);
});

test('nhập thêm: xoá đúng các mục file yêu cầu và báo rõ', () => {
  const cur = validateBackup(JSON.parse(JSON.stringify(buildBackup(cardSample())))).data;
  cur.transactions.push({ ...cur.transactions[0], id: 'fromRule', recurringId: 'r1' });
  const file = {
    app: 'vi-yen',
    version: 2,
    data: {
      transactions: [{ id: 'n1', type: 'expense', amount: 300, accountId: 'a-card', categoryId: 'c-food', date: '2026-12-05', note: '' }],
      remove: { recurring: ['r1', 'khong-co'], transactions: ['t1'] },
    },
  };
  const r = validateMerge(cur, file);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.remove, { transactions: ['t1'], recurring: ['r1'] }); // mã không có trên máy bị bỏ qua
  assert.equal(r.summary.removed.recurring[0].amount, 70000);
  assert.equal(r.summary.removed.transactions.length, 1);
  // Vừa thêm vừa xoá cùng mã → từ chối
  assert.equal(validateMerge(cur, { ...file, data: { ...file.data, remove: { transactions: ['n1'] } } }).ok, false);
  assert.equal(validateMerge(cur, { ...file, data: { ...file.data, remove: { transactions: 'x' } } }).ok, false);
  // File chỉ có phần xoá cũng hợp lệ
  assert.equal(validateMerge(cur, { app: 'vi-yen', version: 2, data: { remove: { recurring: ['r1'] } } }).ok, true);
  // Nhập lại: giữ mốc đã xử lý kỳ trả thẻ mới hơn trên máy
  cur.accounts[2] = { ...cur.accounts[2], billing: { ...cur.accounts[2].billing, paidThrough: '2026-12' } };
  const again = validateMerge(cur, { app: 'vi-yen', version: 2, data: { accounts: [{ ...cardSample().accounts[2] }] } });
  assert.equal(again.ok, true, JSON.stringify(again.errors));
  assert.equal(again.items.accounts[0].billing.paidThrough, '2026-12');
});
