// Các bảng quản lý: kế hoạch tháng, tài khoản, danh mục, khoản định kỳ, mục tiêu, quyền riêng tư.

import {
  state, maps, subscribe, setSettings, saveAccount, deleteAccount, isAccountUsed, saveCategory, deleteCategory,
  isCategoryUsed, saveGoal, deleteGoal, PALETTE, CARD_COLORS, ACCOUNT_TYPES, catColor, postDueCardPayments,
} from './store.js';
import { esc, yen, todayKey, fullDate, shortDate, pct } from './util.js';
import {
  periodFor, periodDays, nextOccurrence, goalProgress, totals, upcomingRecurring, planBudget, billingOf, lastSettledMonth,
} from './finance.js';
import { openStatementSheet, upcomingCardPayment, dueShort } from './statement.js';
import { openSheet, toast, confirmDialog, pickFrom } from './ui.js';
import { pickAmount } from './keypad.js';
import { I } from './icons.js';
import { openTxSheet } from './txsheet.js';
import { progress } from './charts.js';

const isDark = () => document.documentElement.dataset.resolvedTheme === 'dark';

const EXP_EMOJI = ['🍜', '🍙', '🍱', '☕', '🍺', '🛒', '🚃', '🚌', '🚕', '✈️', '🏠', '💡', '💧', '🔥', '📱', '💻', '🛍️', '👕', '💄', '💊', '🏥', '📚', '🎓', '🎮', '🎬', '🎵', '🏋️', '🐶', '🎁', '💇', '🧾', '📦', '💸', '👶', '🚲', '⛽'];
const INC_EMOJI = ['💴', '💼', '🎁', '💰', '📈', '🏦', '🧧', '💵', '🪙', '🏆'];
const ACC_EMOJI = ['💴', '🏦', '💳', '🚃', '🐷', '👛', '🏧', '🪙', '📱', '💼'];
const GOAL_EMOJI = ['🎯', '✈️', '🏠', '🎓', '💍', '🚗', '💻', '📱', '🏖️', '🛟', '👶', '🎁'];

// ---------- Mảnh giao diện dùng chung ----------
const row = ({ icon = '', iconBg = '', title, sub = '', value = '', act = '', id = '', chevron = true, cls = '' }) => `
  <button type="button" class="row ${cls}" ${act ? `data-act="${act}"` : ''} ${id ? `data-id="${esc(id)}"` : ''}>
    ${icon ? `<span class="row-icon" ${iconBg ? `style="background:${esc(iconBg)}"` : ''}>${icon}</span>` : ''}
    <span class="row-main"><span class="row-title">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>
    ${value ? `<span class="row-value">${value}</span>` : ''}
    ${chevron ? `<span class="row-chev">${I.chevron}</span>` : ''}
  </button>`;

const toggleRow = (label, name, checked, sub = '') => `
  <label class="row toggle-row">
    <span class="row-main"><span class="row-title">${esc(label)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>
    <span class="switch"><input type="checkbox" role="switch" name="${name}" ${checked ? 'checked' : ''}><span></span></span>
  </label>`;

