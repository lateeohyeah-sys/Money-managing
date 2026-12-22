// Chỗ duy nhất biết app đang chạy ở đâu: trang web thường (PWA) hay trang riêng trong Claude.
// Trong Claude có sẵn nơi cất dữ liệu theo từng người xem và nút lưu file; trên web thì dùng của trình duyệt.

const host = () => (typeof window !== 'undefined' && typeof window.claude?.use === 'function' ? window.claude : null);
/** Bản đóng gói cho Claude đánh dấu sẵn data-host="claude" (xem tools/build-artifact.mjs). */
export const inClaude = () => !!host() || (typeof document !== 'undefined' && document.documentElement?.dataset?.host === 'claude');

/** Đang mở trong Safari của iPhone, iPad mà chưa cài lên màn hình chính (chỉ Safari ở đó mới có navigator.standalone). */
export const inSafariTab = () => !inClaude() && navigator.standalone === false && navigator.maxTouchPoints > 0;

async function use(name) {
  try {
    return (await host()?.use(name)) || null;
  } catch {
    return null;
  }
}

// ---------- Cất trên máy ----------

const DB = 'karuta';
let dbp = null;
function idb() {
  dbp ||= new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('blocked'));
  });
  return dbp;
}
const tx = async (mode, fn) => {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const t = db.transaction('kv', mode);
    const r = fn(t.objectStore('kv'));
    t.oncomplete = () => resolve(r.result);
    t.onabort = t.onerror = () => reject(t.error);
  });
};

export const local = {
  async get(key) {
    try {
      const v = await tx('readonly', (s) => s.get(key));
      if (v !== undefined) return v;
    } catch {
      /* thử cách khác bên dưới */
    }
    try {
      return JSON.parse(localStorage.getItem(`${DB}-${key}`)) ?? undefined;
    } catch {
      return undefined;
    }
  },
  /** true nếu đã cất được. */
  async set(key, value) {
    try {
      await tx('readwrite', (s) => s.put(value, key));
      return true;
    } catch {
      /* thử cách khác bên dưới */
    }
    try {
      localStorage.setItem(`${DB}-${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};

/** Xin trình duyệt đừng tự xoá dữ liệu khi máy đầy. */
export async function persist() {
  try {
    if (!(await navigator.storage?.persisted?.())) await navigator.storage?.persist?.();
  } catch {
    /* không sao */
  }
}

// ---------- Cất trong Claude (theo từng người, thấy trên mọi máy) ----------

/**
 * Nối với nơi cất của Claude. onData(dữ liệu | null) chạy khi đã biết chắc trong đó có gì và mỗi khi máy khác ghi.
 * Trả về hàm ghi (nhận dữ liệu, trả Promise<boolean>) hoặc null nếu không dùng được.
 */
export async function cloud(onData) {
  const [db, user] = await Promise.all([use('db'), use('user')]);
  const id = await user?.id();
  if (!db || !id) return null;
  const doc = db.doc(`data/users/${id}/tien-do`);
  let open = false; // chưa đọc xong thì chưa được ghi, kẻo đè mất bản cũ
  let busy = false;
  let wait = null;
  doc.onSnapshot(
    (snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      open = true;
      onData(snap.exists ? snap.data() : null);
    },
    () => {
      open = false;
    },
  );
  // Mỗi lúc chỉ một lần ghi; trong lúc chờ có bản mới hơn thì chỉ giữ bản cuối
  const write = async (data) => {
    if (!open) return false;
    if (busy) {
      wait = data;
      return true;
    }
    busy = true;
    try {
      await doc.set(data);
      return true;
    } catch (e) {
      if (['revoked', 'not_granted', 'invalid_argument'].includes(e?.code)) open = false;
      return false;
    } finally {
      busy = false;
      if (wait) {
        const v = wait;
        wait = null;
        write(v);
      }
    }
  };
  return write;
}

// ---------- Lưu file, giữ màn hình sáng ----------

/** Đưa file cho người dùng. Trả về 'ok' | 'cancel' | 'fail'. */
export async function saveFile(name, text, type = 'application/json') {
  if (inClaude()) {
    const d = await use('downloads');
    if (!d) return 'fail';
    try {
      await d.save({ filename: name, data: text });
      return 'ok';
    } catch (e) {
      return e?.code === 'declined' ? 'cancel' : 'fail';
    }
  }
  const file = new File([text], name, { type });
  // iPhone: bảng chia sẻ có "Lưu vào Tệp"; máy tính thì tải xuống như thường
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'ok';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancel';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  return 'ok';
}

let lock = null;
export async function keepAwake(on) {
  if (inClaude()) return; // khung xem của Claude không cho giữ màn hình sáng
  try {
    if (on && !lock) {
      lock = await navigator.wakeLock?.request('screen');
      lock?.addEventListener('release', () => (lock = null));
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    lock = null;
  }
}
