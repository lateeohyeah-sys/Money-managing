// Ba lựa chọn: rẻ nhất, nhanh nhất, cân bằng — và đổi cái này lấy cái kia thì mất gì.
import { h, put, icon, ja, toast } from './dom.js';
import { t, yen, dur, dateText, metersText } from '../i18n.js';
import { S, remember, set } from '../store.js';
import { app, dec, enc, getPlan } from '../state.js';
import { bar, hm, iconBtn, ink, lineTag, passed, placeText, spinner, unsure, until, walkText, whenForm } from './parts.js';
import { way } from './way.js';
import { back, go } from '../nav.js';
import { locate } from '../geo.js';
import { addDays } from '../engine/calendar.js';

const CAT = ['cheapest', 'fastest', 'balanced'];
export const serviceName = s => t(s.bit === 1 ? 'weekday' : s.bit === 2 ? 'saturday' : 'holiday');

/** Dải tóm tắt: đi bộ → tuyến → đổi → tuyến… */
export function strip(R) {
  const out = []; const far = a => (R.long.some(x => x.at === a) ? ' far' : ''); if (R.access.min) out.push(h('span', { class: 'sw' + far('start') }, icon('walk', 16), R.access.min + '′'));
  for (const s of R.segs) if (s.kind === 'ride') { out.push(h('span', { class: 'sl', style: { '--c': s.line.color, '--i': ink(s.line.color) } }, s.line.code ? h('b', null, s.line.code) : null, ja(s.line.ja))); for (const x of s.through) if (!x.sameLine) out.push(h('span', { class: 'st', title: t('stay') }, '='), h('span', { class: 'sl', style: { '--c': x.line.color, '--i': ink(x.line.color) } }, x.line.code ? h('b', null, x.line.code) : null, ja(x.line.ja))); } else out.push(h('span', { class: 'sx' + (s.long ? ' far' : '') }, s.how === 'out' ? [icon('walk', 16), s.need + '′'] : '›'));
  if (R.egress.min) out.push(h('span', { class: 'sw' + far('end') }, icon('walk', 16), R.egress.min + '′')); return h('div', { class: 'strip' }, out);
}
/** Nhãn của đường có đoạn khó chịu: phải đi bộ dài, hay chỉ là phải sang ga khác. */
export const hardTag = R => (!R.long.length ? null : R.long.every(x => x.out && x.m < (S.longWalk || 1e9)) ? 'outSta' : 'longWalk');
/** Dòng cảnh báo cho từng đoạn đi bộ dài, từng chỗ phải sang ga khác. */
const LONG = { change: ['longChange', 'outChange'], start: ['longStart', 'outStart'], end: ['longEnd', 'outEnd'] };
export const longLines = R => R.long.map(x => h('p', { class: 'warnline far' }, icon('walk', 18), h('b', null, t(LONG[x.at][+(!!x.out && x.m < (S.longWalk || 1e9))], { a: x.from?.ja, b: x.toLine ? `${x.to.ja} (${x.toLine})` : x.to?.ja, m: metersText(x.m), n: x.min }))));
/** Ga cùng tên nhưng tuyến này đứng riêng một chỗ (浅草 của つくばエクスプレス cách 浅草 của 銀座線 800 m): nói trước để khỏi tới nhầm. */
export const loneLines = R => [R.access, R.egress].filter(x => x.lone).map(x => h('p', { class: 'warnline' }, icon('warn', 18), h('span', null, t('lone', { s: x.sta.ja, l: x.lone.line, m: metersText(x.lone.m) }))));
// chênh giờ: hỏi theo giờ đi thì nói sớm/chậm hơn; hỏi theo giờ tới (rev) thì thứ khác nhau là giờ ra khỏi nhà, nên nói được đi muộn hơn/phải đi sớm hơn
const slip = (dt, rev) => (dt ? t(dt > 0 ? (rev ? 'dLateR' : 'dLate') : rev ? 'dEarlyR' : 'dEarly', { m: dur(Math.abs(dt)) }) : t(rev ? 'dTimeR' : 'dTime'));
const gap = (x, rev) => [x.dw <= -50 ? t('dLessW', { m: metersText(-x.dw) }) : '', slip(x.dt, rev), x.dd - x.dt >= 10 ? t(rev ? 'dLate' : 'dLateR', { m: dur(x.dd - x.dt) }) : '', x.du ? t('dUnk') : x.dy ? t(x.dy > 0 ? 'dDear' : 'dCheap', { y: Math.abs(x.dy).toLocaleString('en-US') }) : t('dSame'), x.dx > 0 ? t('dMoreX', { n: x.dx }) : x.dx < 0 && x.kind ? t('dFewer', { n: -x.dx, s: x.dx < -1 ? 's' : '' }) : '', x.dw >= 50 ? t('dWalk', { m: metersText(x.dw) }) : ''].filter(Boolean).join(', ');
export function deadline(R, date) { // {el, m}
  if (!R.last) return h('p', { class: 'dl over' }, icon('clock', 18), t('routeOver')); const m = until(date, R.last.leave);
  return h('p', { class: 'dl' + (m < 0 ? ' over' : m < 45 ? ' hot' : '') }, icon('clock', 18), h('span', null, t('leaveBy', { t: hm(R.last.leave) }), m < 24 * 60 ? h('b', null, ' · ', passed(m)) : null));
}
const half = (a, b) => (a.data.fareMissing || b.data.fareMissing) && (a.fare.hole !== b.fare.hole || a.fare.hole === '?'); // có đường chưa biết đủ giá: không so tiền
function delta(a, b, rev) { // a so với b
  const dy = a.yen - b.yen, dt = rev ? b.depart - a.depart : a.arrive - b.arrive;
  const dx = a.transfers - b.transfers;
  return [half(a, b) ? t('dUnk') : dy ? t(dy > 0 ? 'dMore' : 'dLess', { y: Math.abs(dy).toLocaleString('en-US') }) : t('dSame'), slip(dt, rev), dx ? t(dx > 0 ? 'dMoreX' : 'dFewer', { n: Math.abs(dx) }) : ''].filter(Boolean).join(', ');
}
export function fareText(R) { return R.data.fareMissing ? (R.yen ? h('span', null, yen(R.yen), h('small', null, ' ', t('plus'))) : h('small', null, t('fareUnknown'))) : yen(R.yen); }
export const passNote = R => { const P = R.fare.parts.filter(p => p.pass); return !P.length ? null : R.fare.parts.every(p => p.pass === 2) ? t('passAll') : t('passUsed'); };

