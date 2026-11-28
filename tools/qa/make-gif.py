#!/usr/bin/env python3
"""Assemble les images de tools/qa/readme-demo.js en un GIF animé à durées réelles.

Usage : python3 tools/qa/make-gif.py <dossier-frames> <sortie.gif> [--width 960] [--fps 15] [--colors 160]
Nécessite Pillow (pip install pillow).
"""
import argparse, json, sys
from pathlib import Path
from PIL import Image, ImageChops

ap = argparse.ArgumentParser()
ap.add_argument("frames_dir"); ap.add_argument("out")
ap.add_argument("--width", type=int, default=960)
ap.add_argument("--fps", type=float, default=15)
ap.add_argument("--colors", type=int, default=160)
ap.add_argument("--hold", type=int, default=1500, help="pause (ms) sur la dernière image")
a = ap.parse_args()

d = Path(a.frames_dir)
meta = json.loads((d / "frames.json").read_text())
speed, frames = meta["speed"], meta["frames"]

def load(f):
    im = Image.open(d / f).convert("RGB")
    h = round(im.height * a.width / im.width)
    return im.resize((a.width, h), Image.LANCZOS)

# 1. Échantillonnage : une image toutes les 1/fps s d'animation RÉELLE ; les images identiques sont fusionnées (durée cumulée).
step = 1000.0 / a.fps
kept = []                     # [image, instant nominal]
for fr in frames:
    n = fr["t"] * speed       # instant en temps réel de l'animation (ms)
    if kept and n - kept[-1][1] < step: continue
    im = load(fr["f"])
    if kept and ImageChops.difference(im, kept[-1][0]).getbbox() is None: continue
    kept.append([im, n])
if not kept: sys.exit("aucune image")

durations = [max(20, round((kept[i + 1][1] - kept[i][1]) / 10) * 10) for i in range(len(kept) - 1)] + [a.hold]

# 2. Palette commune (mosaïque d'images échantillonnées) → pas de scintillement entre images.
sample = kept[:: max(1, len(kept) // 24)]
w, h = sample[0][0].size
mosaic = Image.new("RGB", (w, h * len(sample)))
for i, (im, _) in enumerate(sample): mosaic.paste(im, (0, i * h))
pal = mosaic.quantize(colors=a.colors, method=Image.MEDIANCUT, dither=Image.NONE)
imgs = [im.quantize(palette=pal, dither=Image.NONE) for im, _ in kept]

imgs[0].save(a.out, save_all=True, append_images=imgs[1:], duration=durations, loop=0, optimize=True, disposal=1)
size = Path(a.out).stat().st_size / 1e6
print(f"{a.out} : {len(imgs)} images, {sum(durations) / 1000:.1f} s, {size:.1f} Mo")
