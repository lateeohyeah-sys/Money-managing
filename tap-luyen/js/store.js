// Trạng thái ứng dụng trong bộ nhớ + đồng bộ xuống IndexedDB. Dữ liệu chỉ nằm trên máy này.

import { STORES, getAll, write } from './db.js';
import { uid } from './util.js';
import { cleanActivity, cleanLog, cleanVideo, cleanSettings, migrate, DATA_VERSION } from './model.js';

// Màu cho từng bài: đỏ – đen – hồng – đỏ sẫm là chính, thêm vài màu dễ phân biệt cho bài tự thêm.
export const ACT_COLORS = ['#e3171e', '#1c1c1e', '#ff8c8c', '#8a0f1a', '#f08a00', '#2f6fdf', '#0f9d76', '#8e8e93'];
const DARK_MAP = { '#1c1c1e': '#e5e5ea', '#8a0f1a': '#e0525c', '#2f6fdf': '#5b8ff0' };
export const actColor = (hex, dark) => (dark && DARK_MAP[String(hex).toLowerCase()]) || hex;

export const DEFAULT_SETTINGS = {
  weekStart: 1,
  theme: 'light',
  lastBackupAt: null,
  welcomeDismissed: false,
  installHintDismissed: false,
  seeded: false,
  createdAt: null,
  dataVersion: 1,
};

/**
 * Mục tiêu mặc định (sửa được trong Cài đặt):
 *  - hop 500/tuần, HSPU 3 buổi × 5 hiệp × 5 cái = 75/tuần, 30 video nghe/tuần — mục tiêu bạn tự đặt.
 */
export function defaultActivities(now = new Date().toISOString()) {
  const a = (id, name, icon, color, kind, unit, weeklyTarget, perSet, days, extra, order) => ({
    id, name, icon, color, kind, unit, weeklyTarget, perSet, days,
    testable: false, tips: null, active: true, order, createdAt: now, ...extra,
  });
  return [
    a('hop', 'Handstand hop', '🤸', '#e3171e', 'reps', 'cái', 500, 3, [1, 3, 5, 6], { testable: true, tips: 'hop' }, 1),
    a('hspu', 'HSPU', '🙃', '#1c1c1e', 'reps', 'cái', 75, 5, [1, 3, 5], { testable: true, tips: 'hspu' }, 2),
    a('video', 'Video nghe', '🎧', '#8a0f1a', 'count', 'video', 30, 1, [1, 2, 3, 4, 5], { tips: 'listen' }, 4),
  ];
}

/** Mẫu bài tập để thêm nhanh. */
export const PRESETS = [
  { key: 'walk', name: 'Đi bằng tay', icon: '🚶', unit: 'mét', weeklyTarget: 60, perSet: 5, days: [2, 4, 6], color: '#f08a00' },
  { key: 'hold', name: 'Giữ trồng chuối', icon: '⏱️', unit: 'giây', weeklyTarget: 300, perSet: 30, days: [2, 4, 6], color: '#2f6fdf' },
  { key: 'shrug', name: 'Nhún vai dựa tường', icon: '🧱', unit: 'cái', weeklyTarget: 90, perSet: 10, days: [1, 3, 5], color: '#0f9d76' },
  { key: 'easy', name: 'Nghe thả lỏng', icon: '🎶', unit: 'phút', weeklyTarget: 60, perSet: 15, days: [0, 6], color: '#8e8e93' },
  { key: 'custom', name: '', icon: '💪', unit: 'cái', weeklyTarget: 30, perSet: 5, days: [1, 3, 5], color: '#e3171e' },
];

/** Mục luyện nghe (đếm số video) — chỉ hiện để thêm lại khi đã xoá. */
export const VIDEO_PRESET = {
  key: 'video', kind: 'count', name: 'Video nghe', icon: '🎧', unit: 'video',
  weeklyTarget: 30, perSet: 1, days: [1, 2, 3, 4, 5], color: '#8a0f1a', tips: 'listen',
};

