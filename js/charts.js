// Biểu đồ tự vẽ bằng SVG/HTML (không dùng thư viện ngoài).

import { esc, yen, yenShort } from './util.js';

/**
 * Biểu đồ vòng (donut) cơ cấu chi tiêu.
 * segs: [{id, value, color, label}]  — đã sắp xếp giảm dần.
 */
export function donut(segs, { size = 200, thickness = 24, total = 0, centerLabel = 'Tổng chi' } = {}) {
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  const gap = segs.length > 1 ? 2.5 : 0; // khe 2px giữa các phần
  let offset = 0;
  const arcs = segs
    .map((s, i) => {
      const len = total ? (s.value / total) * C : 0;
      const dash = Math.max(0.01, len - gap);
      const el = `<circle class="donut-seg" data-i="${i}" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none"
        stroke="${esc(s.color)}" stroke-width="${thickness}" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}"><title>${esc(s.label)}: ${yen(s.value)}</title></circle>`;
      offset += len;
      return el;
    })
    .join('');
  return `<div class="donut" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Biểu đồ cơ cấu chi tiêu">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" class="donut-track" stroke-width="${thickness}"/>
      <g transform="rotate(-90 ${size / 2} ${size / 2})">${arcs}</g>
    </svg>
    <div class="donut-center"><span class="donut-label">${esc(centerLabel)}</span><span class="donut-value">${yen(total)}</span></div>
  </div>`;
}

/** Gắn tương tác chạm cho donut + danh sách chú giải. */
export function bindDonut(root, segs, total) {
  const label = root.querySelector('.donut-label');
  const value = root.querySelector('.donut-value');
  const defaultLabel = label?.textContent;
  let current = -1;
  const select = (i) => {
    current = current === i ? -1 : i;
    root.querySelectorAll('.donut-seg').forEach((el, j) => el.classList.toggle('dim', current >= 0 && j !== current));
    root.querySelectorAll('.legend-row').forEach((el, j) => el.classList.toggle('active', j === current));
    if (current < 0) {
      label.textContent = defaultLabel;
      value.textContent = yen(total);
    } else {
      const s = segs[current];
      label.textContent = s.label;
      value.textContent = yen(s.value);
    }
  };
  root.querySelectorAll('.donut-seg').forEach((el) => el.addEventListener('click', () => select(Number(el.dataset.i))));
  return select;
}

/**
 * Cột so sánh nhiều tháng: chi tiêu (và thu nhập).
 * items: [{label, expense, income, current}]
 */
export function monthBars(items) {
  const max = Math.max(1, ...items.map((x) => Math.max(x.expense, x.income)));
  const nice = niceMax(max);
  const h = (v) => `${Math.max(v > 0 ? 2 : 0, (v / nice) * 100).toFixed(1)}%`;
  return `<div class="mbars">
    <div class="mbars-grid" aria-hidden="true">
      <span data-v="${yenShort(nice)}"></span><span data-v="${yenShort(nice / 2)}"></span><span data-v="¥0"></span>
    </div>
    <div class="mbars-cols">
    ${items
      .map(
        (x, i) => `<button type="button" class="mbar ${x.current ? 'current' : ''}" data-i="${i}"
          aria-label="${esc(x.label)}: chi ${yen(x.expense)}, thu ${yen(x.income)}">
          <span class="mbar-pair">
            <span class="bar income" style="height:${h(x.income)}"></span>
            <span class="bar expense" style="height:${h(x.expense)}"></span>
          </span>
          <span class="mbar-label">${esc(x.label)}</span>
        </button>`,
      )
      .join('')}
    </div>
  </div>`;
}

/** Cột chi tiêu theo ngày, có đường hạn mức trung bình/ngày. */
export function dayBars(values, { avgLine = null, todayIndex = -1, labels = [] } = {}) {
  const max = Math.max(1, ...values, avgLine || 0);
  const nice = niceMax(max);
  const linePos = avgLine ? (avgLine / nice) * 100 : null;
  return `<div class="dbars">
    ${linePos !== null ? `<div class="dbars-line" style="bottom:${linePos.toFixed(1)}%"><span>${yenShort(avgLine)}/ngày</span></div>` : ''}
    ${values
      .map(
        (v, i) =>
          `<span class="dbar ${i === todayIndex ? 'today' : ''} ${i > todayIndex && todayIndex >= 0 ? 'future' : ''}" style="height:${Math.max(v > 0 ? 2 : 0, (v / nice) * 100).toFixed(1)}%" title="${esc(labels[i] || '')}: ${yen(v)}"></span>`,
      )
      .join('')}
  </div>`;
}

/** Thanh tiến độ. status: ok | warn | over */
export function progress(ratio, status = 'ok', { thin = false } = {}) {
  const w = Math.max(0, Math.min(1, ratio)) * 100;
  return `<div class="progress ${thin ? 'thin' : ''} ${status}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio * 100)}"><span style="width:${w.toFixed(1)}%"></span></div>`;
}

/** Thanh chia 2 phần (thiết yếu / không thiết yếu). */
export function splitBar(a, b, { aClass = 'seg-a', bClass = 'seg-b' } = {}) {
  const t = a + b;
  if (!t) return '<div class="split empty"></div>';
  const pa = (a / t) * 100;
  return `<div class="split">${a ? `<span class="${aClass}" style="width:${pa.toFixed(1)}%"></span>` : ''}${b ? `<span class="${bClass}" style="width:${(100 - pa).toFixed(1)}%"></span>` : ''}</div>`;
}

function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}
