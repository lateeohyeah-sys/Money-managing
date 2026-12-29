// Màn hình chính: vé tháng, ô tìm đường, công tắc Yūrakuchō, nơi hay đi.
import { h, put, icon, ja, toast, ask } from './dom.js';
import { t, yen, dateText, latin, LANGS } from '../i18n.js';
import { S, set, isFav, samePlace } from '../store.js';
import { app, enc } from '../state.js';
import { call } from '../rpc.js';
import { hm, iconBtn, lineTag, num, placeText, seg, toggle, typeTag, until, plat, passed, destText } from './parts.js';
import { tokyoNow, serviceTime, addDays } from '../engine/calendar.js';
import { nav, go } from '../nav.js';
import { locate } from '../geo.js';
import { installCard } from './install.js';
import { tripCard } from './trip.js';

export function home(el) {
  const f = app.form; if (f.mode !== 'now' && f.date && f.date < serviceTime(tokyoNow().date, tokyoNow().min).date) Object.assign(f, { mode: 'now', date: null, min: null }); // ngày đã chọn trôi qua rồi
  const body = h('div', { class: 'home' }), stop = [];
  const search = () => { if (!f.from || !f.to) { toast(t('pickBoth')); return; } if (samePlace(f.from, f.to)) { toast(t('samePlace')); return; } go('kq', { q: enc(f) }); };
  const field = (k, ph) => { const p = f[k]; return h('button', { class: 'field' + (p ? '' : ' empty'), onclick: () => go('tim', { w: k }) }, h('span', { class: 'fl' }, t(k)), p ? placeText(p) : h('span', { class: 'ph' }, t(ph))); };
  const form = h('section', { class: 'card form' });
  const drawForm = () => {
    const today = serviceTime(tokyoNow().date, tokyoNow().min).date;
    put(form, 
      h('div', { class: 'ends' }, h('div', { class: 'fields' }, field('from', 'fromPh'), field('to', 'toPh')), iconBtn('swap', t('swap'), () => { [f.from, f.to] = [f.to, f.from]; drawForm(); }, 'swap')),
      f.from ? null : h('button', { class: 'link', onclick: async () => { toast(t('locating')); const p = await locate(); if (p.error) { toast(p.error, 4500); return; } f.from = p; drawForm(); } }, icon('gps', 18), t('here')),
      seg(f.mode, ['now', 'depart', 'arrive', 'first', 'last'].map(m => [m, t(m)]), m => { f.mode = m; if (m !== 'now' && !f.date) { const n = tokyoNow(); f.date = m === 'first' ? (serviceTime(n.date, n.min).min > 330 ? addDays(today, 1) : today) : m === 'last' ? today : n.date; f.min = n.min; } drawForm(); }, t('depart')),
      f.mode === 'now' ? null : h('div', { class: 'when' },
        h('label', null, h('input', { type: 'date', value: f.date || today, 'aria-label': t('today'), onchange: e => { if (e.target.value) f.date = e.target.value; } })),
        f.mode === 'depart' || f.mode === 'arrive' ? h('label', null, h('input', { type: 'time', value: `${String(Math.floor((f.min ?? 0) / 60)).padStart(2, '0')}:${String((f.min ?? 0) % 60).padStart(2, '0')}`, 'aria-label': t(f.mode), onchange: e => { const [a, b] = e.target.value.split(':').map(Number); if (Number.isFinite(a)) f.min = a * 60 + b; } })) : null),
      h('div', { class: 'ytoggle', style: { '--c': '#C1A470' } }, h('span', { class: 'lcode round', style: { '--c': '#C1A470', '--i': '#111' } }, 'Y'),
        toggle(S.prefY, [t('prefY'), S.lang === 'ja' ? null : [' ', ja('有楽町線', 'soft')]], v => { set({ prefY: v }); sub.textContent = v ? t('prefYOn', { m: S.yMaxMin, y: S.yMaxYen, n: 2 * S.yMaxMin }) : t('prefYOff'); })),
      sub, h('button', { class: 'btn pri big', onclick: search }, icon('search'), t('go')));
  };
  const sub = h('p', { class: 'hint ysub' }, S.prefY ? t('prefYOn', { m: S.yMaxMin, y: S.yMaxYen, n: 2 * S.yMaxMin }) : t('prefYOff'));

  // --- thẻ vé tháng: các chuyến sắp tới trên đoạn đi hằng ngày
  const pass = h('section', { class: 'card pass' });
  const drawPass = async () => {
    const segs = S.pass.segs; if (!S.pass.on || !segs.length) { pass.hidden = true; return; } pass.hidden = false;
    const a = segs[0].a, b = segs[segs.length - 1].b, n = tokyoNow(), auto = n.min >= 780 || n.min < 180, rev = S.flip === null || S.flip.d !== n.date ? auto : S.flip.v, [x, y] = rev ? [b, a] : [a, b];
    const d = await call('direct', x, y, n.date, n.min, { count: 3 }).catch(() => null); if (!d) { pass.hidden = true; return; }
    const q = { from: { id: x, ja: d.from.ja, en: d.from.en }, to: { id: y, ja: d.to.ja, en: d.to.en }, mode: 'now' }, Lc = d.list[0]?.line || d.first?.line, open = () => go('ga', { q: enc(q), k: '0' }); // thẻ này ghi tàu đi thẳng thì chế độ ở ga cũng chỉ tàu đi thẳng
    pass.style.setProperty('--c', Lc?.color || '#888');
    put(pass, 
      h('div', { class: 'ph' }, h('span', { class: 'pt' }, t('commute')), h('span', { class: 'free' }, yen(0)), h('span', { class: 'grow' }), iconBtn('swap', t('swap'), () => { set({ flip: { d: n.date, v: !rev } }); drawPass(); }, 'small')),
      h('button', { class: 'pr', onclick: () => go('kq', { q: enc(q) }) }, num(d.from.code, Lc?.color, Lc?.op), h('span', { class: 'sta' }, ja(d.from.ja), h('small', null, latin(d.from))), h('span', { class: 'arrow', 'aria-hidden': 'true' }, '→'), num(d.to.code, Lc?.color, Lc?.op), h('span', { class: 'sta' }, ja(d.to.ja), h('small', null, latin(d.to)))),
      d.list.length ? h('ul', { class: 'deps' }, d.list.map((r, i) => { const m = until(d.date, r.dep); return h('li', { class: i ? '' : 'first' }, h('span', { class: 'dt' }, h('b', null, hm(r.dep)), h('small', null, '→ ', hm(r.arr))), h('span', { class: 'dd' }, destText(r.dest), typeTag(r.type)), h('span', { class: 'dr' }, plat(r.plat, { bare: true }), h('small', null, m <= 0 ? t('bmNow') : t('bmIn', { n: m })))); })) : h('p', { class: 'warnline' }, t('noMore')),
      h('div', { class: 'pf' }, d.last ? h('span', { class: until(d.date, d.last.dep) < 60 ? 'hot' : '' }, t('lastTrain', { t: hm(d.last.dep) }), until(d.date, d.last.dep) < 240 ? ` · ${passed(until(d.date, d.last.dep))}` : '') : null, d.list.length ? h('button', { class: 'btn sm', onclick: open }, icon('board', 18), t('standHere')) : d.first ? h('span', null, t('firstAt', { t: hm(d.first.dep) })) : null));
  };

  // --- nơi hay đi, đường đã lưu, tìm gần đây
  const lists = h('div', { class: 'lists' });
  const drawLists = () => {
    const pick = p => { if (!f.from) f.from = null; f.to = p; if (f.from && !samePlace(f.from, p)) search(); else { drawForm(); scrollTo({ top: 0, behavior: 'smooth' }); } };
    put(lists, ...[
      S.fav.length ? h('section', null, h('h2', null, t('favs')), h('div', { class: 'chips' }, S.fav.map(p => h('button', { class: 'chip', onclick: () => pick(p) }, icon('star', 16), placeText(p))))) : null,
      S.saved.length ? h('section', null, h('h2', null, t('savedRoutes')), h('ul', { class: 'plain' }, S.saved.map((s, i) => h('li', null, h('button', { class: 'rowbtn', onclick: () => go('kq', { q: enc({ ...s, mode: 'now' }) }) }, icon('star', 18), h('span', { class: 'grow' }, placeText(s.from), h('span', { class: 'arrow' }, ' → '), placeText(s.to))), iconBtn('trash', t('del'), () => { set({ saved: S.saved.filter((_, j) => j !== i) }); drawLists(); }, 'small'))))) : null,
      S.hist.length ? h('section', null, h('div', { class: 'hrow' }, h('h2', null, t('recent')), h('button', { class: 'link', onclick: async () => { set({ hist: [] }); drawLists(); } }, t('clear'))), h('ul', { class: 'plain' }, S.hist.slice(0, 8).map(q => h('li', null, h('button', { class: 'rowbtn', onclick: () => go('kq', { q: enc({ ...q, mode: 'now' }) }) }, icon('clock', 18), h('span', { class: 'grow' }, placeText(q.from), h('span', { class: 'arrow' }, ' → '), placeText(q.to))))))) : null,
      !S.fav.length && !S.hist.length ? h('p', { class: 'hint center' }, t('emptyHome')) : null].filter(Boolean));
  };
  const off = h('p', { class: 'offline', hidden: navigator.onLine !== false }, t('offline')), net = () => { off.hidden = navigator.onLine !== false; }; addEventListener('online', net); addEventListener('offline', net);
  body.append(h('header', { class: 'top' }, h('img', { src: 'icons/favicon.svg', alt: '', width: 34, height: 34 }), h('div', { class: 'grow' }, h('h1', null, t('app')), h('small', null, t('tagline'))),
    h('button', { class: 'langbtn', 'aria-label': t('language'), onclick: () => { const L = LANGS.map(x => x[0]); set({ lang: L[(L.indexOf(S.lang) + 1) % 3] }); nav.redraw(); } }, S.lang.toUpperCase()), iconBtn('gear', t('settings'), () => go('caidat'))), off, pass, form, tripCard(), installCard(), lists);
  el.append(body); drawForm(); drawPass(); drawLists();
  const id = setInterval(() => { if (!document.hidden) drawPass(); }, 20000), vis = () => { if (!document.hidden) drawPass(); }; document.addEventListener('visibilitychange', vis);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); removeEventListener('online', net); removeEventListener('offline', net); for (const x of stop) x(); };
}
export { ask, dateText, isFav, lineTag };
