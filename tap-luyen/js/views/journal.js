// Màn hình "Nhật ký": tiến bộ 8 tuần, kỷ lục, chuỗi tuần đạt, và lịch sử từng ngày.

import { state, actById } from '../store.js';
import { esc, num, shortDate, dayLabel, addDays } from '../util.js';
import { weekHistory, weekTarget, bestSet, lastTest, streakWeeks, logTotal } from '../plan.js';
import { isManaged } from '../model.js';
import { programEnv, programWeekTarget, managedInfo } from '../progstate.js';
import { weekCtx, topHTML, acStyle, count, emptyState } from './common.js';
import { logRow } from '../activity.js';
import { openLogSheet } from '../logsheet.js';

let filter = 'all';
let days = 30;

const kv = (label, value) => `<div class="kv"><span>${label}</span><b>${value}</b></div>`;

function historyCard(a, ctx, env) {
  const hist = weekHistory(a, state.logs, ctx.today, ctx.ws, 8);
  if (hist.every((h) => !h.done) && !(a.testable && lastTest(state.logs, a.id))) return '';
  const managed = isManaged(a);
  // Bài theo lịch tập: mục tiêu từng tuần theo lịch (tuần giảm tải ít hơn); bài khác: mục tiêu tuần bạn đặt.
  const goalOf = (h) => (managed ? programWeekTarget(a.id, h.range.start, env) : weekTarget(a, h.range, ctx.start));
  const goals = hist.map(goalOf);
  const target = managed ? goals[goals.length - 1] : a.weeklyTarget || 0;
  const top = Math.max(target, ...hist.map((h) => h.done), 1) * 1.2;
  const best = a.kind === 'reps' ? bestSet(state.logs, a.id) : null;
  const test = a.testable ? lastTest(state.logs, a.id) : null;
  const streak = target && !managed ? streakWeeks(a, state.logs, ctx.today, ctx.ws, ctx.start) : 0;
  const pct = (v) => `${Math.round((v / top) * 1000) / 10}%`;
  const label = managed ? (target ? `lịch tuần này ${count(a, target)}` : 'theo lịch tập') : target ? `mục tiêu ${count(a, target)}/tuần` : 'không đặt mục tiêu';
  return `<div class="card hist-card" style="${acStyle(a)}">
    <div class="card-head"><h3><span>${esc(a.icon)}</span>${esc(a.name)}</h3><span class="muted small">${label}</span></div>
    <div class="wbars" role="img" aria-label="${esc(`8 tuần gần nhất: ${hist.map((h) => h.done).join(', ')}`)}">
      ${target ? `<div class="wbars-line" style="bottom:${pct(target)}"><span>${num(target)}</span></div>` : ''}
      ${hist
        .map((h, i) => `<div class="wbar ${h.current ? 'cur' : ''} ${goals[i] && h.done && h.done >= goals[i] ? 'met' : ''}" style="--h:${h.done ? pct(h.done) : '0%'}">
          ${h.done ? `<span class="wbar-v">${num(h.done)}</span>` : ''}<span class="wbar-fill"></span></div>`)
        .join('')}
    </div>
    <div class="wbars-labels">${hist.map((h) => `<span class="${h.current ? 'cur' : ''}">${h.current ? 'Tuần này' : shortDate(h.range.start)}</span>`).join('')}</div>
    <div class="kv-row">
      ${best ? kv('Hiệp tốt nhất', count(a, best.reps)) : ''}
      ${a.testable ? kv('Kiểm tra gần nhất', test ? `${count(a, test.reps)} · ${shortDate(test.date)}` : 'chưa có') : ''}
      ${target && !managed ? kv('Chuỗi tuần đạt', `${streak} tuần`) : ''}
      ${managed ? kv('Tuần này', `${num(hist[hist.length - 1].done)}/${num(target)}`) : ''}
      ${a.kind === 'count' ? kv('Tổng cộng', count(a, state.logs.reduce((n, l) => (l.activityId === a.id ? n + logTotal(l) : n), 0))) : ''}
    </div>
  </div>`;
}

export function renderJournal(root) {
  const ctx = weekCtx();
  const env = programEnv(ctx.today);
  const today = ctx.today;
  const used = new Set(state.logs.map((l) => l.activityId));
  const acts = state.activities.filter((a) => a.active || used.has(a.id));
  if (filter !== 'all' && !actById(filter)) filter = 'all';

  // Lịch sử: mọi bản ghi, nhóm theo ngày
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
  entries.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.at.localeCompare(x.at)));
  const groups = [];
  for (const e of entries) {
    const g = groups[groups.length - 1];
    if (g && g.date === e.date) g.items.push(e.html);
    else groups.push({ date: e.date, items: [e.html] });
  }

  const cards = acts.map((a) => historyCard(a, ctx, env)).join('');
  root.innerHTML = `
    ${topHTML({
      eyebrow: 'Nhật ký',
      title: 'Tiến bộ',
      sub: `${num(state.logs.length)} bản ghi`,
      body: (() => {
        const chips = [
          ...state.activities
            .filter((a) => a.active && isManaged(a))
            .map((a) => {
              const w = managedInfo(a.id, ctx.today, env).week;
              return w.target || w.done ? `<span class="top-chip"><span>${esc(a.icon)}</span><b>${num(w.done)}</b>/${num(w.target)}</span>` : '';
            }),
          ...ctx.items.filter((i) => i.plan.target).map((i) => `<span class="top-chip"><span>${esc(i.a.icon)}</span><b>${num(i.plan.done)}</b>/${num(i.plan.target)}</span>`),
        ].filter(Boolean);
        return chips.length ? `<div class="top-chips">${chips.join('')}</div>` : '';
      })(),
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
    if (e.target.closest('[data-act="more"]')) {
      days += 30;
      renderJournal(root);
    }
  };
}
