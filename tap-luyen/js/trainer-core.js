// Logic của phần dẫn tập: chia buổi thành từng bước (set, bên, nghỉ), ước lượng thời gian, nhịp đếm,
// lần tập trước, gợi ý tăng tải, lời khuyên khi hỏng dáng, tổng kết. Thuần, không giao diện hay CSDL.

import { EX, BEATS, PACE } from './exercises.js';
import { FIGS } from './fig/figures.js';
import { SIDES, practiceMove } from './moves.js';
import { dec } from './util.js';

/**
 * Cài đặt phần dẫn tập. sound: off | beep | voice. prep: giây vào thế. rest: nghỉ giữa các set giữ tĩnh.
 * auto: off = set nào cũng chờ bấm; set = tự sang set sau, bài mới thì chờ bấm; all = tự chạy cả buổi.
 * tempo: đếm nhịp từng lần cho các bài đếm lần.
 */
export const DEFAULT_PREFS = { sound: 'beep', prep: 5, auto: 'set', rest: 120, tempo: true };
export const SOUNDS = ['off', 'beep', 'voice'];
export const PREPS = [3, 5, 8, 10];
export const RESTS = [120, 150, 180];
export const AUTOS = ['off', 'set', 'all'];

/** Bài có bậc (hollow, L-sit, mở vai, HSPU, hand hop). */
export const STAGED = Object.keys(EX).filter((id) => EX[id].stages);

const ONE = [{ label: '' }];
export const partsOf = (m) => m.parts || (m.side ? SIDES : ONE);
export const needOf = (m) => m.sets * partsOf(m).length;
/** Khoảng giây hoặc lần cần đạt. */
export const targetOf = (m) => m.sec || m.reps || [0, 0];
export const unitOf = (m) => (m.reps || m.mode === 'amrap' ? 'lần' : 's');

// ---------- Nhịp ----------

/** Các pha của một lần: [{ label, sec, at }], theo đúng chuyển động của hình. null nếu bài không đếm nhịp. */
export function phasesOf(ex) {
  const b = BEATS[ex];
  if (!b) return null;
  const a = FIGS[ex]?.anim;
  const sec = b.sec || a.sec;
  const hold = b.hold || a.hold || [];
  const out = [];
  let at = 0;
  const add = (label, s) => {
    if (s > 0) out.push({ label, sec: s, at });
    at += s;
  };
  add('', hold[0] || 0);
  sec.forEach((s, i) => {
    add(b.say[i] || '', s);
    const h = hold[i + 1] || 0;
    add(h >= 0.7 ? b.mid || '' : b.say[i] || '', h);
  });
  return out;
}

export const repSeconds = (ex) => {
  const p = phasesOf(ex);
  return p ? p.reduce((n, x) => n + x.sec, 0) : PACE[ex] || 3;
};

/** Đang ở lần thứ mấy (từ 0) và pha nào sau `t` giây. */
export function beatAt(ex, t) {
  const p = phasesOf(ex);
  if (!p) return null;
  const total = p.reduce((n, x) => n + x.sec, 0);
  const rep = Math.floor(t / total);
  const u = t - rep * total;
  let i = p.length - 1;
  while (i > 0 && p[i].at > u + 1e-9) i--;
  return { rep, phase: i, label: p[i].label, left: p[i].at + p[i].sec - u, u, total };
}

// ---------- Các bước ----------

const restSec = (r, prefs) => (r === 'hold' ? prefs.rest : r || 0);

/**
 * Các bước theo đúng thứ tự tập. Động tác cùng `group` (kể cả ở hai bài liền nhau) xen kẽ từng set.
 * Mỗi bước: { item, move, set, part, n, rest } — n là vị trí trong danh sách kết quả của động tác đó.
 */
