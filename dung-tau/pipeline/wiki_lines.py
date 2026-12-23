#!/usr/bin/env python3
"""Rút từ bài viết từng tuyến trên ja.wikipedia: số km khai thác (営業キロ), mã ga (駅番号), bảng dừng/lướt.

Kết quả: facts/wiki_lines.json
  {tuyến: {page, rev, date, chk, km:{ga:km}, code:{ga:mã}, stops:{loại tàu:{ga:'●|｜|…'}}}}
`chk` = tỉ lệ các đoạn mà hiệu hai số km luỹ kế đúng bằng cột "giữa hai ga" (tự kiểm trong bảng).
"""
import json, os, re, sys
from collections import defaultdict
from lib import mt3d as M, wiki
from lib.paths import FACTS
from lib.wikitable import tables, grid, strip

PAGE = {'YokohamaSeaside.KanazawaSeaside': '横浜シーサイドライン金沢シーサイドライン',
        'JR-Central.Tokaido': '東海道線 (静岡地区)', 'JR-East.Tokaido': '東海道線 (JR東日本)',
        'Seibu.SeibuChichibu': '西武池袋線', 'JR-East.ShonanShinjuku': '湘南新宿ライン', 'JR-East.JobanRapid': '常磐快速線'}
STOPMARK = re.compile(r'^[●○◎■□▲△▼▽◆◇★☆｜|∥‖＝=レ↓↑→←\-－―ー∩通※*＊A-Za-z0-9<>〇◯丨│┃]{1,4}$')

def title(line):
    return PAGE.get(line) or M.RAIL[line]['title'].get('ja-Wiki') or M.RAIL[line]['title']['ja']

def names(raw):
    out = []
    raw = re.sub(r'<ref[^>/]*/>', '', raw)
    raw = re.sub(r'<ref[^>]*>.*?</ref>', '', raw, flags=re.S)
    for m in re.finditer(r'\[\[([^\]\|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]', raw):
        for x in (m.group(2), m.group(1)):
            if x:
                out.append(M.key(strip(x)))
    t = re.sub(r'\{\{[^{}]*\}\}', '', strip(raw))
    for x in re.split(r'[/\n#【（(\*＊※]', t):
        if x.strip():
            out.append(M.key(x))
    return out

def num(c):
    c = re.sub(r'\{\{[^{}]*\}\}', '', strip(c))
    m = re.search(r'(?<![\d.])(\d{1,3}\.\d+|\d{1,3})(?![\d])', c)
    return float(m.group(1)) if m else None

