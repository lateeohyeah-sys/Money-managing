#!/usr/bin/env python3
"""Phút đổi tàu trong một khu ga.

  python3 change_times.py          chỗ đỗ thật và số tầng của từng ga×tuyến theo OpenStreetMap → facts/spots.json
  python3 change_times.py --check  so công thức với số người ta đã đi (facts/change_ref.py) → facts/change_check.json (cần gói mạng lưới đã dựng)

Mini Tokyo 3D đặt mọi tuyến JR của một ga vào chung một điểm, nên toạ độ của nó không cho biết phải đi bộ bao xa (東京: 山手線 và 京葉線 cách nhau hơn 400 m)."""
import json, os, re, sys
from collections import defaultdict, Counter
from statistics import mean, median
from lib import mt3d as M
from lib.paths import FACTS
from facts import change_ref as REF

SPOTS, CHECK = os.path.join(FACTS, 'spots.json'), os.path.join(FACTS, 'change_check.json')
LONG = ('JR-East', 'JR-Central', 'Seibu', 'Tobu', 'Keio', 'Odakyu', 'Tokyu', 'Keikyu', 'Keisei', 'Sotetsu')     # sân dài và ở trên mặt đất; tàu điện ngầm, tàu điện mặt đường thì chỗ cạnh nó trên bản đồ có thể là sân của tuyến chạy ở tầng khác
SUBWAY = ('TokyoMetro', 'Toei', 'YokohamaMunicipal')
# gốc · mỗi 100 m đường thẳng giữa hai sân · thêm cho mỗi 100 m quá 250 m (hai sân không còn chồng lên nhau, phải đi hết quãng) · mỗi tầng chênh ·
# khác hãng (thêm cổng soát vé) · hai ga khác tên nối nhau. Tìm bằng bình phương tối thiểu trên REF rồi làm tròn; --check in lại hệ số tìm được
K = (2.5, .9, .8, .15, .5, .5)
row = lambda m, floors, other_op, other_name: (1, m / 100, max(0, m - 250) / 100, floors, int(other_op), int(other_name))
gap = lambda a, b: (((a[1] - b[1]) * 91000)**2 + ((a[0] - b[0]) * 111000)**2)**.5
half_up = lambda x: int(x + .5)

class Spots:
    """Chỗ đỗ và tầng của mọi ga×tuyến. stops: {ga×tuyến: (vĩ độ, kinh độ, mã ga)}; nums: {ga×tuyến: {(khu sân, số sân)}}.
    OSM không có thì mượn của tuyến chung sân; vẫn không có thì dùng điểm của Mini Tokyo 3D và tầng thường gặp.
    Trùng số chưa phải chung sân: ở 東京, sân trên cao, 総武地下ホーム và 京葉地下ホーム đều có sân 1–4."""
    def __init__(self, stops, nums):
        S = json.load(open(SPOTS, encoding='utf-8')); self.st = stops; self.pos = {s: tuple(v[:2]) for s, v in S.items()}; self.lev = {s: v[2] for s, v in S.items() if v[2] is not None}; self.ctr = {s: tuple(v[3:5]) for s, v in S.items() if len(v) > 3}
        near = defaultdict(list)
        for s, v in stops.items(): near[v].append(s)
        self.twins = {s: [x for x in near[v] if x != s and nums.get(x, set()) & nums.get(s, set())] for s, v in stops.items()}
        pos, lev, ctr = {}, {}, {}
        for s, tw in self.twins.items():
            p = [self.pos[x] for x in tw if x in self.pos]; l = [self.lev[x] for x in tw if x in self.lev]
            if s not in self.pos and p: pos[s] = (mean(x[0] for x in p), mean(x[1] for x in p)); q = [self.mid(x) for x in tw if x in self.pos]; ctr[s] = (mean(x[0] for x in q), mean(x[1] for x in q))
            if s not in self.lev and l: lev[s] = Counter(l).most_common(1)[0][0]
        self.pos |= pos; self.lev |= lev; self.ctr |= ctr; self.twins = {s: [x for x in tw if gap(self.at(s), self.at(x)) < 40] for s, tw in self.twins.items()}
    def at(self, s): return self.pos.get(s) or self.st[s][:2]
    def mid(self, s): return self.ctr.get(s) or self.at(s)            # giữa sân, để tính quãng ra cửa ga; phút đổi tàu vẫn dùng at(), vì K được tìm từ các điểm ấy (đổi sang giữa sân cũng không khớp hơn)
    def floor(self, s): return self.lev.get(s, -2 if M.op_of(s) in SUBWAY else 1)
    def row(self, a, b): return row(gap(self.at(a), self.at(b)), abs(self.floor(a) - self.floor(b)), M.op_of(a) != M.op_of(b), self.st[a][2] != self.st[b][2])
    def estimate(self, a, b, k=K):
        r = self.row(a, b)
        # hai thềm song song trên cùng một tầng của một hãng (JR, tư nhân): lên thang, xuống thang là tới. 秋葉原, 渋谷, 日暮里, 新松戸 đều ghi khoảng 2 phút
        if r[1] < .6 and not any(r[3:]) and M.op_of(a) not in SUBWAY: return 2.
        return sum(x * y for x, y in zip(k, r))

