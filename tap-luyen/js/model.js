// Kiểm tra & làm sạch từng loại dữ liệu. Dùng chung cho lúc lưu và lúc khôi phục bản sao lưu,
// nên dữ liệu trong máy luôn có cùng một dạng. Không đụng giao diện hay CSDL.

import { cleanText, cleanMultiline, isValidKey, safeLink, weekday } from './util.js';
import { STEP_KEYS, videoDoneDate } from './plan.js';
import { SESSION_KEYS, TEST_NUMS, TEST_BOOLS, NOW_VARIANTS, DEFAULT_SCHEDULE, DEFAULT_TIMES, isTime, mondayOf } from './program.js';
import { EX } from './exercises.js';
import { DEFAULT_PREFS, SOUNDS, PREPS, RESTS, AUTOS, STAGED } from './trainer-core.js';

// reps: ghi theo hiệp (số cái × số hiệp). count: chỉ đếm số lượng (vd. số video đã nghe).
// Bản 1.0 có loại 'video' (mỗi video một mục, 4 bước) — nay được đọc thành 'count'.
export const KINDS = ['reps', 'count'];
export const TIP_KEYS = ['hop', 'hspu', 'neg', 'listen'];
/** Bài do lịch tập quản lý (mục tiêu theo từng buổi, không chia theo tuần). */
export const MANAGED = ['hop', 'hspu'];
export const isManaged = (a) => !!a && MANAGED.includes(a.id) && a.kind === 'reps';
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
  const kind = a.kind === 'video' ? 'count' : a.kind;
  if (!KINDS.includes(kind)) return { error: 'loại không hợp lệ' };
  const weeklyTarget = a.weeklyTarget ?? 0;
  if (!isInt(weeklyTarget, 0, LIMIT.target)) return { error: 'mục tiêu tuần không hợp lệ' };
  const perSet = kind === 'count' ? 1 : (a.perSet ?? 1);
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
      kind,
      unit: a.kind === 'video' ? 'video' : cleanText(a.unit, LIMIT.unit) || (kind === 'count' ? 'lần' : 'cái'),
      weeklyTarget,
      perSet,
      days: [...new Set(days)].sort((x, y) => x - y),
      testable: kind === 'reps' && a.testable === true,
      tips: TIP_KEYS.includes(a.tips) ? a.tips : null,
      active: a.active !== false,
      order: Number.isFinite(a.order) ? a.order : index,
      createdAt: isIso(a.createdAt) ? a.createdAt : nowIso(),
    },
  };
}

/**
 * acts: Map mã → bài tập (đã làm sạch). Lần kiểm tra mức được phép ghi 0 (chưa làm được cái nào).
 * Bài đếm số lượng: luôn 1 "hiệp", reps là số lượng.
 */
export function cleanLog(l, acts) {
  if (!isObj(l) || !isId(l.id)) return { error: 'mã không hợp lệ' };
  const a = acts.get(l.activityId);
  if (!a) return { error: 'bài tập không tồn tại' };
  if (!isValidKey(l.date)) return { error: 'ngày không hợp lệ' };
  const test = a.kind === 'reps' && l.test === true;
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
      sets: test || a.kind === 'count' ? 1 : sets,
      note: cleanText(l.note, LIMIT.note),
      test,
      createdAt: isIso(l.createdAt) ? l.createdAt : nowIso(),
    },
  };
}

/** Video của bản 1.0 (chỉ dùng khi chuyển dữ liệu cũ, xem upgradeV1). */
export function cleanVideo(v, acts) {
  if (!isObj(v) || !isId(v.id)) return { error: 'mã không hợp lệ' };
  const activityId = v.activityId ?? 'video';
  const a = acts.get(activityId);
  if (!a || a.kind !== 'count') return { error: 'mục luyện nghe không tồn tại' };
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
    program: cleanProgram(o.program),
    trainer: isObj(o.trainer) ? cleanPrefs(o.trainer) : null, // null: bản sao lưu cũ, giữ cài đặt đang dùng trên máy
    stages: isObj(o.stages) ? cleanStages(o.stages) : null,
  };
}

