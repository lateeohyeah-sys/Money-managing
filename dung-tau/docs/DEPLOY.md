# Đưa lên mạng

## 1. App trên GitHub Pages (cách đang dùng)

App là trang tĩnh, không có bước build. Kho này đã bật Pages kiểu **Deploy from a branch**, nhánh `main`, thư mục `/`.

1. Gộp nhánh vào `main`.
2. Đợi 1–2 phút rồi mở `https://lateeohyeah-sys.github.io/Money-managing/dung-tau/`.
3. Lần đầu mở app tải khoảng 1,8 MB rồi chạy được khi mất mạng.

Tệp `.nojekyll` ở thư mục gốc phải giữ nguyên.

### Ra bản mới

1. Tăng số ở **cả hai** nơi: `CACHE` trong `sw.js` và `APP_VERSION` trong `js/version.js`.
2. Dữ liệu địa điểm thay đổi thì tăng thêm `POI` ở **cả hai** nơi: `sw.js` và `js/offline.js`.
3. Tệp mới phải có trong danh sách lưu của `sw.js`.
   `node --test tests/*.test.js` báo lỗi khi hai nơi ghi số khác nhau hoặc thiếu tệp. Quên tăng cả hai số thì kiểm thử không biết, và máy cũ sẽ không nhận bản mới.
4. Gộp vào `main`. Máy đang dùng app hiện nút **Cập nhật**.

Hỏng thì hoàn tác commit trên `main` rồi tăng số phiên bản lần nữa.

### Chỗ khác

Cloudflare Pages, Netlify, hay bất kỳ máy chủ tệp tĩnh nào có HTTPS đều được. Chép `index.html`, `manifest.json`, `sw.js`, `css/`, `data/`, `icons/`, `js/`, `vendor/`. Máy chủ có tự giải nén các tệp `.gz` trong `data/` hay không đều được, app tự nhận ra.

## 2. Máy chủ API (tuỳ chọn)

```bash
cd dung-tau
cp .env.example .env
node --env-file=.env server/server.mjs
```

- Cần Node 20.6 trở lên, khoảng 90 MB bộ nhớ mỗi tiến trình (`WORKERS`).
- Mặc định chỉ nghe ở `127.0.0.1`. Muốn cho ngoài gọi vào thì đặt sau một proxy có HTTPS (Caddy, nginx) và bật `TRUST_PROXY=1`, để giới hạn lượt gọi tính đúng từng người.
- Trang web nào được gọi từ trình duyệt thì ghi vào `CORS_ORIGIN`.
- Kiểm tra sống chết: `GET /api/v1/health`. Dừng bằng `SIGTERM`: máy chủ trả lời nốt rồi mới tắt.
- Hiện không có khoá bí mật nào. Sau này nếu có thì đặt trong `.env` (đã nằm trong `.gitignore`), đừng đưa vào `js/`.

Phần này đã chạy trên máy dựng và có kiểm thử tự động (`tests/server.test.js`), chưa đặt lên máy chủ thật.

## 3. Dựng lại dữ liệu

Nên làm sau đợt đổi giờ giữa tháng 3 và khi hãng tăng giá. Cần Python 3.13 (bản đã dùng để dựng), Node 20.6 trở lên, git, khoảng 4 GB đĩa trống và 2 GB tải về.

```bash
cd dung-tau
python3 -m pip install -r pipeline/requirements.txt
python3 pipeline/fetch_sources.py            # tải nguồn; ghi tên phần để tải lẻ: git, overture, osm, wiki
python3 pipeline/build.py all                # hoặc từng phần: rail, facts, places, report
node --test tests/*.test.js
node tests/quality.mjs                       # đo lại, viết lại docs/ACCURACY.md
```

- Số phiên bản nguồn nằm trong `.env.example` (`OVERTURE_RELEASE`, `OSM_PLANET`).
- Bảng giá chép tay nằm trong `pipeline/facts/fare_tables.py`; mỗi hãng có ngày ban hành và nơi lấy.
- Tuyến có ga mới mà app chưa nhận ra thì `build.py report` dừng lại và ghi tên ga, không lặng lẽ bỏ qua.
