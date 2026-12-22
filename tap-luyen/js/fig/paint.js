// Vẽ người 3D thành SVG phẳng: chiếu các khối cầu nối nhau lên mặt phẳng nhìn, lấy đường bao, tô chuyển sắc
// cho có khối. Không thư viện, chạy được cả trong Node để kiểm thử.

import { V, add, mul, dot, norm, along, comb, mid, rot, cross, sin, cos } from './vec.js';
import { spineAt, footPoints, DIM } from './body.js';

// ---------- Máy ảnh ----------

/** yaw: quay quanh trục đứng (0 = nhìn ngang từ bên phải, 90 = nhìn từ trước mặt +X), pitch: nhìn từ trên xuống. */
export function camera({ yaw = 0, pitch = 0 } = {}) {
  const right = V(cos(yaw), 0, -sin(yaw));
  const back = V(sin(yaw), 0, cos(yaw)); // hướng về phía người xem khi pitch = 0
  const to = comb([back, cos(pitch)], [V(0, 1, 0), sin(pitch)]);
  const up = comb([V(0, 1, 0), cos(pitch)], [back, -sin(pitch)]);
  return { right, up, to, yaw, pitch, x: (p) => dot(p, right), y: (p) => dot(p, up), z: (p) => dot(p, to) };
}

// ---------- Đường bao ----------

const RING = Array.from({ length: 18 }, (_, i) => [Math.cos((i * Math.PI) / 9), Math.sin((i * Math.PI) / 9)]);

export function hull(pts) {
  const a = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (a.length < 3) return a;
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return half(a).concat(half(a.reverse()));
}

const f1 = (n) => {
  const s = n.toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
};
export const pathOf = (pts) => (pts.length ? `M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z` : '');

/** Đường bao của hai hình tròn (ống thuôn) bằng hai cung tròn và hai tiếp tuyến; cùng chiều quay với hull(). */
export function capsule(a, ra, b, rb) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  if (d <= Math.abs(ra - rb) + 0.05) {
    const [c, r] = ra >= rb ? [a, ra] : [b, rb];
    return `M${f1(c[0] - r)} ${f1(c[1])}A${f1(r)} ${f1(r)} 0 1 1 ${f1(c[0] + r)} ${f1(c[1])}A${f1(r)} ${f1(r)} 0 1 1 ${f1(c[0] - r)} ${f1(c[1])}Z`;
  }
  const t = Math.atan2(dy, dx);
  const p = Math.acos((ra - rb) / d);
  const on = (c, r, g) => `${f1(c[0] + r * Math.cos(g))} ${f1(c[1] + r * Math.sin(g))}`;
  const arc = (r, big, to) => `A${f1(r)} ${f1(r)} 0 ${big ? 1 : 0} 1 ${to}`;
  return `M${on(a, ra, t - p)}L${on(b, rb, t - p)}${arc(rb, p > Math.PI / 2, on(b, rb, t + p))}L${on(a, ra, t + p)}${arc(ra, p < Math.PI / 2, on(a, ra, t - p))}Z`;
}

// ---------- Màu ----------

export const SKIN = { hi: '#f7cfae', mid: '#e8ae84', lo: '#c98659', line: '#7d4a2c' };
export const SHIRT = { hi: '#4d6fa8', mid: '#2f4d80', lo: '#1d3156', line: '#101c33' };
export const SHORT = { hi: '#4a4f5c', mid: '#2c303a', lo: '#191c23', line: '#0d0f13' };
export const HAIR = { hi: '#4b3a33', mid: '#2b211d', lo: '#171110', line: '#0f0b0a' };

const mixHex = (a, b, t) => {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
};
export const fade = (c, to, t) => ({ hi: mixHex(c.hi, to, t), mid: mixHex(c.mid, to, t), lo: mixHex(c.lo, to, t), line: mixHex(c.line, to, t * 0.8) });

// ---------- Các khối của cơ thể ----------

/** Khối cầu nối tiếp: [[tâm, bán kính]…] → các đoạn [ [c1,r1],[c2,r2] ] */
const chain = (...b) => b.slice(1).map((x, i) => [b[i], x]);

