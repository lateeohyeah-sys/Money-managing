// Bảng ghi một hiệp tập, ghi nhanh một hiệp, và bảng "Ghi nhanh" của nút Ghi trong Nhật ký.

import { actById, saveLog, deleteLog, activeActivities } from './store.js';
import { openSheet, toast } from './ui.js';
import { numpadHTML, CountInput, shake } from './numpad.js';
import { esc, num, todayKey, dayLabel, isValidKey } from './util.js';
import { I } from './icons.js';
import { setsText } from './plan.js';
import { isManaged } from './model.js';
import { managedInfo } from './progstate.js';
import { weekCtx, colorOf, unitOf, count } from './views/common.js';

const HINTS = {
  hop: 'Chỉ tính hop đẹp: hông vẫn nằm trên vai. Hông bắt đầu đá ra sau → dừng hiệp, nghỉ rồi làm lại.',
  hspu: 'Nghỉ 2–3 phút giữa các hiệp. Chưa làm liền được đủ số cái thì chia thành hiệp nhỏ hơn — tổng tuần vẫn tính đủ.',
  neg: 'Hạ thật chậm 3–5 giây cho tới khi đầu chạm nhẹ thảm.',
  listen: 'Đủ 4 bước mới tính 1 video: không sub → có sub → phân tích → nghe lại.',
};

/**
 * Ghi ngay một hiệp (mặc định bằng "mỗi hiệp" của bài; bài theo lịch thì theo buổi hôm nay), có nút Hoàn tác.
 * reps / date: số mỗi hiệp và ngày (mặc định hôm nay).
 */
export async function quickLog(id, { reps = null, date = null } = {}) {
  const a = actById(id);
  if (!a) return;
  const k = date || todayKey();
  const n = reps || (isManaged(a) ? managedInfo(a.id, k).today.perSet : null) || a.perSet;
  try {
    const log = await saveLog({ activityId: a.id, date: k, reps: n, sets: 1 });
    toast(`Đã ghi ${a.kind === 'reps' ? `1 hiệp × ${count(a, n)}` : count(a, n)} · ${a.name}`, {
      action: 'Hoàn tác',
      onAction: () => deleteLog(log.id).then(() => toast('Đã bỏ bản ghi vừa rồi')),
    });
  } catch (e) {
    toast(e?.message || 'Không ghi được', { type: 'error' });
  }
}

