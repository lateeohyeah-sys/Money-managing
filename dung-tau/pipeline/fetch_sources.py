#!/usr/bin/env python3
"""Tải các nguồn dữ liệu mở về máy dựng. Chạy: python3 fetch_sources.py [git] [overture|overture-base] [osm] [gates] [wiki]  (không ghi gì = git overture osm gates wiki)

  git       Mini Tokyo 3D (giờ tàu) và farechart (bảng km, giảm giá đổi hãng)               ~1 GB
  overture  Overture Maps: địa điểm, địa chỉ, ranh giới, hạ tầng đường sắt, đường phố — chỉ phần Kantō   ~1,5 GB tải, ~1 GB lưu
  overture-base  chỉ ranh giới tỉnh, hạ tầng đường sắt và đường phố (~0,5 GB), đủ để cập nhật giờ tàu và bảng đi bộ
  osm       OpenStreetMap: riêng phần "quan hệ" của tệp planet, rồi rút các tuyến tàu          ~0,95 GB
  gates     cửa ra vào của các ga: ô bản đồ OpenFreeMap (gốc OpenStreetMap) quanh từng ga, cần CSDL của ingest_timetables.py   ~0,2 GB tải
  wiki      các trang ja.wikipedia còn thiếu trong bộ nhớ đệm, 40 trang một lần, nghỉ 2 giây; máy chủ báo "quá nhiều yêu cầu" thì dừng hẳn

Mọi nguồn đều có giấy phép cho dùng lại (xem ../docs/DATA_SOURCES.md). Không nguồn nào cần khoá truy cập.
"""
import concurrent.futures as cf, io, json, math, os, re, struct, subprocess, sys, threading, time, zlib
from lib.paths import FARECHART, MT3D, OSM, OVERTURE

BOX = (138.3, 34.8, 141.0, 37.3)                                # kinh/vĩ độ: Kantō và rìa Shizuoka, Yamanashi
OVERTURE_RELEASE = os.environ.get('OVERTURE_RELEASE', '2026-12-16.0')
OSM_PLANET = os.environ.get('OSM_PLANET', '261214')             # ngày của tệp planet, YYMMDD
OV_BUCKET = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
OSM_URL = f'https://osm-planet-us-west-2.s3.dualstack.us-west-2.amazonaws.com/planet/pbf/20{OSM_PLANET[:2]}/planet-{OSM_PLANET}.osm.pbf'
_tl = threading.local()

def session():
    import requests
    if not hasattr(_tl, 's'): _tl.s = requests.Session()
    return _tl.s

def ranged(url, a, b, tries=6):
    """Một khúc [a, b] của tệp lớn; mạng chập chờn thì thử lại, hết lượt thì báo lỗi chứ không trả thiếu."""
    err = None
    for i in range(tries):
        try:
            r = session().get(url, headers={'Range': f'bytes={a}-{b}'}, timeout=120)
            if r.status_code == 206 and len(r.content) == b - a + 1: return r.content
            err = f'mã {r.status_code}'
        except Exception as e: err = e
        time.sleep(1.5 * (i + 1))
    raise RuntimeError(f'không tải được {url} [{a}–{b}]: {err}')

# ---------- git
def fetch_git():
    for url, to in (('https://github.com/nagix/mini-tokyo-3d', MT3D), ('https://github.com/smartfoloo/farechart', FARECHART)):
        if os.path.isdir(os.path.join(to, '.git')): subprocess.run(['git', '-C', to, 'pull', '--ff-only', '--quiet'], check=True)
        else: subprocess.run(['git', 'clone', '--quiet', '--filter=blob:none', url, to], check=True)   # đủ lịch sử: cần để biết giờ từng tuyến sửa ngày nào
        print(to, subprocess.run(['git', '-C', to, 'log', '-1', '--format=%h %cs'], capture_output=True, text=True).stdout.strip())

# ---------- Overture: chỉ đọc các nhóm hàng (row group) giao với khung
class RangeFile(io.RawIOBase):
    def __init__(s, url, size): s.url, s.size, s.pos, s.cache = url, size, 0, []
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.pos
    def seek(s, o, w=0): s.pos = o if w == 0 else s.pos + o if w == 1 else s.size + o; return s.pos
    def preload(s, a, b): s.cache.append((a, ranged(s.url, a, b)))
    def read(s, n=-1):
        n = s.size - s.pos if n is None or n < 0 else n
        if not n: return b''
        a, b = s.pos, s.pos + n; s.pos = b
        for st, d in s.cache:
            if st <= a and b <= st + len(d): return d[a - st:b - st]
        return ranged(s.url, a, b - 1)
    def readinto(s, buf): d = s.read(len(buf)); buf[:len(d)] = d; return len(d)

