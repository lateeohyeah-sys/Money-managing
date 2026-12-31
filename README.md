# Ví Yên — Quản lý chi tiêu cá nhân (¥)

Ứng dụng quản lý tài chính cá nhân chạy trên iPhone như một app thật (Progressive Web App).
Tiếng Việt, tiền yên Nhật, **không cần đăng nhập, không quảng cáo, không gửi dữ liệu đi đâu**.

> **Ý tưởng chính:** đặt thu nhập và số tiền muốn tiết kiệm mỗi tháng. Mỗi lần bạn ghi một khoản chi,
> ứng dụng tự tính lại **hôm nay còn được tiêu bao nhiêu** và **từ mai mỗi ngày nên tiêu bao nhiêu**
> để cuối tháng vẫn để dành được đúng số tiền mong muốn.

---

## 1. Tính năng

| Nhóm | Có gì |
|---|---|
| Nhập nhanh | Bấm **＋** → gõ số → **Lưu** (danh mục và tài khoản dùng gần nhất được chọn sẵn). Bàn phím có **cộng, trừ, nhân, chia**: gõ `1200+350×2` sẽ ra ¥1,900; `3500÷3` khi chia tiền với bạn. Lưu xong có nút **Hoàn tác**. |
| Hạn mức mỗi ngày | Thẻ lớn ở Tổng quan: *Hôm nay còn được tiêu*, *Từ mai: ¥…/ngày*. Chạm vào thẻ để xem **cách tính từng bước**. |
| Thu – chi – chuyển tiền | 3 loại giao dịch. **Chuyển tiền** (rút ATM, nạp Suica, trả nợ thẻ tín dụng, chuyển sang tài khoản tiết kiệm) **không** tính vào thu hay chi → không bị tính trùng. |
| Nguồn tiền | Tiền mặt, ngân hàng, thẻ tín dụng, Suica/PASMO, tiết kiệm… hiển thị dạng thẻ kiểu Apple Wallet, có tổng tài sản ròng. |
| Thẻ tín dụng | **Sao kê theo kỳ**: tiền dùng trong tháng được trừ vào ngày trả tiền của tháng sau (mặc định ngày 27; gặp thứ Bảy, Chủ nhật, ngày lễ Nhật thì sang ngày làm việc kế tiếp). Mỗi kỳ có số tiền, ngày trừ, trạng thái (chưa chốt / đã chốt / đã trả), danh sách giao dịch và **số dư ngân hàng dự kiến sau khi trừ**. **Trả góp** (mỗi kỳ ghi vào đúng tháng bị trừ). **Tự ghi khoản trả thẻ** vào ngày trừ tiền. |
| Danh mục | Ăn uống, đi lại, tiền nhà, điện nước, mua sắm, học tập, giải trí, thuê bao, khác + danh mục thu nhập. Tạo / sửa / ẩn danh mục riêng, chọn emoji và màu. |
| Khoản cố định & định kỳ | Hàng tuần / tháng / năm (tiền nhà, lương, Netflix…). Tự ghi vào ngày đến hạn và **được trừ trước** khi tính hạn mức mỗi ngày. |
| Ngân sách | Ngân sách tháng (= thu nhập − tiết kiệm) và ngân sách theo danh mục. Cảnh báo khi đạt 80% (tuỳ chỉnh) và khi vượt. |
| Phân tích | Tổng thu, chi, tiết kiệm, **tỷ lệ tiết kiệm**; biểu đồ vòng cơ cấu chi tiêu; chi theo ngày; so sánh 6 tháng; so với cùng kỳ tháng trước; thiết yếu / không thiết yếu; **dự báo số tiền còn lại cuối tháng** theo tốc độ chi hiện tại. |
| Mục tiêu tiết kiệm | Đặt số tiền + hạn → biết mỗi tháng cần để dành bao nhiêu. Có thể gắn với một tài khoản tiết kiệm để tự theo dõi. |
| Tìm kiếm & lọc | Tìm theo ghi chú, danh mục, tài khoản, số tiền (gõ không dấu cũng được); lọc theo loại, tháng, danh mục, tài khoản. Sửa / xoá (có xác nhận và hoàn tác). |
| Dữ liệu | Sao lưu / khôi phục JSON (có kiểm tra file trước khi khôi phục), nhập thêm từ file (gộp, không xoá dữ liệu đang có), xuất CSV cho Numbers/Excel, xoá toàn bộ (xác nhận 2 bước). |
| Giao diện | Sáng / Tối / Tự động, hiệu ứng nhẹ, tối ưu một tay, hỗ trợ tai thỏ / Dynamic Island / thanh Home. Tháng có thể bắt đầu từ ngày nhận lương (vd. ngày 25). |

