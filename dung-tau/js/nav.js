// Đi lại giữa các màn hình bằng phần #… của địa chỉ, để nút/vuốt quay lại của điện thoại chạy đúng.
export const nav = { redraw() {}, depth: 0, pushed: true }; // pushed: màn hình này vừa được mở tới (không phải quay lại)
export const url = (view, p = {}) => { const s = Object.entries(p).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => `${k}=${k === 'q' ? v : encodeURIComponent(v)}`).join('&'); return `#/${view}${s ? '?' + s : ''}`; };
/** replace: thay màn hình đang mở (true: giữ chỗ đang cuộn; 'top': về đầu trang). */
export function go(view, p, replace) { const u = url(view, p); if (replace) { history.replaceState({ d: nav.depth }, '', u); nav.redraw(replace === 'top'); } else { nav.depth++; history.pushState({ d: nav.depth }, '', u); nav.redraw(true); } }
export function back(n) { const k = n > 1 ? n : 1; if ((history.state?.d || 0) >= k) history.go(-k); else go('', {}, true); }
export function here() { const m = location.hash.match(/^#\/([a-z]*)\??(.*)$/); const p = {}; if (m) for (const kv of m[2].split('&')) { const i = kv.indexOf('='); if (i > 0) { try { p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch { /* địa chỉ hỏng */ } } } return { view: m ? m[1] : '', p }; }
