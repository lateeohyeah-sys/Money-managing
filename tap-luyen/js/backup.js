// Sao lưu / khôi phục JSON và xuất CSV. Kiểm tra kỹ dữ liệu trước khi khôi phục.

import { cleanActivity, cleanLog, cleanVideo, cleanSettings, cleanDay, migrate, DATA_VERSION } from './model.js';
import { logTotal } from './plan.js';
import { EX } from './exercises.js';
import { practiceMove } from './moves.js';
import { partsOf, unitOf, loadText } from './trainer-core.js';

export const BACKUP_APP = 'so-tap';
// 2: từ Sổ Tập 1.1 — không còn danh sách video riêng (video nghe là bản ghi đếm số lượng).
// 3: từ Sổ Tập 2.0 — thêm danh sách ngày (bài đã tích, đau khuỷu, test) và lịch tập trong cài đặt.
// 4: từ Sổ Tập 3.0 — mỗi ngày có thêm kết quả từng set; cài đặt có thêm phần dẫn tập và bậc đang tập.
// Bản sao lưu 1, 2 và 3 vẫn khôi phục được: được chuyển sang dạng mới khi kiểm tra.
export const BACKUP_VERSION = 4;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const LIMITS = { activities: 100, logs: 200000, videos: 20000, days: 20000 };
const NAMES = { activities: 'bài tập', logs: 'bản ghi', videos: 'video', days: 'ngày' };

export function buildBackup(snap) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    dataVersion: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'Bản sao lưu Sổ Tập (lịch tập, nhật ký tập luyện & luyện nghe).',
    data: {
      activities: snap.activities,
      logs: snap.logs,
      days: snap.days || [],
      settings: cleanSettings(snap.settings),
    },
  };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Kiểm tra và làm sạch bản sao lưu.
 * @returns {{ok:true, data, summary} | {ok:false, errors:string[]}}
 */
export function validateBackup(obj) {
  if (!isObj(obj)) return { ok: false, errors: ['File không phải bản sao lưu Sổ Tập.'] };
  if (obj.app !== BACKUP_APP) {
    return { ok: false, errors: [obj.app === 'vi-yen' ? 'Đây là bản sao lưu của Ví Yên, không phải Sổ Tập.' : 'File này không được tạo bởi Sổ Tập.'] };
  }
  if (!Number.isInteger(obj.version) || obj.version < 1) return { ok: false, errors: ['Thiếu thông tin phiên bản.'] };
  if (obj.version > BACKUP_VERSION) return { ok: false, errors: ['Bản sao lưu đến từ phiên bản mới hơn. Hãy cập nhật ứng dụng.'] };
  const d = obj.data;
  if (!isObj(d)) return { ok: false, errors: ['Thiếu phần dữ liệu.'] };
  const legacy = obj.version < 2;
  // Dạng dữ liệu bên trong (mục tiêu, bài tập). Bản sao lưu của 1.1 chưa ghi trường này → dạng 2.
  const from = legacy ? 1 : obj.dataVersion == null ? 2 : obj.dataVersion;
  if (!Number.isInteger(from) || from < 1) return { ok: false, errors: ['Thiếu thông tin phiên bản.'] };
  if (from > DATA_VERSION) return { ok: false, errors: ['Bản sao lưu đến từ phiên bản mới hơn. Hãy cập nhật ứng dụng.'] };
  for (const k of Object.keys(LIMITS)) {
    if (k === 'videos' && !legacy) continue;
    if (k === 'days' && obj.version < 3) continue;
    if (!Array.isArray(d[k])) return { ok: false, errors: [`Thiếu danh sách ${NAMES[k]}.`] };
    if (d[k].length > LIMITS[k]) return { ok: false, errors: [`Quá nhiều ${NAMES[k]} (${d[k].length}).`] };
  }

  const errors = [];
  const add = (m) => errors.length < 15 && errors.push(m);
  const clean = (list, label, fn) => {
    const seen = new Set();
    const out = [];
    list.forEach((x, i) => {
      const r = fn(x, i);
      if (r.error) return add(`${label} #${i + 1}: ${r.error}`);
      if (seen.has(r.value.id)) return add(`${label} #${i + 1}: trùng mã`);
      seen.add(r.value.id);
      out.push(r.value);
    });
    return out;
  };

  let activities = clean(d.activities, 'Bài tập', cleanActivity);
  const acts = new Map(activities.map((a) => [a.id, a]));
  let logs = clean(d.logs, 'Bản ghi', (x) => cleanLog(x, acts));
  const videos = legacy ? clean(d.videos, 'Video', (x) => cleanVideo(x, acts)) : [];
  const days = obj.version >= 3 ? clean(d.days, 'Ngày', (x) => cleanDay(x)) : [];
  const settings = cleanSettings(d.settings);
  if (errors.length) return { ok: false, errors };
  if (from < DATA_VERSION) ({ activities, logs } = migrate({ activities, logs, videos }, from));

  const dates = logs.map((l) => l.date).sort();
  return {
    ok: true,
    data: { activities, logs, days, settings },
    summary: {
      exportedAt: typeof obj.exportedAt === 'string' && !Number.isNaN(Date.parse(obj.exportedAt)) ? obj.exportedAt : null,
      activities: activities.length,
      logs: logs.length,
      days: days.length,
      from: dates[0] || null,
      to: dates[dates.length - 1] || null,
      upgraded: from < DATA_VERSION,
    },
  };
}