---

## 2. Quyền riêng tư và an toàn

- Toàn bộ dữ liệu lưu trong **IndexedDB trên chính iPhone của bạn**.
- **Không** máy chủ, **không** tài khoản, **không** analytics/tracking/quảng cáo, **không** API bên thứ ba, **không** kết nối ngân hàng.
- Không dùng CDN, font hay thư viện tải từ Internet. Chính sách bảo mật nội dung (CSP) trong `index.html`
  **chặn mọi kết nối ra ngoài** kể cả khi có lỗi.
- Không xin quyền danh bạ, tin nhắn, vị trí, camera hay thư viện ảnh.
- Nơi bạn đặt ứng dụng (GitHub Pages, Netlify…) chỉ phục vụ **mã nguồn** của app. Họ không thấy dữ liệu tài chính,
  nhưng như mọi trang web, máy chủ có thể ghi nhận địa chỉ IP khi tải ứng dụng.

### ⚠️ Khi nào có thể mất dữ liệu

- Xoá icon ứng dụng khỏi màn hình chính.
- Cài đặt iPhone → Safari → **Xoá lịch sử và dữ liệu trang web**.
- Mất máy, hỏng máy, khôi phục cài đặt gốc.
- iOS có thể tự xoá dữ liệu trang web **mở trong Safari** nếu lâu không dùng. App đã thêm vào màn hình chính ít bị ảnh hưởng hơn — **nhưng vẫn phải sao lưu**.
- Dữ liệu trong **Safari** và trong **app ở màn hình chính** là **hai kho riêng**. Hãy cài app trước rồi mới nhập dữ liệu.

👉 **Sao lưu mỗi tuần** (mục 6). Ứng dụng sẽ nhắc nếu quá 14 ngày chưa sao lưu.

---

## 3. Chạy thử trên máy tính

Ứng dụng là các file tĩnh (HTML, CSS, JavaScript). **Không mở được bằng cách nháy đúp vào `index.html`** — trình duyệt
cần một "máy chủ" nhỏ chạy trên máy bạn.

### Trên Mac
1. Mở ứng dụng **Terminal** (Spotlight → gõ "Terminal").
2. Gõ `cd ` (có dấu cách), kéo thư mục `vi-yen` thả vào cửa sổ Terminal, nhấn Enter.
3. Gõ lệnh sau rồi nhấn Enter (nếu Mac hỏi cài "Command Line Developer Tools" thì bấm Cài đặt rồi chạy lại):
   ```
   python3 -m http.server 8080
   ```
4. Mở Safari hoặc Chrome, vào **http://localhost:8080**
5. Xong thì quay lại Terminal, nhấn `Control + C` để tắt.

### Trên Windows
1. Cài Python miễn phí từ python.org (khi cài, tích chọn **Add Python to PATH**).
2. Mở thư mục `vi-yen`, bấm vào thanh địa chỉ, gõ `cmd`, Enter.
3. Gõ `py -m http.server 8080`, Enter → mở **http://localhost:8080**.

> Mẹo: trên máy tính, phím số, `+ - * /`, Enter và Esc đều dùng được trong bảng nhập.

