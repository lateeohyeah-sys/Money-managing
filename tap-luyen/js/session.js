// Giao diện buổi tập: thẻ bắt đầu tập, danh sách bài có hình theo thứ tự, tích xong, bộ đếm hop / HSPU,
// check-in buổi sáng, gắng sức sau buổi, lịch trong ngày, bảng chi tiết một bài và bảng xem một ngày bất kỳ.

import { state, dayRec, saveDay, toggleCheck, actById, setProgram, subscribe } from './store.js';
import { esc, prose, num, todayKey, dayLabel, fullDate, WD_SHORT, weekday, addDays, diffDays } from './util.js';
import { I } from './icons.js';
import { openSheet, toast, confirmDialog } from './ui.js';
import { PLANCHE, timeline, dayAlerts, mondayOf, painText } from './program.js';
import { programEnv, dayView } from './progstate.js';
import { openTipsSheet } from './docs.js';
import { quickLog, openLogSheet } from './logsheet.js';
import { openProgramTest } from './testsheet.js';
import { EX, gearOf } from './exercises.js';
import { doseText } from './moves.js';
import * as T from './trainer-core.js';
import { thumbHTML, mountFigure } from './fig/player.js';
import { openExSheet, keyBox } from './exsheet.js';
import { hasWork, resetItem } from './worklog.js';
import { openTrainer, openPractice } from './trainer.js';
import { nav } from './views/common.js';

// ---------- Từng phần ----------

const tileClass = (s) => (s.variant === 'test' || s.variant === 'entry' ? 'T' : s.type);
export const tileHTML = (s, cls = '') => `<span class="s-tile t-${tileClass(s)} ${cls}" aria-hidden="true">${esc(s.short)}</span>`;

/** Động tác đại diện của một bài (để chọn hình): bài chính, không có thì bài đầu. */
export const leadMove = (it) => it.moves.find((m) => m.main) || it.moves[0];
const stageFrame = (ex) => EX[ex].stages?.[state.settings.stages[ex] || 0]?.frame ?? null;
const frameOf = (m) => m.frame ?? stageFrame(m.ex);

/** Hình nhỏ của một bài; bài gồm nhiều động tác thì ghi thêm "+2". */
export function itemThumb(it) {
  const m = leadMove(it);
  if (!m) return '';
  const more = it.moves.filter((x) => !x.opt).length - 1;
  return `<span class="item-thumb">${thumbHTML(m.ex, { frame: m.light ? null : frameOf(m) })}${more > 0 ? `<i>+${more}</i>` : ''}</span>`;
}

/** Kết quả đã tập của một bài trên một dòng: từng set nếu bài chỉ có một động tác, không thì tổng số set. */
function itemResult(it, work) {
  const ran = it.moves.filter((m) => !m.light && !['time', 'do'].includes(m.mode) && work?.[m.id]?.v.some((x) => x > 0));
  if (!ran.length) return '';
  if (ran.length > 1) return `${ran.reduce((n, m) => n + work[m.id].v.length, 0)} set`;
  const m = ran[0];
  const w = work[m.id];
  const ex = w.ex || m.ex;
  return `${ex !== m.ex ? `${EX[ex].name} ` : ''}${T.resultText(w, { ...m, ex })}`;
}

