#!/usr/bin/env python3
"""Nén hình đã vẽ (<thư mục>/151.png, hình vẽ lại là 153-2.png) sang img/ cùng tên, rồi đo màu mép hình cho js/data/mau.js.
    python3 tools/ve/nen.py <thư mục png> [số thẻ…]        cần: pip install pillow numpy"""
import re, sys
from pathlib import Path
import numpy as np
from PIL import Image

APP = Path(__file__).resolve().parents[2]
SRC, only = Path(sys.argv[1]), set(map(int, sys.argv[2:]))
FIRST = 1  # thẻ công sở vẽ lại thì cũng qua đây


def bands(col):
    """Cột điểm ảnh ở mép (600 dòng) → [[màu, hết ở dòng nào]…], bỏ dải mỏng và vật chạm mép."""
    out, a = [], 0
    for y in range(1, len(col) + 1):
        if y == len(col) or np.abs(col[y] - col[a]).sum() > 20:
            if y - a > 14:
                c = np.median(col[a:y], axis=0)
                if out and np.abs(out[-1][0] - c).sum() < 20:
                    out[-1][1] = y
                else:
                    out.append([c, y])
            a = y
    i = 1
    while i < len(out) - 1:  # vật kẹp giữa hai dải cùng màu
        if np.abs(out[i - 1][0] - out[i + 1][0]).sum() < 20:
            out[i - 1][1] = out[i + 1][1]
            del out[i:i + 2]
            i = max(1, i - 1)
        else:
            i += 1
    return out


hexa = lambda c: "#%02x%02x%02x" % tuple(int(round(v)) for v in c)
text = lambda b: " ".join(hexa(c) if i == len(b) - 1 else f"{hexa(c)} {y / 6:.1f}".replace(".0", "") for i, (c, y) in enumerate(b))

mau = APP / "js/data/mau.js"
src = mau.read_text("utf-8")
rows = re.findall(r"^  \['#.*\],$", src, re.M)
total = 0
for png in sorted(SRC.glob("*.png"), key=lambda p: (len(p.stem), p.stem)):
    m = re.fullmatch(r"(\d{3})(-\d+)?", png.stem)
    n = int(m[1]) if m else 0
    if n < FIRST or (only and n not in only):
        continue
    im = Image.open(png).convert("RGB")
    to = APP / f"img/{png.stem}.webp"
    im.save(to, "WEBP", quality=82, method=6)
    total += to.stat().st_size
    a = np.asarray(im).astype(float)
    left, right = bands(a[:, 1:4].mean(1)), bands(a[:, -4:-1].mean(1))
    if len(left) > 4: left = right
    if len(right) > 4: right = left
    L, R = text(left), text(right)
    top = hexa(np.median(a[2, 300:600], axis=0))
    row = f"  ['{top}', '{L if L == R else L + '|' + R}'],"
    if n <= len(rows): rows[n - 1] = row
    else:
        assert n == len(rows) + 1, f"thiếu màu của thẻ {len(rows) + 1}"
        rows.append(row)
    if max(len(left), len(right)) > 3: print("nhiều dải màu ở mép:", n, L, "|", R)
head = src[: src.index("export const SKY")].replace("1–250.", "1–350.")
mau.write_text(head + "export const SKY = [\n" + "\n".join(rows) + "\n];\n", "utf-8")
print(f"{len(rows)} thẻ có màu, vừa nén {total // 1024} KB")
