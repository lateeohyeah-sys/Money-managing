// Màn hình Tổng quan: hạn mức hôm nay, tình hình tháng, dự báo, cảnh báo, tài khoản, mục tiêu.

import { state, maps, setSettings } from '../store.js';
import { esc, yen, pct, todayKey, diffDays, shortDate, dayLabel } from '../util.js';
import {
  periodFor, periodLabel, totals, upcomingRecurring, planBudget, dailyPlan, forecast, budgetStatuses, goalProgress, netWorth,
} from '../finance.js';
import { progress } from '../charts.js';
import { openSheet, animateNumber } from '../ui.js';
import { openTxSheet } from '../txsheet.js';
import { openPlanSheet, openAccountsSheet, openGoalEditor, openGoalsSheet } from '../manage.js';
import { txRow, walletCard, nav, isDark } from './common.js';
import { catColor } from '../store.js';
import { I } from '../icons.js';
import { backupNow } from './settings.js';
import { openStatementSheet, upcomingCardPayment, payFromProjection, STATUS, dueShort } from '../statement.js';
import { billingOf } from '../finance.js';

/** Tính toàn bộ số liệu của kỳ hiện tại. */
export function currentSnapshot() {
  const st = state.settings;
  const today = todayKey();
  const p = periodFor(today, st.monthStartDay);
  const { cat } = maps();
  const tt = totals(state.transactions, p);
  const up = upcomingRecurring(state.recurring, today, p.end);
  const upInc = up.filter((o) => o.rule.type === 'income').reduce((s, o) => s + o.amount, 0);
  const plan = planBudget(st, tt.income, upInc);
  const dp = plan ? dailyPlan({ budget: plan.budget, period: p, today, txs: state.transactions, rules: state.recurring, catMap: cat }) : null;
  const fc = forecast({ settings: st, period: p, today, txs: state.transactions, rules: state.recurring, catMap: cat });
  const th = (st.warnThreshold || 80) / 100;
  const alerts = budgetStatuses(state.categories, state.transactions, p, th).filter((x) => x.status !== 'ok');
  return { st, today, p, tt, up, plan, dp, fc, th, alerts };
}

function heroHTML(s) {
  const { dp, plan, p, st } = s;
  if (!plan) {
    return `<section class="hero hero-empty" data-act="plan">
      <div class="hero-top"><span class="hero-cap">Mỗi ngày nên tiêu bao nhiêu?</span></div>
      <div class="hero-msg">Nhập thu nhập và số tiền muốn tiết kiệm — ứng dụng sẽ tự tính hạn mức mỗi ngày.</div>
      <span class="hero-btn">Đặt kế hoạch tháng ${I.chevron}</span>
    </section>`;
  }
  let cls = 'ok';
  let cap = 'Hôm nay còn được tiêu';
  let amount = dp.todayLeft;
  let prefix = '';
  if (dp.overBudget) {
    cls = 'over';
    cap = 'Đã vượt ngân sách tháng';
    amount = -dp.freeLeft;
    prefix = '−';
  } else if (dp.todayLeft < 0) {
    cls = 'warn';
    cap = 'Hôm nay đã tiêu quá hạn mức';
    amount = -dp.todayLeft;
    prefix = '−';
  } else if (dp.todayAllowance > 0 && dp.todayLeft / dp.todayAllowance < 0.25) cls = 'low';
  const ratio = dp.todayAllowance > 0 ? dp.spentToday / dp.todayAllowance : dp.spentToday > 0 ? 1 : 0;
  const foot = dp.perDayAfter === null
    ? 'Hôm nay là ngày cuối của tháng'
    : dp.overBudget
      ? `Tiết kiệm dự kiến sẽ hụt ${yen(-dp.freeLeft)} so với mục tiêu ${yen(st.savingsTarget)}`
      : `Từ mai: <b>${yen(dp.perDayAfter)}</b>/ngày · còn ${dp.daysLeft - 1} ngày`;
  return `<section class="hero hero-${cls}" data-act="explain" role="button" tabindex="0" aria-label="Xem cách tính">
    <div class="hero-top"><span class="hero-cap">${cap}</span><span class="hero-pill">${esc(periodLabel(p, st.monthStartDay).short)} · còn ${dp.daysLeft} ngày</span></div>
    <div class="hero-amount"><span class="hero-prefix">${prefix}</span><span data-hero data-value="${amount}">${yen(amount)}</span></div>
    <div class="hero-bar">${progress(ratio, ratio > 1 ? 'over' : 'ok', { thin: true })}</div>
    <div class="hero-row"><span>Đã tiêu hôm nay <b>${yen(dp.spentToday)}</b></span><span>Hạn mức <b>${yen(dp.todayAllowance)}</b></span></div>
    <div class="hero-foot"><span>${foot}</span><span class="hero-info">${I.info}</span></div>
  </section>`;
}

