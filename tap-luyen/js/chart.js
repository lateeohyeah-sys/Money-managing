// Biểu đồ đường của một động tác qua các buổi tập. SVG vẽ tại máy, một đường, một trục.
// Chạm hoặc rê ngón tay để đọc từng buổi; mọi con số cũng có trong danh sách dưới biểu đồ.

import { esc, dec, shortDate, parseKey } from './util.js';

const f1 = (n) => Math.round(n * 10) / 10;
const dayNo = (k) => {
  const { y, m, d } = parseKey(k);
  return Date.UTC(y, m - 1, d) / 86400000;
};

/** Bước chia trục đẹp (1, 2, 5, 10…) để có tối đa `n` khoảng. */
export function niceStep(range, n = 3) {
  const raw = Math.max(range, 0.1) / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw - 1e-9) || 10 * p;
}

/** Trục đứng: [thấp, cao, các vạch]. Giây và số lần luôn tính từ 0; kg và cm thì bắt đầu gần số nhỏ nhất. */
export function axisOf(values, { zero = true, goal = null } = {}) {
  const all = goal == null ? values : [...values, goal];
  const max = Math.max(...all);
  const min = zero ? 0 : Math.min(...all);
  const step = zero ? Math.max(1, Math.ceil(niceStep(max))) : niceStep(Math.max(max - min, max * 0.2, 0.5));
  const lo = zero ? 0 : Math.max(0, Math.floor(min / step - 0.25) * step);
  const hi = Math.ceil(max / step + 0.15) * step;
  const ticks = [];
  for (let t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100);
  return { lo, hi, ticks };
}

/** Đường nhỏ cạnh con số: chỉ cho thấy hướng đi, không có chữ. */
export function sparkline(values, { w = 72, h = 30 } = {}) {
  const pts = values.slice(-12);
  if (pts.length < 2) return '';
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const x = (i) => 3 + (i * (w - 10)) / (pts.length - 1);
  const y = (v) => (hi === lo ? h / 2 : h - 6 - ((v - lo) / (hi - lo)) * (h - 12));
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${f1(x(i))} ${f1(y(v))}`).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${line}"/><circle cx="${f1(x(pts.length - 1))}" cy="${f1(y(pts[pts.length - 1]))}" r="4"/></svg>`;
}

/**
 * Biểu đồ lớn. points: [{ date, value, text }] cũ trước, mới sau; goal: { value, label } (không bắt buộc).
 */
export function mountTrend(host, { points, unit, goal = null, zero = true }) {
  const W = Math.max(260, Math.round(host.clientWidth || 326));
  const H = 178;
  const M = { l: 30, r: 16, t: 22, b: 24 };
  const vals = points.map((p) => p.value);
  const { lo, hi, ticks } = axisOf(vals, { zero, goal: goal?.value ?? null });
  const d0 = dayNo(points[0].date);
  const d1 = dayNo(points[points.length - 1].date);
  const X = points.map((p) => (d1 === d0 ? (M.l + W - M.r) / 2 : M.l + 8 + ((dayNo(p.date) - d0) / (d1 - d0)) * (W - M.l - M.r - 16)));
  const y = (v) => H - M.b - ((v - lo) / (hi - lo || 1)) * (H - M.t - M.b);
  const Y = vals.map(y);
  const line = X.map((x, i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(Y[i])}`).join('');
  const best = vals.reduce((b, v, i) => (v >= vals[b] ? i : b), 0);
  const last = points.length - 1;
  const every = points.length <= 14;
  const tag = (i) => `<text class="ch-v" x="${f1(Math.min(W - 14, X[i]))}" y="${f1(Y[i] - 10)}" text-anchor="${X[i] > W - 40 ? 'end' : 'middle'}">${esc(dec(vals[i]))}</text>`;
  const apart = Math.abs(X[best] - X[last]) > 30;
  const readOf = (i) => `<b>${esc(points[i].text)}</b><span>${esc(shortDate(points[i].date))}</span>`;
  const idle = `<b>Tốt nhất ${esc(dec(vals[best]))} ${esc(unit)}</b><span>${esc(shortDate(points[best].date))}</span>`;

  host.innerHTML = `<p class="ch-read" data-read>${idle}</p>
    <svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" tabindex="0" aria-label="${esc(`${points.length} buổi, từ ${dec(vals[0])} tới ${dec(vals[last])} ${unit}, tốt nhất ${dec(vals[best])} ${unit}`)}">
      ${ticks.map((t) => `<line class="ch-grid" x1="${M.l}" x2="${W - M.r}" y1="${f1(y(t))}" y2="${f1(y(t))}"/><text class="ch-t" x="${M.l - 6}" y="${f1(y(t) + 3.5)}" text-anchor="end">${esc(dec(t))}</text>`).join('')}
      <path class="ch-area" d="${line}L${f1(X[last])} ${f1(y(lo))}L${f1(X[0])} ${f1(y(lo))}Z"/>
      ${goal ? `<line class="ch-goal" x1="${M.l}" x2="${W - M.r}" y1="${f1(y(goal.value))}" y2="${f1(y(goal.value))}"/><text class="ch-t strong" x="${M.l + 4}" y="${f1(y(goal.value) - 5)}">${esc(goal.label)}</text>` : ''}
      <path class="ch-line" d="${line}"/>
      <line class="ch-cross" data-cross y1="${M.t - 6}" y2="${H - M.b}" x1="0" x2="0" visibility="hidden"/>
      ${X.map((x, i) => (every || i === last || i === best ? `<circle class="ch-dot" cx="${f1(x)}" cy="${f1(Y[i])}" r="4.5"/>` : '')).join('')}
      <circle class="ch-dot on" data-on r="6.5" cx="0" cy="0" visibility="hidden"/>
      ${tag(last)}${best !== last && apart ? tag(best) : ''}
      <text class="ch-t" x="${f1(Math.max(M.l, X[0] - 12))}" y="${H - 7}">${esc(shortDate(points[0].date))}</text>
      ${last ? `<text class="ch-t" x="${W - M.r}" y="${H - 7}" text-anchor="end">${esc(shortDate(points[last].date))}</text>` : ''}
    </svg>`;
  const svg = host.querySelector('svg');
  const read = host.querySelector('[data-read]');
  const cross = host.querySelector('[data-cross]');
  const dot = host.querySelector('[data-on]');
  let at = -1;
  const pick = (i) => {
    if (i === at) return;
    at = i;
    const on = i >= 0;
    cross.setAttribute('visibility', on ? 'visible' : 'hidden');
    dot.setAttribute('visibility', on ? 'visible' : 'hidden');
    read.innerHTML = on ? readOf(i) : idle;
    if (!on) return;
    cross.setAttribute('x1', f1(X[i]));
    cross.setAttribute('x2', f1(X[i]));
    dot.setAttribute('cx', f1(X[i]));
    dot.setAttribute('cy', f1(Y[i]));
  };
  const near = (e) => {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let b = 0;
    X.forEach((x, i) => {
      if (Math.abs(x - px) < Math.abs(X[b] - px)) b = i;
    });
    pick(b);
  };
  svg.addEventListener('pointerdown', near);
  svg.addEventListener('pointermove', near);
  svg.addEventListener('pointerleave', () => pick(-1));
  svg.addEventListener('pointercancel', () => pick(-1));
  svg.addEventListener('focus', () => at < 0 && pick(last));
  svg.addEventListener('blur', () => pick(-1));
  svg.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    pick(Math.max(0, Math.min(last, (at < 0 ? last : at) + d)));
  });
}
