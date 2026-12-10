// Màn hình "Tuần này": hôm nay cần tập gì, cả tuần đã đến đâu.

import { state, setSettings } from '../store.js';
import { esc, num, weekday, WD_FULL, shortDate, diffDays } from '../util.js';
import { I } from '../icons.js';
import { setsText, testDue } from '../plan.js';
import { weekCtx, topHTML, ring, dayStrip, statusLine, progress, colorOf, acStyle, count, nextSession, isStandalone } from './common.js';
import { quickLog, openLogSheet } from '../logsheet.js';
import { openVideoForToday } from '../videosheet.js';
import { openActivitySheet, openTestSheet } from '../activity.js';
import { backupNow } from '../data.js';

function todayRow({ a, plan }) {
  const goal = plan.todayGoal;
  const done = plan.status !== 'todo';
  const sub =
    plan.status === 'done'
      ? 'Đủ mục tiêu tuần ✓'
      : plan.status === 'today-done'
        ? 'Xong phần hôm nay ✓'
        : a.kind === 'reps'
          ? `${setsText(plan.todayLeft, plan.perSet)}`
          : `Còn ${plan.todayLeft} video · đủ 4 bước`;
  return `<div class="today-item ${done ? 'done' : ''}" style="${acStyle(a)}">
    <button type="button" class="ti-open" data-log="${esc(a.id)}">
      <span class="ti-emoji">${esc(a.icon)}</span>
      <span class="ti-main"><span class="ti-name">${esc(a.name)}</span><span class="ti-sub">${sub}</span></span>
      <span class="ti-count">${goal ? `<b>${num(plan.doneToday)}</b><small>/${num(goal)}</small>` : I.check}</span>
    </button>
    <button type="button" class="ti-add" data-quick="${esc(a.id)}" aria-label="${a.kind === 'video' ? 'Mở video đang nghe' : `Ghi nhanh 1 hiệp ${count(a, a.perSet)}`}">${a.kind === 'video' ? I.play : `+${num(a.perSet)}`}</button>
  </div>`;
}

