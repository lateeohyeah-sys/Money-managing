// Màn hình Giao dịch: tìm kiếm, lọc theo loại / tháng / danh mục / tài khoản, nhóm theo ngày.

import { state, maps } from '../store.js';
import { esc, yen, todayKey, dayLabel } from '../util.js';
import { periodFor, shiftPeriod, periodLabel } from '../finance.js';
import { pickFrom } from '../ui.js';
import { openTxSheet } from '../txsheet.js';
import { txRow, emptyState } from './common.js';
import { I } from '../icons.js';

const PAGE = 150;
export const filter = { q: '', type: 'all', offset: 0, categoryId: null, accountId: null, limit: PAGE };

export function setFilter(opts = {}) {
  if (opts.reset) Object.assign(filter, { q: '', type: 'all', offset: 0, categoryId: null, accountId: null });
  const { reset, ...rest } = opts;
  Object.assign(filter, rest, { limit: PAGE });
}

const fold = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');

function currentPeriod() {
  if (filter.offset === null) return null;
  const sd = state.settings.monthStartDay;
  return shiftPeriod(periodFor(todayKey(), sd), filter.offset, sd);
}

function filtered() {
  const { cat, acc } = maps();
  const p = currentPeriod();
  const q = fold(filter.q.trim());
  const qDigits = filter.q.replace(/[^\d]/g, '');
  return state.transactions.filter((t) => {
    if (filter.type !== 'all' && t.type !== filter.type) return false;
    if (p && (t.date < p.start || t.date > p.end)) return false;
    if (filter.categoryId && t.categoryId !== filter.categoryId) return false;
    if (filter.accountId && t.accountId !== filter.accountId && t.toAccountId !== filter.accountId) return false;
    if (q) {
      const hay = fold([t.note, cat.get(t.categoryId)?.name, acc.get(t.accountId)?.name, acc.get(t.toAccountId)?.name].join(' '));
      const amountHit = qDigits.length >= 2 && String(t.amount).includes(qDigits);
      if (!hay.includes(q) && !amountHit) return false;
    }
    return true;
  });
}

export function renderTransactions(root) {
  if (!root.querySelector('.tx-search')) buildShell(root);
  updateControls(root);
  updateList(root);
}

function buildShell(root) {
  root.innerHTML = `
    <header class="page-head"><div><h1>Giao dịch</h1></div></header>
    <div class="tx-tools">
      <label class="search-field">${I.search}<input type="search" class="tx-search" placeholder="Tìm ghi chú, danh mục, số tiền" enterkeyhint="search" autocomplete="off"></label>
      <div class="seg small" role="tablist" aria-label="Loại">
        <button type="button" data-ftype="all">Tất cả</button><button type="button" data-ftype="expense">Chi</button><button type="button" data-ftype="income">Thu</button><button type="button" data-ftype="transfer">Chuyển</button>
      </div>
      <div class="chip-row">
        <div class="period-switch">
          <button type="button" class="icon-btn" data-act="prev" aria-label="Tháng trước">${I.chevronL}</button>
          <button type="button" class="period-label" data-act="period"></button>
          <button type="button" class="icon-btn" data-act="next" aria-label="Tháng sau">${I.chevronR}</button>
        </div>
        <button type="button" class="chip" data-act="cat"></button>
        <button type="button" class="chip" data-act="acc"></button>
        <button type="button" class="chip clear" data-act="clear" aria-label="Bỏ lọc">${I.close}</button>
      </div>
    </div>
    <div class="tx-summary"></div>
    <div class="tx-list"></div>`;

  const search = root.querySelector('.tx-search');
  let t = null;
  search.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      filter.q = search.value;
      filter.limit = PAGE;
      updateControls(root);
      updateList(root);
    }, 120);
  });
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') search.blur();
  });

  root.addEventListener('click', async (e) => {
    const tx = e.target.closest('[data-tx]');
    if (tx) return openTxSheet({ mode: 'edit', tx: state.transactions.find((x) => x.id === tx.dataset.tx) });
    const ft = e.target.closest('[data-ftype]');
    if (ft) {
      filter.type = ft.dataset.ftype;
      if (filter.type === 'transfer') filter.categoryId = null;
      const c = maps().cat.get(filter.categoryId);
      if (c && filter.type !== 'all' && c.kind !== filter.type) filter.categoryId = null;
      return refresh();
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const sd = state.settings.monthStartDay;
    if (act === 'prev') {
      filter.offset = (filter.offset ?? 0) - 1;
    } else if (act === 'next') {
      filter.offset = Math.min(0, (filter.offset ?? -1) + 1);
    } else if (act === 'period') {
      const base = periodFor(todayKey(), sd);
      const items = [{ value: 'all', label: 'Tất cả thời gian' }];
      for (let i = 0; i < 24; i++) {
        const p = shiftPeriod(base, -i, sd);
        const l = periodLabel(p, sd);
        items.push({ value: String(-i), label: i === 0 ? `${l.title} (tháng này)` : l.title, sub: l.range });
      }
      const v = await pickFrom({ title: 'Chọn tháng', items, selected: filter.offset === null ? 'all' : String(filter.offset) });
      if (v === null) return;
      filter.offset = v === 'all' ? null : Number(v);
    } else if (act === 'cat') {
      const kinds = filter.type === 'all' ? ['expense', 'income'] : filter.type === 'transfer' ? [] : [filter.type];
      const v = await pickFrom({
        title: 'Danh mục',
        selected: filter.categoryId || 'all',
        items: [{ value: 'all', label: 'Tất cả danh mục' }, ...state.categories.filter((c) => kinds.includes(c.kind)).map((c) => ({ value: c.id, label: c.name, icon: c.icon, sub: c.kind === 'income' ? 'Thu nhập' : '' }))],
      });
      if (v === null) return;
      filter.categoryId = v === 'all' ? null : v;
    } else if (act === 'acc') {
      const v = await pickFrom({
        title: 'Tài khoản',
        selected: filter.accountId || 'all',
        items: [{ value: 'all', label: 'Tất cả tài khoản' }, ...state.accounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon }))],
      });
      if (v === null) return;
      filter.accountId = v === 'all' ? null : v;
    } else if (act === 'clear') {
      setFilter({ reset: true });
      root.querySelector('.tx-search').value = '';
    } else if (act === 'more') {
      filter.limit += PAGE;
      return updateList(root);
    } else if (act === 'add') {
      return openTxSheet();
    }
    refresh();
  });

  function refresh() {
    filter.limit = PAGE;
    updateControls(root);
    updateList(root);
  }
}