**Lưu ý:** mở từ iPhone qua Wi-Fi bằng địa chỉ kiểu `http://192.168.x.x:8080` sẽ chạy được, nhưng **không** chạy ngoại tuyến
(iPhone chỉ cho phép chạy ngoại tuyến với địa chỉ **https://**). Để dùng thật trên iPhone, hãy làm mục 4.

---

## 4. Đưa lên mạng miễn phí (để cài trên iPhone)

> Bước này do **bạn** quyết định và tự thực hiện — ứng dụng không tự đăng lên Internet. Cả ba cách dưới đây đều miễn phí
> cho mục đích cá nhân và đều cho địa chỉ **https://**. Bạn chỉ đăng **mã nguồn** — không có dữ liệu tài chính nào trong đó.

### Cách A — GitHub Pages (ổn định, khuyên dùng)
1. Tạo tài khoản miễn phí tại github.com.
2. Bấm **New repository** → đặt tên `vi-yen` → chọn **Public** → **Create repository**.
3. Bấm **uploading an existing file** → kéo **toàn bộ nội dung bên trong** thư mục `vi-yen`
   (gồm `index.html`, `manifest.json`, `sw.js`, thư mục `css`, `js`, `icons`…) → **Commit changes**.
4. Vào **Settings → Pages** → *Source*: **Deploy from a branch** → Branch: **main**, thư mục **/(root)** → **Save**.
5. Đợi 1–2 phút, địa chỉ sẽ là `https://<tên-tài-khoản>.github.io/vi-yen/`.

### Cách B — Netlify Drop (nhanh nhất)
1. Vào app.netlify.com/drop.
2. Kéo thả cả thư mục `vi-yen` vào trang. Netlify cho bạn một địa chỉ `https://…netlify.app`.
3. Có thể cần tạo tài khoản miễn phí để giữ trang lâu dài.

### Cách C — Cloudflare Pages
Tạo tài khoản Cloudflare miễn phí → **Workers & Pages → Create → Pages → Upload assets** → kéo thả thư mục `vi-yen`.

> Ai có địa chỉ này cũng mở được ứng dụng, nhưng mỗi người chỉ thấy **dữ liệu trên máy của chính họ** (ban đầu trống).

---

## 5. Cài lên iPhone

1. Mở địa chỉ `https://…` ở mục 4 bằng **Safari**.
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên lên) ở thanh dưới.
3. Kéo xuống, chọn **Thêm vào MH chính** (Add to Home Screen) → **Thêm**.
4. Mở **Ví Yên** từ icon mới trên màn hình chính. Từ giờ app chạy cả khi không có mạng.
5. Lần đầu: vào **Cài đặt → Kế hoạch tháng** nhập thu nhập và số tiền muốn tiết kiệm; vào **Tài khoản** nhập số dư hiện tại.

Khuyến nghị iOS 16 trở lên (tối thiểu iOS 15.4).

### Cách dùng nhanh
- **Ghi chi tiêu:** bấm **＋** → gõ số (có thể gõ phép tính) → chọn danh mục nếu khác → **Lưu**.
- **Thẻ tín dụng:** mỗi lần quẹt thẻ ghi **Chi tiêu** từ tài khoản *Thẻ tín dụng*. Tiền ngân hàng trừ để trả thẻ là
  **Chuyển** *Ngân hàng → Thẻ tín dụng* — khoản mua chỉ được tính một lần. Trong **Tài khoản → thẻ → Thanh toán thẻ**, đặt
  *Ngày trừ tiền* (vd. 27) và *Trừ từ tài khoản*; bật **Tự ghi khoản trả thẻ** thì đến ngày trừ tiền ứng dụng tự ghi
  khoản chuyển đó. Chạm vào thẻ ở Tổng quan để xem **sao kê** từng kỳ.
- **Mua trả góp bằng thẻ:** khi thêm khoản chi bằng thẻ tín dụng, bấm **Trả 1 lần** → chọn số kỳ. Mỗi kỳ được ghi vào
  ngày trừ tiền của tháng đó và tính là chi cố định của tháng đó.