function armParts(J, i) {
  const S = J.S[i];
  const E = J.E[i];
  const W = J.W[i];
  const fl = J.armFlex[i];
  const out = mul(J.frame.r, i ? -1 : 1);
  const up = (t, r, o = 0, l = 0) => [comb([mid(S, E, t), 1], [fl, o], [out, l]), r];
  const fo = (t, r, o = 0) => [along(mid(E, W, t), fl, o), r];
  return [
    { col: 'skin', axis: [S, E], segs: [...chain(up(0.03, 5.5, 0, -0.2), up(0.17, 6, 0, 0.5), up(0.36, 5, 0.2)), ...chain(up(0.36, 5, 0.2), up(0.56, 4.8, 0.5), up(0.82, 4.1, 0.2), up(1, 3.8)), ...chain(up(0.4, 4.6, -0.8), up(0.62, 4.3, -0.9), up(0.95, 3.6))] },
    { col: 'skin', axis: [E, W], segs: chain(fo(0, 3.8), fo(0.2, 4.4, 0.2), fo(0.45, 3.9, 0.1), fo(0.78, 2.9), fo(1, 2.6)) },
  ];
}

const FING = [
  { x: 2.9, l: 8.0, r: 0.98 },
  { x: 1.0, l: 9.0, r: 1.0 },
  { x: -0.95, l: 8.4, r: 0.96 },
  { x: -2.75, l: 6.7, r: 0.86 },
];

/** Bàn tay: lòng tay + 4 ngón + ngón cái. curl 0 = duỗi, 1 = nắm. */
function handParts(J, i) {
  const h = J.hand[i];
  const W = J.W[i];
  const { d, n, t } = h;
  const at = (a, b, c) => comb([W, 1], [d, a], [t, b], [n, c]);
  const segs = [];
  const flat = h.kind === 'floor';
  // Lòng bàn tay
  segs.push([[at(0.6, 0.6, 0), 2.7], [at(2.8, -1, 0.5), 2.5]]);
  const drop = flat ? 2.7 : 0.2; // cổ tay cao hơn mặt sàn 4,2 cm, đốt ngón thì sát sàn
  const mcp = FING.map((g) => at(DIM.palm - (g.x < -2 ? 1 : g.x > 2 ? 0.3 : 0), g.x, drop));
  segs.push([[at(1.2, 1.6, flat ? 1 : 0), 2.4], [mcp[0], 1.35]], [[at(1.6, -1.4, flat ? 1.1 : 0), 2.4], [mcp[3], 1.25]], [[mcp[0], 1.35], [mcp[1], 1.4]], [[mcp[1], 1.4], [mcp[2], 1.35]], [[mcp[2], 1.35], [mcp[3], 1.25]]);
  const palm = { col: 'skin', axis: [W, mid(mcp[1], mcp[2])], hull: [at(0.6, 0.6, 0), at(1.2, 1.6, flat ? 1 : 0), at(1.6, -1.4, flat ? 1.1 : 0), ...mcp].map((p, k) => [p, [2.7, 2.4, 2.4, 1.35, 1.4, 1.35, 1.25][k]]) };
  const fingers = FING.map((g, k) => {
    const seg = [];
    let p = mcp[k];
    let a = flat ? -(h.tilt || 0) : 0; // lòng tay nhấc gót thì ngón vẫn nằm sát sàn
    let dir = d;
    const parts = [0.45, 0.31, 0.24];
    const bend = h.curl * [72, 88, 62][0];
    parts.forEach((w, m) => {
      a += m === 0 ? bend : h.curl * [0, 92, 60][m];
      dir = comb([d, cos(a)], [n, sin(a)]);
      const q = along(p, dir, g.l * w);
      const r0 = g.r * (1 - m * 0.1);
      seg.push([[p, m === 0 ? g.r * 1.12 : r0], [q, r0 * 0.92]]);
      p = q;
    });
    return { col: 'skin', axis: [mcp[k], p], segs: seg, thin: true };
  });
  // Ngón cái
  const th0 = at(1.6, 2.6, flat ? 1.6 : 0.6);
  const th1 = flat ? at(5.0, 5.2, 2.9) : at(4.6, 4.2, 1.6 + h.curl * 1.4);
  const th2 = flat ? at(8.0, 6.4, 3.2) : comb([th1, 1], [d, 2.6 - h.curl * 1.4], [t, 0.6 - h.curl * 2.2], [n, 0.6 + h.curl * 2.2]);
  const thumb = { col: 'skin', axis: [th0, th2], segs: chain([th0, 1.9], [th1, 1.15], [th2, 0.95]), thin: true };
  return { palm, fingers, thumb };
}

