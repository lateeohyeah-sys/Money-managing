// Màn hình Cài đặt: lịch tập, cách dẫn tập, bài & mục tiêu tuần, giao diện, sao lưu / khôi phục / xoá.

import { state, setSettings } from '../store.js';
import { esc, num, todayKey, diffDays, WD_SHORT, fullDate } from '../util.js';
import { isManaged } from '../model.js';
import { SESSIONS, SESSION_KEYS, NOW_VARIANTS, checkSchedule } from '../program.js';
import { openStartDate, openScheduleEditor, openTimesEditor, pickNowVariant } from '../editors.js';
import { I } from '../icons.js';
import { toast } from '../ui.js';
import { requestPersist, storageEstimate } from '../db.js';
import { APP_VERSION } from '../version.js';
import { applyTheme } from '../theme.js';
import { backupNow, restore, exportCSV, wipe } from '../data.js';
import { openEditActivity, openAddActivity } from '../activity.js';
import { openPrivacySheet } from '../docs.js';
import { acStyle, count, dayOrder } from './common.js';
import { prefsHTML, handlePrefClick, handlePrefChange } from '../trainerprefs.js';

const row = (icon, color, title, { sub = '', value = '', act = '', danger = false, chevron = true } = {}) => `
  <button type="button" class="row" data-act="${act}">
    <span class="row-icon sym" style="background:${color}">${icon}</span>
    <span class="row-main"><span class="row-title ${danger ? 'danger-text' : ''}">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>
    ${value ? `<span class="row-value">${value}</span>` : ''}
    ${chevron ? `<span class="row-chev">${I.chevron}</span>` : ''}
  </button>`;

