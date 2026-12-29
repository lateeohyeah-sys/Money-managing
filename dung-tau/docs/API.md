# API

**App trên điện thoại không cần API này.** Máy chủ là phần tuỳ chọn, dùng khi bạn muốn hỏi đường từ chương trình khác: bot, trang web, phím tắt trên iPhone. Nó chạy đúng bộ máy và dữ liệu của app nên trả lời giống hệt.

Mô tả đầy đủ cho máy đọc: [`server/openapi.json`](../server/openapi.json) (OpenAPI 3.1), cũng có ở `/api/v1/openapi.json` khi máy chủ chạy.

## Chạy

```bash
cd dung-tau
cp .env.example .env            # sửa nếu cần
node --env-file=.env server/server.mjs
curl 'http://127.0.0.1:8787/api/v1/health'
```

Cần Node 20.6 trở lên, không cần cài gói nào. Đưa lên mạng: xem [DEPLOY.md](DEPLOY.md).

## Các địa chỉ (đều bắt đầu bằng `/api/v1`)

| Gọi | Trả về | Tham số |
|---|---|---|
| `GET /health` | máy chủ đã sẵn sàng chưa | |
| `GET /info` | số ga, tuyến, chuyến; phiên bản dữ liệu | |
| `GET /lines` | mọi tuyến trong dữ liệu, ngày của bảng giờ, có cũ không | |
| `GET /search` | ga, quán, nơi nổi tiếng, địa chỉ | **`q`**, `lat`+`lon` (ưu tiên nơi gần), `limit` (10), `quick` |
| `GET /stations/near` | ga quanh một điểm | **`lat`**, **`lon`**, `limit` (6) |
| `GET /stations/{id}` | một ga, các tuyến, lối ra | |
| `GET /stations/{id}/departures` | tàu rời ga, theo tuyến và hướng | `date`, `time`, `span` (60 phút) |
| `GET /plan`, `POST /plan` | ba lựa chọn đường đi kèm tàu nào lên được | xem dưới |

Tham số in đậm là bắt buộc. Tham số lạ bị từ chối, không bị lờ đi.

### Tham số của `/plan`

| Tên | Mặc định | Ý nghĩa |
|---|---|---|
| **`from`**, **`to`** | | mã ga lấy từ `/search`, hoặc `vĩ độ,kinh độ` |
| `when` | `now` | `now`, `depart`, `arrive`, `first`, `last` |
| `date`, `time` | hôm nay, bây giờ | `YYYY-MM-DD`, `HH:MM`, giờ Tokyo. `24:15` là 0:15 đêm đó. `depart` và `arrive` phải có `time` |
| `preferYurakucho` | `false` | ưu tiên tuyến Yurakucho khi hợp lý |
| `yurakuchoMaxExtraMin`, `yurakuchoMaxExtraYen` | 15, 200 | chịu lâu hơn và đắt hơn tới mức nào |
| `pass` | | vé tháng: hai mã ga cùng một tuyến nối bằng `~`; nhiều đoạn thì ngăn bằng dấu phẩy |
| `paidTrains` | `false` | cho phép tàu phải mua thêm vé |
| `fare` | `ic` | `ic` hoặc `ticket` |
| `walkSpeedKmh`, `transferBufferMin`, `maxWalkM`, `maxTransferWalkM` | 4,5 · 1 · 1000 · 800 | đi bộ và đổi tàu |
| `longWalkM` | 600 | đi bộ ngoài đường từ mức này trở lên thì tránh, trừ khi không còn đường nào khác; đường như vậy có mục `long`. 0 = không tránh |
| `sameStationOnly` | `false` | chỉ đổi tàu trong cùng một ga; hết cách mới cho ra khỏi ga sang ga khác, khi đó mục `long` có `out: true` và `onlyOut` là `true` |
| `safetyMarginMin` | 5 | trừ bao nhiêu phút khỏi giờ muộn nhất |
| `yenPerMinute` | 25 | giá trị một phút khi tính "cân bằng" |
| `boards` | `true` | kèm danh sách LÊN / ĐỪNG LÊN |

