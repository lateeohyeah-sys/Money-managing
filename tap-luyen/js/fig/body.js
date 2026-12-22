// Bộ xương người 3D cho hình minh hoạ: dựng khớp từ các góc, tính trọng tâm, giải góc để dáng tự cân bằng.
// Nhờ vậy số độ ghi trên hình là góc THẬT của dáng, và các thế giữ (planche, trồng chuối…) có trọng tâm nằm trên bàn tay.
//
// Người mẫu cao 170 cm. Tỉ lệ đoạn cơ thể theo Drillis & Contini (Winter), khối lượng và trọng tâm từng đoạn theo
// de Leva 1996 (nam). Người khác dài ngắn khác nhau nên góc thật lệch vài độ: hình là đích, video ngang là thước đo.

import { V, add, sub, mul, dot, cross, len, norm, along, comb, mid, rot, angle, pitchOf, perp, sin, cos, RAD } from './vec.js';

export const DIM = {
  upper: 31.6, // vai → khuỷu
  fore: 24.8, // khuỷu → cổ tay
  palm: 9.4,
  finger: 8.6,
  thigh: 41.7,
  shank: 41.8,
  ankle: 6.6, // khớp cổ chân cách sàn
  trunk: 49, // đường hông → đường vai
  shHalf: 17.6, // nửa khoảng cách hai khớp vai
  hipHalf: 8.7,
  seat: 10.5, // khớp hông cách mặt ghế khi ngồi
};

/** Phần trăm khối lượng cơ thể của từng đoạn (nam, de Leva 1996). */
export const MASS = {
  head: 6.94,
  trunkUp: 15.96,
  trunkMid: 16.33,
  trunkLow: 11.17,
  upper: 2.71,
  fore: 1.62,
  hand: 0.61,
  thigh: 14.16,
  shank: 4.33,
  foot: 1.37,
};

const pair = (v, d = 0) => (Array.isArray(v) ? v : [v ?? d, v ?? d]);

// ---------- Cột sống ----------

const S0 = -12;
const S1 = 60;

/**
 * Đường cong cột sống trong mặt phẳng dọc: bend = [phần lưng dưới, phần lưng trên], độ, dương là gù về phía bụng.
 * Trả về hàm at(s) cho điểm cách đường hông s cm; dây cung hông → vai luôn đúng hướng u.
 */
function spine(u, f, bend) {
  const [lo, hi] = Array.isArray(bend) ? bend : [bend / 2, bend / 2];
  const half = DIM.trunk / 2;
  const alpha = (s) => {
    const t = Math.min(Math.max(s, 0), DIM.trunk);
    return t <= half ? (lo * t) / half : lo + (hi * (t - half)) / half;
  };
  // tích phân số với bước 1 cm
  const pts = new Map([[0, [0, 0]]]);
  let a = 0;
  let b = 0;
  for (let s = 0; s < S1; s++) {
    const al = alpha(s + 0.5);
    a += cos(al);
    b += sin(al);
    pts.set(s + 1, [a, b]);
  }
  for (let s = 0; s > S0; s--) pts.set(s - 1, [s - 1, 0]);
  const [ca, cb] = pts.get(DIM.trunk);
  const off = Math.atan2(cb, ca) / RAD; // xoay để dây cung nằm đúng trên u
  const dir = (al) => comb([u, cos(al - off)], [f, sin(al - off)]);
  const ven = (al) => comb([f, cos(al - off)], [u, -sin(al - off)]);
  const c = cos(-off);
  const d = sin(-off);
  const pos = (s) => {
    const i = Math.min(S1 - 1, Math.max(S0, Math.floor(s)));
    const p = pts.get(i);
    const q = pts.get(i + 1);
    const t = s - i;
    const x = p[0] + (q[0] - p[0]) * t;
    const y = p[1] + (q[1] - p[1]) * t;
    return comb([u, x * c - y * d], [f, x * d + y * c]);
  };
  return (s) => ({ p: pos(s), u: dir(alpha(s)), f: ven(alpha(s)) });
}

// ---------- Chi ----------

/** Giải tam giác hai xương: S, W cố định, khuỷu chỉ về phía pole. */
function twoBone(S, W, a, b, pole) {
  const d = sub(W, S);
  const L = Math.min(len(d), a + b - 1e-6);
  const k = norm(d);
  const c = Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L)));
  const out = perp(pole, k);
  return along(along(S, k, a * c), out, a * Math.sqrt(Math.max(0, 1 - c * c)));
}

