// Trạng thái ứng dụng trong bộ nhớ + đồng bộ xuống IndexedDB.

import { STORES, getAll, write } from './db.js';
import { uid, todayKey, cleanText } from './util.js';
import { duePostings, accountBalances, cardStatements, billingOf, installmentPlan, isMonthKey } from './finance.js';

// Bảng màu danh mục (đã kiểm tra phân biệt được với người mù màu, theo thứ tự cố định).
export const PALETTE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647', '#8e8e93'];
const DARK_STEP = {
  '#257de0': '#338ced', '#f47230': '#e76624', '#00b894': '#00a888', '#f2a600': '#d28e05',
  '#ee7fac': '#e24d8b', '#008a17': '#0aac23', '#6a4ce2': '#9887ef', '#ec4647': '#eb6263',
};
export const catColor = (hex, dark) => (dark && DARK_STEP[hex]) || hex;

// Màu thẻ tài khoản (kiểu Wallet)
export const CARD_COLORS = ['#1d4ed8', '#2f9e44', '#0f9d8a', '#7c3aed', '#c2410c', '#be123c', '#3a3a3c', '#a16207'];

export const ACCOUNT_TYPES = {
  cash: { label: 'Tiền mặt', icon: '💴' },
  bank: { label: 'Ngân hàng', icon: '🏦' },
  credit: { label: 'Thẻ tín dụng', icon: '💳' },
  ic: { label: 'Suica / PASMO', icon: '🚃' },
  savings: { label: 'Tiết kiệm', icon: '🐷' },
  other: { label: 'Khác', icon: '👛' },
};

export const DEFAULT_SETTINGS = {
  expectedIncome: 0,
  savingsTarget: 0,
  monthStartDay: 1,
  theme: 'auto',
  warnThreshold: 80,
  lastBackupAt: null,
  lastAccount: {},
  lastCategory: {},
  seeded: false,
  installHintDismissed: false,
  createdAt: null,
};

function defaultData() {
  const now = new Date().toISOString();
  const c = (id, name, icon, color, kind, essential = false, fixed = false, order = 0) => ({
    id, name, icon, color, kind, essential, fixed, budget: 0, archived: false, order, createdAt: now,
  });
  const categories = [
    c('c-food', 'Ăn uống', '🍜', PALETTE[1], 'expense', true, false, 1),
    c('c-transport', 'Đi lại', '🚃', PALETTE[0], 'expense', true, false, 2),
    c('c-rent', 'Tiền nhà', '🏠', PALETTE[6], 'expense', true, true, 3),
    c('c-utility', 'Điện nước', '💡', PALETTE[3], 'expense', true, true, 4),
    c('c-shopping', 'Mua sắm', '🛍️', PALETTE[4], 'expense', false, false, 5),
    c('c-study', 'Học tập', '📚', PALETTE[5], 'expense', true, false, 6),
    c('c-fun', 'Giải trí', '🎮', PALETTE[7], 'expense', false, false, 7),
    c('c-sub', 'Thuê bao', '📱', PALETTE[2], 'expense', false, true, 8),
    c('c-other', 'Khác', '📦', PALETTE[8], 'expense', false, false, 9),
    c('i-salary', 'Lương', '💴', PALETTE[0], 'income', false, false, 1),
    c('i-parttime', 'Làm thêm', '💼', PALETTE[2], 'income', false, false, 2),
    c('i-bonus', 'Thưởng, quà', '🎁', PALETTE[4], 'income', false, false, 3),
    c('i-other', 'Thu khác', '💰', PALETTE[8], 'income', false, false, 4),
  ];
  const a = (id, name, type, color, order) => ({
    id, name, type, icon: ACCOUNT_TYPES[type].icon, color, initialBalance: 0, archived: false, order, createdAt: now,
  });
  const accounts = [
    a('a-cash', 'Tiền mặt', 'cash', CARD_COLORS[1], 1),
    a('a-bank', 'Ngân hàng', 'bank', CARD_COLORS[0], 2),
    a('a-card', 'Thẻ tín dụng', 'credit', CARD_COLORS[6], 3),
    a('a-ic', 'Suica / PASMO', 'ic', CARD_COLORS[2], 4),
  ];
  return { categories, accounts };
}

export const state = {
  accounts: [],
  categories: [],
  transactions: [],
  recurring: [],
  goals: [],
  settings: { ...DEFAULT_SETTINGS },
};

