// Màn hình "Nhật ký": tiến bộ từng động tác, 8 tuần của hop / HSPU / video, và lịch sử từng ngày.

import { state, actById } from '../store.js';
import { esc, num, dec, shortDate, dayLabel, addDays, diffDays } from '../util.js';
import { I } from '../icons.js';
import { weekHistory, weekTarget, bestSet, lastTest, streakWeeks, logTotal } from '../plan.js';
import { isManaged } from '../model.js';
import { programEnv, programWeekTarget, managedInfo } from '../progstate.js';
import { weekCtx, topHTML, acStyle, count, emptyState } from './common.js';
import { logRows } from '../activity.js';
import { openLogSheet, openQuickAdd } from '../logsheet.js';
import { SESSIONS } from '../program.js';
import { EX } from '../exercises.js';
import { progressOf, trainedEx, daySessions } from '../trainer-core.js';
import { thumbHTML } from '../fig/player.js';
import { sparkline } from '../chart.js';
import { openExSheet } from '../exsheet.js';
import { openDaySheet } from '../session.js';

let filter = 'all';
let days = 30;
let allMoves = false;
const FIRST = 8; // số động tác hiện trước khi bấm "Xem tất cả"

// Thứ tự trong danh sách tiến bộ; khởi động, giãn cơ và quay phim không có gì để so
const ORDER = ['planche', 'push', 'hand', 'break', 'core', 'pull', 'joint'];
const SKIP = new Set(['fstretch', 'footwork']);

/** Tiến bộ từng động tác: từ buổi đầu tới buổi gần nhất, đường qua các buổi, số tốt nhất. */
function progressRows() {
  const rows = trainedEx(state.days)
    .filter((ex) => ORDER.includes(EX[ex].group) && !SKIP.has(ex))
    .map((ex) => ({ ex, p: progressOf(ex, state.days) }))
    .filter((x) => x.p)
    .sort((a, b) => ORDER.indexOf(EX[a.ex].group) - ORDER.indexOf(EX[b.ex].group) || b.p.points.length - a.p.points.length);
  if (!rows.length) return '<div class="card prog-empty"><b>Chưa có buổi nào</b><p>Tập bằng nút <b>Tập</b> ở giữa thanh dưới: app tự ghi từng set, rồi vẽ tiến bộ của từng động tác ở đây.</p></div>';
  const shown = allMoves ? rows : rows.slice(0, FIRST);
  return `<div class="group prog">${shown
    .map(({ ex, p }) => {
      const first = p.points[0];
      const since = shortDate(first.date);
      const sub = p.points.length === 1 ? `buổi đầu ${since}` : p.last === first.value ? `${p.points.length} buổi từ ${since}` : `${dec(first.value)} → ${dec(p.last)} ${p.unit} từ ${since}`;
      return `<button type="button" class="row prog-row" data-ex="${esc(ex)}">${thumbHTML(ex, { cls: 'small' })}
        <span class="row-main"><span class="row-title">${esc(EX[ex].name)}</span><span class="row-sub">${esc(sub)}</span></span>
        ${sparkline(p.points.map((x) => x.value), { w: 58 })}
        <span class="prog-best"><b>${dec(p.best)}</b><small>${esc(p.unit)}</small></span></button>`;
    })
    .join('')}</div>${rows.length > FIRST ? `<button type="button" class="btn small block-center" data-act="all-moves">${allMoves ? 'Thu gọn' : `Xem cả ${rows.length} động tác`}</button>` : ''}`;
}

/** Các buổi đã tập theo phần dẫn: một dòng mỗi buổi, chạm để xem lại từng bài. */
const trainedRows = (d) =>
  daySessions(d.work).map((s) => {
    const name = SESSIONS[s.type]?.name || 'Buổi tập';
    const pct = s.sets ? Math.round((s.good / s.sets) * 100) : 0;
    return `<button type="button" class="row log-row" data-day="${d.id}">
      <span class="s-tile small t-${esc(s.type)}" aria-hidden="true">${esc(SESSIONS[s.type]?.short || '•')}</span>
      <span class="row-main"><span class="row-title">${esc(name)}</span><span class="row-sub">${s.moves} động tác${s.sets ? ` · đúng dáng ${pct}%` : ''}</span></span>
      <span class="row-value">${s.sets} <small>set</small></span></button>`;
  });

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

/** Câu tóm tắt: số buổi đã tập trong 28 ngày. */
function headline(today) {
  const from = addDays(today, -27);
  const n = state.days.filter((d) => d.id >= from && d.id <= today).reduce((x, d) => x + daySessions(d.work).length, 0);
  if (n) return `${n} buổi trong 4 tuần qua`;
  const last = state.logs[state.logs.length - 1];
  return last ? `Bản ghi gần nhất: ${diffDays(last.date, today) ? dayLabel(last.date, today).toLowerCase() : 'hôm nay'}` : 'Chưa có bản ghi nào';
}

export function renderJournal(root) {
  const ctx = weekCtx();
  const env = programEnv(ctx.today);
  const today = ctx.today;
  const used = new Set(state.logs.map((l) => l.activityId));
  const acts = state.activities.filter((a) => a.active || used.has(a.id));
  if (filter !== 'all' && !actById(filter)) filter = 'all';

  // Lịch sử, nhóm theo ngày: các buổi đã tập, rồi hop / HSPU / video đã ghi
  const from = addDays(today, -(days - 1));
  const byDay = new Map();
  const add = (date, html) => byDay.set(date, [...(byDay.get(date) || []), html]);
  let older = 0;
  if (filter === 'all') {
    for (const d of state.days) {
      const rows = trainedRows(d);
      if (!rows.length) continue;
      if (d.id < from) older++;
      else rows.forEach((html) => add(d.id, html));
    }
  }
  const mine = state.logs.filter((l) => filter === 'all' || l.activityId === filter);
  older += mine.filter((l) => l.date < from).length;
  for (const r of logRows(mine.filter((l) => l.date >= from), today, 'day')) add(r.date, r.html);
  const groups = [...byDay].map(([date, items]) => ({ date, items })).sort((a, b) => (a.date < b.date ? 1 : -1));

  const cards = acts.map((a) => historyCard(a, ctx, env)).join('');
  root.innerHTML = `
    ${topHTML({
      eyebrow: 'Nhật ký',
      title: 'Tiến bộ',
      sub: esc(headline(today)),
      tool: `<button type="button" class="top-btn" data-act="add">${I.plusSm}<span>Ghi</span></button>`,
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
      <section class="section"><div class="section-head"><h3>Từng động tác</h3><span class="muted small">số tốt nhất</span></div>${progressRows()}</section>
      ${cards ? `<section class="section"><div class="section-head"><h3>8 tuần gần nhất</h3></div>${cards}</section>` : ''}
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
            : emptyState('📒', older ? `Không có gì trong ${days} ngày qua` : 'Chưa có bản ghi nào', 'Bấm Tập để app dẫn và tự ghi, hoặc bấm Ghi ở góc trên để ghi tay hop, HSPU, video.')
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
    const dd = e.target.closest('[data-day]');
    if (dd) return openDaySheet(dd.dataset.day);
    const ex = e.target.closest('[data-ex]');
    if (ex) return openExSheet(ex.dataset.ex);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'add') return openQuickAdd();
    if (act === 'more') days += 30;
    else if (act === 'all-moves') allMoves = !allMoves;
    else return undefined;
    renderJournal(root);
  };
}
