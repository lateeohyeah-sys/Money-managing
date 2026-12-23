// Màn hình "Hôm nay": buổi sắp tập với nút bắt đầu, check-in khuỷu buổi sáng, các bài theo đúng thứ tự,
// tiếng Nhật, lịch trong ngày và cả tuần.

import { state, setSettings, dayRec, toggleCheck, actById } from '../store.js';
import { esc, num, weekday, WD_FULL, WD_SHORT, shortDate, diffDays, addDays, fullDate, todayKey } from '../util.js';
import { I } from '../icons.js';
import { LEVELS, gateAt, timeline, dayAlerts, mondayOf, FINAL_GOAL } from '../program.js';
import { programEnv, dayView, weekView, dayCounts, programWeekTarget } from '../progstate.js';
import { sessionHTML, tileHTML, startCardHTML, sessionToTrain, nextTraining, checkinHTML, alertsHTML, timelineHTML, handleDayClick, handleDayChange, openDaySheet } from '../session.js';
import { openExSheet } from '../exsheet.js';
import { weekCtx, topHTML, ring, dayStrip, statusLine, progress, colorOf, acStyle, count, leftText, isStandalone, nav, startKey } from './common.js';
import { quickLog, openLogSheet } from '../logsheet.js';
import { openActivitySheet } from '../activity.js';
import { openProgramTest } from '../testsheet.js';
import { backupNow } from '../data.js';
import { toast } from '../ui.js';

let checkinOpen = false;
let checkinDay = null;

const range = (mon) => `${shortDate(mon)} – ${shortDate(addDays(mon, 6))}`;

function eyebrow(day) {
  const p = day.pos;
  if (p.phase === 'before') return `Lịch 12 tuần bắt đầu ${shortDate(state.settings.program.start)}`;
  if (p.phase === 'week0') return `Tuần 0 · ${range(p.monday)}`;
  if (p.override === 'off') return `Tuần tạm nghỉ · ${range(p.monday)}`;
  const block = day.level > 3 ? 'Sau 12 tuần' : LEVELS[day.level].name;
  return `${block} · tuần ${p.wib}/4${p.deload ? ' · giảm tải' : ''} · ${range(p.monday)}`;
}

/** Bài chia theo tuần (video nghe, bài tự thêm) hôm nay: giữ dạng dòng có nút +. */
function quotaRow({ a, plan }) {
  const done = plan.status !== 'todo';
  const sub = plan.status === 'done' ? 'Đủ mục tiêu tuần ✓' : plan.status === 'today-done' ? 'Xong phần hôm nay ✓' : leftText(a, plan.todayLeft);
  return `<div class="today-item ${done ? 'done' : ''}" style="${acStyle(a)}">
    <button type="button" class="ti-open" data-log="${esc(a.id)}">
      <span class="ti-emoji">${esc(a.icon)}</span>
      <span class="ti-main"><span class="ti-name">${esc(a.name)}</span><span class="ti-sub">${sub}</span></span>
      <span class="ti-count">${plan.todayGoal ? `<b>${num(plan.doneToday)}</b><small>/${num(plan.todayGoal)}</small>` : I.check}</span>
    </button>
    <button type="button" class="ti-add" data-quick="${esc(a.id)}" aria-label="${a.kind === 'reps' ? `Ghi nhanh 1 hiệp ${count(a, a.perSet)}` : `Ghi nhanh ${count(a, a.perSet)}`}">+${num(a.perSet)}</button>
  </div>`;
}

function sessionRow(s) {
  return `<div class="today-item sess-row ${s.complete ? 'done' : ''}">
    <button type="button" class="ti-open" data-jump="sess-${esc(s.type)}">
      ${tileHTML(s, 'ti-emoji')}
      <span class="ti-main"><span class="ti-name">${esc(s.name)}</span><span class="ti-sub">${esc(s.time)}–${esc(s.end)} · ${s.items.length} bài</span></span>
      <span class="ti-count">${s.complete ? I.check : `<b>${s.doneCount}</b><small>/${s.total}</small>`}</span>
    </button>
  </div>`;
}

function weekCard(item, ctx) {
  const { a, plan } = item;
  return `<button type="button" class="card act-card" data-open="${esc(a.id)}" style="${acStyle(a)}">
    <span class="act-top">
      <span class="act-emoji">${esc(a.icon)}</span>
      <span class="act-name">${esc(a.name)}</span>
      <span class="act-count"><b>${num(plan.done)}</b>/${count(a, plan.target)}</span>
    </span>
    ${progress(plan.pct, colorOf(a))}
    ${dayStrip(item, ctx)}
    <span class="act-status ${plan.status === 'done' ? 'ok' : ''}">${statusLine(item, ctx)}${plan.shortfall ? ` <span class="warn-mark">· dồn tối đa vẫn thiếu ${num(plan.shortfall)}</span>` : ''}</span>
  </button>`;
}

