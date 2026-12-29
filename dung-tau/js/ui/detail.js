// Chi tiết một đường đi: mỗi chặng có bảng LÊN TÀU NÀY / ĐỪNG LÊN, các ga dừng, chỗ đổi, giờ muộn nhất, tiền vé.
import { h, put, icon, ja, toast } from './dom.js';
import { t, yen, dur, dateText, latin, metersText, exitText } from '../i18n.js';
import { S, samePlace, set, slim } from '../store.js';
import { dec, enc, getPlan, over } from '../state.js';
import { call } from '../rpc.js';
import { arrText, bar, destText, hm, iconBtn, lineTag, num, nums, place, plat, platText, spinner, staName, typeTag, until, walkText } from './parts.js';
import { deadline, fareText, loneLines, passNote, strip, hardTag } from './results.js';
import { back, go } from '../nav.js';

export const lineNames = L => (latin(L) ? `${L.ja} (${latin(L)})` : L.ja);
export function whyText(g, to) {
  const at = g.at ? g.at.ja : '';
  if (g.why === 'short') return t('whyShort', { at, to: to.ja }); if (g.why === 'skip') return t('whySkip', { to: to.ja }); if (g.why === 'paid') return t('whyPaid'); if (g.why === 'away') return t(g.toLine ? 'whyAway' : 'whyAway0', { line: g.toLine?.ja, to: to.ja }); if (g.why === 'branch') return g.toLine ? t('whyBranch', { line: g.toLine.ja, at }) : t('whyBranch0', { at }); return '';
}
/** Tìm đường đang xem trong kết quả; '*' = nhanh nhất, '0' = tàu đi thẳng (kế hoạch chỉ có tàu đi thẳng). */
export const pickRoute = (p, k) => (!p.ok ? -1 : k === '*' || k === '0' ? p.pick.fastest.route : p.routes.findIndex(r => r.key === k));

const asText = g => (g.as ? (g.as.type ? t('asType', { line: g.as.line.ja, type: g.as.type.ja }) : t('asLine', { line: g.as.line.ja })) : '');
/** Tên chạy suốt ghi trên bảng ở ga (上野東京ライン). */
export const signNote = s => (s.sign ? h('p', { class: 'hint sign' }, t('signAs'), ' ', ja(s.sign.ja)) : null);
/** Tàu tách đôi giữa đường: phải ngồi đúng toa. */
export const splitNote = (s, big) => (s.split ? h('p', { class: 'warnline split' + (big ? ' big' : '') }, icon('warn', 18), h('span', null, t('splitText', { at: s.split.at.ja, to: s.split.end.ja }))) : null);
function group(g, to, ok, ownPlat) {
  const other = g.plats.length && ownPlat && !g.plats.some(x => ownPlat.includes(x));
  return h('li', { class: 'tg' }, h('div', { class: 'tgm' }, destText(g.dest), typeTag(g.type), g.own ? h('em', null, t('firstDep')) : null),
    ok ? null : h('p', { class: 'why' }, whyText(g, to)), g.as ? h('p', { class: 'tgt' }, asText(g)) : null, g.mixed ? h('p', { class: 'warnline' }, icon('warn', 16), h('span', null, t(ok ? 'mixYes' : 'mixNo', { to: to.ja }))) : null,
    h('p', { class: 'tgt' + (g.mixed ? ' strong' : '') }, g.next.length ? t('next', { l: g.next.slice(0, g.mixed ? 5 : 4).map(hm).join(' · ') }) : t('times', { a: hm(g.first), b: hm(g.last) }), ' · ', t('allDay', { n: g.count }), other ? h('b', null, ' · ', platText(g.plats)) : null));
}
/** Hai bảng xanh/đỏ của một chặng. */
export function boards(b, limit = 4) {
  const own = b.platform ? [...b.platform.nums, ...b.platform.alt] : null;
  const panel = (list, ok) => {
    const soon = list.filter(g => g.next.length), rest = list.filter(g => !g.next.length), L = [...soon, ...rest], n = Math.max(1, Math.min(limit, soon.length || limit)), ul = h('ul', { class: 'tgs' }, L.slice(0, n).map(g => group(g, b.to, ok, own)));
    const more = L.length > n ? h('button', { class: 'link', onclick: () => { put(ul, ...L.map(g => group(g, b.to, ok, own))); more.remove(); } }, t('more'), ` (${L.length - n})`) : null;
    if (!L.length) return ok ? null : h('p', { class: 'note allok' }, icon('check', 18), t(own ? 'noInvalid' : 'noInvalid0', { to: b.to.ja }));
    return h('section', { class: 'panel ' + (ok ? 'yes' : 'no') }, h('h3', null, icon(ok ? 'check' : 'no', 20), t(ok ? 'boardThese' : 'dontBoard')), ul, more);
  };
  return [panel(b.valid, true), panel(b.invalid, false)];
}

