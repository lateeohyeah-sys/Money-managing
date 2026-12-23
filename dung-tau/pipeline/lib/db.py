"""Mở CSDL và chạy các bước nâng cấp trong migrations/ theo thứ tự tên tệp. Bước nào chạy rồi thì ghi vào schema_version."""
import glob, os, sqlite3
from .paths import DB, HERE

def migrate(db):
    db.execute('CREATE TABLE IF NOT EXISTS schema_version (name TEXT PRIMARY KEY)'); done = {n for n, in db.execute('SELECT name FROM schema_version')}
    for f in sorted(glob.glob(os.path.join(HERE, 'migrations', '*.sql'))):
        n = os.path.basename(f)
        if n not in done: db.executescript(open(f, encoding='utf-8').read()); db.execute('INSERT INTO schema_version VALUES (?)', (n,))
    db.commit(); return db

def fresh():
    if os.path.exists(DB): os.remove(DB)
    return migrate(sqlite3.connect(DB, timeout=300))

def connect():
    if not os.path.exists(DB): raise SystemExit(f'chưa có {DB}: chạy ingest_timetables.py trước')
    return migrate(sqlite3.connect(DB, timeout=300))
