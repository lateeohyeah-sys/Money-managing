// Ghi gói nhị phân cùng định dạng với lib/pack.py; đọc bằng js/engine/pack.js
import fs from 'node:fs';
import zlib from 'node:zlib';
const NAME = { Uint8Array: 'u8', Int8Array: 'i8', Uint16Array: 'u16', Int16Array: 'i16', Uint32Array: 'u32', Int32Array: 'i32', Float32Array: 'f32' };
export function writePack(path, meta, arrays) {
  const head = { meta, arrays: [] }; const parts = []; let off = 0;
  for (const [k, a] of Object.entries(arrays)) {
    const pad = (4 - off % 4) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
    head.arrays.push([k, NAME[a.constructor.name], off, a.length]);
    parts.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); off += a.byteLength;
  }
  let h = Buffer.from(JSON.stringify(head)); const pad = (4 - (h.length + 4) % 4) % 4; h = Buffer.concat([h, Buffer.alloc(pad, 32)]);
  const len = Buffer.alloc(4); len.writeUInt32LE(h.length);
  const raw = Buffer.concat([len, h, ...parts]); const gz = zlib.gzipSync(raw, { level: 9 });
  gz[9] = 255; // không ghi hệ điều hành → kết quả giống nhau trên mọi máy
  fs.writeFileSync(path, gz); return [raw.length, gz.length];
}