- **Suica/PASMO:** nạp tiền = **Chuyển** *Tiền mặt/Ngân hàng → Suica*; đi tàu = **Chi tiêu** từ *Suica*.
- **Tiền nhà, điện thoại, lương…:** khi thêm giao dịch, bấm **Không lặp** → chọn **Hàng tháng**. Hoặc **Cài đặt → Khoản cố định & định kỳ**.
- **Danh mục cố định** (tiền nhà, điện nước, thuê bao): không bị nhân lên khi dự báo, và được trừ thẳng vào ngân sách tháng
  thay vì làm "vượt hạn mức hôm nay".

### Hạn mức mỗi ngày được tính thế nào?
```
Ngân sách tháng          = Thu nhập − Mục tiêu tiết kiệm
Còn cho chi tiêu hằng ngày = Ngân sách − chi cố định (đã trả + sắp tới) − chi tiêu hằng ngày trước hôm nay
Hạn mức hôm nay          = Còn cho chi tiêu hằng ngày ÷ số ngày còn lại (gồm hôm nay)
Hôm nay còn được tiêu    = Hạn mức hôm nay − đã tiêu hôm nay
Từ mai mỗi ngày          = (Còn cho chi tiêu hằng ngày − đã tiêu hôm nay) ÷ số ngày còn lại sau hôm nay
```
Nếu chưa đặt thu nhập dự kiến, ứng dụng dùng thu nhập thực tế đã ghi trong tháng (cộng các khoản thu định kỳ sắp tới).
Kỳ trả góp cũng là chi cố định. Khoản trả thẻ là chuyển tiền nên không bị tính vào chi lần thứ hai.
Dự báo cuối tháng = thu nhập − (đã chi + tốc độ chi tiêu hằng ngày × số ngày còn lại + chi cố định sắp tới).

---

## 6. Sao lưu và khôi phục

**Sao lưu:** Cài đặt → **Sao lưu dữ liệu (JSON)** → trong bảng chia sẻ chọn **Lưu vào Tệp** → chọn **iCloud Drive** → Lưu.
(Nếu không thấy bảng chia sẻ, iPhone sẽ hỏi tải xuống — file nằm trong app **Tệp → Tải về**.)

**Khôi phục (vd. khi đổi máy):** cài app trên máy mới → Cài đặt → **Khôi phục từ bản sao lưu** → chọn file `.json`.

**Nhập thêm từ file:** Cài đặt → **Nhập thêm từ file** → chọn file `.json`. Khác với khôi phục, cách này **không xoá** dữ liệu đang có: mục mới được thêm vào, mục trùng mã được thay bằng bản trong file, cài đặt giữ nguyên. File có thể chỉ chứa vài danh sách (ví dụ chỉ `transactions` và `recurring`). Khoản định kỳ mới có ngày bắt đầu đã qua sẽ được ghi bù ngay. File có thể kèm phần `remove` (danh sách mã giao dịch /
khoản định kỳ cần xoá) — các mục này được liệt kê rõ trong hộp xác nhận trước khi nhập.
Ứng dụng kiểm tra file (đúng định dạng, số tiền, ngày, liên kết tài khoản/danh mục…) và cho xem trước số giao dịch
**trước khi** thay thế dữ liệu hiện tại. File sai hoặc bị sửa sẽ bị từ chối, dữ liệu cũ giữ nguyên.

**Xuất CSV:** Cài đặt → **Xuất CSV** để mở bằng Numbers, Excel hoặc Google Sheets.

> 🔐 File sao lưu và CSV **không được mã hoá**. Đừng gửi cho người khác; hãy cất trong iCloud Drive của bạn
> (được bảo vệ bởi mật khẩu Apple ID và Face ID).

---

## 7. Cập nhật phiên bản mới

1. Sửa/ghi đè các file trên nơi lưu trữ (GitHub, Netlify…).
2. Tăng số phiên bản ở **cả hai** nơi: `CACHE` trong `sw.js` và `APP_VERSION` trong `js/version.js`
   (vd. `1.0.0` → `1.0.1`). Nếu sau này thêm file `.js` mới, thêm tên file đó vào danh sách `ASSETS` trong `sw.js`.
3. Mở app trên iPhone (khi có mạng) → hiện **"Đã có phiên bản mới" → Cập nhật**. Dữ liệu được giữ nguyên.