/** Khoảng cách vai → cổ tay khi khuỷu gập `el` độ. */
export const armReach = (el) => Math.sqrt(DIM.upper ** 2 + DIM.fore ** 2 + 2 * DIM.upper * DIM.fore * cos(el));

/**
 * Dựng khớp từ tham số dáng. Tay có hai kiểu:
 *  - hands: tay chống cố định (sàn / para / tường / ghế); thân treo vào vai theo góc lean và el
 *  - không có hands: góc khớp vai, khuỷu (FK), rồi đặt người bằng `at`
 */
export function build(p) {
  // Hệ trục thân
  let u = V(cos(p.tr ?? 90), sin(p.tr ?? 90), 0);
  let f = V(sin(p.tr ?? 90), -cos(p.tr ?? 90), 0);
  let r = V(0, 0, 1);
  if (p.roll) {
    f = rot(f, u, p.roll);
    r = rot(r, u, p.roll);
  }
  for (const [ang, axis] of [[p.bank, V(1, 0, 0)], [p.yaw, V(0, 1, 0)]]) {
    if (!ang) continue;
    u = rot(u, axis, ang);
    f = rot(f, axis, ang);
    r = rot(r, axis, ang);
  }
  const at = spine(u, f, p.bend ?? 0);
  const ch = at(46);
  const pv = at(0);
  const J = { frame: { u, f, r }, spine: at, chest: ch, pelvis: { u: pv.u, f: pv.f }, dim: DIM, p };
  J.P = pv.p;
  J.SM = at(DIM.trunk).p;
  J.C = at(52).p;

  // Đai vai
  const prot = pair(p.prot);
  const elev = pair(p.elev);
  J.S = [0, 1].map((i) => {
    const sgn = i ? -1 : 1;
    const half = DIM.shHalf - Math.abs(elev[i]) * 0.22 - Math.max(0, prot[i]) * 0.12;
    return comb([J.SM, 1], [ch.f, prot[i]], [ch.u, elev[i]], [r, sgn * half]);
  });
  J.H = [0, 1].map((i) => comb([J.P, 1], [r, (i ? -1 : 1) * DIM.hipHalf]));

  // Đầu
  const nk = p.neck ?? 0;
  const hu = comb([ch.u, cos(nk)], [ch.f, -sin(nk)]);
  const hf = comb([ch.f, cos(nk)], [ch.u, sin(nk)]);
  const nu = comb([ch.u, cos(nk * 0.45)], [ch.f, -sin(nk * 0.45)]);
  J.Hd = comb([J.C, 1], [nu, 8.5], [hu, 8.2], [hf, 1.6]);
  const twist = p.look ?? 0;
  J.head = { u: hu, f: rot(hf, hu, twist), r: rot(r, hu, twist) };

  // Chân
  const hip = pair(p.hip);
  const hab = pair(p.hab);
  const hrot = pair(p.hrot);
  const kn = pair(p.kn);
  const an = pair(p.an, 0);
  J.K = [];
  J.A = [];
  J.foot = [];
  J.legFwd = [];
  for (let i = 0; i < 2; i++) {
    const side = mul(r, i ? -1 : 1);
    const sag = comb([pv.u, -cos(hip[i])], [pv.f, sin(hip[i])]);
    const d = comb([sag, cos(hab[i])], [side, sin(hab[i])]);
    // hướng "trước đùi" khi không xoay hông
    let fw = perp(comb([pv.f, cos(hip[i])], [pv.u, sin(hip[i])]), d);
    fw = rot(fw, d, hrot[i] * (i ? 1 : -1));
    const s = comb([d, cos(kn[i])], [fw, -sin(kn[i])]);
    const g = comb([fw, cos(kn[i])], [d, sin(kn[i])]); // trước ống chân
    const K = along(J.H[i], d, DIM.thigh);
    const A = along(K, s, DIM.shank);
    J.K.push(K);
    J.A.push(A);
    J.legFwd.push({ thigh: fw, shank: g });
    if (pair(p.flat)[i]) {
      // bàn chân đặt phẳng trên sàn, mũi chân theo hướng người đang quay (xoè thêm `toeOut` độ)
      const h = norm(V(f[0] || g[0], 0, f[2]));
      J.foot.push({ d: rot(h, V(0, 1, 0), (p.toeOut || 0) * (i ? 1 : -1)), q: V(0, -1, 0), toe: 0 });
    } else J.foot.push({ d: comb([g, cos(an[i])], [s, sin(an[i])]), q: comb([s, cos(an[i])], [g, -sin(an[i])]), toe: pair(p.toe)[i] });
  }

  // Tay
  J.E = [null, null];
  J.W = [null, null];
  J.hand = [null, null];
  J.armFlex = [null, null];
  const hands = p.hands || null;
  const used = hands ? (hands.only === 'R' ? [0] : hands.only === 'L' ? [1] : [0, 1]) : [];
  const el = pair(p.el);

  if (hands) {
    const spots = used.map((i) => handSpot(hands, i));
    const Wm = spots.reduce((s, h) => add(s, mul(h.w, 1 / spots.length)), V());
    const Sm = used.reduce((s, i) => add(s, mul(J.S[i], 1 / used.length)), V());
    // khoảng cách vai – cổ tay theo phương trước–sau, đã trừ phần lệch sang ngang
    const rho = used.reduce((s, i, n) => {
      const off = sub(sub(J.S[i], Sm), sub(spots[n].w, Wm));
      const D = armReach(el[i]);
      return s + Math.sqrt(Math.max(1, D * D - dot(off, off))) / used.length;
    }, 0);
    const lat = p.leanZ ?? 0;
    const goal = add(Wm, mul(V(sin(p.lean ?? 0) * cos(lat), cos(p.lean ?? 0) * cos(lat), sin(lat)), rho));
    shift(J, sub(goal, Sm));
    used.forEach((i, n) => {
      const h = spots[n];
      const pole = p.pole ? V(p.pole[0], p.pole[1], p.pole[2] * (i ? -1 : 1)) : V(-1, 0, i ? -0.35 : 0.35);
      J.W[i] = h.w;
      J.E[i] = twoBone(J.S[i], h.w, DIM.upper, DIM.fore, pole);
      J.hand[i] = { d: h.d, n: h.n, t: h.t, kind: h.kind, curl: h.curl, tilt: h.tilt || 0, tip: h.tip };
      J.armFlex[i] = perp(mul(pole, -1), norm(sub(h.w, J.S[i])));
    });
    J.cop = spots.reduce((s, h) => add(s, mul(h.cop, 1 / spots.length)), V());
    J.spots = spots;
  }

  const sh = pair(p.sh);
  const ab = pair(p.ab);
  const arot = pair(p.arot);
  const pro = pair(p.pro, 90);
  const wx = pair(p.wx);
  const curl = pair(p.curl, 0.35);
  for (let i = 0; i < 2; i++) {
    if (used.includes(i)) continue;
    const side = mul(r, i ? -1 : 1);
    const sag = comb([ch.u, -cos(sh[i])], [ch.f, sin(sh[i])]);
    const d = comb([sag, cos(ab[i])], [side, sin(ab[i])]);
    const e0 = perp(comb([ch.f, cos(sh[i])], [ch.u, sin(sh[i])]), d);
    const lat = mul(cross(d, e0), i ? -1 : 1);
    const e = comb([e0, cos(arot[i])], [lat, sin(arot[i])]);
    const a = comb([d, cos(el[i])], [e, sin(el[i])]);
    const E = along(J.S[i], d, DIM.upper);
    const W = along(E, a, DIM.fore);
    const ef = comb([e, cos(el[i])], [d, -sin(el[i])]);
    const l2 = mul(cross(a, ef), i ? -1 : 1);
    const n0 = comb([ef, cos(pro[i])], [l2, -sin(pro[i])]);
    const t0 = comb([l2, cos(pro[i])], [ef, sin(pro[i])]);
    J.E[i] = E;
    J.W[i] = W;
    J.hand[i] = {
      d: comb([a, cos(wx[i])], [n0, -sin(wx[i])]),
      n: comb([n0, cos(wx[i])], [a, sin(wx[i])]),
      t: t0,
      kind: 'free',
      curl: curl[i],
    };
    J.armFlex[i] = ef;
  }

  // Đặt người khi không có tay chống cố định
  if (!hands) {
    const place = p.at || {};
    if (place.hip) shift(J, sub(V(place.hip[0], place.hip[1], place.hip[2] || 0), J.P));
    else if (place.feet) {
      const Am = mid(J.A[0], J.A[1]);
      const ref = place.foot === 'R' ? J.A[0] : place.foot === 'L' ? J.A[1] : Am;
      shift(J, sub(V(place.feet[0], (place.feet[1] || 0) + DIM.ankle, ref[2]), ref));
    } else {
      const low = lowest(J);
      shift(J, V((place.x || 0) - J.P[0], (place.y || 0) - low, 0));
    }
  }
  J.com = centerOfMass(J, p.load);
  return J;
}

