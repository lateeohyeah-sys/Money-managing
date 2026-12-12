// Tạo icons/icon.svg, icons/favicon.svg và các icon PNG bằng Chromium có sẵn (Playwright).
// Biểu tượng: nền đỏ của Hồng Hưng, lưới chấm in kiểu truyện tranh, chữ 古惑仔 viết dọc.
// Nét chữ lấy từ fonts/serif-tc.woff2 (Noto Serif TC, SIL OFL) và đổi thành đường vẽ,
// nên file SVG không cần font. Cần Python có fonttools + brotli.
// Chạy: node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = '古惑仔';

const py = `
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
f = TTFont(sys.argv[1])
gs = f.getGlyphSet(); cmap = f.getBestCmap()
out = []
for ch in sys.argv[2]:
    pen = SVGPathPen(gs)
    gs[cmap[ord(ch)]].draw(pen)
    out.append(pen.getCommands())
print(json.dumps(out))
`;
const paths = JSON.parse(execFileSync('python3', ['-c', py, join(root, 'fonts/serif-tc.woff2'), TEXT], { encoding: 'utf8' }));

// Mỗi chữ chiếm ô vuông 1000 đơn vị, đường cơ sở ở 880 (hộp chữ Hán của Noto CJK: -120…880).
function glyphs(size, cx, top) {
  const k = size / 1000;
  return paths
    .map((d, i) => `<path transform="translate(${cx - size / 2} ${top + i * size + 0.88 * size}) scale(${k} ${-k})" d="${d}"/>`)
    .join('');
}

function iconSVG({ rounded = false, scale = 1 } = {}) {
  const size = 132 * scale;
  const top = 256 - (size * 3) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2=".6" y2="1">
      <stop offset="0" stop-color="#d81d24"/><stop offset=".55" stop-color="#a50f16"/><stop offset="1" stop-color="#4f060a"/>
    </linearGradient>
    <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="2.4" fill="#000" opacity=".34"/>
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="1">
      <stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="m"><rect width="512" height="512" fill="url(#fade)"/></mask>
    <clipPath id="c"><rect width="512" height="512" rx="${rounded ? 112 : 0}"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <rect width="512" height="512" fill="url(#dots)" mask="url(#m)"/>
  </g>
  <g fill="#fff">${glyphs(size, 256, top)}</g>
</svg>
`;
}

writeFileSync(join(root, 'icons/icon.svg'), iconSVG());
writeFileSync(join(root, 'icons/favicon.svg'), iconSVG({ rounded: true }));
console.log('✓ icon.svg, favicon.svg');

const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // dùng bản Playwright cài sẵn trên máy
const sizes = [
  ['icon-180.png', 180, 1],
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['icon-maskable-512.png', 512, 0.78],
];
const browser = await chromium.launch();
for (const [name, size, scale] of sizes) {
  const svg = iconSVG({ scale });
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:#a50f16">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: join(root, 'icons', name), omitBackground: false });
  await page.close();
  console.log('✓', name);
}
await browser.close();