---

## 8. Giới hạn và rủi ro còn tồn tại

- **Chưa thử trên iPhone thật.** Đã kiểm thử tự động trên Chromium giả lập iPhone SE / 13 / Pro Max (375–430 pt),
  sáng/tối, ngoại tuyến. Safari (WebKit) có thể khác ở vài chi tiết: lịch chọn ngày, bảng chia sẻ file, cách nâng bảng
  nhập khi bàn phím hiện ra, hiệu ứng làm mờ.
- **Không đồng bộ** giữa các thiết bị, không có bản sao trên mây — chỉ có sao lưu thủ công.
- **Không có khoá ứng dụng riêng** (mật mã/Face ID trong app). Ai mở được iPhone của bạn là mở được app.
- Dữ liệu trên máy được bảo vệ bởi mã hoá của iOS, nhưng **file sao lưu không mã hoá**.
- Khoản định kỳ chỉ được ghi **khi bạn mở app** (web app không chạy nền); không có thông báo đẩy.
- Chỉ một loại tiền (JPY). Ngày tính theo giờ của iPhone.
- Dự báo dùng tốc độ chi tiêu trung bình, chỉ mang tính tham khảo, không phải tư vấn tài chính.
- iOS không dùng `manifest.json` cho màn hình khởi động, nên khi mở app có thể chớp nền trắng/đen trong giây lát.
- CSP cho phép `style` nội tuyến (cần cho màu danh mục/thẻ động) — rủi ro thấp vì script nội tuyến và mọi kết nối ngoài đều bị chặn.

---

## 9. Dành cho người biết kỹ thuật

```
vi-yen/
├── index.html            Khung trang + CSP + thanh điều hướng
├── manifest.json         Web App Manifest
├── sw.js                 Service worker (cache-first, chỉ cùng nguồn)
├── css/app.css           Toàn bộ giao diện (sáng/tối, safe area)
├── icons/                Icon (SVG gốc + PNG 180/192/512/maskable)
├── js/
│   ├── app.js            Khởi động, điều hướng, xử lý qua ngày, cập nhật SW
│   ├── finance.js        Phép tính tài chính thuần (kỳ, số dư, hạn mức, dự báo, ngân sách, định kỳ)
│   ├── expr.js           Bộ tính biểu thức + − × ÷ an toàn (không dùng eval)
│   ├── db.js / store.js  IndexedDB + trạng thái
│   ├── backup.js         Sao lưu/khôi phục JSON (kiểm tra chặt), CSV (chống CSV injection)
│   ├── txsheet.js        Bảng thêm/sửa giao dịch & khoản định kỳ (có trả góp)
│   ├── statement.js      Sao kê thẻ tín dụng theo kỳ
│   ├── manage.js         Kế hoạch, tài khoản, danh mục, định kỳ, mục tiêu, quyền riêng tư
│   ├── keypad.js, ui.js, charts.js, icons.js, util.js
│   └── views/            Tổng quan, Giao dịch, Thống kê, Cài đặt
├── tests/                Kiểm thử đơn vị (node:test) + đầu-cuối (Playwright)
└── tools/make-icons.mjs  Tạo PNG từ icons/icon.svg
```

- Không có bước build, không phụ thuộc thư viện khi chạy (HTML/CSS/JS thuần, ES modules).
- Kiểm thử đơn vị: `npm test` (Node 18+; chạy cả test của Sổ Tập và Cổ Hoặc Tử).
- Kiểm thử đầu-cuối: chạy `python3 -m http.server 8765` trong thư mục dự án, rồi `node tests/e2e.cjs`
  (cần Playwright + Chromium; tuỳ chọn `W=375 H=667` để thử màn hình iPhone SE).

---

## 10. App con: Sổ Tập (`tap-luyen/`)

Thư mục `tap-luyen/` là **Sổ Tập**, app lịch tập và dẫn tập từng set (planche 12 tuần, breaking, hand hop, HSPU, luyện nghe;
45 động tác có hình đánh dấu góc), cùng địa chỉ web: `…/Money-managing/tap-luyen/`.
Xem [tap-luyen/README.md](tap-luyen/README.md).