function shift(J, d) {
  J.shiftBy = J.shiftBy ? add(J.shiftBy, d) : d;
  for (const k of ['P', 'SM', 'C', 'Hd']) J[k] = add(J[k], d);
  for (const k of ['S', 'H', 'K', 'A', 'E', 'W']) if (J[k]) J[k] = J[k].map((v) => (v ? add(v, d) : v));
}

/** Điểm trên cột sống trong toạ độ thật (sau khi đã đặt người). */
export function spineAt(J, s) {
  const q = J.spine(s);
  return { p: J.shiftBy ? add(q.p, J.shiftBy) : q.p, u: q.u, f: q.f };
}

/** Điểm gót và mũi chân (tâm, cm) */
export function footPoints(J, i) {
  const { d, q, toe } = J.foot[i];
  const A = J.A[i];
  const ball = comb([A, 1], [d, 11.6], [q, 4.6]);
  return {
    heel: comb([A, 1], [d, -4.6], [q, 3.4]),
    ball,
    toe: comb([ball, 1], [d, 6.4 * cos(toe || 0)], [q, 0.7 - 6.4 * sin(toe || 0)]),
  };
}

function lowest(J) {
  let y = Infinity;
  const put = (v, rad) => {
    if (v) y = Math.min(y, v[1] - rad);
  };
  for (let i = 0; i < 2; i++) {
    put(J.S[i], 6);
    put(J.E[i], 4);
    put(J.W[i], 2.8);
    put(J.H[i], 9.5);
    put(J.K[i], 5.5);
    const ft = footPoints(J, i);
    put(ft.heel, 3);
    put(ft.ball, 1.9);
    put(ft.toe, 1.3);
  }
  for (const s of [4, 14, 24, 34, 44]) {
    const q = spineAt(J, s);
    put(q.p, 9.5 * Math.abs(q.f[1]) + 14 * Math.abs(J.frame.r[1]));
  }
  put(J.Hd, 9.5);
  return y;
}

