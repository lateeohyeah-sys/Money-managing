// Sao kê thẻ tín dụng: mỗi kỳ (gọi theo tháng trừ tiền) có số tiền, ngày trừ, tài khoản trả và danh sách giao dịch.
// Thẻ chốt sổ cuối tháng — tiền dùng trong tháng được trừ vào ngày trả tiền của tháng sau.

import { state, maps, subscribe, saveTx, paymentNote, catColor } from './store.js';
import { esc, yen, todayKey, fullDate, shortDate, weekday, WD_FULL, WD_SHORT, diffDays, parseKey } from './util.js';
import { cardStatements, focusStatement, nextCardPayment, projectBalance, billingOf, stmtItemDate } from './finance.js';
import { openSheet, toast, pickFrom } from './ui.js';
import { openTxSheet } from './txsheet.js';
import { openAccountEditor } from './manage.js';
import { nav, isDark } from './views/common.js';
import { I } from './icons.js';

export const STATUS = {
  paid: { label: 'Đã thanh toán', cap: 'Đã thanh toán', short: 'đã trả' },
  due: { label: 'Đến hạn · chưa ghi khoản trả', cap: 'Số tiền phải trả', short: 'quá hạn' },
  fixed: { label: 'Đã chốt số tiền', cap: 'Số tiền thanh toán', short: 'đã chốt' },
  open: { label: 'Chưa chốt số tiền', cap: 'Số tiền tạm tính', short: 'chưa chốt' },
  current: { label: 'Tháng đang dùng', cap: 'Đã dùng đến nay', short: 'đang dùng' },
  future: { label: 'Kỳ sau', cap: 'Đã ghi cho kỳ này', short: 'kỳ sau' },
};

