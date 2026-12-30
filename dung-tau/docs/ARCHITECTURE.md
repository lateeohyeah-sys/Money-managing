# App được dựng thế nào

Ý chính: **mọi thứ chạy ngay trên điện thoại**. Không máy chủ, không tài khoản, không khoá truy cập. Mất mạng dưới hầm vẫn tìm đường được, và nơi đi nơi đến không rời khỏi máy (chỉ phần bản đồ và tra địa chỉ có hỏi ra ngoài, tắt được).

```
 máy dựng (pipeline/, Python + Node)                        điện thoại (js/)
 ─────────────────────────────────                          ───────────────────────────────
 Mini Tokyo 3D ─┐                                            index.html ─ js/ui  (giao diện)
 Wikipedia ─────┼─► SQLite chuẩn hoá ─► gói nhị phân nén ─►       │ tin nhắn
 OpenStreetMap ─┤     (migrations/)       data/*.bin.gz       js/worker.js ─ js/engine/core.js
 farechart ─────┤                         1,8 MB                  │
 Overture ──────┘─► chỉ mục địa điểm ───► data/poi/ 2.644 mảnh   timetable · raptor · planner
                                          40 MB, tải khi cần      fares · trains · search
                                                              sw.js: lưu hết để chạy khi mất mạng
 server/server.mjs (tuỳ chọn): dùng đúng core.js ở trên, trả JSON qua HTTP
```

## Các phần

| Phần | Việc | Tệp chính |
|---|---|---|
| Lõi | mọi phép tính, không phụ thuộc trình duyệt; web, máy chủ và kiểm thử dùng chung | `js/engine/core.js` |
| Giờ tàu | giải nén 65.787 chuyến theo loại ngày | `timetable.js`, `calendar.js` |
| Dò tàu | tìm mọi hành trình tốt | `raptor.js` |
| Lập lộ trình | ghép đi bộ với tàu, chọn ba loại, ưu tiên Yurakucho, vé tháng, giờ muộn nhất | `planner.js` |
| Giá vé | tra bảng mọi cặp ga, giảm giá đổi hãng, vé tháng | `fares.js` |
| Lịch đi chơi | xếp giờ một ngày nhiều chỗ, tính ngược giờ muộn nhất phải rời, suy ra việc phải làm ngay lúc này (`step`), theo dõi chỗ phải đi bằng được và ngày dự phòng (`musts`, `skip`, `shut`, `bring`, `got`), ghi rõ chỗ nào do app tự thêm (`add`, `mix`), mở lịch khoá bằng mã | `js/trip.js`, `js/ui/trip.js` |
| Lên tàu nào | danh sách "lên tàu này" và "đừng lên", kèm lý do | `trains.js` |
| Tìm địa điểm | ga, quán, địa chỉ bằng Nhật, Anh, Việt, romaji | `search.js`, `text.js`, `words.js` |
| Giao diện | JavaScript thuần, không framework, không bước build | `js/ui/` |
| Dòng thời gian của một đường đi | dùng chung ở lịch đi chơi và trang kết quả; ga đổi, ga xuống là chữ to đậm nhất, chữ trên đầu tàu là dòng phụ | `js/ui/way.js` |

## Tìm đường ra sao

Câu hỏi gồm điểm đi, điểm đến, ngày giờ và cài đặt. Cùng câu hỏi luôn cho cùng câu trả lời; không có chỗ nào đoán.

