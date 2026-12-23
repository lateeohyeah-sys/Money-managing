"""Gói nhị phân: [4 byte độ dài JSON][JSON đầu mục][các mảng số] → gzip. Đọc lại bằng js/engine/pack.js."""
import gzip, json, io
import numpy as np
NAME = {'u1': 'u8', 'i1': 'i8', 'u2': 'u16', 'i2': 'i16', 'u4': 'u32', 'i4': 'i32', 'f4': 'f32'}

def write(path, meta, arrays):
    head = dict(meta=meta, arrays=[]); body = io.BytesIO()
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); t = a.dtype.str[1:]
        pad = (-body.tell()) % 4; body.write(b'\0' * pad)
        head['arrays'].append([k, NAME[t], body.tell(), int(a.size)]); body.write(a.astype(a.dtype.newbyteorder('<')).tobytes())
    h = json.dumps(head, ensure_ascii=False, separators=(',', ':')).encode()
    h += b' ' * ((-len(h) - 4) % 4)
    raw = len(h).to_bytes(4, 'little') + h + body.getvalue()
    with open(path, 'wb') as f:
        with gzip.GzipFile(filename='', mode='wb', fileobj=f, compresslevel=9, mtime=0) as g:
            g.write(raw)
    return len(raw)

save = write
def load(path):
    raw = gzip.open(path).read(); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4+n]); inv = {v: k for k, v in NAME.items()}
    out = {'meta': h['meta']}
    for k, t, off, ln in h['arrays']: out[k] = np.frombuffer(raw, '<' + inv[t], ln, 4 + n + off)
    return out
