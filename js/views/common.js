// Thành phần hiển thị dùng chung giữa các màn hình.

import { maps, catColor, ACCOUNT_TYPES } from '../store.js';
import { esc, yen, shortDate } from '../util.js';

export const nav = {
  go: (_tab, _opts) => {},
};

export const isDark = () => document.documentElement.dataset.resolvedTheme === 'dark';

export function txRow(t) {
  const { cat, acc } = maps();
  const c = cat.get(t.categoryId);
  const a = acc.get(t.accountId);
  let icon;
  let bg;
  let title;
  let sub;
  if (t.type === 'transfer') {
    icon = '⇄';
    bg = 'var(--gray-icon)';
    title = t.note || 'Chuyển tiền';
    sub = `${a?.name || '?'} → ${acc.get(t.toAccountId)?.name || '?'}`;
  } else {
    icon = c?.icon || '•';
    bg = catColor(c?.color || '#8e8e93', isDark());
    title = t.note || c?.name || '';
    sub = [t.note ? c?.name : '', a?.name].filter(Boolean).join(' · ');
  }
  const amt = t.type === 'income' ? `+${yen(t.amount)}` : t.type === 'expense' ? `−${yen(t.amount)}` : yen(t.amount);
  return `<button type="button" class="tx-row" data-tx="${esc(t.id)}">
    <span class="tx-icon ${t.type === 'transfer' ? 'xfer' : ''}" style="--cc:${esc(bg)}">${esc(icon)}</span>
    <span class="tx-main"><span class="tx-title">${esc(title)}</span><span class="tx-sub">${t.recurringId ? '<span class="badge-rec" title="Định kỳ">↻</span>' : ''}${t.installment ? `<span class="badge-inst" title="Trả góp">góp ${t.installment.index}/${t.installment.count}</span>` : ''}${esc(sub)}</span></span>
    <span class="tx-amt ${t.type}">${amt}</span>
  </button>`;
}

/** Thẻ tài khoản. next: kỳ thẻ tín dụng sắp trừ tiền (nếu thẻ đã cài lịch trả) — hiện số tiền và ngày trừ thay cho dư nợ. */
export function walletCard(a, balance, next = null) {
  const credit = a.type === 'credit';
  let bal = yen(balance);
  if (credit && next) bal = `<small>Trừ ${shortDate(next.due)}</small> ${yen(next.unpaid)}`;
  else if (credit && balance < 0) bal = `<small>Dư nợ</small> ${yen(-balance)}`;
  return `<button type="button" class="wcard" data-acc="${esc(a.id)}" style="--c:${esc(a.color)}">
    <span class="wcard-top"><span class="wcard-icon">${esc(a.icon)}</span><span class="wcard-type">${ACCOUNT_TYPES[a.type]?.label && ACCOUNT_TYPES[a.type].label !== a.name ? esc(ACCOUNT_TYPES[a.type].label) : ''}</span></span>
    <span class="wcard-name">${esc(a.name)}</span>
    <span class="wcard-bal">${bal}</span>
  </button>`;
}

export function emptyState(emoji, title, text, actionHTML = '') {
  return `<div class="empty"><div class="empty-emoji">${emoji}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${actionHTML}</div>`;
}
