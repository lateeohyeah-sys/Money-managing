// Sân khấu của hình minh hoạ: đặt người và dụng cụ, rồi đánh dấu điểm mấu chốt (góc, đường ngang, khoảng cách,
// trọng tâm, lực đẩy). Mọi con số lấy từ chính dáng đã dựng, không gõ tay.

import { V, add, sub, dot, norm, along, comb, mid, angle, len } from './vec.js';
import { build, solve, lerpPose, ME, spineAt, footPoints } from './body.js';
import { camera, paintBody, hull, pathOf } from './paint.js';

const f1 = (n) => {
  const s = (Math.round(n * 10) / 10).toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const THEME = {
  light: { bg0: '#f6f8fb', bg1: '#e8ecf3', floor: '#d9dfe8', floorLine: '#aeb8c6', haze: '#a9b4c6', key: '#1454d8', keySoft: '#1454d8', pill: '#ffffff', pillLine: '#c9d6f2', text: '#16202e', mute: '#5b6778', ok: '#0a7f45', bad: '#d3131b', push: '#e06a00', dash: '#5f6f86', wood: ['#e7c391', '#c99a5e', '#8c6436'], gray: ['#dfe4ec', '#b7c0cd', '#7d8898'] },
  dark: { bg0: '#232833', bg1: '#171b23', floor: '#2a303c', floorLine: '#4d586a', haze: '#3c4658', key: '#4f8dff', keySoft: '#8db6ff', pill: '#12161d', pillLine: '#33456b', text: '#eef2f8', mute: '#a4afbf', ok: '#35c17c', bad: '#ff5a60', push: '#ff9a3d', dash: '#93a0b5', wood: ['#c89f69', '#96703f', '#5d4323'], gray: ['#8d97a7', '#667081', '#3c4553'] },
};

// ---------- Điểm trên người ----------

/** Tên điểm: S vai, E khuỷu, W cổ tay, H hông, K gối, A cổ chân, T mũi chân, G gót, C gáy, Hd đầu, P giữa hông, M giữa vai; thêm R/L. */
export function pointOf(J, name) {
  if (Array.isArray(name)) return name;
  if (typeof name === 'function') return name(J);
  const m = /^(S|E|W|H|K|A|T|G|B|C|Hd|P|M|com|cop|F)([RL])?$/.exec(name);
  if (!m) throw new Error(`Không có điểm "${name}"`);
  const i = m[2] === 'L' ? 1 : 0;
  switch (m[1]) {
    case 'C':
      return J.C;
    case 'Hd':
      return J.Hd;
    case 'P':
      return J.P;
    case 'M':
      return mid(J.S[0], J.S[1]);
    case 'com':
      return J.com;
    case 'cop':
      return J.cop;
    case 'T':
      return footPoints(J, i).toe;
    case 'B':
      return footPoints(J, i).ball;
    case 'G':
      return footPoints(J, i).heel;
    case 'F':
      return J.hand[i].tip || along(J.W[i], J.hand[i].d, J.hand[i].kind === 'free' ? 15 : 9);
    default:
      return J[m[1]][i];
  }
}

// ---------- Dụng cụ ----------

function boxFaces(b) {
  const [x0, x1] = b.x;
  const [y0, y1] = b.y;
  const [z0, z1] = b.z || [-20, 20];
  const v = (x, y, z) => V(x, y, z);
  return [
    { n: V(0, 1, 0), p: [v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1)], s: 0 },
    { n: V(0, 0, 1), p: [v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], s: 1 },
    { n: V(0, 0, -1), p: [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0)], s: 1 },
    { n: V(1, 0, 0), p: [v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0)], s: 2 },
    { n: V(-1, 0, 0), p: [v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0)], s: 2 },
  ];
}

const RINGS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
const disc = (c, r) => RINGS.map(([x, y]) => [c[0] + x * r, c[1] + y * r]);

