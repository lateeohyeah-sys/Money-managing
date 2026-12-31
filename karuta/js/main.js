// Khởi động, chuyển màn hình, báo bản mới.
import * as audio from './audio.js';
import { closeSheets, h, icon, toast } from './ui.js';
import { load, onChange, start as startStore, state } from './store.js';
import { inClaude } from './platform.js';
import { fetchMedia, pauseMedia } from './media.js';
import home from './views/home.js';
import learn from './views/learn.js';
import play from './views/play.js';
import karuta from './views/karuta.js';
import quiz from './views/quiz.js';
import listen from './views/listen.js';
import cards from './views/cards.js';
import progress from './views/progress.js';

const TABS = [
  ['hom-nay', 'Hôm nay', 'today'],
  ['choi', 'Chơi', 'play'],
  ['the', 'Thẻ', 'cards'],
  ['tien-do', 'Tiến độ', 'progress'],
];
// tên trên địa chỉ → [màn hình, tab đang sáng (null = màn hình phủ kín, ẩn thanh tab)]
const VIEWS = {
  'hom-nay': [home, 'hom-nay'],
  hoc: [learn, null],
  choi: [play, 'choi'],
  karuta: [karuta, null],
  'phan-biet': [quiz, null],
  'am-doc': [quiz, null],
  'han-viet': [quiz, null],
  'ghep-cau': [learn, null],
  'tinh-huong': [learn, null],
  luyen: [learn, null],
  dich: [learn, null],
  nghe: [listen, null],
  the: [cards, 'the'],
  'tien-do': [progress, 'tien-do'],
};

const root = () => document.getElementById('view');
let leave = null;
let current = '';

export function go(name, { replace = false } = {}) {
  const url = `#${name}`;
  if (location.hash === url) return show();
  if (replace) {
    history.replaceState(null, '', url);
    show();
  } else location.hash = url;
}

function show() {
  const hash = location.hash.slice(1) || 'hom-nay';
  const [name, ...rest] = hash.split('/');
  const [view, tab] = VIEWS[name] || VIEWS['hom-nay'];
  audio.stop();
  closeSheets();
  leave?.();
  leave = null;
  const same = current === name;
  current = name;
  document.documentElement.dataset.view = VIEWS[name] ? name : 'hom-nay';
  document.documentElement.classList.toggle('no-tabs', tab === null);
  for (const b of document.querySelectorAll('.tab')) {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  const el = root();
  el.replaceChildren();
  el.className = '';
  leave = view.render(el, { name, arg: rest.join('/'), go }) || null;
  if (!same) scrollTo(0, 0);
}

// Trong Claude, khung xem tự đặt data-theme theo giao diện của Claude: "Theo máy" khi đó nghĩa là theo khung.
let frame = '';
let shown = '';
function watchFrame() {
  const el = document.documentElement;
  frame = el.dataset.theme || '';
  new MutationObserver(() => {
    const v = el.dataset.theme || '';
    if (v === shown) return; // chính app vừa đổi
    frame = v;
    applySettings();
  }).observe(el, { attributeFilter: ['data-theme'] });
}

export function applySettings() {
  const { set } = state();
  const el = document.documentElement;
  shown = set.theme === 'auto' ? frame : set.theme;
  if (shown) el.dataset.theme = shown;
  else delete el.dataset.theme;
  el.classList.toggle('no-furi', !set.furi);
  audio.setSfx(set.sfx);
  // Màu thanh trạng thái theo giao diện đang chọn
  const dark = shown ? shown === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = dark ? '#15161c' : '#ffffff';
}

export async function boot() {
  document.querySelector('.tabbar').append(
    ...TABS.map(([id, name, ic]) => h('button', { type: 'button', class: 'tab', data: { tab: id }, onclick: () => go(id) }, icon(ic, 25), h('span', null, name))),
  );
  // Kho dữ liệu của máy có lúc không trả lời: nói rõ thay vì để màn hình trống
  const slow = setTimeout(() => document.getElementById('view').replaceChildren(h('p', { class: 'slow' }, 'Đang đọc tiến độ đã lưu… Chờ lâu quá thì tắt hẳn app rồi mở lại.')), 4000);
  await load();
  clearTimeout(slow);
  startStore();
  watchFrame();
  applySettings();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
  window.addEventListener('hashchange', show);
  // Mỗi bản Safari coi một loại sự kiện khác nhau là "người dùng vừa chạm": nghe hết, mở được loa rồi thì thôi
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, audio.unlock, { capture: true, passive: true });
  window.addEventListener('karuta-save-failed', () => toast('Máy không cho lưu tiến độ. Đừng mở trang này ở chế độ ẩn danh.'));
  // Dữ liệu từ máy khác tới: vẽ lại, trừ khi đang học dở hay đang chơi
  onChange(() => {
    applySettings();
    if (!document.documentElement.classList.contains('no-tabs')) show();
  });
  show();
  if (!inClaude()) {
    registerWorker();
    fetchMedia();
  }
}

// ---------- Bản mới ----------

async function registerWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    // Lần đầu có service worker là lúc vừa cài xong, trang đang mở vẫn đúng bản này. Từ lần đổi sau mới là lên bản mới.
    let had = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (had && !reloading) {
        reloading = true;
        location.reload();
      }
      had = true;
    });
    const reg = await navigator.serviceWorker.register('sw.js');
    const offer = () => reg.waiting && navigator.serviceWorker.controller && toast('Đã có bản mới của Karuta công sở.', {
      label: 'Cập nhật',
      run: () => {
        pauseMedia();
        reg.waiting.postMessage('skipWaiting');
      },
    });
    offer();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update().catch(() => {}));
  } catch (e) {
    console.warn('SW', e);
  }
}
