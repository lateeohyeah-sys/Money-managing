#!/usr/bin/env python3
"""Cửa ra vào của ga JR và tư nhân → facts/gates.json

Danh sách cửa đánh số của Mini Tokyo 3D là của riêng từng hãng (gần như chỉ có Metro và 都営). Khách đi JR không ra bằng "cửa 9" của Metro, nên phần cửa
của các hãng còn lại lấy ở đây:
  vị trí   điểm subway_entrance / train_station_entrance của OpenStreetMap (fetch_sources.py gates)
  tên      tên OSM ghi sẵn (公園口, 南改札…); chưa có thì suy từ các nơi mang tên "<ga>駅<cửa>口" quanh đó (bốt vé, ATM, đồn cảnh sát, trạm buýt, quán): ít nhất
           hai nơi cùng nói, chụm lại một chỗ, và cửa đó gần chỗ này hơn hẳn chỗ của mọi tên khác. Không chắc thì để trống: app vẫn tính đường, chỉ không nói tên cửa.
Chạy với --check để in độ khớp giữa tên suy ra và tên OSM ghi sẵn."""
import json, os, re, sys
from collections import defaultdict
import pyarrow.parquet as pq
from lib import db as D, exits
from lib.paths import FACTS, OSM, OVERTURE

gap = lambda a, b, c, d: (((a - c) * 110950) ** 2 + ((b - d) * 90400) ** 2) ** .5
norm = lambda s: s.replace('ヶ', 'ケ').replace('ＪＲ', 'JR').replace('Ｊｒ', 'JR').replace('Jr', 'JR').translate(str.maketrans('０１２３４５６７８９', '0123456789'))
NOT = re.compile(r'出入口|出口|入り口|入口|連絡口|窓口|^改札口|京葉線口|^(川|山|江|田|関|樋)口|[0-9]|非常口|乗車口|エレベーター|専用')
SUB = exits.SUB
HINT = [(re.compile(k), v) for k, v in ((r'^JR|JR線', ('JR-East', 'JR-Central')), (r'京王', ('Keio',)), (r'小田急', ('Odakyu',)), (r'東急', ('Tokyu',)), (r'京急', ('Keikyu',)), (r'京成', ('Keisei',)), (r'西武', ('Seibu',)), (r'東武', ('Tobu',)),
         (r'相鉄', ('Sotetsu',)), (r'つくばエクスプレス|^TX', ('MIR',)), (r'東京メトロ|東京地下鉄|都営|Exit|線.*出口', ()))]
# cửa lớn mà OSM chưa vẽ hoặc chưa ghi tên; mỗi cửa có ít nhất hai nơi trong Overture mang đúng tên đó, hoặc một nơi nằm sát một cửa OSM (cách không quá 60 m)
KNOWN = [('JR-East.Yamanote.Ueno', '公園口', 35.71460, 139.77648), ('JR-East.Yamanote.Ueno', '入谷口', 35.714327, 139.778291), ('JR-East.Yamanote.Shinjuku', '西口', 35.691052, 139.699257), ('JR-East.Yamanote.Ikebukuro', '東口', 35.729997, 139.712158),
         ('JR-East.Yamanote.Ikebukuro', '西口', 35.73070, 139.70906), ('JR-East.Yamanote.Shinagawa', '高輪口', 35.62898, 139.73683), ('JR-East.Yamanote.Shinagawa', '港南口', 35.62857, 139.74105),
         ('JR-East.Yamanote.Tokyo', '八重洲北口', 35.68225, 139.77011), ('JR-East.Yamanote.Tokyo', '丸の内北口', 35.682009, 139.765892), ('JR-East.Yamanote.Tokyo', '丸の内南口', 35.68057, 139.76488), ('JR-East.Yamanote.Tokyo', '八重洲南口', 35.67980, 139.76820),
         ('JR-East.Yamanote.Tokyo', '日本橋口', 35.683788, 139.768834), ('JR-East.Yamanote.Shinjuku', '南口', 35.68927, 139.700314),
         ('JR-East.Yamanote.Takadanobaba', '早稲田口', 35.71360, 139.70430), ('JR-East.Yamanote.Takadanobaba', '戸山口', 35.711927, 139.703779, 'JR-East'), ('JR-East.Yamanote.Okachimachi', '南口', 35.706826, 139.77467),
         ('JR-East.Yamanote.Okachimachi', '南口', 35.706804, 139.774461), ('JR-East.Yamanote.Okachimachi', '北口', 35.707606, 139.774815)]

