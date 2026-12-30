// Lịch đi chơi: danh sách lịch, từng ngày theo giờ, đánh dấu đã đi, sửa, mở lịch bằng mã.
import { h, put, icon, ja, toast, ask } from './dom.js';
import { t, yen, dur, dateText, metersText, exitText } from '../i18n.js';
import { S, set, slim, samePlace, planOpts } from '../store.js';
import { app, enc } from '../state.js';
import { call, born } from '../rpc.js';
import { bar, hm, iconBtn, place, placeText, platText, spinner, walkText } from './parts.js';
import { hardTag, serviceName } from './results.js';
import { way } from './way.js';
import { back, go, nav, url } from '../nav.js';
import { locate } from '../geo.js';
import { addDays, serviceTime, tokyoNow } from '../engine/calendar.js';
import { bring, choose, cleanTrip, dayNow, got, latest, mergeDone, mix, musts, newId, night, placeOf, schedule, shop, shut, skip, spot, step, todo, unlock, digits } from '../trip.js';

const today = () => { const n = tokyoNow(); return serviceTime(n.date, n.min); }, FILE = 'data/lich.json';
export const save = T => set({ trips: S.trips.some(x => x.id === T.id) ? S.trips.map(x => (x.id === T.id ? T : x)) : [...S.trips, T] });
const lockFile = async () => (await fetch(FILE)).json();

const KIND = { an: 'kEat', uong: 'kDrink', mua: 'kShop', choi: 'kPlay', nghi: 'kRest' }, KICON = { an: 'eat', uong: 'cup', mua: 'bag', choi: 'star', nghi: 'pin' };

// ---------- hỏi đường cho lịch; câu nào hỏi rồi thì nhớ, vì mỗi lần sửa một chỗ chỉ đổi vài chặng
const memo = new Map(); let memoKey = '';
async function route(q) {
  const o = planOpts(app.pass), K = born() + JSON.stringify(o); if (K !== memoKey) { memo.clear(); memoKey = K; }
  const a = { from: slim(q.from), to: slim(q.to), mode: q.mode, date: q.date, min: q.min }, k = JSON.stringify(a); if (!memo.has(k)) { const p = call('plan', { ...a, opts: o }); memo.set(k, p); p.catch(() => memo.delete(k)); if (memo.size > 400) memo.delete(memo.keys().next().value); } return memo.get(k);
}

/** Lịch gần nhất: hôm nay, hoặc sắp tới. */
function coming() { const d0 = today().date, x = S.trips.map(T => ({ T, k: dayNow(T, d0) })).filter(({ T, k }) => T.days[k].date >= d0).sort((a, b) => (a.T.days[a.k].date < b.T.days[b.k].date ? -1 : 1))[0]; return x ? { ...x, D: x.T.days[x.k], now: x.T.days[x.k].date === d0 } : null; }
export const tripToday = () => !!coming()?.now;
/** Thẻ ở màn hình chính: hôm nay thì nói luôn việc phải làm lúc này; xong ngày thì nói giờ đi ngày kế; chưa có lịch nào thì là một nút. */
export function tripCard() {
  const c = coming(); if (!c) return h('button', { class: 'card tripbtn', onclick: () => go('lich', {}) }, icon('map', 24), h('span', { class: 'grow' }, h('b', null, t('trips')), h('small', null, t('tripsSub'))), icon('next', 20));
  const { T, k, D, now } = c, name = T.name || t('trips'), day = now ? t('today') : dateText(D.date), box = h('span', { class: 'grow' }), to = { i: T.id }, o = { longWalk: S.longWalk };
  const plain = () => put(box, h('b', null, name), h('small', null, day, D.name ? ' · ' + D.name : '')), nw = (...x) => h('span', { class: 'nw' }, x), dots = a => a.filter(Boolean).flatMap((x, i) => (i ? [' · ', nw(x)] : [nw(x)])), say = (when, big, sub) => put(box, h('small', null, `${name} · `, nw(when)), h('b', { class: 'tnx' }, big), h('small', null, sub));
  const at = r => (r.s.opts && !r.s.dish ? shop(r.s) : title(r.s)) || place(r.p), metres = L => (L.R ? L.R.egress.m : L.walk.m), off = (s, last) => [t(last ? 'getOff' : 'chAt'), ' ', h('b', { lang: 'ja' }, s.to.ja), ' ', hm(s.arr)], foot = L => dots([L.R?.egress.exit && exitText(L.R.egress.exit.label), metres(L) >= 1 && t('walk', { m: metersText(metres(L)) }), t('bmAt', { t: hm(L.arrive) })]);
  const whole = L => { const s = L?.R?.segs.filter(x => x.kind === 'ride').at(-1); return s ? off(s, true) : L?.walk?.m ? foot(L) : ''; }, gone = (r, L) => (r ? t('tripNowGo', { t: hm(L ? L.depart : r.begin), p: at(r) }) : t('tripNowHome', { t: hm(L.depart) }));
  // hôm nay: giữ sẵn ba dòng trong lúc tính, để tính xong thì các nút bên dưới không nhảy chỗ
  if (now) say(day, D.name || day, t('calc')); else plain();
  const tomorrow = async () => { const N = T.days[k + 1], P = N && await schedule(T, N, route, o), r = P?.rows[0]; if (!r) return plain(); to.d = k + 1; say(N.date === addDays(D.date, 1) ? t('tomorrow') : dateText(N.date), gone(r, r.leg), whole(r.leg)); };
  if (now) schedule(T, D, route, o).then(P => {
    const n = today().min, { k: what, r, L, s, last, next } = step(P, n); if (what === 'over') return tomorrow();
    if (what === 'at') return say(day, t('tripNowAt', { p: at(r) }), next ? t('tripNowThen', { t: hm(r.leave), p: at(next) }) : P.end?.leg ? t('tripNowHome', { t: hm(r.leave) }) : '');
    if (what === 'go') return say(L && L.depart > n ? t('left', { d: dur(L.depart - n) }) : day, gone(r, L), whole(L));
    return say(day, t(r ? 'tripNowOn' : 'tripNowBack', r ? { p: at(r) } : {}), what === 'ride' ? off(s, last) : what === 'walk' ? foot(L) : [`${t('tripNowTake')} ${hm(s.dep)} `, h('b', { lang: 'ja' }, s.line.ja), ' · ', dots([s.platform?.nums.length && platText(s.platform.nums), ja(s.from.ja)])]);
  }).catch(plain);
  return h('button', { class: 'card tripbtn on', onclick: () => go('lich', to) }, icon('map', 24), box, icon('next', 20));
}

