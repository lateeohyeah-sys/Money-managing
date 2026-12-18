// Giao diện buổi tập: danh sách bài theo thứ tự, tích xong, bộ đếm hop / HSPU, check-in buổi sáng,
// gắng sức sau buổi, lịch trong ngày, bảng chi tiết một bài và bảng xem một ngày bất kỳ.

import { state, dayRec, saveDay, toggleCheck, actById, setProgram, subscribe } from './store.js';
import { esc, num, todayKey, dayLabel, fullDate, WD_SHORT, weekday } from './util.js';
import { I } from './icons.js';
import { openSheet, toast, confirmDialog } from './ui.js';
import { PLANCHE, timeline, dayAlerts, mondayOf, painText } from './program.js';
import { programEnv, dayView } from './progstate.js';
import { openTipsSheet } from './docs.js';
import { quickLog, openLogSheet } from './logsheet.js';
import { openProgramTest } from './testsheet.js';

// ---------- Từng phần ----------

const tileClass = (s) => (s.variant === 'test' || s.variant === 'entry' ? 'T' : s.type);
export const tileHTML = (s, cls = '') => `<span class="s-tile t-${tileClass(s)} ${cls}" aria-hidden="true">${esc(s.short)}</span>`;

function itemHTML(it, n, ro) {
  const a = it.counter ? actById(it.counter.act) : null;
  const counter = !!(it.counter && a && a.active);
  const cls = ['item', it.done ? 'done' : '', it.blocked ? 'blocked' : '', it.optional ? 'optional' : ''].filter(Boolean).join(' ');
  const sub = it.blocked ? `<span class="item-warn">${esc(it.blocked.text)}</span>` : it.rest ? `<span class="item-sub">${esc(it.rest)}</span>` : '';
  return `<div class="${cls}">
    <button type="button" class="item-check" data-check="${esc(it.id)}" aria-pressed="${it.done}" aria-label="${it.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'}: ${esc(it.title)}" ${ro ? 'disabled' : ''}>${I.check}</button>
    <button type="button" class="item-main" data-item="${esc(it.id)}">
      <span class="item-title"><span class="item-no">${n}</span>${esc(it.title)}${it.optional ? ' <span class="item-tag">tùy chọn</span>' : ''}</span>
      <span class="item-dose">${esc(it.dose)}</span>
      ${sub}
    </button>
    ${counter && (!it.blocked || it.count) ? `<span class="item-count"><b>${num(it.count)}</b><small>/${num(it.counter.target)}</small></span>` : ''}
    ${counter && !ro && !it.blocked ? `<button type="button" class="item-add" data-add="${esc(a.id)}" data-per="${it.counter.perSet}" aria-label="Ghi nhanh 1 hiệp ${it.counter.perSet} ${esc(a.unit)} ${esc(a.name)}">+${it.counter.perSet}</button>` : ''}
  </div>`;
}

function rpeHTML(type, v) {
  const opts = [[6, '≤ 6'], [7, '7'], [8, '8'], [9, '9'], [10, '10']];
  return `<div class="rpe"><span class="rpe-label">Gắng sức buổi này (1–10)</span>
    <div class="seg rpe-seg" role="radiogroup" aria-label="Gắng sức buổi này">${opts
      .map(([x, l]) => `<button type="button" data-rpe="${type}:${x}" class="${v === x ? 'on' : ''}" role="radio" aria-checked="${v === x}">${l}</button>`)
      .join('')}</div></div>`;
}

