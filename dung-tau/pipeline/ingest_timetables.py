#!/usr/bin/env python3
"""Bước 1: nạp ga, tuyến, loại tàu, giờ tàu và chuỗi chạy thẳng vào CSDL SQLite.

Nguồn: Mini Tokyo 3D (MIT; dữ liệu gốc từ 公共交通オープンデータセンター và nhà khai thác).
Mỗi chuyến tàu vật lý ("run") = chuỗi các đoạn nối bằng nt/pt; tàu tách đôi → hai run cùng phần đầu;
tàu ghép → hai run cùng phần cuối; tuyến vòng Yamanote → mỗi run là hai vòng liên tiếp.
"""
import glob, json, os, re, sqlite3, subprocess, sys, time
from collections import defaultdict, Counter
from lib import mt3d as M
from lib.paths import HERE, MT3D, WORK, FACTS

DB = os.path.join(WORK, 'dungtau.sqlite')
CAL = {'Weekday': (1, 0, 0), 'SaturdayHoliday': (0, 1, 1), 'Saturday': (0, 1, 0), 'Holiday': (0, 0, 1)}

# Tàu phải mua thêm vé (đặc cấp, tàu ghế đặt trước). Các "特急" của Keio, Keikyu, Keisei, Tokyu… KHÔNG tính thêm tiền.
PAID = {t for t in M.TYPES if re.search(r'^(JR-East|JR-Central|Seibu|Tobu|Odakyu|OdakyuHakone|Izukyu|IzuHakone|Fujikyu|TokyoMetro)\.LimitedExpress$', t)
        or re.search(r'(TJ-Liner|TH-LINER|S-TRAIN|HaijimaLiner|KeioLiner|Skyliner|Morningliner|Eveningliner|MorningWing|EveningWing|WingPass|SL-|SLTaiju|Q-SEAT)', t)}

def minutes(t):
    h, m = t.split(':')
    return int(h) * 60 + int(m)

def load_segments():
    seg = {}
    for f in sorted(glob.glob(os.path.join(MT3D, 'data/train-timetables/*.json'))):
        for x in json.load(open(f, encoding='utf-8')):
            seg[x['id']] = x
    return seg

def times(x, start=None):
    """[(ga, đến, đi)] theo phút ngày khai thác, tự cộng 1440 khi qua nửa đêm."""
    out = []; prev = start; base = 0
    for s in x['tt']:
        a = minutes(s['a']) if 'a' in s else None
        d = minutes(s['d']) if 'd' in s else None
        r = []
        for v in (a, d):
            if v is None:
                r.append(None); continue
            v += base
            if prev is not None and v < prev - 720:
                base += 1440; v += 1440
            elif prev is None and v < 180:   # đoạn bắt đầu 0–3 giờ sáng thuộc ngày khai thác hôm trước
                base += 1440; v += 1440
            prev = v if prev is None else max(prev, v); r.append(v)
        out.append([s['s'], r[0], r[1]])
    return out

