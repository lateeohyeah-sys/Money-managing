#!/usr/bin/env python3
"""Rút số sân ga từ các bảng 番線/路線/行先 trong bài về ga của ja.wikipedia → facts/platforms_wiki.json

Hướng của mỗi dòng không đoán theo chữ mà đối chiếu với giờ tàu: dòng "…方面" được gán cho hướng nào
mà tàu thật sự chạy tới những ga ghi trong ô 行先.
"""
import json, os, pickle, re, sys, unicodedata
from collections import defaultdict, Counter
from lib import wiki, mt3d as M
from lib.wikitable import tables, grid, strip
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
      'JR-East.Tokaido': r'東海道|上野東京ライン', 'JR-East.Utsunomiya': r'宇都宮|東北本線|東北線|上野東京ライン', 'JR-East.Takasaki': r'高崎|上野東京ライン', 'JR-East.Joetsu': r'上越線', 'JR-East.KeihinTohokuNegishi': r'京浜東北|根岸',
      'JR-East.JobanRapid': r'常磐線(?!.*(各駅|緩行))|常磐快速|上野東京ライン', 'JR-East.JobanLocal': r'常磐線.*(各駅|緩行)|常磐緩行', 'JR-East.Joban': r'常磐線(?!.*(各駅|緩行))|上野東京ライン', 'JR-East.SobuRapid': r'総武.*快速|総武快速|総武線（快|横須賀・総武|総武本線',
      'JR-East.Sobu': r'総武本線|総武線(?!.*(各駅|緩行))', 'JR-East.Narita': r'成田線', 'JR-East.NaritaAirportBranch': r'成田線|成田エクスプレス|空港', 'JR-East.NaritaAbikoBranch': r'成田線|我孫子', 'JR-East.Yokosuka': r'横須賀', 'JR-East.Keiyo': r'京葉線', 'JR-East.KeiyoKoyaBranch': r'武蔵野|京葉線', 'JR-East.KeiyoFutamataBranch': r'武蔵野|京葉線',
      'JR-East.SaikyoKawagoe': r'埼京|川越線', 'JR-East.ShonanShinjuku': r'湘南新宿', 'JR-East.SotetsuDirect': r'相鉄|埼京', 'JR-East.OsakiBranch': r'湘南新宿|埼京|相鉄|東海道', 'JR-East.TokaidoFreight': r'東海道|湘南', 'JR-East.YamanoteFreight': r'横須賀|湘南|埼京',
      'JR-East.Tsurumi': r'鶴見線', 'JR-East.TsurumiUmiShibauraBranch': r'鶴見線|海芝浦', 'JR-East.TsurumiOkawaBranch': r'鶴見線|大川', 'JR-East.NambuBranch': r'南武|浜川崎', 'JR-East.MusashinoKunitachiBranch': r'武蔵野', 'JR-East.MusashinoOmiyaBranch': r'武蔵野', 'JR-East.MusashinoNishiUrawaBranch': r'武蔵野',
      'JR-East.Kawagoe': r'川越線', 'JR-East.SuigunBranch': r'水郡線|支線', 'JR-East.Shinetsu': r'信越', 'JR-Central.Tokaido': r'東海道', 'TokyoMetro.MarunouchiBranch': r'丸ノ内|分岐|支線|方南町', 'Toei.Arakawa': r'荒川線|さくらトラム', 'Toei.NipporiToneri': r'日暮里・舎人|舎人',
      'Keio.KeioNew': r'京王新線|新線', 'Keio.Keio': r'京王線(?!.*新線)|京王本線', 'Keikyu.Main': r'本線', 'Keisei.Main': r'本線', 'Keisei.NaritaSkyAccess': r'スカイアクセス|アクセス', 'Hokuso.Hokuso': r'北総', 'Shibayama.Shibayama': r'芝山|東成田', 'Tobu.TobuSkytree': r'スカイツリー|伊勢崎', 'Tobu.TobuSkytreeBranch': r'スカイツリー|半蔵門|押上',
      'Tobu.Isesaki': r'伊勢崎|スカイツリー', 'Tobu.KoizumiBranch': r'小泉線', 'Tobu.JRTobuConnection': r'日光|特急|直通', 'Tobu.TobuUrbanPark': r'アーバンパーク|野田線', 'Tobu.Tojo': r'東上', 'Seibu.S-Fukutoshin': r'池袋線|有楽町線|副都心', 'Seibu.S-Yurakucho': r'池袋線|有楽町線|副都心', 'Seibu.SeibuChichibuBranch': r'秩父', 'Seibu.SeibuYurakucho': r'西武有楽町線|有楽町線',
      'Seibu.Seibuen': r'西武園|多摩湖|国分寺', 'Seibu.Yamaguchi': r'山口線|レオライナー', 'Odakyu.JROdakyuConnection': r'小田原|直通|特急', 'OdakyuHakone.HakoneTozan': r'箱根|登山|鉄道線', 'Tokyu.TokyuShinYokohama': r'新横浜線', 'Tokyu.TokyuTamagawa': r'多摩川線', 'Minatomirai.Minatomirai': r'みなとみらい', 'Sotetsu.Main': r'本線', 'Sotetsu.SotetsuShinYokohama': r'新横浜線',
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
    if m and int(m[1]) < int(m[2]) <= int(m[1]) + 8 and re.search(r'[~～]', c): return [str(x) for x in range(int(m[1]), int(m[2]) + 1)]
    return list(dict.fromkeys(str(int(x)) for x in re.findall(r'\d+', c)))