- Hai app dùng chung địa chỉ nhưng tách biệt hoàn toàn: cơ sở dữ liệu riêng (`vi-yen` / `so-tap`),
  bộ nhớ đệm riêng (tiền tố `vi-yen-` / `so-tap-`), service worker riêng, bản sao lưu riêng.
- Từ 1.0.2, service worker của Ví Yên không trả lời thay cho thư mục `tap-luyen/` (danh sách `SUB_APPS` trong `sw.js`).
  Máy còn Ví Yên bản cũ vẫn mở được Sổ Tập: trang Sổ Tập tự cài service worker riêng rồi tải lại.

---

## 11. App con: Cổ Hoặc Tử (`co-hoac-tu/`)

Thư mục `co-hoac-tu/` là **Cổ Hoặc Tử**, sổ tay nhân vật truyện tranh 古惑仔 (Teddy Boy): bấm vào tên
một nhân vật để xem áp phích và tiểu sử chi tiết. Cùng địa chỉ web: `…/Money-managing/co-hoac-tu/`.
Xem [co-hoac-tu/README.md](co-hoac-tu/README.md).

- Tách biệt với Ví Yên và Sổ Tập: cơ sở dữ liệu riêng (`co-hoac-tu`, chỉ chứa ảnh bạn tự thêm),
  bộ nhớ đệm riêng (tiền tố `co-hoac-tu-`), service worker riêng.
- Từ Ví Yên 1.2.1, service worker của Ví Yên không trả lời thay cho thư mục `co-hoac-tu/` (`SUB_APPS` trong `sw.js`).
  Máy còn Ví Yên bản cũ vẫn mở được Cổ Hoặc Tử: trang tự cài service worker riêng rồi tải lại.

---

## 12. App con: Karuta công sở (`karuta/`)

Thư mục `karuta/` là **Karuta công sở** (仕事かるた), app học 150 thẻ tiếng Nhật công sở N1–N2 và 100 câu thoại Cổ Hoặc Tử bằng hình, giọng đọc,
lịch ôn theo trí nhớ và ván karuta. Cùng địa chỉ web: `…/Money-managing/karuta/`. Xem [karuta/README.md](karuta/README.md).

- Tách biệt với ba app kia: cơ sở dữ liệu riêng (`karuta`), bộ nhớ đệm riêng (tiền tố `karuta-`), service worker riêng, bản sao lưu riêng.
- Từ Ví Yên 1.2.2, service worker của Ví Yên không trả lời thay cho thư mục `karuta/` (`SUB_APPS` trong `sw.js`).
  Máy còn Ví Yên bản cũ vẫn mở được Karuta: trang tự cài service worker riêng rồi tải lại.

---

## 13. App con: Đúng Tàu (`dung-tau/`)

Thư mục `dung-tau/` là **Đúng Tàu**, app tìm đường tàu vùng Kantō: đi tuyến nào, sân mấy, tàu nào lên được, tàu nào đừng lên,
muộn nhất mấy giờ phải đi, tốn bao nhiêu sau khi trừ vé tháng 地下鉄成増 ⇄ 飯田橋. Dùng được khi mất mạng.
Cùng địa chỉ web: `…/Money-managing/dung-tau/`. Xem [dung-tau/README.md](dung-tau/README.md).

- Tách biệt với bốn app kia: dữ liệu riêng (localStorage `dung-tau.v1`), bộ nhớ đệm riêng (tiền tố `dung-tau-`), service worker riêng.
- Từ Ví Yên 1.2.3, service worker của Ví Yên không trả lời thay cho thư mục `dung-tau/` (`SUB_APPS` trong `sw.js`).
  Máy còn Ví Yên bản cũ vẫn mở được Đúng Tàu: trang tự cài service worker riêng rồi tải lại.
- Dữ liệu giờ tàu và địa điểm có giấy phép riêng, phải giữ dòng ghi công trong [dung-tau/docs/DATA_SOURCES.md](dung-tau/docs/DATA_SOURCES.md).
