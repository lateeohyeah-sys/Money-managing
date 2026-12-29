// Cài đặt: vé tháng, đi bộ/đổi tàu, cách chọn đường, mạng và riêng tư, tải sẵn địa điểm.
import { h, put, icon, toast, ask } from './dom.js';
import { t, LANGS, latin, setLang, count } from '../i18n.js';
import { S, set, wipe } from '../store.js';
import { app, refreshPass } from '../state.js';
import { call } from '../rpc.js';
import { bar, seg, toggle } from './parts.js';
import { back, go, nav } from '../nav.js';
import { applyTheme } from '../theme.js';
import { preload } from '../offline.js';
import { APP_VERSION } from '../version.js';

const opt = (label, ctl, sub) => h('div', { class: 'opt' }, h('span', null, label), ctl, sub ? h('p', { class: 'hint' }, sub) : null);
const pick = (label, key, list, f = x => x) => opt(label, seg(S[key], list.map(x => [x, f(x)]), v => set({ [key]: v }), label));

/** Vé tháng: mỗi đoạn là một tuyến + ga đầu + ga cuối. Vé đi nhiều tuyến thì thêm đoạn. */
function passBox() {
  const el = h('div', { class: 'card' });
  const draw = async () => {
    const lines = await call('passLines'), z = await refreshPass(), P = S.pass, save = p => { set({ pass: { ...S.pass, ...p } }); draw(); };
    const one = (g, i) => {
      const L = lines.find(l => l.stops.some(s => s.id === g.a)) || lines[0], upd = x => { const segs = P.segs.map((y, j) => (j === i ? { ...y, ...x } : y)); save({ segs, seen: true }); };
      const stations = (val, k) => h('select', { 'aria-label': t(k), onchange: e => upd({ [k === 'from' ? 'a' : 'b']: e.target.value }) }, L.stops.map(s => h('option', { value: s.id, selected: s.id === val }, `${s.code ? s.code + ' ' : ''}${s.ja}${latin(s) ? ' ' + s.en : ''}`)));
      const groups = new Map(); for (const l of lines) { const o = latin({ en: 1 }) ? `${l.op} ${l.opEn}` : l.op; if (!groups.has(o)) groups.set(o, []); groups.get(o).push(l); }
      return h('div', { class: 'segline' }, h('div', { class: 'hrow' }, h('b', null, t('passSeg', { n: i + 1 })), P.segs.length > 1 ? h('button', { class: 'link', onclick: () => save({ segs: P.segs.filter((_, j) => j !== i) }) }, t('del')) : null),
        h('select', { 'aria-label': t('passLine'), onchange: e => { const l = lines.find(x => x.id === e.target.value); upd({ a: l.stops[0].id, b: l.stops[l.stops.length - 1].id }); } }, [...groups].map(([o, ls]) => h('optgroup', { label: o }, ls.map(l => h('option', { value: l.id, selected: l === L }, l.ja + (latin(l) ? ` ${l.en}` : '')))))),
        h('div', { class: 'two' }, stations(g.a, 'from'), stations(g.b, 'to')));
    };
    put(el, ...[toggle(P.on, t('passUse'), v => save({ on: v })), h('p', { class: 'hint' }, t('passHow')), ...(P.on ? [...P.segs.map(one), h('p', { class: 'hint' }, t('passStops', { n: z.length })), P.segs.length < 4 ? h('button', { class: 'link', onclick: () => { const g = P.segs[P.segs.length - 1], sta = lines.find(l => l.stops.some(s => s.id === g.b)); const l = lines.find(x => x !== sta && x.op === sta?.op) || sta || lines[0]; save({ segs: [...P.segs, { a: l.stops[0].id, b: l.stops[l.stops.length - 1].id }] }); } }, icon('add', 18), t('passAdd')) : null, P.seen ? null : h('p', { class: 'note' }, icon('info', 16), t('passGuess'))] : [])].filter(Boolean));
  };
  draw().catch(e => { put(el, h('p', { class: 'hint' }, String(e.message))); }); return el;
}

