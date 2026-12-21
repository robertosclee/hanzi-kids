"""Knip een ChatGPT-vel (2 rijen x 5 kaarten, 1536x1024) in losse plaatjes zonder titel.

Gebruik: python tools/cut_sheet.py VEL.png 一二三四五六七八九十 [UITVOERMAP]
Een '_' in de reeks slaat die kaart over (bijv. als hij fout is).
Woorden: scheid met spaties, bijv. "媽媽 爸爸 _ 姐姐 ...".
"""
import sys
from pathlib import Path
from PIL import Image

src, chars = sys.argv[1], sys.argv[2]
chars = chars.split() if " " in chars.strip() else list(chars)
out = Path(sys.argv[3] if len(sys.argv) > 3 else "/tmp/sheet")
out.mkdir(parents=True, exist_ok=True)
im = Image.open(src).convert("RGB")
sx, sy = im.width / 1536, im.height / 1024
xs = [(12, 315), (328, 612), (624, 915), (928, 1220), (1233, 1525)]
ys = [(88, 495), (590, 990)]
cells = [(x, y) for y in ys for x in xs]
for ch, ((x0, x1), (y0, y1)) in zip(chars, cells):
    if ch == "_":
        continue
    im.crop((int((x0 + 6) * sx), int(y0 * sy), int((x1 - 6) * sx), int((y1 - 6) * sy))).save(out / f"{ch}.png")
print("geknipt:", " ".join(c for c in chars if c != "_"))
