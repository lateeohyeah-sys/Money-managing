// Luồng phụ: giữ toàn bộ giờ tàu, giá vé, chỉ mục địa điểm và tính toán, để màn hình không bao giờ bị khựng.
import { Core } from './engine/core.js';

const base = new URL('../', import.meta.url);
async function file(path, optional) {
  const r = await fetch(new URL(path, base)).catch(() => null);
  if (!r || !r.ok) { if (optional) return null; throw new Error(`không tải được ${path}`); }
  return r.arrayBuffer();
}
// Dịch vụ ngoài duy nhất gọi từ đây: tìm địa chỉ của 国土地理院, và chỉ khi giao diện cho phép.
async function json(url) { const c = new AbortController(), t = setTimeout(() => c.abort(), 4500); try { const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? await r.json() : null; } finally { clearTimeout(t); } }

const core = new Core({ file, json });
let ready = null;
const API = new Set(['info', 'quick', 'find', 'near', 'place', 'plan', 'board', 'took', 'track', 'network', 'passLines', 'zone', 'direct', 'timetable', 'coverage', 'walk', 'station', 'staOf', 'who']);

self.onmessage = async ({ data: { id, m, a } }) => {
  try {
    ready ||= core.init().catch(e => { ready = null; throw e; }); const info = await ready;
    if (m !== 'init' && !API.has(m)) throw new Error('không có lệnh ' + m);
    self.postMessage({ id, r: m === 'init' ? info : await core[m](...a) });
  } catch (e) { self.postMessage({ id, e: String(e?.message || e) }); }
};
