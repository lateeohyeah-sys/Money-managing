#!/usr/bin/env python3
"""Overture Maps (places) + OpenStreetMap (khu vực, toà nhà có tên) → chỉ mục địa điểm tìm được ngay trên điện thoại.

  data/poi/s/XXX.bin.gz   mảnh theo hai chữ đầu của tên (tìm theo tên)
  data/poi/n/A_B.bin.gz   mảnh theo ô ~5,5 km (tìm loại địa điểm gần một điểm)
  data/towns.bin.gz       quận/thành phố + tới từng 丁目
  data/places.json        số liệu + bí danh thương hiệu
Mỗi bản ghi: tên, toạ độ (sai số ~2 m), nhóm, độ nổi bật. Không chứa đánh giá hay giờ mở cửa.
"""
import gzip, json, os, re, struct, sys, time
from collections import Counter, defaultdict
from multiprocessing import Pool
import numpy as np, pyarrow.parquet as pq
from lib.paths import DATA, OVERTURE, WORK
from lib.text import key, hash_of
from facts.landmarks import LANDMARKS
import sqlite3

NS = 1536                                     # số mảnh theo tên
LA0, LA1, LO0, LO1 = 34.4, 37.3, 138.2, 141.1 # khung lượng tử toạ độ (16 bit)
CLA, CLO = .05, .0625                         # cỡ ô "gần đây"
CATS = ['other','restaurant','cafe','bar','fastfood','convenience','supermarket','drugstore','mall','fashion','electronics','books','home','discount','shop','hotel','hospital','clinic','school','university','preschool','gov','post','bank','police','library','museum','park','temple','shrine','church','landmark','themepark','stadium','gym','cinema','play','onsen','office','transport','beauty','service','embassy','nature','auto','event']
CI = {c: i for i, c in enumerate(CATS)}
NEAR = 'cafe fastfood convenience supermarket drugstore mall electronics books home discount hotel hospital clinic university gov post bank police library museum park temple shrine church landmark themepark stadium gym cinema play onsen embassy restaurant'.split()
P = {}   # taxonomy.primary (ưu tiên) → nhóm
def put(cat, s):
    for x in s.split(): P[x] = cat
put('fastfood', 'fast_food_restaurant burger_restaurant donut_shop chicken_restaurant'); put('cafe', 'cafe coffee_shop tea_room bubble_tea_shop dessert_shop bakery ice_cream_shop smoothie_juice_bar internet_cafe'); put('convenience', 'convenience_store')
put('supermarket', 'grocery_store supermarket organic_grocery_store warehouse_club_store farmers_market superstore'); put('drugstore', 'pharmacy drugstore'); put('mall', 'shopping_mall department_store'); put('discount', 'discount_store')
put('hotel', 'hotel hostel motel inn resort bed_and_breakfast lodge lodging'); put('hospital', 'hospital childrens_hospital'); put('shrine', 'shrine'); put('temple', 'buddhist_place_of_worship'); put('church', 'christian_place_of_worship place_of_worship muslim_place_of_worship hindu_place_of_worship jewish_place_of_worship')
put('university', 'college_university'); put('school', 'elementary_school middle_school high_school school private_school education educational_facility campus_building language_school vocational_and_technical_school'); put('preschool', 'preschool day_care_preschool child_care_and_day_care kindergarten')
put('gov', 'government_office town_hall government_department courthouse community_center public_health_clinic civic_center'); put('post', 'post_office'); put('bank', 'bank bank_or_credit_union credit_union'); put('police', 'police_station fire_station'); put('library', 'library'); put('embassy', 'embassy')
put('museum', 'museum history_museum art_museum science_museum planetarium art_gallery'); put('park', 'park playground dog_park national_park garden botanical_garden public_plaza nature_reserve campground'); put('landmark', 'historic_site monument sculpture_statue castle fort lighthouse religious_landmark cultural_center pier')
put('themepark', 'amusement_park zoo aquarium water_park amusement_attraction animal_attraction'); put('stadium', 'stadium_arena baseball_stadium soccer_stadium race_track tennis_court soccer_field baseball_field sport_field golf_course driving_range ski_resort skate_park skating_rink swimming_pool'); put('cinema', 'movie_theater theatre_venue music_venue jazz_and_blues_venue auditorium performing_arts_venue event_venue')
put('play', 'karaoke_venue arcade bowling_alley casino betting_center'); put('onsen', 'onsen hot_springs'); put('electronics', 'electronics_store computer_store camera_and_photography_store appliance_store mobile_phone_store'); put('books', 'bookstore used_bookstore'); put('home', 'furniture_store home_improvement_store hardware_store home_goods_store nursery_and_gardening_store')
put('transport', 'airport bus_station marina ferry_service taxi_service car_rental_service'); put('nature', 'mountain beach lake waterfall forest hiking_trail island valley'); put('gym', 'gym yoga_studio pilates_studio')
B = {}
def putb(cat, s):
    for x in s.split(): B[x] = cat
