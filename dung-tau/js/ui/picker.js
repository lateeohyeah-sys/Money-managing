// Chọn điểm đi/đến: gõ tên ga, quán, địa chỉ, loại địa điểm; hoặc vị trí hiện tại, bản đồ, nơi hay đi.
import { h, put, icon, ja, toast, $ } from './dom.js';
import { t, catName, latin, metersText } from '../i18n.js';
import { S, recentPlace, isFav, toggleFav } from '../store.js';
import { app } from '../state.js';
import { call, latest } from '../rpc.js';
import { iconBtn, num, placeText, spinner, ink, unsure } from './parts.js';
import { back, go } from '../nav.js';
import { locate, refPoint } from '../geo.js';

const ICON = { restaurant: 'pin', city: 'map', town: 'map', addr: 'pin', point: 'pin' };
/** Nhận nơi đã chọn rồi về màn hình trước; chọn trên bản đồ (mở từ ô tìm) thì lùi hai bước. */
export function choose(w, p, steps, r) { // r: đang đổi điểm đi/đến ngay trên trang kết quả
  const { kind, ...x } = p, v = x.id ? { id: x.id, ja: x.ja, en: x.en, lat: x.lat, lon: x.lon } : { name: x.name || t('point'), lat: x.lat, lon: x.lon, city: x.city || '', here: x.here, ...(x.doubt != null ? { doubt: x.doubt } : {}) };
  recentPlace(v); if (r) app.patch = { [w]: v }; else if (w !== 'lich') app.form[w] = v; else { const f = app.onPick; app.onPick = null; f?.(v); } back(steps);
}

/** Một dòng kết quả. */
export function placeRow(p, onpick, extra) {
  const fav = iconBtn('star', isFav(p) ? t('favDel') : t('favAdd'), e => { e.stopPropagation(); toggleFav(p); fav.classList.toggle('on', isFav(p)); }, 'small fav' + (isFav(p) ? ' on' : ''));
  if (p.id) return h('li', null, h('button', { class: 'rowbtn res', onclick: () => onpick(p) }, h('span', { class: 'ri sta' }, icon('train', 20)), h('span', { class: 'grow' }, h('span', { class: 'rn' }, ja(p.ja), latin(p) ? h('small', null, latin(p)) : null), p.lines ? h('span', { class: 'rl' }, p.lines.slice(0, 7).map(l => h('span', { class: 'mini', style: { '--c': l.color, '--i': ink(l.color) } }, ja(l.ja))), p.lines.length > 7 ? `+${p.lines.length - 7}` : null) : null, p.inside ? h('span', { class: 'rs' }, t('insideSta', { c: p.inside.name, g: p.inside.gate })) : null), p.dist != null ? h('small', { class: 'rd' }, metersText(p.dist)) : null), fav, extra);
  const sub = [p.cat && p.cat !== 'other' ? catName(p.cat) : '', p.city || p.pref || ''].filter(Boolean).join(' · ');
  return h('li', null, h('button', { class: 'rowbtn res', onclick: () => onpick(p) }, h('span', { class: 'ri' }, icon(ICON[p.kind] || 'pin', 20)), h('span', { class: 'grow' }, h('span', { class: 'rn' }, h('span', { lang: 'ja' }, p.name)), h('span', { class: 'rs' }, sub, p.near ? h('span', null, sub ? ' · ' : '', t('nearSta', { s: p.near.ja, m: metersText(p.near.m) })) : null), p.doubt != null ? h('span', { class: 'rs' }, unsure(p, true)) : null), p.dist != null ? h('small', { class: 'rd' }, metersText(p.dist)) : null), fav);
}