def overture(theme, columns, out, named=False, workers=12):
    import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq
    x0, y0, x1, y1 = BOX; t0 = time.time(); xml = session().get(f'{OV_BUCKET}?list-type=2&prefix=release/{OVERTURE_RELEASE}/{theme}/&max-keys=1000', timeout=60).text
    files = [(k, int(z)) for k, z in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>', xml)]
    if not files: raise SystemExit(f'Overture không có bản {OVERTURE_RELEASE} của {theme}: đặt OVERTURE_RELEASE theo https://docs.overturemaps.org/release/')
    def footer(x):
        k, size = x; f = RangeFile(OV_BUCKET + k, size); n = min(size, 1 << 20); f.preload(size - n, size - 1); flen = int.from_bytes(f.cache[0][1][-8:-4], 'little')
        if flen + 8 > n: f.preload(size - flen - 8, size - 1)
        md = pq.read_metadata(f); ix = {md.row_group(0).column(i).path_in_schema[5:]: i for i in range(md.num_columns) if md.row_group(0).column(i).path_in_schema.startswith('bbox.')}; hits = []
        for g in range(md.num_row_groups):
            st = {c: md.row_group(g).column(ix[c]).statistics for c in ('xmin', 'xmax', 'ymin', 'ymax')}
            if any(v is None or not v.has_min_max for v in st.values()) or (st['xmin'].min <= x1 and st['xmax'].max >= x0 and st['ymin'].min <= y1 and st['ymax'].max >= y0): hits.append(g)
        return k, size, f, md, hits
    def job(j):
        k, size, f0, md, g = j; f = RangeFile(OV_BUCKET + k, size); f.cache = list(f0.cache); rg = md.row_group(g); spans = []; merged = []
        for i in range(rg.num_columns):
            c = rg.column(i)
            if c.path_in_schema.split('.')[0] in columns or c.path_in_schema.startswith('bbox.'):
                a = min(c.data_page_offset, c.dictionary_page_offset if c.dictionary_page_offset is not None else c.data_page_offset); spans.append([a, a + c.total_compressed_size - 1])
        for a, b in sorted(spans):
            if merged and a - merged[-1][1] < 200000: merged[-1][1] = max(merged[-1][1], b)
            else: merged.append([a, b])
        for a, b in merged: f.preload(a, b)
        t = pq.ParquetFile(f, metadata=md).read_row_group(g, columns=[*columns, 'bbox'], use_threads=False); bb = t.column('bbox').combine_chunks(); q = lambda n: pc.struct_field(bb, n)
        t = t.filter(pc.and_(pc.and_(pc.less_equal(q('xmin'), x1), pc.greater_equal(q('xmax'), x0)), pc.and_(pc.less_equal(q('ymin'), y1), pc.greater_equal(q('ymax'), y0))))
        return t.filter(pc.is_valid(pc.struct_field(t['names'], 'primary'))) if named else t
    with cf.ThreadPoolExecutor(workers) as ex:
        foot = list(ex.map(footer, files)); jobs = [(k, z, f, md, g) for k, z, f, md, hits in foot for g in hits]; t = pa.concat_tables(list(ex.map(job, jobs)), promote_options='default')
    os.makedirs(OVERTURE, exist_ok=True); pq.write_table(t, os.path.join(OVERTURE, out), compression='zstd'); print(f'{out}: {t.num_rows} dòng, {time.time() - t0:.0f} s', flush=True)

def fetch_overture_base():
    overture('theme=base/type=infrastructure', ['id', 'geometry', 'sources', 'names', 'level', 'source_tags', 'subtype', 'class'], 'infra.parquet')
    overture('theme=divisions/type=division_area', ['id', 'geometry', 'country', 'region', 'names', 'subtype', 'class', 'division_id'], 'divarea.parquet')
    overture('theme=divisions/type=division', ['id', 'geometry', 'country', 'region', 'names', 'subtype', 'class', 'hierarchies'], 'division.parquet')
    overture('theme=transportation/type=segment', ['id', 'geometry', 'subtype', 'class', 'subclass', 'connectors', 'access_restrictions', 'road_flags'], 'segment.parquet', workers=10)

def fetch_overture():
    fetch_overture_base()
    overture('theme=places/type=place', ['id', 'geometry', 'confidence', 'brand', 'addresses', 'names', 'operating_status', 'basic_category', 'taxonomy', 'sources', 'websites'], 'places.parquet')
    overture('theme=addresses/type=address', ['id', 'geometry', 'country', 'postcode', 'street', 'number', 'unit', 'address_levels', 'postal_city', 'sources'], 'address.parquet')
    overture('theme=base/type=land_use', ['id', 'names', 'subtype', 'class', 'wikidata', 'source_tags'], 'landuse.parquet', named=True, workers=8)
    overture('theme=buildings/type=building', ['id', 'names', 'subtype', 'class', 'height'], 'building.parquet', named=True, workers=8)

# ---------- OpenStreetMap: tệp planet xếp node → way → relation; tìm chỗ relation bắt đầu bằng chia đôi rồi chỉ tải đoạn cuối (~1 % tệp)
def _varint(b, i):
    s = r = 0
    while True:
        c = b[i]; i += 1; r |= (c & 127) << s; s += 7
        if c < 128: return r, i
def _fields(b):
    i = 0
    while i < len(b):
        k, i = _varint(b, i); f, w = k >> 3, k & 7
        if w == 0: v, i = _varint(b, i)
        elif w == 2: l, i = _varint(b, i); v = b[i:i + l]; i += l
        else: n = 4 if w == 5 else 8; v = b[i:i + n]; i += n
        yield f, w, v
_BLOB = re.compile(rb'\x00\x00\x00[\x0b-\x20]\x0a\x07OSMData')
def _next_blob(size, off, win=1 << 17):
    while off < size:
        d = ranged(OSM_URL, off, min(size, off + win) - 1)
        for m in _BLOB.finditer(d):
            p = m.start()
            if p + 60 > len(d): break
            hl = struct.unpack('>I', d[p:p + 4])[0]; ds = next((v for f, _, v in _fields(d[p + 4:p + 4 + hl]) if f == 3), None)
            if ds and 100 < ds < 34_000_000: return off + p, hl, ds
        off += win - 64
def _is_relation(size, off):
    r = _next_blob(size, off)
    if not r: return True
    p, hl, ds = r; raw = ranged(OSM_URL, p + 4 + hl, p + 4 + hl + ds - 1); body = next(zlib.decompress(v) for f, _, v in _fields(raw) if f == 3)
    for f, _, v in _fields(body):
        if f == 2:
            for f2, _, _v in _fields(v): return f2 == 4
    return False

def fetch_osm():
    os.makedirs(OSM, exist_ok=True); size = int(session().head(OSM_URL, timeout=60).headers['content-length']); lo, hi = int(size * .9), size - 1; t0 = time.time()
    while hi - lo > 3_000_000:
        mid = (lo + hi) // 2
        if _is_relation(size, mid): hi = mid
        else: lo = mid
    start = _next_blob(size, lo)[0]; hdr = ranged(OSM_URL, 0, 65535); l = struct.unpack('>I', hdr[:4])[0]; head = hdr[:4 + l + next(v for f, _, v in _fields(hdr[4:4 + l]) if f == 3)]
    path = os.path.join(OSM, 'relations.osm.pbf'); step = 32 << 20
    with open(path, 'wb') as f:
        f.write(head); f.flush(); put = lambda a: os.pwrite(f.fileno(), ranged(OSM_URL, a, min(a + step, size) - 1), len(head) + a - start)
        with cf.ThreadPoolExecutor(10) as ex: n = sum(ex.map(put, range(start, size, step)))
    print(f'quan hệ OSM: {n / 1e9:.2f} GB, {time.time() - t0:.0f} s', flush=True); extract_osm(path)

def extract_osm(path):
    """Tuyến tàu và khu ga có dính tới ga/sân ga trong khung → osm/routes.json (cần Overture infra.parquet để biết vị trí)."""
    import osmium, pyarrow.parquet as pq
    from shapely import wkb
    feat = {}; kinds = {'train', 'subway', 'light_rail', 'monorail', 'tram', 'railway', 'funicular'}; out, areas, masters = [], [], []
    for r in pq.read_table(os.path.join(OVERTURE, 'infra.parquet'), filters=[('class', 'in', ['railway_station', 'subway_station', 'railway_halt', 'stop_position', 'platform'])]).to_pylist():
        m = next((re.match(r'([nwr])(\d+)@', s['record_id']) for s in r['sources'] if s['dataset'] == 'OpenStreetMap'), None)
        if m: c = wkb.loads(r['geometry']).centroid; feat[m[1] + m[2]] = dict(c=r['class'], n=(r['names'] or {}).get('primary'), x=round(c.x, 6), y=round(c.y, 6), t=dict(r['source_tags'] or []), lvl=r['level'])
    class H(osmium.SimpleHandler):
        def relation(self, r):
            T = r.tags; ty = T.get('type'); mem = lambda: [(m.type + str(m.ref), m.role) for m in r.members]
            if ty == 'route' and T.get('route') in kinds or ty == 'public_transport' and T.get('public_transport') == 'stop_area':
                q = mem()
                if any(k in feat for k, _ in q): (out if ty == 'route' else areas).append(dict(id=r.id, tags=dict(T), mem=q))
            elif ty == 'route_master' and T.get('route_master') in kinds: masters.append(dict(id=r.id, tags=dict(T), mem=mem()))
    H().apply_file(path); json.dump(dict(feat=feat, routes=out, areas=areas, masters=masters), open(os.path.join(OSM, 'routes.json'), 'w'), ensure_ascii=False); print('tuyến', len(out), 'khu ga', len(areas))

# ---------- cửa ga: lớp poi của các ô bản đồ mức 14 (mỗi ô ~2 km) quanh từng ga
def _packed(b):
    i, o = 0, []
    while i < len(b): v, i = _varint(b, i); o.append(v)
    return o

def _doors(b, x, y, n=1 << 14):
    """Các điểm subway_entrance / train_station_entrance trong một ô: (vĩ độ, kinh độ, loại, tên)"""
    for f, _, layer in _fields(b):
        if f != 3: continue
        name, K, V, F, ext = None, [], [], [], 4096
        for g, _, v in _fields(layer):
            if g == 1: name = v
            elif g == 2: F.append(v)
            elif g == 3: K.append(v.decode())
            elif g == 4: V.append(next((z.decode() for h, _, z in _fields(v) if h == 1), None))
            elif g == 5: ext = v
        if name != b'poi': continue
        for ft in F:
            t = {g: v for g, _, v in _fields(ft)}; q = _packed(t.get(2, b'')); p = {K[a]: V[c] for a, c in zip(q[::2], q[1::2])}
            if t.get(3) != 1 or p.get('subclass') not in ('subway_entrance', 'train_station_entrance'): continue
            dx, dy = [(z >> 1) ^ -(z & 1) for z in _packed(t[4])[1:3]]
            yield round(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + dy / ext) / n)))), 6), round((x + dx / ext) / n * 360 - 180, 6), p['subclass'][0], p.get('name') or ''

