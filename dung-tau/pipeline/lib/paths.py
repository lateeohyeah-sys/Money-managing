"""Đường dẫn nguồn dữ liệu và nơi làm việc. Đặt qua biến môi trường, xem ../../.env.example.

Mặc định mọi thứ tải về và tạo tạm nằm trong pipeline/.work (không đưa lên git)."""
import os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.dirname(HERE)
_env = lambda k, d: os.path.abspath(os.path.expanduser(os.environ.get(k) or d))
HOME = _env('PIPELINE_HOME', os.path.join(HERE, '.work'))
MT3D = _env('SRC_MT3D', os.path.join(HOME, 'mini-tokyo-3d'))          # github.com/nagix/mini-tokyo-3d (MIT)
HISTORY = _env('SRC_MT3D_HISTORY', MT3D)                              # bản clone có đủ lịch sử, để biết giờ từng tuyến sửa lần cuối ngày nào
FARECHART = _env('SRC_FARECHART', os.path.join(HOME, 'farechart'))    # github.com/smartfoloo/farechart (MPL-2.0)
WIKI = _env('SRC_WIKI_CACHE', os.path.join(HOME, 'wiki'))             # trang ja.wikipedia đã lưu (CC BY-SA 4.0)
OVERTURE = _env('SRC_OVERTURE', os.path.join(HOME, 'overture'))       # phần Kantō của Overture Maps
OSM = _env('SRC_OSM', os.path.join(HOME, 'osm'))                      # quan hệ tuyến tàu của OpenStreetMap (ODbL)
WORK = _env('PIPELINE_WORK', os.path.join(HOME, 'build'))             # CSDL SQLite và tệp trung gian
DATA = _env('PIPELINE_DATA', os.path.join(APP, 'data'))               # gói dữ liệu của ứng dụng
FACTS = os.path.join(HERE, 'facts')
DB = os.path.join(WORK, 'dungtau.sqlite')
os.makedirs(WORK, exist_ok=True); os.makedirs(DATA, exist_ok=True)
