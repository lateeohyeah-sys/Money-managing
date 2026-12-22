// Chia từng bài trong buổi thành động tác cụ thể: bao nhiêu set, bao nhiêu giây hoặc lần, nghỉ bao lâu,
// bài nào tập xen kẽ. Đây là thứ app dẫn bạn tập từng bước (xem trainer-core.js). Dữ liệu thuần.
//
// Một động tác: { id, ex, mode, sets, sec|reps, rest, … }
//  mode   hold  giữ theo giây         reps  đếm lần             time  làm liên tục theo phút
//         max   giữ tới khi hỏng dáng  amrap nhiều lần nhất có thể  do    chỉ cần làm rồi bấm xong
//  rest   giây nghỉ sau mỗi set; 'hold' = theo cài đặt nghỉ của bài giữ tĩnh (2:00 / 2:30 / 3:00)
//  solo   giây nghỉ khi không còn bài xen kẽ; after: giây nghỉ sau set cuối, trước khi sang bài khác
//  group  các động tác cùng nhóm tập xen kẽ từng set
//  side   tập từng bên, bên trái trước (tay trái yếu hơn)
//  parts  các phần nhỏ của một set (vd. chữ Y, T, W)
//  act    ghi vào bộ đếm hop / hspu; field: điền vào kết quả test; opt: làm nếu còn sức

export const range = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'number') return [v, v];
  const [a, b] = String(v).split('–').map((x) => parseInt(x, 10));
  return [a, Number.isFinite(b) ? b : a];
};

export const SIDES = [{ label: 'Bên trái' }, { label: 'Bên phải' }];

export const hold = (ex, sets, sec, o = {}) => ({ ex, mode: 'hold', sets, sec: range(sec), rest: 60, ...o });
export const reps = (ex, sets, n, o = {}) => ({ ex, mode: 'reps', sets, reps: range(n), rest: 60, ...o });
export const time = (ex, sec, o = {}) => ({ ex, mode: 'time', sets: 1, sec: range(sec), rest: 0, ...o });
export const best = (ex, sets, o = {}) => ({ ex, mode: 'max', sets, rest: 180, ...o });
export const amrap = (ex, sets, o = {}) => ({ ex, mode: 'amrap', sets, rest: 180, ...o });
export const todo = (ex, o = {}) => ({ ex, mode: 'do', sets: 1, rest: 0, ...o });

/** "3 × 10–12" → { sets: 3, n: [10, 12] } */
export function parseDose(text) {
  const [s, n] = String(text).split('×');
  return { sets: range(s.trim())[1], n: range(n.trim()) };
}

const span = ([a, b]) => (a === b ? String(a) : `${a}–${b}`);

/** Liều viết gọn: "6 × 2–3 s", "3 × 10–12 mỗi bên", "5 phút". */
export function doseText(m) {
  const side = m.side ? ' mỗi bên' : '';
  switch (m.mode) {
    case 'hold':
      return `${m.sets} × ${span(m.sec)} s${m.parts && !m.side ? ` × ${m.parts.length}` : side}`;
    case 'reps':
      return `${m.sets} × ${span(m.reps)}${m.parts ? ` × ${m.parts.length}` : side}`;
    case 'time': {
      const a = Math.round(m.sec[0] / 60);
      const b = Math.round(m.sec[1] / 60);
      return `${span([a, b])} phút`;
    }
    case 'max':
      return m.sets > 1 ? `giữ lâu nhất, thử ${m.sets} lần` : 'giữ lâu nhất';
    case 'amrap':
      return m.sets > 1 ? `nhiều lần nhất, thử ${m.sets} lượt` : 'nhiều lần nhất, 1 lượt';
    default:
      return 'làm một lần';
  }
}

// ---------- Khởi động, giãn ----------

const WRIST_CUES = [
  [0, 'Xoay cổ tay, mỗi chiều 10 vòng'],
  [40, 'Ngón chỉ ra trước: dồn vai tới, rồi lùi về'],
  [95, 'Xoay ngón ra ngoài: dồn tới, lùi về'],
  [150, 'Xoay ngón vào trong, nhẹ thôi'],
  [200, 'Úp mu bàn tay, thật nhẹ'],
];