export const state = {
  activities: [],
  logs: [],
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
  state.activities.sort(byOrder);
  state.logs.sort(byDateDesc);
}

export function maps() {
  if (!derived) derived = { act: new Map(state.activities.map((a) => [a.id, a])) };
  return derived;
}
export const actById = (id) => maps().act.get(id) || null;
export const activeActivities = () => state.activities.filter((a) => a.active);

function upsert(list, item) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item;
  else list.push(item);
}

function must(r) {
  if (r.error) throw new Error(r.error);
  return r.value;
}

export async function load() {
  const [activities, logs, videos, settingsRows] = await Promise.all(STORES.map((s) => getAll(s)));
  Object.assign(state, { activities, logs });
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of settingsRows) settings[row.key] = row.value;
  state.settings = settings;
  if (!settings.seeded) await seed();
  else if (settings.dataVersion < DATA_VERSION) await upgrade(videos);
  sortAll();
  emit('load');
}

async function seed() {
  const ops = [];
  if (!state.activities.length) {
    state.activities = defaultActivities();
    state.activities.forEach((v) => ops.push({ store: 'activities', op: 'put', value: v }));
  }
  state.settings.seeded = true;
  state.settings.createdAt = state.settings.createdAt || new Date().toISOString();
  state.settings.dataVersion = DATA_VERSION;
  for (const key of ['seeded', 'createdAt', 'dataVersion']) ops.push({ store: 'settings', op: 'put', value: { key, value: state.settings[key] } });
  await write(ops);
}

/**
 * Dữ liệu của bản cũ trên máy → dạng hiện tại (chạy một lần, một giao dịch CSDL):
 *  - từ 1.0: "Video nghe" chỉ còn đếm số lượng — video đã nghe đủ 4 bước thành bản ghi "1 video";
 *    mục tiêu hop 500/tuần, HSPU 3 buổi × 5 hiệp × 5 cái;
 *  - từ 1.1: video nghe 30/tuần, bỏ HSPU hạ chậm.
 */
async function upgrade(videos) {
  const from = state.settings.dataVersion || 1;
  const before = state.activities.map((a) => cleanActivity(a).value || a);
  const acts = new Map(before.map((a) => [a.id, a]));
  const oldVideos = from < 2 ? videos.map((v) => cleanVideo(v, acts).value).filter(Boolean) : [];
  const { activities, logs } = migrate({ activities: before, logs: state.logs, videos: oldVideos }, from);
  const find = (list, id) => list.find((x) => x.id === id);
  const changed = (id) => {
    const a = find(before, id);
    const b = find(activities, id);
    return a && b && (a.weeklyTarget !== b.weeklyTarget || a.perSet !== b.perSet);
  };
  const parts = [];
  if (state.activities.some((a) => a.kind === 'video')) parts.push('video nghe chỉ đếm số lượng');
  if (changed('hop')) parts.push('hop 500 cái/tuần');
  if (changed('hspu')) parts.push('HSPU 3 buổi × 5 hiệp × 5 cái');
  if (changed('video')) parts.push('video nghe 30/tuần');
  if (find(before, 'neg')?.active && !find(activities, 'neg')?.active) parts.push('bỏ HSPU hạ chậm');
  const removed = before.filter((a) => !find(activities, a.id));
  const have = new Set(state.logs.map((l) => l.id));
  const extra = logs.filter((l) => !have.has(l.id));
  const ops = [
    ...activities.map((value) => ({ store: 'activities', op: 'put', value })),
    ...removed.map((a) => ({ store: 'activities', op: 'delete', key: a.id })),
    ...extra.map((value) => ({ store: 'logs', op: 'put', value })),
    { store: 'videos', op: 'clear' },
    { store: 'settings', op: 'put', value: { key: 'dataVersion', value: DATA_VERSION } },
  ];
  await write(ops);
  state.activities = activities;
  state.logs = logs;
  state.settings.dataVersion = DATA_VERSION;
  upgradeNotice = parts.length ? `Đã cập nhật: ${parts.join(' · ')}` : null;
}

