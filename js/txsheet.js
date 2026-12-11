// Bảng thêm / sửa giao dịch và khoản định kỳ. Tối ưu: bấm + → gõ số → Lưu.

import { state, maps, saveTx, deleteTx, deleteTxs, saveRule, deleteRule, saveInstallmentPurchase, ACCOUNT_TYPES } from './store.js';
import { esc, yen, todayKey, dayLabel, pct, weekday, fullDate } from './util.js';
import { usageRank, periodFor, budgetStatuses, planBudget, totals, upcomingRecurring, installmentPlan, billingOf } from './finance.js';
import { openSheet, toast, confirmDialog, pickFrom, topSheet } from './ui.js';
import { AmountInput, keypadHTML, displayHTML } from './keypad.js';
import { I } from './icons.js';
import { openCategoryEditor } from './manage.js';

const TYPE_LABEL = { expense: 'Chi tiêu', income: 'Thu nhập', transfer: 'Chuyển tiền' };
const INST_COUNTS = [1, 2, 3, 5, 6, 10, 12, 15, 18, 20, 24, 30, 36];

/** Các kỳ cùng một món trả góp (cùng thẻ, ngày mua, tổng tiền, số kỳ). */
export function installmentSiblings(t) {
  const i = t?.installment;
  if (!i) return [];
  return state.transactions
    .filter((x) => x.accountId === t.accountId && x.installment && x.installment.purchaseDate === i.purchaseDate &&
      x.installment.total === i.total && x.installment.count === i.count)
    .sort((a, b) => a.installment.index - b.installment.index);
}

