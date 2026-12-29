// Chế độ ở ga: chữ to, chỉ những gì cần cho bước đang làm — chờ ở sân nào, tìm chữ gì trên bảng, xuống ở đâu.
import { h, put, icon, ja, toast } from './dom.js';
import { t, dateText, dur, latin, metersText, typeJa, exitText } from '../i18n.js';
import { dec, enc, getPlan, over } from '../state.js';
import { call } from '../rpc.js';
import { area, arrText, destText, hm, iconBtn, lineTag, num, nums, place, platText, sideText, spinner, staName, typeTag, until, ink } from './parts.js';
import { cardNote, changeText, pickRoute, signNote, splitNote, whyText, gateText } from './detail.js';
import { back, go } from '../nav.js';

// Giữ màn hình sáng khi đang dò tàu; 3 phút không ai chạm thì thôi, để máy tự tắt như bình thường (mở máy lên là đúng màn này, giờ mới)
const AWAKE_MS = 3 * 60e3; let lock = null, active = false, asking = false, idle = 0;
const letGo = () => { active = false; clearTimeout(idle); const l = lock; lock = null; l?.release().catch(() => 0); };
const awake = async () => {
  if (document.hidden) return; active = true; clearTimeout(idle); idle = setTimeout(letGo, AWAKE_MS); if (lock || asking || !navigator.wakeLock) return; asking = true;
  try { const l = await navigator.wakeLock.request('screen'); if (!active) return void l.release().catch(() => 0); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch { /* pin yếu hoặc máy không cho */ } finally { asking = false; }
};

function steps(R) {
  const out = []; if (R.access.min) out.push({ k: 'walk', x: R.access, first: true }); let n = -1;
  for (const s of R.segs) if (s.kind === 'ride') { n++; out.push({ k: 'board', s, n }, { k: 'ride', s, n }); } else out.push({ k: 'change', s });
  if (R.egress.min) out.push({ k: 'walk', x: R.egress }); out.push({ k: 'done' }); return out;
}
export function boarding(el, { q: raw, k = '*', s: si = '0', a: at, b: on }) {
  const q = dec(raw || ''); if (!q) { go('', {}, true); return null; } let dead = false, timer = 0, i = 0, p = null, R = null, L = [], nr = 0; const eq = encodeURIComponent(raw);
  const main = h('div', { class: 'bm' }, spinner(t('calc'))); el.append(main); document.documentElement.classList.add('station'); awake();
  const vis = () => { if (!document.hidden) { awake(); draw(); } }; document.addEventListener('visibilitychange', vis); document.addEventListener('pointerdown', awake, true);
  const where = () => history.replaceState(history.state, '', location.hash.replace(/&[asb]=[^&]*/g, '') + (p.at ? `&a=${p.at}` : '') + `&s=${i}` + (L[i].took ? `&b=${L[i].at}` : '')), move = d => { i = Math.min(L.length - 1, Math.max(0, i + d)); where(); scrollTo(0, 0); draw(); };
  // lên tàu: lỡ chuyến đã chọn thì các màn sau tính theo chuyến vừa lên
  const ride = async now => { const x = L[i], z = L[i + 1]; z.at = now; z.took = await call('took', p.id, nr, x.n, now).catch(() => null); if (!dead && L[i] === x) move(1); };
  const foot = (label, fn, extra) => h('footer', { class: 'bmf' }, i > 0 ? iconBtn('back', t('back'), () => move(-1)) : null, extra, h('button', { class: 'btn pri big', onclick: fn }, label, icon('next')));
  const head = (label, st) => h('header', { class: 'bmh' }, h('div', { class: 'grow' }, h('small', null, label), st ? h('span', { class: 'bms' }, num(st.s.code, st.c, st.op), staName(st.s)) : null), iconBtn('close', t('close'), back));
  const prog = () => h('div', { class: 'prog', 'aria-hidden': 'true' }, L.map((x, j) => h('i', { class: (j < i ? 'done' : j === i ? 'cur' : '') + (x.k === 'ride' ? ' long' : ''), style: x.s?.line ? { '--c': x.s.line.color } : null })));
  const replan = from => h('button', { class: 'link', onclick: () => go('kq', { q: enc({ from, to: q.to, mode: 'now' }) }) }, icon('search', 18), t('bmReplan'));

  async function draw() {
    if (dead || !R) return; const x = L[i], kids = [prog()]; if (x.k !== 'done' && over(p, R, i ? 180 : 30, Math.max(R.arrive, ...L.map(z => (z.took ? z.took.arr + R.arrive - z.s.arr : 0))))) { R = null; load().catch(fail); return; } // để quên từ chuyến trước (có khi từ hôm qua)
    if (x.k === 'board') {
      const s = x.s, far = nowMin() < s.dep - 180, b = await call('board', p.id, nr, x.n, { from: far ? s.dep - 6 : nowMin(), span: 75, limit: 60 }); if (dead || L[i] !== x) return; // còn lâu mới đi (xem trước cho hôm khác): bắt đầu từ quanh chuyến của mình
      const P = s.platform, c = s.line.color, dests = []; for (const g of b?.valid || []) if (g.next.length || !b.valid.some(z => z.next.length)) { const o = dests.find(z => z.dest.ja === g.dest.ja), z = o || { dest: g.dest, types: [], at: [], mixed: false }; let ty = z.types.find(y => y.ja === g.type.ja); if (!ty) z.types.push(ty = { ...g.type, plats: [] }); for (const y of g.plats) if (!ty.plats.includes(y)) ty.plats.push(y); z.at.push(...g.next); z.mixed ||= !!g.mixed; if (!o) dests.push(z); }
      const rows = (b?.board || []).filter(r => until(p.date, r.dep) >= 0), off = a => a?.length && P?.nums.length && !a.every(y => P.nums.includes(y)), // tàu này đậu sân khác với sân ghi to ở trên
         your = rows.findIndex(r => r.ok && r.dep >= s.dep), bad = (b?.invalid || []).filter(g => g.next.length).slice(0, 5);
      const twin = d => [...new Set((b?.invalid || []).filter(g => g.next.length && g.dest.ja === d.dest.ja && !d.types.some(y => y.ja === g.type.ja)).map(g => typeJa(g.type)))]; // cùng ga cuối nhưng khác loại tàu: loại đó không dừng ở ga của khách
      kids.push(head(t('bmWait'), { s: s.from, c, op: s.line.op }), !x.n && R.access.lone ? h('p', { class: 'warnline split big' }, icon('warn', 18), h('span', null, t('lone', { s: s.from.ja, l: R.access.lone.line, m: metersText(R.access.lone.m) }))) : null, !x.n || L[i - 1]?.s?.gate ? cardNote(R, true) : null, h('div', { class: 'bmline' }, lineTag(s.line), signNote(s)),
        h('section', { class: 'bmp' + (P?.nums.length > 1 ? ' multi' : ''), style: { '--c': c, '--i': ink(c) } }, P?.nums.length ? [h('small', null, t('bmPlat')), h('b', null, nums(P.nums)), h('span', null, sideText(P.nums) ? h('b', { class: 'area' }, sideText(P.nums)) : null, P.island ? t('platIsl') : P.nums.length > 1 ? t('platAsk') : P.status === 2 ? t('platOk') : P.status === 1 ? t('platOne') : t('platConflict'), P.area ? h('b', { class: 'area' }, area(P.area)) : null)] : [icon('board', 34), h('span', { class: 'askp' }, t('platAsk'))]),
        h('section', { class: 'panel yes xl' }, h('h3', null, icon('check'), t('boardThese')), h('p', { class: 'hint' }, t('bmTake')), h('ul', { class: 'dests' }, dests.slice(0, 6).map(d => h('li', null, destText(d.dest), h('span', { class: 'tys' }, d.types.slice(0, 4).map(y => h('span', { class: 'ty' }, typeTag(y), off(y.plats) ? h('b', { class: 'offp' }, platText(y.plats.sort((a, b) => a - b))) : null))), twin(d).length ? h('p', { class: 'warnline' }, icon('warn', 18), h('span', null, t('onlyType', { bad: twin(d).join('、') }))) : null, d.mixed ? h('p', { class: 'warnline' }, icon('warn', 18), h('span', null, t('mixYes', { to: b.to.ja }), ' ', h('b', null, d.at.sort((y, z) => y - z).slice(0, 5).map(hm).join(' · ')))) : null))), splitNote(s, true), s.through.length ? h('p', { class: 'stay' }, icon('stay', 20), h('span', null, t('stayText', { at: s.through[0].at.ja, line: s.through[0].line.ja + ' ', type: s.through[0].type.ja }))) : null),
        bad.length ? h('section', { class: 'panel no xl' }, h('h3', null, icon('no'), t('dontBoard')), h('ul', { class: 'tgs' }, bad.map(g => h('li', { class: 'tg' }, h('div', { class: 'tgm' }, destText(g.dest), typeTag(g.type)), h('p', { class: 'why' }, whyText(g, b.to)))))) : null,
        h('section', { class: 'card' }, h('h2', null, t('bmNext')), h('p', { class: 'hint' }, t('bmSched'), far ? ` · ${dateText(p.date)}` : ''), h('ul', { class: 'live' }, rows.slice(0, 12).map((r, j) => { const m = until(p.date, r.dep); return h('li', { class: (r.ok ? 'ok' : 'bad') + (j === your ? ' mine' : '') }, h('span', { class: 'mk' }, icon(r.ok ? 'check' : 'no', 20), h('small', { class: 'vh' }, t(r.ok ? 'okTrain' : 'noTrain'))), h('b', null, hm(r.dep)), h('span', { class: 'grow' }, h('span', { class: 'l1' }, ja(r.dest.ja, 'dest'), typeTag(r.type)), r.ok ? h('small', null, latin(r.dest), j === your ? h('em', null, ' · ', t('firstDep')) : null) : h('small', { class: 'why' }, whyText(r, b.to))), h('span', { class: 'cd' }, m <= 0 ? t('bmNow') : m < 180 ? t('bmIn', { n: m }) : '', r.ok && off(r.plat?.nums) ? h('b', { class: 'offp' }, platText(r.plat.nums)) : null, r.ok ? h('small', null, t('bmAt', { t: hm(r.arr) })) : null)); })), h('p', { class: 'hint' }, t('bmMissed'))),
        h('p', { class: 'center' }, replan({ id: null, ...(await id(s.from.sta)) })), foot(t('bmOn'), () => ride(nowMin())));
    } else if (x.k === 'ride') {
      const s = x.took || x.s, end = s.lines[s.lines.length - 1] || s.line, now = nowMin(), prev = s.stops[s.stops.length - 2], left = s.stops.filter((z, j) => j && z.arr >= now).length, m = until(p.date, s.arr);
      kids.push(head(t('bmStep', { a: x.n + 1, b: L.filter(z => z.k === 'ride').length })), h('section', { class: 'bmo', style: { '--c': end.color } }, h('small', null, t('bmGetOff')), h('div', { class: 'bmn' }, num(s.to.code, end.color, end.op), h('div', null, ja(s.to.ja), latin(s.to) ? h('small', null, latin(s.to)) : null)), h('p', null, h('b', null, t('bmAt', { t: hm(s.arr) })), m >= 0 && m < 240 ? ` · ${t('bmIn', { n: m })}` : '', left ? ` · ${t('stopsLeft', { n: left })}` : ''), s.arrPlatform?.nums.length ? h('p', { class: 'hint' }, arrText(s.arrPlatform.nums)) : null, prev && s.stops.length > 2 ? h('p', null, t('bmAfter', { s: prev.ja })) : null),
        x.took ? h('section', { class: 'card took' }, h('p', null, icon('clock', 18), ' ', t('tookLate', { t: hm(s.dep), o: hm(x.s.dep) })), h('button', { class: 'link', onclick: () => { x.took = null; where(); draw(); } }, t('tookOld', { o: hm(x.s.dep) }))) : null,
        s.through.map(z => h('div', { class: 'stay big' }, icon('stay'), h('div', null, h('b', null, t('stay')), h('p', null, t('stayText', { at: z.at.ja, line: z.line.ja + ' ', type: z.type.ja }))))),
        h('section', { class: 'card' }, h('ol', { class: 'ride-stops', style: { '--c': s.line.color } }, s.stops.map((z, j) => h('li', { class: (z.dep < now && j < s.stops.length - 1 ? 'past' : '') + (j === s.stops.length - 1 ? ' target' : '') }, h('time', null, hm(j ? z.arr : z.dep)), h('i'), h('span', { class: 'grow' }, ja(z.ja), latin(z) ? h('small', null, latin(z)) : null), z.skip ? h('small', { class: 'skip' }, t('passes', { n: z.skip })) : null)))), foot(t('bmOff'), () => move(1)));
    } else if (x.k === 'change') {
      const s = x.s, nx = L[i + 1]?.s, late = L[i - 1]?.took, miss = late && nx && late.arr + s.need > nx.dep; kids.push(head(t('bmWalk'), nx ? { s: s.to, c: nx.line.color, op: nx.line.op } : null), h('section', { class: 'bmc ' + s.how }, icon(s.how === 'out' ? 'walk' : 'swap', 48), h('b', null, changeText(s)), h('p', null, late ? t('chNeed', { n: s.need }) : t('chMin', { n: s.need, w: s.wait }), s.m ? ` · ${metersText(s.m)}` : ''), s.long ? h('p', { class: 'warnline far' }, h('b', null, t('longWalk'))) : null, gateText(s) ? h('p', null, gateText(s)) : null),
        nx ? h('section', { class: 'card nextup' }, lineTag(nx.line), nx.platform?.nums.length ? h('p', { class: 'np' }, platText(nx.platform.nums), nx.platform.area ? h('small', null, area(nx.platform.area)) : null) : h('p', { class: 'hint' }, t('platAsk')), miss ? h('p', { class: 'warnline' }, icon('warn', 16), h('span', null, t('connLate', { o: hm(nx.dep) }))) : h('p', null, h('b', null, hm(nx.dep)), ' ', destText(nx.dest), ' ', typeTag(nx.type))) : null, foot(t('bmHere'), () => move(1)));
    } else if (x.k === 'walk') {
      const a = x.x, label = x.first ? t('walkTo', { s: a.sta.ja }) : t('walkFrom', { s: a.sta.ja }); kids.push(head(label), h('section', { class: 'bmc out' }, icon('walk', 48), h('b', null, x.first ? h('span', null, ja(a.sta.ja)) : place(q.to)), h('p', null, (a.m ? metersText(a.m) + ' · ' : '') + dur(a.min)), R.long.some(l => l.at === (x.first ? 'start' : 'end')) ? h('p', { class: 'warnline far' }, h('b', null, t('longWalk'))) : null, a.exit ? h('p', { class: 'exit big' }, exitText(a.exit.label)) : null), x.first ? h('p', { class: 'center' }, t('dlLeave'), ' ', h('b', null, hm(R.depart))) : null, h('p', { class: 'center' }, h('button', { class: 'btn', onclick: () => go('bando', { q: eq, k: R.key, a: p.at }) }, icon('map', 20), t('map'))), foot(x.first ? t('bmHere') : t('ok'), () => move(1)));
    } else kids.push(head(''), h('section', { class: 'bmc done' }, icon('check', 64), h('b', null, t('bmDone')), h('p', null, place(q.to))), h('footer', { class: 'bmf' }, iconBtn('back', t('back'), () => move(-1)), h('button', { class: 'btn pri big', onclick: () => go('', {}) }, t('bmEnd'))));
    const y = scrollY; put(main, ...kids.flat(5).filter(Boolean)); scrollTo(0, y);
  }
  const nowMin = () => { const m = -until(p.date, 0); return m; }, ids = new Map(), id = async s => { if (!ids.has(s)) { const x = await call('station', s); ids.set(s, { id: x.id, ja: x.ja, en: x.en }); } return ids.get(s); };
  // Chuyến chọn trước đã xong hẳn: "tàu đi thẳng" của thẻ vé tháng thì lấy chuyến mới ngay tại đây, đường khác thì về màn kết quả tính lại từ bây giờ
  const load = (a, s = 0) => getPlan(q, { at: a, straight: k === '0' }).then(x => {
    if (dead) return; p = x; nr = pickRoute(p, k); if (nr < 0) { toast(p.ok ? t('reopen') : t('noService')); go('kq', { q: eq }, true); return; }
    if (over(p, p.routes[nr], s ? 180 : 30)) { if (a && k === '0') return load(); toast(t('tripOver')); go('kq', { q: enc({ from: q.from, to: q.to, mode: 'now' }) }, true); return; }
    R = p.routes[nr]; L = steps(R); i = Math.min(L.length - 1, Math.max(0, s)); if (a && L[i].k === 'ride' && +on > 0) { L[i].at = +on; return call('took', p.id, nr, L[i].n, +on).catch(() => null).then(z => { L[i].took = z; where(); return draw(); }); } where(); return draw();
  });
  const fail = e => { if (!dead) put(main, h('p', { class: 'hint' }, String(e.message || e)), h('button', { class: 'btn', onclick: back }, t('back'))); };
  load(at, Math.trunc(+si) || 0).then(() => { if (!dead) timer = setInterval(() => { if (!document.hidden) draw(); }, 20000); }).catch(fail);
  return () => { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', vis); document.documentElement.classList.remove('station'); document.removeEventListener('pointerdown', awake, true); letGo(); };
}