function restCard(ctx) {
  let next = null;
  for (const it of ctx.items) {
    if (!it.plan.target || it.plan.status === 'done') continue;
    const k = nextSession(it.plan, ctx.today);
    if (k && (!next || k < next)) next = k;
  }
  const names = next ? ctx.items.filter((it) => it.plan.target && it.plan.status !== 'done' && it.plan.plannedLeft.includes(next)).map((it) => it.a.name) : [];
  const allDone = ctx.items.length && ctx.items.every((it) => !it.plan.target || it.plan.status === 'done');
  const text = allDone
    ? 'Đã đủ mục tiêu cả tuần. Nghỉ ngơi cũng là một phần của tập luyện.'
    : next
      ? `Buổi tới: ${WD_FULL[weekday(next)].toLowerCase()} — ${names.join(', ')}.`
      : 'Tuần này hết buổi tập rồi. Tuần sau bắt đầu lại từ đầu — không cần bù.';
  return `<div class="rest-card"><b>${allDone ? 'Xong cả tuần 💪' : 'Hôm nay nghỉ'}</b>${esc(text)}</div>`;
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

function banners(ctx) {
  const out = [];
  const st = state.settings;
  if (!st.welcomeDismissed && !state.logs.length && !state.videos.length) {
    const goals = ctx.items.filter((i) => i.a.weeklyTarget).map((i) => `${num(i.a.weeklyTarget)} ${esc(i.a.name)}`);
    const first = ctx.items.some((i) => i.plan.firstWeek);
    out.push(`<div class="card welcome">
      <h3>Chương trình khởi đầu</h3>
      <p>Mỗi tuần: <b>${goals.join(' · ')}</b>.</p>
      <p class="muted small">Mức này hợp với người làm được khoảng 2 HSPU và 3–4 hop. Kiểm tra mức tối đa của bạn để app chỉnh lại cho vừa sức — làm lại mỗi 2 tuần.${first ? ' Tuần này bắt đầu giữa tuần nên mục tiêu chỉ tính theo số buổi còn lại.' : ''}</p>
      <div class="row-buttons"><button type="button" class="btn primary" data-act="test">Kiểm tra mức</button><button type="button" class="btn" data-act="welcome-ok">Dùng mặc định</button></div>
    </div>`);
  }
  const due = ctx.items.filter((i) => i.a.testable).map((i) => ({ a: i.a, d: testDue(i.a, state.logs, state.videos, ctx.today, ctx.ws) })).filter((x) => x.d);
  if (due.length && (st.welcomeDismissed || state.logs.length)) {
    const why = due[0].d.reason === 'streak' ? 'Đạt mục tiêu 2 tuần liền — có thể bạn đã khoẻ hơn' : due[0].d.reason === 'first' ? 'Chưa kiểm tra lần nào' : `${due[0].d.days} ngày từ lần kiểm tra trước`;
    out.push(`<button type="button" class="banner" data-act="test">${I.gauge}
      <span class="banner-text">Kiểm tra lại mức tối đa<span>${esc(due.map((x) => x.a.name).join(', '))} · ${esc(why)}</span></span><span class="row-chev">${I.chevron}</span></button>`);
  }
  const n = state.logs.length + state.videos.length;
  const last = st.lastBackupAt;
  if (n >= 10 && (!last || diffDays(last.slice(0, 10), ctx.today) >= 14)) {
    out.push(`<button type="button" class="banner" data-act="backup">${I.download}
      <span class="banner-text">Sao lưu nhật ký<span>${last ? `Lần trước: ${diffDays(last.slice(0, 10), ctx.today)} ngày trước` : 'Chưa sao lưu lần nào'} · lưu vào Tệp / iCloud</span></span><span class="row-chev">${I.chevron}</span></button>`);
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

export function renderWeek(root) {
  const ctx = weekCtx();
  const { items, range, today } = ctx;
  const targeted = items.filter((i) => i.plan.target > 0);
  const overall = targeted.length ? targeted.reduce((s, i) => s + i.plan.pct, 0) / targeted.length : 0;
  const todayItems = items.filter((i) => i.plan.todayPlanned && i.plan.target > 0);
  const left = diffDays(today, range.end);
  const doneCount = targeted.filter((i) => i.plan.status === 'done').length;

  root.innerHTML = `
    ${topHTML({
      cls: 'hero',
      eyebrow: `Tuần ${shortDate(range.start)} – ${shortDate(range.end)}`,
      title: WD_FULL[weekday(today)],
      sub: left === 0 ? 'Ngày cuối của tuần' : `Còn ${left} ngày nữa hết tuần`,
      right: ring(overall, 'cả tuần'),
      body: `<p class="today-cap">${todayItems.length ? 'Hôm nay cần tập' : 'Hôm nay'}</p>
        <div class="today-list">${todayItems.length ? todayItems.map(todayRow).join('') : restCard(ctx)}</div>`,
    })}
    <div class="body">
      ${banners(ctx)}
      <section class="section">
        <div class="section-head"><h3>Cả tuần</h3>${targeted.length ? `<span class="muted small">${doneCount}/${targeted.length} bài đã đủ</span>` : ''}</div>
        ${items.length ? items.map((it) => weekCard(it, ctx)).join('') : '<p class="hint">Chưa có bài nào đang theo dõi. Thêm bài trong Cài đặt.</p>'}
      </section>
      <p class="hint footnote">Mục tiêu hôm nay = phần còn thiếu của tuần chia đều cho các buổi tập còn lại (tối đa 1,5 lần buổi thường, để không quá tải khi lỡ buổi). Bấm vào từng bài để xem cách tính.</p>
    </div>`;

  root.onclick = (e) => {
    const q = e.target.closest('[data-quick]');
    if (q) return quickLog(q.dataset.quick);
    const lg = e.target.closest('[data-log]');
    if (lg) {
      const it = items.find((i) => i.a.id === lg.dataset.log);
      if (it?.a.kind === 'video') openVideoForToday();
      else if (it) openLogSheet({ activityId: it.a.id });
      return;
    }
    const op = e.target.closest('[data-open]');
    if (op) return openActivitySheet(op.dataset.open);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'test') openTestSheet();
    else if (act === 'welcome-ok') setSettings({ welcomeDismissed: true });
    else if (act === 'backup') backupNow();
    else if (act === 'install-x') setSettings({ installHintDismissed: true });
  };
}