/** Cài đặt phần dẫn tập (âm thanh, giây vào thế, tự chạy, nghỉ, nhịp). Giá trị lạ → mặc định. */
export function cleanPrefs(p) {
  const o = isObj(p) ? p : {};
  const pick = (k, list) => (list.includes(o[k]) ? o[k] : DEFAULT_PREFS[k]);
  return {
    sound: pick('sound', SOUNDS),
    prep: pick('prep', PREPS),
    auto: pick('auto', AUTOS),
    rest: pick('rest', RESTS),
    tempo: pick('tempo', [true, false]),
  };
}

/** Bậc đang tập của các bài có bậc: { hollow: 1, … }. Bỏ mã lạ và bậc không có. */
export function cleanStages(s) {
  const out = {};
  for (const id of STAGED) {
    const v = isObj(s) ? s[id] : null;
    if (isInt(v, 0, EX[id].stages.length - 1)) out[id] = v;
  }
  return out;
}

// ---------- Lịch tập ----------

const MAX_TEST = 600;

/** Một lần test (đầu vào, cổng, hoặc kiểm tra giữa khối). */
export function cleanTest(t) {
  if (!isObj(t)) return { error: 'kết quả test không hợp lệ' };
  const kind = ['entry', 'gate', 'check'].includes(t.kind) ? t.kind : null;
  if (!kind) return { error: 'loại test không hợp lệ' };
  const out = { kind, level: isInt(t.level, 1, 4) ? t.level : 1 };
  for (const f of TEST_NUMS) {
    if (t[f] == null) continue;
    if (!isInt(t[f], 0, MAX_TEST)) return { error: `số test không hợp lệ (${f})` };
    out[f] = t[f];
  }
  for (const f of TEST_BOOLS) if (typeof t[f] === 'boolean') out[f] = t[f];
  if (t.nowVariant != null) {
    if (!Object.hasOwn(NOW_VARIANTS, t.nowVariant)) return { error: 'bản mức hiện tại không hợp lệ' };
    out.nowVariant = t.nowVariant;
  }
  out.note = cleanText(t.note, LIMIT.note);
  return { value: out };
}

const WORK_LIMIT = { moves: 80, sets: 60, value: 9999, load: 300 };

/**
 * Kết quả từng set của một ngày: { 'A.next.tuck_para': { v: [3, 3, 2], f: [1, 1, 0], load?, stage?, ex? } }
 *  v: số giây hoặc số lần của từng lượt (0 = bỏ lượt đó); f: đúng dáng (1) hay hỏng dáng (0);
 *  load: kg hoặc cm; stage: bậc; ex: bản đã đổi sang (khi đổi bản dễ hơn).
 */
export function cleanWork(w) {
  if (w == null) return { value: {} };
  if (!isObj(w)) return { error: 'kết quả từng set không hợp lệ' };
  const out = {};
  for (const [key, r] of Object.entries(w).slice(0, WORK_LIMIT.moves)) {
    if (key.length > 60 || !/^[A-Za-z][A-Za-z0-9]{0,9}(\.[A-Za-z0-9_-]{1,24}){1,3}$/.test(key)) return { error: 'mã động tác không hợp lệ' };
    if (!isObj(r) || !Array.isArray(r.v)) return { error: `kết quả từng set không hợp lệ (${key})` };
    const v = r.v.slice(0, WORK_LIMIT.sets);
    if (!v.every((x) => isInt(x, 0, WORK_LIMIT.value))) return { error: `số của từng set không hợp lệ (${key})` };
    if (!v.length) continue;
    const rec = { v, f: v.map((_, i) => (Array.isArray(r.f) && r.f[i] === 0 ? 0 : 1)) };
    if (typeof r.load === 'number' && r.load >= 0 && r.load <= WORK_LIMIT.load) rec.load = Math.round(r.load * 100) / 100;
    if (isInt(r.stage, 0, 9)) rec.stage = r.stage;
    if (typeof r.ex === 'string' && /^[a-z0-9_]{1,24}$/.test(r.ex)) rec.ex = r.ex;
    out[key] = rec;
  }
  return { value: out };
}

