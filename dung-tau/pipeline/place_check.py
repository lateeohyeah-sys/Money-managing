"""Quán trong kho Overture có toạ độ cãi lại chính địa chỉ ghi kèm (khoảng 2 % số nơi so được, phần lớn do trang tự khai đặt nhầm ghim).
Trọng tài là tên ga nằm trong tên chi nhánh ("…経堂店"): khi hai bên khác nhau thì địa chỉ đúng khoảng 87 %, toạ độ 13 %. Vì vậy app đi theo địa chỉ, tới giữa khu phố, và ghi rõ là vị trí chưa chắc.
Ra: data/doubt.bin.gz = n (u32) · n mã nơi (u32, tăng dần) · n số thứ tự khu phố trong towns.bin (u16; 65535 = địa chỉ trùng tên ở nhiều nơi, chỉ cảnh báo).
Chạy sau build_places.py. Thêm --check để in phép thử trọng tài."""
import collections, glob, gzip, json, os, re, struct, sys, time, unicodedata
import numpy as np, pyarrow.compute as pc, pyarrow.parquet as pq
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_places import CORP
from lib import db as dbm
from lib.paths import DATA, OVERTURE
from lib.text import key as skey
FAR, OUT = 700, os.path.join(DATA, 'doubt.bin.gz')
tw = gzip.open(os.path.join(DATA, 'towns.bin.gz')).read(); hl = int.from_bytes(tw[:4], 'little'); H = json.loads(tw[4:4+hl]); M = H['meta']; A = {a[0]: np.frombuffer(tw, 'u2', a[3], 4 + hl + a[2]) for a in H['arrays'] if a[0] != 'grid'}
LA0, LA1, LO0, LO1 = M['box']; names, C, ct = M['names'].split('\n'), M['cities'], A['city']; la, lo = LA0 + A['lat'] / 65535 * (LA1 - LA0), LO0 + A['lon'] / 65535 * (LO1 - LO0)
P2 = np.c_[la * 111000, lo * 90500].astype('f4'); size = np.concatenate([np.partition(np.hypot(P2[a:a+500, 0, None] - P2[None, :, 0], P2[a:a+500, 1, None] - P2[None, :, 1]), 4, axis=1)[:, 4] for a in range(0, len(P2), 500)])  # khoảng cách tới khu phố gần thứ tư: cỡ của khu
far = lambda i, y, x: float(np.hypot((la[i] - y) * 111000, (lo[i] - x) * 90500))
K = lambda s: unicodedata.normalize('NFKC', s).replace('ヶ', 'ケ').replace('ケ', 'が').replace('が谷', 'ケ谷')
by, lone, suf = (collections.defaultdict(list) for _ in range(3))
for i, n in enumerate(names): by[K(n)].append(i); lone[re.sub(r'\d+丁目$', '', K(n))].append(i)
for k in list(by):   # địa chỉ hay viết thiếu chữ: 三崎町 = 神田三崎町, 本町 = 日本橋本町, 柿の木坂 = 柿の木坂町
    if m := re.match(r'^(神田|日本橋|麹町|大字|字|元|北|南|東|西)(.{2,})$', k): suf[m[2]].extend(by[k])
    if m := re.match(r'^(.{2,})町(\d+丁目)?$', k): suf[m[1] + (m[2] or '')].extend(by[k])
KJ = '〇一二三四五六七八九'
def num(x):
    if x.isdigit(): return str(int(x))
    if '十' in x: a, b = x.split('十', 1); return str((KJ.index(a) if a in KJ and a else 1) * 10 + (KJ.index(b) if b in KJ and b else 0))
    return str(KJ.index(x)) if x in KJ else x
