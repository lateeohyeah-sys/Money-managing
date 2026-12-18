// Cầu nối giữa dữ liệu trên máy và lịch tập (program.js): tính ngày, tuần, số hop / HSPU theo lịch.
// Không có giao diện ở đây để các màn hình và bảng trượt cùng dùng mà không vòng lặp import.

import { state, actById } from './store.js';
import { todayKey, addDays } from './util.js';
import { makeEnv, buildDay, buildWeek, markDone, dayTargets, mondayOf } from './program.js';
import { logTotal, lastTest } from './plan.js';
import { isManaged } from './model.js';

/** Môi trường tính lịch. HSPU max lấy cả từ "Kiểm tra hop & HSPU" (bản ghi kiểm tra mức). */
export function programEnv(today = todayKey()) {
  const extraTests = [];
  const t = lastTest(state.logs, 'hspu');
  if (t) extraTests.push({ id: t.date, test: { kind: 'check', hspu: t.reps } });
  return makeEnv({ prog: state.settings.program, days: state.days, today, extraTests });
}

/** Số đã ghi trong ngày của các bài theo lịch (hop, HSPU). */
export function dayCounts(k) {
  const out = {};
  for (const l of state.logs) {
    if (l.date !== k) continue;
    const a = actById(l.activityId);
    if (!isManaged(a)) continue;
    out[a.id] = (out[a.id] || 0) + logTotal(l);
  }
  return out;
}

/** Ngày k đã đánh dấu bài xong (theo dấu tích và số đã ghi). */
export function dayView(k, env = programEnv()) {
  return markDone(buildDay(k, env), dayCounts(k));
}

/** 7 ngày của tuần chứa k, đã đánh dấu. */
export function weekView(k, env = programEnv()) {
  return buildWeek(mondayOf(k), env).map((d) => markDone(d, dayCounts(d.k)));
}

/** Mục tiêu tuần (theo lịch) của một bài hop / HSPU, tuần bắt đầu Thứ hai `monday`. */
export function programWeekTarget(actId, monday, env = programEnv()) {
  let n = 0;
  for (let i = 0; i < 7; i++) n += dayTargets(buildDay(addDays(monday, i), env))[actId] || 0;
  return n;
}

/** Hôm nay và tuần này của một bài theo lịch: { today: {done, target, label}, week: {done, target} } */
export function managedInfo(actId, k = todayKey(), env = programEnv()) {
  const day = dayView(k, env);
  const target = dayTargets(day)[actId] || 0;
  const sess = day.sessions.find((s) => s.items.some((i) => i.counter?.act === actId));
  const mon = mondayOf(k);
  let wDone = 0;
  for (let i = 0; i < 7; i++) wDone += dayCounts(addDays(mon, i))[actId] || 0;
  const it = sess?.items.find((i) => i.counter?.act === actId);
  return {
    today: { done: dayCounts(k)[actId] || 0, target, label: sess?.name || '', perSet: it?.counter.perSet || null, blocked: it?.blocked || null },
    week: { done: wDone, target: programWeekTarget(actId, mon, env) },
  };
}
