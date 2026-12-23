# Chi phí

**Dùng như hiện tại: 0 yen mỗi tháng.** App là trang tĩnh trên GitHub Pages, mọi phép tính nằm trên điện thoại.

| Khoản | Hiện tại | Khi nào mới tốn tiền |
|---|---|---|
| Chỗ đặt trang | GitHub Pages, miễn phí | GitHub khuyên dưới 1 GB mỗi trang và 100 GB tải mỗi tháng. App nặng khoảng 41 MB trên máy chủ |
| Dữ liệu tàu, giá, địa điểm | 0, đều là nguồn mở | khi muốn thêm Shinkansen hoặc tàu trễ (xem dưới) |
| Nền bản đồ | OpenFreeMap, miễn phí, không khoá | nếu dịch vụ này ngừng: tự đặt máy chủ ô bản đồ hoặc mua gói khác |
| Tìm địa chỉ | 国土地理院, miễn phí | không |
| Đường đi bộ trên bản đồ | máy chủ OSRM của FOSSGIS, miễn phí cho dùng nhẹ | nếu nhiều người dùng: tự chạy OSRM |
| Tên miền | dùng `github.io` | mua tên miền riêng, tuỳ bạn |

## Mỗi điện thoại tải bao nhiêu

| Lần nào | Khoảng |
|---|--:|
| Cài lần đầu (mã nguồn, giờ tàu, giá vé, thư viện bản đồ) | 1,8 MB |
| Tìm một quán ở khu mới | 15–100 KB |
| Tải sẵn mọi địa điểm để dùng khi mất mạng (tự bấm) | 40 MB |

Với hạn mức 100 GB mỗi tháng của GitHub Pages thì đủ cho khoảng 50.000 lượt cài mới, hoặc 2.500 người tải sẵn toàn bộ địa điểm.

## Nếu bật máy chủ API

Không bắt buộc. Mỗi tiến trình cần khoảng 90 MB bộ nhớ, trả lời một câu hỏi trong khoảng 50 ms. Máy ảo nhỏ nhất của phần lớn nhà cung cấp là đủ; tra giá lúc thuê vì giá thay đổi.

## Nếu muốn thêm những thứ đang thiếu

| Thứ | Cần gì | Chi phí |
|---|---|---|
| Shinkansen, giá JR liền tuyến | hợp đồng API thương mại, ví dụ 駅すぱあと API hoặc NAVITIME API | phải hỏi giá, chưa có con số để ghi |
| Tàu trễ, ngưng chạy | khoá ODPT (đăng ký miễn phí, kèm điều khoản) và một máy chủ nhỏ giữ khoá | tiền thuê máy chủ |

## Công cập nhật

Dựng lại toàn bộ dữ liệu mất vài phút máy và khoảng 2 GB tải về. Nên làm sau mỗi đợt đổi giờ lớn (giữa tháng 3) và mỗi khi hãng tăng giá.
