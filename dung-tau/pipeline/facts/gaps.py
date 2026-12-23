"""Những chỗ còn thiếu, viết ra bằng tay sau khi đối chiếu, để không ai tưởng là đã đủ.

coverage.py so toàn bộ ga trên OpenStreetMap (7 tỉnh Kantō) với dữ liệu của app. Ga nào không khớp thì
phải nằm trong một trong hai bảng dưới đây; có ga lạ là bước kiểm tra báo lỗi ngay."""

# Ga đang chở khách mà không nguồn mở nào có giờ tàu: (tuyến, hãng, tỉnh, các ga, ai có dữ liệu, vì sao chưa có)
NO_TIMETABLE = [
    ('上越新幹線・北陸新幹線', 'JR東日本', '群馬・埼玉', ['上毛高原', '安中榛名', '本庄早稲田'], 'JR East', 'JR không phát hành giờ Shinkansen dạng dữ liệu mở'),
    ('上越線 (水上以北)', 'JR東日本', '群馬', ['湯檜曽', '土合'], 'JR East', 'Mini Tokyo 3D dừng ở 水上; JR East không phát hành dữ liệu mở cho đoạn này'),
    ('東北本線 (黒磯以北)', 'JR東日本', '栃木', ['高久', '黒田原', '豊原'], 'JR East', 'Mini Tokyo 3D dừng ở 黒磯'),
    ('常磐線 (高萩以北)', 'JR東日本', '茨城', ['南中郷', '磯原', '大津港'], 'JR East', 'Mini Tokyo 3D dừng ở 高萩'),
    ('水郡線 (常陸大子以北)', 'JR東日本', '茨城', ['下野宮'], 'JR East', 'Mini Tokyo 3D dừng ở 常陸大子'),
    ('会津鬼怒川線', '野岩鉄道', '栃木', ['龍王峡', '川治温泉', '川治湯元', '湯西川温泉', '中三依温泉', '上三依塩原温泉口', '男鹿高原'], '野岩鉄道', 'hãng chỉ công bố bảng giờ cho người đọc, không có dữ liệu mở'),
    ('ディズニーリゾートライン', '舞浜リゾートライン', '千葉', ['リゾートゲートウェイ・ステーション', '東京ディズニーランド・ステーション', 'ベイサイド・ステーション', '東京ディズニーシー・ステーション'], '舞浜リゾートライン', 'chạy theo khoảng cách chuyến, không có dữ liệu mở'),
    ('箱根登山ケーブルカー', '小田急箱根', '神奈川', ['公園下', '公園上', '中強羅', '上強羅', '早雲山'], '小田急箱根', 'cáp treo, không có dữ liệu mở'),
    ('大山ケーブル', '大山観光電鉄', '神奈川', ['大山ケーブル', '大山寺', '阿夫利神社'], '大山観光電鉄', 'cáp treo, không có dữ liệu mở'),
    ('高尾登山電鉄', '高尾登山電鉄', '東京', ['清滝', '高尾山'], '高尾登山電鉄', 'cáp treo, không có dữ liệu mở'),
    ('御岳登山鉄道', '御岳登山鉄道', '東京', ['滝本', '御岳山'], '御岳登山鉄道', 'cáp treo, không có dữ liệu mở'),
    ('筑波山ケーブルカー', '筑波観光鉄道', '茨城', ['宮脇', '筑波山頂'], '筑波観光鉄道', 'cáp treo, không có dữ liệu mở'),
]

