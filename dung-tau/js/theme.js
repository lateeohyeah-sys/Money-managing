// Sáng/tối: theo máy hoặc chọn tay. Đổi cả màu thanh trạng thái của điện thoại.
import { S } from './store.js';
export function applyTheme() {
  const r = document.documentElement; if (S.theme === 'auto') delete r.dataset.theme; else r.dataset.theme = S.theme;
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) { const d = S.theme === 'auto' ? m.media.includes('dark') : S.theme === 'dark'; m.content = d ? '#0d1116' : '#eef0f3'; }
}