export function warmMoves(mode) {
  if (mode === 'break') {
    return [
      time('wrist_rock', 300, { cues: [...WRIST_CUES, [250, 'Nâng gót bàn tay 10 lần, hạ chậm']] }),
      time('footwork', 300, { frame: 0, note: 'Toprock rồi footwork nhẹ cho nóng người.' }),
    ];
  }
  const wrist = time('wrist_rock', 240, { cues: WRIST_CUES });
  if (mode === 'quick') {
    return [
      wrist,
      reps('scap_push', 1, 10, { rest: 15 }),
      hold('lean', 2, 10, { rest: 20, frame: 0, light: true, note: 'Lean nhẹ, khoảng 15 cm.' }),
      hold('frog', 1, 5, { rest: 30 }),
    ];
  }
  const test = mode === 'test';
  return [
    wrist,
    reps('wrist_palm', 1, 10, { rest: 10 }),
    reps('scap_push', 2, 10, { rest: 15, group: 'w1' }),
    reps('scap_dep', 2, 10, { rest: 15, group: 'w1' }),
    hold('hollow', 2, 20, { rest: 15, light: true }),
    reps('catcow', 1, 5, { rest: 10 }),
    hold('lean', test ? 3 : 2, 10, { rest: 20, frame: 0, light: true, note: 'Lean nhẹ, khoảng 15 cm.' }),
    hold('frog', 2, 5, { rest: 20 }),
    hold('tuck_para', test ? 3 : 1, 2, { rest: test ? 60 : 45, light: true, note: 'Lên thử cho cơ thể nhớ dáng, chưa phải set chính.' }),
  ];
}

export const stretchMoves = () => [
  hold('fstretch', 1, 30, {
    rest: 5,
    partRest: 4,
    parts: [
      { label: 'Tay trái · ngón chỉ lên', frame: 0 },
      { label: 'Tay trái · ngón chỉ xuống', frame: 1 },
      { label: 'Tay phải · ngón chỉ lên', frame: 0 },
      { label: 'Tay phải · ngón chỉ xuống', frame: 1 },
    ],
  }),
];

// ---------- Planche ----------

const NEXT_EX = { 1: 'tuck_para', 2: 'tuck_floor', 3: 'adv_tuck' };
const NEXT_ALT = { 1: ['frog_lift', 'tuck_touch'], 2: ['tuck_floor_touch', 'tuck_para'], 3: ['adv_toe', 'tuck_floor'] };
const TRY_EX = { 1: 'tuck_floor_touch', 2: 'adv_toe', 3: 'adv_tuck' };
const TRY_ALT = { 1: ['tuck_para'], 2: ['tuck_floor'], 3: ['adv_toe'] };
const LEAN_EX = { 1: 'lean', 2: 'straddle_lean', 3: 'adv_toe' };
const VARIANT_EX = { touch: 'tuck_touch', chair: 'tuck_chair', spot: 'tuck_spot', lean: 'lean' };
/** Chưa có số test thì tạm tính theo 15 s (bạn chọn bản giữ đúng dáng được 15–20 s). */
export const ASSUMED_MAX = 15;

export const primerMoves = () => [reps('frog_lift', 3, 3, { rest: 60, note: 'Mỗi lần giữ 1–3 giây khi gối đã rời tay.' })];

export const nextMoves = (level, sets, sec) => [hold(NEXT_EX[level], sets, sec, { rest: 'hold', alt: NEXT_ALT[level], main: true })];

export const tryMoves = (level) => [hold(TRY_EX[level], 4, [2, 3], { rest: 'hold', alt: TRY_ALT[level], main: true })];

/** Bài của "mức hiện tại": khối 1 theo bản bạn chọn; khối 3 lấy bản có số test (sàn trước, rồi para). */
export function nowEx(level, variant, maxes = {}) {
  if (level <= 1) return VARIANT_EX[variant] || 'tuck_touch';
  if (level === 2) return 'tuck_para';
  return maxes.tuckFloor != null ? 'tuck_floor' : 'tuck_para';
}

export const nowMoves = (level, variant, maxes, sets, pct, max) => [
  hold(nowEx(level, variant, maxes), sets, Math.max(2, Math.round(pct * (max || ASSUMED_MAX))), {
    rest: 'hold',
    after: 90,
    alt: level <= 1 ? ['tuck_touch', 'tuck_chair', 'lean'].filter((x) => x !== nowEx(level, variant, maxes)) : ['tuck_touch'],
  }),
];

export const leanMoves = (level, dose, light) => {
  const d = parseDose(dose.split(',')[0]);
  return [hold(LEAN_EX[level], d.sets, d.n, { rest: 'hold', after: 90, main: true, light, note: light ? 'Nghiêng vừa thôi: tuần này là để hồi.' : '' })];
};

export const extraMoves = (level) => [hold(NEXT_EX[level], 5, [2, 3], { rest: 'hold', alt: NEXT_ALT[level] })];

// ---------- Đẩy, kéo, bụng, khớp ----------

export const hspuMoves = (d) => [
  reps('hspu', d.sets, d.reps, { rest: 90, act: 'hspu' }),
  ...(d.neg ? [hold('hspu_neg', d.neg, 5, { rest: 90, down: true })] : []),
];

