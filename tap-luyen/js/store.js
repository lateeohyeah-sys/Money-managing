// Trạng thái ứng dụng trong bộ nhớ + đồng bộ xuống IndexedDB. Dữ liệu chỉ nằm trên máy này.

import { STORES, getAll, write } from './db.js';
import { uid, todayKey } from './util.js';
import { cleanActivity, cleanLog, cleanVideo, cleanSettings, cleanDay, cleanProgram, cleanPrefs, cleanStages, migrate, DATA_VERSION } from './model.js';
import { defaultProgram } from './program.js';
import { DEFAULT_PREFS } from './trainer-core.js';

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
  welcome2Dismissed: false, // thẻ chào Sổ Tập 2.0 và 3.0 (riêng từng máy)
  welcome3Dismissed: false,
  seeded: false,
  createdAt: null,
  dataVersion: 1,
  program: null, // lịch tập (xem program.js): ngày bắt đầu, giờ các buổi, giờ trong ngày…
  trainer: { ...DEFAULT_PREFS }, // phần dẫn tập (xem trainer-core.js)
  stages: {}, // bậc đang tập của các bài có bậc
};

/**
 * Bài mặc định:
 *  - hop và HSPU theo lịch tập (hand hop ở 2 buổi breaking, HSPU ở buổi B) — không chia theo tuần;
 *  - 30 video nghe/tuần (T2–T6) — mục tiêu bạn tự đặt, sửa được trong Cài đặt.
 */
