# Đúng Tàu

App tìm đường tàu vùng Kantō, trả lời sáu câu: đi tuyến nào, ra sân mấy, bảng ghi chữ gì thì lên, tàu nào **đừng lên**, muộn nhất mấy giờ phải đi, tốn bao nhiêu (đã trừ vé tháng).
Tiếng Việt, Nhật, Anh. Chạy ngay trên điện thoại, **không cần đăng nhập, không quảng cáo, dùng được khi mất mạng dưới hầm**.

Địa chỉ: `https://lateeohyeah-sys.github.io/Money-managing/dung-tau/`
App nằm chung địa chỉ với Ví Yên, Sổ Tập, Cổ Hoặc Tử và Karuta, nhưng dữ liệu, bộ nhớ đệm và service worker hoàn toàn riêng.

---

## 1. Trong app có gì

- **Tìm bằng gì cũng được:** tên ga, tên quán, nơi nổi tiếng, địa chỉ, vị trí của bạn hoặc một điểm trên bản đồ. Gõ tiếng Việt có dấu hay không dấu, chữ Hán, kana, romaji, tiếng Anh; sai một chữ vẫn ra. Gõ cả câu ("từ ikebukuro đến shinjuku", "đi shibuya") hoặc dán toạ độ, đường dẫn đầy đủ của Google Maps cũng được.
- **Luôn có ba lựa chọn:** rẻ nhất, nhanh nhất, cân bằng, và nói rõ hơn kém nhau bao nhiêu phút, bao nhiêu yen.
- **Ga phải xuống là chữ to nhất:** ở mọi màn hình, ga đổi tàu và ga xuống to đậm hơn hẳn; chữ ghi trên đầu tàu chỉ là dòng phụ "Tàu ghi …", để liếc qua cũng không nhầm nơi phải xuống.
- **Sửa ngay ở trang kết quả:** đổi điểm đi, điểm đến, giờ, công tắc Yūrakuchō ở ô trên cùng, không phải quay về màn hình chính.
- **LÊN TÀU NÀY / ĐỪNG LÊN:** với từng chặng, app liệt kê đúng những chữ hiện trên bảng ở sân, giờ các chuyến sắp tới, và lý do không nên lên: chỉ tới giữa đường, chạy thẳng qua ga của bạn, rẽ sang nhánh khác, phải mua thêm vé.
- **Chế độ ở ga:** màn hình chữ lớn, một chặng một lần: sân nào, chờ tàu ghi gì, còn mấy phút, tàu kế tiếp có lên được không, xuống ở ga nào. Lỡ chuyến rồi lên chuyến sau thì app tính theo chuyến bạn vừa lên.
- **Giờ muộn nhất còn kịp:** tính ngược từ chuyến cuối của **từng chặng**, trừ thêm phần dự phòng bạn đặt.
- **Đi ngay, đi lúc, đến trước, tàu đầu, tàu cuối**, theo ngày thường, thứ bảy, ngày nghỉ. "Đi ngay" luôn là lúc này: để quên app rồi mở lại, app tự tính lại chứ không đưa ra tàu đã chạy.
- **Ưu tiên tuyến Yurakucho:** một nút bật tắt. App chọn tuyến này khi không tốn thêm quá nhiều, và nói tốn thêm bao nhiêu.
- **Chỉ đổi tàu trong cùng một ga:** app không bắt ra khỏi ga để đi tìm một ga khác (銀座一丁目 → 銀座, 京成船橋 → 船橋…). Hết cách mới phải làm vậy, và lúc đó ghi rõ "Phải sang ga khác". Nếu ra khỏi ga mà tới sớm hơn hẳn thì app nhắc một dòng để bạn tự chọn. Tắt được trong Cài đặt.
- **Tránh đi bộ dài:** đường bắt đi bộ từ 600 m trở lên không được chọn khi còn đường khác. Đường nào như vậy cũng có nhãn "Phải đi bộ dài".
- **Vé tháng:** đặt sẵn 地下鉄成増 ⇄ 飯田橋. Trong đoạn này 0 yen, đi quá chỉ trả phần ngoài. Vé ghi ga khác thì sửa trong **Cài đặt → Vé tháng**.
- **Lịch đi chơi:** thêm các chỗ muốn đi, app xếp giờ cả ngày, tìm chuyến tàu giữa từng chỗ, báo chỗ nào sắp đóng cửa và muộn nhất phải rời lúc nào. Đi trễ thì bấm **Rời bây giờ**, phần sau tự tính lại. Mỗi bữa ăn chọn được trong nhiều quán, đổi quán là tàu tính lại ngay; việc cần đặt, cần hỏi gom vào thẻ **Cần làm trước**. Chỗ nào nhất định phải ghé thì có thẻ **Phải đi bằng được** theo dõi: đi ngày nào, lỡ thì bù ngày nào; tới nơi mà tiệm nghỉ, bấm **Tiệm nghỉ** là chỗ đó tự chuyển sang ngày dự phòng, đường đi tiếp tính từ chỗ đang đứng. Lịch soạn sẵn có thời tiết từng ngày, kèm đường tới trang dự báo mới nhất. Chạm vào một chặng tàu là ra thẳng chỗ tìm đường của chặng đó, bấm quay lại thì về đúng chỗ đang xem. Trong ngày đi, màn hình chính nói đúng việc đang phải làm lúc đó: còn bao lâu thì đi, lên tàu mấy giờ ở sân nào, đổi hay xuống ở ga nào, ra lối nào rồi đi bộ bao xa, mấy giờ phải rời chỗ đang ngồi; xong ngày thì nói giờ đi hôm sau. Lịch nằm trong máy bạn; lịch người khác soạn sẵn thì mở bằng mã 16 số.
- **Tin được tới đâu:** mỗi đường có phần ghi số sân lấy từ mấy nguồn, giờ tàu ngày nào, giá có thiếu phần nào không.
- Nơi hay đi, tìm gần đây, đường đã lưu, bảng giờ của từng ga, bản đồ, nền sáng và tối.