CITY = re.compile('(' + '|'.join(map(re.escape, sorted({x for c in C for x in (c[1], re.sub('^.*?郡', '', c[1]), re.sub(r'^.*?市(?=.+区$)', '', c[1]))}, key=len, reverse=True))) + ')')
HEAD = re.compile(r'^(〒?\s*\d{3}-?\d{4}\s*)?(日本、?)?(東京都|神奈川県|埼玉県|千葉県|茨城県|群馬県|栃木県|静岡県|山梨県)?\s*'); TOWN = re.compile(r'\s*([^\d\-\s,]+?)\s*(\d+|[一二三四五六七八九十]+)\s*(丁目|[-−ー‐–の]|番)')
def towns(s, local):
    """(các khu phố mà địa chỉ có thể chỉ tới, có chắc là khu ấy không). Khu khớp đúng chữ đứng trước. Không đọc được thì None. Địa chỉ không ghi quận mà tên khu trùng ở nhiều quận, quận ghi kèm lại không có khu ấy: không chắc."""
    s = HEAD.sub('', unicodedata.normalize('NFKC', s)); m = CITY.match(s); cy = None
    if m and TOWN.match(s[m.end():]): cy = m[1]; s = s[m.end():]
    m = TOWN.match(s)
    if not m: return None
    w = K(m[1]); t = f'{w}{num(m[2])}丁目'; T = [t] if m[3] == '丁目' else [t, w]; L = [i for x in T for i in by.get(x, ())]
    if not L: return None
    L += [i for x in T for i in suf.get(x, ())]
    if m[3] != '丁目' and not cy: L += [i for i in lone.get(w, ()) if C[ct[i]][1].endswith(local or '?')]
    if cy: L = [i for i in L if C[ct[i]][1].endswith(cy)]; return (L, True) if L else None
    I = [i for i in L if C[ct[i]][1].endswith(local or '?')]; return (I, True) if I else (L, len({ct[i] for i in lone.get(re.sub(r'\d+丁目$', '', K(names[L[0]])), L)} | {ct[i] for i in L}) == 1)
def hash32(name, a, b):
    h = 2166136261
    for c in struct.unpack(f'<{len(name.encode("utf-16-le")) // 2}H', name.encode('utf-16-le')) + (a, b): h = ((h ^ c) * 16777619) & 0xffffffff
    return h
q16 = lambda v, a, b: np.clip(np.round((v - a) / (b - a) * 65535), 0, 65535).astype('u2')
def setD(d): global D; D = d
def scan(f):
    b = gzip.open(f).read(); m = struct.unpack_from('<I', b)[0]; u = np.frombuffer(b, 'u1', 4 * m, 4).reshape(4, m).astype('u4'); A, B = (u[0] << 8 | u[1]).tolist(), (u[2] << 8 | u[3]).tolist(); have, clash = set(), set()
    for n, a, b in zip(b[4 + 7 * m:].decode().split('\n'), A, B):
        if d := D.get(h := hash32(n, a, b)): (have if d[0] == a << 16 | b and d[2] == n else clash).add(h)
    return have, clash
