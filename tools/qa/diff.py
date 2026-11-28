#!/usr/bin/env python3
"""python3 tools/qa/diff.py a.png b.png [out.png] : écart moyen absolu (0–255) + image [a | b | différence amplifiée]."""
import sys
from PIL import Image, ImageChops

a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB").resize(a.size)
d = ImageChops.difference(a, b)
px = list(d.getdata())
mean = sum(sum(p) for p in px) / (3 * len(px))
print(f"écart moyen : {mean:.2f}/255")
if len(sys.argv) > 3:
    w, h = a.size
    sheet = Image.new("RGB", (w * 3, h))
    sheet.paste(a, (0, 0)); sheet.paste(b, (w, 0))
    sheet.paste(d.point(lambda v: min(255, v * 4)), (2 * w, 0))
    sheet.thumbnail((2900, 540)); sheet.save(sys.argv[3])
