"""Nơi không quẹt được thẻ IC (Suica, PASMO…).

Nguồn: mục "ICカード乗車カード対応区間" và phần viết về Suica/PASMO trong bài của từng tuyến trên ja.wikipedia
(bản đã lưu tháng 10–12/2026). Đáng để ý: 久留里線 dự kiến nhận Suica từ 2027-03-13 (木更津–久留里); 上毛線 nhận từ 2026-01-15."""
# Cả mạng giá vé không nhận thẻ
NETS = ['Shibayama', 'Ryutetsu', 'Kominato', 'Isumi', 'Choshi', 'KashimaRinkai', 'Hitachinaka', 'Moka', 'WataraseKeikoku', 'Joshin', 'Yamaman', 'IzuHakoneSunzu']
# Tuyến JR chỉ có những ga này là quẹt được, các ga khác của tuyến phải dùng vé giấy
ONLY = {
    'JR-East.Kururi': ['木更津'],
    'JR-East.Karasuyama': ['宝積寺'],
    'JR-East.Suigun': ['水戸', '上菅谷', '常陸大宮', '常陸大子'],
    'JR-East.SuigunBranch': ['上菅谷', '常陸太田'],
    'JR-East.Agatsuma': ['渋川', '中之条', '長野原草津口', '万座・鹿沢口'],
}
