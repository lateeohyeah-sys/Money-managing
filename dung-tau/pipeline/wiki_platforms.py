#!/usr/bin/env python3
"""Rút số sân ga từ các bảng 番線/路線/行先 trong bài về ga của ja.wikipedia → facts/platforms_wiki.json

Hướng của mỗi dòng không đoán theo chữ mà đối chiếu với giờ tàu: dòng "…方面" được gán cho hướng nào
mà tàu thật sự chạy tới những ga ghi trong ô 行先.
"""
import json, multiprocessing, os, pickle, re, sys, unicodedata
from collections import defaultdict, Counter
from lib import wiki, mt3d as M
from lib.wikitable import tables, grid, strip
from lib import db as dbm
from lib.paths import FACTS, WORK

OPN = {'JR-East': r'JR|東日本旅客鉄道', 'JR-Central': r'JR|東海旅客鉄道', 'TWR': r'りんかい|東京臨海高速', 'TokyoMetro': r'東京メトロ|東京地下鉄', 'Toei': r'都営|東京都交通局|日暮里・舎人',
       'YokohamaMunicipal': r'横浜市営|横浜市交通局', 'Keio': r'京王', 'Keikyu': r'京浜急行|京急', 'Keisei': r'京成', 'Hokuso': r'北総', 'Shibayama': r'芝山', 'Tobu': r'東武', 'Seibu': r'西武',
       'Odakyu': r'小田急', 'OdakyuHakone': r'箱根', 'Tokyu': r'東急|東京急行', 'Minatomirai': r'横浜高速|みなとみらい', 'Sotetsu': r'相鉄|相模鉄道', 'SaitamaRailway': r'埼玉高速', 'MIR': r'つくばエクスプレス|首都圏新都市',
       'ToyoRapid': r'東葉', 'KantoRailway': r'関東鉄道', 'Ryutetsu': r'流鉄', 'Kominato': r'小湊', 'Isumi': r'いすみ', 'Choshi': r'銚子電', 'KashimaRinkai': r'鹿島臨海', 'Hitachinaka': r'ひたちなか', 'Moka': r'真岡',
       'UtsunomiyaLightRail': r'宇都宮ライトレール', 'Enoden': r'江ノ島電鉄|江ノ電', 'IzuHakone': r'伊豆箱根', 'Izukyu': r'伊豆急', 'Fujikyu': r'富士急|富士山麓', 'Chichibu': r'秩父鉄道', 'Jomo': r'上毛電', 'Joshin': r'上信電',
       'WataraseKeikoku': r'わたらせ', 'Yurikamome': r'ゆりかもめ', 'YokohamaSeaside': r'シーサイド', 'SaitamaTransit': r'埼玉新都市|ニューシャトル', 'Yamaman': r'山万', 'TokyoMonorail': r'東京モノレール',
       'TamaMonorail': r'多摩都市モノレール|多摩モノレール', 'ChibaMonorail': r'千葉都市モノレール|千葉モノレール', 'ShonanMonorail': r'湘南モノレール'}
# cách các bài viết gọi tên từng tuyến; tuyến không có ở đây dùng tên tiếng Nhật của chính nó
LN = {'JR-East.ChuoRapid': r'中央線(?!.*(各駅|特急))(?!・総武)|中央快速|中央本線（快速|中央線（快速', 'JR-East.Chuo': r'中央本線|中央東線|中央線.*特急', 'JR-East.ChuoSobuLocal': r'中央・総武|総武線（各駅|総武・中央|総武緩行|中央線（各駅|総武線各駅|総武線（緩行|総武線$|中央線各駅停車|中央緩行',
      'JR-East.Tokaido': r'東海道|上野東京ライン', 'JR-East.Utsunomiya': r'宇都宮|東北本線|(?<!京浜)東北線|上野東京ライン', 'JR-East.Takasaki': r'高崎|上野東京ライン', 'JR-East.Joetsu': r'上越線', 'JR-East.KeihinTohokuNegishi': r'京浜東北|根岸',
      'JR-East.JobanRapid': r'常磐線(?!.*(各駅|緩行))|常磐快速|上野東京ライン', 'JR-East.JobanLocal': r'常磐線.*(各駅|緩行)|常磐緩行', 'JR-East.Joban': r'常磐線(?!.*(各駅|緩行))|上野東京ライン', 'JR-East.SobuRapid': r'総武.*快速|総武快速|総武線（快|横須賀・総武|総武本線',
      'JR-East.Sobu': r'総武本線|総武線(?!.*(各駅|緩行))', 'JR-East.Narita': r'成田線', 'JR-East.NaritaAirportBranch': r'成田線|成田エクスプレス|空港', 'JR-East.NaritaAbikoBranch': r'成田線|我孫子', 'JR-East.Yokosuka': r'横須賀', 'JR-East.Keiyo': r'京葉線', 'JR-East.KeiyoKoyaBranch': r'武蔵野|京葉線', 'JR-East.KeiyoFutamataBranch': r'武蔵野|京葉線',
      'JR-East.SaikyoKawagoe': r'埼京|川越線', 'JR-East.ShonanShinjuku': r'湘南新宿', 'JR-East.SotetsuDirect': r'相鉄|埼京', 'JR-East.OsakiBranch': r'湘南新宿|埼京|相鉄|東海道', 'JR-East.TokaidoFreight': r'東海道|湘南', 'JR-East.YamanoteFreight': r'横須賀|湘南|埼京',
      'JR-East.Tsurumi': r'鶴見線', 'JR-East.TsurumiUmiShibauraBranch': r'鶴見線|海芝浦', 'JR-East.TsurumiOkawaBranch': r'鶴見線|大川', 'JR-East.NambuBranch': r'南武|浜川崎', 'JR-East.MusashinoKunitachiBranch': r'武蔵野', 'JR-East.MusashinoOmiyaBranch': r'武蔵野', 'JR-East.MusashinoNishiUrawaBranch': r'武蔵野',
      'JR-East.Kawagoe': r'川越線', 'JR-East.SuigunBranch': r'水郡線|支線', 'JR-East.Shinetsu': r'信越', 'JR-Central.Tokaido': r'東海道', 'TokyoMetro.MarunouchiBranch': r'丸ノ内|分岐|支線|方南町', 'Toei.Arakawa': r'荒川線|さくらトラム', 'Toei.NipporiToneri': r'日暮里・舎人|舎人',
      'Keio.KeioNew': r'京王新線|新線', 'Keio.Keio': r'京王線(?!.*新線)|京王本線', 'Keikyu.Main': r'本線', 'Keisei.Main': r'本線', 'Keisei.NaritaSkyAccess': r'スカイアクセス|アクセス', 'Hokuso.Hokuso': r'北総', 'Shibayama.Shibayama': r'芝山|東成田', 'Tobu.TobuSkytree': r'スカイツリー|伊勢崎', 'Tobu.TobuSkytreeBranch': r'スカイツリー|半蔵門|押上',
      'Tobu.Isesaki': r'伊勢崎|スカイツリー', 'Tobu.KoizumiBranch': r'小泉線', 'Tobu.JRTobuConnection': r'日光|特急|直通', 'Tobu.TobuUrbanPark': r'アーバンパーク|野田線', 'Tobu.Tojo': r'東上', 'Seibu.S-Fukutoshin': r'池袋線|有楽町線|副都心', 'Seibu.S-Yurakucho': r'池袋線|有楽町線|副都心', 'Seibu.SeibuChichibuBranch': r'秩父', 'Seibu.SeibuYurakucho': r'西武有楽町線|有楽町線',
      'Seibu.Seibuen': r'西武園', 'Seibu.Yamaguchi': r'山口線|レオライナー', 'Odakyu.JROdakyuConnection': r'小田原|直通|特急', 'OdakyuHakone.HakoneTozan': r'箱根|登山|鉄道線', 'Tokyu.TokyuShinYokohama': r'新横浜線', 'Tokyu.TokyuTamagawa': r'多摩川線', 'Minatomirai.Minatomirai': r'みなとみらい', 'Sotetsu.Main': r'本線', 'Sotetsu.SotetsuShinYokohama': r'新横浜線',
      'SaitamaRailway.SaitamaRailway': r'埼玉高速|埼玉スタジアム|南北線', 'MIR.TsukubaExpress': r'つくば|TX', 'ToyoRapid.ToyoRapid': r'東葉', 'KantoRailway.Ryugasaki': r'[竜龍]ヶ?ケ?崎', 'Ryutetsu.Nagareyama': r'流山|流鉄', 'Kominato.Kominato': r'小湊', 'Choshi.Choshi': r'銚子', 'KashimaRinkai.OaraiKashima': r'大洗|鹿島臨海', 'Hitachinaka.Minato': r'湊', 'Enoden.Enoden': r'江ノ|江の|江ノ電',
      'Fujikyu.Fujikyu': r'富士|大月線|河口湖線', 'Chichibu.Chichibu': r'秩父', 'YokohamaSeaside.KanazawaSeaside': r'シーサイド', 'TokyoMonorail.HanedaAirport': r'モノレール|羽田', 'TamaMonorail.TamaMonorail': r'モノレール', 'ChibaMonorail.Line1': r'1号線|モノレール', 'ChibaMonorail.Line2': r'2号線|モノレール', 'ShonanMonorail.ShonanMonorail': r'モノレール|江の島線',
      'Seibu.Kokubunji': r'国分寺', 'Izukyu.Izukyu': r'伊豆急|伊豆急行', 'IzuHakone.Sunzu': r'駿豆', 'IzuHakone.Daiyuzan': r'大雄山'}
