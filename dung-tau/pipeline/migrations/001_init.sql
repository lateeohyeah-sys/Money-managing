-- Đúng Tàu — cơ sở dữ liệu chuẩn hoá. Cú pháp chung cho SQLite và PostgreSQL.
-- Giờ là số phút tính từ 0:00 của NGÀY KHAI THÁC (có thể ≥ 1440 sau nửa đêm: 25:15 = 1515).

CREATE TABLE source (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, url TEXT, license TEXT NOT NULL, license_url TEXT,
  version TEXT, retrieved_at TEXT, notes TEXT
);
CREATE TABLE operator (
  id TEXT PRIMARY KEY, name_ja TEXT NOT NULL, name_en TEXT, name_vi TEXT, ic_accepted INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE line (
  id TEXT PRIMARY KEY, operator_id TEXT NOT NULL REFERENCES operator(id), name_ja TEXT NOT NULL, name_en TEXT,
  color TEXT, code TEXT, dir_asc TEXT, dir_desc TEXT, timetable_updated TEXT, source_id TEXT REFERENCES source(id)
);
CREATE TABLE station (                         -- ga vật lý (một tên, một chỗ)
  id INTEGER PRIMARY KEY, name_ja TEXT NOT NULL, name_kana TEXT, name_en TEXT, lat REAL, lon REAL,
  prefecture TEXT, complex_id INTEGER          -- các ga nối nhau trong một khu đổi tàu
);
CREATE TABLE stop (                            -- ga × tuyến
  id TEXT PRIMARY KEY, line_id TEXT NOT NULL REFERENCES line(id), station_id INTEGER NOT NULL REFERENCES station(id),
  seq INTEGER NOT NULL, code TEXT, lat REAL, lon REAL, km REAL,
  alias_of TEXT REFERENCES stop(id)            -- ga "mượn" của tuyến khác để biểu diễn tàu chạy thẳng
);
CREATE TABLE station_exit (id TEXT PRIMARY KEY, station_id INTEGER REFERENCES station(id), label TEXT, lat REAL, lon REAL);
CREATE TABLE train_type (
  id TEXT PRIMARY KEY, operator_id TEXT REFERENCES operator(id), name_ja TEXT NOT NULL, name_en TEXT, surcharge INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE calendar (id TEXT PRIMARY KEY, weekday INTEGER NOT NULL, saturday INTEGER NOT NULL, sunday_holiday INTEGER NOT NULL);
CREATE TABLE terminal (id TEXT PRIMARY KEY, name_ja TEXT NOT NULL, name_en TEXT, stop_id TEXT);

CREATE TABLE segment (                         -- một chuyến tàu trên một tuyến, đúng như nguồn
  id TEXT PRIMARY KEY, line_id TEXT NOT NULL REFERENCES line(id), number TEXT NOT NULL, type_id TEXT NOT NULL REFERENCES train_type(id),
  direction TEXT NOT NULL, calendar_id TEXT NOT NULL REFERENCES calendar(id), destinations TEXT NOT NULL, train_name TEXT
);
CREATE TABLE stop_time (
  segment_id TEXT NOT NULL REFERENCES segment(id), seq INTEGER NOT NULL, stop_id TEXT NOT NULL REFERENCES stop(id),
  arr INTEGER, dep INTEGER, PRIMARY KEY (segment_id, seq)
);
CREATE TABLE through_service (                 -- 直通運転: hết đoạn này tàu chạy tiếp thành đoạn kia, khách ngồi yên
  from_segment TEXT NOT NULL REFERENCES segment(id), to_segment TEXT NOT NULL REFERENCES segment(id), PRIMARY KEY (from_segment, to_segment)
);
CREATE TABLE run (id INTEGER PRIMARY KEY, calendar_id TEXT NOT NULL REFERENCES calendar(id), note TEXT); -- chuyến tàu vật lý trọn vẹn
CREATE TABLE run_segment (
  run_id INTEGER NOT NULL REFERENCES run(id), ord INTEGER NOT NULL, segment_id TEXT NOT NULL REFERENCES segment(id),
  first_seq INTEGER NOT NULL, last_seq INTEGER NOT NULL, PRIMARY KEY (run_id, ord)
);

CREATE TABLE platform (                        -- số sân ga theo từng nguồn, kèm điều kiện
  id INTEGER PRIMARY KEY, stop_id TEXT NOT NULL REFERENCES stop(id), number TEXT NOT NULL, direction TEXT,
  toward TEXT, note TEXT, area TEXT, source_id TEXT NOT NULL REFERENCES source(id), source_ref TEXT
);
CREATE TABLE platform_choice (                 -- kết luận dùng cho app: ga × hướng × ga kế tiếp → các sân ga có thể
  stop_id TEXT NOT NULL REFERENCES stop(id), next_stop_id TEXT NOT NULL, numbers TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('agree','single','conflict')), PRIMARY KEY (stop_id, next_stop_id)
);
CREATE TABLE transfer (from_stop TEXT NOT NULL, to_stop TEXT NOT NULL, minutes INTEGER NOT NULL, meters INTEGER, kind TEXT NOT NULL, PRIMARY KEY (from_stop, to_stop));

CREATE TABLE fare_network (id TEXT PRIMARY KEY, revised TEXT, source_url TEXT, ic_accepted INTEGER NOT NULL DEFAULT 1, missing TEXT, rules TEXT);
CREATE TABLE fare_node (network_id TEXT NOT NULL REFERENCES fare_network(id), node INTEGER NOT NULL, name_ja TEXT NOT NULL, PRIMARY KEY (network_id, node));
CREATE TABLE fare_edge (network_id TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, km REAL NOT NULL, calc_km REAL NOT NULL, local INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (network_id, a, b));
CREATE TABLE fare_band (network_id TEXT NOT NULL, kind TEXT NOT NULL, up_to_km REAL NOT NULL, ic INTEGER NOT NULL, ticket INTEGER NOT NULL, PRIMARY KEY (network_id, kind, up_to_km));
CREATE TABLE fare_pair (network_id TEXT NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, ic INTEGER NOT NULL, ticket INTEGER NOT NULL, PRIMARY KEY (network_id, a, b));
CREATE TABLE fare_stop (stop_id TEXT PRIMARY KEY REFERENCES stop(id), network_id TEXT NOT NULL, node INTEGER NOT NULL);
CREATE TABLE fare_discount (id INTEGER PRIMARY KEY, body TEXT NOT NULL, source_url TEXT);

CREATE TABLE coverage_gap (id INTEGER PRIMARY KEY, area TEXT, field TEXT NOT NULL, detail TEXT NOT NULL, needs TEXT, blocker TEXT);

CREATE INDEX stop_time_stop ON stop_time(stop_id, dep);
CREATE INDEX segment_line ON segment(line_id, calendar_id);
CREATE INDEX run_segment_seg ON run_segment(segment_id);
