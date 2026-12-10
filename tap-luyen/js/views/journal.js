// Màn hình "Nhật ký": tiến bộ 8 tuần, kỷ lục, chuỗi tuần đạt, và lịch sử từng ngày.

import { state, actById } from '../store.js';
import { esc, num, shortDate, dayLabel, addDays } from '../util.js';
import { weekHistory, weekTarget, bestSet, lastTest, streakWeeks } from '../plan.js';
import { weekCtx, topHTML, acStyle, count, emptyState } from './common.js';
import { logRow, videoRow } from '../activity.js';
import { openLogSheet } from '../logsheet.js';
import { openVideoSheet } from '../videosheet.js';

let filter = 'all';
let days = 30;

const kv = (label, value) => `<div class="kv"><span>${label}</span><b>${value}</b></div>`;

function historyCard(a, ctx) {
  const hist = weekHistory(a, state.logs, state.videos, ctx.today, ctx.ws, 8);
  if (hist.every((h) => !h.done) && !(a.testable && lastTest(state.logs, a.id))) return '';
  const target = a.weeklyTarget || 0;
  const top = Math.max(target, ...hist.map((h) => h.done), 1) * 1.2;
  const best = a.kind === 'reps' ? bestSet(state.logs, a.id) : null;
  const test = a.testable ? lastTest(state.logs, a.id) : null;
  const streak = target ? streakWeeks(a, state.logs, state.videos, ctx.today, ctx.ws, ctx.start) : 0;
  const pct = (v) => `${Math.round((v / top) * 1000) / 10}%`;
  return `<div class="card hist-card" style="${acStyle(a)}">
    <div class="card-head"><h3><span>${esc(a.icon)}</span>${esc(a.name)}</h3><span class="muted small">${target ? `mục tiêu ${count(a, target)}/tuần` : 'không đặt mục tiêu'}</span></div>
    <div class="wbars" role="img" aria-label="${esc(`8 tuần gần nhất: ${hist.map((h) => h.done).join(', ')}`)}">
      ${target ? `<div class="wbars-line" style="bottom:${pct(target)}"><span>${num(target)}</span></div>` : ''}
      ${hist
        .map((h) => `<div class="wbar ${h.current ? 'cur' : ''} ${target && h.done && h.done >= weekTarget(a, h.range, ctx.start) ? 'met' : ''}" style="--h:${h.done ? pct(h.done) : '0%'}">
          ${h.done ? `<span class="wbar-v">${num(h.done)}</span>` : ''}<span class="wbar-fill"></span></div>`)
        .join('')}
    </div>
    <div class="wbars-labels">${hist.map((h) => `<span class="${h.current ? 'cur' : ''}">${h.current ? 'Tuần này' : shortDate(h.range.start)}</span>`).join('')}</div>
    <div class="kv-row">
      ${best ? kv('Hiệp tốt nhất', count(a, best.reps)) : ''}
      ${a.testable ? kv('Kiểm tra gần nhất', test ? `${count(a, test.reps)} · ${shortDate(test.date)}` : 'chưa có') : ''}
      ${target ? kv('Chuỗi tuần đạt', `${streak} tuần`) : ''}
      ${a.kind === 'video' ? kv('Tổng đã nghe', `${state.videos.filter((v) => v.activityId === a.id && v.doneDate).length} video`) : ''}
    </div>
  </div>`;
}

export function renderJournal(root) {
  const ctx = weekCtx();
  const today = ctx.today;
  const used = new Set([...state.logs.map((l) => l.activityId), ...state.videos.map((v) => v.activityId)]);
  const acts = state.activities.filter((a) => a.active || used.has(a.id));
  if (filter !== 'all' && !actById(filter)) filter = 'all';

  // Lịch sử: bản ghi tập + video đã xong, nhóm theo ngày
  const from = addDays(today, -(days - 1));
  const entries = [];
  let older = 0;
  for (const l of state.logs) {
    if (filter !== 'all' && l.activityId !== filter) continue;
    const a = actById(l.activityId);
    if (!a) continue;
    if (l.date < from) {
      older++;
      continue;
    }
    entries.push({ date: l.date, at: l.createdAt || '', html: logRow(l, a, today, 'day') });
  }
  for (const v of state.videos) {
    if (!v.doneDate || (filter !== 'all' && v.activityId !== filter)) continue;
    if (v.doneDate < from) {
      older++;
      continue;
    }
    entries.push({ date: v.doneDate, at: v.createdAt || '', html: videoRow(v, today) });
  }
  entries.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.at.localeCompare(x.at)));
  const groups = [];
  for (const e of entries) {
    const g = groups[groups.length - 1];
    if (g && g.date === e.date) g.items.push(e.html);
    else groups.push({ date: e.date, items: [e.html] });
  }

  const totalDone = state.videos.filter((v) => v.doneDate).length;
  const cards = acts.map((a) => historyCard(a, ctx)).join('');
  root.innerHTML = `
    ${topHTML({
      eyebrow: 'Nhật ký',
      title: 'Tiến bộ',
      sub: `${num(state.logs.length)} bản ghi tập · ${num(totalDone)} video đã nghe`,
      body: ctx.items.length
        ? `<div class="top-chips">${ctx.items
            .filter((i) => i.plan.target)
            .map((i) => `<span class="top-chip"><span>${esc(i.a.icon)}</span><b>${num(i.plan.done)}</b>/${num(i.plan.target)}</span>`)
            .join('')}</div>`
        : '',
    })}
    <div class="body">
      <section class="section"><div class="section-head"><h3>8 tuần gần nhất</h3></div>${cards || '<p class="hint">Biểu đồ từng bài sẽ hiện ở đây sau buổi tập đầu tiên.</p>'}</section>
      <section class="section">
        <div class="section-head"><h3>Lịch sử</h3></div>
        <div class="chip-row" role="group" aria-label="Lọc theo bài">
          <button type="button" class="chip ${filter === 'all' ? 'on' : ''}" data-filter="all">Tất cả</button>
          ${acts.map((a) => `<button type="button" class="chip ${filter === a.id ? 'on' : ''}" data-filter="${esc(a.id)}"><span>${esc(a.icon)}</span>${esc(a.name)}</button>`).join('')}
        </div>
        ${
          groups.length
            ? groups
                .map((g) => `<div class="day-group"><div class="day-head"><span>${esc(dayLabel(g.date, today))}</span><span>${g.items.length} mục</span></div>
                  <div class="group">${g.items.join('')}</div></div>`)
                .join('')
            : emptyState('📒', older ? `Không có gì trong ${days} ngày qua` : 'Chưa có bản ghi nào', 'Ghi lại sau mỗi buổi tập bằng nút + ở giữa thanh dưới.')
        }
        ${older ? `<button type="button" class="btn block" data-act="more">Xem thêm 30 ngày</button>` : ''}
      </section>
    </div>`;

  root.onclick = (e) => {
    const f = e.target.closest('[data-filter]');
    if (f) {
      filter = f.dataset.filter;
      days = 30;
      renderJournal(root);
      return;
    }
    const lg = e.target.closest('[data-log]');
    if (lg) {
      const log = state.logs.find((l) => l.id === lg.dataset.log);
      if (log) openLogSheet({ log });
      return;
    }
    const vd = e.target.closest('[data-video]');
    if (vd) {
      const v = state.videos.find((x) => x.id === vd.dataset.video);
      if (v) openVideoSheet(v);
      return;
    }
    if (e.target.closest('[data-act="more"]')) {
      days += 30;
      renderJournal(root);
    }
  };
}
