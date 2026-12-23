// Dáng và điểm mấu chốt của từng bài. Mỗi hình có một hay nhiều khung (frames); mỗi khung gồm:
//   pose  : góc khớp (xem body.js)          rules : ràng buộc để dáng tự cân bằng / chân chạm sàn
//   marks : điểm mấu chốt vẽ lên hình        label : tên khung        ok: true/false = khung đúng / khung sai
// anim: { path: [khung…], sec: [giây mỗi đoạn…] } cho bài có chuyển động. Số độ trong marks ({v}) lấy từ dáng,
// không gõ tay, nên hình và số luôn khớp nhau.

import { ME, build, solve, footPoints, spineAt, DIM } from './body.js';
import { V, add, along, mid, comb } from './vec.js';

// ---------- Ràng buộc hay dùng ----------

const BAL = ['lean', ME.balance];
const LEVEL = ['tr', (J) => ME.level(J)];
const fp = (i, part, r) => (J) => footPoints(J, i)[part][1] - r;
const fx = (i, part, x) => (J) => footPoints(J, i)[part][0] - x;
/** Góc đùi – thân đúng bằng deg; số âm: hông ưỡn quá đường thẳng. */
const hipAng = (deg, i = 0) => (J) => (deg < 0 ? 360 + deg - (360 - ME.hip(J, i)) : ME.hip(J, i) - deg);
const at = (pt, i, axis, v) => (J) => J[pt][i][axis] - v;
/** Vai lệch khỏi đường cổ tay → hông bao nhiêu cm (0 = vai mở hết, tay thẳng hàng với thân). */
const offLine = (J, i = 0) => {
  const [w, s, h] = [J.W[i], J.S[i], J.H[i]];
  return s[0] - (w[0] + ((h[0] - w[0]) * (s[1] - w[1])) / (h[1] - w[1]));
};
const STACK = ['tr', (J) => offLine(J)];

const PARA = { kind: 'para', y: 14, half: 19, x: 0 };
const FLOOR = { kind: 'floor', half: 20, turn: 45, x: 0 };
const FLOOR0 = { kind: 'floor', half: 18, turn: 8, x: 0 };
const pPara = { t: 'para', y: 14, half: 19, x: 0 };

const PL = { tr: 5, prot: 5, elev: -2, neck: 22, lean: 25, el: 0, pole: [-1, 0, 0.35] };
const TUCK = { ...PL, bend: [26, 28], hip: 118, kn: 136, hab: 7, an: 55 };
const FLAT = { ...PL, bend: [0, 14], hip: 80, kn: 112, hab: 5, an: 55, neck: 14 };
const LINE = { ...PL, tr: 12, bend: [8, 16], hip: -8, kn: 0, hab: 2, an: 62 };

// ---------- Nhãn hay dùng ----------

const mLean = (o = {}) => ({ k: 'tilt', v: 'W', a: 'up', b: 'S', r: 40, ref: 70, text: 'tay nghiêng {v}°', main: true, at: [92, -20], ...o });
const mElbow = (o = {}) => ({ k: 'ang', v: 'E', a: 'S', b: 'W', r: 15, text: 'khuỷu {v5}°', at: [74, -14], ...o });
const mLevel = (o = {}) => ({ k: 'level', a: 'H', b: 'S', text: 'hông ngang vai', color: 'ok', at: [-6, -58], ...o });
const mAhead = (o = {}) => ({ k: 'dim', a: 'W', b: 'S', text: 'vai vượt cổ tay {v} cm', y: -4.5, at: [0, 17], ...o });
const mCom = (o = {}) => ({ k: 'com', text: 'trọng tâm', at: [-64, 30], ...o });

const PAD = { t: 54, l: 34, r: 34, b: 46 };

// Chân chạm sàn phía sau khi co người
const TOE_TOUCH = { hip: [58, 118], kn: [62, 136], an: [40, 55] };

// Bốn chân (quỳ chống tay): gối và mũi chân đứng yên trên sàn
const QUAD = { tr: 16, bend: [6, 8], prot: 2, elev: 0, neck: 12, el: 0, hip: 74, kn: 90, hab: 3, an: 62, pole: [-1, 0, 0.3] };
const QUAD_RULES = [['tr', at('K', 0, 1, 5.6)], ['hip', at('K', 0, 0, -46)], ['kn', fp(0, 'toe', 1.4)]];
const SEAT = { tr: 96, bend: [16, 14], neck: 4, sh: -10, ab: 12, el: 8, pro: 170, wx: 80, curl: 0, hab: 4, at: { hip: [0, 9.6] } };
const SIDELY = { tr: 0, roll: -90, bend: [6, 8], neck: 4, sh: [2, 150], ab: [12, 10], el: [90, 118], pro: [90, 90], curl: [1, 0.2], hip: [42, 30], kn: [66, 50], an: 20, at: {} };
const palmPivot = (J) => along(J.W[0], J.hand[0].d, DIM.palm);

function hollow(label, o, text, extra = {}, leg = 0) {
  return {
    label,
    pose: { tr: 171, bend: [14, 26], prot: 2, neck: -14, sh: 160, ab: 6, el: 0, pro: 90, curl: 0, hip: 40, kn: 0, hab: 1, an: 60, ...o, at: {} },
    rules: [['at.y', (J) => spineAt(J, 10).p[1] - 9.6], ...(leg ? [['hip', (J) => ME.leg(J) - leg]] : [])],
    marks: [
      extra.k ? { text, main: true, ...extra } : { k: 'tilt', v: 'H', a: 'fwd', b: 'A', r: leg > 30 ? 48 : 62, ref: 96, text, main: true, at: [112, -15], s: { text: 'chân\n{v5}°', at: leg > 30 ? [118, -22] : [136, 2] } },
      { k: 'note', p: (J) => V(spineAt(J, 12).p[0], 0.5, 0), text: 'lưng dưới ép sát sàn', color: 'ok', at: [34, 19] },
      { k: 'note', p: (J) => along(spineAt(J, 44).p, J.chest.f, -9), text: 'bả vai rời sàn', at: extra.k ? [-26, 37] : [-56, 30] },
    ],
  };
}

function rowFrames() {
  const base = {
    tr: 24, bend: [2, 4], neck: 6, prot: [0, 1], elev: 0,
    hands: { only: 'L', kind: 'floor', y: 42, x: 10, z: -22, turn: 0 },
    lean: 4, ab: [4, 0], pro: 90, curl: 1,
    hip: [62, 96], kn: [22, 60], hab: 4, flat: true, pole: [-1, 0, 0.3],
  };
  const feet = [['hip.0', at('A', 0, 0, -62)], ['kn.0', at('A', 0, 1, DIM.ankle)], ['hip.1', at('A', 1, 0, -14)], ['kn.1', at('A', 1, 1, DIM.ankle)]];
  return [
    {
      label: 'Dưới: tay thả thẳng',
      pose: { ...base, sh: 66, el: 2, prot: [4, 1] },
      rules: feet,
      marks: [{ k: 'tilt', v: 'H', a: 'fwd', b: 'S', r: 46, ref: 70, text: 'lưng dốc {v5}°', at: [30, -64] }, { k: 'note', p: 'S', text: 'thả cho vai giãn', at: [76, 46] }],
    },
    {
      label: 'Trên: khuỷu về hông',
      pose: { ...base, sh: -8, el: 76, prot: [-3, 1] },
      rules: feet,
      marks: [{ k: 'arrow', from: 'E', d: [-34, -22], shift: [-6, -14], text: 'kéo khuỷu về hông', at: [-44, -22], main: true }, { k: 'tilt', v: 'E', a: 'down', b: 'W', r: 24, ref: 50, text: 'cẳng tay thẳng đứng', at: [-104, 34] }, { k: 'note', p: (J) => along(spineAt(J, 42).p, J.chest.f, -9), text: 'siết bả vai 1 s', at: [10, -46], color: 'ok' }],
    },
  ];
}

function ytw(label, o, marks) {
  return {
    label,
    pose: { tr: 0, bend: [0, -6], neck: 4, sh: -4, pro: -90, curl: 0, hip: 0, kn: 0, hab: 6, an: 70, ...o, at: { x: 0 } },
    marks: [{ k: 'glow', p: [(J) => add(spineAt(J, 36).p, V(0, 10, 7)), (J) => add(spineAt(J, 36).p, V(0, 10, -7))], r: 9 }, ...marks, { k: 'note', p: (J) => add(spineAt(J, 34).p, V(0, 10, 0)), text: 'siết hai bả vai', at: [0, 56], color: 'ok' }],
  };
}

function lsit(label, o, marks, rules = []) {
  return {
    label,
    pose: { tr: 82, bend: [8, 14], prot: 1, elev: -4, neck: 0, lean: -4, el: 0, hab: 2, an: 55, ...o, hands: { ...PARA, half: 21 }, pole: [-1, 0, 0.3] },
    rules: [BAL, ...rules],
    marks: [mElbow({ text: 'khuỷu {v5}°', at: [-78, 0] }), { k: 'arrow', from: 'S', d: [0, 36], shift: [-32, -26], text: 'vai xa tai', at: [-48, 0] }, ...marks],
  };
}

