"""Danh sách cửa ga đánh số (Mini Tokyo 3D) là của ga×tuyến nào. Số cửa của Metro không phải là số cửa của JR, dù hai bên chung một ga."""
from collections import defaultdict
from . import mt3d as M
ALONE = {'JR-East.Keiyo.Tokyo'}                                  # sân 京葉 cách các sân JR khác của ga 東京 nửa cây số, dãy số cửa là của riêng nó
SUB = ('TokyoMetro', 'Toei')                                    # hai hãng tàu điện ngầm dùng chung một dãy số cửa

def owned(db):
    """ga×tuyến → {mã cửa} mà khách của ga×tuyến đó thật sự dùng: có tên trong danh sách của chính nó, của tuyến đỗ cùng một chỗ, của tuyến cùng hãng ở sát bên, hoặc của tàu điện ngầm cùng ga"""
    known = {i for i, in db.execute('SELECT id FROM station_exit')}; at = defaultdict(list); out = {}
    for i, s, la, lo in db.execute('SELECT id,station_id,lat,lon FROM stop WHERE lat IS NOT NULL ORDER BY rowid'): at[s].append((i, la, lo, i.split('.')[0], {e for e in M.STA[i].get('exit') or [] if e in known}))
    gap = lambda a, b: (((a[1] - b[1]) * 110950) ** 2 + ((a[2] - b[2]) * 90400) ** 2) ** .5
    for L in at.values():
        sub = lambda v: any(w[3] in SUB and gap(v, w) < 10 for w in L)   # tính cả tuyến tư nhân đỗ chung sân với tàu điện ngầm (東横線 ở 渋谷)
        for v in L:
            E = set()
            for w in L:
                if w[4] and (v is w or w[0] not in ALONE and v[0] not in ALONE) and (gap(v, w) < 10 or sub(v) and sub(w) or v[3] == w[3] and gap(v, w) < 150): E |= w[4]
            if E: out[v[0]] = E
    return out
