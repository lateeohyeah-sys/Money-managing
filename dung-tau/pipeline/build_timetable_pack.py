#!/usr/bin/env python3
"""Bước cuối: CSDL → data/timetable.bin.gz (mọi chuyến tàu, chia theo mẫu dừng) cho điện thoại."""
import json, os, sys, time
from collections import defaultdict, Counter
import numpy as np
from lib import runs, pack
from lib.paths import DATA
from lib import db as dbm

def main():
    t0 = time.time(); db = dbm.connect()
    stops = {r[0]: i for i, r in enumerate(db.execute('SELECT s.id FROM stop s ORDER BY s.rowid'))}
    lines = {r[0]: (i, r[1]) for i, r in enumerate(db.execute('SELECT id,dir_asc FROM line ORDER BY rowid'))}
    types = {r[0]: i for i, r in enumerate(db.execute('SELECT id FROM train_type ORDER BY rowid'))}
    terms = {r[0]: i for i, r in enumerate(db.execute('SELECT id FROM terminal ORDER BY rowid'))}
    types_paid = {r[0]: r[1] for r in db.execute('SELECT id,surcharge FROM train_type')}
    P = defaultdict(list); descs = {}; names = {}
    for rid, mask, ev, legs, seg in runs.load(db):
        node = []; ds = []
        for n, (i0, k) in enumerate(legs):
            i1 = legs[n+1][0] if n+1 < len(legs) else len(ev)
            line, num, typ, d, cal, dest, nm = seg[k]
            li, asc = lines[line]; dr = 0 if d == asc else 1
            for i in range(i0, i1):
                node.append(stops[ev[i][0]] * 2 + dr)
            nmi = 0
            if nm:
                nmi = names.setdefault('・'.join(json.loads(nm)), len(names) + 1)
            ds.append((i0, li, types[typ], dr, nmi, tuple(terms[x] for x in json.loads(dest))))
        di = descs.setdefault(tuple(ds), len(descs))
        prof = []; prev = ev[0][2]
        for s, a, d in ev[1:]:
            prof += [a - prev, d - a]; prev = d
        P[tuple(node)].append((ev[0][2], tuple(prof), mask, di, seg[legs[0][1]][1]))
        # tàu trả thêm tiền nhưng chặng cuối chạy như tàu thường (vd わかしお → 普通): thêm phần chặng thường thành chuyến riêng
        pay = [types_paid[seg[k][2]] for _, k in legs]
        if any(pay) and not all(pay):
            for n, (i0, k) in enumerate(legs):
                if not pay[n]:
                    i1 = legs[n+1][0] if n+1 < len(legs) else len(ev) - 1
                    pr = []; pv = ev[i0][2]
                    for s, a, d in ev[i0+1:i1+1]: pr += [a - pv, d - a]; pv = d
                    P[tuple(node[i0:i1+1])].append((ev[i0][2], tuple(pr), mask, descs.setdefault(((0,) + ds[n][1:],), len(descs)), seg[k][1]))
    # mảng
    pats = sorted(P); plen = []; pst = []; ptr = []; start = []; pid = []; mask = []; desc = []; nums = []
    profn = []; profb = []
    for k in pats:
        tr = sorted(P[k]); plen.append(len(k)); pst += k; ptr.append(len(tr)); pr = {}
        for s, p, m, d, n in tr:
            start.append(s); pid.append(pr.setdefault(p, len(pr))); mask.append(m); desc.append(d); nums.append(n)
        profn.append(len(pr))
        # theo cột: các chuyến cùng mẫu có giá trị giống nhau ở cùng ga → nén tốt hơn
        a = np.array(list(pr), dtype=np.int32)
        assert a.min() >= 0 and a.max() < 256, (k, a.min(), a.max())
        profb.append(a.T.reshape(-1).astype('u1'))
    dl = []; dn = []
    for t in descs:
        dn.append(len(t))
        for i0, li, ty, dr, nm, dd in t:
            dl += [i0, li, ty, dr, nm, len(dd), *dd]
    s = np.array(start); ds = np.diff(s, prepend=0); off = np.cumsum([0] + ptr)[:-1]; ds[off] = s[off]
    arrays = dict(plen=np.array(plen, 'u1'), pstops=np.array(pst, 'u2'), ptrips=np.array(ptr, 'u2'), pprofs=np.array(profn, 'u2'),
                  start=ds.astype('u2'), prof=np.array(pid, 'u2'), mask=np.array(mask, 'u1'), desc=np.array(desc, 'u2'),
                  pbytes=np.concatenate(profb), dcount=np.array(dn, 'u1'), dlegs=np.array(dl, 'u2'))
    meta = dict(v=1, trips=len(start), names=[''] + list(names), numbers='\n'.join(nums) if '--numbers' in sys.argv else '')
    os.makedirs(DATA, exist_ok=True); out = os.path.join(DATA, 'timetable.bin.gz')
    raw = pack.write(out, meta, arrays)
    print('mẫu', len(pats), 'chuyến', len(start), 'mô tả', len(descs), 'tên', len(names), 'thô %.2f MB' % (raw/1e6), 'nén %.2f MB' % (os.path.getsize(out)/1e6), '%.1fs' % (time.time()-t0))

if __name__ == '__main__':
    main()
