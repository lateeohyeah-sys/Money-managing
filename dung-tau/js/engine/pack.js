// Đọc gói nhị phân do pipeline tạo: [độ dài][JSON đầu mục][mảng số], nén gzip.
const TYPES = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array, i32: Int32Array, f32: Float32Array };

export function parsePack(buf) {
  const dv = new DataView(buf), n = dv.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const out = { meta: head.meta }, base = 4 + n;
  for (const [k, t, off, len] of head.arrays) out[k] = new TYPES[t](buf, base + off, len);
  return out;
}

export async function gunzip(buf) {
  const b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf; // máy chủ đã giải nén hộ
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt quá cũ: thiếu DecompressionStream (cần iOS 16.4+ / Chrome 80+)');
  return new Response(new Response(buf).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export const readPack = async buf => parsePack(await gunzip(buf));
