# -*- coding: utf-8 -*-
"""
harvest.py — Modèles de design HARVEST (Canva 23-28) -> recettes HTML autonomes + tables de géométrie.

Les slides 23 à 28 du PPTX ne font pas partie du deck : ce sont des MODÈLES (« HARVEST ») dont s'inspirent les slides
nouvelles (DESIGN.md, « Recettes HARVEST »). Ce module les convertit, avec le MÊME convertisseur que les squelettes
(ooxml_model + html_emit), en pages HTML autonomes 1920 x 1080 :

    tools/reference/harvest_recipes/h23.html   R4  « Benefits of Tea »            photo plein cadre + voile olive + carte vert profond
                                    h24.html   R1  « Brewing the Perfect Cup »    titre + photos arrondies + panneau olive 01 / 02
                                    h25.html   R2  « A Journey in Aroma »         titre + photo + cadre olive 2 x 2 + bloc débordant
                                    h27.html   R3  « Moments Shared Over Tea »    collage de photos arrondies + blocs olive
                                    h28.html   R5  « THANK YOU »                   plein olive + cadre blanc
    (Canva 26 est identique à 25 : pas de page dédiée.)

Chaque page est AUTONOME (double-clic, file://) : polices et photos en chemin relatif vers assets/, CSS en ligne,
aucun script externe. Les textes factices du modèle (« Lorem ipsum », « Journey 1 », « HARVEST / About Us /
Contact Us ») sont remplacés par des libellés explicites de rôle ; l'URL `?orig=1` restitue le texte d'origine
(attribut data-orig de chaque <p>), ce qui permet de comparer la recette à ref-NN.png au pixel près
(tools/convert/harvest_qa.sh).

Sorties : hNN.html, tools/convert/harvest_manifest.json (pour le harnais), et les tables de géométrie EXACTES insérées
entre les marqueurs <!-- geom:hNN:start --> / <!-- geom:hNN:end --> de harvest_recipes/README.md (le reste du README est
écrit à la main et jamais écrasé).
"""
from __future__ import annotations

import json
import re
from collections import OrderedDict
from pathlib import Path

import deck_config as C
from html_emit import SlideBuilder, TypoRegistry, esc, esc_attr, fmt_rule, fnum, px
from ooxml_model import parse_slide, rotated_bbox

HERE = Path(__file__).resolve().parent
PREFIX = "../../../"                      # harvest_recipes -> reference -> tools -> presentation_web

# Noms sémantiques des éléments (nom Canva -> classe unique dans la page). Ils servent aussi de légende dans le README.
NAMES = {
    23: {"Freeform 2": "bg-photo", "Freeform 4": "veil-olive", "Freeform 7": "card-deep",
         "TextBox 9": "nav-brand", "TextBox 10": "nav-link-1", "TextBox 11": "nav-link-2",
         "TextBox 12": "card-text-1", "TextBox 13": "card-text-2", "TextBox 14": "card-title"},
    24: {"TextBox 2": "nav-brand", "TextBox 3": "nav-link-1", "TextBox 4": "nav-link-2",
         "Freeform 6": "block-photo", "Freeform 9": "photo-main", "TextBox 10": "main-title",
         "Freeform 12": "panel-olive", "Freeform 15": "photo-side",
         "TextBox 16": "point-1-text", "TextBox 17": "point-1-num", "TextBox 18": "point-2-text", "TextBox 19": "point-2-num",
         "Freeform 20": "leaf"},
    25: {"TextBox 2": "nav-brand", "TextBox 3": "nav-link-1", "TextBox 4": "nav-link-2", "TextBox 5": "main-title",
         "Freeform 7": "grid-frame", "Freeform 10": "block-corner", "Freeform 13": "photo",
         "TextBox 14": "cell-2-text", "TextBox 15": "cell-2-title", "TextBox 16": "cell-1-text", "TextBox 17": "cell-1-title",
         "TextBox 18": "cell-4-text", "TextBox 19": "cell-4-title", "TextBox 20": "cell-3-text", "TextBox 21": "cell-3-title",
         "AutoShape 22": "rule-h", "AutoShape 23": "rule-v"},
    27: {"TextBox 2": "nav-brand", "TextBox 3": "nav-link-1", "TextBox 4": "nav-link-2", "TextBox 5": "main-title",
         "Freeform 7": "photo-bl", "Freeform 9": "photo-br", "Freeform 11": "block-tl", "Freeform 14": "photo-tl",
         "Freeform 16": "block-br"},
    28: {"TextBox 2": "nav-brand", "Freeform 4": "frame-white", "TextBox 6": "nav-link-1", "TextBox 7": "nav-link-2",
         "TextBox 8": "hero"},
}

