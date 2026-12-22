// Ghi kết quả từng set vào ngày tập, đồng thời giữ dấu tích của bài và bộ đếm hop / HSPU khớp nhau.
// Mỗi set hop / HSPU là một bản ghi có mã cố định, nên sửa số thì ghi đè, bỏ set thì xoá đúng bản ghi đó.

import { state, dayRec, saveDay, applyLogs, actById } from './store.js';
import { pushSet, fixSet, popSet, clearItem, itemProgress } from './trainer-core.js';

const slug = (m) => m.id.replace(/\./g, '-');
const prefix = (k, m) => `w-${k}-${slug(m)}-`;

function logOf(k, m, n, reps) {
  const id = `${prefix(k, m)}${n}`;
  const old = state.logs.find((l) => l.id === id);
  return { id, activityId: m.act, date: k, reps, sets: 1, note: old?.note || '', createdAt: old?.createdAt || new Date().toISOString() };
}

/** Bản ghi hop / HSPU ứng với set thứ n: có số thì ghi, bằng 0 thì xoá. */
async function syncLog(k, m, n, reps) {
  if (!m.act || !actById(m.act)) return;
  const log = logOf(k, m, n, reps);
  if (reps > 0) await applyLogs({ put: [log] });
  else await applyLogs({ del: [log.id] });
}

/** Đủ set thì tích bài; thiếu lại (vừa bỏ một set) thì bỏ dấu tích. */
function change(rec, it, work) {
  const p = itemProgress(it, work);
  const was = itemProgress(it, rec.work);
  const checks = new Set(rec.checks || []);
  if (p.need && p.done >= p.need) checks.add(it.id);
  else if (was.done >= was.need) checks.delete(it.id);
  return { work, checks: [...checks] };
}

/** Ghi một set vừa tập. extra: { load, stage, ex }. */
export async function recordSet(k, it, m, value, good = true, extra = {}) {
  let n = 0;
  const rec = await saveDay(k, (r) => {
    const work = pushSet(r.work, m, value, good, extra);
    n = work[m.id].v.length - 1;
    return change(r, it, work);
  });
  await syncLog(k, m, n, Math.max(0, Math.round(value)));
  return rec;
}

/** Sửa số hoặc "đúng dáng" của set thứ `at`. */
export async function amendSet(k, it, m, at, patch) {
  const rec = await saveDay(k, (r) => change(r, it, fixSet(r.work, m, { ...patch, at })));
  if (patch.value != null) await syncLog(k, m, at, rec.work[m.id]?.v[at] ?? 0);
  return rec;
}

/** Bỏ set vừa ghi. */
export async function undoSet(k, it, m) {
  const n = (dayRec(k)?.work?.[m.id]?.v.length || 0) - 1;
  if (n < 0) return dayRec(k);
  const rec = await saveDay(k, (r) => change(r, it, popSet(r.work, m)));
  await syncLog(k, m, n, 0);
  return rec;
}

/** Xoá mọi kết quả của một bài trong ngày và bỏ dấu tích. Trả về hàm hoàn tác. */
export async function resetItem(k, it) {
  const old = dayRec(k);
  const mine = (it.moves || []).filter((m) => m.act);
  const logs = state.logs.filter((l) => mine.some((m) => l.id.startsWith(prefix(k, m))));
  const kept = Object.fromEntries((it.moves || []).filter((m) => old?.work?.[m.id]).map((m) => [m.id, old.work[m.id]]));
  const ticked = (old?.checks || []).includes(it.id);
  await saveDay(k, (r) => ({ work: clearItem(r.work, it), checks: (r.checks || []).filter((c) => c !== it.id) }));
  if (logs.length) await applyLogs({ del: logs.map((l) => l.id) });
  return async () => {
    await saveDay(k, (r) => ({ work: { ...r.work, ...kept }, checks: ticked ? [...new Set([...(r.checks || []), it.id])] : r.checks || [] }));
    if (logs.length) await applyLogs({ put: logs });
  };
}

export const hasWork = (k, it) => (it.moves || []).some((m) => dayRec(k)?.work?.[m.id]?.v.length);
