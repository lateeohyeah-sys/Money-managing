# Nguồn dữ liệu và giấy phép

App chỉ dùng dữ liệu có giấy phép cho dùng lại. Không nguồn nào cần khoá truy cập, không trang nào bị cào trái điều khoản.
Nếu bạn chép lại dữ liệu trong `data/`, hãy giữ các dòng ghi công ở cuối trang này.

## Trong app có gì, lấy từ đâu

| Dữ liệu | Nguồn | Giấy phép | Vào tệp |
|---|---|---|---|
| Ga, tuyến, màu tuyến, mọi chuyến tàu, nối chạy thẳng, lối ra, hình đường ray | [Mini Tokyo 3D](https://github.com/nagix/mini-tokyo-3d), bản `56f8973` ngày 20/12/2026 | MIT | `network`, `timetable`, `shapes` |
| Số sân ga, cách đọc tên ga, mã ga, km tính vé, ga ra được mấy phía, bảng ga dừng (để kiểm tra) | [Wikipedia tiếng Nhật](https://ja.wikipedia.org/), chỉ rút dữ kiện từ bảng | CC BY-SA 4.0 | `network`, `fares`, `walk` |
| Số sân ga (nguồn thứ hai), chỗ đỗ và số tầng để tính phút đổi tàu, danh sách ga để đối chiếu | [OpenStreetMap](https://www.openstreetmap.org/copyright), tệp planet ngày 14/12/2026 | ODbL 1.0 | `network`, `docs/COVERAGE.md` |
| Cửa ga của JR và tư nhân | [OpenStreetMap](https://www.openstreetmap.org/copyright) qua ô bản đồ của [OpenFreeMap](https://openfreemap.org/) ngày 20/12/2026; tên cửa còn thiếu suy từ Overture | ODbL 1.0 | `network`, `walk` |
| Đồ thị km của JR East và vài hãng, giảm giá đổi hãng | [farechart](https://github.com/smartfoloo/farechart) | MPL-2.0 | `fares` |
| Bảng giá theo km của từng hãng | Dữ kiện chép từ bảng giá các hãng công bố; nguồn ghi cạnh từng hãng trong `pipeline/facts/fare_tables.py` và `discounts.py` | dữ kiện | `fares` |
| Quán, cửa hàng, nơi nổi tiếng | [Overture Maps](https://docs.overturemaps.org/attribution/) bản `2026-12-16.0` | CDLA-Permissive 2.0; phần lấy từ OpenStreetMap theo ODbL | `poi/`, `places` |
| 52 cửa hàng, điểm tham quan mà kho trên chưa có hoặc ghi tên khác | địa chỉ nơi đó tự công bố, tra ngày 28 và 30/12/2026 (`pipeline/facts/shops.py`); toạ độ theo dịch vụ tìm địa chỉ của [国土地理院](https://maps.gsi.go.jp/) | dữ kiện; ghi công 国土地理院 | `places` |
| Đường phố để tính quãng đi bộ | [OpenStreetMap](https://www.openstreetmap.org/copyright) qua Overture bản `2026-12-16.0` | ODbL 1.0 | `walk` |
| Địa chỉ | OpenAddresses qua Overture, gốc 国土交通省 位置参照情報 | CC BY 4.0 | `towns`, `poi/` |

## Gọi ra ngoài lúc đang dùng app

Cả ba đều tắt được trong **Cài đặt**; tắt hết app vẫn tìm đường được.

| Dịch vụ | Khi nào | Gửi đi cái gì | Điều khoản |
|---|---|---|---|
| [OpenFreeMap](https://openfreemap.org/) | mở bản đồ | ô bản đồ đang xem | miễn phí, không khoá; bản đồ © OpenMapTiles © OpenStreetMap |
| `msearch.gsi.go.jp` của [国土地理院](https://maps.gsi.go.jp/) | gõ một địa chỉ | chữ bạn gõ | ghi công 国土地理院 |
| `routing.openstreetmap.de` ([FOSSGIS](https://routing.openstreetmap.de/about.html), OSRM) | xem đường đi bộ trên bản đồ | hai đầu của đoạn đi bộ | dùng nhẹ tay, dữ liệu © OpenStreetMap |

## Dữ kiện đọc tay

- **Phút đổi tàu ở các ga lớn:** hơn 150 dòng "ga này, tuyến này sang tuyến kia, mấy phút", tra từng ga qua công cụ tìm kiếm ngày 23/12/2026, phần lớn từ trang cá nhân [わだっつログ](https://wadattsu261.com/), vài dòng do [1rankup.jp](https://1rankup.jp/) và [eroom.earthrevo.jp](https://eroom.earthrevo.jp/archives/5937) bấm giờ. Dòng nào cũng có đường dẫn trong `pipeline/facts/change_ref.py`. Không tải hàng loạt trang nào, không chép bài viết hay hình.

## Chỉ dùng để chấm điểm, không phát lại

- Bảng giờ tại ga của Toei và bảng giá từng cặp ga của các hãng, tải từ [公共交通オープンデータセンター (ODPT)](https://www.odpt.org/). App không chứa tệp nào trong số này.
- Dịch vụ tìm địa chỉ của 国土地理院, để kiểm toạ độ các nơi nổi tiếng.

## Nguồn đã xem mà không dùng

| Nguồn | Vì sao |
|---|---|
| Trang giờ tàu của JR East, Tokyo Metro và các hãng khác | điều khoản không cho lấy tự động |
| Google Maps, NAVITIME, 駅すぱあと, Jorudan | phải trả tiền hoặc không cho lưu lại dữ liệu |
| ODPT, phần cần khoá | muốn dùng phải đặt khoá ở máy chủ; app chạy trên điện thoại nên không giữ khoá được |

## Phần mềm đi kèm

[MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) 5.24.2, giấy phép BSD-3-Clause, toàn văn ở `vendor/maplibre-gl/LICENSE.txt`. Ngoài ra app không dùng thư viện nào khác.

## Dòng ghi công phải giữ khi chép lại dữ liệu

> Timetables and stations: Mini Tokyo 3D © Akihiko Kusanagi and contributors (MIT).
> Contains information from Japanese Wikipedia (CC BY-SA 4.0) and OpenStreetMap © OpenStreetMap contributors (ODbL 1.0).
> Places: Overture Maps Foundation (CDLA-Permissive 2.0). Addresses: OpenAddresses, 国土交通省 位置参照情報 (CC BY 4.0).
> Fare distances for JR East: farechart (MPL-2.0).
