#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
pptx2slides.py — Convertisseur PPTX Canva (ATAY) -> squelettes de slides fidèles + assets + recettes HARVEST.

Entrée  : tools/reference/pptx_unzipped/ppt/  (slides/slideN.xml, media/)
Sorties : js/slides/NN-<id>.js           squelettes ATAY.defineSlide (état statique final = slide Canva)
          css/components.css             composants partagés (rôles + géométrie identique entre slides)
          assets/img/**, assets/svg/**   médias optimisés + assets/img/README.md
          tools/convert/manifest.js|json manifeste pour le harnais de fidélité (preview.html / render.js)
          tools/reference/harvest_recipes/hNN.html + README.md   recettes de design (Canva 23-28)

Usage (Python du projet) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python tools/convert/pptx2slides.py
      [--only id,id]      ne régénère que ces slides
      [--no-assets]       ne retraite pas les images
      [--no-harvest]      ne régénère pas les recettes HARVEST
      (aucune option LibreOffice : tools/convert/lo_quirks.css, écrit à chaque exécution, reproduit les défauts connus du
       rendu de référence LibreOffice — bitmaps tournés, dégradés de groupes tournés, saut de ligne — pour le mode
       de diagnostic `?lo=1` du harnais ; il ne touche pas au deck)
      [--force]           écrase aussi les fichiers générés qui ont été modifiés à la main

Garde-fou : les fichiers générés sont suivis par hachage (tools/convert/generated.json). Un squelette
enrichi à la main par un animateur n'est JAMAIS écrasé sans --force.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import deck_config as C                                    # noqa: E402
from html_emit import (CssBook, Elem, SlideBuilder, TypoRegistry, fmt_rule, gradient_css, fnum, px)  # noqa: E402
from ooxml_model import parse_slide, rotated_bbox          # noqa: E402

WEB = HERE.parents[1]
PPT = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt"
GEN_DB = HERE / "generated.json"

# --------------------------------------------------------------------------------------
# css/components.css = components_head.css (doc + index calculé) + components_roles.css (rôles, à la main)
#                      + géométrie / typographie mutualisées (calculées) + components_harvest.css (composants HARVEST, à la main)
# --------------------------------------------------------------------------------------
FAMILY_DOC = {
    "verre": "slides des trois verres (verre-1, verre-2, verre-3) : étiquette, question, cadre, verre, bloc, feuille",
    "hist": "slides de l'histoire du thé (histoire-intro à histoire-5) : photo, voile olive, titre, texte",
    "courbe": "slides à courbe en coin (the-importations, the-cafe) : bloc gauche, feuille droite, titre",
    "haut": "slides à bloc en haut à droite (the-kg-hab, sucre-importations) : bloc, feuille, titre, fenêtre du graphique",
    "duo": "slides à deux feuilles (fournisseurs, prix-2020, facture, miroir, budgets, diabete) : feuilles, titre",
    "ts": "typographie",
}


def read_src(name: str) -> str:
    return (HERE / name).read_text(encoding="utf-8")


def components_index(book, shared_keys):
    """Index documentaire (géométrie et typographie mutualisées) : classe -> slides qui l'utilisent."""
    def lines(keys):
        out = []
        for k in keys:
            slides = ", ".join(sid for sid, _ in book.uses[k])
            out.append(f"     {k:<24} {slides}")
        return "\n".join(out)
    geom = [k for k in book.order if k in shared_keys and not k.startswith(".ts-")]
    typo = [k for k in book.order if k in shared_keys and k.startswith(".ts-")]
    fams = []
    for k in geom:
        f = k[1:].split("-")[0]
        if f not in fams:
            fams.append(f)
    gtxt = []
    for f in fams:
        gtxt.append(f"   Famille « {f} » : {FAMILY_DOC.get(f, '')}")
        gtxt.append(lines([k for k in geom if k[1:].split("-")[0] == f]))
    return "\n".join(gtxt), lines(typo)


# --------------------------------------------------------------------------------------
# Construction d'une slide
# --------------------------------------------------------------------------------------
class Built:
    def __init__(self, entry):
        self.entry = entry
        self.elems = []
        self.title = ""
        self.extra_css = ""          # CSS propre à la slide non mutualisable (fondu des graphiques, etc.)
        self.chart_rects = []
        self.unreliable = []         # zones où le rendu LibreOffice de référence est connu pour être faux


def slide_title(entry, elems):
    by_role = {}
    for e in elems:
        if e.node.kind == "text":
            by_role.setdefault(e.role, e.node.text())
    fam = entry["family"]
    if entry["id"] == "title":
        return f'{by_role["hero"]} — {by_role["subtitle"]}'
    if entry["id"] == "plan":
        return by_role["plan-title"]
    if fam == "verre":
        return f'{by_role["verre-label"]} — {by_role["verre-question"]}'
    if fam == "hist":
        return by_role["hist-title"]
    return by_role["slide-title"]


def build_slide(entry, typo_registry):
    canva = entry["canva"][0]
    nodes = [n for n in parse_slide(PPT, canva) if (canva, n.name) not in C.IGNORED]
    # titre : calculé d'abord (les alt des graphiques le citent)
    tmp = SlideBuilder(canva, entry["family"], "", typo_registry=TypoRegistry())
    for nd in nodes:
        (tmp.add_shape if nd.kind == "shape" else tmp.add_text)(nd)
    title = slide_title(entry, tmp.elems)

    b = Built(entry)
    b.title = title
    sb = SlideBuilder(canva, entry["family"], title, typo_registry=typo_registry)
    for nd in nodes:
        (sb.add_shape if nd.kind == "shape" else sb.add_text)(nd)
    elems = sb.elems

    # Canva 10 + 11 fusionnées : un seul fichier, étape 1 = graphique avec la courbe du café.
    # Les deux PNG d'origine sont empilés dans un conteneur `chart-stack` (fondu enchaîné, voir step()).
    if len(entry["canva"]) == 2:
        nodes2 = parse_slide(PPT, entry["canva"][1])
        chart2 = next(n for n in nodes2 if n.kind == "shape" and n.fill is not None and n.fill.kind == "blip"
                      and n.fill.media in C.CHART_ASSETS)
        sb2 = SlideBuilder(canva, entry["family"], title, typo_registry=typo_registry)
        e2 = sb2.add_shape(chart2, role="chart-slot", name=f'{entry["family"]}-chart-cafe')
        i0 = next(i for i, e in enumerate(elems) if e.role == "chart-slot")
        e1 = elems[i0]
        e1.html = _strip_anim_attrs(e1.html.replace(f'class="chart-slot {e1.name}"', f'class="chart-slot chart-slot-base {e1.name}"', 1))
        e2.html = _strip_anim_attrs(e2.html.replace(f'class="chart-slot {e2.name}"', f'class="chart-slot chart-slot-cafe {e2.name}"', 1))
        stack = Elem(node=e1.node, role="chart-stack", name="chart-stack")
        stack.html = ('<div class="chart-stack" data-anim="fade" data-delay="900" data-dur="900">'
                      + e1.html + e2.html + "</div>")
        e1.html = e2.html = ""            # déjà inclus dans le conteneur ; on garde les éléments pour leurs règles CSS
        elems = elems[:i0] + [stack, e1, e2] + elems[i0 + 1:]
    b.elems = elems
    for e in elems:
        nd = e.node
        if e.role == "chart-slot":
            b.chart_rects.append([nd.left, nd.top, nd.w, nd.h])
        if nd.kind == "shape" and nd.fill is not None and nd.fill.kind == "blip" and abs(nd.rot) > 0.01:
            x, y, w, h = rotated_bbox(nd)
            b.unreliable.append([x - 14, y - 14, w + 28, h + 28])
        if e.role == "overlay" and nd.in_rotated_group:
            b.unreliable.append([nd.left, nd.top, nd.w, nd.h])
    return b


def _strip_anim_attrs(h: str) -> str:
    import re
    return re.sub(r' data-(anim|delay|dur|ease|loop)="[^"]*"', "", h)



# --------------------------------------------------------------------------------------
# Mode de DIAGNOSTIC : défauts du rendu de référence LibreOffice (tools/reference/slides/ref-NN.png)
# --------------------------------------------------------------------------------------
# Le rendu LibreOffice (ref-NN.png) n'est PAS la vérité terrain : l'export PDF de Canva de la slide 19
# (tools/reference/canva_slide19_export.pdf) montre que Canva applique les règles d'OOXML, que LibreOffice
# viole sur trois points. lo_quirks.css les REPRODUIT (chargé par preview.html?lo=1, jamais par le deck) :
# cela prouve que tout l'écart restant avec ref-NN.png vient de ces défauts, pas de la mise en page.
#   1. Bitmap dans une forme tournée : LibreOffice n'a pas tourné le bitmap : il l'étire sur la boîte
#      englobante (alignée sur les axes) de la forme tournée, puis le découpe par le contour tourné.
#      Pour les tourbillons (svgBlip), il dessine le PNG de repli, tramé et épaissi, et non le SVG vectoriel.
#      Il ignore aussi flipH / flipV pour le bitmap (la feuille retournée reste « à l'endroit »).
#      (Vérifié : verre de « 1er verre » 14,2 -> 2,4 ; feuilles retournées des slides 14-29 : 4,8 -> 1,4 / 255.)
#   2. Dégradé d'une forme dont le groupe est tourné de 180° (voile olive des slides histoire) : LibreOffice
#      ne le retourne pas (rotWithShape="true" ignoré) : le voile devient transparent à GAUCHE et opaque
#      à droite avec un bord dur à 84 % — alors que Canva le dessine opaque derrière le texte.
#   3. Saut de ligne : LibreOffice ne crénage pas et mesure plus large ; « Le deuxième verre » (922,8 px non
#      crénés pour une boîte de 920,8 px) passe à la ligne, alors que Canva l'affiche sur une ligne
#      (hauteur de boîte du PPTX = une seule ligne).
LO_WRAP = {("verre-2", "verre-label"): 880.0}        # (slide, nom) -> largeur forçant le retour à la ligne de LibreOffice


def lo_quirks_css(built) -> str:
    import math
    rules = ["/* GÉNÉRÉ par pptx2slides.py — défauts du rendu LibreOffice (diagnostic seulement, voir pptx2slides.py) */"]
    for b in built:
        sid = b.entry["id"]
        for e in b.elems:
            nd = e.node
            if nd.kind == "shape" and nd.fill is not None and nd.fill.kind == "blip" and (abs(nd.rot) > 0.01 or nd.flip_h or nd.flip_v):
                bx, by, bw, bh = rotated_bbox(nd)
                th = math.radians(nd.rot)
                c, s_ = math.cos(th), math.sin(th)
                if e.html.startswith("<img"):                      # image nue : boîte englobante + découpe polygonale
                    pts = []
                    for dx, dy in ((-nd.w / 2, -nd.h / 2), (nd.w / 2, -nd.h / 2), (nd.w / 2, nd.h / 2), (-nd.w / 2, nd.h / 2)):
                        X, Y = nd.cx + dx * c - dy * s_, nd.cy + dx * s_ + dy * c
                        pts.append(f"{fnum((X - bx) / bw * 100, 3)}% {fnum((Y - by) / bh * 100, 3)}%")
                    png = ""
                    if nd.fill.svg:                                # LibreOffice dessine le PNG de repli (tramé), pas le SVG
                        png = f" content:url(../reference/pptx_unzipped/ppt/media/{nd.fill.media});"
                    rules.append(f"#slide-{sid} .{e.name} {{ left:{px(bx)}; top:{px(by)}; width:{px(bw)}; height:{px(bh)}; "
                                 f"rotate:none; scale:none;{png} clip-path:polygon({', '.join(pts)}); }}")
                else:                                              # fenêtre (div) : le bitmap interne est dé-tourné et étiré
                    rules.append(f"#slide-{sid} .{e.name} > img {{ rotate:{fnum(-nd.rot)}deg; scale:{fnum(bw / nd.w, 4)} {fnum(bh / nd.h, 4)}; }}")
            if nd.kind == "shape" and nd.fill is not None and nd.fill.kind == "grad" and e.decls.get("background", "").startswith("linear-gradient"):
                raw = gradient_css(nd.fill, nd.fill.angle)
                if raw != e.decls["background"]:
                    rules.append(f"#slide-{sid} .{e.name} {{ background:{raw}; }}")
    for (sid, name), w in LO_WRAP.items():
        rules.append(f"#slide-{sid} .{name} {{ width:{px(w)}; }}")
    return "\n".join(rules) + "\n"


