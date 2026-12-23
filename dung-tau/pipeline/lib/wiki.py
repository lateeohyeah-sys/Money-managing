"""Đọc wikitext ja.wikipedia đã lưu (Special:Export, 40 trang một lần, nghỉ giữa các lần).

Nội dung Wikipedia theo CC BY-SA 4.0; ở đây chỉ rút dữ kiện (số km, mã ga, số sân ga).
"""
import hashlib, json, os, re, time
from .paths import WIKI

UA = {'User-Agent': 'KantoRailDataBuild/0.1 (offline data build; python-requests)'}

def _fn(lang, t):
    return os.path.join(WIKI, lang + '_' + hashlib.sha1(t.encode()).hexdigest()[:20] + '.json')

def load(t, lang='ja', follow=3):
    f = _fn(lang, t)
    if not os.path.exists(f):
        return None
    with open(f, encoding='utf-8') as h:
        d = json.load(h)
    m = re.match(r'\s*#(?:REDIRECT|転送|重定向|redirect)\s*:?\s*\[\[([^\]\|#]+)', d.get('text', '') or '', re.I)
    if m and follow:
        return load(m.group(1).strip(), lang, follow - 1)
    return None if d.get('missing') else d

def have(t, lang='ja'):
    return os.path.exists(_fn(lang, t))

def first(cands, lang='ja'):
    """Trang đầu tiên có thật trong các tên có thể của một bài."""
    return next((p for p in (load(c, lang) for c in cands) if p), None)

def todo(cands, lang='ja'):
    """Tên kế tiếp cần tải để biết bài nào có thật (None = đã rõ)."""
    for c in cands:
        if not have(c, lang): return c
        if load(c, lang): return None

class TooMany(RuntimeError): pass

def fetch(titles, lang='ja', batch=40, pause=2.0):
    """Tải các trang chưa có trong cache (và trang đích của trang đổi hướng)."""
    import requests, xml.etree.ElementTree as ET
    os.makedirs(WIKI, exist_ok=True)
    s = requests.Session(); s.headers.update(UA)
    def get(ts):
        todo = [t for t in dict.fromkeys(ts) if not os.path.exists(_fn(lang, t))]
        for i in range(0, len(todo), batch):
            b = todo[i:i + batch]
            for k in range(3):
                r = s.post(f'https://{lang}.wikipedia.org/w/index.php?title=Special:Export',
                           data={'pages': '\n'.join(b), 'curonly': '1', 'action': 'submit'}, timeout=120)
                if r.status_code == 200 and r.text.lstrip().startswith('<mediawiki'):
                    break
                if r.status_code == 429 or 'too many requests' in r.text.lower():   # máy chủ bảo thôi thì thôi, không cố thêm; phần đã tải vẫn còn
                    raise TooMany('Wikipedia báo quá nhiều yêu cầu: dừng ở đây, hôm khác chạy tiếp')
                time.sleep(int(r.headers.get('retry-after') or 10 * (k + 1)))
            else:
                raise RuntimeError('Special:Export không trả lời')
            root = ET.fromstring(r.content); ns = root.tag[:root.tag.index('}') + 1]; got = {}
            for p in root.findall(ns + 'page'):
                rev = p.find(ns + 'revision'); t = p.find(ns + 'title').text
                got[t] = {'title': t, 'rev': rev.find(ns + 'id').text, 'ts': rev.find(ns + 'timestamp').text,
                          'text': rev.find(ns + 'text').text or ''}
            for t in b:
                g = got.get(t) or got.get(t.replace('_', ' '))
                with open(_fn(lang, t), 'w', encoding='utf-8') as h:
                    json.dump(g or {'title': t, 'missing': True}, h, ensure_ascii=False)
            time.sleep(pause)
    get(titles)
    for _ in range(3):
        need = []
        for t in titles:
            f = _fn(lang, t)
            d = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
            m = re.match(r'\s*#(?:REDIRECT|転送)\s*:?\s*\[\[([^\]\|#]+)', d.get('text', '') or '', re.I)
            if m:
                need.append(m.group(1).strip())
        need = [t for t in need if not os.path.exists(_fn(lang, t))]
        if not need:
            break
        get(need)
