// Giữ tiến độ đang dùng trong bộ nhớ, ghi xuống máy sau mỗi thay đổi, và gộp với bản trong Claude nếu có.
import { cloud, inClaude, local, persist } from './platform.js';
import { cleanState, dropPractice, emptyState, mergeStates } from './state.js';

const KEY = 'tien-do';
let st = emptyState();
let writeCloud = null;
let timer = null;
let cloudTimer = null;
let failed = false;
let link = 'none';
const subs = new Set();

export const state = () => st;
/** Nghe khi dữ liệu đổi từ bên ngoài (máy khác, khôi phục): giao diện cần vẽ lại. */
export const onChange = (fn) => (subs.add(fn), () => subs.delete(fn));
const tell = () => subs.forEach((fn) => fn());
/** Nơi cất theo tài khoản Claude: 'none' không có · 'wait' đang nối · 'on' đã nối. */
export const cloudLink = () => link;

export async function load() {
  const [a = emptyState(), b] = (await local.copies(KEY)).map(cleanState);
  const apart = b && a.at !== b.at; // lần trước một nơi không ghi được
  st = apart ? mergeStates(a, b) : a;
  dropPractice(st);
  if (apart) writeLocal();
  link = inClaude() ? 'wait' : 'none';
  // Không chờ: bản trong Claude có thể tới sau vài giây, lúc đó mới gộp
  cloud((remote) => {
    const other = remote?.json ? cleanState(safeParse(remote.json)) : null;
    if (other && (other.at === st.at || other.at === sentAt)) return; // chính bản mình vừa ghi dội về
    if (other && other.at) {
      const before = JSON.stringify(st);
      const merged = mergeStates(st, other);
      const same = JSON.stringify(merged) === before;
      st = merged;
      if (!same) {
        writeLocal();
        tell();
      }
      if (JSON.stringify(merged) !== JSON.stringify(other)) queueCloud(0);
    } else if (st.at) {
      queueCloud(0);
    }
  }).then((w) => {
    writeCloud = w;
    link = w ? 'on' : 'none';
    if (w && st.at) queueCloud(1500);
  });
  return st;
}

function safeParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

async function writeLocal(leaving = false) {
  clearTimeout(timer);
  timer = null;
  const ok = await local.set(KEY, structuredClone(st), leaving);
  if (!ok && link === 'none' && !failed) {
    failed = true;
    window.dispatchEvent(new CustomEvent('karuta-save-failed'));
  }
}

let sentAt = 0; // `at` của bản gửi vào Claude gần nhất
let cloudDue = 0;
/** Hẹn ghi vào Claude sau `ms`. Đang có hẹn muộn hơn thì kéo lên, đang có hẹn sớm hơn thì thôi. */
function queueCloud(ms = 6000) {
  const due = Date.now() + ms;
  if (cloudTimer) {
    if (due >= cloudDue) return;
    clearTimeout(cloudTimer);
  }
  cloudDue = due;
  cloudTimer = setTimeout(async () => {
    cloudTimer = null;
    if (!writeCloud || st.at === sentAt) return;
    const before = sentAt;
    sentAt = st.at;
    // Cất nguyên khối dưới dạng chữ: đọc ghi một lần là đủ, không lo khoá là số
    if (await writeCloud({ json: JSON.stringify(st), at: st.at })) return;
    sentAt = before;
    queueCloud(15000);
  }, ms);
}

/** Gọi sau mỗi thay đổi. */
export function save() {
  st.at = Date.now();
  if (!timer) timer = setTimeout(() => writeLocal(), 250);
  queueCloud();
}

/** Ghi ngay (sắp rời trang, vừa xong một lượt). */
export function flush(leaving = false) {
  if (timer) writeLocal(leaving);
  if (writeCloud && st.at !== sentAt) queueCloud(0);
}

/** Thay toàn bộ (khôi phục, học lại từ đầu). */
export function replace(next) {
  st = cleanState(next);
  save();
  flush();
  tell();
}

export function start() {
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  window.addEventListener('pagehide', () => flush(true));
  persist();
}