# CSS ajouté à la racine de la slide (le fond de la slide 28 n'est pas une forme)
SLIDE_BG = {28: "#648B33"}
BG_NOTE = {28: "Fond de slide : dégradé OOXML 648B33 alpha 0 -> 91 -> 100 % (p:bg). Le rendu de référence (LibreOffice) l'affiche "
               "en olive uni #648B33, c'est la recette « plein olive » : repris tel quel."}

ROLE_LABEL = {"cover": "photo plein cadre", "overlay": "voile (dégradé olive)", "card": "carte vert profond", "block": "bloc olive",
              "photo": "photo arrondie", "frame": "cadre", "leaf": "feuille", "rule": "filet", "tx": "texte"}


def neutral_text(orig: str) -> str:
    """Texte factice du modèle -> libellé neutre de rôle (les numéros « 01 », « 02 » sont structurels : conservés)."""
    if orig in C.HARVEST_TEXT:
        return C.HARVEST_TEXT[orig]
    if orig.startswith("Lorem ipsum"):
        return C.NEUTRAL_PHRASE.strip()
    return orig


# --------------------------------------------------------------------------------------
PAGE = """\
<!doctype html>
<!--
  Recette HARVEST {recipe} — « {model} » (Canva {canva}) — {title}.
  GÉNÉRÉE par tools/convert/harvest.py à partir de tools/reference/pptx_unzipped/ppt/slides/slide{canva}.xml : ne pas éditer à la main.
  Page AUTONOME 1920 x 1080 (double-clic, file://) ; polices et photos : chemins relatifs vers assets/.
    ?orig=1  restitue le texte factice d'origine du modèle (comparaison à tools/reference/slides/ref-{canva}.png)
    ?raw=1   désactive la mise à l'échelle à la fenêtre
  Les attributs data-anim / data-delay / data-dur / data-loop sont ceux que le moteur (js/core/anim.js) jouerait dans le deck ;
  ils sont inertes ici (aucun moteur chargé).
-->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Recette HARVEST {recipe} — {model}</title>
<style>
  @font-face {{ font-family: 'Vidaloka';  src: url('{p}assets/fonts/vidaloka-regular.woff2') format('woff2');  font-weight: 400; font-display: block; }}
  @font-face {{ font-family: 'Work Sans'; src: url('{p}assets/fonts/work-sans-regular.woff2') format('woff2'); font-weight: 400; font-display: block; }}
  @font-face {{ font-family: 'Work Sans'; src: url('{p}assets/fonts/work-sans-medium.woff2') format('woff2');  font-weight: 500; font-display: block; }}
  @font-face {{ font-family: 'Work Sans'; src: url('{p}assets/fonts/work-sans-bold.woff2') format('woff2');    font-weight: 700; font-display: block; }}
  html, body {{ margin: 0; padding: 0; background: #0E1A12; overflow: hidden; height: 100%; }}
  #scene {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }}
  .slide {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; background: #fff; }}
  .slide, .slide * {{ -webkit-font-smoothing: antialiased; }}

{roles}

  /* ---- Géométrie et typographie de la recette {recipe} (px de scène 1920 x 1080) ---- */
{css}
</style>
</head>
<body>
<div id="scene">
<section class="slide" id="slide-{sid}" data-id="{sid}" data-recipe="{recipe}" aria-label="Recette HARVEST {recipe} : {model}">
{html}
</section>
</div>
<script>
(function () {{
  'use strict';
  var q = new URLSearchParams(location.search);
  if (q.get('orig') === '1') {{
    document.querySelectorAll('[data-orig]').forEach(function (p) {{ p.textContent = p.getAttribute('data-orig'); }});
  }}
  var scene = document.getElementById('scene');
  function fit() {{
    if (q.get('raw') === '1') return;
    var w = window.innerWidth, h = window.innerHeight, s = Math.min(w / 1920, h / 1080);
    scene.style.transform = s === 1 ? '' : 'translate(' + ((w - 1920 * s) / 2) + 'px,' + ((h - 1080 * s) / 2) + 'px) scale(' + s + ')';
  }}
  fit();
  window.addEventListener('resize', fit);
  var f = ['400 20px Vidaloka', '400 20px "Work Sans"', '500 20px "Work Sans"', '700 20px "Work Sans"'].map(function (x) {{ return document.fonts.load(x); }});
  Promise.all(f).then(function () {{ return document.fonts.ready; }})
    .then(function () {{ return Promise.all(Array.prototype.map.call(document.images, function (im) {{ return im.decode ? im.decode().catch(function () {{}}) : 0; }})); }})
    .then(function () {{ requestAnimationFrame(function () {{ requestAnimationFrame(function () {{ document.body.dataset.ready = '1'; }}); }}); }});
}})();
</script>
</body>
</html>
"""