function legParts(J, i) {
  const H = J.H[i];
  const K = J.K[i];
  const A = J.A[i];
  const fw = J.legFwd[i].thigh;
  const sf = J.legFwd[i].shank;
  const out = mul(J.frame.r, i ? -1 : 1);
  const th = (t, r, o = 0, l = 0) => [comb([mid(H, K, t), 1], [fw, o], [out, l]), r];
  const sh = (t, r, o = 0) => [along(mid(K, A, t), sf, o), r];
  const ft = footPoints(J, i);
  return {
    thigh: { col: 'skin', axis: [H, K], segs: chain(th(0.4, 7.6, 0.3), th(0.62, 7, 0.5), th(0.84, 5.9, 0.3), th(1, 5.4, 0.3)) },
    shorts: { col: 'short', axis: [H, K], segs: chain(th(-0.02, 9, -0.6, 0), th(0.14, 9.2, 0, 0.2), th(0.34, 8.6, 0.4), th(0.5, 8.2, 0.4)) },
    shank: { col: 'skin', axis: [K, A], segs: [...chain(sh(0, 5.3, 0.2), sh(0.12, 5, -0.4), sh(0.3, 5.3, -1.3), sh(0.55, 4.3, -0.7), sh(0.82, 3.2), sh(1, 3.1)), ...chain(sh(0, 5.3, 0.2), sh(0.4, 3.6, 0.6), sh(1, 3))] },
    foot: { col: 'skin', axis: [ft.heel, ft.toe], segs: [...chain([A, 3.2], [ft.heel, 3]), ...chain([along(A, J.foot[i].d, 1), 3.1], [ft.ball, 1.9], [ft.toe, 1.25]), [[ft.heel, 3], [ft.ball, 1.9]]] },
  };
}

/** Mặt cắt thân: [s dọc cột sống, nửa ngang, nửa trước–sau, lệch về trước] */
const TORSO = [
  [-1, 15.6, 10.4, -0.6],
  [5, 15.8, 10.2, -0.4],
  [12, 14.6, 9.2, 0.2],
  [19, 13.6, 8.7, 0.5],
  [27, 14.4, 9.7, 0.4],
  [35, 15.8, 10.8, 0.5],
  [42, 16.6, 10.6, 0.3],
  [47, 14.6, 8.8, -0.2],
  [50.5, 10.4, 6.8, -0.5],
];
const HIPS = [
  [0, 15.4, 9.8, -0.4],
  [3, 15.9, 10.2, -0.5],
  [7, 15.7, 10, -0.3],
];

function ringPts(J, [s, a, b, o], grow = 0) {
  const q = spineAt(J, s);
  const c = along(q.p, q.f, o);
  // vai đưa ra trước / lên cao thì phần ngực trên đi theo một phần
  const pull = Math.max(0, (s - 34) / 16);
  const girdle = pull > 0 ? comb([mid(J.S[0], J.S[1]), pull * 0.55], [spineAt(J, 49).p, -pull * 0.55]) : V();
  const base = add(c, girdle);
  return RING.map(([x, y]) => comb([base, 1], [J.frame.r, x * (a + grow)], [q.f, y * (b + grow)]));
}

/** Tâm khối mông mỗi bên */
const glute = (J, i) => comb([J.H[i], 1], [J.pelvis.u, -0.6], [J.pelvis.f, -1.6], [J.frame.r, i ? 1.6 : -1.6]);