export function parseBackupText(textContent) {
  let obj;
  try {
    obj = JSON.parse(textContent);
  } catch {
    return { ok: false, errors: ['File không đúng định dạng JSON.'] };
  }
  return validateBackup(obj);
}

// ---------- CSV ----------

function csvCell(v, isText) {
  let s = String(v ?? '');
  // Chống "CSV injection" khi mở bằng Excel/Numbers
  if (isText && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(snap) {
  const acts = new Map(snap.activities.map((a) => [a.id, a]));
  const header = ['Ngày', 'Bài', 'Mỗi hiệp', 'Số hiệp', 'Tổng', 'Đơn vị', 'Kiểm tra mức', 'Ghi chú'];
  const rows = [];
  for (const l of snap.logs) {
    const a = acts.get(l.activityId);
    const sets = a?.kind === 'reps';
    rows.push([l.date, csvCell(a?.name || '', true), sets ? l.reps : '', sets ? l.sets : '', logTotal(l), csvCell(a?.unit || '', true), l.test ? 'Có' : '', csvCell(l.note, true)]);
  }
  // Từng set của các buổi đã tập theo phần dẫn, mỗi set một dòng (hop và HSPU đã có ở trên)
  const logged = new Set(snap.logs.map((l) => l.id));
  for (const d of snap.days || []) {
    for (const [key, w] of Object.entries(d.work || {})) {
      if (w.v.some((_, i) => logged.has(`w-${d.id}-${key.replace(/\./g, '-')}-${i}`))) continue;
      const ex = w.ex || key.slice(key.lastIndexOf('.') + 1);
      const m = practiceMove(ex);
      if (!m || m.mode === 'do') continue;
      const parts = partsOf(m);
      const warm = key.split('.')[1] === 'warm';
      w.v.forEach((v, i) => {
        const note = [
          warm ? 'khởi động' : '',
          `set ${Math.floor(i / parts.length) + 1}`,
          parts[i % parts.length].label.toLowerCase(),
          w.load != null ? loadText(ex, w.load) : '',
          EX[ex].stages && w.stage != null ? EX[ex].stages[w.stage]?.name || '' : '',
          w.f[i] === 0 ? 'hỏng dáng' : '',
        ].filter(Boolean).join(', ');
        rows.push([d.id, csvCell(EX[ex].name, true), v, 1, v, unitOf(m) === 's' ? 'giây' : 'lần', '', csvCell(note, true)]);
      });
    }
  }
  rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return '﻿' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

// ---------- Lưu file (chỉ trên thiết bị — chia sẻ / lưu vào Tệp) ----------

export async function saveFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  // iPhone: bảng chia sẻ hệ thống cho phép "Lưu vào Tệp" (hoạt động cả khi mở từ màn hình chính).
  // Một số phiên bản iOS chỉ nhận chia sẻ file văn bản, nên thử thêm text/plain.
  if (typeof File === 'function' && navigator.canShare) {
    for (const type of [mime, 'text/plain']) {
      const file = new File([content], filename, { type });
      let can = false;
      try {
        can = navigator.canShare({ files: [file] });
      } catch {
        can = false;
      }
      if (!can) continue;
      try {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled';
        break; // lỗi khác: chuyển sang tải xuống
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloaded';
}
