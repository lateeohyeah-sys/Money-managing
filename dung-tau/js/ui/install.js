// Nhắc đưa app ra màn hình chính (iPhone: qua Safari; Android/Chrome: hộp cài sẵn của máy).
import { h, icon } from './dom.js';
import { t } from '../i18n.js';
let ev = null; const cards = new Set();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; for (const d of cards) d(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function installCard() {
  const el = h('section', { class: 'card install' });
  const draw = () => { const ios = navigator.standalone === false && navigator.maxTouchPoints > 0; el.hidden = standalone() || !(ios || ev); if (el.hidden) return; el.replaceChildren(h('div', { class: 'row' }, icon('share'), h('b', { class: 'grow' }, t('install')), ev ? h('button', { class: 'btn sm pri', onclick: async () => { ev.prompt(); await ev.userChoice.catch(() => 0); ev = null; draw(); } }, t('installNow')) : null), ios ? h('p', { class: 'hint' }, t('installIos')) : null); };
  cards.add(draw); draw(); return el;
}
