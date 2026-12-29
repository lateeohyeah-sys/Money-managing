// Khoá các lịch đi chơi thành data/lich.json: chỉ có chữ đã mã hoá, ai có mã 16 số mới mở được trong app.
// Lịch thật để NGOÀI kho mã (kho này ai cũng xem được). Dùng: node tools/khoa-lich.mjs <thư mục có *.json> — mỗi tệp là một lịch có thêm trường "code".
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { cleanTrip, digits, keyOf, unlock } from '../js/trip.js';

const dir = process.argv[2], out = new URL('../data/lich.json', import.meta.url), b64 = b => Buffer.from(b).toString('base64'), it = 1000000, plans = [];
for (const f of dir ? readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []) {
  const { code, ...x } = JSON.parse(readFileSync(join(dir, f), 'utf8')), T = cleanTrip(x); if (!T || digits(code).length !== 16) throw new Error(`${f}: lịch hoặc mã không hợp lệ`);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  plans.push({ salt: b64(salt), it, iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(code, salt, it, 'encrypt'), gzipSync(JSON.stringify(T)))) });
  if (JSON.stringify((await unlock({ plans }, code)).days) !== JSON.stringify(T.days)) throw new Error(`${f}: mở lại không khớp`);
}
writeFileSync(out, JSON.stringify({ v: 1, plans }) + '\n'); console.log(`data/lich.json: ${plans.length} lịch`);
