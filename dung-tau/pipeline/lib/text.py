"""Chuẩn hoá chữ để tìm kiếm — phải cho cùng kết quả với js/engine/text.js (tests/search.test.js so khớp hai bản)."""
import re, unicodedata
OLD = '澤沢邊辺邉辺廣広濱浜﨑崎髙高國国學学齋斎齊斎斉斎龍竜櫻桜壽寿榮栄嶋島會会醫医藥薬驛駅圓円澁渋瀧滝檜桧靜静鐵鉄豐豊條条惠恵眞真嶽岳曾曽籠篭鷗鴎冨富峯峰舘館壺壷澪澪圖図實実對対德徳繪絵藝芸讀読賣売臺台灣湾萬万與与礒磯埜野埼崎'
MAP = {OLD[i]: OLD[i+1] for i in range(0, len(OLD), 2)}
_s = 'ぁあぃいぅうぇえぉおっつゃやゅゆょよゎわぢじづずゐいゑえゔぶ'
MAP.update({_s[i]: _s[i+1] for i in range(0, len(_s), 2)})
TR = {i: chr(i - 0x60) for i in range(0x30a1, 0x30f7)}
for k, v in list(TR.items()): TR[k] = MAP.get(v, v)
TR.update({ord(k): v for k, v in MAP.items()}); TR[ord('đ')] = 'd'
GA = re.compile(r'([\u3400-\u9fff々])[ヶケヵカがゖけか](?=[\u3400-\u9fff])')
DROP = re.compile('[^0-9a-z\u3041-\u3096\u3400-\u9fff\u3005\uac00-\ud7a3\U00010000-\U0010ffff]')
MARK = re.compile('[\u0300-\u036f]')
def key(s):
    s = unicodedata.normalize('NFKC', s).replace('𠮷', '吉').lower()
    if not s.isascii(): s = unicodedata.normalize('NFC', MARK.sub('', unicodedata.normalize('NFD', s)))
    return DROP.sub('', GA.sub(r'\1が', s).translate(TR))
def hash_of(k, n):
    return (((ord(k[0]) * 131 + (ord(k[1]) if len(k) > 1 else 0)) * 2654435761 % 4294967296) >> 8) % n
KN = {c: i + 1 for i, c in enumerate('一二三四五六七八九')}
def kanji_num(s):
    v = c = 0
    for x in s:
        if x == '十': v += (c or 1) * 10; c = 0
        else: c = KN.get(x, 0)
    return v + c
CH = re.compile(r'([一二三四五六七八九十]+)(?=丁目)')
def chome(s): return CH.sub(lambda m: str(kanji_num(m[1])), unicodedata.normalize('NFKC', s))