def main():
    R = pickle.load(open(os.path.join(WORK, 'reach.pkl'), 'rb')); reach, starts, stn, RK = R['reach'], R['starts'], R['station'], R['rank']
    import sqlite3
    db = sqlite3.connect(os.path.join(WORK, 'dungtau.sqlite'))
    sname = {i: M.key(n) for i, n in db.execute('SELECT id,name_ja FROM station')}
    lname = {l: re.sub(r'<.*?>', '', r['title']['ja']) for l, r in M.RAIL.items()}
    line_st = defaultdict(set)
    for s, i in stn.items(): line_st[M.line_of(s)].add(i)
    art = defaultdict(list)
    for s in stn:
        t = M.STA[s]['title'].get('ja-Wiki')
        for c in ([t] if t else []) + [M.ja(s) + x for x in ('駅', '停留場', '電停')]:
            p = wiki.load(c)
            if p: art[p['title']].append(s); break
        else: art[None].append(s)
    out = {}; log = Counter(); bad = []
    for title, ents in art.items():
        if title is None: continue
        p = wiki.load(title); x = p['text']; rows = []
        for s, e, tx, dep in tables(x):
            try: g = grid(tx)
            except Exception: continue
            if not g or len(g) < 2: continue
            hi = next((i for i, r in enumerate(g[:3]) if any(re.search(r'番線|ホーム|番号|のりば|乗り場', str(c)) for c in r[:3]) and any(re.search(r'行先|方面|行き先|^方向$|^(主な)?(列車)?種別$', str(c)) for c in r)), None)
            if hi is None: continue
            H = [str(c) for c in g[hi]]
            if any(re.search(r'運行事業者|系統|停留所|曲名|経由地|運行会社|営業所', c) for c in H): continue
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
            ctx = ' '.join(ctx[:4]); pre = strip(x[max(0, s-90):s].split('\n')[-1] if x[max(0, s-90):s].strip() else '')
            if ctx.startswith('のりば '): ctx = ctx.replace('変遷', '')
            if re.search(r'バス|かつて|過去|廃止|19\d\d年|開業時|変遷|計画|移設前|移転前|工事前|切替前|切り替え前|旧駅|旧ホーム|当時', ctx): log['bảng cũ/xe buýt'] += 1; continue
            for r in g[hi+1:]:
                r = [re.sub(r'\{\{[Uu]nbulleted ?list\s*\|(.*?)\}\}', lambda m: m[1].replace('|', '/'), str(c), flags=re.S) for c in r] + [''] * (len(H) - len(r)); n = nums(r[cn])
                if not n or '新幹線' in ' '.join(r) or (cg and re.search('^[（(]?降車', r[cg[0]].strip())) or (ct is not None and re.search('^[（(]?降車', r[ct].strip())): continue
                L = r[cl] if cl is not None else ''; D = r[cd] if cd is not None else ''; G = ' '.join(r[i] for i in cg); O = r[co] if co is not None else ''; B = r[cb] if cb is not None else ''; T = r[ct] if ct is not None else ''
                L, D, G, O, B, T = (unicodedata.normalize('NFKC', v) for v in (L, D, G, O, B, T))
                rows.append(dict(n=n, L=L, D=D, G=G, O=O, B=B, T=T, ctx=ctx))
        if not rows: log['bài không có bảng'] += 1; continue
        ops = {M.op_of(e) for e in ents}
        for r in rows:
            zone = [o for o in ops if o in OPN and re.search(OPN[o], r['O'] or '')] or [o for o in ops if o in OPN and re.search(OPN[o], r['ctx'])]
            cand = [e for e in ents if not zone or M.op_of(e) in zone]
            Lc = r['L'].replace('(', '（').replace(')', '）')
            hit = [e for e in cand if Lc and re.search(LN.get(M.line_of(e)) or re.escape(lname[M.line_of(e)].split('(')[0]), Lc)]
            if not hit and Lc: # tên tuyến ở nhà ga chung (vd 京王 ghi 都営新宿線) → thử mọi ga×tuyến trong bài
                hit = [e for e in ents if re.search(LN.get(M.line_of(e)) or re.escape(lname[M.line_of(e)].split('(')[0]), Lc)]
            SP = r'特急|新幹線|エクスプレス|ライナー'
            kinds = [k for k in re.split(r'[/・\s]+', re.sub(r'[■□]', '', r['T'])) if k]
            special = (all(re.search(SP, k) for k in kinds) if kinds else bool(re.search(SP, Lc))) and not re.search(r'日暮里・舎人|つくばエクスプレス', Lc)
            if not hit:
                if cl is not None and Lc and not special and len({M.line_of(e) for e in cand}) > 1: bad.append((title, r['n'], r['L'], r['G'][:30])); log['không rõ tuyến'] += 1; continue
                hit = cand
            toks = [M.key(t) for t in re.split(r'[・、,/／\s()（）「」]+', re.sub(r'(方面|行き|ゆき|行|始発|経由|直通|ほか|など|のりかえ|からの.*|[^・、,/\\s]{1,9}線(?=[^・、,/\\s方]))', ' ', r['G']).replace('･', '・'))]
            toks = [t for t in toks if len(t) >= 1 and not re.fullmatch(TYPEW, t)]
            whole = [M.key(t) for t in re.split(r'[、,/／\s()（）「」]+', re.sub(r'(方面|行き|行)', ' ', r['G']))]  # tên có dấu ・ (元町・中華街)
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
                        d = live[0]
                    else: d = 0 if sc[0][1] > sc[1][1] else 1
                else: d = 0 if sc[0][0] > sc[1][0] else 1
                if not sc[d][3]: continue
                fl = ('S' if re.search(r'当駅始発', r['B']) and not re.search(r'当駅始発(の|列車)?.*(一部|も)', r['B']) else '') + ('X' if special else '') + ('P' if re.search(r'一部|朝|夜|早朝|時間帯|のみ|臨時', r['B']) else '')
                out.setdefault(e, []).append([d, r['n'], sorted(sc[d][2]), fl, re.sub(r'\s+', ' ', r['T'])[:60]]); log['dòng dùng được'] += 1
    # gộp dòng giống nhau
    res = {}
    for e, v in sorted(out.items()):
        k = {}
        for d, n, m, fl, ty in v:
            q = k.setdefault((d, tuple(n), fl, ty), set()); q.update(m)
        res[e] = [[d, list(n), sorted(m), fl, ty] for (d, n, fl, ty), m in k.items()]
    rev = {t: [wiki.load(t)['rev'], wiki.load(t)['ts'][:10]] for t in art if t}
    json.dump(dict(rows=res, art={e: t for t, v in art.items() if t for e in v}, rev=rev), open(os.path.join(FACTS, 'platforms_wiki.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    need = [k for k in reach]; have = {(e, r[0]) for e, v in res.items() for r in v}
    print(log); print('nút hướng có tàu', len(need), 'có số sân', sum(k in have for k in need), 'không có bài', len(art[None]), art[None][:10])
    print(len(bad), bad[:int(sys.argv[1]) if len(sys.argv) > 1 else 25])
if __name__ == '__main__': main()
