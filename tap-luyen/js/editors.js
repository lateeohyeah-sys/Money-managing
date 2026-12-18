// Sửa lịch tập trong Cài đặt: ngày bắt đầu tuần 1, giờ các buổi, giờ trong ngày, bản "mức hiện tại".

import { state, setProgram } from './store.js';
import { openSheet, toast, pickFrom, confirmDialog } from './ui.js';
import { esc, num, todayKey, fullDate, isValidKey, WD_SHORT, WD_FULL } from './util.js';
import { I } from './icons.js';
import { SESSIONS, SESSION_KEYS, DEFAULT_SCHEDULE, DEFAULT_TIMES, NOW_VARIANTS, checkSchedule, mondayOf, isTime, defaultStart } from './program.js';
import { pickNumber } from './numpad.js';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Ngày bắt đầu tuần 1 (luôn là Thứ hai). */
export function openStartDate() {
  const prog = state.settings.program;
  const s = openSheet({
    title: 'Ngày bắt đầu tuần 1',
    className: 'sheet-edit',
    body: `
      <p class="hint pad-top">Tuần 1 luôn bắt đầu từ Thứ hai. Tuần trước đó là tuần 0: làm quen bài và test đầu vào. Đổi ngày sẽ dời cả lộ trình; dấu tích và kết quả test đã ghi vẫn giữ nguyên theo ngày.</p>
      <div class="group">
        <label class="form-row"><span>Bắt đầu</span><input type="date" class="field" name="start" value="${esc(prog.start)}"></label>
      </div>
      <p class="hint pad" data-bind="info"></p>
      <div class="sheet-actions">
        <button type="button" class="btn" data-act="next">Thứ hai tuần sau</button>
        <button type="button" class="btn primary block" data-act="save">Lưu</button>
      </div>`,
  });
  const input = s.body.querySelector('[name="start"]');
  const info = s.body.querySelector('[data-bind="info"]');
  const update = () => {
    const v = input.value;
    info.textContent = isValidKey(v) ? `Tuần 1: ${WD_FULL[1]} ${fullDate(mondayOf(v))}` : 'Chọn một ngày.';
  };
  update();
  input.addEventListener('change', update);
  s.body.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'next') {
      input.value = defaultStart(todayKey());
      update();
    } else if (act === 'save') {
      if (!isValidKey(input.value)) return toast('Chọn một ngày', { type: 'warn' });
      const start = mondayOf(input.value);
      if (start !== prog.start && state.days.some((d) => d.test?.kind === 'gate')) {
        const ok = await confirmDialog({
          title: 'Dời lộ trình?',
          message: 'Bạn đã có kết quả test cổng. Dời ngày bắt đầu có thể làm các lần test đó không còn rơi vào tuần 4 của khối, và cổng sẽ phải test lại.',
          confirmText: 'Vẫn dời',
          destructive: true,
        });
        if (!ok) return;
      }
      await setProgram({ start });
      s.close();
      toast(`Tuần 1 bắt đầu ${fullDate(start)}`);
    }
  });
}

/** Ngày và giờ của 5 buổi, cảnh báo khi 2 buổi planche cách nhau dưới 48 giờ. */
export function openScheduleEditor() {
  const sched = JSON.parse(JSON.stringify(state.settings.program.schedule));
  const s = openSheet({ title: 'Giờ các buổi', className: 'sheet-edit', body: '<div data-bind="body"></div>' });
  const box = s.body.querySelector('[data-bind="body"]');
  function render() {
    const warn = checkSchedule(sched);
    box.innerHTML = `
      <p class="hint pad-top">Đổi ngày tập thoải mái, miễn 3 buổi planche cách nhau ít nhất 48 giờ. Ngày thường bạn tới chỗ tập sớm nhất 18:40.</p>
      ${SESSION_KEYS.map(
        (t) => `<h4 class="group-title">${esc(SESSIONS[t].name)} · ${esc(SESSIONS[t].tag)}</h4>
        <div class="day-chips">${DAY_ORDER.map((d) => `<button type="button" class="day-chip ${sched[t].day === d ? 'on' : ''}" data-day="${t}:${d}" aria-pressed="${sched[t].day === d}">${WD_SHORT[d]}</button>`).join('')}</div>
        <div class="group"><label class="form-row"><span>Giờ bắt đầu</span><input type="time" class="field" data-time="${t}" value="${esc(sched[t].time)}"></label></div>`,
      ).join('')}
      ${warn.length ? `<div class="note">${I.warn}<span>${warn.map(esc).join('<br>')}</span></div>` : '<p class="ok-text pad">Khoảng cách giữa các buổi ổn ✓</p>'}
      <div class="sheet-actions">
        <button type="button" class="btn" data-act="reset">Mặc định</button>
        <button type="button" class="btn primary block" data-act="save">Lưu</button>
      </div>`;
  }
  render();
  s.body.addEventListener('change', (e) => {
    const t = e.target.dataset.time;
    if (t && isTime(e.target.value)) {
      sched[t].time = e.target.value;
      render();
    }
  });
  s.body.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-day]');
    if (d) {
      const [t, day] = d.dataset.day.split(':');
      sched[t].day = Number(day);
      render();
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'reset') {
      Object.assign(sched, JSON.parse(JSON.stringify(DEFAULT_SCHEDULE)));
      render();
    } else if (act === 'save') {
      const warn = checkSchedule(sched);
      if (warn.length) {
        const ok = await confirmDialog({ title: 'Lưu lịch này?', message: `${warn.join('\n')}\n\nGân cần thời gian hồi giữa các buổi planche.`, confirmText: 'Vẫn lưu' });
        if (!ok) return;
      }
      await setProgram({ schedule: sched });
      s.close();
      toast('Đã lưu giờ các buổi');
    }
  });
}