export function buildSteps(items, prefs = DEFAULT_PREFS) {
  const all = items.flatMap((it) => (it.moves || []).map((move) => ({ item: it.id, move })));
  const used = new Set();
  const steps = [];
  for (const head of all) {
    if (used.has(head.move.id)) continue;
    const mates = head.move.group ? all.filter((x) => x.move.group === head.move.group && !used.has(x.move.id)) : [head];
    mates.forEach((x) => used.add(x.move.id));
    const rounds = Math.max(...mates.map((x) => x.move.sets));
    for (let set = 0; set < rounds; set++) {
      const alive = mates.filter((x) => set < x.move.sets);
      const next = mates.filter((x) => set + 1 < x.move.sets);
      for (const x of alive) {
        const m = x.move;
        const parts = partsOf(m);
        // Hết bài xen kẽ thì nghỉ như bài đơn
        const alone = alive.length === 1 && next.length <= 1;
        const last = !next.length && x === alive[alive.length - 1];
        const rest = last && m.after != null ? m.after : alone && m.solo ? m.solo : restSec(m.rest, prefs);
        parts.forEach((_, part) => {
          const lastPart = part === parts.length - 1;
          steps.push({ item: x.item, move: m, set, part, n: set * parts.length + part, rest: lastPart ? rest : m.partRest || 0 });
        });
      }
    }
  }
  if (steps.length) steps[steps.length - 1].rest = 0;
  return steps;
}

/** Số giây một bước (kể cả vào thế), không tính nghỉ. */
export function stepSeconds(st, prefs = DEFAULT_PREFS) {
  const m = st.move;
  switch (m.mode) {
    case 'hold':
      return prefs.prep + m.sec[1];
    case 'reps':
      return 4 + ((m.reps[0] + m.reps[1]) / 2) * repSeconds(m.ex);
    case 'time':
      return m.sec[0];
    case 'max':
      return prefs.prep + 15;
    case 'amrap':
      return 4 + 10 * repSeconds(m.ex);
    default:
      return 30;
  }
}

/** Ước lượng phút cho các bước (nghỉ ít nhất 12 s khi đổi động tác để lấy đồ, vào chỗ). */
export function estimateMinutes(steps, prefs = DEFAULT_PREFS) {
  let s = 0;
  steps.forEach((st, i) => {
    const next = steps[i + 1];
    const change = next && next.move.id !== st.move.id;
    s += stepSeconds(st, prefs) + (next ? Math.max(st.rest, change ? 12 : 0) : 0);
  });
  return Math.round(s / 60);
}

// ---------- Kết quả đã ghi ----------

export const doneSets = (work, m) => Math.min(needOf(m), work?.[m.id]?.v.length || 0);
export const moveDone = (work, m) => doneSets(work, m) >= needOf(m);
export const stepDone = (work, st) => (work?.[st.move.id]?.v.length || 0) > st.n;

/**
 * Bước chưa làm đầu tiên kể từ `from`; hết thì vòng lại từ đầu; -1 nếu xong hết.
 * passed(bước): coi như xong vì lý do khác (đã tích tay, đã ghi bằng nút +3, đang bỏ qua…).
 */
export function nextStep(steps, work, from = 0, passed = () => false) {
  const open = (st) => !stepDone(work, st) && !passed(st);
  for (let i = from; i < steps.length; i++) if (open(steps[i])) return i;
  for (let i = 0; i < Math.min(from, steps.length); i++) if (open(steps[i])) return i;
  return -1;
}

/** Bắt đầu lại buổi đang dở: bước chưa làm đầu tiên sau bước cuối cùng đã làm (không quay lại bài đã bỏ qua). */
export function resumeStep(steps, work, passed) {
  let last = -1;
  steps.forEach((st, i) => {
    if (stepDone(work, st)) last = i;
  });
  return nextStep(steps, work, last + 1, passed);
}

/** Số set hop / HSPU đã ghi ngoài phần dẫn tập (nút +3 ở Hôm nay), để dẫn tập đếm tiếp từ đó. */
export function outsideSets(it, work) {
  const m = it.counter && (it.moves || []).find((x) => x.act === it.counter.act);
  if (!m) return 0;
  const mine = (work?.[m.id]?.v || []).reduce((n, x) => n + x, 0);
  return Math.max(0, Math.floor(((it.count || 0) - mine) / it.counter.perSet));
}

/** Bài đã tích bằng tay khi chưa đủ set: phần dẫn tập không bắt làm lại. */
export const tickedByHand = (it, work, checks = []) => {
  if (!checks.includes(it.id)) return false;
  const p = itemProgress(it, work);
  return p.done < p.need;
};

/** Tiến độ của một bài: { done, need } theo số lượt (mỗi bên một lượt), không tính phần "nếu còn sức". */
export function itemProgress(it, work) {
  let done = 0;
  let need = 0;
  for (const m of it.moves || []) {
    if (m.opt) continue;
    done += doneSets(work, m);
    need += needOf(m);
  }
  return { done, need };
}

