"""Ghi danh sách nơi nổi tiếng (tên Nhật / Anh / Việt + toạ độ) và các cửa hàng đã tra địa chỉ vào data/places.json để gõ đúng tên là ra ngay, kể cả lúc mất mạng.
Chạy sau build_places.py. Nơi nổi tiếng: toạ độ từ OpenStreetMap/Overture, đã đối chiếu 国土地理院 (facts/landmark_gsi.json). Cửa hàng: toạ độ của 国土地理院 theo số nhà (facts/shops_gsi.json)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from facts.landmarks import LANDMARKS
from facts.shops import SHOPS
from lib.paths import DATA, FACTS, WORK
OUT = os.path.join(DATA, 'places.json')
cat = {l[0]: l[4] for l in LANDMARKS}; L = json.load(open(os.path.join(WORK, 'landmarks.json'))); D = json.load(open(OUT))
D['marks'] = [[x['ja'], x['en'], x['vi'], x['city'], x['lat'], x['lon'], cat.get(x['ja'], 'landmark')] for x in L]
G = json.load(open(os.path.join(FACTS, 'shops_gsi.json'), encoding='utf-8')); P = json.load(open(os.path.join(FACTS, 'spots.json'), encoding='utf-8'))
def at(a):
    if a[0] != '@': return G[a][:2]
    return [float(x) for x in a[1:].split(',')] if ',' in a else P[a[1:]][-2:] if len(P[a[1:]]) > 3 else P[a[1:]][:2]
# quán nằm trong ga: ghi thêm mã ga×tuyến và hãng, để chỉ đường tới ga đó chứ không đi bộ từ ga khác sang (quán ở trong cửa soát vé)
D['shops'] = [[n, al, city, *(round(x, 5) for x in at(a)), c, *([a[1:], a[1:].split('-')[0].split('.')[0]] if a[0] == '@' and ',' not in a else [])] for n, al, city, c, a in SHOPS]
json.dump(D, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(D['marks']), 'nơi;', len(D['shops']), 'cửa hàng;', os.path.getsize(OUT) // 1024, 'KB')
