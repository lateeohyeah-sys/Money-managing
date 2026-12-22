// Chi tiết một bài (cách tính mục tiêu tuần, hoặc theo lịch tập với hop / HSPU), sửa bài, thêm bài,
// kiểm tra mức tối đa của hop và HSPU.

import { state, actById, saveActivity, deleteActivity, saveLog, usage, PRESETS, VIDEO_PRESET, ACT_COLORS } from './store.js';
import { openSheet, toast, confirmDialog, pickFrom, alertDialog } from './ui.js';
import { esc, num, todayKey, weekday, WD_SHORT, fullDate, dayLabel, cleanText, addDays } from './util.js';
import { I } from './icons.js';
import { dayTotals, planWeek, setsText, logTotal, lastTest, recommend } from './plan.js';
import { isManaged } from './model.js';
import { mondayOf, dayTargets } from './program.js';
import { programEnv, weekView, dayCounts, programWeekTarget } from './progstate.js';
import { weekCtx, colorOf, count, unitOf, dayStrip, statusLine, progress, dayOrder, acStyle } from './views/common.js';
import { pickNumber } from './numpad.js';
import { openLogSheet } from './logsheet.js';
import { openTipsSheet } from './docs.js';
import { openDaySheet } from './session.js';

const calcLine = ([label, value, cls = '']) =>
  `<div class="calc-line ${cls}"><span>${label}</span><b>${value}</b></div>`;

/** Một dòng bản ghi tập. mode 'act': trong bảng của một bài (hiện ngày); 'day': trong nhóm theo ngày (hiện tên bài). */
export function logRow(l, a, today = todayKey(), mode = 'act') {
  const total = logTotal(l);
  const what = l.test
    ? `Kiểm tra mức: ${count(a, l.reps)}`
    : a.kind === 'count'
      ? count(a, total)
      : l.sets > 1 ? `${l.sets} hiệp × ${num(l.reps)} = ${count(a, total)}` : `1 hiệp × ${count(a, l.reps)}`;
  const badge = l.test ? '<span class="badge">MAX</span> ' : '';
  const title = mode === 'day' ? `${badge}${esc(a.name)}` : `${badge}${what}`;
  const sub = (mode === 'day' ? [what, esc(l.note)] : [esc(dayLabel(l.date, today)), esc(l.note)]).filter(Boolean).join(' · ');
  return `<button type="button" class="row log-row" data-log="${esc(l.id)}" style="--ac:${esc(colorOf(a))}">
    <span class="row-icon tint">${esc(a.icon)}</span>
    <span class="row-main"><span class="row-title">${title}</span><span class="row-sub">${sub}</span></span>
    ${mode === 'day' && !l.test ? `<span class="row-value">${num(total)}</span>` : ''}
  </button>`;
}

const fromTrainer = (l) => /^w-\d{4}-\d\d-\d\d-/.test(l.id);

/** Các dòng bản ghi; những set do phần dẫn tập ghi thì gộp mỗi buổi một dòng (chạm để mở ngày đó). */
export function logRows(list, today = todayKey(), mode = 'act') {
  const out = [];
  const sets = new Map();
  for (const l of list) {
    const a = actById(l.activityId);
    if (!a) continue;
    if (!fromTrainer(l)) {
      out.push({ date: l.date, at: l.createdAt || '', html: logRow(l, a, today, mode) });
      continue;
    }
    const key = `${l.date}|${a.id}`;
    if (!sets.has(key)) sets.set(key, { a, date: l.date, at: l.createdAt || '', logs: [] });
    sets.get(key).logs.push(l);
  }
  for (const { a, date, at, logs } of sets.values()) {
    const reps = logs.sort((x, y) => (x.id.length - y.id.length) || (x.id < y.id ? -1 : 1)).map((l) => l.reps);
    const total = reps.reduce((n, x) => n + x, 0);
    const what = `${reps.length} set: ${reps.join(' · ')}`;
    out.push({
      date,
      at,
      html: `<button type="button" class="row log-row" data-day="${date}" style="--ac:${esc(colorOf(a))}">
        <span class="row-icon tint">${esc(a.icon)}</span>
        <span class="row-main"><span class="row-title">${mode === 'day' ? esc(a.name) : count(a, total)}</span><span class="row-sub">${mode === 'day' ? '' : `${esc(dayLabel(date, today))} · `}${what}</span></span>
        ${mode === 'day' ? `<span class="row-value">${num(total)}</span>` : ''}</button>`,
    });
  }
  return out.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.at.localeCompare(x.at)));
}