def main():
    t0 = time.time()
    if os.path.exists(DB):
        os.remove(DB)
    db = sqlite3.connect(DB); db.executescript(open(os.path.join(HERE, 'migrations/001_init.sql'), encoding='utf-8').read())
    seg = load_segments()
    print('đoạn', len(seg))
    # --- nguồn
    head = subprocess.run(['git', '-C', MT3D, 'log', '-1', '--format=%h %cs'], capture_output=True, text=True).stdout.strip()
    db.executemany('INSERT INTO source VALUES (?,?,?,?,?,?,?,?)', [
        ('mt3d', 'Mini Tokyo 3D (giờ tàu, ga, tuyến)', 'https://github.com/nagix/mini-tokyo-3d', 'MIT', 'https://github.com/nagix/mini-tokyo-3d/blob/master/LICENSE', head, head.split()[-1], 'Dữ liệu gốc: Public Transportation Open Data Center (ODPT) và nhà khai thác'),
        ('jawiki', 'Wikipedia tiếng Nhật (số km, mã ga, bảng のりば, bảng giá)', 'https://ja.wikipedia.org/', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/', None, None, None),
        ('osm', 'OpenStreetMap (sân ga, quan hệ tuyến)', 'https://www.openstreetmap.org/', 'ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/', 'planet 2026-12-14', None, None),
        ('farechart', 'farechart (km JR East, giảm giá đổi hãng)', 'https://github.com/smartfoloo/farechart', 'MPL-2.0', 'https://www.mozilla.org/MPL/2.0/', None, None, None),
    ])
    # --- hãng, tuyến
    upd = {}
    hist = os.environ.get('SRC_MT3D_HISTORY', '/home/user/nagix/mt3d-history')
    if os.path.isdir(hist):
        cur = None
        for l in subprocess.run(['git', '-C', hist, 'log', '--format=@%cs', '--name-only', '--', 'data/train-timetables'], capture_output=True, text=True).stdout.splitlines():
            if l.startswith('@'): cur = l[1:]
            elif l.endswith('.json'): upd.setdefault(os.path.basename(l), cur)
    file_of = {}
    for f in glob.glob(os.path.join(MT3D, 'data/train-timetables/*.json')):
        for x in json.load(open(f, encoding='utf-8')):
            file_of[x['r']] = os.path.basename(f)
    for o, v in M.OPS.items():
        db.execute('INSERT INTO operator VALUES (?,?,?,?,1)', (o, v['title']['ja'], v['title'].get('en'), None))
    for l in {M.op_of(l) for l in M.RAIL} - set(M.OPS):
        db.execute('INSERT INTO operator VALUES (?,?,?,?,1)', (l, l, l, None))
    for l, r in M.RAIL.items():
        db.execute('INSERT INTO line VALUES (?,?,?,?,?,?,?,?,?,?)', (l, M.op_of(l), r['title']['ja'], r['title'].get('en'), r.get('color'), None, r.get('ascending'), r.get('descending'), upd.get(file_of.get(l)), 'mt3d'))
    # --- ga vật lý: gộp các "ga × tuyến" cùng tên trong 500 m, cùng khu đổi tàu nếu nằm trong station-groups
    par = {}
    def find(x):
        while par.setdefault(x, x) != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    ALL = [s for r in M.RAIL.values() for s in r['stations']]
    by = defaultdict(list)
    for s in ALL:
        by[M.key(M.ja(s))].append(s)
    def dist(a, b):
        a, b = M.STA[a].get('coord'), M.STA[b].get('coord')
        return 0 if not a or not b else (((a[0]-b[0])*91000)**2 + ((a[1]-b[1])*111000)**2)**.5
    for v in by.values():
        for i, a in enumerate(v):
            for b in v[:i]:
                if dist(a, b) < 700: par[find(a)] = find(b)
    roots = {}
    for s in ALL: roots.setdefault(find(s), len(roots))
    cpar = {}
    def cf(x):
        while cpar.setdefault(x, x) != x:
            cpar[x] = cpar[cpar[x]]; x = cpar[x]
        return x
    known = set(ALL)
    for g in M.GROUPS:
        ids = [roots[find(s)] for sub in g for s in sub if s in known]
        for i in ids[1:]: cpar[cf(i)] = cf(ids[0])
    members = defaultdict(list)
    for s in ALL: members[roots[find(s)]].append(s)
    for i, m in members.items():
        c = [M.STA[s]['coord'] for s in m if M.STA[s].get('coord')]
        # tên hiển thị: bản viết phổ biến nhất
        n = Counter(M.ja(s) for s in m).most_common(1)[0][0]; e = Counter(M.STA[s]['title']['en'] for s in m).most_common(1)[0][0]
        db.execute('INSERT INTO station VALUES (?,?,?,?,?,?,?,?)', (i, n, None, e, sum(x[1] for x in c)/len(c) if c else None, sum(x[0] for x in c)/len(c) if c else None, None, cf(i)))
    WL = json.load(open(os.path.join(FACTS, 'wiki_lines.json'), encoding='utf-8'))
    from build_fares import BORROW
    for l, r in M.RAIL.items():
        w = WL.get(l, {})
        for q, s in enumerate(r['stations']):
            c = M.STA[s].get('coord') or [None, None]
            db.execute('INSERT OR IGNORE INTO stop VALUES (?,?,?,?,?,?,?,?,?)', (s, l, roots[find(s)], q, w.get('code', {}).get(s), c[1], c[0], w.get('km', {}).get(s), BORROW.get(s)))
    for x in json.load(open(os.path.join(MT3D, 'data/poi.json'), encoding='utf-8')):
        pass
    exits = {x['id']: x for x in json.load(open(os.path.join(MT3D, 'data/poi.json'), encoding='utf-8'))}
    seen = set()
    for s in ALL:
        for e in M.STA[s].get('exit') or []:
            if e in exits and e not in seen:
                seen.add(e); c = exits[e]['coord']; lab = e.split('.')[-1]
                t = exits[e].get('title') or {}
                db.execute('INSERT INTO station_exit VALUES (?,?,?,?,?)', (e, roots[find(s)], t.get('ja') or lab, c[1], c[0]))
    # --- loại tàu, lịch, ga cuối
    for t, v in M.TYPES.items():
        db.execute('INSERT INTO train_type VALUES (?,?,?,?,?)', (t, None, v['title']['ja'], v['title'].get('en'), 1 if t in PAID else 0))
    db.executemany('INSERT INTO calendar VALUES (?,?,?,?)', [(k,)+v for k, v in CAL.items()])
    # --- đoạn + giờ dừng
    start = {}
    def run_time(k, prev_end):
        """giờ của đoạn k biết đoạn trước kết thúc lúc prev_end"""
        return times(seg[k], prev_end)
    order = []; T = {}
    heads = [k for k, x in seg.items() if not x.get('pt')]
    stack = [(k, None) for k in heads]
    while stack:
        k, pe = stack.pop()
        if k in T: continue
        T[k] = run_time(k, pe); end = max(v for v in T[k][-1][1:] if v is not None)
        for n in seg[k].get('nt') or []:
            stack.append((n, end))
    for k in seg:                      # vòng kín không có đầu: tính riêng
        if k not in T: T[k] = times(seg[k])
    fixed = 0
    for k, tt in T.items():            # giờ đi lùi trong một đoạn: lỗi của nguồn, giữ thứ tự bằng giờ trước đó
        p = None
        for r in tt:
            for i in (1, 2):
                if r[i] is not None:
                    if p is not None and r[i] < p: r[i] = p; fixed += 1
                    p = r[i]
    def cal(k):
        return next(p for p in k.split('.')[3:] if p in CAL)
    dests = {}
    for k, x in seg.items():
        ds = x.get('ds') or []
        for d in ds: dests[d] = 1
        db.execute('INSERT INTO segment VALUES (?,?,?,?,?,?,?,?)', (k, x['r'], x['n'], x['y'], x['d'], cal(k), json.dumps(ds), json.dumps([n.get('ja') if isinstance(n, dict) else n for n in x['nm']], ensure_ascii=False) if x.get('nm') else None))
        db.executemany('INSERT INTO stop_time VALUES (?,?,?,?,?)', [(k, i, s, a, d) for i, (s, a, d) in enumerate(T[k])])
        for n in x.get('nt') or []:
            db.execute('INSERT INTO through_service VALUES (?,?)', (k, n))
    for d in dests:
        t = M.STA.get(d)
        db.execute('INSERT INTO terminal VALUES (?,?,?,?)', (d, M.ja(d) if t else d.split('.')[-1], t['title'].get('en') if t else d.split('.')[-1], d if d in known else None))
    # --- chuyến vật lý
    def loop_line(k): return seg[k]['r'] == 'JR-East.Yamanote'
    runs = []; badjoin = []
    def join(prev, k):
        """prev: [(đoạn, i0, i1)] → thêm đoạn k; xử lý đoạn chồng nhau (Jōban: Kashiwa–Nippori có ở cả hai tuyến)"""
        p, i0, i1 = prev[-1]; first = T[k][0]; last = T[p][i1]
        if last[1] is not None and first[2] < last[1]:
            key = M.key(M.ja(first[0]))
            j = next((i for i in range(i1, i0, -1) if M.key(M.ja(T[p][i][0])) == key and (T[p][i][1] or 0) <= first[2]), None)
            badjoin.append((p, k, j))
            if j is None: return None
            return prev[:-1] + [(p, i0, j), (k, 0, len(T[k])-1)]
        return prev + [(k, 0, len(T[k])-1)]
    def expand(k, acc):
        a = [(k, 0, len(T[k])-1)] if not acc else join(acc, k)
        if a is None: runs.append(acc); expand(k, None); return
        nx = seg[k].get('nt') or []
        if not nx: runs.append(a)
        for n in nx: expand(n, a)
    sys.setrecursionlimit(10000)
    for k in heads:
        if loop_line(k):
            ch = [k]
            while seg[ch[-1]].get('nt'): ch.append(seg[ch[-1]]['nt'][0])
            if len(ch) == 1: runs.append([(k, 0, len(T[k])-1)])
            for a, b in zip(ch, ch[1:]): runs.append([(a, 0, len(T[a])-1), (b, 0, len(T[b])-1)])
        else:
            expand(k, None)
    for i, r in enumerate(runs):
        db.execute('INSERT INTO run VALUES (?,?,?)', (i, cal(r[0][0]), None))
        db.executemany('INSERT INTO run_segment VALUES (?,?,?,?,?)', [(i, o, k, a, b) for o, (k, a, b) in enumerate(r)])
    db.commit()
    c = db.execute
    print('ga vật lý', c('select count(*) from station').fetchone()[0], 'ga×tuyến', c('select count(*) from stop').fetchone()[0], 'giờ dừng', c('select count(*) from stop_time').fetchone()[0],
          'chuyến', len(runs), 'lối ra', len(seen), 'giờ sửa', fixed, 'nối chồng', badjoin[:6], 'tàu thu thêm tiền', len(PAID))
    inrun = {a for r in runs for a, _, _ in r}; miss = [k for k in seg if k not in inrun]
    print('đoạn không nằm trong chuyến nào', len(miss), miss[:4], '%.1fs' % (time.time()-t0), '%.0f MB' % (os.path.getsize(DB)/1e6))

if __name__ == '__main__':
    main()
