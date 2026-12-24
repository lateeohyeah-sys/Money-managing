#!/usr/bin/env python3
"""Ga nào ra được cả hai phía đường ray (có 東口 và 西口, 南口 và 北口, 自由通路, 橋上駅舎) → facts/station_sides.json
Bản đồ đường của OpenStreetMap hay thiếu lối đi trong nhà ga; không biết điều này thì 大宮 hay 川口 bị tính phải đi vòng xa để sang bên kia."""
import json, os
from lib import wiki, mt3d as M
from lib.paths import FACTS
PAIRS = [('東口', '西口'), ('南口', '北口'), ('東出口', '西出口'), ('南出口', '北出口')]
def main():
    both, miss = [], []
    for r in M.RAIL.values():
        for s in r['stations']:
            p = wiki.first(M.articles(s))
            if not p: miss.append(s); continue
            x = p['text']
            if '自由通路' in x or '橋上駅' in x or any(a in x and b in x for a, b in PAIRS): both.append(s)
    json.dump(sorted(both), open(os.path.join(FACTS, 'station_sides.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('hai phía', len(both), 'thiếu bài', len(miss))
if __name__ == '__main__': main()