// ---------- Tay chống ----------

/**
 * Chỗ đặt tay. kind: 'floor' (lòng tay úp sàn, xoay ngoài `turn` độ), 'para' (nắm thanh dọc theo người),
 * 'bar' (treo dưới thanh ngang cao y). 'floor' với y > 0 dùng cho lòng tay úp lên mặt ghế, bục.
 * dir = 1: ngón tay chỉ về +X; -1: chỉ về -X. half: nửa khoảng cách hai tay.
 */
export function handSpot(h, i) {
  const sgn = i ? -1 : 1;
  const x = pair(h.x)[i];
  const y = h.y || 0;
  const z = h.z !== undefined ? pair(h.z)[i] : sgn * (h.half ?? 18);
  const dir = h.dir ?? 1;
  if (h.kind === 'para') {
    const yb = y || 14;
    // nắm thanh: lòng tay úp lên thanh, đốt ngón vòng ra ngoài, ngón cái phía trước
    const d = norm(V(0, -0.42, sgn * 0.9));
    const n = norm(V(0, -0.9, -sgn * 0.42));
    return { w: V(x - 0.8 * dir, yb + 6.4, z - sgn * 1.6), d, n, t: V(dir, 0, 0), cop: V(x + 1.2 * dir, yb, z), kind: 'para', curl: 1, bar: V(x, yb, z) };
  }
  if (h.kind === 'bar') {
    // treo dưới thanh ngang (thanh nằm theo Z): nắm sấp, cổ tay ở dưới thanh
    return { w: V(x, y - 7.2, z), d: V(0, 1, 0), n: V(-dir, 0, 0), t: V(0, 0, -sgn), cop: V(x, y, z), kind: 'bar', curl: 1 };
  }
  const turn = pair(h.turn)[i];
  const tilt = h.tilt || 0; // gót bàn tay nhấc khỏi sàn (độ)
  const g = V(cos(turn) * dir, 0, sgn * sin(turn));
  const d = comb([g, cos(tilt)], [V(0, -1, 0), sin(tilt)]);
  const n = comb([V(0, -1, 0), cos(tilt)], [g, -sin(tilt)]);
  const t = mul(cross(n, d), sgn);
  // đốt ngón nằm yên tại chỗ khi gót tay nhấc lên
  const back = DIM.palm * (1 - cos(tilt)) + 2.7 * sin(tilt);
  const w = V(x + g[0] * back, y + (h.lift || 0) + 1.5 + 2.7 * cos(tilt) + DIM.palm * sin(tilt), z + g[2] * back);
  return { w, d, n, t, cop: V(x + 7.2 * cos(turn) * dir, y, z + 7.2 * sgn * sin(turn)), tip: V(x + 16.5 * g[0], y + 1, z + 16.5 * g[2]), kind: 'floor', curl: h.curl || 0, tilt };
}