function weekStrip(week, today) {
  const since = startKey() || today; // trước ngày bắt đầu dùng app thì không tính là lỡ
  return `<div class="wk7" role="list">${week
    .map((d) => {
      const train = d.kind === 'train';
      const cls = [
        d.k === today ? 'today' : '',
        train ? 'train' : 'rest',
        train && d.total && d.doneCount === d.total ? 'done' : train && d.doneCount ? 'part' : '',
        train && d.k < today && d.k >= since && d.doneCount < d.total ? 'miss' : '',
      ].join(' ');
      const label = train ? d.sessions.map((s) => esc(s.short)).join('<br>') : d.kind === 'off' ? '–' : '·';
      return `<button type="button" class="wk7-d ${cls}" data-day="${d.k}" role="listitem" aria-label="${esc(`${WD_FULL[d.wd]}: ${train ? d.sessions.map((s) => s.name).join(', ') : 'nghỉ'}`)}"><i>${WD_SHORT[d.wd]}</i><b>${label}</b></button>`;
    })
    .join('')}</div>`;
}

function managedTotals(week, today, env) {
  const mon = mondayOf(today);
  const out = [];
  for (const id of ['hop', 'hspu']) {
    const a = actById(id);
    if (!a || !a.active) continue;
    let done = 0;
    for (const d of week) done += dayCounts(d.k)[id] || 0;
    const target = programWeekTarget(id, mon, env);
    out.push(`<button type="button" class="wk-tot" data-open="${esc(id)}" style="${acStyle(a)}"><span>${esc(a.icon)} ${esc(a.name)}</span><span class="wk-tot-n"><b>${num(done)}</b><small>/${num(target)} ${esc(a.unit)}</small></span></button>`);
  }
  return out.length ? `<div class="wk-tots">${out.join('')}</div>` : '';
}

function startCard(day, env, today) {
  const p = day.pos;
  if (p.phase !== 'week0' && p.phase !== 'before') return '';
  const prog = env.prog;
  const hasEntry = state.days.some((d) => d.test?.kind === 'entry');
  return `<div class="card start-card">
    <h3>Lịch 12 tuần bắt đầu ${esc(WD_FULL[1].toLowerCase())} ${esc(fullDate(prog.start))}</h3>
    <p>${p.phase === 'week0' ? 'Tuần này là tuần 0: làm quen bài, chọn mức, và làm <b>test đầu vào</b> ở buổi C' : 'Trước ngày bắt đầu, cứ tập như bình thường'}. Test đầu vào giúp app đổi "% max" ra số giây cụ thể.</p>
    ${hasEntry ? '<p class="ok-text">Đã có kết quả test đầu vào ✓</p>' : ''}
    <div class="row-buttons"><button type="button" class="btn primary" data-act="test" data-date="${today}">${I.gauge}<span>${hasEntry ? 'Sửa test' : 'Ghi test'}</span></button>
    <button type="button" class="btn" data-act="start-date">Đổi ngày</button></div>
  </div>`;
}

/** Thẻ cổng test: hiện từ hôm test tới hết tuần sau, hoặc khi còn chờ số đau sáng hôm sau. */
function gateCard(day, env, today) {
  const p = day.pos;
  if (p.phase !== 'program') return '';
  for (const c of [p.cycle, p.cycle - 1]) {
    if (c < 0) continue;
    const g = gateAt(c, env.levelFor(c).level, env.prog, env.dayMap, today);
    if (!g.date || diffDays(g.date, today) > 8 || g.date > today) continue;
    const rows = g.eval.rows
      .map((r) => `<div class="calc-line ${r.ok ? 'strong' : ''}"><span>${esc(r.label)}</span><b>${r.value == null ? '—' : r.bool ? (r.ok ? 'Đạt' : 'Chưa') : `${num(r.value)} ${esc(r.unit)}`} ${r.ok ? '✓' : '✗'}</b></div>`)
      .join('');
    const painLine = `<div class="calc-line ${g.painNext != null && g.painNext <= 2 ? 'strong' : ''}"><span>Khuỷu sáng ${esc(shortDate(g.painDate))} ≤ 2/10</span><b>${g.painNext == null ? 'chờ' : `${g.painNext}/10 ${g.painNext <= 2 ? '✓' : '✗'}`}</b></div>`;
    const nextMon = addDays(mondayOf(g.date), 7);
    const msg =
      g.result === 'pass'
        ? `Qua cổng ${g.level} ✓ ${g.level < 3 ? `${LEVELS[g.level + 1].name} bắt đầu thứ Hai ${shortDate(nextMon)}.` : `Xong lộ trình 12 tuần: ${FINAL_GOAL.toLowerCase()}.`}`
        : g.result === 'pending'
          ? g.painDate === today
            ? 'Ghi đau khuỷu sáng nay ở ô bên dưới để chốt cổng.'
            : `Chờ số đau khuỷu sáng ${shortDate(g.painDate)}.`
          : `Chưa qua: lặp lại ${LEVELS[g.level].name.toLowerCase()} từ thứ Hai ${shortDate(nextMon)}. Không sao: tuck sạch quan trọng hơn lên nhanh.`;
    return `<div class="card gate-card ${g.result}">
      <div class="card-head"><h3>${I.gauge}Cổng ${g.level} · test ${esc(shortDate(g.date))}</h3></div>
      <div class="group calc">${rows}${painLine}</div>
      <p class="gate-msg">${esc(msg)}</p>
      ${g.result === 'pending' && g.painDate < today ? `<button type="button" class="btn soft block" data-day="${g.painDate}">Ghi đau sáng ${esc(shortDate(g.painDate))}</button>` : ''}
    </div>`;
  }
  return '';
}

