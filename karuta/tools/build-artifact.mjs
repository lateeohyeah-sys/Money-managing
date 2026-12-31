// Dựng bản chạy như trang riêng trong Claude từ chính mã nguồn của app.
// Chạy: node karuta/tools/build-artifact.mjs <thư mục đích>
//
// Bản này khác bản trên GitHub Pages đúng ở index.html: Claude tự đặt chính sách bảo mật, không cho service worker
// và không cài lên màn hình chính, nên bỏ các thẻ đó; thêm data-host="claude" để app biết nó đang ở đâu.
// Mã, dữ liệu, hình, giọng đọc, font giữ nguyên từng byte.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');

const ABOUT =
  'Ứng dụng học 150 mẫu câu, từ tiếng Nhật công sở N1–N2 và 100 câu thoại Cổ Hoặc Tử bằng thẻ karuta có hình và giọng đọc. ' +
  'Mỗi lượt vài phút: xem thẻ, nghe rồi chạm hình, tự nhớ ra rồi chấm; app tự xếp lịch ôn lặp lại ngắt quãng, giống Anki. ' +
  'Có ván karuta đua với đối thủ, bẫy âm đọc, phân biệt từ dễ lẫn và phần nghe rảnh tay. ' +
  'Màn hình chính là một toà nhà văn phòng, mỗi thẻ đã vững là một ô cửa sổ sáng đèn.';

/** index.html của bản trong Claude. */
export function artifactHtml(html) {
  const swap = (from, to) => {
    const n = html.split(from).length - 1;
    if (n !== 1) throw new Error(`index.html: chờ đúng 1 chỗ, thấy ${n}: ${from.slice(0, 60)}`);
    html = html.replace(from, () => to);
  };
  const drop = (re) => {
    if (!re.test(html)) throw new Error(`index.html: không thấy ${re}`);
    html = html.replace(re, '');
  };
  swap('data-app="karuta"', 'data-app="karuta" data-host="claude"');
  swap('<title>Karuta công sở</title>\n', `<title>Karuta công sở</title>\n  <meta name="claude:search" content="${ABOUT}">\n`);
  swap(' Chạy ngoại tuyến.">', '">');
  drop(/ *<!-- Bảo mật:.*-->\n/);
  drop(/ *<meta http-equiv="Content-Security-Policy".*>\n/);
  drop(/( *<meta name="(apple-mobile-web-app|mobile-web-app)-.*>\n)+/);
  drop(/ *<link rel="manifest".*>\n/);
  drop(/ *<link rel="icon".*>\n/);
  drop(/ *<link rel="apple-touch-icon".*>\n/);
  return html;
}

/** Mọi file app cần khi chạy, trừ index.html (đường dẫn tính từ thư mục app). */
export function artifactFiles() {
  const walk = (dir) => readdirSync(join(APP, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
  return ['css', 'js', 'fonts', 'img', 'audio'].flatMap(walk).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) {
    console.error('Cách dùng: node karuta/tools/build-artifact.mjs <thư mục đích>');
    process.exit(2);
  }
  if (existsSync(out) && readdirSync(out).length) {
    console.error(`${out} đang có file, hãy chỉ một thư mục trống.`);
    process.exit(2);
  }
  mkdirSync(out, { recursive: true });
  const files = artifactFiles();
  for (const f of files) cpSync(join(APP, f), join(out, f));
  writeFileSync(join(out, 'index.html'), artifactHtml(readFileSync(join(APP, 'index.html'), 'utf8')));
  const size = files.reduce((a, f) => a + statSync(join(out, f)).size, 0);
  console.log(`${relative(process.cwd(), out) || out}: ${files.length + 1} file, ${(size / 1e6).toFixed(1)} MB`);
}
