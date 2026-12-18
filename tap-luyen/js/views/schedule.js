// Màn hình "Lịch": tuần tập (xem trước / xem lại từng tuần), lộ trình 12 tuần với 3 cổng test,
// kết quả test, quy tắc và mẹo.

import { state, setProgram } from '../store.js';
import { esc, todayKey, addDays, shortDate, fullDate, weekday, WD_SHORT } from '../util.js';
import { I } from '../icons.js';
import { confirmDialog, toast } from '../ui.js';
import { position, programWeekMonday, gateAt, LEVELS, GATES, NOW_VARIANTS, FINAL_GOAL, mondayOf } from '../program.js';
import { programEnv, weekView } from '../progstate.js';
import { tileHTML, openDaySheet } from '../session.js';
import { openProgramTest } from '../testsheet.js';
import { openTipsSheet, openSourcesSheet } from '../docs.js';
import { openTestSheet } from '../activity.js';
import { topHTML, ring, startKey } from './common.js';
import { TIPS } from '../tips.js';

let offset = 0; // số tuần so với tuần hiện tại

const range = (mon) => `${shortDate(mon)} – ${shortDate(addDays(mon, 6))}`;

function weekLabel(pos, level) {
  if (pos.phase === 'before') return 'Trước lộ trình';
  if (pos.phase === 'week0') return 'Tuần 0 · làm quen, test đầu vào';
  const block = level > 3 ? 'Sau 12 tuần' : LEVELS[level].name;
  if (pos.override === 'off') return `Tạm nghỉ · tuần ${pos.pweek} lùi sang tuần sau`;
  if (pos.override === 'deload') return `${block} · giảm tải khẩn`;
  return `Tuần ${pos.pweek} · ${block}, tuần ${pos.wib}/4${pos.testWeek ? ' · giảm tải + test' : ''}`;
}

function dayRow(d, today, since) {
  const past = d.k < today;
  const isToday = d.k === today;
  const body = d.sessions.length
    ? d.sessions
        .map((s) => `<span class="wl-sess">${tileHTML(s, 'small')}<span><b>${esc(s.name)}</b><small>${esc(s.time)}–${esc(s.end)}</small></span></span>`)
        .join('')
    : `<span class="wl-rest">${d.kind === 'off' ? 'Tạm nghỉ' : 'Nghỉ · không chống tay'}</span>`;
  let status = '';
  if (d.sessions.length && (past || isToday)) {
    status = !d.total ? '' : d.doneCount === d.total ? `<span class="wl-ok">${I.check}</span>` : `<span class="wl-prog ${past && d.k >= since && d.doneCount < d.total ? 'miss' : ''}">${d.doneCount}/${d.total}</span>`;
  }
  return `<button type="button" class="row wl-row ${isToday ? 'today' : ''} ${past ? 'past' : ''}" data-day="${d.k}">
    <span class="wl-date"><b>${WD_SHORT[d.wd]}</b><small>${shortDate(d.k)}</small></span>
    <span class="wl-body">${body}</span>
    ${status}
    <span class="row-chev">${I.chevron}</span>
  </button>`;
}

function weekActions(pos, mon, today) {
  if (pos.phase !== 'program' || addDays(mon, 6) < today) return '';
  const o = pos.override;
  if (o) {
    return `<div class="row-buttons"><button type="button" class="btn soft block" data-week="clear" data-mon="${mon}">${o === 'off' ? 'Bỏ tạm nghỉ tuần này' : 'Bỏ giảm tải tuần này'}</button></div>`;
  }
  return `<div class="row-buttons">
    ${pos.testWeek ? '' : `<button type="button" class="btn" data-week="deload" data-mon="${mon}">Giảm tải tuần này</button>`}
    <button type="button" class="btn" data-week="off" data-mon="${mon}">Tạm nghỉ tuần này</button></div>
    <p class="hint pad">Tạm nghỉ (bận, đi xa, Tết) hoặc giảm tải khẩn không tính vào 12 tuần: lịch tự lùi lại một tuần.</p>`;
}