/** Bảng ghi / sửa một bản ghi. reps: số mỗi hiệp gợi ý sẵn. */
export function openLogSheet({ activityId = null, log = null, date = null, test = false, reps = null } = {}) {
  const a = actById(log?.activityId || activityId);
  if (!a) return null;
  const counted = a.kind === 'count'; // chỉ đếm số lượng, không chia hiệp
  const today = todayKey();
  const unit = unitOf(a);
  let d = log?.date || date || today;
  let isTest = log ? log.test : test && a.testable;
  let sets = log?.sets || 1;
  let info = '';
  let suggest = reps || a.perSet;
  if (isManaged(a)) {
    const m = managedInfo(a.id, d);
    if (!reps && m.today.perSet) suggest = m.today.perSet;
    info = m.today.target
      ? `${d === today ? 'Hôm nay' : dayLabel(d, today)} ${num(m.today.done)}/${count(a, m.today.target)} · tuần ${num(m.week.done)}/${num(m.week.target)}`
      : `Theo lịch tập · tuần này ${num(m.week.done)}/${count(a, m.week.target)}`;
  } else {
    const item = weekCtx(today).items.find((i) => i.a.id === a.id);
    info = item
      ? item.plan.todayPlanned && item.plan.todayGoal
        ? `Hôm nay ${num(item.plan.doneToday)}/${count(a, item.plan.todayGoal)} · tuần ${num(item.plan.done)}/${num(item.plan.target)}`
        : `Tuần này ${num(item.plan.done)}/${count(a, item.plan.target)}`
      : '';
  }

  const s = openSheet({
    title: log ? 'Sửa bản ghi' : counted ? 'Ghi số lượng' : 'Ghi hiệp tập',
    className: 'sheet-log',
    body: `
      <div class="log-head" style="--ac:${esc(colorOf(a))}">
        <span class="log-emoji">${esc(a.icon)}</span>
        <span class="log-info"><b>${esc(a.name)}</b><span>${info}</span></span>
      </div>
      <div class="log-meta">
        <label class="chip date-chip">${I.calendar}<span class="chip-text" data-bind="date"></span>
          <input type="date" class="date-input" value="${esc(d)}" max="${today}" aria-label="Ngày tập"></label>
        ${a.testable ? `<button type="button" class="chip test-chip" data-act="test">${I.gauge}<span>Kiểm tra mức</span></button>` : ''}
      </div>
      <div class="count-display" data-drag>
        <div class="count-cap" data-bind="cap"></div>
        <div class="count-value" data-bind="value"></div>
        <div class="count-unit">${esc(unit)}</div>
      </div>
      <div class="sets-row" data-bind="setsRow">
        <button type="button" class="step-btn" data-act="minus" aria-label="Bớt một hiệp">${I.minus}</button>
        <span class="sets-val"><b data-bind="sets"></b> hiệp</span>
        <button type="button" class="step-btn" data-act="plus" aria-label="Thêm một hiệp">${I.plusSm}</button>
        <span class="sets-total" data-bind="total"></span>
      </div>
      ${numpadHTML()}
      <input type="text" class="field log-note" maxlength="200" placeholder="Ghi chú (không bắt buộc)" value="${esc(log?.note || '')}" enterkeyhint="done" aria-label="Ghi chú">
      ${HINTS[a.tips] ? `<p class="hint log-hint">${esc(HINTS[a.tips])}</p>` : ''}
      <div class="sheet-actions">
        ${log ? `<button type="button" class="btn danger-soft" data-act="delete" aria-label="Xoá bản ghi">${I.trash}</button>` : ''}
        <button type="button" class="btn primary block" data-act="save">${log ? 'Lưu thay đổi' : 'Ghi lại'}</button>
      </div>`,
  });
  const $ = (sel) => s.body.querySelector(sel);
  const disp = $('.count-display');
  const input = new CountInput({
    keypad: $('.keypad'),
    initial: log ? log.reps : isTest ? null : suggest,
    max: 99999,
    onChange: (v, why) => (why === 'max' ? shake(disp) : render()),
  });

  function render() {
    const v = input.value;
    $('[data-bind="date"]').textContent = dayLabel(d, today);
    $('[data-bind="cap"]').textContent = isTest
      ? 'Số tối đa liên tục, dáng chuẩn'
      : counted ? `Số ${unit}` : unit === 'cái' ? 'Số cái mỗi hiệp' : `Mỗi hiệp (${unit})`;
    const valEl = $('[data-bind="value"]');
    valEl.textContent = v == null ? '0' : num(v);
    valEl.classList.toggle('muted', v == null);
    $('[data-bind="setsRow"]').hidden = isTest || counted;
    $('[data-bind="sets"]').textContent = String(sets);
    $('[data-bind="total"]').textContent = v ? `= ${num(v * sets)} ${unit}` : '';
    $('[data-act="minus"]').disabled = sets <= 1;
    const tc = $('.test-chip');
    if (tc) {
      tc.classList.toggle('on', isTest);
      tc.setAttribute('aria-pressed', String(isTest));
    }
  }
  render();

  $('.date-input').addEventListener('change', (e) => {
    const v = e.target.value;
    d = isValidKey(v) && v <= today ? v : today;
    e.target.value = d;
    render();
  });

  s.body.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'minus') {
      sets = Math.max(1, sets - 1);
      render();
    } else if (act === 'plus') {
      sets = Math.min(50, sets + 1);
      render();
    } else if (act === 'test') {
      isTest = !isTest;
      if (!log) input.set(isTest ? null : suggest);
      render();
    } else if (act === 'delete') {
      const removed = await deleteLog(log.id);
      s.close();
      if (removed) toast('Đã xoá bản ghi', { action: 'Hoàn tác', onAction: () => saveLog(removed) });
    } else if (act === 'save') {
      const reps = input.value;
      if (reps == null || (reps < 1 && !isTest)) return shake(disp);
      try {
        const saved = await saveLog({
          id: log?.id,
          createdAt: log?.createdAt,
          activityId: a.id,
          date: d,
          reps,
          sets: isTest ? 1 : sets,
          note: $('.log-note').value,
          test: isTest,
        });
        s.close();
        if (log) toast('Đã lưu thay đổi');
        else if (isTest) toast(`Đã lưu kiểm tra mức: ${count(a, reps)}`);
        else {
          toast(`Đã ghi ${counted ? count(a, reps) : setsText(reps * sets, reps)} · ${a.name}`, {
            action: 'Hoàn tác',
            onAction: () => deleteLog(saved.id).then(() => toast('Đã bỏ bản ghi vừa rồi')),
          });
        }
      } catch (err) {
        toast(err?.message || 'Không lưu được', { type: 'error' });
      }
    }
  });
  return s;
}

