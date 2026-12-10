// Kiểm tra & làm sạch từng loại dữ liệu. Dùng chung cho lúc lưu và lúc khôi phục bản sao lưu,
// nên dữ liệu trong máy luôn có cùng một dạng. Không đụng giao diện hay CSDL.

import { cleanText, cleanMultiline, isValidKey, safeLink } from './util.js';
import { STEP_KEYS, videoDoneDate } from './plan.js';

export const KINDS = ['reps', 'video'];
export const TIP_KEYS = ['hop', 'hspu', 'neg', 'listen'];
export const THEMES = ['light', 'dark', 'auto'];
export const LIMIT = {
  name: 40,
  unit: 12,
  note: 200,
  title: 120,
  notes: 4000,
  reps: 100000,
  sets: 1000,
  target: 100000,
  perSet: 10000,
  minutes: 600,
};

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const isInt = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const isIso = (v) => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));
const nowIso = () => new Date().toISOString();
const icon = (v, fallback) => (typeof v === 'string' && v.trim() && v.length <= 16 ? v.trim() : fallback);

/** @returns {{value:object}|{error:string}} */
export function cleanActivity(a, index = 0) {
  if (!isObj(a) || !isId(a.id)) return { error: 'mã không hợp lệ' };
  if (typeof a.name !== 'string') return { error: 'thiếu tên' };
  const name = cleanText(a.name, LIMIT.name);
  if (!name) return { error: 'thiếu tên' };
  if (!KINDS.includes(a.kind)) return { error: 'loại không hợp lệ' };
  const weeklyTarget = a.weeklyTarget ?? 0;
  if (!isInt(weeklyTarget, 0, LIMIT.target)) return { error: 'mục tiêu tuần không hợp lệ' };
  const perSet = a.kind === 'video' ? 1 : (a.perSet ?? 1);
  if (!isInt(perSet, 1, LIMIT.perSet)) return { error: 'số mỗi hiệp không hợp lệ' };
  const days = a.days ?? [];
  if (!Array.isArray(days) || days.length > 7 || !days.every((d) => isInt(d, 0, 6))) return { error: 'ngày tập không hợp lệ' };
  if (a.unit != null && typeof a.unit !== 'string') return { error: 'đơn vị không hợp lệ' };
  return {
    value: {
      id: a.id,
      name,
      icon: icon(a.icon, a.kind === 'video' ? '🎧' : '💪'),
      color: isColor(a.color) ? a.color.toLowerCase() : '#e3171e',
      kind: a.kind,
      unit: a.kind === 'video' ? 'video' : cleanText(a.unit, LIMIT.unit) || 'cái',
      weeklyTarget,
      perSet,
      days: [...new Set(days)].sort((x, y) => x - y),
      testable: a.kind === 'reps' && a.testable === true,
      tips: TIP_KEYS.includes(a.tips) ? a.tips : null,
      active: a.active !== false,
      order: Number.isFinite(a.order) ? a.order : index,
      createdAt: isIso(a.createdAt) ? a.createdAt : nowIso(),
    },
  };
}

/** acts: Map mã → bài tập (đã làm sạch). Lần kiểm tra mức được phép ghi 0 (chưa làm được cái nào). */
export function cleanLog(l, acts) {
  if (!isObj(l) || !isId(l.id)) return { error: 'mã không hợp lệ' };
  const a = acts.get(l.activityId);
  if (!a) return { error: 'bài tập không tồn tại' };
  if (a.kind !== 'reps') return { error: 'bài này không ghi theo số lần' };
  if (!isValidKey(l.date)) return { error: 'ngày không hợp lệ' };
  const test = l.test === true;
  if (!isInt(l.reps, test ? 0 : 1, LIMIT.reps)) return { error: 'số lần không hợp lệ' };
  const sets = l.sets ?? 1;
  if (!isInt(sets, 1, LIMIT.sets)) return { error: 'số hiệp không hợp lệ' };
  if (l.note != null && typeof l.note !== 'string') return { error: 'ghi chú không hợp lệ' };
  return {
    value: {
      id: l.id,
      activityId: a.id,
      date: l.date,
      reps: l.reps,
      sets: test ? 1 : sets,
      note: cleanText(l.note, LIMIT.note),
      test,
      createdAt: isIso(l.createdAt) ? l.createdAt : nowIso(),
    },
  };
}

export function cleanVideo(v, acts) {
  if (!isObj(v) || !isId(v.id)) return { error: 'mã không hợp lệ' };
  const activityId = v.activityId ?? 'video';
  const a = acts.get(activityId);
  if (!a || a.kind !== 'video') return { error: 'mục luyện nghe không tồn tại' };
  if (typeof v.title !== 'string') return { error: 'thiếu tên video' };
  const title = cleanText(v.title, LIMIT.title);
  if (!title) return { error: 'thiếu tên video' };
  const link = v.link == null ? '' : typeof v.link === 'string' ? safeLink(v.link) : null;
  if (link === null) return { error: 'link không hợp lệ (chỉ nhận http/https)' };
  const minutes = v.minutes ?? 0;
  if (!isInt(minutes, 0, LIMIT.minutes)) return { error: 'số phút không hợp lệ' };
  if (v.steps != null && !isObj(v.steps)) return { error: 'các bước nghe không hợp lệ' };
  const steps = {};
  for (const k of STEP_KEYS) {
    const d = v.steps?.[k] ?? null;
    if (d !== null && !isValidKey(d)) return { error: 'ngày của bước nghe không hợp lệ' };
    steps[k] = d;
  }
  if (v.notes != null && typeof v.notes !== 'string') return { error: 'ghi chú không hợp lệ' };
  return {
    value: {
      id: v.id,
      activityId,
      title,
      link,
      minutes,
      steps,
      notes: cleanMultiline(v.notes, LIMIT.notes),
      doneDate: videoDoneDate(steps), // luôn tính lại, không tin giá trị cũ
      createdAt: isIso(v.createdAt) ? v.createdAt : nowIso(),
    },
  };
}

/** Phần cài đặt được sao lưu (cờ riêng của từng máy như gợi ý cài đặt thì không). */
export function cleanSettings(s) {
  const o = isObj(s) ? s : {};
  return {
    weekStart: o.weekStart === 0 ? 0 : 1,
    theme: THEMES.includes(o.theme) ? o.theme : 'light',
    lastBackupAt: isIso(o.lastBackupAt) ? o.lastBackupAt : null,
    welcomeDismissed: o.welcomeDismissed === true,
    createdAt: isIso(o.createdAt) ? o.createdAt : null,
  };
}