function curlFrames(pro) {
  const base = { tr: 90, bend: [-4, 8], neck: 0, ab: 5, pro, curl: 1, wx: 0, hip: 2, kn: 4, hab: 4, flat: true, at: { feet: [0, 0] } };
  return [
    {
      label: 'Dưới',
      pose: { ...base, sh: 0, el: 12 },
      marks: [{ k: 'note', p: 'E', text: 'khuỷu sát sườn,\nkhông chạy tới lui', at: [-92, -10], main: true, s: { text: 'khuỷu\nđứng yên', at: [-80, -4] } }, { k: 'curve', v: 'E', r: 70, a0: 4, a1: -44, text: 'xuống 3 giây', at: [112, 34] }],
    },
    {
      label: 'Trên',
      pose: { ...base, sh: 6, el: 128 },
      marks: [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 22, text: 'gập còn {v5}°', at: [-88, 6], main: true }, { k: 'curve', v: 'E', r: 86, a0: -52, a1: -6, text: 'lên 1 giây', at: [110, 62] }],
    },
  ];
}

function wristFrames(pro) {
  const base = { tr: 60, bend: [16, 18], neck: 16, sh: 30, ab: 2, el: 78, pro, curl: 1, hip: 62, kn: 92, hab: 6, flat: true, at: { hip: [0, 53] } };
  const rules = [['sh', (J) => J.W[0][0] - J.K[0][0] - 6], ['el', (J) => J.W[0][1] - J.K[0][1] - 9], ['tr', (J) => J.E[0][1] - J.K[0][1] - 13.5], ['hip', (J) => J.K[0][1] - 48.6]];
  const up = pro ? 1 : -1;
  return [
    {
      label: 'Dưới',
      pose: { ...base, wx: pro ? -44 : 44 },
      rules,
      marks: [{ k: 'note', p: 'W', text: 'cổ tay thò ra khỏi gối', at: [-30, -52] }, { k: 'curve', v: 'W', r: 56, a0: 30, a1: -34, text: 'xuống 3 giây', at: [30, 78] }],
    },
    {
      label: 'Trên',
      pose: { ...base, wx: up * (pro ? 46 : 52) },
      rules,
      marks: [{ k: 'note', p: 'E', text: 'cẳng tay nằm yên trên đùi', at: [66, -46], main: true }, { k: 'curve', v: 'W', r: 56, a0: -34, a1: 30, text: 'lên 1 giây', at: [30, 78] }],
    },
  ];
}

const HS = { tr: -90, bend: [2, 4], elev: 6, prot: 0, neck: 8, lean: 0, el: 0, hip: 0, kn: 0, hab: 1, an: 62, pole: [-1, 0, 0.3] };
const HOP_UP = [BAL, STACK];
const SHRUG = [['tr', fx(0, 'toe', -12.6)], ['lean', offLine]];
const HOP = { ...HS, elev: [4, 0], sh: [0, 24], ab: [0, 62], pro: 90, curl: 0.2, hip: [8, -10], hab: [16, 22], kn: [12, 4], hands: { only: 'R', kind: 'floor', x: 0, z: 6, turn: 0 } };

const INV = { tr: 158, bend: [2, 4], neck: 6, elev: -1, hip: 0, kn: 0, hab: 3, an: 6, hands: { kind: 'bar', x: 0, y: 92, half: 23 }, pole: [0.5, -1, 0.35] };
const INV_RULES = [['tr', fp(0, 'heel', 3)]];

function fstretch(label, o, text, feel) {
  const base = { tr: 90, bend: [-2, 8], neck: 4, prot: [2, 3], elev: 0, sh: [84, 62], ab: [4, -22], el: [0, 40], arot: [0, 20], pro: [o.pro, 30], wx: [o.wx, 0], curl: [0, 0.7], hip: 2, kn: 3, flat: true, at: { feet: [0, 0] } };
  return {
    label,
    pose: base,
    rules: [['sh.1', (J) => J.W[1][1] - along(J.W[0], J.hand[0].d, 9)[1] + 1], ['el.1', (J) => J.W[1][0] - along(J.W[0], J.hand[0].d, 9)[0] - 1], ['ab.1', (J) => J.W[1][2] - J.W[0][2] + 9]],
    marks: [{ k: 'ang', v: 'W', a: 'E', b: 'F', r: 20, text: 'cổ tay gập {v5}°', main: true, at: o.wx > 0 ? [30, 52] : [-40, -50] }, mElbow({ text: 'khuỷu thẳng', at: [-62, 34] }), { k: 'note', p: (J) => mid(J.E[0], J.W[0], 0.45), text: feel, color: 'ok', at: o.wx > 0 ? [-10, 84] : [-54, 60] }, { k: 'note', p: 'F', text, at: [4, o.wx > 0 ? -34 : 40] }],
  };
}

