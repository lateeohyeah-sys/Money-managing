# Hai sân nào nằm ở hai mép của MỘT thềm: đổi tàu chỉ cần bước sang mép bên kia.
# Bản đồ (osm_platforms.py) chỉ vẽ đủ một phần các ga, nên đọc thêm câu tả ga trong bài Wikipedia: "島式ホーム2面4線" = hai thềm, bốn đường tàu, số sân liền nhau
# → (1,2) và (3,4). Chỉ nhận khi số sân của hãng đó ở ga đúng bằng số đường tàu trong câu, liền nhau, và không có câu nào khác nói cùng số đường tàu mà khác số thềm.
# Ra facts/islands_wiki.json. Chỗ hai nguồn nói khác nhau thì tin câu tả ga (新宿: bản đồ ghép nhầm sân của hãng bên cạnh).
import json, os, re
from collections import defaultdict
from lib import wiki
from lib.paths import FACTS
OLD = re.compile(r'年|当時|以前|かつて|だった|であった|変更|改良|なった|なり|計画|予定|廃止|時代|ていた|として機能')   # câu nói chuyện cũ hoặc dự định
SKIP = {('武蔵小杉駅', 'JR-East'): 'câu 2面4線 là của ga Tōkyū; 横須賀線 là hai thềm đơn'}
OWN = {'Keisei.Matsudo.ShinKamagaya': [['1', '2']]}   # ga riêng, đánh số riêng dù cùng hãng: 松戸線 ở 新鎌ヶ谷 là một thềm 1, 2 của nó
# Ga có nhiều kiểu thềm: đọc tay, kèm câu mốc để biết khi bài đổi
P14, P36 = [['1', '2'], ['3', '4']], [['3', '4'], ['5', '6']]
HAND = [
    ('表参道駅', '銀座線と半蔵門線は地下1階に島式ホーム2面4線を方向別配線で共有している', ['TokyoMetro.Ginza', 'TokyoMetro.Hanzomon'], P36),
    ('白金高輪駅', '同じホーム（1・2番線）に、目黒方面への列車も同じホーム（3・4番線）に発着する', ['TokyoMetro.Namboku', 'Toei.Mita'], P14),
    ('赤坂見附駅', 'いずれも島式ホーム形状のため、同一方向の乗り換えは同一ホームで可能となっている', ['TokyoMetro.Ginza', 'TokyoMetro.Marunouchi'], P14),
    ('九段下駅', '押上方面は新宿線の新宿方面と対面の島式ホームになり', ['TokyoMetro.Hanzomon', 'Toei.Shinjuku'], [['4', '5']]),
    ('和光市駅', '上下ともに東上本線と有楽町線・副都心線は同一ホームで乗り換えが可能である', ['Tobu.Tojo', 'TokyoMetro.Yurakucho', 'TokyoMetro.Fukutoshin'], P14),
    ('練馬駅', '島式ホーム2面6線を有する高架駅', ['Seibu.Ikebukuro', 'Seibu.Toshima', 'Seibu.SeibuYurakucho'], P14),
    ('曳舟駅', '島式ホーム2面4線と単式ホーム1面1線、計3面5線を有する高架駅', ['Tobu.TobuSkytree', 'Tobu.TobuSkytreeBranch'], P14),
    ('京成高砂駅', '島式ホーム2面4線（地平）および単式ホーム1面1線（高架）を持つ駅', ['Keisei.Main', 'Keisei.NaritaSkyAccess', 'Hokuso.Hokuso'], P14),
    ('自由が丘駅', '東横線（3 - 6番線）は島式ホーム2面4線を有する高架駅', ['Tokyu.Toyoko'], P36),
    ('多摩川駅', '同方向・同一ホーム2面4線の高架ホームとして', ['Tokyu.Toyoko', 'Tokyu.Meguro'], P14),
    ('元住吉駅', '島式ホーム2面6線の高架駅', ['Tokyu.Toyoko', 'Tokyu.Meguro'], [['2', '3'], ['4', '5']]),
    ('大岡山駅', '島式ホーム2面4線を有する地下駅', ['Tokyu.Meguro', 'Tokyu.Oimachi'], P14),
]
def clean(t):
    t = re.sub(r"<ref[^>]*?/>|<ref.*?</ref>|'''", '', t, flags=re.S)
    while True:
        n = re.sub(r'\{\{[^{}]*\}\}', '', t)
        if n == t: break
        t = n
    return re.sub(r'\[\[(?:[^|\]]*\|)?|\]\]', '', t)
def main():
    W = json.load(open(os.path.join(FACTS, 'platforms_wiki.json'), encoding='utf-8')); O = json.load(open(os.path.join(FACTS, 'platforms_osm.json'), encoding='utf-8'))['islands']
    num, sid, out, stat = defaultdict(set), defaultdict(set), {}, dict(khop=0, trai=[], them=0)
    for s, rows in W['rows'].items():
        if W['art'].get(s): k = (W['art'][s], s.split('.')[0]); sid[k].add(s); num[k].update(n for r in rows for n in r[1])
    for k, ns in sorted(num.items()):
        if k in SKIP or not all(n.isdigit() for n in ns): continue
        x = sorted(map(int, ns)); n = len(x)
        if n < 4 or n % 2 or not x[0] % 2 or x != list(range(x[0], x[0] + n)): continue
        t = clean(wiki.load(k[0])['text']); m = re.search(r'\n==\s*(駅構造|駅の構造|構造)', t); S = [s for s in re.split(r'[。\n]', t[m.start():] if m else t) if re.search(r'面\d+線', s) and not OLD.search(s)]
        if not any(re.search(rf'島式(?:プラット)?(?:ホーム)?の?{n//2}面{n}線', s) for s in S) or any(int(q) == n and int(p) != n // 2 for s in S for p, q in re.findall(r'(\d+)面(\d+)線', s)): continue
        P = [[str(x[i]), str(x[i+1])] for i in range(0, n, 2)]; have = {tuple(p) for s in sid[k] for p in O.get(s, [])}
        stat['khop'] += sum(tuple(p) in have for p in P); stat['them'] += sum(tuple(p) not in have for p in P); bad = [p for p in have if p[0] in ns and p[1] in ns and list(p) not in P]
        if bad: stat['trai'].append((k, sorted(bad)))
        for s in sid[k]: out[s] = OWN.get(s, P)
    same = []   # các ga×tuyến mà bài nói rõ là đứng chung thềm với nhau
    for t, mark, lines, P in HAND:
        assert mark in clean(wiki.load(t)['text']), f'câu mốc ở bài {t} không còn: {mark}; xem lại HAND'
        got = [s for s, a in W['art'].items() if a == t and s.rsplit('.', 1)[0] in lines]; assert len({s.split('.', 1)[1].split('.')[0] for s in got}) == len(lines), (t, got)
        same.append(sorted(got))
        for s in got: out[s] = P
    json.dump(dict(islands=dict(sorted(out.items())), same=same), open(os.path.join(FACTS, 'islands_wiki.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('ga×tuyến', len(out), 'cặp khớp bản đồ', stat['khop'], 'cặp bản đồ chưa có', stat['them'], 'trái', stat['trai'])
if __name__ == '__main__': main()
