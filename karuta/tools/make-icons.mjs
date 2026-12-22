// Tạo icons/favicon.svg và các icon PNG bằng Chromium có sẵn (Playwright).
// Biểu tượng: một lá karuta nghiêng trên nền xanh mực của PDF, chữ 仕 viết bút lông, con dấu son かるた.
// Nét chữ lấy từ fonts/but-long.woff2 (Yuji Syuku, SIL OFL) và đổi thành đường vẽ nên SVG không cần font.
// Cần Python có fonttools + brotli. Chạy: PYTHON=python3 node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const py = `
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1])
gs = f.getGlyphSet(); cmap = f.getBestCmap()
out = {}
for ch in sys.argv[2]:
    g = gs[cmap[ord(ch)]]
    pen = SVGPathPen(gs); g.draw(pen)
    b = BoundsPen(gs); g.draw(b)
    out[ch] = [pen.getCommands(), b.bounds]
print(json.dumps(out))
`;
const glyph = JSON.parse(execFileSync(process.env.PYTHON || 'python3', ['-I', '-c', py, join(root, 'fonts/but-long.woff2'), '仕か'], { encoding: 'utf8' }));

/** Đặt một chữ sao cho tâm nét nằm đúng (cx, cy), cạnh lớn nhất bằng size. */
function put(ch, cx, cy, size) {
  const [d, [x0, y0, x1, y1]] = glyph[ch];
  const k = size / Math.max(x1 - x0, y1 - y0);
  return `<path transform="translate(${(cx - (k * (x0 + x1)) / 2).toFixed(2)} ${(cy + (k * (y0 + y1)) / 2).toFixed(2)}) scale(${k.toFixed(4)} ${(-k).toFixed(4)})" d="${d}"/>`;
}

function iconSVG({ rounded = false, scale = 1 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="#21356b"/>
  <g transform="translate(256 256) scale(${scale}) rotate(-7) translate(-256 -256)">
    <rect x="102" y="58" width="308" height="396" rx="30" fill="#2c5f47"/>
    <rect x="118" y="74" width="276" height="364" rx="18" fill="#fffdf6"/>
    <g fill="#1b2240">${put('仕', 250, 232, 236)}</g>
    <circle cx="352" cy="394" r="66" fill="#d8432b"/>
    <g fill="#fffdf6">${put('か', 352, 394, 72)}</g>
  </g>
</svg>
`;
}

writeFileSync(join(root, 'icons/favicon.svg'), iconSVG({ rounded: true }));
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // dùng bản Playwright cài sẵn trên máy
const browser = await chromium.launch();
for (const [name, size, scale] of [['icon-180.png', 180, 1.04], ['icon-192.png', 192, 1.04], ['icon-512.png', 512, 1.04], ['icon-maskable-512.png', 512, 0.8]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0">${iconSVG({ scale }).replace('<svg ', `<svg style="display:block" width="${size}" height="${size}" `)}</body>`);
  await page.screenshot({ path: join(root, 'icons', name) });
  await page.close();
}
await browser.close();
console.log('✓ icons');
