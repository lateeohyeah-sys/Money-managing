"""Ghi danh sách nơi nổi tiếng (tên Nhật / Anh / Việt + toạ độ) vào data/places.json để gõ đúng tên là ra ngay, kể cả lúc mất mạng.
Chạy sau build_places.py. Toạ độ lấy từ OpenStreetMap/Overture, đã đối chiếu 国土地理院 (facts/landmark_gsi.json)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from facts.landmarks import LANDMARKS
WORK = os.environ.get('WORK', '/tmp/claude-0/s/722846379752/scratchpad/work'); OUT = os.path.join(HERE, '..', 'data', 'places.json')
cat = {l[0]: l[4] for l in LANDMARKS}; L = json.load(open(os.path.join(WORK, 'landmarks.json'))); D = json.load(open(OUT))
D['marks'] = [[x['ja'], x['en'], x['vi'], x['city'], x['lat'], x['lon'], cat.get(x['ja'], 'landmark')] for x in L]
json.dump(D, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(D['marks']), 'nơi;', os.path.getsize(OUT) // 1024, 'KB')