let upgradeNotice = null;
/** Lời báo một lần sau khi vừa chuyển dữ liệu của bản cũ (null nếu không có). */
export function takeUpgradeNotice() {
  const m = upgradeNotice;
  upgradeNotice = null;
  return m;
}

// ---------- Bản ghi tập ----------

export async function saveLog(input) {
  const log = must(cleanLog({ ...input, id: input.id || uid(), createdAt: input.createdAt || new Date().toISOString() }, maps().act));
  await write([{ store: 'logs', op: 'put', value: log }]);
  upsert(state.logs, log);
  sortAll();
  emit('log');
  return log;
}

/** Xoá và trả về bản ghi đã xoá (để "Hoàn tác"). */
export async function deleteLog(id) {
  const log = state.logs.find((l) => l.id === id);
  if (!log) return null;
  await write([{ store: 'logs', op: 'delete', key: id }]);
  state.logs = state.logs.filter((l) => l.id !== id);
  emit('log');
  return log;
}

// ---------- Bài tập ----------

export async function saveActivity(input) {
  const prev = input.id ? actById(input.id) : null;
  const order = prev?.order ?? Math.max(0, ...state.activities.map((a) => a.order ?? 0)) + 1;
  const act = must(cleanActivity({ ...prev, ...input, id: input.id || uid(), kind: prev?.kind || input.kind || 'reps', order }));
  await write([{ store: 'activities', op: 'put', value: act }]);
  upsert(state.activities, act);
  sortAll();
  emit('activity');
  return act;
}

/** Xoá bài tập cùng mọi bản ghi của nó (một giao dịch CSDL). */
export async function deleteActivity(id) {
  const logs = state.logs.filter((l) => l.activityId === id);
  const ops = [{ store: 'activities', op: 'delete', key: id }];
  logs.forEach((l) => ops.push({ store: 'logs', op: 'delete', key: l.id }));
  await write(ops);
  state.activities = state.activities.filter((a) => a.id !== id);
  state.logs = state.logs.filter((l) => l.activityId !== id);
  emit('activity');
}

export const usage = (id) => ({ logs: state.logs.filter((l) => l.activityId === id).length });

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
  for (const s of ['activities', 'logs']) {
    for (const v of data[s]) ops.push({ store: s, op: 'put', value: v });
  }
  // Giữ cờ riêng của máy này (không nằm trong bản sao lưu). Dữ liệu đã được chuyển sang dạng mới khi kiểm tra.
  const settings = {
    ...DEFAULT_SETTINGS,
    ...cleanSettings(data.settings),
    seeded: true,
    dataVersion: DATA_VERSION,
    installHintDismissed: state.settings.installHintDismissed,
  };
  settings.createdAt = settings.createdAt || new Date().toISOString();
  for (const [key, value] of Object.entries(settings)) ops.push({ store: 'settings', op: 'put', value: { key, value } });
  await write(ops);
  Object.assign(state, { activities: data.activities, logs: data.logs, settings });
  sortAll();
  emit('load');
}

/** Xoá sạch dữ liệu rồi tạo lại chương trình mặc định. */
export async function clearAll() {
  const keep = { installHintDismissed: state.settings.installHintDismissed };
  await write(STORES.map((s) => ({ store: s, op: 'clear' })));
  Object.assign(state, { activities: [], logs: [], settings: { ...DEFAULT_SETTINGS, ...keep } });
  await seed();
  await write([{ store: 'settings', op: 'put', value: { key: 'installHintDismissed', value: keep.installHintDismissed } }]);
  sortAll();
  emit('load');
}

export function snapshot() {
  return { activities: state.activities, logs: state.logs, settings: state.settings };
}
