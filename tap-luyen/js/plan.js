// Logic thuần (không đụng giao diện hay CSDL): tuần tập, mục tiêu hôm nay, đề xuất mục tiêu.
// Mọi ngày là chuỗi 'YYYY-MM-DD' theo giờ máy.

import { addDays, weekday, diffDays, clamp } from './util.js';

/** Không dồn quá 1,5 lần lượng của một buổi bình thường (tránh quá tải khi lỡ buổi). */
export const CAP_FACTOR = 1.5;

/** Tuần chứa ngày k. weekStart: 1 = Thứ hai, 0 = Chủ nhật. */
export function weekRange(k, weekStart = 1) {
  const back = (weekday(k) - weekStart + 7) % 7;
  const start = addDays(k, -back);
  return { start, end: addDays(start, 6) };
}

export const weekDays = (range) => Array.from({ length: 7 }, (_, i) => addDays(range.start, i));

/** 4 bước nghe một video, theo thứ tự. */
export const STEP_KEYS = ['nosub', 'sub', 'analyze', 'relisten'];

/** Ngày hoàn thành video = ngày của bước xong sau cùng, chỉ khi đã xong cả 4 bước. */
export function videoDoneDate(steps) {
  if (!steps) return null;
  let last = null;
  for (const k of STEP_KEYS) {
    const d = steps[k];
    if (!d) return null;
    if (!last || d > last) last = d;
  }
  return last;
}

/** Số lần của một bản ghi: số hiệp × số cái mỗi hiệp. */
export const logTotal = (l) => (l.reps || 0) * (l.sets || 1);

/** Tổng theo từng ngày trong tuần của một hoạt động. Video tính theo ngày hoàn thành đủ 4 bước. */
export function dayTotals(activity, logs, videos, range) {
  const out = {};
  for (const k of weekDays(range)) out[k] = 0;
  if (activity.kind === 'video') {
    for (const v of videos) {
      if ((v.activityId || 'video') !== activity.id) continue;
      if (v.doneDate && v.doneDate >= range.start && v.doneDate <= range.end) out[v.doneDate] += 1;
    }
  } else {
    for (const l of logs) {
      if (l.activityId === activity.id && l.date >= range.start && l.date <= range.end) out[l.date] += logTotal(l);
    }
  }
  return out;
}

/**
 * Ngày tập trong tuần. Tuần đầu tiên (bắt đầu dùng app giữa tuần): các buổi trước ngày bắt đầu
 * không tính (không bị coi là lỡ).
 */
function plannedDays(activity, range, startKey) {
  const planDays = activity.days || [];
  const plannedAll = weekDays(range).filter((k) => planDays.includes(weekday(k)));
  const planned = startKey ? plannedAll.filter((k) => k >= startKey) : plannedAll;
  return { plannedAll, planned };
}

/** Mục tiêu của một tuần. Tuần đầu tiên: theo tỉ lệ số buổi còn lại (tuần trước khi bắt đầu = 0). */
export function weekTarget(activity, range, startKey = null) {
  const full = Math.max(0, activity.weeklyTarget || 0);
  const { plannedAll, planned } = plannedDays(activity, range, startKey);
  return planned.length < plannedAll.length ? Math.round((full * planned.length) / plannedAll.length) : full;
}

/**
 * Kế hoạch tuần của một hoạt động, tính lại mỗi ngày (giống "hạn mức mỗi ngày" của Ví Yên):
 * phần còn thiếu của tuần chia đều cho các ngày tập còn lại, nhưng không quá `cap` mỗi buổi.
 *
 * status:
 *  - free       : không đặt mục tiêu
 *  - done       : đã đủ mục tiêu tuần
 *  - todo       : hôm nay là ngày tập, còn phải làm
 *  - today-done : hôm nay đã làm đủ phần của hôm nay
 *  - rest       : hôm nay là ngày nghỉ của hoạt động này
 *  - missed     : hết ngày tập trong tuần mà vẫn còn thiếu
 *
 * startKey: ngày bắt đầu dùng app (hoặc ngày của bản ghi sớm nhất) — chỉ ảnh hưởng tuần đầu tiên.
 */
