#!/usr/bin/env python3
"""Dựng mạng giá vé: mỗi hãng một đồ thị ga–ga theo km + bảng giá + luật riêng.

Vào : facts/fare_tables.py, facts/wiki_lines.json, đồ thị km của JR East (farechart, MPL-2.0), Mini Tokyo 3D.
Ra  : facts/fares.json (dùng cho cả máy chủ lẫn app trên điện thoại).
Không có số nào được đoán: thiếu bảng giá hoặc thiếu km thì mạng đó mang cờ `missing`.
"""
import json, os, sys
from collections import defaultdict
from lib import mt3d as M
from lib.paths import FACTS, FARECHART
sys.path.insert(0, FACTS)
from fare_tables import TABLES, NO_TABLE
import discounts as DC, ic_cards as IC

WL = json.load(open(os.path.join(FACTS, 'wiki_lines.json'), encoding='utf-8'))
# 東武小泉線: bảng có hai cột 実キロ và 営業キロ; vé tính theo 営業キロ (bài 東武小泉線, 東武鉄道#運賃)
KOIZUMI = {'館林': 0.0, '成島': 2.6, '本中野': 6.8, '篠塚': 9.2, '東小泉': 11.0, '小泉町': 11.9, '西小泉': 13.2}
WL['Tobu.Koizumi']['km'] = {
    s: KOIZUMI[M.ja(s)] for s in M.RAIL['Tobu.Koizumi']['stations']}
WL['Tobu.KoizumiBranch']['km'] = {s: {'東小泉': 0.0, '竜舞': 4.4, '太田': 9.1}[M.ja(s)] for s in M.RAIL['Tobu.KoizumiBranch']['stations']}

# 逸見駅: bài viết ghi 48,1 km nhưng giá công bố của 八丁畷–逸見 (510) và 逸見–馬堀海岸 (180) chỉ khớp với 48,2 km
WL['Keikyu.Main']['km']['Keikyu.Main.Hemi'] = 48.2

# tuyến → mạng giá vé
def net_of_line(l):
    op = M.op_of(l)
    sp = {'Toei.Arakawa': 'Toden', 'Toei.NipporiToneri': 'NipporiToneri', 'Tokyu.Kodomonokuni': 'Kodomonokuni',
          'Tokyu.Setagaya': 'Setagaya', 'Keisei.Matsudo': 'KeiseiMatsudo', 'Keisei.Chihara': 'KeiseiChihara',
          'Keisei.NaritaSkyAccess': 'KeiseiSkyAccess', 'OdakyuHakone.HakoneTozan': 'Hakone',
          'IzuHakone.Daiyuzan': 'IzuHakoneDaiyuzan', 'IzuHakone.Sunzu': 'IzuHakoneSunzu',
          'KantoRailway.Ryugasaki': 'KantoRailwayRyugasaki'}
    return sp.get(l, op)
TABLE_OF = {'KantoRailwayRyugasaki': 'KantoRailway'}

# Ga "mượn": trạm của hãng khác được gắn vào tuyến để biểu diễn tàu chạy thẳng.
BORROW = {
    'TokyoMetro.Hibiya.ShinKoshigaya': 'Tobu.TobuSkytree.ShinKoshigaya',
    'TokyoMetro.Chiyoda.Machida': 'Odakyu.Odawara.Machida',
    'TokyoMetro.Chiyoda.SeijogakuenMae': 'Odakyu.Odawara.SeijogakuenMae',
    'Seibu.S-Yurakucho.Iidabashi': 'TokyoMetro.Yurakucho.Iidabashi',
    'Seibu.S-Fukutoshin.Ikebukuro': 'TokyoMetro.Fukutoshin.Ikebukuro',
    'Seibu.SeibuChichibu.Kagemori': 'Chichibu.Chichibu.Kagemori',
    'Seibu.SeibuChichibuBranch.Ohanabatake': 'Chichibu.Chichibu.Ohanabatake',
    'Tobu.JRTobuConnection.Omiya': 'JR-East.Utsunomiya.Omiya',
    'Odakyu.JROdakyuConnection.Matsuda': 'JR-Central.Gotemba.Matsuda',
    'KashimaRinkai.OaraiKashima.Kashimajingu': 'JR-East.Kashima.Kashimajingu',
    'Keisei.NaritaSkyAccess.KeiseiUeno': 'Keisei.Main.KeiseiUeno',
    'Keisei.NaritaSkyAccess.Nippori': 'Keisei.Main.Nippori',
    'Keisei.NaritaSkyAccess.Aoto': 'Keisei.Main.Aoto',
    'Izukyu.Izukyu.Ito': None, 'Yamaman.Yukarigaoka.Yukarigaoka.1': None,
}
# Cặp ga khác tên được coi là một ga khi tính cự ly (đổi tàu trong cổng, hoặc 改札外乗換 chính thức)
SAME = {
    'TokyoMetro': [('赤坂見附', '永田町'), ('国会議事堂前', '溜池山王'), ('日比谷', '有楽町'), ('上野広小路', '仲御徒町'),
                   ('淡路町', '新御茶ノ水'), ('人形町', '水天宮前'), ('虎ノ門', '虎ノ門ヒルズ'), ('銀座', '銀座一丁目'), ('築地', '新富町')],
    'Toei': [('馬喰横山', '東日本橋')],
}