export function picker(el, { w = 'to', r }) {
  w = w === 'from' || w === 'lich' ? w : 'to'; const quick = latest('quick'), find = latest('find'); let timer = 0, seq = 0;
  const out = h('div', { class: 'pbody' }), input = h('input', { type: 'search', class: 'q', placeholder: t(w === 'from' ? 'fromPh' : 'toPh'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': t(w === 'from' ? 'pickFrom' : 'pickTo') });
  const wipeQ = iconBtn('close', t('del'), () => { input.value = ''; wipeQ.hidden = true; start(); input.focus(); }, 'small wipe'); wipeQ.hidden = true;
  const pick = p => choose(w, p, 1, r), ref = refPoint(w === 'to' ? app.form.from : w === 'lich' ? app.near : null);
  const start = async () => {
    const near = h('div'), recents = S.places.filter(p => !isFav(p)).slice(0, 8);
    put(out, h('div', { class: 'quick' },
      h('button', { class: 'rowbtn', onclick: async e => { const b = e.currentTarget; b.classList.add('busy'); const p = await locate(); b.classList.remove('busy'); if (p.error) toast(p.error, 4500); else pick(p); } }, icon('gps'), t('here')),
      h('button', { class: 'rowbtn', onclick: () => go('bando', { w, r }) }, icon('map'), t('pickMap'))),
    ...(S.fav.length ? [h('h2', null, t('favs')), h('ul', { class: 'plain' }, S.fav.map(p => placeRow(p, pick)))] : []), ...(recents.length ? [h('h2', null, t('recent')), h('ul', { class: 'plain' }, recents.map(p => placeRow(p, pick)))] : []), near);
    if (ref.lat) { const L = await call('near', ref.lat, ref.lon, 6).catch(() => []); if (L.length) put(near, h('h2', null, t('nearby')), h('ul', { class: 'plain' }, L.map(p => placeRow(p, pick)))); }
  };
  const show = (r, text, full) => {
    const L = r.list || r; const kids = [];
    if (r.outside && full) kids.push(h('p', { class: 'warnline' }, t('outPlace', { c: text }))); else if (r.weak && full) kids.push(h('p', { class: 'warnline' }, t('weakHit', { c: text }))); if (r.near && full) kids.push(h('p', { class: 'hint' }, t('addrNear'))); if (r.cat?.need) kids.push(h('p', { class: 'hint' }, t('needArea', { c: text })));
    if (L.length) kids.push(h('ul', { class: 'plain results' }, L.map(p => placeRow(p, pick)))); else if (full) kids.push(h('p', { class: 'hint' }, t(r.link ? 'linkShort' : 'noResult')), h('button', { class: 'btn', onclick: () => go('bando', { w, r }) }, icon('map', 18), t('pickMap')));
    if (r.missed) kids.push(h('p', { class: 'hint' }, t('missedShard'))); if (!full) kids.push(spinner(t('searching'))); put(out, ...kids); out.dataset.q = full ? text : '';
  };
  const run = async () => {
    const text = input.value.trim(), k = ++seq; clearTimeout(timer); wipeQ.hidden = !input.value; if (!text) { start(); return; }
    const ctx = { ...ref, w, online: S.net.gsi && navigator.onLine !== false, limit: 24 }, q = await quick(text, ctx).catch(() => null); if (k !== seq) return; if (q) show(q, text, false);
    timer = setTimeout(async () => { const r = await find(text, ctx).catch(e => ({ list: [], error: e })); if (k === seq && r) show(r, text, true); }, 140);
  };
  input.addEventListener('input', run); input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { const b = out.dataset.q === input.value.trim() && $('.results .rowbtn', out); if (b) b.click(); else input.blur(); } });
  el.append(h('div', { class: 'picker' }, h('header', { class: 'bar' }, iconBtn('back', t('back'), back), h('h1', { class: 'vh' }, t(w === 'from' ? 'pickFrom' : 'pickTo')), h('div', { class: 'qbox' }, input, wipeQ)), out));
  start(); input.focus({ preventScroll: true }); requestAnimationFrame(() => input.focus()); return () => { clearTimeout(timer); seq++; };
}
export { num, placeText };
