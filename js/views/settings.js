// Màn hình Cài đặt: kế hoạch, quản lý, giao diện, sao lưu / khôi phục / xuất CSV, xoá dữ liệu.

import { state, setSettings, snapshot, replaceAll, clearAll, mergeItems, postDueRecurring, postDueCardPayments } from '../store.js';
import { esc, yen, todayKey, fullDate, diffDays } from '../util.js';
import { buildBackup, parseBackupText, parseMergeText, toCSV, saveFile, MAX_FILE_BYTES } from '../backup.js';
import { toast, confirmDialog, alertDialog } from '../ui.js';
import { requestPersist, storageEstimate } from '../db.js';
import { openPlanSheet, openAccountsSheet, openCategoriesSheet, openRulesSheet, openGoalsSheet, openPrivacySheet } from '../manage.js';
import { I } from '../icons.js';
import { APP_VERSION } from '../version.js';

const row = (icon, color, title, { sub = '', value = '', act = '', danger = false, chevron = true } = {}) => `
  <button type="button" class="row" data-act="${act}">
    <span class="row-icon sym" style="background:${color}">${icon}</span>
    <span class="row-main"><span class="row-title ${danger ? 'danger-text' : ''}">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>
    ${value ? `<span class="row-value">${value}</span>` : ''}
    ${chevron ? `<span class="row-chev">${I.chevron}</span>` : ''}
  </button>`;

export async function backupNow() {
  try {
    const data = JSON.stringify(buildBackup(snapshot()), null, 1);
    const name = `vi-yen-sao-luu-${todayKey()}.json`;
    const r = await saveFile(name, data, 'application/json');
    if (r === 'cancelled') return;
    await setSettings({ lastBackupAt: new Date().toISOString() });
    toast(r === 'shared' ? 'Đã tạo bản sao lưu — nhớ chọn "Lưu vào Tệp"' : 'Đã tải bản sao lưu');
  } catch (e) {
    console.error(e);
    toast('Không tạo được bản sao lưu', { type: 'error' });
  }
}