function preloadBox() {
  const el = h('div', { class: 'card' }); let job = null;
  const draw = async () => { const st = await preload.status(); const done = st.have >= st.total; const fill = h('i', { style: { width: `${(st.have / st.total * 100).toFixed(1)}%` } }), btn = h('button', { class: 'btn' }, icon('dl', 20), h('span', null, done ? t('preloadDone') : t('preloadGo'))); if (done) btn.disabled = true;
    btn.addEventListener('click', async () => { if (job) { job.stop = true; return; } job = { stop: false }; btn.lastChild.textContent = t('preloadStop'); try { await preload.run((a, b) => { fill.style.width = `${(a / b * 100).toFixed(1)}%`; }, job); } catch { toast(t('loadFail')); } job = null; draw(); });
    put(el, h('p', null, t('preloadText', { n: count(st.count), s: st.mb })), h('div', { class: 'meter' }, fill), btn); };
  draw().catch(() => { el.hidden = true; }); return [el, () => { if (job) job.stop = true; }];
}

export function settings(el) {
  const [pre, stop] = preloadBox(), n = x => t('min', { n: x }), y = x => (x ? `+${x}¥` : t('none')), m = x => (x ? `${x} m` : t('none'));
  el.append(h('div', { class: 'set' }, bar(t('settings'), back),
    h('h2', null, t('pass')), passBox(),
    h('h2', null, t('options')), h('div', { class: 'card' }, toggle(S.paid, t('paidOpt'), v => set({ paid: v })), toggle(S.prefY, t('prefY'), v => set({ prefY: v })), pick(t('yLimit'), 'yMaxMin', [5, 10, 15, 20, 30], x => n(x)), pick(t('yLimitYen'), 'yMaxYen', [0, 100, 200, 300, 500], y), pick(t('fareKind'), 'kind', [0, 1], x => t(x ? 'paper' : 'ic')), pick(t('vot'), 'vot', [10, 25, 40, 60], x => `${x}¥`)),
    h('h2', null, t('walking')), h('div', { class: 'card' }, toggle(S.oneStation, t('oneSta'), v => set({ oneStation: v })), h('p', { class: 'hint' }, t('oneStaHint')), opt(t('speed'), seg(S.speedKmh, [[3.6, t('slow')], [4.5, t('normal')], [5.4, t('quick')]], v => set({ speedKmh: v }), t('speed'))), pick(t('buffer'), 'buffer', [0, 1, 2, 3, 5], n), pick(t('safety'), 'safety', [0, 5, 10, 15], n), pick(t('maxWalk'), 'maxWalk', [600, 1000, 1500, 2000], m), pick(t('longSet'), 'longWalk', [400, 600, 800, 1000], m), h('p', { class: 'hint' }, t('longHint'))),
    h('h2', null, t('language')), h('div', { class: 'card' }, seg(S.lang, LANGS, v => { set({ lang: v }); setLang(v); nav.redraw(); }, t('language')), opt(t('theme'), seg(S.theme, [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], v => { set({ theme: v }); applyTheme(); }, t('theme')))),
    h('h2', null, t('preload')), pre,
    h('h2', null, t('privacy')), h('div', { class: 'card' }, toggle(S.net.gsi, t('onGsi'), v => set({ net: { ...S.net, gsi: v } })), toggle(S.net.map, t('onMap'), v => set({ net: { ...S.net, map: v } })), toggle(S.net.walk, t('onWalk'), v => set({ net: { ...S.net, walk: v } })), h('p', { class: 'hint' }, t('privText')), h('button', { class: 'link', onclick: async () => { if (await ask(t('wipeAsk'), t('del'), t('cancel'))) { wipe(); toast(t('wiped')); } } }, icon('trash', 18), t('wipe'))),
    h('h2', null, t('about')), h('ul', { class: 'plain' }, h('li', null, h('button', { class: 'rowbtn', onclick: () => go('dulieu') }, icon('info'), h('span', { class: 'grow' }, t('about')), icon('next', 18)))), h('p', { class: 'hint center' }, h('br'), t('version', { v: APP_VERSION }))));
  return () => { stop(); refreshPass().catch(() => 0); app.plan = null; };
}