function itemHTML(it, n, ro, work) {
  const a = it.counter ? actById(it.counter.act) : null;
  const counter = !!(it.counter && a && a.active);
  const cls = ['item', it.done ? 'done' : '', it.blocked ? 'blocked' : '', it.optional ? 'optional' : ''].filter(Boolean).join(' ');
  const p = T.itemProgress(it, work);
  const got = it.done && !counter ? itemResult(it, work) : ''; // hop, HSPU đã có số đếm riêng
  const sub = it.blocked
    ? `<span class="item-warn">${esc(it.blocked.text)}</span>`
    : p.done && !it.done
      ? `<span class="item-sub going">Đã tập ${p.done}/${p.need} set</span>`
      : got
        ? `<span class="item-sub got">Đã tập ${esc(got)}</span>`
        : it.rest && !it.done
        ? `<span class="item-sub">${esc(it.rest)}</span>`
        : '';
  return `<div class="${cls}">
    <button type="button" class="item-check" data-check="${esc(it.id)}" aria-pressed="${it.done}" aria-label="${it.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'}: ${esc(it.title)}" ${ro ? 'disabled' : ''}>${I.check}</button>
    <button type="button" class="item-main" data-item="${esc(it.id)}">
      <span class="item-title"><span class="item-no">${n}</span>${esc(it.title)}${it.optional ? ' <span class="item-tag">tùy chọn</span>' : ''}</span>
      <span class="item-dose">${esc(it.dose)}</span>
      ${sub}
      ${counter ? `<span class="item-count"><b>${num(it.count)}</b><small>/${num(it.counter.target)}</small></span>` : ''}
    </button>
    ${counter && !ro && !it.blocked ? `<button type="button" class="item-add" data-add="${esc(a.id)}" data-per="${it.counter.perSet}" aria-label="Ghi nhanh 1 hiệp ${it.counter.perSet} cái">+${it.counter.perSet}</button>` : ''}
    <button type="button" class="item-pic" data-item="${esc(it.id)}" tabindex="-1" aria-hidden="true">${itemThumb(it)}</button>
  </div>`;
}

/** Bài đang tới lượt của buổi: { it, st } (bước chưa tập đầu tiên), null nếu xong. */
export function upNext(s, day) {
  const work = day.rec?.work || {};
  const checks = day.rec?.checks || [];
  const items = s.items.filter((it) => !it.blocked && it.moves.length);
  const steps = T.buildSteps(items, state.settings.trainer);
  const by = new Map(items.map((it) => [it.id, it]));
  const passed = (st) => {
    const it = by.get(st.item);
    return T.tickedByHand(it, work, checks) || (!!st.move.act && (work[st.move.id]?.v.length || 0) + T.outsideSets(it, work) > st.n);
  };
  const i = T.resumeStep(steps, work, passed);
  return i < 0 ? null : { it: by.get(steps[i].item), st: steps[i] };
}
export const started = (s, day) => s.items.some((it) => it.moves.some((m) => day.rec?.work?.[m.id]?.v.length));

/** Buổi nên mở khi bấm Tập: buổi đang dở, không thì buổi chưa xong sớm nhất trong ngày. */
export function sessionToTrain(day) {
  const open = day.sessions.filter((s) => upNext(s, day));
  return open.find((s) => started(s, day)) || open[0] || null;
}

/** Thẻ lớn của buổi sắp tập: giờ, hình và mấu chốt của bài chính, nút bắt đầu, đồ cần mang. */
export function startCardHTML(s, day) {
  const going = started(s, day);
  const next = upNext(s, day);
  const lead = going ? next?.it : s.items.find((it) => it.moves.some((m) => m.main) && !it.blocked) || s.items.find((it) => it.action === 'test') || s.items.find((it) => !it.optional && it.key !== 'warm') || s.items[0];
  const m = going && next ? next.st.move : lead?.moves.find((x) => x.main) || lead?.moves.find((x) => x.mode !== 'do') || lead?.moves[0];
  const ex = m ? day.rec?.work?.[m.id]?.ex || m.ex : null;
  const gear = gearOf(s.items.filter((it) => !it.blocked).flatMap((it) => it.moves.map((x) => x.ex)));
  const sets = going && next && m.sets > 1 ? ` · set ${next.st.set + 1}/${m.sets}` : '';
  return `<section class="go-card">
    <button type="button" class="go-head" data-jump="sess-${esc(s.type)}">
      ${tileHTML(s)}
      <span class="go-title"><b>${esc(s.name)}</b><span>${esc(s.time)}–${esc(s.end)} · ${s.minutes} phút</span></span>
      <span class="ti-count"><b>${s.doneCount}</b><small>/${s.total}</small></span>
    </button>
    ${ex
      ? `<button type="button" class="go-lead" data-ex="${esc(ex)}">${thumbHTML(ex, { frame: frameOf({ ...m, ex }) })}
          <span><small>${going ? `Đang tới${sets}` : 'Bài chính hôm nay'}</small><b>${esc(EX[ex].name)}</b><i>${esc(going ? doseText(m) : lead.action === 'test' ? 'test' : doseText(m))}</i><em>${prose(EX[ex].short)}</em></span></button>`
      : ''}
    <button type="button" class="btn primary block go-btn" data-act="train" data-type="${esc(s.type)}">${I.play}<span>${going ? 'Tập tiếp' : 'Bắt đầu tập'}</span></button>
    ${gear.length && !going ? `<p class="go-gear"><b>Mang theo</b> ${esc(gear.join(' · '))}</p>` : ''}
  </section>`;
}

