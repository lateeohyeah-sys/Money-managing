// Cảnh ở màn hình chính: toà nhà 35 tầng, mỗi tầng 10 ô cửa sổ, mỗi ô là một thẻ.
// 15 tầng dưới là bộ công sở, 20 tầng trên là lời thoại trong truyện.
// Ô trống: chưa gặp. Ô nhạt: đang ngấm. Ô đậm: đã vững. Màu của ô là màu của bộ.
import { FLOORS, SETS, TOTAL, floorsBy, jpOf, setOf, shortVi } from './cards.js';
import { isSolid } from './session.js';
import { s } from './ui.js';

const TIMES = {
  sang: { sky: '#d4ebf6', cloud: '#ffffff', sun: '#e8583f', sunAt: [178, 168], wall: '#ffffff', edge: '#c6d3e6', off: '#dce4ef', ground: '#b4d48a', road: '#8f98a8', ink: '#1b2240' },
  trua: { sky: '#dff4f4', cloud: '#ffffff', sun: '#e8583f', sunAt: [180, 62], wall: '#ffffff', edge: '#bfd6da', off: '#d8e6e8', ground: '#b4d48a', road: '#8f98a8', ink: '#1b2240' },
  chieu: { sky: '#ffddc0', cloud: '#fff1e2', sun: '#d8432b', sunAt: [176, 196], wall: '#fffaf4', edge: '#e3c3a6', off: '#f0dfcf', ground: '#9dbb79', road: '#86808c', ink: '#1b2240' },
  toi: { sky: '#28335b', cloud: '#39467a', sun: '#f3efdc', sunAt: [176, 56], wall: '#465287', edge: '#5d69a0', off: '#333f70', ground: '#1f2849', road: '#151c38', ink: '#ffffff' },
};
export const timeOf = (hour) => (hour >= 5 && hour < 10 ? 'sang' : hour >= 10 && hour < 16 ? 'trua' : hour >= 16 && hour < 19 ? 'chieu' : 'toi');
export const skyColors = (hour) => TIMES[timeOf(hour)];

const STORY = SETS.length - FLOORS.length; // số tầng của bộ lời thoại
const W = 390;
const H = 300;

/** Trộn màu b vào a theo tỉ lệ k. */
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

export const levelOf = (c) => (!c ? 0 : isSolid(c) ? 2 : 1);
const LEVEL = ['chưa gặp', 'đang ngấm', 'đã vững'];

/** Các ô cửa sổ, tầng 1 ở dưới cùng. draw(n, mức) trả về thuộc tính và phần con của từng ô. */
const windows = (st, { x, y, w, h: hh, gx, gy }, draw) =>
  floorsBy(st.set.order).flatMap((f, i) =>
    f.cards.map((n, j) => {
      const { kids, ...props } = draw(n, levelOf(st.cards[n]));
      return s('rect', { x: x + j * (w + gx), y: y + (SETS.length - 1 - i) * (hh + gy), width: w, height: hh, rx: Math.min(w, hh) * 0.16, ...props }, kids);
    }),
  );