/** Bản ghi một ngày: bài đã tích, kết quả từng set, đau khuỷu sáng nay, ngủ ít, bản 30 phút, gắng sức, test. */
export function cleanDay(r) {
  if (!isObj(r) || !isValidKey(r.id)) return { error: 'ngày không hợp lệ' };
  if (r.checks != null && !Array.isArray(r.checks)) return { error: 'danh sách bài đã tập không hợp lệ' };
  const checks = [...new Set((r.checks || []).filter((c) => typeof c === 'string' && /^[A-Za-z0-9_.-]{1,40}$/.test(c)))].slice(0, 120);
  if (r.pain != null && !isInt(r.pain, 0, 10)) return { error: 'mức đau không hợp lệ' };
  const rpe = {};
  if (r.rpe != null) {
    if (!isObj(r.rpe)) return { error: 'mức gắng sức không hợp lệ' };
    for (const t of SESSION_KEYS) {
      if (r.rpe[t] == null) continue;
      if (!isInt(r.rpe[t], 1, 10)) return { error: 'mức gắng sức không hợp lệ' };
      rpe[t] = r.rpe[t];
    }
  }
  let test = null;
  if (r.test != null) {
    const ct = cleanTest(r.test);
    if (ct.error) return ct;
    test = ct.value;
  }
  const work = cleanWork(r.work);
  if (work.error) return work;
  if (r.note != null && typeof r.note !== 'string') return { error: 'ghi chú không hợp lệ' };
  return {
    value: {
      id: r.id,
      checks,
      work: work.value,
      pain: r.pain ?? null,
      sleepShort: r.sleepShort === true,
      quick: r.quick === true,
      rpe,
      test,
      note: cleanText(r.note, LIMIT.note),
      updatedAt: isIso(r.updatedAt) ? r.updatedAt : nowIso(),
    },
  };
}

/** Ngày bắt đầu, giờ các buổi, giờ trong ngày, tuần tạm nghỉ / giảm tải, bản mức hiện tại. null nếu chưa có. */
export function cleanProgram(p) {
  if (!isObj(p) || !isValidKey(p.start)) return null;
  const schedule = {};
  for (const t of SESSION_KEYS) {
    const v = isObj(p.schedule) ? p.schedule[t] : null;
    schedule[t] = isObj(v) && isInt(v.day, 0, 6) && isTime(v.time) ? { day: v.day, time: v.time } : { ...DEFAULT_SCHEDULE[t] };
  }
  const times = { ...DEFAULT_TIMES };
  if (isObj(p.times)) {
    for (const [k, def] of Object.entries(DEFAULT_TIMES)) {
      const v = p.times[k];
      if (typeof def === 'number' ? isInt(v, 0, 240) : isTime(v)) times[k] = v;
    }
  }
  const weeks = {};
  if (isObj(p.weeks)) {
    for (const [k, v] of Object.entries(p.weeks).slice(0, 300)) {
      if (isValidKey(k) && weekday(k) === 1 && (v === 'off' || v === 'deload')) weeks[k] = v;
    }
  }
  return {
    start: mondayOf(p.start),
    schedule,
    times,
    weeks,
    nowVariant: Object.hasOwn(NOW_VARIANTS, p.nowVariant) ? p.nowVariant : 'touch',
  };
}

// ---------- Chuyển dữ liệu của Sổ Tập 1.0 ----------