# cửa đã đóng mà bản đồ còn giữ điểm cũ: 上野 公園口 dời 100 m về phía bắc từ 20/3/2020; 渋谷 新南口 đóng ngày 21/7/2024, thay bằng 新南改札 ở phía bắc
GONE = [(35.713696, 139.775879), (35.655749, 139.704096), (35.655771, 139.70408)]

def label(raw, sta):
    """tên cửa nằm trong một tên OSM; '' nếu đó chỉ là tên ga hay số cửa"""
    n = re.sub(r'^.*駅[\s\u3000]*', '', norm(raw).split(';')[-1]).strip('()（） \u3000'); n = re.sub(r'(?<=口)[（(].*$', '', n); n = re.sub(r'^JR', '', n); n = re.sub(r'(?<=口)[1-9A-C]$', '', n)
    return n if re.fullmatch(r'[^\s\u3000]{1,8}(口|改札)', n) and not NOT.search(n) and n != '改札' else ''

def middle(P):
    """trung vị hình học, nặng nhẹ theo mức tin cậy"""
    w = sum(p[2] for p in P); x = sum(p[0] * p[2] for p in P) / w; y = sum(p[1] * p[2] for p in P) / w
    for _ in range(30): q = [p[2] / max(8, gap(x, y, p[0], p[1])) for p in P]; t = sum(q); x = sum(p[0] * k for p, k in zip(P, q)) / t; y = sum(p[1] * k for p, k in zip(P, q)) / t
    return x, y

def said(names):
    """các nơi có tên dạng "<ga>駅<cửa>口": ga → cửa → [(vĩ độ, kinh độ, mức tin cậy)]"""
    pat = re.compile(r'([^\s\u3000()（）・／/]+?)駅[\s\u3000・(（]*([^\s\u3000()（）・、駅店]{1,8}?口)(.*)$'); out = defaultdict(lambda: defaultdict(list))
    for f in ('places', 'infra'):
        for b in pq.ParquetFile(os.path.join(OVERTURE, f + '.parquet')).iter_batches(200000, columns=['names', 'bbox']):
            for n, q in zip(b.column('names').field('primary').to_pylist(), b.column('bbox').to_pylist()):
                m = n and '駅' in n and '口' in n and pat.search(norm(n))
                if not m: continue
                a, l, rest = m.groups(); l = re.sub('^前', '', l).replace('しのばず', '不忍'); la, lo = (q['ymin'] + q['ymax']) / 2, (q['xmin'] + q['xmax']) / 2
                if NOT.search(l): continue
                s = next((s for i in range(len(a)) for s, x, y in names.get(a[i:], ()) if gap(la, lo, x, y) < 450), None)
                if s is not None: out[s][l].append((la, lo, 3 if not rest.strip(' \u3000)）') else 2 if re.search('ATM|銀行|ALT|券売|売店|NewDays|KIOSK|改札|売場|交番', n) else 1))
    return out