const gateText = (g) => {
  switch (g.result) {
    case 'pass':
      return ['pass', `Qua ✓ · test ${shortDate(g.date)}`];
    case 'fail':
      return ['fail', 'Chưa qua → lặp khối'];
    case 'pending':
      return ['pending', `Chờ đau khuỷu sáng ${shortDate(g.painDate)}`];
    case 'missed':
      return ['fail', 'Chưa test → lặp khối'];
    default:
      return ['upcoming', g.planned ? `Test ${WD_SHORT[weekday(g.planned)]} ${shortDate(g.planned)}` : 'Test tuần 4'];
  }
};

function roadmap(env, today) {
  const prog = env.prog;
  const pos = position(today, prog);
  const cur = pos.phase === 'program' ? pos.cycle : -1;
  const out = [];
  const w0 = addDays(prog.start, -7);
  const w0state = pos.phase === 'week0' ? 'current' : pos.phase === 'program' ? 'done' : 'future';
  const entry = state.days.filter((d) => d.test?.kind === 'entry').pop();
  out.push(`<div class="road ${w0state}">
    <div class="road-head"><b>Tuần 0</b><span>${range(w0)}</span></div>
    <p>Test đầu vào: tuck, mức hiện tại, lean, PPPU, HSPU, quay phim ngang.</p>
    <span class="pill ${entry ? 'pass' : 'upcoming'}">${entry ? `Đã test ${shortDate(entry.id)}` : 'Chưa test'}</span>
  </div>`);
  let proj = 1;
  let prev = 0;
  for (let c = 0; c < 12; c++) {
    const level = c <= cur ? env.levelFor(c).level : proj;
    if (level > 3) {
      out.push(`<div class="road final ${c <= cur ? 'current' : 'future'}"><div class="road-head"><b>Sau 12 tuần</b></div><p>${esc(FINAL_GOAL)}. Giữ khung khối 3, test mỗi 4 tuần.</p></div>`);
      break;
    }
    const g = gateAt(c, level, prog, env.dayMap, today);
    const L = LEVELS[level];
    const m1 = programWeekMonday(4 * c + 1, prog);
    const m4 = programWeekMonday(4 * c + 4, prog);
    const st = c < cur ? 'done' : c === cur ? 'current' : 'future';
    const [pc, pt] = gateText(g);
    const now = level === 1 ? NOW_VARIANTS[prog.nowVariant] || NOW_VARIANTS.touch : L.now.name;
    out.push(`<div class="road ${st}">
      <div class="road-head"><b>${esc(L.name)}${level === prev ? ' · lặp lại' : ''}</b><span>Tuần ${4 * c + 1}–${4 * c + 4} · ${shortDate(m1)} – ${shortDate(addDays(m4, 6))}</span></div>
      <p class="road-goal">${esc(L.goal)}</p>
      <p>Mức tiếp: <b>${esc(L.next.name)}</b> · Mức hiện tại: <b>${esc(now)}</b></p>
      <p class="muted">Cổng ${level}: ${esc(GATES[level].pass)}, khuỷu sáng hôm sau ≤ 2/10</p>
      <span class="pill ${pc}">${esc(pt)}</span>
    </div>`);
    prev = level;
    const assume = c >= cur && (g.result === 'upcoming' || g.result === 'pending');
    proj = g.result === 'pass' || assume ? level + 1 : level;
    if (c > cur + 3 && proj <= 3) break;
  }
  return out.join('');
}

const TEST_LABEL = { entry: 'Test đầu vào', gate: 'Test cổng', check: 'Kiểm tra' };
function testSummary(t) {
  const parts = [];
  if (Number.isInteger(t.tuckPara)) parts.push(`tuck para ${t.tuckPara} s`);
  if (Number.isInteger(t.tuckFloor)) parts.push(`tuck sàn ${t.tuckFloor} s`);
  if (Number.isInteger(t.advTuck)) parts.push(`adv. tuck ${t.advTuck} s`);
  if (Number.isInteger(t.nowMax)) parts.push(`mức hiện tại ${t.nowMax} s`);
  if (t.lean20 != null) parts.push(`lean 5 × 20 s ${t.lean20 ? '✓' : '✗'}`);
  if (t.para3x10 != null) parts.push(`para 3 × 10 s ${t.para3x10 ? '✓' : '✗'}`);
  if (Number.isInteger(t.hspu)) parts.push(`HSPU ${t.hspu}`);
  if (Number.isInteger(t.pppu)) parts.push(`PPPU ${t.pppu}`);
  return parts.join(' · ');
}