function ride(p, i, k, s, tl, last) {
  const box = h('div', { class: 'boards' }, spinner(t('loading'))), op = s.line.op, end = s.lines[s.lines.length - 1] || s.line;
  call('board', p.id, i, k, {}).then(b => { if (b) put(box, ...boards(b)); else box.remove(); }).catch(e => { put(box, h('p', { class: 'hint' }, String(e.message))); });
  const stops = h('details', { class: 'stops' }, h('summary', null, t('showStops'), ` (${t('stopsN', { n: s.nStops })})`),
    h('ol', null, s.stops.map((x, j) => h('li', { class: j === 0 || j === s.stops.length - 1 ? 'end' : '' }, h('time', null, hm(j ? x.arr : x.dep)), h('span', { class: 'grow' }, ja(x.ja), latin(x) ? h('small', null, latin(x)) : null), x.skip ? h('small', { class: 'skip' }, t('passes', { n: x.skip })) : null, x.code ? h('small', { class: 'code' }, x.code) : null))));
  // lên ở đâu và XUỐNG Ở ĐÂU nằm liền nhau trên cùng; chữ trên đầu tàu là để nhận ra tàu nên xuống dưới, ngay trên hai bảng lên / đừng lên
  tl.append(h('li', { class: 'ride card', style: { '--c': s.line.color } },
    h('div', { class: 'node' }, h('time', null, hm(s.dep)), num(s.from.code, s.line.color, op) || h('i', { class: 'dot' }), h('button', { class: 'stabtn', onclick: () => call('station', s.from.sta).then(x => go('gio', { id: x.id })) }, staName(s.from))),
    h('div', { class: 'nmid' }, lineTag(s.line), h('small', null, t('stopsN', { n: s.nStops }), ' · ', dur(s.arr - s.dep))),
    h('div', { class: 'node off', style: { '--c': end.color } }, h('time', null, hm(s.arr)), num(s.to.code, end.color, end.op) || h('i', { class: 'dot' }), h('div', null, h('small', { class: 'goff' }, t(last ? 'getOff' : 'chAt')), staName(s.to), s.arrPlatform?.nums.length ? h('small', { class: 'hint' }, arrText(s.arrPlatform.nums)) : null)),
    h('div', { class: 'rideinfo' }, plat(s.platform, { full: true }), h('div', { class: 'rl2' }, h('small', null, t('signSee')), destText(s.dest), typeTag(s.type)), signNote(s), s.dir && !s.dest.loop && !/^[上下]り$/.test(s.dir.ja) ? h('p', { class: 'hint' }, t('dirFor'), ' ', ja(s.dir.ja)) : null, splitNote(s), box,
      s.through.map(x => h('div', { class: 'stay' }, icon('stay', 20), h('div', null, h('b', null, t('stay')), h('p', null, t('stayText', { at: x.at.ja, line: x.line.ja + ' ', type: x.type.ja }))))), stops)));
}
/** Đổi tàu qua cổng nào: đổi hãng, hay cùng hãng mà phải quẹt ra rồi vào lại. */
export const gateText = s => (s.how !== 'move' ? null : s.regate ? t('regate') : s.gate ? t('gate') : null);
export function changeText(s) { return s.how === 'same' ? t('chSame') : s.how === 'cross' ? t('chCross') : s.how === 'near' ? t('chNear') : s.how === 'out' ? t('chOut', { to: s.to.ja === s.from.ja && s.toLine ? `${s.to.ja} (${s.toLine})` : s.to.ja }) : t('chMove'); }