def solve(line, skip=()):
    page = wiki.load(title(line))
    if not page:
        return None
    ids = defaultdict(list)
    for s in M.RAIL[line]['stations']:
        if s not in skip:
            ids[M.key(M.ja(s))].append(s)
    best = None
    for _, _, tx, _ in tables(page['text']):
        g = grid(tx, raw=True)
        if len(g) < 3:
            continue
        W = max(len(r) for r in g); col = defaultdict(dict)
        for i, r in enumerate(g):
            for c, x in enumerate(r[:6]):
                k = next((n for n in names(x) if n in ids), None)
                if k:
                    col[c][i] = k
        if not col:
            continue
        c0 = max(col, key=lambda c: (len(set(col[c].values())), -c)); nm = col[c0]
        if len(set(nm.values())) < max(2, len(ids) * 0.45):
            continue
        rows = sorted(nm)
        cols = [[num(r[c]) if c < len(r) and re.search(r'\d\.\d|^\s*(?:\{\{[^}]*\}\})?\s*0\s*$', strip(r[c])) else None for r in g] for c in range(W)]
        for c in range(W):
            if c == c0:
                continue
            v = cols[c]
            have = [i for i in range(rows[0], len(g)) if v[i] is not None]
            hs = [i for i in rows if v[i] is not None]
            if len(hs) < len(rows) * 0.6 or len(hs) < 2:
                continue
            seq = [v[i] for i in have]
            up = sum(a <= b for a, b in zip(seq, seq[1:])) / max(1, len(seq) - 1)
            dn = sum(a >= b for a, b in zip(seq, seq[1:])) / max(1, len(seq) - 1)
            if max(up, dn) < 0.85:
                continue
            chk = 0; ref = None
            for q in range(W):
                if q in (c, c0):
                    continue
                w = cols[q]; n = ok = 0
                for a, b in zip(have, have[1:]):
                    if w[b] is None or v[a] == v[b]:
                        continue
                    n += 1; ok += abs(abs(v[b] - v[a]) - w[b]) < 0.051
                if n >= max(1, len(have) * 0.5) and ok / n > chk:
                    chk = ok / n; ref = q
            sc = (len(set(nm[i] for i in hs)), round(chk, 2), max(up, dn), -c)
            if best is None or sc > best[0]:
                best = (sc, g, c0, nm, c, W)
    if not best:
        return None
    sc, g, c0, nm, c, W = best
    out = dict(page=page['title'], rev=page['rev'], date=page['ts'][:10], chk=sc[1], km={}, code={}, stops={})
    used = defaultdict(list); rowof = {}
    for i in sorted(nm):
        v = num(g[i][c]) if c < len(g[i]) else None
        k = nm[i]
        if v is None:
            continue
        if used[k] and used[k][-1] == v:
            continue
        n = len(used[k])
        if n < len(ids[k]):
            s = ids[k][n]; out['km'][s] = v; rowof[s] = i; used[k].append(v)
    for s, i in rowof.items():
        for cc in range(0, c0):
            for q in ([strip(g[i][cc])] if cc < len(g[i]) else []):
                m = re.search(r'(?<![A-Za-z])([A-Z]{1,3})\s*-?\s*(\d{2})(?!\d)', re.sub(r'\{\{(?:[^|{}]*\|)?([^{}]*)\}\}', lambda z: z.group(1).replace('|', ''), q))
                if m:
                    out['code'][s] = m.group(1) + m.group(2)
    # cột dừng / lướt: tiêu đề là tên loại tàu, ô toàn ký hiệu
    head = [' '.join(dict.fromkeys(re.sub(r'\{\{縦書き\|([^|{}]*)[^{}]*\}\}', r'\1', strip(g[r][q])).replace('\n', '') for r in range(min(3, min(rowof.values()) if rowof else 3)) if q < len(g[r]))) for q in range(W)]
    for q in range(max(c0, c) + 1, W):
        vals = {}
        for s, i in rowof.items():
            if q < len(g[i]):
                t = re.sub(r'\{\{縦書き\|([^|{}]*)[^{}]*\}\}', r'\1', strip(g[i][q])).strip()
                if t and STOPMARK.match(t):
                    vals[s] = t
        if len(vals) >= max(2, len(rowof) * 0.4) and head[q]:
            out['stops'].setdefault(head[q], vals)
    return out

def main():
    miss = [t for t in {title(l) for l in M.RAIL} if wiki.load(t) is None]
    if miss:
        wiki.fetch(miss)
    out = {}
    for l in M.RAIL:
        r = solve(l)
        if not r:
            print('không có bảng:', l, title(l)); continue
        left = [s for s in M.RAIL[l]['stations'] if s not in r['km']]
        if len(left) >= 3:
            r2 = solve(l, skip=set(r['km']))
            if r2 and r2['km']:
                for k in ('km', 'code'):
                    r[k].update({a: b for a, b in r2[k].items() if a not in r[k]})
                for t, v in r2['stops'].items():
                    r['stops'].setdefault(t, {}).update(v)
        left = [s.split('.', 2)[2] for s in M.RAIL[l]['stations'] if s not in r['km']]
        if left or r['chk'] < 0.8:
            print(f"{l}: {len(r['km'])}/{len(M.RAIL[l]['stations'])} chk={r['chk']} thiếu {left[:10]}")
        out[l] = r
    json.dump(out, open(os.path.join(FACTS, 'wiki_lines.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print('tuyến', len(out), 'ga có km', sum(len(r['km']) for r in out.values()), 'ga có mã', sum(len(r['code']) for r in out.values()))

if __name__ == '__main__':
    main()