const RULE_ROWS = [
  ['rules', 'Luật đau & giảm tải khẩn'],
  ['week', 'Đổi ngày, tuần bận, bản 30 phút'],
  ['planche', 'Sửa hông thấp, gối ra trước'],
  ['hop', 'Handstand hop'],
  ['hspu', 'HSPU'],
  ['recovery', 'Ngủ, ăn, hồi phục'],
  ['listen', 'Luyện nghe 4 bước'],
  ['why', 'Vì sao lịch thiết kế như vậy'],
];

export function renderSchedule(root) {
  const today = todayKey();
  const env = programEnv(today);
  const prog = env.prog;
  const pos = position(today, prog);
  const level = pos.phase === 'program' ? env.levelFor(pos.cycle).level : 1;
  const monday = addDays(mondayOf(today), 7 * offset);
  const week = weekView(monday, env);
  const wpos = position(monday, prog);
  const wlevel = wpos.phase === 'program' ? env.levelFor(wpos.cycle).level : 1;
  const done12 = level > 3;
  const title = pos.phase === 'before' ? 'Chưa bắt đầu' : pos.phase === 'week0' ? 'Tuần 0' : done12 ? 'Xong 12 tuần' : `${LEVELS[level].name} · tuần ${pos.wib}`;
  const sub =
    pos.phase === 'program'
      ? done12
        ? FINAL_GOAL
        : `${LEVELS[level].goal}${pos.override ? (pos.override === 'off' ? ' · tuần này tạm nghỉ' : ' · tuần này giảm tải') : ''}`
      : `Tuần 1 bắt đầu thứ Hai ${fullDate(prog.start)}`;
  const tests = state.days.filter((d) => d.test).slice().reverse();

  root.innerHTML = `
    ${topHTML({
      eyebrow: 'Lịch tập 12 tuần',
      title: esc(title),
      sub: esc(sub),
      right: ring(pos.phase === 'program' ? Math.min(1, (pos.pweek - (pos.override ? 1 : 0)) / 12) : 0, 'lộ trình'),
    })}
    <div class="body">
      <section class="section">
        <div class="week-nav">
          <button type="button" class="icon-btn" data-nav="-1" aria-label="Tuần trước">${I.chevronL}</button>
          <div class="week-nav-t"><b>${offset === 0 ? 'Tuần này' : offset === 1 ? 'Tuần sau' : offset === -1 ? 'Tuần trước' : range(monday)}</b><span>${esc(weekLabel(wpos, wlevel))}${offset === 0 || Math.abs(offset) === 1 ? ` · ${range(monday)}` : ''}</span></div>
          <button type="button" class="icon-btn" data-nav="1" aria-label="Tuần sau">${I.chevronR}</button>
        </div>
        <div class="group wl">${week.map((d) => dayRow(d, today, startKey() || today)).join('')}</div>
        ${weekActions(wpos, monday, today)}
        ${offset !== 0 ? '<button type="button" class="btn small block-center" data-nav="0">Về tuần này</button>' : ''}
      </section>

      <section class="section">
        <div class="section-head"><h3>Lộ trình</h3><span class="muted small">qua cổng mới lên mức</span></div>
        <div class="roadmap">${roadmap(env, today)}</div>
      </section>

      <section class="section">
        <div class="section-head"><h3>Kết quả test</h3><button type="button" class="link-btn" data-act="test">Ghi test ›</button></div>
        ${tests.length
          ? `<div class="group">${tests
              .map((d) => `<button type="button" class="row" data-test="${d.id}"><span class="row-icon sym" style="background:#f08a00">${I.gauge}</span>
                <span class="row-main"><span class="row-title">${esc(TEST_LABEL[d.test.kind])}${d.test.kind === 'gate' ? ` ${d.test.level}` : ''} · ${esc(shortDate(d.id))}</span><span class="row-sub">${esc(testSummary(d.test))}</span></span>
                <span class="row-chev">${I.chevron}</span></button>`)
              .join('')}</div>`
          : '<p class="hint pad-top">Chưa có lần test nào. Test đầu vào ở tuần 0, rồi test cổng ở buổi C của tuần 4, 8, 12.</p>'}
      </section>

      <section class="section">
        <div class="section-head"><h3>Quy tắc & mẹo</h3></div>
        <div class="group">${RULE_ROWS.filter(([k]) => TIPS[k])
          .map(([k, t]) => `<button type="button" class="row" data-tip="${k}"><span class="row-icon sym" style="background:${k === 'rules' ? '#e3171e' : '#8a0f1a'}">${k === 'rules' ? I.shield : I.bulb}</span>
            <span class="row-main"><span class="row-title">${esc(t)}</span><span class="row-sub">${esc(TIPS[k].intro)}</span></span><span class="row-chev">${I.chevron}</span></button>`)
          .join('')}</div>
        <div class="group">
          <button type="button" class="row" data-act="max"><span class="row-icon sym" style="background:#1c1c1e">${I.gauge}</span>
            <span class="row-main"><span class="row-title">Kiểm tra hop & HSPU</span><span class="row-sub">Số hop đẹp liên tục, số HSPU tối đa</span></span><span class="row-chev">${I.chevron}</span></button>
          <button type="button" class="row" data-act="sources"><span class="row-icon sym" style="background:#8e8e93">${I.book}</span>
            <span class="row-main"><span class="row-title">Cơ sở & nguồn tham khảo</span><span class="row-sub">Nghiên cứu và hướng dẫn đã dùng</span></span><span class="row-chev">${I.chevron}</span></button>
        </div>
      </section>
    </div>`;

  root.onclick = async (e) => {
    const nv = e.target.closest('[data-nav]');
    if (nv) {
      offset = nv.dataset.nav === '0' ? 0 : offset + Number(nv.dataset.nav);
      offset = Math.max(-60, Math.min(60, offset));
      renderSchedule(root);
      return;
    }
    const d = e.target.closest('[data-day]');
    if (d) return openDaySheet(d.dataset.day);
    const t = e.target.closest('[data-test]');
    if (t) return openProgramTest(t.dataset.test);
    const tip = e.target.closest('[data-tip]');
    if (tip) return openTipsSheet(tip.dataset.tip);
    const wk = e.target.closest('[data-week]');
    if (wk) {
      const mon = wk.dataset.mon;
      const what = wk.dataset.week;
      const weeks = { ...prog.weeks };
      if (what === 'clear') delete weeks[mon];
      else {
        const ok = await confirmDialog({
          title: what === 'off' ? 'Tạm nghỉ tuần này?' : 'Giảm tải tuần này?',
          message:
            what === 'off'
              ? `Tuần ${range(mon)} không có buổi tập nào và không tính vào 12 tuần: lịch lùi lại 1 tuần.`
              : `Các buổi tuần ${range(mon)} nhẹ khoảng 60%, giữ độ khó, không test. Lịch lùi lại 1 tuần.`,
          confirmText: what === 'off' ? 'Tạm nghỉ' : 'Giảm tải',
        });
        if (!ok) return;
        weeks[mon] = what;
      }
      try {
        await setProgram({ weeks });
        toast(what === 'clear' ? 'Đã trả lại tuần tập bình thường' : what === 'off' ? 'Tuần này tạm nghỉ' : 'Tuần này giảm tải');
      } catch (err) {
        toast(err?.message || 'Không lưu được', { type: 'error' });
      }
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'test') openProgramTest(today);
    else if (act === 'max') openTestSheet();
    else if (act === 'sources') openSourcesSheet();
  };
}

/** Về tuần hiện tại khi mở lại tab. */
export function resetSchedule() {
  offset = 0;
}
