"""Toạ độ của các cửa hàng trong facts/shops.py theo dịch vụ tìm địa chỉ của 国土地理院 (nhẹ: 1 câu hỏi mỗi 0,5 giây, có lưu lại) → facts/shops_gsi.json: {địa chỉ: [lat, lon, địa chỉ GSI trả về]}.
Chỉ nhận khi máy tra trả về đúng số nhà; địa chỉ nào chỉ khớp tới 丁目 thì in ra để xem lại."""
import json, os, re, time, unicodedata, urllib.parse, requests
from facts.shops import SHOPS
from lib.paths import FACTS
OUT = os.path.join(FACTS, 'shops_gsi.json'); old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}; done = {}
S = requests.Session(); S.headers['User-Agent'] = 'KantoRailDataBuild/0.1 (offline data build)'
KN = str.maketrans('一二三四五六七八九', '123456789'); nums = lambda s: re.findall(r'\d+', unicodedata.normalize('NFKC', re.sub(r'([一二三四五六七八九])丁目', lambda m: m[1].translate(KN) + '-', s)))
for a in sorted({s[4] for s in SHOPS if s[4][0] != '@'}):
    if a in old: done[a] = old[a]; continue
    r = S.get('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + urllib.parse.quote(a), timeout=20); r.raise_for_status(); j = r.json(); time.sleep(.45)
    if not j: print('không có', a); continue
    g = j[0]; done[a] = [round(g['geometry']['coordinates'][1], 6), round(g['geometry']['coordinates'][0], 6), g['properties']['title']]
for a, (_, _, t) in done.items():
    if nums(a)[:len(nums(t))] != nums(t) or len(nums(t)) < 2: print('xem lại:', a, '→', t)
json.dump(done, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0); print(len(done), 'địa chỉ,', len(SHOPS), 'cửa hàng')
