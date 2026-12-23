#!/usr/bin/env python3
"""Cách đọc (kana) của từng ga từ bài ja.wikipedia → facts/stations_wiki.json {bài: [kana, romaji]}"""
import json, os, re, sys, unicodedata
from collections import Counter, defaultdict
from lib import wiki, mt3d as M
from lib.wikitable import strip
from lib.paths import FACTS

KANA = r'[ぁ-ゖゝゞァ-ヺーヽヾ・\s　0-9０-９A-Za-z]+'
def hira(s): return ''.join(chr(ord(c)-0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
def article(s):
    t = M.STA[s]['title'].get('ja-Wiki')
    for c in ([t] if t else []) + [M.ja(s) + x for x in ('駅', '停留場', '電停')]:
        p = wiki.load(c)
        if p: return p
def main():
    out = {}; bad = []
    for l, r in M.RAIL.items():
        for s in r['stations']:
            p = article(s); n = M.ja(s)
            if not p: bad.append(s); continue
            x = p['text']; head = x[:x.find('\n==') if '\n==' in x else 8000]; k = None
            # 1) mở đầu bài: '''飯田橋駅'''（いいだばしえき）
            for m in re.finditer(r"'''\s*([^'\n]{1,60}?)\s*'''\s*(?:<ref.*?</ref>|\{\{.*?\}\})?\s*[（(]\s*(" + KANA + r')', re.sub(r'<!--.*?-->|<ref[^>/]*/>', '', head)):
                w = strip(m[1]); y = re.sub(r'\s|　', '', m[2])
                if M.key(w) == M.key(n) or M.key(n) in M.key(w):
                    y = hira(re.split(r'、|・えき', y)[0]); y = re.sub(r'(えき|ていりゅうじょう|でんてい|ていりゅうじよう)$', '', y)
                    if y and re.search('[ぁ-ん]', y): k = y; break
            if not k: # 2) hộp thông tin
                m = re.search(r'\|\s*(?:よみがな|駅名かな|ふりがな|かな|よみ)\s*=\s*(' + KANA + ')', x)
                if m: k = re.sub(r'(えき|ていりゅうじょう|でんてい)$', '', hira(re.sub(r'\s|　', '', m[1])))
            if not k and re.fullmatch(r'[ぁ-んァ-ヶー・]+', n): k = hira(n)
            if k: out[s] = k
            else: bad.append(s)
    json.dump(out, open(os.path.join(FACTS, 'stations_wiki.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'thiếu', len(bad), [M.ja(b) for b in bad][:80])
if __name__ == '__main__': main()
