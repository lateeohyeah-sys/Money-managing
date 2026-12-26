// Dẫn tập toàn màn hình, từng set một: xem hình và mấu chốt → vào thế → giữ hoặc đếm lần → nghỉ.
// Mỗi set được lưu ngay, nên thoát giữa chừng thì lần sau tập tiếp đúng chỗ.
// Đồng hồ tính theo mốc giờ thật, nên khoá màn hình hay đổi app thì giờ nghỉ vẫn đúng.
//
// Màu nền nói bạn đang ở đâu, nhìn từ xa cũng thấy: cam = vào thế, xanh lá = đang tập, còn lại = nghỉ, đọc.

import { state, dayRec, saveDay, setSettings } from './store.js';
import { esc, prose, num, todayKey } from './util.js';
import { I } from './icons.js';
import { openSheet, closeAllSheets, toast } from './ui.js';
import { EX } from './exercises.js';
import { doseText, practiceMove } from './moves.js';
import { PLANCHE } from './program.js';
import { programEnv, dayView } from './progstate.js';
import { mountFigure, thumbHTML } from './fig/player.js';
import * as T from './trainer-core.js';
import { recordSet, amendSet, undoSet } from './worklog.js';
import { setSound, unlock, beep, say, hush, keepAwake, stayAwake } from './sound.js';
import { prefsHTML, handlePrefClick, handlePrefChange } from './trainerprefs.js';
import { openExSheet, pickEx, keyBox, stepsList, wrongList } from './exsheet.js';
import { openProgramTest } from './testsheet.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const span = ([a, b]) => (a === b ? String(a) : `${a}–${b}`);
const RING = 2 * Math.PI * 54;
const REP_PREP = 4; // giây chuẩn bị của bài đếm lần (cầm đồ, vào chỗ)

/** Chữ để máy đọc: bỏ ký hiệu mà giọng đọc hay đọc sai. */
const spoken = (s) =>
  String(s)
    .replace(/\s*→\s*/g, ' tới ')
    .replace(/(\d)\s*–\s*(\d)/g, '$1 đến $2')
    .replace(/°/g, ' độ')
    .replace(/(\d)\s*cm\b/g, '$1 xăng ti mét')
    .replace(/(\d)\s*kg\b/g, '$1 ki lô')
    .replace(/(\d)\s*s\b/g, '$1 giây')
    .replace(/×/g, 'lần');

let running = null;
export const isTraining = () => !!running;

/** Dẫn tập một buổi của ngày k (mặc định hôm nay). itemId: bắt đầu từ bài này. */
export function openTrainer({ k = todayKey(), type, itemId = null } = {}) {
  const day = dayView(k, programEnv());
  const sess = day.sessions.find((s) => s.type === type) || day.sessions[0];
  if (!sess) return null;
  const items = sess.items.filter((it) => !it.blocked && !it.info && it.moves.length);
  if (!items.length) return null;
  return run({ k, live: true, title: sess.name, type: sess.type, variant: sess.variant, items, itemId });
}

/** Tập thử một động tác từ thư viện: có hình, đồng hồ, nhịp; không ghi vào nhật ký. */
export function openPractice(ex) {
  const move = practiceMove(ex);
  if (!move) return null;
  return run({ k: todayKey(), live: false, title: 'Tập thử', items: [{ id: 'X.tap', title: EX[ex].name, moves: [move] }] });
}