TYPEW = r'特急|急行|快速|準急|普通|各駅停車|各停|ライナー|快特|エクスプレス|新幹線'
DIRJA = {'InnerLoop': '内回り', 'OuterLoop': '外回り', 'Inbound': '上り', 'Outbound': '下り', 'Northbound': '北行', 'Southbound': '南行', 'Eastbound': '東行', 'Westbound': '西行'}

SIDE = {'東側': '東側', '西側': '西側', '南側': '南側', '北側': '北側', '海側': '海側', '山側': '山側'}
def nums(c):
    if c.strip() in SIDE: return [c.strip()]
    c = unicodedata.normalize('NFKC', c); c = re.sub(r'\(.*?\)', '', c)
    c = re.sub(r'(番線|番のりば|番ホーム|番|線|号線|ホーム)', '', c).strip()
    if not re.fullmatch(r'[\d\s・,/、~～\-–―－&と]+', c) or not re.search(r'\d', c): return []
    m = re.fullmatch(r'\s*(\d+)\s*[~～–―－\-]\s*(\d+)\s*', c)
    if m and int(m[1]) < int(m[2]) <= int(m[1]) + 8: return [str(x) for x in range(int(m[1]), int(m[2]) + 1)]
    return list(dict.fromkeys(str(int(x)) for x in re.findall(r'\d+', c)))

OPLINE = {'西武線': 'Seibu.', '東武線': 'Tobu.', '京急線': 'Keikyu.', '京成線': 'Keisei.', '相鉄線': 'Sotetsu.', '東急線': 'Tokyu.', '小田急線': 'Odakyu.'}
NB = r'(\d+(?:[・、,]\d+)*)\s*番(?:線|ホーム|のりば)'
END = r'(?:を使用(?:する)?|から発車|より発車|から発着|発着|に発着(?:する)?|発|のみ使用)?'
SOME = [re.compile(x + END) for x in (r'(?:(?:平日)?(?:朝|早朝|朝夕|早朝・深夜|当駅始発|始発)の)?一部(?:の)?(?:当駅始発|始発)?(?:上り|下り)?(?:列車|普通列車|電車)?(?:は|が|のみ|のみは)?\s*' + NB, r'(?:最終|早朝\d?本?)のみ\s*' + NB,
        r'(?:早朝|朝|平日早朝|日中)の(?:当駅)?始発(?:の?列車)?は\s*(?:主に)?' + NB, r'早朝・深夜の始発列車\(一部' + NB + r'\)')] + [re.compile(NB + r'は(?:ごく)?一部(?:の)?(?:列車|始発)?(?:のみ|が使用)?'), re.compile(NB + r'は待避列車のみ')]
