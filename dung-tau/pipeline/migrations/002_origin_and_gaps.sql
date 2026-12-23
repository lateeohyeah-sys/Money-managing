-- Sân ga ở vài ga lớn phụ thuộc cả tàu từ đâu tới (練馬, 新宿…): lưu các ga liền trước, dạng JSON.
ALTER TABLE platform ADD COLUMN came_from TEXT;
-- Khoảng trống dữ liệu: tuyến/ga nào, mức độ (missing = chưa có, partial = có một phần, outdated = có nhưng cũ).
ALTER TABLE coverage_gap ADD COLUMN severity TEXT;
ALTER TABLE coverage_gap ADD COLUMN subject TEXT;
