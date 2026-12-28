#!/usr/bin/env python3
"""Mạng đường đi bộ quanh mọi ga, từ các đoạn đường của Overture (gốc OpenStreetMap) → WORK/walk/*.bin cho build_walk.mjs.
Bỏ đường cao tốc, đường cấm người đi bộ, đường đang làm hoặc đã bỏ. Mọi điểm gãy của đường là một nút; cạnh dài quá 40 m thì chèn thêm nút.
Kèm chỗ đỗ thật và số tầng của từng ga×tuyến (spots.json) để tính quãng đi từ sân ra tới cửa ga."""
import json, os, time, numpy as np, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc, shapely
from lib import db as D
from lib.paths import OVERTURE, WORK
from change_times import Spots, numbers
KY = 110950; KX = np.cos(np.radians(35.7)) * 111320; CELL = 500; REACH = 3500   # m; REACH: chỉ giữ đường trong chừng này quanh một ga
cell = lambda la, lo: np.floor(la * KY / CELL).astype(np.int64) * 1000003 + np.floor(lo * KX / CELL).astype(np.int64)

def denied(col):
    """Đoạn cấm hẳn người đi bộ (cấm theo giờ, theo chiều, theo loại xe thì không tính)."""
    out = np.zeros(len(col), bool); ok = np.nonzero(pc.greater(pc.fill_null(pc.list_value_length(col), 0), 0).to_numpy(zero_copy_only=False))[0]
    for i, v in zip(ok, col.take(pa.array(ok)).to_pylist()):
        for r in v:
            w = r['when'] or {}; m = w.get('mode')
            if r['access_type'] == 'denied' and not any(w.get(k) for k in ('heading', 'vehicle', 'during', 'using', 'recognized')) and (m is None or 'foot' in m): out[i] = True
    return out

def closed(col):
    out = np.zeros(len(col), bool); ok = np.nonzero(pc.greater(pc.fill_null(pc.list_value_length(col), 0), 0).to_numpy(zero_copy_only=False))[0]
    for i, v in zip(ok, col.take(pa.array(ok)).to_pylist()): out[i] = any(x in ('is_under_construction', 'is_abandoned') for r in v for x in r['values'] or [])
    return out

def main():
    t0 = time.time(); out = os.path.join(WORK, 'walk'); os.makedirs(out, exist_ok=True); db = D.connect()
    stops = {i: (a, o, s) for i, a, o, s in db.execute('SELECT id,lat,lon,station_id FROM stop')}; S = Spots(stops, numbers(db)); json.dump({i: [round(S.mid(i)[0], 6), round(S.mid(i)[1], 6), S.floor(i)] for i in stops}, open(os.path.join(out, 'spots.json'), 'w'))
    pts = np.array(db.execute('SELECT lat,lon FROM station UNION SELECT lat,lon FROM station_exit').fetchall()); n = REACH // CELL + 1
    base = np.unique(np.stack([np.floor(pts[:, 0] * KY / CELL), np.floor(pts[:, 1] * KX / CELL)], 1).astype(np.int64), axis=0)
    near = np.unique(np.concatenate([(base[:, 0] + i) * 1000003 + base[:, 1] + j for i in range(-n, n + 1) for j in range(-n, n + 1) if i * i + j * j <= (n + .5) ** 2]))
    C, I, off = [], [], 0
    for b in pq.ParquetFile(os.path.join(OVERTURE, 'segment.parquet')).iter_batches(batch_size=250000, columns=['geometry', 'subtype', 'class', 'access_restrictions', 'road_flags', 'bbox']):
        bb = b.column('bbox'); mid = lambda a, z: (pc.struct_field(bb, a).to_numpy() + pc.struct_field(bb, z).to_numpy()) / 2
        b = b.filter(pa.array(np.isin(cell(mid('ymin', 'ymax'), mid('xmin', 'xmax')), near) & pc.equal(b.column('subtype'), 'road').to_numpy(zero_copy_only=False) & pc.fill_null(pc.not_equal(b.column('class'), 'motorway'), True).to_numpy(zero_copy_only=False)))
        b = b.filter(pa.array(~denied(b.column('access_restrictions')) & ~closed(b.column('road_flags')))); g = shapely.from_wkb(b.column('geometry').to_numpy(zero_copy_only=False))
        c, ix = shapely.get_coordinates(g, return_index=True); C.append(c); I.append(ix + off); off += len(g)
    C = np.concatenate(C); I = np.concatenate(I); e = np.nonzero(I[1:] == I[:-1])[0]; L = np.hypot((C[e + 1, 0] - C[e, 0]) * KX, (C[e + 1, 1] - C[e, 1]) * KY); k = np.maximum(1, np.ceil(L / 40)).astype(np.int64)
    q = np.round(C * 1e7).astype(np.int64); u, inv = np.unique(q[:, 1] * 4000000000 + q[:, 0], return_inverse=True); lat = (u // 4000000000) / 1e7; lon = (u % 4000000000) / 1e7
    A, B = inv[e], inv[e + 1]; one = k == 1; EA, EB, EL, XA, XO, nn = [A[one]], [B[one]], [L[one]], [lat], [lon], len(u)
    for kk in np.unique(k[~one]):
        s = k == kk; a, b, l = A[s], B[s], L[s] / kk; prev = a
        for t in range(1, kk):
            ids = np.arange(nn, nn + len(a)); nn += len(a); XA.append(lat[a] + (lat[b] - lat[a]) * t / kk); XO.append(lon[a] + (lon[b] - lon[a]) * t / kk); EA.append(prev); EB.append(ids); EL.append(l); prev = ids
        EA.append(prev); EB.append(b); EL.append(l)
    lat, lon, EA, EB, EL = map(np.concatenate, (XA, XO, EA, EB, EL))
    # xếp nút theo ô 250 m để đọc theo vùng; danh sách kề hai chiều
    o = np.lexsort((np.floor(lon * KX / 250), np.floor(lat * KY / 250))); rk = np.empty(nn, np.int64); rk[o] = np.arange(nn)
    a = np.concatenate([rk[EA], rk[EB]]); b = np.concatenate([rk[EB], rk[EA]]); l = np.concatenate([EL, EL]).astype('f4'); s = np.argsort(a, kind='stable'); ix = np.zeros(nn + 1, 'u4'); np.add.at(ix, a + 1, 1)
    for f, x in dict(lat=lat[o].astype('f8'), lon=lon[o].astype('f8'), off=np.cumsum(ix).astype('u4'), to=b[s].astype('u4'), len=l[s]).items(): x.tofile(os.path.join(out, f + '.bin'))
    print(f'{off} đoạn đường, {nn} nút, {len(EA)} cạnh, {time.time() - t0:.0f} s')
if __name__ == '__main__': main()
