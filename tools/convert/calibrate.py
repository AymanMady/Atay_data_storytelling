#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
calibrate.py — Décalage du TEXTE du rendu de référence LibreOffice (ref-NN.png) par rapport à notre rendu.

Pourquoi : pour un interligne EXACT (a:lnSpc/a:spcPts), LibreOffice place la ligne de base ~0,07 em plus bas
que Canva (mesuré : 4,0 px pour Vidaloka 71 px ; voir html_emit.canva_dy et report.md). Le deck suit Canva
(vérité terrain = PDF d'export Canva de la slide 19) ; ce script mesure l'écart de LibreOffice pour chaque
texte afin que le mode de diagnostic `?lo=1` puisse le reproduire et prouver que le reste de l'écart avec
ref-NN.png est nul.

Entrées : tools/convert/out_lo/NN-<id>.png  (rendu avec lo_quirks.css, SANS lo_text.css : fonds identiques à
          ceux de LibreOffice), tools/convert/measure.json (boîtes de texte, node measure.js),
          tools/reference/slides/ref-NN.png.
Sortie  : tools/convert/lo_text.css  (translate: dx dy par texte) et tools/convert/calibration.json.

Méthode : corrélation croisée (FFT) de la version « passe-haut » des deux images, dans la boîte du texte,
affinée au sous-pixel par parabole.   Usage : python tools/convert/calibrate.py
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[1]
sys.path.insert(0, str(HERE))
import deck_config as C          # noqa: E402


def highpass(im, radius=6):
    a = np.asarray(im.convert("L"), dtype=np.float64)
    b = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(radius)), dtype=np.float64)
    return a - b


def xcorr_shift(a, b):
    """(dx, dy) tel que b ≈ a décalée de (dx, dy)  (dy > 0 : b est plus bas que a)."""
    a = a - a.mean()
    b = b - b.mean()
    H, W = a.shape
    fa = np.fft.rfft2(a, s=(2 * H, 2 * W))
    fb = np.fft.rfft2(b, s=(2 * H, 2 * W))
    cc = np.fft.irfft2(fb * np.conj(fa), s=(2 * H, 2 * W))
    iy, ix = np.unravel_index(np.argmax(cc), cc.shape)

    def para(m, c, p):
        d = m - 2 * c + p
        return 0.0 if abs(d) < 1e-12 else 0.5 * (m - p) / d

    ry = iy if iy < H else iy - 2 * H
    rx = ix if ix < W else ix - 2 * W
    sy = para(cc[(iy - 1) % (2 * H), ix], cc[iy, ix], cc[(iy + 1) % (2 * H), ix])
    sx = para(cc[iy, (ix - 1) % (2 * W)], cc[iy, ix], cc[iy, (ix + 1) % (2 * W)])
    return rx + sx, ry + sy


# Fenêtres imposées (x0, y0, x1, y1) quand la boîte du texte recouvre un autre texte : le « ATAY » de la couverture
# (boîte de 404 px) recouvre le sous-titre, dont les contours fausseraient la corrélation.
WINDOW = {("title", "hero"): (1090, 400, 1760, 650)}


def main():
    meas = json.loads((HERE / "measure.json").read_text(encoding="utf-8"))
    rules, table = [], {}
    for e in C.DECK:
        sid, nn, canva = e["id"], e["nn"], e["canva"][0]
        p = HERE / "out_lo" / f"{nn:02d}-{sid}.png"
        if not p.exists():
            continue
        mine_im = Image.open(p).convert("RGB")
        ref_im = Image.open(WEB / "tools" / "reference" / "slides" / f"ref-{canva:02d}.png").convert("RGB")
        for it in meas.get(sid, []):
            L = it["lines"]
            if not L:
                continue
            x0, y0 = min(l["x"] for l in L), min(l["y"] for l in L)
            x1, y1 = max(l["x"] + l["w"] for l in L), max(l["y"] + l["h"] for l in L)
            pad = 16
            bx = (max(0, int(x0 - pad)), max(0, int(y0 - pad)), min(1920, int(x1 + pad)), min(1080, int(y1 + pad)))
            nm = it["name"].split()[-1]                         # la classe de NOM unique est la dernière
            bx = WINDOW.get((sid, nm), bx)
            radius = max(6, L[0]["h"] / 12)                    # le flou du passe-haut suit la taille des glyphes
            a = highpass(mine_im.crop(bx), radius)
            b = highpass(ref_im.crop(bx), radius)
            dx, dy = xcorr_shift(np.abs(a), np.abs(b))
            dx, dy = round(dx * 4) / 4, round(dy * 4) / 4
            table.setdefault(sid, {})[nm] = [dx, dy]
            if abs(dx) > 0.01 or abs(dy) > 0.01:
                rules.append(f"#slide-{sid} .{nm} {{ translate:{dx}px {dy}px; }}")
    css = ("/* GÉNÉRÉ par tools/convert/calibrate.py — décalage du texte de LibreOffice par rapport à Canva (diagnostic) */\n"
           + "\n".join(rules) + "\n")
    (HERE / "lo_text.css").write_text(css, encoding="utf-8")
    (HERE / "calibration.json").write_text(json.dumps(table, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"lo_text.css : {len(rules)} règles")
    for sid, d in table.items():
        print(f"  {sid:20s}", {k: tuple(v) for k, v in d.items()})


if __name__ == "__main__":
    main()