def numbers(db):
    """{ga×tuyến: {(khu sân, số sân)}}"""
    out = defaultdict(set)
    for s, a, n in db.execute('SELECT stop_id,area,number FROM platform'): out[s].add((a or '', n))
    return out

def refs(stops):
    """{(ga×tuyến đi, ga×tuyến đến): (phút, ít nhất, nhiều nhất, nguồn, đúng chiều nguồn ghi?)}. Nguồn chỉ ghi một chiều thì chiều kia dùng tạm số đó."""
    ix = {(M.ja(s), M.line_of(s)): s for s in stops}; out = {}
    for st, x, y, lo, hi, url, own in REF.rows():
        p, q = (next((ix[n, l] for n in st if (n, l) in ix), None) for l in (x, y)); assert p and q, f'change_ref: không có {st} {x} {y}'
        old = out.get((p, q)); assert not (own and old and old[4]), f'change_ref: {p} → {q} ghi hai lần'
        if own or not old: out[p, q] = (half_up((lo + hi) / 2), lo, hi, url, own)
    return out

def table(stops, pairs, nums):
    """{(a, b): (phút, mét đường thẳng, 'ref' | 'estimate')} cho các cặp cần tính; tuyến chung sân với cặp có số ghi lại thì dùng chung số.
    Hai chiều luôn bằng nhau (lấy trung bình): bộ tìm đường dò ngược thời gian ("đến trước", chuyến cuối) bằng chính bảng này."""
    S = Spots(stops, nums); R = refs(stops); out = {}
    for a, b in sorted({tuple(sorted(p)) for p in pairs}):
        r = next(((R[x, y], R[y, x]) for x in [a] + S.twins[a] for y in [b] + S.twins[b] if (x, y) in R), None)
        out[a, b] = out[b, a] = (half_up(sum(z[1] + z[2] for z in r) / 4) if r else min(half_up(S.estimate(a, b)), 25), half_up(gap(S.at(a), S.at(b))), 'ref' if r else 'estimate')
    return out

def lanes():
    """điểm dừng của tàu → giữa sân ngay cạnh nó. Bản đồ hay đặt điểm dừng ở đầu sân, lệch giữa sân tới hơn 100 m (新宿 山手線), nên không dùng thẳng được."""
    import pyarrow.parquet as pq
    from shapely import STRtree, Point, wkb
    from shapely.affinity import scale
    from lib.paths import OVERTURE
    kx, ky = 91000, 111000; G = []
    for b in pq.ParquetFile(os.path.join(OVERTURE, 'infra.parquet')).iter_batches(200000, columns=['class', 'bbox', 'geometry']):
        for c, q, g in zip(b.column('class').to_pylist(), b.column('bbox').to_pylist(), b.column('geometry').to_pylist()):
            if c == 'platform' and 60 <= (((q['xmax'] - q['xmin']) * kx)**2 + ((q['ymax'] - q['ymin']) * ky)**2)**.5 <= 500: G.append(scale(wkb.loads(g), kx, ky, origin=(0, 0)))   # sân xe buýt ngắn hơn
    T = STRtree(G)
    def mid(lat, lon):
        p = Point(lon * kx, lat * ky); L = sorted((G[i].distance(p), i) for i in T.query(p.buffer(12))); L = [x for x in L if x[0] <= 12]
        return (G[L[0][1]].centroid.y / ky, G[L[0][1]].centroid.x / kx) if L else (lat, lon)
    return mid

