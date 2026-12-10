// Trạng thái ứng dụng trong bộ nhớ + đồng bộ xuống IndexedDB. Dữ liệu chỉ nằm trên máy này.

import { STORES, getAll, write } from './db.js';
import { uid, todayKey } from './util.js';
import { cleanActivity, cleanLog, cleanVideo, cleanSettings } from './model.js';
import { STEP_KEYS } from './plan.js';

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
};

/** Chương trình khởi đầu (xem README: vì sao chọn các con số này). Sửa được trong Cài đặt. */
export function defaultActivities(now = new Date().toISOString()) {
  const a = (id, name, icon, color, kind, weeklyTarget, perSet, days, extra, order) => ({
    id, name, icon, color, kind, unit: kind === 'video' ? 'video' : 'cái', weeklyTarget, perSet, days,
    testable: false, tips: null, active: true, order, createdAt: now, ...extra,
  });
  return [
    a('hop', 'Handstand hop', '🤸', '#e3171e', 'reps', 60, 3, [1, 3, 5, 6], { testable: true, tips: 'hop' }, 1),
    a('hspu', 'HSPU', '🙃', '#1c1c1e', 'reps', 20, 1, [1, 3, 5], { testable: true, tips: 'hspu' }, 2),
    a('neg', 'HSPU hạ chậm', '🐢', '#ff8c8c', 'reps', 10, 2, [1, 3, 5], { tips: 'neg' }, 3),
    a('video', 'Video nghe', '🎧', '#8a0f1a', 'video', 5, 1, [1, 2, 3, 4, 5], { tips: 'listen' }, 4),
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

/** Mục luyện nghe 4 bước — chỉ hiện để thêm lại khi đã xoá. */
export const VIDEO_PRESET = {
  key: 'video', id: 'video', kind: 'video', name: 'Video nghe', icon: '🎧', unit: 'video',
  weeklyTarget: 5, perSet: 1, days: [1, 2, 3, 4, 5], color: '#8a0f1a', tips: 'listen',
};

export const state = {
  activities: [],
  logs: [],
  videos: [],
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
const byCreatedDesc = (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '');

function sortAll() {
  state.activities.sort(byOrder);
  state.logs.sort(byDateDesc);
  state.videos.sort(byCreatedDesc);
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
  Object.assign(state, { activities, logs, videos });
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of settingsRows) settings[row.key] = row.value;
  state.settings = settings;
  if (!settings.seeded) await seed();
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
  ops.push({ store: 'settings', op: 'put', value: { key: 'seeded', value: true } });
  ops.push({ store: 'settings', op: 'put', value: { key: 'createdAt', value: state.settings.createdAt } });
  await write(ops);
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

// ---------- Video nghe ----------

export async function saveVideo(input) {
  const video = must(cleanVideo({ ...input, id: input.id || uid(), createdAt: input.createdAt || new Date().toISOString() }, maps().act));
  await write([{ store: 'videos', op: 'put', value: video }]);
  upsert(state.videos, video);
  sortAll();
  emit('video');
  return video;
}

export async function deleteVideo(id) {
  const video = state.videos.find((v) => v.id === id);
  if (!video) return null;
  await write([{ store: 'videos', op: 'delete', key: id }]);
  state.videos = state.videos.filter((v) => v.id !== id);
  emit('video');
  return video;
}

/** Bật/tắt một bước nghe. Trả về video đã lưu. */
export async function toggleStep(id, key, date = todayKey()) {
  const v = state.videos.find((x) => x.id === id);
  if (!v || !STEP_KEYS.includes(key)) return null;
  return saveVideo({ ...v, steps: { ...v.steps, [key]: v.steps[key] ? null : date } });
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

/** Xoá bài tập cùng mọi bản ghi / video của nó (một giao dịch CSDL). */
export async function deleteActivity(id) {
  const logs = state.logs.filter((l) => l.activityId === id);
  const videos = state.videos.filter((v) => v.activityId === id);
  const ops = [{ store: 'activities', op: 'delete', key: id }];
  logs.forEach((l) => ops.push({ store: 'logs', op: 'delete', key: l.id }));
  videos.forEach((v) => ops.push({ store: 'videos', op: 'delete', key: v.id }));
  await write(ops);
  state.activities = state.activities.filter((a) => a.id !== id);
  state.logs = state.logs.filter((l) => l.activityId !== id);
  state.videos = state.videos.filter((v) => v.activityId !== id);
  emit('activity');
}

export const usage = (id) => ({
  logs: state.logs.filter((l) => l.activityId === id).length,
  videos: state.videos.filter((v) => v.activityId === id).length,
});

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
  for (const s of ['activities', 'logs', 'videos']) {
    for (const v of data[s]) ops.push({ store: s, op: 'put', value: v });
  }
  // Giữ cờ riêng của máy này (không nằm trong bản sao lưu)
  const settings = {
    ...DEFAULT_SETTINGS,
    ...cleanSettings(data.settings),
    seeded: true,
    installHintDismissed: state.settings.installHintDismissed,
  };
  settings.createdAt = settings.createdAt || new Date().toISOString();
  for (const [key, value] of Object.entries(settings)) ops.push({ store: 'settings', op: 'put', value: { key, value } });
  await write(ops);
  Object.assign(state, { activities: data.activities, logs: data.logs, videos: data.videos, settings });
  sortAll();
  emit('load');
}

/** Xoá sạch dữ liệu rồi tạo lại chương trình mặc định. */
export async function clearAll() {
  const keep = { installHintDismissed: state.settings.installHintDismissed };
  await write(STORES.map((s) => ({ store: s, op: 'clear' })));
  Object.assign(state, { activities: [], logs: [], videos: [], settings: { ...DEFAULT_SETTINGS, ...keep } });
  await seed();
  await write([{ store: 'settings', op: 'put', value: { key: 'installHintDismissed', value: keep.installHintDismissed } }]);
  sortAll();
  emit('load');
}

export function snapshot() {
  return { activities: state.activities, logs: state.logs, videos: state.videos, settings: state.settings };
}