const TIME_ROWS = [
  ['wake', 'Thức dậy (ngày thường)'],
  ['leave', 'Rời nhà đi làm'],
  ['commute', 'Đi tàu (phút)'],
  ['workStart', 'Vào làm'],
  ['workEnd', 'Tan làm'],
  ['home', 'Từ chỗ tập về nhà (phút)'],
  ['bed', 'Đi ngủ'],
  ['weekendWake', 'Thức dậy (cuối tuần)'],
];

/** Giờ trong ngày: dùng cho phần "Lịch hôm nay". */
export function openTimesEditor() {
  const times = { ...DEFAULT_TIMES, ...state.settings.program.times };
  const s = openSheet({ title: 'Giờ trong ngày', className: 'sheet-edit', body: '<div data-bind="body"></div>' });
  const box = s.body.querySelector('[data-bind="body"]');
  function render() {
    box.innerHTML = `
      <p class="hint pad-top">Dùng để xếp lịch trong ngày: tàu, ăn, tiếng Nhật, tắm, ngủ. Giờ làm việc mặc định là đoán, sửa cho đúng.</p>
      <div class="group">${TIME_ROWS.map(([k, label]) =>
        typeof DEFAULT_TIMES[k] === 'number'
          ? `<div class="form-row"><span>${esc(label)}</span><button type="button" class="value-btn" data-num="${k}"><b>${num(times[k])} phút</b></button></div>`
          : `<label class="form-row"><span>${esc(label)}</span><input type="time" class="field" data-t="${k}" value="${esc(times[k])}"></label>`,
      ).join('')}</div>
      <div class="sheet-actions">
        <button type="button" class="btn" data-act="reset">Mặc định</button>
        <button type="button" class="btn primary block" data-act="save">Lưu</button>
      </div>`;
  }
  render();
  s.body.addEventListener('change', (e) => {
    const k = e.target.dataset.t;
    if (k && isTime(e.target.value)) times[k] = e.target.value;
  });
  s.body.addEventListener('click', async (e) => {
    const n = e.target.closest('[data-num]');
    if (n) {
      const k = n.dataset.num;
      const v = await pickNumber({ title: TIME_ROWS.find((r) => r[0] === k)[1], value: times[k], max: 240, unit: 'phút' });
      if (v != null) {
        times[k] = v;
        render();
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'reset') {
      Object.assign(times, DEFAULT_TIMES);
      render();
    } else if (act === 'save') {
      await setProgram({ times });
      s.close();
      toast('Đã lưu giờ trong ngày');
    }
  });
}

/** Bản "mức hiện tại" của khối 1. */
export async function pickNowVariant() {
  const prog = state.settings.program;
  const v = await pickFrom({
    title: 'Mức hiện tại (khối 1)',
    selected: prog.nowVariant,
    items: Object.entries(NOW_VARIANTS).map(([value, label]) => ({ value, label })),
    footer: '<p class="hint pad">Chọn bản bạn giữ đúng dáng được 15–20 s, giống dáng tuck nhất. Chưa giữ được các bản tuck thì dùng planche lean chân sàn.</p>',
  });
  if (v && v !== prog.nowVariant) {
    await setProgram({ nowVariant: v });
    toast(`Mức hiện tại: ${NOW_VARIANTS[v]}`);
  }
}