const emojiPicker = (current, list) => `
  <div class="emoji-pick">
    <input class="field emoji-input" name="icon" value="${esc(current)}" maxlength="8" aria-label="Biểu tượng (emoji)" autocomplete="off">
    <div class="emoji-grid">${list.map((e) => `<button type="button" class="emoji-opt ${e === current ? 'on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
  </div>`;

const colorPicker = (current, list) => `
  <div class="swatches" role="radiogroup" aria-label="Màu">
    ${list.map((c) => `<button type="button" class="swatch ${c === current ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="Màu ${c}" role="radio" aria-checked="${c === current}"></button>`).join('')}
  </div>`;

function bindPickers(root, st) {
  root.addEventListener('click', (e) => {
    const em = e.target.closest('[data-emoji]');
    if (em) {
      st.icon = em.dataset.emoji;
      root.querySelector('.emoji-input').value = st.icon;
      root.querySelectorAll('.emoji-opt').forEach((b) => b.classList.toggle('on', b === em));
    }
    const sw = e.target.closest('[data-color]');
    if (sw) {
      st.color = sw.dataset.color;
      root.querySelectorAll('.swatch').forEach((b) => {
        b.classList.toggle('on', b === sw);
        b.setAttribute('aria-checked', String(b === sw));
      });
    }
  });
  root.querySelector('.emoji-input')?.addEventListener('input', (e) => {
    st.icon = e.target.value.trim();
  });
}

/** Mở bảng tự cập nhật khi dữ liệu thay đổi. */
function liveSheet(opts, render) {
  let unsub = null;
  const s = openSheet({ ...opts, onClose: (r) => { unsub?.(); opts.onClose?.(r); } });
  const draw = () => {
    s.body.innerHTML = render();
  };
  draw();
  unsub = subscribe(draw);
  s.redraw = draw;
  return s;
}

// ---------- Kế hoạch tháng ----------
export function openPlanSheet() {
  const s = liveSheet({ title: 'Kế hoạch tháng', className: 'sheet-list' }, () => {
    const st = state.settings;
    const today = todayKey();
    const p = periodFor(today, st.monthStartDay);
    const tt = totals(state.transactions, p);
    const upInc = upcomingRecurring(state.recurring, today, p.end).filter((o) => o.rule.type === 'income').reduce((a, o) => a + o.amount, 0);
    const plan = planBudget(st, tt.income, upInc);
    const budget = plan?.budget ?? null;
    const perDay = budget !== null ? Math.max(0, Math.floor(budget / periodDays(p))) : null;
    return `
      <div class="plan-hero">
        <span class="plan-cap">Ngân sách chi tiêu mỗi tháng</span>
        <span class="plan-big ${budget !== null && budget <= 0 ? 'neg' : ''}">${budget === null ? '—' : yen(budget)}</span>
        <span class="plan-sub">${budget === null ? 'Nhập thu nhập để bắt đầu' : budget <= 0 ? 'Mục tiêu tiết kiệm đang lớn hơn thu nhập' : `≈ ${yen(perDay)} mỗi ngày · tiết kiệm ${plan.incomeBasis ? pct((plan.savingsTarget || 0) / plan.incomeBasis) : '—'} thu nhập`}</span>
      </div>
      <div class="group">
        ${row({ icon: '💴', title: 'Thu nhập mỗi tháng', sub: st.expectedIncome ? 'Dự kiến' : `Chưa đặt · đang dùng thu nhập thực tế (${yen(tt.income + upInc)})`, value: st.expectedIncome ? yen(st.expectedIncome) : '', act: 'income' })}
        ${row({ icon: '🐷', title: 'Tiết kiệm mỗi tháng', value: yen(st.savingsTarget || 0), act: 'savings' })}
      </div>
      <p class="hint pad">Ngân sách = Thu nhập − Tiết kiệm. Mỗi lần bạn ghi chi tiêu, ứng dụng tính lại số tiền nên tiêu mỗi ngày trong phần còn lại của tháng để vẫn đạt mục tiêu tiết kiệm.</p>
      <div class="group">
        ${row({ icon: '📅', title: 'Ngày bắt đầu tháng', sub: st.monthStartDay === 1 ? 'Theo lịch' : 'Theo ngày nhận lương', value: `Ngày ${st.monthStartDay}`, act: 'startday' })}
        ${row({ icon: '🔔', title: 'Cảnh báo khi đạt', value: `${st.warnThreshold}%`, act: 'threshold' })}
        ${row({ icon: '🏷️', title: 'Ngân sách theo danh mục', sub: budgetSummary(), act: 'catbudget' })}
      </div>`;
  });
  s.body.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    const st = state.settings;
    if (act === 'income') {
      const v = await pickAmount({ title: 'Thu nhập mỗi tháng', initial: st.expectedIncome, hint: 'Để 0 nếu thu nhập không cố định — sẽ dùng thu nhập thực tế đã ghi.' });
      if (v !== null) await setSettings({ expectedIncome: v });
    } else if (act === 'savings') {
      const v = await pickAmount({ title: 'Muốn tiết kiệm mỗi tháng', initial: st.savingsTarget });
      if (v !== null) await setSettings({ savingsTarget: v });
    } else if (act === 'startday') {
      const v = await pickFrom({
        title: 'Ngày bắt đầu tháng',
        selected: st.monthStartDay,
        items: Array.from({ length: 28 }, (_, i) => ({ value: i + 1, label: `Ngày ${i + 1}`, sub: i === 0 ? 'Theo tháng dương lịch' : i === 24 ? 'Phổ biến: ngày lương ở Nhật' : '' })),
      });
      if (v) await setSettings({ monthStartDay: Number(v) });
    } else if (act === 'threshold') {
      const v = await pickFrom({
        title: 'Cảnh báo khi đạt',
        selected: st.warnThreshold,
        items: [50, 60, 70, 75, 80, 85, 90, 95, 100].map((x) => ({ value: x, label: `${x}% ngân sách` })),
      });
      if (v) await setSettings({ warnThreshold: Number(v) });
    } else if (act === 'catbudget') openCategoriesSheet('expense');
  });
}

function budgetSummary() {
  const list = state.categories.filter((c) => c.kind === 'expense' && c.budget > 0 && !c.archived);
  if (!list.length) return 'Chưa đặt';
  return `${list.length} danh mục · ${yen(list.reduce((s, c) => s + c.budget, 0))}`;
}

// ---------- Tài khoản ----------
export function openAccountsSheet() {
  const s = liveSheet({ title: 'Tài khoản', className: 'sheet-list' }, () => {
    const { balances } = maps();
    const list = (arr) =>
      arr
        .map((a) => {
          const b = balances.get(a.id) || 0;
          const next = upcomingCardPayment(a);
          return row({
            icon: esc(a.icon), iconBg: a.color, id: a.id, act: 'edit', title: esc(a.name),
            sub: esc(next ? `Thẻ tín dụng · trừ ${yen(next.unpaid)} ${dueShort(next.due)}` : ACCOUNT_TYPES[a.type]?.label || ''),
            value: `<span class="${b < 0 ? 'neg' : ''}">${a.type === 'credit' && b < 0 ? 'Nợ ' + yen(-b) : yen(b)}</span>`,
          });
        })
        .join('');
    const active = state.accounts.filter((a) => !a.archived);
    const hidden = state.accounts.filter((a) => a.archived);
    return `
      <div class="group">${list(active)}${row({ icon: I.plus, title: 'Thêm tài khoản', act: 'add', chevron: false, cls: 'accent' })}</div>
      ${hidden.length ? `<h4 class="group-title">Đã ẩn</h4><div class="group">${list(hidden)}</div>` : ''}
      <p class="hint pad">Thẻ tín dụng: ghi mỗi lần quẹt thẻ là <b>Chi tiêu</b> từ tài khoản thẻ. Tiền trả thẻ là <b>Chuyển tiền</b> Ngân hàng → Thẻ (không tính chi hai lần) — đặt ngày trừ tiền trong thẻ để ứng dụng tự ghi. Tương tự khi nạp Suica/PASMO hoặc rút tiền ATM.</p>`;
  });
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'add') openAccountEditor(null);
    if (b.dataset.act === 'edit') openAccountEditor(maps().acc.get(b.dataset.id));
  });
}

const payFromChoices = (selfId) => state.accounts.filter((a) => a.type !== 'credit' && a.id !== selfId && !a.archived);

export function openAccountEditor(acc) {
  const bill = billingOf(acc);
  const defaultFrom = payFromChoices(acc?.id).find((a) => a.type === 'bank')?.id || null;
  const st = {
    name: acc?.name || '',
    type: acc?.type || 'bank',
    icon: acc?.icon || ACCOUNT_TYPES.bank.icon,
    color: acc?.color || CARD_COLORS[0],
    archived: acc?.archived || false,
    balance: acc ? maps().balances.get(acc.id) || 0 : 0,
    payDay: bill.payDay,
    fixDay: bill.fixDay,
    payFrom: acc?.billing ? bill.payFrom : defaultFrom,
    autoPay: acc?.billing ? bill.autoPay : true,
  };
  const s = openSheet({
    title: acc ? 'Sửa tài khoản' : 'Tài khoản mới',
    className: 'sheet-form',
    right: '<button type="button" class="text-btn strong" data-act="save">Lưu</button>',
    body: `
      <div class="group form">
        <label class="form-row"><span>Tên</span><input class="field" name="name" maxlength="40" placeholder="vd. Yucho, Rakuten…" value="${esc(st.name)}" autocomplete="off"></label>
        ${row({ title: 'Loại', value: '<span data-bind="type"></span>', act: 'type' })}
        ${row({ title: '<span data-bind="balcap"></span>', value: '<span data-bind="balance"></span>', act: 'balance' })}
      </div>
      <div data-bind="billing">
        <h4 class="group-title">Thanh toán thẻ</h4>
        <div class="group">
          ${row({ title: 'Ngày trừ tiền', value: '<span data-bind="payday"></span>', act: 'payday' })}
          ${row({ title: 'Trừ từ tài khoản', value: '<span data-bind="payfrom"></span>', act: 'payfrom' })}
          ${toggleRow('Tự ghi khoản trả thẻ', 'autopay', st.autoPay, 'Đến ngày trừ tiền, tự ghi chuyển tiền sang thẻ')}
          ${row({ title: 'Chốt số tiền', value: '<span data-bind="fixday"></span>', act: 'fixday' })}
          ${acc?.type === 'credit' ? row({ title: 'Xem sao kê', act: 'stmt', cls: 'accent' }) : ''}
        </div>
        <p class="hint pad">Thẻ chốt sổ cuối tháng: tiền dùng trong tháng được trừ vào ngày trên của tháng sau; gặp thứ Bảy, Chủ nhật, ngày lễ thì sang ngày làm việc kế tiếp.</p>
      </div>
      <h4 class="group-title">Biểu tượng</h4>
      <div class="group pad-box">${emojiPicker(st.icon, ACC_EMOJI)}</div>
      <h4 class="group-title">Màu thẻ</h4>
      <div class="group pad-box">${colorPicker(st.color, CARD_COLORS)}</div>
      ${acc ? `<div class="group">${toggleRow('Ẩn tài khoản', 'archived', st.archived, 'Ẩn khỏi danh sách chọn, vẫn giữ lịch sử')}</div>
        <div class="group">${row({ title: '<span class="danger-text">Xoá tài khoản</span>', act: 'delete', chevron: false })}</div>` : ''}
    `,
  });
  const $ = (q) => s.el.querySelector(q);
  bindPickers(s.body, st);
  const paint = () => {
    $('[data-bind="type"]').textContent = ACCOUNT_TYPES[st.type].label;
    const credit = st.type === 'credit';
    $('[data-bind="balcap"]').textContent = credit ? 'Dư nợ hiện tại' : 'Số dư hiện tại';
    $('[data-bind="balance"]').textContent = credit ? yen(Math.max(0, -st.balance)) : yen(st.balance);
    $('[data-bind="billing"]').hidden = !credit;
    $('[data-bind="payday"]').textContent = `Ngày ${st.payDay} tháng sau`;
    $('[data-bind="payfrom"]').textContent = maps().acc.get(st.payFrom)?.name || 'Chưa chọn';
    $('[data-bind="fixday"]').textContent = st.fixDay ? `Ngày ${st.fixDay} tháng trừ tiền` : 'Không rõ';
  };
  paint();
  s.el.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'type') {
      const v = await pickFrom({
        title: 'Loại tài khoản', selected: st.type,
        items: Object.entries(ACCOUNT_TYPES).map(([k, t]) => ({ value: k, label: t.label, icon: t.icon })),
      });
      if (v) {
        if (!acc && st.icon === ACCOUNT_TYPES[st.type].icon) {
          st.icon = ACCOUNT_TYPES[v].icon;
          $('.emoji-input').value = st.icon;
        }
        st.type = v;
        paint();
      }
    } else if (act === 'balance') {
      const credit = st.type === 'credit';
      const v = await pickAmount({
        title: credit ? 'Dư nợ hiện tại' : 'Số dư hiện tại',
        initial: credit ? Math.max(0, -st.balance) : st.balance,
        allowNegative: !credit,
        hint: credit ? 'Số tiền đã quẹt thẻ nhưng chưa thanh toán.' : 'Nhập đúng số tiền hiện có — ứng dụng tự điều chỉnh.',
      });
      if (v !== null) {
        st.balance = credit ? -v : v;
        paint();
      }
    } else if (act === 'payday' || act === 'fixday') {
      const key = act === 'payday' ? 'payDay' : 'fixDay';
      const days = Array.from({ length: 28 }, (_, i) => i + 1);
      const v = await pickFrom({
        title: act === 'payday' ? 'Ngày trừ tiền' : 'Ngày chốt số tiền',
        selected: st[key] ?? 0,
        items: [
          ...(act === 'fixday' ? [{ value: 0, label: 'Không rõ', sub: 'Không hiện trạng thái "đã chốt"' }] : []),
          ...days.map((d) => ({ value: d, label: `Ngày ${d}`, sub: d === 27 && act === 'payday' ? 'Phổ biến (vd. thẻ Rakuten, PayPay)' : '' })),
        ],
      });
      if (v !== null) {
        st[key] = v || null;
        paint();
      }
    } else if (act === 'payfrom') {
      const v = await pickFrom({
        title: 'Trừ từ tài khoản',
        selected: st.payFrom,
        items: payFromChoices(acc?.id).map((a) => ({ value: a.id, label: a.name, icon: a.icon, sub: yen(maps().balances.get(a.id) || 0) })),
      });
      if (v) {
        st.payFrom = v;
        paint();
      }
    } else if (act === 'stmt') {
      openStatementSheet(acc.id);
    } else if (act === 'save') {
      const name = $('[name="name"]').value.trim();
      if (!name) return toast('Hãy nhập tên tài khoản', { type: 'warn' });
      const current = acc ? maps().balances.get(acc.id) || 0 : 0;
      const initialBalance = acc ? (acc.initialBalance || 0) + (st.balance - current) : st.balance;
      const next = {
        ...(acc || { order: state.accounts.length + 1 }),
        name, type: st.type, icon: st.icon || ACCOUNT_TYPES[st.type].icon, color: st.color,
        initialBalance, archived: acc ? $('[name="archived"]').checked : false,
      };
      delete next.billing;
      if (st.type === 'credit') {
        const prev = acc?.billing;
        const autoPay = $('[name="autopay"]').checked && Boolean(st.payFrom);
        let paidThrough = prev?.paidThrough ?? null;
        // Mới bật tự ghi: chỉ ghi các kỳ từ nay, không ghi bù các kỳ đã qua ngày trừ
        if (autoPay && !prev?.autoPay) {
          const m = lastSettledMonth(todayKey(), st.payDay);
          if (!paidThrough || paidThrough < m) paidThrough = m;
        }
        next.billing = { payDay: st.payDay, fixDay: st.fixDay, payFrom: st.payFrom, autoPay, paidThrough };
      }
      await saveAccount(next);
      s.close();
      toast(acc ? 'Đã lưu tài khoản' : 'Đã thêm tài khoản');
      if (next.billing?.autoPay) {
        const paid = await postDueCardPayments();
        if (paid.length) toast(`Đã ghi khoản trả thẻ ${yen(paid.reduce((x, t) => x + t.amount, 0))}`);
      }
    } else if (act === 'delete') {
      if (isAccountUsed(acc.id)) {
        return confirmDialog({ title: 'Không thể xoá', message: 'Tài khoản này đã có giao dịch. Bạn có thể bật "Ẩn tài khoản" để không hiển thị nữa mà vẫn giữ lịch sử.', single: true, confirmText: 'OK' });
      }
      const ok = await confirmDialog({ title: `Xoá "${acc.name}"?`, confirmText: 'Xoá', destructive: true });
      if (!ok) return;
      await deleteAccount(acc.id);
      s.close();
      toast('Đã xoá tài khoản');
    }
  });
}

// ---------- Danh mục ----------
export function openCategoriesSheet(kind = 'expense') {
  let current = kind;
  const s = liveSheet({ title: 'Danh mục', className: 'sheet-list' }, () => {
    const list = state.categories.filter((c) => c.kind === current);
    const r = (c) =>
      row({
        icon: esc(c.icon), iconBg: catColor(c.color, isDark()), id: c.id, act: 'edit', title: esc(c.name),
        sub: [c.kind === 'expense' ? (c.essential ? 'Thiết yếu' : 'Không thiết yếu') : '', c.fixed ? 'Cố định' : '', c.archived ? 'Đã ẩn' : ''].filter(Boolean).join(' · '),
        value: c.budget > 0 ? yen(c.budget) : '',
      });
    return `
      <div class="seg wide" role="tablist">
        <button type="button" data-kind="expense" class="${current === 'expense' ? 'on' : ''}">Chi tiêu</button>
        <button type="button" data-kind="income" class="${current === 'income' ? 'on' : ''}">Thu nhập</button>
      </div>
      <div class="group">${list.filter((c) => !c.archived).map(r).join('')}${row({ icon: I.plus, title: 'Thêm danh mục', act: 'add', chevron: false, cls: 'accent' })}</div>
      ${list.some((c) => c.archived) ? `<h4 class="group-title">Đã ẩn</h4><div class="group">${list.filter((c) => c.archived).map(r).join('')}</div>` : ''}
      ${current === 'expense' ? '<p class="hint pad">Số bên phải là ngân sách tháng của danh mục. Chạm để đặt ngân sách, đánh dấu thiết yếu hoặc chi phí cố định (cố định = không dùng để ước tính tốc độ chi tiêu).</p>' : ''}`;
  });
  s.body.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kind]');
    if (k) {
      current = k.dataset.kind;
      s.redraw();
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'add') openCategoryEditor(null, current);
    if (b.dataset.act === 'edit') openCategoryEditor(maps().cat.get(b.dataset.id), current);
  });
  return s;
}

/** Trả về Promise<category|null> */
export function openCategoryEditor(cat, kind = 'expense') {
  return new Promise((resolve) => {
    let saved = null;
    const k = cat?.kind || kind;
    const st = {
      icon: cat?.icon || (k === 'expense' ? '📦' : '💰'),
      color: cat?.color || PALETTE[state.categories.filter((c) => c.kind === k).length % (PALETTE.length - 1)],
      budget: cat?.budget || 0,
    };
    const s = openSheet({
      title: cat ? 'Sửa danh mục' : k === 'expense' ? 'Danh mục chi mới' : 'Danh mục thu mới',
      className: 'sheet-form',
      right: '<button type="button" class="text-btn strong" data-act="save">Lưu</button>',
      onClose: () => resolve(saved),
      body: `
        <div class="group form">
          <label class="form-row"><span>Tên</span><input class="field" name="name" maxlength="40" placeholder="Tên danh mục" value="${esc(cat?.name || '')}" autocomplete="off"></label>
          ${k === 'expense' ? row({ title: 'Ngân sách mỗi tháng', value: '<span data-bind="budget"></span>', act: 'budget' }) : ''}
        </div>
        ${k === 'expense' ? `<div class="group">
          ${toggleRow('Chi phí thiết yếu', 'essential', cat ? cat.essential : true, 'Ăn uống, đi lại, nhà ở… cần thiết để sống')}
          ${toggleRow('Chi phí cố định', 'fixed', cat?.fixed || false, 'Số tiền gần như không đổi mỗi tháng')}
        </div>` : ''}
        <h4 class="group-title">Biểu tượng</h4>
        <div class="group pad-box">${emojiPicker(st.icon, k === 'expense' ? EXP_EMOJI : INC_EMOJI)}</div>
        <h4 class="group-title">Màu</h4>
        <div class="group pad-box">${colorPicker(st.color, PALETTE)}</div>
        ${cat ? `<div class="group">${toggleRow('Ẩn danh mục', 'archived', cat.archived)}</div>
          <div class="group">${row({ title: '<span class="danger-text">Xoá danh mục</span>', act: 'delete', chevron: false })}</div>` : ''}`,
    });
    const $ = (q) => s.el.querySelector(q);
    bindPickers(s.body, st);
    const paint = () => {
      const b = $('[data-bind="budget"]');
      if (b) b.textContent = st.budget > 0 ? yen(st.budget) : 'Không đặt';
    };
    paint();
    s.el.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'budget') {
        const v = await pickAmount({ title: 'Ngân sách mỗi tháng', initial: st.budget, hint: 'Nhập 0 để bỏ ngân sách cho danh mục này.' });
        if (v !== null) {
          st.budget = v;
          paint();
        }
      } else if (act === 'save') {
        const name = $('[name="name"]').value.trim();
        if (!name) return toast('Hãy nhập tên danh mục', { type: 'warn' });
        saved = await saveCategory({
          ...(cat || { kind: k, order: state.categories.filter((c) => c.kind === k).length + 1 }),
          name, icon: st.icon || '📦', color: st.color, budget: k === 'expense' ? st.budget : 0,
          essential: k === 'expense' ? $('[name="essential"]').checked : false,
          fixed: k === 'expense' ? $('[name="fixed"]').checked : false,
          archived: cat ? $('[name="archived"]').checked : false,
        });
        s.close();
        toast(cat ? 'Đã lưu danh mục' : 'Đã thêm danh mục');
      } else if (act === 'delete') {
        if (isCategoryUsed(cat.id)) {
          return confirmDialog({ title: 'Không thể xoá', message: 'Danh mục đang có giao dịch hoặc khoản định kỳ. Hãy bật "Ẩn danh mục" để không hiển thị khi nhập mới.', single: true, confirmText: 'OK' });
        }
        const ok = await confirmDialog({ title: `Xoá "${cat.name}"?`, confirmText: 'Xoá', destructive: true });
        if (!ok) return;
        await deleteCategory(cat.id);
        s.close();
        toast('Đã xoá danh mục');
      }
    });
  });
}

// ---------- Khoản định kỳ ----------
const FREQ = { weekly: 'Hàng tuần', monthly: 'Hàng tháng', yearly: 'Hàng năm' };

export function openRulesSheet() {
  const s = liveSheet({ title: 'Khoản cố định & định kỳ', className: 'sheet-list' }, () => {
    const today = todayKey();
    const { cat, acc } = maps();
    const r = (x) => {
      const c = cat.get(x.categoryId);
      const next = x.active ? nextOccurrence(x, today) : null;
      const name = x.note || (x.type === 'transfer' ? `${acc.get(x.accountId)?.name} → ${acc.get(x.toAccountId)?.name}` : c?.name || '');
      const sign = x.type === 'income' ? '+' : x.type === 'expense' ? '−' : '';
      return row({
        icon: esc(x.type === 'transfer' ? '🔁' : c?.icon || '•'), iconBg: x.type === 'transfer' ? '#8e8e93' : catColor(c?.color || '#8e8e93', isDark()),
        id: x.id, act: 'edit', title: esc(name),
        sub: `${FREQ[x.freq]} · ${x.active ? (next ? 'Tiếp theo ' + shortDate(next) : 'Đã kết thúc') : 'Tạm dừng'}`,
        value: `<span class="${x.type === 'income' ? 'pos' : ''}">${sign}${yen(x.amount)}</span>`, cls: x.active ? '' : 'paused',
      });
    };
    const list = [...state.recurring].sort((a, b) => (a.type === b.type ? b.amount - a.amount : a.type < b.type ? -1 : 1));
    const monthlyExp = list.filter((x) => x.active && x.type === 'expense').reduce((s2, x) => s2 + monthlyEquivalent(x), 0);
    return `
      ${list.length ? `<div class="mini-stat"><span>Chi cố định ước tính mỗi tháng</span><b>${yen(monthlyExp)}</b></div>` : ''}
      <div class="group">${list.map(r).join('')}${row({ icon: I.plus, title: 'Thêm khoản định kỳ', act: 'add', chevron: false, cls: 'accent' })}</div>
      <p class="hint pad">Ví dụ: tiền nhà, điện nước, điện thoại, Netflix, lương, chuyển tiền tiết kiệm hàng tháng. Ứng dụng tự ghi giao dịch vào ngày đến hạn (khi bạn mở ứng dụng) và trừ trước các khoản sắp tới khi tính hạn mức mỗi ngày.</p>`;
  });
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'add') openTxSheet({ mode: 'rule' });
    if (b.dataset.act === 'edit') openTxSheet({ mode: 'rule', rule: maps().rule.get(b.dataset.id) });
  });
}

function monthlyEquivalent(r) {
  if (r.freq === 'weekly') return Math.round((r.amount * 52) / 12);
  if (r.freq === 'yearly') return Math.round(r.amount / 12);
  return r.amount;
}

// ---------- Mục tiêu tiết kiệm ----------
export function openGoalsSheet() {
  const s = liveSheet({ title: 'Mục tiêu tiết kiệm', className: 'sheet-list' }, () => {
    const today = todayKey();
    const { balances } = maps();
    return `
      <div class="group">
        ${state.goals
          .map((g) => {
            const gp = goalProgress(g, balances, today);
            return `<button type="button" class="row goal-row" data-act="edit" data-id="${esc(g.id)}">
              <span class="row-icon" style="background:${esc(catColor(g.color, isDark()))}">${esc(g.icon)}</span>
              <span class="row-main"><span class="row-title">${esc(g.name)}</span>
                <span class="row-sub">${yen(gp.saved)} / ${yen(g.target)}${g.deadline ? ' · hạn ' + fullDate(g.deadline) : ''}</span>
                ${progress(gp.ratio, gp.done ? 'done' : 'ok', { thin: true })}</span>
              <span class="row-chev">${I.chevron}</span></button>`;
          })
          .join('')}
        ${row({ icon: I.plus, title: 'Thêm mục tiêu', act: 'add', chevron: false, cls: 'accent' })}
      </div>`;
  });
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'add') openGoalEditor(null);
    if (b.dataset.act === 'edit') openGoalEditor(state.goals.find((g) => g.id === b.dataset.id));
  });
}

export function openGoalEditor(goal) {
  const st = {
    icon: goal?.icon || '🎯',
    color: goal?.color || PALETTE[0],
    target: goal?.target || 0,
    saved: goal?.saved || 0,
    deadline: goal?.deadline || '',
    accountId: goal?.accountId || null,
  };
  const s = openSheet({
    title: goal ? 'Sửa mục tiêu' : 'Mục tiêu mới',
    className: 'sheet-form',
    right: '<button type="button" class="text-btn strong" data-act="save">Lưu</button>',
    body: `
      <div class="group form">
        <label class="form-row"><span>Tên</span><input class="field" name="name" maxlength="40" placeholder="vd. Vé máy bay về Việt Nam" value="${esc(goal?.name || '')}" autocomplete="off"></label>
        ${row({ title: 'Số tiền mục tiêu', value: '<span data-bind="target"></span>', act: 'target' })}
        <label class="form-row"><span>Hạn hoàn thành</span><input class="field date-field" type="date" name="deadline" value="${esc(st.deadline)}"></label>
      </div>
      <div class="group">
        ${row({ title: 'Theo dõi bằng tài khoản', sub: 'Tiến độ = số dư của tài khoản đó', value: '<span data-bind="account"></span>', act: 'account' })}
        <div data-bind="manual">
          ${row({ title: 'Đã tiết kiệm', value: '<span data-bind="saved"></span>', act: 'saved' })}
          <div class="row-buttons">
            <button type="button" class="btn soft" data-act="addmoney">＋ Thêm tiền</button>
            <button type="button" class="btn soft" data-act="takemoney">− Rút bớt</button>
          </div>
        </div>
      </div>
      <div class="goal-calc hint pad" data-bind="calc"></div>
      <h4 class="group-title">Biểu tượng</h4>
      <div class="group pad-box">${emojiPicker(st.icon, GOAL_EMOJI)}</div>
      <h4 class="group-title">Màu</h4>
      <div class="group pad-box">${colorPicker(st.color, PALETTE)}</div>
      ${goal ? `<div class="group">${row({ title: '<span class="danger-text">Xoá mục tiêu</span>', act: 'delete', chevron: false })}</div>` : ''}`,
  });
  const $ = (q) => s.el.querySelector(q);
  bindPickers(s.body, st);
  const paint = () => {
    $('[data-bind="target"]').textContent = st.target ? yen(st.target) : 'Chưa đặt';
    $('[data-bind="account"]').textContent = st.accountId ? maps().acc.get(st.accountId)?.name || '—' : 'Không';
    $('[data-bind="manual"]').hidden = !!st.accountId;
    $('[data-bind="saved"]').textContent = yen(st.saved);
    st.deadline = $('[name="deadline"]').value;
    const gp = goalProgress({ ...st, target: st.target || 0 }, maps().balances, todayKey());
    $('[data-bind="calc"]').textContent = !st.target
      ? ''
      : gp.done
        ? '🎉 Đã đạt mục tiêu!'
        : st.deadline
          ? gp.overdue
            ? `Đã quá hạn, còn thiếu ${yen(gp.remaining)}.`
            : `Còn thiếu ${yen(gp.remaining)} → cần để dành khoảng ${yen(gp.perMonth)} mỗi tháng (${gp.monthsLeft} tháng).`
          : `Còn thiếu ${yen(gp.remaining)}. Đặt hạn để biết mỗi tháng cần để dành bao nhiêu.`;
  };
  paint();
  $('[name="deadline"]').addEventListener('change', paint);
  s.el.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'target') {
      const v = await pickAmount({ title: 'Số tiền mục tiêu', initial: st.target, allowZero: false });
      if (v !== null) st.target = v;
      paint();
    } else if (act === 'saved') {
      const v = await pickAmount({ title: 'Đã tiết kiệm', initial: st.saved });
      if (v !== null) st.saved = v;
      paint();
    } else if (act === 'addmoney' || act === 'takemoney') {
      const v = await pickAmount({ title: act === 'addmoney' ? 'Thêm vào mục tiêu' : 'Rút khỏi mục tiêu', allowZero: false });
      if (v) st.saved = Math.max(0, st.saved + (act === 'addmoney' ? v : -v));
      paint();
    } else if (act === 'account') {
      const v = await pickFrom({
        title: 'Theo dõi bằng tài khoản', selected: st.accountId || 'none',
        items: [{ value: 'none', label: 'Không — tự nhập số đã tiết kiệm' }, ...state.accounts.filter((a) => !a.archived).map((a) => ({ value: a.id, label: a.name, icon: a.icon, sub: yen(maps().balances.get(a.id) || 0) }))],
      });
      if (v) st.accountId = v === 'none' ? null : v;
      paint();
    } else if (act === 'save') {
      const name = $('[name="name"]').value.trim();
      if (!name) return toast('Hãy nhập tên mục tiêu', { type: 'warn' });
      if (!st.target) return toast('Hãy nhập số tiền mục tiêu', { type: 'warn' });
      await saveGoal({ ...(goal || {}), name, icon: st.icon || '🎯', color: st.color, target: st.target, saved: st.saved, deadline: $('[name="deadline"]').value || null, accountId: st.accountId });
      s.close();
      toast('Đã lưu mục tiêu');
    } else if (act === 'delete') {
      const ok = await confirmDialog({ title: `Xoá mục tiêu "${goal.name}"?`, message: 'Chỉ xoá mục tiêu, không ảnh hưởng giao dịch hay tài khoản.', confirmText: 'Xoá', destructive: true });
      if (!ok) return;
      await deleteGoal(goal.id);
      s.close();
    }
  });
}

// ---------- Quyền riêng tư ----------
export function openPrivacySheet() {
  openSheet({
    title: 'Dữ liệu & quyền riêng tư',
    className: 'sheet-list sheet-doc',
    body: `
      <div class="doc">
        <div class="doc-badge">${I.shield}<span>Dữ liệu chỉ nằm trên iPhone này</span></div>
        <h4>Ứng dụng làm gì với dữ liệu?</h4>
        <ul>
          <li>Mọi giao dịch, tài khoản, ngân sách được lưu <b>cục bộ</b> trong bộ nhớ trình duyệt (IndexedDB) trên thiết bị.</li>
          <li><b>Không</b> gửi dữ liệu đi đâu cả: không máy chủ, không tài khoản, không quảng cáo, không theo dõi, không phân tích.</li>
          <li>Không kết nối ngân hàng, không xin quyền danh bạ, vị trí, camera, ảnh hay tin nhắn.</li>
          <li>Chính sách bảo mật nội dung (CSP) của ứng dụng chặn mọi kết nối ra ngoài.</li>
        </ul>
        <h4>⚠️ Khi nào có thể mất dữ liệu?</h4>
        <ul>
          <li>Xoá ứng dụng khỏi màn hình chính.</li>
          <li>Vào Cài đặt iPhone → Safari → <i>Xoá lịch sử và dữ liệu trang web</i>.</li>
          <li>Mất, hỏng hoặc khôi phục cài đặt gốc iPhone.</li>
          <li>iOS có thể xoá dữ liệu của trang web <b>mở bằng Safari</b> nếu lâu không dùng. Ứng dụng đã thêm vào màn hình chính ít bị ảnh hưởng hơn, nhưng vẫn nên sao lưu.</li>
          <li>Dữ liệu trong Safari và trong ứng dụng ở màn hình chính là <b>hai nơi riêng biệt</b>.</li>
        </ul>
        <h4>Cách sao lưu an toàn</h4>
        <ul>
          <li>Cài đặt → <b>Sao lưu dữ liệu</b> → chọn <i>Lưu vào Tệp</i> (iCloud Drive) — nên làm mỗi tuần.</li>
          <li>Khi đổi máy: cài ứng dụng trên máy mới → <b>Khôi phục từ bản sao lưu</b>.</li>
          <li>File sao lưu <b>không được mã hoá</b>. Đừng gửi cho người khác; hãy để trong nơi an toàn (iCloud của bạn có bảo vệ bằng mật khẩu/Face ID).</li>
        </ul>
        <h4>Lưu ý</h4>
        <ul>
          <li>Ai cầm iPhone đang mở khoá của bạn đều có thể mở ứng dụng. Hãy dùng mật mã/Face ID cho iPhone.</li>
          <li>Các con số dự báo chỉ mang tính tham khảo, không phải tư vấn tài chính.</li>
        </ul>
      </div>`,
  });
}