function monthCardHTML(s) {
  const { tt, plan, dp, fc, p, st, up } = s;
  const label = periodLabel(p, st.monthStartDay);
  const budget = plan?.budget ?? 0;
  const ratio = budget > 0 ? tt.expense / budget : 0;
  const status = !plan ? 'ok' : ratio > 1 ? 'over' : ratio >= s.th ? 'warn' : 'ok';
  const upExp = up.filter((o) => o.rule.type === 'expense');
  const target = st.savingsTarget || 0;
  let fcCls = 'good';
  let fcTitle = `Cuối tháng dự kiến còn ${yen(fc.projectedLeft)}`;
  let fcSub = '';
  if (fc.projectedIncome <= 0) {
    fcCls = 'neutral';
    fcTitle = `Dự kiến chi cả tháng ${yen(fc.projectedSpend)}`;
    fcSub = 'Ghi thu nhập hoặc đặt thu nhập dự kiến để dự báo số tiền còn lại.';
  } else if (fc.projectedLeft < 0) {
    fcCls = 'bad';
    fcTitle = `Cuối tháng dự kiến thiếu ${yen(-fc.projectedLeft)}`;
    fcSub = `Theo tốc độ ${yen(fc.pace)}/ngày, chi tiêu sẽ vượt thu nhập.`;
  } else if (target > 0 && fc.projectedLeft < target) {
    fcCls = 'mid';
    fcSub = `Hụt ${yen(target - fc.projectedLeft)} so với mục tiêu tiết kiệm ${yen(target)}.`;
  } else if (target > 0) {
    fcSub = `Đúng hướng — vượt mục tiêu tiết kiệm ${yen(fc.projectedLeft - target)}.`;
  } else fcSub = `Theo tốc độ chi tiêu hiện tại ${yen(fc.pace)}/ngày.`;
  const fcIcon = { good: '✓', mid: '!', bad: '!', neutral: '≈' }[fcCls];
  return `<section class="card">
    <div class="card-head"><h3>${esc(label.title)}</h3>${label.range ? `<span class="muted">${esc(label.range)}</span>` : ''}</div>
    <div class="spent-line"><span class="num-xl">${yen(tt.expense)}</span>${plan ? `<span class="muted">/ ${yen(budget)}</span>` : '<span class="muted">đã chi</span>'}</div>
    ${plan ? progress(ratio, status) : ''}
    ${plan ? `<div class="spent-cap muted">${budget > 0 ? `Đã dùng ${pct(ratio)} ngân sách · còn ${yen(dp.remaining)}` : 'Ngân sách bằng 0 — hãy xem lại kế hoạch'}</div>` : ''}
    <div class="kv-grid">
      <div class="kv"><span>Thu nhập</span><b class="pos">${yen(tt.income)}</b></div>
      <div class="kv"><span>Tiết kiệm được</span><b class="${tt.net < 0 ? 'neg' : ''}">${yen(tt.net)}</b></div>
      <div class="kv"><span>Tốc độ chi</span><b>${yen(fc.pace)}<small>/ngày</small></b></div>
      <div class="kv"><span>Cố định sắp tới</span><b>${yen(upExp.reduce((a, o) => a + o.amount, 0))}</b></div>
    </div>
    <div class="forecast ${fcCls}">
      <span class="fc-icon" aria-hidden="true">${fcIcon}</span>
      <span class="fc-text"><b>${fcTitle}</b>${fcSub ? `<span>${fcSub}</span>` : ''}</span>
    </div>
    ${upExp.length ? `<div class="upcoming">${upExp.slice(0, 3).map((o) => upcomingItem(o)).join('')}${upExp.length > 3 ? `<span class="muted small">+${upExp.length - 3} khoản khác</span>` : ''}</div>` : ''}
  </section>`;
}

function upcomingItem(o) {
  const { cat } = maps();
  const c = cat.get(o.rule.categoryId);
  return `<div class="up-item"><span class="up-date">${shortDate(o.date)}</span><span class="up-name">${esc(c?.icon || '')} ${esc(o.rule.note || c?.name || '')}</span><span class="up-amt">${yen(o.amount)}</span></div>`;
}