function dl(R, p) {
  const L = R.last; if (!L) return h('section', { class: 'card' }, h('h2', null, t('deadline')), h('p', { class: 'warnline' }, t('routeOver')));
  const row = (k, v, cls) => h('div', { class: 'kv ' + (cls || '') }, h('span', null, k), h('b', null, v));
  return h('section', { class: 'card dlcard' }, h('h2', null, icon('clock'), t('deadline')), deadline(R, p.date), row(t('dlLeave'), hm(L.leave), 'strong'), row(t('dlBoard'), hm(L.board)), row(t('dlArrive'), hm(L.arrive)), h('p', { class: 'note' }, t('dlAdvise', { t: hm(L.advise), n: S.safety })), L.margin !== null ? h('p', { class: 'note' }, t('dlMargin', { n: L.margin })) : null,
    h('details', null, h('summary', null, t('dlLeg')), h('ol', { class: 'legs' }, L.legs.map(x => h('li', { style: { '--c': x.line.color } }, h('div', null, h('b', null, hm(x.dep)), ' ', ja(x.from.ja), ' → ', ja(x.to.ja), ' ', h('b', null, hm(x.arr))), h('div', { class: 'hint' }, ja(`${x.line.ja} ${x.type.ja} ${x.dest.ja}`))))), h('p', { class: 'hint' }, t('dlHead'))));
}
const NET = { TokyoMetro: '東京メトロ', Toei: '都営', 'JR-East': 'JR東日本', 'JR-Central': 'JR東海', Tobu: '東武', Seibu: '西武', Tokyu: '東急', Keio: '京王', Odakyu: '小田急', Keikyu: '京急', Keisei: '京成', Sotetsu: '相鉄', TWR: 'りんかい線', Minatomirai: 'みなとみらい線', MIR: 'つくばエクスプレス', SaitamaRailway: '埼玉高速鉄道', ToyoRapid: '東葉高速鉄道', Hokuso: '北総鉄道', KeiseiChihara: '京成千原線', YokohamaMunicipal: '横浜市営地下鉄', NipporiToneri: '日暮里・舎人ライナー' };
export const netName = n => NET[n] || n;
/** Chỗ không quẹt được Suica/PASMO: phải biết TRƯỚC khi vào cổng. */
export const cardNote = (R, big) => [R.noIC.nets.length ? t('noIC', { n: R.noIC.nets.map(netName).join('・') }) : 0, R.noIC.stations.length ? t('noICat', { n: R.noIC.stations.join('・') }) : 0, R.noIC.cross ? t('noICx', { n: R.noIC.cross }) : 0].filter(Boolean).map(x => h('p', { class: 'warnline split' + (big ? ' big' : '') }, icon('warn', 18), h('span', null, x)));
// JR → hãng khác → JR: có vé liền tính gộp km JR, app chưa có bộ giá đó
const thru = R => { const P = R.fare.parts.map(x => x.net), a = P.indexOf('JR-East'), b = P.lastIndexOf('JR-East'); return a >= 0 && P.slice(a, b).some(n => n !== 'JR-East'); };
function fareCard(R) {
  return h('section', { class: 'card' }, h('h2', null, t('fareHead')), h('p', { class: 'hint' }, t(S.kind ? 'farePaper' : 'fareIc')),
    R.fare.parts.map(x => h('div', { class: 'kv' }, h('span', null, ja(`${netName(x.net)} ${x.from} → ${x.to}`), x.pass ? h('small', { class: 'pn' }, ' ', x.pass === 2 ? t('passAll') : t('passUsed'), x.full !== x.yen ? ` (${t('was', { y: x.full })})` : '') : null), h('b', null, Number.isFinite(x.full) || x.yen ? yen(x.yen) : t('fareUnknown')))),
    R.fare.discounts.map(d => h('div', { class: 'kv' }, h('span', null, t('discount', { a: netName(d.a), b: netName(d.b) })), h('b', null, `−${yen(d.yen)}`))), h('div', { class: 'kv strong' }, h('span', null, t('total')), h('b', null, fareText(R))),
    thru(R) ? h('p', { class: 'hint' }, t('fareThru')) : null, R.paid.length ? h('p', { class: 'warnline' }, icon('warn', 16), t('surcharge', { t: R.paid.join('・') })) : null);
}
function dataCard(R, p) {
  const n = R.segs.filter(s => s.kind === 'ride').length, P = R.data.platforms, upd = R.segs.filter(s => s.kind === 'ride').map(s => s.upd).sort()[0];
  return h('section', { class: 'card data' }, h('h2', null, t('dataHead')), h('ul', null, h('li', null, t('dSched')), R.data.old.length ? R.data.old.map(o => h('li', { class: 'warnline' }, t('dOld', { l: o.ja, d: o.upd }))) : h('li', null, t('dNew', { d: upd })), h('li', { class: P.none ? 'warnline' : '' }, t('dPlat', { n, a: P.ok, b: P.one, c: P.none })), h('li', { class: R.data.fareMissing ? 'warnline' : '' }, t(R.data.fareMissing ? 'dFareNo' : 'dFareOk')), h('li', null, t('dMin')), R.data.yearend ? h('li', { class: 'warnline' }, t('dYear')) : null));
}

