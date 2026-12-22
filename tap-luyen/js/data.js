// Sao lưu, khôi phục, xuất CSV, xoá dữ liệu — các thao tác có hỏi xác nhận.

import { state, snapshot, setSettings, replaceAll, clearAll } from './store.js';
import { buildBackup, parseBackupText, toCSV, saveFile, MAX_FILE_BYTES } from './backup.js';
import { toast, confirmDialog, alertDialog } from './ui.js';
import { todayKey, fullDate } from './util.js';
import { applyTheme } from './theme.js';

export async function backupNow() {
  try {
    const data = JSON.stringify(buildBackup(snapshot()), null, 1);
    const r = await saveFile(`so-tap-sao-luu-${todayKey()}.json`, data, 'application/json');
    if (r === 'cancelled') return;
    await setSettings({ lastBackupAt: new Date().toISOString() });
    toast(r === 'shared' ? 'Đã tạo bản sao lưu — nhớ chọn "Lưu vào Tệp"' : 'Đã tải bản sao lưu');
  } catch (e) {
    console.error(e);
    toast('Không tạo được bản sao lưu', { type: 'error' });
  }
}

export async function exportCSV() {
  if (!state.logs.length && !state.days.some((d) => Object.keys(d.work || {}).length)) return toast('Chưa có dữ liệu để xuất');
  const r = await saveFile(`so-tap-nhat-ky-${todayKey()}.csv`, toCSV(snapshot()), 'text/csv');
  if (r !== 'cancelled') toast('Đã xuất CSV (mở được bằng Numbers / Excel)');
}

// Trên iPhone (nhất là khi mở từ màn hình chính), ô chọn file không gắn vào trang có thể bị
// trình duyệt dọn mất trong lúc bảng chọn file đang mở → chọn xong mà app không nhận được file.
// Vì vậy gắn ô vào trang, giữ tham chiếu đến khi có kết quả rồi mới gỡ ra.
let fileInput = null;

function pickFile() {
  return new Promise((resolve) => {
    fileInput?.remove();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    let done = false;
    const finish = (file) => {
      if (done) return;
      done = true;
      input.remove();
      if (fileInput === input) fileInput = null;
      resolve(file);
    };
    const picked = () => finish(input.files?.[0] || null);
    input.addEventListener('change', picked);
    input.addEventListener('input', picked);
    input.addEventListener('cancel', () => finish(null));
    document.body.appendChild(input);
    fileInput = input;
    input.click();
  });
}

export async function restore() {
  const file = await pickFile();
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) return alertDialog('File quá lớn', 'File vượt quá 10 MB — có thể không phải bản sao lưu của Sổ Tập.');
  let text;
  try {
    text = await file.text();
  } catch {
    return alertDialog('Không đọc được file', 'Hãy thử lại hoặc chọn file khác.');
  }
  const r = parseBackupText(text);
  if (!r.ok) {
    return alertDialog('File không hợp lệ', `Dữ liệu chưa được thay đổi.\n\n${r.errors.slice(0, 6).join('\n')}${r.errors.length > 6 ? '\n…' : ''}`);
  }
  const s = r.summary;
  const ok = await confirmDialog({
    title: 'Khôi phục bản sao lưu?',
    message:
      `${s.exportedAt ? `Tạo lúc: ${new Date(s.exportedAt).toLocaleString('vi-VN')}\n` : ''}` +
      `${s.logs} bản ghi${s.from ? ` (${fullDate(s.from)} – ${fullDate(s.to)})` : ''} · ${s.activities} bài tập${s.days ? ` · ${s.days} ngày của lịch tập` : ''}\n` +
      `${s.upgraded ? 'Bản sao lưu từ bản cũ: được chuyển sang dạng mới (hop và HSPU theo lịch tập, video nghe 30/tuần…). Lịch tập đang dùng trên máy được giữ.\n' : ''}\n` +
      `TOÀN BỘ dữ liệu hiện tại (${state.logs.length} bản ghi) sẽ bị thay thế.`,
    confirmText: 'Khôi phục',
    destructive: true,
  });
  if (!ok) return;
  try {
    await replaceAll(r.data);
    applyTheme();
    toast(`Đã khôi phục ${s.logs} bản ghi`);
  } catch (e) {
    console.error(e);
    alertDialog('Khôi phục thất bại', 'Dữ liệu cũ vẫn được giữ nguyên. ' + (e?.message || ''));
  }
}

export async function wipe() {
  const ok1 = await confirmDialog({
    title: 'Xoá toàn bộ dữ liệu?',
    message: `Sẽ xoá vĩnh viễn ${state.logs.length} bản ghi và mục tiêu đã chỉnh trên máy này. Không thể hoàn tác.\n\nNên sao lưu trước khi xoá.`,
    confirmText: 'Tiếp tục',
    destructive: true,
  });
  if (!ok1) return;
  const ok2 = await confirmDialog({
    title: 'Xác nhận lần cuối',
    message: 'Gõ chữ XOA để xoá toàn bộ dữ liệu.',
    requireText: 'XOA',
    confirmText: 'Xoá vĩnh viễn',
    destructive: true,
  });
  if (!ok2) return;
  await clearAll();
  applyTheme();
  toast('Đã xoá toàn bộ dữ liệu');
}
