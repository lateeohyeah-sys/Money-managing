// Các phép tính tài chính thuần (không phụ thuộc giao diện) — có kiểm thử trong tests/.
// Quy ước: số tiền là số nguyên yên, luôn dương; loại giao dịch quyết định dấu.
//   expense  : chi tiêu thực tế (tính vào chi)
//   income   : thu nhập (tính vào thu)
//   transfer : chuyển giữa 2 tài khoản của mình — KHÔNG tính vào thu hay chi.
//              (vd. nạp Suica, rút ATM, trả nợ thẻ tín dụng, chuyển sang tài khoản tiết kiệm)

import { parseKey, keyOf, daysInMonth, addDays, diffDays, maxKey, clamp, weekday } from './util.js';

// ---------- Kỳ (tháng) ----------

/** Kỳ chứa ngày k. startDay = ngày bắt đầu tháng (1–28), vd. 25 nếu nhận lương ngày 25. */
export function periodFor(k, startDay = 1) {
  const sd = clamp(Math.floor(startDay) || 1, 1, 28);
  const { y, m, d } = parseKey(k);
  let sy = y;
  let sm = m;
  if (d < sd) {
    sm -= 1;
    if (sm < 1) {
      sm = 12;
      sy -= 1;
    }
  }
  const start = keyOf(sy, sm, sd);
  const end = addDays(keyOf(sy, sm + 1, sd), -1);
  return { start, end };
}

export function shiftPeriod(p, n, startDay = 1) {
  const { y, m } = parseKey(p.start);
  const sd = clamp(Math.floor(startDay) || 1, 1, 28);
  return periodFor(keyOf(y, m + n, sd), sd);
}

export function periodDays(p) {
  return diffDays(p.start, p.end) + 1;
}

/** Nhãn kỳ: tên theo tháng kết thúc kỳ. */
export function periodLabel(p, startDay = 1) {
  const e = parseKey(p.end);
  const s = parseKey(p.start);
  const title = `Tháng ${e.m}/${e.y}`;
  const range = startDay === 1 ? '' : `${s.d}/${s.m} – ${e.d}/${e.m}`;
  return { title, range, short: `T${e.m}` };
}

export const inPeriod = (t, p) => t.date >= p.start && t.date <= p.end;

// ---------- Tổng hợp ----------

export function totals(txs, p) {
  let income = 0;
  let expense = 0;
  let transfer = 0;
  let count = 0;
  for (const t of txs) {
    if (!inPeriod(t, p)) continue;
    count++;
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expense += t.amount;
    else if (t.type === 'transfer') transfer += t.amount;
  }
  return {
    income,
    expense,
    transfer,
    count,
    net: income - expense,
    rate: income > 0 ? (income - expense) / income : null,
  };
}

/** Số dư từng tài khoản = số dư ban đầu + thu − chi ± chuyển khoản. */
export function accountBalances(accounts, txs) {
  const bal = new Map();
  for (const a of accounts) bal.set(a.id, a.initialBalance || 0);
  for (const t of txs) {
    if (t.type === 'income') bal.set(t.accountId, (bal.get(t.accountId) || 0) + t.amount);
    else if (t.type === 'expense') bal.set(t.accountId, (bal.get(t.accountId) || 0) - t.amount);
    else if (t.type === 'transfer') {
      bal.set(t.accountId, (bal.get(t.accountId) || 0) - t.amount);
      bal.set(t.toAccountId, (bal.get(t.toAccountId) || 0) + t.amount);
    }
  }
  return bal;
}

export function netWorth(accounts, balances) {
  let s = 0;
  for (const a of accounts) s += balances.get(a.id) || 0;
  return s;
}

export function categoryBreakdown(txs, p, type = 'expense') {
  const map = new Map();
  let total = 0;
  for (const t of txs) {
    if (t.type !== type || !inPeriod(t, p)) continue;
    map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount);
    total += t.amount;
  }
  const rows = [...map.entries()]
    .map(([categoryId, amount]) => ({ categoryId, amount, share: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
  return { rows, total };
}

export function essentialSplit(txs, p, catMap) {
  let essential = 0;
  let other = 0;
  for (const t of txs) {
    if (t.type !== 'expense' || !inPeriod(t, p)) continue;
    if (catMap.get(t.categoryId)?.essential) essential += t.amount;
    else other += t.amount;
  }
  return { essential, other, total: essential + other };
}

export function history(txs, p, startDay, n = 6) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const q = shiftPeriod(p, -i, startDay);
    out.push({ period: q, ...totals(txs, q) });
  }
  return out;
}

