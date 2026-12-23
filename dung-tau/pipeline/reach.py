#!/usr/bin/env python3
"""Với mỗi (ga×tuyến, hướng): các ga mà tàu rời đó theo hướng đó thật sự dừng lại (theo giờ tàu). Dùng để hiểu bảng のりば."""
import json, os, pickle
from collections import defaultdict
from lib import runs, mt3d as M
from lib.paths import WORK
OUT = os.path.join(WORK, 'reach.pkl')

def main():
    import sqlite3
    db = sqlite3.connect(runs.DB); asc = {r[0]: r[1] for r in db.execute('SELECT id,dir_asc FROM line')}
    station = {r[0]: r[1] for r in db.execute('SELECT id,station_id FROM stop')}
    reach = defaultdict(lambda: defaultdict(int)); rank = defaultdict(dict); nxt = defaultdict(lambda: defaultdict(int)); starts = defaultdict(int); deps = defaultdict(int); ends = defaultdict(int)
    seen = set()
    for rid, mask, ev, legs, seg in runs.load(db):
        dirs = []
        for n, (i0, k) in enumerate(legs):
            i1 = legs[n+1][0] if n+1 < len(legs) else len(ev)
            dirs += [0 if seg[k][3] == asc[seg[k][0]] else 1] * (i1 - i0)
        key = (tuple(e[0] for e in ev), tuple(dirs))
        starts[(ev[0][0], dirs[0])] += 1; ends[(ev[-1][0], dirs[-1])] += 1
        for i, e in enumerate(ev): deps[(e[0], dirs[i])] += 1
        if key in seen: continue
        seen.add(key)
        for i, e in enumerate(ev[:-1]):
            q = reach[(e[0], dirs[i])]
            for j in range(i+1, len(ev)):
                if station[ev[j][0]] != station[e[0]]:
                    t = station[ev[j][0]]; q[t] += 1; w = rank[(e[0], dirs[i])]; w[t] = min(w.get(t, 99), j - i)
    pickle.dump(dict(pats=sorted(seen), rank=dict(rank), reach={k: dict(v) for k, v in reach.items()}, starts=dict(starts), ends=dict(ends), deps=dict(deps), station=station), open(OUT, 'wb'))
    print(len(reach), 'nút hướng', len(seen), 'mẫu')
if __name__ == '__main__': main()