const stmtText = (m) => `${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
const FREQ_LABEL = { none: 'Không lặp', weekly: 'Hàng tuần', monthly: 'Hàng tháng', yearly: 'Hàng năm' };

const activeAccounts = (keepId) => state.accounts.filter((a) => !a.archived || a.id === keepId);

function defaultAccount(type) {
  const acc = activeAccounts();
  const last = state.settings.lastAccount?.[type];
  if (last && acc.some((a) => a.id === last)) return last;
  if (type === 'income') return (acc.find((a) => a.type === 'bank') || acc[0])?.id;
  return (acc.find((a) => a.type === 'cash') || acc[0])?.id;
}

function sortedCategories(kind, keepId) {
  const rank = usageRank(state.transactions, kind, 'categoryId', todayKey());
  return state.categories
    .filter((c) => c.kind === kind && (!c.archived || c.id === keepId))
    .map((c, i) => ({ c, i, n: rank.get(c.id) || 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.c);
}

function defaultCategory(kind) {
  const last = state.settings.lastCategory?.[kind];
  const list = sortedCategories(kind);
  if (last && list.some((c) => c.id === last)) return last;
  return list[0]?.id || null;
}

/**
 * mode: 'new' | 'edit' | 'rule'
 */
export function openTxSheet({ mode = 'new', tx = null, rule = null, type = null } = {}) {
  const src = mode === 'edit' ? tx : mode === 'rule' ? rule : null;
  const st = {
    type: src?.type || type || 'expense',
    accountId: src?.accountId,
    toAccountId: src?.toAccountId,
    categoryId: src?.categoryId,
    date: (mode === 'rule' ? src?.startDate : src?.date) || todayKey(),
    note: src?.note || '',
    repeat: mode === 'rule' ? src?.freq || 'monthly' : 'none',
    active: src ? src.active !== false : true,
    inst: 1, // số kỳ trả góp (chỉ khi thêm mới khoản chi bằng thẻ tín dụng)
  };
  if (!st.accountId) st.accountId = defaultAccount(st.type);
  if (st.type === 'transfer' && !st.toAccountId) pickDefaultTo();
  if (st.type !== 'transfer' && !st.categoryId) st.categoryId = defaultCategory(st.type);

  function pickDefaultTo() {
    const acc = activeAccounts();
    const last = state.settings.lastAccount?.transferTo;
    st.toAccountId = last && last !== st.accountId && acc.some((a) => a.id === last) ? last : acc.find((a) => a.id !== st.accountId)?.id;
  }

  const title = mode === 'rule' ? (rule ? 'Sửa khoản định kỳ' : 'Khoản định kỳ mới') : mode === 'edit' ? 'Sửa giao dịch' : 'Thêm giao dịch';
  const head = `<div class="tx-bar">
      <button type="button" class="icon-btn sheet-close" aria-label="Đóng">${I.close}</button>
      <div class="seg" role="tablist" aria-label="Loại giao dịch">
        ${['expense', 'income', 'transfer'].map((t) => `<button type="button" role="tab" data-txtype="${t}">${t === 'transfer' ? 'Chuyển' : TYPE_LABEL[t]}</button>`).join('')}
      </div>
      <span class="tx-bar-title">${mode === 'new' ? '' : esc(mode === 'rule' ? 'Định kỳ' : 'Sửa')}</span>
    </div>`;

  const body = `
    ${displayHTML()}
    <div class="tx-pick" data-nodrag></div>
    <div class="tx-meta" data-nodrag>
      <button type="button" class="chip" data-act="account"></button>
      <label class="chip date-chip"><span class="chip-ic">${I.calendar}</span><span class="date-label"></span>
        <input type="date" class="date-input" aria-label="${mode === 'rule' ? 'Ngày bắt đầu' : 'Ngày'}" required></label>
      ${mode === 'edit' ? (tx.recurringId ? `<span class="chip static"><span class="chip-ic">${I.repeat}</span>Định kỳ</span>` : '') : `<button type="button" class="chip" data-act="repeat"><span class="chip-ic">${I.repeat}</span><span class="repeat-label"></span></button>`}
      ${mode === 'new' ? `<button type="button" class="chip" data-act="inst" hidden><span class="chip-ic">${I.card}</span><span class="inst-label"></span></button>` : ''}
      ${mode === 'edit' && tx.installment ? `<span class="chip static"><span class="chip-ic">${I.card}</span>Trả góp ${tx.installment.index}/${tx.installment.count} · tổng ${yen(tx.installment.total)}</span>` : ''}
      ${mode === 'edit' && tx.stmt ? `<span class="chip static"><span class="chip-ic">${I.card}</span>Trả thẻ kỳ ${stmtText(tx.stmt)}</span>` : ''}
      ${mode === 'rule' && rule ? `<button type="button" class="chip" data-act="active"></button>` : ''}
    </div>
    <input type="text" class="tx-note field" placeholder="Ghi chú (không bắt buộc)" maxlength="200" enterkeyhint="done" autocomplete="off">
    ${keypadHTML()}
    <div class="sheet-actions tx-actions">
      ${mode !== 'new' ? `<button type="button" class="btn danger-soft" data-act="delete" aria-label="Xoá">${I.trash}</button>` : ''}
      <button type="button" class="btn primary block" data-act="save">Lưu</button>
    </div>`;

  const s = openSheet({ title, head, body, className: 'sheet-tx', onClose: () => document.removeEventListener('keydown', onKey) });
  const $ = (q) => s.el.querySelector(q);
  const input = new AmountInput({
    display: $('.amount-display'),
    keypad: $('.keypad'),
    initial: src ? String(src.amount) : '',
  });
  const noteEl = $('.tx-note');
  noteEl.value = st.note;
  const dateInput = $('.date-input');
  dateInput.value = st.date;

  // ----- Hiển thị -----
  function renderType() {
    s.el.querySelectorAll('[data-txtype]').forEach((b) => {
      b.classList.toggle('on', b.dataset.txtype === st.type);
      b.setAttribute('aria-selected', String(b.dataset.txtype === st.type));
    });
    s.el.dataset.type = st.type;
    renderPick();
    renderMeta();
  }

  function accLabel(id) {
    const a = maps().acc.get(id);
    return a ? `<span class="chip-emoji">${esc(a.icon)}</span><span class="chip-text">${esc(a.name)}</span>` : '<span class="chip-text">Chọn tài khoản</span>';
  }

  function renderPick() {
    const box = $('.tx-pick');
    if (st.type === 'transfer') {
      box.className = 'tx-pick transfer';
      box.innerHTML = `
        <div class="xfer">
          <button type="button" class="xfer-acc" data-act="from"><span class="xfer-cap">Từ</span>${accLabel(st.accountId)}</button>
          <button type="button" class="icon-btn xfer-swap" data-act="swap" aria-label="Đảo chiều">${I.arrowRight}</button>
          <button type="button" class="xfer-acc" data-act="to"><span class="xfer-cap">Đến</span>${accLabel(st.toAccountId)}</button>
        </div>
        <p class="hint">Chuyển giữa các tài khoản của bạn (rút ATM, nạp Suica, trả thẻ tín dụng) — không tính là thu hay chi.</p>`;
      return;
    }
    box.className = 'tx-pick cats';
    const cats = sortedCategories(st.type, st.categoryId);
    box.innerHTML = `<div class="cat-scroll" role="radiogroup" aria-label="Danh mục">
      ${cats
        .map(
          (c) => `<button type="button" class="cat-chip ${c.id === st.categoryId ? 'on' : ''}" role="radio" aria-checked="${c.id === st.categoryId}" data-cat="${esc(c.id)}">
            <span class="cat-emoji">${esc(c.icon)}</span><span>${esc(c.name)}</span></button>`,
        )
        .join('')}
      <button type="button" class="cat-chip add" data-act="newcat"><span class="cat-emoji">＋</span><span>Thêm</span></button>
    </div>`;
  }

  function renderMeta() {
    const accBtn = $('[data-act="account"]');
    accBtn.hidden = st.type === 'transfer';
    accBtn.innerHTML = accLabel(st.accountId);
    $('.date-label').textContent = (mode === 'rule' ? 'Từ ' : '') + dayLabel(st.date);
    const inst = $('[data-act="inst"]');
    if (inst) {
      const can = canInstallment();
      if (!can) st.inst = 1;
      inst.hidden = !can || st.repeat !== 'none';
      $('.inst-label').textContent = st.inst > 1 ? `Trả góp ${st.inst} kỳ` : 'Trả 1 lần';
      inst.classList.toggle('on', st.inst > 1);
    }
    const rep = $('.repeat-label');
    if (rep) {
      rep.textContent = FREQ_LABEL[st.repeat];
      $('[data-act="repeat"]').classList.toggle('on', st.repeat !== 'none');
      $('[data-act="repeat"]').hidden = st.inst > 1;
    }
    const act = $('[data-act="active"]');
    if (act) {
      act.textContent = st.active ? '● Đang bật' : '○ Tạm dừng';
      act.classList.toggle('on', st.active);
    }
  }

  function canInstallment() {
    return mode === 'new' && st.type === 'expense' && maps().acc.get(st.accountId)?.type === 'credit';
  }

  // ----- Sự kiện -----
  s.el.addEventListener('click', async (e) => {
    const typeBtn = e.target.closest('[data-txtype]');
    if (typeBtn) {
      const t = typeBtn.dataset.txtype;
      if (t === st.type) return;
      st.type = t;
      if (t === 'transfer') {
        if (!st.toAccountId || st.toAccountId === st.accountId) pickDefaultTo();
      } else {
        const cat = maps().cat.get(st.categoryId);
        if (!cat || cat.kind !== t) st.categoryId = defaultCategory(t);
        if (mode === 'new') st.accountId = defaultAccount(t);
      }
      renderType();
      return;
    }
    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) {
      st.categoryId = catBtn.dataset.cat;
      s.el.querySelectorAll('.cat-chip').forEach((b) => {
        const on = b.dataset.cat === st.categoryId;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', String(on));
      });
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'account' || act === 'from' || act === 'to') {
      const key = act === 'to' ? 'toAccountId' : 'accountId';
      const v = await pickFrom({
        title: act === 'to' ? 'Đến tài khoản' : act === 'from' ? 'Từ tài khoản' : 'Tài khoản',
        selected: st[key],
        items: activeAccounts(st[key]).map((a) => ({
          value: a.id, label: a.name, icon: a.icon, sub: `${ACCOUNT_TYPES[a.type]?.label || ''} · ${yen(maps().balances.get(a.id) || 0)}`,
        })),
      });
      if (v) {
        st[key] = v;
        if (st.type === 'transfer' && st.accountId === st.toAccountId) {
          if (key === 'accountId') pickDefaultTo();
          else st.accountId = activeAccounts().find((a) => a.id !== v)?.id;
        }
        renderPick();
        renderMeta();
      }
    } else if (act === 'swap') {
      [st.accountId, st.toAccountId] = [st.toAccountId, st.accountId];
      renderPick();
    } else if (act === 'repeat') {
      const opts = mode === 'rule' ? ['weekly', 'monthly', 'yearly'] : ['none', 'weekly', 'monthly', 'yearly'];
      const v = await pickFrom({
        title: 'Lặp lại',
        selected: st.repeat,
        items: opts.map((o) => ({ value: o, label: FREQ_LABEL[o], sub: repeatHint(o, st.date) })),
        footer: '<p class="hint pad">Khoản định kỳ (tiền nhà, lương, thuê bao…) sẽ tự được ghi vào ngày đến hạn và được trừ trước khi tính hạn mức mỗi ngày.</p>',
      });
      if (v) {
        st.repeat = v;
        renderMeta();
      }
    } else if (act === 'inst') {
      const r = input.result();
      const total = r.ok ? r.value : 0;
      const payDay = billingOf(maps().acc.get(st.accountId)).payDay;
      const v = await pickFrom({
        title: 'Cách trả',
        selected: st.inst,
        items: INST_COUNTS.map((n) => {
          if (n === 1) return { value: 1, label: 'Trả 1 lần', sub: 'Trừ hết vào kỳ tháng sau' };
          const plan = total > 0 ? installmentPlan(total, n, st.date, payDay) : null;
          return {
            value: n,
            label: `Trả góp ${n} kỳ`,
            sub: plan ? `${n} × ${yen(plan[n - 1].amount)} · từ ${fullDate(plan[0].date)}${n > 2 ? ' · chưa gồm phí' : ''}` : 'Nhập số tiền trước để xem mỗi kỳ',
          };
        }),
        footer: '<p class="hint pad">Mỗi kỳ được ghi là một khoản chi vào đúng ngày thẻ trừ tiền và được tính là chi cố định của tháng đó. Trả góp từ 3 kỳ thường có phí — muốn tính cả phí thì nhập tổng số tiền phải trả.</p>',
      });
      if (v) {
        st.inst = v;
        if (v > 1) st.repeat = 'none';
        renderMeta();
      }
    } else if (act === 'active') {
      st.active = !st.active;
      renderMeta();
    } else if (act === 'newcat') {
      const c = await openCategoryEditor(null, st.type);
      if (c) {
        st.categoryId = c.id;
        renderPick();
      }
    } else if (act === 'save') save();
    else if (act === 'delete') remove();
  });

  dateInput.addEventListener('change', () => {
    if (dateInput.value) st.date = dateInput.value;
    else dateInput.value = st.date;
    renderMeta();
  });
  noteEl.addEventListener('focus', () => s.el.classList.add('typing'));
  noteEl.addEventListener('blur', () => setTimeout(() => s.el.classList.remove('typing'), 120));
  noteEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') noteEl.blur();
  });

  function onKey(e) {
    if (document.activeElement === noteEl || e.target.closest?.('.alert-wrap')) return;
    if (topSheet() !== s) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    } else input.handleKey(e);
  }
  document.addEventListener('keydown', onKey);

  // ----- Lưu / xoá -----
  async function save() {
    const r = input.result();
    if (!r.ok) {
      input.shake();
      input.exprEl.textContent = r.error;
      input.exprEl.classList.add('error');
      return;
    }
    if (st.type === 'transfer') {
      if (!st.accountId || !st.toAccountId || st.accountId === st.toAccountId) return toast('Chọn hai tài khoản khác nhau', { type: 'warn' });
    } else if (!maps().cat.get(st.categoryId)) return toast('Hãy chọn danh mục', { type: 'warn' });
    if (!maps().acc.get(st.accountId)) return toast('Hãy chọn tài khoản', { type: 'warn' });

    const data = {
      type: st.type, amount: r.value, accountId: st.accountId, toAccountId: st.toAccountId,
      categoryId: st.categoryId, note: noteEl.value,
    };
    try {
      if (mode === 'rule' || (mode === 'new' && st.repeat !== 'none')) {
        const saved = await saveRule({
          ...data, id: rule?.id, freq: st.repeat, startDate: st.date, active: st.active,
          lastPosted: rule ? undefined : null, endDate: rule?.endDate || null,
        });
        s.close();
        const posted = state.transactions.filter((t) => t.recurringId === saved.id).length;
        toast(rule ? 'Đã cập nhật khoản định kỳ' : posted ? `Đã tạo khoản định kỳ và ghi ${posted} giao dịch` : 'Đã tạo khoản định kỳ');
        return;
      }
      if (mode === 'new' && st.inst > 1 && canInstallment()) {
        const parts = await saveInstallmentPurchase({ ...data, date: st.date }, st.inst);
        s.close();
        toast(`Đã lưu trả góp ${parts.length} kỳ · ${yen(parts[0].amount)}/kỳ`, {
          action: 'Hoàn tác', onAction: () => deleteTxs(parts.map((t) => t.id)), duration: 4000,
        });
        return;
      }
      const saved = await saveTx({
        ...data, id: tx?.id, date: st.date, recurringId: tx?.recurringId, createdAt: tx?.createdAt,
        installment: tx?.installment, stmt: tx?.stmt,
      });
      s.close();
      const warn = budgetWarning(saved);
      const msg = `${mode === 'edit' ? 'Đã cập nhật' : 'Đã lưu'} ${yen(saved.amount)}${warn ? ' · ' + warn : ''}`;
      if (mode === 'new') toast(msg, { type: warn ? 'warn' : '', action: 'Hoàn tác', onAction: () => deleteTx(saved.id), duration: warn ? 5000 : 3200 });
      else toast(msg, { type: warn ? 'warn' : '' });
    } catch (err) {
      console.error(err);
      toast('Không lưu được: ' + (err?.message || 'lỗi lưu trữ'), { type: 'error' });
    }
  }

  async function remove() {
    if (mode === 'rule') {
      const ok = await confirmDialog({
        title: 'Xoá khoản định kỳ?',
        message: 'Các giao dịch đã ghi trước đây vẫn được giữ lại. Từ nay sẽ không tự ghi nữa.',
        confirmText: 'Xoá', destructive: true,
      });
      if (!ok) return;
      await deleteRule(rule.id);
      s.close();
      toast('Đã xoá khoản định kỳ');
      return;
    }
    const parts = installmentSiblings(tx);
    if (parts.length > 1) {
      const v = await confirmDialog({
        title: 'Xoá món trả góp?',
        message: `${tx.note || 'Món trả góp'} · tổng ${yen(tx.installment.total)} · ${tx.installment.count} kỳ, mua ngày ${fullDate(tx.installment.purchaseDate)}`,
        confirmText: `Xoá cả ${parts.length} kỳ`, altText: `Chỉ xoá kỳ ${tx.installment.index}`, destructive: true,
      });
      if (!v) return;
      const gone = v === 'alt' ? [tx] : parts;
      const backups = gone.map((t) => ({ ...t }));
      await deleteTxs(gone.map((t) => t.id));
      s.close();
      toast(gone.length > 1 ? `Đã xoá ${gone.length} kỳ trả góp` : 'Đã xoá kỳ trả góp', {
        action: 'Hoàn tác',
        onAction: async () => {
          for (const b of backups) await saveTx(b);
        },
      });
      return;
    }
    const ok = await confirmDialog({
      title: 'Xoá giao dịch này?',
      message: `${TYPE_LABEL[tx.type]} ${yen(tx.amount)} · ${dayLabel(tx.date)}`,
      confirmText: 'Xoá', destructive: true,
    });
    if (!ok) return;
    const backup = { ...tx };
    await deleteTx(tx.id);
    s.close();
    toast('Đã xoá giao dịch', { action: 'Hoàn tác', onAction: () => saveTx(backup) });
  }

  renderType();
  return s;
}

function repeatHint(freq, date) {
  const d = Number(date.slice(8, 10));
  const m = Number(date.slice(5, 7));
  const wd = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][weekday(date)];
  if (freq === 'weekly') return `Mỗi ${wd}`;
  if (freq === 'monthly') return `Ngày ${d} mỗi tháng${d > 28 ? ' (tháng ngắn: ngày cuối tháng)' : ''}`;
  if (freq === 'yearly') return `Ngày ${d}/${m} mỗi năm`;
  return 'Chỉ ghi một lần';
}

/** Trả về câu cảnh báo nếu giao dịch vừa lưu làm gần/vượt ngân sách. */
function budgetWarning(t) {
  if (t.type !== 'expense') return '';
  const today = todayKey();
  const p = periodFor(today, state.settings.monthStartDay);
  if (t.date < p.start || t.date > p.end) return '';
  const th = (state.settings.warnThreshold || 80) / 100;
  const cat = maps().cat.get(t.categoryId);
  if (cat?.budget > 0) {
    const st = budgetStatuses([cat], state.transactions, p, th)[0];
    if (st.status === 'over') return `${cat.name} vượt ngân sách ${yen(-st.left)}`;
    if (st.status === 'warn') return `${cat.name} đã dùng ${pct(st.ratio)} ngân sách`;
  }
  const tt = totals(state.transactions, p);
  const up = upcomingRecurring(state.recurring, today, p.end);
  const plan = planBudget(state.settings, tt.income, up.filter((o) => o.rule.type === 'income').reduce((s, o) => s + o.amount, 0));
  if (plan && plan.budget > 0) {
    const ratio = tt.expense / plan.budget;
    if (ratio > 1) return 'Đã vượt ngân sách tháng';
    if (ratio >= th) return `Đã dùng ${pct(ratio)} ngân sách tháng`;
  }
  return '';
}