export const FIGS = {
  // ================= Planche =================
  tuck_para: {
    title: 'Tuck planche trên para',
    size: [360, 280],
    pad: PAD,
    props: [pPara],
    frames: [
      { label: 'Đúng', ok: true, pose: { ...TUCK, hands: PARA }, rules: [BAL, LEVEL], marks: [mLean(), mElbow(), mLevel(), mAhead(), mCom()] },
      {
        label: 'Sai: hông tụt',
        ok: false,
        tag: 'Sai: hông tụt',
        pose: { ...TUCK, hands: PARA, lean: 19, bend: [14, 10], hip: 112, kn: 140, tr: 30, elev: 2, prot: 0 },
        rules: [BAL, ['tr', (J) => ME.level(J) - 36], ['kn', fp(0, 'toe', 5)]],
        marks: [
          { k: 'level', a: 'H', b: 'S', bad: true, text: 'hông thấp hơn vai {v}°', at: [-84, -52] },
          { k: 'note', p: 'K', text: 'gối vượt ra trước tay', bad: true, at: [84, 36] },
          { k: 'arrow', from: 'S', d: [32, 0], shift: [24, 22], text: 'sửa: đẩy vai\ntới thêm', at: [42, 26], color: 'ok' },
        ],
      },
    ],
  },
  tuck_touch: {
    title: 'Tuck, mũi chân chạm nhẹ',
    size: [360, 280],
    pad: PAD,
    props: [pPara],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...TUCK, ...TOE_TOUCH, hands: PARA },
        rules: [BAL, LEVEL, ['hip.0', fp(0, 'toe', 1.4)], ['kn.0', fx(0, 'toe', -46)]],
        marks: [mLean(), mLevel(), { k: 'note', p: 'TR', text: 'chỉ 1 mũi chân,\nchạm thật nhẹ', at: [-32, -46], main: true }, mCom()],
      },
    ],
  },
  tuck_chair: {
    title: 'Tuck, chân kê ghế',
    size: [360, 280],
    pad: PAD,
    props: [pPara, { t: 'box', x: [-82, -44], y: [0, 42], z: [-22, 22] }],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...TUCK, hands: PARA, hip: 106, kn: 116, an: 40 },
        rules: [BAL, LEVEL, ['kn', fp(0, 'toe', 43.4)], ['hip', fx(0, 'toe', -50)]],
        marks: [mLean(), mLevel(), { k: 'note', p: 'TR', text: 'mũi chân đặt hờ', at: [-26, 40], main: true }, mCom({ text: '' })],
      },
    ],
  },
  tuck_spot: {
    title: 'Tuck, bạn đỡ hông',
    size: [360, 280],
    pad: PAD,
    props: [pPara, { t: 'helper', to: 'H', from: [-92, 34, 12] }],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...TUCK, hands: PARA },
        rules: [BAL, LEVEL],
        marks: [mLean(), mLevel(), { k: 'note', p: (J) => add(J.H[0], V(-6, -9, 0)), text: 'đỡ nhẹ dưới hông', at: [-52, 62], main: true }],
      },
    ],
  },
  tuck_floor: {
    title: 'Tuck planche trên sàn',
    size: [360, 280],
    pad: PAD,
    frames: [
      { label: 'Đúng', ok: true, pose: { ...TUCK, hands: FLOOR }, rules: [BAL, LEVEL], marks: [mLean(), mElbow(), mLevel(), mAhead(), mCom()] },
    ],
  },
  tuck_floor_touch: {
    title: 'Tuck sàn, mũi chân chạm nhẹ',
    size: [360, 280],
    pad: PAD,
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...TUCK, ...TOE_TOUCH, hands: FLOOR, hip: [70, 118], kn: [80, 136] },
        rules: [BAL, LEVEL, ['hip.0', fp(0, 'toe', 1.4)], ['kn.0', fx(0, 'toe', -48)]],
        marks: [mLean(), mLevel(), mAhead(), { k: 'note', p: 'TR', text: 'chỉ 1 mũi chân,\nchạm thật nhẹ', at: [-22, -48], main: true }],
      },
    ],
  },
  adv_tuck: {
    title: 'Advanced tuck planche',
    size: [360, 280],
    pad: PAD,
    props: [pPara],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...FLAT, hands: PARA },
        rules: [BAL, LEVEL, ['hip', hipAng(90)]],
        marks: [mLean(), { k: 'ang', v: 'H', a: 'S', b: 'K', r: 24, text: 'đùi – thân {v}°', main: true, at: [-64, 56] }, mLevel({ text: 'lưng phẳng, ngang sàn' }), mAhead(), mCom({ text: '' })],
      },
      {
        label: 'Sai: võng lưng',
        ok: false,
        tag: 'Sai: võng lưng',
        pose: { ...FLAT, hands: PARA, bend: [-46, -6], hip: 100, prot: -2, elev: 3, neck: 6 },
        rules: [BAL, LEVEL, ['hip', hipAng(100)]],
        marks: [{ k: 'note', p: (J) => mid(J.P, J.SM, 0.4), text: 'lưng dưới võng xuống', bad: true, at: [30, -72] }, { k: 'note', p: 'S', text: 'vai nhún lên tai', bad: true, at: [48, 58] }],
      },
    ],
  },
  adv_toe: {
    title: 'Advanced tuck, mũi chân kê nhẹ',
    size: [360, 280],
    pad: PAD,
    props: [pPara, { t: 'box', x: [-104, -66], y: [0, 26], z: [-22, 22] }],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...FLAT, hands: PARA, kn: 70 },
        rules: [BAL, LEVEL, ['hip', hipAng(90)], ['kn', fp(0, 'toe', 27.4)]],
        marks: [mLean(), { k: 'ang', v: 'H', a: 'S', b: 'K', r: 24, text: 'đùi – thân {v}°', main: true, at: [-78, 6] }, mLevel({ text: 'lưng phẳng' }), { k: 'note', p: 'T', text: 'mũi chân đặt hờ', at: [6, 34] }],
      },
    ],
  },
  lean: {
    title: 'Planche lean chân sàn',
    size: [360, 250],
    pad: { t: 44, l: 12, r: 26, b: 44 },
    frames: [15, 25, 35].map((deg, i) => ({
      label: ['Mới tập', 'Chuẩn', 'Khó'][i],
      pose: { ...LINE, lean: deg, hands: FLOOR },
      rules: [['tr', fp(0, 'toe', 1.4)]],
      marks: [mLean({ at: [84, -16], s: { at: [14, 27] } }), mElbow({ at: [70, -22] }), { k: 'line', a: 'S', b: 'A', ext: 8, dots: false, text: 'người thẳng một đường', color: 'ok', at: [-26, -58] }, mAhead()],
    })).concat([
      {
        label: 'Sai: võng hông',
        ok: false,
        tag: 'Sai: võng hông',
        pose: { ...LINE, lean: 12, prot: -2, elev: 3, bend: [-26, -4], hip: -4, el: 16, hands: FLOOR },
        rules: [['tr', fp(0, 'toe', 1.4)], ['hip', hipAng(-152)]],
        marks: [{ k: 'note', p: 'P', text: 'hông võng xuống', bad: true, at: [-6, 44] }, { k: 'note', p: 'E', text: 'khuỷu cong', bad: true, at: [60, 6] }, { k: 'note', p: 'S', text: 'vai chìm, chưa vượt tay', bad: true, at: [-60, -52] }],
      },
    ]),
  },
  straddle_lean: {
    title: 'Straddle lean, nhấc từng chân',
    size: [360, 280],
    view: { yaw: -38, pitch: 24 },
    floorX: -40,
    floorR: 96,
    pad: { t: 40, l: 20, r: 20, b: 26 },
    frames: [
      {
        label: 'Hai chân chạm',
        pose: { ...LINE, lean: 25, hab: 42, hands: FLOOR },
        rules: [['tr', fp(0, 'toe', 1.4)]],
        marks: [{ k: 'ang', v: 'P', a: 'KR', b: 'KL', r: 40, text: 'hai chân dang {v5}°', main: true, at: [-40, 74] }, { k: 'note', p: 'SR', text: 'vai vượt đầu ngón tay', at: [-86, -48] }],
      },
      {
        label: 'Nhấc 1 chân',
        pose: { ...LINE, lean: 28, hab: 42, hip: [-26, -8], hands: FLOOR },
        rules: [['tr', fp(1, 'toe', 1.4)], ['hip.0', (J) => J.A[0][1] - 38]],
        marks: [{ k: 'arrow', from: (J) => footPoints(J, 0).toe, d: [0, -38], shift: [0, -8], text: 'nhấc ngang hông', main: true, at: [-72, 6] }, { k: 'note', p: 'P', text: 'hông không xoay', at: [-92, -64] }],
      },
    ],
  },
  frog: {
    title: 'Frog stand',
    size: [360, 280],
    pad: PAD,
    frames: [
      {
        label: 'Giữ',
        ok: true,
        tag: 'Đúng',
        pose: { ...PL, tr: -20, bend: [34, 30], el: 78, lean: 24, hip: 122, hab: 29, hrot: 10, kn: 142, an: 50, prot: 3, elev: -1, neck: 44, hands: { ...FLOOR, turn: 20 }, pole: [-1, 0.1, 0.4] },
        rules: [BAL, ['tr', (J) => J.K[0][1] - (J.S[0][1] * 0.4 + J.E[0][1] * 0.6) - 4], ['hip', (J) => J.K[0][0] - (J.S[0][0] * 0.4 + J.E[0][0] * 0.6) + 7]],
        marks: [
          { k: 'ang', v: 'E', a: 'S', b: 'W', r: 20, text: 'khuỷu {v5}°', main: true, at: [-70, 20] },
          { k: 'note', p: 'K', text: 'gối tì mặt sau bắp tay', at: [-80, -30] },
          { k: 'note', p: (J) => comb([J.Hd, 1], [J.head.f, 8]), text: 'mắt nhìn ra trước', at: [52, 32] },
          mCom({ text: '' }),
        ],
      },
    ],
  },
  frog_lift: {
    title: 'Frog → tuck lift',
    size: [360, 280],
    pad: PAD,
    props: [pPara],
    frames: [
      {
        label: '1. Gối tì tay, chân chạm sàn',
        pose: { ...TUCK, hands: PARA, lean: 9, hab: 13, hip: 118, kn: 104, an: 34, bend: [26, 24], tr: 4, elev: 0, prot: 3 },
        rules: [['tr', (J) => J.K[0][1] - (J.E[0][1] + 7)], ['hip', (J) => J.K[0][0] - (J.E[0][0] - 3)], ['kn', fp(0, 'toe', 1.4)]],
        marks: [mLean({ main: false, text: 'tay nghiêng {v}°' }), { k: 'note', p: 'K', text: 'gối tì phía trên khuỷu', at: [-86, 28] }],
      },
      {
        label: '2. Lean tới, chân tự nhẹ',
        pose: { ...TUCK, hands: PARA, hab: 12, bend: [26, 26], tr: 0, elev: -1, prot: 4 },
        rules: [BAL, ['tr', (J) => J.K[0][1] - (J.E[0][1] + 8)], ['hip', (J) => J.K[0][0] - (J.E[0][0] - 2)]],
        marks: [{ k: 'arrow', from: 'S', d: [36, 0], shift: [16, 26], text: 'vai đi tới', at: [6, 22], main: true }, { k: 'note', p: 'T', text: 'chân rời sàn', at: [6, 40] }, mCom({ text: '' })],
      },
      {
        label: '3. Gối rời tay 1–3 s',
        pose: { ...TUCK, hands: PARA },
        rules: [BAL, LEVEL],
        marks: [mLean(), mLevel(), { k: 'note', p: 'K', text: 'gối rời tay', at: [-84, 40], main: true }, mCom({ text: '' })],
      },
    ],
    anim: { path: [0, 1, 2, 0], sec: [1.2, 0.8, 1.4], hold: [0.5, 0.3, 2] },
  },

  fall_planche: {
    title: 'Đổ ra trước: thả chân',
    size: [360, 280],
    pad: PAD,
    props: [pPara],
    frames: [
      {
        label: '1. Nghiêng quá',
        pose: { ...TUCK, hands: PARA, lean: 34, tr: -8 },
        rules: [],
        marks: [mCom({ bad: true, text: 'trọng tâm vượt\nqua bàn tay', at: [-104, 26] }), { k: 'arrow', from: 'Hd', d: [26, 34], shift: [16, 4], bad: true, text: 'sắp đổ', at: [20, 20] }],
      },
      {
        label: 'Đúng: thả chân xuống ngay',
        ok: true,
        tag: 'Đúng: thả chân',
        pose: { ...TUCK, hands: PARA, lean: 10, hab: 9, hip: 104, kn: 112, an: 30, bend: [30, 26], tr: 12, elev: 0, prot: 3 },
        rules: [['tr', (J) => J.H[0][1] - 46], ['kn', fp(0, 'toe', 1.4)]],
        marks: [{ k: 'note', p: 'T', text: 'hai chân\nchạm sàn', main: true, at: [-74, -16] }, mElbow({ text: 'tay vẫn thẳng', at: [80, 4] })],
      },
      {
        label: 'Sai: co khuỷu cố giữ',
        ok: false,
        tag: 'Sai: co khuỷu',
        pose: { ...TUCK, hands: PARA, lean: 44, tr: -18, el: 96, elev: 2, prot: 0, neck: 30, pole: [-1, 0.3, 0.3] },
        rules: [],
        marks: [{ k: 'note', p: 'E', text: 'khuỷu sụp', bad: true, at: [-76, 30] }, { k: 'note', p: 'Hd', text: 'mặt đập xuống sàn', bad: true, at: [-4, 52] }],
      },
    ],
  },

  // ================= Đẩy =================
  pppu: {
    title: 'Pseudo planche push-up',
    size: [360, 250],
    pad: { t: 44, l: 12, r: 26, b: 44 },
    frames: pushFrames(FLOOR, 24, 24),
    anim: { path: [0, 1, 0], sec: [3, 1], hold: [0.6, 0.5] },
  },
  pppu_para: {
    title: 'Pseudo planche push-up trên para',
    size: [360, 260],
    pad: { t: 44, l: 12, r: 26, b: 44 },
    props: [pPara],
    frames: pushFrames(PARA, 28, 33),
    anim: { path: [0, 1, 0], sec: [3, 1], hold: [0.6, 0.5] },
  },
  scap_push: {
    title: 'Scap push-up',
    size: [360, 240],
    pad: { t: 44, l: 12, r: 44, b: 30 },
    frames: [
      {
        label: '1. Ngực chìm xuống',
        pose: { ...LINE, lean: 6, prot: -3, bend: [4, -6], hip: 0, an: 0, toe: 84, hands: FLOOR0 },
        rules: [['tr', fp(0, 'ball', 2)]],
        marks: [mElbow({ text: 'khuỷu\nluôn {v}°', main: true, at: [60, 4], s: { text: 'khuỷu\n{v}°', at: [58, 2] } }), { k: 'note', p: (J) => J.chest.f && along(mid(J.S[0], J.S[1]), J.chest.f, -8), text: 'bả vai khép lại', at: [-30, -46] }],
      },
      {
        label: '2. Đẩy sàn ra xa',
        pose: { ...LINE, lean: 6, prot: 6, bend: [10, 26], hip: -8, an: 0, toe: 84, hands: FLOOR0 },
        rules: [['tr', fp(0, 'ball', 2)]],
        marks: [mElbow({ text: 'khuỷu\nluôn {v}°', main: true, at: [60, 4], s: { text: 'khuỷu\n{v}°', at: [58, 2] } }), { k: 'note', p: (J) => along(mid(J.S[0], J.S[1]), J.chest.f, -13), text: 'lưng trên gù lên 3–5 cm', at: [-40, -40], color: 'ok' }, { k: 'arrow', from: 'W', d: [0, 30], shift: [-26, -34], text: 'đẩy', at: [-24, 0] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1, 1], hold: [0.4, 0.8] },
  },
  pike: {
    title: 'Pike push-up chân kê cao',
    size: [360, 300],
    pad: { t: 40, l: 16, r: 40, b: 28 },
    props: [{ t: 'box', x: [-112, -72], y: [0, 45], z: [-22, 22] }],
    frames: [
      {
        label: 'Trên',
        pose: { tr: -76, bend: [6, 8], elev: 4, prot: 1, neck: 4, lean: -6, el: 0, hip: 84, kn: 0, hab: 2, an: 0, toe: 80, hands: { ...FLOOR0, half: 24 }, pole: [-0.75, 0.1, 0.6] },
        rules: [['hip', fp(0, 'ball', 47)], ['tr', fx(0, 'ball', -82)]],
        marks: [{ k: 'ang', v: 'H', a: 'S', b: 'K', r: 26, text: 'hông gập {v5}°', main: true, at: [-62, 38], s: { at: [-96, -14] } }, mElbow({ text: 'duỗi hết', at: [58, 0] })],
      },
      {
        label: 'Dưới',
        pose: { tr: -60, bend: [6, 8], elev: 1, prot: 0, neck: 6, lean: 14, el: 92, hip: 84, kn: 0, hab: 2, an: 0, toe: 80, hands: { ...FLOOR0, half: 24 }, pole: [-0.75, 0.1, 0.6] },
        rules: [['hip', fp(0, 'ball', 47)], ['tr', fx(0, 'ball', -82)]],
        marks: [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 22, text: 'khuỷu {v5}°', main: true, at: [-66, 24] }, { k: 'note', p: 'Hd', text: 'đầu đi ra trước tay', at: [30, -58] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [2.5, 1], hold: [0.5, 0.4] },
  },
  hspu: {
    title: 'HSPU tựa tường',
    size: [360, 380],
    pad: { t: 40, l: 60, r: 40, b: 28 },
    props: [{ t: 'wall', x: 28, dir: 1, h: 230 }],
    frames: hspuFrames(),
    anim: { path: [0, 1, 0], sec: [3, 1.4], hold: [0.6, 0.4] },
  },
  hspu_neg: {
    title: 'HSPU hạ chậm 5 giây',
    size: [360, 380],
    pad: { t: 40, l: 60, r: 40, b: 28 },
    props: [{ t: 'wall', x: 28, dir: 1, h: 230 }, { t: 'box', x: [6, 40], y: [0, 3], z: [-18, 18], gray: true }],
    frames: hspuFrames(true),
    anim: { path: [0, 1], sec: [5], hold: [0.6, 1] },
  },

  // ================= Khởi động =================
  wrist_rock: {
    title: 'Lắc cổ tay 4 hướng',
    size: [360, 260],
    pad: { t: 40, l: 24, r: 30, b: 34 },
    frames: [
      {
        label: 'Vai trên tay',
        pose: { ...QUAD, lean: 0, hands: { ...FLOOR0, half: 17 } },
        rules: QUAD_RULES,
        marks: [{ k: 'ang', v: 'W', a: 'S', b: 'fwd', r: 26, ref: 50, text: 'góc cổ tay {v5}°', main: true, at: [74, -36], s: { at: [30, 43] } }],
      },
      {
        label: 'Dồn tới',
        pose: { ...QUAD, lean: 24, hands: { ...FLOOR0, half: 17 } },
        rules: QUAD_RULES,
        marks: [{ k: 'ang', v: 'W', a: 'S', b: 'fwd', r: 26, ref: 50, text: 'gập còn {v5}°', main: true, at: [80, -24], s: { at: [30, 40] } }, { k: 'arrow', from: 'S', d: [36, 0], shift: [16, 18], text: 'dồn tới', at: [10, 20] }, { k: 'note', p: 'W', text: 'gót tay dính sàn', at: [-70, 22] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1.5, 1.5], hold: [0.2, 0.5] },
  },
  wrist_palm: {
    title: 'Nâng gót bàn tay',
    size: [360, 250],
    pad: { t: 30, l: 20, r: 20, b: 34 },
    box: [-26, 40, -4, 40],
    maxK: 6,
    frames: [
      { label: 'Úp sát sàn', pose: { ...QUAD, lean: 4, hands: { ...FLOOR0, half: 17 } }, rules: QUAD_RULES, marks: [{ k: 'note', p: 'F', text: 'ngón tay ép sàn', at: [44, -40] }] },
      {
        label: 'Nhấc gót tay',
        pose: { ...QUAD, lean: 10, hands: { ...FLOOR0, half: 17, tilt: 34 } },
        rules: QUAD_RULES,
        marks: [{ k: 'tilt', v: (J) => palmPivot(J), a: 'back', b: 'W', r: 38, ref: 60, text: 'nhấc {v5}°', main: true, at: [-96, -20] }, { k: 'note', p: 'F', text: 'ngón tay vẫn ép sàn', at: [30, -46] }, mElbow({ text: 'khuỷu thẳng', at: [-80, 0] })],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1, 2], hold: [0.3, 0.8] },
  },
  scap_dep: {
    title: 'Nhún vai xuống trên para',
    size: [360, 300],
    pad: { t: 34, l: 96, r: 16, b: 30 },
    props: [pPara],
    frames: [
      {
        label: '1. Vai để lỏng',
        pose: { tr: 94, bend: [4, 8], prot: 0, elev: 5, neck: 0, lean: 0, el: 0, hands: { ...PARA, half: 21 }, hip: 82, kn: 62, hab: 4, an: 10, pole: [-1, 0, 0.3] },
        rules: [['kn', fp(0, 'heel', 3)], ['hip', fx(0, 'heel', 62)]],
        marks: [mElbow({ text: 'khuỷu {v}°', at: [-70, 0] }), { k: 'note', p: 'S', text: 'vai nhún gần tai', at: [-76, -14], bad: true }],
      },
      {
        label: '2. Đẩy vai xuống',
        pose: { tr: 94, bend: [6, 12], prot: 2, elev: -4, neck: 4, lean: 0, el: 0, hands: { ...PARA, half: 21 }, hip: 82, kn: 62, hab: 4, an: 10, pole: [-1, 0, 0.3] },
        rules: [['kn', fp(0, 'heel', 3)], ['hip', fx(0, 'heel', 62)]],
        marks: [mElbow({ text: 'khuỷu {v}°', at: [-70, 0] }), { k: 'arrow', from: 'S', d: [0, 38], shift: [-32, -26], text: 'vai xa tai', at: [-50, 0], main: true }, { k: 'arrow', from: 'H', d: [0, -34], shift: [-34, 24], text: 'hông nhấc lên', at: [-26, 30], color: 'ok' }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1, 1.4], hold: [0.3, 1] },
  },
  hollow: {
    title: 'Hollow body',
    size: [360, 220],
    pad: { t: 42, l: 14, r: 14, b: 30 },
    frames: [
      hollow('Dễ: co gối', { hip: 78, kn: 84, sh: 20 }, 'gối co {v5}°', { k: 'ang', v: 'K', a: 'H', b: 'A', r: 18, at: [44, -28] }),
      hollow('Vừa: chân cao', { hip: 40, kn: 0, sh: 172 }, 'chân cao {v5}°', {}, 45),
      hollow('Chuẩn: chân thấp', { hip: 20, kn: 0, sh: 176 }, 'chân cao {v5}°', {}, 22),
      {
        label: 'Sai: hở lưng',
        ok: false,
        tag: 'Sai: hở lưng',
        pose: { tr: 176, bend: [-52, 34], prot: 0, neck: -10, sh: 176, ab: 6, el: 0, pro: 90, curl: 0, hip: 6, kn: 0, hab: 1, an: 60, at: {} },
        rules: [['at.y', (J) => J.H[0][1] - 9.4], ['hip', (J) => ME.leg(J) - 12]],
        marks: [{ k: 'dim', a: (J) => V(spineAt(J, 21).p[0], 0, 0), b: (J) => add(spineAt(J, 21).p, V(0, -8.6, 0)), axis: 'y', off: 0, bad: true, text: 'lưng hở: nâng chân lên', at: [-6, 24] }],
      },
    ],
  },
  catcow: {
    title: 'Cat – cow chống tay',
    size: [360, 250],
    pad: { t: 42, l: 24, r: 30, b: 30 },
    frames: [
      {
        label: 'Cow: thả bụng',
        pose: { ...QUAD, lean: 0, bend: [-34, -16], prot: -3, neck: 34, hands: { ...FLOOR0, half: 17 } },
        rules: QUAD_RULES,
        marks: [{ k: 'arrow', from: (J) => spineAt(J, 22).p, d: [0, 34], shift: [0, 16], text: 'thả bụng', at: [-48, 8] }],
      },
      {
        label: 'Cat: cuộn hông, đẩy sàn',
        pose: { ...QUAD, lean: 0, bend: [52, 46], prot: 6, neck: -22, hands: { ...FLOOR0, half: 17 } },
        rules: QUAD_RULES,
        marks: [{ k: 'arrow', from: (J) => spineAt(J, 28).p, d: [0, -34], shift: [0, -20], text: 'đẩy lưng lên trần', at: [70, -12], main: true }, { k: 'note', p: (J) => along(J.P, J.pelvis.f, -9), text: 'cuộn xương cụt xuống', at: [-10, -50], color: 'ok' }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1.6, 1.6], hold: [0.5, 1] },
  },

  // ================= Kéo & giữ vai khoẻ =================
  row: {
    title: 'Row ba lô một tay',
    size: [360, 300],
    pad: { t: 34, l: 20, r: 20, b: 26 },
    props: [{ t: 'box', x: [-12, 32], y: [0, 42], z: [-44, -4] }, { t: 'bag', side: 0, drop: 18, r: 8 }],
    frames: rowFrames(),
    anim: { path: [0, 1, 0], sec: [1, 2], hold: [0.3, 1] },
  },
  ytw: {
    title: 'Y – T – W nằm sấp',
    size: [360, 300],
    view: { yaw: -90, pitch: 90 },
    box: [-86, 86, -58, 104],
    pad: { t: 14, l: 14, r: 14, b: 12 },
    frames: [
      ytw('Y', { ab: 135, el: 0 }, [{ k: 'ang', v: 'S', a: (J) => along(J.S[0], J.chest.u, 30), b: 'E', r: 34, text: 'chếch {v5}°', main: true, at: [4, -62], s: { at: [-2, -86] } }]),
      ytw('T', { ab: 90, el: 0 }, [{ k: 'ang', v: 'S', a: (J) => along(J.S[0], J.chest.u, 30), b: 'E', r: 30, text: 'ngang vai {v5}°', main: true, at: [34, -44], s: { at: [62, -52] } }]),
      ytw('W', { ab: 62, el: 90, arot: 90 }, [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 20, text: 'khuỷu {v5}°', main: true, at: [40, 36] }]),
    ],
    anim: { path: [0, 1, 2, 0], sec: [0.8, 0.8, 0.8], hold: [1.2, 1.2, 1.2] },
  },
  er: {
    title: 'Xoay ngoài vai nằm nghiêng',
    size: [360, 260],
    view: { yaw: -28, pitch: 16 },
    floorR: 92,
    floorX: -16,
    pad: { t: 40, l: 16, r: 16, b: 22 },
    props: [{ t: 'bottle', side: 0 }, { t: 'towel', at: (J) => comb([J.E[0], 1], [J.frame.r, -7], [J.frame.u, 4]), r: 3.2, w: 6, zAdd: 4 }],
    frames: [
      { label: '1. Tay trước bụng', pose: { ...SIDELY, arot: [-58, 0] }, marks: [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 18, text: 'khuỷu giữ {v5}°', main: true, at: [-60, -44] }, { k: 'note', p: (J) => comb([J.E[0], 1], [J.frame.r, -7], [J.frame.u, 4]), text: 'kẹp khăn cuộn,\nkhuỷu sát sườn', at: [40, -84] }] },
      { label: '2. Xoay lên', pose: { ...SIDELY, arot: [42, 0] }, marks: [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 18, text: 'khuỷu giữ {v5}°', main: true, at: [-76, -14] }, { k: 'note', p: 'W', text: 'lên quá ngang ~45°', at: [30, -46] }] },
    ],
    anim: { path: [0, 1, 0], sec: [1, 2], hold: [0.3, 0.5] },
  },

  // ================= Core nén =================
  compress: {
    title: 'Ngồi chống tay, nhấc gót',
    size: [360, 260],
    pad: { t: 34, l: 30, r: 30, b: 32 },
    frames: [
      {
        label: '1. Gót chạm sàn',
        pose: { ...SEAT, tr: 100, hip: 84, kn: 74, an: 14 },
        rules: [['sh', (J) => J.W[0][0] - 3], ['el', (J) => J.W[0][1] - 4.5], ['kn', fp(0, 'heel', 3)]],
        marks: [{ k: 'note', p: 'W', text: 'tay cạnh hông', at: [10, 27] }],
      },
      {
        label: '2. Kéo gối sát ngực, nhấc gót',
        pose: { ...SEAT, tr: 96, bend: [22, 20], hip: 122, kn: 112, an: 40 },
        rules: [['sh', (J) => J.W[0][0] - 3], ['el', (J) => J.W[0][1] - 4.5]],
        marks: [{ k: 'ang', v: 'H', a: 'S', b: 'K', r: 34, text: 'đùi – thân còn {v5}°', main: true, at: [106, -146], s: { at: [128, -146] } }, { k: 'dim', a: (J) => V(footPoints(J, 0).heel[0], 0, 0), b: (J) => add(footPoints(J, 0).heel, V(0, -3, 0)), axis: 'y', off: 46, text: 'nhấc gót {v} cm', at: [26, -20] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [0.8, 1.2], hold: [0.3, 1] },
  },
  lsit: {
    title: 'L-sit trên para',
    size: [360, 270],
    pad: { t: 34, l: 90, r: 24, b: 30 },
    props: [pPara],
    frames: [
      lsit('Bậc 1: tuck L-sit', { hip: 122, kn: 140, an: 6 }, [{ k: 'note', p: 'K', text: 'kéo gối sát ngực', at: [56, -30], main: true, s: { text: 'kéo gối\nsát ngực' } }, { k: 'note', p: 'G', text: 'chân không chạm sàn', at: [84, 22] }]),
      lsit('Bậc 2: duỗi 1 chân', { hip: [84, 122], kn: [0, 140], an: [55, 6] }, [{ k: 'note', p: 'A', text: 'chân duỗi ngang sàn,\nđổi chân mỗi hiệp', at: [-6, -52], main: true, s: { text: 'đổi chân\nmỗi hiệp' } }]),
      lsit('Bậc 3: L-sit', { hip: 88, kn: 0 }, [{ k: 'ang', v: 'H', a: 'S', b: 'K', r: 28, text: 'hông gập {v5}°', main: true, at: [84, -44] }], [['hip', (J) => ME.leg(J)], ['tr', (J) => ME.level(J) - 88]]),
      {
        label: 'Sai: vai nhún, tay cong',
        ok: false,
        tag: 'Sai: vai nhún',
        pad: { t: 46, l: 96 },
        pose: { tr: 100, bend: [24, 26], prot: 0, elev: 5, neck: 10, lean: -4, el: 26, hab: 2, an: 55, hip: 84, kn: 16, hands: { ...PARA, half: 21 }, pole: [-1, 0, 0.3] },
        rules: [BAL],
        marks: [{ k: 'note', p: 'S', text: 'vai nhún lên tai', bad: true, at: [92, -4] }, { k: 'note', p: 'E', text: 'khuỷu cong', bad: true, at: [-76, 10] }, { k: 'note', p: 'P', text: 'hông tụt xuống', bad: true, at: [-70, 40] }],
      },
    ],
  },

  // ================= Bảo vệ khuỷu, cổ tay =================
  curl: {
    title: 'Curl bắp tay với ba lô',
    size: [360, 380],
    pad: { t: 26, l: 60, r: 60, b: 26 },
    props: [{ t: 'bag', side: 0, drop: 17, r: 8, dx: 3 }],
    frames: curlFrames(10),
    anim: { path: [0, 1, 0], sec: [1, 3], hold: [0.2, 0.2] },
  },
  hammer: {
    title: 'Hammer curl',
    size: [360, 380],
    pad: { t: 26, l: 60, r: 60, b: 26 },
    props: [{ t: 'bottle', side: 0, zAdd: -1 }],
    frames: curlFrames(90),
    anim: { path: [0, 1, 0], sec: [1, 3], hold: [0.2, 0.2] },
  },
  wcurl: {
    title: 'Wrist curl (lòng tay ngửa)',
    size: [360, 250],
    pad: { t: 26, l: 20, r: 20, b: 20 },
    box: [-8, 74, 34, 86],
    maxK: 5,
    props: [{ t: 'chair', x: -4, y: 42, back: false }, { t: 'bottle', side: 0, zAdd: 2 }],
    frames: wristFrames(0),
    anim: { path: [0, 1, 0], sec: [1, 3], hold: [0.2, 0.2] },
  },
  rwcurl: {
    title: 'Reverse wrist curl (lòng tay úp)',
    size: [360, 250],
    pad: { t: 26, l: 20, r: 20, b: 20 },
    box: [-8, 74, 34, 86],
    maxK: 5,
    props: [{ t: 'chair', x: -4, y: 42, back: false }, { t: 'bottle', side: 0, zAdd: 2 }],
    frames: wristFrames(180),
    anim: { path: [0, 1, 0], sec: [1, 3], hold: [0.2, 0.2] },
  },

  fstretch: {
    title: 'Giãn cẳng tay hai mặt',
    size: [360, 270],
    pad: { t: 30, l: 16, r: 16, b: 14 },
    box: [-34, 84, 92, 172],
    maxK: 4,
    frames: [
      fstretch('Mặt trong: ngón chỉ lên', { pro: 180, wx: 74 }, 'kéo ngón về phía mình', 'căng mặt trong cẳng tay'),
      fstretch('Mặt ngoài: ngón chỉ xuống', { pro: 180, wx: -74 }, 'ấn mu tay về phía mình', 'căng mặt ngoài cẳng tay'),
    ],
  },

  // ================= Trồng chuối & hand hop =================
  hs_open: {
    title: 'Mở vai áp ngực tường',
    size: [360, 380],
    pad: { t: 30, l: 40, r: 60, b: 26 },
    props: [{ t: 'wall', x: -14, dir: -1, h: 225 }],
    frames: [
      {
        label: 'Đúng: vai mở 180°',
        ok: true,
        tag: 'Vai mở hết',
        pose: { ...HS, lean: -3, elev: 7, neck: 6, bend: [6, 2], hip: 2, hands: { ...FLOOR0, half: 18 } },
        rules: [['tr', fx(0, 'toe', -12.6)], ['lean', offLine]],
        marks: [{ k: 'ang', v: 'S', a: 'W', b: 'H', plane: true, r: 26, text: 'góc vai {v5}°', main: true, at: [92, 0] }, { k: 'line', pts: ['W', 'S', 'H', 'A'], text: 'đẩy cao, vai sát tai', on: 1, at: [96, 34], color: 'ok' }, { k: 'dim', a: (J) => V(-14, 2, 0), b: 'W', y: -5, text: 'tay cách tường ~15 cm', at: [104, 2] }],
      },
      {
        label: 'Sai: vai gập, lưng cong',
        ok: false,
        tag: 'Sai: vai gập',
        pose: { ...HS, lean: 14, elev: 0, neck: 34, bend: [-34, -10], tr: -100, hands: { ...FLOOR0, half: 18, x: 16 } },
        rules: [['tr', fx(0, 'toe', -12.6)]],
        marks: [{ k: 'ang', v: 'S', a: 'W', b: 'H', plane: true, r: 26, text: 'góc vai chỉ {v5}°', bad: true, at: [108, -8] }, { k: 'note', p: (J) => spineAt(J, 14).p, text: 'cong lưng bù vào', bad: true, at: [74, -10] }],
      },
    ],
  },
  hs_shrug: {
    title: 'Nhún vai áp ngực tường',
    size: [360, 380],
    pad: { t: 30, l: 40, r: 60, b: 26 },
    props: [{ t: 'wall', x: -14, dir: -1, h: 225 }],
    frames: [
      {
        label: '1. Vai lún xuống',
        pose: { ...HS, lean: -3, elev: -1, neck: 6, bend: [6, 2], hip: 2, hands: { ...FLOOR0, half: 18 } },
        rules: SHRUG,
        marks: [mElbow({ text: 'khuỷu luôn thẳng', at: [96, 0] }), { k: 'note', p: 'S', text: 'vai lún, xa tai', at: [92, -26] }],
      },
      {
        label: '2. Đẩy vai lên tai',
        pose: { ...HS, lean: -3, elev: 7, neck: 6, bend: [6, 2], hip: 2, hands: { ...FLOOR0, half: 18 } },
        rules: SHRUG,
        marks: [mElbow({ text: 'khuỷu luôn thẳng', at: [96, 0] }), { k: 'arrow', from: 'H', d: [0, -44], shift: [30, 20], text: 'cả người cao\nlên 5–8 cm', at: [54, 4], main: true }, { k: 'note', p: 'S', text: 'vai sát tai', at: [88, -26], color: 'ok' }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [0.8, 1.2], hold: [0.3, 0.8] },
  },
  hop2: {
    title: 'Hand hop hai tay',
    size: [360, 390],
    pad: { t: 40, l: 60, r: 60, b: 30 },
    frames: [
      {
        label: '1. Chìm vai nhẹ',
        pose: { ...HS, elev: 1, hands: { ...FLOOR0, half: 18 } },
        rules: HOP_UP,
        marks: [mElbow({ text: 'khuỷu khoá {v5}°', at: [90, 6] }), { k: 'note', p: 'S', text: 'vai lún 2–3 cm', at: [92, -20] }, { k: 'note', p: 'P', text: 'siết bụng, siết mông\ntrước khi nảy', at: [-98, -10] }],
      },
      {
        label: '2. Bật bằng vai',
        ok: true,
        tag: 'Đúng',
        pose: { ...HS, elev: 7, hands: { ...FLOOR0, half: 18, lift: 3 } },
        rules: HOP_UP,
        marks: [{ k: 'ang', v: 'S', a: 'W', b: 'H', plane: true, r: 28, text: 'vai mở {v5}°', main: true, at: [92, -14] }, { k: 'line', pts: ['W', 'S', 'H', 'A'], color: 'ok', text: 'tay – vai – hông –\nchân một đường', on: 2, at: [-102, 0] }, { k: 'dim', a: (J) => V(J.W[0][0], 0, 0), b: (J) => V(J.W[0][0], 3, 0), axis: 'y', off: 34, text: 'cao 1–3 cm', at: [48, -6] }],
      },
      {
        label: 'Sai: hông bật ra sau',
        ok: false,
        tag: 'Sai: hông bật ra sau',
        pose: { ...HS, elev: 1, neck: 34, bend: [-4, 6], hip: 34, el: 16, lean: 4, pole: [-0.8, 0.1, 0.6], hands: { ...FLOOR0, half: 18 } },
        rules: [BAL, ['tr', (J) => ME.shoulder(J) - 150]],
        marks: [{ k: 'arrow', from: 'P', d: [44, 0], shift: [16, -4], bad: true, text: 'hông bật ra sau', at: [40, -22] }, { k: 'note', p: 'E', text: 'khuỷu cong', bad: true, at: [84, 6] }, { k: 'note', p: 'S', text: 'vai gập lại', bad: true, at: [-74, -10] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [0.35, 0.35], hold: [0.5, 0.15] },
  },
  hop: {
    title: 'Hand hop một tay',
    size: [360, 390],
    pad: { t: 40, l: 60, r: 60, b: 30 },
    frames: [
      {
        label: '1. Chìm vai nhẹ',
        pose: { ...HOP, elev: [1, 0] },
        rules: HOP_UP,
        marks: [mElbow({ text: 'khuỷu khoá {v5}°', at: [86, 6] }), { k: 'note', p: 'S', text: 'vai lún 2–3 cm', at: [92, -20] }],
      },
      {
        label: '2. Bật bằng vai',
        ok: true,
        tag: 'Đúng',
        pose: { ...HOP, elev: [6.5, 0], hands: { ...HOP.hands, lift: 3 } },
        rules: HOP_UP,
        marks: [{ k: 'ang', v: 'S', a: 'W', b: 'H', plane: true, r: 28, text: 'vai mở {v5}°', main: true, at: [92, -14] }, { k: 'line', pts: ['W', 'S', 'H'], color: 'ok', text: 'hông nằm trên vai,\nvai nằm trên tay', on: 2, at: [-104, 0] }, { k: 'dim', a: (J) => V(J.W[0][0], 0, 0), b: (J) => V(J.W[0][0], 3, 0), axis: 'y', off: 34, text: 'cao 2–3 cm', at: [48, -6] }],
      },
      {
        label: 'Sai: vai chưa mở',
        ok: false,
        tag: 'Sai: vai gập',
        pose: { ...HOP, elev: [1, 0], neck: 40, bend: [-16, -6] },
        rules: [BAL, ['tr', (J) => ME.shoulder(J) - 142]],
        marks: [{ k: 'ang', v: 'S', a: 'W', b: 'H', plane: true, r: 28, text: 'vai chỉ mở {v5}°', bad: true, at: [96, -10] }, { k: 'arrow', from: 'H', d: [-46, 0], shift: [-16, -8], bad: true, text: 'hông trôi về\nphía chân đá', at: [-18, -28] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [0.35, 0.35], hold: [0.5, 0.15] },
  },
  wall1: {
    title: 'Giữ một tay tựa tường',
    size: [360, 390],
    view: { yaw: 90, pitch: 0 },
    pad: { t: 34, l: 20, r: 20, b: 30 },
    props: [{ t: 'wall', x: -22, dir: -1, h: 230 }],
    frames: [
      {
        label: 'Đúng',
        ok: true,
        pose: { ...HS, hab: 40, elev: [6, 1], neck: 6, lean: 0, bank: 0, leanZ: 0, sh: [0, 6], ab: [0, 84], el: 0, pro: 90, curl: 0, hands: { only: 'R', kind: 'floor', x: 0, z: 0, turn: 0 } },
        rules: [['lean', (J) => ME.balance(J) + 2], ['bank', (J) => J.com[2]], ['leanZ', (J) => J.S[0][2] + 1]],
        marks: [{ k: 'line', pts: ['W', 'S', 'P'], color: 'ok', text: 'tay – vai – hông\nthẳng hàng', on: 2, at: [102, 6] }, { k: 'note', p: 'S', text: 'đẩy vai sát tai', main: true, at: [92, 34] }, { k: 'ang', v: 'P', a: 'KR', b: 'KL', r: 46, text: 'chân dang {v5}°', at: [4, -96] }, { k: 'note', p: 'T', text: 'mũi chân chạm hờ', at: [16, 34] }],
      },
    ],
  },

  // ================= Bài kéo khác (khi có xà thấp) =================
  inv_row: {
    title: 'Inverted row dưới xà thấp',
    size: [360, 270],
    pad: { t: 40, l: 20, r: 20, b: 26 },
    props: [{ t: 'bar', x: 0, y: 92 }],
    frames: [
      {
        label: 'Dưới',
        pose: { ...INV, lean: 176, el: 0, prot: 3 },
        rules: INV_RULES,
        marks: [{ k: 'line', pts: ['S', 'H', 'A'], color: 'ok', text: 'người thẳng như tấm ván', on: 1, at: [60, -40] }, { k: 'note', p: 'E', text: 'tay duỗi hết', at: [-70, 0] }],
      },
      {
        label: 'Trên',
        pose: { ...INV, lean: 248, el: 132, prot: -3, neck: 2 },
        rules: INV_RULES,
        marks: [{ k: 'note', p: 'E', text: 'khuỷu xuống sát sườn', at: [-14, 40], main: true, s: { at: [130, -84] } }, { k: 'note', p: (J) => along(spineAt(J, 40).p, J.chest.f, 9), text: 'ngực tới sát xà', at: [92, -30] }],
      },
    ],
    anim: { path: [0, 1, 0], sec: [1, 2], hold: [0.3, 1] },
  },

  // ================= Breaking =================
  flare: {
    title: 'Flare: hai nửa vòng',
    size: [360, 280],
    view: { yaw: 30, pitch: 20 },
    floorR: 105,
    pad: { t: 40, l: 14, r: 14, b: 20 },
    frames: [
      {
        label: 'Chân ở sau',
        pose: { tr: 6, bend: [2, 12], prot: 4, elev: -1, neck: 30, lean: 20, el: 0, hip: -6, hab: 50, kn: 0, an: 62, hands: { ...FLOOR0, half: 21 }, pole: [-1, 0, 0.3] },
        marks: [{ k: 'ang', v: 'P', a: 'KR', b: 'KL', r: 40, val: 100, text: 'chân dang ≥ {v}°', main: true, at: [-30, 62] }, { k: 'note', p: 'P', text: 'hông duỗi, không gập', at: [-40, -56], color: 'ok' }],
      },
      {
        label: 'Chân ở trước',
        pose: { tr: 148, bend: [-6, 6], prot: -2, elev: -3, neck: 12, lean: 6, el: 0, hip: 26, hab: 50, kn: 0, an: 62, hands: { kind: 'floor', half: 22, turn: 120, x: 0 }, pole: [1, 0, 0.2] },
        marks: [{ k: 'note', p: 'P', text: 'đẩy hông lên cao', at: [70, -58], main: true }, { k: 'note', p: 'E', text: 'khuỷu thẳng', at: [10, 78] }],
      },
    ],
  },
  press: {
    title: 'Straddle press (đi xuống cũng theo đường này)',
    size: [360, 330],
    view: { yaw: 34, pitch: 12 },
    floorR: 78,
    pad: { t: 34, l: 50, r: 50, b: 20 },
    frames: [
      {
        label: '1. Vai vượt tay',
        pose: { ...HS, tr: -62, bend: [14, 14], lean: 20, elev: 3, neck: 14, hip: 100, hab: 40, hrot: 0, an: 50, hands: { ...FLOOR0, half: 19 } },
        rules: [['hip', (J) => footPoints(J, 0).toe[1] - 1.4], ['tr', (J) => J.H[0][0] + 13]],
        marks: [{ k: 'tilt', v: 'W', a: 'up', b: 'S', r: 40, ref: 66, val: 20, text: 'vai ra trước ~{v}°', main: true, at: [92, -10], s: { text: 'vai ra\ntrước ~{v}°', at: [100, -12] } }, { k: 'note', p: 'T', text: 'mũi chân sát tay', at: [-20, 24] }],
      },
      {
        label: '2. Hông lên trước, chân lên sau',
        pose: { ...HS, tr: -84, bend: [10, 10], lean: 9, elev: 5, neck: 10, hip: 82, hab: 56, an: 62, hands: { ...FLOOR0, half: 19 } },
        rules: [BAL],
        marks: [{ k: 'note', p: 'P', text: 'hông nằm trên vai', at: [80, -40], main: true }, { k: 'note', p: 'E', text: 'khuỷu thẳng', at: [84, 0] }],
      },
      {
        label: '3. Khép chân, đẩy cao',
        pose: { ...HS, tr: -90, lean: 0, elev: 7, hip: 0, hab: 3, hands: { ...FLOOR0, half: 19 } },
        rules: [BAL, STACK],
        marks: [{ k: 'line', pts: ['W', 'S', 'H', 'A'], color: 'ok', text: 'một đường thẳng', on: 2, at: [100, -10] }],
      },
    ],
    anim: { path: [0, 1, 2], sec: [1.6, 1.4], hold: [0.6, 0.4, 1.4] },
  },
  footwork: {
    title: 'Toprock và footwork',
    size: [360, 330],
    view: { yaw: -32, pitch: 12 },
    floorR: 70,
    pad: { t: 30, l: 40, r: 40, b: 20 },
    frames: [
      {
        label: 'Toprock',
        pose: { tr: 84, bend: [4, 10], neck: 2, sh: [34, -24], ab: [38, 40], el: [66, 40], pro: 60, curl: 0.5, hip: [34, 6], kn: [34, 18], hab: [-4, 10], an: [24, 0], toe: [0, 30], at: { x: 0 } },
        rules: [['kn.0', (J) => footPoints(J, 0).toe[1] - 1.4], ['an.1', (J) => footPoints(J, 1).ball[1] - 2]],
        marks: [{ k: 'note', p: 'BL', text: 'đi trên nửa bàn chân trước', at: [0, 20] }, { k: 'note', p: 'K', text: 'gối luôn chùng', at: [80, 0], main: true }],
      },
      {
        label: 'Footwork',
        pose: { tr: 50, bend: [14, 16], neck: 20, prot: [2, 0], hands: { only: 'R', kind: 'floor', x: 30, z: 20, turn: 20 }, lean: -12, el: [6, 80], sh: [0, 34], ab: [0, 50], pro: 90, curl: 0.4, hip: [104, 74], hab: [18, 14], kn: [128, 12], an: [30, 6], toe: [58, 0], pole: [-1, 0, 0.3] },
        rules: [['kn.0', (J) => footPoints(J, 0).ball[1] - 2], ['toe.0', fp(0, 'toe', 1.4)], ['hip.1', (J) => footPoints(J, 1).heel[1] - 3]],
        marks: [{ k: 'note', p: 'S', text: 'vai nằm trên\ntay chống', at: [78, 30], main: true }, { k: 'note', p: 'P', text: 'hông thấp mà không ngồi', at: [-60, 62] }],
      },
    ],
  },

  // ================= Kiểm tra dáng =================
  film: {
    title: 'Đặt điện thoại quay ngang',
    size: [360, 270],
    view: { yaw: -30, pitch: 24 },
    floorR: 150,
    floorX: 0,
    pad: { t: 26, l: 16, r: 16, b: 16 },
    box: [-128, 96, -100, 100],
    props: [pPara, { t: 'phone', x: -8, y: 50, z: 205, face: 'z' }],
    frames: [
      {
        label: 'Góc quay',
        pose: { ...TUCK, hands: PARA },
        rules: [BAL, LEVEL],
        marks: [
          { k: 'line', a: (J) => V(-8, 50, 205), b: 'P', ext: 0, dots: false, text: 'cách 2–3 m', at: [-66, 26] },
          { k: 'note', p: (J) => V(-8, 50, 205), text: 'điện thoại\ncao ngang hông', main: true, at: [-88, 24] },
          { k: 'note', p: 'P', text: 'thấy trọn từ đầu tới chân', at: [-10, -52] },
        ],
      },
    ],
  },
  lean_mark: {
    title: 'Đánh dấu độ lean',
    size: [360, 250],
    pad: { t: 44, l: 12, r: 26, b: 44 },
    frames: [
      {
        label: 'Lean 20 s',
        pose: { ...LINE, lean: 28, hands: FLOOR },
        rules: [['tr', fp(0, 'toe', 1.4)]],
        props: [{ t: 'tape', x: -157 }],
        marks: [{ k: 'note', p: (J) => V(footPoints(J, 0).toe[0], 0, 0), text: 'dán băng keo ở mũi chân', main: true, at: [70, 26] }, mLean({ main: false, at: [84, -16] }), mAhead()],
      },
    ],
  },
};

// ---------- Dáng dùng nhiều lần ----------

function pushFrames(hands, lean, low) {
  const top = { ...LINE, lean, hands };
  // mũi chân đứng yên suốt lần chống đẩy: vị trí lấy từ dáng ở trên; low: vai cách sàn bao nhiêu cm ở dưới
  const X = footPoints(build(solve(top, [['tr', fp(0, 'toe', 1.4)]])), 0).toe[0];
  const rules = [['tr', fp(0, 'toe', 1.4)], ['lean', fx(0, 'toe', X)]];
  const down = { ...top, el: 80, prot: -1, elev: -1, bend: [4, 2], neck: 26, tr: 3, lean: lean + 20, pole: [-1, 0.25, 0.3] };
  const el = solve(down, [...rules, ['el', (J) => J.S[0][1] - low]]).el;
  const under = [14, hands === PARA ? 47 : 27]; // hình nhỏ: nhãn nằm dưới mặt sàn, không che cẳng tay
  return [
    {
      label: 'Trên',
      ok: true,
      tag: 'Trên',
      pose: top,
      rules,
      marks: [mLean({ at: [84, -16], s: { at: under } }), mElbow({ text: 'duỗi hết', at: [66, -22] }), { k: 'note', p: (J) => along(mid(J.S[0], J.S[1]), J.chest.f, -13), text: 'đẩy gù lưng trên', color: 'ok', at: [-60, -30] }, mAhead()],
    },
    {
      label: 'Dưới',
      ok: true,
      tag: 'Dưới',
      pose: { ...down, el },
      rules,
      marks: [{ k: 'ang', v: 'E', a: 'S', b: 'W', r: 20, text: 'khuỷu {v5}°', main: true, at: [-58, -40] }, { k: 'note', p: 'E', text: 'khuỷu sát sườn', at: [-96, 6] }, mAhead({ text: 'vai vẫn vượt {v} cm' })],
    },
    {
      label: 'Sai: vai lùi về sau',
      ok: false,
      tag: 'Sai: vai lùi về sau',
      pose: { ...top, el: 88, lean: 4, prot: -2, elev: 2, bend: [-10, 0], neck: 26, tr: 12, pole: [-1, 0.1, 0.5] },
      rules: [['tr', fp(0, 'toe', 1.4)]],
      marks: [mAhead({ bad: true, text: 'vai chỉ còn vượt {v} cm' }), { k: 'arrow', from: 'S', d: [-40, 0], shift: [-10, -34], bad: true, text: 'vai trôi về sau', at: [-10, -20] }],
    },
  ];
}

function hspuFrames(neg = false) {
  const hands = { ...FLOOR0, half: 25, turn: 10 };
  const heel = ['tr', fx(0, 'heel', 25)];
  const base = { tr: -88, bend: [4, 6], hip: 0, kn: 0, hab: 2, an: 58, hands, pole: [-0.8, 0.1, 0.62] };
  return [
    {
      label: 'Trên',
      pose: { ...base, elev: 6, lean: 0, el: 0, neck: 16 },
      rules: [heel],
      marks: [
        { k: 'line', pts: ['W', 'S', 'H', 'A'], text: 'tay – vai – hông\ngần như một đường', color: 'ok', at: [-104, -10] },
        { k: 'note', p: 'S', text: 'đẩy vai sát tai', at: [-86, 16], main: true },
      ],
    },
    {
      label: 'Dưới',
      pose: { ...base, elev: 0, lean: 12, el: neg ? 118 : 92, neck: 4 },
      rules: [heel],
      marks: [
        { k: 'ang', v: 'E', a: 'S', b: 'W', r: 20, text: neg ? 'đầu chạm nhẹ gối' : 'khuỷu {v5}°', main: true, at: [-78, 14], s: neg ? { text: 'đầu chạm\nnhẹ gối' } : {} },
        neg ? { k: 'arrow', from: 'P', d: [0, 70], shift: [-54, -30], text: 'hạ 5 giây', at: [-48, 0], main: true } : { k: 'note', p: 'Hd', text: 'đầu ra trước tay,\nthành hình tam giác', at: [-104, -54] },
      ],
    },
  ];
}

/**
 * Khung và vùng cắt dùng làm hình nhỏ trong danh sách: chọn khung nói lên động tác rõ nhất, người đứng hoặc
 * trồng chuối thì cắt gần phần tay – vai. Bài không có ở đây dùng khung "đúng" đầu tiên, thấy trọn người.
 */
const UPSIDE = [-60, 60, -4, 104];
const STAND = [-56, 64, 78, 178];
export const THUMB = {
  lean: { f: 1 },
  frog_lift: { f: 2 },
  straddle_lean: { f: 1 },
  pppu: { f: 1 },
  pppu_para: { f: 1 },
  scap_push: { f: 1 },
  pike: { f: 1 },
  hspu: { f: 1, box: UPSIDE },
  hspu_neg: { f: 1, box: UPSIDE },
  wrist_rock: { f: 1 },
  wrist_palm: { f: 1 },
  scap_dep: { f: 1 },
  hollow: { f: 2 },
  catcow: { f: 1 },
  row: { f: 1 },
  compress: { f: 1 },
  lsit: { f: 2 },
  curl: { f: 1, box: STAND },
  hammer: { f: 1, box: STAND },
  wcurl: { f: 1 },
  rwcurl: { f: 1 },
  inv_row: { f: 1 },
  hs_open: { f: 0, box: UPSIDE },
  hs_shrug: { f: 1, box: UPSIDE },
  hop2: { f: 1, box: UPSIDE },
  hop: { f: 1, box: UPSIDE },
  footwork: { f: 1 },
};
