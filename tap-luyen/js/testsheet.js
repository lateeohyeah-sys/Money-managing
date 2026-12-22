// Bảng ghi kết quả test của lịch tập: test đầu vào (tuần 0), test cổng (tuần 4, 8, 12), kiểm tra giữa khối.

import { dayRec, saveDay, setProgram, state } from './store.js';
import { openSheet, toast, confirmDialog } from './ui.js';
import { esc, num, todayKey, dayLabel, isValidKey, addDays, fullDate } from './util.js';
import { I } from './icons.js';
import { pickNumber } from './numpad.js';
import { position, evalGate, GATES, LEVELS, NOW_VARIANTS } from './program.js';
import { programEnv } from './progstate.js';

const NUM_FIELDS = {
  tuckPara: { label: 'Tuck trên para', unit: 's', hint: 'Max giây, từ lúc gối rời tay tới khi hông tụt hoặc khuỷu cong.' },
  tuckFloor: { label: 'Tuck sàn', unit: 's', hint: 'Max giây, cùng cách tính.' },
  advTuck: { label: 'Advanced tuck lưng phẳng', unit: 's', hint: 'Max giây, lưng phẳng.' },
  nowMax: { label: 'Mức hiện tại', unit: 's', hint: 'Max giây ở bản bạn chọn, đúng dáng.' },
  hspu: { label: 'HSPU', unit: 'cái', hint: 'Max lần liên tục, ghi độ sâu vào ghi chú.' },
  pppu: { label: 'Pseudo planche push-up', unit: 'cái', hint: 'Max lần ở độ lean cố định (đánh dấu vị trí tay).' },
};
const BOOL_FIELDS = {
  lean20: { label: 'Planche lean chân sàn 5 × 20 s', hint: 'Trong buổi B tuần 3 hoặc hôm nay.' },
  para3x10: { label: 'Tuck para 3 × 10 s', hint: 'Trong tuần 3 hoặc hôm nay, đúng dáng.' },
};

/** Loại test theo ngày: tuần 0 (hoặc trước) là test đầu vào; tuần 4 của khối là test cổng; còn lại là kiểm tra. */
export function testKind(k, prog) {
  const p = position(k, prog);
  if (p.phase !== 'program') return 'entry';
  return p.testWeek ? 'gate' : 'check';
}

function fieldsFor(kind, level) {
  if (kind === 'entry') return { nums: ['tuckPara', 'nowMax', 'pppu', 'hspu'], bools: [] };
  const lv = Math.min(level, 3);
  if (lv === 1) return { nums: ['tuckPara', 'nowMax', 'hspu', 'pppu'], bools: kind === 'gate' ? ['lean20'] : [] };
  if (lv === 2) return { nums: ['tuckFloor', 'tuckPara', 'hspu', 'pppu'], bools: kind === 'gate' ? ['para3x10'] : [] };
  return { nums: ['tuckPara', 'tuckFloor', 'advTuck', 'hspu', 'pppu'], bools: [] };
}

const titleOf = (kind, level) => (kind === 'entry' ? 'Test đầu vào' : kind === 'gate' ? (level > 3 ? 'Test định kỳ' : `Test cổng ${level}`) : 'Kiểm tra giữa khối');

