# Độ chính xác đo được

> Tệp này do `tests/write-accuracy.mjs` viết ra từ `docs/quality-full.json`, tức từ lần chạy đo gần nhất. Đừng sửa tay; chạy `node tests/quality.mjs` để đo và viết lại.

Đo ngày 30/12/2026. App chỉ nói những gì bảng dưới đây chứng minh được. Phần chưa đo được ghi ở cuối trang.

## Tóm tắt

| Đo gì | So với cái gì | Mẫu | Đúng |
|---|---|--:|--:|
| Giá vé IC của từng cặp ga | Bảng giá 12 hãng tự công bố qua ODPT | 113.032 cặp | 99,99% |
| Giá vé giấy của từng cặp ga | như trên | 113.032 cặp | 99,99% |
| Giờ tàu, đúng từng phút | Bảng giờ tại ga do Toei công bố qua ODPT | 116.658 giờ | 99,3% |
| Loại tàu nào dừng ga nào | Bảng 停車駅 trên Wikipedia tiếng Nhật, 83 loại tàu | 1.894 ô | 99,15% |
| Đường nhanh nhất; giờ muộn nhất phải đi để kịp giờ hẹn | Máy tìm đường thứ hai, viết riêng, thuật toán khác | 1.200 câu hỏi | 1.200 / 1.200 |
| Chuyến cuối trong ngày | như trên | 1.130 câu hỏi | 1.130 / 1.130 |
| "Rẻ nhất" đúng là rẻ nhất | Vét cạn mọi hành trình trong khung giờ | 240 câu hỏi | 240 / 240 |
| "Cân bằng" đúng là điểm tốt nhất | như trên | 239 câu hỏi | 238 / 239 |
| Gõ tên thì đúng nơi nằm trong 3 dòng đầu | Tên lấy ngẫu nhiên từ dữ liệu; nơi nổi tiếng kiểm toạ độ với 国土地理院 | 3.669 lần gõ | 99,6% |

Câu hỏi được rút ngẫu nhiên từ mọi ga, mọi loại ngày, 5:00 đến 23:20, có hạt giống nên chạy lại ra đúng những câu đó (hai phép vét cạn dừng sau 50 giây mỗi lượt nên số câu làm kịp có thể khác). "Nhanh nhất" và "rẻ nhất" ở đây hiểu theo cài đặt mặc định: không tính đường phải đi bộ ngoài đường từ 600 m trở lên khi còn đường khác, trừ khi né nó chẳng bớt được bao nhiêu bước mà lại chậm hẳn (2 câu; phép đo đòi đường ấy có thật và không muộn hơn đường né). Riêng chuyến cuối trong ngày thì tính cả những đường đó. Có 14 câu app cố ý không chọn đường sớm nhất: đường ấy chỉ sớm hơn 1–4 phút mà phải đi bộ thêm, hoặc phải đi quá rồi quay lại và trả thêm tiền; app nói rõ trên thẻ, và phép đo so với đúng đường ấy. Tính một câu mất 56 ms (nửa số câu), 99% số câu dưới 303 ms trên máy dựng. Điện thoại chậm hơn; chưa đo trên máy thật.

## Giá vé

Mỗi cặp ga trong bảng hãng công bố được so với giá app đang dùng. Cặp cùng một ga không tính.

| Hãng | Bảng ban hành | Cặp ga | IC đúng | Vé giấy đúng |
|---|---|--:|--:|--:|
| Tokyo Metro | 18/03/2023 | 34.250 | 34.246 | 34.246 |
| Tobu | 18/03/2023 | 31.882 | 31.882 | 31.882 |
| Toei (tàu điện ngầm, Arakawa, Nippori–Toneri) | 01/10/2019 | 12.140 | 12.140 | 12.140 |
| Tokyu | 18/03/2023 | 10.364 | 10.364 | 10.364 |
| Seibu | 14/03/2026 | 9.702 | 9.702 | 9.702 |
| Keikyu | 01/10/2023 | 5.844 | 5.844 | 5.844 |
| Keio | 01/10/2023 | 5.686 | 5.686 | 5.686 |
| Tàu điện ngầm Yokohama | 01/10/2019 | 1.718 | 1.718 | 1.718 |
| Sotetsu | 18/03/2023 | 808 | 808 | 808 |
| Tama Monorail | 01/10/2019 | 342 | 342 | 342 |
| Yurikamome | 01/10/2019 | 240 | 240 | 240 |
| Rinkai Line | 01/10/2019 | 56 | 56 | 56 |