FROMP = re.compile(r'(?:平日|土休日)?(?:の)?(?:朝|朝夕|早朝|夜|夕方|深夜|早朝・深夜|日中)?の?当駅始発の(?:一部(?:の)?)?(?:列車|普通列車|電車)?(?:のみ|は)(?:主に)?\s*' + NB + END)
FROM = [re.compile(r'(?:ただし)?(?:当駅)?始発(?:の?列車)?(?:は|・待避列車は)\s*' + NB + END), re.compile(NB + r'は当駅始発(?:専用|のみ|列車のみ)?')]
MAIN = re.compile(r'(?:.*交互発着[・\s]*)?(?:主に|おもに|原則(?:として)?|通常(?:時)?は?|大半の列車が|ほとんどの列車が|平常ダイヤでは|それ以外の(?:列車はすべて|列車は|時間は(?:主に)?))\s*' + NB + r'(?:のみ)?' + END)
VIA = [re.compile(r'(?:主に\s*)?([^はへ]+?)(?:方面)?から(?:の(?:直通)?(?:運転)?(?:列車|電車)(?:\([^()]*行き\))?(?:が使用|と(?:/?引き込み線からの始発が使用|折り?返し始発))?|来る列車|のみ|の列車のみ|の直通列車及び特急列車が使用|の?直通(?:の普通(?:\(各駅停車\))?)?|の到着ホーム|の[^・からの]{1,8}行き(?:\(.*\))?)?')]
VIAS = re.compile(r'([^はへ]+?)方面発|([^はへ、・]+?)駅始発の[^、]*(?:列車|電車).*')   # 京急蒲田 "品川方面発"; 上野 "品川駅始発の快速電車…"
VIAN = [re.compile(NB + r'は(.+?)(?:方面)?からの(?:直通)?(?:列車|電車)'), re.compile(r'(.+?)(?:から)?の?直通(?:列車|電車)?は(?:主に)?\s*' + NB + END)]
# câu không cho biết tàu nào đỗ sân nào: chung đường ray, cửa chắn, lúc loạn giờ tàu, "cũng đỗ"…
NOP = re.compile(r'(?:平日)?(?:朝|朝夕|朝・深夜帯|一部時間帯)?(?:ラッシュ時)?(?:は|に)?交互発着(?:が実施される)?|快速電車は日中外のみ|.*(?:線路を?(?:共用|は共通)|線路は共通|トイレ設置|ホームドア設置|軌道を共用|輸送障害|ダイヤが?(?:大幅に)?乱れ|臨時列車発着時|10両編成|の回送).*|.*特急.*(?:も停車|も発着(?:する)?|を含む)')
def flags(rest, sib):
    """Cờ của cả dòng, đọc từ những câu refine() chưa dùng tới. S: chỉ tàu xuất phát tại ga; P: chỉ một số chuyến (hoặc sân tránh tàu); X: chỉ tàu tốc hành có vé riêng.
    sib: cùng tuyến có dòng khác ghi rõ "普通" / "一般列車" (vd 西武秩父: sân 1 特急「ちちぶ」, sân 2–3 一般列車)."""
    f = set()
    for s in rest.split('/'):
        s = s.strip()
        if not s or NOP.fullmatch(s): continue
        start = re.search(r'当駅始発|当駅折り?返し|折り?返し始発|^折り?返し(?:列車|のみ)|^始発のみ', s) and not re.search(r'当駅始発(の|列車)?.*(一部|も)', s)
        if start: f |= {'S'} | ({'P'} if re.search(r'一部|朝|夜|早朝|時間帯|臨時の', re.sub(r'\([^()]*回送[^()]*\)', '', s)) else set())
        elif re.search(r'一部|朝|夜|早朝|時間帯|のみ|待避|行き?違い|列車交換(?:時|を行う)|交換列車|^臨時|使用不可', s): f.add('P')
        if re.search(r'特急「[^」]*」専用|ライナー」が使用|ウィング[^」]*」乗車ホーム|特急のみ発着', s) or sib and re.match(r'[■□]?\s*(?:特急(?:「[^」]*」|\S*号)?|小田急ロマンスカー)$', s): f.add('X')
    return ''.join(c for c in 'SXP' if c in f)
def refine(n, B):
    """Đọc ô 備考: trả (số sân chính, tàu đến từ đâu, [(số sân, cờ, tàu đến từ đâu)] cho một phần các chuyến, ghi chú còn lại).
    "一部列車は5番線" → thêm sân 5 cho một số chuyến; "当駅始発は2番線" → tàu xuất phát tại ga ở sân 2; "主に7番線" → 7 là chính, số còn lại là phụ."""
    main, src, extra, rest = list(n), None, [], []; B = re.sub(r'\(一部当駅始発\)', '', B)
    B = re.sub(r'\([^()]*を除く\)|[^/。、]*を除(?:く|き)、', '', B)   # "早朝深夜の一部を除く、当駅始発列車": ngoại lệ hiếm, bỏ
    B = re.sub(r'\s(\S+の回送)$', r'/\1', B)
    B = re.sub(r'(?<=から)\s+(?=\S)', '', re.sub(r'\{\{.*?\}\}', '', B))   # "新宿駅から  都営新宿線へ直通" là nơi tàu đi tới, đừng cắt rời thành "新宿駅から"
    via = []; split = lambda t: [str(int(x)) for x in re.findall(r'\d+', t)]
    def move(a, f):
        extra.append((a, f, None))
        if len(main) > len([x for x in main if x in a]): main[:] = [x for x in main if x not in a]
    for s in re.split(r'[/。※]|\s{2,}|\s(?=主に|それ以外|一部|快速電車は|\d+番)', B):
        s = re.sub(r'^\((.*)\)$', r'\1', s.strip()); s = re.sub(r'\d+番線と線路共用、?|、?トイレ設置|、?線路共有|\((?:土休日ダイヤのみ|特急含む)[^()]*\)', '', s)
        if re.fullmatch(r'早朝・深夜の始発列車\(一部\d+番線\)', s): extra.append((list(n), 'SP', None))   # 上野 sân 5・6
        m = FROMP.fullmatch(s)
        if m: move(split(m[1]), 'SP' if re.search(r'一部|朝|夜|早朝', s) else 'S'); continue
        m = re.fullmatch(NB + r'は定期使用なし', s)
        if m: main[:] = [x for x in main if x not in split(m[1])]; continue
        m = re.fullmatch(NB + r'は(?:待避列車のみ|平日朝と夕方のみ.*)', s)
        if m: move(split(m[1]), 'P'); continue
        m = re.fullmatch(NB + r'は(?:当駅始発と回送電車のみ|上り始発)', s)
        if m: move(split(m[1]), 'S'); continue
        m = next((m for m in (x.fullmatch(s) for x in SOME) if m), None)
        if m: move(split(m[1]), 'P'); continue
        m = next((m for m in (x.fullmatch(s) for x in FROM) if m), None)
        if m: move(split(m[1]), 'S'); continue
        m = MAIN.fullmatch(s); a = split(m[1]) if m else []
        if a and s.startswith('それ以外') and not set(a) & set(main) and set(main) <= {x for z in extra for x in z[0]}: main[:] = []; continue   # 品川 sân 11: chỉ cho tàu xuất phát, "それ以外の列車はすべて12番線"
        if a and main and set(main) <= set(a): continue                                             # 横浜 sân 7: "それ以外の時間は7番線" = chính nó
        if a and main and not set(a) & set(main) and not s.startswith('それ以外の列車'): extra.append((list(main), 'P', None)); main[:] = []; continue   # 横浜 sân 5: "主に6番線" → sân 5 là phụ
        if a and set(a) < set(main): extra.append(([x for x in main if x not in a], 'P', None)); main[:] = a; continue
        m = re.fullmatch(r'(.+?)からの直通列車(?:\(東行\))?が平日朝夕?のみ使用', s)                                 # 西船橋 sân 5・6 của 中央・総武各駅停車
        if m: extra.append((list(main), 'P', m[1])); main[:] = []; continue
        m = VIAN[0].fullmatch(s); v = (split(m[1]), m[2]) if m else None
        if not v: m = VIAN[1].fullmatch(s); v = (split(m[2]), m[1]) if m else None
        if v and not re.search(r'一部|折り返し|始発', v[1]): via.append(v); continue
        m = VIA[0].fullmatch(s)
        if m and not re.search(r'一部|折り返し|始発|\d', m[1]): src = ((src + ' / ') if src else '') + m[1]; continue
        m = VIAS.fullmatch(s)
        if m and '当駅' not in s: src = ((src + ' / ') if src else '') + (m[1] or m[2]); continue
        rest.append(s)
    few = {x for a, f, _ in extra if f == 'P' for x in a}
    for a, w in via:   # "3・4番線は宇都宮線からの列車"; số nào chỉ dành cho một số chuyến thì tách riêng
        b = [x for x in a if x not in few] or a; extra.append((b, '', w)); c = [x for x in a if x not in b]
        if c: extra.append((c, 'P', w))
    return main, src, extra, '/'.join(rest)