export function detail(el, { q: raw, k, a }) {
  const q = dec(raw || ''); if (!q) { go('', {}, true); return null; } let dead = false, tick = () => 0; const eq = encodeURIComponent(raw), body = h('div', { class: 'dbody' }, spinner(t('calc')));
  const star = iconBtn('star', t('saveRoute'), () => { const on = S.saved.some(x => samePlace(x.from, q.from) && samePlace(x.to, q.to)); set({ saved: on ? S.saved.filter(x => !(samePlace(x.from, q.from) && samePlace(x.to, q.to))) : [...S.saved, { from: slim(q.from), to: slim(q.to) }].slice(-20) }); star.classList.toggle('on', !on); toast(on ? t('unsaveRoute') : t('saved')); }, S.saved.some(x => samePlace(x.from, q.from) && samePlace(x.to, q.to)) ? 'on' : '');
  const share = R => async () => { const s = [`${place(q.from)} → ${place(q.to)}`, `${hm(R.depart)} → ${hm(R.arrive)} · ${yen(R.yen)}`, ...R.segs.filter(x => x.kind === 'ride').map(x => `${hm(x.dep)} ${x.from.ja}${x.platform?.nums.length ? ` ${nums(x.platform.nums)}番線` : ''} ${x.line.ja} ${x.type.ja} ${x.dest.ja}${x.dest.loop ? '' : '行き'} → ${hm(x.arr)} ${x.to.ja}`)].join('\n'); try { if (navigator.share) await navigator.share({ text: s, url: location.href }); else { await navigator.clipboard.writeText(s + '\n' + location.href); toast(t('copied')); } } catch { /* người dùng đóng hộp chia sẻ */ } };
  el.append(h('div', { class: 'det' }, bar(t('timeline'), back, star), body));
  getPlan(q, { at: a }).then(p => {
    if (dead) return; const i = pickRoute(p, k); if (i < 0 || (a && q.mode === 'now' && over(p, p.routes[i], 180))) { toast(t('reopen')); go('kq', { q: eq }, true); return; }
    const R = p.routes[i], tags = [...['cheapest', 'fastest', 'balanced'].filter(c => p.pick[c].route === i), ...p.extra.filter(x => x.route === i && x.kind !== 'long').map(x => ({ y: 'viaY', near: 'lessWalk', easy: 'lessChange' })[x.kind]), ...(hardTag(R) ? [hardTag(R)] : [])], tl = h('ol', { class: 'tl' }); let n = -1;
    const walk = (x, first) => h('li', { class: 'walkrow' }, icon('walk'), h('div', null, h('b', null, t(first ? 'walkTo' : 'walkFrom', { s: x.sta.ja })), R.long.some(l => l.at === (first ? 'start' : 'end')) ? h('p', { class: 'warnline far' }, h('b', null, t('longWalk'))) : null, h('p', { class: 'hint' }, `${walkText(x.m, x.min)} (${t('est')})`), x.exit ? h('span', { class: 'exit' }, exitText(x.exit.label)) : null));
    tl.append(h('li', { class: 'pt' }, h('time', null, hm(R.depart)), h('i', { class: 'dot' }), h('b', null, place(q.from)))); if (R.access.min) tl.append(walk(R.access, true));
    for (const [z, s] of R.segs.entries()) if (s.kind === 'ride') ride(p, i, ++n, s, tl, !R.segs[z + 1] || R.segs[z + 1].how === 'out'); else tl.append(h('li', { class: 'change ' + s.how }, icon(s.how === 'out' ? 'walk' : 'swap'), h('div', null, h('b', null, changeText(s)), h('p', { class: 'hint' }, t('chMin', { n: s.need, w: s.wait }), s.m ? ` · ${metersText(s.m)}` : ''), s.long ? h('p', { class: 'warnline far' }, h('b', null, t('longWalk'))) : null, gateText(s) ? h('p', { class: 'hint' }, gateText(s)) : null)));
    if (R.egress.min) tl.append(walk(R.egress, false)); tl.append(h('li', { class: 'pt' }, h('time', null, hm(R.arrive)), h('i', { class: 'dot fin' }), h('b', null, place(q.to))));
    const pn = passNote(R), gone = h('section', { class: 'card gonebox', hidden: true }), first = R.segs[0].dep, also = h('p', { class: 'hint', hidden: true });
    // tàu đầu đã chạy: nói rõ, vì có thể khách để màn hình này từ nãy
    tick = () => { if (document.hidden || dead) return; const late = until(p.date, first) < 0; if (late && gone.hidden) put(gone, h('p', { class: 'warnline' }, icon('clock', 18), h('span', null, t('goneTrain', { t: hm(first) }))), h('button', { class: 'btn', onclick: () => go('kq', { q: enc({ from: q.from, to: q.to, mode: 'now' }) }) }, icon('search', 18), t('goneAgain'))); gone.hidden = !late; const L = R.next.filter(x => until(p.date, x.board) >= 0); also.hidden = !L.length; also.textContent = L.length ? t('alsoAt', { l: L.map(x => `${hm(x.board)}→${hm(x.arrive)}`).join(' · ') }) : ''; body.querySelector('.dlcard .dl')?.replaceWith(deadline(R, p.date)); };
    put(body, gone, h('section', { class: 'card head' }, h('div', { class: 'tags' }, tags.map(c => h('span', { class: 'tag ' + (c === 'outSta' ? 'longWalk' : c) }, t(c))), h('span', { class: 'grow' }), h('small', null, dateText(p.date))), h('div', { class: 'big' }, h('span', { class: 'fare' }, fareText(R), pn ? h('small', null, pn) : null), h('span', { class: 'time' }, h('b', null, dur(R.dur)), h('span', null, hm(R.depart), ' → ', hm(R.arrive)))), strip(R),
      loneLines(R), cardNote(R), also,
      h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: () => go('ga', { q: eq, k: R.key, a: p.at }) }, icon('board', 20), t('stMode')), h('button', { class: 'btn', onclick: () => go('bando', { q: eq, k: R.key, a: p.at }) }, icon('map', 20), t('map')), h('button', { class: 'btn', onclick: share(R) }, icon('share', 20), t('share')))),
    tl, dl(R, p), fareCard(R), dataCard(R, p)); tick();
  }).catch(e => { if (!dead) put(body, h('section', { class: 'card empty' }, h('p', null, t('loadFail')), h('small', null, String(e.message || e)))); });
  const id = setInterval(() => tick(), 20000), vis = () => tick(); document.addEventListener('visibilitychange', vis); return () => { dead = true; clearInterval(id); document.removeEventListener('visibilitychange', vis); };
}
export { until };
