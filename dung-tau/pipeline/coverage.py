#!/usr/bin/env python3
"""Kiểm kê độ phủ: đối chiếu mọi nhà ga trên OpenStreetMap ở 7 tỉnh Kantō với dữ liệu của app, rồi viết docs/COVERAGE.md.

Ga nào trên bản đồ mà app không có, và cũng chưa được ghi rõ lý do trong facts/gaps.py, thì bước này báo lỗi."""
import gzip, json, os, re, sys
from collections import Counter, defaultdict
import pyarrow.parquet as pq
from shapely import prepared, wkb
from shapely.geometry import Point
from lib import db as dbm, mt3d as M
from lib.paths import APP, DATA, OVERTURE
from facts.gaps import NOT_TRANSIT, NO_TIMETABLE, OTHER
from facts.ic_cards import ONLY
REV = '2026-03-14'   # đợt đổi giờ toàn vùng gần nhất
PREF = {'JP-13': '東京都 · Tokyo', 'JP-14': '神奈川県 · Kanagawa', 'JP-11': '埼玉県 · Saitama', 'JP-12': '千葉県 · Chiba', 'JP-08': '茨城県 · Ibaraki', 'JP-09': '栃木県 · Tochigi', 'JP-10': '群馬県 · Gunma'}
OUT = {'JP-22': '静岡県 · Shizuoka', 'JP-19': '山梨県 · Yamanashi', 'JP-07': '福島県 · Fukushima', 'JP-20': '長野県 · Nagano'}

def osm(db):
    """Mỗi ga OSM trong 7 tỉnh → khớp / đã ghi lý do / chưa rõ."""
    A = [(r['region'], prepared.prep(wkb.loads(r['geometry']))) for r in pq.read_table(os.path.join(OVERTURE, 'divarea.parquet'), filters=[('subtype', '=', 'region')]).to_pylist() if r['region'] in PREF]
    near = defaultdict(list)
    for n, la, lo in db.execute('SELECT name_ja,lat,lon FROM station'): near[(round(la * 50), round(lo * 50))].append((M.key(n), la, lo))
    why = {M.key(n): ('missing', l) for l, _, _, st, _, _ in NO_TIMETABLE for n in st} | {M.key(n): ('other', w) for w, st in NOT_TRANSIT.items() for n in st}
    out = defaultdict(lambda: defaultdict(set)); nameless = 0
    for r in pq.read_table(os.path.join(OVERTURE, 'infra.parquet'), filters=[('class', 'in', ['railway_station', 'subway_station', 'railway_halt'])]).to_pylist():
        c = wkb.loads(r['geometry']).centroid; p = next((k for k, g in A if g.contains(Point(c.x, c.y))), None)
        if not p: continue
        nm = (r['names'] or {}).get('primary')
        if not nm: nameless += 1; continue
        k = M.key(re.sub(r'\(.*?\)|（.*?）', '', nm)); a, b = round(c.y * 50), round(c.x * 50)
        hit = any(k == q and ((la - c.y) * 111000) ** 2 + ((lo - c.x) * 90600) ** 2 < 900 ** 2 for i in (-1, 0, 1) for j in (-1, 0, 1) for q, la, lo in near.get((a + i, b + j), ()))
        kind, note = ('ok', '') if hit else why.get(k, ('unknown', ''))
        out[p][kind].add((nm if kind != 'ok' else k, note))
    return out, nameless