/** Bài theo lịch tập (hop, HSPU): số theo từng buổi trong tuần. */
function openManagedSheet(a) {
  const today = todayKey();
  const env = programEnv(today);
  const week = weekView(today, env);
  const mon = mondayOf(today);
  const color = colorOf(a);
  let done = 0;
  const cells = week.map((d) => {
    const v = dayCounts(d.k)[a.id] || 0;
    done += v;
    const target = dayTargets(d)[a.id] || 0;
    const c = [v > 0 ? 'has' : '', target ? 'plan' : 'off', target && d.k < today && v === 0 ? 'miss' : '', d.k === today ? 'today' : ''].join(' ');
    return `<span class="day ${c}" title="${esc(`${dayLabel(d.k, today)}: ${v ? count(a, v) : target ? `lịch ${count(a, target)}` : 'không có trong lịch'}`)}"><i>${WD_SHORT[d.wd]}</i><b>${v > 0 ? num(v) : target ? num(target) : '·'}</b></span>`;
  });
  const target = programWeekTarget(a.id, mon, env);
  const where = [];
  for (const d of week) {
    for (const s of d.sessions) {
      const it = s.items.find((i) => i.counter?.act === a.id);
      if (it) where.push(`<div class="calc-line"><span>${esc(WD_SHORT[d.wd])} · ${esc(s.name)}${it.blocked ? `<small class="was">${esc(it.blocked.text)}</small>` : it.optional ? '<small class="was">tùy chọn</small>' : ''}</span><b>${esc(it.dose)}</b></div>`);
    }
  }
  const entries = logRows(state.logs.filter((l) => l.activityId === a.id && l.date >= mon && l.date <= addDays(mon, 6)), today).map((x) => x.html);
  const s = openSheet({
    title: a.name,
    className: 'sheet-act',
    body: `
      <div class="act-hero" style="--ac:${esc(color)}">
        <span class="act-emoji">${esc(a.icon)}</span>
        <span class="act-hero-main">
          <span class="act-hero-count"><b>${num(done)}</b> / ${count(a, target)}</span>
          <span class="muted small">Theo lịch tập tuần này${a.active ? '' : ' · đang tạm dừng'}</span>
        </span>
      </div>
      ${progress(target ? done / target : 0, color)}
      <div class="days big" style="${acStyle(a)}">${cells.join('')}</div>
      <div class="row-buttons">
        <button type="button" class="btn primary" data-act="log">${I.plusSm}<span>Ghi hiệp</span></button>
        ${a.tips ? `<button type="button" class="btn soft" data-act="tips">${I.bulb}<span>Mẹo kỹ thuật</span></button>` : ''}
      </div>
      <h4 class="group-title">Trong lịch tuần này</h4>
      ${where.length ? `<div class="group calc">${where.join('')}</div>` : '<p class="hint pad">Tuần này không có buổi nào dùng bài này.</p>'}
      <h4 class="group-title">Đã ghi tuần này</h4>
      ${entries.length ? `<div class="group">${entries.join('')}</div>` : '<p class="hint pad">Chưa có gì trong tuần này.</p>'}
      <button type="button" class="btn block" data-act="edit">${I.edit}<span>Sửa tên, biểu tượng, màu</span></button>`,
  });
  s.body.addEventListener('click', (e) => {
    const dd = e.target.closest('[data-day]');
    if (dd) {
      s.close();
      openDaySheet(dd.dataset.day);
      return;
    }
    const lg = e.target.closest('[data-log]');
    if (lg) {
      const log = state.logs.find((l) => l.id === lg.dataset.log);
      if (log) {
        s.close();
        openLogSheet({ log });
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'log') {
      s.close();
      openLogSheet({ activityId: a.id });
    } else if (act === 'tips') openTipsSheet(a.tips);
    else if (act === 'edit') {
      s.close();
      openEditActivity(a.id);
    }
  });
  return s;
}

export function openActivitySheet(id) {
  const a = actById(id);
  if (!a) return null;
  if (isManaged(a)) return openManagedSheet(a);
  const ctx = weekCtx();
  const item = ctx.items.find((i) => i.a.id === id) || (() => {
    const totals = dayTotals(a, state.logs, ctx.range);
    return { a, totals, plan: planWeek(a, totals, ctx.range, ctx.today, ctx.start) };
  })();
  const { plan } = item;
  const color = colorOf(a);
  const daysTxt = dayOrder(ctx.ws).filter((d) => a.days.includes(d)).map((d) => WD_SHORT[d]).join(' · ') || 'Chưa chọn ngày tập';
  const lines = [];
  if (plan.target) {
    lines.push(['Mục tiêu tuần', plan.firstWeek ? `${count(a, plan.target)}<small class="was">tuần đầu · đủ tuần là ${num(plan.fullTarget)}</small>` : count(a, plan.target)]);
    lines.push(['Đã làm', count(a, plan.done)]);
    lines.push(['Còn lại', count(a, plan.weekLeft)]);
    lines.push([
      'Buổi tập còn lại',
      plan.plannedLeft.length ? `${plan.plannedLeft.length} buổi<small class="was">${plan.plannedLeft.map((k) => WD_SHORT[weekday(k)]).join(', ')}${plan.todayPlanned ? ' (tính cả hôm nay)' : ''}</small>` : 'hết',
    ]);
    if (plan.todayPlanned) {
      lines.push([
        'Hôm nay nên làm',
        `${count(a, plan.todayGoal)}${a.kind === 'reps' && plan.todayGoal ? `<small class="was">${setsText(plan.todayGoal, plan.perSet)}</small>` : ''}`,
        'strong',
      ]);
    }
    lines.push(['Tối đa một buổi', `${count(a, plan.cap)}<small class="was">≈ 1,5 × buổi thường</small>`]);
  }
  const entries = state.logs
    .filter((l) => l.activityId === a.id && l.date >= ctx.range.start && l.date <= ctx.range.end)
    .map((l) => logRow(l, a, ctx.today, 'act'));

  const s = openSheet({
    title: a.name,
    className: 'sheet-act',
    body: `
      <div class="act-hero" style="--ac:${esc(color)}">
        <span class="act-emoji">${esc(a.icon)}</span>
        <span class="act-hero-main">
          <span class="act-hero-count"><b>${num(plan.done)}</b> / ${count(a, plan.target)}</span>
          <span class="muted small">${daysTxt}${a.kind === 'reps' ? ` · mỗi hiệp ${count(a, a.perSet)}` : ''}${a.active ? '' : ' · đang tạm dừng'}</span>
        </span>
      </div>
      ${progress(plan.pct, color)}
      ${dayStrip(item, ctx, 'big')}
      <p class="status-text">${statusLine(item, ctx)}</p>
      ${plan.shortfall ? `<div class="note">${I.warn}<span>Dù mỗi buổi còn lại làm tối đa vẫn thiếu ${count(a, plan.shortfall)}. Không sao — đừng dồn quá sức, tuần sau làm tiếp.</span></div>` : ''}
      <div class="row-buttons">
        <button type="button" class="btn primary" data-act="log">${I.plusSm}<span>${a.kind === 'reps' ? 'Ghi hiệp' : 'Ghi số lượng'}</span></button>
        ${a.tips ? `<button type="button" class="btn soft" data-act="tips">${I.bulb}<span>Mẹo kỹ thuật</span></button>` : ''}
      </div>
      ${lines.length ? `<h4 class="group-title">Cách tính hôm nay</h4><div class="group calc">${lines.map(calcLine).join('')}</div>
      <p class="hint pad">Phần còn thiếu của tuần chia đều cho các buổi tập còn lại, nhưng không quá 1,5 lần một buổi bình thường để tránh quá tải khi lỡ buổi.</p>` : ''}
      <h4 class="group-title">Tuần này</h4>
      ${entries.length ? `<div class="group">${entries.join('')}</div>` : '<p class="hint pad">Chưa có gì trong tuần này.</p>'}
      <button type="button" class="btn block" data-act="edit">${I.edit}<span>Sửa mục tiêu & ngày tập</span></button>`,
  });
  s.body.addEventListener('click', (e) => {
    const lg = e.target.closest('[data-log]');
    if (lg) {
      const log = state.logs.find((l) => l.id === lg.dataset.log);
      if (log) {
        s.close();
        openLogSheet({ log });
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'log') {
      s.close();
      openLogSheet({ activityId: a.id });
    } else if (act === 'tips') openTipsSheet(a.tips);
    else if (act === 'edit') {
      s.close();
      openEditActivity(a.id);
    }
  });
  return s;
}

/** Sửa bài có sẵn (id) hoặc thêm bài mới từ mẫu (preset). */
export function openEditActivity(id = null, preset = null) {
  const prev = id ? actById(id) : null;
  const src = prev || preset || PRESETS[PRESETS.length - 1];
  const d = {
    kind: prev?.kind || preset?.kind || 'reps',
    weeklyTarget: src.weeklyTarget ?? 30,
    perSet: src.perSet ?? 5,
    days: [...(src.days || [1, 3, 5])],
    color: src.color || ACT_COLORS[0],
    active: prev ? prev.active : true,
  };
  const isCount = d.kind === 'count'; // chỉ đếm số lượng: không có "mỗi hiệp"
  const managed = isManaged(prev);
  const ws = 1;
  const s = openSheet({
    title: prev ? 'Sửa bài' : 'Thêm bài',
    className: 'sheet-edit',
    body: `
      <div class="group">
        <label class="form-row"><span>Tên</span><input class="field" name="name" maxlength="40" autocomplete="off" placeholder="vd. Chống đẩy" value="${esc(src.name || '')}"></label>
        <label class="form-row"><span>Biểu tượng</span><input class="field emoji-field" name="icon" maxlength="8" autocomplete="off" value="${esc(src.icon || '💪')}"></label>
        <label class="form-row"><span>Đơn vị</span><input class="field" name="unit" maxlength="12" autocomplete="off" placeholder="${isCount ? 'video, bài, lần…' : 'cái, giây, mét…'}" value="${esc(src.unit || (isCount ? 'lần' : 'cái'))}"></label>
      </div>
      ${managed
        ? '<p class="hint pad-top">Bài này theo lịch tập: số mỗi buổi đổi theo tuần và theo kết quả test, xem ở tab Lịch.</p>'
        : `<h4 class="group-title">Mục tiêu</h4>
      <div class="group">
        <div class="form-row"><span>Mỗi tuần</span>${stepper('weeklyTarget')}</div>
        ${isCount ? '' : `<div class="form-row"><span>Mỗi hiệp</span>${stepper('perSet')}</div>`}
      </div>
      <h4 class="group-title">Ngày tập</h4>
      <div class="day-chips" role="group" aria-label="Ngày tập">
        ${dayOrder(ws).map((wd) => `<button type="button" class="day-chip" data-day="${wd}">${WD_SHORT[wd]}</button>`).join('')}
      </div>
      <p class="hint pad" data-bind="perSession"></p>`}
      <h4 class="group-title">Màu</h4>
      <div class="group pad-box"><div class="swatches">${ACT_COLORS.map((c) => `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Màu ${c}"></button>`).join('')}</div></div>
      <div class="group">
        <label class="row toggle-row"><span class="row-main"><span class="row-title">Đang theo dõi</span><span class="row-sub">Tắt để tạm ẩn khỏi tuần này</span></span>
          <span class="switch"><input type="checkbox" name="active" ${d.active ? 'checked' : ''}><span></span></span></label>
      </div>
      <div class="sheet-actions">
        ${prev ? `<button type="button" class="btn danger-soft" data-act="delete" aria-label="Xoá bài">${I.trash}</button>` : ''}
        <button type="button" class="btn primary block" data-act="save">${prev ? 'Lưu' : 'Thêm bài'}</button>
      </div>`,
  });
  const $ = (sel) => s.body.querySelector(sel);

  function stepper(key) {
    return `<span class="stepper">
      <button type="button" class="step-btn" data-step="${key}" data-dir="-1" aria-label="Giảm">${I.minus}</button>
      <button type="button" class="value-btn" data-pick="${key}"><b data-bind="${key}"></b></button>
      <button type="button" class="step-btn" data-step="${key}" data-dir="1" aria-label="Tăng">${I.plusSm}</button>
    </span>`;
  }
  const unit = () => cleanText($('[name="unit"]').value, 12) || (isCount ? 'lần' : 'cái');
  const stepOf = (key) => (key === 'perSet' || isCount || d.weeklyTarget < 10 ? 1 : d.weeklyTarget < 100 ? 5 : 10);

  function render() {
    s.body.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', b.dataset.color === d.color));
    if (managed) return;
    $('[data-bind="weeklyTarget"]').textContent = `${num(d.weeklyTarget)} ${unit()}`;
    if (!isCount) $('[data-bind="perSet"]').textContent = `${num(d.perSet)} ${unit()}`;
    s.body.querySelectorAll('[data-day]').forEach((b) => {
      const on = d.days.includes(Number(b.dataset.day));
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    s.body.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', b.dataset.color === d.color));
    const n = d.days.length;
    $('[data-bind="perSession"]').textContent = !d.weeklyTarget
      ? 'Mục tiêu 0: chỉ ghi lại, không chia theo ngày.'
      : n
        ? `≈ ${num(Math.ceil(d.weeklyTarget / n))} ${unit()} mỗi buổi · ${n} buổi/tuần${!isCount && d.perSet ? ` · khoảng ${Math.max(1, Math.round(d.weeklyTarget / n / d.perSet))} hiệp mỗi buổi` : ''}`
        : 'Chọn ít nhất 1 ngày tập.';
  }
  render();
  $('[name="unit"]')?.addEventListener('input', render);

  s.body.addEventListener('click', async (e) => {
    const st = e.target.closest('[data-step]');
    if (st) {
      const key = st.dataset.step;
      const lo = key === 'perSet' ? 1 : 0;
      const step = stepOf(key);
      const v = d[key] + Number(st.dataset.dir) * step;
      d[key] = Math.max(lo, Math.min(key === 'perSet' ? 10000 : 100000, step > 1 ? Math.round(v / step) * step : v));
      render();
      return;
    }
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const key = pk.dataset.pick;
      const v = await pickNumber({
        title: key === 'perSet' ? 'Mỗi hiệp' : 'Mục tiêu mỗi tuần',
        value: d[key],
        min: key === 'perSet' ? 1 : 0,
        max: key === 'perSet' ? 10000 : 100000,
        unit: unit(),
      });
      if (v != null) {
        d[key] = v;
        render();
      }
      return;
    }
    const day = e.target.closest('[data-day]');
    if (day) {
      const wd = Number(day.dataset.day);
      d.days = d.days.includes(wd) ? d.days.filter((x) => x !== wd) : [...d.days, wd].sort((x, y) => x - y);
      render();
      return;
    }
    const col = e.target.closest('[data-color]');
    if (col) {
      d.color = col.dataset.color;
      render();
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'delete') {
      const u = usage(prev.id);
      const ok = await confirmDialog({
        title: `Xoá "${prev.name}"?`,
        message: u.logs ? `Sẽ xoá luôn ${u.logs} bản ghi của bài này. Không thể hoàn tác.\n\nNếu chỉ muốn tạm ẩn, hãy tắt "Đang theo dõi".` : 'Bài này chưa có bản ghi nào.',
        confirmText: 'Xoá',
        destructive: true,
      });
      if (!ok) return;
      await deleteActivity(prev.id);
      s.close();
      toast('Đã xoá bài');
    } else if (act === 'save') {
      const name = cleanText($('[name="name"]').value, 40);
      if (!name) {
        toast('Nhập tên bài trước đã', { type: 'warn' });
        $('[name="name"]').focus();
        return;
      }
      if (!managed && d.weeklyTarget > 0 && !d.days.length) {
        toast('Chọn ít nhất 1 ngày tập', { type: 'warn' });
        return;
      }
      try {
        await saveActivity({
          ...(prev || {}),
          id: prev?.id || (preset?.id && !actById(preset.id) ? preset.id : undefined),
          kind: d.kind,
          name,
          icon: $('[name="icon"]').value,
          unit: unit(),
          weeklyTarget: d.weeklyTarget,
          perSet: isCount ? 1 : d.perSet,
          days: d.days,
          color: d.color,
          active: $('[name="active"]').checked,
          tips: prev?.tips ?? preset?.tips ?? null,
        });
        s.close();
        toast(prev ? 'Đã lưu' : 'Đã thêm bài');
      } catch (err) {
        toast(err?.message || 'Không lưu được', { type: 'error' });
      }
    }
  });
  return s;
}

export async function openAddActivity() {
  const items = PRESETS.map((p) => ({
    value: p.key,
    label: p.name || 'Bài khác…',
    icon: p.icon,
    sub: p.name ? `${num(p.weeklyTarget)} ${p.unit}/tuần · mỗi hiệp ${num(p.perSet)} ${p.unit}` : 'Tự đặt tên và đơn vị',
  }));
  if (!state.activities.some((a) => a.tips === 'listen')) {
    items.unshift({ value: 'video', label: VIDEO_PRESET.name, icon: VIDEO_PRESET.icon, sub: `Đếm số video · ${num(VIDEO_PRESET.weeklyTarget)} video/tuần` });
  }
  const key = await pickFrom({ title: 'Thêm bài', items });
  if (!key) return;
  openEditActivity(null, key === 'video' ? VIDEO_PRESET : PRESETS.find((p) => p.key === key));
}

// ---------- Kiểm tra mức tối đa ----------

const TEST_INFO = {
  hspu: 'Số HSPU liên tục: đầu chạm nhẹ thảm, đẩy tới khi tay thẳng.',
  hop: 'Số hop đẹp liên tục: cả 2 tay rời sàn, hông vẫn nằm trên vai.',
};

export function openTestSheet() {
  const today = todayKey();
  const tests = ['hspu', 'hop'].map((id) => actById(id)).filter((a) => a && a.kind === 'reps');
  if (!tests.length) return alertDialog('Không có bài để kiểm tra', 'Phần này dành cho bài "HSPU" và "Handstand hop" có sẵn của app.');
  const vals = Object.fromEntries(tests.map((a) => [a.id, null]));
  // Bài theo lịch tập không đổi mục tiêu tuần: chỉ lưu kết quả (HSPU max dùng cho liều buổi B).
  const suggest = tests.some((a) => !isManaged(a));
  const s = openSheet({
    title: 'Kiểm tra hop & HSPU',
    className: 'sheet-test',
    body: `
      <p class="hint pad-top">Vào hôm khoẻ, sau khởi động kỹ cổ tay và vai: làm <b>1 hiệp tối đa</b> với dáng chuẩn. Chỉ đếm cái đẹp. HSPU max dùng để tính liều HSPU ở buổi B.</p>
      ${tests
        .map((a) => {
          const last = lastTest(state.logs, a.id);
          return `<div class="card test-card" style="--ac:${esc(colorOf(a))}">
            <div class="test-top"><span class="act-emoji">${esc(a.icon)}</span>
              <span class="test-main"><b>${esc(a.name)}</b><span class="muted small">${TEST_INFO[a.id]}</span></span></div>
            <div class="stepper big">
              <button type="button" class="step-btn" data-step="${a.id}" data-dir="-1" aria-label="Giảm">${I.minus}</button>
              <button type="button" class="value-btn" data-pick="${a.id}"><b data-bind="${a.id}"></b></button>
              <button type="button" class="step-btn" data-step="${a.id}" data-dir="1" aria-label="Tăng">${I.plusSm}</button>
            </div>
            <p class="muted small center">${last ? `Lần trước: ${count(a, last.reps)} (${fullDate(last.date)})` : 'Chưa kiểm tra lần nào'}</p>
          </div>`;
        })
        .join('')}
      ${suggest
        ? `<h4 class="group-title">Gợi ý theo nghiên cứu (không bắt buộc)</h4>
      <div class="group calc" data-bind="reco"></div>
      <p class="hint pad">HSPU: mỗi hiệp ≈ một nửa số tối đa, nhiều hiệp, không tới kiệt sức. Hop: mỗi hiệp ít hơn số hop đẹp tối đa 1 cái. Mục tiêu bạn tự đặt chỉ đổi khi bấm "Dùng gợi ý".</p>`
        : ''}
      <div class="sheet-actions">
        ${suggest ? '<button type="button" class="btn" data-act="apply">Dùng gợi ý</button>' : ''}
        <button type="button" class="btn primary" data-act="saveOnly">Lưu kết quả</button>
      </div>`,
  });
  const $ = (sel) => s.body.querySelector(sel);
  const reco = () => recommend({ hspuMax: vals.hspu ?? null, hopMax: vals.hop ?? null });

  function render() {
    for (const a of tests) {
      const v = vals[a.id];
      const el = $(`[data-bind="${a.id}"]`);
      el.textContent = v == null ? '—' : count(a, v);
      el.classList.toggle('muted', v == null);
    }
    const r = reco();
    const recoEl = $('[data-bind="reco"]');
    const rows = Object.entries(r)
      .map(([id, x]) => {
        const a = actById(id);
        if (!a || isManaged(a)) return '';
        const same = a.weeklyTarget === x.weeklyTarget && a.perSet === x.perSet;
        return calcLine([
          `${esc(a.icon)} ${esc(a.name)}`,
          `${num(x.weeklyTarget)}/tuần · ${num(x.perSet)}/hiệp<small class="was">${same ? 'giữ nguyên' : `đang ${num(a.weeklyTarget)}/tuần · ${num(a.perSet)}/hiệp`}</small>`,
        ]);
      })
      .join('');
    if (recoEl) recoEl.innerHTML = rows || '<div class="calc-line"><span class="muted">Nhập kết quả để xem gợi ý.</span></div>';
    s.body.querySelectorAll('[data-act="saveOnly"], [data-act="apply"]').forEach((b) => (b.disabled = Object.values(vals).every((v) => v == null)));
  }
  render();

  s.body.addEventListener('click', async (e) => {
    const st = e.target.closest('[data-step]');
    if (st) {
      const id = st.dataset.step;
      const dir = Number(st.dataset.dir);
      vals[id] = Math.max(0, Math.min(999, (vals[id] ?? (dir > 0 ? 0 : 1)) + dir));
      render();
      return;
    }
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const id = pk.dataset.pick;
      const a = actById(id);
      const v = await pickNumber({ title: a.name, value: vals[id], max: 999, unit: unitOf(a), hint: TEST_INFO[id] });
      if (v != null) {
        vals[id] = v;
        render();
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act !== 'saveOnly' && act !== 'apply') return;
    try {
      for (const a of tests) {
        if (vals[a.id] == null) continue;
        await saveLog({ activityId: a.id, date: today, reps: vals[a.id], sets: 1, test: true });
      }
      if (act === 'apply') {
        for (const [id, x] of Object.entries(reco())) {
          const a = actById(id);
          if (a && !isManaged(a)) await saveActivity({ ...a, ...x });
        }
      }
      s.close();
      toast(act === 'apply' ? 'Đã lưu kết quả và dùng mục tiêu gợi ý' : 'Đã lưu kết quả kiểm tra');
    } catch (err) {
      toast(err?.message || 'Không lưu được', { type: 'error' });
    }
  });
  return s;
}
