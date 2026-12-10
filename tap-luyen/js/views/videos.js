// Màn hình "Luyện nghe": video đang nghe (đánh dấu từng bước), video đã xong, cách nghe 4 bước.

import { state, toggleStep } from '../store.js';
import { esc, num, todayKey, shortDate, dayLabel } from '../util.js';
import { I } from '../icons.js';
import { STEPS } from '../tips.js';
import { weekCtx, topHTML, dayStrip, statusLine, emptyState } from './common.js';
import { openVideoSheet, videoActivity } from '../videosheet.js';
import { videoRow } from '../activity.js';
import { openTipsSheet } from '../docs.js';
import { toast } from '../ui.js';

let showAllDone = false;

function videoCard(v, today) {
  const created = v.createdAt ? dayLabel(todayKey(new Date(v.createdAt)), today).toLowerCase() : '';
  return `<div class="card video-card">
    <div class="vc-top">
      <button type="button" class="vc-open" data-video="${esc(v.id)}">
        <span class="vc-title">${esc(v.title)}</span>
        <span class="vc-meta">${[v.minutes ? `${v.minutes} phút` : '', created ? `thêm ${esc(created)}` : '', v.notes ? 'có ghi chú' : ''].filter(Boolean).join(' · ')}</span>
      </button>
      ${v.link ? `<a class="vc-link" href="${esc(v.link)}" target="_blank" rel="noopener noreferrer" aria-label="Mở video">${I.play}</a>` : ''}
    </div>
    <div class="pills">
      ${STEPS.map((st, i) => {
        const d = v.steps[st.key];
        return `<button type="button" class="pill ${d ? 'on' : ''}" data-toggle="${esc(v.id)}" data-step="${st.key}" aria-pressed="${d ? 'true' : 'false'}" aria-label="${esc(st.label)}${d ? ` — xong ${shortDate(d)}` : ''}">
          <span class="num">${d ? I.check : i + 1}</span><span>${esc(st.short)}</span></button>`;
      }).join('')}
    </div>
  </div>`;
}

export function renderVideos(root) {
  const ctx = weekCtx();
  const today = ctx.today;
  const act = videoActivity();
  const item = act ? ctx.items.find((i) => i.a.id === act.id) : null;
  const inProgress = state.videos.filter((v) => !v.doneDate);
  const done = state.videos.filter((v) => v.doneDate).sort((a, b) => (a.doneDate < b.doneDate ? 1 : a.doneDate > b.doneDate ? -1 : 0));
  const shown = showAllDone ? done : done.slice(0, 10);

  root.innerHTML = `
    ${topHTML({
      eyebrow: `Tuần ${shortDate(ctx.range.start)} – ${shortDate(ctx.range.end)}`,
      title: 'Luyện nghe',
      sub: item ? statusLine(item, ctx) : act ? 'Mục Video nghe đang tạm dừng' : 'Chưa có mục Video nghe',
      right: item ? `<div class="big-stat"><b>${num(item.plan.done)}</b><span>/ ${num(item.plan.target)} video</span></div>` : '',
      body: `${item ? dayStrip(item, ctx, 'on-red') : ''}
        <div class="top-actions"><button type="button" class="btn white" data-act="add">${I.plusSm}<span>Thêm video</span></button></div>`,
    })}
    <div class="body">
      ${
        !state.videos.length
          ? emptyState('🎧', 'Chưa có video nào', 'Thêm video định nghe hôm nay, rồi bấm từng bước khi làm xong. Đủ 4 bước mới tính là xong 1 video.')
          : ''
      }
      ${
        inProgress.length
          ? `<section class="section"><div class="section-head"><h3>Đang nghe</h3><span class="muted small">bấm từng bước khi làm xong</span></div>
            ${inProgress.map((v) => videoCard(v, today)).join('')}</section>`
          : ''
      }
      ${
        done.length
          ? `<section class="section"><div class="section-head"><h3>Đã xong</h3><span class="muted small">${done.length} video</span></div>
            <div class="group">${shown.map((v) => videoRow(v, today)).join('')}</div>
            ${done.length > shown.length ? `<button type="button" class="btn block" data-act="more">Xem tất cả (${done.length})</button>` : ''}</section>`
          : ''
      }
      <section class="section">
        <div class="card method">
          <div class="card-head"><h3>${I.headphones} Nghe 4 bước</h3><button type="button" class="text-btn" data-act="tips">Chi tiết</button></div>
          <ol>${STEPS.map((st) => `<li>${esc(st.label)}</li>`).join('')}</ol>
          <p class="hint">Mỗi ngày 1 video 3–8 phút tốt hơn dồn nhiều video vào một ngày. Cuối tuần có thể nghe thả lỏng, không cần phân tích.</p>
        </div>
      </section>
    </div>`;

  root.onclick = async (e) => {
    const tg = e.target.closest('[data-toggle]');
    if (tg) {
      const v = await toggleStep(tg.dataset.toggle, tg.dataset.step, todayKey());
      if (v?.doneDate) toast('Xong video — đã tính vào mục tiêu tuần 🎧');
      return;
    }
    const vd = e.target.closest('[data-video]');
    if (vd) {
      const v = state.videos.find((x) => x.id === vd.dataset.video);
      if (v) openVideoSheet(v);
      return;
    }
    const act2 = e.target.closest('[data-act]')?.dataset.act;
    if (act2 === 'add') openVideoSheet(null);
    else if (act2 === 'tips') openTipsSheet('listen');
    else if (act2 === 'more') {
      showAllDone = true;
      renderVideos(root);
    }
  };
}