/** Thêm kết quả một lượt; trả về bản `work` mới (không sửa bản cũ). */
export function pushSet(work, m, value, good = true, extra = {}) {
  const prev = work?.[m.id] || { v: [], f: [] };
  const rec = { ...prev, ...extra, v: [...prev.v, Math.max(0, Math.round(value))], f: [...prev.f, good ? 1 : 0] };
  return { ...(work || {}), [m.id]: rec };
}

/** Sửa một lượt (mặc định lượt cuối): số giây / lần, hoặc đúng dáng hay không. */
export function fixSet(work, m, { value, good, at } = {}) {
  const prev = work?.[m.id];
  const i = at ?? (prev?.v.length || 0) - 1;
  if (!prev || i < 0 || i >= prev.v.length) return work;
  const v = [...prev.v];
  const f = [...prev.f];
  if (value != null) v[i] = Math.max(0, Math.round(value));
  if (good != null) f[i] = good ? 1 : 0;
  return { ...work, [m.id]: { ...prev, v, f } };
}

/** Bỏ lượt cuối cùng. */
export function popSet(work, m) {
  const prev = work?.[m.id];
  if (!prev?.v.length) return work;
  const next = { ...work };
  if (prev.v.length === 1) delete next[m.id];
  else next[m.id] = { ...prev, v: prev.v.slice(0, -1), f: prev.f.slice(0, -1) };
  return next;
}

/** Xoá mọi kết quả của một bài. */
export function clearItem(work, it) {
  const next = { ...(work || {}) };
  for (const m of it.moves || []) delete next[m.id];
  return next;
}

// ---------- Lần trước và gợi ý ----------

const exOfKey = (key) => key.slice(key.lastIndexOf('.') + 1);

/** Các lần tập động tác `ex` trước ngày `before`, mới nhất trước. warm: có tính set khởi động không. */
export function historyOf(ex, days, { before = '9999-12-31', warm = false } = {}) {
  const out = [];
  for (const d of days) {
    if (d.id >= before || !d.work) continue;
    for (const [key, w] of Object.entries(d.work)) {
      if ((w.ex || exOfKey(key)) !== ex) continue;
      if (!warm && key.split('.')[1] === 'warm') continue;
      if (w.v.some((x) => x > 0)) out.push({ date: d.id, key, ...w });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.key < b.key ? -1 : 1));
}

export const loadText = (ex, load) => (load == null ? '' : `${dec(load)} ${EX[ex].load?.unit || ''}`.trim());

/** Các dòng kết quả của một buổi: một dòng, hoặc hai dòng trái / phải nếu tập từng bên. */
export function resultLines(h, m) {
  const list = (v) => v.join(' · ') || '—';
  if (!m.side) return [`${list(h.v)} ${unitOf(m)}`];
  return [`trái ${list(h.v.filter((_, k) => k % 2 === 0))}`, `phải ${list(h.v.filter((_, k) => k % 2 === 1))} ${unitOf(m)}`];
}

/** "12 · 12 · 11 lần · 6 kg" — bài từng bên thì tách trái, phải. */
export const resultText = (h, m) => `${resultLines(h, m).join(' | ')}${h.load != null ? ` · ${loadText(m.ex, h.load)}` : ''}`;

/**
 * Gợi ý cho lần này từ lần trước: { load, up, stageUp, text }.
 *  - bài có tạ hoặc độ nghiêng: mọi set chạm mức trên và đúng dáng thì tăng một nấc (lean cần 2 buổi liền);
 *  - bài có bậc: đủ giây ở mọi set thì gợi ý lên bậc.
 */
