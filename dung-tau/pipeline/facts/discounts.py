"""Giảm giá khi đổi hãng (乗継割引) còn hiệu lực cho vé IC và vé giấy, người lớn.

Mỗi mục: (hãng A, [khoảng ga trên một tuyến], hãng B, [khoảng ga], yên, nguồn).
Khoảng ga: (tuyến, ga đầu, ga cuối) — lấy mọi ga nằm giữa theo thứ tự tuyến; hoặc (tuyến, ga).
"""
W = 'https://ja.wikipedia.org/wiki/'
FC = 'https://github.com/smartfoloo/farechart (data/transfer-discounts.json, MPL-2.0)'

# Tokyo Metro ⇄ Toei: 70 yên cho cả hành trình, áp một lần
FLAT = [('TokyoMetro', 'Toei', 70, W + '都営地下鉄')]

_M = 'TokyoMetro.'
SHIBUYA_M = [(_M+'Ginza', '表参道', '青山一丁目'), (_M+'Chiyoda', '代々木公園', '乃木坂'), (_M+'Fukutoshin', '明治神宮前', '北参道')]
SHINJUKU_M = [(_M+'Marunouchi', '新宿御苑前', '新宿三丁目'), (_M+'Marunouchi', '西新宿', '新中野'), (_M+'MarunouchiBranch', '中野新橋'), (_M+'Fukutoshin', '東新宿'), (_M+'Fukutoshin', '北参道')]
IKEBUKURO_M = [(_M+'Marunouchi', '新大塚', '茗荷谷'), (_M+'Yurakucho', '千川', '要町'), (_M+'Yurakucho', '東池袋', '護国寺'), (_M+'Fukutoshin', '雑司が谷', '西早稲田')]