// ---------- mở lịch bằng mã
function unlockBox(done) {
  const input = h('input', { class: 'q code', type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0000 0000 0000 0000', 'aria-label': t('tripCode'), oninput: e => { const s = digits(e.target.value).slice(0, 16), v = s.replace(/(\d{4})(?=\d)/g, '$1 '); if (e.target.value !== v) e.target.value = v; if (s.length === 16) run(); } });
  const msg = h('p', { class: 'hint' }, t('tripCodeHint')); let busy = false;
  const run = async () => { if (busy) return; if (digits(input.value).length < 16) { put(msg, t('tripCodeShort')); return; } busy = true; put(msg, t('tripOpening')); try { const T = await unlock(await lockFile(), input.value); if (!T) { put(msg, t('tripCodeBad')); return; } const old = S.trips.find(x => x.code === T.code), N = old ? mergeDone(old, T) : { ...T, id: newId() }; save(N); done(N); } catch { put(msg, t('loadFail')); } finally { busy = false; } };
  return h('section', { class: 'card' }, h('h2', null, t('tripCode')), h('div', { class: 'coderow' }, input, h('button', { class: 'btn pri', onclick: run }, t('tripOpen'))), msg);
}
/** Mở bằng mã trước đây mà nay có bản mới hơn: mời cập nhật. */
async function fresher(T) { if (!T.code || navigator.onLine === false) return null; try { const N = await unlock(await lockFile(), T.code); return N && N.rev > T.rev ? N : null; } catch { return null; } }

function listView(el) {
  const body = h('div', { class: 'trips' }), draw = () => put(body,
    S.trips.length ? h('ul', { class: 'plain card' }, S.trips.map(T => h('li', null, h('button', { class: 'rowbtn', onclick: () => go('lich', { i: T.id }) }, icon('map', 20), h('span', { class: 'grow' }, h('b', null, T.name || t('trips')), h('small', { class: 'blk' }, `${dateText(T.days[0].date)}${T.days.length > 1 ? ' – ' + dateText(T.days[T.days.length - 1].date) : ''} · ${t('tripStops', { n: T.days.reduce((n, d) => n + d.stops.length, 0) })}`))), iconBtn('trash', t('del'), async () => { if (await ask(t('tripDelAsk', { n: T.name || t('trips') }), t('del'), t('cancel'))) { set({ trips: S.trips.filter(x => x.id !== T.id) }); draw(); } }, 'small')))) : h('p', { class: 'hint' }, t('tripEmpty')),
    h('button', { class: 'btn big', onclick: async () => { const p = await startPlace(), T = cleanTrip({ id: newId(), name: t('tripNew'), days: [{ date: today().date, start: { p, min: 600 }, stops: [], end: { p } }] }); save(T); go('lich', { i: T.id, e: 1 }); } }, icon('add', 20), t('tripCreate')), unlockBox(T => go('lich', { i: T.id }, true)));
  el.append(h('div', { class: 'res' }, bar(t('trips'), back), body)); draw(); return null;
}
const startPlace = async () => { if (app.form.from && !app.form.from.here) return slim(app.form.from); const s = await call('who', S.pass.segs[0].a).catch(() => null); return s ? slim(s) : { id: 'JR-East.Yamanote.Tokyo', ja: '東京', en: 'Tokyo' }; };

// ---------- một chặng đi: nhìn là biết xuống ở ga nào, chạm vào là ra thẳng chỗ tìm đường của chặng đó
const link = (view, p) => ({ href: url(view, p), onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(view, p); } });
function legCard(L, cur, now) {
  if (!L) return h('div', { class: 'tleg bad' }, icon('warn', 18), h('span', null, t('tripNoWay')));
  const more = text => h('span', { class: 'lgo' }, text, icon('next', 18));
  if (!L.R) return L.walk.m < 1 ? h('div', { class: 'tleg same' }, t('tripSame')) : h('a', { class: 'tleg foot', target: '_blank', rel: 'noopener noreferrer', href: gdir(L.from, L.to) }, icon('walk', 20), h('span', { class: 'grow' }, h('span', { class: 'nw' }, h('b', null, t('min', { n: L.walk.min })), ` · ${metersText(L.walk.m)}`), L.rail ? h('small', { class: 'blk' }, t('tripRail', { m: metersText(L.rail) })) : null, L.walk.m >= 600 ? h('span', { class: 'blk' }, h('span', { class: 'tag longWalk' }, t('longWalk'))) : null), more(t('tripFoot')));
  const R = L.R, q = enc({ from: L.from, to: L.to, mode: L.mode, date: L.date, min: L.min }), hard = hardTag(R), wait = cur ? R.depart - now : 0;
  return h('div', { class: 'tleg' + (cur ? ' cur' : '') }, h('a', { class: 'lbody', ...link('kq', { q, k: R.key }) },
    h('span', { class: 'lh' }, h('span', { class: 'grow' }, h('b', null, dur(R.dur)), ' · ', R.data.fareMissing ? t('fareUnknown') : yen(R.yen), wait > 0 && wait < 100 ? [' · ', h('b', { class: 'soon' }, t('bmIn', { n: wait }))] : null), more(t('go'))), hard ? h('span', { class: 'tag longWalk' }, t(hard)) : null, way(R, cur ? now : null)),
  cur ? h('div', { class: 'tacts' }, h('button', { class: 'btn sm pri', onclick: () => go('ga', { q, k: R.key }) }, icon('board', 18), t('stMode')), h('button', { class: 'btn sm', onclick: () => go('bando', { q, k: R.key }) }, icon('map', 18), t('map'))) : null);
}
const title = s => (s.dish && !s.t.includes(s.dish) ? `${s.t}: ${s.dish}` : s.t);
const ll = p => (p.lat != null ? `${p.lat},${p.lon}` : p.ja + '駅'), gdir = (a, b) => `https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=${encodeURIComponent(ll(a))}&destination=${encodeURIComponent(ll(b))}`;
const gfind = s => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([s.p.name || s.p.ja || '', s.ad || ''].join(' ').trim())}`;
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, clock = (label, v, on) => h('label', { class: 'tin' }, h('span', null, label), h('input', { type: 'time', value: v == null ? '' : hhmm(v), onchange: e => { const [a, b] = e.target.value.split(':').map(Number); on(Number.isFinite(a) ? a * 60 + b : null); } }));

// nhớ ngày vừa xem và các thẻ đang mở, để đi xem đường rồi quay lại là đúng chỗ cũ, không phải tính lại từ đầu
const seen = { id: '', shown: new Map(), key: '', P: null, late: null };
function dayView(el, T, p) {
  let dead = false, seq = 0, edit = !!p.e, kd = Math.min(T.days.length - 1, Math.max(0, p.d == null ? dayNow(T, today().date) : +p.d || 0)), P = null, late = new Map(), aim = nav.pushed; if (seen.id !== T.id) Object.assign(seen, { id: T.id, shown: new Map(), key: '' });
  const stamp = () => kd + today().date + S.lang + JSON.stringify([T.home, D(), planOpts(app.pass)]);
  const body = h('div', { class: 'trip' }), tabs = h('div', { class: 'daytabs', role: 'tablist' }), news = h('div'), D = () => T.days[kd], isToday = () => D().date === today().date;
  const shown = seen.shown, key = k => kd + '|' + k, det = (k, def) => (cls, sum, ...kids) => { const x = key(k), el = h('details', { class: cls, open: shown.get(x) ?? def }, h('summary', { onclick: () => shown.set(x, !el.open) }, sum), h('div', { class: 'dbox' }, kids)); return el; };
  // kết quả nhớ từ lần xem trước còn trỏ vào bản sao cũ của lịch: gắn lại vào lịch đang mở, để bấm đánh dấu là thấy đổi ngay
  const remember = () => Object.assign(seen, { key: stamp(), P, late }), recall = X => { const d = D(); return { ...X, start: { ...X.start, p: placeOf(T, d.start.p) }, end: X.end && { ...X.end, p: placeOf(T, d.end.p) }, rows: X.rows.map(r => { const s = d.stops[r.i]; return { ...r, s, p: placeOf(T, s.p) }; }) }; };
  const keep = () => { save(T); T = S.trips.find(x => x.id === T.id); }, change = (f, quiet) => { f(D()); keep(); if (!quiet) run(); };
  const mark = () => history.replaceState(history.state, '', '#/lich?i=' + encodeURIComponent(T.id) + '&d=' + kd + (edit ? '&e=1' : '')), pickDay = k => { kd = k; mark(); P = null; late = new Map(); drawTabs(); run(); scrollTo(0, 0); };
  // lịch nhiều ngày thì thanh ngày dài hơn màn hình: ngày đang xem phải nằm trong tầm mắt
  const midTab = () => { const b = tabs.querySelector('[aria-selected=true]'); if (b) tabs.scrollLeft = b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2; };
  const drawTabs = () => { putTabs(); midTab(); }, putTabs = () => put(tabs, T.days.map((d, k) => h('button', { role: 'tab', 'aria-selected': String(k === kd), onclick: () => pickDay(k) }, h('b', null, dateText(d.date)), h('small', null, d.date === today().date ? t('today') : d.name.split(/[,:;(]/)[0] || t('tripDay', { n: k + 1 })))), edit ? iconBtn('add', t('tripAddDay'), () => { const z = T.days[T.days.length - 1]; T.days.push({ date: addDays(z.date, 1), name: '', start: { p: z.start.p, min: 600 }, stops: [], end: z.end ? { p: z.end.p } : null }); keep(); pickDay(T.days.length - 1); }) : null);
  const choosePlace = f => { const L = D().stops.at(-1), z = placeOf(T, L ? L.p : D().start.p); app.onPick = f; app.near = z.lat != null ? { lat: z.lat, lon: z.lon } : null; go('tim', { w: 'lich' }); };

  const badge = s => (s.sure == null ? null : h('span', { class: 'sure s' + s.sure }, icon(s.sure === 2 ? 'check' : s.sure ? 'info' : 'warn', 14), t(['tripSure0', 'tripSure1', 'tripSure2'][s.sure])));
  // đặt bàn chưa, có đặt được không: thứ cần biết nhất, nên nằm ngay ngoài thẻ
  const ticked = s => s.ok === shop(s), BK = { can: ['bkCan', 'w', 'warn'], nen: ['bkNen', 'w2', 'info'], khong: ['bkKhong', 'n', 'info'] };
  const chip = (k, cls, ic) => h('span', { class: 'bk ' + cls }, icon(ic, 14), t(k)), bookChip = s => (ticked(s) ? chip(s.book === 'can' || s.book === 'nen' ? 'bkOk' : 'bkAsked', 'y', 'check') : s.book ? chip(...BK[s.book]) : s.sure === 0 ? chip('tripSure0', 'w', 'warn') : null);
  const added = () => h('span', { class: 'bk a' }, t('tripAdded')); // chỗ do app tự thêm, khách không yêu cầu
  const tick = (k, i) => { const known = P && seen.P === P; change(x => { const s = T.days[k].stops[i]; if (ticked(s)) delete s.ok; else s.ok = shop(s); }, true); if (known) remember(); };
  const callBtn = s => (s.tel ? h('a', { class: 'btn sm', href: 'tel:' + s.tel.replace(/[^\d+]/g, ''), 'aria-label': `${t('tripCall1')} ${s.tel}` }, icon('phone', 16), t('tripCall1')) : null), webBtn = s => (s.url ? h('a', { class: 'btn sm', target: '_blank', rel: 'noopener noreferrer', href: s.url }, icon('web', 16), t(s.book === 'can' || s.book === 'nen' ? 'tripNet' : 'tripWeb')) : null);
  // here: đã tới nơi rồi thì thôi nhắc trễ hẹn
  const warnText = (r, here) => r.warn.filter(w => !here || w !== 'late').map(w => h('p', { class: 'warnline' + (w === 'short' ? '' : ' far') }, icon('warn', 18), h('span', null, w === 'shut' ? t('tripShut', { t: hm(r.s.lo ?? r.s.open[1]) }) : w === 'short' ? t('tripShort', { m: dur(r.left) }) : w === 'late' ? t('tripLate', { t: hm(r.s.at), m: dur(r.lateBy) }) : t('tripNoWay'))));
  function editor(i, s) {
    const stay = d => () => change(x => { x.stops[i].stay = Math.min(600, Math.max(5, x.stops[i].stay + d)); }), move = d => () => change(x => { const [y] = x.stops.splice(i, 1); x.stops.splice(i + d, 0, y); });
    return h('div', { class: 'ted' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, t('tripStay', { m: dur(s.stay) })), h('button', { class: 'btn sm', 'aria-label': t('tripLess'), onclick: stay(s.stay > 60 ? -15 : -5) }, '−'), h('button', { class: 'btn sm', 'aria-label': t('tripMore'), onclick: stay(s.stay >= 60 ? 15 : 5) }, '+')),
      h('div', { class: 'row wrap' }, clock(t('tripAt'), s.at, v => change(x => { if (v == null) delete x.stops[i].at; else x.stops[i].at = night(v); })), clock(t('tripFrom'), s.open?.[0], v => change(x => { const o = x.stops[i], e = o.open?.[1] ?? 1320; if (v == null) delete o.open; else o.open = [v, e > v ? e : v + 60]; })), clock(t('tripTo'), s.open?.[1], v => change(x => { const o = x.stops[i], a = o.open?.[0] ?? 0; if (v == null) delete o.open; else o.open = [a, v > a ? v : v + 1440]; }))),
      h('div', { class: 'row' }, i ? iconBtn('up', t('tripUp'), move(-1), 'small') : null, i < D().stops.length - 1 ? iconBtn('down', t('tripDown'), move(1), 'small') : null, h('span', { class: 'grow' }), iconBtn('trash', t('del'), () => change(x => { x.stops.splice(i, 1); }), 'small')));
  }
  // rời một chỗ xong thì màn hình đưa tới chặng phải đi ngay sau đó (aim)
  const left = (x, i, n) => { for (const r of P?.rows || []) if (r.i <= i && !r.done) x.stops[r.i].done = r.i === i ? n : Math.min(n, r.leave); }, goNow = i => { aim = true; change(x => left(x, i, today().min)); }, undo = i => change(x => { x.stops.forEach((s, k) => { if (k < i) return; delete s.done; if (s.miss) bring(T, kd, k); }); });
  // chọn quán khác cho bữa này: giờ hẹn giữ nguyên, tàu tính lại
  const picker = (s, i) => (!s.opts ? null : h('div', { class: 'topts', role: 'radiogroup', 'aria-label': t('tripPick') }, h('p', { class: 'hint' }, t(s.k === 'an' ? 'tripPickHint' : 'tripWaysHint')), s.opts.map((o, k) => h('button', { role: 'radio', 'aria-checked': String(k === s.pick), onclick: () => { if (k !== s.pick) change(x => { x.stops[i] = choose(x.stops[i], k); }); } },
    h('i', { class: 'pickdot' }), h('span', { class: 'grow' }, h('b', null, o.s), h('small', { class: 'blk' }, [o.dish, o.hours || (o.open && `${hm(o.open[0])}–${hm(o.open[1])}`)].filter(Boolean).join(' · ')), !o.add && s.opts.some(x => x.add) ? h('span', { class: 'bk y' }, t('tripYours')) : null, ' ', bookChip({ ...o, opts: s.opts, ok: s.ok })))), s.ok && !ticked(s) && s.opts.some(o => o.s === s.ok) ? h('p', { class: 'warnline' }, icon('warn', 16), h('span', null, t('tripUnbook', { a: s.ok }))) : null));
  const fromMe = q => async e => { const b = e.currentTarget; b.classList.add('busy'); const x = await locate(); b.classList.remove('busy'); if (x.error) toast(x.error, 4500); else if (!dead) go('kq', { q: enc({ from: x, to: q, mode: 'now' }) }); };
  function stopCard(r, no, cur, past, leave) {
    const s = r.s, i = r.i, lt = late.get(i), cap = lt == null ? null : Math.min(lt, s.open?.[1] ?? 9999), q = s.p === 'home' ? null : r.p, sum = h('span', { class: 'tsm' },
      h('span', { class: 'tt' }, h('b', null, r.done ? t('tripLeft', { t: hm(r.leave) }) : r.begin === r.leave ? hm(r.begin) : `${hm(r.begin)} – ${hm(r.leave)}`), cur ? h('span', { class: 'tag cheapest' }, t(cur === 1 ? 'tripHere' : 'tripNext')) : null, h('span', { class: 'grow' }), icon('down', 18)),
      h('strong', null, title(s) || place(r.p)), s.s ? h('span', { class: s.opts ? 'tshop' : 'soft' }, s.s) : null, r.done ? (s.miss ? h('span', { class: 'tchips' }, chip('tripClosed', 'w', 'close')) : null) : h('span', { class: 'tchips' }, s.must ? chip('tripMustTag', 'm', 'star') : null, s.add ? added() : null, bookChip(s), s.opts ? h('span', { class: 'bk n' }, icon('swap', 14), t(s.k === 'an' ? 'tripOpts' : 'tripWays', { n: s.opts.length })) : null));
    return h('li', { class: `tstop k-${s.k}${r.done ? ' done' : past ? ' past' : ''}${s.miss ? ' miss' : ''}${cur ? ' cur' : ''}`, 'data-i': i }, h('span', { class: 'no', role: 'img', 'aria-label': `${no}. ${t(KIND[s.k])}` }, icon(s.miss ? 'close' : r.done ? 'check' : KICON[s.k], 17)), h('div', { class: 'card' }, det('s' + i, cur === 1)('tcard', sum,
      r.done ? null : [picker(s, i),
        s.hours || s.open || s.sure != null ? h('p', { class: 'thours' }, icon('clock', 16), h('span', { class: 'grow' }, s.hours || (s.open ? `${hm(s.open[0])}–${hm(s.open[1])}` : t('tripNoHours'))), s.sure === 0 && !s.book ? null : badge(s)) : null,
        s.how ? h('p', { class: 'thow' }, s.how) : null, s.list ? h('ul', { class: 'tlist' }, s.list.map(x => h('li', null, x))) : null, s.note ? h('p', null, s.note) : null, s.alt ? h('p', { class: 'talt' }, h('b', null, t('tripAlt')), ' ', s.alt) : null,
((x) => (x.length ? h('p', { class: 'hint' }, x.join(' · ')) : null))([r.wait >= 3 && t('tripWait', { t: hm(r.arrive), m: dur(r.wait) }), cap != null && !r.warn.length && cap >= r.leave && t('tripLatest', { t: hm(cap) })].filter(Boolean)), s.ad || s.tel ? h('p', { class: 'hint' }, s.ad ? ja(s.ad) : null, s.ad && s.tel ? ' · ' : null, s.tel) : null],
      h('div', { class: 'tacts two' }, r.done ? null : [q ? h('button', { class: 'btn sm', onclick: fromMe(q) }, icon('gps', 16), t('fromMe')) : null, webBtn(s), callBtn(s), q ? h('a', { class: 'btn sm', target: '_blank', rel: 'noopener noreferrer', href: gfind(s) }, icon('map', 16), 'Google Maps') : null, s.book === 'can' || s.book === 'nen' || s.sure === 0 ? h('button', { class: 'btn sm' + (ticked(s) ? ' on' : ''), 'aria-pressed': String(ticked(s)), onclick: () => { tick(kd, i); redraw(); } }, icon('check', 16), t(ticked(s) ? 'tripUntick' : s.book === 'can' || s.book === 'nen' ? 'tripTick' : 'tripTickAsk')) : null],
        isToday() && !edit && !r.done && cur !== 1 && !leave ? h('button', { class: 'btn sm', onclick: () => goNow(i) }, t('tripGo')) : null, r.done ? null : h('button', { class: 'btn sm', onclick: () => leaveOut(i) }, t('tripSkip')))),
      r.done ? null : warnText(r, cur === 1 || past), isToday() && !edit && (cur === 1 || r.done || leave) ? h('div', { class: 'tgo' }, h('button', { class: 'btn sm' + (cur === 1 ? ' pri' : ''), onclick: () => (r.done ? undo(i) : goNow(i)) }, t(r.done ? 'tripUndo' : 'tripGo')), !r.done && !s.opts && (s.must || (s.sure != null && (s.k === 'mua' || s.k === 'uong'))) ? h('button', { class: 'btn sm', onclick: () => noEntry(i) }, icon('close', 16), t('tripClosed')) : null) : null, edit ? editor(i, s) : null));
  }
  const offCard = (s, i) => h('li', { class: 'tstop off', 'data-i': i }, h('span', { class: 'no' }), h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, s.t || place(placeOf(T, s.p))), s.add ? [' ', added()] : null, h('p', { class: 'hint' }, s.note || s.s || '')), h('button', { class: 'btn sm', onclick: () => change(() => bring(T, kd, i)) }, icon('add', 16), t('tripBack'))), edit ? editor(i, s) : null));
  // chỗ phải đi mà bỏ qua, hoặc tới nơi thấy nghỉ: lần dự phòng kế tiếp tự vào lịch, nói luôn là ngày nào
  const moved = n => { if (n) toast(t('tripMustMoved', { p: T.musts.find(m => m.k === n.s.must)?.t || n.s.t, d: dateText(n.date) }), 4500); };
  const leaveOut = i => { let n = null; change(() => { n = skip(T, kd, i, today().date); }); moved(n); }, noEntry = i => { let n = null; aim = true; change(x => { const { date, min } = today(); left(x, i, min); n = shut(T, kd, i, min, date); }); moved(n); };
  // các chỗ phải đi bằng được: chỗ nào đi ngày nào, lỡ thì bù ngày nào, chỗ nào hết cách và vì sao
  function mustCard() {
    const now = today().date, L = musts(T, now); if (!L.length) return null; const lost = x => !x.done && !x.at && !x.back.length, can = L.filter(x => !lost(x)), n = can.filter(x => x.done).length;
    const when = x => { const r = x.at?.kd === kd && P?.rows.find(r => r.i === x.at.i); return [x.at ? (x.at.date === now ? t('today') : dateText(x.at.date)) + (r ? ' · ' + hm(r.begin) : '') : t('tripMustOut'), x.back.length && t('tripMustBack', { d: [...new Set(x.back.map(b => dateText(b.date)))].join(', ') })].filter(Boolean).join(' · '); };
    const row = x => { const to = x.at || x.back[0], say = [h('b', null, x.t), h('small', { class: 'blk' }, x.done ? t('tripMustDone') : lost(x) ? x.why || t('tripMustOut') : when(x))]; return h('li', { class: x.done ? 'ok' : lost(x) ? 'out' : '' },
      lost(x) ? h('span', { class: 'ck' }, icon('close', 18)) : h('button', { class: 'ck', role: 'checkbox', 'aria-checked': String(x.done), 'aria-label': x.t, onclick: () => { if (x.at?.s.done != null) jump(x.at.kd, x.at.i); else { shown.set(key('must'), true); change(() => got(T, x.k, now)); } } }, x.done ? icon('check', 18) : null),
      h('div', { class: 'grow' }, to ? h('button', { class: 'tn', onclick: () => jump(to.kd, to.i) }, say) : say)); };
    return det('must', T.days.findIndex(d => d.date >= now) === kd && n < can.length)('card tmust' + (n === can.length ? ' ok' : ''), h('span', { class: 'row' }, icon(n === can.length ? 'check' : 'star', 20), h('b', { class: 'grow' }, t('tripMust')), h('small', null, t('tripMustN', { n, m: can.length })), icon('down', 18)), h('ul', null, L.map(row)), h('p', { class: 'hint' }, t('tripMustHint')));
  }
  // việc phải làm trước, gom của mọi ngày còn lại vào một chỗ; lấy từ chính các quán đang chọn nên đổi quán là đổi theo
  function todoCard() {
    const now = today().date, L = todo(T, now), left = L.filter(x => !x.ok).length; if (!L.length) return null;
    const row = x => h('li', { class: x.ok ? 'ok' : '' }, h('button', { class: 'ck', role: 'checkbox', 'aria-checked': String(x.ok), 'aria-label': shop(x.s), onclick: () => { tick(x.kd, x.i); redraw(); } }, x.ok ? icon('check', 18) : null),
      h('div', { class: 'grow' }, h('button', { class: 'tn', onclick: () => jump(x.kd, x.i) }, h('b', null, shop(x.s)), h('small', { class: 'blk' }, `${x.date === now ? t('today') : dateText(x.date)}${x.s.at != null ? ' · ' + hm(x.s.at) : x.s.opts ? ' · ' + x.s.t : ''}${x.s.book ? ' · ' + t(x.s.book === 'can' ? 'doCan' : 'doNen') : ''}`)), null), x.ok ? null : [x.s.url ? h('a', { class: 'ibtn small', target: '_blank', rel: 'noopener noreferrer', href: x.s.url, 'aria-label': `${t('tripNet')}: ${shop(x.s)}`, title: t('tripNet') }, icon('web', 21)) : null, x.s.tel ? h('a', { class: 'ibtn small', href: 'tel:' + x.s.tel.replace(/[^\d+]/g, ''), 'aria-label': `${t('tripCall1')} ${shop(x.s)}`, title: t('tripCall1') }, icon('phone', 21)) : null]);
    const book = L.filter(x => x.s.book), hours = L.filter(x => !x.s.book), open = k => k.filter(x => !x.ok).length;
    return det('todo', left > 0 && T.days.findIndex(d => d.date >= now) === kd)('card ttodo' + (left ? '' : ' ok'), h('span', { class: 'row' }, icon(left ? 'board' : 'check', 20), h('b', { class: 'grow' }, t('tripTodo')), h('small', null, left ? t('tripTodoLeft', { n: left }) : t('tripTodoDone')), icon('down', 18)),
      book.length ? h('ul', null, book.map(row)) : null, hours.length ? (book.length ? det('ask', false)('task', h('span', { class: 'row' }, h('b', { class: 'grow' }, t('tripAskHours')), h('small', null, open(hours) ? t('tripTodoLeft', { n: open(hours) }) : t('tripTodoDone')), icon('down', 18)), h('ul', null, hours.map(row))) : h('ul', null, hours.map(row))) : null, h('p', { class: 'hint' }, t('tripTodoHint')));
  }
  // từ danh sách việc nhảy tới đúng thẻ, mở sẵn cách đặt và các quán khác
  let goal = null; const jump = (k, i) => { shown.set(`${k}|s${i}`, true); goal = i; if (k === kd && P) { redraw(); reach(); } else pickDay(k); };
  const reach = () => { if (goal == null || !P) return; body.querySelector(`.tstop[data-i="${goal}"]`)?.scrollIntoView({ block: 'start' }); goal = null; };
  const redraw = () => { const y = scrollY; draw(); scrollTo(0, y); };

  function draw() {
    const d = D(), n = today(), who = mix(T, d), kids = [], left = P?.rows.filter(r => r.done).at(-1), dish = d.stops.filter(s => s.dish && !s.off).map(s => s.dish);
    kids.push(h('section', { class: 'card thead' }, d.name ? h('h2', null, d.name) : null, P?.rows.length ? h('p', { class: 'tsum' }, h('b', null, `${hm(left ? left.leave : P.start.min)} → ${P.end?.arrive != null ? hm(P.end.arrive) : hm(P.rows.at(-1)?.leave ?? P.start.min)}`), ` · ${P.hole ? t('fareUnknown') : left ? t('tripRemain', { y: yen(P.yen) }) : yen(P.yen)}`, P.walk ? ` · ${t('walk', { m: metersText(P.walk) })}` : '') : null, who?.own ? h('p', { class: 'tmix' }, who.add ? t('tripMix', { n: who.own, m: who.add }) : t('tripMixAll', { n: who.own })) : null, d.hi ? h('p', { class: 'thi' }, icon('star', 18), h('span', null, h('b', null, t('tripHi')), ' ', d.hi)) : null, d.wx && d.date >= n.date ? h('p', { class: 'thi twx' }, icon('cloud', 18), h('span', null, h('b', null, t('tripWx')), ' ', d.wx, d.wxu ? [' ', h('a', { href: d.wxu, target: '_blank', rel: 'noopener noreferrer' }, t('tripWxNow'))] : null)) : null, dish.length ? h('p', null, t('tripDish'), ' ', h('b', null, dish.join(' · '))) : null, d.why ? h('p', { class: 'hint' }, d.why) : null, P?.service && P.service.note !== 'yearend' ? h('p', { class: 'hint' }, serviceName(P.service)) : null), mustCard(), todoCard());
    if (edit) kids.push(h('section', { class: 'card ted' }, h('label', { class: 'tin wide' }, h('span', null, t('tripName')), h('input', { type: 'text', value: T.name, maxlength: 80, onchange: e => { T.name = e.target.value.trim(); keep(); } })), h('div', { class: 'row wrap' }, h('label', { class: 'tin' }, h('span', null, t('tripDate')), h('input', { type: 'date', value: d.date, onchange: e => { if (e.target.value) { d.date = e.target.value; keep(); drawTabs(); run(); } } })), clock(t('tripStart'), d.start.min, v => { if (v != null) change(x => { x.start.min = night(v); delete x.start.left; }); })),
      h('button', { class: 'field', onclick: () => choosePlace(x => change(y => { const old = placeOf(T, y.start.p), both = y.end && samePlace(placeOf(T, y.end.p), old); y.start.p = slim(x); if (both) y.end = { ...y.end, p: slim(x) }; }, true)) }, h('span', { class: 'fl' }, t('from')), placeText(placeOf(T, d.start.p))), h('button', { class: 'field', onclick: () => choosePlace(x => change(y => { y.end = { ...y.end, p: slim(x) }; }, true)) }, h('span', { class: 'fl' }, t('tripEnd')), d.end ? placeText(placeOf(T, d.end.p)) : h('span', { class: 'ph' }, t('tripNoEnd'))),
      T.days.length > 1 ? h('button', { class: 'link', onclick: async () => { if (await ask(t('tripDelDay', { d: dateText(d.date) }), t('del'), t('cancel'))) { T.days.splice(kd, 1); keep(); pickDay(Math.max(0, kd - 1)); } } }, icon('trash', 18), t('tripDelDayB')) : null));
    if (!P) kids.push(spinner(t('calc')));
    else {
      const { at: here, on } = isToday() && P.rows.length ? spot(P, n.min) : { at: -1, on: 0 }, home = (x, out) => { const p = placeOf(T, x); return x !== 'home' ? placeText(p) : h('span', null, h('b', null, t(p.id ? (out ? 'tripAtSta' : 'tripToSta') : 'tripHome') + ' ', ja(place(p))), out && p.id ? h('small', { class: 'blk soft' }, t('tripNotWalk')) : null); }, ol = h('ol', { class: 'tday' }); let no = 0; const byI = new Map(P.rows.map(r => [r.i, r]));
      if (edit || !P.rows[0]?.done) ol.append(h('li', { class: 'tend' }, h('time', null, hm(P.start.min)), h('span', { class: 'grow' }, home(d.start.p, true)), isToday() && !P.rows.some(r => r.done) && !edit ? h('button', { class: 'btn sm', onclick: () => change(x => { if (P.start.left) delete x.start.left; else x.start.left = n.min; }) }, t(P.start.left ? 'tripUndo' : 'tripOut')) : null));
      d.stops.forEach((s, i) => { const r = byI.get(i); if (!r) { if (edit) ol.append(offCard(s, i)); return; } const x = P.rows.indexOf(r); if (!r.done) ol.append(h('li', { class: 'tlegrow' + (x < here ? ' past' : '') }, legCard(r.leg && { ...r.leg, date: d.date }, x === here && on === 2, n.min))); ol.append(stopCard(r, ++no, x === here ? on : 0, x < here, x === here - 1 && on === 2)); });
      if (P.end && P.rows.length) { ol.append(h('li', { class: 'tlegrow' }, legCard(P.end.leg && { ...P.end.leg, date: d.date }, here === P.rows.length, n.min))); ol.append(h('li', { class: 'tend' }, h('time', null, P.end.arrive != null ? hm(P.end.arrive) : '—'), h('span', { class: 'grow' }, home(d.end.p), P.end.tooLate ? h('p', { class: 'warnline far' }, icon('warn', 18), h('span', null, t('tripByLate', { b: hm(P.end.by) }))) : null, P.end.by != null && late.get(P.rows.at(-1).i) != null && late.get(P.rows.at(-1).i) < (P.end.leg?.last ?? 9999) ? h('small', { class: 'blk' }, t('tripBy', { b: hm(P.end.by), t: hm(late.get(P.rows.at(-1).i)) })) : null, P.end.leg?.last != null ? h('small', { class: 'blk' }, t('tripLastHome', { t: hm(P.end.leg.last) })) : null))); }
      if (!P.rows.length) ol.append(h('li', null, h('p', { class: 'hint' }, t('tripNone'))));
      kids.push(ol); const spare = edit ? [] : d.stops.map((s, i) => (s.off ? offCard(s, i) : null)).filter(Boolean);
      if (spare.length) kids.push(h('section', { class: 'tspare' }, h('h2', null, t('tripSpare')), h('ul', null, spare)));
      if (P.service?.note === 'yearend') kids.push(h('p', { class: 'hint center' }, t('dYear')));
    }
    if (edit) kids.push(h('button', { class: 'btn pri big', onclick: () => choosePlace(x => change(y => { y.stops.push({ p: slim(x), t: x.id ? x.ja : x.name, stay: 60, k: 'choi' }); }, true)) }, icon('add', 20), t('tripAdd')));
    kids.push(h('div', { class: 'tacts end' }, h('button', { class: 'btn', onclick: () => { edit = !edit; mark(); drawTabs(); draw(); } }, icon(edit ? 'check' : 'gear', 18), t(edit ? 'ok' : 'tripEdit')), P ? h('button', { class: 'btn', onclick: share }, icon('share', 18), t('tripText')) : null));
    const box = (k, title, x) => det(k, false)('card', h('span', { class: 'row' }, h('b', { class: 'grow' }, title), icon('down', 18)), x);
    if (T.tips.length) kids.push(box('tips', t('tripTips'), h('ul', { class: 'tlist' }, T.tips.map(x => h('li', null, x)))));
    if (T.later.length) kids.push(box('later', t('tripLater', { n: T.later.length }), h('ul', { class: 'plain later' }, T.later.map(x => h('li', null, h('div', { class: 'grow' }, h('b', null, x.t), x.why ? h('small', { class: 'blk' }, x.why) : null), x.p ? h('button', { class: 'btn sm', onclick: () => { app.form.to = x.p; if (!app.form.from) app.form.from = placeOf(T, D().start.p); go('', {}); } }, t('tripWay')) : null)))));
    if (T.src.length) kids.push(box('src', t('tripSrc'), h('ul', { class: 'tlist' }, T.src.map(([a, b]) => h('li', null, h('a', { href: b, target: '_blank', rel: 'noopener noreferrer' }, a))))));
    put(body, ...kids);
  }
  async function share() {
    const legTxt = L => (!L ? '' : L.R ? `  ↓ ${L.R.segs.filter(s => s.kind === 'ride').map(s => `${hm(s.dep)} ${s.from.ja}${s.platform?.nums.length ? ` ${s.platform.nums.join('/')}番線` : ''} ${s.line.ja} ${s.type.ja} ${s.dest.ja}${s.dest.loop ? '' : '行き'} → ${hm(s.arr)} ${s.to.ja}`).join('\n    ')}${L.R.egress.exit ? `\n    ${exitText(L.R.egress.exit.label)}` : ''}` : L.walk.m < 1 ? '' : `  ↓ ${walkText(L.walk.m, L.walk.min)}`);
    const s = [`${T.name} · ${dateText(D().date)}`, P.rows[0]?.done ? '' : `${hm(P.start.min)} ${place(P.start.p)}`, ...P.rows.flatMap(r => [legTxt(r.leg), `${r.done ? t('tripLeft', { t: hm(r.leave) }) + ' ·' : `${hm(r.begin)}–${hm(r.leave)}`} ${title(r.s) || place(r.p)}${r.s.s ? ` (${r.s.s})` : ''}${r.s.tel && r.s.k === 'an' ? ` ☎ ${r.s.tel}` : ''}`]), ...(P.end ? [legTxt(P.end.leg), `${P.end.arrive != null ? hm(P.end.arrive) : ''} ${place(P.end.p)}`] : [])].filter(Boolean).join('\n');
    try { if (navigator.share) await navigator.share({ text: s }); else { await navigator.clipboard.writeText(s); toast(t('copied')); } } catch { /* người dùng đóng hộp chia sẻ */ }
  }
  // mở lịch khi đang đi dở (hoặc sắp tới giờ đi) thì thấy ngay chỗ đang đứng; đi xem đường rồi quay lại thì để yên chỗ cũ
  const toNow = () => { if (aim && isToday() && (P.rows.some(r => r.done) || today().min >= P.start.min - 60)) body.querySelector('.tleg.cur, .tstop.cur')?.closest('li').scrollIntoView({ block: 'start' }); aim = false; };
  async function run() {
    const k = ++seq, d = D(), kept = !!P; if (!P) draw(); else body.classList.add('busy'); try {
      let service = null; const A = async q => { const r = await route(q); service ||= r.service; return r; }, o = { longWalk: S.longWalk }, X = await schedule(T, d, A, o); if (dead || k !== seq) return; X.service = service; P = X; if (!kept) late = new Map(); redraw();
      if (goal != null) reach(); else toNow();
      const Z = await latest(X, A, o); if (dead || k !== seq) return; late = Z; redraw(); body.classList.remove('busy'); remember();
    } catch (e) { if (!dead && k === seq) put(body, h('section', { class: 'card empty' }, h('p', null, t('loadFail')), h('small', null, String(e?.message || e)), h('button', { class: 'btn pri', onclick: run }, t('retry')))); }
  }
  el.append(h('div', { class: 'res' }, bar(T.name || t('trips'), back, iconBtn('board', t('tripAll'), () => go('lich', { all: 1 }))), news, tabs, body)); drawTabs(); requestAnimationFrame(midTab); if (seen.key === stamp() && !edit) { P = seen.P = recall(seen.P); late = seen.late; draw(); Promise.resolve().then(toNow); } else run();
  fresher(T).then(N => { if (!N || dead) return; put(news, h('div', { class: 'card tnew' }, h('span', { class: 'grow' }, t('tripFresh')), h('button', { class: 'btn sm pri', onclick: () => { T = cleanTrip(mergeDone(T, N)); save(T); put(news); pickDay(Math.min(kd, T.days.length - 1)); } }, t('updateNow')))); });
  const id = setInterval(() => { if (!document.hidden && !dead && P && isToday() && !edit) redraw(); }, 60000);
  return () => { dead = true; clearInterval(id); };
}
/** #/lich: một lịch thì vào thẳng, nhiều lịch (hoặc chưa có) thì ra danh sách. */
export function trips(el, p) {
  const T = p.i ? S.trips.find(x => x.id === p.i) : !p.all && S.trips.length === 1 ? S.trips[0] : null; if (p.i && !T) { go('lich', { all: 1 }, true); return null; }
  return T ? dayView(el, JSON.parse(JSON.stringify(T)), p) : listView(el);
}