putb('restaurant', 'restaurant casual_eatery food_court food_truck_stand food_and_drink food_service'); putb('bar', 'bar lounge nightlife_venue dance_club alcoholic_beverage_venue brewery winery distillery'); putb('cafe', 'non_alcoholic_beverage_venue')
putb('fashion', 'fashion_and_apparel_store'); putb('home', 'hardware_home_and_garden_store'); putb('shop', 'shopping food_and_beverage_store sporting_goods_store flowers_and_gifts_store arts_crafts_and_hobby_store second_hand_store books_music_and_video_store personal_care_and_beauty_store toys_and_games_store specialty_store animal_and_pet_store market musical_instrument_and_pro_audio_store office_supply_store farm wholesaler')
putb('clinic', 'dental_clinic health_care specialized_health_care surgery outpatient_care_facility vision_or_eye_care_clinic primary_care_or_general_clinic pediatric_clinic reproductive_perinatal_and_womens_care physical_medicine_and_rehabilitation behavioral_or_mental_health_clinic specialty_hospital medical_service diagnostics_imaging_or_lab_service specialized_medical_facility complementary_and_alternative_medicine emergency_department')
putb('school', 'specialty_school tutoring_service place_of_learning educational_service'); putb('beauty', 'personal_or_beauty_service wellness_service'); putb('gym', 'fitness_studio sport_or_fitness_facility sport_or_recreation_club sports_and_recreation'); putb('play', 'gaming_venue arts_and_entertainment'); putb('auto', 'auto_dealer automotive_service gas_station fueling_station vehicle_parts_store vehicle_dealer vehicle_service')
putb('office', 'corporate_or_business_office professional_service manufacturer financial_service real_estate_service building_or_construction_service supplier_or_distributor media_service design_service attorney_or_law_firm legal_service b2b_service technical_service research_institute b2b_office_and_professional_service b2b_transportation_and_storage_service b2b_industrial_and_machine_service labor_union civic_organization political_organization')
putb('gov', 'community_and_government social_or_community_service public_utility'); putb('service', 'home_service event_or_party_service shipping_or_delivery_service family_service animal_or_pet_service storage_facility travel_service laundry_service printing_service senior_living_facility rental_service'); putb('transport', 'travel_and_transportation public_transit_facility_or_service air_transport_facility_or_service')
putb('hotel', 'private_lodging condominium'); putb('church', 'religious_organization'); putb('landmark', 'memorial_site military_site science_attraction')
SKIP = set('atm rental_kiosk photo_booth_rental package_locker parking bridge bike_parking geographic_entities lottery_vendor river canal land_feature street_art public_fountain public_restroom ev_charging_station train_station metro_station railroad_freight rail_facility_or_service cemetery logging_service recreational_trail_or_path adult_entertainment_venue bus_station'.split())
W = dict(landmark=5, themepark=8, mall=7, museum=5, stadium=5, hospital=4, university=6, transport=2, embassy=7, gov=4, park=3, hotel=4, shrine=3, temple=3, cinema=4, library=3, onsen=3, nature=3, supermarket=3, electronics=3, discount=3, post=2, school=2, police=2, church=2, convenience=2, cafe=2, fastfood=2, drugstore=2, bank=2, home=2, books=2)
CORP = re.compile(r'^(株式会社|有限会社|合同会社|一般社団法人|一般財団法人|公益財団法人|公益社団法人|特定非営利活動法人|npo法人|医療法人社団|医療法人財団|医療法人|社会福祉法人|学校法人|宗教法人|独立行政法人|\(株\)|\(有\)|㈱|㈲)\s*|\s*(株式会社|有限会社|\(株\)|\(有\)|㈱|㈲)$', re.I)
BRANCH = re.compile(r'(店|支店|本店|営業所|出張所|支社|支部|事業所|支所|分店|号店|店舗|前|内|ビル|マンション|駐車場|工場|教室|校|園|院)$')
GEN = re.compile(r'^[0-9a-z]{1,3}$')
SPLIT = re.compile(r"[\s\u3000／/・･（）()「」『』【】〈〉《》＜＞<>\[\]［］|｜,，、。!！?？:：;；~～〜\-‐−–—_＿＠@&＆＋+*＊★☆♪■◆●]+")
def cls(c):
    u = ord(c)
    if 0x30a1 <= u <= 0x30fc: return 'k'
    if 0x3041 <= u <= 0x3096: return 'h'
    if 0x3400 <= u <= 0x9fff or u == 0x3005: return 'j'
    if c.isascii() and c.isalnum(): return 'a'
    return 'o'
