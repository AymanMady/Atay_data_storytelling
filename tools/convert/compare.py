#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
compare.py — Compare les rendus du harnais aux slides Canva de référence (tools/reference/slides/ref-NN.png,
rendu LibreOffice 1920 x 1080 avec les polices exactes du PPTX).

ATTENTION — le rendu LibreOffice n'est pas la vérité terrain de Canva (voir pptx2slides.py, section « Mode de DIAGNOSTIC ») : il ne tourne pas les
bitmaps des formes tournées, ne retourne pas les dégradés des groupes tournés, place le texte à interligne exact
~0,07 em trop bas et coupe certaines lignes autrement. D'où deux jeux de mesures :

  LIVRÉ  (out/)     le rendu du deck, fidèle à Canva (règles OOXML ; texte aligné sur le PDF d'export Canva) ;
                    comparé à ref-NN.png ; la colonne « cœur » exclut le graphique ET les zones où LibreOffice
                    est connu pour se tromper (bitmaps tournés, dégradés de groupes tournés).
  ÉMULÉ  (out_lo/)  le même rendu + lo_quirks.css + lo_text.css (`node render.js --lo`) : reproduit les défauts de
                    LibreOffice ; l'écart avec ref-NN.png mesure alors la VRAIE erreur de mise en page.
  CANVA  (slide 19) le rendu livré comparé au PDF d'export Canva (tools/reference/canva_slide19_export.pdf,
                    seule vérité terrain disponible).

Mesures (écart absolu moyen par pixel et par canal, sur 255) :
  tout     toute l'image                          hors_gr  hors fenêtre du graphique d'origine (PNG provisoire)
  coeur    hors graphique et hors zones LibreOffice-fausses (mode LIVRÉ) | hors graphique (mode ÉMULÉ)
  flou     « coeur » après flou gaussien (1,2 px) des deux images : neutralise le crénelage du texte

Planches (tools/convert/diff/) — ORDRE DES PANNEAUX, de gauche à droite, avec légendes :
  NN-<id>-side.png     [ notre rendu livré | référence LibreOffice ref-NN | écart livré/référence ]
  NN-<id>-lo-side.png  [ rendu émulant LibreOffice | référence LibreOffice | écart ]
Usage : python tools/convert/compare.py [--lo] [--only id,id]
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[1]
REF = WEB / "tools" / "reference" / "slides"
CANVA_PDF = WEB / "tools" / "reference" / "canva_slide19_export.pdf"
W, H = 1920, 1080


def load(p: Path):
    return Image.open(p).convert("RGB")


def mask_without(rects, pad=0):
    m = np.ones((H, W), dtype=bool)
    for x, y, w, h in rects:
        x0, y0 = max(0, int(x - pad)), max(0, int(y - pad))
        x1, y1 = min(W, int(x + w + pad + 0.999)), min(H, int(y + h + pad + 0.999))
        if x1 > x0 and y1 > y0:
            m[y0:y1, x0:x1] = False
    return m


def mae(a, b, m=None):
    d = np.abs(a - b).mean(axis=2)
    return float(d[m].mean()) if m is not None else float(d.mean())


def blur(im, r=1.2):
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32)