function rpeHTML(type, v) {
  const opts = [[6, '≤ 6'], [7, '7'], [8, '8'], [9, '9'], [10, '10']];
  return `<div class="rpe"><span class="rpe-label">Gắng sức buổi này (1–10)</span>
    <div class="seg rpe-seg" role="radiogroup" aria-label="Gắng sức buổi này">${opts
      .map(([x, l]) => `<button type="button" data-rpe="${type}:${x}" class="${v === x ? 'on' : ''}" role="radio" aria-checked="${v === x}">${l}</button>`)
      .join('')}</div></div>`;
}

/** Một buổi tập: đầu buổi, chọn bản đầy đủ / 30 phút, các bài theo thứ tự, gắng sức. train: chữ trên nút dẫn tập. */
export function sessionHTML(s, day, { ro = false, train = '' } = {}) {
  const isPl = PLANCHE.includes(s.type);
  const canQuick = isPl && ['normal', 'quick'].includes(s.variant);
  const rpe = day.rec?.rpe?.[s.type];
  const items = s.items.map((it, i) => itemHTML(it, i + 1, ro, day.rec?.work)).join('');
  const hasTest = s.items.some((i) => i.action === 'test');
  return `<section class="sess" id="sess-${esc(s.type)}">
    <div class="sess-head">
      ${tileHTML(s)}
      <div class="sess-title"><h3>${esc(s.name)}</h3><span>${esc(s.time)}–${esc(s.end)} · ${esc(s.tag)}</span></div>
      <span class="sess-prog ${s.complete ? 'ok' : ''}">${s.complete ? I.check : `<b>${s.doneCount}</b>/${s.total}`}</span>
    </div>
    ${canQuick && !ro
      ? `<div class="seg sess-seg" role="radiogroup" aria-label="Độ dài buổi">
          <button type="button" data-short="0" class="${s.variant !== 'quick' ? 'on' : ''}" role="radio" aria-checked="${s.variant !== 'quick'}">Bản đầy đủ</button>
          <button type="button" data-short="1" class="${s.variant === 'quick' ? 'on' : ''}" role="radio" aria-checked="${s.variant === 'quick'}">Bản 30 phút</button></div>`
      : ''}
    ${s.note ? `<p class="sess-note">${esc(s.note)}</p>` : ''}
    <div class="group items">${items}</div>
    ${train && !ro && !s.complete ? `<button type="button" class="btn primary block sess-btn" data-act="train" data-type="${esc(s.type)}">${I.play}<span>${started(s, day) ? 'Tập tiếp' : esc(train)}</span></button>` : ''}
    ${hasTest && !ro ? `<button type="button" class="btn primary block sess-btn" data-act="test">${I.gauge}<span>${day.rec?.test ? 'Sửa kết quả test' : 'Ghi kết quả test'}</span></button>` : ''}
    ${isPl && ['normal', 'quick', 'deload'].includes(s.variant) && !ro ? rpeHTML(s.type, rpe) : ''}
  </section>`;
}

const PAIN_OPTS = [0, 1, 2, 3, 4, 5, 6];