export function suggest(m, hist = [], stage = 0) {
  const e = EX[m.ex];
  const out = { load: null, up: false, stageUp: false, text: '' };
  if (m.light) return out;
  const last = hist[0] || null;
  const clean = (h, target) => h.v.length >= Math.min(2, needOf(m)) && h.v.every((x) => x >= target) && !h.f.includes(0);
  if (e.load) {
    out.load = last?.load ?? null;
    if (!last || last.load == null) {
      out.text = e.load.how || 'Chọn mức mà vài lần cuối thấy khó nhưng vẫn đúng dáng.';
      return out;
    }
    const top = Math.max(targetOf(m)[1], e.load.top);
    const sure = e.load.unit === 'cm' && m.mode === 'hold' ? hist.length >= 2 && hist[1].load === last.load && clean(hist[1], targetOf(m)[1]) && clean(last, targetOf(m)[1]) : clean(last, top);
    if (sure) {
      out.load = Math.round((last.load + e.load.step) * 100) / 100;
      out.up = true;
      out.text = `Lần trước đủ ${m.mode === 'hold' ? 'giây' : `${top} lần`} ở mọi set: hôm nay thêm ${loadText(m.ex, e.load.step)}.`;
    } else if (m.reps && last.v.some((x) => x < m.reps[0] - 2)) {
      out.load = Math.max(0, Math.round((last.load - e.load.step) * 100) / 100);
      out.text = `Lần trước có set dưới ${m.reps[0]} lần: bớt ${loadText(m.ex, e.load.step)} cho đúng dáng.`;
    } else {
      out.text = `Giữ ${loadText(m.ex, last.load)}; đủ ${m.mode === 'hold' ? `${targetOf(m)[1]} giây` : `${top} lần`} ở mọi set${m.mode === 'hold' ? ' hai buổi liền' : ''} thì tăng.`;
    }
    return out;
  }
  if (e.stages && e.stageUp) {
    const mine = hist.filter((h) => (h.stage ?? 0) === stage);
    if (stage < e.stages.length - 1 && mine[0] && clean(mine[0], e.stageUp)) {
      out.stageUp = true;
      out.text = `Lần trước giữ đủ ${e.stageUp} giây ở mọi set: thử lên bậc ${stage + 2}, ${e.stages[stage + 1].name.toLowerCase()}.`;
    } else {
      out.text = `Đủ ${e.stageUp} giây ở mọi set thì lên bậc sau.`;
      if (stage >= e.stages.length - 1) out.text = 'Đang ở bậc cao nhất. Giữ cho sạch.';
    }
  }
  return out;
}

/** Các bản dễ hơn có thể đổi ngay trong buổi (bài chỉ có gợi ý bằng chữ thì trả về mảng rỗng). */
export function easierOf(m) {
  const easier = EX[m.ex].easier;
  return (m.alt || (Array.isArray(easier) ? easier : [])).filter((x) => EX[x] && x !== m.ex);
}

/** Lời khuyên ngay trong buổi: hai lượt liền hỏng dáng, hoặc chưa giữ tới mức dưới. */
export function advise(m, w) {
  if (!w || w.v.length < 2 || m.light) return null;
  const n = w.v.length;
  const alt = easierOf(m);
  if (!w.f[n - 1] && !w.f[n - 2]) {
    return {
      kind: 'form',
      text: m.mode === 'hold' ? 'Hai set liền hỏng dáng. Giữ ngắn lại 1 giây cho sạch, hoặc đổi bản dễ hơn.' : 'Hai set liền hỏng dáng. Bớt số lần, hoặc giảm nặng cho đúng dáng.',
      alt,
    };
  }
  const lo = targetOf(m)[0];
  if (m.mode === 'hold' && lo >= 2 && w.v[n - 1] > 0 && w.v[n - 1] < lo && w.v[n - 2] < lo) {
    return { kind: 'short', text: `Hai set liền chưa tới ${lo} giây. Đổi bản dễ hơn sẽ giữ được lâu và đúng dáng hơn.`, alt };
  }
  return null;
}

// ---------- Test ----------

/** Kết quả test lấy từ các lượt đã ghi: số tốt nhất trong các lần đúng dáng; bài "5 × 20 s" thì đạt hay chưa. */
export function testFromWork(it, work) {
  const out = {};
  for (const m of it.moves || []) {
    const w = work?.[m.id];
    if (!m.field || !w?.v.length) continue;
    if (m.mode === 'max' || m.mode === 'amrap') out[m.field] = Math.max(0, ...w.v.filter((_, i) => w.f[i] !== 0));
    else if (w.v.length >= m.sets) out[m.field] = w.v.every((x, i) => x >= m.sec[1] && w.f[i] !== 0);
  }
  return out;
}

// ---------- Tiến bộ ----------