/** Tình trạng hôm nay, ngắn gọn cho một dòng. */
function shortStatus({ a, plan }) {
  switch (plan.status) {
    case 'todo':
      return `Hôm nay còn ${count(a, plan.todayLeft)}`;
    case 'today-done':
      return 'Xong phần hôm nay ✓';
    case 'done':
      return 'Đủ mục tiêu tuần ✓';
    case 'rest':
      return `Hôm nay nghỉ · tuần còn ${count(a, plan.weekLeft)}`;
    case 'missed':
      return `Tuần này thiếu ${count(a, plan.weekLeft)}`;
    default:
      return 'Không đặt mục tiêu';
  }
}

/** Nút Ghi trong Nhật ký: chọn bài để ghi tay. */
export function openQuickAdd() {
  const ctx = weekCtx();
  const row = (a, sub, per) => `<div class="row quick-row" style="--ac:${esc(colorOf(a))}">
      <button type="button" class="quick-main" data-open="${esc(a.id)}">
        <span class="row-icon tint">${esc(a.icon)}</span>
        <span class="row-main"><span class="row-title">${esc(a.name)}</span><span class="row-sub">${sub}</span></span>
      </button>
      <button type="button" class="quick-add" data-quick="${esc(a.id)}" data-per="${per}" aria-label="${a.kind === 'reps' ? `Ghi nhanh 1 hiệp ${count(a, per)}` : `Ghi nhanh ${count(a, per)}`}">+${num(per)}</button>
    </div>`;
  const managed = activeActivities()
    .filter(isManaged)
    .map((a) => {
      const m = managedInfo(a.id);
      const sub = m.today.target
        ? `${esc(m.today.label)} · hôm nay ${num(m.today.done)}/${num(m.today.target)}`
        : `Hôm nay không có trong lịch · tuần ${num(m.week.done)}/${num(m.week.target)}`;
      return row(a, sub, m.today.perSet || a.perSet);
    });
  const rows = [...managed, ...ctx.items.map((item) => row(item.a, shortStatus(item), item.a.perSet))];
  const s = openSheet({
    title: 'Ghi nhanh',
    className: 'sheet-list',
    body: rows.length
      ? `<div class="group">${rows.join('')}</div><p class="hint pad">Bấm tên bài để nhập số khác hoặc nhiều hiệp. Bấm nút đỏ để ghi ngay một hiệp.</p>`
      : `<p class="hint center">Chưa có bài nào đang theo dõi. Thêm bài trong Cài đặt.</p>`,
  });
  s.body.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quick]');
    if (q) {
      s.close();
      quickLog(q.dataset.quick, { reps: Number(q.dataset.per) || null });
      return;
    }
    const o = e.target.closest('[data-open]');
    if (o) {
      s.close();
      openLogSheet({ activityId: o.dataset.open });
    }
  });
}