export function planWeek(activity, totals, range, today, startKey = null) {
  const days = weekDays(range);
  const fullTarget = Math.max(0, activity.weeklyTarget || 0);
  const { plannedAll, planned } = plannedDays(activity, range, startKey);
  const firstWeek = planned.length < plannedAll.length;
  const target = weekTarget(activity, range, startKey);
  let done = 0;
  let doneToday = 0;
  for (const k of days) {
    const v = totals[k] || 0;
    done += v;
    if (k === today) doneToday = v;
  }
  const doneOther = done - doneToday;
  const plannedLeft = planned.filter((k) => k >= today);
  const todayPlanned = planned.includes(today);
  const perSet = Math.max(1, activity.perSet || 1);
  const perSession = planned.length ? target / planned.length : target;
  const cap = Math.max(activity.kind === 'reps' ? perSet : 1, Math.ceil(perSession * CAP_FACTOR));
  const base = Math.max(0, target - doneOther); // phần còn phải làm, tính từ đầu hôm nay
  let todayGoal = 0;
  if (target > 0 && todayPlanned && plannedLeft.length) todayGoal = Math.min(cap, Math.ceil(base / plannedLeft.length));
  const todayLeft = Math.max(0, todayGoal - doneToday);
  const weekLeft = Math.max(0, target - done);
  // Nếu mỗi buổi còn lại chỉ làm tối đa `cap` thì có thể vẫn thiếu: báo trước, không ép dồn.
  const futurePlanned = plannedLeft.filter((k) => k > today).length;
  const capacity = (todayPlanned ? Math.max(cap, doneToday) : doneToday) + futurePlanned * cap;
  const shortfall = target ? Math.max(0, base - capacity) : 0;
  let status;
  if (target === 0) status = 'free';
  else if (weekLeft === 0) status = 'done';
  else if (todayPlanned) status = todayLeft > 0 ? 'todo' : 'today-done';
  else status = plannedLeft.length ? 'rest' : 'missed';
  return {
    target, fullTarget, firstWeek, done, doneToday, weekLeft, planned, plannedLeft, todayPlanned,
    todayGoal, todayLeft, perSet, perSession, cap, shortfall, status,
    pct: target ? Math.min(1, done / target) : 0,
  };
}

/** "3 hiệp × 3", "2 hiệp × 3 + 1 hiệp × 1" ... */
export function setsText(n, perSet) {
  if (!(n > 0)) return '';
  const p = Math.max(1, perSet || 1);
  if (n <= p) return `1 hiệp × ${n}`;
  const full = Math.floor(n / p);
  const rest = n % p;
  return rest ? `${full} hiệp × ${p} + 1 hiệp × ${rest}` : `${full} hiệp × ${p}`;
}

/**
 * Đề xuất mục tiêu tuần từ lần kiểm tra mức tối đa.
 *  - HSPU: mỗi hiệp ≈ 50% số tối đa (kiểu "grease the groove"), tuần ≈ 10 × tối đa (10–60).
 *  - Hạ chậm: giữ 10 cái/tuần khi còn dưới 5 HSPU, sau đó giảm.
 *  - Hop: mỗi hiệp ít hơn số hop đẹp tối đa 1 cái (dừng trước khi hỏng dáng), tuần = 20 hiệp.
 */
