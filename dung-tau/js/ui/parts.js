// Những mảnh giao diện dùng ở nhiều màn hình: huy hiệu tuyến, tên ga, số sân, giờ.
import { h, icon, ja } from './dom.js';
import { t, latin, typeName, typeJa, metersText, dur } from '../i18n.js';
import { hm, tokyoNow } from '../engine/calendar.js';
export { hm };

const DAY = 86400000, abs = (date, min) => Math.round(Date.parse(date) / 60000) + min;
/** Còn bao nhiêu phút tới giờ t của ngày khai thác date (âm = đã qua). */
export function until(date, min) { const n = tokyoNow(); return abs(date, min) - abs(n.date, n.min); }
export const nowIn = date => { const n = tokyoNow(); return abs(n.date, n.min) - abs(date, 0); };
export const soon = m => m > -1 && m < 24 * 60;

/** Chữ đen hay trắng trên nền màu của tuyến. */
export function ink(c) { const v = i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * v(1) + .7152 * v(3) + .0722 * v(5) > .36 ? '#111' : '#fff'; }
const ROUND = new Set(['TokyoMetro', 'Toei', 'YokohamaMunicipal']);

/** Ký hiệu ga: vòng tròn (Metro, Toei) hoặc ô vuông bo góc, viền màu tuyến: "Y 13". */
export function num(code, color, op) {
  if (!code) return null; const m = code.match(/^([A-Za-z]+)-?(\d.*)$/); if (!m) return null;
  return h('span', { class: 'num' + (ROUND.has(op) ? ' round' : ''), style: { '--c': color }, 'aria-label': code }, h('b', null, m[1].toUpperCase()), h('i', null, m[2]));
}
/** Tuyến: ô màu có ký hiệu + tên Nhật + tên La-tinh. Màu luôn đi kèm chữ. */
export function lineTag(L, opt = {}) {
  return h('span', { class: 'ltag' }, h('span', { class: 'lcode' + (ROUND.has(L.op) ? ' round' : ''), style: { '--c': L.color, '--i': ink(L.color) } }, L.code || ''), h('span', { class: 'lname' }, ja(L.ja), !opt.short && latin(L) ? h('small', null, latin(L)) : null));
}
export function typeTag(T) { const n = typeName(T); return h('span', { class: 'type k-' + T.k }, ja(typeJa(T)), n ? h('small', null, n) : null); }
/** Tên ga: chữ Nhật to, La-tinh nhỏ. */
export function staName(s, cls = '') { return h('span', { class: 'sta ' + cls }, ja(s.ja), latin(s) ? h('small', null, latin(s)) : null); }
export function destText(d) { return h('span', { class: 'dest' }, ja(d.ja), latin(d) ? h('small', null, latin(d)) : null); }

/** Số sân kèm mức chắc chắn. Không có dữ liệu thì nhắc nhìn bảng ở ga, không đoán. */
export function plat(p, opt = {}) {
  if (!p || !p.nums.length) return h('span', { class: 'plat ask' }, icon('board', 18), h('span', null, t('platAsk')));
  const st = p.status === 2 ? 'ok' : p.status === 1 ? 'one' : 'bad', note = p.nums.length > 1 || st !== 'ok' ? (st === 'bad' ? t('platConflict') : p.nums.length > 1 ? t('platAsk') : t('platOne')) : opt.full ? t('platOk') : '';
  return h('span', { class: 'plat ' + st }, h('b', null, t('platform', { n: p.nums.join('・') })), p.alt?.length ? h('small', null, t('platAlt', { n: p.alt.join('・') })) : null, note && !opt.bare ? h('small', null, note) : null);
}
export const passed = m => (m < 0 ? t('gone') : t('left', { d: dur(m) }));
export const place = p => (p.id ? p.ja : p.name || t('point'));
export function placeText(p) { return h('span', { class: 'ptext' }, p.id ? [ja(p.ja), latin(p) ? h('small', null, latin(p)) : null] : [h('span', null, p.here ? t('here') : p.name || t('point')), p.city ? h('small', { lang: 'ja' }, p.city) : null]); }
export const walkText = (m, min) => `${metersText(m)} · ${t('min', { n: min })}`;
export const iconBtn = (name, label, onclick, cls = '') => h('button', { class: 'ibtn ' + cls, 'aria-label': label, title: label, onclick }, icon(name));
export function bar(title, onback, ...right) { return h('header', { class: 'bar' }, onback ? iconBtn('back', t('back'), onback) : null, h('h1', null, title), h('span', { class: 'right' }, right)); }
/** Công tắc có chữ Bật/Tắt để không phải nhìn màu mới biết. */
export function toggle(on, label, onchange, sub) {
  const b = h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(!!on), onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); st.textContent = v ? t('on') : t('off'); onchange(v); } }, h('span', { class: 'tl' }, label, sub ? h('small', null, sub) : null), h('span', { class: 'sw' }, h('i')));
  const st = h('em', null, on ? t('on') : t('off')); b.querySelector('.sw').before(st); return b;
}
/** Nhóm nút chọn một. opts: [[giá trị, chữ]] */
export function seg(val, opts, onpick, label) {
  const el = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }); const draw = v => el.replaceChildren(...opts.map(([x, s]) => h('button', { role: 'radio', 'aria-checked': String(x === v), onclick: () => { draw(x); onpick(x); } }, s))); draw(val); return el;
}
export const spinner = text => h('div', { class: 'spin', role: 'status' }, h('i'), h('span', null, text));
export const DAYMS = DAY;
