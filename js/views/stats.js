// Màn hình Thống kê: tổng thu/chi, tỷ lệ tiết kiệm, cơ cấu, thiết yếu, theo ngày, so sánh tháng, ngân sách.

import { state, maps, catColor } from '../store.js';
import { esc, yen, pct, todayKey, diffDays, addDays, shortDate } from '../util.js';
import {
  periodFor, shiftPeriod, periodLabel, totals, categoryBreakdown, essentialSplit, history, dailySeries,
  sameDayComparison, budgetStatuses, planBudget, upcomingRecurring, periodDays,
} from '../finance.js';
import { donut, bindDonut, monthBars, dayBars, progress, splitBar } from '../charts.js';
import { nav, isDark, emptyState } from './common.js';
import { I } from '../icons.js';

let offset = 0;

export function renderStats(root) {
  const st = state.settings;
  const sd = st.monthStartDay;
  const today = todayKey();
  const cur = periodFor(today, sd);
  const p = shiftPeriod(cur, offset, sd);
  const isCurrent = offset === 0;
  const label = periodLabel(p, sd);
  const { cat } = maps();
  const dark = isDark();

  const tt = totals(state.transactions, p);
  const prev = totals(state.transactions, shiftPeriod(p, -1, sd));
  const bd = categoryBreakdown(state.transactions, p, 'expense');
  const prevBd = categoryBreakdown(state.transactions, shiftPeriod(p, -1, sd), 'expense');
  const prevMap = new Map(prevBd.rows.map((r) => [r.categoryId, r.amount]));
  const es = essentialSplit(state.transactions, p, cat);
  const hist = history(state.transactions, p, sd, 6);
  const daily = dailySeries(state.transactions, p);
  const th = (st.warnThreshold || 80) / 100;
  const budgets = budgetStatuses(state.categories, state.transactions, p, th);

  // Đường hạn mức trung bình/ngày (ngân sách chia đều)
  const upInc = isCurrent ? upcomingRecurring(state.recurring, today, p.end).filter((o) => o.rule.type === 'income').reduce((s, o) => s + o.amount, 0) : 0;
  const plan = planBudget(st, tt.income, upInc);
  const avgLine = plan && plan.budget > 0 ? Math.floor(plan.budget / periodDays(p)) : null;

  // Gộp danh mục nhỏ thành "Các mục khác" nếu quá 8 phần
  let segs = bd.rows.map((r) => {
    const c = cat.get(r.categoryId);
    return { id: r.categoryId, value: r.amount, share: r.share, color: catColor(c?.color || '#8e8e93', dark), label: c?.name || '?', icon: c?.icon || '•' };
  });
  if (segs.length > 8) {
    const rest = segs.slice(7);
    const v = rest.reduce((s, x) => s + x.value, 0);
    segs = [...segs.slice(0, 7), { id: null, value: v, share: v / bd.total, color: dark ? '#636366' : '#aeaeb2', label: `${rest.length} mục khác`, icon: '…' }];
  }

  const cmp = isCurrent ? sameDayComparison(state.transactions, p, sd, today) : null;
  const chg = (a, b) => (b > 0 ? (a - b) / b : null);
  const delta = (v, invert = false) => {
    if (v === null || !Number.isFinite(v)) return '';
    const up = v > 0;
    const good = invert ? !up : up;
    return `<span class="delta ${Math.abs(v) < 0.005 ? '' : good ? 'good' : 'bad'}">${up ? '▲' : '▼'} ${pct(Math.abs(v))}</span>`;
  };

  const avgExp = Math.round(hist.slice(0, -1).reduce((s, h) => s + h.expense, 0) / Math.max(1, hist.slice(0, -1).filter((h) => h.count).length));

  root.innerHTML = `
    <header class="page-head"><div><h1>Thống kê</h1></div></header>
    <div class="period-switch big">
      <button type="button" class="icon-btn" data-act="prev" aria-label="Tháng trước">${I.chevronL}</button>
      <div class="period-title"><b>${esc(label.title)}</b>${label.range ? `<span>${esc(label.range)}</span>` : ''}</div>
      <button type="button" class="icon-btn" data-act="next" aria-label="Tháng sau" ${isCurrent ? 'disabled' : ''}>${I.chevronR}</button>
    </div>

    <div class="tiles">
      <div class="tile"><span>Thu nhập</span><b class="pos">${yen(tt.income)}</b>${delta(chg(tt.income, prev.income))}</div>
      <div class="tile"><span>Chi tiêu</span><b>${yen(tt.expense)}</b>${delta(chg(tt.expense, prev.expense), true)}</div>
      <div class="tile"><span>Tiết kiệm</span><b class="${tt.net < 0 ? 'neg' : ''}">${yen(tt.net)}</b></div>
      <div class="tile"><span>Tỷ lệ tiết kiệm</span><b class="${tt.rate !== null && tt.rate < 0 ? 'neg' : ''}">${tt.rate === null ? '—' : pct(tt.rate)}</b>
        ${st.savingsTarget && st.expectedIncome ? `<small class="muted">Mục tiêu ${pct(st.savingsTarget / st.expectedIncome)}</small>` : ''}</div>
    </div>

    <section class="card">
      <div class="card-head"><h3>Cơ cấu chi tiêu</h3></div>
      ${bd.total ? `
        <div class="donut-wrap">${donut(segs, { total: bd.total })}</div>
        <div class="legend">
          ${segs.map((s, i) => {
            const pv = s.id ? prevMap.get(s.id) || 0 : 0;
            return `<button type="button" class="legend-row" data-i="${i}" ${s.id ? `data-cat="${esc(s.id)}"` : ''}>
              <span class="legend-dot" style="background:${esc(s.color)}"></span>
              <span class="legend-name">${esc(s.icon)} ${esc(s.label)}</span>
              <span class="legend-pct muted">${pct(s.share)}</span>
              <span class="legend-amt">${yen(s.value)}${s.id && pv ? delta(chg(s.value, pv), true) : ''}</span>
            </button>`;
          }).join('')}
        </div>` : emptyState('🍃', 'Chưa có chi tiêu', 'Tháng này chưa ghi khoản chi nào.')}
    </section>

    <section class="card">
      <div class="card-head"><h3>Thiết yếu và không thiết yếu</h3></div>
      ${splitBar(es.essential, es.other)}
      <div class="split-legend">
        <div><span class="legend-dot seg-a"></span><span>Thiết yếu</span><b>${yen(es.essential)}</b><span class="muted">${es.total ? pct(es.essential / es.total) : '—'}</span></div>
        <div><span class="legend-dot seg-b"></span><span>Không thiết yếu</span><b>${yen(es.other)}</b><span class="muted">${es.total ? pct(es.other / es.total) : '—'}</span></div>
      </div>
      <p class="hint">${es.other > 0 ? `Cắt giảm 20% chi không thiết yếu sẽ tiết kiệm thêm khoảng ${yen(es.other * 0.2)}/tháng.` : 'Đánh dấu danh mục thiết yếu trong Cài đặt → Danh mục.'}</p>
    </section>

    <section class="card">
      <div class="card-head"><h3>Chi tiêu theo ngày</h3>${avgLine ? '<span class="muted small">--- hạn mức trung bình</span>' : ''}</div>
      ${dayBars(daily, { avgLine, todayIndex: isCurrent ? diffDays(p.start, today) : -1, labels: daily.map((_, i) => shortDate(addDays(p.start, i))) })}
      <div class="axis-row muted small"><span>${shortDate(p.start)}</span><span>${shortDate(p.end)}</span></div>
      ${(() => {
        const days = isCurrent ? diffDays(p.start, today) + 1 : periodDays(p);
        const max = Math.max(...daily);
        const maxDay = daily.indexOf(max);
        return tt.expense ? `<div class="mini-kv"><span>Trung bình <b>${yen(tt.expense / days)}</b>/ngày</span><span>Cao nhất <b>${yen(max)}</b> (${shortDate(addDays(p.start, maxDay))})</span></div>` : '';
      })()}
    </section>

    <section class="card">
      <div class="card-head"><h3>So sánh 6 tháng</h3>
        <span class="legend-inline"><span><i class="legend-dot inc"></i>Thu</span><span><i class="legend-dot exp"></i>Chi</span></span></div>
      ${monthBars(hist.map((h, i) => ({ label: periodLabel(h.period, sd).short, expense: h.expense, income: h.income, current: i === hist.length - 1 })))}
      <div class="bar-caption" aria-live="polite"></div>
      <div class="mini-kv">
        ${avgExp ? `<span>Chi trung bình 5 tháng trước <b>${yen(avgExp)}</b></span>` : ''}
        ${cmp && cmp.change !== null ? `<span>So với cùng kỳ tháng trước (${cmp.days} ngày đầu): <b>${yen(cmp.current)}</b> vs ${yen(cmp.previous)} ${delta(cmp.change, true)}</span>` : ''}
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h3>Ngân sách danh mục</h3><button type="button" class="text-btn" data-act="budgets">Đặt</button></div>
      ${budgets.length ? budgets.map((b) => `
        <div class="budget-item" data-cat="${esc(b.category.id)}">
          <div class="alert-line"><span>${esc(b.category.icon)} ${esc(b.category.name)}</span>
            <span class="${b.status === 'over' ? 'neg' : b.status === 'warn' ? 'warn-text' : 'muted'}">${b.status === 'over' ? `Vượt ${yen(-b.left)}` : `Còn ${yen(b.left)}`}</span></div>
          ${progress(b.ratio, b.status, { thin: true })}
          <span class="muted small">${yen(b.spent)} / ${yen(b.budget)} · ${pct(b.ratio)}</span>
        </div>`).join('') : '<p class="hint">Chưa đặt ngân sách cho danh mục nào. Ví dụ: Ăn uống ¥40,000/tháng.</p>'}
    </section>`;

  if (bd.total) {
    const select = bindDonut(root.querySelector('.card'), segs, bd.total);
    root.querySelectorAll('.legend-row').forEach((r) =>
      r.addEventListener('click', (e) => {
        if (r.classList.contains('active') && r.dataset.cat) {
          e.stopPropagation();
          nav.go('transactions', { reset: true, categoryId: r.dataset.cat, type: 'expense', offset });
          return;
        }
        select(Number(r.dataset.i));
      }),
    );
    root.querySelector('.donut-wrap').insertAdjacentHTML('afterend', '<p class="hint center tap-hint">Chạm vào một mục để xem chi tiết, chạm lần nữa để mở danh sách</p>');
  }

  const caption = root.querySelector('.bar-caption');
  const showBar = (i) => {
    const h = hist[i];
    caption.innerHTML = `<b>${esc(periodLabel(h.period, sd).title)}</b> · Thu <span class="pos">${yen(h.income)}</span> · Chi ${yen(h.expense)} · Tiết kiệm <span class="${h.net < 0 ? 'neg' : ''}">${yen(h.net)}</span>`;
    root.querySelectorAll('.mbar').forEach((b, j) => b.classList.toggle('sel', j === i));
  };
  showBar(hist.length - 1);

  root.onclick = (e) => {
    const bar = e.target.closest('.mbar');
    if (bar) return showBar(Number(bar.dataset.i));
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'prev') {
      offset--;
      renderStats(root);
    } else if (act === 'next' && offset < 0) {
      offset++;
      renderStats(root);
    } else if (act === 'budgets') {
      import('../manage.js').then((m) => m.openCategoriesSheet('expense'));
    }
    const b = e.target.closest('.budget-item');
    if (b) nav.go('transactions', { reset: true, categoryId: b.dataset.cat, type: 'expense', offset });
  };
}