export const pppuMoves = (dose, onPara) => {
  const d = parseDose(dose);
  return [reps(onPara ? 'pppu_para' : 'pppu', d.sets, d.n, { rest: 45, solo: 90, group: 'pr' })];
};

export const pikeMoves = () => [reps('pike', 2, [6, 10], { rest: 45, solo: 90, group: 'pr' })];
export const rowMoves = (deload) => [reps('row', deload ? 2 : 3, deload ? 10 : [10, 12], { side: true, rest: 45, solo: 60, group: 'pr' })];

export const ytwMoves = () => [
  reps('ytw', 2, 8, {
    rest: 30,
    group: 'yh',
    parts: [
      { label: 'Chữ Y', frame: 0 },
      { label: 'Chữ T', frame: 1 },
      { label: 'Chữ W', frame: 2 },
    ],
  }),
];

export const hollowMoves = (sets, sec) => [hold('hollow', sets, sec, { rest: 30, solo: 45, group: 'yh' })];

export const coreMoves = (deload) => [
  reps('compress', deload ? 2 : 3, deload ? 8 : [8, 10], { rest: 30, group: 'c' }),
  hold('lsit', deload ? 2 : 3, deload ? 10 : [10, 15], { rest: 40, group: 'c' }),
];

export const lsitMoves = () => [hold('lsit', 3, [10, 15], { rest: 60 })];

export const protectMoves = (deload) => [
  reps('curl', deload ? 1 : 2, [12, 15], { rest: 20, solo: 45, group: 'p' }),
  reps('wcurl', deload ? 1 : 2, 15, { rest: 10, solo: 30, group: 'p' }),
  reps('rwcurl', deload ? 1 : 2, 15, { rest: 20, solo: 30, group: 'p' }),
];

export const wristMoves = () => [
  reps('wcurl', 2, 15, { rest: 20, solo: 40, group: 'p' }),
  reps('rwcurl', 2, 15, { rest: 30, solo: 40, group: 'p' }),
];

export const protectBMoves = () => [
  reps('er', 2, 15, { side: true, rest: 20, solo: 40, group: 'p' }),
  reps('hammer', 2, [12, 15], { rest: 30, solo: 45, group: 'p' }),
];

// ---------- Breaking ----------

export const hopMoves = (sets, per) => [reps('hop2', sets, per, { rest: 75, act: 'hop', main: true })];

export const openMoves = () => [
  hold('hs_open', 2, [20, 30], { rest: 60, group: 'o' }),
  reps('hs_shrug', 2, 6, { rest: 60, group: 'o' }),
];

export const wallMoves = () => [hold('wall1', 3, [10, 15], { side: true, partRest: 20, rest: 60 })];

export const flareMoves = (deload) => [
  reps('flare', deload ? 2 : 4, [3, 5], { rest: 90, note: 'Nửa vòng hoặc vòng đủ. Chỉ tính cái sạch, hông tụt là dừng set.' }),
  reps('press', deload ? 1 : 3, 2, { rest: 90, note: 'Hạ chậm 5 giây mỗi lần.' }),
];

export const flowMoves = (minutes, light) => [
  time('footwork', range(minutes).map((m) => m * 60), {
    frame: 1,
    cues: light
      ? [
          [0, 'Toprock 2–3 bài nhạc'],
          [600, 'Footwork chậm và sạch: 6-step, CC, kickout'],
          [1200, 'Ghép thành round ngắn, thở đều'],
        ]
      : [
          [0, 'Round ngắn 30–45 giây, nghỉ bằng thời gian vừa nhảy'],
          [600, 'Chỗ nào vừa hỏng thì tách ra tập riêng'],
        ],
  }),
];

// ---------- Tuần 0 và test ----------

export const chooseMoves = () => [
  todo('film', { note: 'Quay để xem hông có ngang vai không.' }),
  hold('tuck_para', 3, [1, 3], { rest: 'hold', alt: ['frog_lift'] }),
  hold('tuck_touch', 1, [10, 15], { rest: 90, note: 'Giữ đúng dáng được 15–20 giây thì đây là "mức hiện tại" của bạn.' }),
  hold('lean', 1, 20, { rest: 60, note: 'Bản tuck còn khó thì lấy lean làm mức hiện tại.' }),
];

const REST_TEST = 200;