1. **Nhanh nhất** dùng RAPTOR trên giờ tàu thật: mỗi vòng thêm một chuyến tàu, giữ giờ đến sớm nhất của mỗi ga. Hỏi "đến trước mấy giờ" thì chạy trên bảng giờ soi gương, đi lùi từ giờ hẹn.
2. **Rẻ nhất** và **cân bằng** dùng bản nhiều tiêu chí: mỗi ga giữ mọi nhãn chưa bị nhãn khác hơn hẳn về giờ đến, tiền vé và số lần đổi. Tiền vé nhớ cả hãng đang đi và ga đã vào cổng, vì giá Nhật tính theo từng hãng.
3. Khung tìm: nhanh nhất và chuyến cuối dò tối đa 12 chuyến tàu nối nhau; rẻ nhất và cân bằng tối đa 7 chuyến, đến trễ hơn đường nhanh nhất không quá 0,75 × thời gian đi + 30 phút (ít nhất 45, nhiều nhất 150 phút).
4. Điểm cân bằng quy ra yên: tiền vé + 25 yên mỗi phút + 150 yên mỗi lần đổi + 10 yên mỗi phút đi bộ. Đổi mức quý thời gian trong Cài đặt.
5. **Ưu tiên Yurakucho** chọn đường qua tuyến này khi nó tốn thêm không quá 15 phút (tới muộn hơn, hay cả chuyến lâu hơn), 200 yên và một lần đổi tàu so với đường tốt nhất của từng loại. Nếu nó còn rẻ hơn từ 100 yên (thường là nhờ vé tháng) thì được chậm tới 30 phút, nhưng chỉ ở thẻ "Rẻ nhất" hoặc khi đường kia đi Tobu Tojo. Đường kia là tàu Fukutoshin chạy thẳng thì giới hạn vẫn là 15 phút. Vài điểm cần biết:
   - App dò riêng chuyến qua Yurakucho sớm nhất, nên không bỏ sót đường chỉ vì nó thua đường khác vài phút.
   - Đoạn 和光市–池袋, tàu Fukutoshin chạy chung đường với Yurakucho nên cũng tính là đúng ý bạn. Tàu Tobu Tojo thì không. Vì vậy thẻ "Rẻ nhất" không trả thêm quá 50 yên chỉ để đổi Fukutoshin lấy Yurakucho, và không thẻ nào đắt hơn thẻ bên cạnh trên 50 yên mà không hơn được điều gì.
   - Không chọn đường phải quay đầu, vòng lại ga cũ, hay thêm một lần đổi chỉ để ngồi Yurakucho một hai ga.
   - Đi Tobu Tojo tới 池袋 rồi mới đổi sang Yurakucho không tính là đúng ý bạn: có đường ngồi thẳng Yurakucho từ đầu mà không vượt các mức trên thì lấy đường đó.
   - Thẻ kết quả luôn nói tốn thêm bao nhiêu. Khi cả ba loại đều không qua Yurakucho mà vẫn có đường qua đó đáng xem, app đưa thêm một thẻ ở mục "Cách khác".
