"""Hình dạng đường ray để vẽ bản đồ: từ Mini Tokyo 3D (MIT) → data/shapes.bin.gz.
Với mỗi ga×tuyến i: đoạn đường từ ga đó tới ga kế tiếp của tuyến (tuyến vòng: ga cuối nối về ga đầu).
Đơn vị 1e-5 độ. Chỉ để vẽ; không dùng để tính giờ hay giá."""
import json, os, sys, numpy as np
from lib import pack as PK
SRC = os.environ.get('SRC_MT3D', '/home/user/nagix/mini-tokyo-3d'); HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data')
KX, KY = 90200.0, 110900.0   # m trên một độ quanh vĩ độ 35,7

def seglen(P): d = np.diff(P, axis=0) * [KX, KY]; return np.hypot(d[:, 0], d[:, 1])
def cum(P): return np.concatenate([[0], np.cumsum(seglen(P))])
def locate(P, C, q, r):
    """mọi vị trí dọc đường P ở gần điểm q (cực tiểu cục bộ trong r mét): [(mét dọc đường, cách bao xa)]"""
    a = P[:-1] * [KX, KY]; d = np.diff(P * [KX, KY], axis=0); w = np.array(q) * [KX, KY]; L = np.maximum((d ** 2).sum(1), 1e-9)
    t = np.clip(((w - a) * d).sum(1) / L, 0, 1); m = np.hypot(*(a + d * t[:, None] - w).T); s = C[:-1] + np.sqrt(L) * t; out = []
    for i in np.argsort(m):
        if m[i] > r and out: break
        if all(abs(s[i] - x[0]) > 600 for x in out): out.append((s[i], m[i]))
        if len(out) > 5: break
    return out
def cut(P, C, a, b):
    lo, hi = min(a, b), max(a, b); at = lambda s: [np.interp(s, C, P[:, 0]), np.interp(s, C, P[:, 1])]
    Q = np.array([at(lo), *P[(C > lo) & (C < hi)], at(hi)]); return Q if a <= b else Q[::-1]
def dp(P, tol):
    if len(P) < 3: return P
    keep = np.zeros(len(P), bool); keep[[0, -1]] = True; st = [(0, len(P) - 1)]; M = P * [KX, KY]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        d = M[b] - M[a]; L = np.hypot(*d); v = M[a+1:b] - M[a]; h = np.hypot(v[:, 0], v[:, 1]) if L < 1 else abs(v[:, 0] * d[1] - v[:, 1] * d[0]) / L; k = int(np.argmax(h))
        if h[k] > tol: keep[a + 1 + k] = True; st += [(a, a + 1 + k), (a + 1 + k, b)]
    return P[keep]

def main():
    R = {r['id']: r for r in json.load(open(os.path.join(SRC, 'data/coordinates.json')))['railways']}; memo = {}
    def line(i, depth=0):
        if i in memo: return memo[i]
        if i not in R or depth > 8: return None
        memo[i] = None; out = []
        for s in R[i]['sublines']:
            P = np.array([c[:2] for c in s['coords']], float)
            if s['type'] != 'main' and len(P) < 5:   # chỉ ghi hai đầu, đi nhờ đường của tuyến khác
                for side in ('start', 'end'):
                    b = (s.get(side) or {}).get('railway'); B = line(b, depth + 1) if b else None
                    if B is None: continue
                    C = cum(B); a, e = locate(B, C, P[0], 300), locate(B, C, P[-1], 300); x = min(((abs(u[0] - v[0]), u, v) for u in a for v in e), key=lambda z: z[0] + 3 * (z[1][1] + z[2][1]))
                    if x[1][1] < 300 and x[2][1] < 300 and x[0] < 3 * np.hypot(*((P[0] - P[-1]) * [KX, KY])) + 200: P = cut(B, C, x[1][0], x[2][0]); break
            out.append(P)
        Q = [out[0]]
        for P in out[1:]:
            Q.append(P)
        memo[i] = np.concatenate(Q); memo[i] = memo[i][np.concatenate([[True], (np.abs(np.diff(memo[i], axis=0)).sum(1) > 1e-7)])]; return memo[i]
    net = PK.load(os.path.join(DATA, 'network.bin.gz')); lines = net['meta']['lines']; la, lo, st = net['sLat'], net['sLon'], net['pSta']
    n = np.zeros(len(st), 'u2'); x0 = np.zeros(len(st), 'i4'); y0 = np.zeros(len(st), 'i4'); dx, dy = [], []; straight = []; far = []
    for id_, op, ja, en, color, code, asc, desc, upd, first, count, loop in lines:
        P = line(id_); C = cum(P) if P is not None else None
        for i in range(first, first + count):
            j = i + 1 if i + 1 < first + count else first if loop else -1
            if j < 0: continue
            A, B = (float(lo[st[i]]), float(la[st[i]])), (float(lo[st[j]]), float(la[st[j]])); d = np.hypot((A[0] - B[0]) * KX, (A[1] - B[1]) * KY); Q = None
            if P is not None:
                a, b = locate(P, C, A, 500), locate(P, C, B, 500); T = C[-1]; best = None
                for u in a:
                    for v in b:
                        for w in ((0,) if not loop else (0, T, -T)):
                            g = abs(v[0] + w - u[0]) + 4 * (u[1] + v[1])
                            if best is None or g < best[0]: best = (g, u, v, w)
                g, u, v, w = best
                if u[1] < 900 and v[1] < 900 and abs(v[0] + w - u[0]) < 2.2 * d + 900:
                    if not w: Q = cut(P, C, u[0], v[0])
                    elif w > 0: Q = np.concatenate([cut(P, C, u[0], T), cut(P, C, 0, v[0])])
                    else: Q = np.concatenate([cut(P, C, u[0], 0), cut(P, C, T, v[0])])
                    far.append(max(u[1], v[1]))
            if Q is None: Q = np.array([A, B]); straight.append((ja, i))
            Q = np.round(dp(Q, 7) * 1e5).astype(int); Q = Q[np.concatenate([[True], np.abs(np.diff(Q, axis=0)).sum(1) > 0])]
            D = np.diff(Q, axis=0); assert np.abs(D).max(initial=0) < 32767
            n[i] = len(Q); x0[i], y0[i] = Q[0]; dx += D[:, 0].tolist(); dy += D[:, 1].tolist()
    size = PK.save(os.path.join(DATA, 'shapes.bin.gz'), {'v': 1, 'src': 'nagix/mini-tokyo-3d (MIT)'}, {'n': n, 'x0': x0, 'y0': y0, 'dx': np.array(dx, 'i2'), 'dy': np.array(dy, 'i2')})
    from collections import Counter
    print('đoạn', int((n > 0).sum()), 'điểm', len(dx), 'thẳng', len(straight), Counter(s[0] for s in straight).most_common(12), 'cách ga trung vị/lớn nhất', np.median(far), max(far), size)
if __name__ == '__main__': main()
