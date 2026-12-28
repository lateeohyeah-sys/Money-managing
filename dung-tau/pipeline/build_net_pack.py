#!/usr/bin/env python3
"""CSDL + số sân ga + kana + tỉnh → data/network.bin.gz (mọi thứ trừ giờ tàu, giá vé và địa điểm)."""
import json, os, pickle, re, sys, time
from collections import defaultdict, Counter
import numpy as np
from lib import exits, mt3d as M, pack
from lib import db as dbm
from lib.paths import DATA, FACTS, WORK, OVERTURE
from facts.operators import OPS
import change_times, fill_db

LOOPS = {'JR-East.Yamanote'}
APART = [{'Keisei.NaritaSkyAccess.ShinKamagaya', 'Keisei.Matsudo.ShinKamagaya'}]   # cùng hãng, cùng ga nhưng hai khu sân đánh số riêng: đừng tưởng sân 1 bên này là sân 1 bên kia
FLAG = {'S': 1, 'X': 2, 'P': 4, 'E': 8}   # E: sân chỉ để tàu hết ở ga này vào
nk = lambda x: (0, int(x), '') if x.isdigit() else (1, 0, x)   # thứ tự số sân; '東側' xếp sau số

def prefectures(pts):
    import pyarrow.parquet as pq, shapely
    t = pq.read_table(os.path.join(OVERTURE, 'divarea.parquet'), columns=['subtype', 'class', 'region', 'names', 'geometry']).to_pylist()
    pf = [(r['region'], shapely.from_wkb(r['geometry'])) for r in t if r['subtype'] == 'region' and r['class'] == 'land']
    P = shapely.points([p[1] for p in pts], [p[0] for p in pts]); out = [None] * len(pts)
    for code, g in pf:
        shapely.prepare(g)
        for i in np.nonzero(shapely.contains(g, P))[0]: out[i] = code
    for i, p in enumerate(P):                       # ga trên cầu/đảo nhân tạo: tỉnh gần nhất
        if out[i] is None: out[i] = min(pf, key=lambda x: x[1].distance(p))[0]
    return out