6. **Đi bộ dài.** Đoạn đi bộ ngoài đường từ 600 m trở lên (đổi được trong Cài đặt) bị bỏ ra ngoài khi còn đường khác, kể cả đường đó nhanh hay rẻ hơn. Nếu nó sớm hơn 10 phút, hoặc rẻ hơn 100 yên trở lên, hoặc bằng giá mà sớm hơn 20 phút so với đường rẻ nhất, và cả chuyến đi bộ không quá 1,5 km, hay không hơn thẻ ít đi bộ nhất quá 1 km (đỡ được càng nhiều thì nới thêm, tới 500 m là hết), app nhắc ở mục "Cách khác" với nhãn "Phải đi bộ dài". Nếu chỉ còn đường đó, app chọn nó và nói rõ. Đoạn từ nhà ra ga và từ ga tới nơi cũng theo quy tắc này: có ga cách dưới 600 m thì không dùng ga xa hơn, trừ ga trong vé tháng hoặc trên tuyến đang ưu tiên, và trừ khi ga đó chỉ xa hơn ga gần nhất không quá 200 m. Né phải đỡ được thật, nên app cân phần được với phần mất cho từng thẻ (`gain`, `beats`, `widen`): cứ 10 phút sớm hơn, 100 yên rẻ hơn hay hai lần đổi tàu bớt được là một phần. Đường có đoạn đi bộ dài mà đỡ được từ một phần trở lên, không đổi tàu nhiều hơn, và cả chuyến đi bộ thêm không quá 200 m thì được chọn (đỡ thêm một phần thì nới 100 m, tới 400 m là hết). Đỡ được từ nửa phần thì đi bộ thêm được đúng theo phần ấy: nửa phần là 100 m. Thẻ đang có cũng bắt đi bộ dài mà thua đường kia mọi mặt thì đổi luôn. Thẻ vẫn ghi "Phải đi bộ dài". Khi cả ba thẻ vì thế mà đi bộ nhiều hơn hẳn, đường ít đi bộ bị thay nằm ở "Cách khác" với nhãn "Ít đi bộ hơn". Khi cả ba thẻ đều đổi tàu nhiều mà có đường đổi ít hơn từ hai lần trở lên, tới muộn hơn không quá 20 phút (hoặc một phần năm chuyến đi) và đắt hơn không quá 200 yên (hoặc ba phần mười), app nhắc với nhãn "Ít đổi tàu hơn". Ga cuối tuyến không nối với tuyến nào trong 800 m (中央前橋, 大川…) được nối với ga gần nhất tới 1,2 km, vì đó là cách duy nhất để đi tiếp. Đường nào đi tàu mà bớt chưa tới 150 m (hoặc chưa tới một phần năm) quãng đi bộ, lại lâu hơn đi bộ thẳng, thì bỏ (trừ khi nó sớm hơn mọi đường còn lại từ 10 phút); bỏ hết thì app bảo đi bộ. Đổi tàu trong cùng một ga không tính vào đây; từ sân ra tới cửa ga thì tính phần quá 100 m đầu.
7. **Chỉ đổi tàu trong cùng một ga** (`oneStation`, bật sẵn, tắt được trong Cài đặt). Hai sân thuộc hai ga khác tên, hoặc cùng tên mà phải ra tận ngoài đường mới sang được (蔵前, 両国, 本郷三丁目…), thì không nối với nhau (`net.other`). App chỉ cho ra khỏi ga khi không còn đường nào, hoặc mọi đường trong ga đều tới muộn hơn trên 20 phút; lúc đó có nhãn "Phải sang ga khác" và `onlyOut`. Đường phải ra khỏi ga một lần mà sớm hơn mọi thẻ từ 10 phút trở lên thì chỉ nhắc một dòng ở cuối (`skip`), bấm vào mới mở ra. Xuống ở ga khác tên ga khách chọn (京成船橋 khi hỏi 船橋), hay ở ga trùng tên mà nằm riêng (浅草 của つくばエクスプレス), thì thẻ ghi rõ còn phải đi bộ bao xa. Quẹt thẻ ra rồi vào lại trong cùng một ga (上野 銀座線 ⇄ 日比谷線, 渋谷…) vẫn được dùng, có ghi chú (`net.regate`).
8. **Vé tháng** là một dãy ga đi 0 yen. Đi quá đoạn đó thì chỉ trả phần ngoài.
9. **Quay đầu trong cùng một hãng** (đi quá rồi quay lại) không được tính thành hai vé rẻ. App bỏ các đường như vậy khi tìm đường rẻ, và nếu vẫn phải dùng thì báo số tiền cao hơn trong hai cách tính. Tàu nhanh chạy lướt qua ga giáp ranh giữa hai hãng (như 高砂 với tàu đi sân bay Narita) thì tiền vẫn chia ở đúng ga giáp ranh đó, theo bảng `GATES` trong `fares.js`.
10. **Đi quá rồi quay lại** cũng không được chọn làm "Nhanh nhất" khi phải trả thêm từ 50 yên mà chỉ sớm hơn không quá 4 phút. App nhắc đường đó bằng một câu chứ không đưa lên đầu. Đường nhanh nhất bắt đi bộ nhiều cũng vậy: có đường không đắt hơn, không đổi tàu nhiều hơn, cứ bớt 150 m đi bộ mới trễ thêm 1 phút (tối đa 3 phút) thì lấy đường đó.
11. **"Rẻ nhất" không keo từng yên.** Đường đắt hơn không quá 50 yên mà không tới muộn hơn được chọn thay, nếu số tiền bớt được không bõ: 1 yên cho mỗi phút tới muộn hơn, nửa yên cho mỗi phút cả chuyến lâu hơn, 10 yên cho mỗi lần đổi tàu bớt được, 1 yên cho mỗi 13 m đi bộ. Các đường bằng giá cũng so như vậy. Đường chưa biết đủ giá vé thì không đem ra so tiền, trừ khi hai đường cùng thiếu đúng một đoạn. Thẻ ghi rõ còn đường rẻ hơn bao nhiêu và vì sao không chọn.
12. **Giờ muộn nhất phải đi** tìm chuyến cuối cùng trong ngày còn tới được nơi, rồi trừ phần dự phòng bạn đặt.

