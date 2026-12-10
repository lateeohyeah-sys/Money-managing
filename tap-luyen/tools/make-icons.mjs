// Tạo icons/icon.svg, icons/favicon.svg và các icon PNG bằng Chromium có sẵn (Playwright).
// Biểu tượng: nền đỏ, vòng 7 đoạn trắng (7 ngày của tuần, 5 đoạn đã xong) và dấu tích.
// Chạy: node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const f = (n) => Math.round(n * 100) / 100;

function arcs(cx, cy, r, n, gapDeg) {
  const step = 360 / n;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a0 = ((-90 + i * step + gapDeg / 2) * Math.PI) / 180;
    const a1 = ((-90 + (i + 1) * step - gapDeg / 2) * Math.PI) / 180;
    out.push(`M${f(cx + r * Math.cos(a0))} ${f(cy + r * Math.sin(a0))}A${r} ${r} 0 0 1 ${f(cx + r * Math.cos(a1))} ${f(cy + r * Math.sin(a1))}`);
  }
  return out;
}

function iconSVG({ rounded = false } = {}) {
  const seg = arcs(256, 256, 150, 7, 19);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f2333a"/><stop offset=".5" stop-color="#e3171e"/><stop offset="1" stop-color="#a80d16"/>
    </linearGradient>
    <clipPath id="c"><rect width="512" height="512" rx="${rounded ? 112 : 0}"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <path d="M330 512L512 250V330L386 512Z" fill="#fff" opacity=".1"/>
    <path d="M412 512L512 368V424L452 512Z" fill="#fff" opacity=".08"/>
  </g>
  <g fill="none" stroke="#fff" stroke-width="36" stroke-linecap="round">
    <path d="${seg.slice(0, 5).join('')}"/>
    <path d="${seg.slice(5).join('')}" opacity=".32"/>
  </g>
  <path d="M190 262L238 308L324 212" fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
}

writeFileSync(join(root, 'icons/icon.svg'), iconSVG());
writeFileSync(join(root, 'icons/favicon.svg'), iconSVG({ rounded: true }));
console.log('✓ icon.svg, favicon.svg');

const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // dùng bản Playwright cài sẵn trên máy
const svg = iconSVG();
const sizes = [
  ['icon-180.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
];
const browser = await chromium.launch();
for (const [name, size] of sizes) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:#e3171e">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: join(root, 'icons', name), omitBackground: false });
  await page.close();
  console.log('✓', name);
}
await browser.close();
