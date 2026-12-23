#!/usr/bin/env python3
"""Số sân ga theo OpenStreetMap: đi dọc từng quan hệ tuyến (route), khớp với tuyến và hướng của mình → facts/platforms_osm.json

Chỉ lấy ref/local_ref dạng số của điểm dừng, hoặc của sân ga đi kèm nếu sân đó chỉ có một số.
"""
import json, os, re, sys, pickle
from collections import defaultdict, Counter
from lib import mt3d as M
from lib import db as dbm
from lib.paths import FACTS, OSM

# quan hệ của Shinkansen và tàu phải mua thêm vé: sân của chúng không phải sân của tàu thường cùng tuyến
SKIP = re.compile(r'新幹線|Shinkansen|^(のぞみ|ひかり|こだま|はやぶさ|はやて|やまびこ|なすの|つばさ|こまち|とき|たにがわ|あさま|はくたか|かがやき|つるぎ|さくら|みずほ)|踊り子|しおさい|さざなみ|わかしお|あずさ|かいじ|富士回遊|はちおうじ|おうめ|'
                  r'ひたち(?!なか)|ときわ|成田エクスプレス|(?<!舎人)ライナー|ロマンスカー|スペーシア|りょうもう|リバティ|ラビュー|ちちぶ|小江戸|あかぎ|特急 新')
def num(t):
    for q in ('local_ref', 'ref:platform', 'railway:track_ref', 'ref'):
        v = t.get(q)
        if v and re.fullmatch(r'\s*\d{1,3}(\s*[;,・/\-]\s*\d{1,3})*\s*', v): return [str(int(x)) for x in re.findall(r'\d+', v)]
    return []

def finder(db):
    """hàm trả về các ga×tuyến khớp tên trong 700 m quanh một điểm của OSM: [(cách bao xa, ga×tuyến, ga)]"""
    near = defaultdict(list)
    for s, i, la, lo in db.execute('SELECT id,station_id,lat,lon FROM stop'):
        if la: near[(round(la*50), round(lo*50))].append((s, i, la, lo))
    def stations(f):
        la, lo = f['y'], f['x']; n = f['n'] or f['t'].get('name:ja'); out = []
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for s, i, y, x in near.get((round(la*50)+a, round(lo*50)+b), ()):
                    d = (((x-lo)*91000)**2 + ((y-la)*111000)**2)**.5
                    if d < 700 and (not n or M.key(re.sub(r'\(.*?\)|（.*?）', '', n)) == M.key(M.ja(s))): out.append((d, s, i))
        return out
    return stations

def walk(R, stations, stat):
    """Đi dọc từng quan hệ tuyến: ([điểm dừng, đối tượng, số của điểm dừng, số của sân, sân], [{tuyến: ga×tuyến}], các tuyến của mình khớp với quan hệ này)"""
    F = R['feat']
    for r in R['routes']:
        t = r['tags']; stops = []
        if SKIP.search(t.get('name') or '') or '新幹線' in ' '.join(map(str, t.values())): stat['bỏ vì Shinkansen/tàu mua vé thêm'] += 1; continue
        for m, role in r['mem']:
            f = F.get(m)
            if not f: continue
            if f['c'] == 'stop_position' or (m[0] == 'n' and f['c'] in ('railway_station', 'subway_station', 'railway_halt')): stops.append([m, f, num(f['t']) if f['c'] == 'stop_position' else [], None, None])
            elif f['c'] == 'platform' and stops:
                p = num(f['t']); d = (((f['x']-stops[-1][1]['x'])*91000)**2 + ((f['y']-stops[-1][1]['y'])*111000)**2)**.5
                if p and d < 400: stops[-1][3] = p
                if d < 150: stops[-1][4] = f
        if len(stops) < 2: continue
        cand = [dict((M.line_of(s), (s, i)) for d, s, i in sorted(stations(x[1]), reverse=True)) for x in stops]
        cnt = Counter(l for c in cand for l in c)
        if not cnt: stat['bỏ vì không khớp ga nào'] += 1; continue
        # tuyến phủ nhiều điểm dừng nhất; cộng thêm các tuyến phủ phần còn lại (chạy thẳng)
        chosen = set(); left = set(range(len(stops)))
        for l, c in cnt.most_common():
            cov = {i for i in left if l in cand[i]}
            if len(cov) >= max(2, .3 * len(stops)) or (len(cov) >= 2 and chosen): chosen.add(l); left -= cov
            if len(left) == 0: break
        stat['quan hệ dùng'] += 1; yield stops, cand, chosen

def main():
    WL = json.load(open(os.path.join(FACTS, 'wiki_lines.json'), encoding='utf-8'))
    code = {s: re.sub(r'\D', '', c).lstrip('0') for w in WL.values() for s, c in w.get('code', {}).items()}
    R = json.load(open(os.path.join(OSM, 'routes.json'), encoding='utf-8')); F = R['feat']; stations = finder(dbm.connect()); stat = Counter()
    seq = defaultdict(dict)
    for l, r in M.RAIL.items():
        for q, s in enumerate(r['stations']): seq[l].setdefault(s, q)
    res = defaultdict(Counter)
    for stops, cand, chosen in walk(R, stations, stat):
        for l in list(chosen):
            idx = [(k, seq[l][cand[k][l][0]]) for k in range(len(stops)) if l in cand[k]]
            for a, (k, q) in enumerate(idx):
                nb = idx[a+1][1] - q if a+1 < len(idx) else q - idx[a-1][1] if a else 0
                if nb == 0: continue
                if abs(nb) > len(seq[l]) / 2 and l == 'JR-East.Yamanote': nb = -nb
                d = 0 if nb > 0 else 1; m, f, p, q2, _ = stops[k]
                g = p if p else (q2 if q2 and len(q2) == 1 else [])
                if g and 'local_ref' not in f['t'] and p and g[0] == code.get(cand[k][l][0], '-'): continue  # đó là số hiệu ga chứ không phải số sân
                if l in ('MIR.TsukubaExpress', 'Toei.NipporiToneri') and 'local_ref' not in f['t']: continue
                if len(g) == 1: res[(cand[k][l][0], d)][g[0]] += 1
    islands = {}   # ga×tuyến → các cặp số ở hai mép một thềm; ở ga nhiều hãng cùng có sân 1, 2… thì lấy thềm gần điểm đỗ của tuyến nhất
    for k, f in F.items():
        if f['c'] == 'platform':
            p = num(f['t'])
            if len(p) == 2:
                for d, s, i in stations(f): q = islands.setdefault(s, {}); a = tuple(sorted(p, key=int)); q[a] = min(d, q.get(a, 1e9))
    pairs = {}
    for s, q in islands.items():
        got = set(); keep = []
        for a, d in sorted(q.items(), key=lambda x: x[1]):
            if d < 350 and not got & set(a): got |= set(a); keep.append(a)
        if keep: pairs[s] = sorted(keep, key=lambda a: int(a[0]))
    out = {f'{s}|{d}': dict(c) for (s, d), c in sorted(res.items())}
    json.dump(dict(stops=out, islands={k: v for k, v in sorted(pairs.items())}), open(os.path.join(FACTS, 'platforms_osm.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(dict(stat), 'nút có số', len(out), 'ga×tuyến có sân đôi', len(pairs))
if __name__ == '__main__': main()
