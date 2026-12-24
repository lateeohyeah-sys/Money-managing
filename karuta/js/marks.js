// Dấu chỉ vẽ đè lên hình: mũi tên, vòng khoanh, vạch đứt, huy hiệu. Dữ liệu ở data/nhin-hinh.js.
import { LOOK } from './data/nhin-hinh.js';
import { s } from './ui.js';

/** Câu tả hình, để biết nên nhìn gì trước khi đoán. */
export const lookLine = (n) => LOOK[n][0];
export const marksOf = (n) => LOOK[n].slice(1);

const HEAD = 46; // mũi tên dài và rộng bao nhiêu
const f = (x) => Math.round(x * 10) / 10;

/** Thân và đầu mũi tên. bend: đỉnh cung lệch khỏi đường thẳng bao nhiêu. */
export function arrowPath([, x1, y1, x2, y2, bend = 0]) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * bend * 2;
  const cy = (y1 + y2) / 2 + ((x2 - x1) / len) * bend * 2;
  const end = Math.hypot(x2 - cx, y2 - cy);
  const [ux, uy] = [(x2 - cx) / end, (y2 - cy) / end];
  const [bx, by] = [x2 - ux * HEAD, y2 - uy * HEAD]; // chân của đầu mũi tên
  const w = HEAD * 0.52;
  return {
    body: `M${f(x1)} ${f(y1)}Q${f(cx)} ${f(cy)} ${f(bx + ux * 8)} ${f(by + uy * 8)}`,
    head: `M${f(x2)} ${f(y2)}L${f(bx - uy * w)} ${f(by + ux * w)}L${f(bx + uy * w)} ${f(by - ux * w)}Z`,
    dir: [f(ux), f(uy)],
  };
}

const SIGN = { v: 'M-15 1L-4 13L17 -12', x: 'M-13 -13L13 13M13 -13L-13 13', '+': 'M-15 0H15M0 -15V15', '-': 'M-15 0H15' };

function mark(m) {
  const [k, x, y, a, b] = m;
  if (k === '>') {
    const { body, head, dir } = arrowPath(m);
    // Viền trắng bên dưới để màu nền nào cũng thấy rõ
    return s('g', { class: 'poke', style: { '--dx': `${-dir[0] * 16}px`, '--dy': `${-dir[1] * 16}px` } }, s('path', { class: 'halo', d: body }), s('path', { class: 'halo tip', d: head }), s('path', { class: 'stem', d: body }), s('path', { class: 'tip', d: head }));
  }
  if (k === 'o') return s('g', null, s('ellipse', { class: 'halo', cx: x, cy: y, rx: a, ry: b }), s('ellipse', { class: 'stem', cx: x, cy: y, rx: a, ry: b }));
  if (k === '|') return s('g', null, s('path', { class: 'halo thin', d: `M${x} ${y}L${a} ${b}` }), s('path', { class: 'stem dash', d: `M${x} ${y}L${a} ${b}` }));
  return s('g', { transform: `translate(${x} ${y})`, class: k === 'v' || k === '+' ? 'badge good' : 'badge' }, s('circle', { r: 36 }), s('path', { d: SIGN[k] }));
}

export function marks(n) {
  const list = marksOf(n);
  return list.length ? s('svg', { class: 'marks', viewBox: '0 0 900 600', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, list.map(mark)) : null;
}