## Ví dụ

Từ 地下鉄成増 đi 六本木 lúc 9:00, có vé tháng 地下鉄成増–飯田橋:

```bash
curl -G 'http://127.0.0.1:8787/api/v1/plan' \
  --data-urlencode 'from=TokyoMetro.Yurakucho.ChikatetsuNarimasu' \
  --data-urlencode 'to=TokyoMetro.Hibiya.Roppongi' \
  -d when=depart -d date=2027-01-08 -d time=09:00 \
  --data-urlencode 'pass=TokyoMetro.Yurakucho.ChikatetsuNarimasu~TokyoMetro.Yurakucho.Iidabashi'
```

Phần chính của câu trả lời:

```jsonc
{
  "ok": true, "date": "2027-01-08", "when": "depart", "dataRevision": "2026-03-14",
  "pick": { "cheapest": { "route": 0 }, "fastest": { "route": 1 }, "balanced": { "route": 1 } },   // chỉ số trong routes
  "lastAny": { … },                      // đi đường nào cũng phải rời nơi này trước giờ đó
  "skip": { "route": 4, "gain": 16 },    // chỉ khi sameStationOnly: đường phải ra khỏi ga một lần mà sớm hơn từ 10 phút; chỉ để nhắc, không nằm trong pick
  "routes": [{
    "yen": 178,                          // đã trừ vé tháng và giảm giá đổi hãng
    "full": 178,                         // giá của người không có vé tháng, cùng đường này
    "fare": { "missing": [], … },        // hãng chưa có bảng giá; khác rỗng thì yen chưa phải tổng
    "departAt": "2027-01-08T09:06:00+09:00", "arriveAt": "2027-01-08T10:00:00+09:00",
    "transfers": 2, "walkM": 722,
    "segs": [
      { "kind": "ride",
        "line": { "ja": "有楽町線", … }, "type": { "ja": "普通", … }, "dest": { "ja": "新木場", … },
        "from": { "ja": "地下鉄成増", … }, "to": { "ja": "小竹向原", … },
        "platform": { "nums": ["1"], "status": 1 },   // 2 hai nguồn khớp, 1 một nguồn, 0 trái nhau, -1 không biết
        "board": { "valid": [ … ], "invalid": [ … ] } },
      { "kind": "change", "how": "move", "need": 2, "wait": 4, … }   // same cùng sân, cross mép bên kia, near cùng cụm, move sân khác, out ra khỏi ga
    ],
    "last": { "leaveAt": "…", "adviseAt": "…", "margin": 1, "legs": [ … ] }   // giờ muộn nhất còn kịp của đúng đường này
  }]
}
```

`ok: false` nghĩa là không có đường, `reason` nói vì sao (hết tàu, không có ga gần, hai điểm trùng nhau…). Đó không phải lỗi, mã HTTP vẫn là 200.

Các số phút (`depart`, `dep`, `t`…) đếm từ 0:00 của **ngày khai thác**: 1455 là 0:15 sau nửa đêm. Muốn khỏi tự đổi thì dùng các trường có đuôi `At`.

## Lỗi

`{"error": {"code": "…", "message": "…"}}` kèm mã HTTP:

| Mã | Khi nào |
|--:|---|
| 400 | thiếu tham số, sai kiểu, tham số lạ, điểm ngoài vùng Kantō |
| 404 | không có địa chỉ hoặc mã ga đó |
| 405, 413, 415 | sai phương thức, thân quá lớn, không phải JSON |
| 429 | quá số lượt mỗi phút (`Retry-After` ghi số giây phải chờ) |
| 500 | lỗi trong máy chủ, chi tiết chỉ ghi ở nhật ký máy chủ |

## Riêng tư

Nhật ký tắt sẵn. Khi bật chỉ ghi tên lệnh, mã trả về và thời gian, không ghi nơi đi nơi đến. Tìm địa chỉ qua 国土地理院 cũng tắt sẵn; bật bằng `GSI_ADDRESS_SEARCH=1` thì chữ người dùng gõ được gửi sang đó.