def main():
    db = dbm.connect(); q = lambda s, *a: db.execute(s, a).fetchall(); one = lambda s, *a: q(s, *a)[0][0]
    O, nameless = osm(db); lost = sorted((p, n) for p, v in O.items() for n, _ in v['unknown'])
    if lost: print('GA CHƯA RÕ LÝ DO (thêm vào facts/gaps.py):', lost, file=sys.stderr); sys.exit(1)
    Q = json.load(open(os.path.join(DATA, 'quality.json'), encoding='utf-8')); P = json.load(open(os.path.join(DATA, 'places.json'), encoding='utf-8'))
    with gzip.open(os.path.join(DATA, 'timetable.bin.gz')) as f: b = f.read(); trips = json.loads(b[4:4 + int.from_bytes(b[:4], 'little')])['meta']['trips']
    sta = dict(q('SELECT prefecture, COUNT(*) FROM station GROUP BY 1')); node = q("SELECT s.id, s.line_id, l.operator_id, (SELECT COUNT(*) FROM platform_choice c WHERE c.stop_id=s.id), (SELECT SUM(c.status='agree') FROM platform_choice c WHERE c.stop_id=s.id), (SELECT SUM(json_array_length(c.numbers)=1) FROM platform_choice c WHERE c.stop_id=s.id) FROM stop s JOIN line l ON l.id=s.line_id WHERE s.alias_of IS NULL")
    # hướng có tàu chạy của từng ga × tuyến: chỉ tính những hướng thật sự có tàu dừng và đi tiếp
    live = defaultdict(set)
    for s, d in q('SELECT DISTINCT t.stop_id, g.direction FROM stop_time t JOIN segment g ON g.id=t.segment_id WHERE t.dep IS NOT NULL'): live[s].add(d)
    pc = defaultdict(lambda: [0, 0, 0, 0]); lc = defaultdict(lambda: [0, 0, 0, 0])
    for s, l, o, n, two, single in node:
        w = max(len(live.get(s, ())), n)
        for t in (pc[o], lc[l]): t[0] += w; t[1] += n; t[2] += two or 0; t[3] += single or 0
    tr = defaultdict(Counter)
    for l, w, s, h, n in q('SELECT g.line_id, c.weekday, c.saturday, c.sunday_holiday, COUNT(*) FROM segment g JOIN calendar c ON c.id=g.calendar_id GROUP BY 1,2,3,4'):
        for k, on in (('w', w), ('s', s), ('h', h)): tr[l][k] += n * on
    L = q('SELECT l.id, l.operator_id, l.name_ja, l.name_en, l.code, l.timetable_updated, (SELECT COUNT(*) FROM stop s WHERE s.line_id=l.id) FROM line l ORDER BY l.rowid'); ops = q('SELECT id, name_ja, name_en, ic_accepted FROM operator WHERE id IN (SELECT operator_id FROM line) ORDER BY rowid')
    pct = lambda a, b: f'{100 * a / b:.0f}%' if b else '–'; D = lambda n: f'{n:,}'.replace(',', '.'); old = [x for x in L if x[5] and x[5] < REV]
    fares = defaultdict(set)   # mạng giá vé của từng hãng (ga mượn của hãng khác thì không tính)
    for o, n in q("SELECT substr(f.stop_id,1,instr(f.stop_id,'.')-1), f.network_id FROM fare_stop f JOIN stop s ON s.id=f.stop_id WHERE s.alias_of IS NULL GROUP BY 1,2 HAVING COUNT(*)>1 OR f.network_id='Shibayama'"): fares[o].add(n)
    FN = {r[0]: r[1:] for r in q('SELECT id, revised, ic_accepted, missing FROM fare_network')}
    T = [sum(v[i] for v in pc.values()) for i in range(4)]; src = dict(q('SELECT id, version FROM source'))
    M_ = []; w = M_.append
    w('# Độ phủ dữ liệu\n\n> Tệp này do `pipeline/coverage.py` viết ra từ dữ liệu thật của app. Đừng sửa tay; chạy `python3 build.py report` để viết lại.\n')
    w(f"Nguồn giờ tàu: Mini Tokyo 3D bản `{src['mt3d']}`. Đối chiếu ga: OpenStreetMap qua Overture `{P['release']}`.\n")
    w('## Tóm tắt\n\n| Hạng mục | Có trong app |\n|---|---|')
    w(f"| Hãng | {len(ops)} |\n| Tuyến | {len(L)} |\n| Nhà ga | {D(sum(sta.values()))} (trong 7 tỉnh: {D(sum(sta.get(p, 0) for p in PREF))}) |\n| Ga × tuyến | {D(one('SELECT COUNT(*) FROM stop'))} |\n| Chuyến tàu (trọn hành trình, kể cả chạy thẳng) | {D(trips)} |\n| Giờ dừng | {D(one('SELECT COUNT(*) FROM stop_time'))} |\n| Nối chạy thẳng 直通 | {D(one('SELECT COUNT(*) FROM through_service'))} |")
    w(f"| Ga × tuyến × hướng có số sân ga | {D(T[1])} / {D(T[0])} ({pct(T[1], T[0])}); hai nguồn khớp nhau {D(T[2])}; chỉ đúng một số {D(T[3])} |\n| Mạng giá vé | {sum(1 for v in FN.values() if not v[2])} / {len(FN)} |\n| Lối ra có tên hoặc số | {D(one('SELECT COUNT(*) FROM station_exit'))} ở {D(one('SELECT COUNT(DISTINCT station_id) FROM station_exit'))} ga |\n| Địa điểm tìm được (cửa hàng, trường, bệnh viện, công viên…) | {D(P['count'])} |\n")
    w('## Theo tỉnh\n\nCột "trên bản đồ" là số tên ga khác nhau mà OpenStreetMap ghi là ga chở khách. Mỗi ga trên bản đồ hoặc khớp với app (cùng tên, cách dưới 900 m), hoặc nằm trong danh sách thiếu.\n')
    w('| Tỉnh | Ga trong app | Trên bản đồ | Khớp | Còn thiếu |\n|---|--:|--:|--:|---|')
    for p, n in PREF.items():
        ok, miss = len(O[p]['ok']), sorted(x for x, _ in O[p]['missing']); w(f"| {n} | {sta.get(p, 0)} | {ok + len(miss)} | {ok} ({100 * ok / (ok + len(miss)):.1f}%) | {'、'.join(miss) or 'không'} |")
    a, b = sum(len(O[p]['ok']) for p in PREF), sum(len(O[p]['missing']) for p in PREF); w(f'| **Cả 7 tỉnh** | **{sum(sta.get(p, 0) for p in PREF)}** | **{a + b}** | **{a} ({100 * a / (a + b):.1f}%)** | **{b} ga** |\n')
    w('Ngoài 7 tỉnh, app có thêm các ga mà tàu chạy thẳng tới: ' + ', '.join(f'{OUT[p]} {n}' for p, n in sorted(sta.items(), key=lambda x: -x[1]) if p in OUT) + '.\n')
    w(f'Bản đồ còn ghi những thứ không phải ga để đi lại, nên không tính ({nameless} điểm không tên cũng bỏ qua):\n')
    ex = defaultdict(set)
    for p in PREF:
        for n, y in O[p]['other']: ex[y].add(n)
    for y in NOT_TRANSIT:
        if ex[y]: w(f"- {y}: {'、'.join(sorted(ex[y]))}")
    w('\n## Ga đang chở khách mà app chưa có\n\nKhông nguồn mở nào có giờ tàu cho các ga này. App không bịa: tìm tới đó thì app chỉ đường tới ga gần nhất có dữ liệu.\n\n| Tuyến | Hãng | Tỉnh | Ga | Ai có dữ liệu | Vì sao chưa có |\n|---|---|---|---|---|---|')
    for l, o, p, st, who, y in NO_TIMETABLE: w(f"| {l} | {o} | {p} | {'、'.join(st)} | {who} | {y} |")
    w('\n## Những thứ khác chưa có\n\n| Phạm vi | Thiếu gì | Cần nguồn nào | Vướng ở đâu | Mức |\n|---|---|---|---|---|')
    for ar, _, d, need, blk, sev in OTHER: w(f"| {ar} | {d} | {need} | {blk} | {'chưa có' if sev == 'missing' else 'có một phần'} |")
    w(f'\n## Tuyến có giờ tàu cũ\n\nĐợt đổi giờ toàn vùng gần nhất là {REV}. {len(old)} / {len(L)} tuyến dưới đây có giờ sửa lần cuối trước ngày đó. Nhiều tuyến nhỏ không đổi giờ hằng năm nên chưa chắc đã sai, nhưng app vẫn gắn cảnh báo "giờ tàu có thể cũ" ở mỗi chặng dùng tới.\n\n| Sửa lần cuối | Tuyến |\n|---|---|')
    by = defaultdict(list)
    for x in old: by[x[5]].append(x[2])
    for d in sorted(by): w(f"| {d} | {'、'.join(by[d])} |")
    w('\n## Theo hãng\n\nSân ga: phần trăm ga × tuyến × hướng có số sân; "khớp" là hai nguồn độc lập (Wikipedia tiếng Nhật và OpenStreetMap) ghi giống nhau. Chỗ chưa có số thì app nhắc xem bảng ở ga.\n\n| Hãng | Tuyến | Ga × tuyến | Sân ga: có số | khớp 2 nguồn | Bảng giá từ ngày | Thẻ IC |\n|---|--:|--:|--:|--:|---|---|')
    for o, ja, en, ic in ops:
        ls = [x for x in L if x[1] == o]; f = sorted({FN[n][0] or '' for n in fares[o] if not FN[n][2]}); mis = [n for n in fares[o] if FN[n][2]]; ics = {FN[n][1] for n in fares[o]}; part = any(l.split('.')[0] == o for l in ONLY)
        w(f"| {ja} · {en} | {len(ls)} | {sum(x[6] for x in ls)} | {pct(pc[o][1], pc[o][0])} | {pct(pc[o][2], pc[o][0])} | {'**chưa có bảng giá**' if mis and not f else ', '.join(f)} | {'có, trừ vài ga' if part else 'có' if ics == {1} else 'không' if ics == {0} else 'có, trừ vài tuyến'} |")
    w('\n## Chỗ không quẹt được Suica, PASMO\n\nApp nhắc mua vé giấy trước khi vào cổng, và tính theo giá vé giấy.\n')
    w('- Cả tuyến không nhận thẻ: ' + '、'.join(x[2] for x in L if any(not FN[n][1] for n, in q('SELECT DISTINCT network_id FROM fare_stop f JOIN stop s ON s.id=f.stop_id WHERE s.line_id=? AND s.alias_of IS NULL', x[0]))) + '.')
    for l, ok in ONLY.items(): w(f"- {next(o[1] for o in ops if o[0] == M.op_of(l))} {next(x[2] for x in L if x[0] == l)}: chỉ quẹt được ở {'、'.join(ok)}.")
    w('- Không đi xuyên từ vùng Suica (JR東日本) sang vùng TOICA (JR東海) bằng thẻ được, qua 熱海 hoặc 国府津.')
    w('\n## Từng tuyến\n\nSố chuyến là số đoạn tàu trên tuyến đó trong một ngày (tàu chạy thẳng qua hai tuyến được đếm ở cả hai).\n\n| Tuyến | Hãng | Ký hiệu | Ga | Ngày thường | Thứ Bảy | CN, lễ | Giờ sửa lần cuối | Sân ga có số |\n|---|---|---|--:|--:|--:|--:|---|--:|')
    N = {o[0]: o[1] for o in ops}
    for l, o, ja, en, code, upd, n in L: w(f"| {ja} | {N[o]} | {code or ''} | {n} | {tr[l]['w']} | {tr[l]['s']} | {tr[l]['h']} | {upd}{' ⚠' if upd < REV else ''} | {pct(lc[l][1], lc[l][0])} |")
    os.makedirs(os.path.join(APP, 'docs'), exist_ok=True); open(os.path.join(APP, 'docs', 'COVERAGE.md'), 'w', encoding='utf-8').write('\n'.join(M_) + '\n')
    print(f'khớp {a}/{a + b} ga trên bản đồ, thiếu {b}, tuyến cũ {len(old)}, sân ga {T}')

if __name__ == '__main__': main()