def collect():
    from lib import db as dbm
    from lib.paths import OSM
    import osm_platforms as O
    mid = lanes()
    db = dbm.connect(); R = json.load(open(os.path.join(OSM, 'routes.json'), encoding='utf-8')); at = defaultdict(dict); ctr = defaultdict(dict); lv = defaultdict(Counter); med = lambda V: [round(median(x[k] for x in V.values()), 6) for k in (0, 1)]
    for stops, cand, chosen in O.walk(R, O.finder(db), Counter()):
        for (m, f, _, _, g), c in zip(stops, cand):
            if f['c'] != 'stop_position': continue
            for l in chosen & set(c):
                s = c[l][0]; p = g or f; at[s][m] = (p['y'], p['x']); ctr[s][m] = at[s][m] if g or s.split('.')[0] not in LONG else mid(f['y'], f['x'])      # giữa sân; không biết sân nào thì lấy điểm dừng của tàu (ctr: sân ngay cạnh điểm ấy)
                for x in (f, g):
                    v = [float(n) for n in re.findall(r'-?\d+(?:\.\d+)?', str(x['t'].get('level') or ''))] if x else []
                    if v: lv[s][mean(v)] += 1
    out = {s: med(v) + [lv[s].most_common(1)[0][0] if lv[s] else None] + (med(ctr[s]) if gap(med(v), med(ctr[s])) > 20 else []) for s, v in sorted(at.items())}
    json.dump(out, open(SPOTS, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('ga×tuyến có chỗ đỗ thật', len(out), 'biết tầng', sum(v[2] is not None for v in out.values()))

def check():
    import numpy as np
    from lib import db as dbm
    db = dbm.connect(); stops = {s: (la, lo, i) for s, la, lo, i in db.execute('SELECT id,lat,lon,station_id FROM stop')}; cx = dict(db.execute('SELECT s.id,t.complex_id FROM stop s JOIN station t ON t.id=s.station_id'))
    S = Spots(stops, numbers(db)); seen = {}
    for (a, b), r in refs(stops).items(): seen.setdefault((r[3],) + tuple(sorted((a, b))), (a, b) + r)
    P = [p for p in seen.values() if not (S.row(p[0], p[1])[1] == 0 and p[0] in S.twins[p[1]])]; per = Counter(p[5] for p in P); w = np.array([1 / per[p[5]] for p in P]); y = np.array([(p[3] + p[4]) / 2 for p in P]); X = np.array([S.row(p[0], p[1]) for p in P], float); g = np.array([cx[p[0]] for p in P]); sq = np.sqrt(w)
    fit = lambda i: np.linalg.lstsq(X[i] * sq[i, None], y[i] * sq[i], rcond=None)[0]
    out = np.zeros(len(P))
    for k in set(g):                                      # khu ga nào thì chấm bằng hệ số tìm từ các khu ga khác
        c = fit(g != k)
        for i in np.nonzero(g == k)[0]: out[i] = half_up(S.estimate(P[i][0], P[i][1], c))
    old = lambda a, b: half_up((2 if M.op_of(a) == M.op_of(b) and stops[a][2] == stops[b][2] else 3) + gap(stops[a], stops[b]) * 1.4 / 65)
    def score(e): e = e - y; av = lambda v: float(np.average(v, weights=w)); return dict(mae=round(av(abs(e)), 2), bias=round(av(e), 2), short=round(100 * av(e < -2.5), 1), long=round(100 * av(e > 2.5), 1), within2=round(100 * av(abs(e) <= 2), 1))
    r = dict(sources=len(per), pairs=len(P), areas=len(set(g)), new=score(out), old=score(np.array([old(p[0], p[1]) for p in P])))
    json.dump(r, open(CHECK, 'w'), indent=1); print(json.dumps(r)); print('hệ số tìm được', fit(np.ones(len(P), bool)).round(2).tolist(), 'đang dùng', K)
if __name__ == '__main__': check() if '--check' in sys.argv else collect()