# Có trên OpenStreetMap nhưng không phải ga chở khách đi lại hằng ngày: {lý do: [tên]}
NOT_TRANSIT = {
    'ga hàng, bãi hàng': ['千鳥町', '川崎貨物', '本牧埠頭', '横浜本牧', '浮島町', '東京貨物ターミナル', '奥野谷浜', '神栖'],
    'trạm tránh tàu, khách không lên xuống': ['仙人台信号場', '出山信号場', '上大平台信号場'],
    'đường ray tập lái của JR': ['大田', '志茂田'],
    'tàu trong công viên, bảo tàng, khu tham quan': ['エントランス広場', '冒険の丘', 'ダム上 山頂', 'ダム下 山麓', 'はくぶつかんきた', 'はくぶつかんちゅうおう', 'ハートフルランド', 'リバティーランド', '東ゲート',
        'アメリカンウォーターフロント・ステーション', 'ポートディスカバリー・ステーション', 'ウエスタンリバー鉄道', 'とうげのゆ', 'ぶんかむら', 'まるやま', '吾妻峡八ッ場', '雁ヶ沢'],
    'thang leo của công viên, đền chùa': ['公園入口駅', '山頂駅', '寺務所', '本堂', '駐車場'],
    'tên khác của ga đã có': ['Gōra', '新線新宿'],
}

# Khoảng trống không gắn với một ga: (phạm vi, trường, mô tả, cần nguồn nào, vướng gì, mức độ)
OTHER = [
    ('Kantō', 'trips', 'Toàn bộ tàu Shinkansen (Tokyo, Ueno, Omiya, Shinagawa, Shin-Yokohama, Odawara, Oyama, Utsunomiya, Takasaki…): app không gợi ý và không so sánh với Shinkansen', 'JR East, JR Central', 'không có dữ liệu mở; phải mua API thương mại (ví dụ 駅すぱあと)', 'missing'),
    ('Kantō', 'realtime', 'Tàu trễ, ngưng chạy, đổi sân phút chót', 'ODPT (cần khoá) và từng hãng', 'không bắt buộc theo yêu cầu; cần máy chủ giữ khoá', 'missing'),
    ('Kantō', 'special_calendar', 'Tàu chạy thêm ngày hội, đêm giao thừa, mùa lễ; lịch riêng của từng hãng', 'từng hãng', 'chỉ có thông báo cho người đọc', 'missing'),
    ('JR East, 小田急, 京急, 東武…', 'train_division', 'Toa bị cắt lại dọc đường (籠原, 国府津, 小田原, 逗子, 成田, 我孫子…): không biết toa nào đi tiếp', 'từng hãng', 'không nguồn mở nào ghi số toa', 'missing'),
    ('JR ⇄ 地下鉄 ⇄ JR', 'fare', 'Vé liền tuyến JR–Metro–JR và cự ly JR đi vòng qua hãng khác', 'JR East, 東京メトロ', 'app cộng giá từng hãng nên có thể cao hơn vé liền tuyến thật; chưa có bộ giá để kiểm chứng', 'partial'),
    ('JR東日本 ⇄ JR東海 (熱海, 国府津, 東京…)', 'fare', 'Đi liền từ vùng JR East sang JR Central: app cộng giá hai công ty, giá thật tính liền một mạch theo km', 'JR East, JR Central', 'chưa có bộ giá liên công ty để kiểm chứng; app ghi là giá gần đúng', 'partial'),
    ('熱海, 国府津', 'ic_card', 'Quẹt Suica/PASMO vào ở vùng Suica rồi ra ở vùng TOICA (Numazu, Gotemba…): chỉ một số cặp ga được phép. App cảnh báo và tính theo vé giấy, không liệt kê từng cặp được phép', 'JR East, JR Central', 'danh sách cặp ga được phép chỉ có dạng cho người đọc', 'partial'),
    ('わたらせ渓谷鐵道, 真岡鐵道', 'fare', 'Không có bảng giá theo km dùng được: app để trống giá, không đoán', 'わたらせ渓谷鐵道, 真岡鐵道', 'chưa tìm được bảng giá theo km trong nguồn cho dùng lại', 'missing'),
    ('Kantō', 'transfer_time', 'Phút đổi tàu: ga lớn dùng số người ta đã đi và ghi lại, nơi khác ước tính theo khoảng cách và số tầng giữa hai sân; không phải số đo của hãng', 'từng hãng', 'không nguồn mở nào có số phút đổi tàu cho cả vùng', 'partial'),
    ('Kantō', 'station_exit', 'Lối ra có đánh số chỉ có ở những ga mà Mini Tokyo 3D ghi lại', 'từng hãng', 'dữ liệu mở về lối ra chưa phủ hết các ga', 'partial'),
]
