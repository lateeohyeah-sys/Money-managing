// Giao diện sáng / tối. Mặc định: sáng (đỏ – trắng).

import { state } from './store.js';

export function applyTheme() {
  const mode = state.settings.theme || 'light';
  const root = document.documentElement;
  const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'auto' && sysDark);
  root.dataset.theme = mode;
  root.dataset.resolvedTheme = dark ? 'dark' : 'light';
}