const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
let derived = null;
function emit(reason) {
  derived = null;
  for (const fn of listeners) {
    try {
      fn(reason);
    } catch (e) {
      console.error(e);
    }
  }
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'vi');
export const byDateDesc = (a, b) =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || '').localeCompare(a.createdAt || '');

function sortAll() {
  state.accounts.sort(byOrder);
  state.categories.sort(byOrder);
  state.transactions.sort(byDateDesc);
}

/** Bản đồ tra cứu + số dư, tính lại khi dữ liệu đổi. */
export function maps() {
  if (!derived) {
    derived = {
      cat: new Map(state.categories.map((c) => [c.id, c])),
      acc: new Map(state.accounts.map((a) => [a.id, a])),
      rule: new Map(state.recurring.map((r) => [r.id, r])),
      balances: accountBalances(state.accounts, state.transactions),
    };
  }
  return derived;
}

export async function load() {
  const [accounts, categories, transactions, recurring, goals, settingsRows] = await Promise.all(STORES.map((s) => getAll(s)));
  Object.assign(state, { accounts, categories, transactions, recurring, goals });
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of settingsRows) settings[row.key] = row.value;
  state.settings = settings;
  if (!settings.seeded) await seed();
  sortAll();
  emit('load');
}

async function seed() {
  const { categories, accounts } = defaultData();
  const ops = [];
  // Chỉ thêm mặc định nếu còn trống (tránh đè dữ liệu đã có)
  if (!state.categories.length) {
    state.categories = categories;
    categories.forEach((v) => ops.push({ store: 'categories', op: 'put', value: v }));
  }
  if (!state.accounts.length) {
    state.accounts = accounts;
    accounts.forEach((v) => ops.push({ store: 'accounts', op: 'put', value: v }));
  }
  state.settings.seeded = true;
  state.settings.createdAt = state.settings.createdAt || new Date().toISOString();
  ops.push({ store: 'settings', op: 'put', value: { key: 'seeded', value: true } });
  ops.push({ store: 'settings', op: 'put', value: { key: 'createdAt', value: state.settings.createdAt } });
  await write(ops);
}

// ---------- Giao dịch ----------