// Có đường rẻ hơn vài yên (hoặc sớm hơn vài phút) mà app không chọn: nói thẳng, kèm cái giá phải trả
const but = (k, x, rev) => x && t(k === 'butCheap' ? k : x.turn ? (rev ? 'butTurnR' : 'butTurn') : rev ? 'butFastR' : 'butFast', { y: Math.abs(x.dy).toLocaleString('en-US'), m: dur(Math.abs(x.dt)), d: [k === 'butCheap' && x.dt > 0 && slip(x.dt, rev), x.turn && x.dy > 0 && !x.du && t('dDear', { y: x.dy.toLocaleString('en-US') }), x.dx > 0 && t('dMoreX', { n: x.dx }), x.dw >= 50 && t('dWalk', { m: metersText(x.dw) })].filter(Boolean).join(', ') });
function card(p, i, tags, prefs, open, mine) {
  const R = p.routes[i], r0 = R.segs[0], pn = passNote(R);
  // một thẻ mang nhiều nhãn: so với cùng một đường tốt hơn mọi mặt thì nói một lần thôi
  const base = x => (x?.state === 'used' || x?.state === 'usedF') && x.base, late = z => (p.rev ? -z.depart : z.arrive), twice = x => prefs.some((y, k) => y !== x && base(y) && (late(base(y)) < late(base(x)) || late(base(y)) === late(base(x)) && k < prefs.indexOf(x)) && base(y).yen <= base(x).yen);
  const notes = prefs.filter(x => x && x.state !== 'same' && !(base(x) && twice(x))).map(x => x.state === 'none' || x.state === 'shared' ? null : x.state === 'used' || x.state === 'usedF' ? t(x.state === 'used' ? 'yUsed' : 'yUsedF', { d: gap(x, p.rev), y: x.base.yen, t: `${hm(x.base.depart)}→${hm(x.base.arrive)}` }) : x.kind ? t(x.vs === 'fastest' ? 'vsF' : 'vsC', { d: gap(x, p.rev) }) : p.extra.some(e => e.kind === 'y') ? null : t('ySkip', { d: gap(x, p.rev) })).concat(tags.includes('cheapest') && !prefs.some(x => p.floor && (x?.state === 'skip' && x.dy === p.floor.dy && x.dt === p.floor.dt || x?.base && x.dy === -p.floor.dy && x.dt === -p.floor.dt)) ? but('butCheap', p.floor, p.rev) : null, tags.includes('fastest') ? but('butFast', p.quick, p.rev) : null).filter((x, k, a) => x && a.indexOf(x) === k);
  return h('article', { class: 'card route' + (mine ? ' mine' : ''), 'data-r': i, onclick: open },
    h('div', { class: 'tags' }, mine ? h('span', { class: 'tag plan' }, icon('map', 15), t('inPlan')) : null, tags.map(c => h('span', { class: 'tag ' + (c === 'outSta' ? 'longWalk' : c) }, t(c))), hardTag(R) && !tags.includes(hardTag(R)) ? h('span', { class: 'tag longWalk' }, t(hardTag(R))) : null, h('span', { class: 'grow' }), R.useY ? h('span', { class: 'yb' }, h('i', { class: 'lcode round', style: { '--c': '#C1A470', '--i': '#111' } }, 'Y'), t('withY')) : null),
    h('div', { class: 'big' }, h('span', { class: 'fare' }, fareText(R), pn ? h('small', null, pn) : null), h('span', { class: 'time' }, h('b', null, dur(R.dur)), h('span', null, hm(R.depart), ' → ', hm(R.arrive)))),
    way(R), longLines(R), loneLines(R),
    until(p.date, r0.dep) < 0 ? h('p', { class: 'warnline gone' }, icon('clock', 16), h('span', null, t('goneTrain', { t: hm(r0.dep) }))) : null,
    h('p', { class: 'meta' }, R.transfers ? t('transfers', { n: R.transfers }) : t('direct'), R.walkM ? ' · ' + t('walk', { m: metersText(R.walkM) }) : '', R.useY ? '' : S.prefY ? ' · ' + t('noY') : ''),
    R.paid.length ? h('p', { class: 'warnline' }, icon('warn', 16), t('surcharge', { t: R.paid.join('・') })) : null, notes.map(x => h('p', { class: 'note' }, x)), deadline(R, p.date),
    R.data.old.length ? h('p', { class: 'note' }, icon('info', 16), t('dOld', { l: R.data.old[0].ja, d: R.data.old[0].upd })) : null,
    h('button', { class: 'more', onclick: open }, t('openDetail'), icon('next', 18)));
}

