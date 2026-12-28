#!/usr/bin/env python3
"""Dựng lại toàn bộ dữ liệu của app từ các nguồn đã tải. Bước nào không chờ nhau thì chạy song song.

  python3 build.py rail     giờ tàu, ga, sân ga, giá vé, đường vẽ trên bản đồ, bảng đi bộ (dùng dữ kiện có sẵn trong facts/)  ~2 phút
  python3 build.py facts    đọc lại dữ kiện từ Wikipedia và OpenStreetMap rồi làm như rail (cần bộ nhớ đệm wiki + osm)
  python3 build.py places   địa điểm, địa chỉ, nơi nổi tiếng (cần Overture đầy đủ)                                    ~2 phút
  python3 build.py report   ghi nốt CSDL và viết lại docs/COVERAGE.md
  python3 build.py all      rail + places + report

Tải nguồn trước bằng fetch_sources.py. Thư viện cần có: requirements.txt. Xong thì chạy `npm test` ở thư mục gốc."""
import concurrent.futures as cf, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); PY = sys.executable
S = {   # bước: (lệnh, phải xong trước, thuộc nhóm)
    'dữ kiện tuyến (wiki)': ([PY, 'wiki_lines.py'], [], {'facts'}),
    'cách đọc tên ga (wiki)': ([PY, 'wiki_stations.py'], [], {'facts'}),
    'ga ra được hai phía (wiki)': ([PY, 'wiki_sides.py'], [], {'facts'}),
    'giá vé': ([PY, 'build_fares.py'], ['dữ kiện tuyến (wiki)'], {'rail'}),
    'gói giá vé': (['node', 'build_fare_pack.mjs'], ['giá vé'], {'rail'}),
    'nạp giờ tàu': ([PY, 'ingest_timetables.py'], ['dữ kiện tuyến (wiki)'], {'rail'}),
    'gói giờ tàu': ([PY, 'build_timetable_pack.py', '--numbers'], ['nạp giờ tàu'], {'rail'}),
    'tàu tới được đâu': ([PY, 'reach.py'], ['nạp giờ tàu'], {'rail'}),
    'sân ga (wiki)': ([PY, 'wiki_platforms.py', '0'], ['tàu tới được đâu'], {'facts'}),
    'hai sân chung thềm (wiki)': ([PY, 'wiki_islands.py'], ['sân ga (wiki)'], {'facts'}),
    'sân ga (osm)': ([PY, 'osm_platforms.py'], ['nạp giờ tàu'], {'facts'}),
    'chỗ đỗ thật (osm)': ([PY, 'change_times.py'], ['nạp giờ tàu'], {'facts'}),
    'cửa ga JR và tư nhân (osm)': ([PY, 'osm_gates.py'], ['nạp giờ tàu'], {'facts'}),
    'gói mạng lưới': ([PY, 'build_net_pack.py'], ['tàu tới được đâu', 'cửa ga JR và tư nhân (osm)', 'sân ga (wiki)', 'hai sân chung thềm (wiki)', 'sân ga (osm)', 'chỗ đỗ thật (osm)', 'cách đọc tên ga (wiki)'], {'rail'}),
    'chấm phút đổi tàu': ([PY, 'change_times.py', '--check'], ['gói mạng lưới'], {'rail'}),
    'đường vẽ bản đồ': ([PY, 'build_shapes.py'], ['gói mạng lưới'], {'rail'}),
    'mạng đường đi bộ': ([PY, 'build_walk_graph.py'], ['gói mạng lưới'], {'rail'}),   # cần số sân trong CSDL, do gói mạng lưới ghi
    'bảng đi bộ': (['node', 'build_walk.mjs'], ['mạng đường đi bộ', 'ga ra được hai phía (wiki)'], {'rail'}),
    'thị trấn': ([PY, 'build_towns.py'], ['gói mạng lưới'], {'places'}),
    'địa điểm': ([PY, 'build_places.py'], ['thị trấn'], {'places'}),
    'nơi nổi tiếng': ([PY, 'build_marks.py'], ['địa điểm'], {'places'}),
    'soi toạ độ với địa chỉ': ([PY, 'place_check.py'], ['địa điểm'], {'places'}),
    'ghi nốt CSDL': ([PY, 'fill_db.py'], ['gói mạng lưới', 'giá vé', 'nơi nổi tiếng'], {'report'}),
    'báo cáo độ phủ': ([PY, 'coverage.py'], ['ghi nốt CSDL', 'gói giờ tàu', 'gói giá vé'], {'report'}),
}
GROUPS = dict(rail={'rail'}, facts={'facts', 'rail'}, places={'places'}, report={'report'}, all={'rail', 'places', 'report'})

def main():
    if len(sys.argv) != 2 or sys.argv[1] not in GROUPS: raise SystemExit(__doc__)
    todo = {k: v for k, v in S.items() if v[2] & GROUPS[sys.argv[1]]}; done = set(); run = {}; t0 = time.time(); bad = []
    def one(k):
        t = time.time(); r = subprocess.run(todo[k][0], cwd=HERE, capture_output=True, text=True); return k, r, time.time() - t
    with cf.ThreadPoolExecutor(max(2, min(4, os.cpu_count() or 2))) as ex:
        while len(done) < len(todo) and (run or not bad):
            for k, (_, need, _) in todo.items():
                if not bad and k not in done and k not in run and all(n in done or n not in todo for n in need): run[k] = ex.submit(one, k)
            if not run: break
            for f in cf.wait(run.values(), return_when=cf.FIRST_COMPLETED).done:
                k, r, s = f.result(); del run[k]; done.add(k); out = r.stdout.strip().splitlines()
                print(f"{'✓' if not r.returncode else '✗'} {k} ({s:.0f} s)" + (': ' + out[-1][:220] if out and not r.returncode else ''), flush=True)
                if r.returncode: bad.append(k); print(r.stdout[-1500:], r.stderr[-3000:], file=sys.stderr)
    print(f'tổng {time.time() - t0:.0f} s'); sys.exit(1 if bad else 0)
main()
