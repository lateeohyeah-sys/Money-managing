// Gói Cổ Hoặc Tử thành MỘT file HTML (CSS + JS viết thẳng vào trang) để đăng thành artifact trên claude.ai.
// Bản này không có service worker và tải font từ Google Fonts; bản cài như app (index.html) vẫn là bản chính.
// Chạy: node tools/build-artifact.mjs [đường-dẫn-ra]   (mặc định: dist/nhan-vat.html)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { serifGlyphs } from './glyphs.mjs';
import { CHARACTERS } from '../js/data/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

// Các file nhân vật lấy đúng theo các dòng import trong js/data/index.js, để thêm file mới không bị sót.
const CHARACTER_FILES = [...read('js/data/index.js').matchAll(/^import\s[^;]*from\s+'\.\/([\w-]+\.js)';$/gm)].map(
  (m) => `js/data/${m[1]}`,
);

// Thứ tự theo phụ thuộc: dữ liệu → tiện ích → giao diện.
export const MODULES = [
  ...CHARACTER_FILES,
  'js/data/index.js',
  'js/data/the-gioi.js',
  'js/version.js',
  'js/images.js',
  'js/main.js',
];

export function artifactScript(modules = MODULES) {
  return modules.map((p) => {
    const src = read(p)
      .replace(/^import\s[^;]*;\s*$/gm, '')
      .replace(/^export\s+(?=(?:const|let|function|async function|class)\b)/gm, '');
    if (/^\s*(import|export)\s/m.test(src)) throw new Error(`${p}: còn import/export chưa gỡ`);
    return `// ---- ${p} ----\n${src.trim()}\n`;
  }).join('\n');
}

export function buildArtifact() {
  const html = read('index.html');
  const body = html
    .slice(html.indexOf('<body>') + 6, html.indexOf('</body>'))
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
    .trim();
  const css = read('css/app.css').replace(/\/\* @font-face:start[\s\S]*?@font-face:end \*\/\n?/, '');
  const han = encodeURIComponent(serifGlyphs().join(''));
  const search = `Sổ tay nhân vật truyện tranh Cổ Hoặc Tử (古惑仔, Teddy Boy) của Ngưu Lão: ${CHARACTERS.length} nhân vật với áp phích chữ, tiểu sử dài theo bản truyện có mục lục từng chặng, quan hệ giữa các nhân vật, dòng thời gian các mốc lớn và từ lóng giang hồ. Mỗi tiểu sử có thêm bản kể lại bằng tiếng Nhật, giọng như kể chuyện cho bạn bè nghe. Có thể tự thêm ảnh cho từng nhân vật; ảnh chỉ lưu trên máy.`;
  return `<!DOCTYPE html>
<html lang="vi" data-app="co-hoac-tu-artifact">
<head>
<meta charset="utf-8">
<title>Nhân vật Cổ Hoặc Tử</title>
<meta name="claude:search" content="${search}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@900&display=swap&text=${han}">
<style>
${css}
</style>
</head>
<body>
${body}
<script>
{
${artifactScript()}
}
</script>
</body>
</html>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = resolve(process.argv[2] || join(root, 'dist/nhan-vat.html'));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buildArtifact());
  console.log('✓', out);
}
