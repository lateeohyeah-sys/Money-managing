"""Đường dẫn nguồn dữ liệu. Đặt qua biến môi trường, xem ../.env.example."""
import os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.dirname(HERE)
MT3D = os.environ.get('SRC_MT3D', '/home/user/nagix/mini-tokyo-3d')          # github.com/nagix/mini-tokyo-3d (MIT)
FARECHART = os.environ.get('SRC_FARECHART', '/home/user/smartfoloo/farechart')  # github.com/smartfoloo/farechart (MPL-2.0)
WORK = os.environ.get('PIPELINE_WORK', '/tmp/claude-0/s/722846379752/scratchpad/work')  # nơi để cache + CSDL
WIKI = os.environ.get('SRC_WIKI_CACHE', '/tmp/claude-0/s/722846379752/scratchpad/web/wiki')
OVERTURE = os.environ.get('SRC_OVERTURE', '/tmp/claude-0/s/722846379752/scratchpad/ov')
OSM = os.environ.get('SRC_OSM', '/tmp/claude-0/s/722846379752/scratchpad/osm')
FACTS = os.path.join(HERE, 'facts')
DATA = os.path.join(APP, 'data')
os.makedirs(WORK, exist_ok=True)