SUPER = re.compile(r'スーパー|マルエツ|ダイエー|西友|ライフ|オーケー|サミット|イオン|イトーヨーカドー|業務スーパー|まいばすけっと|東武ストア|いなげや|ヤオコー|ベルク|コモディイイダ|ロピア|オオゼキ|三徳|成城石井|伊勢丹|東急ストア|京王ストア|Odakyu|小田急OX|相鉄ローゼン|そうてつローゼン|カスミ|マミーマート|Big-?A|ビッグ・?エー|コストコ|Costco|ハナマサ|文化堂|マルダイ|ワイズマート|ベルクス|食品館|フジマート|とりせん|ヨーク|たいらや|オータニ|かましん|フレッセイ|エコス|タイヨー|ランドローム|せんどう|与野フード|マルフジ|富士ガーデン|フードワン|三和|ユーコープ|コープ|COOP|生協|グルメシティ|マックスバリュ|MaxValu|アコレ|ザ・ガーデン|紀ノ国屋|KINOKUNIYA|フーディアム|foodium|リンコス|プレッセ|Precce|グランマート|ピアゴ|アオキスーパー|ジャパンミート|生鮮市場|アブアブ赤札堂|赤札堂|赤チャン|食鮮館|サンベルクス|セイフー|トライアル|TRIAL|ラ・ムー|オリンピック|Olympic|市場|マーケット|supermarket|grocer|mart', re.I)
HOSP = re.compile(r'病院|医療センター|医療機構|Hospital|Medical Center|hospital|Bệnh viện', re.I)
UNI = re.compile(r'大学|University|College|Univ', re.I); CRAM = re.compile(r'大学(受験|予備|前)|予備校|塾')
def fix(c, n):
    if c == 'supermarket' and not SUPER.search(n): return 'shop'
    if c == 'hospital' and (not HOSP.search(n) or re.search('動物|ペット|どうぶつ|Animal', n)): return 'clinic' if not re.search('動物|ペット|どうぶつ|Animal', n) else 'service'
    if c == 'university' and (not UNI.search(n) or CRAM.search(n)): return 'school'
    if c in ('restaurant', 'cafe', 'bar', 'shop', 'fashion') and re.search('学校|学院$|幼稚園|保育園', n): return 'school'
    if c in ('temple', 'church') and re.search('神社|稲荷|天満宮|八幡宮|神宮|大社|権現|Shrine', n): return 'shrine'
    if c == 'church' and re.search('寺$|院$|不動|観音|大師|Temple', n): return 'temple'
    return c
