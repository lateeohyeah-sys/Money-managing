// Dữ liệu lấy từ đâu, đã đo đúng tới mức nào, còn thiếu gì.
import { h, ja } from './dom.js';
import { t, latin, count } from '../i18n.js';
import { call } from '../rpc.js';
import { bar } from './parts.js';
import { back } from '../nav.js';

const DOCS = 'https://github.com/lateeohyeah-sys/Money-managing/tree/main/dung-tau/docs';
const SRC = [['srcTime', 'Mini Tokyo 3D (MIT)', 'https://github.com/nagix/mini-tokyo-3d'], ['srcPlat', 'OpenStreetMap (ODbL), Wikipedia 日本語版 (CC BY-SA 4.0)', 'https://www.openstreetmap.org/copyright'], ['srcFare', 'farechart (MPL-2.0)', 'https://github.com/smartfoloo/farechart'], ['srcPlace', 'Overture Maps (CDLA-Permissive 2.0), OpenStreetMap (ODbL), OpenAddresses (CC BY 4.0), 国土地理院', 'https://docs.overturemaps.org/attribution/'], ['srcMap', 'MapLibre GL JS (BSD-3), OpenFreeMap, © OpenMapTiles, © OpenStreetMap contributors, OSRM/FOSSGIS', 'https://openfreemap.org']];
const link = (u, s) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, s), dots = (...k) => h('ul', { class: 'dots' }, k.flat().filter(Boolean).map(x => h('li', null, x)));
export function about(el) {
  const body = h('div', { class: 'set about' }, bar(t('about'), back)); el.append(body);
  (async () => {
    const [i, L, q] = await Promise.all([call('info'), call('coverage'), fetch('data/quality.json').then(r => (r.ok ? r.json() : null)).catch(() => null)]), f = count, old = L.filter(x => x.old);
    const list = h('ul', { class: 'cov' }, [...L].sort((a, b) => a.old - b.old || 0).map(x => h('li', { style: { '--c': x.color } }, h('i'), h('span', { class: 'grow' }, ja(`${x.op} ${x.ja}`), latin(x) ? h('small', null, ' ' + x.en) : null), h('small', { class: x.old ? 'warnline' : '' }, x.upd, x.old ? ` · ${t('covOld')}` : ''))));
    body.append(h('h2', null, t('dataHead')), h('div', { class: 'card' }, h('p', null, t('aboutLines', { n: f(i.lines), s: f(i.stations), t: f(i.trips) })), h('p', { class: 'hint' }, t('dSched'))),
      ...(q ? [h('h2', null, t('accuracyH')), h('div', { class: 'card' }, dots(t('acFare', { a: f(q.fares.pct), n: f(q.fares.pairs), k: q.fares.nets }), t('acTime', { a: f(q.times.pct), n: f(q.times.n) }), t('acStop', { a: f(q.stops.pct), n: f(q.stops.n) }), q.routes ? t('acRoute', { a: f(q.routes.ok), n: f(q.routes.n) }) : null, q.places ? t('acPlace', { a: f(q.places.ok), n: f(q.places.n) }) : null))] : []),
      h('h2', null, t('limits')), h('div', { class: 'card' }, dots(t('lim1'), q ? t('lim2', { p: f(q.platforms.known) }) : null, t('lim3'), t('lim4'), t('lim5'), t('lim6')), h('p', null, h('b', null, t('covNone'), ': '), t('covList'))),
      h('h2', null, t('covH')), h('div', { class: 'card' }, h('details', null, h('summary', null, `${L.length - old.length} + ${old.length} ${t('covOld')}`), list)),
      h('h2', null, t('sources')), h('div', { class: 'card' }, dots(SRC.map(([k, s, u]) => [h('b', null, t(k), ': '), k === 'srcFare' ? t('srcFareText') + ': Wikipedia 日本語版 (CC BY-SA 4.0), ' : null, link(u, s)])), h('p', null, link(DOCS, t('docs')))));
  })().catch(e => { body.append(h('p', { class: 'hint' }, String(e.message || e))); });
}
