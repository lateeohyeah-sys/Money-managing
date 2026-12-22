// Cắt font để app chạy ngoại tuyến mà không tải font từ ngoài.
// Nguồn: gói npm @fontsource (đều giấy phép SIL OFL 1.1)
//   npm i @fontsource/zen-maru-gothic @fontsource/yuji-syuku @fontsource/be-vietnam-pro
// Cần Python có fonttools và brotli.
// Chạy: PYTHON=python3 node karuta/tools/make-fonts.mjs <đường dẫn node_modules/@fontsource>
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { brushGlyphs, textGlyphs } from './glyphs.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
const src = process.argv[2];
if (!src) {
  console.error('Dùng: node karuta/tools/make-fonts.mjs <node_modules/@fontsource>');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'karuta-fonts-'));

function cut(from, to, glyphs) {
  const list = join(tmp, `${to}.txt`);
  writeFileSync(list, glyphs.join(''));
  execFileSync(process.env.PYTHON || 'python3', ['-m', 'fontTools.subset', join(src, from), `--text-file=${list}`, '--flavor=woff2', '--layout-features=*', '--no-hinting', '--name-IDs=*', `--output-file=${join(out, to)}`], { stdio: 'inherit' });
}

cut('zen-maru-gothic/files/zen-maru-gothic-japanese-500-normal.woff2', 'ja-500.woff2', textGlyphs());
cut('zen-maru-gothic/files/zen-maru-gothic-japanese-700-normal.woff2', 'ja-700.woff2', textGlyphs());
cut('yuji-syuku/files/yuji-syuku-japanese-400-normal.woff2', 'but-long.woff2', brushGlyphs());
for (const w of [400, 600, 800]) {
  for (const [part, name] of [['latin', 'la'], ['vietnamese', 'vi']]) copyFileSync(join(src, `be-vietnam-pro/files/be-vietnam-pro-${part}-${w}-normal.woff2`), join(out, `${name}-${w}.woff2`));
}
for (const [dir, name] of [['zen-maru-gothic', 'ZenMaruGothic'], ['yuji-syuku', 'YujiSyuku'], ['be-vietnam-pro', 'BeVietnamPro']]) copyFileSync(join(src, dir, 'LICENSE'), join(out, `OFL-${name}.txt`));

for (const f of ['ja-500', 'ja-700', 'but-long', 'la-400', 'la-600', 'la-800', 'vi-400', 'vi-600', 'vi-800']) console.log('✓', f, Math.round(statSync(join(out, `${f}.woff2`)).size / 1024), 'KB');