function updateControls(root) {
  const { cat, acc } = maps();
  const search = root.querySelector('.tx-search');
  if (search.value !== filter.q && document.activeElement !== search) search.value = filter.q;
  root.querySelectorAll('[data-ftype]').forEach((b) => b.classList.toggle('on', b.dataset.ftype === filter.type));
  const p = currentPeriod();
  root.querySelector('.period-label').textContent = p ? periodLabel(p, state.settings.monthStartDay).title : 'Tất cả';
  root.querySelector('[data-act="next"]').disabled = filter.offset === null || filter.offset >= 0;
  root.querySelector('[data-act="prev"]').disabled = filter.offset === null;
  const c = cat.get(filter.categoryId);
  const a = acc.get(filter.accountId);
  const catBtn = root.querySelector('[data-act="cat"]');
  catBtn.innerHTML = c ? `${esc(c.icon)} ${esc(c.name)}` : `Danh mục ${I.down}`;
  catBtn.classList.toggle('on', !!c);
  catBtn.hidden = filter.type === 'transfer';
  const accBtn = root.querySelector('[data-act="acc"]');
  accBtn.innerHTML = a ? `${esc(a.icon)} ${esc(a.name)}` : `Tài khoản ${I.down}`;
  accBtn.classList.toggle('on', !!a);
  root.querySelector('[data-act="clear"]').hidden = !(filter.q || filter.type !== 'all' || filter.offset !== 0 || c || a);
}

function updateList(root) {
  const list = filtered();
  let inc = 0;
  let exp = 0;
  for (const t of list) {
    if (t.type === 'income') inc += t.amount;
    else if (t.type === 'expense') exp += t.amount;
  }
  root.querySelector('.tx-summary').innerHTML = list.length
    ? `<span>${list.length} giao dịch</span>${exp ? `<span>Chi <b>${yen(exp)}</b></span>` : ''}${inc ? `<span>Thu <b class="pos">${yen(inc)}</b></span>` : ''}`
    : '';
  const box = root.querySelector('.tx-list');
  if (!list.length) {
    const any = state.transactions.length > 0;
    box.innerHTML = any
      ? emptyState('🔍', 'Không tìm thấy', 'Thử đổi từ khoá hoặc bỏ bớt bộ lọc.')
      : emptyState('🧾', 'Chưa có giao dịch', 'Bấm nút + ở giữa thanh dưới để ghi khoản chi đầu tiên.', `<button type="button" class="btn primary" data-act="add">${I.plus} Thêm giao dịch</button>`);
    return;
  }
  const today = todayKey();
  const shown = list.slice(0, filter.limit);
  const groups = [];
  let cur = null;
  for (const t of shown) {
    if (!cur || cur.date !== t.date) {
      cur = { date: t.date, items: [], exp: 0, inc: 0 };
      groups.push(cur);
    }
    cur.items.push(t);
    if (t.type === 'expense') cur.exp += t.amount;
    if (t.type === 'income') cur.inc += t.amount;
  }
  box.innerHTML =
    groups
      .map(
        (g) => `<div class="day-group">
          <div class="day-head"><span>${esc(dayLabel(g.date, today))}</span><span class="muted">${g.exp ? '−' + yen(g.exp) : ''}${g.inc ? ` <span class="pos">+${yen(g.inc)}</span>` : ''}</span></div>
          <div class="group tx-group">${g.items.map(txRow).join('')}</div>
        </div>`,
      )
      .join('') + (list.length > shown.length ? `<button type="button" class="btn soft block more" data-act="more">Xem thêm (${list.length - shown.length})</button>` : '');
}