def font(size):
    for f in ("DejaVuSans.ttf", "LiberationSans-Regular.ttf", "FreeSans.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def sheet(panels, labels, path):
    """Planche à 3 panneaux (1/2 taille) avec légende au-dessus de chacun."""
    s = 0.5
    parts = [im.resize((int(W * s), int(H * s)), Image.LANCZOS) for im in panels]
    cap = 34
    out = Image.new("RGB", (parts[0].width * 3 + 20, parts[0].height + cap), (60, 60, 60))
    dr = ImageDraw.Draw(out)
    f = font(20)
    for i, (p, lab) in enumerate(zip(parts, labels)):
        x = i * (parts[0].width + 10)
        out.paste(p, (x, cap))
        dr.text((x + 8, 6), lab, fill=(255, 255, 255), font=f)
    out.save(path)


def diffmap(a, b, excl=None):
    d = np.clip(np.abs(a - b).max(axis=2) * 4, 0, 255).astype(np.uint8)
    dm = np.stack([d, (d * 0.35).astype(np.uint8), (d * 0.35).astype(np.uint8)], axis=2)
    if excl is not None:
        dm[excl] = (dm[excl] * 0.5 + 100).astype(np.uint8)          # zones exclues : voile gris
    return Image.fromarray(dm)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lo", action="store_true", help="compare le rendu out_lo/ (défauts LibreOffice reproduits)")
    ap.add_argument("--only", default="")
    args = ap.parse_args()
    only = {s for s in args.only.split(",") if s}
    out_dir = HERE / ("out_lo" if args.lo else "out")
    diff_dir = HERE / "diff"
    diff_dir.mkdir(exist_ok=True)
    manifest = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))

    rows = []
    for m in manifest:
        if only and m["id"] not in only:
            continue
        states = [(None, m["canva"][0])] if m["steps"] == 0 else [(i, m["canva"][i]) for i in range(m["steps"] + 1)]
        for st, canva in states:
            fname = f'{m["nn"]}-{m["id"]}' + (f"-step{st}" if st else "")
            p = out_dir / f"{fname}.png"
            if not p.exists():
                continue
            mine, ref = load(p), load(REF / f"ref-{canva:02d}.png")
            a, b = np.asarray(mine, dtype=np.float32), np.asarray(ref, dtype=np.float32)
            chart = [m["chart"][min(st or 0, len(m["chart"]) - 1)]] if m["chart"] else []
            m_chart = mask_without(chart)
            m_core = m_chart if args.lo else mask_without(chart + m["unreliable"])
            row = dict(slide=fname, ref=f"ref-{canva:02d}", tout=mae(a, b), hors_gr=mae(a, b, m_chart),
                       coeur=mae(a, b, m_core), flou=mae(blur(mine), blur(ref), m_core),
                       core_share=float(m_core.mean()))
            rows.append(row)
            dmi = diffmap(a, b, ~m_core)
            if args.lo:
                sheet([mine, ref, dmi], ["RENDU émulant LibreOffice (?lo=1)", f"RÉFÉRENCE LibreOffice ref-{canva:02d}.png", "ÉCART x4 (rouge) ; gris = graphique exclu"],
                      diff_dir / f"{fname}-lo-side.png")
            else:
                sheet([mine, ref, dmi], ["NOTRE RENDU livré (fidèle à Canva)", f"RÉFÉRENCE LibreOffice ref-{canva:02d}.png", "ÉCART x4 (rouge) ; gris = exclu (graphique, zones LO fausses)"],
                      diff_dir / f"{fname}-side.png")

    # slide 19 : comparaison avec le VRAI rendu Canva (PDF d'export) -> vérité terrain, feuilles et texte compris
    extra = []
    if not args.lo and CANVA_PDF.exists() and (not only or "miroir" in only):
        try:
            scratch = HERE / "_scratch"
            scratch.mkdir(exist_ok=True)
            subprocess.run(["pdftoppm", "-r", "96", "-png", "-singlefile", str(CANVA_PDF), str(scratch / "canva19")],
                           check=True, stderr=subprocess.DEVNULL)
            truth = load(scratch / "canva19.png")
            p = out_dir / "23-miroir.png"
            if p.exists():
                mine = load(p)
                a, b = np.asarray(mine, dtype=np.float32), np.asarray(truth, dtype=np.float32)
                mc = mask_without([m for m in manifest if m["id"] == "miroir"][0]["chart"])
                extra.append(dict(slide="23-miroir", tout=mae(a, b), hors_gr=mae(a, b, mc), flou=mae(blur(mine), blur(truth))))
                sheet([mine, truth, diffmap(a, b)], ["NOTRE RENDU livré", "VÉRITÉ TERRAIN : export PDF de Canva (slide 19)", "ÉCART x4 (rouge)"],
                      diff_dir / "23-miroir-vs-canva-pdf-side.png")
        except Exception as e:                                           # pdftoppm absent : on saute
            print("comparaison au PDF Canva ignorée :", e)

    print(f'mode {"ÉMULÉ (défauts LibreOffice reproduits)" if args.lo else "LIVRÉ (fidèle à Canva)"}')
    print(f'{"slide":28} {"réf":7} {"tout":>6} {"hors_gr":>8} {"cœur":>6} {"flou":>6}  part_cœur')
    for r in rows:
        print(f'{r["slide"]:28} {r["ref"]:7} {r["tout"]:6.2f} {r["hors_gr"]:8.2f} {r["coeur"]:6.2f} {r["flou"]:6.2f}  {r["core_share"]*100:4.0f} %')
    for x in extra:
        print(f'{x["slide"]:28} {"PDF Canva":9} {x["tout"]:6.2f} {x["hors_gr"]:8.2f}   (flou {x["flou"]:.2f})  <- vrai rendu Canva, feuilles et texte compris')
    (HERE / ("scores_lo.json" if args.lo else "scores.json")).write_text(
        json.dumps(dict(rows=rows, extra=extra), indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
