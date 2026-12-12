// Cắt font (subset) để Cổ Hoặc Tử chạy ngoại tuyến mà không tải font từ ngoài.
// Cần Python với fonttools + brotli:  pip install fonttools brotli
// Chạy:  node tools/make-fonts.mjs <NotoSerifTC-Black.otf> <Oswald[wght].ttf>
//   NotoSerifTC-Black.otf — https://github.com/notofonts/noto-cjk (Serif/SubsetOTF/TC), giấy phép SIL OFL 1.1
//   Oswald[wght].ttf      — https://github.com/google/fonts (ofl/oswald), giấy phép SIL OFL 1.1
// Chạy lại mỗi khi thêm nhân vật có chữ Hán mới (test sẽ báo nếu thiếu).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { serifGlyphs } from './glyphs.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [serifSrc, latinSrc] = process.argv.slice(2);
if (!serifSrc || !latinSrc) {
  console.error('Dùng: node tools/make-fonts.mjs <NotoSerifTC-Black.otf> <Oswald[wght].ttf>');
  process.exit(1);
}

const glyphs = serifGlyphs();
const tmp = mkdtempSync(join(tmpdir(), 'cht-fonts-'));
const textFile = join(tmp, 'glyphs.txt');
writeFileSync(textFile, glyphs.join(''));

const run = (args) => execFileSync('pyftsubset', args, { stdio: 'inherit' });

run([
  serifSrc,
  `--text-file=${textFile}`,
  '--flavor=woff2',
  '--layout-features=*',
  '--no-hinting',
  '--name-IDs=*',
  `--output-file=${join(root, 'fonts/serif-tc.woff2')}`,
]);

// Chữ Latin có dấu tiếng Việt.
const latin = [
  'U+0020-007E', 'U+00A0-00FF', 'U+0102-0103', 'U+0110-0111', 'U+0128-0129', 'U+0168-0169',
  'U+01A0-01A1', 'U+01AF-01B0', 'U+0300-0301', 'U+0303', 'U+0309', 'U+0323', 'U+1EA0-1EF9',
  'U+2013-2014', 'U+2018-2019', 'U+201C-201D', 'U+2026', 'U+00B7',
].join(',');
run([
  latinSrc,
  `--unicodes=${latin}`,
  '--flavor=woff2',
  '--layout-features=*',
  '--no-hinting',
  '--name-IDs=*',
  `--output-file=${join(root, 'fonts/oswald.woff2')}`,
]);

writeFileSync(join(root, 'fonts/glyphs.txt'), glyphs.join('') + '\n');
for (const f of ['serif-tc.woff2', 'oswald.woff2']) {
  console.log('✓', f, Math.round(statSync(join(root, 'fonts', f)).size / 1024), 'KB');
}
console.log('✓ glyphs.txt —', glyphs.length, 'chữ Hán');
