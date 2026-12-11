// Khởi động ứng dụng: tải dữ liệu, điều hướng tab, service worker, xử lý qua ngày.

import { load, subscribe, postDueRecurring, postDueCardPayments } from './store.js';
import { requestPersist } from './db.js';
import { initViewportHandling, toast, closeAllSheets } from './ui.js';
import { todayKey, esc, yen } from './util.js';
import { renderOverview } from './views/overview.js';
import { renderTransactions, setFilter } from './views/transactions.js';
import { renderStats } from './views/stats.js';
import { renderSettings, applyTheme } from './views/settings.js';
import { nav } from './views/common.js';
import { openTxSheet } from './txsheet.js';

const VIEWS = { overview: renderOverview, transactions: renderTransactions, stats: renderStats, settings: renderSettings };
const dirty = new Set(Object.keys(VIEWS));
const scrollPos = {};
let current = null;
let lastDay = todayKey();

const viewEl = (tab) => document.getElementById(`view-${tab}`);

function renderView(tab) {
  try {
    VIEWS[tab](viewEl(tab));
  } catch (e) {
    console.error(e);
    viewEl(tab).innerHTML = `<div class="empty"><div class="empty-emoji">⚠️</div><h3>Có lỗi hiển thị</h3><p>${esc(e?.message || e)}</p></div>`;
  }
  dirty.delete(tab);
}

function show(tab) {
  if (!VIEWS[tab]) tab = 'overview';
  if (current && current !== tab) scrollPos[current] = window.scrollY;
  const changed = current !== tab;
  current = tab;
  for (const k of Object.keys(VIEWS)) viewEl(k).hidden = k !== tab;
  document.querySelectorAll('.tab[data-tab]').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  if (dirty.has(tab)) renderView(tab);
  if (changed) {
    window.scrollTo(0, scrollPos[tab] || 0);
    const el = viewEl(tab);
    el.classList.remove('enter');
    // eslint-disable-next-line no-unused-expressions
    el.offsetWidth;
    el.classList.add('enter');
    history.replaceState(null, '', `#${tab}`);
  }
}

nav.go = (tab, opts) => {
  if (tab === 'transactions' && opts) setFilter(opts);
  dirty.add(tab);
  closeAllSheets();
  if (current === tab) renderView(tab);
  show(tab);
  if (opts) window.scrollTo(0, 0);
};

function markAllDirty() {
  for (const k of Object.keys(VIEWS)) dirty.add(k);
  if (current) renderView(current);
}

async function checkNewDay() {
  const today = todayKey();
  const n = await postDueRecurring(today);
  const paid = await postDueCardPayments(today);
  if (today !== lastDay) {
    lastDay = today;
    markAllDirty();
  }
  if (paid.length) {
    const sum = paid.reduce((s, t) => s + t.amount, 0);
    toast(`Đã ghi khoản trả thẻ ${yen(sum)}${n > 0 ? ` · ${n} khoản định kỳ` : ''}`);
  } else if (n > 0) toast(`Đã tự ghi ${n} khoản định kỳ đến hạn`);
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!secure) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            toast('Đã có phiên bản mới', { action: 'Cập nhật', onAction: () => w.postMessage('skipWaiting'), duration: 12000 });
          }
        });
      });
      // Kiểm tra cập nhật khi mở lại ứng dụng
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    })
    .catch((e) => console.warn('SW', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
}

async function start() {
  applyTheme();
  initViewportHandling();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    applyTheme();
    markAllDirty();
  });

  try {
    await load();
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="fatal">
      <div class="empty-emoji">⚠️</div><h2>Không mở được kho dữ liệu</h2>
      <p>${esc(e?.message || e)}</p>
      <p>Nếu đang dùng chế độ Duyệt web riêng tư, hãy mở bằng tab thường hoặc từ màn hình chính.</p></div>`;
    return;
  }
  applyTheme();

  subscribe(() => markAllDirty());
  await checkNewDay();

  document.querySelectorAll('.tab[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      if (current === b.dataset.tab) window.scrollTo({ top: 0, behavior: 'smooth' });
      else show(b.dataset.tab);
    }),
  );
  document.getElementById('fab').addEventListener('click', () => openTxSheet());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const sheets = document.querySelectorAll('.sheet-wrap.open');
      sheets[sheets.length - 1]?.querySelector('.sheet-close')?.click();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkNewDay();
  });
  setInterval(() => {
    if (!document.hidden && todayKey() !== lastDay) checkNewDay();
  }, 60000);

  show(location.hash.slice(1) || 'overview');
  document.body.classList.add('ready');
  registerSW();
  requestPersist();
}

start();
