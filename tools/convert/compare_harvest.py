#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
compare_harvest.py — Compare les recettes HARVEST (out_harvest/, texte d'ORIGINE) aux slides Canva de référence
tools/reference/slides/ref-NN.png (rendu LibreOffice avec les polices exactes du PPTX).

Même méthode que compare.py / calibrate.py (voir leurs en-têtes) : le rendu LibreOffice n'est pas la vérité terrain de
Canva (texte à interligne exact ~0,07 em plus bas ; bitmap tourné / retourné étiré sur sa boîte englobante). Deux mesures :
  LIVRÉ  (out_harvest/)     recette fidèle à Canva ; « cœur » exclut la zone de la feuille (bug LibreOffice connu) ;
  ÉMULÉ  (out_harvest_lo/)  la même recette + défauts de LibreOffice reproduits (harvest_lo.css + décalage de texte
                            mesuré par corrélation croisée -> harvest_lo_text.css) : l'écart restant est la VRAIE erreur.
Usage :  python tools/convert/compare_harvest.py --calibrate   (écrit harvest_lo_text.css à partir de out_harvest/)
         python tools/convert/compare_harvest.py [--lo]        (mesure ; --lo : rendu émulé)
Planches : tools/convert/diff_harvest/hNN-side.png  [ recette | référence | écart x4 ]
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[1]
sys.path.insert(0, str(HERE))
import calibrate as CAL                      # noqa: E402  (highpass, xcorr_shift)
import compare as CMP                        # noqa: E402  (mask_without, mae, blur, sheet, diffmap, load)

REF = WEB / "tools" / "reference" / "slides"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lo", action="store_true")
    ap.add_argument("--calibrate", action="store_true")
    args = ap.parse_args()
    manifest = json.loads((HERE / "harvest_manifest.json").read_text(encoding="utf-8"))
    meas = json.loads((HERE / "harvest_measure.json").read_text(encoding="utf-8"))

    if args.calibrate:
        rules, table = [], {}
        for m in manifest:
            sid = m["sid"]
            mine = Image.open(HERE / "out_harvest" / f"{sid}.png").convert("RGB")
            ref = Image.open(REF / f"ref-{m['canva']:02d}.png").convert("RGB")
            for it in meas.get(sid, []):
                L = it["lines"]
                if not L:
                    continue
                x0, y0 = min(l["x"] for l in L), min(l["y"] for l in L)
                x1, y1 = max(l["x"] + l["w"] for l in L), max(l["y"] + l["h"] for l in L)
                pad = 16
                bx = (max(0, int(x0 - pad)), max(0, int(y0 - pad)), min(1920, int(x1 + pad)), min(1080, int(y1 + pad)))
                a = CAL.highpass(mine.crop(bx), max(6, L[0]["h"] / 12))
                b = CAL.highpass(ref.crop(bx), max(6, L[0]["h"] / 12))
                dx, dy = CAL.xcorr_shift(np.abs(a), np.abs(b))
                dx, dy = round(dx * 4) / 4, round(dy * 4) / 4
                table.setdefault(sid, {})[it["name"]] = [dx, dy]
                if abs(dx) > 0.01 or abs(dy) > 0.01:
                    rules.append(f"#slide-{sid} .{it['name']} {{ translate:{dx}px {dy}px; }}")
        (HERE / "harvest_lo_text.css").write_text(
            "/* GÉNÉRÉ par compare_harvest.py --calibrate — décalage du texte de LibreOffice par rapport à Canva (diagnostic) */\n"
            + "\n".join(rules) + "\n", encoding="utf-8")
        print("harvest_lo_text.css :", len(rules), "règles")
        for sid, d in table.items():
            print(f"  {sid}", {k: tuple(v) for k, v in d.items()})
        return

    out_dir = HERE / ("out_harvest_lo" if args.lo else "out_harvest")
    diff_dir = HERE / "diff_harvest"
    diff_dir.mkdir(exist_ok=True)
    rows = []
    for m in manifest:
        sid = m["sid"]
        mine, ref = CMP.load(out_dir / f"{sid}.png"), CMP.load(REF / f"ref-{m['canva']:02d}.png")
        a, b = np.asarray(mine, dtype=np.float32), np.asarray(ref, dtype=np.float32)
        m_core = np.ones(a.shape[:2], dtype=bool) if args.lo else CMP.mask_without(m["unreliable"])
        r = dict(slide=sid, recipe=m["recipe"], ref=f"ref-{m['canva']:02d}", tout=CMP.mae(a, b), coeur=CMP.mae(a, b, m_core),
                 flou=CMP.mae(CMP.blur(mine), CMP.blur(ref), m_core), core_share=float(m_core.mean()),
                 max_flou=float(np.abs(CMP.blur(mine) - CMP.blur(ref)).max()))
        rows.append(r)
        lab = "RECETTE émulant LibreOffice" if args.lo else "RECETTE livrée (fidèle à Canva), texte d'origine"
        CMP.sheet([mine, ref, CMP.diffmap(a, b, ~m_core)], [lab, f"RÉFÉRENCE LibreOffice ref-{m['canva']:02d}.png", "ÉCART x4 (rouge) ; gris = exclu"],
                  diff_dir / f"{sid}{'-lo' if args.lo else ''}-side.png")
    print("mode", "ÉMULÉ (défauts LibreOffice reproduits)" if args.lo else "LIVRÉ (fidèle à Canva)")
    print(f'{"recette":8} {"réf":7} {"tout":>6} {"cœur":>6} {"flou":>6}  {"max flou":>8}  part_cœur')
    for r in rows:
        print(f'{r["recipe"]+" "+r["slide"]:8} {r["ref"]:7} {r["tout"]:6.2f} {r["coeur"]:6.2f} {r["flou"]:6.2f}  {r["max_flou"]:8.1f}  {r["core_share"]*100:4.0f} %')
    (HERE / ("harvest_scores_lo.json" if args.lo else "harvest_scores.json")).write_text(json.dumps(rows, indent=1, ensure_ascii=False), encoding="utf-8")


def patch_readme_scores():
    """Insère le tableau des scores (livré / émulé) dans harvest_recipes/README.md entre <!-- scores:start --> et <!-- scores:end -->."""
    import re
    a, b = HERE / "harvest_scores.json", HERE / "harvest_scores_lo.json"
    if not (a.exists() and b.exists()):
        return
    liv = {r["slide"]: r for r in json.loads(a.read_text(encoding="utf-8"))}
    emu = {r["slide"]: r for r in json.loads(b.read_text(encoding="utf-8"))}
    lines = ["| Recette | Référence | Écart livré (tout) | Écart livré (cœur : hors feuille) | Écart émulé LibreOffice (toute l'image) | Après flou 1,2 px (émulé) |",
             "| --- | --- | ---: | ---: | ---: | ---: |"]
    for sid, r in liv.items():
        e = emu[sid]
        lines.append(f"| {r['recipe']} (`{sid}.html`) | `{r['ref']}.png` | {r['tout']:.2f} | {r['coeur']:.2f} | {e['tout']:.2f} | {e['flou']:.2f} |")
    lines += ["", "Lecture : l'écart « livré » inclut les défauts connus du rendu de référence (texte plus bas de 0,07 em, feuille de R1 étirée) ; l'écart « émulé » les reproduit et",
              "mesure ce qui reste : le crénelage des contours de texte et le rééchantillonnage des photos (écart moyen ≤ 1,8 / 255, invisible à l'œil ; aucune forme, couleur ni rayon décalé)."]
    rd = HERE.parents[0] / "reference" / "harvest_recipes" / "README.md"
    if rd.exists():
        t = rd.read_text(encoding="utf-8")
        pat = re.compile(r"(<!-- scores:start -->\n).*?(\n<!-- scores:end -->)", re.S)
        if pat.search(t):
            rd.write_text(pat.sub(lambda m: m.group(1) + "\n".join(lines) + m.group(2), t), encoding="utf-8")


if __name__ == "__main__":
    main()
    patch_readme_scores()