/** Cổng test ứng với từng động tác: vạch mục tiêu trên biểu đồ. */
const GATE_LINE = {
  tuck_para: { value: 5, label: 'cổng 1: 5 s' },
  tuck_floor: { value: 5, label: 'cổng 2: 5 s' },
  adv_tuck: { value: 3, label: 'cổng 3: 3 s' },
};

/**
 * Một động tác qua các buổi, cũ trước mới sau: { unit, zero, goal, points: [{ date, value, text }], best, last }.
 * Bài có tạ hoặc độ nghiêng thì theo kg, cm; bài khác theo giây hoặc số lần tốt nhất của lượt đúng dáng.
 * null nếu chưa có buổi nào.
 */
export function progressOf(ex, days) {
  const m = practiceMove(ex);
  const hist = historyOf(ex, days);
  if (!hist.length || !m || m.mode === 'time' || m.mode === 'do') return null;
  const loaded = !!EX[ex].load && hist.some((h) => h.load != null);
  const byDay = new Map();
  for (const h of hist) {
    const value = loaded ? h.load : Math.max(0, ...h.v.filter((_, i) => h.f[i] !== 0));
    if (value == null) continue;
    const old = byDay.get(h.date);
    if (!old || value > old.value) byDay.set(h.date, { date: h.date, value, text: resultText(h, m) });
  }
  const points = [...byDay.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!points.length) return null;
  const values = points.map((p) => p.value);
  return {
    unit: loaded ? EX[ex].load.unit : unitOf(m),
    zero: !loaded,
    goal: GATE_LINE[ex] || null,
    points,
    best: Math.max(...values),
    last: values[values.length - 1],
  };
}

/** Các động tác đã có kết quả (không tính khởi động), theo thứ tự trong thư viện. */
export function trainedEx(days) {
  const seen = new Set();
  for (const d of days)
    for (const [key, w] of Object.entries(d.work || {})) if (key.split('.')[1] !== 'warm' && w.v.some((x) => x > 0)) seen.add(w.ex || exOfKey(key));
  return Object.keys(EX).filter((id) => seen.has(id));
}

/** Các buổi đã tập theo phần dẫn trong một ngày: [{ type, sets, good, moves }]. */
export function daySessions(work) {
  const out = new Map();
  for (const [key, w] of Object.entries(work || {})) {
    const type = key.split('.')[0];
    const m = practiceMove(w.ex || exOfKey(key));
    const s = out.get(type) || { type, sets: 0, good: 0, moves: 0 };
    out.set(type, s);
    s.moves++;
    if (!m || m.mode === 'time' || m.mode === 'do') continue;
    w.v.forEach((x, i) => {
      if (!x) return;
      s.sets++;
      if (w.f[i] !== 0) s.good++;
    });
  }
  return [...out.values()];
}

// ---------- Tổng kết ----------

/** Tổng kết buổi: số lượt, tỉ lệ đúng dáng, giây giữ tĩnh, kỷ lục mới so với các lần trước. */
export function sessionStats(items, work, days, date) {
  let sets = 0;
  let good = 0;
  let holdSec = 0;
  const bests = [];
  for (const it of items) {
    for (const m of it.moves || []) {
      const w = work?.[m.id];
      if (!w?.v.length || m.mode === 'time' || m.mode === 'do') continue;
      w.v.forEach((x, i) => {
        if (!x) return;
        sets++;
        if (w.f[i] !== 0) good++;
        if (unitOf(m) === 's') holdSec += x;
      });
      if (m.light) continue;
      const ex = w.ex || m.ex;
      const mine = Math.max(0, ...w.v.filter((_, i) => w.f[i] !== 0));
      const old = historyOf(ex, days, { before: date });
      const loaded = !!EX[ex].load;
      const prev = old.length ? Math.max(0, ...old.flatMap((h) => h.v.filter((_, i) => h.f[i] !== 0))) : null;
      const prevLoad = old.length ? Math.max(0, ...old.map((h) => h.load ?? 0)) : null;
      if (loaded && w.load != null && prevLoad && w.load > prevLoad) bests.push({ ex, text: `${EX[ex].name}: ${loadText(ex, w.load)} (trước ${loadText(ex, prevLoad)})` });
      else if (!loaded && prev && mine > prev) bests.push({ ex, text: `${EX[ex].name}: ${mine} ${unitOf(m)} (trước ${prev} ${unitOf(m)})` });
    }
  }
  return { sets, good, holdSec, bests };
}