## Đi bộ bao xa

Quãng đi bộ tính theo đường phố thật, không theo đường chim bay. Lúc dựng dữ liệu, `build_walk_graph.py` ghép mọi đoạn đường quanh các ga thành một mạng, `build_walk.mjs` dò đường ngắn nhất từ từng ga ra xung quanh rồi ghi tỉ số *đường thật / đường chim bay* của từng ô vuông vào `data/walk.bin.gz` (730 KB): ô 100 m ở gần ga, ô 250 m ở xa hơn. Trên điện thoại chỉ cần tra bảng. Mỗi cửa ga cũng có bảng riêng, trong vòng 800 m, để không chỉ nhầm cửa ở bên kia đường ray. So với đường phố thật trên 1.841 lượt ngẫu nhiên ở 370 ga có từ ba cửa trở lên, 97,7% số lượt cửa app chọn không bắt đi thêm quá 50 m so với cửa gần nhất của chính tuyến đó.

**Cửa của hãng nào thì chỉ cho khách hãng đó.** Số cửa ("cửa 9") gần như chỉ có ở Metro và 都営. Khách đi JR hay tàu tư nhân ra bằng cửa khác hẳn, có tên chứ không có số (公園口, 南改札…). `lib/exits.py` định ra cửa đánh số nào là của ga×tuyến nào; `osm_gates.py` lấy cửa của các hãng còn lại từ OpenStreetMap (2.067 cửa ở 1.103 ga) và đặt tên cho 349 cửa: tên OSM ghi sẵn, vài cửa lớn chép tay kèm bằng chứng, còn lại suy từ các nơi mang tên "<ga>駅<cửa>口" ngay cạnh đó. Đem cách suy này so với 25 cửa OSM đã ghi tên thì 24 cửa khớp. Cửa chưa chắc tên thì app chỉ tính quãng đường, không nêu tên. Khi hai cửa xa ngang nhau mà nằm hai bên một đường lớn, số mét không phân biệt được: cửa hàng nào tự chỉ cửa trên trang của họ thì chép vào `SHOWN` trong `network.js` kèm nguồn.

- Nhờ vậy app biết phải vòng qua cầu khi có sông, qua hầm hay cầu vượt khi có đường ray.
- Bản đồ hay thiếu lối đi trong nhà ga. Ga nào Wikipedia ghi có cửa ở cả hai phía đường ray thì được coi là ra được cả hai phía (`facts/station_sides.json`).
- Từ sân ga ra tới cửa cũng được tính, theo chỗ đỗ và số tầng của sân.
- Chỗ nào không có trong bảng thì ước tính từ đường chim bay.
- Giữa hai điểm bất kỳ, app dùng bảng của các ga quanh đó để chặn hai đầu: không ngắn hơn mức mà sông, đường ray bắt phải vòng, cũng không dài hơn đi ngang qua một ga gần đó.

## "Lên tàu này" và "đừng lên"

App đọc danh sách ga dừng của **từng chuyến** rời sân đó, không suy từ bản đồ tuyến. Một chuyến bị xếp vào "đừng lên" khi: dừng trước ga của bạn, chạy thẳng qua, rẽ nhánh khác, hoặc cần mua thêm vé tốc hành. Tàu đổi tên giữa đường (直通) được nối thành một chuyến, app ghi rõ "ngồi yên".

## Số sân ga

Hai nguồn đọc riêng: bảng のりば trên Wikipedia và quan hệ tuyến trên OpenStreetMap. Khớp nhau thì hiện số sân. Chỉ một nguồn thì hiện kèm "nhìn lại bảng ở ga". Trái nhau thì nói là trái nhau. Không có nguồn thì để trống. Không chỗ nào tự điền.