def main(check):
    T0 = time.time(); st = collections.defaultdict(list)
    for n, a, b in dbm.connect().execute('SELECT name_ja,lat,lon FROM station'):
        if len(n) > 1: st[n].append((a, b))
    BR = re.compile('(' + '|'.join(map(re.escape, sorted(st, key=len, reverse=True))) + r')(駅前|駅|東口|西口|南口|北口|本|中央)*店')
    t = pq.read_table(os.path.join(OVERTURE, 'places.parquet'), columns=['names', 'addresses', 'confidence', 'operating_status', 'bbox']); bb = t['bbox'].combine_chunks(); X, Y = bb.field('xmin').to_numpy(), bb.field('ymin').to_numpy(); cf = np.nan_to_num(t['confidence'].to_numpy(), nan=.5); shut = t['operating_status'].to_pylist()
    ad = t['addresses'].combine_chunks(); of = ad.offsets.to_numpy(); free, loc = ad.values.field('freeform').to_pylist(), ad.values.field('locality').to_pylist(); nm = pc.struct_field(t['names'], 'primary').to_pylist(); qa, qb = q16(Y.astype('f8'), LA0, LA1), q16(X.astype('f8'), LO0, LO1)
    n = 0; bad = []; good = set(); vote = collections.Counter(); show = collections.defaultdict(list); cell = lambda y, x: (int(y // .003), int(x // .0035))
    for k in range(t.num_rows):
        if cf[k] < .45 or shut[k] == 'permanently_closed' or not nm[k] or of[k+1] <= of[k] or not free[of[k]] or not (LA0 < Y[k] < LA1 and LO0 < X[k] < LO1): continue
        y, x = float(Y[k]), float(X[k]); L = towns(free[of[k]], loc[of[k]])
        if not L: continue
        L, sure = L; n += 1; name = re.sub(r'\s+', ' ', CORP.sub('', nm[k].replace('\n', ' ').strip()).strip() or nm[k].strip())[:64].strip(); d, i = min((far(j, y, x), j) for j in L); kk = skey(name)
        if d < (max(FAR, 2.2 * size[i]) if names[i].endswith('丁目') else max(2500, 5 * size[i])): good.add((kk, *cell(y, x))); continue
        m = BR.search(nm[k]); S = st[m[1]] if m else []; near = lambda a, b: min((np.hypot((p[0] - a) * 111000, (p[1] - b) * 90500) for p in S), default=9e9); top = K(names[L[0]]); L.sort(key=lambda j: (K(names[j]) != top, near(la[j], lo[j]) if S else far(j, y, x))); E = [j for j in L if K(names[j]) == top]; one = near(la[L[0]], lo[L[0]]) < 1500 or all(far(j, la[L[0]], lo[L[0]]) < 1500 for j in E)
        if S:
            a, b = near(y, x), near(la[L[0]], lo[L[0]]); v = 'toạ độ' if a < 1000 and b > 1500 else 'địa chỉ' if b < 1000 and a > 1500 else 'không rõ'; vote[v, sure] += 1; show[v].append((round(d), nm[k], free[of[k]], loc[of[k]], names[L[0]]))
            if v == 'toạ độ' or v == 'không rõ' and not sure: continue
        elif not sure: continue
        bad.append((kk, cell(y, x), hash32(name, int(qa[k]), int(qb[k])), int(qa[k]) << 16 | int(qb[k]), L[0] if one else 65535, name))
    D = {h: (p, i, s) for kk, (r, c), h, p, i, s in bad if not any((kk, r + a, c + b) in good for a in (-1, 0, 1) for b in (-1, 0, 1))}; print(f'{n} nơi so được với địa chỉ, {len(bad)} nơi cãi nhau, {len(D)} sau khi bỏ nơi có bản ghi khác xác nhận', dict(vote), '%.0fs' % (time.time() - T0), flush=True)
    if check: [print(v, *e) for v in show for e in show[v][::max(1, len(show[v]) // 12)]]
    with Pool(4, setD, (D,)) as pool: Z = pool.map(scan, sorted(glob.glob(os.path.join(DATA, 'poi', 's', '*.bin.gz'))), 24)
    have, clash = (set().union(*(z[q] for z in Z)) for q in (0, 1))   # chỉ giữ nơi thật sự có trong mảnh dữ liệu; nơi khác mà trùng mã thì bỏ hẳn mã đó
    R = sorted((h, D[h][1]) for h in have - clash); open(OUT, 'wb').write(gzip.compress(struct.pack('<I', len(R)) + np.array([r[0] for r in R], '<u4').tobytes() + np.array([r[1] for r in R], '<u2').tobytes(), 9, mtime=0))
    print(f'{len(R)} nơi trong app có vị trí chưa chắc, {sum(r[1] == 65535 for r in R)} nơi chỉ cảnh báo; {os.path.getsize(OUT) // 1024} KB', '%.0fs' % (time.time() - T0))
if __name__ == '__main__': main('--check' in sys.argv)
