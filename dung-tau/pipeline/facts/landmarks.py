"""Nơi hay được tìm: tên Nhật | tên Anh | tên Việt/tên gọi khác | quận-thành phố | nhóm | mẫu tên trong dữ liệu (regex).
Toạ độ KHÔNG ghi ở đây: build_places.py lấy từ OpenStreetMap/Overture (trung vị các bản ghi khớp mẫu trong đúng quận)."""
L = '''
東京スカイツリー|Tokyo Skytree|Tháp Skytree|墨田区|landmark|^東京スカイツリー$
東京タワー|Tokyo Tower|Tháp Tokyo|港区|landmark|^東京タワー(フットタウン)?$|^東京タワー地下駐車場$|^東京タワー (メインデッキ|大展望台)
東京ソラマチ|Tokyo Solamachi||墨田区|mall|^東京ソラマチ
東京ディズニーランド|Tokyo Disneyland|Công viên Disneyland|浦安市|themepark|^東京ディズニーランド$
東京ディズニーシー|Tokyo DisneySea|Công viên DisneySea|浦安市|themepark|^東京ディズニーシー$
イクスピアリ|Ikspiari||浦安市|mall|^イクスピアリ$
東京ドーム|Tokyo Dome||文京区|stadium|^東京ドーム$
東京ドームシティ|Tokyo Dome City||文京区|themepark|^東京ドームシティ$
浅草寺|Sensō-ji|Chùa Asakusa Kannon|台東区|temple|浅草寺$|^Sens[oō]-?ji
雷門|Kaminarimon|Cổng sấm Asakusa|台東区|landmark|^(浅草寺)?\\s?雷門$|^Kaminarimon
仲見世商店街|Nakamise Street||台東区|shop|^(浅草)?仲見世(商店街|通り)$
明治神宮|Meiji Jingu|Đền Meiji|渋谷区|shrine|^明治神宮$|^東京，明治神宮$
皇居|Imperial Palace|Hoàng cung|千代田区|landmark|^皇居$
皇居東御苑|East Gardens of the Imperial Palace|Vườn Đông hoàng cung|千代田区|park|^皇居東御苑$
上野動物園|Ueno Zoo|Sở thú Ueno|台東区|themepark|^(恩賜)?上野動物園$|上野動物園正門
上野恩賜公園|Ueno Park|Công viên Ueno|台東区|park|^上野(恩賜)?公園$
代々木公園|Yoyogi Park|Công viên Yoyogi|渋谷区|park|^代々木公園$
新宿御苑|Shinjuku Gyoen|Công viên Shinjuku Gyoen|新宿区|park|^新宿御苑$
東京国立博物館|Tokyo National Museum|Bảo tàng Quốc gia Tokyo|台東区|museum|^東京国立博物館$|^東京国立博物館 本館
国立科学博物館|National Museum of Nature and Science|Bảo tàng Khoa học|台東区|museum|^国立科学博物館$
国立西洋美術館|National Museum of Western Art||台東区|museum|^国立西洋美術館$
江戸東京博物館|Edo-Tokyo Museum||墨田区|museum|^(東京都)?江戸東京博物館$
国立新美術館|National Art Center Tokyo||港区|museum|^国立新美術館$
森美術館|Mori Art Museum||港区|museum|^六本木ヒルズ森タワー$
築地場外市場|Tsukiji Outer Market|Chợ Tsukiji|中央区|shop|^築地場外市場
築地本願寺|Tsukiji Hongan-ji|Chùa Tsukiji Honganji|中央区|temple|^築地本願寺$
豊洲市場|Toyosu Market|Chợ cá Toyosu|江東区|shop|^(東京都中央卸売市場)?\\s?豊洲市場$|豊洲市場.*(棟|市場)
アメヤ横丁|Ameyoko|Chợ Ameyoko|台東区|shop|^アメ(ヤ)?横(丁|商店街)?$|^アメ横商店街
渋谷スクランブル交差点|Shibuya Scramble Crossing|Ngã tư Shibuya|渋谷区|landmark|スクランブル交差点$|Shibuya (Scramble )?Crossing
ハチ公像|Hachikō Statue|Tượng chó Hachiko|渋谷区|landmark|ハチ公(像|前広場)|^Hachik
SHIBUYA109|Shibuya 109||渋谷区|mall|SHIBUYA\\s?109(渋谷)?(店)?$
渋谷ヒカリエ|Shibuya Hikarie||渋谷区|mall|^渋谷ヒカリエ$
渋谷スカイ|SHIBUYA SKY|Đài quan sát Shibuya Sky|渋谷区|landmark|^渋谷スクランブルスクエア|SHIBUYA SKY
竹下通り|Takeshita Street|Phố Takeshita Harajuku|渋谷区|shop|竹下通り(商店街)?$
東京ビッグサイト|Tokyo Big Sight||江東区|gov|^(東京ビッグサイト|東京国際展示場)
幕張メッセ|Makuhari Messe||千葉市美浜区|gov|^幕張メッセ
日本武道館|Nippon Budokan|Nhà thi đấu Budokan|千代田区|stadium|^日本武道館$
両国国技館|Ryogoku Kokugikan|Nhà thi đấu sumo Ryogoku|墨田区|stadium|^両国国技館$|^国技館$
さいたまスーパーアリーナ|Saitama Super Arena||さいたま市中央区|stadium|^さいたまスーパーアリーナ$
横浜アリーナ|Yokohama Arena||横浜市港北区|stadium|^横浜アリーナ$
Kアリーナ横浜|K-Arena Yokohama||横浜市西区|stadium|^K-?(アリーナ|Arena)
横浜スタジアム|Yokohama Stadium||横浜市中区|stadium|^横浜スタジアム$
日産スタジアム|Nissan Stadium||横浜市港北区|stadium|^(日産スタジアム|横浜国際総合競技場)
国立競技場|Japan National Stadium|Sân vận động quốc gia Nhật Bản|新宿区/渋谷区|stadium|^国立競技場$
明治神宮野球場|Meiji Jingu Stadium||新宿区|stadium|^明治神宮野球場$|^神宮球場$
味の素スタジアム|Ajinomoto Stadium||調布市|stadium|^味の素スタジアム$
埼玉スタジアム2002|Saitama Stadium 2002||さいたま市緑区|stadium|^埼玉スタジアム
ZOZOマリンスタジアム|ZOZO Marine Stadium||千葉市美浜区|stadium|^ZOZOマリンスタジアム|^千葉マリンスタジアム
東京競馬場|Tokyo Racecourse|Trường đua ngựa Tokyo|府中市|stadium|^東京競馬場$
中山競馬場|Nakayama Racecourse||船橋市|stadium|^中山競馬場$
お台場海浜公園|Odaiba Marine Park|Bãi biển Odaiba|港区|park|^(お)?台場海浜公園$|^お台場海浜公園
ダイバーシティ東京|DiverCity Tokyo Plaza|Gundam Odaiba|江東区|mall|^ダイバーシティ\\s?東京|^DiverCity Tokyo Plaza$
アクアシティお台場|Aqua City Odaiba||港区|mall|^アクアシティ
六本木ヒルズ|Roppongi Hills||港区|mall|^六本木ヒルズ$
東京ミッドタウン|Tokyo Midtown||港区|mall|^東京ミッドタウン$
麻布台ヒルズ|Azabudai Hills||港区|mall|^麻布台ヒルズ
GINZA SIX|Ginza Six||中央区|mall|^GINZA SIX$|^ギンザ\\s?シックス
サンシャインシティ|Sunshine City||豊島区|mall|^サンシャインシティ$|^サンシャイン60$|^サンシャインシティ
東京都庁|Tokyo Metropolitan Government Building|Tòa thị chính Tokyo|新宿区|gov|^東京都庁(舎)?( 第一本庁舎)?$|^東京都庁第一本庁舎$
国会議事堂|National Diet Building|Tòa nhà Quốc hội|千代田区|gov|^国会議事堂$
増上寺|Zōjō-ji|Chùa Zojoji|港区|temple|^増上寺$|^増上寺(会館|大門|大殿)
靖国神社|Yasukuni Shrine|Đền Yasukuni|千代田区|shrine|^靖[国國]神社$
神田明神|Kanda Myōjin|Đền Kanda Myojin|千代田区/文京区|shrine|^神田(明神|神社)$
日枝神社（赤坂）|Hie Shrine (Akasaka)||千代田区|shrine|^山王日枝神社
根津神社|Nezu Shrine|Đền Nezu|文京区|shrine|^根津神社$
豪徳寺|Gōtoku-ji|Chùa mèo Gotokuji|世田谷区|temple|^豪徳寺$|豪徳寺 本堂
川崎大師|Kawasaki Daishi||川崎市川崎区|temple|^川崎大師(平間寺)?$|^(川崎大師)?\\s?平間寺$
三鷹の森ジブリ美術館|Ghibli Museum|Bảo tàng Ghibli|三鷹市|museum|ジブリ美術館$|^Ghibli Museum
井の頭恩賜公園|Inokashira Park|Công viên Inokashira|三鷹市|park|^井の頭(恩賜)?公園$
サンリオピューロランド|Sanrio Puroland|Công viên Hello Kitty|多摩市|themepark|^サンリオピューロランド
よみうりランド|Yomiuri Land||稲城市/川崎市多摩区|themepark|^よみうりランド$
ワーナー ブラザース スタジオツアー東京|Warner Bros. Studio Tour Tokyo – Harry Potter|Phim trường Harry Potter|練馬区|themepark|スタジオツアー東京|Studio Tour Tokyo
高尾山|Mount Takao|Núi Takao|八王子市|nature|^高尾山$|^高尾山(山頂|薬王院)
チームラボプラネッツ TOKYO|teamLab Planets||江東区|museum|チームラボ\\s?プラネッツ|teamLab Planets
国営昭和記念公園|Showa Kinen Park|Công viên Showa Kinen|立川市|park|^(国営)?昭和記念公園$
葛西臨海公園|Kasai Rinkai Park|Công viên Kasai Rinkai|江戸川区|park|^葛西臨海公園$
葛西臨海水族園|Tokyo Sea Life Park|Thủy cung Kasai|江戸川区|themepark|^葛西臨海水族園$
多摩動物公園|Tama Zoo|Sở thú Tama|日野市|themepark|^多摩動物公園$
すみだ水族館|Sumida Aquarium|Thủy cung Sumida|墨田区|themepark|^すみだ水族館$
かっぱ橋道具街|Kappabashi Kitchen Town|Phố đồ bếp Kappabashi|台東区|shop|^かっぱ橋(道具街|本通り)|^合羽橋道具街
東京出入国在留管理局|Tokyo Regional Immigration Services Bureau|Cục xuất nhập cảnh Tokyo (Shinagawa)|港区|gov|東京出入国在留管理局$|^東京入国管理局$|Immigration.*Tokyo|Tokyo.*Immigration
東京出入国在留管理局横浜支局|Yokohama District Immigration Services Bureau|Cục xuất nhập cảnh Yokohama|横浜市金沢区|gov|(出)?入国(在留)?管理局\\s?横浜支局|横浜入国管理局
ベトナム社会主義共和国大使館|Embassy of Vietnam|Đại sứ quán Việt Nam|渋谷区|embassy|ベトナム.*大使館|Đại Sứ Quán Việt Nam|Embassy of (the Socialist Republic of )?Viet
日越大仏塔 大恩寺|Daionji Vietnamese Temple|Chùa Đại Ân|本庄市|temple|^大恩寺|Đại Ân
東京大学 本郷キャンパス|University of Tokyo (Hongo)|Đại học Tokyo|文京区|university|^東京大学\\s?本郷キャンパス$
早稲田大学|Waseda University|Đại học Waseda|新宿区|university|^早稲田大学(\\s?早稲田キャンパス)?$
慶應義塾大学 三田キャンパス|Keio University (Mita)|Đại học Keio|港区|university|^慶[應応]義塾大学(\\s?三田キャンパス)?$
法政大学 市ケ谷キャンパス|Hosei University||千代田区|university|^法政大学(\\s?市[ヶケ]谷キャンパス)?$
東京理科大学 神楽坂キャンパス|Tokyo University of Science||新宿区|university|^東京理科大学(\\s?神楽坂キャンパス)?$
上智大学|Sophia University||千代田区|university|^上智大学
明治大学 駿河台キャンパス|Meiji University||千代田区|university|^明治大学(\\s?駿河台キャンパス)?$
立教大学 池袋キャンパス|Rikkyo University||豊島区|university|^立教大学
横浜中華街|Yokohama Chinatown|Phố Tàu Yokohama|横浜市中区|shop|^横浜中華街$|^中華街$|^関帝廟$
横浜赤レンガ倉庫|Yokohama Red Brick Warehouse|Nhà kho gạch đỏ Yokohama|横浜市中区|mall|^横浜赤レンガ倉庫
横浜ランドマークタワー|Yokohama Landmark Tower||横浜市西区|mall|^横浜ランドマークタワー$
カップヌードルミュージアム 横浜|Cup Noodles Museum Yokohama|Bảo tàng mì ly Yokohama|横浜市中区|museum|^カップヌードルミュージアム
よこはまコスモワールド|Yokohama Cosmoworld||横浜市中区|themepark|^よこはまコスモワールド$
山下公園|Yamashita Park|Công viên Yamashita|横浜市中区|park|^山下公園$
三溪園|Sankeien Garden||横浜市中区|park|^三[渓溪]園$
横浜・八景島シーパラダイス|Yokohama Hakkeijima Sea Paradise|Thủy cung Hakkeijima|横浜市金沢区|themepark|八景島シーパラダイス$
新横浜ラーメン博物館|Shin-Yokohama Ramen Museum|Bảo tàng ramen|横浜市港北区|museum|^新横浜ラーメン博物館|^Shin-Yokohama Ramen Museum$
ズーラシア|Zoorasia (Yokohama Zoo)|Sở thú Yokohama Zoorasia|横浜市旭区|themepark|ズーラシア
ノースポート・モール|Northport Mall||横浜市都筑区|mall|^ノースポート
高徳院（鎌倉大仏）|Great Buddha of Kamakura|Đại Phật Kamakura|鎌倉市|temple|^高徳院|^鎌倉大仏$
長谷寺（鎌倉）|Hase-dera|Chùa Hasedera Kamakura|鎌倉市|temple|^長谷寺$|^長谷寺 
鶴岡八幡宮|Tsurugaoka Hachimangū|Đền Tsurugaoka Hachimangu|鎌倉市|shrine|^鶴岡八幡宮$
江の島|Enoshima|Đảo Enoshima|藤沢市|nature|^江の島$|^江[ノの]島$|^江島神社
新江ノ島水族館|Enoshima Aquarium|Thủy cung Enoshima|藤沢市|themepark|^新江ノ島水族館$
箱根神社|Hakone Shrine|Đền Hakone|足柄下郡箱根町|shrine|^箱根神社$|平和の鳥居
箱根彫刻の森美術館|Hakone Open-Air Museum|Bảo tàng ngoài trời Hakone|足柄下郡箱根町|museum|彫刻の森美術館$
大涌谷|Ōwakudani|Thung lũng Owakudani|足柄下郡箱根町|nature|^大涌谷
小田原城|Odawara Castle|Lâu đài Odawara|小田原市|landmark|^小田原城
富士急ハイランド|Fuji-Q Highland|Công viên Fuji-Q|富士吉田市|themepark|^富士急ハイランド$
御殿場プレミアム・アウトレット|Gotemba Premium Outlets||御殿場市|mall|^御殿場プレミアム
日光東照宮|Nikkō Tōshō-gū|Đền Toshogu Nikko|日光市|shrine|^(栃木県日光市 )?日光東照宮$|^日光東照宮(宝物館|客殿|美術館)
華厳滝|Kegon Falls|Thác Kegon|日光市|nature|^華厳(の)?(滝|瀧)$
中禅寺湖|Lake Chūzenji|Hồ Chuzenji|日光市|nature|^中禅寺湖$|中禅寺湖(畔|遊覧船)
日光江戸村|Edo Wonderland Nikko Edomura|Làng Edo Nikko|日光市|themepark|江戸ワンダーランド|^日光江戸村
東武ワールドスクウェア|Tobu World Square||日光市|themepark|^東武ワールドスク[ウエェ]ア?ェ?ア?
あしかがフラワーパーク|Ashikaga Flower Park|Công viên hoa Ashikaga|足利市|park|^あしかがフラワーパーク$
筑波山神社|Tsukubasan Shrine|Núi Tsukuba|つくば市|shrine|^筑波山(神社)?$
国営ひたち海浜公園|Hitachi Seaside Park|Công viên hoa Hitachi|ひたちなか市|park|^(国営)?ひたち海浜公園$
偕楽園|Kairakuen|Vườn Kairakuen|水戸市|park|^偕楽園(公園)?$
牛久大仏|Ushiku Daibutsu|Đại Phật Ushiku|牛久市|temple|^牛久大仏$
アクアワールド茨城県大洗水族館|Aqua World Oarai Aquarium|Thủy cung Oarai|東茨城郡大洗町|themepark|大洗水族館$
成田山新勝寺|Naritasan Shinshō-ji|Chùa Naritasan|成田市|temple|^(大本山)?成田山\\s?新勝寺$|^新勝寺$
鋸山|Mount Nokogiri|Núi Nokogiri|安房郡鋸南町/-|nature|^鋸山$
マザー牧場|Mother Farm|Nông trại Mother Farm|富津市/-|themepark|^マザー牧場$|^マザー牧場 Mother Farm|^Mother Farm$
鴨川シーワールド|Kamogawa Sea World|Thủy cung Kamogawa|鴨川市|themepark|^鴨川シーワールド$
犬吠埼灯台|Inubōsaki Lighthouse|Hải đăng Inubosaki|銚子市|landmark|^犬吠埼灯台
ららぽーとTOKYO-BAY|LaLaport Tokyo-Bay||船橋市|mall|^(三井ショッピングパーク\\s?)?ららぽーと\\s?TOKYO-?BAY
イオンモール幕張新都心|AEON Mall Makuhari Shintoshin||千葉市美浜区|mall|^イオンモール幕張新都心(\\s?グランドモール)?$
酒々井プレミアム・アウトレット|Shisui Premium Outlets||印旛郡酒々井町|mall|^酒々井プレミアム
三井アウトレットパーク 木更津|Mitsui Outlet Park Kisarazu||木更津市|mall|^三井アウトレットパーク\\s?木更津$
川越 蔵造りの町並み|Kawagoe Old Town (Little Edo)|Phố cổ Kawagoe|川越市|landmark|蔵造り|^時の鐘$
鉄道博物館|The Railway Museum|Bảo tàng Đường sắt|さいたま市大宮区/さいたま市北区|museum|^鉄道博物館$
大宮氷川神社|Hikawa Shrine (Omiya)|Đền Hikawa Omiya|さいたま市大宮区|shrine|^(武蔵一宮\\s?|大宮\\s?)?氷川神社$
ムーミンバレーパーク|Moominvalley Park|Công viên Moomin|飯能市|themepark|^ムーミンバレーパーク$
西武園ゆうえんち|Seibuen Amusement Park||所沢市|themepark|^西武園ゆうえんち
ベルーナドーム|Belluna Dome (Seibu)||所沢市|stadium|^ベルーナドーム|^西武ドーム|^メットライフドーム
東武動物公園|Tobu Zoo|Công viên thú Tobu|南埼玉郡宮代町|themepark|^東武動物公園$
イオンレイクタウン|AEON LakeTown||越谷市|mall|^イオンレイクタウン
秩父神社|Chichibu Shrine|Đền Chichibu|秩父市|shrine|^秩父神社$
長瀞岩畳|Nagatoro Iwadatami||秩父郡長瀞町/秩父郡皆野町|nature|^長瀞岩畳|^岩畳$
富岡製糸場|Tomioka Silk Mill|Nhà máy tơ Tomioka|富岡市|landmark|^富岡製糸場$
草津温泉 湯畑|Kusatsu Onsen Yubatake|Suối nước nóng Kusatsu|吾妻郡草津町|onsen|^草津温泉 湯畑泉水$|^かおり風景100選 湯畑$
伊香保温泉 石段街|Ikaho Onsen|Suối nước nóng Ikaho|渋川市|onsen|伊香保.*石段|^石段街$
コストコホールセール 入間倉庫店|Costco Iruma||入間市|supermarket|コストコ.*入間|Costco.*Iruma
IKEA 新三郷|IKEA Shin-Misato||三郷市|home|^IKEA$
IKEA Tokyo-Bay|IKEA Tokyo-Bay||船橋市|home|^IKEA$|^IKEA\\s?Tokyo-?\\s?Bay$
IKEA 立川|IKEA Tachikawa||立川市|home|^IKEA( Tachikawa)?$
IKEA 港北|IKEA Kohoku||横浜市都筑区|home|^IKEA$
光が丘公園|Hikarigaoka Park|Công viên Hikarigaoka|練馬区|park|^(都立)?光が丘公園$
赤塚公園|Akatsuka Park|Công viên Akatsuka|板橋区|park|^(都立)?赤塚公園$
東京大仏（乗蓮寺）|Tokyo Daibutsu (Jōren-ji)|Đại Phật Tokyo|板橋区|temple|^乗蓮寺|^東京大仏$
としまえん跡・練馬城址公園|Nerima Castle Park||練馬区|park|^(都立)?練馬城址公園
'''.strip().split('\n')
LANDMARKS = [r.split('|', 5) for r in L]
assert all(len(r) == 6 for r in LANDMARKS), [r for r in LANDMARKS if len(r) != 6]