/** Ba lựa chọn cạnh nhau: giá, bao lâu, mấy giờ tới. Bấm ô nào thì tới thẻ của đường đó. */
const picks = (p, order, jump) => h('div', { class: 'picks' }, order.map(g => { const R = p.routes[g.i]; return h('button', { onclick: () => jump(g.i) }, h('b', null, g.tags.map(c => t(c)).join(' · ')), h('span', { class: 'pf' }, fareText(R)), h('span', null, dur(R.dur)), h('small', null, `${hm(R.depart)} → ${hm(R.arrive)}`), h('small', null, R.transfers ? t('transfers', { n: R.transfers }) : t('direct'))); }));
function compare(p, order, jump) {
  const { cheapest: c, fastest: f, balanced: b } = p.pick, R = p.routes, out = [], say = []; const A = R[c.route], B = R[f.route], C = R[b.route];
  if (p.onlyLong) say.push(t('onlyLong')); else if (p.onlyOut) say.push(t('onlyOut'));
  if (c.route === f.route && f.route === b.route) say.push(t('same3'));
  else {
    if (c.route === f.route) out.push(t('same2')); else out.push(t('tradeF', { d: gap({ dt: p.rev ? A.depart - B.depart : B.arrive - A.arrive, dy: B.yen - A.yen, dx: B.transfers - A.transfers, du: half(A, B) }, p.rev) }));
    if (b.route === c.route && c.route !== f.route) out.push(t('sameB', { c: t('cheapest') })); else if (b.route === f.route && c.route !== f.route) out.push(t('sameB', { c: t('fastest') })); else if (c.route === f.route) out.push(t('tradeB1', { a: delta(C, A, p.rev) })); else if (c.route !== b.route) out.push(t('tradeB', { a: delta(C, A, p.rev), b: delta(C, B, p.rev) }));
  }
  if (!A.data.fareMissing && R.some((r, i) => i !== p.skip?.route && r.data.fareMissing && r.yen < A.yen)) say.push(t('mayCheap'));
  if (p.prefY && CAT.every(k => p.pick[k].pref?.state === 'none')) out.push(t('yNone')); else if (p.prefY && CAT.some(k => p.pick[k].pref?.state === 'shared')) out.push(t('yShared')); else if (p.prefY && CAT.every(k => p.pick[k].pref?.state === 'same')) out.push(t('ySame'));
  return [[order.length > 1 ? picks(p, order, jump) : null, ...say.map(x => h('p', { class: 'hint center say' }, x))],
    order.length > 1 || out.length ? h('details', { class: 'card trade' }, h('summary', null, t('cmpMore')), out.map(x => h('p', null, x)), h('p', { class: 'hint' }, h('b', null, t('how')), ': ', t('howText', { v: S.vot, t: 150, w: 10 }))) : null];
}