async function exportCSV() {
  if (!state.transactions.length) return toast('Chưa có giao dịch để xuất');
  const r = await saveFile(`vi-yen-giao-dich-${todayKey()}.csv`, toCSV(snapshot()), 'text/csv');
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

async function restore() {
  const text = await readPicked();
  if (text == null) return;
  const r = parseBackupText(text);
  // Lỡ chọn file "nhập thêm" ở mục Khôi phục: không báo lỗi mà chuyển sang gộp (không xoá gì)
  if (!r.ok && r.partial) {
    return mergeText(text, 'Đây là file nhập thêm (chỉ có một phần dữ liệu), không phải bản sao lưu đầy đủ, nên sẽ được gộp vào dữ liệu đang có thay vì khôi phục.');
  }
  if (!r.ok) {
    return alertDialog('File không hợp lệ', `Dữ liệu chưa được thay đổi.\n\n${r.errors.slice(0, 6).join('\n')}${r.errors.length > 6 ? '\n…' : ''}`);
  }
  const s = r.summary;
  const ok = await confirmDialog({
    title: 'Khôi phục bản sao lưu?',
    message:
      `${s.exportedAt ? `Tạo lúc: ${new Date(s.exportedAt).toLocaleString('vi-VN')}\n` : ''}` +
      `${s.transactions} giao dịch${s.from ? ` (${fullDate(s.from)} – ${fullDate(s.to)})` : ''}\n` +
      `${s.accounts} tài khoản · ${s.categories} danh mục · ${s.recurring} khoản định kỳ · ${s.goals} mục tiêu\n\n` +
      `TOÀN BỘ dữ liệu hiện tại (${state.transactions.length} giao dịch) sẽ bị thay thế.`,
    confirmText: 'Khôi phục',
    destructive: true,
  });
  if (!ok) return;
  try {
    await replaceAll(r.data);
    applyTheme();
    toast(`Đã khôi phục ${s.transactions} giao dịch`);
  } catch (e) {
    console.error(e);
    alertDialog('Khôi phục thất bại', 'Dữ liệu cũ vẫn được giữ nguyên. ' + (e?.message || ''));
  }
}

const FREQ_TEXT = { weekly: 'hằng tuần', monthly: 'hằng tháng', yearly: 'hằng năm' };

async function readPicked() {
  const file = await pickFile();
  if (!file) return null;
  if (file.size > MAX_FILE_BYTES) {
    alertDialog('File quá lớn', 'File vượt quá 30 MB — có thể không phải file của Ví Yên.');
    return null;
  }
  try {
    return await file.text();
  } catch {
    alertDialog('Không đọc được file', 'Hãy thử lại hoặc chọn file khác.');
    return null;
  }
}

/** Nhập thêm: gộp giao dịch/khoản định kỳ từ file vào dữ liệu đang có, không xoá gì. */
async function mergeImport() {
  const text = await readPicked();
  if (text != null) await mergeText(text);
}

async function mergeText(text, intro = '') {
  const r = parseMergeText(snapshot(), text);
  if (!r.ok) {
    return alertDialog('File không hợp lệ', `Dữ liệu chưa được thay đổi.\n\n${r.errors.slice(0, 6).join('\n')}${r.errors.length > 6 ? '\n…' : ''}`);
  }
  const { counts, newRules, removed } = r.summary;
  const NAMES = { transactions: 'giao dịch', recurring: 'khoản định kỳ', accounts: 'tài khoản', categories: 'danh mục', goals: 'mục tiêu' };
  const lines = [];
  for (const [k, label] of Object.entries(NAMES)) {
    const { added, updated } = counts[k];
    if (added || updated) lines.push(`• ${label}: ${[added && `${added} mới`, updated && `${updated} cập nhật`].filter(Boolean).join(', ')}`);
  }
  const cat = new Map(state.categories.map((c) => [c.id, c.name]));
  const ruleText = (x) => `${x.note || cat.get(x.categoryId) || 'Khoản định kỳ'} ${yen(x.amount)} ${FREQ_TEXT[x.freq]}`;
  const ruleLines = newRules.map((x) => `• ${ruleText(x)}, từ ${fullDate(x.startDate)}`);
  const rmLines = [
    ...removed.recurring.map((x) => `• Khoản định kỳ: ${ruleText(x)} (các giao dịch đã ghi vẫn giữ)`),
    ...(removed.transactions.length ? [`• ${removed.transactions.length} giao dịch`] : []),
  ];
  const ok = await confirmDialog({
    title: 'Nhập thêm từ file?',
    message:
      `${intro ? `${intro}\n\n` : ''}` +
      `${lines.join('\n')}\n` +
      `${ruleLines.length ? `\nKhoản định kỳ mới (các kỳ đã qua sẽ được ghi bù):\n${ruleLines.join('\n')}\n` : ''}` +
      `${rmLines.length ? `\nFile yêu cầu XOÁ:\n${rmLines.join('\n')}\n` : ''}` +
      `\nNgoài ra, dữ liệu bạn đang có được giữ nguyên; chỉ mục trùng mã mới được thay bằng bản trong file.`,
    confirmText: 'Nhập',
  });
  if (!ok) return;
  try {
    await mergeItems(r.items, r.remove);
    const posted = await postDueRecurring();
    const paid = await postDueCardPayments();
    const total = Object.values(counts).reduce((s2, c) => s2 + c.added + c.updated, 0);
    toast(`Đã nhập ${total} mục${posted ? ` · tự ghi ${posted} khoản định kỳ` : ''}${paid.length ? ` · ghi ${paid.length} khoản trả thẻ` : ''}`);
  } catch (e) {
    console.error(e);
    alertDialog('Nhập thất bại', 'Dữ liệu cũ vẫn được giữ nguyên. ' + (e?.message || ''));
  }
}

async function wipe() {
  const ok1 = await confirmDialog({
    title: 'Xoá toàn bộ dữ liệu?',
    message: `Sẽ xoá vĩnh viễn ${state.transactions.length} giao dịch, tài khoản, danh mục, ngân sách và mục tiêu trên máy này. Không thể hoàn tác.\n\nNên sao lưu trước khi xoá.`,
    confirmText: 'Tiếp tục',
    cancelText: 'Huỷ',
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

// ---------- Giao diện sáng / tối ----------
export function applyTheme() {
  const mode = state.settings.theme || 'auto';
  const root = document.documentElement;
  const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'auto' && sysDark);
  if (mode === 'auto') delete root.dataset.theme;
  else root.dataset.theme = mode;
  root.dataset.resolvedTheme = dark ? 'dark' : 'light';
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#000000' : '#f2f2f7'));
}

export function renderSettings(root) {
  const st = state.settings;
  const last = st.lastBackupAt;
  const days = last ? diffDays(last.slice(0, 10), todayKey()) : null;
  const backupSub = last ? (days === 0 ? 'Lần gần nhất: hôm nay' : `Lần gần nhất: ${days} ngày trước`) : 'Chưa sao lưu lần nào';
  const plan = st.expectedIncome ? `${yen(st.expectedIncome - (st.savingsTarget || 0))}/tháng` : st.savingsTarget ? `Tiết kiệm ${yen(st.savingsTarget)}` : 'Chưa đặt';
  root.innerHTML = `
    <header class="page-head"><div><h1>Cài đặt</h1></div></header>

    <div class="group">
      ${row(I.plan, '#34c759', 'Kế hoạch tháng', { sub: 'Thu nhập, tiết kiệm, ngày bắt đầu tháng', value: esc(plan), act: 'plan' })}
      ${row(I.repeat, '#ff9500', 'Khoản cố định & định kỳ', { value: String(state.recurring.length || ''), act: 'rules' })}
      ${row(I.target, '#ff2d55', 'Mục tiêu tiết kiệm', { value: String(state.goals.length || ''), act: 'goals' })}
    </div>

    <div class="group">
      ${row(I.wallet, '#007aff', 'Tài khoản', { sub: 'Tiền mặt, ngân hàng, thẻ, Suica…', value: String(state.accounts.filter((a) => !a.archived).length), act: 'accounts' })}
      ${row(I.tag, '#5856d6', 'Danh mục & ngân sách', { value: String(state.categories.filter((c) => !c.archived).length), act: 'categories' })}
    </div>

    <h4 class="group-title">Giao diện</h4>
    <div class="group pad-box">
      <div class="seg wide" role="radiogroup" aria-label="Giao diện">
        ${[['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']].map(([v, l]) => `<button type="button" data-theme-opt="${v}" class="${st.theme === v ? 'on' : ''}" role="radio" aria-checked="${st.theme === v}">${l}</button>`).join('')}
      </div>
    </div>

    <h4 class="group-title">Dữ liệu</h4>
    <div class="group">
      ${row(I.download, '#007aff', 'Sao lưu dữ liệu (JSON)', { sub: backupSub, act: 'backup' })}
      ${row(I.plus, '#5856d6', 'Nhập thêm từ file', { sub: 'Gộp vào dữ liệu đang có, không xoá gì', act: 'merge' })}
      ${row(I.upload, '#30b0c7', 'Khôi phục từ bản sao lưu', { sub: 'Thay toàn bộ dữ liệu', act: 'restore' })}
      ${row(I.table, '#34c759', 'Xuất CSV', { sub: 'Mở bằng Numbers, Excel, Google Sheets', act: 'csv' })}
    </div>
    <p class="hint pad">Dữ liệu chỉ lưu trên máy này. Nếu xoá ứng dụng hoặc xoá dữ liệu Safari, dữ liệu sẽ mất — hãy sao lưu định kỳ vào Tệp / iCloud Drive.</p>

    <div class="group">
      ${row(I.shield, '#8e8e93', 'Dữ liệu & quyền riêng tư', { act: 'privacy' })}
      ${row(I.info, '#8e8e93', 'Dung lượng đã dùng', { value: '<span data-bind="usage">…</span>', act: 'usage', chevron: false })}
    </div>

    <div class="group">
      ${row(I.trash, '#ff3b30', 'Xoá toàn bộ dữ liệu', { danger: true, act: 'wipe', chevron: false })}
    </div>

    <footer class="about">
      <div class="about-name">Ví Yên <span>v${APP_VERSION}</span></div>
      <div>Không quảng cáo · Không theo dõi · Không cần tài khoản</div>
      <div>Hoạt động ngoại tuyến · Dữ liệu chỉ ở trên máy này</div>
    </footer>`;

  storageEstimate().then((e) => {
    const el = root.querySelector('[data-bind="usage"]');
    if (!el) return;
    el.textContent = e?.usage != null ? `${(e.usage / 1024 / 1024).toFixed(1)} MB` : '—';
  });

  root.onclick = async (e) => {
    const th = e.target.closest('[data-theme-opt]');
    if (th) {
      await setSettings({ theme: th.dataset.themeOpt });
      applyTheme();
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'plan') openPlanSheet();
    else if (act === 'rules') openRulesSheet();
    else if (act === 'goals') openGoalsSheet();
    else if (act === 'accounts') openAccountsSheet();
    else if (act === 'categories') openCategoriesSheet('expense');
    else if (act === 'backup') backupNow();
    else if (act === 'restore') restore();
    else if (act === 'merge') mergeImport();
    else if (act === 'csv') exportCSV();
    else if (act === 'privacy') openPrivacySheet();
    else if (act === 'wipe') wipe();
    else if (act === 'usage') {
      const persisted = await requestPersist();
      toast(persisted ? 'Trình duyệt đã cho phép lưu trữ lâu dài' : 'Trình duyệt chưa cấp lưu trữ lâu dài — hãy sao lưu thường xuyên');
    }
  };
}
