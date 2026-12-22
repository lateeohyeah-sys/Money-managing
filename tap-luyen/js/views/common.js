// Thành phần hiển thị dùng chung giữa các màn hình.

import { state, activeActivities, actColor } from '../store.js';
import { esc, num, todayKey, weekday, WD_SHORT, WD_FULL } from '../util.js';
import { weekRange, weekDays, dayTotals, planWeek, setsText } from '../plan.js';
import { isManaged } from '../model.js';
import { I } from '../icons.js';

export const nav = {
  go: (_tab) => {},
  back: () => {},
};

export const isDark = () => document.documentElement.dataset.resolvedTheme === 'dark';
export const colorOf = (a) => actColor(a.color, isDark());

/** Màu chữ đọc rõ trên nền màu của bài (đen trên màu sáng, trắng trên màu đậm). */
export function onColor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const y = (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return y > 150 ? '#141416' : '#fff';
}
export const acStyle = (a) => `--ac:${esc(colorOf(a))};--on:${onColor(colorOf(a))}`;
export const unitOf = (a) => a.unit || (a.kind === 'count' ? 'lần' : 'cái');
export const count = (a, n) => `${num(n)} ${esc(unitOf(a))}`;

/** Phần còn phải làm, nói theo cách tập: "5 hiệp × 5" cho bài theo hiệp, "Còn 1 video" cho bài đếm số lượng. */
export const leftText = (a, n) => (a.kind === 'reps' ? setsText(n, a.perSet) : `Còn ${count(a, n)}`);

/** Ngày bắt đầu: ngày mở app lần đầu, hoặc sớm hơn nếu có bản ghi từ trước đó. */
export function startKey() {
  const c = state.settings.createdAt;
  let k = c && !Number.isNaN(Date.parse(c)) ? todayKey(new Date(c)) : null;
  for (const l of state.logs) if (!k || l.date < k) k = l.date;
  return k;
}

/** Kế hoạch tuần của các bài chia theo tuần (video nghe, bài tự thêm). Hop và HSPU theo lịch tập. */
export function weekCtx(today = todayKey()) {
  const ws = 1; // 2.0: tuần luôn bắt đầu Thứ hai, khớp lịch tập
  const range = weekRange(today, ws);
  const start = startKey();
  const items = activeActivities().filter((a) => !isManaged(a)).map((a) => {
    const totals = dayTotals(a, state.logs, range);
    return { a, totals, plan: planWeek(a, totals, range, today, start) };
  });
  return { today, range, ws, start, items };
}

/** Thứ tự ngày trong tuần theo ngày bắt đầu tuần (để hiện chip chọn ngày). */
export const dayOrder = (ws) => Array.from({ length: 7 }, (_, i) => (ws + i) % 7);

export const nextSession = (plan, today) => plan.plannedLeft.find((k) => k > today) || null;

/** Dải 7 ô cho 7 ngày: số đã làm, ngày tập / nghỉ, hôm nay. */
export function dayStrip({ a, totals, plan }, ctx, cls = '') {
  const cells = weekDays(ctx.range).map((k) => {
    const v = totals[k] || 0;
    const planned = plan.planned.includes(k);
    const past = k < ctx.today;
    const before = ctx.start && k < ctx.start;
    const c = [
      v > 0 ? 'has' : '',
      planned ? 'plan' : 'off',
      planned && past && v === 0 ? 'miss' : '',
      k === ctx.today ? 'today' : '',
    ].join(' ');
    const label = `${WD_FULL[weekday(k)]}: ${v > 0 ? count(a, v) : planned ? 'ngày tập' : before ? 'trước khi bắt đầu' : 'nghỉ'}`;
    return `<span class="day ${c}" title="${esc(label)}"><i>${WD_SHORT[weekday(k)]}</i><b>${v > 0 ? num(v) : planned ? '' : '·'}</b></span>`;
  });
  return `<div class="days ${cls}" style="${acStyle(a)}">${cells.join('')}</div>`;
}

/** Một câu ngắn nói tình trạng tuần của bài này. */
export function statusLine({ a, plan }, ctx) {
  const next = nextSession(plan, ctx.today);
  switch (plan.status) {
    case 'free':
      return plan.firstWeek && plan.fullTarget ? 'Tuần đầu không còn buổi tập — bắt đầu từ tuần sau' : 'Không đặt mục tiêu tuần';
    case 'done':
      return `Đủ mục tiêu tuần ✓${plan.done > plan.target ? ` (vượt ${count(a, plan.done - plan.target)})` : ''}`;
    case 'todo':
      return `Hôm nay còn ${count(a, plan.todayLeft)}${a.kind === 'reps' ? ` · ${setsText(plan.todayLeft, plan.perSet)}` : ''}`;
    case 'today-done':
      return `Xong phần hôm nay · tuần còn ${count(a, plan.weekLeft)}${next ? ` · buổi tới ${WD_SHORT[weekday(next)]}` : ''}`;
    case 'rest':
      return `Hôm nay nghỉ · còn ${count(a, plan.weekLeft)}${next ? ` · buổi tới ${WD_FULL[weekday(next)].toLowerCase()}` : ''}`;
    case 'missed':
      return `Tuần này thiếu ${count(a, plan.weekLeft)} — tuần sau làm tiếp, không cần bù`;
    default:
      return '';
  }
}

export function progress(pct, color, cls = '') {
  return `<div class="progress ${cls}"><span style="width:${Math.round(Math.min(1, Math.max(0, pct)) * 100)}%;background:${esc(color)}"></span></div>`;
}

/** Phần đầu màu đỏ của mỗi màn hình. tool: nút thêm bên cạnh nút Cài đặt. */
export function topHTML({ eyebrow = '', title, sub = '', right = '', body = '', cls = '', tool = '' }) {
  return `<header class="top ${cls}">
    <div class="top-in">
      <div class="top-line"><p class="eyebrow">${eyebrow}</p>${tool}<button type="button" class="top-ic" data-go="settings" aria-label="Cài đặt">${I.settings}</button></div>
      <div class="top-row">
        <div class="top-text">
          <h1 class="title">${title}</h1>
          ${sub ? `<p class="top-sub">${sub}</p>` : ''}
        </div>
        ${right}
      </div>
      ${body}
    </div>
  </header>`;
}

export function ring(pct, label, cls = '') {
  const p = Math.round(Math.min(1, Math.max(0, pct)) * 100);
  return `<div class="ring ${cls}" style="--p:${p}" role="img" aria-label="${esc(label)}: ${p}%"><b>${p}<small>%</small></b><span>${esc(label)}</span></div>`;
}

export function emptyState(emoji, title, text, actionHTML = '') {
  return `<div class="empty"><div class="empty-emoji">${emoji}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${actionHTML}</div>`;
}

export const isStandalone = () =>
  window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