function banners() {
  const out = [];
  const st = state.settings;
  if (!st.welcome3Dismissed) {
    out.push(`<div class="card welcome">
      <h3>Sổ Tập 3.0: bấm là tập</h3>
      <ul>
        <li>Bấm <b>Bắt đầu tập</b>: app dẫn từng set, đếm giây giữ, đếm nhịp, đếm giờ nghỉ và tự ghi lại.</li>
        <li>Bài nào cũng có hình, mấu chốt và góc cần đạt. Chạm vào hình để xem kỹ, hoặc mở tab <b>Động tác</b>.</li>
        <li>Lần sau app nhắc lần trước được bao nhiêu và khi nào nên tăng.</li>
      </ul>
      <p class="muted small">Cài đặt chuyển lên nút bánh răng ở góc trên. Ghi tay hop, HSPU, video: nút Ghi trong Nhật ký. Dữ liệu cũ còn nguyên.</p>
      <div class="row-buttons"><button type="button" class="btn primary" data-act="welcome-ok">Đã hiểu</button><button type="button" class="btn" data-act="welcome-moves">Xem động tác</button></div>
    </div>`);
  }
  const n = state.logs.length + state.days.length;
  const last = st.lastBackupAt;
  const today = todayKey();
  if (n >= 10 && (!last || diffDays(last.slice(0, 10), today) >= 14)) {
    out.push(`<button type="button" class="banner" data-act="backup">${I.download}
      <span class="banner-text">Sao lưu nhật ký<span>${last ? `Lần trước: ${diffDays(last.slice(0, 10), today)} ngày trước` : 'Chưa sao lưu lần nào'} · lưu vào Tệp / iCloud</span></span><span class="row-chev">${I.chevron}</span></button>`);
  }
  if (!isStandalone() && !st.installHintDismissed) {
    out.push(`<div class="card install">
      <button type="button" class="icon-btn install-x" data-act="install-x" aria-label="Ẩn hướng dẫn">${I.close}</button>
      <h3>Thêm Sổ Tập vào màn hình chính</h3>
      <ol><li>Bấm nút Chia sẻ <span class="share-ic">⬆︎</span> của Safari.</li><li>Chọn <b>Thêm vào MH chính</b>.</li><li>Mở Sổ Tập từ biểu tượng mới — dùng được cả khi không có mạng.</li></ol>
      <p class="muted small">Dữ liệu trong Safari và trong app ở màn hình chính là hai nơi riêng: nên thêm vào màn hình chính rồi mới bắt đầu ghi.</p>
    </div>`);
  }
  return out.join('');
}