# OpenStreetMap (qua Overture): nhóm theo (subtype, class); None = bỏ
LU = {'park': 'park', 'education': 'school', 'residential': 'other', 'recreation': 'stadium', 'developed': 'office', 'medical': 'hospital', 'entertainment': 'themepark', 'religious': 'temple', 'horticulture': 'park', 'pedestrian': 'landmark', 'campground': 'park', 'protected': 'nature', 'military': 'gov', 'transportation': 'transport'}
LC = {'university': 'university', 'college': 'school', 'kindergarten': 'preschool', 'playground': 'park', 'recreation_ground': 'park', 'golf_course': 'stadium', 'retail': 'shop', 'commercial': 'office', 'doctors': 'clinic', 'clinic': 'clinic', 'marina': 'transport', 'resort': 'hotel', 'winter_sports': 'stadium'}
LS = {'tee', 'green', 'fairway', 'rough', 'grass', 'garages', 'brownfield', 'greenfield', 'construction', 'cemetery', 'grave_yard', 'farmland', 'farmyard', 'meadow', 'orchard', 'flowerbed', 'landfill', 'quarry', 'pitch', 'track', 'connection', 'downhill', 'playground_x', 'allotments', 'greenhouse_horticulture', 'vineyard', 'railway', 'snow_park', 'ski_jump', 'plant_nursery'}
BC = {'retail': 'shop', 'supermarket': 'supermarket', 'hotel': 'hotel', 'office': 'office', 'commercial': 'office', 'hospital': 'hospital', 'school': 'school', 'university': 'university', 'college': 'school', 'kindergarten': 'preschool', 'library': 'library', 'post_office': 'post', 'temple': 'temple', 'shrine': 'shrine', 'church': 'church', 'chapel': 'church', 'government': 'gov', 'public': 'gov', 'civic': 'gov', 'fire_station': 'police', 'sports_hall': 'gym', 'sports_centre': 'gym', 'stadium': 'stadium'}
BS = {'commercial': 'office', 'civic': 'gov', 'religious': 'temple', 'medical': 'hospital', 'entertainment': 'landmark', 'education': 'school', 'industrial': 'office'}
DULL = re.compile(r'^([A-ZＡ-Ｚa-z0-9０-９一二三四五六七八九十東西南北新旧本別中]{0,3}(号館|棟|館|校舎|体育館|倉庫|事務所|管理棟|トイレ|便所|寮|車庫|受付|売店|便所|プール|格納庫|守衛所|講堂|食堂|駐車場|駐輪場|立体駐車場|公衆便所|公衆トイレ|社務所|本堂|本殿|拝殿|庫裏|庫裡|客殿|山門|鐘楼|鐘楼堂|手水舎|神楽殿|幣殿|宝物館|書院|武道場|武道館|柔剣道場|部室|部室棟|クラブハウス|集会所|集会室|管理事務所|守衛室|詰所|待合室|工場|実習棟|特別教室棟|給食室|給食棟|機械室|電気室|ポンプ室|ポンプ場|研究棟|実験棟|図書館|会館|病棟|外来棟|診療棟))$')
PLACES = None
HERE = os.path.dirname(os.path.abspath(__file__))
def init(pl):
    global PLACES; PLACES = pl
def tokens(name):
    """[(vị trí, khoá)] — đầu tên, sau dấu cách/ngoặc, chỗ đổi loại chữ sang Katakana/chữ Latin/Kanji, sau tên vùng đứng đầu."""
    out = [(0, key(name))]; pos = {0}
    for m in SPLIT.finditer(name):
        if m.end() < len(name): pos.add(m.end())
    for i in range(2, len(name) - 1):
        a, b = cls(name[i-1]), cls(name[i])
        if a != b and ((b == 'k' and a in 'jha') or (b == 'a' and a in 'jkh') or (b == 'j' and a in 'ka')): pos.add(i)
    for n in range(min(6, len(name) - 2), 1, -1):
        if name[:n] in PLACES: pos.add(n); break
    for p in sorted(pos):
        if p == 0: continue
        r = name[p:]; k = key(r)
        if len(k) < 2 or GEN.match(k): continue
        head = SPLIT.split(r)[0]
        if BRANCH.search(head) and len(head) <= 9: continue
        out.append((min(p, 255), k))
    return out
def work(rows):
    res = []
    for (i, name) in rows:
        n = CORP.sub('', name.replace('\n', ' ').strip()).strip() or name.strip()
        n = re.sub(r'\s+', ' ', n)[:64].strip(); k = key(n)
        if len(k) < 2 or k.isdigit(): continue
        res.append((i, n, tokens(n)))
    return res

