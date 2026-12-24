# Giới hạn

Những điều app **chưa làm được** hoặc **chưa kiểm được**. Số đo nằm ở [ACCURACY.md](ACCURACY.md), danh sách từng tuyến ở [COVERAGE.md](COVERAGE.md).

## Có thể làm bạn đi sai

| Chuyện gì | App làm gì | Bạn nên làm gì |
|---|---|---|
| **Tàu trễ, ngưng chạy, đổi sân phút chót.** App chỉ biết bảng giờ | ghi "theo giờ tàu công bố" | có sự cố thì tin loa và bảng ở ga |
| **Giờ tàu chỉ có một nguồn.** Trừ sáu tuyến Toei, chưa có nguồn chính thức mở nào để đối chiếu | ghi ngày của bảng giờ; 45 tuyến có giờ cũ hơn đợt đổi giờ 14/3/2026 bị gắn cảnh báo | chuyến cuối thì chừa thêm vài phút |
| **Số sân ga.** Hơn nửa số lượt tàu chỉ có một nguồn; 2,9% không có | nói rõ mức tin cậy từng chặng, không có thì để trống | nhìn bảng ở ga |
| **Đêm giao thừa và các ngày lễ hội.** Tàu chạy thêm (đêm 31/12 có JR, Keisei, Keio) không có trong dữ liệu; 30/12 đến 3/1 app dùng giờ ngày lễ | nhắc ở màn hình kết quả | xem thông báo của hãng |
| **Toa bị cắt dọc đường** (籠原, 国府津, 小田原, 逗子, 成田…). Không nguồn mở nào ghi số toa | chỉ báo được những chuyến tách đôi có trong dữ liệu | nhìn bảng, nghe loa |
| **Phút đổi tàu.** Các ga lớn dùng số người ta đã đi và ghi lại, nơi khác ước tính theo khoảng cách và số tầng giữa hai sân; lệch trung bình khoảng một phút ([ACCURACY.md](ACCURACY.md)) | tự cộng 1 phút dư mỗi lần đổi, chỉnh được trong Cài đặt | lần đầu tới ga lớn, có hành lý hoặc phải chờ thang máy thì tăng phần dư |

## Giá vé

- **Vé liền tuyến JR–Metro–JR** và **JR East–JR Central:** app cộng giá từng hãng, giá thật có thể thấp hơn hoặc khác. Đường nào rơi vào hai trường hợp này thì phần **Tiền vé** có ghi chú.
- Chưa gồm **vé tàu nhanh** (特急券), ghế đặt trước, vé ngày, giá trẻ em, vé theo nhóm.
- わたらせ渓谷鐵道 và 真岡鐵道 chưa có bảng giá dùng lại được: app để trống, không đoán.
- 京成上野–成田空港 app tính 1.052/1.060 yen, một bài báo ghi 1.050. Chưa xác định được phần lệch.
- Sắp đổi giá, phải dựng lại dữ liệu khi tới lúc: 秩父鉄道 (xin tăng từ mùa xuân 2027), スカイライナー (13/3/2027), 京成 (2028), 東京メトロ (đang xem xét).

## Vùng và tuyến còn thiếu

- **Shinkansen:** app không gợi ý và không so sánh.
- 37 ga không có giờ tàu mở: 会津鬼怒川線, ディズニーリゾートライン, các cáp treo (箱根, 大山, 高尾, 御岳, 筑波山), vài ga ở đầu xa của 上越線, 東北本線, 常磐線, 水郡線.
- Xe buýt, tàu thuỷ, máy bay: không có.

## Vé tháng

- App giả định vé của bạn là **地下鉄成増 ⇄ 飯田橋 của Tokyo Metro**. Nếu vé ghi 成増 của Tobu hoặc đi đường khác thì sửa trong **Cài đặt → Vé tháng**.
- App tính vé theo **dãy ga** của một tuyến. Vé cho đi nhiều đường thì thêm từng đoạn.

## Tìm địa điểm

- 1,37 triệu nơi từ dữ liệu mở. Quán mới mở hoặc quán nhỏ có thể thiếu, quán đã đóng có thể còn.
- App **không nhận là đầy đủ hay chính xác bằng Google Maps**: chưa có phép đo nào so sánh hai bên.
- Không có giờ mở cửa, đánh giá, ảnh.
- Địa chỉ trong máy tới 丁目; tới số nhà thì phải có mạng.

## Kiểm thử

- Chạy trên Chromium giả lập iPhone và trên máy tính. **Chưa thử trên iPhone thật, chưa có ai cầm app đi thử ở ga.** Nên dùng song song với app quen thuộc trong vài chuyến đầu.
- iPhone cần iOS 16.4 trở lên.

## Đang bị chặn, cần người quyết định

| Thứ | Vướng gì |
|---|---|
| Shinkansen, vé liền tuyến | phải mua API thương mại |
| Tàu trễ, ngưng chạy | phải đăng ký khoá ODPT và thuê một máy chủ nhỏ giữ khoá |
| So giờ tàu của JR, Metro và các hãng tư nhân | trang của hãng không cho lấy tự động; ODPT cần khoá |