def fetch_gates(n=1 << 14):
    import gzip
    from lib import db as D
    tile = lambda la, lo: (int((lo + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n))
    T = sorted({tile(la + a, lo + b) for la, lo in D.connect().execute('SELECT lat,lon FROM station') if la for a in (-.0032, 0, .0032) for b in (-.0038, 0, .0038)})
    url = session().get('https://tiles.openfreemap.org/planet', timeout=60).json()['tiles'][0]
    def one(q):
        for i in range(5):
            try:
                r = session().get(url.format(z=14, x=q[0], y=q[1]), timeout=60)
                if r.status_code == 200: b = r.content; return list(_doors(gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b, *q))
                if r.status_code in (204, 404): return []
            except Exception: pass
            time.sleep(1.5 * (i + 1))
        raise RuntimeError(f'không tải được ô bản đồ {q}')
    with cf.ThreadPoolExecutor(6) as ex: E = sorted({e for L in ex.map(one, T) for e in L})
    os.makedirs(OSM, exist_ok=True); json.dump(dict(version=url.split('/')[4], doors=E), open(os.path.join(OSM, 'doors.json'), 'w'), ensure_ascii=False); print(len(T), 'ô bản đồ,', len(E), 'cửa ga')

# ---------- Wikipedia: chỉ các trang còn thiếu
def fetch_wiki():
    import wiki_lines
    from lib import mt3d as M, wiki
    want = [[t] for t in sorted(wiki_lines.pages())] + [M.articles(s) for r in M.RAIL.values() for s in r['stations']]
    for _ in range(4):                                          # tên thứ nhất không có bài thì thử tên thứ hai…
        miss = sorted({t for t in map(wiki.todo, want) if t})
        print('trang còn thiếu', len(miss))
        if not miss: return
        try: wiki.fetch(miss)
        except wiki.TooMany as e: raise SystemExit(str(e))

if __name__ == '__main__':
    what = sys.argv[1:] or ['git', 'overture', 'osm', 'gates', 'wiki']
    todo = [globals().get('fetch_' + w.replace('-', '_')) for w in what]
    if None in todo: raise SystemExit(__doc__)
    for f in todo: f()