def main():
    t0 = time.time(); db = dbm.connect(); q = lambda s: db.execute(s).fetchall()
    for k, (ja, en) in OPS.items(): db.execute('UPDATE operator SET name_ja=?, name_en=? WHERE id=?', (ja, en, k))
    ops = q('SELECT id,name_ja,name_en FROM operator WHERE id IN (SELECT operator_id FROM line) ORDER BY rowid'); opi = {o[0]: i for i, o in enumerate(ops)}   # nguồn có cả hãng bay, bỏ
    assert not {o[0] for o in ops} - set(OPS), {o[0] for o in ops} - set(OPS)
    stops = q('SELECT id,line_id,station_id,seq,code,lat,lon,alias_of FROM stop ORDER BY rowid'); sti = {s[0]: i for i, s in enumerate(stops)}
    lines = q('SELECT id,operator_id,name_ja,name_en,color,dir_asc,dir_desc,timetable_updated FROM line ORDER BY rowid'); lni = {l[0]: i for i, l in enumerate(lines)}
    stations = q('SELECT id,name_ja,name_en,lat,lon,complex_id FROM station ORDER BY id'); assert [s[0] for s in stations] == list(range(len(stations)))
    KANA = json.load(open(os.path.join(FACTS, 'stations_wiki.json'), encoding='utf-8'))
    kana = {}
    for s in stops: kana.setdefault(s[2], Counter())[KANA.get(s[0], '')] += 1
    kana = [kana[i].most_common(1)[0][0] for i in range(len(stations))]
    pref = prefectures([(s[3], s[4]) for s in stations])
    db.executemany('UPDATE station SET name_kana=?, prefecture=? WHERE id=?', [(kana[i], pref[i], i) for i in range(len(stations))])
    # mã tuyến = phần chữ của mã ga (Y-06 → Y)
    first = {}; cnt = Counter(); lc = defaultdict(Counter)
    for i, s in enumerate(stops):
        first.setdefault(s[1], i); cnt[s[1]] += 1
        if s[4]:
            m = re.match(r'[A-Za-z]+', s[4]); lc[s[1]][m[0] if m else ''] += 1
    code = {l: c.most_common(1)[0][0] for l, c in lc.items()} | {l: 'JM' for l in ('JR-East.KeiyoKoyaBranch', 'JR-East.KeiyoFutamataBranch', 'JR-East.MusashinoKunitachiBranch')}   # tàu 武蔵野線 chạy nhờ ray 京葉線, 中央線: ga mang mã JE/JC nhưng tuyến vẫn là JM
    db.executemany('UPDATE line SET code=? WHERE id=?', [(c, l) for l, c in code.items()])
    dirs = {k: [v['title']['ja'], v['title'].get('en')] for k, v in M.DIRS.items()}
    L = [[l[0], opi[l[1]], re.sub(r'<.*?>', '', l[2]), l[3], l[4], code.get(l[0], ''), dirs.get(l[5]), dirs.get(l[6]), l[7], first[l[0]], cnt[l[0]], int(l[0] in LOOPS)] for l in lines]
    # --- sân ga: gộp hai nguồn
    W = json.load(open(os.path.join(FACTS, 'platforms_wiki.json'), encoding='utf-8')); O = json.load(open(os.path.join(FACTS, 'platforms_osm.json'), encoding='utf-8'))
    R = pickle.load(open(os.path.join(WORK, 'reach.pkl'), 'rb')); live = R['reach']
    osm = {(k.split('|')[0], int(k.split('|')[1])): v for k, v in O['stops'].items()}
    plat = {}; stat = Counter(); pnums = defaultdict(set); areas = {}
    db.execute('DELETE FROM platform'); db.execute('DELETE FROM platform_choice')
    for s in stops:
        for d in (0, 1):
            k = (s[0], d); rows = [r for r in W['rows'].get(s[0], []) if r[0] == d]; o = osm.get(k, {})
            if k not in live: continue
            w = {n for r in rows if 'E' not in r[3] for n in r[1]}
            if not w and not o and not rows: stat['không có'] += 1; continue
            if w and o: st = 2 if set(o) <= w else 1 if set(o) & w else 0
            else: st = 1
            if not w and o: rows = [[d, sorted(o, key=nk), [], '', '']] + rows
            node = sti[s[0]] * 2 + d
            def cell(r):   # [số sân, đi về đâu, cờ, loại tàu, khu sân, ga dừng ngay trước (tàu đến từ đâu)], bỏ các ô trống ở cuối
                c = [r[1], r[2], sum(FLAG[c] for c in r[3]), r[4], r[5] if len(r) > 5 else '', r[6] if len(r) > 6 else []]
                while len(c) > 2 and not c[-1]: c.pop()
                return c
            plat[node] = [st, [cell(r) for r in rows]]; areas[(s[0], d)] = {r[5] if len(r) > 5 else '' for r in rows}
            pnums[(s[0], d)] = w or set(o); stat[['lệch', 'một nguồn', 'hai nguồn khớp'][st]] += 1
            for r in rows:
                for n in r[1]: db.execute('INSERT INTO platform(stop_id,number,direction,toward,note,area,came_from,source_id,source_ref) VALUES (?,?,?,?,?,?,?,?,?)', (s[0], n, str(d), json.dumps(r[2]), r[3], r[5] if len(r) > 5 else None, json.dumps(r[6]) if len(r) > 6 and r[6] else None, 'jawiki' if w else 'osm', (W['art'].get(s[0]) or '') + '@' + str((W['rev'].get(W['art'].get(s[0]) or '') or [''])[0]) if w else None))
            for n in o: db.execute('INSERT INTO platform(stop_id,number,direction,toward,note,source_id,source_ref) VALUES (?,?,?,?,?,?,?)', (s[0], n, str(d), None, None, 'osm', None))
            db.execute('INSERT INTO platform_choice VALUES (?,?,?,?)', (s[0], str(d), json.dumps(sorted(pnums[(s[0], d)], key=nk)), ['conflict', 'single', 'agree'][st]))
    # --- thời gian đổi tàu trong cùng khu ga: số người ta đã đi nếu có, không thì ước tính từ chỗ đỗ thật (change_times.py)
    cx = defaultdict(list)
    for i, s in enumerate(stops): cx[stations[s[2]][5]].append(i)
    I = json.load(open(os.path.join(FACTS, 'islands_wiki.json'), encoding='utf-8')); TOLD = {frozenset((a, b)) for g in I['same'] for a in g for b in g}; I = I['islands']; isl = {k: {tuple(x) for x in v} for k, v in I.items()}   # câu tả ga trước; bản đồ bổ sung các số còn lại
    for k, v in O['islands'].items(): used = {n for p in isl.get(k, ()) for n in p}; isl.setdefault(k, set()).update(tuple(p) for p in v if not used & set(p))
    opof = {l[0]: l[1] for l in lines}
    def dist(a, b):
        return (((stops[a][6]-stops[b][6])*91000)**2 + ((stops[a][5]-stops[b][5])*111000)**2)**.5
    near = []; db.execute('DELETE FROM transfer')
    # hai tuyến có tàu chạy thông qua nhau ngay tại ga đó thì chắc chắn chung đường ray, chung thềm
    thru = {frozenset(x) for x in q('SELECT DISTINCT a.stop_id, b.stop_id FROM run_segment x JOIN run_segment y ON y.run_id=x.run_id AND y.ord=x.ord+1 JOIN stop_time a ON a.segment_id=x.segment_id AND a.seq=x.last_seq JOIN stop_time b ON b.segment_id=y.segment_id AND b.seq=y.first_seq')}
    ids = [s[0] for s in stops]; T = change_times.table({s[0]: (s[5], s[6], s[2]) for s in stops}, [(ids[a], ids[b]) for v in cx.values() for a in v for b in v if a != b], change_times.numbers(db))
    xf = [(sti[a], sti[b], m) for (a, b), (m, _, _) in T.items()]; db.executemany('INSERT INTO transfer VALUES (?,?,?,?,?)', [(a, b, m, d, k) for (a, b), (m, d, k) in T.items()])
    for v in cx.values():
        for a in v:
            for b in v:
                if stops[a][2] != stops[b][2] or {stops[a][0], stops[b][0]} in APART: continue
                for x in (0, 1):                     # chung sân hoặc chung thềm: đổi tại chỗ
                    for y in (0, 1):
                        if a == b and x == y: continue
                        p, r = pnums.get((stops[a][0], x)), pnums.get((stops[b][0], y))
                        if not p or not r or len(p) > 2 or len(r) > 2: continue
                        # khác tuyến mà trùng số sân chưa chắc cùng sân (蔵前: hai tuyến cách 300 m đều có sân 2):
                        # chỉ nhận khi nguồn đặt hai tuyến đúng một điểm và không ghi khác khu sân (新橋: 地上ホーム / 地下ホーム)
                        if a != b and dist(a, b) >= 10 and frozenset((stops[a][0], stops[b][0])) not in TOLD: continue
                        if areas.get((stops[a][0], x), {''}) != areas.get((stops[b][0], y), {''}): continue
                        if p == r and len(p) == 1: near.append((a*2+x, b*2+y, 0))
                        # mọi sân của cả hai hướng đều nằm trên một thềm (小竹向原: 3 và 4) thì đỗ sân nào cũng chỉ bước sang mép bên kia;
                        # khác hãng thì phải có tàu chạy thông mới tin (新横浜: ブルーライン và 東急 đều có sân 1, 2 nhưng ở hai tầng khác nhau)
                        elif (len(p) == len(r) == 1 or opof[stops[a][1]] == opof[stops[b][1]] or frozenset((stops[a][0], stops[b][0])) in thru) and tuple(sorted(p | r, key=nk)) in isl.get(stops[a][0], set()) | isl.get(stops[b][0], set()): near.append((a*2+x, b*2+y, 1))
    # đổi tàu cùng tuyến cùng hướng (thường ↔ nhanh): cùng sân hoặc hai mép một thềm = 1 phút; hướng đó dùng nhiều sân khác nhau thì phải tính thêm
    self_ = np.ones(len(stops) * 2, 'u1'); islm = {}
    for v, (st, rows) in plat.items():
        s = stops[v >> 1][0]; m = {n for r in rows if not (r[2] if len(r) > 2 else 0) & 6 for n in r[0]} or {n for r in rows for n in r[0]}; pair = isl.get(s, set())
        self_[v] = 1 if len(m) < 2 or tuple(sorted(m, key=nk)) in pair else 2 if len(m) == 2 else 3
        a = [list(p) for p in sorted(pair, key=lambda p: nk(p[0])) if any(n in p for r in rows for n in r[0])]
        if a: islm.setdefault(v >> 1, []).extend(p for p in a if p not in islm.get(v >> 1, []))
    # --- lối ra
    ex = q('SELECT station_id,label,lat,lon,id FROM station_exit ORDER BY station_id,rowid'); exi = {e[4]: i for i, e in enumerate(ex)}
    own = {sti[v]: sorted(exi[e] for e in E) for v, E in exits.owned(db).items()}                                       # ga×tuyến → các cửa đánh số của chính nó
    gt = sorted((stops[sti[g[0]]][2], g[1], g[2], g[3], g[4]) for g in json.load(open(os.path.join(FACTS, 'gates.json'), encoding='utf-8'))['gates'] if g[0] in sti)
    types = q('SELECT id,name_ja,name_en,surcharge FROM train_type ORDER BY rowid')
    terms = q('SELECT id,name_ja,name_en,stop_id FROM terminal ORDER BY rowid')
    fill_db.sources(db); ver = dict(q('SELECT id,version FROM source'))
    meta = dict(v=1, built=time.strftime('%Y-%m-%d', time.gmtime()), src=ver, ops=[list(o) for o in ops], lines=L, types=[list(t) for t in types],
                terms=[[t[1], t[2], sti.get(t[3], -1) if t[3] else -1] for t in terms], ja=[s[1] for s in stations], kana=kana, en=[s[2] for s in stations],
                codes=[s[4] or '' for s in stops], ids=[s[0].split('.', 2)[2] for s in stops], alias=[[sti[s[0]], sti[s[7]]] for s in stops if s[7] and s[7] in sti],
                plat={str(k): v for k, v in sorted(plat.items())}, isl={str(k): v for k, v in sorted(islm.items())}, exits=[e[1] for e in ex],
                own={str(k): v for k, v in sorted(own.items())}, gates=[g[1] for g in gt], gop=[[opi[o] for o in g[4]] for g in gt])
    X = np.array(xf, 'i4'); N = np.array(near, 'i4')
    arr = dict(sLat=np.array([s[3] for s in stations], 'f4'), sLon=np.array([s[4] for s in stations], 'f4'), sPref=np.array([int(p[3:]) for p in pref], 'u1'), sCx=np.array([s[5] for s in stations], 'u2'),
               pSta=np.array([s[2] for s in stops], 'u2'), pLine=np.array([lni[s[1]] for s in stops], 'u1'), pLat=np.array([s[5] for s in stops], 'f4'), pLon=np.array([s[6] for s in stops], 'f4'), pSelf=self_,
               xA=X[:, 0].astype('u2'), xB=X[:, 1].astype('u2'), xM=X[:, 2].astype('u1'), nA=N[:, 0].astype('u2'), nB=N[:, 1].astype('u2'), nK=N[:, 2].astype('u1'),
               eSta=np.array([e[0] for e in ex], 'u2'), eLat=np.array([e[2] for e in ex], 'f4'), eLon=np.array([e[3] for e in ex], 'f4'),
               gSta=np.array([g[0] for g in gt], 'u2'), gLat=np.array([g[2] for g in gt], 'f4'), gLon=np.array([g[3] for g in gt], 'f4'))
    db.commit(); out = os.path.join(DATA, 'network.bin.gz'); raw = pack.write(out, meta, arr)
    print('ga', len(stations), 'ga×tuyến', len(stops), 'sân ga', dict(stat), 'đổi tàu', len(xf), 'đổi tại chỗ', len(near), 'tỉnh', Counter(pref).most_common(), 'nén %.0f KB' % (os.path.getsize(out)/1e3), '%.1fs' % (time.time()-t0))
if __name__ == '__main__': main()