/**
 * Phiên bản dạng dữ liệu hiện tại (lưu trong cài đặt 'dataVersion' và trong bản sao lưu).
 * 2: Sổ Tập 1.1 — video chỉ đếm số lượng, hop 500, HSPU 75.
 * 3: Sổ Tập 1.2 — video nghe 30/tuần, bỏ HSPU hạ chậm.
 * 4: Sổ Tập 2.0 — lịch tập 12 tuần; hop và HSPU theo từng buổi của lịch.
 */
export const DATA_VERSION = 4;

/** Mỗi video đã nghe đủ 4 bước → một bản ghi "1 video" vào ngày xong (tên video giữ trong ghi chú). */
export function legacyVideoLogs(videos) {
  return videos
    .filter((v) => v.doneDate)
    .map((v) => ({
      id: `v-${v.id}`.slice(0, 64),
      activityId: v.activityId,
      date: v.doneDate,
      reps: 1,
      sets: 1,
      note: cleanText(v.title, LIMIT.note),
      test: false,
      createdAt: v.createdAt,
    }));
}

/** Mục tiêu bạn chọn từ bản 1.1: hop 500/tuần; HSPU 3 buổi × 5 hiệp × 5 cái = 75/tuần. */
export function upgradeTargets(activities) {
  return activities.map((a) => {
    if (a.id === 'hop' && a.kind === 'reps') return { ...a, weeklyTarget: 500 };
    if (a.id === 'hspu' && a.kind === 'reps') return { ...a, weeklyTarget: 75, perSet: 5, days: a.days.length === 3 ? a.days : [1, 3, 5] };
    return a;
  });
}

/**
 * Dữ liệu bản 1.0 (đã làm sạch) → bản 1.1: video thành bản ghi đếm số lượng, áp mục tiêu mới.
 * Video chưa nghe xong không được tính nên bỏ.
 */
export function upgradeV1(activities, logs, videos) {
  const ids = new Set(logs.map((l) => l.id));
  const extra = legacyVideoLogs(videos).filter((l) => !ids.has(l.id));
  return { activities: upgradeTargets(activities), logs: [...logs, ...extra] };
}

/**
 * Bản 1.2: video nghe 30/tuần; bỏ "HSPU hạ chậm". Chưa ghi lần nào thì xoá hẳn,
 * đã có bản ghi thì chỉ tạm dừng để giữ lịch sử (xoá được trong Cài đặt).
 */
export function upgradeV2(activities, logs) {
  const used = new Set(logs.map((l) => l.activityId));
  return activities
    .filter((a) => !(a.id === 'neg' && !used.has('neg')))
    .map((a) => {
      if (a.id === 'neg') return { ...a, active: false };
      if (a.id === 'video' && a.kind === 'count') return { ...a, weeklyTarget: 30 };
      return a;
    });
}

/**
 * Bản 2.0: hop và HSPU theo lịch tập (hand hop ở 2 buổi breaking, HSPU ở buổi B) — không còn
 * mục tiêu tuần 500 / 75. Bản ghi cũ giữ nguyên.
 */
export function upgradeV3(activities) {
  return activities.map((a) => {
    if (a.id === 'hop' && a.kind === 'reps') return { ...a, weeklyTarget: 0, days: [], perSet: 3 };
    if (a.id === 'hspu' && a.kind === 'reps') return { ...a, weeklyTarget: 0, days: [], perSet: 1 };
    return a;
  });
}

/** Chuyển dữ liệu (đã làm sạch) từ dạng `from` lên dạng hiện tại. */
export function migrate({ activities, logs, videos = [] }, from) {
  let out = { activities, logs };
  if (from < 2) out = upgradeV1(out.activities, out.logs, videos);
  if (from < 3) out = { activities: upgradeV2(out.activities, out.logs), logs: out.logs };
  if (from < 4) out = { activities: upgradeV3(out.activities), logs: out.logs };
  return out;
}
