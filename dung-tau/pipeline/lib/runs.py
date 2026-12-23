"""Đọc CSDL → chuyến tàu vật lý đã nối: [(ga, đến, đi)] + các chặng (tuyến, loại, ga cuối, hướng, số hiệu)."""
import json, os, sqlite3
from collections import defaultdict
from .paths import WORK
DB = os.path.join(WORK, 'dungtau.sqlite')
MASK = {'Weekday': 1, 'Saturday': 2, 'Holiday': 4, 'SaturdayHoliday': 6}

def load(db=None):
    db = db or sqlite3.connect(DB)
    seg = {r[0]: r[1:] for r in db.execute('SELECT id,line_id,number,type_id,direction,calendar_id,destinations,train_name FROM segment')}
    st = defaultdict(list)
    for k, s, a, d in db.execute('SELECT segment_id,stop_id,arr,dep FROM stop_time ORDER BY segment_id,seq'):
        st[k].append((s, a, d))
    rs = defaultdict(list)
    for r, k, a, b in db.execute('SELECT run_id,segment_id,first_seq,last_seq FROM run_segment ORDER BY run_id,ord'):
        rs[r].append((k, a, b))
    for rid, parts in rs.items():
        ev = []; legs = []
        for k, i0, i1 in parts:
            tt = st[k][i0:i1+1]; g = seg[k]
            first = [tt[0][0], tt[0][1] if tt[0][1] is not None else tt[0][2], tt[0][2]]
            if ev:
                p = ev[-1]                       # sự kiện cuối của chặng trước
                if p[0] == first[0]:             # cùng "ga × tuyến": gộp một sự kiện
                    legs.append((len(ev)-1, k)); p[2] = first[2]
                else:                            # giao hãng/tuyến: giữ cả hai; lên tàu trong lúc đỗ tính ở sự kiện sau
                    legs.append((len(ev), k)); p[2] = p[1]; ev.append([first[0], p[1], first[2]])
            else:
                legs.append((0, k)); ev.append([first[0], first[2], first[2]])
            for s, a, d in tt[1:]:
                a2 = a if a is not None else d; d2 = d if d is not None else a
                ev.append([s, a2, d2])
        yield rid, MASK[seg[parts[0][0]][4]], ev, legs, seg
