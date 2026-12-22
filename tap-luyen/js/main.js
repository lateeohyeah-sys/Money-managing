// Sổ Tập: tải dữ liệu, điều hướng tab, service worker, tự tính lại khi qua ngày mới.

import { load, subscribe, takeUpgradeNotice } from './store.js';
import { requestPersist } from './db.js';
import { initViewportHandling, toast, closeAllSheets } from './ui.js';
import { todayKey, esc } from './util.js';
import { applyTheme } from './theme.js';
import { renderToday } from './views/today.js';
import { renderSchedule, resetSchedule } from './views/schedule.js';
import { renderMoves } from './views/moves.js';
import { renderJournal } from './views/journal.js';
import { renderSettings } from './views/settings.js';
import { nav } from './views/common.js';
import { startTraining } from './session.js';
import { isTraining } from './trainer.js';

const VIEWS = { today: renderToday, plan: renderSchedule, moves: renderMoves, journal: renderJournal, settings: renderSettings };
// Địa chỉ của bản 1.x (#week, #tips) vẫn mở được
const ALIASES = { week: 'today', tips: 'plan' };
const dirty = new Set(Object.keys(VIEWS));
const scrollPos = {};
let current = null;
let before = 'today'; // tab mở trước khi vào Cài đặt
let lastDay = todayKey();

const viewEl = (tab) => document.getElementById(`view-${tab}`);

function renderView(tab) {
  try {
    VIEWS[tab](viewEl(tab));
  } catch (e) {
    console.error(e);
    viewEl(tab).innerHTML = `<div class="body"><div class="empty"><div class="empty-emoji">⚠️</div><h3>Có lỗi hiển thị</h3><p>${esc(e?.message || e)}</p></div></div>`;
  }
  dirty.delete(tab);
}

function show(tab) {
  tab = ALIASES[tab] || tab;
  if (!VIEWS[tab]) tab = 'today';
  if (tab === 'plan' && current !== 'plan') {
    resetSchedule();
    dirty.add('plan');
  }
  if (current && current !== tab) scrollPos[current] = window.scrollY;
  const changed = current !== tab;
  if (changed && current && current !== 'settings') before = current;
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

nav.go = (tab) => {
  dirty.add(tab);
  closeAllSheets();
  if (current === tab) renderView(tab);
  show(tab);
};

nav.back = () => show(before);

function markAllDirty() {
  for (const k of Object.keys(VIEWS)) dirty.add(k);
  // Đang dẫn tập thì màn hình phía sau không ai thấy: chờ đóng rồi vẽ lại một lần
  if (current && !isTraining()) renderView(current);
}

function checkNewDay() {
  const today = todayKey();
  if (today !== lastDay) {
    lastDay = today;
    markAllDirty();
  }
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!secure) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register(new URL('../sw.js', import.meta.url).href)
    .then((reg) => {
      const offer = (w) =>
        toast('Đã có phiên bản mới', { action: 'Cập nhật', onAction: () => w.postMessage('skipWaiting'), duration: 12000 });
      // Bản mới đã tải xong từ lần trước nhưng chưa được bật: hỏi lại.
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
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

  document.querySelectorAll('.tab[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      if (current === b.dataset.tab) window.scrollTo({ top: 0, behavior: 'smooth' });
      else show(b.dataset.tab);
    }),
  );
  document.getElementById('train').addEventListener('click', () => startTraining());
  document.getElementById('app').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]')?.dataset.go;
    if (go === 'back') nav.back();
    else if (go) nav.go(go);
  });
  document.addEventListener('trainer-closed', () => markAllDirty());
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
    if (!document.hidden) checkNewDay();
  }, 60000);

  show(location.hash.slice(1) || 'today');
  document.body.classList.add('ready');
  const notice = takeUpgradeNotice();
  if (notice) toast(notice, { duration: 8000 });
  registerSW();
  requestPersist();
}

start();