def _slide_elems(ppt: Path, canva: int):
    """Construit les éléments d'une recette (noms sémantiques, textes neutres, data-orig)."""
    nodes = parse_slide(ppt, canva)
    sb = SlideBuilder(canva, None, f"Recette HARVEST (Canva {canva})", prefix=PREFIX, typo_registry=TypoRegistry())
    names = NAMES[canva]
    for nd in nodes:
        name = names[nd.name]                          # KeyError volontaire : tout élément doit être nommé
        if nd.kind == "shape":
            sb.add_shape(nd, name=name)
        else:
            e = sb.add_text(nd, name=name, text_map=neutral_text)
            p0 = nd.paras[0]
            if e.typo.get("white-space") == "pre" and p0.line_h and nd.h > 1.5 * p0.line_h:
                # texte centré à espace final sur plusieurs lignes : « pre » (une seule ligne) casserait le retour à la ligne
                e.typo["white-space"] = "pre-wrap"
            origs = ["".join(r.text for r in p.runs) for p in nd.paras]
            it = iter(origs)
            e.html = re.sub(r"<p>", lambda m: f'<p data-orig="{esc_attr(next(it))}">', e.html)
    return nodes, sb


def _css_rules(sb, sid: str, canva: int) -> str:
    rules, seen = [], set()
    for e in sb.elems:
        if e.node.kind == "text":
            k = f".{e.typo_cls}"
            if k not in seen:
                rules.append(fmt_rule(f"#slide-{sid} {k}", e.typo))
                seen.add(k)
        if e.decls:
            rules.append(fmt_rule(f"#slide-{sid} .{e.name}", e.decls))
        for suf, dd in e.sub.items():
            rules.append(fmt_rule(f"#slide-{sid} .{e.name} {suf}", dd))
    if canva in SLIDE_BG:
        rules.append(f"#slide-{sid} {{ background: {SLIDE_BG[canva]}; }}")
    return "\n".join("  " + r for r in rules)


# --------------------------------------------------------------------------------------
# Tables de géométrie du README (exactes : calculées depuis le PPTX)
# --------------------------------------------------------------------------------------
def _radius(e) -> str:
    rc = e.decls.get("border-radius")
    return rc.replace("px", "") + " px" if rc else "—"


def _fill_desc(e) -> str:
    nd = e.node
    f = nd.fill
    if f is None:
        return "—"
    if f.kind == "solid":
        return "#" + f.color + (f" (alpha {fnum(f.alpha * 100, 0)} %)" if f.alpha < 0.999 else "")
    if f.kind == "grad":
        return e.decls["background"].replace("linear-gradient", "dégradé")
    l, t, r, b = f.rect
    crop = "fillRect " + "/".join(fnum(v * 100, 1) for v in (l, t, r, b)) + " %"
    return f"image `{C.ASSETS[f.media]['out'].split('/')[-1]}` ({crop})"


def _stroke_desc(e) -> str:
    s = e.node.stroke
    return "—" if s is None else f"{fnum(s.w)} px #{s.color}"


def geometry_tables(sb, canva: int) -> str:
    shapes = [e for e in sb.elems if e.node.kind == "shape"]
    texts = [e for e in sb.elems if e.node.kind == "text"]
    out = []
    out.append("| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |")
    out.append("| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |")
    if canva in SLIDE_BG:
        out.append(f"| `.slide` (fond) | fond | 0 | 0 | 1920 | 1080 | — | {SLIDE_BG[canva]} | — | — |")
    for e in shapes:
        nd = e.node
        rot = (f"{fnum(nd.rot)}°" if abs(nd.rot) > 0.01 else "—") + (" + miroir H" if nd.flip_h else "")
        out.append(f"| `.{e.name}` | {ROLE_LABEL.get(e.role, e.role)} | {fnum(nd.left)} | {fnum(nd.top)} | {fnum(nd.w)} | {fnum(nd.h)} "
                   f"| {_radius(e)} | {_fill_desc(e)} | {_stroke_desc(e)} | {rot} |")
    out.append("")
    out.append("| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |")
    out.append("| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |")
    for e in texts:
        nd = e.node
        t = e.typo
        fam = t["font-family"].split(",")[0].strip("'")
        lh = t.get("line-height", "—")
        al = {"center": "centré", "right": "à droite"}.get(t.get("text-align", ""), "à gauche")
        out.append(f"| `.{e.name}` | {fnum(nd.left)} | {fnum(nd.top)} | {fnum(nd.w)} | {fnum(nd.h)} | {fam} | {t.get('font-weight', '400')} "
                   f"| {t['font-size'].replace('px', '')} px | {lh.replace('px', '') + ' px' if lh != '—' else '—'} | {t['color']} | {al} |")
    if canva in BG_NOTE:
        out += ["", "> " + BG_NOTE[canva]]
    return "\n".join(out)