/** Cảnh trang chính. mood: 'ride' đạp xe đi làm, 'done' ăn mừng xong việc. */
export function street(st, hour, mood = 'ride') {
  const t = TIMES[timeOf(hour)];
  const bx = 204;
  const bw = 170;
  const by = 34;
  const row = 210 / SETS.length; // 210 là chỗ dành cho cửa sổ, từ dưới mái tới trên cửa ra vào
  const cell = { w: 11.4, h: row * 0.655, gx: 3.6, gy: row * 0.345 };
  const inner = 10 * cell.w + 9 * cell.gx;
  const wx = bx + (bw - inner) / 2;
  const base = H - 20;
  const night = timeOf(hour) === 'toi';
  const cloud = (x, y, k, c = '') => s('g', { class: `cloud ${c}`, fill: t.cloud }, s('ellipse', { cx: x, cy: y, rx: 26 * k, ry: 9 * k }), s('ellipse', { cx: x - 9 * k, cy: y - 6 * k, rx: 11 * k, ry: 9 * k }), s('ellipse', { cx: x + 8 * k, cy: y - 8 * k, rx: 13 * k, ry: 11 * k }));
  const done = mood === 'done';
  return s(
    'svg',
    { class: 'street', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': 'true', focusable: 'false' },
    s('rect', { x: -1200, y: -900, width: 2800, height: 1300, fill: t.sky }),
    s('circle', { cx: t.sunAt[0], cy: t.sunAt[1], r: 27, fill: t.sun }),
    night ? [[160, 122], [118, 172], [30, 186], [72, 162], [386, 70]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 1.4, fill: '#cfd6f2' })) : [cloud(150, 26, 1), cloud(376, 14, 0.8, 'b')],
    s('rect', { x: -1200, y: base - 4, width: 2800, height: 60, fill: t.ground }),
    s('rect', { x: -1200, y: base + 6, width: 2800, height: 60, fill: t.road }),
    // toà nhà
    s('rect', { x: bx + bw / 2 - 25, y: by - 21, width: 50, height: 17, rx: 3, fill: '#d8432b' }),
    s('path', { d: `M${bx + bw / 2 - 16} ${by - 4}v5M${bx + bw / 2 + 16} ${by - 4}v5`, stroke: t.edge, 'stroke-width': 3 }),
    s('text', { x: bx + bw / 2, y: by - 8.2, 'text-anchor': 'middle', class: 'brush', 'font-size': 13, fill: '#fff' }, 'かるた'),
    s('rect', { x: bx, y: by, width: bw, height: base - by, rx: 5, fill: t.wall, stroke: t.edge, 'stroke-width': 1.5 }),
    // vạch ngăn giữa hai bộ thẻ
    s('path', { d: `M${bx + 8} ${by + 8 + STORY * (cell.h + cell.gy) - cell.gy / 2}H${bx + bw - 8}`, stroke: '#d8432b', 'stroke-width': 1.2 }),
    windows(st, { x: wx, y: by + 8, ...cell }, (n, lv) => ({ fill: lv === 0 ? t.off : mix(t.wall, night ? mix(setOf(n).color, '#ffe9b0', 0.58) : setOf(n).color, lv === 1 ? 0.38 : 1) })),
    s('rect', { x: bx + bw / 2 - 15, y: base - 20, width: 30, height: 20, rx: 2, fill: night ? '#f3efdc' : '#21356b' }),
    s('path', { d: `M${bx + bw / 2} ${base - 20}v20`, stroke: t.wall, 'stroke-width': 1.5 }),
    s('rect', { x: bx + bw / 2 - 22, y: base - 24, width: 44, height: 5, rx: 2, fill: '#d8432b' }),
    s('image', done ? { href: 'img/an-mung.webp', x: 92, y: base - 104, width: 66, height: 110, class: 'hero-man' } : { href: 'img/di-xe.webp', x: 46, y: base - 86, width: 108, height: 96, class: 'hero-man ride' }),
  );
}

/** Toà nhà lớn ở trang Tiến độ: chạm vào ô để xem thẻ. Màu tường và ô trống nằm trong CSS để theo nền sáng, tối. */
export function tower(st, onpick) {
  const cell = { w: 26, h: 16, gx: 5, gy: 7 };
  const inner = 10 * cell.w + 9 * cell.gx;
  const left = 38;
  const top = 42;
  const wall = { x: left - 11, y: top - 13, w: inner + 22 };
  const bottom = top + SETS.length * cell.h + (SETS.length - 1) * cell.gy;
  const split = top + STORY * (cell.h + cell.gy) - cell.gy / 2;
  const mid = wall.x + wall.w / 2;
  const svg = s(
    'svg',
    { class: 'tower', viewBox: `0 0 ${wall.x + wall.w + 27} ${bottom + 46}`, role: 'group', 'aria-label': `Toà nhà ${TOTAL} ô cửa sổ, mỗi ô một thẻ` },
    s('rect', { class: 'sign', x: mid - 34, y: 0, width: 68, height: 23, rx: 4 }),
    s('path', { class: 'pole', d: `M${mid - 20} 23v7M${mid + 20} 23v7` }),
    s('text', { class: 'brush', x: mid, y: 16.5, 'text-anchor': 'middle', 'font-size': 16, fill: '#fff' }, 'かるた'),
    s('rect', { class: 'wall', x: wall.x, y: wall.y, width: wall.w, height: bottom + 44 - wall.y, rx: 6 }),
    s('rect', { class: 'door', x: mid - 19, y: bottom + 17, width: 38, height: 27, rx: 2 }),
    s('path', { class: 'door-line', d: `M${mid} ${bottom + 17}v27` }),
    s('rect', { class: 'sign', x: mid - 29, y: bottom + 11, width: 58, height: 7, rx: 2 }),
    s('path', { class: 'street-line', d: `M0 ${bottom + 45}H${wall.x + wall.w + 27}` }),
    floorsBy(st.set.order).map((_, i) => s('text', { class: 'tower-no', x: wall.x - 8, y: top + (SETS.length - 1 - i) * (cell.h + cell.gy) + cell.h - 4, 'text-anchor': 'end' }, String(i + 1))),
    s('path', { class: 'split', d: `M${wall.x} ${split}H${wall.x + wall.w}` }),
    windows(st, { x: left, y: top, ...cell }, (n, lv) => ({ class: `win w${lv}`, style: { '--set': setOf(n).color }, data: { n }, kids: s('title', null, `${jpOf(n)}: ${shortVi(n)} (${LEVEL[lv]})`) })),
  );
  svg.addEventListener('click', (e) => {
    const n = e.target.closest('[data-n]')?.dataset.n;
    if (n) onpick(Number(n));
  });
  return svg;
}
