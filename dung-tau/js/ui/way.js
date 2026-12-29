// Dòng thời gian gọn của một đường đi, dùng chung ở lịch đi chơi và trang kết quả: lên ở đâu, sân nào, đổi ở đâu, XUỐNG Ở ĐÂU.
// Thứ bậc chữ là có chủ ý: ga đổi và ga xuống to đậm nhất; chữ trên đầu tàu (ga cuối của chuyến) chỉ là dòng phụ để nhận ra tàu,
// vì in đậm nó thì liếc qua là tưởng phải xuống ở đó.
import { h, icon, ja } from './dom.js';
import { t, latin, metersText, exitText } from '../i18n.js';
import { hm, ink, plat, typeTag } from './parts.js';

const chip = L => h('span', { class: 'sl', style: { '--c': L.color, '--i': ink(L.color) } }, L.code ? h('b', null, L.code) : null, ja(L.ja));
const name = (s, to) => h('span', { class: 'wst' }, ja(s.ja), to && to.ja !== s.ja ? [' → ', ja(to.ja)] : latin(s) ? h('small', null, latin(s)) : null);
/** Đổi tàu mà không ra khỏi ga: nói ngắn gọn cách đổi. */
const walkTo = s => { const [a, b] = t('walkTo', { s: '|' }).split('|'); return [a, ja(s), b]; };
const how = s => (s.how === 'same' ? t('chSame') : s.how === 'cross' ? t('chCross') : s.how === 'near' ? t('chNear') : s.regate ? t('regate') : s.gate ? t('gate') : '');

/** R: một đường đi trong câu trả lời của bộ tìm đường. now: phút lúc này, chỉ khi đang đi trên đường đó; đoạn nào qua rồi thì mờ đi, nên ga sắp phải xuống nổi lên. */
export function way(R, now) {
  const out = [], gone = m => (now != null && m <= now ? ' gone' : ''), far = a => (R.long.some(x => x.at === a) ? ' far' : ''), S = R.segs, foot = (cls, time, ...kids) => out.push(h('li', { class: 'wf' + cls }, h('time', null, time), h('i', { class: 'wm' }, icon('walk', 18)), h('span', { class: 'wb' }, kids)));
  const row = (cls, c, time, ...kids) => out.push(h('li', { class: cls, style: { '--c': c } }, h('time', null, time), h('i', { class: 'wm' }), h('span', { class: 'wb' }, kids)));
  const min = (m, n) => `${t('min', { n })}${m ? ' · ' + metersText(m) : ''}`;
  if (R.access.min) foot(far('start') + gone(S[0].dep), hm(R.depart), h('span', null, walkTo(R.access.sta.ja)), h('small', null, min(R.access.m, R.access.min)));
  S.forEach((s, i) => {
    if (s.kind !== 'ride') return; const c = s.line.color, before = S[i - 1], next = S[i + 1], end = (s.lines[s.lines.length - 1] || s.line).color;
    // sân nào, tuyến nào, rồi mới tới chữ trên đầu tàu; đổi trong cùng ga thì không nhắc lại tên ga nữa
    const same = before && before.how !== 'out'; if (!same) row('won' + gone(s.dep), c, hm(s.dep), name(s.from));
    row((same ? 'won wl re' : 'wl') + gone(s.arr), c, same ? hm(s.dep) : '', plat(s.platform, { bare: true }), chip(s.line), s.through.filter(x => !x.sameLine).map(x => ['=', chip(x.line)]), typeTag({ ...s.type, en: '' }), h('small', { class: 'sign' }, t('signs'), ' ', ja(s.dest.ja)));
    if (next && next.how !== 'out') { row('woff' + gone(s.arr), end, hm(s.arr), h('small', { class: 'wk' }, t('chAt')), name(s.to, next.to), how(next) ? h('small', { class: 'whow' }, how(next)) : null); return; }
    row('woff' + (next ? '' : ' fin') + gone(s.arr), end, hm(s.arr), h('small', { class: 'wk' }, t('getOff')), name(s.to));
    if (next) foot(' far', '', t('chOut', { to: next.to.ja === next.from.ja && next.toLine ? `${next.to.ja} (${next.toLine})` : next.to.ja }), h('small', null, min(next.m, next.need)));
  });
  if (R.egress.min) foot(far('end'), '', R.egress.exit ? h('span', { class: 'exit' }, exitText(R.egress.exit.label)) : null, h('small', null, min(R.egress.m, R.egress.min)));
  return h('ol', { class: 'way' }, out);
}