BY_TYPE = {
    'Seibu.Ikebukuro.Ikebukuro': ('池袋駅', '日中における主な列車種別', [
        [0, ['2', '3'], [], '', '各駅停車'], [0, ['3'], [], '', '快速'], [0, ['5'], [], '', '準急・急行'], [0, ['3'], [], 'P', '準急'], [0, ['7'], [], 'P', '各駅停車・準急・急行'], [0, ['特急ホーム'], [], 'X', '特急']]),
    'Sotetsu.Main.Yokohama': ('横浜駅', '全日朝・土休日夜', [
        [0, ['1'], [], '', '各停'], [0, ['2', '3'], [], 'P', '各停'], [0, ['2', '3'], [], '', '快速'], [0, ['3'], [], '', '特急'], [0, ['2'], [], 'P', '特急']]),
}
# Ga mà bảng のりば chỉ liệt kê sân, còn "tàu nào đỗ sân nào" nằm ở câu văn hoặc cột 軌道 của cùng bài: chép tay, kèm câu mốc để biết khi bài đổi.
# {(ga×tuyến, hướng): (bài, [câu mốc], [[số sân, cờ, loại tàu, tàu đến từ đâu]])}
FAST, SLOW = '特急/急行/区間急行/準急/区間準急/THライナー', '普通'   # 東武 bốn đường ray: 急行線 và 緩行線
QUAD = ['緩行線', '急行線']
HAND = {
    # 小田急: ga cuối của tàu từ 新宿 là sân 7, tàu quay ở đường cụt rồi ra sân 10; sân 9 chỉ dành cho tàu quay đầu tại ga
    ('Odakyu.Odawara.Odawara', 1): ('小田原駅', ['折り返し10番ホームに進入する', '折り返しのみ', '新宿方面行きが10番ホームを使用する'], [['9,10', 'S', '', ''], ['10', '', '', '']]),
    ('JR-East.Ito.Ito', 1): ('伊東駅', ['折り返し列車の多くと伊豆急行線からの直通運転列車の一部', '伊豆急行線からの直通運転列車の多く', '折り返し列車の一部'], [['2', 'S', '', ''], ['1', 'SP', '', ''], ['3', '', '', ''], ['2', 'P', '', '']]),
    ('JR-East.Tokaido.Shinagawa', 0): ('品川駅', ['朝の当駅始発の列車は10・11番線から発車。'], [['10,11', 'S', '', ''], ['12', '', '', '']]),
    ('Tobu.TobuSkytree.Nishiarai', 0): ('西新井駅', ['急行線を走る急行・区間急行・準急・区間準急と緩行線を走る普通', '!3\n|rowspan="4"'], [['3', '', FAST, ''], ['4', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Nishiarai', 1): ('西新井駅', ['急行線を走る急行・区間急行・準急・区間準急と緩行線を走る普通', '!6\n|style="text-align:center"|急行線'], [['6', '', FAST, ''], ['5', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Soka', 0): ('草加駅', ['!5\n|style="text-align:center" | 急行線'], [['5', '', FAST, ''], ['4', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Soka', 1): ('草加駅', ['!3\n|rowspan=2 style="text-align:center" | 緩行線'], [['2', '', FAST, ''], ['3', '', SLOW, '']]),
    ('Tobu.TobuSkytree.ShinKoshigaya', 0): ('新越谷駅', ['内側2線は緩行線、外側2線は急行線である', '春日部方面への準急・区間準急は当駅から各駅に停車する（北越谷までは複々線外側の急行線を走る）'], [['4', '', FAST, ''], ['3', '', SLOW, '']]),
    ('Tobu.TobuSkytree.ShinKoshigaya', 1): ('新越谷駅', ['内側2線は緩行線、外側2線は急行線である'], [['1', '', FAST, ''], ['2', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Koshigaya', 0): ('越谷駅', ['!2\n| style="text-align:center" rowspan="2" | 緩行線'], [['4', '', FAST, ''], ['3', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Koshigaya', 1): ('越谷駅', ['!2\n| style="text-align:center" rowspan="2" | 緩行線'], [['1', '', FAST, ''], ['2', '', SLOW, '']]),
    ('Tobu.TobuSkytree.KitaKoshigaya', 0): ('北越谷駅', ['準急・区間準急列車は急行線ホーム1・4番線へ発着する'], [['4', '', FAST, ''], ['3', '', SLOW, '']]),
    ('Tobu.TobuSkytree.KitaKoshigaya', 1): ('北越谷駅', ['準急・区間準急列車は急行線ホーム1・4番線へ発着する'], [['1', '', FAST, ''], ['2', '', SLOW, '']]),
    ('Tobu.TobuSkytree.Kasukabe', 0): ('春日部駅', ['4番線は主に下り列車の待避に使われる'], [['3', '', '', ''], ['4', 'P', '', '']]),
    ('Tobu.TobuSkytree.Kasukabe', 1): ('春日部駅', ['仮上りホームは、主に2番線からの発着となる'], [['2', '', '', ''], ['1', 'P', '', '']]),
    ('Tobu.TobuSkytree.Hikifune', 1): ('曳舟駅', ['|浅草方面への出発ホーム', '1・4番線は浅草駅発着列車'], [['4', '', '', ''], ['3', 'P', '', '']]),
    ('Tobu.TobuSkytreeBranch.Hikifune', 1): ('曳舟駅', ['2・3番線は半蔵門線・田園都市線直通列車が使用する'], [['3', '', '', '']]),
    # 青梅線・五日市線: từ 中央線 chạy thẳng vào sân 5・6 (một số 4); tàu xuất phát tại ga ở 1・2
    ('JR-East.Ome.Tachikawa', 0): ('立川駅', ['当駅止まり・折り返し列車が使用する', '|一部列車は4番線'], [['1,2', 'S', '', ''], ['4,5', 'SP', '', ''], ['5,6', '', '', ''], ['4', 'P', '', '']]),
    ('JR-East.ChuoRapid.Tachikawa', 1): ('立川駅', ['青梅線から中央線に直通する列車は、原則3番線に発着する', '|一部列車は5番線'], [['3,4', '', '', ''], ['5', 'P', '', ''], ['3', '', '', '青梅線'], ['4', 'P', '', '青梅線']]),
    # 湘南新宿ライン: từ 東海道線 (藤沢) vào sân 1・2, từ 横須賀線 (北鎌倉) vào sân 5〜7
    ('JR-East.ShonanShinjuku.Ofuna', 0): ('大船駅', ['それ以外の時間は2番線', '大半の列車が5番線を使用する'], [['2', '', '', '東海道線'], ['1', 'P', '', '東海道線'], ['5', '', '', '横須賀線'], ['6,7', 'P', '', '横須賀線']]),
    ('Odakyu.Odawara.ShinYurigaoka', 0): ('新百合ヶ丘駅', ['|主に下り各駅停車が待避に使用', '主に町田方面速達列車', '夜間の一部は3番ホーム', '一部の当駅始発と、'], [['1,2,3', 'S', '', ''], ['1,2', '', '各駅停車', ''], ['2', '', '快速急行/急行/通勤急行/準急/通勤準急/快速準急', ''], ['1,3', 'P', '快速急行/急行/通勤急行/準急/通勤準急/快速準急', ''], ['2', 'X', '', ''], ['3', 'XP', '', '']]),
    ('Odakyu.Odawara.ShinYurigaoka', 1): ('新百合ヶ丘駅', ['多摩線から小田原線への直通電車', '全ての快速急行が6番ホームを使用し', '上り5番ホームを使用し'], [['5', '', '', '多摩線'], ['6', '', '各駅停車/快速急行/通勤準急', ''], ['5', 'P', '各駅停車/快速急行/通勤準急', ''], ['5,6', '', '急行/準急/通勤急行', ''], ['5', 'X', '', '']]),
    ('Odakyu.Tama.ShinYurigaoka', 0): ('新百合ヶ丘駅', ['小田原線から直通してくる\'\'\'多摩線唐木田行き', '|当駅始発の各駅停車唐木田行が主に使用', '一部の唐木田行きも使用'], [['4', 'S', '', ''], ['3', 'SP', '', ''], ['3', '', '', ''], ['2', 'P', '', '']]),
    ('JR-East.JobanRapid.Ueno', 0): ('上野駅', ['中距離列車は主に10番線、快速電車は主に12番線を使用', '9番線は一部列車のみ'], [['6', '', '', '東京'], ['8', 'X', '', '東京'], ['10', 'S', '普通/特別快速', ''], ['9,11,12', 'SP', '普通/特別快速', ''], ['12', 'S', '快速', ''], ['9,10,11', 'SP', '快速', '']]),
    ('JR-East.Yokosuka.Shinagawa', 1): ('品川駅', ['平日朝夕の当駅始発の列車のみ14番線から発車。', 'それ以外の列車はすべて13番線から発車。'], [['14', 'S', '', ''], ['13', '', '', '']]),
    ('JR-East.JobanRapid.Shinagawa', 0): ('品川駅', ['|一部10番線。', '中距離列車は主に10番線。'], [['9', 'X', '', ''], ['10', 'XP', '', ''], ['10', '', '普通/特別快速', ''], ['11', 'P', '普通/特別快速', ''], ['10,11', '', '快速', '']]),
    # 武蔵野線: "基本的に海浜幕張方面からの列車が9番線、東京方面からの列車が10番線"; "基本的に東京方面への列車が11番線、海浜幕張方面への列車が12番線"
    ('JR-East.Musashino.NishiFunabashi', 1): ('西船橋駅', ['基本的に海浜幕張方面からの列車が9番線、東京方面からの列車が10番線'], [['9', '', '', '海浜幕張'], ['10', '', '', '東京'], ['11,12', 'P', '', '海浜幕張・東京'], ['9,10', '', '', ''], ['11,12', 'P', '', '']]),
    ('JR-East.KeiyoFutamataBranch.NishiFunabashi', 1): ('西船橋駅', ['基本的に東京方面への列車が11番線、海浜幕張方面への列車が12番線'], [['11', '', '', ''], ['9,10', 'P', '', '']]),
    ('JR-East.KeiyoKoyaBranch.NishiFunabashi', 0): ('西船橋駅', ['基本的に東京方面への列車が11番線、海浜幕張方面への列車が12番線'], [['12', '', '', ''], ['9,10', 'P', '', '']]),
}
# Sân mà tàu HẾT Ở GA NÀY vào (bảng のりば chỉ nói sân lên tàu), khi bài ghi rõ: {(ga×tuyến, hướng): (bài, câu mốc, [sân])}
ENDS = {
    ('JR-East.Yamanote.Osaki', 0): ('大崎駅', '!4\n|当駅始発・当駅止まり', ['4']), ('JR-East.Yamanote.Osaki', 1): ('大崎駅', '!2\n|当駅始発・当駅止まり', ['2']),
    ('JR-East.KeihinTohokuNegishi.Kamata', 0): ('蒲田駅', '南行の当駅止まり到着時降車専用ホームとして使用', ['2']),
    ('Tobu.TobuSkytree.KitaSenju', 0): ('北千住駅', '当駅始発・当駅止まりの列車も原則として2・3番線を使用する', ['2']),
    ('TokyoMetro.Chiyoda.YoyogiUehara', 1): ('代々木上原駅', '千代田線の代々木上原止まりの折返し列車は、2番ホームで乗客を降ろした後', ['2']),
}
def plain(c):
    """Bỏ chú thích {{Efn|…}} còn sót trong ô (chú thích ở ô 内房線 của ga 千葉 có nhắc 外房線, làm nhận nhầm tuyến)."""
    while True:
        t = re.sub(r'\{\{[^{}]*\}\}', '', c)
        if t == c: return t
        c = t

def read_page(title):
    """Mọi dòng của các bảng のりば hiện hành trong một bài (bỏ bảng xe buýt, bảng lịch sử)."""
    x = wiki.load(title)['text']; rows = []; old = []
    for s, e, tx, dep in tables(x):
        try: g = grid(tx)
        except Exception: continue
        if not g or len(g) < 2: continue
        hi = next((i for i, r in enumerate(g[:3]) if any(re.search(r'番線|ホーム|番号|のりば|乗り場', str(c)) for c in r[:3]) and any(re.search(r'行先|方面|行き先|^方向$|^(主な)?(列車)?種別$', str(c)) for c in r)), None)
        if hi is None: continue
        H = [str(c) for c in g[hi]]
        if any(re.search(r'運行事業者|系統|停留所|曲名|経由地|運行会社|営業所|着発|運転番線', c) for c in H): continue
        def col(*rx):
            for r in rx:
                for i, c in enumerate(H):
                    if re.search(r, c): return i
            return None
        cc = [i for i, c in enumerate(H) if re.search('番線|番号|ホーム|のりば|乗り場', c)]
        cn = max(cc, key=lambda i: (sum(bool(nums(str(r[i]))) for r in g[hi+1:] if i < len(r)), bool(re.search('営業|乗車', H[i])), -i)); cl = col('路線'); cd = col('^方向'); cg = [i for i, c in enumerate(H) if re.search('行先|方面|行き先', c)]
        if not cg and cd is not None: cg = [cd]
        co = col('事業者', '会社'); cb = col('備考'); ct = col('種別', '列車')
        ch = [m for m in re.finditer(r'^(=+)\s*(.*?)\s*=+\s*$', x[:s], re.M)]; ctx = []; lv = 99
        for m in reversed(ch):
            if len(m[1]) < lv: lv = len(m[1]); ctx.append(strip(m[2]))
        ctx = ' '.join(ctx[:4]); lead = re.sub(r'\s+', ' ', strip(x[max(ch[-1].end() if ch else 0, s-400):s]))[-160:]   # câu ngay trước bảng
        if ctx.startswith('のりば '): ctx = ctx.replace('変遷', '')
        if re.search(r'バス|かつて|過去|廃止|19\d\d年|開業時|変遷|変化|計画|移設前|移転前|工事前|切替前|切り替え前|以前|時代|\d年.*まで|旧駅|旧ホーム|当時', ctx) or \
           re.search(r'(までは|当時|以前は|かつては)[^。]{0,40}(以下|次|下記)|(以下|次|下記)の.{0,10}(であった|だった)', lead): old.append((ctx[:60], lead[-110:])); continue   # vd 北千住 改良工事以前, 小田原 "2006年3月までは、以下の通りであった"
        area = ''
        for r in g[hi+1:]:
            one = {re.sub(r'\s+', ' ', strip(str(c))) for c in r if str(c).strip()}   # dòng nguyên hàng: "地下ホーム", "京葉地下ホーム"… = khu sân
            if len(one) == 1 and len(r) > 1 and not nums(next(iter(one))) and re.search(r'(ホーム|のりば)$', next(iter(one))): area = re.sub(r'^(在来線|JR線|JR東日本)\s*', '', next(iter(one)))[:16]; area = '' if area == 'ホーム' else area; continue
            r = [re.sub(r'\{\{[Uu]nbulleted ?list\s*\|(.*?)\}\}', lambda m: m[1].replace('|', '/'), str(c), flags=re.S) for c in r] + [''] * (len(H) - len(r)); n = nums(r[cn])
            if not n or re.search('新幹線|団体・臨時', ' '.join(r)) or any(re.match(r'\s*[（(]?(未使用|使用停止)', c) for c in r[1:]) or (cg and re.search('^[（(]?降車', r[cg[0]].strip())) or (ct is not None and re.search('^[（(]?降車', r[ct].strip())): continue
            L = r[cl] if cl is not None else ''; D = r[cd] if cd is not None else ''; G = ' '.join(r[i] for i in cg); O = r[co] if co is not None else ''; B = r[cb] if cb is not None else ''; T = r[ct] if ct is not None else ''
            L, D, G, O, B, T = (unicodedata.normalize('NFKC', v) for v in (*map(plain, (L, D, G, O)), B, T))
            if re.fullmatch(r'\s*\(.*\)\s*', G, re.S) or re.fullmatch(r'\s*\(.*\)\s*', T, re.S): continue   # (臨時ホーム), (…降車ホーム), (定期列車の発着無し)
            rows.append(dict(n=n, L=L, D=D, G=G, O=O, B=B, T=T, A=area, ctx=ctx, haveL=cl is not None))
    return title, rows, old

def main():
    R = pickle.load(open(os.path.join(WORK, 'reach.pkl'), 'rb')); reach, starts, stn, RK = R['reach'], R['starts'], R['station'], R['rank']
    db = dbm.connect()
    sname = {i: M.key(n) for i, n in db.execute('SELECT id,name_ja FROM station')}
    lname = {l: re.sub(r'<.*?>', '', r['title']['ja']) for l, r in M.RAIL.items()}
    line_st = defaultdict(set)
    for s, i in stn.items(): line_st[M.line_of(s)].add(i)
    art = defaultdict(list)
    for s in stn: art[(wiki.first(M.articles(s)) or {}).get('title')].append(s)
    # tàu qua (ga×tuyến, hướng) đã đi qua những ga nào, tuyến nào, và ga dừng ngay trước là ga nào
    past = defaultdict(set)
    for ev, dirs in R['pats']:
        for i in range(1, len(ev)):
            q = i - 1
            while q >= 0 and stn[ev[q]] == stn[ev[i]]: q -= 1
            if q >= 0: past[(ev[i], dirs[i])].add((ev[:q + 1], stn[ev[q]]))
    ids = defaultdict(set)
    for i, k in sname.items(): ids[k].add(i)
    def came(e, d, text):
        """Ga dừng ngay trước của những chuyến "đến từ …"; [] = không hiểu chữ, None = hiểu nhưng không chuyến nào như vậy qua đây."""
        Ls, Ts = set(), set()
        for t in re.split(r'[・、,/\s■□()]+', re.sub(r'方面', ' ', text)):
            if not t: continue
            if M.key(t) in ids: Ts |= ids[M.key(t)]; continue
            if t in OPLINE: Ls |= {l for l in line_st if l.startswith(OPLINE[t])}; continue
            if t.endswith('線') or t.endswith('ライン'): Ls |= {l for l in line_st if re.search(LN.get(l) or re.escape(lname[l].split('(')[0]), t)}
        if not Ls and not Ts: return []
        hit = {p for ev, p in past[(e, d)] if (not Ls or any(M.line_of(s) in Ls for s in ev)) and (not Ts or any(stn[s] in Ts for s in ev))}
        return sorted(hit) or None
    out = {}; log = Counter(); bad = []
    titles = [t for t in art if t]
    with multiprocessing.Pool(min(4, os.cpu_count() or 1)) as pool: pages = pool.map(read_page, titles, chunksize=40)
    for title, rows, old in pages:
        ents = art[title]
        for c, l in old: log['bảng cũ/xe buýt'] += 1; os.environ.get('DBG') and print('BỎ', title, '|', c, '|', l)
        if not rows: log['bài không có bảng'] += 1; continue
        ops = {M.op_of(e) for e in ents}
        for r in rows:
            zone = [o for o in ops if o in OPN and re.search(OPN[o], r['O'] or '')] or [o for o in ops if o in OPN and re.search(OPN[o], r['ctx'])]
            cand = [e for e in ents if not zone or M.op_of(e) in zone]
            Lc = re.sub(r'/(?=（)', '', r['L'].replace('(', '（').replace(')', '）')); only = re.fullmatch(r'[\s■□]*上野東京ライン\s*（(.*線.*)）\s*', Lc, re.S); Lc = only[1] if only else Lc   # 品川: "上野東京ライン(宇都宮・高崎線)" không phải sân của 常磐線
            r['B'] = r['B'].replace(re.sub(r'駅.*', '', title) + '駅始発', '当駅始発').replace('両毛・上越線', '両毛線・上越線')
            hit = [e for e in cand if Lc and re.search(LN.get(M.line_of(e)) or re.escape(lname[M.line_of(e)].split('(')[0]), Lc)]
            if not hit and Lc: # tên tuyến ở nhà ga chung (vd 京王 ghi 都営新宿線) → thử mọi ga×tuyến trong bài
                hit = [e for e in ents if re.search(LN.get(M.line_of(e)) or re.escape(lname[M.line_of(e)].split('(')[0]), Lc)]
            SP = r'特急|新幹線|エクスプレス|ライナー'
            kinds = [k for k in re.split(r'[/・\s]+', re.sub(r'[■□]', '', r['T'])) if k]
            special = (all(re.search(SP, k) for k in kinds) if kinds else bool(re.search(SP, Lc))) and not re.search(r'日暮里・舎人|つくばエクスプレス', Lc)
            if not hit:
                if r['haveL'] and Lc and not special and len({M.line_of(e) for e in cand}) > 1: bad.append((title, r['n'], r['L'], r['G'][:30])); log['không rõ tuyến'] += 1; continue
                # bảng không ghi tuyến: dùng tên tuyến ở đề mục ("京王電鉄（京王線）") nếu có
                hit = [e for e in cand if re.search(LN.get(M.line_of(e)) or re.escape(lname[M.line_of(e)].split('(')[0]), r['ctx'])] or cand
            # nơi chỉ tới được sau khi đổi tàu thì không dùng để đoán hướng: "都庁前・(都庁前のりかえ)六本木・光が丘" → 都庁前; "横浜・湘南台(二俣川のりかえ)" → 横浜
            r['G'] = re.sub(r'[^・/、()]+\([^()]*(?:のりかえ|乗り?換え?)[^()]*\)', ' ', re.sub(r'(?:(?<=[・/、])|^)\([^()]*(?:のりかえ|乗り?換え?)[^()]*\).*', ' ', r['G'], flags=re.S))
            toks = [M.key(t) for t in re.split(r'[・、,/／\s()（）「」]+', re.sub(r'(方面|行き|ゆき|行|始発|経由|直通|ほか|など|のりかえ|からの.*|[^・、,/\\s]{1,9}線(?=[^・、,/\\s方]))', ' ', r['G']).replace('･', '・'))]
            toks = [t for t in toks if len(t) >= 1 and not re.fullmatch(TYPEW, t)]
            whole = [M.key(t) for t in re.split(r'[、,/／\s()（）「」]+', re.sub(r'(方面|行き|行)', ' ', r['G']))]  # tên có dấu ・ (元町・中華街)
            for t in re.split(r'[、,/／\s()（）「」]+', re.sub(r'(方面|行き|行)', ' ', r['G'])):   # 芳賀・高根沢工業団地 là một ga, đừng tách thành 芳賀 (khớp nhầm 芳賀台)
                if '・' in t and M.key(t) in ids: toks = [x for x in toks if x not in {M.key(y) for y in t.split('・')}]
            for e in hit:
                sc = []
                for d in (0, 1):
                    q = reach.get((e, d), {}); nm = {sname[i]: i for i in q}
                    lines = {l for l in line_st if any(i in q for i in list(line_st[l]))}
                    m = set(); miss = 0
                    for t in dict.fromkeys(toks + whole):
                        if t in nm: m.add(nm[t]); continue
                        pf = [i for k, i in nm.items() if len(t) >= 2 and k.startswith(t)]
                        if pf: m.update(pf[:3]); continue
                        ln = [l for l in lines if len(t) >= 3 and t.endswith('線') and re.search(re.escape(t.rstrip('線')), lname[l])]
                        if ln: m.update(i for l in ln for i in line_st[l] if i in q); continue
                        miss += 1
                    if r['D']:
                        rl = M.RAIL[M.line_of(e)]; dn = DIRJA.get(rl.get('ascending' if d == 0 else 'descending'), '')
                        ds = 1 if dn and dn in r['D'] else 0
                    else: ds = 0
                    sc.append((len(m), ds, m, len(q), sum(RK.get((e, d), {}).get(i, 99) for i in m) / len(m) if m else 99))
                if not sc[0][3] and not sc[1][3]: continue
                if sc[0][0] == sc[1][0]:
                    if sc[0][1] == sc[1][1] and sc[0][0] and abs(sc[0][4] - sc[1][4]) >= 2: d = 0 if sc[0][4] < sc[1][4] else 1
                    elif sc[0][1] == sc[1][1]:
                        # ga cuối: chỉ một hướng có tàu đi
                        live = [d for d in (0, 1) if sc[d][3]]
                        if special and sc[0][0] == 0 and not r['T']: continue
                        if len(live) != 1: log['không rõ hướng'] += 1; bad.append((title, r['n'], r['L'], r['D'], r['G'][:30], e)); continue
                        if sc[0][0] == 0 and toks: log['nơi đến không có trong giờ tàu'] += 1; continue   # vd sân 身延線 ở 甲府, sân đi 郡山 ở 黒磯
                        d = live[0]
                    else: d = 0 if sc[0][1] > sc[1][1] else 1
                else: d = 0 if sc[0][0] > sc[1][0] else 1
                both = bool(re.search(r'上り.*下り|下り.*上り|内回り.*外回り|外回り.*内回り', r['D'], re.S)) and sc[0][0] and sc[1][0]   # 水海道: "上り・下り" chung một sân
                if not sc[d][3]: continue
                if re.fullmatch(r'(?:早朝の)?\S+方面の回送に使用', r['B'].strip()): continue   # 曳舟 sân 4 của 亀戸線: chỉ tàu chạy rỗng
                n0, src, extra, B = refine(r['n'], r['B']); x = 'X' if special else ''
                fl = flags(B, any(z is not r and z['L'] == r['L'] and re.match(r'普通|一般|各駅停車', z['B'].strip()) for z in rows)); fl = ''.join(c for c in 'SXP' if c in fl + x)
                rows_ = [(n0, fl, src)] + [(a, ''.join(c for c in 'SXP' if c in f + x), w or ('' if 'S' in f else src)) for a, f, w in extra]   # sân phụ của "tàu đến từ X" cũng chỉ dành cho tàu từ X
                if not n0: rows_ = rows_[1:]
                for d, (a, f, w) in [(q, z) for q in ((0, 1) if both else (d,)) for z in rows_]:
                    v = came(e, d, w) if w else []
                    if v is None: log['bỏ: tàu từ nơi đó không qua đây'] += 1; continue   # vd sân của tàu từ 常磐線 không phải sân của tàu 宇都宮線
                    if v: log['biết tàu đến từ đâu'] += 1
                    out.setdefault(e, []).append([d, a, sorted(sc[d][2]), f, re.sub(r'\s+', ' ', r['T'])[:60], r['A'], v])
                log['dòng dùng được'] += 1; log['đọc được ghi chú'] += bool(extra)
    # gộp dòng giống nhau
    res = {}
    for e, v in sorted(out.items()):
        k = {}
        for d, n, m, fl, ty, ar, fr in v:
            q = k.setdefault((d, tuple(n), fl, ty, ar, tuple(fr)), set()); q.update(m)
        res[e] = [[d, list(n), sorted(m), fl, ty, ar, list(fr)] for (d, n, fl, ty, ar, fr), m in k.items()]
        for r in res[e]:
            while len(r) > 5 and not r[-1]: r.pop()
    # hai ga có bảng kẻ theo loại tàu, máy không đọc được: chép tay từ đúng bảng đó (mục "のりば" của bài), kèm câu mốc để biết khi bảng đổi
    for e, (t, mark, rs) in BY_TYPE.items():
        assert mark in wiki.load(t)['text'], f'bảng ở bài {t} đã đổi, xem lại BY_TYPE'
        res[e] = [r for r in res.get(e, []) if r[0] != rs[0][0]] + [list(r) for r in rs]
    for (e, d), (t, marks, rs) in HAND.items():
        x = wiki.load(t)['text']; x_ = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', x)
        for m in marks: assert m in x or m in x_, f'câu mốc ở bài {t} không còn: {m}; xem lại HAND'
        new = []
        for n, f, ty, w in rs:
            v = came(e, d, w) if w else []
            if v is None or w and not v: log['HAND: không chuyến nào từ đó'] += 1; print('HAND bỏ', e, d, n, w); continue
            new.append([d, n.split(','), [], f, ty] + ([''] + [v] if v else []))
        ar = {r[5] for r in res.get(e, []) if r[0] == d and len(r) > 5 and r[5]}
        if len(ar) == 1:
            for r in new: r[5:6] = [next(iter(ar))]
        res[e] = [r for r in res.get(e, []) if r[0] != d] + new
    for (e, d), (t, mark, a) in ENDS.items():
        x = wiki.load(t)['text']; assert mark in x or mark in re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', x), f'câu mốc ở bài {t} không còn: {mark}; xem lại ENDS'
        res.setdefault(e, []).append([d, a, [], 'E', ''])
    rev = {t: [wiki.load(t)['rev'], wiki.load(t)['ts'][:10]] for t in art if t}
    json.dump(dict(rows=res, art={e: t for t, v in art.items() if t for e in v}, rev=rev), open(os.path.join(FACTS, 'platforms_wiki.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    need = [k for k in reach]; have = {(e, r[0]) for e, v in res.items() for r in v}
    print(log); print('nút hướng có tàu', len(need), 'có số sân', sum(k in have for k in need), 'không có bài', len(art[None]), art[None][:10])
    print(len(bad), bad[:int(sys.argv[1]) if len(sys.argv) > 1 else 25])
if __name__ == '__main__': main()
