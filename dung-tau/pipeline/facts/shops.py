"""Cửa hàng nhỏ mà kho Overture chưa có, hoặc có nhưng tên khác hẳn tên trên bản đồ khách hay dùng: tên | tên gọi khác (ngăn bằng ;) | quận | nhóm | địa chỉ công khai.
Địa chỉ tra ngày 28 và 30/12/2026 từ trang của chính cửa hàng, toà nhà, hay trang giới thiệu quán. Toạ độ KHÔNG ghi ở đây: shop_check.py hỏi 国土地理院 theo địa chỉ rồi ghi shops_gsi.json.
Địa chỉ viết "@ga×tuyến": quán nằm trong ga, ngay trên sân của tuyến đó. "@lat,lon": theo điểm của Overture (chưa có số nhà)."""
S = '''
猫雑貨 ねこあくしょん|Neko Action;ネコアクション|荒川区|shop|東京都荒川区西日暮里3-10-5
SHEEP ラフォーレ原宿店|SHEEP;シープ;SHEEP Laforet Harajuku|渋谷区|fashion|東京都渋谷区神宮前1-11-6
Rockfish Weatherwear ラフォーレ原宿店|Rockfish Weatherwear Laforet Harajuku;Rockfish Weatherwear Harajuku;ロックフィッシュウェザーウェア 原宿|渋谷区|fashion|東京都渋谷区神宮前1-11-6
Rockfish Weatherwear ルミネ新宿店（ルミネ2）|Rockfish Weatherwear LUMINE Shinjuku;Rockfish Weatherwear Shinjuku;ロックフィッシュウェザーウェア 新宿|新宿区|fashion|東京都新宿区新宿3-38-2
ルミネ新宿 ルミネ2|LUMINE Shinjuku LUMINE 2;LUMINE 2;ルミネ2|新宿区|mall|東京都新宿区新宿3-38-2
COYSEIO 渋谷PARCO店|COYSEIO Shibuya PARCO;COYSEIO|渋谷区|fashion|東京都渋谷区宇田川町15-1
TASTE THE WORLD 銀座|TASTE THE WORLD Ginza|中央区|restaurant|東京都中央区銀座2-12-12
たんぽぽハウス 門前仲町店|Tampopo House Monzennakacho|江東区|fashion|東京都江東区門前仲町2-11-6
モンチッチ ギャラリー|Monchhichi Gallery;Monchhichi Gallery Asakusa|台東区|shop|東京都台東区浅草1-35
よろし化粧堂 仲見世店|Yoroshi Cosmetics;Yoroshi Cosmetics Asakusa;Yoroshi Kesho-do Nakamise|台東区|shop|東京都台東区浅草1-18-1
パークス上野店|PARKS上野店;Parks Ueno Store;Parks Ueno|台東区|shop|@35.71479,139.775955
Cha x Ten|Cha x Ten Boba;Cha x Ten Nippori|荒川区|cafe|東京都荒川区西日暮里2-26-10
3びきの子ねこ 池袋店|3 Bikinokoneko Ikebukuro;Sanbiki no Koneko Ikebukuro;3びきのこねこ 池袋|豊島区|shop|東京都豊島区東池袋3-1-3
ORIHŌKA TAPIOCA 池袋|ORIHOKA TAPIOCA Ikebukuro;ORIHOKA;オリホカ|豊島区|cafe|東京都豊島区東池袋1-22-13
JOHN'S ICE CREAM 中目黒店|JOHN'S ICE CREAM Nakameguro;ジョンズアイスクリーム 中目黒|目黒区|cafe|東京都目黒区上目黒1-8-30
JOHN'S ICE CREAM SHIBUYA109店|JOHN'S ICE CREAM Shibuya 109;ジョンズアイスクリーム 渋谷|渋谷区|cafe|東京都渋谷区道玄坂2-29-1
The Latria Table HEARTH|Latria Table HEARTH Ebisu;ラトリアテーブル|渋谷区|restaurant|東京都渋谷区恵比寿西1-15-8
HARBS 上野PARCO_ya店|HARBS Ueno PARCO ya;HARBS Ueno;ハーブス 上野|台東区|cafe|東京都台東区上野3-24-6
HARBS 渋谷ヒカリエ店|HARBS Shibuya Hikarie;ハーブス 渋谷ヒカリエ|渋谷区|cafe|東京都渋谷区渋谷2-21-1
HARBS 渋谷サクラステージ店|HARBS Shibuya Sakura Stage;ハーブス 渋谷サクラステージ|渋谷区|cafe|東京都渋谷区桜丘町1-4
HARBS ルミネ有楽町店|HARBS LUMINE Yurakucho;HARBS Ginza;HARBS 有楽町店;ハーブス 有楽町|千代田区|cafe|東京都千代田区有楽町2-5-1
HARBS 東京ミッドタウン店|HARBS Tokyo Midtown;HARBS Roppongi;ハーブス 東京ミッドタウン 六本木|港区|cafe|東京都港区赤坂9-7-4
HARBS ルミネ池袋店|HARBS LUMINE Ikebukuro;ハーブス 池袋|豊島区|cafe|東京都豊島区西池袋1-11-1
HARBS ルミネエスト新宿店|HARBS LUMINE EST Shinjuku;ハーブス 新宿|新宿区|cafe|東京都新宿区新宿3-38-1
Junie Moon 代官山店|Junie Moon Daikanyama;ジュニームーン 代官山|渋谷区|shop|東京都渋谷区猿楽町4-3
Junie Moon 原宿店|Junie Moon Harajuku;ジュニームーン 原宿|渋谷区|shop|東京都渋谷区神宮前4-25-3
ローストビーフ大野 原宿店|Roast Beef Ohno Harajuku;Roastbeef Ohno Harajuku|渋谷区|restaurant|東京都渋谷区神宮前4-31-10
Afternoon Tea LOVE&TABLE ルミネ新宿1店|Afternoon Tea LOVE & TABLE LUMINE Shinjuku 1;Afternoon Tea Love & TABLE ルミネ新宿;アフタヌーンティー ラブアンドテーブル 新宿|新宿区|cafe|東京都新宿区西新宿1-1-5
Afternoon Tea LOVE&TABLE 表参道|Afternoon Tea LOVE & TABLE Omotesando;アフタヌーンティー ラブアンドテーブル 表参道|渋谷区|cafe|東京都渋谷区神宮前4-3-2
Melt moa 新大久保店|Meltmoa Shin-Okubo;Melt moa Shin-Okubo;メルトモア 新大久保|新宿区|cafe|東京都新宿区大久保1-12-6
れんず屋 曙橋店|Lens shop Akebonobashi;Renzuya Akebonobashi|新宿区|shop|東京都新宿区市谷台町12-3
茶咖匠 大久保店|Chakasho Okubo;チャカショウ 大久保|新宿区|cafe|東京都新宿区北新宿3-1-21
ミルクショップ LUCK 秋葉原店（JR総武線ホーム）|Milk Shop Luck Akihabara;ミルクショップラック 秋葉原|千代田区|shop|@JR-East.ChuoSobuLocal.Akihabara
Tigercool シンジキ|Tigercool;Tigercool Takadanobaba;タイガークール 高田馬場|新宿区|cafe|東京都新宿区高田馬場1-33-15
machi machi 原宿店|machi machi Harajuku;マチマチ 原宿|渋谷区|cafe|東京都渋谷区神宮前1-9-1
暮らしの香り 銀座店|Kurashi No Kaori Ginza|中央区|shop|東京都中央区銀座2-6-4
暮らしの香り 吉祥寺店|Kurashi No Kaori Kichijoji|武蔵野市|shop|東京都武蔵野市吉祥寺南町2-1-25
Harlow ICE CREAM TOKYO|Harlow Ice Cream Hiroo;ハーロウアイスクリーム|渋谷区|cafe|東京都渋谷区広尾3-2-12
TAKIYA 上野店|TAKIYA Tea & Yogurt Ueno;TAKIYA Ueno;タキヤ 上野|台東区|cafe|東京都台東区台東4-5-5
TAKIYA 神田店|TAKIYA Tea & Yogurt Kanda;TAKIYA Kanda;タキヤ 神田|千代田区|cafe|東京都千代田区東神田1-5-8
mooon shop|mooon shop Kichijoji;mooon|武蔵野市|shop|東京都武蔵野市吉祥寺本町4-6-3
common gull products|common gull;common gull products Harajuku|渋谷区|fashion|東京都渋谷区神宮前3-15-9
サンシャイン水族館|Sunshine Aquarium;Thủy cung Sunshine;Sunshine Aquarium Ikebukuro|豊島区|themepark|@35.72895,139.7200
しながわ水族館|Shinagawa Aquarium;Thủy cung Shinagawa|品川区|themepark|東京都品川区勝島3-2-1
マクセル アクアパーク品川|Maxell Aqua Park Shinagawa;Aqua Park Shinagawa;アクアパーク品川;Thủy cung Aqua Park|港区|themepark|東京都港区高輪4-10-30
カワスイ 川崎水族館|Kawasui Kawasaki Aquarium;川崎水族館;カワスイ;Thủy cung Kawasaki|川崎市川崎区|themepark|@35.52951,139.69666
KITTE 丸の内|KITTE;キッテ;KITTE Marunouchi;KITTE丸の内|千代田区|mall|東京都千代田区丸の内2-7-2
MIYASHITA PARK|ミヤシタパーク;Miyashita Park Shibuya;RAYARD MIYASHITA PARK;レイヤード ミヤシタパーク|渋谷区|mall|東京都渋谷区神宮前6-20-10
AKIBAカルチャーズZONE|AKIBA Cultures ZONE;アキバカルチャーズゾーン;秋葉原カルチャーズゾーン|千代田区|mall|東京都千代田区外神田1-7-6
御岳山|Mount Mitake;Mt. Mitake;Núi Mitake;Mitakesan|青梅市|nature|@35.7830,139.1500
富岡八幡宮|Tomioka Hachimangu;Tomioka Hachiman Shrine;Đền Tomioka Hachiman|江東区|shrine|東京都江東区富岡1-20-3
横浜アンパンマンこどもミュージアム|Yokohama Anpanman Museum;Anpanman Museum Yokohama;アンパンマンミュージアム;アンパンマンこどもミュージアム|横浜市西区|museum|神奈川県横浜市西区みなとみらい6-2-9
'''.strip().split('\n')
SHOPS = [(n, a.split(';'), c, k, d) for n, a, c, k, d in (r.split('|') for r in S)]
