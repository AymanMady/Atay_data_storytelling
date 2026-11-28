# -*- coding: utf-8 -*-
"""
assets_build.py — Médias du PPTX -> assets/ optimisés + assets/img/README.md

  * détourés avec alpha (feuille, verre, assiette) -> WebP q=90 avec alpha ;
  * photos -> JPEG progressif q=82, <= 2000 px de large ;
  * SVG de tourbillons -> assets/svg/ (copie) ;
  * PNG de graphiques d'origine -> assets/img/_charts_original/<id>.png (copie octet pour octet, provisoire).
"""
from __future__ import annotations

import shutil
from pathlib import Path

from PIL import Image

import deck_config as C

MAX_W = 2000


def _kb(p: Path) -> str:
    return f"{p.stat().st_size / 1024:.0f} Ko"


def build_assets(web: Path, media_dir: Path, verbose: bool = True):
    """Retourne la liste des lignes (nom, usage, source, dimensions, taille) pour le README."""
    rows = []
    for media, spec in C.ASSETS.items():
        src = media_dir / media
        dst = web / spec["out"]
        dst.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(src)
        if spec["kind"] == "cutout":
            im = im.convert("RGBA")
            if im.width > MAX_W:
                im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
            im.save(dst, "WEBP", quality=90, method=6)
        else:
            im = im.convert("RGB")
            if im.width > MAX_W:
                im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
            im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)
        rows.append((spec["out"], spec["use"], media, f"{im.width}×{im.height}", _kb(dst)))
        if verbose:
            print(f"  asset {spec['out']:<42} <- {media}  {im.width}x{im.height}  {_kb(src)} -> {_kb(dst)}")

    for svg, spec in C.SVG_ASSETS.items():
        dst = web / spec["out"]
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(media_dir / svg, dst)
        rows.append((spec["out"], spec["use"], f"{svg} (repli PNG : {spec['src_png']})", "vectoriel", _kb(dst)))
        if verbose:
            print(f"  asset {spec['out']:<42} <- {svg}  {_kb(dst)}")

    cdir = web / C.CHART_DIR
    cdir.mkdir(parents=True, exist_ok=True)
    for media, cid in C.CHART_ASSETS.items():
        dst = cdir / f"{cid}.png"
        shutil.copyfile(media_dir / media, dst)
        im = Image.open(dst)
        rows.append((f"{C.CHART_DIR}/{cid}.png", f"Graphique d'origine (provisoire, remplacé par un graphique D3) : slide « {cid} »",
                     media, f"{im.width}×{im.height}", _kb(dst)))
        if verbose:
            print(f"  chart {C.CHART_DIR}/{cid}.png <- {media}")
    return rows


def rows_from_disk(web: Path):
    """Mêmes lignes que build_assets, lues sur les fichiers déjà produits (sans ré-encoder les images)."""
    rows = []
    for media, spec in C.ASSETS.items():
        dst = web / spec["out"]
        im = Image.open(dst)
        rows.append((spec["out"], spec["use"], media, f"{im.width}×{im.height}", _kb(dst)))
    for svg, spec in C.SVG_ASSETS.items():
        rows.append((spec["out"], spec["use"], f"{svg} (repli PNG : {spec['src_png']})", "vectoriel", _kb(web / spec["out"])))
    for media, cid in C.CHART_ASSETS.items():
        dst = web / C.CHART_DIR / f"{cid}.png"
        im = Image.open(dst)
        rows.append((f"{C.CHART_DIR}/{cid}.png",
                     f"Graphique d'origine (provisoire, remplacé par un graphique D3) : slide « {cid} »",
                     media, f"{im.width}×{im.height}", _kb(dst)))
    return rows


def used_by(web: Path, name: str):
    """Fichiers qui référencent l'image : slides (js/slides), CSS, recettes et catalogue HARVEST."""
    base = Path(name).name
    users = []
    for pat, label in (("js/slides/*.js", lambda p: p.stem.split("-", 1)[-1] if p.stem[:2].isdigit() else p.stem),
                       ("css/*.css", lambda p: f"css/{p.name}"),
                       ("tools/reference/harvest_recipes/*.html", lambda p: f"recette {p.stem}" if p.stem != "components" else "catalogue HARVEST")):
        for f in sorted(web.glob(pat)):
            if base in f.read_text(encoding="utf-8", errors="ignore"):
                users.append(label(f))
    return users


def write_readme(web: Path, rows):
    out = web / "assets" / "img" / "README.md"
    lines = [
        "# assets/img — images de la présentation ATAY",
        "",
        "Fichier généré par `tools/convert/assets_build.py` (appelé par `pptx2slides.py` ; `python tools/convert/assets_build.py` ne réécrit",
        "que ce README) : ne pas l'éditer à la main, éditer `tools/convert/deck_config.py` (table `ASSETS`).",
        "",
        "Source : `finale_presentation/ATAY.pptx` (dézippé dans `tools/reference/pptx_unzipped/ppt/media/`).",
        "",
        "## Conventions",
        "",
        "* détourés avec transparence (feuille, verres, assiette) : **WebP q 90 avec alpha** ;",
        "* photos : **JPEG progressif q 82**, 2000 px de large au plus ;",
        "* noms stables et sémantiques : `leaf`, `glass`, `plate-pour` (décor Canva) · `hist-<sujet>` (histoire du thé, slides 6 à 11) · `harvest-<sujet>` (photos des modèles HARVEST) ;",
        "* les SVG vectoriels (tourbillons de la slide Plan) sont dans `../svg/` ;",
        "* `_charts_original/` : PNG des graphiques d'origine, **copiés sans modification** — provisoires, chaque auteur de graphique D3 remplace le sien ;",
        "  le dossier est supprimé quand tous les graphiques sont refaits (aucune autre image n'est inutilisée) ;",
        "* ajouter une image : l'inscrire dans `ASSETS` (usage + texte alternatif en français) puis relancer le convertisseur, ou la déposer ici en respectant ces noms ;",
        "  `alt=\"\"` + `aria-hidden` pour une image décorative.",
        "",
        "## Images",
        "",
        "| Fichier | Usage | Utilisé par | Image source du PPTX | Dimensions | Poids |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for name, use, src, dims, size in rows:
        users = ", ".join(used_by(web, name)) or "—"
        if name.startswith(C.CHART_DIR):
            users = "squelette de la slide (fenêtre `.chart-slot`)"
        lines.append(f"| `{name}` | {use} | {users} | `{src}` | {dims} | {size} |")
    lines += [
        "",
        "Les photos `harvest-*` viennent des modèles de design HARVEST (Canva 23-28) : elles illustrent les recettes (`tools/reference/harvest_recipes/`) et servent de décor",
        "aux slides nouvelles (problématique, conclusion…). Elles ne sont pas encore utilisées par une slide du deck : « Utilisé par » ne liste que les recettes.",
        "**Licence** : photos de la banque d'images de Canva — à vérifier avant toute publication publique du site (GitHub Pages).",
        "",
    ]
    out.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":                       # python tools/convert/assets_build.py : réécrit seulement assets/img/README.md
    _web = Path(__file__).resolve().parents[2]
    write_readme(_web, rows_from_disk(_web))
    print("assets/img/README.md réécrit")