## 2. Cài lên iPhone

1. Mở **Safari**, vào `https://lateeohyeah-sys.github.io/Money-managing/dung-tau/`.
2. Bấm **Chia sẻ**. Từ iOS 26, nút này nằm trong nút **•••** ở thanh dưới.
3. Chọn **Thêm vào MH chính** (không thấy thì kéo xuống hoặc bấm xem thêm), để nguyên các mục khác, bấm **Thêm**.
4. Mở Đúng Tàu từ biểu tượng mới khi đang có Wi-Fi. Giờ tàu, giá vé, sân ga (khoảng 2,3 MB) tự tải về máy.
5. Muốn tìm cả quán xá khi mất mạng: **Cài đặt → Tải sẵn để tìm quán khi mất mạng** (khoảng 40 MB).

Cần iOS 16.4 trở lên. Lịch sử trong Safari và trong app ở màn hình chính nằm ở hai nơi riêng, nên cài rồi hãy dùng.

## 3. Quyền riêng tư

- Đường đi, vị trí, lịch sử chỉ nằm trên máy. Không tài khoản, không theo dõi, không máy chủ của app.
- Chỉ ba lúc có dữ liệu ra ngoài, đều tắt được trong **Cài đặt**: chữ địa chỉ bạn gõ (国土地理院), vùng bản đồ đang xem (OpenFreeMap), hai đầu đoạn đi bộ trên bản đồ (OSRM).
- Lịch đi chơi soạn sẵn nằm trong `data/lich.json` ở dạng đã mã hoá (AES-256, khoá sinh từ mã 16 số). Tệp công khai nhưng không có mã thì không đọc được. Nút Google Maps chỉ là đường dẫn, bấm mới mở.

## 4. Tình trạng