/** Một buổi tập: đầu buổi, chọn bản đầy đủ / 30 phút, các bài theo thứ tự, gắng sức. */
export function sessionHTML(s, day, { ro = false } = {}) {
  const isPl = PLANCHE.includes(s.type);
  const canQuick = isPl && ['normal', 'quick'].includes(s.variant);
  const rpe = day.rec?.rpe?.[s.type];
  const items = s.items.map((it, i) => itemHTML(it, i + 1, ro)).join('');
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
    await toggleCheck(k, ck.dataset.check, ck.getAttribute('aria-pressed') !== 'true');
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
    const cur = { ...(dayRec(k)?.rpe || {}) };
    if (cur[type] === Number(v)) delete cur[type];
    else cur[type] = Number(v);
    await saveDay(k, { rpe: cur });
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
  if (act === 'test') {
    openProgramTest(k);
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

export function openItemSheet(k, id) {
  let unsub = () => {};
  const s = openSheet({ title: 'Bài tập', className: 'sheet-item', body: '<div data-bind="body"></div>', onClose: () => unsub() });
  const box = s.body.querySelector('[data-bind="body"]');
  const ro = k > todayKey();
  function render() {
    const day = dayView(k, programEnv());
    const sess = day.sessions.find((x) => x.items.some((i) => i.id === id));
    const it = sess?.items.find((i) => i.id === id);
    if (!it) {
      box.innerHTML = '<p class="hint center">Bài này không còn trong lịch của ngày này.</p>';
      return;
    }
    s.el.querySelector('.sheet-bar h2').textContent = sess.name;
    const a = it.counter ? actById(it.counter.act) : null;
    box.innerHTML = `
      <div class="item-hero ${it.done ? 'done' : ''}">
        <h3>${esc(it.title)}</h3>
        <p class="item-hero-dose">${esc(it.dose)}</p>
        ${it.rest ? `<p class="muted">${esc(it.rest)}</p>` : ''}
        ${it.blocked ? `<div class="note">${I.warn}<span>${esc(it.blocked.text)}</span></div>` : ''}
      </div>
      ${it.lines.length ? `<div class="doc"><ul>${it.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${a && a.active
        ? `<div class="card item-counter"><span>Đã ghi ${esc(dayLabel(k).toLowerCase())}</span><b>${num(it.count)}</b><small>/${num(it.counter.target)} ${esc(a.unit)}</small>
            ${ro ? '' : `<div class="row-buttons"><button type="button" class="btn primary" data-add="${esc(a.id)}" data-per="${it.counter.perSet}">${I.plusSm}<span>1 hiệp × ${it.counter.perSet}</span></button>
            <button type="button" class="btn" data-act="log-other">Số khác…</button></div>`}</div>`
        : ''}
      <div class="row-buttons">
        ${ro ? '' : `<button type="button" class="btn ${it.done ? '' : 'primary'}" data-check="${esc(it.id)}" aria-pressed="${it.done}">${I.check}<span>${it.done ? 'Bỏ tích' : 'Xong'}</span></button>`}
        ${it.tips ? `<button type="button" class="btn soft" data-act="tips" data-tip="${esc(it.tips)}">${I.bulb}<span>Mẹo kỹ thuật</span></button>` : ''}
      </div>`;
  }
  render();
  unsub = subscribe(() => render());
  s.body.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'tips') return openTipsSheet(e.target.closest('[data-tip]').dataset.tip);
    if (act === 'log-other') {
      const day = dayView(k, programEnv());
      const it = day.sessions.flatMap((x) => x.items).find((i) => i.id === id);
      return openLogSheet({ activityId: it.counter.act, date: k, reps: it.counter.perSet });
    }
    const ck = e.target.closest('[data-check]');
    if (ck) {
      await toggleCheck(k, id, ck.getAttribute('aria-pressed') !== 'true');
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add) await quickLog(add.dataset.add, { reps: Number(add.dataset.per) || null, date: k });
  });
  return s;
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
      ${day.sessions.length ? day.sessions.map((x) => sessionHTML(x, day, { ro })).join('') : `<div class="card rest-note"><b>${day.kind === 'off' ? 'Tuần tạm nghỉ' : 'Nghỉ'}</b><span>Đi bộ, giãn nhẹ, không chống tay.</span></div>`}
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
