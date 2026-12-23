// Điểm vào của Đúng Tàu.
// App nằm trong thư mục con của Ví Yên (cùng địa chỉ web). Ví Yên bản cũ chưa biết thư mục này và có thể trả lời thay
// bằng giao diện của nó. Khi đó trang hiện ra thiếu data-app="dung-tau": cài service worker riêng rồi tải lại.
const KEY = 'dung-tau-shell-fix', TITLE = 'Đúng Tàu';

if (document.documentElement.dataset.app === 'dung-tau') {
  try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
  import('./main.js').then(m => m.boot()).catch(e => { console.error(e); message('Không mở được Đúng Tàu', 'Kiểm tra kết nối mạng rồi mở lại trang.'); });
} else recoverShell();

function message(title, text) { const box = document.createElement('div'), h = document.createElement('h1'), p = document.createElement('p'); box.className = 'boot'; h.textContent = title; p.textContent = text; box.append(h, p); document.body.replaceChildren(box); }
function waitActive(reg, ms) {
  return new Promise(resolve => {
    if (reg.active) return resolve(true); const w = reg.installing || reg.waiting; if (!w) return resolve(false); const t = setTimeout(() => resolve(false), ms);
    w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') { clearTimeout(t); resolve(w.state === 'activated'); } });
  });
}
async function recoverShell() {
  document.title = TITLE; message('Đang mở Đúng Tàu…', 'Chờ một chút.'); let tries = 0;
  try { tries = Number(sessionStorage.getItem(KEY)) || 0; sessionStorage.setItem(KEY, String(tries + 1)); } catch { /* bỏ qua */ }
  if (tries >= 3 || !('serviceWorker' in navigator)) { message('Chưa mở được Đúng Tàu', 'Trang này đang bị bản cũ của Ví Yên giữ lại. Mở Ví Yên, bấm "Cập nhật" khi được hỏi (hoặc tắt hẳn Ví Yên rồi mở lại), sau đó mở lại trang này.'); return; }
  try { const parent = await navigator.serviceWorker.getRegistration(new URL('../../', import.meta.url).href); parent?.waiting?.postMessage('skipWaiting'); } catch { /* bỏ qua */ }
  try { const reg = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url).href); await waitActive(reg, 12000); } catch (e) { console.warn('SW', e); }
  location.reload();
}