export function testMoves(kind, level, variant) {
  const film = todo('film', { note: 'Dựng điện thoại trước khi test. Lần nào hông thấp hơn vai hoặc khuỷu cong thì không tính.' });
  const extra = [amrap('hspu', 1, { rest: REST_TEST, field: 'hspu', opt: true }), amrap('pppu', 1, { rest: 60, field: 'pppu', opt: true })];
  if (kind === 'entry') {
    return [
      film,
      best('tuck_para', 2, { rest: REST_TEST, field: 'tuckPara' }),
      best(VARIANT_EX[variant] || 'tuck_touch', 2, { rest: REST_TEST, field: 'nowMax' }),
      hold('lean_mark', 1, 20, { rest: REST_TEST }),
      amrap('pppu', 1, { rest: REST_TEST, field: 'pppu' }),
      amrap('hspu', 2, { rest: REST_TEST, field: 'hspu' }),
    ];
  }
  if (level <= 1) {
    return [film, best('tuck_para', 2, { rest: REST_TEST, field: 'tuckPara' }), best(VARIANT_EX[variant] || 'tuck_touch', 2, { rest: REST_TEST, field: 'nowMax' }), hold('lean', 5, 20, { rest: 'hold', field: 'lean20' }), ...extra];
  }
  if (level === 2) {
    return [film, best('tuck_floor', 2, { rest: REST_TEST, field: 'tuckFloor' }), hold('tuck_para', 3, 10, { rest: 'hold', field: 'para3x10' }), ...extra];
  }
  return [film, best('adv_tuck', 2, { rest: REST_TEST, field: 'advTuck' }), best('tuck_para', 2, { rest: REST_TEST, field: 'tuckPara' }), ...extra];
}

// ---------- Tập thử một động tác từ thư viện (không thuộc buổi nào, không ghi vào nhật ký) ----------

const PRACTICE = {
  wrist_rock: time('wrist_rock', 240, { cues: WRIST_CUES }),
  wrist_palm: reps('wrist_palm', 1, 10),
  scap_push: reps('scap_push', 2, 10, { rest: 30 }),
  scap_dep: reps('scap_dep', 2, 10, { rest: 30 }),
  catcow: reps('catcow', 1, 5),
  lean: hold('lean', 3, 15, { rest: 120 }),
  straddle_lean: hold('straddle_lean', 3, 10, { rest: 120 }),
  frog: hold('frog', 3, 10),
  frog_lift: reps('frog_lift', 3, 3),
  tuck_para: hold('tuck_para', 4, [2, 3], { rest: 120 }),
  tuck_touch: hold('tuck_touch', 3, 8, { rest: 120 }),
  tuck_chair: hold('tuck_chair', 3, 8, { rest: 120 }),
  tuck_spot: hold('tuck_spot', 3, 8, { rest: 120 }),
  tuck_floor: hold('tuck_floor', 4, [2, 3], { rest: 120 }),
  tuck_floor_touch: hold('tuck_floor_touch', 4, [3, 5], { rest: 120 }),
  adv_tuck: hold('adv_tuck', 4, [2, 3], { rest: 120 }),
  adv_toe: hold('adv_toe', 3, [8, 10], { rest: 120 }),
  pppu: reps('pppu', 3, 5, { rest: 90 }),
  pppu_para: reps('pppu_para', 3, 5, { rest: 90 }),
  pike: reps('pike', 2, [6, 10], { rest: 90 }),
  hspu: reps('hspu', 3, 1, { rest: 120 }),
  hspu_neg: hold('hspu_neg', 2, 5, { rest: 90, down: true }),
  row: reps('row', 2, [10, 12], { side: true }),
  inv_row: reps('inv_row', 3, [8, 12], { rest: 90 }),
  ytw: { ...ytwMoves()[0], group: undefined },
  hollow: hold('hollow', 3, [20, 30], { rest: 45 }),
  compress: reps('compress', 3, [8, 10], { rest: 45 }),
  lsit: hold('lsit', 3, [10, 15]),
  curl: reps('curl', 2, [12, 15], { rest: 45 }),
  hammer: reps('hammer', 2, [12, 15], { rest: 45 }),
  wcurl: reps('wcurl', 2, 15, { rest: 30 }),
  rwcurl: reps('rwcurl', 2, 15, { rest: 30 }),
  er: reps('er', 2, 15, { side: true, rest: 40 }),
  fstretch: stretchMoves()[0],
  hs_open: hold('hs_open', 2, [20, 30]),
  hs_shrug: reps('hs_shrug', 2, 6),
  hop2: reps('hop2', 4, 3, { rest: 75 }),
  hop: reps('hop', 3, 2, { side: true, rest: 75 }),
  wall1: wallMoves()[0],
  flare: reps('flare', 3, [3, 5], { rest: 90 }),
  press: reps('press', 3, 2, { rest: 90 }),
  footwork: time('footwork', 600),
  fall_planche: reps('fall_planche', 1, 5),
  film: todo('film'),
  lean_mark: hold('lean_mark', 1, 20),
};
export const practiceMove = (ex) => (PRACTICE[ex] ? { ...PRACTICE[ex], id: `X.tap.${ex}` } : null);
