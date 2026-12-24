#!/usr/bin/env python3
"""Ghi nốt vào CSDL: mạng giá vé, phiên bản từng nguồn, và danh sách những chỗ còn thiếu."""
import json, os, subprocess
from lib import db as dbm, mt3d as M
from lib.paths import DATA, FACTS, FARECHART
from facts.gaps import NO_TIMETABLE, OTHER

def head(d):
    r = subprocess.run(['git', '-C', d, 'log', '-1', '--format=%h %cs'], capture_output=True, text=True); return r.stdout.strip() or None

def fares(db):
    F = json.load(open(os.path.join(FACTS, 'fares.json'), encoding='utf-8'))
    for t in ('fare_stop', 'fare_band', 'fare_pair', 'fare_edge', 'fare_node', 'fare_discount', 'fare_network'): db.execute(f'DELETE FROM {t}')
    known = {'nodes', 'edges', 'bands', 'local', 'pairs', 'rev', 'src', 'noIC', 'missing'}   # noICAt (ga JR không có máy quẹt) nằm trong cột rules
    for k, d in F['nets'].items():
        db.execute('INSERT INTO fare_network VALUES (?,?,?,?,?,?)', (k, d.get('rev'), d.get('src'), 0 if d.get('noIC') else 1, d.get('missing'), json.dumps({a: b for a, b in d.items() if a not in known}, ensure_ascii=False)))
        db.executemany('INSERT INTO fare_node VALUES (?,?,?)', [(k, i, n) for i, n in enumerate(d['nodes'])])
        db.executemany('INSERT INTO fare_edge VALUES (?,?,?,?,?,?)', [(k, e[0], e[1], e[2], e[3] if len(e) > 3 else e[2], e[4] if len(e) > 4 else 0) for e in d.get('edges') or []])
        for kind, rows in (('main', d.get('bands') or []), ('local', d.get('local') or [])): db.executemany('INSERT INTO fare_band VALUES (?,?,?,?,?)', [(k, kind, r[0], r[1], r[2]) for r in rows])   # local = 地方交通線
        db.executemany('INSERT INTO fare_pair VALUES (?,?,?,?,?)', [(k, *p) for p in d.get('pairs') or []])
    db.executemany('INSERT INTO fare_stop VALUES (?,?,?)', [(s, n[0], n[1]) for s, n in F['stops'].items() if n])
    db.execute('UPDATE operator SET ic_accepted = COALESCE((SELECT MAX(n.ic_accepted) FROM fare_network n WHERE n.id IN (SELECT DISTINCT f.network_id FROM fare_stop f WHERE f.stop_id LIKE operator.id || \'.%\')), ic_accepted)')
    db.executemany('INSERT INTO fare_discount(body,source_url) VALUES (?,?)', [(json.dumps({a: b for a, b in d.items() if a != 'src'}, ensure_ascii=False), d.get('src')) for d in F['discounts']])

def sources(db):
    P = json.load(open(os.path.join(FACTS, 'platforms_wiki.json'), encoding='utf-8'))['rev'].values(); w = [v[1] for v in P if v and len(v) > 1]
    db.execute('UPDATE source SET version=? WHERE id=?', (f'{len(w)} bài về ga, bản {min(w)} … {max(w)}', 'jawiki'))
    if head(FARECHART): db.execute('UPDATE source SET version=? WHERE id=?', (head(FARECHART), 'farechart'))
    p = os.path.join(DATA, 'places.json')
    if not os.path.exists(p): return   # chưa dựng địa điểm lần nào
    rel = json.load(open(p, encoding='utf-8'))['release']
    db.executemany('INSERT OR REPLACE INTO source VALUES (?,?,?,?,?,?,?,?)', [
        ('overture', 'Overture Maps (địa điểm, địa chỉ, ranh giới, hạ tầng, đường phố để tính đi bộ)', 'https://overturemaps.org/', 'CDLA-Permissive 2.0; phần lấy từ OpenStreetMap: ODbL 1.0; phần địa chỉ: xem ghi chú', 'https://docs.overturemaps.org/attribution/', rel, rel[:10], 'Địa điểm gộp từ Meta, Microsoft, Foursquare…; địa chỉ Nhật từ OpenAddresses / 国土交通省 位置参照情報'),
        ('gsi', '国土地理院 アドレスサーチ (chỉ để đối chiếu vị trí nơi nổi tiếng, và tìm địa chỉ khi có mạng)', 'https://msearch.gsi.go.jp/', '国土地理院コンテンツ利用規約 (tương thích CC BY 4.0)', 'https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html', None, None, None),
        ('odpt-check', 'Bảng giá và giờ tàu của ODPT / 都営: CHỈ dùng để chấm điểm, không phát lại', 'https://www.odpt.org/', '公共交通オープンデータ基本ライセンス / チャレンジ限定ライセンス', 'https://developer.odpt.org/terms', None, None, 'Không nằm trong repo và không nằm trong app'),
    ])

def gaps(db):
    db.execute('DELETE FROM coverage_gap'); add = lambda **k: db.execute('INSERT INTO coverage_gap(area,field,detail,needs,blocker,severity,subject) VALUES (?,?,?,?,?,?,?)', tuple(k.get(x) for x in ('area', 'field', 'detail', 'needs', 'blocker', 'severity', 'subject')))
    for line, op, area, st, who, why in NO_TIMETABLE:
        for s in st: add(area=area, field='trips', detail=f'{op} {line}: ga {s} không có trong app', needs=who, blocker=why, severity='missing', subject=s)
    for area, field, detail, needs, blocker, sev in OTHER: add(area=area, field=field, detail=detail, needs=needs, blocker=blocker, severity=sev)
    for l, n, u in db.execute("SELECT id,name_ja,timetable_updated FROM line WHERE timetable_updated < '2026-03-14' ORDER BY timetable_updated").fetchall():
        add(area=M.op_of(l), field='trips', detail=f'{n}: giờ tàu trong nguồn sửa lần cuối {u}, trước đợt đổi giờ 2026-03-14', needs='Mini Tokyo 3D / hãng', blocker='chờ nguồn cập nhật', severity='outdated', subject=l)
    for s, n in db.execute('SELECT s.id, t.name_ja FROM stop s JOIN station t ON t.id=s.station_id WHERE s.alias_of IS NULL AND NOT EXISTS (SELECT 1 FROM platform_choice p WHERE p.stop_id=s.id) ORDER BY s.id').fetchall():
        add(area=M.op_of(s), field='platform', detail=f'{n}: chưa có số sân ga đã kiểm chứng, app nhắc xem bảng ở ga', needs='hãng / OpenStreetMap', blocker='ga một đường ray hoặc nguồn không ghi số', severity='missing', subject=s)

if __name__ == '__main__':
    db = dbm.connect(); fares(db); sources(db); gaps(db); db.commit()
    print({t: db.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] for t in ('source', 'fare_network', 'fare_node', 'fare_edge', 'fare_band', 'fare_pair', 'fare_stop', 'fare_discount', 'coverage_gap')})
    print(db.execute('SELECT field,severity,COUNT(*) FROM coverage_gap GROUP BY 1,2').fetchall())
