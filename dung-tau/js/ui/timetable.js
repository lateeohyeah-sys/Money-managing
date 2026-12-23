// Bảng giờ của một ga: mọi tuyến, mọi hướng trong 90 phút tới.
import { h, icon, ja, toast } from './dom.js';
import { t, dateText, latin } from '../i18n.js';
import { app } from '../state.js';
import { call } from '../rpc.js';
import { bar, destText, hm, lineTag, plat, spinner, staName, typeTag, until } from './parts.js';
import { serviceName } from './results.js';
import { back, go } from '../nav.js';
import { recentPlace } from '../store.js';
import { tokyoNow } from '../engine/calendar.js';

export function timetable(el, { id }) {
  let dead = false; const body = h('div', { class: 'ttbody' }, spinner(t('loading'))); el.append(h('div', { class: 'ttv' }, bar(t('openTt'), back), body));
  const draw = async () => {
    const n = tokyoNow(), s = await call('timetable', id, n.date, n.min, 90).catch(() => null); if (dead) return; if (!s) { body.replaceChildren(h('p', { class: 'hint' }, t('noResult'))); return; }
    const set = w => () => { const p = { id, ja: s.ja, en: s.en, lat: s.lat, lon: s.lon }; app.form[w] = p; recentPlace(p); toast(`${t(w)}: ${s.ja}`); go('', {}); };
    body.replaceChildren(h('section', { class: 'card sthead' }, staName(s, 'xl'), s.kana ? h('small', { lang: 'ja', class: 'hint' }, s.kana) : null, h('div', { class: 'acts' }, h('button', { class: 'btn', onclick: set('from') }, t('fromHere')), h('button', { class: 'btn pri', onclick: set('to') }, t('toHere'))), h('p', { class: 'hint' }, serviceName(s.service), ' · ', dateText(s.date), ' · ', t('bmSched'))),
      ...(s.dirs.length ? s.dirs.map(d => h('section', { class: 'card ttd', style: { '--c': d.line.color } }, h('div', { class: 'tth' }, lineTag(d.line), d.dir ? h('span', { class: 'hint' }, ja(d.dir.ja), latin(d.dir) ? ` ${latin(d.dir)}` : '') : null), h('ul', { class: 'live' }, d.rows.slice(0, 10).map(r => { const m = until(s.date, r.dep); return h('li', null, h('b', null, hm(r.dep)), h('span', { class: 'grow' }, destText(r.dest), typeTag(r.type)), h('span', { class: 'cd' }, m <= 0 ? t('bmNow') : t('bmIn', { n: m }), plat(r.plat, { bare: true }))); })))) : [h('p', { class: 'hint center' }, icon('info', 18), ' ', t('ttEmpty'))]));
  };
  draw(); const k = setInterval(() => { if (!document.hidden) draw(); }, 30000); return () => { dead = true; clearInterval(k); };
}
