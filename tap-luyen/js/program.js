// Lịch tập 12 tuần: planche (tuck → advanced tuck) 3 buổi + breaking 2 buổi mỗi tuần.
// Dữ liệu và logic thuần, không đụng giao diện hay CSDL. Nội dung theo tài liệu
// "Lịch tập Planche — từ tuck đến advanced tuck" (12/2026). Từng set của mỗi bài nằm ở moves.js,
// hình và mấu chốt của động tác nằm ở exercises.js.
// Ngày là chuỗi 'YYYY-MM-DD' theo giờ máy. Tuần tập luôn bắt đầu từ Thứ hai.

import { addDays, weekday, diffDays, pad } from './util.js';
import * as M from './moves.js';

// ---------- Giờ ----------

export const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const toMin = (t) => (isTime(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : 0);
export function fromMin(n) {
  const m = ((Math.round(n) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
/** "45 phút", "3 giờ", "3 giờ 20 phút" */
export function durText(min) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} phút`;
  return r ? `${h} giờ ${r} phút` : `${h} giờ`;
}

// ---------- Tuần ----------

export const mondayOf = (k) => addDays(k, -((weekday(k) + 6) % 7));
/** Mặc định tuần 1 bắt đầu Thứ hai tuần sau; tuần này là tuần 0 để làm test đầu vào. */
export const defaultStart = (today) => addDays(mondayOf(today), 7);
/** Ngày có thứ `wd` (0 = CN … 6 = T7) trong tuần bắt đầu từ Thứ hai `mon`. */
export const dayInWeek = (mon, wd) => addDays(mon, (wd + 6) % 7);

// ---------- Buổi tập & giờ mặc định ----------

export const SESSION_KEYS = ['A', 'B', 'BL', 'C', 'BM'];
export const PLANCHE = ['A', 'B', 'C'];
export const SESSIONS = {
  A: { name: 'Planche A', short: 'A', tag: 'Nặng' },
  B: { name: 'Planche B', short: 'B', tag: 'Vừa' },
  C: { name: 'Planche C', short: 'C', tag: 'Nặng + thử mức khó hơn' },
  BL: { name: 'Breaking nhẹ', short: 'Br', tag: 'Footwork, toprock, flow' },
  BM: { name: 'Breaking chính', short: 'Br+', tag: 'Hand hop, flare, press' },
};

/** Ngày thường tới chỗ tập sớm nhất 18:40; thứ Bảy buổi C buổi sáng, breaking chính buổi chiều. */
export const DEFAULT_SCHEDULE = {
  A: { day: 1, time: '18:40' },
  B: { day: 3, time: '18:40' },
  BL: { day: 4, time: '18:40' },
  C: { day: 6, time: '09:30' },
  BM: { day: 6, time: '16:00' },
};

/** Giờ trong ngày (sửa được trong Cài đặt). commute: phút đi tàu; home: phút từ chỗ tập về tới nhà. */
export const DEFAULT_TIMES = {
  wake: '06:30',
  weekendWake: '07:30',
  leave: '07:25',
  commute: 60,
  workStart: '08:30',
  workEnd: '17:30',
  home: 30,
  bed: '23:00',
};

/** Các bản "mức hiện tại" của khối 1 (chọn bản giữ đúng dáng được 15–20 s). */
export const NOW_VARIANTS = {
  touch: 'Tuck mũi chân chạm nhẹ',
  chair: 'Tuck chân kê ghế',
  spot: 'Tuck có bạn đỡ hông',
  lean: 'Planche lean chân sàn',
};

export function defaultProgram(today) {
  return {
    start: defaultStart(today),
    schedule: JSON.parse(JSON.stringify(DEFAULT_SCHEDULE)),
    times: { ...DEFAULT_TIMES },
    weeks: {},
    nowVariant: 'touch',
  };
}

// ---------- Ba khối và ba cổng ----------

export const LEVELS = {
  1: {
    name: 'Khối 1',
    goal: 'Sửa hông thấp, xây nền lean',
    next: { name: 'Tuck trên para', cue: 'Hông ngang vai, gối không tì tay, lưng tròn. Chưa giữ được 1 s thì làm frog → tuck lift thay thế.' },
    now: null, // theo bản bạn chọn (NOW_VARIANTS)
    try: { name: 'Tuck sàn, mũi chân chạm nhẹ', cue: 'Trên sàn phải nghiêng thêm vài cm so với para.' },
    lean: { name: 'Planche lean chân sàn', cue: 'Cả người thẳng một khối, nghiêng cả khối.' },
  },
  2: {
    name: 'Khối 2',
    goal: 'Tuck sạch trên para, bắt đầu sàn',
    next: { name: 'Tuck sàn', cue: 'Từ khối 2 tập cả trên sàn để cổ tay được rèn.' },
    now: { name: 'Tuck trên para đúng dáng', cue: 'Hông ngang vai suốt set.' },
    try: { name: 'Advanced tuck trên para có hỗ trợ', cue: 'Mũi chân chạm nhẹ bục phía sau, hoặc có bạn đỡ.' },
    lean: { name: 'Straddle lean, nhấc từng chân', cue: 'Hai chân dang rộng, nhấc lần lượt từng chân.' },
  },
  3: {
    name: 'Khối 3',
    goal: 'Tuck vững, thử advanced tuck',
    next: { name: 'Advanced tuck', cue: 'Lưng phẳng, đùi và thân khoảng 90°. Kê chân hoặc nhờ bạn đỡ nếu cần.' },
    now: { name: 'Tuck para hoặc sàn', cue: 'Chọn bản giữ hông ngang vai được suốt set.' },
    try: { name: 'Advanced tuck không hỗ trợ', cue: 'Lưng phẳng.' },
    lean: { name: 'Advanced tuck kê chân', cue: 'Lưng phẳng, mũi chân đặt nhẹ lên bục thấp hoặc chồng sách phía sau.' },
  },
};

export const GATES = {
  1: {
    pass: 'tuck para sạch 5–8 s, lean chân sàn 5 × 20 s',
    checks: [
      { f: 'tuckPara', min: 5, label: 'Tuck trên para sạch', unit: 's', need: 'từ 5 s (tốt: 8 s)' },
      { f: 'lean20', bool: true, label: 'Planche lean chân sàn 5 × 20 s' },
    ],
  },
  2: {
    pass: 'tuck para 3 × 10–15 s, tuck sàn giữ được 5 s',
    checks: [
      { f: 'para3x10', bool: true, label: 'Tuck para 3 × 10 s' },
      { f: 'tuckFloor', min: 5, label: 'Tuck sàn', unit: 's', need: 'từ 5 s' },
    ],
  },
  3: {
    pass: 'tuck 25–30 s, advanced tuck 3–5 s lưng phẳng',
    checks: [
      { f: 'tuckBest', min: 25, label: 'Tuck (para hoặc sàn)', unit: 's', need: 'từ 25 s (tốt: 30 s)' },
      { f: 'advTuck', min: 3, label: 'Advanced tuck lưng phẳng', unit: 's', need: 'từ 3 s (tốt: 5 s)' },
    ],
  },
};

/** Đích sau 12 tuần (qua cả 3 cổng). */
export const FINAL_GOAL = 'Advanced tuck thành mức chính, đích 10 s lưng phẳng';

// ---------- Vị trí trong lộ trình ----------

/**
 * Vị trí của ngày k:
 *  - phase 'before' | 'week0' | 'program'
 *  - pweek: tuần thứ mấy của lộ trình (tuần tạm nghỉ / giảm tải khẩn không làm tăng số tuần)
 *  - cycle: chu kỳ 4 tuần (0, 1, 2…), wib: tuần trong khối (1–4)
 *  - override: 'deload' (giảm tải ngay) | 'off' (tạm nghỉ) | null
 */
export function position(k, prog) {
  const monday = mondayOf(k);
  const raw = Math.floor(diffDays(prog.start, monday) / 7);
  if (raw < 0) {
    return { phase: raw === -1 ? 'week0' : 'before', monday, raw, pweek: 0, cycle: -1, wib: 0, override: null, deload: false, testWeek: false };
  }
  const weeks = prog.weeks || {};
  let skipped = 0;
  for (let i = 0; i < raw; i++) if (weeks[addDays(prog.start, 7 * i)]) skipped++;
  const override = weeks[monday] || null;
  const pweek = raw - skipped + 1;
  const cycle = Math.floor((pweek - 1) / 4);
  const wib = ((pweek - 1) % 4) + 1;
  return {
    phase: 'program',
    monday,
    raw,
    pweek,
    cycle,
    wib,
    override,
    deload: override === 'deload' || (!override && wib === 4),
    testWeek: !override && wib === 4,
  };
}

/** Thứ hai của tuần lộ trình thứ `pweek` (bỏ qua các tuần tạm nghỉ / giảm tải khẩn). */
export function programWeekMonday(pweek, prog) {
  const weeks = prog.weeks || {};
  let n = 0;
  for (let raw = 0; raw < 1100; raw++) {
    const mon = addDays(prog.start, 7 * raw);
    if (weeks[mon]) continue;
    if (++n === pweek) return mon;
  }
  return null;
}

// ---------- Test & cổng ----------

export const TEST_NUMS = ['tuckPara', 'tuckFloor', 'advTuck', 'nowMax', 'hspu', 'pppu'];
export const TEST_BOOLS = ['lean20', 'para3x10'];

/** Kết quả test gần nhất cho từng chỉ số, tính tới ngày `upto` (bao gồm). */
export function latestMaxes(days, upto = '9999-12-31') {
  const out = {};
  const list = days.filter((d) => d.test && d.id <= upto).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const d of list) {
    for (const f of TEST_NUMS) if (Number.isInteger(d.test[f])) out[f] = d.test[f];
  }
  return out;
}

/** Đối chiếu một lần test với tiêu chí của cổng (mức 1–3). */
export function evalGate(level, t) {
  const g = GATES[Math.min(Math.max(level, 1), 3)];
  const num = (v) => (Number.isInteger(v) ? v : -1);
  const best = Math.max(num(t?.tuckPara), num(t?.tuckFloor));
  const v = { ...(t || {}), tuckBest: best >= 0 ? best : null };
  const rows = g.checks.map((c) => {
    const value = v[c.f] ?? null;
    return { ...c, value, ok: c.bool ? value === true : Number.isInteger(value) && value >= c.min };
  });
  return { rows, ok: rows.every((r) => r.ok) };
}

/**
 * Kết quả cổng của chu kỳ `cycle` (test trong tuần 4, thường là buổi C).
 * Qua cổng khi đạt số giây VÀ đau khuỷu sáng hôm sau ≤ 2/10.
 * result: 'pass' | 'fail' | 'pending' (chờ số đau sáng hôm sau) | 'upcoming' | 'missed'
 */
export function gateAt(cycle, level, prog, dayMap, today) {
  const mon = programWeekMonday(4 * cycle + 4, prog);
  const planned = mon ? dayInWeek(mon, prog.schedule.C.day) : null;
  const base = { cycle, level: Math.min(level, 3), mon, planned };
  let found = null;
  if (mon) {
    for (let i = 0; i < 7; i++) {
      const k = addDays(mon, i);
      const t = dayMap.get(k)?.test;
      if (t && t.kind === 'gate') found = { k, t };
    }
  }
  if (!found) return { ...base, result: mon && addDays(mon, 6) < today ? 'missed' : 'upcoming' };
  const ev = evalGate(level, found.t);
  const painDate = addDays(found.k, 1);
  const painNext = dayMap.get(painDate)?.pain ?? null;
  const result = !ev.ok ? 'fail' : painNext == null ? 'pending' : painNext <= 2 ? 'pass' : 'fail';
  return { ...base, date: found.k, test: found.t, eval: ev, painDate, painNext, result };
}

/** Mức (khối) dùng trong chu kỳ `cycle` và kết quả các cổng trước đó. Mức 4 = đã qua cả 3 cổng. */
export function levelFor(cycle, prog, dayMap, today) {
  let level = 1;
  const gates = [];
  for (let c = 0; c < cycle; c++) {
    const g = gateAt(c, level, prog, dayMap, today);
    gates.push(g);
    if (g.result === 'pass' && level < 4) level++;
  }
  return { level, gates };
}

/** Giữ tối đa của "mức hiện tại" để đổi % ra giây. */
export function nowMaxFor(level, maxes) {
  if (level <= 1) return maxes.nowMax ?? null;
  if (level === 2) return maxes.tuckPara ?? null;
  if (level === 3) return maxes.tuckFloor ?? maxes.tuckPara ?? null;
  return maxes.advTuck ?? null;
}

// ---------- Liều theo tuần (tuần 1, 2, 3, 4 giảm tải) ----------

export const NEXT_SETS = [6, 7, 8, 4];
export const NEXT_SEC = ['2–3', '2–3', '2–4', '2'];
export const NOW_SETS = [4, 5, 5, 3];
export const NOW_PCT = [0.5, 0.6, 0.7, 0.5];
export const LEAN_DOSE = ['4 × 15 s', '5 × 15 s', '5 × 20 s', '2–3 × 15 s, nghiêng vừa'];
export const PPPU_DOSE = ['3 × 5', '4 × 5', '4 × 6–8', '2 × 5'];

/** HSPU: tuần 1 5 × 1 + 3 hạ chậm; tuần 2 6 × 1 + 3; tuần 3 5 × 2 (max vẫn 2 thì 6 × 1); giảm tải 3 × 1. */
export function hspuDose(wib, max) {
  if (wib === 4) return { sets: 3, reps: 1, neg: 0 };
  if (Number.isInteger(max) && max >= 4) return { sets: 5, reps: Math.max(1, Math.round(max / 2)), neg: 0 };
  if (wib === 1) return { sets: 5, reps: 1, neg: 3 };
  if (wib === 2) return { sets: 6, reps: 1, neg: 3 };
  return Number.isInteger(max) && max > 2 ? { sets: 5, reps: 2, neg: 0 } : { sets: 6, reps: 1, neg: 0 };
}

// ---------- Từng bài trong buổi ----------

const REST_HOLD = 'nghỉ 2–3 phút giữa các set';
const STOP = 'Dừng set khi hông tụt, khuỷu cong, vai nhún lên tai hoặc đau nhói.';
const HOLLOW = 'Lưng dưới dính sàn suốt set; hở lưng là dừng.';
const HOP_FORM = 'Chỉ tính hop đẹp: hông vẫn nằm trên vai. Hông bắt đầu đá ra sau thì dừng hiệp.';

function item(type, key, title, dose, o = {}) {
  return {
    id: `${type}.${key}`,
    key,
    title,
    dose,
    rest: o.rest || '',
    lines: (o.lines || []).filter(Boolean),
    counter: o.counter || null,
    optional: o.optional === true,
    info: o.info === true,
    blocked: o.blocked || null,
    action: o.action || null,
    tips: o.tips || null,
    moves: (o.moves || []).map((m) => ({ ...m, id: `${type}.${key}.${m.ex}` })),
  };
}

export const painText = (p) => (p >= 6 ? '6+/10' : `${p}/10`);

function warm(type, mode, o = {}) {
  const moves = M.warmMoves(mode);
  if (mode === 'test') {
    return item(type, 'warm', 'Khởi động kỹ', '15–20 phút', {
      ...o,
      moves,
      lines: ['Như mọi buổi (cổ tay, scap push-up, hollow body, lên dần) nhưng lâu hơn, tới khi thấy sung.'],
    });
  }
  if (mode === 'quick') {
    return item(type, 'warm', 'Khởi động nhanh', '8 phút', {
      ...o,
      moves,
      lines: ['Cổ tay 4 phút.', 'Scap push-up 1 × 10.', 'Planche lean nhẹ 2 × 10 s, frog stand 1 × 5 s.'],
    });
  }
  if (mode === 'break') {
    return item(type, 'warm', 'Khởi động', '10 phút', {
      ...o,
      moves,
      lines: ['Cổ tay 5 phút: xoay, rock tới – lui – sang ngang.', 'Toprock, footwork nhẹ cho nóng người.'],
    });
  }
  return item(type, 'warm', 'Khởi động', '12 phút', {
    ...o,
    moves,
    lines: [
      'Cổ tay 5 phút: xoay, rock tới – lui – sang ngang, nâng gót bàn tay 10 lần.',
      'Scap push-up 2 × 10: đẩy sàn xa, gù lưng trên; nhún vai xuống trên para 2 × 10.',
      'Hollow body 2 × 20 s và cat–cow chống tay 5 lần.',
      'Lên dần: planche lean nhẹ 2 × 10 s → frog stand 2 × 5 s → 1 lần tuck 2 s.',
    ],
  });
}

const stretch = (type, o = {}) =>
  item(type, 'stretch', 'Giãn cẳng tay', 'khoảng 30 s mỗi mặt', { ...o, moves: M.stretchMoves(), lines: ['Giãn mặt trong và mặt ngoài cẳng tay, mỗi bên khoảng 30 s.'] });

function primer(type) {
  return item(type, 'primer', 'Frog → tuck lift (mồi)', '3 × 3 lần, giữ 1–3 s', {
    moves: M.primerMoves(),
    lines: [
      'Từ frog trên para (gối tì tay), lean tới đến khi gối nhẹ rời tay, giữ 1–3 s rồi hạ lại.',
      'Bỏ bài này khi tuck sạch được 8 s.',
    ],
    tips: 'planche',
  });
}

function nextItem(type, ctx, sets, sec) {
  const L = LEVELS[ctx.level];
  return item(type, 'next', `Mức tiếp · ${L.next.name}`, `${sets} × ${sec} s`, {
    rest: REST_HOLD,
    moves: M.nextMoves(ctx.level, sets, sec),
    lines: [L.next.cue, 'Vào thế nhanh, đẩy sàn mạnh nhất ngay giây đầu.', STOP],
    tips: 'planche',
  });
}

function nowItem(type, ctx, idx) {
  const sets = NOW_SETS[idx];
  const pct = NOW_PCT[idx];
  const max = nowMaxFor(ctx.level, ctx.maxes);
  const variant = NOW_VARIANTS[ctx.nowVariant] || NOW_VARIANTS.touch;
  const name = ctx.level === 1 ? variant : LEVELS[ctx.level].now.name;
  const dose = max ? `${sets} × ${Math.max(2, Math.round(pct * max))} s` : `${sets} × ${Math.round(pct * 100)}% max`;
  return item(type, 'now', `Mức hiện tại · ${name}`, dose, {
    rest: REST_HOLD,
    moves: M.nowMoves(ctx.level, ctx.nowVariant, ctx.maxes, sets, pct, max),
    lines: [
      max
        ? `${Math.round(pct * 100)}% của max ${max} s (lần test gần nhất).`
        : `Chưa có số test nên tạm tính theo max ${M.ASSUMED_MAX} s. Ghi test ở tab Lịch để app tính đúng sức bạn.`,
      ctx.level === 1
        ? 'Chọn bản giữ đúng dáng 15–20 s: mũi chân chạm nhẹ, kê ghế, có bạn đỡ hông; chưa giữ được thì planche lean chân sàn. Đổi bản trong Cài đặt.'
        : LEVELS[ctx.level].now.cue,
      'Giữ đúng dáng: hông ngang vai, vai vượt cổ tay, khuỷu thẳng.',
    ],
    tips: 'planche',
  });
}

function hspuItem(type, ctx, wib) {
  const d = hspuDose(wib, ctx.maxes.hspu);
  return item(type, 'hspu', 'HSPU', `${d.sets} × ${d.reps}${d.neg ? ` + ${d.neg} lần hạ chậm 5 s` : ''}`, {
    rest: 'nghỉ 90 s – 2 phút',
    counter: { act: 'hspu', target: d.sets * d.reps, perSet: d.reps },
    moves: M.hspuMoves(d),
    lines: [
      'Biên độ khuỷu 90° như hiện tại; đạt 5 × 3 thì hạ sâu dần tới đầu chạm sàn.',
      d.neg ? 'Hạ chậm: hạ người thật chậm 5 s tới khi đầu chạm nhẹ thảm, không cần đẩy lên.' : '',
      Number.isInteger(ctx.maxes.hspu) && ctx.maxes.hspu >= 4 ? `Max ${ctx.maxes.hspu} cái: 5 set, mỗi set khoảng nửa max.` : '',
    ],
    tips: 'hspu',
  });
}

function pppu(type, idx, onPara = false) {
  return item(type, 'pppu', onPara ? 'Pseudo planche push-up trên para' : 'Pseudo planche push-up', PPPU_DOSE[idx], {
    rest: 'xen kẽ với row, nghỉ 45–60 s',
    moves: M.pppuMoves(PPPU_DOSE[idx], onPara),
    lines: [
      onPara ? 'Lean sâu hơn buổi A một chút.' : '',
      'Xuống 3 s, khuỷu sát người, ngón tay xoay ra ngoài 45°, vai luôn vượt cổ tay.',
      'Chọn độ lean làm được khoảng 8–10 lần; đạt 4 × 8 sạch thì lean thêm 3–5 cm.',
    ],
  });
}

function row(type, deload) {
  return item(type, 'row', 'Row ba lô một tay', deload ? '2 × 10 mỗi bên' : '3 × 10–12 mỗi bên', {
    rest: 'xen kẽ với pseudo planche push-up',
    moves: M.rowMoves(deload),
    lines: [
      'Tay kia chống ghế (ghế đủ dài thì tì thêm gối); kéo khuỷu về hông, siết bả vai 1 s.',
      'Chất sách hoặc chai nước sao cho tới lần 10–12 thấy khó.',
      'Có xà thấp ở công viên (鉄棒) thì inverted row 3 × 8–12 là bản kéo tốt hơn.',
    ],
  });
}

function core(type, deload) {
  return item(type, 'core', 'Core nén', deload ? '2 × 8 nhấc gót + 2 × 10 s L-sit' : '3 × 8–10 nhấc gót + 3 × 10–15 s L-sit', {
    moves: M.coreMoves(deload),
    lines: ['Ngồi chống tay cạnh hông, kéo gối sát ngực, nhấc gót.', 'Tuck L-sit trên para, bậc đang tập.'],
  });
}

function protect(type, deload) {
  return item(type, 'protect', 'Bảo vệ khớp', deload ? 'curl 1 × 12–15 + wrist curl 1 × 15' : 'curl 2 × 12–15 + wrist curl 2 × 15', {
    moves: M.protectMoves(deload),
    lines: [
      'Curl bắp tay với ba lô, chai nước hoặc dây chun (lên 1 s, xuống 3 s): bắt buộc vì bạn từng đau mặt trong khuỷu.',
      'Wrist curl và reverse wrist curl với chai nước.',
    ],
  });
}

function lean(type, ctx, idx) {
  const L = LEVELS[ctx.level];
  return item(type, 'lean', `Lean · ${L.lean.name}`, LEAN_DOSE[idx], {
    rest: REST_HOLD,
    moves: M.leanMoves(ctx.level, LEAN_DOSE[idx], idx === 3),
    lines: [L.lean.cue, idx === 3 ? 'Nghiêng vừa, không giữ khó.' : 'Chọn độ lean sâu nhất giữ được khoảng 25–30 s.', 'Đẩy sàn ra xa, vai xa tai, cuộn hông.'],
    tips: 'planche',
  });
}

function familiar(type) {
  // Tuần 0: tùy chọn hết, không tính là lỡ buổi
  return [
    warm(type, 'full', { optional: true }),
    item(type, 'choose', 'Thử bài để chọn mức', 'nhẹ, không tập nặng', {
      optional: true,
      moves: M.chooseMoves(),
      lines: [
        'Tuck trên para: thử vài lần ngắn, quay phim ngang xem hông có ngang vai không.',
        'Tìm "mức hiện tại": bản bạn giữ đúng dáng được 15–20 s (mũi chân chạm nhẹ, kê ghế, bạn đỡ hông, hoặc planche lean chân sàn).',
        'Test đầu vào làm ở buổi C cuối tuần.',
      ],
      tips: 'planche',
    }),
    stretch(type, { optional: true }),
  ];
}

function testItem(type, ctx, kind) {
  const common = [
    'Test là bài đầu tiên của buổi; mỗi bài thử tối đa 2 lần, nghỉ 3–5 phút, lấy lần tốt nhất.',
    'Lần nào hông thấp hơn vai hoặc khuỷu cong thì không tính.',
    'Quay phim ngang: điện thoại ngang hông, cách 2–3 m. Kiểm: vai vượt cổ tay, vai và hông gần ngang, gối sau khuỷu, khuỷu thẳng.',
  ];
  if (kind === 'entry') {
    return item(type, 'test', 'Test đầu vào', 'tuck, mức hiện tại, lean, PPPU, HSPU', {
      action: 'test',
      moves: M.testMoves('entry', 1, ctx.nowVariant),
      lines: [
        ...common,
        'Tuck trên para đúng dáng: max giây, tính từ lúc gối rời tay tới khi hông tụt hoặc khuỷu cong.',
        'Mức hiện tại: bản bạn chọn, max giây.',
        'Planche lean chân sàn: dán băng keo đánh dấu vị trí mũi chân ở độ lean sâu nhất giữ được 20 s.',
        'Pseudo planche push-up: max lần ở một độ lean cố định (đánh dấu vị trí tay).',
        'HSPU: max lần và độ sâu (khuỷu 90° hay đầu chạm sàn).',
      ],
    });
  }
  const g = GATES[ctx.level];
  return item(type, 'test', ctx.done12 ? 'Test định kỳ' : `Test cổng ${ctx.level}`, g.pass, {
    action: 'test',
    moves: M.testMoves('gate', ctx.level, ctx.nowVariant),
    lines: [`Qua cổng khi: ${g.pass}, và đau khuỷu sáng hôm sau ≤ 2/10.`, ...common, 'Thêm nếu còn sức: HSPU max, pseudo planche push-up max.'],
  });
}

function hopItem(type, key, ctx, { minutes, sets, optional = false, strict = false }) {
  const p = ctx.pain;
  let blocked = null;
  if (strict && p == null) blocked = { need: 'pain', text: 'Ghi khuỷu sáng nay trước: chỉ hop khi ≤ 2/10.' };
  else if (strict && p > 2) blocked = { text: `Khuỷu sáng nay ${painText(p)}: hôm nay bỏ hand hop.` };
  else if (!strict && p != null && p > 3) blocked = { text: `Khuỷu sáng nay ${painText(p)}: bỏ hand hop, làm phần không chống tay.` };
  return item(type, key, 'Hand hop', `${minutes} · ${sets === 1 ? '1 hiệp' : `khoảng ${sets} hiệp`} × 3`, {
    rest: 'nghỉ 60–90 s giữa các hiệp',
    optional,
    blocked,
    counter: { act: 'hop', target: sets * 3, perSet: 3 },
    moves: M.hopMoves(sets, 3),
    lines: [
      HOP_FORM,
      strict ? 'Chỉ làm khi khuỷu sáng nay ≤ 2/10.' : 'Khuỷu trên 3/10 thì dừng.',
      'Nảy bằng vai, khuỷu luôn thẳng; siết bụng và mông trước khi nảy.',
    ],
    tips: 'hop',
  });
}

/** Mở vai trước khi hop: người bị lùi khi hop một tay vì vai chưa mở hết. Tùy chọn, không tính vào số bài của buổi. */
function openItem(type, ctx) {
  const p = ctx.pain;
  return item(type, 'open', 'Mở vai áp tường', '2 × 20–30 s + nhún vai 2 × 6', {
    rest: 'xen kẽ, nghỉ 60 s',
    optional: true,
    blocked: p != null && p > 3 ? { text: `Khuỷu sáng nay ${painText(p)}: bỏ phần chống tay.` } : null,
    moves: M.openMoves(),
    lines: ['Vai mở đủ 180° thì hông mới nằm trên tay, hop mới không bị lùi ra sau.', 'Tay cách tường 20 cm, giữ sạch 30 s thì sát dần 10 rồi 5 cm.'],
    tips: 'hop',
  });
}

// ---------- Một buổi tập ----------

/**
 * Số phút của từng buổi, ước lượng từ chính các set (moves.js) với nghỉ 2 phút giữa các set giữ tĩnh;
 * kiểm thử giữ cho bảng này không lệch xa ước lượng. Ba số: tuần 1, 2, 3 của khối.
 */
const MINUTES = {
  A: { normal: [65, 70, 75], deload: 50, quick: 30, familiar: 30 },
  B: { normal: [65, 70, 65], deload: 30, quick: 30, familiar: 30 },
  C: { normal: [65, 70, 75], test: 50, entry: 50, deload: 35, quick: 30 },
  BL: { normal: 50, deload: 45 },
  BM: { normal: 80, deload: 40 },
};

function buildSession(type, ctx, prog) {
  const { wib } = ctx;
  const idx = ctx.deload ? 3 : Math.max(0, wib - 1);
  let variant = 'normal';
  let name = SESSIONS[type].name;
  let tag = SESSIONS[type].tag;
  let note = '';
  let items;
  const planche = PLANCHE.includes(type);
  if (planche && ctx.week0 && type !== 'C') {
    variant = 'familiar';
    name = 'Làm quen bài';
    tag = 'Tùy chọn, tuần 0';
    items = familiar(type);
  } else if (type === 'A') {
    if (ctx.deload) {
      variant = 'deload';
      name = 'Planche A · giảm tải';
      note = 'Khoảng 50 phút, không thêm set.';
      items = [warm('A', 'full'), nextItem('A', ctx, NEXT_SETS[3], NEXT_SEC[3]), nowItem('A', ctx, 3), hspuItem('A', ctx, 4), pppu('A', 3), row('A', true), core('A', true), protect('A', true), stretch('A')];
    } else if (ctx.quick) {
      variant = 'quick';
      name = 'Planche A · bản 30 phút';
      items = [warm('A', 'quick'), nextItem('A', ctx, NEXT_SETS[idx], NEXT_SEC[idx]), nowItem('A', ctx, idx)];
    } else {
      items = [warm('A', 'full')];
      if (ctx.level <= 2 && !(ctx.maxes.tuckPara >= 8)) items.push(primer('A'));
      items.push(nextItem('A', ctx, NEXT_SETS[idx], NEXT_SEC[idx]), nowItem('A', ctx, idx), pppu('A', idx), row('A', false), core('A', false), protect('A', false), stretch('A'));
    }
  } else if (type === 'B') {
    if (ctx.deload) {
      variant = 'deload';
      name = 'Planche B · rất nhẹ';
      note = 'Không HSPU, không giữ khó; không quá 30 phút.';
      items = [
        warm('B', 'full'),
        lean('B', ctx, 3),
        item('B', 'wrist', 'Bài cổ tay', 'wrist curl + reverse 2 × 15', { moves: M.wristMoves(), lines: ['Wrist curl và reverse wrist curl với chai nước.'] }),
        item('B', 'hollow', 'Hollow body', '2 × 20 s', { moves: M.hollowMoves(2, 20), lines: [HOLLOW] }),
        stretch('B'),
      ];
    } else if (ctx.quick) {
      variant = 'quick';
      name = 'Planche B · bản 30 phút';
      items = [warm('B', 'quick'), lean('B', ctx, idx), hspuItem('B', ctx, wib)];
    } else {
      items = [
        warm('B', 'full'),
        lean('B', ctx, idx),
        hspuItem('B', ctx, wib),
        item('B', 'pike', 'Pike push-up chân kê cao', '2 × 6–10', { rest: 'xen kẽ với row, nghỉ 45–60 s', moves: M.pikeMoves(), lines: ['Đầu hạ ra trước hai tay thành hình tam giác.'] }),
        item('B', 'row', 'Row ba lô + Y-T-W', 'row 3 × 10–12 mỗi bên · Y-T-W 2 × 8', {
          moves: [...M.rowMoves(false), ...M.ytwMoves()],
          lines: ['Row ba lô như buổi A.', 'Y-T-W nằm sấp: giơ tay thành chữ Y, T, W, mỗi chữ 8 lần, siết bả vai.'],
        }),
        item('B', 'hollow', 'Hollow body', '3 × 20–30 s', { moves: M.hollowMoves(3, [20, 30]), lines: [HOLLOW] }),
        item('B', 'protect', 'Bảo vệ khớp', 'xoay ngoài vai 2 × 15 + hammer curl 2 × 12–15', {
          moves: M.protectBMoves(),
          lines: ['Xoay ngoài vai nằm nghiêng với chai nước 0,5–1 L, 2 × 15 mỗi bên (có dây chun thì dùng dây).', 'Hammer curl với chai nước hoặc ba lô.'],
        }),
        stretch('B'),
      ];
    }
  } else if (type === 'C') {
    if (ctx.week0) {
      variant = 'entry';
      name = 'Test đầu vào';
      tag = 'Chọn mức cho khối 1';
      items = [warm('C', 'test'), testItem('C', ctx, 'entry'), stretch('C')];
    } else if (ctx.testWeek) {
      variant = 'test';
      name = ctx.done12 ? 'Test định kỳ' : `Test cổng ${ctx.level}`;
      tag = 'Test là bài đầu tiên';
      note = 'Test xong thì về, không tập phụ trợ.';
      items = [warm('C', 'test'), testItem('C', ctx, 'gate')];
    } else if (ctx.deload) {
      variant = 'deload';
      name = 'Planche C · giảm tải';
      items = [warm('C', 'full'), nextItem('C', ctx, NEXT_SETS[3], NEXT_SEC[3]), nowItem('C', ctx, 3), pppu('C', 3, true), stretch('C')];
    } else if (ctx.quick) {
      variant = 'quick';
      name = 'Planche C · bản 30 phút';
      items = [warm('C', 'quick'), nextItem('C', ctx, NEXT_SETS[idx] - 2, NEXT_SEC[idx]), nowItem('C', ctx, idx)];
    } else {
      const L = LEVELS[ctx.level];
      items = [
        warm('C', 'full'),
        item('C', 'try', `Thử mức sau nữa · ${L.try.name}`, '4 × 2–3 s', {
          rest: REST_HOLD,
          moves: M.tryMoves(ctx.level),
          lines: ['Làm đầu tiên khi còn sung. Không vào được dáng thì dừng, không cố.', L.try.cue],
          tips: 'planche',
        }),
        nextItem('C', ctx, NEXT_SETS[idx] - 2, NEXT_SEC[idx]),
        nowItem('C', ctx, idx),
        pppu('C', idx, true),
        item('C', 'rowcore', 'Row ba lô + L-sit', 'row 3 × 10–12 mỗi bên · L-sit 3 × 10–15 s', {
          moves: [...M.rowMoves(false), ...M.lsitMoves()],
          lines: ['Row ba lô như buổi A.', 'L-sit trên para, bậc đang tập.'],
        }),
        protect('C', false),
        stretch('C'),
      ];
    }
  } else if (type === 'BL') {
    if (ctx.deload) {
      variant = 'deload';
      name = 'Breaking nhẹ · không hand hop';
      items = [
        warm('BL', 'break'),
        item('BL', 'flow', 'Toprock, footwork, musicality', '30 phút', { moves: M.flowMoves(30, true), lines: ['Không hand hop, tránh power move và freeze chống tay.'] }),
        stretch('BL'),
      ];
    } else {
      items = [
        warm('BL', 'break'),
        item('BL', 'flow', 'Footwork, toprock, flow', '30–40 phút', { moves: M.flowMoves([30, 40], true), lines: ['Phần chính của buổi nhẹ: không chống tay nặng.'] }),
        hopItem('BL', 'hop', ctx, { minutes: 'tối đa 10 phút', sets: 6, optional: true, strict: true }),
      ];
      if (ctx.pweek >= 9) {
        items.push(
          item('BL', 'extra', 'Mức tiếp 15 phút', 'thay cho hand hop', {
            optional: true,
            moves: M.extraMoves(ctx.level),
            blocked: ctx.pain == null ? { need: 'pain', text: 'Ghi khuỷu sáng nay trước: chỉ làm khi khuỷu và cổ tay không đau.' } : ctx.pain > 2 ? { text: 'Khuỷu hoặc cổ tay đang đau: bỏ.' } : null,
            lines: ['Từ tuần 9, nếu khuỷu và cổ tay không đau: chỉ mức tiếp, 15 phút, thay cho hand hop.'],
            tips: 'planche',
          }),
        );
      }
      items.push(stretch('BL'));
    }
  } else if (type === 'BM') {
    if (ctx.deload) {
      variant = 'deload';
      name = 'Breaking · khoảng một nửa';
      const sameDay = prog.schedule.C.day === prog.schedule.BM.day;
      items = [warm('BM', 'break')];
      if (ctx.testWeek && sameDay) {
        note = 'Tuần này không hand hop: để sáng mai đo đau khuỷu cho cổng test được chính xác.';
      } else {
        items.push(hopItem('BM', 'hop', ctx, { minutes: '7–10 phút', sets: 4 }));
      }
      items.push(
        item('BM', 'flare', 'Flare và press handstand', 'khoảng một nửa số lượt', { moves: M.flareMoves(true), lines: ['Dừng nếu khuỷu trên 3/10.'] }),
        item('BM', 'flow', 'Phần breaking còn lại', 'nhẹ', { moves: M.flowMoves(15, true), lines: ['Toprock, footwork, round nhẹ.'] }),
        stretch('BM'),
      );
    } else {
      items = [
        warm('BM', 'break'),
        openItem('BM', ctx),
        hopItem('BM', 'hop', ctx, { minutes: '15–20 phút', sets: 10 }),
        item('BM', 'wall1', 'Wall hold 1 tay', '3 × 10–15 s mỗi tay', { moves: M.wallMoves(), lines: ['Giúp trụ hand hop lâu hơn. Tay trái yếu hơn nên làm trước.'], tips: 'hop' }),
        item('BM', 'flare', 'Flare và press handstand', 'mức duy trì', {
          moves: M.flareMoves(false),
          lines: ['Trong 12 tuần planche giữ hand hop, flare, press ở mức duy trì vì chúng cũng dồn tải lên cổ tay, khuỷu.'],
        }),
        item('BM', 'flow', 'Phần breaking còn lại', 'round, power, footwork', { moves: M.flowMoves([20, 30], false), lines: ['Tập theo ý bạn.'] }),
        stretch('BM'),
      ];
    }
  }
  const sched = prog.schedule[type];
  const plan = MINUTES[type][variant] || MINUTES[type].normal;
  const minutes = Array.isArray(plan) ? plan[idx] : plan;
  return {
    type,
    name,
    tag,
    short: variant === 'test' || variant === 'entry' ? 'Test' : SESSIONS[type].short,
    time: sched.time,
    end: fromMin(toMin(sched.time) + minutes),
    minutes,
    variant,
    note,
    items,
  };
}

// ---------- Một ngày, một tuần ----------

/**
 * Môi trường tính toán: chương trình, bản ghi từng ngày, hôm nay. Ghi nhớ mức theo chu kỳ.
 * extraTests: kết quả test từ nơi khác (vd. HSPU max ghi ở "Kiểm tra hop & HSPU"), dạng {id, test}.
 */
export function makeEnv({ prog, days = [], today, extraTests = [] }) {
  const dayMap = new Map(days.map((d) => [d.id, d]));
  const memo = new Map();
  return {
    prog,
    days,
    dayMap,
    today,
    tests: extraTests.length ? days.concat(extraTests) : days,
    levelFor(cycle) {
      if (!memo.has(cycle)) memo.set(cycle, levelFor(cycle, prog, dayMap, today));
      return memo.get(cycle);
    },
  };
}

/**
 * Kế hoạch của ngày k. kind: 'train' | 'rest' | 'off' (tuần tạm nghỉ) | 'before' (trước tuần 0).
 * Mỗi buổi có danh sách bài theo đúng thứ tự tập.
 */
export function buildDay(k, env) {
  const { prog } = env;
  const pos = position(k, prog);
  const rec = env.dayMap.get(k) || null;
  const wd = weekday(k);
  const lv = pos.phase === 'program' ? env.levelFor(pos.cycle) : { level: 1, gates: [] };
  const day = { k, wd, pos, level: lv.level, rec, kind: 'rest', sessions: [] };
  if (pos.phase === 'before') {
    day.kind = 'before';
    return day;
  }
  if (pos.override === 'off') {
    day.kind = 'off';
    return day;
  }
  const ctx = {
    k,
    pos,
    level: Math.min(lv.level, 3),
    done12: lv.level > 3,
    wib: pos.wib || 1,
    pweek: pos.pweek,
    deload: pos.deload,
    testWeek: pos.testWeek,
    week0: pos.phase === 'week0',
    quick: rec?.quick === true,
    pain: rec?.pain ?? null,
    maxes: latestMaxes(env.tests || env.days, k),
    nowVariant: prog.nowVariant || 'touch',
  };
  const types = SESSION_KEYS.filter((t) => prog.schedule[t] && prog.schedule[t].day === wd).sort(
    (a, b) => toMin(prog.schedule[a].time) - toMin(prog.schedule[b].time),
  );
  for (const t of types) day.sessions.push(buildSession(t, ctx, prog));
  day.kind = day.sessions.length ? 'train' : 'rest';
  return day;
}

/**
 * Đánh dấu bài đã xong: theo dấu tích, hoặc bài có bộ đếm (hop, HSPU) đã đủ số.
 * counts: { hop: n, hspu: n } — số đã ghi trong ngày (chia lần lượt cho các bài theo thứ tự).
 */
export function markDone(day, counts = {}) {
  const checks = new Set(day.rec?.checks || []);
  const left = { ...counts };
  let total = 0;
  let done = 0;
  for (const s of day.sessions) {
    let st = 0;
    let sd = 0;
    for (const it of s.items) {
      it.count = 0;
      if (it.counter) {
        const have = Math.max(0, left[it.counter.act] || 0);
        it.count = it.blocked ? have : Math.min(it.counter.target, have);
        left[it.counter.act] = have - it.count;
      }
      it.done = checks.has(it.id) || (!!it.counter && it.counter.target > 0 && it.count >= it.counter.target);
      if (it.optional || it.info || it.blocked) continue;
      st++;
      if (it.done) sd++;
    }
    s.total = st;
    s.doneCount = sd;
    s.complete = st > 0 && sd === st;
    total += st;
    done += sd;
  }
  day.total = total;
  day.doneCount = done;
  return day;
}

/** Mục tiêu bộ đếm theo ngày (bỏ bài bị chặn): { hop: n, hspu: n } */
export function dayTargets(day) {
  const out = {};
  for (const s of day.sessions) {
    for (const it of s.items) {
      if (!it.counter || it.blocked) continue;
      out[it.counter.act] = (out[it.counter.act] || 0) + it.counter.target;
    }
  }
  return out;
}

/** 7 ngày của tuần bắt đầu từ Thứ hai `monday`. */
export function buildWeek(monday, env) {
  return Array.from({ length: 7 }, (_, i) => buildDay(addDays(monday, i), env));
}

// ---------- Cảnh báo & gợi ý trong ngày ----------

function avgPain(env, from, to) {
  const v = [];
  for (let k = from; k <= to; k = addDays(k, 1)) {
    const p = env.dayMap.get(k)?.pain;
    if (Number.isInteger(p)) v.push(p);
  }
  return v.length >= 3 ? v.reduce((s, x) => s + x, 0) / v.length : null;
}

/** RPE của các buổi planche gần nhất trước ngày k (mới → cũ). */
function recentRpe(env, k, n = 2) {
  const out = [];
  const list = env.days.filter((d) => d.id < k && d.rpe).sort((a, b) => (a.id < b.id ? 1 : -1));
  for (const d of list) {
    for (const t of ['C', 'B', 'A']) {
      if (Number.isInteger(d.rpe[t])) out.push(d.rpe[t]);
      if (out.length >= n) return out;
    }
  }
  return out;
}

/**
 * Cảnh báo cho ngày k: đau > 3/10, đau buổi sáng tăng 2 tuần liền, ngủ ít, gắng sức 2 buổi liền.
 * action: 'deload' (gợi ý chuyển sang tuần giảm tải) | 'quick' (bản 30 phút) | null
 */
export function dayAlerts(k, env, day = null) {
  const rec = env.dayMap.get(k);
  const out = [];
  const pain = rec?.pain;
  const hasPlanche = !!day?.sessions.some((s) => PLANCHE.includes(s.type) && ['normal', 'quick'].includes(s.variant));
  const inDeload = !!day?.pos?.deload;
  if (Number.isInteger(pain) && pain > 3) {
    out.push({
      type: 'pain',
      title: `Khuỷu / cổ tay sáng nay ${painText(pain)}`,
      text: 'Vượt 3/10: giảm ngay, không đợi. Lean ngắn lại hoặc lùi một mức → bớt 1–2 set → dùng para hoặc xoay ngón tay ra ngoài 45° → nghỉ riêng bài gây đau 3–5 ngày. Đau nhói, tê, sưng, đau cả khi nghỉ thì dừng hẳn và đi khám chỉnh hình (整形外科).',
      action: inDeload ? null : 'deload',
    });
  }
  const a1 = avgPain(env, addDays(k, -6), k);
  const a2 = avgPain(env, addDays(k, -13), addDays(k, -7));
  const a3 = avgPain(env, addDays(k, -20), addDays(k, -14));
  if (a1 != null && a2 != null && a3 != null && a1 > a2 && a2 > a3 && !(pain > 3)) {
    out.push({ type: 'trend', title: 'Đau buổi sáng tăng 2 tuần liền', text: 'Đây là dấu hiệu nên chuyển ngay sang tuần giảm tải.', action: inDeload ? null : 'deload' });
  }
  if (rec?.sleepShort && hasPlanche) {
    out.push({
      type: 'sleep',
      title: 'Đêm qua ngủ dưới 6 tiếng',
      text: 'Làm bản 30 phút (khởi động, mức tiếp, mức hiện tại rồi về), hoặc bớt 1/3 số set.',
      action: rec.quick ? null : 'quick',
    });
  }
  let short = 0;
  for (let i = 0; i < 7; i++) if (env.dayMap.get(addDays(k, -i))?.sleepShort) short++;
  if (short >= 3) {
    out.push({ type: 'sleep3', title: `${short} đêm ngủ ít trong 7 ngày`, text: 'Nếu tập cũng kém đi thì chuyển sang tuần giảm tải.', action: null });
  }
  if (hasPlanche) {
    const r = recentRpe(env, k);
    if (r.length === 2 && r.every((x) => x >= 9)) {
      out.push({ type: 'rpe-high', title: 'Hai buổi liền gắng sức từ 9/10', text: 'Buổi này bớt 1 set ở mức tiếp.', action: null });
    } else if (r.length === 2 && r.every((x) => x <= 6)) {
      out.push({ type: 'rpe-low', title: 'Hai buổi liền chỉ ≤ 6/10', text: 'Nếu vẫn đúng dáng thì mức đang dễ: tuần sau lean sâu hơn hoặc bớt hỗ trợ (chân chạm nhẹ hơn, bạn đỡ ít hơn).', action: null });
    }
  }
  return out;
}

// ---------- Kiểm tra lịch tuần ----------

/** "48 giờ", "24 giờ 30 phút" */
const hoursText = (h) => {
  const whole = Math.floor(h);
  const m = Math.round((h - whole) * 60);
  return m ? `${whole} giờ ${m} phút` : `${whole} giờ`;
};

/** Cảnh báo khi đổi ngày giờ: 3 buổi planche phải cách nhau ≥ 48 giờ; breaking cùng ngày với planche nên cách ≥ 6 giờ. */
export function checkSchedule(schedule) {
  const out = [];
  const mins = (t) => ((schedule[t].day + 6) % 7) * 1440 + toMin(schedule[t].time);
  const pl = PLANCHE.map((t) => ({ t, m: mins(t) })).sort((a, b) => a.m - b.m);
  for (let i = 0; i < pl.length; i++) {
    const a = pl[i];
    const b = pl[(i + 1) % pl.length];
    const gap = (b.m - a.m + (i === pl.length - 1 ? 7 * 1440 : 0)) / 60;
    if (gap < 48) out.push(`${SESSIONS[a.t].name} → ${SESSIONS[b.t].name} chỉ cách ${hoursText(gap)} (cần ít nhất 48 giờ).`);
  }
  for (const br of ['BL', 'BM']) {
    for (const p of PLANCHE) {
      if (schedule[br].day !== schedule[p].day) continue;
      const d = Math.abs(toMin(schedule[br].time) - toMin(schedule[p].time)) / 60;
      if (d < 6) out.push(`${SESSIONS[br].name} và ${SESSIONS[p].name} cùng ngày, chỉ cách ${hoursText(d)} (nên cách ít nhất 6 giờ).`);
    }
  }
  return out;
}

// ---------- Lịch trong ngày ----------

/**
 * Các mốc giờ trong ngày: thức dậy, tàu, làm việc, buổi tập, ăn, tiếng Nhật, tắm, ngủ.
 * kind: wake | care | study | work | commute | meal | train | rest | note | sleep
 */
export function timeline(day, prog) {
  const t = { ...DEFAULT_TIMES, ...(prog.times || {}) };
  const wd = day.wd;
  const weekend = wd === 0 || wd === 6;
  const items = [];
  const add = (m, title, sub = '', kind = '') => items.push({ m: Math.round(m), time: fromMin(m), title, sub, kind });
  const wake = toMin(weekend ? t.weekendWake : t.wake);
  let bed = toMin(t.bed);
  if (bed < 12 * 60) bed += 1440; // ngủ sau nửa đêm
  const bath = bed - 90;
  const train = day.sessions.map((s) => ({ s, start: toMin(s.time), end: toMin(s.time) + s.minutes }));
  const lastEnd = train.length ? Math.max(...train.map((x) => x.end)) : null;

  add(wake, 'Thức dậy', weekend ? 'Ăn sáng' : 'Uống nước, ăn sáng', 'wake');
  const workEnd = toMin(t.workEnd);
  if (!weekend) {
    const firstPl = train.find((x) => PLANCHE.includes(x.s.type) && ['normal', 'quick'].includes(x.s.variant));
    if (firstPl && firstPl.start - (wake + 15) >= 360) add(wake + 15, 'Tùy chọn: 5 phút cho gân', 'Xoay cổ tay, lean nhẹ 3 × 10 s, scap push-up 10 lần', 'care');
    add(toMin(t.leave), 'Tàu đi làm', `${durText(t.commute)} · Anki 15–20 phút, rồi video nghe`, 'study');
    add(toMin(t.workStart), 'Làm việc', `tới ${t.workEnd}`, 'work');
  }

  for (const x of train) {
    const gap = bed - x.end;
    const sub = `${x.s.time}–${x.s.end} · ${durText(x.s.minutes)}${x.end === lastEnd && gap < 240 ? ` · cách giờ ngủ ${durText(gap)}` : ''}`;
    add(x.start, x.s.name, sub, 'train');
  }

  if (!weekend) {
    const evening = train.filter((x) => x.start >= workEnd);
    if (evening.length) {
      const dinner = lastEnd + Number(t.home || 0);
      add(dinner, 'Về nhà, ăn tối', 'Đủ đạm: khoảng 1,6 g mỗi kg cân nặng mỗi ngày', 'meal');
      const jp = dinner + 40;
      if (bath - jp >= 20) add(jp, 'Tiếng Nhật nhẹ', `${durText(Math.min(45, bath - jp))} · phân tích video, nghe lại`, 'study');
    } else {
      const home = workEnd + Number(t.commute || 0);
      add(workEnd, 'Về nhà', `${durText(t.commute)} · video nghe trên tàu`, 'commute');
      add(home, 'Đi bộ, giãn nhẹ', 'Không chống tay', 'rest');
      const dinner = home + 30;
      add(dinner, 'Ăn tối', '', 'meal');
      const jp = dinner + 45;
      if (bath - jp >= 20) add(jp, 'Tiếng Nhật sâu', `${durText(Math.min(60, bath - jp))} · video mới đủ 4 bước`, 'study');
    }
  } else {
    const morning = train.filter((x) => x.start < 12 * 60);
    const afternoon = train.filter((x) => x.start >= 12 * 60);
    if (!train.length) add(wake + 90, wd === 0 ? 'Nghỉ hẳn' : 'Nghỉ', 'Đi bộ, giãn nhẹ, không chống tay', 'rest');
    const lunch = Math.max(12 * 60, morning.length ? Math.max(...morning.map((x) => x.end)) + 30 : 0);
    add(lunch, 'Ăn trưa', '', 'meal');
    let jp = lunch + 90;
    if (afternoon.length) {
      const first = Math.min(...afternoon.map((x) => x.start));
      if (first - 90 > lunch + 60) add(first - 90, 'Ăn nhẹ trước buổi tập', '', 'meal');
      if (jp + 45 > first - 90) jp = null;
    }
    if (jp != null) add(jp, 'Tiếng Nhật thả lỏng', 'Nghe không dừng, không tra từ; Anki', 'study');
    const dinner = Math.max(19 * 60, (lastEnd || 0) + 60);
    add(dinner, 'Ăn tối', '', 'meal');
    if (wd === 0) add(dinner + 60, 'Xem lịch tuần tới', 'Ghi đau khuỷu mỗi sáng', 'note');
  }
  add(bath, 'Tắm ấm', '40–42,5 °C khoảng 10 phút, 1–2 tiếng trước khi ngủ', 'care');
  add(bed - 60, 'Đèn dịu, hạn chế màn hình', '', 'care');
  const nextWd = (wd + 1) % 7;
  const nextWake = toMin(nextWd === 0 || nextWd === 6 ? t.weekendWake : t.wake) + 1440;
  const sleep = nextWake - bed;
  add(bed, 'Ngủ', `${String(Math.round((sleep / 60) * 10) / 10).replace('.', ',')} tiếng, dậy ${fromMin(nextWake)}`, 'sleep');
  items.sort((a, b) => a.m - b.m);
  // Trong giờ làm không xếp gì (ở công ty không tập, không ăn nhẹ theo lịch): chỉ giữ khối "Làm việc"
  // và buổi tập bạn tự đặt vào giờ đó.
  const workStart = toMin(t.workStart);
  if (!weekend && workStart < workEnd) {
    return items.filter((x) => x.kind === 'work' || x.kind === 'train' || x.m < workStart || x.m >= workEnd);
  }
  return items;
}