// ---------- Trọng tâm ----------

export function centerOfMass(J, load) {
  let m = 0;
  let c = V();
  const put = (pt, w) => {
    c = along(c, pt, w);
    m += w;
  };
  put(along(J.Hd, J.head.u, -1), MASS.head);
  put(along(spineAt(J, 45.5).p, J.chest.f, 0.5), MASS.trunkUp);
  put(along(spineAt(J, 25.8).p, spineAt(J, 25.8).f, 0.6), MASS.trunkMid);
  put(spineAt(J, 5.5).p, MASS.trunkLow);
  for (let i = 0; i < 2; i++) {
    put(mid(J.S[i], J.E[i], 0.5772), MASS.upper);
    put(mid(J.E[i], J.W[i], 0.4574), MASS.fore);
    put(along(J.W[i], J.hand[i].d, 6.6), MASS.hand);
    put(mid(J.H[i], J.K[i], 0.4095), MASS.thigh);
    put(mid(J.K[i], J.A[i], 0.4459), MASS.shank);
    const ft = footPoints(J, i);
    put(mid(ft.heel, ft.toe, 0.44), MASS.foot);
  }
  if (load) for (const l of load) put(typeof l.at === 'function' ? l.at(J) : l.at, l.kg);
  return mul(c, 1 / m);
}

// ---------- Số đo trên dáng ----------

export const ME = {
  /** Tay (cổ tay → vai) nghiêng bao nhiêu độ so với phương thẳng đứng, dương là nghiêng về +X. */
  lean: (J, i = 0) => {
    const d = sub(J.S[i], J.W[i]);
    return Math.atan2(d[0], d[1]) / RAD;
  },
  /** Vai vượt cổ tay bao nhiêu cm theo phương ngang. */
  ahead: (J, i = 0) => J.S[i][0] - J.W[i][0],
  elbow: (J, i = 0) => 180 - angle(sub(J.E[i], J.S[i]), sub(J.W[i], J.E[i])),
  /** Góc đùi – thân (180 = thẳng người). */
  hip: (J, i = 0) => angle(sub(J.K[i], J.H[i]), sub(J.S[i], J.H[i])),
  knee: (J, i = 0) => 180 - angle(sub(J.K[i], J.H[i]), sub(J.A[i], J.K[i])),
  /** Góc mở vai: cánh tay so với thân (180 = tay thẳng hàng với thân). */
  shoulder: (J, i = 0) => angle(sub(J.E[i], J.S[i]), sub(J.H[i], J.S[i])),
  /** Đường hông → vai dốc bao nhiêu độ so với mặt sàn. Dương: vai cao hơn hông. */
  level: (J, i = 0) => pitchOf(J.H[i], J.S[i]),
  /** Trọng tâm lệch khỏi chỗ chống (cm, theo phương trước–sau). 0 là cân bằng. */
  balance: (J) => J.com[0] - J.cop[0],
  thighPitch: (J, i = 0) => pitchOf(J.H[i], J.K[i]),
  /** Góc mở vai đo trong mặt phẳng nhìn ngang, như khi đo trên video quay ngang. */
  open: (J, i = 0) => {
    const a = sub(J.W[i], J.S[i]);
    const b = sub(J.H[i], J.S[i]);
    return angle(V(a[0], a[1], 0), V(b[0], b[1], 0));
  },
  /** Hai chân dang bao nhiêu độ. */
  legs: (J) => angle(sub(J.K[0], J.P), sub(J.K[1], J.P)),
  /** Chân cao bao nhiêu độ so với mặt sàn. */
  leg: (J, i = 0) => pitchOf(J.H[i], J.A[i]),
  /** Cẳng tay so với mặt sàn phía trước ngón tay (90 = thẳng đứng). */
  wrist: (J, i = 0) => angle(sub(J.S[i], J.W[i]), V(1, 0, 0)),
  /** Gót bàn tay nhấc khỏi sàn bao nhiêu độ. */
  palm: (J, i = 0) => J.hand[i].tilt || 0,
  /** Góc giữa cẳng tay và bàn tay (180 = thẳng). */
  whand: (J, i = 0) => angle(sub(J.E[i], J.W[i]), J.hand[i].d),
};