export function defaultActivities(now = new Date().toISOString()) {
  const a = (id, name, icon, color, kind, unit, weeklyTarget, perSet, days, extra, order) => ({
    id, name, icon, color, kind, unit, weeklyTarget, perSet, days,
    testable: false, tips: null, active: true, order, createdAt: now, ...extra,
  });
  return [
    a('hop', 'Handstand hop', '🤸', '#e3171e', 'reps', 'cái', 0, 3, [], { testable: true, tips: 'hop' }, 1),
    a('hspu', 'HSPU', '🙃', '#1c1c1e', 'reps', 'cái', 0, 1, [], { testable: true, tips: 'hspu' }, 2),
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
  days: [],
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
  state.days.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function maps() {
  if (!derived) derived = { act: new Map(state.activities.map((a) => [a.id, a])), day: new Map(state.days.map((d) => [d.id, d])) };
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
  const [activities, logs, videos, settingsRows, days] = await Promise.all(STORES.map((s) => getAll(s)));
  // Kết quả từng set hỏng thì bỏ riêng phần đó, không mất cả ngày
  const readDay = (d) => cleanDay(d).value || cleanDay({ ...d, work: null }).value;
  Object.assign(state, { activities, logs, days: days.map(readDay).filter(Boolean) });
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of settingsRows) settings[row.key] = row.value;
  settings.program = cleanProgram(settings.program);
  settings.trainer = cleanPrefs(settings.trainer);
  settings.stages = cleanStages(settings.stages);
  state.settings = settings;
  if (!settings.seeded) await seed();
  else if (settings.dataVersion < DATA_VERSION) await upgrade(videos);
  else if (!settings.program) await setSettings({ program: defaultProgram(todayKey()) }, { silent: true });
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
  state.settings.program = state.settings.program || defaultProgram(todayKey());
  state.settings.weekStart = 1;
  for (const key of ['seeded', 'createdAt', 'dataVersion', 'program', 'weekStart']) ops.push({ store: 'settings', op: 'put', value: { key, value: state.settings[key] } });
  await write(ops);
}

/**
 * Dữ liệu của bản cũ trên máy → dạng hiện tại (chạy một lần, một giao dịch CSDL):
 *  - từ 1.0: "Video nghe" chỉ còn đếm số lượng — video đã nghe đủ 4 bước thành bản ghi "1 video";
 *  - từ 1.1: video nghe 30/tuần, bỏ HSPU hạ chậm;
 *  - từ 1.2: lịch tập 12 tuần (2.0) — hop và HSPU theo từng buổi, tuần luôn bắt đầu Thứ hai.
 */
async function upgrade(videos) {
  const from = state.settings.dataVersion || 1;
  const before = state.activities.map((a) => cleanActivity(a).value || a);
  const acts = new Map(before.map((a) => [a.id, a]));
  const oldVideos = from < 2 ? videos.map((v) => cleanVideo(v, acts).value).filter(Boolean) : [];
  const { activities, logs } = migrate({ activities: before, logs: state.logs, videos: oldVideos }, from);
  const find = (list, id) => list.find((x) => x.id === id);
  const parts = [];
  if (state.activities.some((a) => a.kind === 'video')) parts.push('video nghe chỉ đếm số lượng');
  const vb = find(before, 'video');
  const va = find(activities, 'video');
  if (vb && va && vb.weeklyTarget !== va.weeklyTarget) parts.push('video nghe 30/tuần');
  if (find(before, 'neg')?.active && !find(activities, 'neg')?.active) parts.push('bỏ HSPU hạ chậm');
  const removed = before.filter((a) => !find(activities, a.id));
  const have = new Set(state.logs.map((l) => l.id));
  const extra = logs.filter((l) => !have.has(l.id));
  const program = state.settings.program || defaultProgram(todayKey());
  const ops = [
    ...activities.map((value) => ({ store: 'activities', op: 'put', value })),
    ...removed.map((a) => ({ store: 'activities', op: 'delete', key: a.id })),
    ...extra.map((value) => ({ store: 'logs', op: 'put', value })),
    { store: 'videos', op: 'clear' },
    { store: 'settings', op: 'put', value: { key: 'dataVersion', value: DATA_VERSION } },
    { store: 'settings', op: 'put', value: { key: 'program', value: program } },
    { store: 'settings', op: 'put', value: { key: 'weekStart', value: 1 } },
  ];
  await write(ops);
  state.activities = activities;
  state.logs = logs;
  state.settings.dataVersion = DATA_VERSION;
  state.settings.program = program;
  state.settings.weekStart = 1;
  const head = from < 4 ? 'Đã lên Sổ Tập 2.0: lịch tập 12 tuần, hop và HSPU theo từng buổi' : 'Đã cập nhật';
  upgradeNotice = from < 4 || parts.length ? [head, ...parts].join(' · ') : null;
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

/** Ghi và xoá nhiều bản ghi trong một giao dịch (dùng khi dẫn tập ghi từng set hop / HSPU). */
export async function applyLogs({ put = [], del = [] }) {
  const logs = put.map((l) => must(cleanLog(l, maps().act)));
  const gone = del.filter((id) => state.logs.some((l) => l.id === id));
  if (!logs.length && !gone.length) return;
  await write([...logs.map((value) => ({ store: 'logs', op: 'put', value })), ...gone.map((key) => ({ store: 'logs', op: 'delete', key }))]);
  const out = new Set(gone);
  state.logs = state.logs.filter((l) => !out.has(l.id));
  logs.forEach((l) => upsert(state.logs, l));
  sortAll();
  emit('log');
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

export async function setSettings(patch, { silent = false } = {}) {
  Object.assign(state.settings, patch);
  await write(Object.entries(patch).map(([key, value]) => ({ store: 'settings', op: 'put', value: { key, value } })));
  if (!silent) emit('settings');
}

// ---------- Lịch tập & từng ngày ----------

export const program = () => state.settings.program;

/** Sửa lịch tập (ngày bắt đầu, giờ các buổi, giờ trong ngày, tuần tạm nghỉ…). */
export async function setProgram(patch) {
  const next = cleanProgram({ ...state.settings.program, ...patch });
  if (!next) throw new Error('Lịch tập không hợp lệ');
  await setSettings({ program: next });
  return next;
}

export const dayRec = (k) => maps().day.get(k) || null;

const isEmptyDay = (r) =>
  !r.checks.length && !Object.keys(r.work).length && r.pain == null && !r.sleepShort && !r.quick && !Object.keys(r.rpe).length && !r.test && !r.note;

let dayQueue = Promise.resolve();

/**
 * Ghi phần thay đổi của một ngày (gộp với bản ghi đang có). Bản ghi trống thì xoá cho gọn.
 * patch: phần thay đổi, hoặc hàm (bản ghi hiện tại) → phần thay đổi. Các lần ghi xếp hàng, không ghi đè nhau.
 */
export function saveDay(k, patch) {
  const job = dayQueue.then(() => putDay(k, patch));
  dayQueue = job.catch(() => {});
  return job;
}

async function putDay(k, patch) {
  const prev = dayRec(k) || { id: k };
  const change = typeof patch === 'function' ? patch(prev) : patch;
  const rec = must(cleanDay({ ...prev, ...change, id: k, updatedAt: new Date().toISOString() }));
  if (isEmptyDay(rec)) {
    await write([{ store: 'days', op: 'delete', key: k }]);
    state.days = state.days.filter((d) => d.id !== k);
  } else {
    await write([{ store: 'days', op: 'put', value: rec }]);
    upsert(state.days, rec);
  }
  emit('day');
  return rec;
}

/** Tích / bỏ tích một bài trong buổi. */
export function toggleCheck(k, itemId, on) {
  return saveDay(k, (r) => {
    const cur = new Set(r.checks || []);
    if (on) cur.add(itemId);
    else cur.delete(itemId);
    return { checks: [...cur] };
  });
}

// ---------- Toàn bộ dữ liệu ----------

/** Thay toàn bộ dữ liệu (khôi phục từ bản sao lưu đã kiểm tra). Một giao dịch CSDL duy nhất. */
export async function replaceAll(data) {
  const ops = STORES.map((s) => ({ store: s, op: 'clear' }));
  const days = data.days || [];
  for (const s of ['activities', 'logs']) {
    for (const v of data[s]) ops.push({ store: s, op: 'put', value: v });
  }
  for (const v of days) ops.push({ store: 'days', op: 'put', value: v });
  // Giữ cờ riêng của máy này (không nằm trong bản sao lưu). Dữ liệu đã được chuyển sang dạng mới khi kiểm tra.
  // Bản sao lưu cũ (trước 2.0) chưa có lịch tập: giữ lịch đang dùng trên máy.
  const settings = {
    ...DEFAULT_SETTINGS,
    ...cleanSettings(data.settings),
    seeded: true,
    dataVersion: DATA_VERSION,
    weekStart: 1,
    installHintDismissed: state.settings.installHintDismissed,
    welcome2Dismissed: state.settings.welcome2Dismissed,
    welcome3Dismissed: state.settings.welcome3Dismissed,
  };
  settings.program = settings.program || state.settings.program || defaultProgram(todayKey());
  settings.trainer = settings.trainer || cleanPrefs(state.settings.trainer);
  settings.stages = settings.stages || cleanStages(state.settings.stages);
  settings.createdAt = settings.createdAt || new Date().toISOString();
  for (const [key, value] of Object.entries(settings)) ops.push({ store: 'settings', op: 'put', value: { key, value } });
  await write(ops);
  Object.assign(state, { activities: data.activities, logs: data.logs, days, settings });
  sortAll();
  emit('load');
}

/** Xoá sạch dữ liệu rồi tạo lại chương trình mặc định. */
export async function clearAll() {
  const keep = { installHintDismissed: state.settings.installHintDismissed };
  await write(STORES.map((s) => ({ store: s, op: 'clear' })));
  Object.assign(state, { activities: [], logs: [], days: [], settings: { ...DEFAULT_SETTINGS, ...keep } });
  await seed();
  await write([{ store: 'settings', op: 'put', value: { key: 'installHintDismissed', value: keep.installHintDismissed } }]);
  sortAll();
  emit('load');
}

export function snapshot() {
  return { activities: state.activities, logs: state.logs, days: state.days, settings: state.settings };
}