/** Phút của ngày khai thác (24:10 = 0:10 hôm sau) → ngày giờ đồng hồ để hỏi lại. */
const clock = (date, min, mode) => (min >= 1440 ? { mode, date: addDays(date, 1), min: min - 1440 } : { mode, date, min });

// cuối năm: lịch ngày nghỉ, và đêm giao thừa có tàu đêm mà bảng giờ thường không ghi
// ngày nằm ngoài đợt giờ tàu mà app đang giữ: các hãng đổi giờ vào giữa tháng 3 hằng năm
const revNote = p => { const r = app.info?.revision; return !r || !p.date || (p.date >= r && p.date < `${+r.slice(0, 4) + 1}-03-10`) ? [] : [h('p', { class: 'warnline center rev' }, icon('warn', 16), t('dRev', { d: r.split('-').reverse().map(Number).join('/') }))]; };
const posNote = q => [q.from, q.to].filter(x => x.doubt != null).map(x => h('p', { class: 'warnline center' }, icon('warn', 16), h('span', null, x.name, ': ', unsure(x))));
const yearNote = p => (p.service?.note !== 'yearend' ? [] : ['dYear', p.date?.slice(5) === '12-31' ? 'dEve' : null].filter(Boolean).map(k => h('p', { class: 'warnline center' }, icon('warn', 16), t(k))));