def main():
    nets = {}; stop = {}
    def net(n):
        if n not in nets:
            nets[n] = dict(nodes=[], idx={}, edges={}, geo=defaultdict(list))
        return nets[n]
    def node(n, sid):
        N = net(n); k = M.key(M.ja(sid)); c = M.STA[sid].get('coord')
        # cùng tên nhưng cách xa > 1,5 km là hai ga khác nhau
        for i in N['geo'][k]:
            c2 = N['nodes'][i][1]
            if not c or not c2 or ((c[0]-c2[0])*91)**2 + ((c[1]-c2[1])*111)**2 < 1.5**2:
                return i
        N['nodes'].append([M.ja(sid), c]); i = len(N['nodes'])-1; N['geo'][k].append(i)
        return i
    # 1. gán ga vào mạng
    for l, r in M.RAIL.items():
        for s in r['stations']:
            t = BORROW.get(s) or s
            n = net_of_line(M.line_of(t))
            stop[s] = (n, node(n, t))
    # 2. cạnh theo km luỹ kế từng tuyến (trừ JR East: dùng đồ thị riêng)
    nokm = []
    for l, r in M.RAIL.items():
        n = net_of_line(l)
        if n == 'JR-East' and not l.startswith('JR-East.Suigun'):
            continue
        km = (WL.get(l) or {}).get('km', {})
        seq = [s for s in r['stations'] if s in km and stop[s][0] == n]
        for s in r['stations']:
            if s not in km and stop[s][0] == n and not BORROW.get(s):
                nokm.append(s)
        for a, b in zip(seq, seq[1:]):
            d = round(abs(km[a]-km[b]), 1); i, j = stop[a][1], stop[b][1]
            if i != j and d > 0:
                e = nets[n]['edges']; k = (min(i, j), max(i, j))
                w = [d, round(d*1.1, 1) if l.startswith('JR-East.Suigun') or l == 'JR-Central.Gotemba' else d, 1 if l.startswith('JR-East.Suigun') or l == 'JR-Central.Gotemba' else 0]
                if k not in e or e[k][0] > d:
                    e[k] = w
    # 3. JR East từ đồ thị của farechart (đơn vị 0,1 km)
    G = json.load(open(os.path.join(FARECHART, 'data/jr-east/jreast-graph.json'), encoding='utf-8'))
    IM = json.load(open(os.path.join(FARECHART, 'data/jr-east/jreast-graph-idmap.json'), encoding='utf-8'))['map']
    J = net('JR-East'); gi = {}; zones = defaultdict(list)
    for g, v in G['stations'].items():
        mine = [stop[o][1] for o in IM.get(g, {}).get('odpt', []) if o in stop and stop[o][0] == 'JR-East']
        if mine:
            i = mine[0]
            assert len(set(mine)) == 1, (g, v['ja'], [J['nodes'][q] for q in set(mine)])
        else:
            J['nodes'].append([v['ja'], None]); i = len(J['nodes'])-1
        gi[g] = i
        for z in v.get('zones', []):
            zones[z].append(i)
    for e in G['edges']:
        i, j = gi[e['a']], gi[e['b']]; k = (min(i, j), max(i, j)); w = [e['km']/10, e['fkm']/10, 1 if e['chihou'] else 0]
        if k not in J['edges'] or J['edges'][k][0] > w[0]:
            J['edges'][k] = w
    sp = json.load(open(os.path.join(FARECHART, 'data/jr-east/jreast-special-section-fares.json'), encoding='utf-8'))['fares']
    pairs = defaultdict(list)
    for f in sp:
        if {f['a'], f['b']} == {'ayase', 'kitasenju'}:
            continue  # nguồn ghi 146/150 (trước 14/3/2026); nay bằng giá thường 155/160
        pairs['JR-East'].append([gi[f['a']], gi[f['b']], f['ic'], f['ticket']])
    # 4. ga coi như một
    for n, L in SAME.items():
        N = nets[n]; by = {M.key(x[0]): i for i, x in enumerate(N['nodes'])}
        for a, b in L:
            i, j = by[M.key(a)], by[M.key(b)]
            N['edges'][(min(i, j), max(i, j))] = [0, 0, 0]
    def nid(n, name):
        return next(i for i, x in enumerate(nets[n]['nodes']) if M.key(x[0]) == M.key(name))
    def setkm(n, a, b, d):
        i, j = nid(n, a), nid(n, b); k = (min(i, j), max(i, j)); assert k in nets[n]['edges'], (a, b)
        nets[n]['edges'][k] = [d, d, 0]
    # 5. luật riêng (nguồn: mục 運賃 của từng bài đã dẫn trong fare_tables.py)
    rules = defaultdict(dict)
    # Tokyo Metro 旅客営業規程13条: km tính vé khác km khai thác ở vài đoạn chạy song song
    for a, b, d in [('綾瀬', '北千住', 2.5), ('日比谷', '霞ケ関', 1.2), ('霞ケ関', '国会議事堂前', 0.7), ('青山一丁目', '永田町', 1.3),
                    ('小竹向原', '千川', 1.0), ('要町', '池袋', 1.2), ('溜池山王', '虎ノ門', 0.6), ('赤坂見附', '溜池山王', 0.9),
                    ('永田町', '溜池山王', 0.9), ('四ツ谷', '永田町', 1.3), ('渋谷', '表参道', 1.3)]:
        setkm('TokyoMetro', a, b, d)
    pairs['TokyoMetro'].append([nid('TokyoMetro', '綾瀬'), nid('TokyoMetro', '北千住'), 155, 160])
    # vài cặp mà bảng giá hãng công bố thấp hơn cự ly tự cộng (đổi tàu ngoài cổng)
    for a, b, x, y in [('御茶ノ水', '町屋', 178, 180), ('浅草', '東京', 178, 180), ('桜田門', '白金台', 178, 180),
                       ('新中野', '新御茶ノ水', 209, 210), ('新御茶ノ水', '志茂', 209, 210),
                       ('江戸川橋', '御茶ノ水', 209, 210), ('護国寺', '御茶ノ水', 209, 210),
                       # hai cặp hãng công bố giá riêng, vé IC và vé giấy không cùng bậc
                       ('北千住', '押上', 178, 260), ('目黒', '中目黒', 227, 260)]:
        pairs['TokyoMetro'].append([nid('TokyoMetro', a), nid('TokyoMetro', b), x, y])
    # Odakyu: ga phía Odawara ↔ ga phía Enoshima không tính đoạn 相模大野–分岐点 (0,2 km mỗi chiều)
    # km 相模大野→小田急相模原 = 2.4, →東林間 = 1.5; qua lại giữa hai nhánh trừ 2×0,2 km
    N = nets['Odakyu']; so, os_, hr = nid('Odakyu', '相模大野'), nid('Odakyu', '小田急相模原'), nid('Odakyu', '東林間')
    N['nodes'].append(['相模大野分岐点', None]); br = len(N['nodes'])-1
    for q in (os_, hr):
        k = (min(so, q), max(so, q)); d = N['edges'].pop(k)[0]
        N['edges'][(q, br)] = [round(d-0.2, 1)]*2+[0]
    N['edges'][(so, br)] = [0.2, 0.2, 0]
    # Tokyu: +70 yên khi đi qua đoạn 新横浜–新綱島
    rules['Tokyu']['addEdge'] = [[nid('Tokyu', '新横浜'), nid('Tokyu', '新綱島'), 70, 70]]
    # Sotetsu: cộng thêm theo đoạn
    rules['Sotetsu']['addEdge'] = [[nid('Sotetsu', '西谷'), nid('Sotetsu', '羽沢横浜国大'), 30, 30],
                                   [nid('Sotetsu', '羽沢横浜国大'), nid('Sotetsu', '新横浜'), 40, 40]]
    seq = ['二俣川', '南万騎が原', '緑園都市', '弥生台', 'いずみ野', 'いずみ中央']
    rules['Sotetsu']['addSpan'] = [[[nid('Sotetsu', x) for x in seq], 6, 20, 40],  # trong đoạn: ≤6 km +20, dài hơn +40
                                   [[nid('Sotetsu', x) for x in ('いずみ中央', 'ゆめが丘', '湘南台')], 99, 30, 30]]
    # Keikyu: cộng thêm sân bay, giá đặc biệt đua với JR
    ap = [nid('Keikyu', '羽田空港第3ターミナル'), nid('Keikyu', '羽田空港第1・第2ターミナル')]
    rules['Keikyu']['addEnd'] = [ap, [nid('Keikyu', '天空橋')], 50, 50]
    rules['Keikyu']['cap'] = [[nid('Keikyu', '品川'), nid('Keikyu', '横浜'), 313, 320],
                              [nid('Keikyu', '品川'), nid('Keikyu', '京急川崎'), 240, 240],
                              [nid('Keikyu', '京急川崎'), nid('Keikyu', '横浜'), 240, 240]]
    # Keisei (đường chính)
    K = 'Keisei'; t1, t2 = nid(K, '成田空港'), nid(K, '空港第2ビル'); nr, hn = nid(K, '京成成田'), nid(K, '東成田')
    west = [i for i, x in enumerate(nets[K]['nodes']) if i not in (t1, t2, nr, hn)]
    rules[K]['addPairs'] = [[west, [t1, t2], 140, 140], [west+[nr, t1, t2], [hn], 70, 70]]
    pairs[K] += [[nr, t1, 272, 280], [nr, t2, 272, 280], [t1, t2, 157, 160],
                 [nid(K, '八広'), nid(K, '菅野'), 199, 200], [nid(K, '八広'), nid(K, '谷津'), 335, 340],
                 [nid(K, '八広'), nid(K, 'ユーカリが丘'), 502, 510]]
    rules[K]['subPairs'] = [[[t1, t2], [hn], 12]]  # không tính 6 km × 2 đoạn 京成成田–駒井野分岐部
    # 京成幕張本郷–千葉中央 trên 10 km: 241/250
    chi = ['京成幕張本郷', '京成幕張', '検見川', '京成稲毛', 'みどり台', '西登戸', '新千葉', '京成千葉', '千葉中央']
    rules[K]['capSpan'] = [[[nid(K, x) for x in chi], 10, 241, 250]]
    # Sky Access: giữa 高砂 và 印旛日本医大 dùng giá Hokuso
    S = 'KeiseiSkyAccess'
    rules[S]['altBands'] = [[nid(S, x) for x in ('京成高砂', '東松戸', '新鎌ヶ谷', '千葉ニュータウン中央', '印旛日本医大')], 'Hokuso']
    pairs[S].append([nid(S, '成田空港'), nid(S, '空港第2ビル'), 157, 160])
    # Tama Monorail: giá "một ga"
    T = 'TamaMonorail'; rules[T]['twin'] = [nid(T, '立川北'), nid(T, '立川南')]  # đi/đến Tachikawa: lấy giá rẻ hơn của hai ga
    one = [(a, b) for (a, b) in nets[T]['edges']] + [(nid(T, '立川北'), nid(T, '立川南')), (nid(T, '高松'), nid(T, '立川南')), (nid(T, '立川北'), nid(T, '柴崎体育館'))]
    pairs[T] += [[a, b, 102, 110] for a, b in dict.fromkeys(one)]
    # Jomo: 赤城 – 富士山下・丸山下・西桐生 280
    pairs['Jomo'] += [[nid('Jomo', '赤城'), nid('Jomo', x), 280, 280] for x in ('富士山下', '丸山下', '西桐生')]
    # JR East: vùng 山手線内 / 都区内 / 横浜市内
    rules['JR-East']['zones'] = dict(yamanote=sorted(set(zones['yamanote'])), tokunai=sorted(set(zones['tokunai'])),
                                     yokohama=sorted(set(zones['yokohama'])), tokyo=gi['tokyo'], yoko=gi['yokohama'])
    out = dict(nets={}, stops=stop)
    # 6. giảm giá khi đổi hãng
    def span(l, a, b=None):
        st = M.RAIL[l]['stations']; ks = [M.key(M.ja(x)) for x in st]
        i = ks.index(M.key(a)); j = ks.index(M.key(b)) if b else i
        return [stop[x][1] for x in st[min(i, j):max(i, j)+1]]
    disc = [dict(kind='flat', a=a, b=b, yen=y, src=u) for a, b, y, u in DC.FLAT]
    for na, A, nb, B, y, u in DC.PAIRS:
        disc.append(dict(kind='pair', a=na, A=sorted({i for r in A for i in span(*r)}), b=nb, B=sorted({i for r in B for i in span(*r)}), yen=y, src=u))
    # Hokuso ⇄ Keisei ⇄ Toei: 30 yên, các ga 大町–印旛日本医大 40 yên (bài 都営地下鉄, 北総鉄道)
    far = span('Hokuso.Hokuso', '大町', '印旛日本医大')
    disc.append(dict(kind='hokusoToei', far=far, near=30, yen=40, not_=nid('Toei', '押上'), src=DC.W + '北総鉄道'))
    # 千原線: phần giá Keisei + Chihara trừ 10 yên; 谷津–京成千葉 còn trừ thêm
    disc.append(dict(kind='chihara', near=span('Keisei.Main', '谷津', '京成津田沼') + span('Keisei.Chiba', '京成津田沼', '京成千葉'), chiba=nid('Keisei', '京成千葉'),
                     c50=[nid('KeiseiChihara', x) for x in ('千葉寺', '大森台')], src=DC.W + '京成電鉄'))
    out['discounts'] = disc
    for n, N in nets.items():
        t = TABLES.get(TABLE_OF.get(n, n))
        if t and t.get('matrix'):
            m = t['matrix']; ix = [nid(n, x) for x in m['names']]
            for i in range(len(ix)):
                for j in range(i+1, len(ix)):
                    pairs[n].append([ix[i], ix[j], m['ic'][i][j-i-1], m['ticket'][i][j-i-1]])
        d = dict(nodes=[x[0] for x in N['nodes']], edges=[[a, b]+(w if w[2] else [w[0]]) for (a, b), w in sorted(N['edges'].items())])
        if t:
            d.update(rev=t['rev'], src=t['src'])
            if t.get('bands'): d['bands'] = t['bands']
            if t.get('local'): d['local'] = t['local']
            if t.get('step'): d['step'] = t['step']
        else:
            d['missing'] = NO_TABLE.get(n, 'chưa có bảng giá')
        if n in IC.NETS: d['noIC'] = True
        if pairs.get(n): d['pairs'] = pairs[n]
        if rules.get(n): d['rules'] = rules[n]
        out['nets'][n] = d
    # ga JR không có máy quẹt thẻ: đi từ/đến đó phải mua vé giấy cho cả đoạn JR
    assert not set(IC.NETS) - set(nets), set(IC.NETS) - set(nets)
    for l, ok in IC.ONLY.items():
        names = {M.ja(s) for s in M.RAIL[l]['stations']}; assert not set(ok) - names, (l, set(ok) - names)
        d = out['nets'][net_of_line(l)]; d['noICAt'] = sorted(set(d.get('noICAt', [])) | {stop[s][1] for s in M.RAIL[l]['stations'] if s in stop and M.ja(s) not in ok})
    json.dump(out, open(os.path.join(FACTS, 'fares.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # kiểm liên thông
    for n, d in out['nets'].items():
        used = {i for s, (m, i) in stop.items() if m == n}
        adj = defaultdict(set)
        for e in d['edges']:
            adj[e[0]].add(e[1]); adj[e[1]].add(e[0])
        comp = []; seen = set()
        for u in used:
            if u in seen: continue
            q = [u]; seen.add(u); c = {u}
            while q:
                x = q.pop()
                for y in adj[x]:
                    if y not in seen: seen.add(y); q.append(y); c.add(y)
            comp.append(c)
        flat = d.get('bands') and d['bands'][0][0] >= 99
        if len(comp) > 1 and not flat:
            print(n, 'rời thành', len(comp), 'mảnh:', [[d['nodes'][i] for i in list(c)[:4]] for c in sorted(comp, key=len)[:6]])
    print('mạng giá', len(out['nets']), 'thiếu bảng:', [n for n, d in out['nets'].items() if d.get('missing')], 'ga thiếu km:', len(nokm), nokm[:20])

if __name__ == '__main__':
    main()