function alertsHTML(s) {
  if (!s.alerts.length) return '';
  return `<section class="card alerts">
    <div class="card-head"><h3><span class="warn-ic">${I.warn}</span> Cảnh báo ngân sách</h3></div>
    ${s.alerts
      .map(
        (a) => `<div class="alert-item" data-cat="${esc(a.category.id)}">
          <div class="alert-line"><span>${esc(a.category.icon)} ${esc(a.category.name)}</span>
            <span class="${a.status === 'over' ? 'neg' : 'warn-text'}">${a.status === 'over' ? `Vượt ${yen(-a.left)}` : `Còn ${yen(a.left)}`}</span></div>
          ${progress(a.ratio, a.status, { thin: true })}
          <span class="muted small">${yen(a.spent)} / ${yen(a.budget)} · ${pct(a.ratio)} — ${a.status === 'over' ? 'đã vượt' : 'sắp chạm'} ngân sách</span>
        </div>`,
      )
      .join('')}
  </section>`;
}

/** Các thẻ tín dụng sắp bị trừ tiền: số tiền, ngày trừ, tài khoản trả và số dư dự kiến sau khi trừ. */
function cardPaymentsHTML(s) {
  const { acc } = maps();
  const rows = [];
  for (const a of state.accounts) {
    if (a.archived) continue;
    const x = upcomingCardPayment(a, s.today);
    if (!x) continue;
    const from = acc.get(billingOf(a).payFrom);
    const after = from && x.status !== 'due' ? payFromProjection(from.id, x.due, s.today) : null;
    const sub = x.status === 'due'
      ? '<span class="neg">Đến hạn — chưa ghi khoản trả</span>'
      : `Trừ ${esc(dueShort(x.due))} · ${STATUS[x.status].short}`;
    rows.push(`<button type="button" class="row card-pay" data-stmt="${esc(a.id)}">
      <span class="row-icon" style="background:${esc(a.color)}">${esc(a.icon)}</span>
      <span class="row-main"><span class="row-title">${esc(a.name)}</span><span class="row-sub">${sub}</span>
        ${after !== null && after < 0 ? `<span class="row-sub neg">${esc(from.name)} có thể thiếu ${yen(-after)}</span>` : ''}</span>
      <span class="row-value strong-val">${yen(x.unpaid)}</span><span class="row-chev">${I.chevron}</span>
    </button>`);
  }
  if (!rows.length) return '';
  return `<section class="section">
    <div class="section-head"><h3>Thanh toán thẻ</h3></div>
    <div class="group">${rows.join('')}</div>
  </section>`;
}

function accountsHTML(today) {
  const { balances } = maps();
  const list = state.accounts.filter((a) => !a.archived);
  return `<section class="section">
    <div class="section-head"><h3>Tài khoản</h3><button type="button" class="text-btn" data-act="accounts">Quản lý</button></div>
    <div class="networth"><span class="muted">Tổng tài sản ròng</span><b>${yen(netWorth(state.accounts, balances))}</b></div>
    <div class="wallet-scroll">${list.map((a) => walletCard(a, balances.get(a.id) || 0, upcomingCardPayment(a, today))).join('')}</div>
  </section>`;
}

function goalsHTML(today) {
  const { balances } = maps();
  if (!state.goals.length) {
    return `<section class="section">
      <div class="section-head"><h3>Mục tiêu tiết kiệm</h3></div>
      <button type="button" class="card add-card" data-act="addgoal"><span class="add-ic">${I.target}</span><span><b>Thêm mục tiêu</b><span class="muted">vd. vé về Việt Nam, quỹ khẩn cấp…</span></span></button>
    </section>`;
  }
  return `<section class="section">
    <div class="section-head"><h3>Mục tiêu tiết kiệm</h3><button type="button" class="text-btn" data-act="goals">Tất cả</button></div>
    <div class="goal-grid">
      ${state.goals
        .slice(0, 4)
        .map((g) => {
          const gp = goalProgress(g, balances, today);
          return `<button type="button" class="goal-card" data-goal="${esc(g.id)}">
            <span class="goal-ring" style="--p:${(gp.ratio * 100).toFixed(1)};--gc:${esc(catColor(g.color, isDark()))}"><span>${esc(g.icon)}</span></span>
            <span class="goal-name">${esc(g.name)}</span>
            <span class="goal-amt">${yen(gp.saved)} <small>/ ${yen(g.target)}</small></span>
            <span class="goal-sub muted">${gp.done ? '🎉 Đã đạt' : gp.perMonth ? `${yen(gp.perMonth)}/tháng` : pct(gp.ratio)}</span>
          </button>`;
        })
        .join('')}
    </div>
  </section>`;
}