- **4 dòng lệch** đều là 綾瀬–北千住: bảng công bố trong bộ dữ liệu còn ghi giá 2023 (146/150 yen), app dùng giá từ 14/3/2026 (155/160 yen) theo [thông báo của Tokyo Metro](https://www.tokyometro.jp/info/files/0314_fareschanges_ayase_kitasenju.pdf).
- **Tsukuba Express** không đưa vào bảng: bản trong bộ dữ liệu ban hành năm 2019, trước đợt tăng giá 14/3/2026.
- **JR East** không công bố bảng giá mở. App tính theo số km và bậc giá từ 14/3/2026, rồi so với kết quả tính sẵn của [farechart](https://github.com/smartfoloo/farechart): khớp 177.309 / 177.310 cặp (cặp lệch là 綾瀬–北千住, giá cũ). Hai bên dùng chung bảng km nên đây là kiểm tra cách tính, không phải bằng chứng độc lập, vì vậy không cộng vào con số chung.
- `tests/fare.test.js` còn khoá 16 giá đã được hãng hoặc báo đăng sau đợt tăng giá 2026 (JR East, Tokyo Metro, Tsukuba Express, Saitama Railway, Tokyo Monorail, Chiba Monorail, Fujikyu). Nguồn: [Tokyo Metro](https://www.tokyometro.jp/info/files/0314_fareschanges_ayase_kitasenju.pdf), [タビリス](https://tabiris.com/archives/jreneage/), [鉄道コム](https://www.tetsudo.com/report/531/8.html), [鉄道チャンネル](https://tetsudo-ch.com/13018531.html), [プライシー](https://pricey.jp/web/articles/4613), [駅すぱあと](https://roote.ekispert.net/revision/spring2026).

## Giờ tàu

Chỉ Toei công bố bảng giờ tại ga ở dạng mở nên chỉ so được sáu tuyến này. Dữ liệu tải về chỉ để chấm điểm, không nằm trong app.

| Tuyến | Bảng Toei ban hành | Số giờ so | Đúng từng phút | Lệch tối đa 1 phút | Đúng ga cuối |
|---|---|--:|--:|--:|--:|
| Arakawa (Toden) | 22/02/2021 | 27.392 | 100% | 100% | 100% |
| Asakusa | 24/11/2026 | 15.566 | 100% | 100% | 100% |
| Mita | 16/03/2026 | 18.882 | 100% | 100% | 100% |
| Oedo | 17/03/2025 | 29.484 | 97,6% | 98,62% | 97,51% |
| Nippori–Toneri Liner | 08/02/2025 | 10.776 | 100% | 100% | 100% |
| Shinjuku | 17/03/2025 | 14.558 | 100% | 100% | 100% |

Tuyến Oedo lệch vì bản Toei đặt trên ODPT cũ hơn bản app đang dùng.

## Ga dừng theo loại tàu

1.878 / 1.894 ô khớp, 9 ô chỉ một phần chuyến dừng, 7 ô lệch. 102 cột khác trong các bảng Wikipedia không ghép được với loại tàu nào của app (tàu du lịch, tàu lễ hội, cột gộp nhiều tuyến) nên không so. Ô lệch nằm ở: 池袋線. Ở tuyến này bảng Wikipedia dùng cùng một ký hiệu cho ga chỉ vài chuyến dừng.

## Số sân ga

Ngày thường có 603.538 lượt tàu rời ga. 97,1% có số sân. Trong tổng số: 40,6% được hai nguồn (Wikipedia và OpenStreetMap) ghi giống nhau, 54,4% chỉ có một nguồn, 2,1% hai nguồn ghi khác nhau. 83,9% chỉ ra đúng một số sân, phần còn lại app ghi hai số và nhắc xem bảng ở ga. Không có nguồn thì app để trống.

Các hãng có dưới 90% lượt tàu có số sân: 銚子電気鉄道 0%, 山万 0%, 真岡鐵道 3%, 上信電鉄 9,8%, ひたちなか海浜鉄道 16%, 上毛電気鉄道 20,9%, わたらせ渓谷鐵道 21,4%, いすみ鉄道 27,6%, 江ノ島電鉄 32,2%, 流鉄 40%, 芝山鉄道 50%, 富士山麓電気鉄道 53,5%, 伊豆箱根鉄道 59,6%, 鹿島臨海鉄道 64,2%, 小湊鐵道 70,4%, 湘南モノレール 71,5%, 秩父鉄道 78,5%, JR東海 78,7%, 伊豆急行 81,2%, 小田急箱根 85,1%, 関東鉄道 87,1%.

## Phút đổi tàu

Không hãng nào công bố số này ở dạng mở, nên app dùng 151 dòng do người đi thật ghi lại ở 52 khu ga lớn (nguồn từng dòng: `pipeline/facts/change_ref.py`), còn lại ước tính theo khoảng cách và số tầng giữa hai sân.

Chấm công thức ước tính bằng cách bỏ lần lượt từng khu ga ra khỏi phép tìm hệ số rồi đoán chính khu ga đó: lệch trung bình 1,1 phút, 89,9% lệch không quá 2 phút, 2,5% đoán thiếu hơn 2,5 phút. Cách tính cũ của bản 1.0.0: lệch trung bình 2,1 phút, 57,9% trong vòng 2 phút.

Số tham khảo là của người đi quen, dùng thang bộ hoặc thang cuốn. App cộng thêm phần dư mặc định 1 phút cho mỗi lần đổi.

## Tìm địa điểm

| Cách gõ | Lần gõ | Đứng đầu | Trong 3 dòng đầu |
|---|--:|--:|--:|
| Ga, gõ chữ Hán | 450 | 98,4% | 99,7% |
| Ga, gõ hiragana | 450 | 100,0% | 100,0% |
| Ga, gõ romaji | 450 | 99,5% | 100,0% |
| Ga, romaji gõ sai một chữ | 450 | 94,0% | 98,8% |
| Nơi nổi tiếng, tên Nhật | 318 | 100,0% | 100,0% |
| Nơi nổi tiếng, tên Anh | 318 | 100,0% | 100,0% |
| Nơi nổi tiếng, tên Việt | 183 | 100,0% | 100,0% |
| Quán, cửa hàng bất kỳ (tên + quận) | 600 | 96,6% | 99,0% |
| Địa chỉ tới 丁目 | 450 | 100,0% | 100,0% |

Phép đo này cho biết app tìm ra những nơi **có trong dữ liệu**. Nó không cho biết dữ liệu có đủ mọi quán hay không: chưa có phép đo nào so với Google Maps, nên app không nhận là đầy đủ hay chính xác bằng Google Maps.

## Chưa đo được

- **Giờ tàu của các hãng ngoài Toei:** không có nguồn mở thứ hai để so. App dựa vào Mini Tokyo 3D, ghi ngày sửa cuối của từng tuyến và gắn cảnh báo cho tuyến có giờ cũ (danh sách ở [COVERAGE.md](COVERAGE.md)).
- **Tàu chạy thực tế:** trễ, ngưng chạy, đổi sân phút chót. App chỉ biết bảng giờ.
- **Vé liền tuyến JR–Metro–JR và JR East–JR Central:** app cộng giá từng hãng, giá thật có thể khác.
- **Cửa ga:** cửa đánh số theo Mini Tokyo 3D, cửa của JR và tư nhân theo OpenStreetMap; chưa có ai đi kiểm từng cửa.
- **Dùng thật ngoài ga:** mọi kết quả ở đây chạy trên máy tính và iPhone giả lập, chưa có người cầm app đi thử.

## Đo lại

```bash
node --test tests/*.test.js            # kiểm thử, dưới một phút
node tests/quality.mjs                 # mọi phép đo rồi viết lại tệp này, khoảng 5 phút
node tests/quality.mjs routes places   # chỉ vài phần
```

Phần giá vé cần `SRC_FARECHART`, phần giờ tàu cần `SRC_TOEI` (cách tải ghi ở đầu `tests/verify-toei.mjs`). Thiếu nguồn nào thì giữ số đo lần trước của phần đó.