export function results(el, { q: raw, k: mine }) { // mine: đường mà lịch đi chơi đang dùng, xếp lên đầu
  const q = dec(raw || ''); if (!q) { go('', {}, true); return null; } if (app.patch) { const c = app.patch; app.patch = null; go('kq', { q: enc({ ...q, ...c }) }, 'top'); return null; } // vừa đổi điểm đi/đến ở ô trên cùng
  let dead = false; Object.assign(app.form, { from: q.from, to: q.to, mode: q.mode, date: q.date, min: q.min });
  const body = h('div', { class: 'rbody' }); let cur = null, busy = false;
  const redo = patch => go('kq', { q: enc({ ...q, ...patch }) }, 'top'), jump = i => body.querySelector(`.route[data-r="${i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const draw = p => {
    if (!p.ok) {
      const why = { 'no-station-near-start': 'noStart', 'no-station-near-end': 'noEnd', 'same-place': 'samePlace', 'walk-only': 'justWalk' }[p.reason] || 'noService';
      put(body, h('section', { class: 'card empty' }, icon('warn', 30), h('p', null, t(why)), why === 'noService' ? h('button', { class: 'btn pri', onclick: () => redo({ mode: 'first', date: addDays(p.date, 1) }) }, t('tryFirst')) : null, p.walk ? h('p', null, t('walkOnly', { m: walkText(p.walk.m, p.walk.min), d: '' }).replace(/ \(\)|（）/, '')) : null), ...revNote(p), ...yearNote(p)); return;
    }
    const order = []; for (const c of CAT) { const i = p.pick[c].route; let g = order.find(x => x.i === i); if (!g) order.push(g = { i, tags: [], prefs: [] }); g.tags.push(c); g.prefs.push(p.pick[c].pref); }
    order.sort((a, b) => (p.routes[b.i].key === mine) - (p.routes[a.i].key === mine)); const [top, words] = compare(p, order, jump);
    const show = g => card(p, g.i, g.tags, g.prefs, e => { e.stopPropagation(); go('duong', { q: raw === undefined ? '' : encodeURIComponent(raw), k: p.routes[g.i].key, a: p.at }); }, p.routes[g.i].key === mine);
    // ở yên trong ga thì chậm hơn hẳn: nhắc một dòng, muốn xem thì bấm mở thẻ, còn không thì thôi
    const z = p.skip && p.routes[p.skip.route], w = z?.long.find(l => l.out), over = z && h('details', { class: 'card faster', ontoggle: e => { const d = e.currentTarget; if (d.open && d.children.length < 2) d.append(show({ i: p.skip.route, tags: [], prefs: [] })); } }, h('summary', null, icon('walk', 18), ' ', t({ change: ['skipX', 'skipXR'], start: ['skipS', 'skipSR'], end: ['skipE', 'skipER'] }[w.at][+!!p.rev], { a: w.from?.ja, b: w.to?.ja, n: w.min, t: hm(p.rev ? z.depart : z.arrive), d: dur(p.skip.gain) })));
    const wide = [...body.querySelectorAll('details')].map(x => x.open), la = p.lastAny, best = Math.max(...p.routes.map((R, i) => (i === p.skip?.route ? -1 : R.last?.leave ?? -1)));
    // gần tới mức đi bộ còn nhanh hơn (tính cả lúc đứng chờ tàu) mà không phải đi bộ dài: nói ngay ở đầu trang
    const F = p.routes[p.pick.fastest.route], quick = p.walk && /now|depart|arrive/.test(q.mode) && p.walk.m < (S.longWalk || 600) && (p.rev ? p.t - p.walk.min > F.depart : p.t + p.walk.min < F.arrive), foot = p.walk ? h('p', { class: 'hint center' }, icon('walk', 18), ' ', t(quick ? 'walkBest' : 'walkOnly', { m: dur(p.walk.min), d: walkText(p.walk.m, p.walk.min).split(' · ')[0] })) : null;
    put(body, ...[...posNote(q), ...revNote(p), quick ? foot : null, ...top, ...order.map(show), words, ...(p.extra.length ? [h('h2', { class: 'others' }, t('others')), ...p.extra.map(x => show({ i: x.route, tags: [{ y: 'viaY', near: 'lessWalk', easy: 'lessChange' }[x.kind] || hardTag(p.routes[x.route]) || 'longWalk'], prefs: [x] }))] : []), over,
      h('div', { class: 'shift' }, h('button', { class: 'btn', onclick: () => redo(clock(p.date, p.routes[p.pick.fastest.route].arrive - 1, 'arrive')) }, icon('back', 18), t('earlier')), h('button', { class: 'btn', onclick: () => redo(clock(p.date, p.routes[p.pick.fastest.route].depart + 1, 'depart')) }, t('later'), icon('next', 18))),
      la && la.leave > best && !(la.long && p.walk && p.walk.m < 1500) ? h('p', { class: 'hint center' }, t(la.long && !p.onlyLong ? 'lastLong' : 'lastAny', { t: hm(la.leave) })) : null, quick ? null : foot,
      h('p', { class: 'hint center' }, serviceName(p.service), ' · ', dateText(p.date), p.service.holiday ? [' · ', ja(p.service.holiday)] : null), ...yearNote(p)].filter(Boolean)); body.querySelectorAll('details').forEach((x, i) => { x.open = !!wide[i]; });
  };
  const run = async fresh => {
    cur = null; put(body, spinner(t('calc'))); try { const p = await getPlan(q, { fresh }); if (dead) return; cur = p; draw(p); if (p.ok) remember(q); } catch (e) {
      if (dead) return; const lost = /unknown station|bad point/.test(e.message); // địa chỉ trang cũ, hoặc ga đã đổi mã
      put(body, h('section', { class: 'card empty' }, icon('warn', 30), h('p', null, t(lost ? 'badLink' : 'loadFail')), lost ? null : h('small', null, String(e.message || e)), h('button', { class: 'btn pri', onclick: () => (lost ? (Object.assign(app.form, { from: null, to: null }), go('', {}, true)) : run(true)) }, t(lost ? 'edit' : 'retry'))));
    }
  };
  // "đi ngay" thì phải là bây giờ: để màn hình đó rồi quay lại sau, tàu đã chạy mất thì tính lại
  const tick = async () => {
    if (document.hidden || dead || !cur || busy) return; const y = scrollY; busy = true;
    try { if (q.mode === 'now' && Date.now() - app.planAt > 60000) { const p = await getPlan(q, { fresh: true }); if (dead || !cur) return; cur = p; } if (cur.ok) { draw(cur); scrollTo(0, y); } } catch { /* lần sau thử lại */ } finally { busy = false; }
  };
  // ô trên cùng: đổi điểm đi, điểm đến, giờ, ưu tiên Yūrakuchō ngay tại đây, không phải quay về màn hình chính
  const f = { mode: q.mode, date: q.date, min: q.min }, ed = h('div', { class: 'whened', hidden: true }), drawEd = () => put(ed, ...whenForm(f, drawEd), h('button', { class: 'btn pri', onclick: () => redo(f) }, icon('search', 18), t('go')));
  const field = w => h('button', { class: 'field', onclick: () => go('tim', { w, r: 1 }) }, h('span', { class: 'fl' }, t(w)), placeText(q[w])), chip = (ic, text, onclick, more) => h('button', { class: 'qc', onclick, ...more }, icon(ic, 17), h('span', null, text));
  const at = q.mode === 'now' ? t('now') : [t(q.mode), q.date && dateText(q.date), (q.mode === 'depart' || q.mode === 'arrive') && hm(q.min)].filter(Boolean).join(' '), time = h('button', { class: 'qc on', 'aria-expanded': 'false', onclick: () => { ed.hidden = !ed.hidden; time.setAttribute('aria-expanded', String(!ed.hidden)); if (!ed.hidden) drawEd(); } }, icon('clock', 17), h('span', null, at), icon('down', 15));
  const y = h('button', { class: 'qc y', role: 'switch', 'aria-checked': String(!!S.prefY), onclick: () => { const v = !S.prefY; set({ prefY: v }); y.setAttribute('aria-checked', String(v)); put(yt, t('prefYs'), ': ', t(v ? 'on' : 'off')); run(true); } }, h('span', { class: 'lcode round', style: { '--c': '#C1A470', '--i': '#111' } }, 'Y')), yt = h('span', null, t('prefYs'), ': ', t(S.prefY ? 'on' : 'off')); y.append(yt);
  el.append(h('div', { class: 'res' }, bar(t('results'), back, iconBtn('swap', t('swap'), () => redo({ from: q.to, to: q.from }))),
    h('section', { class: 'card sbox' }, h('div', { class: 'fields' }, field('from'), field('to')), h('div', { class: 'qcs' }, time, q.mode === 'now' ? null : chip('train', t('now'), () => redo({ mode: 'now', date: null, min: null })),
      q.from.here ? null : chip('gps', t('fromMe'), async e => { const b = e.currentTarget; b.classList.add('busy'); const x = await locate(); b.classList.remove('busy'); if (dead) return; if (x.error) toast(x.error, 4500); else redo({ from: x, mode: 'now', date: null, min: null }); }), y), ed), body));
  run(); const id = setInterval(tick, 30000); document.addEventListener('visibilitychange', tick);
  return () => { dead = true; clearInterval(id); document.removeEventListener('visibilitychange', tick); };
}
export { lineTag };