/** Chi tiêu theo từng ngày trong kỳ. */
export function dailySeries(txs, p) {
  const n = periodDays(p);
  const arr = new Array(n).fill(0);
  for (const t of txs) {
    if (t.type !== 'expense' || !inPeriod(t, p)) continue;
    arr[diffDays(p.start, t.date)] += t.amount;
  }
  return arr;
}

/** So sánh cùng kỳ: chi tiêu từ đầu kỳ đến hôm nay so với cùng số ngày của kỳ trước. */
export function sameDayComparison(txs, p, startDay, today) {
  const elapsed = clamp(diffDays(p.start, today), 0, periodDays(p) - 1);
  const prev = shiftPeriod(p, -1, startDay);
  const cutCur = addDays(p.start, elapsed);
  const cutPrev = addDays(prev.start, Math.min(elapsed, periodDays(prev) - 1));
  let cur = 0;
  let old = 0;
  for (const t of txs) {
    if (t.type !== 'expense') continue;
    if (t.date >= p.start && t.date <= cutCur) cur += t.amount;
    else if (t.date >= prev.start && t.date <= cutPrev) old += t.amount;
  }
  return { current: cur, previous: old, change: old > 0 ? (cur - old) / old : null, days: elapsed + 1 };
}

// ---------- Khoản định kỳ ----------

/**
 * Các ngày phát sinh của quy tắc trong [from, to].
 * rule: { freq: 'weekly'|'monthly'|'yearly', startDate, endDate? }
 * Ngày 29–31 ở tháng ngắn sẽ được dời về ngày cuối tháng.
 */