# --------------------------------------------------------------------------------------
# Écriture
# --------------------------------------------------------------------------------------
def js_template_escape(s: str) -> str:
    return s.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")


def render_slide_js(b: Built, shared_keys: set, css_prefix_id: str) -> str:
    e0 = b.entry
    sid = e0["id"]
    rules = []
    seen = set()
    for e in b.elems:
        if e.role == "chart-stack":
            continue
        if e.node.kind == "text":
            k = f".{e.typo_cls}"
            if k not in shared_keys and k not in seen:
                rules.append(fmt_rule(f"#slide-{sid} {k}", e.typo))
                seen.add(k)
        k = f".{e.name}"
        if k not in shared_keys and e.decls and k not in seen:
            rules.append(fmt_rule(f"#slide-{sid} {k}", e.decls))
            seen.add(k)
        for suf, dd in e.sub.items():
            k2 = f".{e.name} {suf}"
            if k2 not in shared_keys and k2 not in seen:
                rules.append(fmt_rule(f"#slide-{sid} {k2}", dd))
                seen.add(k2)
    css = "\n".join(rules)
    if b.extra_css:
        css += "\n" + b.extra_css

    html_lines = [e.html for e in b.elems if e.html]
    html = "\n".join("    " + h for h in html_lines)

    steps = e0["steps"]
    if steps:
        body = f"""\
    // Étape 1 = Canva {e0['canva'][1]} : ajout de la courbe du café. Fondu enchaîné entre les deux PNG d'origine
    // en attendant le graphique D3 (même mise en page, seul le PNG change).
    const stack = root.querySelector('.chart-stack');
    const apply = (i, instant) => {{
      stack.classList.toggle('instant', !!instant);
      stack.classList.toggle('is-cafe', i >= 1);
    }};
    return {{
      enter(opts) {{ apply(0, true); }},
      step(i, opts) {{ apply(i, !opts || opts.animate === false || ctx.reduced); }},
      leave() {{}},
      final() {{ apply(1, true); }}
    }};"""
    else:
        body = """\
    return {
      enter(opts) {},          // l'entrée est jouée par les attributs data-anim (moteur)
      step(i, opts) {},        // slide sans étape
      leave() {},
      final() {}               // l'état statique est déjà l'état final
    };"""

    canva_txt = " + ".join(str(c) for c in e0["canva"])
    return f"""\
/* ATAY — slide « {sid} » — Canva {canva_txt}
 * @generated par tools/convert/pptx2slides.py (squelette FIDÈLE : l'état statique final reproduit la slide Canva).
 * À ENRICHIR par l'animateur (animations, interactions) sans changer le fond : textes, chiffres et couleurs
 * viennent du PPTX. Une fois ce fichier modifié à la main, le convertisseur ne l'écrase plus (sauf --force).
 *   - géométrie : dans `css` ci-dessous (px de la scène 1920x1080) ou, si identique entre slides, dans css/components.css ;
 *   - animations : attributs data-anim / data-delay / data-dur / data-loop (ARCHITECTURE.md §6.2) ;
 *   - rotation et miroir statiques : propriétés CSS `rotate` / `scale` (`transform` reste libre pour les animations).
 */
ATAY.defineSlide({{
  id: {json.dumps(sid)},
  title: {json.dumps(b.title, ensure_ascii=False)},
  short: {json.dumps(e0['short'], ensure_ascii=False)},
  steps: {steps},
  transition: {json.dumps(e0['transition'])},
  css: `
{js_template_escape(css)}
`,
  create(ctx) {{
    const root = ctx.root;
    root.innerHTML = `
{js_template_escape(html)}
`;
{body}
  }}
}});
"""