function run(o) {
  running?.close();
  const prefs = () => state.settings.trainer;
  setSound(prefs().sound);
  unlock();
  keepAwake(true);

  // ---------- Trạng thái ----------
  let work = o.live ? structuredClone(dayRec(o.k)?.work || {}) : {};
  const checks = o.live ? dayRec(o.k)?.checks || [] : [];
  let steps = T.buildSteps(o.items, prefs());
  const byHand = new Set(o.items.filter((it) => T.tickedByHand(it, work, checks)).map((it) => it.id));
  const outside = new Map(o.items.map((it) => [it.id, o.live ? T.outsideSets(it, work) : 0]));
  const fresh = !Object.keys(work).length;
  const startedAt = Date.now();
  const seen = new Set(); // động tác đã xem màn hình giới thiệu trong lần này
  const skipped = new Set(); // bài bỏ qua trong lần này
  const swap = new Map(); // đổi sang bản khác: mã động tác → bài
  const loads = new Map(); // kg / cm đã chọn: mã động tác → số
  let i = -1; // bước hiện tại (đang tập, hoặc sắp tập khi đang nghỉ)
  let phase = ''; // ready | prep | work | count | rest | done
  let t0 = 0; // lúc bắt đầu pha
  let until = 0; // lúc hết giờ của pha (0: không đếm ngược)
  let total = 0; // số giây của đồng hồ đang đếm ngược
  let fired = new Set(); // tiếng báo đã phát trong pha này
  let prev = null; // set vừa xong: { move, set, item, steps: [bước], at: [vị trí trong kết quả] }
  let countVal = 0; // số đang nhập ở pha 'count'
  let beatKey = '';
  let pausedAt = 0;
  let broken = false; // rời app khi đang giữ: làm lại set đó
  let fig = null;
  let raf = 0;
  let closed = false;

  const el = document.createElement('div');
  el.className = 'tr';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `Dẫn tập: ${o.title}`);
  el.innerHTML = `
    <header class="tr-top">
      <button type="button" class="tr-ic" data-tr="close" aria-label="Thoát dẫn tập">${I.close}</button>
      <button type="button" class="tr-title" data-tr="list"><b></b><span></span></button>
      <button type="button" class="tr-ic" data-tr="menu" aria-label="Tuỳ chọn">${I.more}</button>
      <div class="tr-bar" aria-hidden="true"></div>
    </header>
    <div class="tr-main"></div>
    <footer class="tr-foot"></footer>`;
  document.body.append(el);
  document.body.classList.add('training');
  const $ = (sel) => el.querySelector(sel);
  const main = $('.tr-main');
  const foot = $('.tr-foot');

  // ---------- Tra cứu ----------
  const itemOf = (st) => o.items.find((x) => x.id === st.item);
  const exOf = (m) => swap.get(m.id) || work[m.id]?.ex || m.ex;
  const asMove = (m) => ({ ...m, ex: exOf(m) });
  const stageOf = (ex) => state.settings.stages[ex] || 0;
  const passed = (st) => skipped.has(st.item) || byHand.has(st.item) || (!!st.move.act && (work[st.move.id]?.v.length || 0) + outside.get(st.item) > st.n);
  const history = (ex) => T.historyOf(ex, state.days, { before: o.k });
  const adviceFor = (m) => T.suggest(asMove(m), history(exOf(m)), stageOf(exOf(m)));
  const loadOf = (m) => (loads.has(m.id) ? loads.get(m.id) : work[m.id]?.load ?? adviceFor(m).load);
  const partLabel = (st) => T.partsOf(st.move)[st.part].label;
  const setLabel = (st) => {
    const { move: m } = st;
    const bits = [];
    if (m.sets > 1) bits.push(`Set ${st.set + 1}/${m.sets}`);
    if (partLabel(st)) bits.push(partLabel(st));
    return bits.join(' · ');
  };
  function frameOf(st) {
    const m = st.move;
    const ex = exOf(m);
    if (ex === m.ex) {
      const f = T.partsOf(m)[st.part].frame ?? m.frame;
      if (f != null) return f;
    }
    return EX[ex].stages ? EX[ex].stages[stageOf(ex)].frame : null;
  }
  const minutesLeft = () => {
    const open = steps.filter((st, j) => j >= i && !T.stepDone(work, st) && !passed(st));
    return open.length ? Math.max(1, T.estimateMinutes(open, prefs())) : 0;
  };

  // ---------- Chuyển pha ----------
  function go(next, seconds = 0) {
    if (next !== 'done') stayAwake();
    phase = next;
    t0 = Date.now();
    total = seconds;
    until = seconds ? t0 + seconds * 1000 : 0;
    fired = new Set();
    beatKey = '';
    pausedAt = 0;
    broken = false;
    el.classList.remove('over');
    paint();
  }
  const once = (key) => !fired.has(key) && !!fired.add(key);

  /** wait: bạn vừa bấm "Khoan đã" hoặc vừa quay lại app, nên chờ bấm chứ không tự chạy tiếp. */
  function toReady(idx, rest = 0, wait = false) {
    i = idx;
    const st = steps[i];
    seen.add(st.move.id);
    go('ready', prefs().auto === 'all' && prev && !wait ? Math.max(rest, 15) : rest);
    const e = EX[exOf(st.move)];
    say(`${rest ? `Nghỉ ${spokenRest(rest)}. Bài tiếp theo: ` : ''}${e.name}. ${spoken(e.short)}.`);
  }
  function toPrep(idx) {
    i = idx;
    const st = steps[i];
    seen.add(st.move.id);
    if (['time', 'do'].includes(st.move.mode)) return toWork();
    go('prep', ['hold', 'max'].includes(st.move.mode) ? prefs().prep : REP_PREP);
    beep('cue');
    say(`${partLabel(st) ? `${partLabel(st)}. ` : ''}Vào thế.`);
  }
  function toWork() {
    go('work');
    if (steps[i].move.mode !== 'do') beep('go');
    if (['hold', 'max'].includes(steps[i].move.mode)) say('Giữ');
  }
  function toDone() {
    i = -1;
    go('done');
    beep('end');
    say(o.live ? 'Xong buổi tập.' : 'Xong.');
  }

  const spokenRest = (s) => (s >= 60 ? `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}` : `${s} giây`);

  /** Sang bước kế: cùng động tác thì nghỉ rồi tập tiếp; động tác mới thì hiện hình và mấu chốt trong lúc nghỉ. */
  function advance(rest) {
    const n = T.nextStep(steps, work, i + 1, passed);
    if (n < 0 || n <= i) return toDone();
    if (!seen.has(steps[n].move.id)) return toReady(n, rest);
    if (rest < 8) return toPrep(n);
    i = n;
    go('rest', rest);
    say(`Nghỉ ${spokenRest(rest)}.`);
  }

  // ---------- Ghi kết quả ----------
  const warnSave = (e) => {
    console.error(e);
    toast(e?.message || 'Không lưu được set vừa rồi', { type: 'error' });
  };
  function extraOf(m) {
    const ex = exOf(m);
    const out = {};
    if (ex !== m.ex || work[m.id]?.ex) out.ex = ex;
    const load = EX[ex].load && !m.light ? loadOf(m) : null;
    if (load != null) out.load = load;
    if (EX[ex].stages) out.stage = stageOf(ex);
    return out;
  }
  function record(value, good = true) {
    const st = steps[i];
    const m = st.move;
    const extra = extraOf(m);
    work = T.pushSet(work, m, value, good, extra);
    const at = work[m.id].v.length - 1;
    if (prev && prev.move.id === m.id && prev.set === st.set) {
      prev.steps.push(i);
      prev.at.push(at);
    } else prev = { move: m, set: st.set, item: st.item, steps: [i], at: [at] };
    if (o.live) recordSet(o.k, itemOf(st), m, value, good, extra).catch(warnSave);
  }
  function finish(value) {
    const st = steps[i];
    if (st.move.mode !== 'do') beep('end');
    record(value);
    advance(st.rest);
  }
  function amend(at, patch) {
    if (!prev) return;
    work = T.fixSet(work, prev.move, { ...patch, at });
    if (o.live) amendSet(o.k, o.items.find((x) => x.id === prev.item), prev.move, at, patch).catch(warnSave);
    paintResult();
  }
  /** Làm lại set vừa xong (cả hai bên). */
  function redo() {
    if (!prev) return;
    const p = prev;
    const it = o.items.find((x) => x.id === p.item);
    for (let n = 0; n < p.at.length; n++) {
      work = T.popSet(work, p.move);
      if (o.live) undoSet(o.k, it, p.move).catch(warnSave);
    }
    prev = null;
    toReady(p.steps[0]);
  }
  function skipSet() {
    record(0);
    prev = null;
    advance(0);
  }
  function skipItem() {
    skipped.add(steps[i].item);
    prev = null;
    advance(0);
  }

  // ---------- Vẽ ----------
  function paint() {
    fig?.destroy();
    fig = null;
    el.dataset.phase = phase;
    paintTop();
    ({ ready: paintReady, prep: paintPrep, work: paintWork, count: paintCount, rest: paintRest, done: paintDone })[phase]();
    main.scrollTop = 0;
    tick();
  }

  function paintTop() {
    const st = steps[i];
    const ix = st ? o.items.findIndex((x) => x.id === st.item) : -1;
    $('.tr-title b').textContent = o.title;
    const left = minutesLeft();
    $('.tr-title span').textContent = phase === 'done' ? 'Tổng kết' : o.live ? `Bài ${ix + 1}/${o.items.length}${left ? ` · còn khoảng ${left} phút` : ''}` : 'Không ghi vào nhật ký';
    $('.tr-bar').innerHTML = o.items
      .map((it) => {
        const p = T.itemProgress(it, work);
        const pct = byHand.has(it.id) ? 1 : p.need ? Math.min(1, (p.done + outside.get(it.id)) / p.need) : 0;
        return `<i class="${st && it.id === st.item ? 'on' : ''}" style="flex:${Math.max(1, Math.min(4, p.need / 3))}"><span style="width:${Math.round(pct * 100)}%"></span></i>`;
      })
      .join('');
  }

  const figBox = (cls = '') => `<div class="tr-fig ${cls}" data-fig-host></div>`;
  /** Hình của bước: bản lớn đủ nhãn khi xem trước, bản nhỏ chỉ có nhãn chính (chữ to) khi đang tập. */
  function mount(st, { play = false, big = false } = {}) {
    const host = $('[data-fig-host]');
    if (!host) return;
    const f = frameOf(st);
    const own = T.partsOf(st.move)[st.part].frame != null;
    fig = mountFigure(host, exOf(st.move), { frame: play && !own ? 'play' : f, chips: big, tap: big, compact: big ? 0 : 1.4 });
  }

  // --- Xem trước một động tác ---
  function paintReady() {
    const st = steps[i];
    const m = st.move;
    const mv = asMove(m);
    const e = EX[mv.ex];
    const it = itemOf(st);
    const hist = history(mv.ex);
    const sg = adviceFor(m);
    const many = it.moves.length > 1;
    const kicker = many ? `${it.title.split(' · ')[0]} · ${it.moves.findIndex((x) => x.id === m.id) + 1}/${it.moves.length}` : it.title.split(' · ')[0];
    const extra = [setLabel(st).toLowerCase(), m.sets > 1 && st.rest >= 8 ? `nghỉ ${mmss(st.rest)}` : ''].filter(Boolean).join(' · ');
    const easier = o.live ? T.easierOf({ ...mv, alt: mv.ex === m.ex ? m.alt : null }) : [];
    const back = mv.ex !== m.ex;
    main.innerHTML = `<div class="tr-scroll">
      ${resultHTML()}
      ${figBox('big')}
      ${many || kicker !== e.name || it.optional ? `<p class="tr-kicker">${esc(kicker)}${it.optional ? ' <span class="item-tag">tùy chọn</span>' : ''}</p>` : ''}
      <h2 class="tr-name">${esc(e.name)}</h2>
      <p class="tr-dose"><b>${esc(doseText(m))}</b>${extra ? `<span>${esc(extra)}</span>` : ''}</p>
      ${keyBox(mv.ex)}
      ${m.note ? `<p class="tr-note">${esc(m.note)}</p>` : ''}
      ${m.mode === 'time' && m.cues?.length > 1 ? `<ol class="tr-cues">${m.cues.map(([s, t]) => `<li><b>${mmss(s)}</b>${esc(t)}</li>`).join('')}</ol>` : ''}
      <div data-bind="tune">${tuneHTML(m, sg, hist)}</div>
      <details class="tr-how" ${hist.length || !o.live ? '' : 'open'}><summary>Cách làm và lỗi hay gặp</summary>${stepsList(mv.ex)}${wrongList(mv.ex)}</details>
      <div class="tr-links">
        <button type="button" class="btn small" data-tr="detail">${I.info}<span>Xem kỹ</span></button>
        ${easier.length ? `<button type="button" class="btn small" data-tr="swap">${I.swap}<span>Đổi bản dễ hơn</span></button>` : ''}
        ${back ? `<button type="button" class="btn small" data-tr="unswap">${I.undo}<span>Về ${esc(EX[m.ex].name.toLowerCase())}</span></button>` : ''}
        ${o.live ? `<button type="button" class="btn small" data-tr="skip-item">${I.skip}<span>Bỏ bài này</span></button>` : ''}
      </div>
    </div>`;
    foot.innerHTML = `${until ? '<div class="tr-wait"><span data-bind="wait">Nghỉ</span><b data-t></b></div>' : ''}
      <button type="button" class="btn primary block tr-go" data-tr="${m.mode === 'do' ? 'finish-do' : 'start'}">${m.mode === 'do' ? I.check : I.play}<span data-bind="go">${m.mode === 'do' ? 'Đã xong' : until ? 'Tập luôn' : 'Bắt đầu'}</span></button>`;
    mount(st, { play: ['reps', 'time', 'amrap'].includes(m.mode) || m.down, big: true });
  }

  /** Bậc, độ nặng, lần trước và gợi ý cho lần này. */
  function tuneHTML(m, sg = adviceFor(m), hist = history(exOf(m))) {
    const mv = asMove(m);
    const e = EX[mv.ex];
    const rows = [];
    if (e.stages) {
      const at = stageOf(mv.ex);
      rows.push(`<div class="tune-row"><span><small>Bậc ${at + 1}/${e.stages.length}</small><b>${esc(e.stages[at].name)}</b></span>
        <span class="stepper"><button type="button" class="step-btn" data-tr="stage-down" aria-label="Bậc dễ hơn" ${at ? '' : 'disabled'}>${I.minus}</button>
        <button type="button" class="step-btn" data-tr="stage-up" aria-label="Bậc khó hơn" ${at < e.stages.length - 1 ? '' : 'disabled'}>${I.plusSm}</button></span></div>`);
    }
    if (e.load && !m.light) {
      const v = loadOf(m);
      rows.push(`<div class="tune-row"><span><small>${esc(e.load.label)}</small><b class="${v == null ? 'muted' : ''}">${v == null ? 'chưa chọn' : esc(T.loadText(mv.ex, v))}${sg.up && v === sg.load ? ' <i class="up">tăng</i>' : ''}</b></span>
        <span class="stepper"><button type="button" class="step-btn" data-tr="load-down" aria-label="Giảm">${I.minus}</button>
        <button type="button" class="step-btn" data-tr="load-up" aria-label="Tăng">${I.plusSm}</button></span></div>`);
    }
    const last = hist[0];
    const lines = [
      last ? `<p><b>Lần trước:</b> ${esc(T.resultText(last, mv))}</p>` : '',
      sg.text ? `<p>${esc(sg.text)}</p>` : '',
      sg.stageUp ? `<button type="button" class="btn small soft" data-tr="stage-up">Lên bậc ${stageOf(mv.ex) + 2}</button>` : '',
    ].join('');
    return rows.length || lines ? `<div class="tune">${rows.join('')}${lines ? `<div class="tune-text">${lines}</div>` : ''}</div>` : '';
  }

  // --- Vào thế ---
  function paintPrep() {
    const st = steps[i];
    const e = EX[exOf(st.move)];
    main.innerHTML = `<div class="tr-center">
      ${figBox()}
      <p class="tr-state">${!st.part ? 'Vào thế' : st.move.side ? 'Đổi bên' : 'Đổi tư thế'}</p>
      <div class="tr-num" data-t></div>
      <p class="tr-sub">${esc([setLabel(st), doseShort(st.move)].filter(Boolean).join(' · '))}</p>
      <p class="tr-cue">${prose(e.short)}</p>
    </div>`;
    foot.innerHTML = `<div class="tr-two"><button type="button" class="btn glass" data-tr="back">Khoan đã</button>
      <button type="button" class="btn white" data-tr="now">Bắt đầu ngay</button></div>`;
    mount(st);
  }
  const doseShort = (m) => (m.sec && m.mode === 'hold' ? `giữ ${span(m.sec)} giây` : m.reps ? `${span(m.reps)} lần` : m.mode === 'max' ? 'giữ lâu nhất có thể' : m.mode === 'amrap' ? 'nhiều lần nhất' : '');

  // --- Đang tập ---
  const beatsOn = (m) => prefs().tempo && m.mode === 'reps' && !!T.phasesOf(exOf(m));
  function paintWork() {
    const st = steps[i];
    const m = st.move;
    const e = EX[exOf(m)];
    const label = setLabel(st);
    if (m.mode === 'time') {
      main.innerHTML = `<div class="tr-center">
        ${figBox()}
        <div class="tr-num clock" data-t></div>
        <p class="tr-sub" data-bind="extra">${esc(e.name)}</p>
        <p class="tr-cue big" data-bind="cue">${prose(m.cues?.[0]?.[1] || e.short)}</p>
        <p class="tr-next-cue" data-bind="next"></p>
      </div>`;
      foot.innerHTML = `<div class="tr-two"><button type="button" class="btn glass" data-tr="pause">Tạm dừng</button>
        <button type="button" class="btn white" data-tr="stop">Xong sớm</button></div>`;
      mount(st, { play: true });
      return;
    }
    if (m.mode === 'do') {
      main.innerHTML = `<div class="tr-center">${figBox()}<p class="tr-state">${esc(e.name)}</p><p class="tr-cue">${esc(e.key)}</p></div>`;
      foot.innerHTML = `<button type="button" class="btn white block" data-tr="finish-do">${I.check}<span>Đã xong</span></button>`;
      mount(st);
      return;
    }
    const timed = m.mode === 'hold' || m.mode === 'max';
    if (timed) {
      const lo = m.mode === 'hold' ? m.sec[0] : 0;
      const hi = m.mode === 'hold' ? m.sec[1] : 0;
      main.innerHTML = `<button type="button" class="tr-center tap" data-tr="stop" aria-label="Dừng đồng hồ">
        ${figBox()}
        <span class="tr-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="on" cx="60" cy="60" r="54" stroke-dasharray="${RING}" stroke-dashoffset="${hi ? RING : 0}" transform="rotate(-90 60 60)"/>
          ${hi > lo ? `<line x1="60" y1="1" x2="60" y2="11" transform="rotate(${(lo / hi) * 360} 60 60)"/>` : ''}</svg><b class="tr-num" data-t>0</b></span>
        <span class="tr-state" data-bind="state">${m.down ? 'Hạ thật đều' : 'Giữ'}</span>
        <span class="tr-sub">${esc([label, doseShort(m)].filter(Boolean).join(' · '))}</span>
        <span class="tr-cue">${prose(e.short)}</span>
      </button>`;
      foot.innerHTML = `<button type="button" class="btn white block tr-go" data-tr="stop">${I.stop}<span>Dừng</span></button>`;
      mount(st);
      return;
    }
    const beats = beatsOn(m);
    main.innerHTML = `<div class="tr-center reps">
      ${figBox('mid')}
      <div class="tr-rep"><b class="tr-num" data-t>${beats ? 1 : span(m.reps || [0, 0])}</b>${beats ? `<small>/${span(m.reps)}</small>` : m.reps ? '<small>lần</small>' : ''}</div>
      ${beats ? '<p class="tr-state" data-bind="state"></p><div class="tr-beat"><span data-bind="beat"></span></div>' : `<p class="tr-state">${m.mode === 'amrap' ? 'Làm tới khi hỏng dáng' : 'Theo nhịp của bạn'}</p>`}
      <p class="tr-sub">${esc(label)}</p>
      <p class="tr-cue">${prose(e.short)}</p>
    </div>`;
    foot.innerHTML = `<button type="button" class="btn white block tr-go" data-tr="stop">${I.check}<span>Xong set</span></button>`;
    mount(st, { play: !beats });
  }

  // --- Nhập số lần (bài "nhiều lần nhất") ---
  function paintCount() {
    const st = steps[i];
    const m = asMove(st.move);
    main.innerHTML = `<div class="tr-center">
      ${figBox()}
      <p class="tr-state">Được mấy lần đúng dáng?</p>
      <div class="tr-count"><button type="button" class="step-btn" data-tr="count-down" aria-label="Bớt">${I.minus}</button>
        <b class="tr-num" data-bind="count">${countVal}</b>
        <button type="button" class="step-btn" data-tr="count-up" aria-label="Thêm">${I.plusSm}</button></div>
      <p class="tr-sub">${esc(EX[m.ex].name)}</p>
    </div>`;
    foot.innerHTML = '<button type="button" class="btn white block tr-go" data-tr="count-save">Lưu</button>';
    mount(st);
  }

  // --- Nghỉ ---
  /** Set vừa xong: sửa số giây / lần, đánh dấu đúng dáng hay hỏng dáng. */
  function resultHTML() {
    if (!prev || ['time', 'do'].includes(prev.move.mode)) return '';
    const m = prev.move;
    const w = work[m.id];
    if (!w) return '';
    const unit = T.unitOf(m);
    const parts = T.partsOf(m);
    const rows = prev.at
      .map((at, n) => {
        const label = parts[steps[prev.steps[n]].part].label.replace('Bên trái', 'Trái').replace('Bên phải', 'Phải');
        const good = w.f[at] !== 0;
        return `<div class="res-row">${label ? `<span class="res-side">${esc(label)}</span>` : ''}
          <span class="res-step"><button type="button" class="step-btn" data-tr="res" data-at="${at}" data-d="-1" aria-label="Bớt 1">${I.minus}</button>
            <b>${num(w.v[at])}<small>${unit === 's' ? ' giây' : ' lần'}</small></b>
            <button type="button" class="step-btn" data-tr="res" data-at="${at}" data-d="1" aria-label="Thêm 1">${I.plusSm}</button></span>
          <button type="button" class="res-good ${good ? 'ok' : 'bad'}" data-tr="good" data-at="${at}" aria-pressed="${good}">${good ? `${I.check}Đúng dáng` : `${I.close}Hỏng dáng`}</button></div>`;
      })
      .join('');
    const ad = o.live || prev.move.sets > 2 ? T.advise(asMove(m), w) : null;
    const alt = ad ? T.easierOf({ ...asMove(m), alt: exOf(m) === m.ex ? m.alt : null }) : [];
    const more = T.nextStep(steps, work, 0, (st) => st.move.id !== m.id) >= 0;
    return `<div class="res" data-bind="result">
      <p class="res-h">Vừa xong ${esc(m.sets > 1 ? `set ${prev.set + 1}/${m.sets} · ` : '')}${esc(EX[exOf(m)].name)}</p>
      ${rows}
      ${ad && more ? `<div class="note">${I.bulb}<span class="note-main">${esc(ad.text)}${alt.length ? '<button type="button" class="btn small soft" data-tr="swap-prev">Đổi bản dễ hơn</button>' : ''}</span></div>` : ''}
    </div>`;
  }
  function paintResult() {
    const box = $('[data-bind="result"]');
    if (box) box.outerHTML = resultHTML();
    paintTop();
  }
  function paintRest() {
    const st = steps[i];
    const m = st.move;
    const ex = exOf(m);
    const load = EX[ex].load && !m.light ? loadOf(m) : null;
    main.innerHTML = `<div class="tr-scroll rest">
      ${resultHTML()}
      <div class="tr-ring rest"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="on" cx="60" cy="60" r="54" stroke-dasharray="${RING}" transform="rotate(-90 60 60)"/></svg>
        <span><small data-bind="wait">Nghỉ</small><b class="tr-num" data-t></b></span></div>
      <button type="button" class="tr-next" data-tr="detail">
        ${thumbHTML(ex, { frame: frameOf(st) })}
        <span><small>Tiếp theo${setLabel(st) ? ` · ${esc(setLabel(st).toLowerCase())}` : ''}</small><b>${esc(EX[ex].name)}</b><i>${esc(doseShort(m))}${load != null ? ` · ${esc(T.loadText(ex, load))}` : ''}</i></span>
      </button>
      ${keyBox(ex, 'slim')}
    </div>`;
    foot.innerHTML = `<div class="tr-two"><button type="button" class="btn" data-tr="more">+30 giây</button>
      <button type="button" class="btn primary" data-tr="start">${I.play}<span data-bind="go">Tập luôn</span></button></div>`;
  }

  // --- Tổng kết ---
  function paintDone() {
    const s = T.sessionStats(o.items, work, state.days, o.k);
    const open = o.live ? o.items.filter((it) => !it.optional && !byHand.has(it.id) && T.nextStep(steps.filter((st) => st.item === it.id), work, 0, (st) => (!!st.move.act && (work[st.move.id]?.v.length || 0) + outside.get(st.item) > st.n) || st.move.opt) >= 0) : [];
    const test = o.items.find((it) => it.action === 'test');
    const rpe = o.live && PLANCHE.includes(o.type) && ['normal', 'quick', 'deload'].includes(o.variant) ? dayRec(o.k)?.rpe?.[o.type] : null;
    const askRpe = o.live && PLANCHE.includes(o.type) && ['normal', 'quick', 'deload'].includes(o.variant);
    const min = Math.round((Date.now() - startedAt) / 60000);
    const kv = [
      fresh && o.live && min ? ['Thời gian', `${min} phút`] : null,
      ['Số set', num(s.sets)],
      s.sets ? ['Đúng dáng', `${Math.round((s.good / s.sets) * 100)}%`] : null,
      s.holdSec ? ['Giữ tĩnh', s.holdSec >= 60 ? `${mmss(s.holdSec)} phút` : `${s.holdSec} giây`] : null,
    ].filter(Boolean);
    main.innerHTML = `<div class="tr-scroll done">
      <div class="tr-badge">${open.length ? I.gauge : I.check}</div>
      <h2 class="tr-name center">${open.length ? 'Đã lưu' : `Xong ${esc(o.title)}`}</h2>
      <div class="tr-kv">${kv.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
      ${s.bests.length ? `<div class="card bests"><h3>${I.trophy}Kỷ lục mới</h3>${s.bests.map((b) => `<p>${esc(b.text)}</p>`).join('')}</div>` : ''}
      ${open.length
        ? `<h4 class="group-title">Còn chưa tập</h4><div class="group">${open
            .map((it) => `<button type="button" class="row" data-tr="jump" data-item="${esc(it.id)}">${thumbHTML(it.moves[0].ex, { cls: 'small' })}<span class="row-main"><span class="row-title">${esc(it.title)}</span><span class="row-sub">${esc(it.dose)}</span></span><span class="row-chev">${I.chevron}</span></button>`)
            .join('')}</div>`
        : ''}
      ${test ? `<button type="button" class="btn primary block" data-tr="test">${I.gauge}<span>Xem và lưu kết quả test</span></button><p class="hint center">Số đã điền sẵn từ các lần vừa đo.</p>` : ''}
      ${askRpe
        ? `<div class="rpe"><span class="rpe-label">Buổi này nặng cỡ nào? (10 = kiệt sức)</span><div class="seg rpe-seg" role="radiogroup" aria-label="Gắng sức buổi này">${[[6, '≤ 6'], [7, '7'], [8, '8'], [9, '9'], [10, '10']]
            .map(([x, l]) => `<button type="button" data-tr="rpe" data-v="${x}" class="${rpe === x ? 'on' : ''}" role="radio" aria-checked="${rpe === x}">${l}</button>`)
            .join('')}</div></div>`
        : ''}
      ${o.live && PLANCHE.includes(o.type) ? '<p class="hint center">Sáng mai mở app ghi số đau khuỷu, app dựa vào đó để giữ hay giảm tải.</p>' : ''}
    </div>`;
    foot.innerHTML = `<button type="button" class="btn ${test ? '' : 'primary'} block tr-go" data-tr="close">${o.live ? 'Về Hôm nay' : 'Đóng'}</button>`;
  }

  // ---------- Đồng hồ ----------
  const setT = (text) => {
    const t = $('[data-t]');
    if (t && t.textContent !== text) t.textContent = text;
  };
  const setBind = (key, text) => {
    const b = $(`[data-bind="${key}"]`);
    if (b && b.textContent !== text) b.textContent = text;
  };

  function tick() {
    if (closed) return;
    const now = Date.now();
    if (phase === 'prep') {
      const left = Math.max(0, Math.ceil((until - now) / 1000));
      setT(String(left));
      if (left > 0 && left <= 3 && once(`p${left}`)) beep('tick');
      if (now >= until) toWork();
    } else if (phase === 'work') tickWork(now);
    else if ((phase === 'rest' || phase === 'ready') && until) tickRest(now);
  }

  function tickWork(now) {
    const m = steps[i].move;
    const t = ((pausedAt || now) - t0) / 1000;
    if (m.mode === 'hold') {
      const [lo, hi] = m.sec;
      setT(String(m.down ? Math.max(0, Math.ceil(hi - t)) : Math.min(hi, Math.floor(t))));
      $('.tr-ring .on')?.setAttribute('stroke-dashoffset', String(RING * (1 - Math.min(1, t / hi))));
      if (m.down) fig?.at(Math.min(hi, t) + fig.lead);
      const s = Math.floor(t);
      if (s > 0 && s < hi && (hi <= 10 || s >= hi - 3) && once(`s${s}`)) beep(s === lo ? 'low' : 'tick');
      if (hi > lo && s >= lo && once('lo')) {
        if (hi > 10 && lo < hi - 3) beep('low');
        setBind('state', `Đủ ${lo} giây, giữ thêm`);
      }
      if (t >= hi) finish(hi);
    } else if (m.mode === 'max') {
      setT(String(Math.floor(t)));
      if (Math.floor(t) && Math.floor(t) % 5 === 0 && once(`m${Math.floor(t)}`)) beep('tick');
    } else if (m.mode === 'time') {
      const [lo, hi] = m.sec;
      setT(t < lo ? mmss(Math.ceil(lo - t)) : `+${mmss(t - lo)}`);
      const cues = m.cues || [];
      const at = cues.findLastIndex(([s]) => s <= t);
      if (at >= 0 && once(`c${at}`)) {
        setBind('cue', cues[at][1]);
        setBind('next', cues[at + 1] ? `Sau đó: ${cues[at + 1][1].charAt(0).toLowerCase()}${cues[at + 1][1].slice(1)}` : '');
        if (at > 0) beep('cue');
        say(spoken(cues[at][1]));
      }
      if (t >= lo && hi > lo && once('lo')) {
        beep('low');
        setBind('extra', `Đủ ${Math.round(lo / 60)} phút. Còn sức thì tới ${Math.round(hi / 60)} phút.`);
      }
      if (t >= hi) finish(hi);
    } else if (beatsOn(m)) {
      const b = T.beatAt(exOf(m), t);
      const hi = m.reps[1];
      if (b.rep >= hi) return finish(hi);
      const key = `${b.rep}-${b.phase}`;
      if (key !== beatKey) {
        beatKey = key;
        setT(String(b.rep + 1));
        setBind('state', b.label);
        beep(b.phase === 0 ? 'down' : 'up');
        if (b.phase === 0) say(String(b.rep + 1));
      }
      const p = T.phasesOf(exOf(m))[b.phase];
      const bar = $('[data-bind="beat"]');
      if (bar) bar.style.transform = `scaleX(${1 - b.left / p.sec})`;
      if (T.partsOf(m)[steps[i].part].frame == null) fig?.at(t);
    }
  }

  function tickRest(now) {
    const left = Math.ceil((until - now) / 1000);
    const auto = prefs().auto === 'all' || (prefs().auto === 'set' && phase === 'rest');
    if (left > 0) {
      setT(mmss(left));
      $('.tr-ring .on')?.setAttribute('stroke-dashoffset', String(RING * (1 - (until - now) / 1000 / total)));
      if (left <= 10 && total >= 30 && once('soon')) {
        beep('soon');
        say('Còn mười giây');
      }
      return;
    }
    if (auto) return toPrep(i);
    if (once('end')) {
      beep('go');
      say('Hết giờ nghỉ');
      setBind('wait', 'Hết giờ nghỉ');
      setBind('go', 'Bắt đầu');
      el.classList.add('over');
    }
    setT(`+${mmss((now - until) / 1000)}`);
  }

  // ---------- Bảng phụ ----------
  function openList() {
    const cur = steps[i]?.item;
    const s = openSheet({
      title: 'Các bài trong buổi',
      className: 'sheet-list',
      body: `<div class="group">${o.items
        .map((it, n) => {
          const p = T.itemProgress(it, work);
          const all = byHand.has(it.id) || (p.need && p.done + outside.get(it.id) >= p.need);
          return `<button type="button" class="row ${it.id === cur ? 'today' : ''}" data-item="${esc(it.id)}">${thumbHTML((it.moves.find((x) => x.main) || it.moves[0]).ex, { cls: 'small' })}
            <span class="row-main"><span class="row-title">${n + 1}. ${esc(it.title)}</span><span class="row-sub">${esc(it.dose)}</span></span>
            <span class="${all ? 'row-check' : 'row-value'}">${all ? I.check : `${p.done}/${p.need}`}</span></button>`;
        })
        .join('')}</div><p class="hint pad">Chạm một bài để nhảy tới. Bài đã xong thì chỉ xem lại.</p>`,
    });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-item]');
      if (!b) return;
      s.close();
      jump(b.dataset.item);
    });
  }
  function jump(id) {
    skipped.delete(id);
    byHand.delete(id);
    const n = T.nextStep(steps, work, 0, (st) => st.item !== id || (!!st.move.act && (work[st.move.id]?.v.length || 0) + outside.get(st.item) > st.n));
    if (n < 0) return toast('Bài này đã xong');
    prev = null;
    toReady(n);
  }

  function openMenu() {
    const st = steps[i];
    const act = (key, icon, label, sub = '') =>
      `<button type="button" class="row" data-menu="${key}"><span class="row-icon sym plain">${icon}</span><span class="row-main"><span class="row-title">${label}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span></button>`;
    const s = openSheet({
      title: 'Tuỳ chọn',
      className: 'sheet-list sheet-prefs',
      body: `<div class="group">
          ${st ? act('detail', I.info, 'Xem kỹ động tác này', EX[exOf(st.move)].name) : ''}
          ${o.live ? act('list', I.list, 'Các bài trong buổi', 'nhảy tới bài khác') : ''}
          ${prev ? act('redo', I.undo, 'Làm lại set vừa rồi') : ''}
          ${st && o.live && phase !== 'done' ? act('skip-set', I.skip, 'Bỏ set này') + act('skip-item', I.skip, 'Bỏ cả bài này', itemOf(st).title) : ''}
        </div>
        <h4 class="group-title">Cách dẫn tập</h4><div data-bind="prefs">${prefsHTML()}</div>`,
    });
    s.body.addEventListener('click', (e) => {
      if (handlePrefClick(e)) {
        steps = T.buildSteps(o.items, prefs());
        s.body.querySelector('[data-bind="prefs"]').innerHTML = prefsHTML();
        return;
      }
      const b = e.target.closest('[data-menu]');
      if (!b) return;
      s.close();
      ({ detail: () => openExSheet(exOf(st.move), { frame: frameOf(st) }), list: openList, redo, 'skip-set': skipSet, 'skip-item': skipItem })[b.dataset.menu]();
    });
    s.body.addEventListener('change', (e) => handlePrefChange(e));
  }

  async function swapFor(m) {
    const cur = asMove(m);
    const ids = T.easierOf({ ...cur, alt: cur.ex === m.ex ? m.alt : null });
    const pick = await pickEx({ title: 'Đổi bản dễ hơn', ids, note: 'Giữ đúng dáng ở bản dễ hơn có ích hơn gượng ở bản khó. Từ set sau app dẫn theo bản mới.' });
    if (!pick || closed) return;
    swap.set(m.id, pick);
    // Set kế tiếp là của chính động tác này thì xem lại hình của bản mới (giữ nguyên giờ nghỉ còn lại)
    if (steps[i]?.move.id === m.id) toReady(i, until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0);
    else seen.delete(m.id);
  }

  function changeStage(d) {
    const ex = exOf(steps[i].move);
    const at = Math.max(0, Math.min(EX[ex].stages.length - 1, stageOf(ex) + d));
    setSettings({ stages: { ...state.settings.stages, [ex]: at } }).catch(warnSave);
    fig?.show(EX[ex].stages[at].frame);
    $('[data-bind="tune"]').innerHTML = tuneHTML(steps[i].move);
  }
  function changeLoad(d) {
    const m = steps[i].move;
    const l = EX[exOf(m)].load;
    const v = loadOf(m);
    loads.set(m.id, v == null ? l.from : Math.max(0, Math.min(300, Math.round((v + d * l.step) * 100) / 100)));
    $('[data-bind="tune"]').innerHTML = tuneHTML(m);
  }

  // ---------- Thao tác ----------
  function onClick(e) {
    const b = e.target.closest('[data-tr]');
    if (!b || b.disabled) return;
    unlock();
    const st = steps[i];
    const act = b.dataset.tr;
    switch (act) {
      case 'close':
        return close();
      case 'list':
        return o.live && phase !== 'done' ? openList() : undefined;
      case 'menu':
        return openMenu();
      case 'start':
        return toPrep(i);
      case 'now':
        return toWork();
      case 'back':
        return toReady(i, 0, true);
      case 'finish-do':
        return finish(1);
      case 'stop': {
        const t = ((pausedAt || Date.now()) - t0) / 1000;
        const m = st.move;
        if (m.mode === 'amrap') {
          const best = Math.max(0, ...history(exOf(m)).flatMap((h) => h.v));
          countVal = best || (exOf(m) === 'hspu' ? 2 : 6);
          return go('count');
        }
        if (m.mode === 'reps') {
          const beat = beatsOn(m) ? T.beatAt(exOf(m), t) : null;
          return finish(beat ? Math.min(m.reps[1], beat.rep + (beat.u / beat.total >= 0.5 ? 1 : 0)) : m.reps[1]);
        }
        return finish(Math.floor(t));
      }
      case 'pause':
        if (pausedAt) {
          t0 += Date.now() - pausedAt;
          pausedAt = 0;
        } else pausedAt = Date.now();
        b.textContent = pausedAt ? 'Chạy tiếp' : 'Tạm dừng';
        return undefined;
      case 'count-down':
      case 'count-up':
        countVal = Math.max(0, Math.min(999, countVal + (act === 'count-up' ? 1 : -1)));
        return setBind('count', String(countVal));
      case 'count-save':
        return finish(countVal);
      case 'more':
        until = Math.max(until, Date.now()) + 30000;
        total = Math.max(total, (until - Date.now()) / 1000);
        fired.delete('soon');
        fired.delete('end');
        el.classList.remove('over');
        setBind('wait', 'Nghỉ');
        return tick();
      case 'res': {
        const at = Number(b.dataset.at);
        return amend(at, { value: Math.max(0, work[prev.move.id].v[at] + Number(b.dataset.d)) });
      }
      case 'good':
        return amend(Number(b.dataset.at), { good: b.getAttribute('aria-pressed') !== 'true' });
      case 'stage-up':
        return changeStage(1);
      case 'stage-down':
        return changeStage(-1);
      case 'load-up':
        return changeLoad(1);
      case 'load-down':
        return changeLoad(-1);
      case 'swap':
        return void swapFor(st.move);
      case 'swap-prev':
        return void swapFor(prev.move);
      case 'unswap':
        swap.set(st.move.id, st.move.ex);
        return toReady(i, until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0);
      case 'skip-item':
        return skipItem();
      case 'detail':
        return void openExSheet(exOf(st.move), { frame: frameOf(st) });
      case 'jump':
        return jump(b.dataset.item);
      case 'rpe': {
        const v = Number(b.dataset.v);
        saveDay(o.k, (r) => {
          const rpe = { ...(r.rpe || {}) };
          if (rpe[o.type] === v) delete rpe[o.type];
          else rpe[o.type] = v;
          return { rpe };
        }).then(() => phase === 'done' && paintDone(), warnSave);
        return undefined;
      }
      case 'test':
        return void openProgramTest(o.k, { prefill: T.testFromWork(o.items.find((it) => it.action === 'test'), work) });
      default:
        return undefined;
    }
  }

  function onVisible() {
    if (document.hidden) {
      const m = steps[i]?.move;
      if (phase === 'prep' || (phase === 'work' && (['hold', 'max'].includes(m.mode) || beatsOn(m)))) broken = true;
      return;
    }
    if (broken) {
      toReady(i, 0, true);
      toast('Bạn vừa rời app nên đồng hồ dừng. Làm lại set này nhé');
    } else tick();
  }
  const onKey = (e) => {
    if (e.key === 'Escape' && !document.querySelector('.sheet-wrap, .alert-wrap')) close();
  };

  const loop = () => {
    if (closed) return;
    tick();
    raf = requestAnimationFrame(loop);
  };

  function close() {
    if (closed) return;
    const wasOpen = o.live && phase !== 'done' && Object.keys(work).length > 0;
    closed = true;
    running = null;
    cancelAnimationFrame(raf);
    clearInterval(slow);
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('keydown', onKey);
    fig?.destroy();
    hush();
    keepAwake(false);
    closeAllSheets();
    el.classList.remove('open');
    document.body.classList.remove('training');
    setTimeout(() => el.remove(), 300);
    document.dispatchEvent(new CustomEvent('trainer-closed'));
    if (wasOpen) toast('Đã lưu các set vừa tập. Bấm Tập tiếp để làm nốt');
  }

  el.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('keydown', onKey);
  const slow = setInterval(tick, 500); // dự phòng khi trình duyệt tạm ngưng khung hình
  running = { close };

  // ---------- Bắt đầu ----------
  let start = -1;
  if (o.itemId) {
    byHand.delete(o.itemId);
    start = T.nextStep(steps, work, 0, (st) => st.item !== o.itemId || passed(st));
    if (start < 0) start = steps.findIndex((st) => st.item === o.itemId && !T.stepDone(work, st));
  }
  if (start < 0) start = T.resumeStep(steps, work, passed);
  if (start < 0) toDone();
  else toReady(start);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  raf = requestAnimationFrame(loop);
  return running;
}
