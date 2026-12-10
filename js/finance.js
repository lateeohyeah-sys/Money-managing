// Các phép tính tài chính thuần (không phụ thuộc giao diện) — có kiểm thử trong tests/.
// Quy ước: số tiền là số nguyên yên, luôn dương; loại giao dịch quyết định dấu.
//   expense  : chi tiêu thực tế (tính vào chi)
//   income   : thu nhập (tính vào thu)
//   transfer : chuyển giữa 2 tài khoản của mình — KHÔNG tính vào thu hay chi.
//              (vd. nạp Suica, rút ATM, trả nợ thẻ tín dụng, chuyển sang tài khoản tiết kiệm)

import { parseKey, keyOf, daysInMonth, addDays, diffDays, maxKey, clamp } from './util.js';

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
 * Khoản CỐ ĐỊNH (giao dịch định kỳ, danh mục đánh dấu "cố định") và khoản định kỳ sắp tới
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
    if (t.recurringId || catMap.get(t.categoryId)?.fixed) fixedPosted += t.amount;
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
 * Tốc độ chỉ tính chi tiêu biến đổi (bỏ khoản định kỳ và danh mục "cố định")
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
      else if (t.recurringId || catMap.get(t.categoryId)?.fixed) fixed += t.amount;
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