# --------------------------------------------------------------------------------------
# Garde-fou : ne jamais écraser un fichier généré puis modifié à la main
# --------------------------------------------------------------------------------------
def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def safe_write(path: Path, text: str, db: dict, force: bool, tracked: bool = True) -> str:
    rel = str(path.relative_to(WEB))
    if tracked and path.exists() and not force:
        cur = sha(path.read_text(encoding="utf-8"))
        if rel in db and db[rel] != cur:
            return f"IGNORÉ (modifié à la main) {rel}"
        if rel not in db and cur != sha(text):
            return f"IGNORÉ (existant, non généré) {rel}"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    if tracked:
        db[rel] = sha(text)
    return f"écrit {rel}"


# --------------------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="")
    ap.add_argument("--no-assets", action="store_true")
    ap.add_argument("--no-harvest", action="store_true")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    only = {s for s in args.only.split(",") if s}

    db = json.loads(GEN_DB.read_text(encoding="utf-8")) if GEN_DB.exists() else {}
    out_root = WEB
    tracked = True

    if not args.no_assets:
        from assets_build import build_assets, write_readme
        print("Assets…")
        rows = build_assets(WEB, PPT / "media")
        write_readme(WEB, rows)

    # --- 1. construire toutes les slides (la mutualisation CSS a besoin de voir tout le deck)
    typo = TypoRegistry()
    built = [build_slide(e, typo) for e in C.DECK]
    book = CssBook()
    for b in built:
        sid = b.entry["id"]
        for e in b.elems:
            if e.role == "chart-stack":
                continue
            if e.node.kind == "text":
                book.add(sid, f".{e.typo_cls}", e.typo)
            if e.decls:
                book.add(sid, f".{e.name}", e.decls)
            for suf, dd in e.sub.items():
                book.add(sid, f".{e.name} {suf}", dd)
    shared = set(book.shared_keys())

    # --- 2. css/components.css
    shared_order = [k for k in book.order if k in shared]
    geom, typo_rules = [], []
    for k in shared_order:
        _, d = book.uses[k][0]
        (typo_rules if k.startswith(".ts-") else geom).append(fmt_rule(f".slide {k}", d))
    gidx, tidx = components_index(book, shared)
    css = read_src("components_head.css").replace("{{GEOM_INDEX}}", gidx).replace("{{TYPO_INDEX}}", tidx)
    css += read_src("components_roles.css")
    css += "\n/* ---- 2. Géométrie mutualisée (identique d'une slide à l'autre) -------------------------- */\n"
    css += "\n".join(geom) + "\n"
    css += "\n/* ---- 3. Typographie (valeurs du PPTX : pt x 4/3 = px) ---------------------------------- */\n"
    css += "\n".join(typo_rules) + "\n\n"
    css += read_src("components_harvest.css")
    print(safe_write(out_root / "css" / "components.css", css, db, args.force, tracked))

    # --- 3. squelettes
    manifest = []
    for b in built:
        e0 = b.entry
        if only and e0["id"] not in only:
            continue
        js = render_slide_js(b, shared, e0["id"])
        fname = f'js/slides/{e0["nn"]:02d}-{e0["id"]}.js'
        print(safe_write(out_root / fname, js, db, args.force, tracked))
        manifest.append(dict(
            nn=f'{e0["nn"]:02d}', id=e0["id"], canva=e0["canva"], file=fname, steps=e0["steps"], title=b.title,
            chart=b.chart_rects, unreliable=b.unreliable))
    if not only:
        mj = json.dumps(manifest, ensure_ascii=False, indent=1)
        (HERE / "manifest.json").write_text(mj, encoding="utf-8")
        (HERE / "manifest.js").write_text("window.__CONVERT_MANIFEST = " + mj + ";\n", encoding="utf-8")

    if not only:
        (HERE / "lo_quirks.css").write_text(lo_quirks_css(built), encoding="utf-8")
        if not (HERE / "lo_text.css").exists():            # rempli par calibrate.py ; présent (vide) pour éviter un 404
            (HERE / "lo_text.css").write_text("/* GÉNÉRÉ par tools/convert/calibrate.py (voir ce script) */\n", encoding="utf-8")

    # --- 4. recettes HARVEST
    if not args.no_harvest and not only:
        try:
            from harvest import build_harvest          # recettes HARVEST (Canva 23-28) : module optionnel
        except ImportError:
            print("recettes HARVEST : module harvest.py absent, étape ignorée")
        else:
            build_harvest(WEB, PPT)

    if tracked:
        GEN_DB.write_text(json.dumps(db, indent=1, sort_keys=True), encoding="utf-8")
    print("terminé :", len(built), "slides,", len(shared), "règles mutualisées")


if __name__ == "__main__":
    main()