// ---------- Giải ràng buộc ----------

const getP = (p, path) => (path.length === 1 ? p[path[0]] : typeof path[1] === 'string' ? p[path[0]]?.[path[1]] : pair(p[path[0]])[path[1]]);
function setP(p, path, v) {
  const q = { ...p };
  if (path.length === 1) q[path[0]] = v;
  else if (typeof path[1] === 'string') q[path[0]] = { ...(p[path[0]] || {}), [path[1]]: v };
  else {
    const a = [...pair(p[path[0]])];
    a[path[1]] = v;
    q[path[0]] = a;
  }
  return q;
}

/**
 * Chỉnh vài góc để thoả điều kiện (Newton, đạo hàm số). rules: [[tên góc, J => sai số]…].
 * Tên góc: 'lean', 'tr', hoặc 'hip.0' (bên phải) / 'hip.1' (bên trái).
 */
export function solve(p, rules) {
  if (!rules?.length) return p;
  const keys = rules.map(([k]) => k.split('.').map((s, i) => (i && /^\d$/.test(s) ? Number(s) : s)));
  const errs = (q) => {
    const J = build(q);
    return rules.map(([, fn]) => fn(J));
  };
  let q = p;
  let e = errs(q);
  for (let it = 0; it < 40; it++) {
    if (Math.max(...e.map(Math.abs)) < 0.01) break;
    const n = keys.length;
    const A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
    keys.forEach((k, c) => {
      const h = 0.05;
      const e2 = errs(setP(q, k, (getP(q, k) ?? 0) + h));
      for (let i = 0; i < n; i++) A[i][c] = (e2[i] - e[i]) / h;
    });
    for (let i = 0; i < n; i++) A[i][n] = -e[i];
    const step = gauss(A);
    if (!step) break;
    const big = Math.max(1, ...step.map((s) => Math.abs(s) / 14));
    keys.forEach((k, c) => {
      q = setP(q, k, (getP(q, k) ?? 0) + step[c] / big);
    });
    e = errs(q);
  }
  return q;
}

function gauss(A) {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    let m = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k;
    if (Math.abs(A[m][i]) < 1e-7) return null;
    [A[i], A[m]] = [A[m], A[i]];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = A[k][i] / A[i][i];
      for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j];
    }
  }
  return A.map((row, i) => row[n] / row[i]);
}

/** Nội suy hai bộ tham số dáng (số, mảng số, đối tượng lồng nhau). */
export function lerpPose(a, b, t) {
  if (a === b || b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) || Array.isArray(b)) {
    const n = Math.max(Array.isArray(a) ? a.length : 2, Array.isArray(b) ? b.length : 2);
    const x = Array.isArray(a) ? a : new Array(n).fill(a ?? 0);
    const y = Array.isArray(b) ? b : new Array(n).fill(b ?? 0);
    if (x.some((v) => typeof v !== 'number') || y.some((v) => typeof v !== 'number')) return t < 0.5 ? a : b;
    return x.map((v, i) => v + ((y[i] ?? v) - v) * t);
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      out[k] = a[k] === undefined && typeof b[k] === 'number' ? b[k] * t : lerpPose(a[k], b[k], t);
    }
    return out;
  }
  return t < 0.5 ? a : b;
}

