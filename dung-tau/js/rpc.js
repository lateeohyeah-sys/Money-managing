// Gọi việc cho luồng phụ và chờ kết quả.
let w = null, n = 0, life = 0; const wait = new Map();
function start() {
  w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'dung-tau' });
  w.onmessage = ({ data }) => { const p = wait.get(data.id); if (!p) return; wait.delete(data.id); if (data.e) p[1](new Error(data.e)); else p[0](data.r); };
  w.onerror = e => { const err = new Error(e.message || 'luồng tính toán bị lỗi'); for (const [, p] of wait) p[1](err); wait.clear(); w.terminate(); w = null; life++; };
}
export const born = () => life; // luồng phụ khởi động lại thì các kết quả nó đang giữ đã mất
export const call = (m, ...a) => new Promise((ok, no) => { if (!w) start(); const id = ++n; wait.set(id, [ok, no]); w.postMessage({ id, m, a }); });
// chỉ giữ câu trả lời mới nhất (gõ chữ tới đâu tìm tới đó)
export function latest(m) { let k = 0; return async (...a) => { const i = ++k; const r = await call(m, ...a); return i === k ? r : null; }; }
