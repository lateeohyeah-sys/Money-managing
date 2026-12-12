// Ảnh người dùng tự thêm cho từng nhân vật.
// Ảnh được thu nhỏ rồi lưu trong IndexedDB của trình duyệt — chỉ trên máy này, không gửi đi đâu.
// Nếu trình duyệt không cho mở IndexedDB (chế độ riêng tư, khung nhúng…), ảnh chỉ giữ tới khi đóng trang.

const IMG_DB_NAME = 'co-hoac-tu';
const IMG_STORE = 'images';
const IMG_MAX_SIDE = 1200;
const imgUrls = new Map(); // id → object URL
let imgDb = null;

function imgOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IMG_DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IMG_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB bị chặn'));
  });
}

function imgTx(mode, work) {
  return new Promise((resolve, reject) => {
    const t = imgDb.transaction(IMG_STORE, mode);
    const out = work(t.objectStore(IMG_STORE));
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Giao dịch bị hủy'));
  });
}

function imgSetURL(id, blob) {
  imgDropURL(id);
  imgUrls.set(id, URL.createObjectURL(blob));
}

function imgDropURL(id) {
  const old = imgUrls.get(id);
  if (old) URL.revokeObjectURL(old);
  imgUrls.delete(id);
}

export async function initImages() {
  try {
    imgDb = await imgOpen();
    const rows = [];
    await imgTx('readonly', (store) => {
      const req = store.openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (!cur) return;
        rows.push([cur.key, cur.value]);
        cur.continue();
      };
    });
    for (const [id, v] of rows) {
      if (v && v.data) imgSetURL(id, new Blob([v.data], { type: v.type || 'image/jpeg' }));
    }
  } catch (e) {
    console.warn('Ảnh: không mở được IndexedDB', e);
    imgDb = null;
  }
}

export const imageURL = (id) => imgUrls.get(id);
export const imageCount = () => imgUrls.size;
export const imagePersistent = () => imgDb !== null;

function imgLoad(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không đọc được ảnh'));
    };
    img.src = url;
  });
}

// Thu nhỏ về tối đa 1200px, xuất JPEG — đủ nét cho màn hình điện thoại, nhẹ để lưu.
async function imgShrink(file) {
  let src = null;
  let w = 0;
  let h = 0;
  try {
    src = await createImageBitmap(file, { imageOrientation: 'from-image' });
    w = src.width;
    h = src.height;
  } catch {
    src = await imgLoad(file);
    w = src.naturalWidth;
    h = src.naturalHeight;
  }
  if (!w || !h) throw new Error('Không đọc được ảnh');
  const k = Math.min(1, IMG_MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f0b0c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  if (src.close) src.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
  if (!blob) throw new Error('Không đọc được ảnh');
  return blob;
}

export async function saveImage(id, file) {
  const blob = await imgShrink(file);
  if (imgDb) {
    const data = await blob.arrayBuffer();
    try {
      await imgTx('readwrite', (store) => store.put({ type: blob.type, data, at: Date.now() }, id));
    } catch (e) {
      console.warn('Ảnh: không lưu được', e);
      imgDb = null; // vẫn hiện ảnh trong phiên này
    }
  }
  imgSetURL(id, blob);
}

export async function removeImage(id) {
  if (imgDb) await imgTx('readwrite', (store) => store.delete(id));
  imgDropURL(id);
}

export async function clearImages() {
  if (imgDb) await imgTx('readwrite', (store) => store.clear());
  for (const id of [...imgUrls.keys()]) imgDropURL(id);
}