def main():
    t0 = time.time(); db = sqlite3.connect(os.path.join(WORK, 'dungtau.sqlite'))
    st = np.array(db.execute('SELECT lat,lon FROM station').fetchall())
    t = pq.read_table(os.path.join(OVERTURE, 'places.parquet'), columns=['names', 'brand', 'basic_category', 'taxonomy', 'confidence', 'operating_status', 'sources', 'bbox'])
    n0 = t.num_rows; bb = t['bbox'].combine_chunks(); lon = bb.field('xmin').to_numpy(); lat = bb.field('ymin').to_numpy(); conf = np.nan_to_num(t['confidence'].to_numpy(), nan=.5)
    import pyarrow.compute as pc
    name = pc.struct_field(t['names'], 'primary').to_pylist(); prim = pc.struct_field(t['taxonomy'], 'primary').to_pylist(); basic = t['basic_category'].to_pylist(); status = t['operating_status'].to_pylist()
    src = t['sources'].combine_chunks(); so = src.offsets.to_numpy(); ds = src.values.field('dataset').to_pylist(); 
    # khoảng cách tới ga gần nhất (lọc vùng ngoài Kantō)
    G = set(); [G.add((int(a // .06) + i, int(b // .07) + j)) for a, b in st for i in (-1, 0, 1) for j in (-1, 0, 1)]
    cell = [(int(a // .06), int(b // .07)) in G for a, b in zip(lat, lon)]
    pre = json.load(open(os.path.join(WORK, 'pref_grid.json'))) if os.path.exists(os.path.join(WORK, 'pref_grid.json')) else None
    rows = []; cat = np.zeros(n0, 'u1'); drop = Counter()
    for i in range(n0):
        p, b = prim[i], basic[i]
        if p in SKIP or b in SKIP: drop['không phải nơi để tới (ATM, máy bán hàng, bãi đỗ…)'] += 1; continue
        if not name[i]: drop['không tên'] += 1; continue
        if status[i] == 'permanently_closed' or conf[i] < .45: drop['độ tin cậy thấp / đã đóng'] += 1; continue
        if not cell[i]: drop['xa mọi ga'] += 1; continue
        c = P.get(p) or B.get(b)
        if c is None:
            if p is None and conf[i] < .7: drop['không rõ loại, tin cậy thấp'] += 1; continue
            c = 'other'
        cat[i] = CI[fix(c, name[i])]; rows.append((i, name[i]))
    # --- khu vực và toà nhà có tên của OpenStreetMap: nối vào sau, toạ độ là tâm
    ela, elo, ecat, esrc, een = [], [], [], [], {}; ne = n0
    def osm(f, big):
        nonlocal ne
        for r in pq.read_table(os.path.join(OVERTURE, f)).to_pylist():
            c, k = r['subtype'], r['class']; nm = r['names']['primary']
            if big: g = None if (k in LS or c not in LU) else LC.get(k) or LU[c]
            else: g = None if (k in ('roof', 'parking', 'train_station', 'shelter', 'shed', 'toilets', 'storage_tank', 'greenhouse', 'garage', 'garages', 'grandstand') or c in ('transportation', 'agricultural', 'outbuilding')) else BC.get(k) or BS.get(c) or 'other'
            if g is None or DULL.match(nm) or len(nm) < 3: continue
            b = r['bbox']; la, lo = (b['ymin'] + b['ymax']) / 2, (b['xmin'] + b['xmax']) / 2
            if (int(la // .06), int(lo // .07)) not in G: continue
            if re.search('神社|稲荷|天満宮|八幡宮|神宮|大社', nm) and g == 'temple': g = 'shrine'
            if g == 'temple' and re.search('教会|Church|church', nm): g = 'church'
            d = dict(r['names'].get('common') or []); en = d.get('en')
            if en and en != nm and not re.search(r'[\u3040-\u9fff]', en) and len(en) < 48: een[ne] = en
            ela.append(la); elo.append(lo); ecat.append(CI[fix(g, nm)]); esrc.append('land' if big else 'bld'); rows.append((ne, nm)); ne += 1
    osm('landuse.parquet', True); osm('building.parquet', False)
    lat = np.concatenate([lat, ela]); lon = np.concatenate([lon, elo]); cat = np.concatenate([cat, np.array(ecat, 'u1')]); conf = np.concatenate([conf, np.full(len(ela), .92)])
    area = {r[0] for r in db.execute('SELECT DISTINCT name_ja FROM station')} | set('東京 千葉 埼玉 群馬 栃木 茨城 神奈川 日本 関東 東京都 千葉県 埼玉県 群馬県 栃木県 茨城県 神奈川県 国立 都立 県立 市立 区立 私立 町立 村立 首都圏 全日本'.split())
    area |= {x + s for x in list(area) for s in ('市', '区', '駅', '駅前', '東口', '西口')} | {f'{x}{s}' for x in '千葉 埼玉 群馬 栃木 茨城 神奈川'.split() for s in ('県立',)} | {'東京都立', '東京都', '横浜市立', '川崎市立', '千葉市立'}
    with Pool(4, init, (area,)) as pool: R = [x for y in pool.imap(work, [rows[k:k+20000] for k in range(0, len(rows), 20000)]) for x in y]
    print('đọc + tách từ', len(R), '%.0fs' % (time.time() - t0), dict(drop), flush=True)
    freq = Counter(k for _, _, tk in R for p, k in tk if p)
    def srcs(i): return {'OpenStreetMap'} if i >= n0 else {ds[j] for j in range(so[i], so[i+1])} - {'Overture', 'Overture-signals'}
    # gộp trùng: cùng tên trong ~200 m (khu vực lớn: ~500 m) → giữ bản tin cậy hơn, cộng dồn nguồn. OSM đứng trước.
    seen = {}; dup = 0; keep = []; plus = Counter()
    pr = lambda i: (0 if i >= n0 and esrc[i - n0] == 'land' else 1 if i >= n0 else 2)
    for r in sorted(R, key=lambda r: (pr(r[0]), -conf[r[0]], r[0])):
        i = r[0]; k = r[2][0][1]; a, b = int(lat[i] / .0019), int(lon[i] / .0023); hit = None
        for x in (0, -1, 1, -2, 2):
            for y in (0, -1, 1, -2, 2):
                h = seen.get((k, a+x, b+y))
                if h is not None and (max(abs(x), abs(y)) < 2 or pr(h) == 0): hit = h; break
            if hit is not None: break
        if hit is not None:
            dup += 1; plus[hit] += len(srcs(i))
            if cat[hit] in (CI['other'], CI['office'], CI['shop'], CI['school'], CI['landmark']) and i < n0 and CATS[cat[i]] != 'other': cat[hit] = cat[i]
            continue
        seen[(k, a, b)] = i; keep.append(r)
    del seen
    # trang tự lập đặt nhầm chỗ: nơi chỉ có một (OSM xác nhận vị trí) thì bỏ các bản cùng tên một-nguồn nằm xa
    LM = {CI[c] for c in 'themepark landmark museum stadium university mall embassy gov nature cinema temple shrine park hospital'.split()}
    grp = defaultdict(list); [grp[r[2][0][1]].append(r[0]) for r in keep]; bad = set()
    for k, v in grp.items():
        if 2 <= len(v) <= 25 and len(k) >= 4:
            o = [i for i in v if i >= n0]
            if len(o) == 1 and cat[o[0]] in LM:
                for i in v:
                    if i < n0 and len(srcs(i)) < 2 and cat[i] in LM and np.hypot((lat[i] - lat[o[0]]) * 111, (lon[i] - lon[o[0]]) * 90) > 1.5: bad.add(i)
    keep = [r for r in keep if r[0] not in bad]
    def score(i): return min(13, W.get(CATS[cat[i]], 1) + 2 * (len(srcs(i)) - 1 + min(2, plus[i])) + (conf[i] > .97) + (conf[i] > .9) + (1 if i >= n0 and i in een else 0))
    # nơi nổi tiếng: vị trí = trung vị các bản ghi khớp tên trong đúng quận/thành phố
    from lib import pack as PK
    tw = gzip.open(os.path.join(DATA, 'towns.bin.gz')).read(); hl = int.from_bytes(tw[:4], 'little'); H = json.loads(tw[4:4+hl]); o = {a[0]: a for a in H['arrays']}['grid']; grid = np.frombuffer(tw, 'u2', o[3], 4 + hl + o[2]).reshape(H['meta']['grid']); cty = [c[1] for c in H['meta']['cities']]
    def city(la, lo):
        a, b = int((la - LA0) / (LA1 - LA0) * grid.shape[0]), int((lo - LO0) / (LO1 - LO0) * grid.shape[1]); g = grid[a, b]; return cty[g - 1] if g else ''
    big = []; allrows = [(i, nm) for i, nm in rows]
    pats = [re.compile(l[5]) for l in LANDMARKS]; hits = [[] for _ in LANDMARKS]; rough = re.compile('|'.join(f'(?:{l[5]})' for l in LANDMARKS))
    for i in range(n0):
        if name[i] and rough.search(name[i]):
            for q, p in enumerate(pats):
                if p.search(name[i]): hits[q].append(i)
    for i, nm in rows:
        if i >= n0 and rough.search(nm):
            for q, p in enumerate(pats):
                if p.search(nm): hits[q].append(i)
    want = {}; [want.setdefault(k, []).append(l[0]) for l in LANDMARKS for k in {key(l[0]), key(l[1]), key(l[0] + l[1]), key(l[1] + l[0]), key(l[2])} if len(k) > 3]; near_name = defaultdict(list)
    for r in keep:
        if r[0] < n0:
            for w in want.get(r[2][0][1], ()): near_name[w].append(r[0])
    GSI = json.load(open(os.path.join(HERE, 'facts/landmark_gsi.json'))); lost = []; drop2 = set()
    for l, h in zip(LANDMARKS, hits):
        ok = {'' if x == '-' else x for x in l[3].split('/')}; v = [i for i in h if city(lat[i], lon[i]) in ok]
        gs = GSI.get(l[0])
        if not v and gs: big.append((l, gs[0], gs[1], 0, 0, 'gsi')); drop2 |= {i for i in near_name.get(l[0], ()) if key(name[i]) in {key(l[0]), key(l[1])} and np.hypot((lat[i] - gs[0]) * 111, (lon[i] - gs[1]) * 90) > .8}; continue
        if not v: lost.append((l[0], l[3], Counter(city(lat[i], lon[i]) for i in h).most_common(4))); continue
        o = [i for i in v if i >= n0]; land = [i for i in o if esrc[i - n0] == 'land']; use = land or o or v
        dd = [float(np.minimum(np.hypot((lat[use] - lat[i]) * 111, (lon[use] - lon[i]) * 90), 3).sum()) for i in use]; near = [i for i in use if np.hypot((lat[i] - lat[use[int(np.argmin(dd))]]) * 111, (lon[i] - lon[use[int(np.argmin(dd))]]) * 90) < .5]
        la, lo = float(np.median(lat[near])), float(np.median(lon[near])); d = np.hypot((lat[v] - la) * 111000, (lon[v] - lo) * 90000); ag = int((d < 400).sum()); sr = 'osm' if o else 'overture'
        # nguồn độc lập: điểm địa chỉ của 国土地理院. Lệch > 700 m mà ít bản ghi xác nhận → tin địa chỉ
        if gs and np.hypot((la - gs[0]) * 111000, (lo - gs[1]) * 90000) > 700 and (ag < 2 or not o): la, lo, sr = gs[0], gs[1], 'gsi'
        big.append((l, la, lo, ag, len(v), sr))
        same = {key(l[0]), key(l[1]), key(l[0] + l[1]), key(l[1] + l[0])} | ({key(l[2])} if l[2] else set())
        for i in near_name.get(l[0], ()):   # bản cùng tên nhưng tự khai ở chỗ khác
            if key(name[i]) in same and np.hypot((lat[i] - la) * 111, (lon[i] - lo) * 90) > .8: drop2.add(i)
        kk = key(l[0]); drop2 |= {i for i in h if key(name[i] if i < n0 else '') == kk and np.hypot((lat[i] - la) * 111, (lon[i] - lo) * 90) < 30 or i >= n0 and i in v}
    keep = [r for r in keep if r[0] not in drop2]; init(area)
    print('nơi nổi tiếng', len(big), 'không thấy trong dữ liệu:', lost, '| ít bản ghi xác nhận:', [(b[0][0], b[3], b[4], round(b[1], 4), round(b[2], 4)) for b in big if b[3] < 2 and b[4] > 1], flush=True)
    base = len(lat); lat = np.concatenate([lat, [b[1] for b in big]]); lon = np.concatenate([lon, [b[2] for b in big]]); cat = np.concatenate([cat, np.array([CI[b[0][4]] for b in big], 'u1')])
    top = {}
    for q, b in enumerate(big):
        l = b[0]; nm = l[0] + ' (' + ' / '.join(x for x in (l[1], l[2]) if x and x != l[0]) + ')'; top[base + q] = 15; T = tokens(nm); keep.append((base + q, nm, T))
    _sc = score; score = lambda i: top.get(i) or _sc(i)
    def full(r):   # thêm tên tiếng Anh của OSM vào sau tên Nhật
        i, n, T = r
        if i in een and key(een[i]) not in key(n): n2 = (n + ' (' + een[i] + ')')[:90]; return (i, n2, T + [(len(n) + 2, key(een[i]))])
        return r
    keep = [full(r) for r in keep]; json.dump([dict(ja=b[0][0], en=b[0][1], vi=b[0][2], city=b[0][3].split('/')[0], lat=round(b[1], 5), lon=round(b[2], 5), agree=b[3], records=b[4], src=b[5]) for b in big], open(os.path.join(WORK, 'landmarks.json'), 'w'), ensure_ascii=False, indent=0)
    qla = np.clip(np.round((lat - LA0) / (LA1 - LA0) * 65535), 0, 65535).astype('u2'); qlo = np.clip(np.round((lon - LO0) / (LO1 - LO0) * 65535), 0, 65535).astype('u2')
    S = defaultdict(list); N = defaultdict(list); near = {CI[c] for c in NEAR}; tk = 0
    for i, n, T in keep:
        s = score(i)
        for p, k in T:
            if p and freq[k] > 40 and s < 8: continue
            S[hash_of(k, NS)].append((k, n, i, p, s)); tk += 1
        if int(cat[i]) in near and (CATS[cat[i]] != 'restaurant' or s >= 5): N[(int(lat[i] // CLA), int(lon[i] // CLO))].append((int(cat[i]), -s, n, i))
    def pack(rec, withpos):
        m = len(rec); a = np.array([qla[r[2]] for r in rec], 'u2'); b = np.array([qlo[r[2]] for r in rec], 'u2')
        parts = [struct.pack('<I', m), (a >> 8).astype('u1').tobytes(), (a & 255).astype('u1').tobytes(), (b >> 8).astype('u1').tobytes(), (b & 255).astype('u1').tobytes(), bytes(int(cat[r[2]]) for r in rec), bytes(r[4] for r in rec)]
        if withpos: parts.append(bytes(r[3] for r in rec))
        parts.append('\n'.join(r[1] for r in rec).encode()); return gzip.compress(b''.join(parts), 9, mtime=0)
    import shutil
    for d in ('s', 'n'): shutil.rmtree(os.path.join(DATA, 'poi', d), ignore_errors=True); os.makedirs(os.path.join(DATA, 'poi', d))
    sz = []; sn = []
    for h, v in S.items():
        v.sort(key=lambda r: (r[0], -r[4], r[2])); z = pack(v, True); sz.append(len(z)); open(os.path.join(DATA, 'poi', 's', f'{h:03x}.bin.gz'), 'wb').write(z)
    for (a, b), v in N.items():
        v.sort(); z = pack([(None, n, i, 0, -s) for c, s, n, i in v], False); sn.append(len(z)); open(os.path.join(DATA, 'poi', 'n', f'{a}_{b}.bin.gz'), 'wb').write(z)
    sz.sort(); sn.sort(); cc = Counter(CATS[cat[r[0]]] for r in keep)
    # thương hiệu: tên tiếng Anh → tên Nhật (có trong dữ liệu)
    br = Counter()
    for x in t['brand'].to_pylist():
        if x and x['names'] and x['names'].get('common'):
            d = dict(x['names']['common'])
            if d.get('en') and d.get('ja') and key(d['en']) != key(d['ja']): br[(d['en'], d['ja'])] += 1
    brands = {}
    for (e, j), c in br.most_common():
        if c >= 3: brands.setdefault(key(e), j)
    meta = dict(v=1, release=os.environ.get('OVERTURE_RELEASE', '2026-12-16.0'), count=len(keep), raw=n0, shards=NS, box=[LA0, LA1, LO0, LO1], cell=[CLA, CLO], cats=CATS, near=NEAR, byCat=dict(cc.most_common()), cells=sorted(f'{a}_{b}' for a, b in N), brands=brands)
    json.dump(meta, open(os.path.join(DATA, 'places.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('giữ', len(keep), 'trùng', dup, 'mục từ', tk, 'mảnh tên', len(sz), '%.1f MB' % (sum(sz)/1e6), 'giữa', sz[len(sz)//2], 'lớn nhất', sz[-5:], '| mảnh ô', len(sn), '%.1f MB' % (sum(sn)/1e6), 'lớn nhất', sn[-3:], 'thương hiệu', len(brands), '%.0fs' % (time.time() - t0)); print(cc.most_common())
if __name__ == '__main__': main()