/** Tất cả các khối, theo nhóm để vẽ viền liền nhau. */
export function bodyGroups(J) {
  const groups = [];
  const sides = [0, 1];
  const names = ['R', 'L'];
  const zOf = (...pts) => pts.reduce((s, p) => add(s, mul(p, 1 / pts.length)), V());
  const h = J.head;
  const Hd = J.Hd;
  const hp = (a, b, c = 0) => comb([Hd, 1], [h.f, a], [h.u, b], [h.r, c]);

  groups.push({
    id: 'torso',
    at: zOf(J.P, J.SM),
    parts: [
      { col: 'skin', axis: [J.C, Hd], segs: chain([spineAt(J, 47).p, 6.4], [spineAt(J, 53).p, 5.5], [hp(-1.6, -6.5), 5.2]) },
      { col: 'skin', axis: [J.S[0], J.S[1]], segs: sides.map((i) => [[spineAt(J, 54).p, 4.6], [along(J.S[i], J.frame.r, i ? 1.5 : -1.5), 4.4]]) },
      { col: 'short', axis: [spineAt(J, 6).p, spineAt(J, -8).p], rings: HIPS.map((x) => ringPts(J, x)), segs: [[[glute(J, 0), 9.4], [glute(J, 1), 9.4]], [[glute(J, 0), 9.4], [spineAt(J, 5).p, 9.6]], [[glute(J, 1), 9.4], [spineAt(J, 5).p, 9.6]]] },
      { col: 'shirt', axis: [spineAt(J, 0).p, spineAt(J, 50).p], rings: TORSO.map((x) => ringPts(J, x)) },
      ...sides.map((i) => ({
        col: 'shirt',
        axis: [spineAt(J, 0).p, spineAt(J, 50).p],
        segs: [[[along(J.S[i], J.frame.r, i ? 4.2 : -4.2), 6.2], [comb([spineAt(J, 38).p, 1], [J.frame.r, i ? -8 : 8]), 9]], [[along(J.S[i], J.frame.r, i ? 4.2 : -4.2), 5.6], [spineAt(J, 49).p, 6.2]]],
      })),
    ],
  });
  groups.push({
    id: 'head',
    at: Hd,
    parts: [
      { col: 'skin', axis: [hp(0, -11), hp(0, 11)], hull: [[hp(0.6, 2), 8.7], [hp(3.2, -1.2), 6.2], [hp(4.1, -7.2), 3.6], [hp(0.6, -6.6), 4.6]] },
      { col: 'skin', axis: [hp(0, -11), hp(0, 11)], segs: [[[hp(8.9, 0.2), 0.75], [hp(9.9, -2.1), 0.95]]] },
      { col: 'hair', hair: true, axis: [hp(-9, 0), hp(9, 4)], hull: [[hp(5.4, 6.9), 3.1], [hp(1, 5.4), 6.2], [hp(-3.4, 3), 6.4], [hp(-6.6, -2.2), 2.9]], front: [[hp(1, 5.6), 6.8], [hp(-3.4, 3), 7], [hp(0, 1, -7), 1.6], [hp(0, 1, 7), 1.6]] },
      { col: 'hair', fringe: true, axis: [hp(0, 2), hp(0, 11)], hull: [[hp(5.8, 8, -3), 2.6], [hp(5.8, 8, 3), 2.6], [hp(2, 9, -3), 3.2], [hp(2, 9, 3), 3.2], [hp(3.4, 6.2, -6), 1.9], [hp(3.4, 6.2, 6), 1.9]] },
      ...sides.map((i) => ({ col: 'skin', ear: true, side: i, axis: [hp(-1, 1), hp(0, -4)], segs: [[[hp(-0.9, -0.4, i ? -8 : 8), 1.9], [hp(-0.5, -3, i ? -8 : 8), 1.35]]] })),
      ...sides.map((i) => ({ eye: true, side: i, p: hp(7.1, 0.9, i ? -3.4 : 3.4), n: comb([h.f, 0.85], [h.r, i ? -0.6 : 0.6]) })),
    ],
  });
  for (const i of sides) {
    const L = legParts(J, i);
    groups.push({ id: `leg${names[i]}`, side: i, at: zOf(J.H[i], J.K[i], J.A[i]), parts: [L.foot, L.shank, L.thigh, L.shorts] });
    const H = handParts(J, i);
    const arm = armParts(J, i);
    const floor = J.hand[i].kind === 'floor';
    groups.push({
      id: `arm${names[i]}`,
      side: i,
      at: zOf(J.S[i], J.E[i], J.W[i]),
      parts: [H.thumb, ...(floor ? H.fingers : []), H.palm, ...arm.reverse(), ...(floor ? [] : H.fingers)],
    });
  }
  return groups;
}

// ---------- Tô thành SVG ----------

const LIGHT = [-0.42, -0.91]; // trên màn hình: sáng từ trên, hơi chếch trái

function circle2(c, r, k) {
  return RING.map(([x, y]) => [c[0] + x * r * k, c[1] + y * r * k]);
}

/**
 * Vẽ một dáng. view: { cam, k (px mỗi cm), px(p) → [x, y] }.
 * opt: { uid, tone: 'main'|'ghost', bg, far: mức chìm của tay chân phía xa, order: { nhóm: lệch chiều sâu }, hide: [nhóm] }
 * Trả về [{ z, svg, id }] để xen kẽ với dụng cụ; defs gom riêng.
 */