export function normalizeTx(input) {
  const now = new Date().toISOString();
  const t = {
    id: input.id || uid(),
    type: input.type,
    amount: Math.round(input.amount),
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? input.toAccountId : null,
    categoryId: input.type === 'transfer' ? null : input.categoryId,
    date: input.date,
    note: cleanText(input.note, 200),
    recurringId: input.recurringId || null,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  // Kỳ trả góp (chi tiêu bằng thẻ) và kỳ sao kê mà khoản trả thẻ thanh toán (chuyển tiền vào thẻ)
  const i = input.installment;
  if (t.type === 'expense' && i) {
    t.installment = { index: i.index, count: i.count, total: Math.round(i.total), purchaseDate: i.purchaseDate };
  }
  if (t.type === 'transfer' && isMonthKey(input.stmt)) t.stmt = input.stmt;
  return t;
}

export async function saveTx(input) {
  const t = normalizeTx(input);
  const isNew = !state.transactions.some((x) => x.id === t.id);
  const ops = [{ store: 'transactions', op: 'put', value: t }];
  if (isNew) {
    // Ghi nhớ lựa chọn gần nhất để lần sau nhập nhanh hơn
    const s = state.settings;
    s.lastAccount = { ...s.lastAccount, [t.type]: t.accountId };
    if (t.type === 'transfer') s.lastAccount = { ...s.lastAccount, transferTo: t.toAccountId };
    else s.lastCategory = { ...s.lastCategory, [t.type]: t.categoryId };
    ops.push({ store: 'settings', op: 'put', value: { key: 'lastAccount', value: s.lastAccount } });
    ops.push({ store: 'settings', op: 'put', value: { key: 'lastCategory', value: s.lastCategory } });
  }
  await write(ops);
  const i = state.transactions.findIndex((x) => x.id === t.id);
  if (i >= 0) state.transactions[i] = t;
  else state.transactions.push(t);
  state.transactions.sort(byDateDesc);
  emit('tx');
  return t;
}

export async function deleteTx(id) {
  await deleteTxs([id]);
}

export async function deleteTxs(ids) {
  const set = new Set(ids);
  await write(ids.map((id) => ({ store: 'transactions', op: 'delete', key: id })));
  state.transactions = state.transactions.filter((t) => !set.has(t.id));
  emit('tx');
}

/**
 * Mua trả góp bằng thẻ: tạo các kỳ (mỗi kỳ là một khoản chi ghi vào ngày trừ tiền của kỳ đó).
 * input: { amount (tổng), accountId, categoryId, date (ngày mua), note }
 */
export async function saveInstallmentPurchase(input, count) {
  const acc = state.accounts.find((a) => a.id === input.accountId);
  const plan = installmentPlan(Math.round(input.amount), count, input.date, billingOf(acc).payDay);
  const created = new Date().toISOString();
  const list = plan.map((p) =>
    normalizeTx({
      type: 'expense', amount: p.amount, accountId: input.accountId, categoryId: input.categoryId, date: p.date, note: input.note,
      installment: { index: p.index, count, total: Math.round(input.amount), purchaseDate: input.date }, createdAt: created,
    }),
  );
  const s = state.settings;
  s.lastAccount = { ...s.lastAccount, expense: input.accountId };
  s.lastCategory = { ...s.lastCategory, expense: input.categoryId };
  await write([
    ...list.map((t) => ({ store: 'transactions', op: 'put', value: t })),
    { store: 'settings', op: 'put', value: { key: 'lastAccount', value: s.lastAccount } },
    { store: 'settings', op: 'put', value: { key: 'lastCategory', value: s.lastCategory } },
  ]);
  state.transactions.push(...list);
  state.transactions.sort(byDateDesc);
  emit('tx');
  return list;
}

// ---------- Tài khoản, danh mục, mục tiêu ----------

async function saveIn(storeName, listName, obj) {
  const now = new Date().toISOString();
  const v = { ...obj, id: obj.id || uid(), createdAt: obj.createdAt || now, updatedAt: now };
  await write([{ store: storeName, op: 'put', value: v }]);
  const list = state[listName];
  const i = list.findIndex((x) => x.id === v.id);
  if (i >= 0) list[i] = v;
  else list.push(v);
  sortAll();
  emit(listName);
  return v;
}

async function deleteIn(storeName, listName, id) {
  await write([{ store: storeName, op: 'delete', key: id }]);
  state[listName] = state[listName].filter((x) => x.id !== id);
  emit(listName);
}

export const saveAccount = (a) => saveIn('accounts', 'accounts', a);
export const saveCategory = (c) => saveIn('categories', 'categories', c);
export const saveGoal = (g) => saveIn('goals', 'goals', g);
export const deleteGoal = (id) => deleteIn('goals', 'goals', id);

export const isAccountUsed = (id) =>
  state.transactions.some((t) => t.accountId === id || t.toAccountId === id) ||
  state.recurring.some((r) => r.accountId === id || r.toAccountId === id);
export const isCategoryUsed = (id) =>
  state.transactions.some((t) => t.categoryId === id) || state.recurring.some((r) => r.categoryId === id);

export async function deleteAccount(id) {
  if (isAccountUsed(id)) throw new Error('Tài khoản đang có giao dịch — hãy ẩn thay vì xoá.');
  const ops = [{ store: 'accounts', op: 'delete', key: id }];
  for (const g of state.goals.filter((x) => x.accountId === id)) {
    ops.push({ store: 'goals', op: 'put', value: { ...g, accountId: null } });
  }
  // Thẻ đang trừ tiền từ tài khoản này: bỏ liên kết
  const unlink = (a) => (a.billing?.payFrom === id ? { ...a, billing: { ...a.billing, payFrom: null, autoPay: false } } : a);
  for (const a of state.accounts) if (a.id !== id && unlink(a) !== a) ops.push({ store: 'accounts', op: 'put', value: unlink(a) });
  await write(ops);
  state.goals = state.goals.map((g) => (g.accountId === id ? { ...g, accountId: null } : g));
  state.accounts = state.accounts.filter((x) => x.id !== id).map(unlink);
  emit('accounts');
}

export async function deleteCategory(id) {
  if (isCategoryUsed(id)) throw new Error('Danh mục đang được dùng — hãy ẩn thay vì xoá.');
  await deleteIn('categories', 'categories', id);
}

// ---------- Khoản định kỳ ----------

export async function saveRule(input) {
  const now = new Date().toISOString();
  const prev = state.recurring.find((r) => r.id === input.id);
  const r = {
    id: input.id || uid(),
    type: input.type,
    amount: Math.round(input.amount),
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? input.toAccountId : null,
    categoryId: input.type === 'transfer' ? null : input.categoryId,
    note: cleanText(input.note, 200),
    freq: input.freq,
    startDate: input.startDate,
    endDate: input.endDate || null,
    active: input.active !== false,
    lastPosted: input.lastPosted ?? prev?.lastPosted ?? null,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
  };
  // Bật lại sau khi tạm dừng: không ghi bù các kỳ đã bỏ qua
  if (prev && !prev.active && r.active) {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yk = todayKey(y);
    if (!r.lastPosted || r.lastPosted < yk) r.lastPosted = yk;
  }
  await write([{ store: 'recurring', op: 'put', value: r }]);
  const i = state.recurring.findIndex((x) => x.id === r.id);
  if (i >= 0) state.recurring[i] = r;
  else state.recurring.push(r);
  await postDueRecurring(); // ghi ngay nếu đã đến hạn
  emit('recurring');
  return r;
}

export async function deleteRule(id) {
  // Giữ lại các giao dịch đã ghi (đó là chi tiêu thật), chỉ bỏ liên kết
  const ops = [{ store: 'recurring', op: 'delete', key: id }];
  const linked = state.transactions.filter((t) => t.recurringId === id);
  for (const t of linked) ops.push({ store: 'transactions', op: 'put', value: { ...t, recurringId: null } });
  await write(ops);
  state.transactions = state.transactions.map((t) => (t.recurringId === id ? { ...t, recurringId: null } : t));
  state.recurring = state.recurring.filter((r) => r.id !== id);
  emit('recurring');
}

/** Tự động ghi các khoản định kỳ đã đến hạn (đến hết hôm nay). Trả về số giao dịch đã ghi. */
export async function postDueRecurring(today = todayKey()) {
  const ops = [];
  const newTx = [];
  const updatedRules = [];
  for (const r of state.recurring) {
    const { dates, lastPosted } = duePostings(r, today);
    if (lastPosted === (r.lastPosted || null) && !dates.length) continue;
    for (const date of dates) {
      const t = normalizeTx({
        type: r.type, amount: r.amount, accountId: r.accountId, toAccountId: r.toAccountId,
        categoryId: r.categoryId, date, note: r.note, recurringId: r.id,
      });
      newTx.push(t);
      ops.push({ store: 'transactions', op: 'put', value: t });
    }
    const nr = { ...r, lastPosted };
    updatedRules.push(nr);
    ops.push({ store: 'recurring', op: 'put', value: nr });
  }
  if (!ops.length) return 0;
  await write(ops);
  for (const nr of updatedRules) {
    const i = state.recurring.findIndex((x) => x.id === nr.id);
    state.recurring[i] = nr;
  }
  state.transactions.push(...newTx);
  state.transactions.sort(byDateDesc);
  emit('tx');
  return newTx.length;
}

// ---------- Trả tiền thẻ tín dụng ----------

export function paymentNote(a, month) {
  const [y, m] = month.split('-');
  return `Trả tiền ${a.name} · kỳ ${Number(m)}/${y}`;
}

/**
 * Đến ngày trừ tiền: tự ghi khoản trả thẻ (chuyển tiền từ tài khoản trả → thẻ) cho các kỳ còn nợ,
 * với thẻ đã bật "Tự ghi khoản trả thẻ". Mỗi kỳ chỉ xử lý một lần (billing.paidThrough),
 * nên xoá khoản đã ghi cũng không bị ghi lại. Trả về danh sách giao dịch đã ghi.
 */
export async function postDueCardPayments(today = todayKey()) {
  const { acc, balances } = maps();
  const ops = [];
  const newTx = [];
  const updated = [];
  for (const a of state.accounts) {
    if (a.type !== 'credit' || !a.billing?.autoPay) continue;
    const from = acc.get(a.billing.payFrom);
    if (!from || from.type === 'credit') continue;
    const { list, billing } = cardStatements(a, state.transactions, balances.get(a.id) || 0, today);
    let through = billing.paidThrough;
    for (const s of list) {
      if ((through && s.month <= through) || s.due > today) continue;
      if (s.status === 'due' && s.unpaid > 0) {
        const t = normalizeTx({
          type: 'transfer', amount: s.unpaid, accountId: from.id, toAccountId: a.id, date: s.due,
          note: paymentNote(a, s.month), stmt: s.month,
        });
        newTx.push(t);
        ops.push({ store: 'transactions', op: 'put', value: t });
      }
      through = s.month;
    }
    if (through !== billing.paidThrough) {
      const na = { ...a, billing: { ...billing, paidThrough: through } };
      updated.push(na);
      ops.push({ store: 'accounts', op: 'put', value: na });
    }
  }
  if (!ops.length) return [];
  await write(ops);
  for (const na of updated) state.accounts[state.accounts.findIndex((x) => x.id === na.id)] = na;
  state.transactions.push(...newTx);
  state.transactions.sort(byDateDesc);
  emit('tx');
  return newTx;
}

// ---------- Cài đặt ----------

export async function setSettings(patch) {
  Object.assign(state.settings, patch);
  await write(Object.entries(patch).map(([key, value]) => ({ store: 'settings', op: 'put', value: { key, value } })));
  emit('settings');
}

// ---------- Toàn bộ dữ liệu ----------

/** Thay toàn bộ dữ liệu (khôi phục từ bản sao lưu đã kiểm tra). Một giao dịch CSDL duy nhất. */
export async function replaceAll(data) {
  const ops = STORES.map((s) => ({ store: s, op: 'clear' }));
  for (const s of ['accounts', 'categories', 'transactions', 'recurring', 'goals']) {
    for (const v of data[s]) ops.push({ store: s, op: 'put', value: v });
  }
  // Giữ cờ giao diện riêng của thiết bị này (không nằm trong bản sao lưu)
  const settings = { ...DEFAULT_SETTINGS, ...data.settings, seeded: true, installHintDismissed: state.settings.installHintDismissed };
  for (const [key, value] of Object.entries(settings)) ops.push({ store: 'settings', op: 'put', value: { key, value } });
  await write(ops);
  Object.assign(state, {
    accounts: data.accounts, categories: data.categories, transactions: data.transactions,
    recurring: data.recurring, goals: data.goals, settings,
  });
  sortAll();
  emit('load');
}

/**
 * Gộp các mục đã kiểm tra vào dữ liệu hiện có (thêm mới hoặc thay theo mã). Không đổi cài đặt.
 * Chỉ xoá đúng các giao dịch / khoản định kỳ mà file ghi rõ trong `remove` (đã hiện cho người dùng xác nhận).
 */
export async function mergeItems(items, remove = {}) {
  const ops = [];
  const rmTx = new Set(remove.transactions || []);
  const rmRule = new Set(remove.recurring || []);
  for (const id of rmTx) ops.push({ store: 'transactions', op: 'delete', key: id });
  for (const id of rmRule) ops.push({ store: 'recurring', op: 'delete', key: id });
  // Giao dịch đã ghi từ khoản định kỳ bị xoá: giữ lại, chỉ bỏ liên kết (như khi xoá trong ứng dụng)
  const incomingTx = new Set((items.transactions || []).map((t) => t.id));
  const detached = state.transactions
    .filter((t) => rmRule.has(t.recurringId) && !rmTx.has(t.id) && !incomingTx.has(t.id))
    .map((t) => ({ ...t, recurringId: null }));
  for (const t of detached) ops.push({ store: 'transactions', op: 'put', value: t });
  for (const s of ['accounts', 'categories', 'transactions', 'recurring', 'goals']) {
    for (const v of items[s] || []) ops.push({ store: s, op: 'put', value: v });
  }
  if (!ops.length) return;
  await write(ops);
  if (rmTx.size) state.transactions = state.transactions.filter((t) => !rmTx.has(t.id));
  if (rmRule.size) state.recurring = state.recurring.filter((r) => !rmRule.has(r.id));
  if (detached.length) {
    const at = new Map(state.transactions.map((t, i) => [t.id, i]));
    for (const t of detached) state.transactions[at.get(t.id)] = t;
  }
  for (const s of ['accounts', 'categories', 'transactions', 'recurring', 'goals']) {
    const list = items[s] || [];
    if (!list.length) continue;
    const byId = new Map(state[s].map((x, i) => [x.id, i]));
    for (const v of list) {
      if (byId.has(v.id)) state[s][byId.get(v.id)] = v;
      else state[s].push(v);
    }
  }
  sortAll();
  emit('load');
}

/** Xoá sạch dữ liệu rồi tạo lại danh mục/tài khoản mặc định. */
export async function clearAll() {
  const keep = { installHintDismissed: state.settings.installHintDismissed };
  await write(STORES.map((s) => ({ store: s, op: 'clear' })));
  Object.assign(state, { accounts: [], categories: [], transactions: [], recurring: [], goals: [], settings: { ...DEFAULT_SETTINGS, ...keep } });
  await seed();
  await write([{ store: 'settings', op: 'put', value: { key: 'installHintDismissed', value: keep.installHintDismissed } }]);
  sortAll();
  emit('load');
}

export function snapshot() {
  return {
    accounts: state.accounts,
    categories: state.categories,
    transactions: state.transactions,
    recurring: state.recurring,
    goals: state.goals,
    settings: state.settings,
  };
}