PAIRS = [
 # Tokyo Metro
 ('TokyoMetro', SHIBUYA_M, 'Tokyu', [('Tokyu.DenEnToshi', '池尻大橋', '三軒茶屋'), ('Tokyu.Toyoko', '代官山', '中目黒')], 20, FC),
 ('TokyoMetro', [(_M+'Hibiya', '恵比寿', '広尾')], 'Tokyu', [('Tokyu.Toyoko', '渋谷', '代官山'), ('Tokyu.Toyoko', '祐天寺', '学芸大学')], 20, FC),
 ('TokyoMetro', [(_M+'Namboku', '白金台', '白金高輪')], 'Tokyu', [('Tokyu.Meguro', '不動前', '西小山')], 20, FC),
 ('TokyoMetro', [(_M+'Ginza', '田原町', '稲荷町')], 'Tobu', [('Tobu.TobuSkytree', 'とうきょうスカイツリー', '東向島'), ('Tobu.Kameido', '小村井')], 20, FC),
 ('TokyoMetro', [(_M+'Hibiya', '南千住', '三ノ輪'), (_M+'Chiyoda', '北綾瀬', '綾瀬'), (_M+'Chiyoda', '町屋', '西日暮里')], 'Tobu', [('Tobu.TobuSkytree', '東向島', '牛田'), ('Tobu.TobuSkytree', '小菅', '梅島')], 20, FC),
 ('TokyoMetro', [(_M+'Hanzomon', '錦糸町', '住吉')], 'Tobu', [('Tobu.TobuSkytree', '曳舟', '鐘ヶ淵'), ('Tobu.Kameido', '小村井', '亀戸水神')], 20, FC),
 ('TokyoMetro', IKEBUKURO_M, 'Tobu', [('Tobu.Tojo', '北池袋', '中板橋')], 20, FC),
 ('TokyoMetro', [(_M+'Yurakucho', '地下鉄成増', '地下鉄赤塚')], 'Tobu', [('Tobu.Tojo', '朝霞', '朝霞台')], 20, FC),
 ('TokyoMetro', SHINJUKU_M, 'Keio', [('Keio.KeioNew', '初台', '幡ヶ谷'), ('Keio.Keio', '笹塚')], 20, FC),
 ('TokyoMetro', SHIBUYA_M, 'Keio', [('Keio.Inokashira', '神泉', '東松原')], 20, FC),
 ('TokyoMetro', SHINJUKU_M, 'Seibu', [('Seibu.Shinjuku', '高田馬場', '中井')], 20, FC),
 ('TokyoMetro', [(_M+'Tozai', '中野', '落合'), (_M+'Tozai', '早稲田', '神楽坂')], 'Seibu', [('Seibu.Shinjuku', '西武新宿'), ('Seibu.Shinjuku', '下落合', '新井薬師前')], 20, FC),
 ('TokyoMetro', IKEBUKURO_M, 'Seibu', [('Seibu.Ikebukuro', '椎名町', '東長崎')], 20, FC),
 ('TokyoMetro', [(_M+'Yurakucho', '平和台', '氷川台'), (_M+'Yurakucho', '千川', '要町')], 'Seibu', [('Seibu.SeibuYurakucho', '新桜台', '練馬'), ('Seibu.Ikebukuro', '桜台'), ('Seibu.Toshima', '豊島園')], 20, FC),
 ('TokyoMetro', [(_M+'Tozai', '落合', '高田馬場')], 'JR-East', [('JR-East.ChuoSobuLocal', '高円寺', '三鷹')], 20, FC),
 ('TokyoMetro', [(_M+'Tozai', '行徳', '原木中山')], 'JR-East', [('JR-East.ChuoSobuLocal', '船橋', '津田沼')], 20, FC),
 ('TokyoMetro', [(_M+'Chiyoda', '町屋', '西日暮里')], 'JR-East', [('JR-East.JobanLocal', '亀有', '金町')], 20, FC),
 ('TokyoMetro', [(_M+'Tozai', '行徳', '原木中山')], 'JR-East', [('JR-East.ChuoSobuLocal', '下総中山'), ('JR-East.Musashino', '船橋法典')], 10, FC),
 ('TokyoMetro', [(_M+'Chiyoda', '北綾瀬')], 'JR-East', [('JR-East.JobanLocal', '亀有')], 10, FC),
 ('TokyoMetro', [(_M+'Tozai', '行徳', '原木中山')], 'ToyoRapid', [('ToyoRapid.ToyoRapid', '東海神')], 20, FC),
 ('TokyoMetro', [(_M+'Hibiya', '南千住'), (_M+'Chiyoda', '綾瀬', '北千住'), (_M+'Chiyoda', '西日暮里', '千駄木')], 'Keisei', [('Keisei.Main', '日暮里', '新三河島'), ('Keisei.Main', '千住大橋', '京成関屋')], 20, W + '京成電鉄'),
 ('TokyoMetro', [(_M+'Hanzomon', '錦糸町', '住吉')], 'Keisei', [('Keisei.Oshiage', '京成曳舟', '八広')], 20, W + '京成電鉄'),
 ('TokyoMetro', [(_M+'Namboku', '志茂', '王子神谷')], 'SaitamaRailway', [('SaitamaRailway.SaitamaRailway', '川口元郷')], 30, W + '埼玉高速鉄道'),
 ('TokyoMetro', SHINJUKU_M, 'Odakyu', [('Odakyu.Odawara', '南新宿', '代々木上原')], 20, FC),
 ('TokyoMetro', [(_M+'Chiyoda', '代々木公園', '明治神宮前')], 'Odakyu', [('Odakyu.Odawara', '新宿', '代々木八幡'), ('Odakyu.Odawara', '東北沢', '豪徳寺')], 20, FC),
 # Toei (bảng 連絡割引 trong bài 都営地下鉄)
 ('Toei', [('Toei.Asakusa', '浅草', '本所吾妻橋')], 'Keisei', [('Keisei.Oshiage', '京成曳舟', '八広')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Asakusa', '浅草橋', '押上'), ('Toei.Oedo', '新御徒町', '両国')], 'Tobu', [('Tobu.TobuSkytree', 'とうきょうスカイツリー', '東向島'), ('Tobu.Kameido', '曳舟', '小村井')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Asakusa', '五反田', '大門'), ('Toei.Mita', '芝公園', '白金高輪')], 'Keikyu', [('Keikyu.Main', '品川', '新馬場')], 20, W + '京浜急行電鉄'),
 ('Toei', [('Toei.Mita', '白金高輪', '白金台')], 'Tokyu', [('Tokyu.Meguro', '不動前', '西小山')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Shinjuku', '新宿三丁目', '曙橋')], 'Keio', [('Keio.KeioNew', '初台', '笹塚')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Oedo', '国立競技場', '代々木'), ('Toei.Oedo', '西新宿五丁目')], 'Keio', [('Keio.KeioNew', '初台', '笹塚')], 10, W + '都営地下鉄'),
 ('Toei', [('Toei.Shinjuku', '新宿三丁目', '曙橋'), ('Toei.Oedo', '西新宿五丁目'), ('Toei.Oedo', '都庁前')], 'Odakyu', [('Odakyu.Odawara', '南新宿', '代々木上原')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Oedo', '中野坂上', '新江古田')], 'Seibu', [('Seibu.Shinjuku', '西武新宿', '野方')], 20, W + '都営地下鉄'),
 ('Toei', [('Toei.Oedo', '落合南長崎', '練馬春日町')], 'Seibu', [('Seibu.Ikebukuro', '東長崎', '練馬高野台'), ('Seibu.SeibuYurakucho', '小竹向原', '新桜台')], 20, W + '都営地下鉄'),
 # Tobu
 ('Tobu', [('Tobu.TobuSkytree', '曳舟', '五反野')], 'Keisei', [('Keisei.Main', '町屋', 'お花茶屋')], 20, W + '東武鉄道'),
 ('Tobu', [('Tobu.Kameido', '曳舟', '亀戸水神')], 'JR-East', [('JR-East.ChuoSobuLocal', '両国', '平井')], 10, W + '東武鉄道'),
 ('Tobu', [('Tobu.TobuUrbanPark', '北大宮', '大和田')], 'JR-East', [('JR-East.KeihinTohokuNegishi', '与野', 'さいたま新都心'), ('JR-East.Utsunomiya', '土呂'), ('JR-East.SaikyoKawagoe', '北与野', '与野本町')], 10, W + '東武鉄道'),
 ('Tobu', [('Tobu.TobuUrbanPark', '初石', '増尾')], 'JR-East', [('JR-East.JobanLocal', '南柏'), ('JR-East.JobanLocal', '北柏')], 10, W + '東武鉄道'),
 ('Tobu', [('Tobu.TobuUrbanPark', '新船橋', '塚田')], 'JR-East', [('JR-East.ChuoSobuLocal', '西船橋'), ('JR-East.ChuoSobuLocal', '東船橋')], 10, W + '東武鉄道'),
 ('Tobu', [('Tobu.Tojo', '北池袋', '中板橋')], 'Seibu', [('Seibu.Ikebukuro', '椎名町', '東長崎')], 20, W + '東武鉄道'),
 ('Tobu', [('Tobu.Tojo', '北池袋', '中板橋')], 'JR-East', [('JR-East.Yamanote', '巣鴨', '大塚'), ('JR-East.Yamanote', '目白', '高田馬場'), ('JR-East.SaikyoKawagoe', '板橋')], 10, W + '東武鉄道'),
 # Yokohama
 ('Minatomirai', [('Minatomirai.Minatomirai', '新高島', '馬車道')], 'Tokyu', [('Tokyu.Toyoko', '白楽', '反町')], 20, W + '横浜高速鉄道'),
 ('Minatomirai', [('Minatomirai.Minatomirai', '新高島', '馬車道')], 'Keikyu', [('Keikyu.Main', '子安', '神奈川'), ('Keikyu.Main', '戸部', '日ノ出町')], 20, W + '横浜高速鉄道'),
 ('Minatomirai', [('Minatomirai.Minatomirai', '新高島', '馬車道')], 'Sotetsu', [('Sotetsu.Main', '平沼橋', '天王町')], 20, W + '横浜高速鉄道'),
 ('Keikyu', [('Keikyu.Main', '子安', '神奈川'), ('Keikyu.Main', '戸部', '日ノ出町')], 'Tokyu', [('Tokyu.Toyoko', '白楽', '反町')], 20, W + '京浜急行電鉄'),
 # Keisei / Hokuso
 ('Keisei', [('Keisei.Main', 'お花茶屋', '青砥'), ('Keisei.Main', '京成小岩', '江戸川'), ('Keisei.Oshiage', '京成立石'), ('Keisei.Kanamachi', '柴又', '京成金町')], 'Hokuso', [('Hokuso.Hokuso', '新柴又')], 20, W + '京成電鉄'),
 ('KeiseiMatsudo', [('Keisei.Matsudo', '習志野', '新津田沼')], 'Keisei', [('Keisei.Main', '船橋競馬場', '谷津'), ('Keisei.Main', '京成大久保', '実籾'), ('Keisei.Chiba', '京成幕張本郷', '検見川')], 20, W + '京成電鉄'),
 # Tokyu
 ('Kodomonokuni', [('Tokyu.Kodomonokuni', '恩田', 'こどもの国')], 'Tokyu', [('Tokyu.DenEnToshi', '青葉台', '田奈'), ('Tokyu.DenEnToshi', 'つくし野', 'すずかけ台')], 20, W + '東急電鉄'),
]