/** prefill: kết quả đo trong lúc dẫn tập, điền sẵn (số lớn hơn số đã ghi thì lấy). */
export function openProgramTest(k = todayKey(), { prefill = null } = {}) {
  const prog = state.settings.program;
  let date = isValidKey(k) && k <= todayKey() ? k : todayKey();
  const prev = dayRec(date)?.test || null;
  const vals = { ...(prev || {}) };
  for (const [key, v] of Object.entries(prefill || {})) vals[key] = typeof v === 'number' ? Math.max(v, vals[key] ?? 0) : v || vals[key] === true;
  let variant = prev?.nowVariant || prog.nowVariant || 'touch';

  const s = openSheet({ title: 'Ghi kết quả test', className: 'sheet-test', body: '<div data-bind="body"></div>' });
  const box = s.body.querySelector('[data-bind="body"]');

  function ctx() {
    const env = programEnv();
    const kind = testKind(date, prog);
    const p = position(date, prog);
    const level = p.phase === 'program' ? env.levelFor(p.cycle).level : 1;
    return { kind, level, f: fieldsFor(kind, level) };
  }

  function render() {
    const { kind, level, f } = ctx();
    const lv = Math.min(level, 3);
    const gate = kind === 'gate' && level <= 3 ? evalGate(lv, vals) : null;
    box.innerHTML = `
      <div class="log-meta">
        <label class="chip date-chip">${I.calendar}<span class="chip-text">${esc(dayLabel(date))}</span>
          <input type="date" class="date-input" value="${esc(date)}" max="${todayKey()}" aria-label="Ngày test"></label>
        <span class="chip test-kind">${esc(titleOf(kind, level))}${kind !== 'entry' ? ` · ${esc(LEVELS[lv].name)}` : ''}</span>
      </div>
      <p class="hint pad-top">Test sau 15–20 phút khởi động. Mỗi bài thử tối đa 2 lần, nghỉ 3–5 phút, lấy lần tốt nhất. Hông thấp hơn vai hoặc khuỷu cong thì không tính.</p>
      ${kind === 'entry' || lv === 1
        ? `<h4 class="group-title">Bản "mức hiện tại" (khối 1)</h4>
           <div class="chip-row wrap" role="radiogroup" aria-label="Bản mức hiện tại">${Object.entries(NOW_VARIANTS)
             .map(([v, l]) => `<button type="button" class="chip ${variant === v ? 'on' : ''}" data-variant="${v}" role="radio" aria-checked="${variant === v}">${esc(l)}</button>`)
             .join('')}</div>`
        : ''}
      <div class="group">
        ${f.nums
          .map((key) => {
            const d = NUM_FIELDS[key];
            const v = vals[key];
            return `<div class="form-row test-row"><span><b>${esc(d.label)}</b><small>${esc(d.hint)}</small></span>
              <span class="stepper">
                <button type="button" class="step-btn" data-step="${key}" data-dir="-1" aria-label="Giảm">${I.minus}</button>
                <button type="button" class="value-btn" data-pick="${key}"><b class="${v == null ? 'muted' : ''}">${v == null ? '—' : `${num(v)} ${d.unit}`}</b></button>
                <button type="button" class="step-btn" data-step="${key}" data-dir="1" aria-label="Tăng">${I.plusSm}</button>
              </span></div>`;
          })
          .join('')}
        ${f.bools
          .map((key) => `<label class="row toggle-row"><span class="row-main"><span class="row-title">${esc(BOOL_FIELDS[key].label)}</span><span class="row-sub">${esc(BOOL_FIELDS[key].hint)}</span></span>
            <span class="switch"><input type="checkbox" data-bool="${key}" ${vals[key] === true ? 'checked' : ''}><span></span></span></label>`)
          .join('')}
      </div>
      ${gate
        ? `<h4 class="group-title">Cổng ${lv}: ${esc(GATES[lv].pass)}</h4>
           <div class="group calc">${gate.rows
             .map((r) => `<div class="calc-line ${r.ok ? 'strong' : ''}"><span>${esc(r.label)}${r.need ? `<small class="was">cần ${esc(r.need)}</small>` : ''}</span><b>${r.ok ? 'Đạt ✓' : 'Chưa'}</b></div>`)
             .join('')}
             <div class="calc-line"><span>Khuỷu sáng hôm sau ≤ 2/10<small class="was">ghi ở Hôm nay, sáng ${esc(fullDate(addDays(date, 1)))}</small></span><b>chờ</b></div>
           </div>
           <p class="hint pad">Qua cổng khi đạt cả số giây và khuỷu sáng hôm sau ≤ 2/10; chưa đạt thì lặp lại khối, không sao cả.</p>`
        : ''}
      <input type="text" class="field log-note" maxlength="200" placeholder="Ghi chú: độ sâu HSPU, vị trí lean, hollow, L-sit, row…" value="${esc(vals.note || '')}" aria-label="Ghi chú">
      <div class="sheet-actions">
        ${prev ? `<button type="button" class="btn danger-soft" data-act="delete" aria-label="Xoá kết quả test">${I.trash}</button>` : ''}
        <button type="button" class="btn primary block" data-act="save">Lưu kết quả</button>
      </div>`;
  }
  render();

  s.body.addEventListener('change', (e) => {
    if (e.target.matches('.date-input')) {
      const v = e.target.value;
      date = isValidKey(v) && v <= todayKey() ? v : todayKey();
      render();
    } else if (e.target.matches('[data-bool]')) {
      vals[e.target.dataset.bool] = e.target.checked;
      render();
    }
  });
  s.body.addEventListener('input', (e) => {
    if (e.target.matches('.log-note')) vals.note = e.target.value;
  });
  s.body.addEventListener('click', async (e) => {
    const vb = e.target.closest('[data-variant]');
    if (vb) {
      variant = vb.dataset.variant;
      render();
      return;
    }
    const st = e.target.closest('[data-step]');
    if (st) {
      const key = st.dataset.step;
      const dir = Number(st.dataset.dir);
      vals[key] = Math.max(0, Math.min(600, (vals[key] ?? (dir > 0 ? 0 : 1)) + dir));
      render();
      return;
    }
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const key = pk.dataset.pick;
      const d = NUM_FIELDS[key];
      const v = await pickNumber({ title: d.label, value: vals[key] ?? null, max: 600, unit: d.unit === 's' ? 'giây' : d.unit, hint: d.hint });
      if (v != null) {
        vals[key] = v;
        render();
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'delete') {
      const ok = await confirmDialog({ title: 'Xoá kết quả test?', message: `Kết quả test ngày ${fullDate(date)} sẽ bị xoá.`, confirmText: 'Xoá', destructive: true });
      if (!ok) return;
      await saveDay(date, { test: null });
      s.close();
      toast('Đã xoá kết quả test');
    } else if (act === 'save') {
      const { kind, level, f } = ctx();
      const test = { kind, level: Math.min(level, 3), note: vals.note || '' };
      for (const key of f.nums) if (Number.isInteger(vals[key])) test[key] = vals[key];
      for (const key of f.bools) if (typeof vals[key] === 'boolean') test[key] = vals[key];
      if (kind === 'entry' || Math.min(level, 3) === 1) test.nowVariant = variant;
      if (![...f.nums, ...f.bools].some((key) => test[key] != null)) {
        toast('Nhập ít nhất một kết quả', { type: 'warn' });
        return;
      }
      try {
        await saveDay(date, { test });
        if (test.nowVariant && test.nowVariant !== prog.nowVariant) await setProgram({ nowVariant: test.nowVariant });
        s.close();
        toast(kind === 'gate' ? 'Đã lưu. Sáng mai nhớ ghi đau khuỷu để chốt cổng' : 'Đã lưu kết quả test');
      } catch (err) {
        toast(err?.message || 'Không lưu được', { type: 'error' });
      }
    }
  });
  return s;
}