- **Ghi chú trong bảng のりば** được đọc cùng số sân: "始発" (chỉ tàu bắt đầu ở đây), "一部" (chỉ vài chuyến), tàu chỉ tới ga nào đó. Nhờ vậy 品川 chẳng hạn báo đúng sân 14 cho tàu Yokosuka bắt đầu ở ga này, sân 13 cho tàu đi qua.
- **Tàu chạy suốt hai tuyến** (直通) ở ga nối như 渋谷, 小竹向原, 北千住: một chuyến chỉ đỗ một sân, nên app lấy sân của tuyến mà chuyến đó thật sự đỗ, không lấy sân của tuyến kia.
- **Sân lúc xuống tàu** tính riêng với sân lúc lên. Tàu còn chạy tiếp thì là một. Tàu hết ở đây thì chỉ nói số sân khi có nguồn ghi, hoặc khi đây là ga cuối tuyến; còn lại để trống.
- **Hai sân chung một thềm** lấy từ câu mô tả nhà ga trên Wikipedia (`wiki_islands.py`), thiếu thì dùng OpenStreetMap. Đổi tàu kiểu này tính 1 phút và ghi "mép bên kia của cùng sân".

## Dữ liệu

- `pipeline/migrations/` là lược đồ CSDL (SQLite, viết theo cú pháp chung với PostgreSQL): hãng, tuyến, ga, ga × tuyến, loại tàu, lịch, chuyến, giờ dừng, nối chạy thẳng, sân ga theo từng nguồn, mạng giá vé, nguồn và giấy phép, chỗ còn thiếu.
- Giờ lưu bằng số phút của **ngày khai thác**: 25:15 là 0:15 sáng hôm sau. Trước 3:00 vẫn tính là ngày hôm trước. Mọi giờ theo Tokyo.
- Ngày 30/12 đến 3/1 chạy theo giờ ngày lễ, kèm lời nhắc xem thông báo của hãng. Tàu chạy thêm trong đêm giao thừa (JR, Keisei, Keio) không có trong dữ liệu; app nhắc điều này khi hỏi ngày 31/12.
- Bảng giá mọi cặp ga được tính sẵn lúc dựng, 323.532 cặp trong 113 KB.

## Vì sao chọn vậy

| Chọn | Bỏ | Vì |
|---|---|---|
| Tính trên máy | Máy chủ định tuyến (OpenTripPlanner, Valhalla) | miễn phí, chạy khi mất mạng, không lộ nơi đi; OTP không tính được giá vé Nhật và danh sách tàu nên lên |
| Gói nhị phân tự viết | GTFS, SQLite trên trình duyệt | cả vùng Kantō chỉ 1,8 MB, mở máy là dùng được |
| Không framework | React, Next.js | đưa thẳng lên GitHub Pages như các app khác trong kho này, không có bước build để hỏng |
| Nền bản đồ OpenFreeMap | Google Maps | không khoá, không phí; bản đồ chỉ là phần phụ, app vẫn chạy khi tắt |
| SQLite lúc dựng | PostgreSQL + PostGIS | không cần máy chủ cơ sở dữ liệu để dựng lại; lược đồ chuyển sang PostgreSQL được khi cần |

## An toàn

- **Lịch đi chơi soạn sẵn** không bao giờ nằm trong kho mã ở dạng đọc được. `tools/khoa-lich.mjs` mã hoá bằng AES-GCM 256, khoá sinh từ mã 16 số ngẫu nhiên qua PBKDF2-SHA256 một triệu vòng, rồi mới ghi vào `data/lich.json`. Lịch có bản mới (`rev` lớn hơn) thì app hỏi trước khi thay, và giữ chỗ đã đi, đã bỏ, đã đặt, quán đã chọn, chỗ người dùng tự thêm (`mergeDone`); chỗ nào từng đổi giữa "đi" và "để dự phòng" thì ghi các số bản đã đổi vào `flip`, để máy nhảy qua vài bản hay cập nhật từng bản đều ra đúng.
- Content-Security-Policy chỉ cho script của chính app và ba địa chỉ ngoài (xem [DATA_SOURCES.md](DATA_SOURCES.md)).
- Tên quán, tên ga luôn đi qua `textContent`, không bao giờ thành mã.
- Máy chủ API: giới hạn lượt gọi, giới hạn kích thước câu hỏi, kiểm mọi tham số, nhật ký không ghi nơi đi nơi đến.
