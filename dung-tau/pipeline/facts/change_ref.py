"""Số phút đổi tàu có người đã đi và ghi lại, tra từng ga qua kết quả tìm kiếm ngày 23/12/2026 (đọc tóm tắt, không tải hàng loạt trang nào).

Đường dẫn không có http là bài của わだっつログ (https://wadattsu261.com/content/), một trang cá nhân chuyên chỉ đường đổi tàu. Đây không phải số của hãng tàu.
Dùng để tìm hệ số cho công thức, đo sai số, và thay cho số ước tính ở đúng những cặp này.

Mỗi dòng: ga (hai ga thì cách nhau bằng dấu hai chấm) | tuyến đi | tuyến đến | ít nhất-nhiều nhất, phút, đi thang bộ hoặc thang cuốn | = hai chiều, > một chiều | bài"""
SITE = 'https://wadattsu261.com/content/'
OP = dict(J='JR-East', M='TokyoMetro', T='Toei', K='Keio', O='Odakyu', Q='Tokyu', S='Seibu', B='Tobu', KS='Keisei', KK='Keikyu', X='MIR', Y='Yurikamome', YM='YokohamaMunicipal', MM='Minatomirai')
TEXT = '''
東京 | J.Yamanote J.KeihinTohokuNegishi | J.Keiyo | 7-8 | = | tokyo-jryamanote-keihin-keiyo-musashinoline-transfer-information/
東京 | J.Tokaido J.Utsunomiya J.Takasaki J.JobanRapid | J.Keiyo | 10 | = | tokyo-jrtokaido-uenotokyoline-keiyo-musashinoline-transfer-information/
東京 | J.ChuoRapid | J.Keiyo | 7-8 | > | tokyo-chuorapidhome-no1-2-info/5/
新宿 | J.ChuoRapid | T.Oedo | 6-7 | > | shinjuku-jrchuo-ome-toeioedoline-transfer-information/
新宿 | J.Yamanote J.ChuoSobuLocal | T.Oedo | 5-6 | > | shinjuku-jryamanote-chuoslow-toeioedoline-transfer-information/
新宿 | J.SaikyoKawagoe J.ShonanShinjuku | T.Oedo | 6-7 | > | shinjuku-jrsaikyo-shonanshinjukuline-toeioedoline-transfer-information/
新宿 | K.Keio | T.Oedo | 5-7 | > | shinjuku-keio-toeioedoline-transfer-information/
新宿 | T.Shinjuku K.KeioNew | T.Oedo | 2 | = | shinjuku-toeioedo-keionewline-transfer-information/
渋谷 | M.Fukutoshin Q.Toyoko | M.Ginza | 5-6 | > | shibuya-toyoko-fukutoshinline-ginzaline-transfer-information/
渋谷 | M.Ginza | M.Fukutoshin Q.Toyoko | 4-6 | > | shibuya-ginzaline-toyoko-fukutoshinline-transfer-information/
渋谷 | M.Fukutoshin Q.Toyoko | M.Hanzomon Q.DenEnToshi | 2-3 | > | shibuya-toyoko-fukutoshinline-denentoshi-hanzomonline-transfer-information/
渋谷 | K.Inokashira | M.Hanzomon Q.DenEnToshi | 4-5 | > | shibuya-keioinokashiraline-denentoshi-hanzomonline-transfer-information/
渋谷 | M.Hanzomon Q.DenEnToshi | K.Inokashira | 5-6 | > | shibuya-denentoshi-hanzomonline-keioinokashiraline-transfer-information/
渋谷 | K.Inokashira | M.Fukutoshin Q.Toyoko | 4-5 | > | shibuya-keioinokashiraline-toyokofukutoshinline-jtransfer-information/
渋谷 | J.Yamanote | M.Fukutoshin Q.Toyoko | 4-5 | > | shibuya-yamanoteline-toyoko-fukutoshinline-transfer-information/
渋谷 | J.Yamanote | M.Ginza | 2-3 | = | shibuya-jrline-metroginzaline-transfer-information/
渋谷 | J.SaikyoKawagoe J.ShonanShinjuku | M.Ginza | 3-4 | = | shibuya-jrsaikyo-shonanshinjukuline-metroginzaline-transfer-information/
大手町 | M.Chiyoda | M.Hanzomon | 2-3 | > | otemachi-metrochiyoda-hanzomonline-transfer-information/
大手町 | M.Hanzomon | M.Marunouchi | 3 | > | otemachi-metrohanzomon-marunouchiline-transfer-information/
大手町 | M.Marunouchi | M.Hanzomon | 5-6 | > | otemachi-marunouchi-tozai-chiyoda-hanzomon-mitaline-transfer-information/
大手町 | M.Tozai | M.Hanzomon | 6-7 | > | otemachi-metrotozai-hanzomonline-transfer-information/
大手町 | T.Mita | M.Marunouchi | 10 | > | otemachi-toeimita-metromarunouchiline-transfer-information/
池袋 | M.Yurakucho | M.Marunouchi | 4-5 | = | ikebukuro-metroyurakucho-marunouchi-route/
池袋 | M.Fukutoshin | M.Marunouchi | 3-4 | = | ikebukuro-metrofukutoshin-marunouchi-route/
池袋 | J.Yamanote J.SaikyoKawagoe J.ShonanShinjuku | M.Marunouchi | 3 | = | ikebukuro-jr-metromarunouchi-route/
池袋 | J.Yamanote J.SaikyoKawagoe J.ShonanShinjuku | M.Yurakucho | 3-4 | = | ikebukuro-jr-metroyurakucho-route/
池袋 | J.Yamanote J.SaikyoKawagoe J.ShonanShinjuku | M.Fukutoshin | 5 | > | ikebukuro-jr-metrofukutoshin-route/
秋葉原 | J.Yamanote J.KeihinTohokuNegishi | M.Hibiya | 6-7 | > | akihabara-jryamanote-keihin-metrohibiyaline-transfer-information/
秋葉原 | X.TsukubaExpress | J.Yamanote J.KeihinTohokuNegishi | 4-5 | > | akihabara-tx-jryamanote-keihinline-transfer-information/
秋葉原 | X.TsukubaExpress | J.ChuoSobuLocal | 4-5 | > | akihabara-tx-jrchuo-sobuslowline-transfer-information/
秋葉原 | J.Yamanote J.KeihinTohokuNegishi | J.ChuoSobuLocal | 2 | = | akihabara-jryamanote-keihinline-chuoslow-transfer-information/
上野 | M.Ginza | M.Hibiya | 4-5 | = | ueno-metroginzaline-metrohibiyaline-transfer-information/
上野 | J.Yamanote J.KeihinTohokuNegishi | M.Hibiya | 10 | = | ueno-jryamanote-keihinline-metrohibiyaline-transfer-information/
上野 | J.Yamanote J.KeihinTohokuNegishi | M.Ginza | 6-7 | = | ueno-jryamanote-keihinline-metroginzaline-transfer-information/
上野 | J.JobanRapid J.Joban | M.Ginza | 6-7 | = | ueno-jrjoban-uenotokyoline-metroginzaline-transfer-information/
上野 | J.Utsunomiya J.Takasaki | M.Ginza | 5-6 | > | ueno-jrutsunomiya-takasakiline-metroginzaline-transfer-information/
京成上野:上野 | KS.Main KS.NaritaSkyAccess | M.Ginza | 5-6 | = | keiseiueno-ueno-keiseiline-metroginzaline-transfer-information/
武蔵小杉 | Q.Toyoko Q.Meguro | J.Nambu | 4-5 | = | musashikosugi-tokyutoyoko-meguro-jrline-transfer-information/
武蔵小杉 | Q.Toyoko Q.Meguro | J.Yokosuka J.ShonanShinjuku J.SotetsuDirect | 10 | = | musashikosugi-tokyutoyoko-meguro-jrline-transfer-information/
武蔵小杉 | J.Nambu | J.Yokosuka J.ShonanShinjuku J.SotetsuDirect | 5-6 | = | musashikosugi-jrnambu-yokosukaline-transfer-information/
飯田橋 | M.Yurakucho S.S-Yurakucho | M.Namboku | 2-3 | = | iidabashi-metroyurakucholine-metronambokuline-transfer-information/
飯田橋 | M.Tozai | M.Yurakucho S.S-Yurakucho | 4-5 | = | iidabashi-metroyurakucho-tozailine-transfer-information/
飯田橋 | M.Tozai | M.Namboku | 4-5 | = | iidabashi-metrotozai-nambokuline-transfer-information/
飯田橋 | J.ChuoSobuLocal | M.Namboku | 4-5 | = | iidabashi-jrline-metronambokuline-transfer-information/
飯田橋 | J.ChuoSobuLocal | M.Tozai | 4-5 | = | iidabashi-jrline-metrotozailine-transfer-information/
飯田橋 | J.ChuoSobuLocal | M.Yurakucho S.S-Yurakucho | 4-5 | = | iidabashi-jrline-metroyurakucholine-transfer-information/
飯田橋 | T.Oedo | M.Tozai | 7-8 | = | iidabashi-toeioedo-metrotozailine-transfer-information/
飯田橋 | T.Oedo | M.Yurakucho S.S-Yurakucho | 5-6 | = | iidabashi-metroyurakucholine-toeiooedo-transfer-information/
飯田橋 | T.Oedo | M.Namboku | 5-6 | = | iidabashi-metronambokuline-toeiooedo-transfer-information/
永田町:赤坂見附 | M.Yurakucho | M.Ginza M.Marunouchi | 10-15 | = | nagatacho-akasakamitsuke-metroyurakucho-metromarunouchi-ginzaline-transfer-information/
永田町:赤坂見附 | M.Namboku | M.Ginza M.Marunouchi | 10-15 | > | nagatacho-akasakamitsuke-metronamboku-metromarunouchi-ginzaline-transfer-information/
永田町:赤坂見附 | M.Hanzomon | M.Ginza M.Marunouchi | 5 | = | nagatacho-akasakamitsuke-metrohanzomon-metromarunouchi-ginzaline-transfer-information/
永田町 | M.Namboku | M.Hanzomon | 5 | > | nagatacho-metronamboku-hanzomonline-transfer-information/
永田町 | M.Hanzomon | M.Namboku | 4 | > | nagatacho-metrohanzomon-nambokuline-transfer-information/
永田町 | M.Yurakucho | M.Namboku | 4 | > | nagatacho-metroyurakucho-nambokuline-transfer-information/
永田町 | M.Yurakucho | M.Hanzomon | 4 | > | nagatacho-metroyurakucho-hanzomonline-transfer-information/
表参道 | M.Chiyoda | M.Ginza M.Hanzomon | 4 | > | omotesando-metrochiyoda-ginza-hanzomonline-transfer-information/
北千住 | M.Chiyoda | X.TsukubaExpress | 5 | = | kitasenju-metrochiyoda-txline-transfer-information/
北千住 | M.Chiyoda | M.Hibiya B.TobuSkytree | 5 | = | kitasenju-metrochiyoda-metrohibiya-tobuisezakiline-transfer-information/
北千住 | J.JobanRapid | M.Chiyoda | 2-3 | = | kitasenju-jrjoban-metrochiyodaline-transfer-information/
品川 | KK.Main KK.Airport | J.Yamanote | 3-4 | > | shinagawa-keikyu-jryamanoteline-transfer-information/
品川 | KK.Main KK.Airport | J.Yokosuka | 4-5 | = | shinagawa-keikyu-jryokosuka-soburapidline-transfer-information/
品川 | KK.Main KK.Airport | J.Tokaido J.JobanRapid | 4-5 | > | shinagawa-keikyu-jrtokaido-uenotokyoline-transfer-information/
菊名 | Q.Toyoko | J.Yokohama | 4-5 | = | kikuna-tokyutoyoko-jryokohamaline-transfer-information/
日吉 | YM.Green | Q.Toyoko Q.Meguro Q.TokyuShinYokohama | 4-5 | = | hiyoshi-yokohamagreenline-tokyuline-transfer-information/
市ケ谷:市ヶ谷 | M.Namboku | T.Shinjuku | 5-6 | = | ichigaya-metronambokuline-toeishinjukuline-transfer-information/
市ケ谷:市ヶ谷 | M.Yurakucho | T.Shinjuku | 4-5 | = | ichigaya-toeishinjuku-metroyurakucholine-transfer-information/
市ケ谷 | M.Yurakucho | M.Namboku | 5-6 | = | ichigaya-metroyurakucholine-metronambokuline-transfer-information/
市ケ谷 | J.ChuoSobuLocal | M.Namboku | 5-6 | = | ichigaya-jrline-metronambokuline-transfer-information/
市ケ谷 | J.ChuoSobuLocal | M.Yurakucho | 3-4 | = | ichigaya-jrline-metroyurakucholine-transfer-information/
市ケ谷:市ヶ谷 | J.ChuoSobuLocal | T.Shinjuku | 3-4 | = | ichigaya-jrline-toeishinjukuline-transfer-information/
中野坂上 | M.Marunouchi M.MarunouchiBranch | T.Oedo | 5 | > | nakanosakaue-metromarunouchi-toeioedoline-transfer-information/
日本橋 | M.Ginza | M.Tozai | 2-3 | = | nihonbashi-metroginza-tozailine-transfer-information/
日本橋 | T.Asakusa | M.Tozai | 4-5 | > | nihonbashi-toeiasakusa-metrotozailine-transfer-information/
三越前 | M.Hanzomon | M.Ginza | 5-6 | > | mitsukoshimae-metrohanzomon-ginzaline-transfer-information/
新日本橋:三越前 | J.SobuRapid | M.Ginza | 5-6 | = | shinnihonbashi-mitsukoshimae-jrsoburapid-metroginzaline-transfer-information/
三越前:新日本橋 | M.Hanzomon | J.SobuRapid | 10-15 | > | mitsukoshimae-shinnihonbashi-metrohanzomon-jrsoburapidline-transfer-information/
高田馬場 | S.Shinjuku | M.Tozai | 4-5 | = | takadanobaba-seibushinjuku-metrotozailine-transfer-information/
高田馬場 | J.Yamanote | M.Tozai | 3-4 | > | takadanobaba-jryamanote-metrotozailine-transfer-information/
高田馬場 | J.Yamanote | S.Shinjuku | 2-3 | > | takadanobaba-jryamanote-seibushinjukuline-transfer-information/
登戸 | O.Odawara | J.Nambu | 4-5 | = | noborito-odakyu-jrnambuline-transfer-information/
町田 | J.Yokohama | O.Odawara | 6-7 | > | machida-jryokohama-odakyuline-transfer-information/
武蔵溝ノ口:溝の口 | J.Nambu | Q.DenEnToshi Q.Oimachi | 5 | = | musashimizonokuchi-mizonokuchi-jrnambu-tokyudenentoshi-oimachiline-transfer-information/
押上:押上(スカイツリー前) | M.Hanzomon | T.Asakusa KS.Oshiage | 3-4 | = | oshiage-metrohanzomon-toeiasakusa-keiseiline-transfer-information/
押上:押上(スカイツリー前) | B.TobuSkytreeBranch | T.Asakusa KS.Oshiage | 3-4 | = | oshiage-metrohanzomon-toeiasakusa-keiseiline-transfer-information/
蔵前 | T.Oedo | T.Asakusa | 5-6 | > | kuramae-toeioedo-toeiasakusaline-transfer-information/
東銀座 | M.Hibiya | T.Asakusa | 2-3 | > | higashiginza-metrohibiya-toeiasakusaline-transfer-information/
日暮里 | KS.Main KS.NaritaSkyAccess | J.Yamanote J.KeihinTohokuNegishi J.JobanRapid J.Joban | 4-5 | > | nippori-keisei-jrjoban-yamanote-keihinline-transfer-information/
日暮里 | J.JobanRapid J.Joban | J.Yamanote J.KeihinTohokuNegishi | 2-3 | = | nippori-jrjobanline-yamanote-keihinline-transfer-information/
西日暮里 | J.Yamanote J.KeihinTohokuNegishi | M.Chiyoda | 3-4 | = | nishinippori-jryamanote-keihin-metrochiyodaline-transfer-information/
西日暮里 | T.NipporiToneri | J.Yamanote J.KeihinTohokuNegishi | 5-6 | = | nishinippori-toneriliner-jryamanote-keihinline-transfer-information/
西日暮里 | T.NipporiToneri | M.Chiyoda | 5 | = | nishinippori-toneriliner-metrochiyodaline-transfer-information/
銀座 | M.Hibiya | M.Marunouchi | 3 | > | ginza-metrohibiya-marunouchiline-transfer-information/
銀座 | M.Hibiya | M.Ginza | 3 | = | ginza-metrohibiya-ginzaline-transfer-information/
新橋 | J.Yamanote J.KeihinTohokuNegishi J.Tokaido J.JobanRapid | Y.Yurikamome | 5-6 | = | shinbashi-yurikamome-jryamanote-keihin-tokaidoline-transfer-information/
新橋 | J.Yamanote J.KeihinTohokuNegishi J.Tokaido J.JobanRapid | M.Ginza | 5-6 | = | shinbashi-jryamanote-keihin-tokaidoline-metroginzaline-transfer-information/
新橋 | J.Yokosuka | M.Ginza | 5-6 | = | shinbashi-jryokosukaline-metroginzaline-transfer-information/
新橋 | M.Ginza | Y.Yurikamome | 5-7 | = | shinbashi-metroginza-yurikamome-transfer-information/
九段下 | M.Hanzomon T.Shinjuku | M.Tozai | 2-3 | = | kudanshita-metrohanzomon-metrotozailine-transfer-information/
神保町 | T.Mita | T.Shinjuku | 2-4 | = | jinbocho-toeimita-shinjukuline-transfer-information/
神保町 | T.Shinjuku | M.Hanzomon | 3-5 | > | jinbocho-toeishinjuku-metrohanzomonline-transfer-information/
神保町 | M.Hanzomon | T.Mita | 4-5 | > | jinbocho-metrohanzomon-toeimitaline-transfer-information/
後楽園:春日 | M.Namboku | T.Oedo | 3-4 | > | korakuen-kasuga-metronamboku-toeioedoline-transfer-information/
春日:後楽園 | T.Oedo | M.Namboku | 4-5 | > | kasuga-korakuen-toeioedo-metronambokuline-transfer-information/
後楽園 | M.Marunouchi | M.Namboku | 4-5 | > | korakuen-metromarunouchi-nambokuline-transfer-information/
後楽園:春日 | M.Marunouchi | T.Oedo | 6 | > | korakuen-kasuga-metromarunouchi-toeioedoline-transfer-information/
後楽園:春日 | M.Namboku | T.Mita | 6 | = | korakuen-kasuga-metronamboku-toeimitaline-transfer-information/
後楽園:春日 | M.Marunouchi | T.Mita | 8 | = | korakuen-kasuga-metromarunouchi-toeimitaline-transfer-information/
春日 | T.Mita | T.Oedo | 3 | = | kasuga-toeimita-oedoline-transfer-information/
日比谷:有楽町 | M.Chiyoda | M.Yurakucho | 5-6 | = | yurakucho-hibiya-metrochiyoda-yurakucholine-transfer-information/
日比谷:有楽町 | M.Hibiya | M.Yurakucho | 5-6 | = | hibiya-metrohibiyaline-yurakucho-metroyurakucholine-transfer-information/
日比谷:有楽町 | M.Hibiya | J.Yamanote J.KeihinTohokuNegishi | 5-6 | = | hibiya-metrohibiyaline-yurakucho-jrline-transfer-information/
日比谷:有楽町 | M.Chiyoda | J.Yamanote J.KeihinTohokuNegishi | 7-8 | = | hibiya-metrochiyodaline-yurakucho-jrline-transfer-information/
日比谷:有楽町 | T.Mita | J.Yamanote J.KeihinTohokuNegishi | 5-6 | = | hibiya-toeimitaline-yurakucho-jrline-transfer-information/
日比谷 | M.Chiyoda | T.Mita | 4-5 | = | hibiya-metrochiyodaline-toeimitaline-transfer-information/
日比谷 | M.Hibiya | T.Mita | 4-5 | = | hibiya-metrohibiyaline-toeimitaline-transfer-information/
日比谷 | M.Hibiya | M.Chiyoda | 2-3 | = | hibiya-metrohibiyaline-chiyodaline-transfer-information/
溜池山王 | M.Namboku | M.Ginza | 2-3 | = | tameikesanno-metromnamboku-ginzaline-transfer-information/
溜池山王:国会議事堂前 | M.Namboku | M.Chiyoda | 5 | = | tameikesanno-kokkaigijidomae-metronamboku-chiyodaline-transfer-information/
国会議事堂前 | M.Chiyoda | M.Marunouchi | 4-5 | > | kokkaigijidomae-metrochiyoda-marunouchiline-transfer-information/
霞ケ関 | M.Hibiya | M.Marunouchi | 3 | = | kasumigaseki-metrohibiya-marunouchiline-transfer-information/
霞ケ関 | M.Hibiya | M.Chiyoda | 4-5 | = | kasumigaseki-metrohibiya-chiyodaline-transfer-information/
北朝霞:朝霞台 | J.Musashino J.MusashinoOmiyaBranch | B.Tojo | 2-3 | > | kitaasaka-asakadai-jrmusashino-tobutojoline-transfer-information/
朝霞台:北朝霞 | B.Tojo | J.Musashino J.MusashinoOmiyaBranch | 4 | > | asakadai-kitaasaka-tobutojo-jrmusashinoline-transfer-information/
川越 | J.SaikyoKawagoe J.Kawagoe | B.Tojo | 3 | = | kawagoe-tobutojo-jrkawagoeline-transfer-information/
大宮 | J.KeihinTohokuNegishi | J.SaikyoKawagoe | 5 | > | omiya-keihinn-negishil-saikyo-kawagoeine-transfer-information/
錦糸町 | M.Hanzomon | J.ChuoSobuLocal J.SobuRapid | 5 | > | kinshicho-metrohanzomon-jrsobuslow-soburapidline-transfer-information/
東京 | J.SobuRapid J.Yokosuka | J.Yamanote J.KeihinTohokuNegishi | 4-5 | = | tokyo-jryamanote-keihinline-yokosuka-soburapidline-transfer-information/
新宿 | T.Shinjuku K.KeioNew | O.Odawara | 6-7 | > | shinjuku-toeishinjuku-keio-odakyuline-transfer-information/
新宿 | T.Shinjuku K.KeioNew | J.ChuoRapid | 6-7 | = | shinjuku-toeishinjuku-keio-jrchuo-omeline-transfer-information/
新宿 | T.Shinjuku K.KeioNew | J.Yamanote J.ChuoSobuLocal | 6-7 | = | shinjuku-toeishinjuku-keio-jryamanote-chuoslowline-transfer-information/
新宿 | T.Shinjuku K.KeioNew | J.SaikyoKawagoe J.ShonanShinjuku | 6-7 | = | shinjuku-toeishinjuku-keio-jrsaikyo-shonanshinjukuline-transfer-information/
新宿 | M.Marunouchi | J.ChuoRapid | 5-6 | > | shinjuku-metromarunouchi-jrchuo-omeline-transfer-information/
新宿 | M.Marunouchi | J.Yamanote J.ChuoSobuLocal | 5-6 | > | shinjuku-metromarunouchi-jrchuo-sobuline-transfer-information/
渋谷 | M.Hanzomon Q.DenEnToshi | M.Ginza | 6-7 | > | https://wadattsu261.com/tokyometro-list-of-transfer-routes/
新宿三丁目 | M.Marunouchi | T.Shinjuku | 5 | = | shinjukusanchome-metromarunouchi-toeishinjukuline-transfer-information/
渋谷 | J.Yamanote | M.Hanzomon Q.DenEnToshi | 4-5 | > | https://1rankup.jp/shibuya/denentoshi-line.html
渋谷 | J.SaikyoKawagoe J.ShonanShinjuku | M.Hanzomon Q.DenEnToshi | 5 | > | https://1rankup.jp/shibuya/denentoshi-line.html
渋谷 | J.Yamanote | K.Inokashira | 5-6 | > | https://1rankup.jp/shibuya/y-i.html
渋谷 | J.SaikyoKawagoe J.ShonanShinjuku | J.Yamanote | 2 | > | https://1rankup.jp/shibuya/saikyo-line.html
横浜 | J.Yokosuka | KK.Main | 2-3 | > | https://1rankup.jp/yokohama/jr-kk.html
横浜 | Q.Toyoko MM.Minatomirai | J.KeihinTohokuNegishi | 4-5 | > | https://1rankup.jp/yokohama/tt-jr.html
六本木 | T.Oedo | M.Hibiya | 6-7 | > | https://eroom.earthrevo.jp/archives/5937
門前仲町 | M.Tozai | T.Oedo | 3-4 | = | monzennakacho-metrotozai-toeioedoline-transfer-information/
清澄白河 | M.Hanzomon | T.Oedo | 3-4 | > | kiyosumishirakawa-metrohanzomon-toeioedoline-transfer-information/
清澄白河 | T.Oedo | M.Hanzomon | 4-5 | > | kiyosumishirakawa-toeioedo-metrohanzomonline-transfer-information/
森下 | T.Oedo | T.Shinjuku | 3-4 | = | morishita-toeioedo-shinjukuline-transfer-information/
人形町:水天宮前 | M.Hibiya | M.Hanzomon | 7-8 | = | ningyocho-suitengumae-metrohibiya-hanzomonline-transfer-information/
武蔵浦和 | J.SaikyoKawagoe | J.Musashino | 3-4 | > | musashiurawa-jrsaikyo-kawagoe-musashinoline-transfer-information/
新松戸 | J.JobanLocal | J.Musashino | 1-2 | = | shinmatsudo-jrjobanslow-musashinoline-transfer-information/
目黒 | J.Yamanote | Q.Meguro T.Mita M.Namboku | 4-5 | = | meguro-jryamanote-tokyumeguro-toeimita-metronambokuline-transfer-information/
恵比寿 | J.Yamanote J.SaikyoKawagoe J.ShonanShinjuku | M.Hibiya | 5 | = | ebisu-jryamanote-saikyo-shonanshinjukuline-metrohibiyaline-transfer-information/
五反田 | J.Yamanote | T.Asakusa | 5 | > | gotanda-jryamanote-toeiasakusaline-transfer-information/
五反田 | J.Yamanote | Q.Ikegami | 2-4 | = | gotanda-jryamanoteline-tokyuikegami-transfer-infomation/
'''

def rows():
    """(các ga của khu ga, tuyến đi, tuyến đến, ít nhất, nhiều nhất, đường dẫn, đúng chiều nguồn ghi?) cho từng chiều"""
    full = lambda s: [OP[a] + '.' + b for a, b in (x.split('.', 1) for x in s.split())]
    for l in TEXT.strip().split('\n'):
        st, a, b, m, way, page = (x.strip() for x in l.split(' | ')); st = tuple(st.split(':')); lo, hi = map(int, (m.split('-') * 2)[:2]); url = page if page.startswith('http') else SITE + page
        for x in full(a):
            for y in full(b): yield st, x, y, lo, hi, url, True; yield st, y, x, lo, hi, url, way == '='