export const monthText = (m) => `${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
export const dueShort = (k) => `${WD_SHORT[weekday(k)]} ${shortDate(k)}`;

/** Sao kê của một thẻ theo dữ liệu hiện tại. */
export function statementsOf(a, today = todayKey()) {
  return cardStatements(a, state.transactions, maps().balances.get(a.id) || 0, today);
}

/**
 * Số dư dự kiến của tài khoản trả thẻ sau ngày `until`: số dư hiện tại + khoản định kỳ đến ngày đó
 * − mọi kỳ thẻ chưa trả (của các thẻ trừ từ tài khoản này) có ngày trừ trước đó.
 */
export function payFromProjection(payFrom, until, today = todayKey()) {
  const outflows = [];
  for (const a of state.accounts) {
    if (a.type !== 'credit' || billingOf(a).payFrom !== payFrom) continue;
    for (const s of statementsOf(a, today).list) if (s.status !== 'paid' && s.unpaid > 0) outflows.push({ date: s.due, amount: s.unpaid });
  }
  return projectBalance(payFrom, maps().balances.get(payFrom) || 0, state.recurring, today, until, outflows);
}

/** Kỳ sắp trừ tiền của thẻ đã cài lịch trả (cho Tổng quan). */
export function upcomingCardPayment(a, today = todayKey()) {
  if (a.type !== 'credit' || !a.billing) return null;
  return nextCardPayment(statementsOf(a, today).list);
}

const line = (k, v, cls = '') => `<div class="stmt-line ${cls}"><span>${k}</span><b>${v}</b></div>`;

function tabsHTML(list, selected) {
  return `<div class="stmt-tabs" role="tablist" aria-label="Các kỳ sao kê" data-nodrag>${list
    .map(
      (x) => `<button type="button" class="stmt-tab st-${x.status} ${x.month === selected ? 'on' : ''}" role="tab" aria-selected="${x.month === selected}" data-month="${x.month}">
        <span class="stmt-tab-m">Kỳ ${monthText(x.month)}</span><span class="stmt-tab-v">${yen(x.total)}</span></button>`,
    )
    .join('')}</div>`;
}

function itemRow(t) {
  const { cat, acc } = maps();
  const c = cat.get(t.categoryId);
  const d = parseKey(stmtItemDate(t));
  let kind;
  let amt = yen(t.amount);
  let cls = '';
  if (t.type === 'income') {
    kind = 'Hoàn tiền';
    amt = `−${yen(t.amount)}`;
    cls = 'income';
  } else if (t.type === 'transfer') kind = `Chuyển sang ${acc.get(t.toAccountId)?.name || '?'}`;
  else if (t.installment) kind = `Trả góp ${t.installment.index}/${t.installment.count} · tổng ${yen(t.installment.total)}`;
  else kind = 'Trả 1 lần';
  const xfer = t.type === 'transfer';
  const icon = xfer ? '⇄' : c?.icon || '•';
  const bg = xfer ? 'var(--gray-icon)' : catColor(c?.color || '#8e8e93', isDark());
  const title = t.note || (xfer ? 'Chuyển tiền' : c?.name || '');
  const sub = [t.note && !xfer ? c?.name : '', kind].filter(Boolean).join(' · ');
  return `<button type="button" class="tx-row stmt-row" data-tx="${esc(t.id)}">
    <span class="stmt-date"><b>${d.d}</b>/${d.m}</span>
    <span class="tx-icon ${xfer ? 'xfer' : ''}" style="--cc:${esc(bg)}">${esc(icon)}</span>
    <span class="tx-main"><span class="tx-title">${esc(title)}</span><span class="tx-sub">${t.installment ? '<span class="badge-inst">góp</span>' : ''}${esc(sub)}</span></span>
    <span class="tx-amt ${cls}">${amt}</span>
  </button>`;
}

function pageHTML(a, x, data, today) {
  const b = data.billing;
  const st = STATUS[x.status];
  const from = maps().acc.get(b.payFrom);
  const days = diffDays(today, x.due);
  const owing = x.status !== 'paid' && x.unpaid > 0;
  const when = !owing ? '' : days > 0 ? `còn ${days} ngày` : days === 0 ? 'trừ hôm nay' : `quá ${-days} ngày`;
  const lines = [
    line('Ngày trừ tiền', `${WD_FULL[weekday(x.due)]}, ${fullDate(x.due)}`),
    line('Trừ từ', from ? esc(from.name) : '<button type="button" class="link" data-act="settings">Chọn tài khoản</button>'),
    line('Tháng sử dụng', `${shortDate(x.usageStart)} – ${fullDate(x.usageEnd)}`),
  ];
  if (x.fixDate && ['open', 'current', 'future'].includes(x.status)) lines.push(line('Chốt số tiền', fullDate(x.fixDate)));
  if (x.paid > 0 && x.unpaid > 0) lines.push(line('Đã trả', yen(x.paid)), line('Còn phải trả', yen(x.unpaid), 'strong'));

  let proj = '';
  if (from && owing) {
    const after = payFromProjection(from.id, x.due, today);
    proj = `<div class="stmt-proj ${after < 0 ? 'bad' : ''}">
      <span>${esc(from.name)} sau khi trừ <small>(dự kiến)</small></span><b>${yen(after)}</b>
      <small class="stmt-proj-note">${after < 0 ? `Thiếu ${yen(-after)} — cần thêm tiền vào ${esc(from.name)} trước ${shortDate(x.due)}.` : 'Đã tính số dư hiện tại, các khoản định kỳ (lương, tiền nhà…) và các kỳ thẻ khác đến ngày trừ.'}</small>
    </div>`;
  }
  const pays = x.payments
    .map((t) => `<button type="button" class="stmt-pay" data-tx="${esc(t.id)}"><span class="stmt-pay-ic">✓</span><span>Đã trừ <b>${yen(t.amount)}</b> ngày ${fullDate(t.date)} từ ${esc(maps().acc.get(t.accountId)?.name || '?')}</span></button>`)
    .join('');
  const action = x.status === 'due'
    ? `<button type="button" class="btn primary block" data-act="record" data-month="${x.month}">Ghi khoản đã trả ${yen(x.unpaid)}</button>
       ${b.autoPay ? '' : '<p class="hint stmt-hint">Bật "Tự ghi khoản trả thẻ" trong Cài đặt để ứng dụng tự ghi vào ngày trừ tiền.</p>'}`
    : '';
  const leftover = data.leftover > 0
    ? `<p class="hint pad stmt-left">Dư nợ của thẻ trong ứng dụng nhiều hơn tổng các kỳ chưa trả <b>${yen(data.leftover)}</b> — có thể do khoản trả thẻ trước đây chưa được ghi. Có thể sửa ở <button type="button" class="link" data-act="settings">Cài đặt thẻ</button> → "Dư nợ hiện tại".</p>`
    : '';
  const items = x.items.length
    ? `<h4 class="group-title">${x.items.length} giao dịch</h4><div class="group tx-group">${x.items.map(itemRow).join('')}</div>`
    : '<div class="card empty-mini"><span>Chưa có giao dịch nào trong kỳ này.</span></div>';
  return `
    <section class="card stmt-sum st-${x.status}">
      <div class="stmt-top"><span class="stmt-badge">${esc(st.label)}</span><span class="muted small">${when}</span></div>
      <div class="stmt-cap">${st.cap}</div>
      <div class="stmt-amount">${yen(x.total)}</div>
      <div class="stmt-lines">${lines.join('')}</div>
      ${proj}${pays}${action}
    </section>
    ${leftover}
    ${items}
    <p class="hint pad stmt-foot">Thẻ chốt sổ cuối tháng; tiền dùng trong tháng được trừ vào ngày ${b.payDay} tháng sau (gặp thứ Bảy, Chủ nhật, ngày lễ thì sang ngày làm việc kế tiếp). Món trả góp: mỗi kỳ nằm ở một tháng.</p>
    <div class="sheet-actions"><button type="button" class="btn soft block" data-act="alltx">Tất cả giao dịch của thẻ</button></div>`;
}

/** Mở sao kê của thẻ. month: kỳ muốn xem ('YYYY-MM'); bỏ trống thì mở kỳ sắp trừ tiền. */
export function openStatementSheet(accountId, month = null) {
  let selected = month;
  let unsub = null;
  const a0 = maps().acc.get(accountId);
  const s = openSheet({
    title: a0?.name || 'Sao kê',
    className: 'sheet-list sheet-stmt',
    right: `<button type="button" class="icon-btn" data-act="settings" aria-label="Cài đặt thẻ">${I.sliders}</button>`,
    onClose: () => unsub?.(),
  });
  let list = [];

  const draw = (anim = '') => {
    const a = maps().acc.get(accountId);
    if (!a) return s.close();
    const today = todayKey();
    const data = statementsOf(a, today);
    list = data.list;
    if (!selected || !list.some((x) => x.month === selected)) selected = focusStatement(list)?.month;
    const cur = list.find((x) => x.month === selected);
    s.el.querySelector('.sheet-bar h2').textContent = a.name;
    const keepTop = s.body.scrollTop;
    s.body.innerHTML = `${tabsHTML(list, selected)}<div class="stmt-page ${anim}">${pageHTML(a, cur, data, today)}</div>`;
    const tabs = s.body.querySelector('.stmt-tabs');
    const on = tabs.querySelector('.on');
    if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
    if (!anim) s.body.scrollTop = keepTop;
  };

  const go = (dir) => {
    const i = list.findIndex((x) => x.month === selected);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    selected = list[j].month;
    s.body.scrollTop = 0;
    draw(dir > 0 ? 'from-right' : 'from-left');
  };

  async function record(m) {
    const a = maps().acc.get(accountId);
    const x = list.find((y) => y.month === m);
    if (!a || !x) return;
    let from = billingOf(a).payFrom;
    if (!maps().acc.get(from)) {
      from = await pickFrom({
        title: 'Trả từ tài khoản',
        items: state.accounts.filter((y) => y.type !== 'credit' && !y.archived).map((y) => ({ value: y.id, label: y.name, icon: y.icon })),
      });
      if (!from) return;
    }
    const today = todayKey();
    await saveTx({
      type: 'transfer', amount: x.unpaid, accountId: from, toAccountId: a.id, date: x.due < today ? x.due : today,
      note: paymentNote(a, x.month), stmt: x.month,
    });
    toast(`Đã ghi khoản trả ${yen(x.unpaid)}`);
  }

  s.el.addEventListener('click', (e) => {
    const tab = e.target.closest('.stmt-tab');
    if (tab) {
      if (tab.dataset.month === selected) return;
      const dir = tab.dataset.month > selected ? 'from-right' : 'from-left';
      selected = tab.dataset.month;
      s.body.scrollTop = 0;
      return draw(dir);
    }
    const t = e.target.closest('[data-tx]');
    if (t) return openTxSheet({ mode: 'edit', tx: state.transactions.find((x) => x.id === t.dataset.tx) });
    const btn = e.target.closest('[data-act]');
    const act = btn?.dataset.act;
    if (act === 'settings') openAccountEditor(maps().acc.get(accountId));
    else if (act === 'record') record(btn.dataset.month);
    else if (act === 'alltx') nav.go('transactions', { accountId });
  });

  // Vuốt ngang để chuyển kỳ
  let sx = 0;
  let sy = 0;
  let track = false;
  s.body.addEventListener('touchstart', (e) => {
    track = !e.target.closest('.stmt-tabs') && e.touches.length === 1;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  s.body.addEventListener('touchend', (e) => {
    if (!track) return;
    track = false;
    const p = e.changedTouches[0];
    const dx = p.clientX - sx;
    const dy = p.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  s.el.addEventListener('keydown', (e) => {
    if (e.target.closest('.stmt-tab') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
      s.body.querySelector('.stmt-tab.on')?.focus();
    }
  });

  draw();
  unsub = subscribe(() => draw());
  return s;
}