/** Check-in buổi sáng: đau khuỷu / cổ tay 0–10, đêm qua ngủ dưới 6 tiếng. */
export function checkinHTML(k, { open = false, label = 'Sáng nay' } = {}) {
  const r = dayRec(k);
  const p = r?.pain;
  if (p != null && !open) {
    return `<div class="checkin-done ${p > 3 ? 'bad' : p > 2 ? 'warn' : ''}">
      <span>${esc(label)}: khuỷu <b>${painText(p)}</b> · ${r.sleepShort ? 'ngủ dưới 6 tiếng' : 'ngủ đủ'}</span>
      <button type="button" class="btn small" data-act="checkin-edit">Sửa</button></div>`;
  }
  return `<div class="card checkin">
    <div class="card-head"><h3>${esc(label)}: khuỷu & cổ tay</h3><span class="muted small">0 = không đau</span></div>
    <div class="seg pain-seg" role="radiogroup" aria-label="Đau khuỷu, cổ tay">${PAIN_OPTS.map(
      (v) => `<button type="button" data-pain="${v}" class="${p === v ? 'on' : ''} ${v > 3 ? 'hi' : ''}" role="radio" aria-checked="${p === v}">${v === 6 ? '6+' : v}</button>`,
    ).join('')}</div>
    <label class="row toggle-row checkin-sleep"><span class="row-main"><span class="row-title">Đêm qua ngủ dưới 6 tiếng</span></span>
      <span class="switch"><input type="checkbox" data-sleep ${r?.sleepShort ? 'checked' : ''}><span></span></span></label>
    <p class="hint">Hand hop thứ Năm chỉ làm khi ≤ 2/10. Trên 3/10 thì giảm ngay. Sáng sau ngày test, số này quyết định qua cổng.</p>
  </div>`;
}

export function alertsHTML(alerts) {
  return alerts
    .map(
      (a) => `<div class="note alert-${esc(a.type)}">${I.warn}<span class="note-main"><b>${esc(a.title)}</b>${esc(a.text)}${
        a.action === 'deload'
          ? '<button type="button" class="btn small soft" data-act="deload-now">Chuyển tuần này sang giảm tải</button>'
          : a.action === 'quick'
            ? '<button type="button" class="btn small soft" data-short="1">Làm bản 30 phút</button>'
            : ''
      }</span></div>`,
    )
    .join('');
}