export function renderToday(root) {
  const today = todayKey();
  if (checkinDay !== today) {
    checkinDay = today;
    checkinOpen = false;
  }
  const env = programEnv(today);
  const day = dayView(today, env);
  const week = weekView(today, env);
  const ctx = weekCtx(today);
  const rec = dayRec(today);

  const total = week.reduce((s, d) => s + (d.total || 0), 0);
  const done = week.reduce((s, d) => s + (d.doneCount || 0), 0);
  const quotaToday = ctx.items.filter((i) => i.plan.todayPlanned && i.plan.target > 0);
  const sub = day.sessions.length
    ? day.sessions.map((s) => `${s.name} lúc ${s.time}`).join(' · ')
    : day.kind === 'off'
      ? 'Tuần tạm nghỉ'
      : 'Hôm nay nghỉ';

  let restCard = '';
  if (!day.sessions.length) {
    const nx = nextTraining(today, env);
    restCard = `<div class="card rest-note"><b>${day.kind === 'off' ? 'Tuần tạm nghỉ' : 'Hôm nay nghỉ'}</b>
      <span>Đi bộ, giãn nhẹ, không chống tay. Nghỉ cũng là một phần của lịch: cơ và gân lớn lên lúc nghỉ.</span>
      ${nx ? `<span class="muted">Buổi tới: ${esc(WD_FULL[nx.d.wd].toLowerCase())} ${esc(shortDate(nx.k))} — ${esc(nx.d.sessions.map((s) => `${s.name} ${s.time}`).join(', '))}</span>` : ''}</div>`;
  }

  const next = sessionToTrain(day);
  const video = ctx.items.filter((i) => i.a.tips === 'listen');
  const others = ctx.items.filter((i) => i.a.tips !== 'listen');
  const anki = (rec?.checks || []).includes('JP.anki');
  const nowMin = (() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  })();

  root.innerHTML = `
    ${topHTML({
      cls: 'hero',
      eyebrow: esc(eyebrow(day)),
      title: WD_FULL[weekday(today)],
      sub: esc(sub),
      right: ring(total ? done / total : 0, 'cả tuần'),
      body: `<div class="today-list">${day.sessions.map((s) => (s === next ? startCardHTML(s, day) : sessionRow(s))).join('')}${quotaToday.map(quotaRow).join('')}${
          !day.sessions.length && !quotaToday.length ? `<div class="rest-card"><b>${day.kind === 'off' ? 'Tạm nghỉ' : 'Nghỉ'}</b>Không chống tay hôm nay.</div>` : ''
        }</div>`,
    })}
    <div class="body">
      ${banners()}
      ${startCard(day, env, today)}
      ${gateCard(day, env, today)}
      ${checkinHTML(today, { open: checkinOpen })}
      ${alertsHTML(dayAlerts(today, env, day))}
      ${day.sessions.map((s) => sessionHTML(s, day, { train: s === next ? '' : 'Bắt đầu tập' })).join('')}
      ${restCard}
      ${video.length ? `<section class="section"><div class="section-head"><h3>Tiếng Nhật</h3></div>
        ${video.map((it) => weekCard(it, ctx)).join('')}
        <div class="group"><label class="row toggle-row"><span class="row-main"><span class="row-title">Anki 15–20 phút</span><span class="row-sub">Trên tàu buổi sáng</span></span>
          <span class="switch"><input type="checkbox" data-anki ${anki ? 'checked' : ''}><span></span></span></label></div>
      </section>` : ''}
      <section class="section"><div class="section-head"><h3>Lịch hôm nay</h3><span class="muted small">giờ sửa trong Cài đặt</span></div>
        <div class="card tl-card">${timelineHTML(timeline(day, env.prog), nowMin)}</div>
      </section>
      <section class="section">
        <div class="section-head"><h3>Cả tuần</h3><button type="button" class="link-btn" data-act="go-plan">Lịch 12 tuần ›</button></div>
        <div class="card week-card">${weekStrip(week, today)}${managedTotals(week, today, env)}</div>
        ${others.map((it) => weekCard(it, ctx)).join('')}
      </section>
    </div>`;

  root.onclick = (e) => {
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const el = document.getElementById(jump.dataset.jump);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 12, behavior: 'smooth' });
      return;
    }
    const q = e.target.closest('[data-quick]');
    if (q) return quickLog(q.dataset.quick);
    const lg = e.target.closest('[data-log]');
    if (lg) return openLogSheet({ activityId: lg.dataset.log });
    const op = e.target.closest('[data-open]');
    if (op) return openActivitySheet(op.dataset.open);
    const dd = e.target.closest('[data-day]');
    if (dd) return openDaySheet(dd.dataset.day);
    const ex = e.target.closest('[data-ex]');
    if (ex) return openExSheet(ex.dataset.ex);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'welcome-ok') return setSettings({ welcome3Dismissed: true });
    if (act === 'welcome-moves') return setSettings({ welcome3Dismissed: true }).then(() => nav.go('moves'));
    if (act === 'go-plan') return nav.go('plan');
    if (act === 'start-date') return nav.go('settings');
    if (act === 'backup') return backupNow();
    if (act === 'install-x') return setSettings({ installHintDismissed: true });
    if (act === 'test') return openProgramTest(e.target.closest('[data-date]')?.dataset.date || today);
    handleDayClick(e, today, {
      onLocal: (what) => {
        checkinOpen = what === 'checkin-open';
        renderToday(root);
      },
    }).catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
  };
  root.onchange = (e) => {
    if (e.target.matches('[data-anki]')) {
      toggleCheck(today, 'JP.anki', e.target.checked).catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
      return;
    }
    handleDayChange(e, today).catch((err) => toast(err?.message || 'Không lưu được', { type: 'error' }));
  };
}