export function occurrences(rule, from, to, limit = 1000) {
  const start = rule.startDate;
  const end = rule.endDate && rule.endDate < to ? rule.endDate : to;
  const lo = from > start ? from : start;
  if (lo > end) return [];
  const out = [];
  const S = parseKey(start);
  if (rule.freq === 'weekly') {
    let k = Math.max(0, Math.ceil(diffDays(start, lo) / 7));
    let d = addDays(start, 7 * k);
    while (d <= end && out.length < limit) {
      out.push(d);
      k++;
      d = addDays(start, 7 * k);
    }
  } else if (rule.freq === 'monthly') {
    let { y, m } = parseKey(lo);
    for (;;) {
      const d = keyOf(y, m, Math.min(S.d, daysInMonth(y, m)));
      if (d > end || out.length >= limit) break;
      if (d >= lo) out.push(d);
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
  } else if (rule.freq === 'yearly') {
    let { y } = parseKey(lo);
    for (;;) {
      const d = keyOf(y, S.m, Math.min(S.d, daysInMonth(y, S.m)));
      if (d > end || out.length >= limit) break;
      if (d >= lo) out.push(d);
      y++;
    }
  }
  return out;
}

/** Những ngày cần tự ghi giao dịch (đến hết hôm nay) và giá trị lastPosted mới. */
export function duePostings(rule, today) {
  if (!rule.active) return { dates: [], lastPosted: rule.lastPosted || null };
  const from = rule.lastPosted ? addDays(rule.lastPosted, 1) : rule.startDate;
  const dates = occurrences(rule, from, today, 400);
  const lastPosted = today >= rule.startDate ? maxKey(rule.lastPosted || today, today) : rule.lastPosted || null;
  return { dates, lastPosted };
}

/** Các khoản định kỳ SẮP tới (sau hôm nay, đến hết `end`) chưa được ghi. */
export function upcomingRecurring(rules, today, end) {
  const out = [];
  for (const r of rules) {
    if (!r.active) continue;
    let from = addDays(today, 1);
    if (r.lastPosted && r.lastPosted >= from) from = addDays(r.lastPosted, 1);
    for (const date of occurrences(r, from, end, 100)) out.push({ rule: r, date, amount: r.amount });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function nextOccurrence(rule, today) {
  const from = rule.lastPosted && rule.lastPosted >= today ? addDays(rule.lastPosted, 1) : today;
  const yearAhead = addDays(today, 800);
  return occurrences(rule, from, yearAhead, 1)[0] || null;
}

// ---------- Kế hoạch, hạn mức mỗi ngày, dự báo ----------

/** Khoản chi cố định: ghi từ khoản định kỳ, kỳ trả góp, hoặc thuộc danh mục đánh dấu "cố định". */
export const isFixedTx = (t, catMap = new Map()) => Boolean(t.recurringId || t.installment || catMap.get(t.categoryId)?.fixed);

/**
 * Ngân sách chi tiêu của kỳ = thu nhập − mục tiêu tiết kiệm.
 * Thu nhập: dùng "thu nhập dự kiến" nếu đã đặt; nếu chưa, dùng thu nhập thực tế + thu nhập định kỳ sắp tới.
 * Trả về null nếu chưa có cơ sở thu nhập.
 */
export function planBudget(settings, actualIncome, upcomingIncome) {
  const expected = settings.expectedIncome || 0;
  const target = settings.savingsTarget || 0;
  const incomeBasis = expected > 0 ? expected : actualIncome + upcomingIncome;
  if (incomeBasis <= 0) return null;
  return { incomeBasis, savingsTarget: target, budget: incomeBasis - target, source: expected > 0 ? 'plan' : 'actual' };
}

/**
 * Hạn mức chi tiêu mỗi ngày cho phần còn lại của kỳ.
 *  - todayAllowance : hạn mức của hôm nay
 *  - todayLeft      : hôm nay còn được tiêu = todayAllowance − chi tiêu hằng ngày của hôm nay
 *  - perDayAfter    : từ ngày mai, mỗi ngày nên tiêu (đã tính cả chi tiêu hôm nay)
 * Khoản CỐ ĐỊNH (giao dịch định kỳ, kỳ trả góp, danh mục "cố định") và khoản định kỳ sắp tới
 * được trừ thẳng vào ngân sách, KHÔNG tính vào "đã tiêu hôm nay" — để ngày trả tiền nhà
 * không bị báo là tiêu quá hạn mức.
 */
export function dailyPlan({ budget, period, today, txs, rules, catMap = new Map() }) {
  const daysLeft = Math.max(1, diffDays(today, period.end) + 1);
  let fixedPosted = 0;
  let spentBefore = 0;
  let spentToday = 0;
  let committedFuture = 0;
  let spent = 0;
  for (const t of txs) {
    if (t.type !== 'expense' || !inPeriod(t, period)) continue;
    spent += t.amount;
    if (isFixedTx(t, catMap)) fixedPosted += t.amount;
    else if (t.date < today) spentBefore += t.amount;
    else if (t.date === today) spentToday += t.amount;
    else committedFuture += t.amount;
  }
  const upcomingList = upcomingRecurring(rules, today, period.end).filter((o) => o.rule.type === 'expense');
  const upcomingFixed = upcomingList.reduce((s, o) => s + o.amount, 0);
  const base = budget - fixedPosted - upcomingFixed - spentBefore - committedFuture;
  const todayAllowance = Math.max(0, Math.floor(base / daysLeft));
  const todayLeft = todayAllowance - spentToday;
  const afterToday = base - spentToday; // tiền còn tự do cho các ngày sau hôm nay
  const perDayAfter = daysLeft > 1 ? Math.max(0, Math.floor(afterToday / (daysLeft - 1))) : null;
  return {
    daysLeft,
    fixedPosted,
    spentBefore,
    spentToday,
    committedFuture,
    spent,
    upcomingFixed,
    upcomingList,
    dailyBase: base,
    todayAllowance,
    todayLeft,
    perDayAfter,
    freeLeft: afterToday,
    remaining: budget - spent,
    overBudget: afterToday < 0,
  };
}

/**
 * Dự báo cuối kỳ theo tốc độ chi tiêu hiện tại.
 * Tốc độ chỉ tính chi tiêu biến đổi (bỏ khoản định kỳ, trả góp và danh mục "cố định")
 * để tiền nhà không bị nhân lên theo số ngày.
 */
export function forecast({ settings, period, today, txs, rules, catMap }) {
  const elapsed = clamp(diffDays(period.start, today) + 1, 1, periodDays(period));
  const daysAfter = Math.max(0, diffDays(today, period.end));
  let variable = 0;
  let fixed = 0;
  let future = 0;
  let actualIncome = 0;
  for (const t of txs) {
    if (!inPeriod(t, period)) continue;
    if (t.type === 'income') actualIncome += t.amount;
    else if (t.type === 'expense') {
      if (t.date > today) future += t.amount;
      else if (isFixedTx(t, catMap)) fixed += t.amount;
      else variable += t.amount;
    }
  }
  const up = upcomingRecurring(rules, today, period.end);
  const upcomingExpense = up.filter((o) => o.rule.type === 'expense').reduce((s, o) => s + o.amount, 0);
  const upcomingIncome = up.filter((o) => o.rule.type === 'income').reduce((s, o) => s + o.amount, 0);
  const pace = variable / elapsed;
  const projectedSpend = Math.round(variable + fixed + future + pace * daysAfter + upcomingExpense);
  const projectedIncome = Math.max(actualIncome + upcomingIncome, settings.expectedIncome || 0);
  return {
    elapsed,
    pace: Math.round(pace),
    variable,
    fixed,
    projectedSpend,
    projectedIncome,
    projectedLeft: projectedIncome - projectedSpend,
    actualIncome,
    upcomingIncome,
    upcomingExpense,
  };
}

/** Trạng thái ngân sách từng danh mục. threshold: 0.8 = cảnh báo khi dùng 80%. */
export function budgetStatuses(categories, txs, p, threshold = 0.8) {
  const spent = new Map();
  for (const t of txs) {
    if (t.type !== 'expense' || !inPeriod(t, p)) continue;
    spent.set(t.categoryId, (spent.get(t.categoryId) || 0) + t.amount);
  }
  return categories
    .filter((c) => c.kind === 'expense' && c.budget > 0 && !c.archived)
    .map((c) => {
      const s = spent.get(c.id) || 0;
      const ratio = s / c.budget;
      return {
        category: c,
        spent: s,
        budget: c.budget,
        left: c.budget - s,
        ratio,
        status: ratio > 1 ? 'over' : ratio >= threshold ? 'warn' : 'ok',
      };
    })
    .sort((a, b) => b.ratio - a.ratio);
}

/** Tiến độ mục tiêu tiết kiệm. Nếu gắn với tài khoản, số đã tiết kiệm = số dư tài khoản đó. */
export function goalProgress(goal, balances, today) {
  const saved = goal.accountId ? Math.max(0, balances.get(goal.accountId) || 0) : goal.saved || 0;
  const remaining = Math.max(0, goal.target - saved);
  let monthsLeft = null;
  let perMonth = null;
  let overdue = false;
  if (goal.deadline) {
    const days = diffDays(today, goal.deadline);
    if (days < 0) overdue = remaining > 0;
    monthsLeft = Math.max(0, Math.ceil(days / 30.4375));
    perMonth = remaining > 0 ? Math.ceil(remaining / Math.max(1, monthsLeft)) : 0;
  }
  return {
    saved,
    remaining,
    ratio: goal.target > 0 ? Math.min(1, saved / goal.target) : 0,
    done: remaining === 0 && goal.target > 0,
    monthsLeft,
    perMonth,
    overdue,
  };
}

/** Xếp hạng danh mục/tài khoản theo tần suất dùng gần đây (cho nhập nhanh). */
export function usageRank(txs, type, key, today, days = 90) {
  const from = addDays(today, -days);
  const count = new Map();
  for (const t of txs) {
    if (t.type !== type || t.date < from) continue;
    count.set(t[key], (count.get(t[key]) || 0) + 1);
  }
  return count;
}

// ---------- Thẻ tín dụng: kỳ sao kê, ngày trừ tiền ----------
// Thẻ chốt sổ cuối tháng: tiền dùng trong tháng M được trừ vào ngày `payDay` của tháng M+1
// (gặp thứ Bảy, Chủ nhật, ngày lễ hoặc nghỉ Tết của ngân hàng thì dời sang ngày làm việc kế tiếp).
// Một kỳ được gọi theo THÁNG TRỪ TIỀN: kỳ '2026-12' = chi tiêu tháng 11/2026, trừ ngày 28/12/2026.

export const monthOf = (k) => k.slice(0, 7);

/** Cộng n tháng vào khoá tháng 'YYYY-MM'. */
export function addMonthKey(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  return keyOf(y, m + n, 1).slice(0, 7);
}

export const isMonthKey = (v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

/** Ngày thứ n (1, 2, 3…) là thứ Hai của tháng. */
function nthMonday(y, m, n) {
  return 1 + ((8 - weekday(keyOf(y, m, 1))) % 7) + 7 * (n - 1);
}
const equinox = (y, base) => Math.floor(base + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));

/** Ngày lễ quốc gia Nhật (theo luật hiện hành), chưa tính ngày nghỉ bù. */
function baseHoliday(k) {
  const { y, m, d } = parseKey(k);
  switch (m) {
    case 1: return d === 1 || d === nthMonday(y, 1, 2);
    case 2: return d === 11 || d === 23;
    case 3: return d === equinox(y, 20.8431);
    case 4: return d === 29;
    case 5: return d >= 3 && d <= 5;
    case 7: return d === nthMonday(y, 7, 3);
    case 8: return d === 11;
    case 9: return d === nthMonday(y, 9, 3) || d === equinox(y, 23.2488);
    case 10: return d === nthMonday(y, 10, 2);
    case 11: return d === 3 || d === 23;
    default: return false;
  }
}

/** Ngày lễ Nhật, gồm ngày nghỉ bù (lễ rơi vào Chủ nhật) và ngày kẹp giữa hai ngày lễ. */
export function isJpHoliday(k) {
  if (baseHoliday(k)) return true;
  for (let p = addDays(k, -1); baseHoliday(p); p = addDays(p, -1)) if (weekday(p) === 0) return true;
  return baseHoliday(addDays(k, -1)) && baseHoliday(addDays(k, 1));
}

/** Ngân hàng làm việc: không phải thứ Bảy, Chủ nhật, ngày lễ, 31/12 – 3/1. */
export function isBankDay(k) {
  const w = weekday(k);
  if (w === 0 || w === 6) return false;
  const md = k.slice(5);
  if (md === '12-31' || md === '01-02' || md === '01-03') return false;
  return !isJpHoliday(k);
}

export function nextBankDay(k) {
  let d = k;
  for (let i = 0; i < 15 && !isBankDay(d); i++) d = addDays(d, 1);
  return d;
}

/** Ngày trừ tiền của kỳ `month` ('YYYY-MM'). */
export function billDueDate(month, payDay = 27) {
  const [y, m] = month.split('-').map(Number);
  const pd = clamp(Math.floor(payDay) || 27, 1, 28);
  return nextBankDay(keyOf(y, m, pd));
}

export const BILLING_DEFAULT = Object.freeze({ payDay: 27, fixDay: 12, payFrom: null, autoPay: false, paidThrough: null });
export const billingOf = (a) => ({ ...BILLING_DEFAULT, ...(a?.billing || {}) });

/** Kỳ sao kê chứa giao dịch thẻ. Kỳ trả góp thứ i của món mua tháng M nằm ở kỳ M+i. */
export function stmtMonthOf(t) {
  if (t.installment) return addMonthKey(monthOf(t.installment.purchaseDate), t.installment.index);
  return addMonthKey(monthOf(t.date), 1);
}

/** Lịch các kỳ của món trả góp mua ngày `purchaseDate`: mỗi kỳ ghi vào ngày trừ tiền của kỳ đó. */
export function installmentPlan(total, count, purchaseDate, payDay = 27) {
  const base = Math.floor(total / count);
  const first = total - base * (count - 1); // phần lẻ dồn vào kỳ đầu
  const pm = monthOf(purchaseDate);
  return Array.from({ length: count }, (_, i) => ({
    index: i + 1,
    amount: i === 0 ? first : base,
    date: billDueDate(addMonthKey(pm, i + 1), payDay),
  }));
}

/**
 * Các kỳ sao kê của thẻ tín dụng, sắp theo tháng tăng dần.
 * - Chi tiêu và chuyển tiền ra từ thẻ cộng vào kỳ; tiền hoàn (thu nhập vào thẻ) trừ khỏi kỳ.
 * - Chuyển tiền VÀO thẻ là khoản trả thẻ (không phải một dòng của kỳ); có `stmt` thì gắn với kỳ đó.
 * - Số CHƯA TRẢ của từng kỳ suy ra từ dư nợ thực tế của thẻ: dư nợ được dồn cho kỳ mới nhất trước,
 *   nên khoản trả ghi tay (không gắn kỳ) hay sửa "dư nợ hiện tại" vẫn khớp. Kỳ ≤ paidThrough coi như đã xong.
 * status: paid (đã trả) · due (đến hạn, chưa ghi khoản trả) · fixed (đã chốt số tiền) ·
 *         open (hết tháng dùng, chưa chốt) · current (tháng đang dùng) · future (kỳ sau, vd. trả góp)
 * @returns {{list, leftover:number, debt:number, billing}}
 */
export function cardStatements(account, txs, balance, today) {
  const b = billingOf(account);
  const by = new Map();
  const get = (month) => {
    let s = by.get(month);
    if (!s) {
      const [y, m] = month.split('-').map(Number);
      s = {
        month,
        usageStart: keyOf(y, m - 1, 1),
        usageEnd: keyOf(y, m, 0),
        due: billDueDate(month, b.payDay),
        fixDate: b.fixDay ? keyOf(y, m, clamp(b.fixDay, 1, 28)) : null,
        items: [],
        payments: [],
        total: 0,
        unpaid: 0,
        status: 'current',
      };
      by.set(month, s);
    }
    return s;
  };
  for (const t of txs) {
    if (t.accountId === account.id) {
      const s = get(stmtMonthOf(t));
      s.items.push(t);
      s.total += t.type === 'income' ? -t.amount : t.amount;
    } else if (t.type === 'transfer' && t.toAccountId === account.id && isMonthKey(t.stmt)) {
      get(t.stmt).payments.push(t);
    }
  }
  const usageNow = monthOf(today);
  get(addMonthKey(usageNow, 1)); // kỳ của tháng đang dùng luôn có mặt
  const list = [...by.values()].sort((x, y) => (x.month < y.month ? -1 : 1));

  const settled = b.paidThrough || '';
  const debt = Math.max(0, -Math.round(balance || 0));
  let need = debt;
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    if (s.month <= settled) continue;
    if (s.total <= 0) {
      need -= s.total; // kỳ chỉ có tiền hoàn: các kỳ cũ hơn gánh phần đó
      continue;
    }
    s.unpaid = Math.min(Math.max(need, 0), s.total);
    need -= s.unpaid;
  }
  for (const s of list) {
    const usage = addMonthKey(s.month, -1);
    s.paid = Math.max(0, s.total - s.unpaid);
    if (s.month <= settled || (s.total > 0 && s.unpaid <= 0)) s.status = 'paid';
    else if (s.due <= today) s.status = s.total > 0 ? 'due' : 'paid';
    else if (usage > usageNow) s.status = 'future';
    else if (usage === usageNow) s.status = 'current';
    else if (s.fixDate && today >= s.fixDate) s.status = 'fixed';
    else s.status = 'open';
    s.items.sort((x, y) => {
      const a = stmtItemDate(x);
      const c = stmtItemDate(y);
      return a < c ? 1 : a > c ? -1 : (y.createdAt || '').localeCompare(x.createdAt || '');
    });
  }
  return { list, leftover: Math.max(0, need), debt, billing: b };
}

/** Ngày hiển thị của một dòng sao kê: kỳ trả góp hiện theo ngày mua. */
export const stmtItemDate = (t) => t.installment?.purchaseDate || t.date;

/** Kỳ gần nhất đã qua ngày trừ tiền (trước hôm nay) — mốc mặc định khi bắt đầu tự ghi khoản trả thẻ. */
export function lastSettledMonth(today, payDay = 27) {
  const m = monthOf(today);
  return billDueDate(m, payDay) < today ? m : addMonthKey(m, -1);
}

/** Kỳ nên xem trước: kỳ quá hạn, rồi kỳ sắp trừ tiền gần nhất, rồi tháng đang dùng. */
export function focusStatement(list) {
  return (
    list.find((s) => s.status === 'due') ||
    list.find((s) => (s.status === 'fixed' || s.status === 'open') && s.unpaid > 0) ||
    list.find((s) => s.status === 'current') ||
    list[list.length - 1] ||
    null
  );
}

/** Kỳ sắp bị trừ tiền (còn nợ) — cho thẻ ở Tổng quan. */
export function nextCardPayment(list) {
  return list.find((s) => s.status !== 'paid' && s.unpaid > 0) || null;
}

/**
 * Số dư dự kiến của tài khoản vào cuối ngày `until`:
 * số dư hiện tại + khoản định kỳ sắp ghi (sau hôm nay) − các khoản trừ khác (vd. tiền trả thẻ chưa ghi).
 */
export function projectBalance(accountId, balance, rules, today, until, outflows = []) {
  let bal = balance;
  for (const o of upcomingRecurring(rules, today, until)) {
    const r = o.rule;
    if (r.accountId === accountId) bal += r.type === 'income' ? o.amount : -o.amount;
    if (r.type === 'transfer' && r.toAccountId === accountId) bal += o.amount;
  }
  for (const o of outflows) if (o.date <= until) bal -= o.amount;
  return bal;
}
