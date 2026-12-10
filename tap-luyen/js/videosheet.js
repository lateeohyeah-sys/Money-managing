// Bảng thêm / sửa một video luyện nghe với 4 bước.

import { state, saveVideo, deleteVideo } from './store.js';
import { openSheet, toast, confirmDialog } from './ui.js';
import { esc, todayKey, shortDate, safeLink, cleanText } from './util.js';
import { I } from './icons.js';
import { STEPS } from './tips.js';
import { pickNumber } from './numpad.js';

/** Bài luyện nghe để gắn video vào (mặc định 'video'). */
export function videoActivity() {
  return state.activities.find((a) => a.id === 'video' && a.kind === 'video') || state.activities.find((a) => a.kind === 'video') || null;
}

/** Mở video đang nghe dở (nếu có), không thì mở bảng thêm video mới. */
export function openVideoForToday() {
  const v = state.videos.find((x) => !x.doneDate);
  return openVideoSheet(v || null);
}

export function openVideoSheet(video = null) {
  const act = video ? state.activities.find((a) => a.id === video.activityId) : videoActivity();
  if (!act) {
    toast('Chưa có mục "Video nghe" — thêm lại trong Cài đặt › Thêm bài', { type: 'warn' });
    return null;
  }
  const today = todayKey();
  const empty = Object.fromEntries(STEPS.map((st) => [st.key, null]));
  const draft = { minutes: video?.minutes || 0, steps: { ...empty, ...(video?.steps || {}) } };

  const s = openSheet({
    title: video ? 'Video' : 'Thêm video',
    className: 'sheet-video',
    body: `
      <div class="group">
        <label class="form-row"><span>Tên</span><input class="field" name="title" maxlength="120" autocomplete="off" placeholder="vd. TED-Ed: …" value="${esc(video?.title || '')}"></label>
        <label class="form-row"><span>Link</span><input class="field" name="link" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="không bắt buộc" value="${esc(video?.link || '')}"></label>
        <div class="form-row"><span>Độ dài</span><button type="button" class="value-btn" data-act="minutes"><span data-bind="minutes"></span>${I.chevron}</button></div>
      </div>
      <div class="link-open" data-bind="open"></div>
      <h4 class="group-title">4 bước nghe</h4>
      <div class="group steps" data-bind="steps"></div>
      <p class="hint pad">Đủ 4 bước mới tính là xong 1 video trong mục tiêu tuần.</p>
      <h4 class="group-title">Ghi chú phân tích</h4>
      <textarea class="field area" name="notes" maxlength="4000" rows="5" placeholder="Từ mới, cụm nghe sai, vì sao không nghe ra (nối âm, nói nhanh, từ lạ…)">${esc(video?.notes || '')}</textarea>
      <div class="sheet-actions">
        ${video ? `<button type="button" class="btn danger-soft" data-act="delete" aria-label="Xoá video">${I.trash}</button>` : ''}
        <button type="button" class="btn primary block" data-act="save">${video ? 'Lưu' : 'Thêm video'}</button>
      </div>`,
  });
  const $ = (sel) => s.body.querySelector(sel);
  const titleEl = $('[name="title"]');
  const linkEl = $('[name="link"]');

  function renderSteps() {
    $('[data-bind="steps"]').innerHTML = STEPS.map((st, i) => {
      const d = draft.steps[st.key];
      return `<button type="button" class="row step-row ${d ? 'done' : ''}" data-step="${st.key}" aria-pressed="${d ? 'true' : 'false'}">
        <span class="step-check">${d ? I.check : i + 1}</span>
        <span class="row-main"><span class="row-title">${esc(st.label)}</span><span class="row-sub">${d ? `Xong ${shortDate(d)}` : 'Chưa'}</span></span>
      </button>`;
    }).join('');
  }
  function renderMeta() {
    $('[data-bind="minutes"]').textContent = draft.minutes ? `${draft.minutes} phút` : 'Chưa nhập';
    const href = safeLink(linkEl.value);
    $('[data-bind="open"]').innerHTML = href
      ? `<a class="btn soft small" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${I.play} Mở video</a>`
      : linkEl.value.trim()
        ? '<span class="hint">Link chưa hợp lệ — chỉ nhận link http/https.</span>'
        : '';
  }
  renderSteps();
  renderMeta();
  linkEl.addEventListener('input', renderMeta);
  if (!video) setTimeout(() => titleEl.focus(), 350);

  s.body.addEventListener('click', async (e) => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const k = step.dataset.step;
      draft.steps[k] = draft.steps[k] ? null : today;
      renderSteps();
      return;
    }
    const act2 = e.target.closest('[data-act]')?.dataset.act;
    if (act2 === 'minutes') {
      const v = await pickNumber({ title: 'Độ dài video', value: draft.minutes || null, max: 600, unit: 'phút', hint: 'Nên chọn video 3–8 phút, có phụ đề chuẩn.' });
      if (v != null) {
        draft.minutes = v;
        renderMeta();
      }
    } else if (act2 === 'delete') {
      const ok = await confirmDialog({ title: 'Xoá video này?', message: 'Ghi chú phân tích của video cũng bị xoá.', confirmText: 'Xoá', destructive: true });
      if (!ok) return;
      const removed = await deleteVideo(video.id);
      s.close();
      if (removed) toast('Đã xoá video', { action: 'Hoàn tác', onAction: () => saveVideo(removed) });
    } else if (act2 === 'save') {
      const title = cleanText(titleEl.value, 120);
      if (!title) {
        toast('Nhập tên video trước đã', { type: 'warn' });
        titleEl.focus();
        return;
      }
      const link = safeLink(linkEl.value);
      if (link === null) {
        toast('Link không hợp lệ — chỉ nhận link http/https', { type: 'error' });
        return;
      }
      try {
        const saved = await saveVideo({
          id: video?.id,
          createdAt: video?.createdAt,
          activityId: act.id,
          title,
          link,
          minutes: draft.minutes,
          steps: draft.steps,
          notes: $('[name="notes"]').value,
        });
        s.close();
        toast(saved.doneDate && !video?.doneDate ? 'Xong video — đã tính vào mục tiêu tuần 🎧' : video ? 'Đã lưu' : 'Đã thêm video');
      } catch (err) {
        toast(err?.message || 'Không lưu được', { type: 'error' });
      }
    }
  });
  return s;
}