export function paintBody(J, view, opt = {}) {
  const { cam, k, px } = view;
  const uid = opt.uid || 'b';
  const bg = opt.haze || '#a9b4c6';
  const defs = [];
  const out = [];
  let gid = 0;
  const pal = { skin: SKIN, shirt: SHIRT, short: SHORT, hair: HAIR, ...(opt.palette || {}) };
  const lw = Math.max(0.7, Math.min(1.5, k * 0.42));
  const mids = J.P[2];
  for (const g of bodyGroups(J)) {
    if (opt.hide?.includes(g.id)) continue;
    const depth = cam.z(g.at);
    let z = depth + (opt.order?.[g.id] || 0);
    if (g.id === 'head') z += 0.5;
    // tay chân phía xa: chìm nhẹ vào nền để hình không rối
    const center = cam.z(mid(J.P, J.SM));
    const farAmt = g.side === undefined ? 0 : Math.min(1, Math.max(0, (center - depth - 3) / 10)) * (opt.far ?? 0.34);
    const lines = [];
    const fills = [];
    // nhìn từ trước mặt: tóc nằm sau mặt; nhìn ngang hoặc từ sau: tóc phủ lên
    const facing = g.id === 'head' ? dot(J.head.f, cam.to) : 0;
    const face = facing > 0.45;
    const parts = face ? [...g.parts.filter((x) => x.hair).map((x) => ({ ...x, hull: x.front })), ...g.parts.filter((x) => !x.hair && !x.fringe), ...g.parts.filter((x) => x.fringe)] : g.parts.filter((x) => !x.fringe);
    for (const part of parts) {
      if (part.eye) {
        if (dot(part.n, cam.to) > 0.25) {
          const c = px(part.p);
          fills.push(`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(Math.max(0.8, 0.85 * k))}" fill="${pal.hair.lo}"/>`);
        }
        continue;
      }
      if (part.ear && dot(mul(J.head.r, part.side ? -1 : 1), cam.to) < 0.12) continue;
      const shapes = [];
      let R = 0;
      const proj = ([c, r]) => {
        R = Math.max(R, r);
        return circle2(px(c), r, k);
      };
      if (part.segs) {
        for (const [a, b] of part.segs) {
          R = Math.max(R, a[1], b[1]);
          shapes.push(capsule(px(a[0]), a[1] * k, px(b[0]), b[1] * k));
        }
      }
      if (part.hull) shapes.push(pathOf(hull(part.hull.flatMap(proj))));
      if (part.rings) {
        const rs = part.rings.map((ring) => ring.map((p) => px(p)));
        for (let i = 1; i < rs.length; i++) shapes.push(pathOf(hull(rs[i - 1].concat(rs[i]))));
        R = 12;
      }
      const base = part.col === 'skin' && opt.skin ? opt.skin : pal[part.col];
      const c = farAmt > 0 ? fade(base, bg, farAmt) : base;
      // chuyển sắc vuông góc với trục đoạn chi
      const a2 = px(part.axis[0]);
      const b2 = px(part.axis[1]);
      const dx = b2[0] - a2[0];
      const dy = b2[1] - a2[1];
      const L = Math.hypot(dx, dy);
      let nx = LIGHT[0];
      let ny = LIGHT[1];
      if (L > 4 * k) {
        nx = -dy / L;
        ny = dx / L;
        if (nx * LIGHT[0] + ny * LIGHT[1] < 0) {
          nx = -nx;
          ny = -ny;
        }
      }
      const cx = (a2[0] + b2[0]) / 2;
      const cy = (a2[1] + b2[1]) / 2;
      const q = R * k;
      const id = `${uid}g${gid++}`;
      defs.push(
        `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(cx + nx * q)}" y1="${f1(cy + ny * q)}" x2="${f1(cx - nx * q)}" y2="${f1(cy - ny * q)}"><stop offset="0" stop-color="${c.mid}"/><stop offset=".28" stop-color="${c.hi}"/><stop offset=".6" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></linearGradient>`,
      );
      const d = shapes.join('');
      if (part.thin || part.ear) fills.push(`<path d="${d}" fill="${c.line}" stroke="${c.line}" stroke-width="${f1(lw * 1.1)}" stroke-linejoin="round"/>`);
      else lines.push(`<path d="${d}" fill="${c.line}" stroke="${c.line}" stroke-width="${f1(lw * 2)}" stroke-linejoin="round"/>`);
      if (part.thin) lines.push(`<path d="${d}" fill="${c.line}" stroke="${c.line}" stroke-width="${f1(lw * 2)}" stroke-linejoin="round"/>`);
      fills.push(`<path d="${d}" fill="url(#${id})"/>`);
    }
    out.push({ id: g.id, z, svg: `<g>${lines.join('')}${fills.join('')}</g>` });
  }
  return { defs, items: out, mids };
}
