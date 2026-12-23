"""Đối chiếu toạ độ nơi nổi tiếng với dịch vụ tìm địa chỉ của 国土地理院 (nhẹ: 1 câu hỏi mỗi 0,5 giây, có lưu lại).
Ghi facts/landmark_gsi.json: {tên: [lat, lon, địa chỉ GSI trả về]}. build_places.py dùng nó để sửa nơi lệch xa."""
import json, os, sys, time, urllib.parse, requests, math
from facts.landmark_addr import ADDR
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'facts/landmark_gsi.json'); done = json.load(open(OUT)) if os.path.exists(OUT) else {}
S = requests.Session(); S.headers['User-Agent'] = 'KantoRailDataBuild/0.1 (offline data build)'
for n, a in ADDR.items():
    if n in done and done[n][3] == a: continue
    r = S.get('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + urllib.parse.quote(a), timeout=20)
    if r.status_code != 200: print('dừng', r.status_code); break
    j = r.json(); time.sleep(.45)
    if j: g = j[0]; done[n] = [round(g['geometry']['coordinates'][1], 6), round(g['geometry']['coordinates'][0], 6), g['properties']['title'], a]
    else: print('không có', n, a)
json.dump(done, open(OUT, 'w'), ensure_ascii=False, indent=0)
L = {x['ja']: x for x in json.load(open(os.path.join(os.environ.get('WORK', os.path.join(HERE, '../work')), 'landmarks.json')))} if len(sys.argv) < 2 else {x['ja']: x for x in json.load(open(sys.argv[1]))}
D = []
for n, (la, lo, t, a) in done.items():
    if n not in L: print('không có trong dữ liệu địa điểm:', n); continue
    m = math.hypot((la - L[n]['lat']) * 111000, (lo - L[n]['lon']) * 90000); D.append((m, n, t, a, L[n]['src'], L[n]['agree'], L[n]['records']))
D.sort(reverse=True); print('so được', len(D), 'trung vị', round(D[len(D) // 2][0]), 'm; ≤300 m', sum(d[0] <= 300 for d in D), '; ≤600 m', sum(d[0] <= 600 for d in D))
for d in D[:28]: print(round(d[0]), *d[1:])