function paintProp(q, J, view, T, uid) {
  const { cam, px, k } = view;
  const out = [];
  const lw = Math.max(0.8, k * 0.4);
  const poly = (pts, fill, line, w = lw) => `<path d="${pathOf(pts)}" fill="${fill}" stroke="${line}" stroke-width="${f1(w)}" stroke-linejoin="round"/>`;
  const tube = (a, b, r, fill, line) => poly(hull(disc(px(a), r * k).concat(disc(px(b), r * k))), fill, line);
  const box = (b, cols, z) => {
    const faces = boxFaces(b).filter((f) => dot(f.n, cam.to) > 0.02);
    const c = V((b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, b.z ? (b.z[0] + b.z[1]) / 2 : 0);
    out.push({ z: z ?? cam.z(c), svg: faces.map((f) => poly(f.p.map(px), cols[f.s], cols[3] || cols[2])).join('') });
  };
  const wood = [T.wood[0], T.wood[1], T.wood[1], T.wood[2]];
  const gray = [T.gray[0], T.gray[1], T.gray[1], T.gray[2]];
  switch (q.t) {
    case 'para': {
      const y = q.y || 14;
      const half = q.half ?? 19;
      const L = q.len || 19;
      for (const s of [1, -1]) {
        const z = s * half;
        const x = q.x || 0;
        const svg =
          [-1, 1].map((e) => tube(V(x + e * L * 0.72, y, z), V(x + e * L * 0.72, 1.4, z), 1.1, T.gray[1], T.gray[2]) + tube(V(x + e * L * 0.72, 1.3, z - 8), V(x + e * L * 0.72, 1.3, z + 8), 1.3, T.gray[1], T.gray[2])).join('') +
          tube(V(x - L, y, z), V(x + L, y, z), 1.75, T.wood[0], T.wood[2]);
        out.push({ z: cam.z(V(x, y, z)) - 4, svg });
      }
      break;
    }
    case 'box':
      box(q, q.gray ? gray : wood, q.zAt);
      break;
    case 'chair': {
      const x = q.x || 0;
      const y = q.y || 42;
      const d = q.dir ?? 1; // lưng ghế nằm phía dir
      const w = 20;
      const legs = (zz) => [-17, 17].map((dx) => tube(V(x + dx, y - 3, zz), V(x + dx, 1, zz), 1.4, T.wood[1], T.wood[2])).join('');
      out.push({ z: cam.z(V(x, y / 2, -w)) - 2, svg: legs(-w + 2) });
      if (q.back !== false) out.push({ z: cam.z(V(x + d * 19, y + 20, 0)) - 3, svg: poly(hull([[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => [px(V(x + d * 18 + a * 1.5, y, b * w)), px(V(x + d * 21 + a * 1.5, y + 40, b * w))])), T.wood[1], T.wood[2]) });
      box({ x: [x - 20, x + 20], y: [y - 4, y], z: [-w, w] }, wood, cam.z(V(x, y, 0)) - 1);
      out.push({ z: cam.z(V(x, y / 2, w)) - 6, svg: legs(w - 2) });
      break;
    }
    case 'bar': {
      // xà thấp: thanh nằm theo Z, hai cột
      const x = q.x || 0;
      for (const zz of [-62, 62]) out.push({ z: cam.z(V(x, q.y / 2, zz)) - 6, svg: tube(V(x, q.y, zz), V(x, 1, zz), 2, T.gray[1], T.gray[2]) });
      out.push({ z: 58, svg: tube(V(x, q.y, -62), V(x, q.y, 62), 2.1, T.gray[0], T.gray[2]) });
      break;
    }
    case 'mat':
      box({ x: q.x, y: [-2.2, 0], z: q.z || [-32, 32] }, [T.gray[0], T.gray[1], T.gray[1], T.gray[2]], -900);
      break;
    case 'bag': {
      // ba lô treo dưới tay
      const W = J.W[q.side || 0];
      const g = along(W, J.hand[q.side || 0].d, 8);
      const c = add(g, V(q.dx || 0, -(q.drop || 21), 0));
      const r = q.r || 8.5;
      const body = hull([V(-6, 8, 0), V(6, 8, 0), V(8, -8, 0), V(-8, -8, 0)].flatMap((o) => disc(px(add(c, o)), r * 0.72 * k)));
      const strap = [-4, 4].map((dx) => `M${px(g).map(f1).join(' ')}L${px(add(c, V(dx, 12, 0))).map(f1).join(' ')}`).join('');
      const pk = hull([V(-3, -5, 9), V(4, -5, 9), V(4, 0, 9), V(-3, 0, 9)].flatMap((o) => disc(px(add(c, o)), 2 * k)));
      out.push({ z: cam.z(c) + (q.zAdd ?? 6), svg: `<path d="${strap}" stroke="#3b2f63" stroke-width="${f1(1.5 * k)}" fill="none" stroke-linecap="round"/>${poly(body, '#6d58b3', '#2f2554')}${poly(pk, '#8471c6', '#4a3d80', lw * 0.7)}` });
      break;
    }
    case 'bottle': {
      const h = J.hand[q.side || 0];
      const c = comb([J.W[q.side || 0], 1], [h.d, 8.4], [h.n, 2.4]);
      const a = norm(q.axis || h.t);
      const w0 = along(c, a, -11);
      const w1 = along(c, a, 8);
      const n1 = along(c, a, 13);
      out.push({ z: cam.z(c) + (q.zAdd ?? -2), svg: tube(n1, along(c, a, 9), 1.7, '#e8f3fb', '#4a83ab') + tube(w0, w1, 3.3, '#8ec7ea', '#3c7ba6') + tube(along(c, a, -9), along(c, a, 2), 2.2, '#c6e4f6', '#c6e4f6') });
      break;
    }
    case 'towel': {
      const c = pointOf(J, q.at);
      const r = q.r || 4.5;
      out.push({ z: cam.z(c) + (q.zAdd ?? 1), svg: tube(add(c, V(-(q.w || 6), 0, 0)), add(c, V(q.w || 6, 0, 0)), r, '#f4f1ea', '#a39b8b') });
      break;
    }
    case 'phone': {
      const x = q.x;
      const y = q.y || 60;
      const z = q.z || 0;
      const legs = [V(-14, 0, 8), V(14, 0, 8), V(0, 0, -14)].map((o) => tube(V(x, y - 6, z), V(x + o[0], 1, z + o[2]), 1, T.gray[2], T.gray[2])).join('');
      out.push({ z: cam.z(V(x, y, z)), svg: legs + poly(hull([[-8, -4.5], [8, -4.5], [8, 4.5], [-8, 4.5]].map(([a, b]) => px(q.face === 'x' ? V(x, y + b, z + a) : V(x + a, y + b, z)))), '#1b2230', '#0a0e15') });
      break;
    }
    case 'wall': {
      const x = q.x;
      const s = q.dir ?? 1; // tường nằm về phía +X hay -X của mặt tường
      const top = q.h || 230;
      if (Math.abs(cam.yaw) > 60 && cam.pitch < 45) {
        // nhìn thẳng vào tường: nền gạch nhạt
        const a = px(V(x, 0, -110));
        const b = px(V(x, top, 110));
        out.push({ z: -950, svg: `<rect x="${f1(Math.min(a[0], b[0]))}" y="${f1(b[1])}" width="${f1(Math.abs(b[0] - a[0]))}" height="${f1(a[1] - b[1])}" fill="${T.gray[0]}" opacity=".5"/>` });
        break;
      }
      const w = 9;
      const p = [V(x, 0, 0), V(x + s * w, 0, 0), V(x + s * w, top, 0), V(x, top, 0)].map(px);
      let hatch = '';
      for (let y = 8; y < top; y += 14) hatch += `M${px(V(x + s * w, y - 7, 0)).map(f1).join(' ')}L${px(V(x, y, 0)).map(f1).join(' ')}`;
      out.push({ z: -940, svg: `<path d="${pathOf(p)}" fill="${T.gray[0]}"/><path d="${hatch}" stroke="${T.gray[1]}" stroke-width="${f1(lw)}" fill="none"/><path d="M${px(V(x, 0, 0)).map(f1).join(' ')}L${px(V(x, top, 0)).map(f1).join(' ')}" stroke="${T.gray[2]}" stroke-width="${f1(lw * 2)}"/>` });
      break;
    }
    case 'helper': {
      // cẳng tay và bàn tay người đỡ
      const h = J[q.to][0];
      const palm = add(h, V(-3, -11, 2));
      const from = V(q.from[0], q.from[1], q.from[2]);
      const el = mid(from, palm, 0.1);
      const c = { hi: '#d9dfe8', mid: '#aab4c3', lo: '#76839a', line: '#4c586c' };
      const wr = mid(el, palm, 0.8);
      out.push({ z: 60, svg: poly(hull(disc(px(el), 4.6 * k).concat(disc(px(wr), 3 * k))), c.mid, c.line) + poly(hull(disc(px(wr), 3 * k).concat(disc(px(palm), 2.6 * k), disc(px(add(palm, V(9, 2, 0))), 1.6 * k))), c.hi, c.line) });
      break;
    }
    case 'tape': {
      const a = px(V(q.x, 0.4, 0));
      out.push({ z: 900, svg: `<rect x="${f1(a[0] - 2 * k)}" y="${f1(a[1] - 1.2)}" width="${f1(4 * k)}" height="3.4" rx="1" fill="${T.push}"/>` });
      break;
    }
    default:
      throw new Error(`Không có dụng cụ "${q.t}"`);
  }
  return out;
}

// ---------- Chữ ----------

const NARROW = new Set("iljtfrI.,:;'|!()[] °·".split(''));
const WIDE = new Set('mwMWĐ%—→'.split(''));
export function textWidth(s, size, bold = true) {
  let w = 0;
  for (const ch of String(s).normalize('NFC')) {
    const base = ch.normalize('NFD')[0];
    if (ch === ' ') w += 0.27;
    else if (NARROW.has(base)) w += 0.34;
    else if (WIDE.has(base)) w += 0.88;
    else if (/[0-9]/.test(base)) w += 0.6;
    else if (/[A-ZÔƠƯĂÂÊ]/.test(base)) w += 0.68;
    else w += 0.555;
  }
  return w * size * (bold ? 1.03 : 1);
}

// ---------- Đánh dấu ----------

const DIRS = { up: V(0, 1, 0), down: V(0, -1, 0), fwd: V(1, 0, 0), back: V(-1, 0, 0) };

/** Số đo dùng trong nhãn: {góc} được thay bằng số thật của dáng. */
function valueOf(m, J) {
  if (m.val !== undefined) return typeof m.val === 'function' ? m.val(J) : m.val;
  if (m.k === 'ang' || m.k === 'tilt') {
    const v = pointOf(J, m.v);
    const a = DIRS[m.a] || sub(pointOf(J, m.a), v);
    const b = DIRS[m.b] || sub(pointOf(J, m.b), v);
    // plane: đo trong mặt phẳng nhìn ngang, giống khi đo trên video quay ngang
    if (m.plane) return angle(V(a[0], a[1], 0), V(b[0], b[1], 0));
    return angle(a, b);
  }
  if (m.k === 'dim') {
    const d = sub(pointOf(J, m.b), pointOf(J, m.a));
    return m.axis === 'y' ? Math.abs(d[1]) : m.axis === 'len' ? len(d) : Math.abs(d[0]);
  }
  if (m.k === 'level') return Math.abs(ME.level(J));
  return 0;
}
export const roundTo = (v, step = 5) => Math.round(v / step) * step;

/** Chữ trên nhãn, số lấy từ dáng. {v}: làm tròn 1, {v5}: làm tròn 5. */
export function markText(m, J) {
  if (!m.text) return '';
  if (!m.text.includes('{')) return m.text;
  const v = valueOf(m, J);
  return m.text.replace('{v}', String(roundTo(v, m.step ?? (m.k === 'dim' ? 1 : 1)))).replace('{v5}', String(roundTo(v, 5)));
}

function pill(x, y, text, o, T, boxes, W, H) {
  const size = o.size || 13;
  const lines = text.split('\n');
  const w = Math.max(...lines.map((s) => textWidth(s, size))) + 15;
  const h = lines.length * (size + 3) + 7;
  let left = x - w / 2;
  let top = y - h / 2;
  left = Math.min(W - w - 5, Math.max(5, left));
  top = Math.min(H - h - 5, Math.max(5, top));
  const solid = o.solid;
  const col = o.color;
  const fill = solid ? col : T.pill;
  const ink = solid ? '#ffffff' : col;
  const svg = `<rect x="${f1(left)}" y="${f1(top)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(Math.min(11, h / 2))}" fill="${fill}" ${solid ? '' : `stroke="${o.line || T.pillLine}" stroke-width="1.2"`}/>${lines
    .map((s, i) => `<text x="${f1(left + w / 2)}" y="${f1(top + 4 + (i + 1) * (size + 3) - 4)}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${ink}">${esc(s)}</text>`)
    .join('')}`;
  // Nhãn vẽ sau cùng (renderFrame), trên mọi đường kẻ, để không nét nào cắt qua chữ
  boxes.push({ x: left, y: top, w, h, text, svg });
  return { c: [left + w / 2, top + h / 2], w, h };
}

function leader(from, box, col) {
  // nối từ điểm tới mép nhãn
  const dx = from[0] - box.c[0];
  const dy = from[1] - box.c[1];
  const t = Math.min(box.w / 2 / Math.max(0.01, Math.abs(dx)), box.h / 2 / Math.max(0.01, Math.abs(dy)));
  if (t >= 1) return '';
  const e = [box.c[0] + dx * t, box.c[1] + dy * t];
  if (Math.hypot(from[0] - e[0], from[1] - e[1]) < 5) return '';
  return `<path d="M${f1(e[0])} ${f1(e[1])}L${f1(from[0])} ${f1(from[1])}" stroke="${col}" stroke-width="1.4" stroke-dasharray="1 3" stroke-linecap="round" fill="none"/>`;
}

function arrowSvg(a, b, col, w = 5) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const hl = Math.min(L * 0.55, w * 2.3);
  const m = [b[0] - ux * hl, b[1] - uy * hl];
  const hw = w * 1.35;
  return `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(m[0] + ux)} ${f1(m[1] + uy)}" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" fill="none"/><path d="M${f1(b[0])} ${f1(b[1])}L${f1(m[0] - uy * hw)} ${f1(m[1] + ux * hw)}L${f1(m[0] + uy * hw)} ${f1(m[1] - ux * hw)}Z" fill="${col}"/>`;
}

function paintMark(m, J, view, T, ctx) {
  const { cam, px, k } = view;
  const { W, H, boxes, pins, uid } = ctx;
  const pin = (...pts) => pins.push(...pts.map((c) => ({ c, text })));
  const col = m.bad ? T.bad : m.ok ? T.ok : m.color ? T[m.color] : T.key;
  const P = (n) => px(pointOf(J, n));
  const text = markText(m, J);
  const label = (x, y, o = {}) => pill(x, y, text, { color: col, solid: m.main, line: m.bad ? T.bad : undefined, size: m.size, ...o }, T, boxes, W, H);
  switch (m.k) {
    case 'ang':
    case 'tilt': {
      const v3 = pointOf(J, m.v);
      const v = px(v3);
      const dirOf = (n) => {
        const q = DIRS[n] ? px(along(v3, DIRS[n], 40)) : px(pointOf(J, n));
        return [q[0] - v[0], q[1] - v[1]];
      };
      const a = dirOf(m.a);
      const b = dirOf(m.b);
      const r = m.r || 28;
      const a0 = Math.atan2(a[1], a[0]);
      let sw = Math.atan2(b[1], b[0]) - a0;
      while (sw > Math.PI) sw -= 2 * Math.PI;
      while (sw < -Math.PI) sw += 2 * Math.PI;
      if (m.big) sw = sw > 0 ? sw - 2 * Math.PI : sw + 2 * Math.PI;
      const at = (t, rr) => [v[0] + Math.cos(a0 + sw * t) * rr, v[1] + Math.sin(a0 + sw * t) * rr];
      const s = at(0, r);
      const e = at(1, r);
      const large = Math.abs(sw) > Math.PI ? 1 : 0;
      const dir = sw > 0 ? 1 : 0;
      let svg = '';
      for (const [n, d] of [[m.a, a], [m.b, b]]) {
        if (!DIRS[n]) continue;
        const L = m.ref || 62;
        const l = Math.hypot(d[0], d[1]) || 1;
        svg += `<path d="M${f1(v[0])} ${f1(v[1])}l${f1((d[0] / l) * L)} ${f1((d[1] / l) * L)}" stroke="${T.dash}" stroke-width="1.6" stroke-dasharray="5 4" fill="none"/>`;
      }
      const straight = Math.abs(Math.abs(sw) - Math.PI) < 0.06;
      if (straight) {
        // góc 180°: vẽ đường thẳng dọc chi thay cho nửa vòng tròn
        pin(v);
        svg += `<path d="M${f1(at(0, r * 1.5)[0])} ${f1(at(0, r * 1.5)[1])}L${f1(at(1, r * 1.5)[0])} ${f1(at(1, r * 1.5)[1])}" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${f1(v[0])}" cy="${f1(v[1])}" r="3.6" fill="${T.pill}" stroke="${col}" stroke-width="2.2"/>`;
      } else {
        pin(v, at(0.25, r), at(0.5, r), at(0.75, r));
        svg += `<path d="M${f1(v[0])} ${f1(v[1])}L${f1(s[0])} ${f1(s[1])}A${r} ${r} 0 ${large} ${dir} ${f1(e[0])} ${f1(e[1])}Z" fill="${col}" opacity=".2"/><path d="M${f1(s[0])} ${f1(s[1])}A${r} ${r} 0 ${large} ${dir} ${f1(e[0])} ${f1(e[1])}" stroke="${col}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
      }
      if (text) {
        const c = at(0.5, r + 4);
        const o = m.at || [Math.cos(a0 + sw / 2) * (r + 26), Math.sin(a0 + sw / 2) * (r + 20)];
        const L = label(v[0] + o[0], v[1] + o[1]);
        svg += leader(straight ? v : c, L, col);
      }
      return svg;
    }
    case 'line':
    case 'level': {
      if (m.pts) {
        const q = m.pts.map(P);
        pin(...q);
        let svg = `<path d="M${q.map((c) => `${f1(c[0])} ${f1(c[1])}`).join('L')}" stroke="${col}" stroke-width="2.4" stroke-dasharray="7 5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${q.map((c) => `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="3.8" fill="${T.pill}" stroke="${col}" stroke-width="2.2"/>`).join('')}`;
        if (text) {
          const c = q[m.on ?? 2];
          const o = m.at || [-60, 0];
          const L = label(c[0] + o[0], c[1] + o[1]);
          svg += leader(c, L, col);
        }
        return svg;
      }
      const a = P(m.a || 'H');
      const b = P(m.b || 'S');
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const ex = m.ext ?? 26;
      const p0 = [a[0] - (dx / l) * ex, a[1] - (dy / l) * ex];
      const p1 = [b[0] + (dx / l) * ex, b[1] + (dy / l) * ex];
      let svg = `<path d="M${f1(p0[0])} ${f1(p0[1])}L${f1(p1[0])} ${f1(p1[1])}" stroke="${col}" stroke-width="2.4" stroke-dasharray="${m.solid ? 'none' : '7 5'}" stroke-linecap="round"/>`;
      if (m.dots !== false) pin(a, b);
      if (m.dots !== false) svg += [a, b].map((q) => `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="4.2" fill="${T.pill}" stroke="${col}" stroke-width="2.4"/>`).join('');
      if (text) {
        const o = m.at || [0, -24];
        const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const L = label(c[0] + o[0], c[1] + o[1]);
        svg += (m.lead === false ? '' : leader(c, L, col));
      }
      return svg;
    }
    case 'dim': {
      const a3 = pointOf(J, m.a);
      const b3 = pointOf(J, m.b);
      let a = px(a3);
      let b = px(b3);
      let svg = '';
      if (m.axis === 'y') {
        const x = m.x !== undefined ? px(V(m.x, 0, 0))[0] : Math.max(a[0], b[0]) + (m.off ?? 24);
        svg += `<path d="M${f1(a[0])} ${f1(a[1])}H${f1(x)}M${f1(b[0])} ${f1(b[1])}H${f1(x)}" stroke="${T.dash}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
        a = [x, a[1]];
        b = [x, b[1]];
      } else if (m.axis !== 'len') {
        const y = m.y !== undefined ? px(V(0, m.y, 0))[1] : Math.min(a[1], b[1]) - (m.off ?? 24);
        svg += `<path d="M${f1(a[0])} ${f1(a[1])}V${f1(y)}M${f1(b[0])} ${f1(b[1])}V${f1(y)}" stroke="${T.dash}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
        a = [a[0], y];
        b = [b[0], y];
      }
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const h = Math.min(7, l / 2.4);
      const head = (q, s) => `M${f1(q[0] + s * u[0] * h - u[1] * h * 0.55)} ${f1(q[1] + s * u[1] * h + u[0] * h * 0.55)}L${f1(q[0])} ${f1(q[1])}L${f1(q[0] + s * u[0] * h + u[1] * h * 0.55)} ${f1(q[1] + s * u[1] * h - u[0] * h * 0.55)}`;
      svg += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}${head(a, 1)}${head(b, -1)}" stroke="${col}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      pin([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      if (text) {
        const o = m.at || (m.axis === 'y' ? [26, 0] : [0, -15]);
        const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const L = label(c[0] + o[0], c[1] + o[1]);
        svg += leader(c, L, col);
      }
      return svg;
    }
    case 'arrow': {
      const a3 = pointOf(J, m.from);
      const a = px(a3);
      const s = m.shift || [0, 0];
      const p0 = [a[0] + s[0], a[1] + s[1]];
      const p1 = m.to ? [P(m.to)[0] + s[0], P(m.to)[1] + s[1]] : [p0[0] + m.d[0], p0[1] + m.d[1]];
      const c = m.color ? T[m.color] : m.bad ? T.bad : T.push;
      let svg = arrowSvg(p0, p1, c, m.w || 5);
      if (text) {
        const o = m.at || [0, -18];
        pill((p0[0] + p1[0]) / 2 + o[0], (p0[1] + p1[1]) / 2 + o[1], text, { color: c, solid: m.main, size: m.size }, T, boxes, W, H);
      }
      return svg;
    }
    case 'curve': {
      // mũi tên cong quanh một điểm: bán kính r px, từ góc a0 tới a1 (độ, 0 = phải, 90 = lên)
      const c = P(m.v);
      const r = m.r || 34;
      const p = (d) => [c[0] + r * Math.cos((d * Math.PI) / 180), c[1] - r * Math.sin((d * Math.PI) / 180)];
      const s = p(m.a0);
      const e = p(m.a1);
      const large = Math.abs(m.a1 - m.a0) > 180 ? 1 : 0;
      const dir = m.a1 > m.a0 ? 0 : 1;
      const tan = ((m.a1 + (m.a1 > m.a0 ? 90 : -90)) * Math.PI) / 180;
      const ux = Math.cos(tan);
      const uy = -Math.sin(tan);
      const cc = T[m.color || 'push'];
      let svg = `<path d="M${f1(s[0])} ${f1(s[1])}A${r} ${r} 0 ${large} ${dir} ${f1(e[0])} ${f1(e[1])}" stroke="${cc}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M${f1(e[0] + ux * 10)} ${f1(e[1] + uy * 10)}L${f1(e[0] - uy * 7)} ${f1(e[1] + ux * 7)}L${f1(e[0] + uy * 7)} ${f1(e[1] - ux * 7)}Z" fill="${cc}"/>`;
      if (text) {
        const h = ((m.a0 + m.a1) / 2) * (Math.PI / 180);
        const o = m.at || [Math.cos(h) * (r + 30), -Math.sin(h) * (r + 18)];
        pill(c[0] + o[0], c[1] + o[1], text, { color: cc, solid: m.main, size: m.size }, T, boxes, W, H);
      }
      return svg;
    }
    case 'com': {
      const c = px(J.com);
      const g = px(V(J.com[0], m.y ?? 0, J.com[2]));
      const r = m.r || 7.5;
      const cc = m.bad ? T.bad : T.text;
      pin(c);
      let svg = `<path d="M${f1(c[0])} ${f1(c[1])}L${f1(g[0])} ${f1(g[1])}" stroke="${cc}" stroke-width="1.8" stroke-dasharray="4 4"/><path d="M${f1(g[0] - 5)} ${f1(g[1] - 8)}L${f1(g[0])} ${f1(g[1])}L${f1(g[0] + 5)} ${f1(g[1] - 8)}" stroke="${cc}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${r}" fill="#fff" stroke="#111" stroke-width="1.6"/><path d="M${f1(c[0])} ${f1(c[1])}V${f1(c[1] - r)}A${r} ${r} 0 0 1 ${f1(c[0] + r)} ${f1(c[1])}ZM${f1(c[0])} ${f1(c[1])}V${f1(c[1] + r)}A${r} ${r} 0 0 1 ${f1(c[0] - r)} ${f1(c[1])}Z" fill="#111"/>`;
      if (text) {
        const o = m.at || [46, 0];
        const L = pill(c[0] + o[0], c[1] + o[1], text, { color: m.bad ? T.bad : T.text, size: m.size || 12 }, T, boxes, W, H);
        svg += leader(c, L, cc);
      }
      return svg;
    }
    case 'glow': {
      const list = Array.isArray(m.p) && typeof m.p[0] !== 'number' ? m.p : [m.p];
      return list
        .map((q) => {
          const c = P(q);
          const r = (m.r || 7) * k;
          return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="url(#${uid}glow)"/>`;
        })
        .join('');
    }
    case 'note': {
      const c = P(m.p);
      const o = m.at || [0, -40];
      const L = label(c[0] + o[0], c[1] + o[1]);
      if (m.dot !== false) pin(c);
      return `${leader(c, L, col)}${m.dot === false ? '' : `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="3.4" fill="${T.pill}" stroke="${col}" stroke-width="2"/>`}`;
    }
    default:
      throw new Error(`Không có kiểu đánh dấu "${m.k}"`);
  }
}

// ---------- Dựng một khung hình ----------

const cache = new WeakMap();

/** Dáng đã giải cân bằng của một khung (nhớ lại để không giải nhiều lần). */
export function frameJoints(fr) {
  let J = cache.get(fr);
  if (!J) {
    J = build(solve(fr.pose, fr.rules));
    cache.set(fr, J);
  }
  return J;
}

/** Dáng ở giữa hai khung a → b (t từ 0 tới 1), vẫn giữ ràng buộc nếu hai khung cùng ràng buộc. */
export function betweenJoints(a, b, t) {
  if (t <= 0) return frameJoints(a);
  if (t >= 1) return frameJoints(b);
  const p = lerpPose(solve(a.pose, a.rules), solve(b.pose, b.rules), t);
  return build(a.rules && b.rules && a.rules === b.rules ? solve(p, a.rules) : p);
}

/** Vùng nhìn chung của mọi khung để hình không nhảy khi chuyển động. */
export function fitView(def, size) {
  const [W, H] = size;
  const cam = camera(def.view);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  const put = (p, r) => {
    const x = cam.x(p);
    const y = cam.y(p);
    x0 = Math.min(x0, x - r);
    x1 = Math.max(x1, x + r);
    y0 = Math.min(y0, y - r);
    y1 = Math.max(y1, y + r);
  };
  if (def.box) [x0, x1, y0, y1] = def.box;
  else {
    for (const fr of def.frames) {
      const J = frameJoints(fr);
      put(J.Hd, 11);
      for (const i of [0, 1]) {
        put(J.S[i], 7);
        put(J.E[i], 5);
        put(along(J.W[i], J.hand[i].d, 14), 3);
        put(J.H[i], 10);
        put(J.K[i], 6);
        put(footPoints(J, i).toe, 2);
        put(footPoints(J, i).heel, 3);
      }
      for (const q of fr.props || def.props || []) {
        if (q.t === 'box') for (const x of q.x) for (const y of q.y) put(V(x, y, 0), 0);
        if (q.t === 'chair') put(V(q.x || 0, (q.y || 42) + (q.back === false ? 0 : 40), 0), 20);
        if (q.t === 'phone') put(V(q.x, q.y || 60, q.z || 0), 10);
      }
    }
    if ((def.view?.pitch || 0) < 40) y0 = Math.min(y0, cam.y(V(0, 0, 0)));
  }
  const pad = { t: 34, r: 18, b: 22, l: 18, ...(def.pad || {}) };
  const k = Math.min((W - pad.l - pad.r) / (x1 - x0), (H - pad.t - pad.b) / (y1 - y0), def.maxK || 3.2);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const mx = pad.l + (W - pad.l - pad.r) / 2;
  const my = pad.t + (H - pad.t - pad.b) / 2;
  // ngả ngang mà còn trống phía trên: dồn hình xuống sát sàn
  const extra = def.box ? 0 : Math.max(0, (H - pad.t - pad.b - (y1 - y0) * k) / 2);
  const dy = (def.view?.pitch || 0) < 40 ? extra * 0.8 : 0;
  return { cam, k, px: (p) => [mx + (cam.x(p) - cx) * k, my + dy - (cam.y(p) - cy) * k] };
}

const sizeOf = (def) => def.size || [360, 270];

/** Vùng nhìn của một khung. Hình có chuyển động thì mọi khung dùng chung một vùng để không nhảy hình. */
export function frameView(def, fr, size = sizeOf(def)) {
  if (def.anim && !fr.view) return fitView(def, size);
  return fitView({ ...def, view: fr.view || def.view, frames: [fr], box: fr.box || def.box, pad: { ...def.pad, ...fr.pad } }, size);
}

/** Hình nhỏ cho danh sách: chỉ người và dụng cụ, không nhãn, canh vừa khung nhỏ. */
export function renderThumb(def, fr, { theme = 'light', size = [112, 84], uid = 't', box = null } = {}) {
  const crop = box || fr.box || def.box;
  const view = fitView({ ...def, view: fr.view || def.view, frames: [fr], box: crop, pad: { t: 7, r: 7, b: 8, l: 7 }, maxK: crop ? 3 : 1.1 }, size);
  return renderFrame(def, fr, { theme, size, view, marks: false, badge: false, uid }).svg;
}

/**
 * Vẽ một khung thành chuỗi SVG.
 * o: { theme, size, marks: true|false|'main', uid, J, view, cls, title }
 * Trả về { svg, boxes, pins, J, view }
 */
export function renderFrame(def, fr, o = {}) {
  const size = o.size || sizeOf(def);
  const [W, H] = size;
  const T = THEME[o.theme === 'dark' ? 'dark' : 'light'];
  const J = o.J || frameJoints(fr);
  const view = o.view || fitView(def, size);
  const { cam, px, k } = view;
  const uid = o.uid || 'f';
  const boxes = [];
  const flat = cam.pitch < 40;
  const { defs, items } = paintBody(J, view, { uid, haze: T.haze, far: def.far, order: { ...def.order, ...fr.order }, hide: fr.hide || def.hide });
  const layer = items.slice();
  for (const q of fr.props || def.props || []) layer.push(...paintProp(q, J, view, T, uid));
  layer.sort((a, b) => a.z - b.z);

  const g0 = px(V(0, 0, 0));
  let ground = '';
  if (cam.pitch === 0) {
    ground = `<rect x="0" y="${f1(g0[1])}" width="${W}" height="${f1(Math.max(0, H - g0[1]))}" fill="${T.floor}"/><path d="M0 ${f1(g0[1])}H${W}" stroke="${T.floorLine}" stroke-width="1.6"/>`;
    // bóng đổ mỏng dưới người
    const xs = [J.Hd, J.S[0], J.H[0], J.K[0], J.A[0], J.W[0], footPoints(J, 0).toe].map((p) => px(p)[0]);
    const a = Math.min(...xs);
    const b = Math.max(...xs);
    ground += `<ellipse cx="${f1((a + b) / 2)}" cy="${f1(g0[1] + 5)}" rx="${f1((b - a) / 2 + 6)}" ry="4" fill="#000" opacity=".09"/>`;
  } else if (flat && def.floor !== false) {
    const R = def.floorR || 95;
    const pts = Array.from({ length: 40 }, (_, i) => px(V((def.floorX || 0) + R * Math.cos((i * Math.PI) / 20), 0, R * Math.sin((i * Math.PI) / 20))));
    ground = `<path d="${pathOf(pts)}" fill="${T.floor}" opacity=".75"/>`;
  }
  let marks = o.marks === false ? [] : (fr.marks || []).filter((m) => (o.marks === 'main' ? m.main || m.mini : !m.mini));
  // Hình hiện nhỏ (lúc đang tập): chữ trên nhãn to hơn để đứng xa vẫn đọc được; s: chữ, chỗ đặt riêng cho cỡ này
  if (o.ls) marks = marks.map((m) => ({ ...m, ...m.s, size: Math.round((m.size || 13) * o.ls) }));
  const pins = []; // những điểm nhãn chỉ vào: không nhãn nào được che (kiểm trong figures.test.js)
  const ctx = { W, H, boxes, pins, uid };
  const under = marks.filter((m) => m.k === 'glow').map((m) => paintMark(m, J, view, T, ctx)).join('');
  const over = marks.filter((m) => m.k !== 'glow').map((m) => paintMark(m, J, view, T, ctx)).join('');
  const badge = fr.ok === undefined || o.badge === false ? '' : badgeSvg(fr.ok, fr.tag || (fr.ok ? 'Đúng' : 'Sai'), T);
  const svg = `<svg class="fig ${o.cls || ''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || def.title || '')}"><defs><linearGradient id="${uid}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.bg0}"/><stop offset="1" stop-color="${T.bg1}"/></linearGradient><radialGradient id="${uid}glow"><stop offset="0" stop-color="#ff3b1f" stop-opacity=".85"/><stop offset=".55" stop-color="#ff5a2a" stop-opacity=".45"/><stop offset="1" stop-color="#ff6a3a" stop-opacity="0"/></radialGradient>${defs.join('')}</defs><rect width="${W}" height="${H}" fill="url(#${uid}bg)"/>${ground}${layer.map((x) => x.svg).join('')}${under}${over}${boxes.map((b) => b.svg).join('')}${badge}</svg>`;
  return { svg, boxes, pins, J, view };
}

function badgeSvg(ok, text, T) {
  const col = ok ? T.ok : T.bad;
  const w = textWidth(text, 13) + 34;
  return `<g><rect x="10" y="10" width="${f1(w)}" height="25" rx="12.5" fill="${col}"/>${ok ? '<path d="M20 22.5l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M21 18l8.5 8.5M29.5 18L21 26.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'}<text x="36" y="27" font-size="13" font-weight="700" fill="#fff">${esc(text)}</text></g>`;
}