export function timelineHTML(items, now = null) {
  let mark = -1;
  if (now != null) items.forEach((x, i) => { if (x.m <= now) mark = i; });
  return `<ol class="tl">${items
    .map(
      (x, i) => `<li class="tl-${esc(x.kind)} ${i === mark ? 'now' : ''}"><span class="tl-time">${esc(x.time)}</span><span class="tl-main"><b>${esc(x.title)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</span></li>`,
    )
    .join('')}</ol>`;
}

// ---------- Thao tác (dùng chung cho Hôm nay và bảng xem một ngày) ----------

/** Xử lý một lần chạm trong phần buổi tập của ngày k. Trả về true nếu đã xử lý. */
export async function handleDayClick(e, k, { onLocal } = {}) {
  const ck = e.target.closest('[data-check]');
  if (ck && !ck.disabled) {
    await setCheck(k, ck.dataset.check, ck.getAttribute('aria-pressed') !== 'true');
    return true;
  }
  const add = e.target.closest('[data-add]');
  if (add) {
    await quickLog(add.dataset.add, { reps: Number(add.dataset.per) || null, date: k });
    return true;
  }
  const it = e.target.closest('[data-item]');
  if (it) {
    openItemSheet(k, it.dataset.item);
    return true;
  }
  const rp = e.target.closest('[data-rpe]');
  if (rp) {
    const [type, v] = rp.dataset.rpe.split(':');
    await saveDay(k, (r) => {
      const cur = { ...(r.rpe || {}) };
      if (cur[type] === Number(v)) delete cur[type];
      else cur[type] = Number(v);
      return { rpe: cur };
    });
    return true;
  }
  const q = e.target.closest('[data-short]');
  if (q) {
    await saveDay(k, { quick: q.dataset.short === '1' });
    return true;
  }
  const pn = e.target.closest('[data-pain]');
  if (pn) {
    const v = Number(pn.dataset.pain);
    await saveDay(k, { pain: dayRec(k)?.pain === v ? null : v });
    onLocal?.('checkin-closed');
    if (v > 3) toast('Đau trên 3/10: hôm nay giảm ngay, xem gợi ý bên dưới', { type: 'warn' });
    return true;
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'train') {
    openTrainer({ k, type: e.target.closest('[data-type]').dataset.type });
    return true;
  }
  if (act === 'test') {
    const it = dayView(k, programEnv()).sessions.flatMap((x) => x.items).find((x) => x.action === 'test');
    openProgramTest(k, { prefill: it ? T.testFromWork(it, dayRec(k)?.work) : null });
    return true;
  }
  if (act === 'checkin-edit') {
    onLocal?.('checkin-open');
    return true;
  }
  if (act === 'deload-now') {
    await deloadWeek(mondayOf(k));
    return true;
  }
  return false;
}

/** Tích hoặc bỏ tích một bài. Bỏ tích bài đã tập theo phần dẫn thì xoá luôn kết quả từng set (hoàn tác được). */
export async function setCheck(k, id, on) {
  const it = dayView(k, programEnv()).sessions.flatMap((x) => x.items).find((x) => x.id === id);
  if (on || !it || !hasWork(k, it)) return toggleCheck(k, id, on);
  const undo = await resetItem(k, it);
  toast('Đã bỏ dấu và xoá kết quả từng set của bài này', { action: 'Hoàn tác', onAction: () => undo().catch((e) => toast(e?.message || 'Không hoàn tác được', { type: 'error' })), duration: 6000 });
}

/** Chuyển công tắc "ngủ dưới 6 tiếng". */
export async function handleDayChange(e, k) {
  if (e.target.matches('[data-sleep]')) {
    await saveDay(k, { sleepShort: e.target.checked });
    return true;
  }
  return false;
}

export async function deloadWeek(monday) {
  const prog = state.settings.program;
  const ok = await confirmDialog({
    title: 'Chuyển tuần này sang giảm tải?',
    message: 'Các buổi tuần này nhẹ khoảng 60%, giữ độ khó. Lịch 12 tuần lùi lại 1 tuần (tuần này không tính). Bỏ được trong tab Lịch.',
    confirmText: 'Giảm tải',
  });
  if (!ok) return;
  await setProgram({ weeks: { ...prog.weeks, [monday]: 'deload' } });
  toast('Tuần này đã chuyển sang giảm tải');
}

// ---------- Bảng chi tiết một bài ----------

/** Một động tác trong bài: hình, liều, kết quả đã tập. */
function moveRow(m, work) {
  const w = work?.[m.id];
  const ex = w?.ex || m.ex;
  const got = w?.v.length && !['time', 'do'].includes(m.mode) ? T.resultText(w, { ...m, ex }) : w?.v.length ? 'xong' : '';
  return `<button type="button" class="ex-card" data-ex="${esc(ex)}" data-frame="${frameOf({ ...m, ex }) ?? ''}">${thumbHTML(ex, { frame: frameOf({ ...m, ex }) })}
    <span class="ex-card-t"><b>${esc(EX[ex].name)}</b><i>${esc(doseText(m))}${m.opt ? ' · nếu còn sức' : ''}</i><small>${prose(got ? `Đã tập: ${got}` : EX[ex].short)}</small></span></button>`;
}

export function openItemSheet(k, id) {
  let unsub = () => {};
  let fig = null;
  const s = openSheet({
    title: 'Bài tập',
    className: 'sheet-item',
    body: '<div data-bind="fig"></div><div data-bind="body"></div>',
    onClose: () => {
      unsub();
      fig?.destroy();
    },
  });
  const box = s.body.querySelector('[data-bind="body"]');
  const ro = k > todayKey();
  const find = () => {
    const sess = dayView(k, programEnv()).sessions.find((x) => x.items.some((i) => i.id === id));
    return { sess, it: sess?.items.find((i) => i.id === id) };
  };
  function render() {
    const { sess, it } = find();
    if (!it) {
      box.innerHTML = '<p class="hint center">Bài này không còn trong lịch của ngày này.</p>';
      return;
    }
    s.el.querySelector('.sheet-bar h2').textContent = sess.name;
    const work = dayRec(k)?.work || {};
    const a = it.counter ? actById(it.counter.act) : null;
    const single = it.moves.length === 1 ? it.moves[0] : null;
    if (single && !fig) fig = mountFigure(s.body.querySelector('[data-bind="fig"]'), work[single.id]?.ex || single.ex, { frame: frameOf(single) });
    const p = T.itemProgress(it, work);
    box.innerHTML = `
      <div class="item-hero ${it.done ? 'done' : ''}">
        <h3>${esc(it.title)}</h3>
        <p class="item-hero-dose ${it.dose.length > 20 ? 'long' : ''}">${esc(it.dose)}</p>
        ${it.rest ? `<p class="muted">${esc(it.rest)}</p>` : ''}
        ${it.blocked ? `<div class="note">${I.warn}<span>${esc(it.blocked.text)}</span></div>` : ''}
      </div>
      ${single ? keyBox(work[single.id]?.ex || single.ex) : ''}
      ${ro || it.blocked || it.done ? '' : `<button type="button" class="btn primary block item-train" data-act="train">${I.play}<span>${p.done ? `Tập tiếp · set ${p.done + 1}/${p.need}` : 'Tập bài này'}</span></button>`}
      ${single ? '' : `<h4 class="group-title">Gồm ${it.moves.length} động tác</h4>`}
      <div class="ex-cards">${it.moves.map((m) => moveRow(m, work)).join('')}</div>
      ${it.lines.length ? `<div class="doc"><ul>${it.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${a && a.active
        ? `<div class="card item-counter"><span>Đã ghi ${esc(dayLabel(k).toLowerCase())}</span><b>${num(it.count)}</b><small>/${num(it.counter.target)} ${esc(a.unit)}</small>
            ${ro ? '' : `<div class="row-buttons"><button type="button" class="btn" data-add="${esc(a.id)}" data-per="${it.counter.perSet}">${I.plusSm}<span>1 hiệp × ${it.counter.perSet}</span></button>
            <button type="button" class="btn" data-act="log-other">Số khác…</button></div>`}</div>`
        : ''}
      <div class="row-buttons">
        ${ro ? '' : `<button type="button" class="btn ${it.done ? '' : 'soft'}" data-check="${esc(it.id)}" aria-pressed="${it.done}">${I.check}<span>${it.done ? 'Bỏ tích' : 'Đánh dấu xong'}</span></button>`}
        ${it.tips ? `<button type="button" class="btn soft" data-act="tips" data-tip="${esc(it.tips)}">${I.bulb}<span>Mẹo kỹ thuật</span></button>` : ''}
      </div>`;
  }
  render();
  unsub = subscribe(() => render());
  s.body.addEventListener('click', async (e) => {
    const ex = e.target.closest('[data-ex]');
    if (ex) return void openExSheet(ex.dataset.ex, { frame: ex.dataset.frame ? Number(ex.dataset.frame) : null });
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'train') {
      openTrainer({ k, type: find().sess.type, itemId: id });
      s.close();
      return;
    }
    if (act === 'tips') return openTipsSheet(e.target.closest('[data-tip]').dataset.tip);
    if (act === 'log-other') {
      const { it } = find();
      return openLogSheet({ activityId: it.counter.act, date: k, reps: it.counter.perSet });
    }
    const ck = e.target.closest('[data-check]');
    if (ck) {
      await setCheck(k, id, ck.getAttribute('aria-pressed') !== 'true').catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add) await quickLog(add.dataset.add, { reps: Number(add.dataset.per) || null, date: k });
  });
  return s;
}

// ---------- Nút Tập ở thanh dưới ----------

/** Ngày tập gần nhất sau ngày k: { k, d } hoặc null. */
export function nextTraining(k, env = programEnv()) {
  for (let i = 1; i <= 14; i++) {
    const n = addDays(k, i);
    const d = dayView(n, env);
    if (d.sessions.length) return { k: n, d };
  }
  return null;
}

/** Mở thẳng phần dẫn tập của buổi hôm nay; hôm nay nghỉ hoặc đã xong thì gợi ý việc khác. */
export function startTraining() {
  const today = todayKey();
  const day = dayView(today, programEnv(today));
  const s = sessionToTrain(day);
  if (s) return openTrainer({ k: today, type: s.type });
  const nx = nextTraining(today);
  const done = day.sessions.length > 0;
  const row = (act, icon, title, sub) => `<button type="button" class="row" data-pick="${act}"><span class="row-icon sym plain">${icon}</span><span class="row-main"><span class="row-title">${esc(title)}</span><span class="row-sub">${esc(sub)}</span></span><span class="row-chev">${I.chevron}</span></button>`;
  const sh = openSheet({
    title: done ? 'Hôm nay đã xong' : 'Hôm nay nghỉ',
    className: 'sheet-list',
    body: `<p class="hint pad-top">${done ? 'Các buổi hôm nay đã đủ. Tập thêm chỉ làm chậm hồi phục.' : 'Không chống tay để gân và khớp kịp hồi. Muốn cử động nhẹ thì chọn dưới đây.'}</p>
      <div class="group">
        ${row('stretch', I.moon, 'Giãn cẳng tay 2 phút', 'mỗi mặt 30 giây, có đồng hồ')}
        ${row('moves', I.figure, 'Xem động tác', 'hình, mấu chốt, góc cần đạt')}
        ${nx ? row('next', I.calendar, `Xem trước ${nx.d.sessions[0].name}`, `${dayLabel(nx.k, today)} · ${nx.d.sessions[0].time}`) : ''}
      </div>`,
  });
  sh.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    sh.close();
    if (b.dataset.pick === 'stretch') openPractice('fstretch');
    else if (b.dataset.pick === 'moves') nav.go('moves');
    else openDaySheet(nx.k);
  });
  return sh;
}

// ---------- Bảng xem một ngày ----------

export function openDaySheet(k) {
  const today = todayKey();
  const ro = k > today;
  let checkinOpen = false;
  let unsub = () => {};
  const s = openSheet({ title: dayLabel(k, today), className: 'sheet-day', body: '<div data-bind="body"></div>', onClose: () => unsub() });
  const box = s.body.querySelector('[data-bind="body"]');
  function render() {
    const env = programEnv(today);
    const day = dayView(k, env);
    const p = day.pos;
    const where =
      p.phase === 'week0' ? 'Tuần 0 · làm quen và test đầu vào' : p.phase === 'before' ? 'Trước lịch 12 tuần' : `Tuần ${p.pweek} · khối ${Math.min(day.level, 3)}, tuần ${p.wib}/4${p.override === 'off' ? ' · tạm nghỉ' : p.deload ? ' · giảm tải' : ''}`;
    const alerts = ro ? [] : dayAlerts(k, env, day);
    box.innerHTML = `
      <p class="day-where">${esc(`${WD_SHORT[weekday(k)]} ${fullDate(k)} · ${where}`)}</p>
      ${ro ? '' : checkinHTML(k, { open: checkinOpen, label: k === today ? 'Sáng nay' : 'Sáng hôm đó' })}
      ${alertsHTML(alerts)}
      ${day.sessions.length ? day.sessions.map((x) => sessionHTML(x, day, { ro, train: k === today ? 'Bắt đầu tập' : diffDays(k, today) <= 6 ? 'Tập bù buổi này' : '' })).join('') : `<div class="card rest-note"><b>${day.kind === 'off' ? 'Tuần tạm nghỉ' : 'Nghỉ'}</b><span>Đi bộ, giãn nhẹ, không chống tay.</span></div>`}
      ${ro ? '<p class="hint center">Ngày chưa tới: chỉ xem trước. Liều có thể đổi theo kết quả test.</p>' : ''}
      <h4 class="group-title">Lịch trong ngày</h4>
      ${timelineHTML(timeline(day, env.prog))}`;
  }
  render();
  unsub = subscribe(() => render());
  s.body.addEventListener('click', (e) => {
    handleDayClick(e, k, {
      onLocal: (what) => {
        checkinOpen = what === 'checkin-open';
        render();
      },
    }).catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
  });
  s.body.addEventListener('change', (e) => {
    handleDayChange(e, k).catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
  });
  return s;
}