function recentHTML() {
  const list = state.transactions.slice(0, 5);
  return `<section class="section">
    <div class="section-head"><h3>Gần đây</h3>${list.length ? '<button type="button" class="text-btn" data-act="alltx">Xem tất cả</button>' : ''}</div>
    ${list.length ? `<div class="group tx-group">${list.map(txRow).join('')}</div>` : `<div class="card empty-mini"><span>Chưa có giao dịch nào.</span><button type="button" class="btn primary small" data-act="add">${I.plus} Thêm giao dịch đầu tiên</button></div>`}
  </section>`;
}

function welcomeHTML() {
  if (state.transactions.length || state.settings.expectedIncome || state.settings.savingsTarget) return '';
  return `<section class="card welcome">
    <h3>Chào mừng đến Ví Yên 👋</h3>
    <ol>
      <li><button type="button" class="link" data-act="plan">Đặt thu nhập và mục tiêu tiết kiệm</button></li>
      <li><button type="button" class="link" data-act="accounts">Nhập số dư các tài khoản</button></li>
      <li>Bấm nút <b>＋</b> mỗi khi tiêu tiền — chỉ mất vài giây</li>
    </ol>
    <p class="muted small">${I.shield} Dữ liệu chỉ lưu trên iPhone này, không gửi đi đâu.</p>
  </section>`;
}

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

function installHintHTML() {
  if (!isIOS() || isStandalone() || state.settings.installHintDismissed) return '';
  return `<section class="card install">
    <button type="button" class="icon-btn install-x" data-act="dismiss-install" aria-label="Ẩn gợi ý">${I.close}</button>
    <h3>📲 Cài Ví Yên lên màn hình chính</h3>
    <ol>
      <li>Bấm nút <b>Chia sẻ</b> <span class="share-ic" aria-hidden="true">⬆︎</span> ở thanh dưới của Safari</li>
      <li>Chọn <b>Thêm vào MH chính</b> (Add to Home Screen)</li>
      <li>Mở ứng dụng từ icon mới — dùng được cả khi không có mạng</li>
    </ol>
    <p class="muted small">⚠️ Dữ liệu nhập trong Safari và trong ứng dụng ở màn hình chính được lưu riêng. Hãy cài trước rồi mới nhập dữ liệu (hoặc sao lưu rồi khôi phục).</p>
  </section>`;
}

function backupBanner() {
  const last = state.settings.lastBackupAt;
  if (state.transactions.length < 15) return '';
  const days = last ? diffDays(last.slice(0, 10), todayKey()) : Infinity;
  if (days < 14) return '';
  return `<div class="banner">
    <span>${I.download}</span>
    <span class="banner-text"><b>${last ? `Đã ${days} ngày chưa sao lưu` : 'Bạn chưa sao lưu lần nào'}</b><span>Dữ liệu chỉ có trên máy này.</span></span>
    <button type="button" class="btn small primary" data-act="backup">Sao lưu</button>
  </div>`;
}