| Phần | Tình trạng |
|---|---|
| Tìm đường theo giờ tàu, ba lựa chọn, giờ muộn nhất, tàu cuối | **xong, đã kiểm** bằng máy tìm đường thứ hai viết riêng |
| Lên tàu nào, đừng lên tàu nào | **xong, đã kiểm** ga dừng với bảng trên Wikipedia, 99,15% khớp |
| Giá vé, vé tháng | **xong, đã kiểm** với bảng giá 12 hãng; vé liền tuyến JR–Metro–JR **chưa có** |
| Lịch đi chơi | **xong, đã kiểm**: giờ muộn nhất phải rời thử lại bằng cách đi đúng giờ đó; giờ mở cửa do người soạn nhập, app không tự biết |
| Giờ tàu | **xong**; chỉ tuyến Toei **kiểm được** với bảng chính thức, các hãng khác chưa có nguồn để so |
| Số sân ga | **một phần**: 97,1% lượt tàu có số sân, 40,7% được hai nguồn xác nhận |
| 179 tuyến, 2.006 ga | **một phần**: thiếu Shinkansen, Yagan, Disney Resort Line, cáp treo và vài ga xa |
| Tìm địa điểm | **xong** với 1,37 triệu nơi trong dữ liệu mở; chưa so với Google Maps |
| Giao diện, dùng khi mất mạng | **xong**, đã chạy trên trình duyệt giả lập iPhone; **chưa thử trên iPhone thật** |
| Máy chủ API | **xong**, tuỳ chọn, chưa đặt lên mạng |
| Tàu trễ, ngưng chạy | **chưa có**: cần khoá ODPT và một máy chủ giữ khoá |

Số đo đầy đủ: [ACCURACY.md](docs/ACCURACY.md). Chưa làm được gì: [LIMITATIONS.md](docs/LIMITATIONS.md).

## 5. Tài liệu

| Tệp | Nội dung |
|---|---|
| [docs/ACCURACY.md](docs/ACCURACY.md) | đo độ chính xác, cách đo, chỗ chưa đo được |
| [docs/COVERAGE.md](docs/COVERAGE.md) | độ phủ theo tỉnh, hãng, từng tuyến; ga còn thiếu |
| [docs/LIMITATIONS.md](docs/LIMITATIONS.md) | giới hạn và việc đang bị chặn |
| [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) | nguồn dữ liệu, giấy phép, dòng ghi công phải giữ |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | cách dựng, thuật toán, vì sao chọn vậy |
| [docs/API.md](docs/API.md) | máy chủ API tuỳ chọn |
| [docs/DEPLOY.md](docs/DEPLOY.md) | đưa lên mạng, ra bản mới, dựng lại dữ liệu |
| [docs/COSTS.md](docs/COSTS.md) | chi phí |

## 6. Chạy trên máy tính

```bash
cd dung-tau
node server/server.mjs                 # mở http://127.0.0.1:8787
# hoặc, không cần máy chủ API: python3 -m http.server 8000 ở thư mục gốc, mở /dung-tau/
```

Không có bước build, không cần cài gói nào.

```bash
node --test tests/*.test.js            # kiểm thử tự động
node tests/e2e.cjs                     # chạy app trong trình duyệt (cần Playwright + Chromium)
node tests/quality.mjs                 # đo độ chính xác, viết lại docs/ACCURACY.md
```

## 7. Dành cho người biết kỹ thuật

```
dung-tau/
├── index.html, manifest.json, sw.js   Khung trang (CSP chặt), manifest, service worker riêng
├── css/, icons/, vendor/              Giao diện, biểu tượng, MapLibre GL JS
├── js/
│   ├── engine/                        Bộ máy: giờ tàu, tìm đường, giá vé, tàu lên được, tìm địa điểm
│   ├── worker.js, rpc.js              Chạy bộ máy ở luồng riêng để màn hình không khựng
│   └── ui/                            Mỗi màn hình một tệp
├── data/                              Dữ liệu đã đóng gói (dựng bằng pipeline/, đừng sửa tay)
├── server/                            Máy chủ API tuỳ chọn và mô tả OpenAPI
├── pipeline/                          Tải nguồn → CSDL SQLite (migrations/) → gói dữ liệu, báo cáo độ phủ
├── tests/                             Kiểm thử, máy kiểm độc lập, các phép đo
└── docs/                              Tài liệu
```
