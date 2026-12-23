"""Đọc bộ dữ liệu Mini Tokyo 3D (đường, ga, loại tàu, giờ tàu)."""
import json, os, re, unicodedata
from .paths import MT3D

D = os.path.join(MT3D, 'data')
if not os.path.isdir(D): raise SystemExit(f'không thấy Mini Tokyo 3D ở {MT3D}: chạy python3 fetch_sources.py git, hoặc đặt SRC_MT3D')

def _load(n):
    with open(os.path.join(D, n), encoding='utf-8') as f:
        return json.load(f)

RAIL = {x['id']: x for x in _load('railways.json')}
STA = {x['id']: x for x in _load('stations.json')}
TYPES = {x['id']: x for x in _load('train-types.json')}
DIRS = {x['id']: x for x in _load('rail-directions.json')}
OPS = {x['id']: x for x in _load('operators.json')}
GROUPS = _load('station-groups.json')

def ja(sid):
    """Tên ga tiếng Nhật, bỏ phần chú thích <...>, số toàn chiều rộng đổi về ASCII."""
    n = STA[sid]['title']['ja']
    n = re.sub(r'<.*?>|〈.*?〉', '', n)
    return re.sub(r'[０-９]', lambda m: unicodedata.normalize('NFKC', m.group(0)), n).strip()

_V = str.maketrans({'ヶ': 'ケ', 'ｹ': 'ケ', 'ヵ': 'カ', '龍': '竜', '曾': '曽', '﨑': '崎', '麴': '麹', '獨': '独',
                    '籠': '篭', '瀧': '滝', '澤': '沢', 'ヱ': 'エ', 'ッ': 'ツ', '舘': '館', '・': None, '〈': None, '〉': None})

def key(n):
    """Khoá so tên ga: bỏ khoảng trắng, ngoặc, chữ 駅 và các biến thể chữ."""
    n = unicodedata.normalize('NFKC', n)
    n = re.sub(r'\s', '', n)
    n = re.sub(r'<.*?>|〈.*?〉|\(.*?\)|（.*?）', '', n)
    n = re.sub(r'(駅|停留場|電停|停留所)$', '', n)
    n = n.translate(_V)
    n = re.sub(r'[がガ](?=[丘谷原])', 'ケ', n)
    return n.replace('溝の口', '溝ノ口')

def line_of(sid):
    return '.'.join(sid.split('.')[:2])

def op_of(x):
    return x.split('.')[0]

def articles(s):
    """Các tên bài ja.wikipedia có thể có của một ga, theo thứ tự nên thử."""
    t = STA[s]['title'].get('ja-Wiki')
    return ([t] if t else []) + [ja(s) + x for x in ('駅', '停留場', '電停')]
