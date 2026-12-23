#!/usr/bin/env python3
"""Điểm địa chỉ (OpenAddresses qua Overture, CC BY 4.0) → data/towns.bin.gz
  · mọi 町丁目 với toạ độ trung tâm (dùng khi gõ địa chỉ mà không có mạng)
  · lưới 250 m cho biết một điểm thuộc quận/thành phố nào (ghi cạnh tên quán cho khỏi nhầm chi nhánh)."""
import os, sys, time
from collections import Counter, defaultdict
import numpy as np, pyarrow as pa, pyarrow.parquet as pq, sqlite3
from lib import pack
from lib.paths import DATA, OVERTURE, WORK
from lib.text import chome, key
KANTO = ['東京都', '神奈川県', '埼玉県', '千葉県', '茨城県', '栃木県', '群馬県']
LA0, LA1, LO0, LO1 = 34.4, 37.3, 138.2, 141.1
NR, NC = 1288, 1056                       # ô ~250 m

def main():
    t0 = time.time()
    t = pq.read_table(os.path.join(OVERTURE, 'address.parquet'), columns=['street', 'address_levels', 'bbox'])
    al = t['address_levels'].combine_chunks(); off = al.offsets.to_numpy(); v = al.values.field('value'); bb = t['bbox'].combine_chunks()
    T = pa.table({'p': v.take(pa.array(off[:-1])), 'c': v.take(pa.array(off[:-1] + 1)), 's': t['street'].combine_chunks(), 'lat': bb.field('ymin'), 'lon': bb.field('xmin')})
    g = T.group_by(['p', 'c', 's']).aggregate([('lat', 'mean'), ('lon', 'mean'), ('lat', 'count')]).to_pylist()
    db = sqlite3.connect(os.path.join(WORK, 'dungtau.sqlite')); st = np.array(db.execute('SELECT lat,lon FROM station').fetchall())
    near = {(int(a // .06) + i, int(b // .07) + j) for a, b in st for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)}
    cities = {}; towns = []
    cc = defaultdict(lambda: [0., 0., 0]);
    for x in g:
        p = x['p'].rstrip('1'); c = x['c']; n = x['lat_count']; k = (p, c); s = cc[k]; s[0] += x['lat_mean'] * n; s[1] += x['lon_mean'] * n; s[2] += n
        if not x['s'] or n < 2: continue
        if p in KANTO or (int(x['lat_mean'] // .06), int(x['lon_mean'] // .07)) in near: towns.append((k, chome(x['s']), x['lat_mean'], x['lon_mean'], n))
    use = sorted({k for k, *_ in towns}, key=lambda k: ((KANTO + [k[0]]).index(k[0]), k)); ci = {k: i for i, k in enumerate(use)}
    # tên đọc (kana, romaji) nếu Overture có
    D = defaultdict(list)
    for d in pq.read_table(os.path.join(OVERTURE, 'division.parquet'), columns=['names', 'subtype', 'bbox']).to_pylist():
        m = dict(d['names'].get('common') or []) if d['names'] else {}
        ja = m.get('ja') or d['names']['primary']; D[key(chome(ja))].append((d['bbox']['ymin'], d['bbox']['xmin'], m.get('ja-Hira', ''), m.get('en') or (d['names']['primary'] if d['names']['primary'].isascii() else ''), d['subtype']))
    def read(nm, la, lo, far):
        b = None
        for a, o, h, e, s in D.get(key(chome(nm)), []):
            q = abs(a - la) + abs(o - lo)
            if q < far and (h or e) and (b is None or q < b[0]): b = (q, h, e)
        return (b[1], b[2]) if b else ('', '')
    towns.sort(key=lambda r: (ci[r[0]], r[1])); names = []; kana = {}; en = {}
    for i, (k, s, la, lo, n) in enumerate(towns):
        names.append(s); h, e = read(s, la, lo, .05); 
        if h: kana[i] = h
        elif e: en[i] = e
    C = []
    for k in use:
        s = cc[k]; la, lo = s[0]/s[2], s[1]/s[2]; h, e = read(k[1].split('郡')[-1] if '郡' in k[1] else k[1], la, lo, .3); C.append([k[0], k[1], round(la, 4), round(lo, 4), h, e])
    # lưới quận/thành phố: mỗi ô lấy theo đa số địa chỉ, ô trống lấy theo ô có dữ liệu gần nhất
    pc = pa.compute if hasattr(pa, 'compute') else __import__('pyarrow.compute', fromlist=['x'])
    kk = pc.binary_join_element_wise(T['p'], T['c'], '|').to_pylist() if False else None
    E = T['p'].combine_chunks().dictionary_encode(); F = T['c'].combine_chunks().dictionary_encode()
    lut = {}
    for i, a in enumerate(E.dictionary.to_pylist()):
        for j, b in enumerate(F.dictionary.to_pylist()):
            q = ci.get((a.rstrip('1'), b)); 
            if q is not None: lut[(i, j)] = q + 1
    L = np.zeros((len(E.dictionary), len(F.dictionary)), 'u2')
    for (i, j), q in lut.items(): L[i, j] = q
    code = L[E.indices.to_numpy(), F.indices.to_numpy()]
    lat = T['lat'].combine_chunks().to_numpy(); lon = T['lon'].combine_chunks().to_numpy()
    r = ((lat - LA0) / (LA1 - LA0) * NR).astype('i4'); c = ((lon - LO0) / (LO1 - LO0) * NC).astype('i4'); ok = (r >= 0) & (r < NR) & (c >= 0) & (c < NC) & (code > 0)
    z = (r[ok].astype('i8') * NC + c[ok]) * 1000 + code[ok]; u, n = np.unique(z, return_counts=True); cell = u // 1000; order = np.lexsort((n, cell)); grid = np.zeros(NR * NC, 'u2'); grid[cell[order]] = (u % 1000)[order]
    grid = grid.reshape(NR, NC)
    for it in range(10):                       # loang tối đa ~2,5 km vào ô trống (sông, công viên lớn, vịnh)
        e = grid == 0; new = grid.copy()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            s = np.zeros_like(grid); s[max(0, dr):NR + min(0, dr), max(0, dc):NC + min(0, dc)] = grid[max(0, -dr):NR + min(0, -dr), max(0, -dc):NC + min(0, -dc)]; m = e & (new == 0); new[m] = s[m]
        grid = new
    q = lambda a, lo, hi: np.clip(np.round((np.array(a) - lo) / (hi - lo) * 65535), 0, 65535).astype('u2')
    meta = dict(v=1, box=[LA0, LA1, LO0, LO1], grid=[NR, NC], cities=C, names='\n'.join(names), kana='\n'.join(f'{i}\t{h}' for i, h in kana.items()), en='\n'.join(f'{i}\t{h}' for i, h in en.items()))
    out = os.path.join(DATA, 'towns.bin.gz')
    pack.write(out, meta, dict(city=np.array([ci[x[0]] for x in towns], 'u2'), lat=q([x[2] for x in towns], LA0, LA1), lon=q([x[3] for x in towns], LO0, LO1), n=np.minimum(np.array([x[4] for x in towns]), 65535).astype('u2'), grid=grid.reshape(-1)))
    print('thành phố/quận', len(C), 'có tên đọc', sum(1 for c in C if c[4] or c[5]), 'thị trấn/丁目', len(names), 'kana', len(kana), 'anh', len(en), 'nén %.0f KB' % (os.path.getsize(out) / 1e3), '%.1fs' % (time.time() - t0)); print(C[:3], [c for c in C if not (c[4] or c[5])][:8])
if __name__ == '__main__': main()