export function renderOverview(root) {
  const s = currentSnapshot();
  const prevHero = root.querySelector('[data-hero]');
  const prevValue = prevHero ? Number(prevHero.dataset.value) : null;
  root.innerHTML = `
    <header class="page-head">
      <div><p class="eyebrow">${esc(dayLabel(s.today))}, ${esc(shortDate(s.today))}</p><h1>Tổng quan</h1></div>
    </header>
    ${installHintHTML()}
    ${welcomeHTML()}
    ${heroHTML(s)}
    ${backupBanner()}
    ${alertsHTML(s)}
    ${monthCardHTML(s)}
    ${cardPaymentsHTML(s)}
    ${accountsHTML(s.today)}
    ${goalsHTML(s.today)}
    ${recentHTML()}`;
  const hero = root.querySelector('[data-hero]');
  if (hero && prevValue !== null && Number.isFinite(prevValue)) {
    const to = Number(hero.dataset.value);
    hero.dataset.value = String(prevValue);
    animateNumber(hero, to, yen);
  }
  root.onclick = (e) => {
    const t = e.target.closest('[data-tx]');
    if (t) return openTxSheet({ mode: 'edit', tx: state.transactions.find((x) => x.id === t.dataset.tx) });
    const stmt = e.target.closest('[data-stmt]');
    if (stmt) return openStatementSheet(stmt.dataset.stmt);
    const acc = e.target.closest('[data-acc]');
    if (acc) {
      // Thẻ tín dụng: mở sao kê; tài khoản khác: danh sách giao dịch
      if (maps().acc.get(acc.dataset.acc)?.type === 'credit') return openStatementSheet(acc.dataset.acc);
      return nav.go('transactions', { accountId: acc.dataset.acc });
    }
    const g = e.target.closest('[data-goal]');
    if (g) return openGoalEditor(state.goals.find((x) => x.id === g.dataset.goal));
    const c = e.target.closest('[data-cat]');
    if (c) return nav.go('transactions', { categoryId: c.dataset.cat, type: 'expense' });
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'plan') openPlanSheet();
    else if (act === 'explain') openExplain();
    else if (act === 'accounts') openAccountsSheet();
    else if (act === 'addgoal') openGoalEditor(null);
    else if (act === 'goals') openGoalsSheet();
    else if (act === 'alltx') nav.go('transactions', { reset: true });
    else if (act === 'add') openTxSheet();
    else if (act === 'backup') backupNow();
    else if (act === 'dismiss-install') setSettings({ installHintDismissed: true });
  };
  root.onkeydown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act="explain"]')) {
      e.preventDefault();
      openExplain();
    }
  };
}

/** Giải thích cách tính hạn mức — minh bạch từng con số. */
function openExplain() {
  const s = currentSnapshot();
  const { dp, plan, st } = s;
  const line = (label, value, cls = '') => `<div class="calc-line ${cls}"><span>${label}</span><b>${value}</b></div>`;
  const sheet = openSheet({
    title: 'Cách tính hạn mức',
    className: 'sheet-list',
    body: `
      <div class="calc card">
        ${line(plan.source === 'plan' ? 'Thu nhập dự kiến' : 'Thu nhập thực tế tháng này', yen(plan.incomeBasis))}
        ${line('− Mục tiêu tiết kiệm', yen(st.savingsTarget || 0))}
        ${line('= Ngân sách chi tiêu', yen(plan.budget), 'sum')}
        ${line('− Chi cố định đã trả tháng này', yen(dp.fixedPosted))}
        ${line(`− Chi cố định sắp tới (${dp.upcomingList.length} khoản)`, yen(dp.upcomingFixed))}
        ${line('− Chi tiêu hằng ngày trước hôm nay', yen(dp.spentBefore))}
        ${dp.committedFuture ? line('− Chi đã ghi cho ngày tới', yen(dp.committedFuture)) : ''}
        ${line('= Còn lại cho chi tiêu hằng ngày', yen(dp.dailyBase), 'sum')}
        ${line(`÷ ${dp.daysLeft} ngày còn lại (gồm hôm nay)`, `${yen(dp.todayAllowance)}/ngày`, 'sum strong')}
      </div>
      <div class="calc card">
        ${line('Hạn mức hôm nay', yen(dp.todayAllowance))}
        ${line('− Đã tiêu hôm nay (trừ khoản cố định)', yen(dp.spentToday))}
        ${line('= Hôm nay còn được tiêu', yen(dp.todayLeft), 'sum strong')}
        ${dp.perDayAfter !== null ? line(`Từ mai (${dp.daysLeft - 1} ngày)`, `${yen(dp.perDayAfter)}/ngày`, 'sum') : ''}
      </div>
      ${dp.upcomingList.length ? `<h4 class="group-title">Khoản cố định sắp tới</h4><div class="group pad-box">${dp.upcomingList.map(upcomingItem).join('')}</div>` : ''}
      <p class="hint pad">Mỗi khi bạn ghi một khoản chi, các con số được tính lại ngay. Tiêu ít hơn hạn mức hôm nay thì những ngày sau được tiêu nhiều hơn, và ngược lại. Khoản cố định (tiền nhà, điện nước, thuê bao, khoản định kỳ) được trừ thẳng vào ngân sách tháng nên không làm "vượt hạn mức hôm nay".</p>
      <div class="sheet-actions"><button type="button" class="btn soft block" data-act="plan">Sửa kế hoạch tháng</button></div>`,
  });
  sheet.body.querySelector('[data-act="plan"]').addEventListener('click', () => openPlanSheet());
}