def named(G, S):
    """tên suy ra cho từng cửa của một ga: {thứ tự cửa: tên}"""
    L = {}
    for l, P in S.items():
        if sum(p[2] for p in P) >= 2: c = middle(P); L[l] = (c, sum(p[2] for p in P), len(P), sorted(gap(*c, p[0], p[1]) for p in P)[len(P) // 2])
    out = {}; near = {l: min((gap(*c, g[0], g[1]) for g in G), default=0) for l, (c, *_) in L.items()}
    for i, g in enumerate(G):
        r = sorted((gap(*c, g[0], g[1]), l) for l, (c, *_) in L.items())
        if len(r) < 2 or r[0][0] > near[r[0][1]] + 30: continue
        m, l = r[0]; _, w, n, dev = L[l]
        if m <= 60 and m <= .4 * r[1][0] and w >= 4 and n >= 2 and dev <= 60 or n == 1 and w >= 3 and m <= 15 and r[1][0] >= 60: out[i] = l       # nhiều nơi cùng nói, hoặc một nơi mang đúng tên cửa nằm ngay tại cửa
    return out

def main(check=False):
    db = D.connect(); E = json.load(open(os.path.join(OSM, 'doors.json'), encoding='utf-8')); stops = defaultdict(list); grid = defaultdict(list); names = defaultdict(list); ja = {}
    for i, s, la, lo in db.execute('SELECT id,station_id,lat,lon FROM stop WHERE lat IS NOT NULL ORDER BY rowid'): stops[s].append((i, la, lo)); grid[int(la * 100), int(lo * 100)].append((s, la, lo))
    hub = {s for s, L in stops.items() if sum(i.startswith('JR') for i, *_ in L) > 2}          # ga JR lớn: sân dài, cửa cách giữa ga tới 250 m
    for s, n, la, lo in db.execute('SELECT id,name_ja,lat,lon FROM station'): ja[s] = norm(n); names[norm(n)].append((s, la, lo))
    own = exits.owned(db); op = lambda i: i.split('.')[0]; G = defaultdict(list); free = {s: {op(i) for i, *_ in L if i not in own} - set(SUB) for s, L in stops.items()}   # hãng có tuyến chưa biết cửa ở ga đó
    for la, lo, kind, raw in E['doors']:
        if any(gap(la, lo, *g) < 5 for g in GONE): continue
        near = {}
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for s, x, y in grid[int(la * 100) + a, int(lo * 100) + b]:
                    d = gap(la, lo, x, y) - (100 if s in hub and kind == 't' else 0)
                    if d <= 320 and d < near.get(s, 9e9): near[s] = d
        if not near: continue
        s = next((t for t in sorted(near, key=near.get) if ja[t] + '駅' in norm(raw)), None) or min(near, key=near.get); l = label(raw, ja[s]); l = '' if l in names else l     # 新宿西口, 西口… : tên của một ga khác thì không phải tên cửa
        if kind == 's' and not l and any(op(i) in SUB for i, *_ in stops[s]): continue      # cửa tàu điện ngầm: đã có trong danh sách đánh số
        G[s].append((la, lo, l, raw))
    S = said(names); out = []; ok, bad = 0, []
    for s, L in sorted(G.items()):
        T, more = named(L, S[s]), {}
        for i, l in T.items():
            if L[i][2]: same = L[i][2] == l or l in L[i][2] or L[i][2] in l or L[i][2].replace('改札', '') == l.replace('口', ''); ok += same; bad += [] if same else [(ja[s], L[i][2], l)]
        for i, g in enumerate(L):                                # cửa chưa rõ tên, sát bên một cửa đã rõ tên, mà các nơi quanh đó cũng nói đúng tên ấy
            r = sorted((gap(*middle(P), g[0], g[1]), l) for l, P in S[s].items() if sum(p[2] for p in P) >= 4) if not (g[2] or i in T) else []
            if len(r) > 1 and r[0][0] <= 60 and r[0][0] <= .4 * r[1][0] and any(j != i and (h[2] or T.get(j)) == r[0][1] and gap(g[0], g[1], h[0], h[1]) <= 40 for j, h in enumerate(L)): more[i] = r[0][1]
        T |= more; best = {}
        for i, p, q in stops[s]: i in own or best.setdefault(op(i), []).append((p, q))
        for i, (la, lo, l, raw) in enumerate(L):
            h = next((v for k, v in HINT if k.search(norm(raw))), None); d = {o: min(gap(la, lo, *p) for p in P) for o, P in best.items() if o in free[s]}; m = min(d.values(), default=0)
            o = [k for k in d if (k in h if h is not None else d[k] <= m + (130 if k.startswith('JR') else 50))]     # sân JR dài 200 m trở lên
            if o: out.append([stops[s][0][0], l or T.get(i, ''), la, lo, sorted(o)])
    at = {i: s for s, L in stops.items() for i, *_ in L}
    for i, l, la, lo, *only in KNOWN:
        s = at[i]; out = [g for g in out if not (at[g[0]] == s and gap(la, lo, g[2], g[3]) < 12)]; o = only or sorted(free[s]); out.append([stops[s][0][0], l, la, lo, o])
    out.sort(key=lambda g: (at[g[0]], g[2], g[3])); json.dump(dict(source='OpenStreetMap qua OpenFreeMap ' + E['version'], gates=out), open(os.path.join(FACTS, 'gates.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(out)} cửa ở {len({g[0] for g in out})} ga, {sum(bool(g[1]) for g in out)} cửa có tên; tên suy ra khớp tên ghi sẵn {ok}/{ok + len(bad)}')
    if check: print(*bad, sep='\n')
if __name__ == '__main__': main('--check' in sys.argv)
