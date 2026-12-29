// Những mảnh giao diện dùng ở nhiều màn hình: huy hiệu tuyến, tên ga, số sân, giờ.
import { h, put, icon, ja } from './dom.js';
import { t, getLang, latin, typeName, typeJa, metersText, dur } from '../i18n.js';
import { addDays, hm, serviceTime, tokyoNow } from '../engine/calendar.js';
export { hm };

const DAY = 86400000, abs = (date, min) => Math.round(Date.parse(date) / 60000) + min;
/** Còn bao nhiêu phút tới giờ t của ngày khai thác date (âm = đã qua). */
export function until(date, min) { const n = tokyoNow(); return abs(date, min) - abs(n.date, n.min); }
export const nowIn = date => { const n = tokyoNow(); return abs(n.date, n.min) - abs(date, 0); };
export const soon = m => m > -1 && m < 24 * 60;

/** Chữ đen hay trắng trên nền màu của tuyến: trắng khi tương phản còn từ 3 trở lên. */
export function ink(c) { const v = i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * v(1) + .7152 * v(3) + .0722 * v(5) > .3 ? '#111' : '#fff'; }
const ROUND = new Set(['TokyoMetro', 'Toei', 'YokohamaMunicipal']);

/** Ký hiệu ga: vòng tròn (Metro, Toei) hoặc ô vuông bo góc, viền màu tuyến: "Y 13". */
export function num(code, color, op) {
  const m = (code || '').match(/^([A-Za-z]+)-?(\d.*)$/); if (!m) return null; // mã chỉ có số (シーサイドライン) thì không hiện: dễ nhầm với số sân
  return h('span', { class: 'num' + (ROUND.has(op) ? ' round' : ''), style: { '--c': color }, 'aria-label': code }, h('b', null, m[1]), h('i', null, m[2]));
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
/** [1,2,3,4] → "1–4"; [3,5] → "3・5". */
export const nums = a => (a.length > 2 && a.every((x, i) => !i || +x === +a[i - 1] + 1) ? `${a[0]}–${a[a.length - 1]}` : a.join('・'));
// ga nhỏ và xe điện: nguồn chỉ ghi "sân phía nam", không có số
const SIDE = { 東: 'sdE', 西: 'sdW', 南: 'sdS', 北: 'sdN' }, side = a => a.length > 0 && a.every(x => /^[東西南北]側$/.test(x)), gloss = a => a.map(x => t(SIDE[x[0]])).join(' / ');
export const platText = a => (a.some(x => /ホーム$/.test(x)) ? (getLang() === 'ja' ? a.join('・') : t('platform', { n: a.join('・') })) : side(a) ? t('platSide', { n: a.join('・'), g: gloss(a) }) : t('platform', { n: nums(a) }));
export const arrText = a => (side(a) ? t('arrSide', { n: a.join('・'), g: gloss(a) }) : t('arrPlat', { n: nums(a) }));
export const sideText = a => (side(a) && getLang() !== 'ja' ? gloss(a) : '');
/** Khu sân: giữ chữ Nhật như biển chỉ đường, thêm nghĩa trong ngoặc. */
export function area(a) {
  if (!a || getLang() === 'ja') return a || ''; const b = a.match(/地下(\d)階|B(\d)F/), f = a.match(/(\d)階/);
  const x = b ? t('arB', { n: b[1] || b[2] }) : f ? t('arF', { n: f[1] }) : /地下/.test(a) ? t('arU') : /高架/.test(a) ? t('arE') : /地上|地平/.test(a) ? t('arG') : ''; return x ? `${a} (${x})` : a;
}
export function plat(p, opt = {}) {
  if (!p || !p.nums.length) return h('span', { class: 'plat ask' }, icon('board', 18), h('span', null, t('platAsk')));
  const st = p.status === 2 ? 'ok' : p.status === 1 ? 'one' : 'bad', note = p.nums.length > 1 || st !== 'ok' ? (st === 'bad' ? t('platConflict') : p.island ? t('platIsl') : p.nums.length > 1 ? t('platAsk') : t('platOne')) : opt.full ? t('platOk') : '';
  return h('span', { class: 'plat ' + st }, h('b', null, platText(p.nums)), p.area && opt.full ? h('small', { class: 'area' }, area(p.area)) : null, p.alt?.length ? h('small', null, t('platAlt', { n: nums(p.alt) })) : null, note && !opt.bare ? h('small', null, note) : null);
}
export const passed = m => (m < 0 ? t('gone') : t('left', { d: dur(m) }));
export const place = p => (p.id ? p.ja : p.name || t('point'));
// toạ độ của nơi này cãi lại địa chỉ ghi kèm: nói app đang chỉ tới đâu
export const unsure = (p, short) => (p.doubt ? t(short ? 'posShort' : 'posTown', { c: p.doubt }) : t(short ? 'posOddS' : 'posOdd'));
export function placeText(p) { return h('span', { class: 'ptext' }, p.id ? [ja(p.ja), latin(p) ? h('small', null, latin(p)) : null] : [h('span', null, p.here ? t('here') : p.name || t('point')), p.city ? h('small', { lang: 'ja' }, p.city) : null]); }
export const walkText = (m, min) => (m ? metersText(m) + ' · ' : '') + t('min', { n: min });
export const iconBtn = (name, label, onclick, cls = '') => h('button', { class: 'ibtn ' + cls, 'aria-label': label, title: label, onclick }, icon(name));
export function bar(title, onback, ...right) { return h('header', { class: 'bar' }, onback ? iconBtn('back', t('back'), onback) : null, h('h1', null, title), h('span', { class: 'right' }, right)); }
/** Công tắc có chữ Bật/Tắt để không phải nhìn màu mới biết. */
export function toggle(on, label, onchange, sub) {
  const b = h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(!!on), onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); st.textContent = v ? t('on') : t('off'); onchange(v); } }, h('span', { class: 'tgn' }, label, sub ? h('small', null, sub) : null), h('span', { class: 'knob' }, h('i')));
  const st = h('em', null, on ? t('on') : t('off')); b.querySelector('.knob').before(st); return b;
}
/** Nhóm nút chọn một. opts: [[giá trị, chữ]] */
export function seg(val, opts, onpick, label) {
  const el = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }); const draw = v => put(el, ...opts.map(([x, s]) => h('button', { role: 'radio', 'aria-checked': String(x === v), onclick: () => { draw(x); onpick(x); } }, s))); draw(val); return el;
}
/** Chọn giờ: đi ngay, đi lúc, đến trước, tàu đầu, tàu cuối. Dùng ở màn hình chính và ngay trên trang kết quả. f: {mode, date, min} */
export function whenForm(f, redraw) {
  const n = tokyoNow(), today = serviceTime(n.date, n.min).date, two = x => String(x).padStart(2, '0');
  return [seg(f.mode, ['now', 'depart', 'arrive', 'first', 'last'].map(m => [m, t(m)]), m => { f.mode = m; if (m !== 'now' && !f.date) { const z = tokyoNow(); f.date = m === 'first' ? (serviceTime(z.date, z.min).min > 330 ? addDays(today, 1) : today) : m === 'last' ? today : z.date; f.min = z.min; } redraw(); }, t('depart')),
    f.mode === 'now' ? null : h('div', { class: 'when' }, h('label', null, h('input', { type: 'date', value: f.date || today, 'aria-label': t('today'), onchange: e => { if (e.target.value) f.date = e.target.value; } })),
      f.mode === 'depart' || f.mode === 'arrive' ? h('label', null, h('input', { type: 'time', value: `${two(Math.floor((f.min ?? 0) / 60) % 24)}:${two((f.min ?? 0) % 60)}`, 'aria-label': t(f.mode), onchange: e => { const [a, b] = e.target.value.split(':').map(Number); if (Number.isFinite(a)) f.min = a * 60 + b; } })) : null)];
}
export const spinner = text => h('div', { class: 'spin', role: 'status' }, h('i'), h('span', null, text));
export const DAYMS = DAY;
