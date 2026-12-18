// Lớp lưu trữ IndexedDB tối giản. Toàn bộ dữ liệu chỉ nằm trên thiết bị này.

const DB_NAME = 'so-tap'; // khác tên với Ví Yên vì hai app dùng chung địa chỉ web
const DB_VERSION = 2; // 2: thêm 'days' (Sổ Tập 2.0)
// 'videos': chỉ còn dùng để chuyển dữ liệu của bản 1.0 (mỗi video một mục) sang bản ghi đếm số lượng.
// 'days': mỗi ngày một bản ghi — bài đã tích, đau khuỷu sáng nay, ngủ ít, gắng sức, kết quả test.
export const STORES = ['activities', 'logs', 'videos', 'settings', 'days'];

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) {
          db.createObjectStore(s, { keyPath: s === 'settings' ? 'key' : 'id' });
        }
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error || new Error('Không mở được cơ sở dữ liệu'));
    req.onblocked = () => reject(new Error('Cơ sở dữ liệu đang bị khoá bởi một tab khác'));
  });
  return dbPromise;
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Giao dịch CSDL bị huỷ'));
  });
}

export async function getAll(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Ghi nhiều thao tác trong MỘT giao dịch (tất cả thành công hoặc không gì cả).
 * ops: [{store, op:'put'|'delete'|'clear', value?, key?}]
 */
export async function write(ops) {
  if (!ops.length) return;
  const db = await openDB();
  const names = [...new Set(ops.map((o) => o.store))];
  const tx = db.transaction(names, 'readwrite');
  for (const o of ops) {
    const s = tx.objectStore(o.store);
    if (o.op === 'put') s.put(o.value);
    else if (o.op === 'delete') s.delete(o.key);
    else if (o.op === 'clear') s.clear();
  }
  await done(tx);
}

export const put = (store, value) => write([{ store, op: 'put', value }]);
export const del = (store, key) => write([{ store, op: 'delete', key }]);

/** Yêu cầu trình duyệt không tự xoá dữ liệu khi thiếu dung lượng (nếu hỗ trợ). */
export async function requestPersist() {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* bỏ qua */
  }
  return false;
}

export async function storageEstimate() {
  try {
    if (navigator.storage?.estimate) return await navigator.storage.estimate();
  } catch {
    /* bỏ qua */
  }
  return null;
}
