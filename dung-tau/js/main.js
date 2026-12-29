// Khung ứng dụng: nạp dữ liệu, chọn màn hình theo địa chỉ, cập nhật bản mới.
import { $, h, icon, put } from './ui/dom.js';
import { t, setLang } from './i18n.js';
import { S, loadStore, onChange } from './store.js';
import { app, refreshPass } from './state.js';
import { call } from './rpc.js';
import { nav, here } from './nav.js';
import { applyTheme } from './theme.js';
import { home } from './ui/home.js';
import { picker } from './ui/picker.js';
import { results } from './ui/results.js';
import { detail } from './ui/detail.js';
import { boarding } from './ui/boarding.js';
import { mapScreen } from './ui/map.js';
import { timetable } from './ui/timetable.js';
import { settings } from './ui/settings.js';
import { about } from './ui/about.js';
import { trips } from './ui/trip.js';

const VIEWS = { '': home, tim: picker, kq: results, duong: detail, ga: boarding, bando: mapScreen, gio: timetable, caidat: settings, dulieu: about, lich: trips };
const TITLES = { tim: 'to', kq: 'results', duong: 'timeline', ga: 'stMode', bando: 'map', gio: 'openTt', caidat: 'settings', dulieu: 'about', lich: 'trips' };
let clean = null, last = null, turn = 0, quit = null; const pos = new Map();

/** Quay lại một màn hình thì về đúng chỗ đang xem. Nội dung còn đang tính thì chờ, tối đa 4 giây; người dùng chạm vào là thôi ngay. */
function settle(y) {
  quit?.(); if (!(y > 0)) return; let n = 0, on = true; const EV = ['pointerdown', 'wheel', 'keydown'], stop = () => { on = false; quit = null; for (const e of EV) removeEventListener(e, stop, true); }; for (const e of EV) addEventListener(e, stop, true); quit = stop;
  const go = () => { if (!on) return; scrollTo(0, y); if (scrollY >= y - 2 || n++ > 100) stop(); else setTimeout(go, 40); }; go();
}
function render(pushed) {
  const el = $('#view'), { view, p } = here(), my = ++turn; if (last !== null && !quit) pos.set(last, scrollY); quit?.(); if (clean) { try { clean(); } catch (e) { console.error(e); } clean = null; }
  last = history.state?.d || 0; nav.depth = last; nav.pushed = pushed === true; put(el); document.title = view && TITLES[view] ? `${t(TITLES[view])} · ${t('app')}` : t('app'); document.documentElement.lang = S.lang;
  const end = (VIEWS[view] || home)(el, p) || null; if (my !== turn) { end?.(); return; } // màn hình này vừa mở đã chuyển sang màn khác
  clean = end; if (pushed || pushed === undefined) scrollTo(0, 0); else settle(pos.get(last) || 0);
}
nav.redraw = p => render(p === true);

function notice(text, label, run) { const el = $('#toast'); put(el, h('span', null, text), h('button', { onclick: () => { el.hidden = true; run(); } }, label)); el.hidden = false; }
async function sw() {
  if (!('serviceWorker' in navigator)) return;
  try {
    let had = !!navigator.serviceWorker.controller, re = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !re) { re = true; location.reload(); } had = true; });
    const reg = await navigator.serviceWorker.register('sw.js'), offer = () => reg.waiting && navigator.serviceWorker.controller && notice(t('update'), t('updateNow'), () => reg.waiting.postMessage('skipWaiting'));
    offer(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer)); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update().catch(() => {}));
  } catch (e) { console.warn('SW', e); }
}
function fail(e, old) { put($('#view'), h('div', { class: 'boot' }, icon('warn', 48), h('h1', null, t('app')), h('p', null, t(old ? 'tooOld' : 'loadFail')), h('p', { class: 'hint' }, String(e?.message || e || '')), old ? null : h('p', null, h('button', { class: 'btn pri', onclick: () => location.reload() }, t('retry'))))); }

export async function boot() {
  loadStore(); setLang(S.lang); applyTheme(); history.scrollRestoration = 'manual'; onChange(p => { if (p.lang) setLang(p.lang); if (p.pass) refreshPass().catch(() => 0); });
  if (typeof DecompressionStream === 'undefined') { fail('', true); return; }
  const box = $('#view'); const slow = setTimeout(() => { put(box, h('div', { class: 'boot' }, h('img', { src: 'icons/favicon.svg', alt: '' }), h('h1', null, t('app')), h('p', { class: 'hint' }, t('loading')))); }, 250);
  try { app.info = await call('init'); await refreshPass(); const a = S.pass.segs[0]; if (a) { const s = await call('staOf', a.a); if (s >= 0) { const x = await call('station', s); app.home = { lat: x.lat, lon: x.lon }; } } } catch (e) { clearTimeout(slow); fail(e); return; }
  clearTimeout(slow); if (!history.state) history.replaceState({ d: 0 }, ''); addEventListener('popstate', () => { if (!history.state) history.replaceState({ d: nav.depth }, ''); render(false); }); render(true); sw();
}