def patch_readme(readme: Path, tables: "OrderedDict[str, str]"):
    if not readme.exists():
        return False
    txt = readme.read_text(encoding="utf-8")
    changed = False
    for sid, tab in tables.items():
        pat = re.compile(rf"(<!-- geom:{sid}:start -->\n).*?(\n<!-- geom:{sid}:end -->)", re.S)
        if pat.search(txt):
            new = pat.sub(lambda m: m.group(1) + tab + m.group(2), txt)
            changed |= new != txt
            txt = new
    if changed:
        readme.write_text(txt, encoding="utf-8")
    return changed


# --------------------------------------------------------------------------------------
# Défauts du rendu de référence LibreOffice (mode de DIAGNOSTIC du harnais : harvest_qa.sh). Même logique que
# pptx2slides.lo_quirks_css : LibreOffice étire un bitmap tourné / retourné sur la boîte englobante de la forme puis le
# découpe par le contour tourné (la feuille de la recette R1), alors que Canva (règles OOXML) le tourne.
# --------------------------------------------------------------------------------------
def lo_quirks_css(items) -> str:
    import math
    rules = ["/* GÉNÉRÉ par harvest.py — défauts du rendu LibreOffice pour les recettes (diagnostic seulement) */"]
    for sid, sb in items:
        for e in sb.elems:
            nd = e.node
            if nd.kind == "shape" and nd.fill is not None and nd.fill.kind == "blip" and (abs(nd.rot) > 0.01 or nd.flip_h or nd.flip_v):
                bx, by, bw, bh = rotated_bbox(nd)
                th = math.radians(nd.rot)
                c, s_ = math.cos(th), math.sin(th)
                if e.html.startswith("<img"):
                    pts = []
                    for dx, dy in ((-nd.w / 2, -nd.h / 2), (nd.w / 2, -nd.h / 2), (nd.w / 2, nd.h / 2), (-nd.w / 2, nd.h / 2)):
                        X, Y = nd.cx + dx * c - dy * s_, nd.cy + dx * s_ + dy * c
                        pts.append(f"{fnum((X - bx) / bw * 100, 3)}% {fnum((Y - by) / bh * 100, 3)}%")
                    rules.append(f"#slide-{sid} .{e.name} {{ left:{px(bx)}; top:{px(by)}; width:{px(bw)}; height:{px(bh)}; "
                                 f"rotate:none; scale:none; clip-path:polygon({', '.join(pts)}); }}")
    return "\n".join(rules) + "\n"


def build_harvest(web: Path, ppt: Path):
    roles = (HERE / "components_roles.css").read_text(encoding="utf-8")
    roles = "\n".join(("  " + l if l.strip() else l) for l in roles.splitlines())
    out_dir = web / "tools" / "reference" / "harvest_recipes"
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest, tables, built = [], OrderedDict(), []
    for h in C.HARVEST:
        canva = h["canva"]
        sid = f"h{canva}"
        nodes, sb = _slide_elems(ppt, canva)
        html = "\n".join("  " + e.html for e in sb.elems if e.html)
        page = PAGE.format(recipe=h["recipe"], model=h["model"], canva=canva, title=h["title"], p=PREFIX, sid=sid,
                           roles=roles, css=_css_rules(sb, sid, canva), html=html)
        (out_dir / h["file"]).write_text(page, encoding="utf-8")
        unreliable = []
        for e in sb.elems:
            nd = e.node
            if nd.kind == "shape" and nd.fill is not None and nd.fill.kind == "blip" and (abs(nd.rot) > 0.01 or nd.flip_h or nd.flip_v):
                x, y, w, hh = rotated_bbox(nd)
                unreliable.append([x - 14, y - 14, w + 28, hh + 28])
        manifest.append(dict(sid=sid, file=h["file"], canva=canva, recipe=h["recipe"], model=h["model"], unreliable=unreliable,
                             texts=[dict(name=e.name, typo=e.typo_cls) for e in sb.elems if e.node.kind == "text"]))
        tables[sid] = geometry_tables(sb, canva)
        built.append((sid, sb))
        print(f"  recette {h['recipe']} : harvest_recipes/{h['file']}  ({len(sb.elems)} éléments)")
    (HERE / "harvest_lo.css").write_text(lo_quirks_css(built), encoding="utf-8")
    (HERE / "harvest_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    if patch_readme(out_dir / "README.md", tables):
        print("  README.md : tables de géométrie mises à jour")


if __name__ == "__main__":                       # python tools/convert/harvest.py : ne régénère que les recettes
    web = HERE.parents[1]
    build_harvest(web, web / "tools" / "reference" / "pptx_unzipped" / "ppt")
