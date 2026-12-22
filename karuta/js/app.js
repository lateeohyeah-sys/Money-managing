// Điểm vào của Karuta công sở.
//
// App nằm trong thư mục con của Ví Yên (cùng địa chỉ web). Ví Yên bản cũ không biết thư mục này và có thể trả
// lời thay bằng giao diện của nó đã lưu sẵn. Khi đó trang hiện ra không phải của Karuta (thiếu
// data-app="karuta"): cài service worker riêng rồi tải lại trang.

const KEY = 'karuta-shell-fix';
const TITLE = 'Karuta công sở';

if (document.documentElement.dataset.app === 'karuta') {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* bỏ qua */
  }
  import('./main.js')
    .then((m) => m.boot())
    .catch((e) => {
      console.error(e);
      message('Không mở được Karuta công sở', 'Kiểm tra kết nối mạng rồi mở lại trang.');
    });
} else {
  recoverShell();
}

function message(title, text) {
  const box = document.createElement('div');
  box.className = 'boot';
  const h = document.createElement('h1');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = text;
  box.append(h, p);
  document.body.replaceChildren(box);
}

function waitActive(reg, ms) {
  return new Promise((resolve) => {
    if (reg.active) return resolve(true);
    const w = reg.installing || reg.waiting;
    if (!w) return resolve(false);
    const t = setTimeout(() => resolve(false), ms);
    w.addEventListener('statechange', () => {
      if (w.state === 'activated' || w.state === 'redundant') {
        clearTimeout(t);
        resolve(w.state === 'activated');
      }
    });
  });
}

async function recoverShell() {
  document.title = TITLE;
  message('Đang mở Karuta công sở…', 'Chờ một chút.');
  let tries = 0;
  try {
    tries = Number(sessionStorage.getItem(KEY)) || 0;
    sessionStorage.setItem(KEY, String(tries + 1));
  } catch {
    /* bỏ qua */
  }
  if (tries >= 3 || !('serviceWorker' in navigator)) {
    message('Chưa mở được Karuta công sở', 'Trang này đang bị bản cũ của Ví Yên giữ lại. Mở Ví Yên, bấm "Cập nhật" khi được hỏi (hoặc tắt hẳn Ví Yên rồi mở lại), sau đó mở lại trang này.');
    return;
  }
  try {
    // Ví Yên bản mới (biết nhường thư mục này) có thể đang chờ: cho nó chạy luôn.
    const parent = await navigator.serviceWorker.getRegistration(new URL('../../', import.meta.url).href);
    parent?.waiting?.postMessage('skipWaiting');
  } catch {
    /* bỏ qua */
  }
  try {
    const reg = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url).href);
    await waitActive(reg, 8000);
  } catch (e) {
    console.warn('SW', e);
  }
  location.reload();
}