export function renderSettings(root) {
  const st = state.settings;
  const ws = 1;
  const last = st.lastBackupAt;
  const days = last ? diffDays(last.slice(0, 10), todayKey()) : null;
  const backupSub = last ? (days === 0 ? 'Lần gần nhất: hôm nay' : `Lần gần nhất: ${days} ngày trước`) : 'Chưa sao lưu lần nào';
  const prog = st.program;
  const warn = checkSchedule(prog.schedule);
  const schedSub = SESSION_KEYS.map((t) => `${SESSIONS[t].short} ${WD_SHORT[prog.schedule[t].day]} ${prog.schedule[t].time}`).join(' · ');
  const t = prog.times;
  const acts = state.activities
    .map((a) => {
      const dd = dayOrder(ws).filter((d) => a.days.includes(d)).map((d) => WD_SHORT[d]).join(' ');
      const sub = isManaged(a) ? 'Theo lịch tập' : a.weeklyTarget ? `${count(a, a.weeklyTarget)}/tuần · ${dd || 'chưa chọn ngày'}` : 'Không đặt mục tiêu';
      return `<button type="button" class="row ${a.active ? '' : 'paused'}" data-edit="${esc(a.id)}" style="${acStyle(a)}">
        <span class="row-icon tint">${esc(a.icon)}</span>
        <span class="row-main"><span class="row-title">${esc(a.name)}</span><span class="row-sub">${a.active ? '' : 'Tạm dừng · '}${sub}</span></span>
        ${a.kind === 'reps' && !isManaged(a) ? `<span class="row-value">${num(a.perSet)}/hiệp</span>` : ''}
        <span class="row-chev">${I.chevron}</span>
      </button>`;
    })
    .join('');

  root.innerHTML = `
    <header class="top compact"><div class="top-in">
      <button type="button" class="top-back" data-go="back">${I.back}<span>Xong</span></button>
      <h1 class="title">Cài đặt</h1></div></header>
    <div class="body">
      <h4 class="group-title">Lịch tập</h4>
      <div class="group">
        ${row(I.calendar, '#e3171e', 'Tuần 1 bắt đầu', { value: esc(fullDate(prog.start)), act: 'start' })}
        ${row(I.week, '#1c1c1e', 'Giờ các buổi', { sub: esc(schedSub) + (warn.length ? ' · ⚠︎ cần xem lại' : ''), act: 'schedule' })}
        ${row(I.moon, '#8a0f1a', 'Giờ trong ngày', { sub: esc(`Dậy ${t.wake} · tàu ${t.leave} (${t.commute} phút) · làm ${t.workStart}–${t.workEnd} · ngủ ${t.bed}`), act: 'times' })}
        ${row(I.target, '#8e8e93', 'Mức hiện tại (khối 1)', { sub: esc(NOW_VARIANTS[prog.nowVariant] || ''), act: 'variant' })}
      </div>

      <h4 class="group-title">Dẫn tập</h4>
      ${prefsHTML()}

      <h4 class="group-title">Bài & mục tiêu tuần</h4>
      <div class="group">
        ${acts}
        <button type="button" class="row accent" data-act="add"><span class="row-icon sym">${I.plusSm}</span><span class="row-main"><span class="row-title">Thêm bài</span></span></button>
      </div>
      <p class="hint pad">Hop và HSPU theo từng buổi của lịch tập. Video nghe và bài tự thêm chia theo mục tiêu tuần.</p>

      <h4 class="group-title">Giao diện</h4>
      <div class="group pad-box">
        <div class="seg wide" role="radiogroup" aria-label="Giao diện">
          ${[['light', 'Sáng'], ['dark', 'Tối'], ['auto', 'Theo máy']].map(([v, l]) => `<button type="button" data-theme-opt="${v}" class="${(st.theme || 'light') === v ? 'on' : ''}" role="radio" aria-checked="${(st.theme || 'light') === v}">${l}</button>`).join('')}
        </div>
      </div>

      <h4 class="group-title">Dữ liệu</h4>
      <div class="group">
        ${row(I.download, '#e3171e', 'Sao lưu dữ liệu (JSON)', { sub: backupSub, act: 'backup' })}
        ${row(I.upload, '#1c1c1e', 'Khôi phục từ bản sao lưu', { act: 'restore' })}
        ${row(I.table, '#8e8e93', 'Xuất CSV', { sub: 'Mở bằng Numbers, Excel, Google Sheets', act: 'csv' })}
      </div>
      <p class="hint pad">Dữ liệu chỉ lưu trên máy này. Xoá app hoặc xoá dữ liệu Safari là mất — hãy sao lưu định kỳ vào Tệp / iCloud Drive.</p>

      <div class="group">
        ${row(I.shield, '#8e8e93', 'Dữ liệu & quyền riêng tư', { act: 'privacy' })}
        ${row(I.info, '#8e8e93', 'Dung lượng đã dùng', { value: '<span data-bind="usage">…</span>', act: 'usage', chevron: false })}
      </div>

      <div class="group">
        ${row(I.trash, '#e3171e', 'Xoá toàn bộ dữ liệu', { danger: true, act: 'wipe', chevron: false })}
      </div>

      <footer class="about">
        <div class="about-name">Sổ Tập <span>v${APP_VERSION}</span></div>
        <div>Không quảng cáo · Không theo dõi · Không cần tài khoản</div>
        <div>Hoạt động ngoại tuyến · Dữ liệu chỉ ở trên máy này</div>
      </footer>
    </div>`;

  storageEstimate().then((e) => {
    const el = root.querySelector('[data-bind="usage"]');
    if (el) el.textContent = e?.usage != null ? `${(e.usage / 1024 / 1024).toFixed(1)} MB` : '—';
  });

  root.onchange = (e) => handlePrefChange(e);
  root.onclick = async (e) => {
    if (handlePrefClick(e)) return;
    const th = e.target.closest('[data-theme-opt]');
    if (th) {
      await setSettings({ theme: th.dataset.themeOpt });
      applyTheme();
      return;
    }
    const ed = e.target.closest('[data-edit]');
    if (ed) return openEditActivity(ed.dataset.edit);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'add') openAddActivity();
    else if (act === 'start') openStartDate();
    else if (act === 'schedule') openScheduleEditor();
    else if (act === 'times') openTimesEditor();
    else if (act === 'variant') pickNowVariant();
    else if (act === 'backup') backupNow();
    else if (act === 'restore') restore();
    else if (act === 'csv') exportCSV();
    else if (act === 'privacy') openPrivacySheet();
    else if (act === 'wipe') wipe();
    else if (act === 'usage') {
      const persisted = await requestPersist();
      toast(persisted ? 'Trình duyệt đã cho phép lưu trữ lâu dài' : 'Trình duyệt chưa cấp lưu trữ lâu dài — hãy sao lưu thường xuyên');
    }
  };
}
