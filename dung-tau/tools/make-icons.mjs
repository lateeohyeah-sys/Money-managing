// Tạo icons/favicon.svg và các icon PNG bằng Chromium có sẵn (Playwright). Chạy: node tools/make-icons.mjs
// Biểu tượng: đầu tàu nhìn thẳng, dải vàng tuyến Yūrakuchō, bảng ga cuối kiểu LED hiện dấu ✓ (đúng tàu).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = ({ rounded = false, scale = 1 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="#0f3a66"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <path d="M150 404h40l-34 52h-40zM322 404h40l34 52h-40z" fill="#9fb4c9"/>
    <path d="M146 64h220a46 46 0 0 1 46 46v244a56 56 0 0 1-56 56H156a56 56 0 0 1-56-56V110a46 46 0 0 1 46-46z" fill="#fff"/>
    <rect x="136" y="92" width="240" height="92" rx="16" fill="#0c0f13"/>
    <path d="M206 138l34 32 66-60" fill="none" stroke="#ffb234" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M136 204h108v86H148a12 12 0 0 1-12-12zM268 204h108v74a12 12 0 0 1-12 12h-96z" fill="#23405c"/>
    <path d="M100 312h312v30H100z" fill="#c1a470"/>
    <circle cx="156" cy="374" r="17" fill="#ffb234"/><circle cx="356" cy="374" r="17" fill="#ffb234"/>
  </g>
</svg>
`;
writeFileSync(join(root, 'icons/favicon.svg'), svg({ rounded: true }));
const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch();
for (const [name, size, scale] of [['icon-180.png', 180, 1], ['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable-512.png', 512, 0.78]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0">${svg({ scale }).replace('<svg ', `<svg style="display:block" width="${size}" height="${size}" `)}</body>`);
  await page.screenshot({ path: join(root, 'icons', name) }); await page.close();
}
await browser.close(); console.log('✓ icons');