export function recommend({ hspuMax = null, hopMax = null } = {}) {
  const out = {};
  if (Number.isInteger(hspuMax) && hspuMax >= 0) {
    if (hspuMax === 0) {
      out.hspu = { weeklyTarget: 0, perSet: 1 };
      out.neg = { weeklyTarget: 15, perSet: 3 };
    } else {
      out.hspu = { weeklyTarget: clamp(10 * hspuMax, 10, 60), perSet: Math.max(1, Math.round(hspuMax / 2)) };
      out.neg = hspuMax >= 5 ? { weeklyTarget: 6, perSet: 2 } : { weeklyTarget: 10, perSet: 2 };
    }
  }
  if (Number.isInteger(hopMax) && hopMax >= 0) {
    const perSet = clamp(hopMax - 1, 2, 8);
    out.hop = { weeklyTarget: Math.min(120, 20 * perSet), perSet };
  }
  return out;
}

/** Lần kiểm tra mức gần nhất của một hoạt động: {date, reps} | null */
export function lastTest(logs, activityId) {
  let best = null;
  for (const l of logs) {
    if (l.activityId !== activityId || !l.test) continue;
    if (!best || l.date > best.date || (l.date === best.date && (l.createdAt || '') > (best.createdAt || ''))) best = l;
  }
  return best ? { date: best.date, reps: best.reps } : null;
}

/** Hiệp tốt nhất từ trước tới nay (số cái nhiều nhất trong một hiệp). */
export function bestSet(logs, activityId) {
  let best = null;
  for (const l of logs) {
    if (l.activityId !== activityId) continue;
    if (!best || l.reps > best.reps || (l.reps === best.reps && l.date < best.date)) best = l;
  }
  return best ? { date: best.date, reps: best.reps } : null;
}

/** Tổng của từng tuần, n tuần gần nhất (cũ → mới), tuần cuối là tuần hiện tại. */
export function weekHistory(activity, logs, videos, today, weekStart = 1, n = 8) {
  const cur = weekRange(today, weekStart);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(cur.start, -7 * i);
    const range = { start, end: addDays(start, 6) };
    const totals = dayTotals(activity, logs, videos, range);
    const done = Object.values(totals).reduce((s, v) => s + v, 0);
    out.push({ range, done, current: i === 0 });
  }
  return out;
}

/**
 * Số tuần liên tiếp đạt mục tiêu (tính lùi từ tuần trước; cộng tuần này nếu đã đạt).
 * Mỗi tuần so với mục tiêu của chính tuần đó (tuần đầu tiên theo tỉ lệ, xem weekTarget).
 */
export function streakWeeks(activity, logs, videos, today, weekStart = 1, startKey = null) {
  if (!(activity.weeklyTarget > 0)) return 0;
  const hist = weekHistory(activity, logs, videos, today, weekStart, 52);
  const met = (h) => {
    const t = weekTarget(activity, h.range, startKey);
    return t > 0 && h.done >= t;
  };
  let n = 0;
  for (let i = hist.length - 2; i >= 0; i--) {
    if (met(hist[i])) n++;
    else break;
  }
  if (met(hist[hist.length - 1])) n++;
  return n;
}

/**
 * Có nên kiểm tra lại mức tối đa không?
 * - Đã ≥ 14 ngày kể từ lần kiểm tra trước (hoặc từ buổi tập đầu tiên nếu chưa kiểm tra), hoặc
 * - đạt mục tiêu cả tuần trước lẫn tuần này, cả hai tuần đều sau lần kiểm tra đó (có thể đã khoẻ hơn).
 */
export function testDue(activity, logs, videos, today, weekStart = 1) {
  if (activity.kind !== 'reps' || !activity.testable) return null;
  const t = lastTest(logs, activity.id);
  let since = t?.date || null;
  if (!since) {
    for (const l of logs) if (l.activityId === activity.id && (!since || l.date < since)) since = l.date;
  }
  if (!since) return null;
  const days = diffDays(since, today);
  if (days >= 14) return { reason: t ? 'time' : 'first', days };
  const [prev, cur] = weekHistory(activity, logs, videos, today, weekStart, 2);
  const target = activity.weeklyTarget || 0;
  if (target && since <= prev.range.start && prev.done >= target && cur.done >= target) return { reason: 'streak', days };
  return null;
}
