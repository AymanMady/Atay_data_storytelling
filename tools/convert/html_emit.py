# -*- coding: utf-8 -*-
"""
html_emit.py — Nœuds (ooxml_model) -> éléments HTML + règles CSS.

Principes de sortie (voir aussi ARCHITECTURE.md §5-§6) :
  * chaque élément est en position:absolute dans la scène 1920x1080, dans l'ordre d'empilement du PPTX ;
  * la géométrie statique (left/top/width/height, rotation, miroir) est écrite avec les propriétés CSS
    individuelles `rotate` et `scale`, JAMAIS avec `transform` : la propriété `transform` reste libre pour
    les animations (data-anim, boucles ambiantes) qui se composent ainsi avec la rotation de base ;
  * les rotations de 180° et les miroirs des formes sans image sont « cuits » dans la géométrie
    (rayons de coins, sens du dégradé) : le sens d'un `wipe-x` reste ainsi celui qu'on voit à l'écran ;
  * chaque élément porte une classe de RÔLE (cover, leaf, glass, block, frame, photo, overlay, chart-slot, tx…)
    qui reçoit les règles structurelles de css/components.css, et une classe de NOM (unique par slide,
    préfixée par la famille de mise en page) qui reçoit la géométrie ; la géométrie identique d'une slide
    à l'autre est mutualisée dans css/components.css par `CssBook`.
"""
from __future__ import annotations

import html as _html
import math
from collections import OrderedDict, defaultdict
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

import deck_config as C
from ooxml_model import Node, Fill, rotated_bbox

# --------------------------------------------------------------------------------------
# Formats
# --------------------------------------------------------------------------------------
def fnum(v: float, nd: int = 2) -> str:
    s = f"{v:.{nd}f}".rstrip("0").rstrip(".")
    return "0" if s in ("", "-0") else s


def px(v: float) -> str:
    return fnum(v) + "px"


def pct(v: float) -> str:
    return fnum(v * 100.0, 3) + "%"


def esc(t: str) -> str:
    return _html.escape(t, quote=False)


def esc_attr(t: str) -> str:
    return _html.escape(t, quote=True)


def rgba(hex6: str, alpha: float = 1.0) -> str:
    r, g, b = int(hex6[0:2], 16), int(hex6[2:4], 16), int(hex6[4:6], 16)
    return f"rgba({r},{g},{b},{fnum(alpha, 3)})" if alpha < 0.9995 else "#" + hex6.upper()


# --------------------------------------------------------------------------------------
# Polices (métriques en em : hhea = typo pour ces 5 polices)
# --------------------------------------------------------------------------------------
FONTS = {
    "Vidaloka":         dict(css="'Vidaloka', serif",       weight=400, asc=1927 / 2048, desc=560 / 2048),
    "Work Sans":        dict(css="'Work Sans', sans-serif", weight=400, asc=0.930, desc=0.243),
    "Work Sans Medium": dict(css="'Work Sans', sans-serif", weight=500, asc=0.930, desc=0.243),
    "Work Sans Bold":   dict(css="'Work Sans', sans-serif", weight=700, asc=0.930, desc=0.243),
    "Oswald Bold":      dict(css="'Oswald', sans-serif",    weight=700, asc=1.193, desc=0.289),
}

# Position verticale du texte.
#
# Un paragraphe Canva porte un interligne EXACT (a:lnSpc/a:spcPts). Le PDF d'export Canva de la slide 19
# (tools/reference/canva_slide19_export.pdf, positions des glyphes lues avec pdftocairo -svg) montre que
# Canva place la ligne de base à   boîte.top + interligne - D   (tout l'excédent / déficit d'interligne
# est AU-DESSUS de la ligne de base : la boîte se termine à « dernière ligne de base + descendante »).
# Mesure : ligne 1 à 92,0 px, ligne 2 à 171,0 px ; formule avec la descendante de Vidaloka (0,2734 em) :
# 91,2 px, soit un écart de 0,8 px (= 0,011 em) que CANVA_DESC_SHIFT absorbe.
# CSS fait autrement (demi-interligne au-dessus ET au-dessous) : on compense par un margin-top
#       margin-top = interligne/2 - taille * ((asc - desc)/2 + desc_canva)        [desc_canva = desc - 0,011]
# (nul quand l'interligne vaut la hauteur naturelle asc + desc).
# LibreOffice, lui, place la ligne ~0,07 em PLUS BAS que Canva (4 px pour un titre de 71 px) : ce défaut du
# rendu de référence est reproduit seulement dans le mode de diagnostic (calibrate.py -> lo_text.css).
CANVA_DESC_SHIFT = 0.011


def canva_dy(face: str, size: float, line_h: Optional[float]) -> float:
    if line_h is None:
        return 0.0
    f = FONTS[face]
    return line_h / 2.0 - size * ((f["asc"] - f["desc"]) / 2.0 + f["desc"] - CANVA_DESC_SHIFT)


# --------------------------------------------------------------------------------------
# Modèle de sortie
# --------------------------------------------------------------------------------------
@dataclass
class Elem:
    node: Node
    role: str
    name: str
    html: str = ""
    decls: "OrderedDict[str, str]" = field(default_factory=OrderedDict)         # règles de .name
    sub: "Dict[str, OrderedDict[str, str]]" = field(default_factory=dict)        # ex. {'> img': {...}}
    typo_cls: str = ""
    typo: "OrderedDict[str, str]" = field(default_factory=OrderedDict)           # règles de .ts-*
    anim: Dict[str, str] = field(default_factory=dict)


# --------------------------------------------------------------------------------------
# Rôles / noms
# --------------------------------------------------------------------------------------
CHART_MEDIA = set(C.CHART_ASSETS)
PHOTO_MEDIA = {k for k, v in C.ASSETS.items() if v["kind"] == "photo"}
HIST_CANVAS = range(4, 10)
CHART_CANVAS = range(10, 23)
VERRE_CANVAS = (3, 15, 21)


def pos_tag(nd: Node) -> str:
    h = "l" if nd.cx < 640 else ("r" if nd.cx > 1280 else "")
    v = "t" if nd.cy < 360 else ("b" if nd.cy > 720 else "")
    return (v + h) or "c"


def edge_anim(nd: Node) -> str:
    d = {"left": nd.cx, "right": 1920 - nd.cx, "drop": nd.cy, "rise": 1080 - nd.cy}
    return min(d, key=d.get)


def shape_role(nd: Node, canva: int) -> str:
    f = nd.fill
    if nd.geom == "line":
        return "rule"
    if f is not None and f.kind == "blip":
        m = f.media
        if m == "image2.png":
            return "leaf"
        if m == "image7.png":
            return "glass"
        if m == "image1.png":
            return "cover"
        if f.svg:
            return "swirl" if m == "image3.png" else "wave"
        if m in CHART_MEDIA:
            return "chart-slot"
        if m in PHOTO_MEDIA:
            # photo plein cadre (harvest 23) ou photo arrondie
            return "cover" if (nd.w >= 1919 and nd.h >= 1079) else "photo"
    if f is not None and f.kind == "grad":
        if canva == 1:
            return "veil"
        return "overlay"
    if f is not None and f.kind == "solid":
        if nd.geom == "ellipse":
            return "knob"
        if f.color == "648B33":
            return "block"
        if f.color == "05602D":
            if canva == 1:
                return "tag" if nd.cx < 960 else "pill"
            return "card"
    if f is None and nd.stroke is not None:
        return "frame"
    return "block"


def text_role(nd: Node, canva: int) -> str:
    run = next(r for p in nd.paras for r in p.runs)
    face, size = run.face, run.size
    if canva == 1:
        return {"TextBox 7": "hero", "TextBox 22": "tag-text", "TextBox 23": "by-label",
                "TextBox 24": "by-name", "TextBox 25": "subtitle"}[nd.name]
    if canva == 2:
        return "plan-title" if face == "Oswald Bold" else "plan-item"
    if canva in VERRE_CANVAS:
        return "verre-label" if size > 110 else "verre-question"
    if canva in HIST_CANVAS:
        return "hist-title" if face == "Vidaloka" else "hist-body"
    if canva in CHART_CANVAS:
        return "slide-title"
    # modèles HARVEST (pages de recettes)
    if face == "Work Sans Bold" and size < 30:
        return "nav-brand" if nd.name in ("TextBox 9", "TextBox 2") and nd.cx < 1100 else "nav-link"
    if face == "Work Sans Bold":
        return "num"
    if face == "Work Sans Medium":
        return "item-title"
    if face == "Work Sans":
        return "body"
    if face == "Vidaloka" and size > 200:
        return "hero"
    return "title"


def semantic_class(role: str, nd: Node) -> str:
    """Classe sémantique ajoutée à la classe de rôle (ciblage par les animateurs : .title, .block-olive…)."""
    if nd.kind == "text":
        if role in ("slide-title", "hist-title", "verre-label", "plan-title", "hero", "title"):
            return "title"
        if role in ("subtitle", "verre-question"):
            return "subtitle"
        if role in ("hist-body", "plan-item", "body"):
            return "body"
        return ""
    f = nd.fill
    if role == "block" and f is not None and f.kind == "solid":
        return {"648B33": "block-olive", "05602D": "block-green"}.get(f.color, "")
    return ""


# --------------------------------------------------------------------------------------
# CSS : mutualisation entre slides
# --------------------------------------------------------------------------------------
class CssBook:
    """
    Collecte les règles de chaque slide. Une règle (sélecteur de classe + déclarations) utilisée par
    plusieurs slides avec des déclarations strictement identiques est mutualisée (css/components.css) ;
    sinon elle reste dans le `css` de la slide (préfixé #slide-<id>). Jamais de mutualisation partielle :
    pas de contamination possible d'une slide par la règle d'une autre.
    """

    def __init__(self):
        self.uses: Dict[str, List[Tuple[str, Tuple]]] = defaultdict(list)
        self.order: List[str] = []

    def add(self, slide_id: str, key: str, decls: Dict[str, str]):
        if key not in self.uses:
            self.order.append(key)
        self.uses[key].append((slide_id, tuple(decls.items())))

    def shared_keys(self):
        out = []
        for k in self.order:
            u = self.uses[k]
            if len({sid for sid, _ in u}) >= 2 and all(d == u[0][1] for _, d in u):
                out.append(k)
        return out


def fmt_rule(selector: str, decls) -> str:
    items = decls.items() if hasattr(decls, "items") else decls
    body = "; ".join(f"{k}:{v}" for k, v in items)
    return f"{selector} {{ {body}; }}"


# --------------------------------------------------------------------------------------
# Construction des éléments d'une slide
# --------------------------------------------------------------------------------------
ROLE_DEFAULT_BG = {"block": "#648B33"}
ROLE_DEFAULT_BORDER = {"frame": "4px solid #648B33"}


def bake_orientation(nd: Node):
    """Absorbe rot = 180° et flips dans radii / angle de dégradé (formes sans image). Retourne (rot, radii, angle, fh, fv)."""
    rot, fh, fv = nd.rot, nd.flip_h, nd.flip_v
    radii = list(nd.radii)
    angle = nd.fill.angle if (nd.fill is not None and nd.fill.kind == "grad") else 0.0
    if nd.fill is not None and nd.fill.kind == "blip":
        return rot, radii, angle, fh, fv
    mirrors = []          # (h?, v?, compte_pour_degrade?)
    if abs(abs(rot) - 180.0) < 1e-6:
        rot = 0.0
        # Un groupe tourné de 180° retourne aussi son dégradé (rotWithShape="true", valeur Canva) : la direction
        # visible est donc l'inverse de a:lin/@ang. LibreOffice ne le fait pas -> voir lo_quirks (mode diagnostic).
        mirrors.append((True, True, True))
    if fh:
        mirrors.append((True, False, True))
    if fv:
        mirrors.append((False, True, True))
    for mh, mv, grad_too in mirrors:
        if mh:
            radii = [radii[1], radii[0], radii[3], radii[2]]
            if grad_too:
                angle = 180.0 - angle
        if mv:
            radii = [radii[3], radii[2], radii[1], radii[0]]
            if grad_too:
                angle = -angle
    return rot, radii, angle % 360.0, False, False


def radius_css(radii, grow: float = 0.0) -> Optional[str]:
    if all(rx <= 0.01 and ry <= 0.01 for rx, ry in radii):
        return None
    rx = [fnum(r[0] + (grow if r[0] > 0.01 else 0)) for r in radii]
    ry = [fnum(r[1] + (grow if r[1] > 0.01 else 0)) for r in radii]
    if rx == ry:
        if len(set(rx)) == 1:
            return rx[0] + "px"
        return " ".join(v + "px" for v in rx)
    return " ".join(v + "px" for v in rx) + " / " + " ".join(v + "px" for v in ry)


def gradient_css(fill: Fill, angle: float) -> str:
    css_deg = (angle + 90.0) % 360.0
    stops = ", ".join(f"{rgba(c, a)} {fnum(p * 100, 2)}%" for p, c, a in fill.stops)
    return f"linear-gradient({fnum(css_deg)}deg, {stops})"


def box_decls(nd: Node, rot: float, fh: bool, fv: bool, grow: float = 0.0) -> "OrderedDict[str, str]":
    d: "OrderedDict[str, str]" = OrderedDict()
    d["left"] = px(nd.left - grow)
    d["top"] = px(nd.top - grow)
    d["width"] = px(nd.w + 2 * grow)
    d["height"] = px(nd.h + 2 * grow)
    if abs(rot) > 1e-6:
        d["rotate"] = fnum(rot) + "deg"
    if fh or fv:
        d["scale"] = f"{-1 if fh else 1} {-1 if fv else 1}"
    return d


def img_inner_decls(fill: Fill) -> "OrderedDict[str, str]":
    l, t, r, b = fill.rect
    d: "OrderedDict[str, str]" = OrderedDict()
    d["left"] = pct(l)
    d["top"] = pct(t)
    d["width"] = pct(1 - l - r)
    d["height"] = pct(1 - t - b)
    return d


def asset_url(media: str, fill: Fill, prefix: str) -> str:
    if fill.svg:
        return prefix + C.SVG_ASSETS[fill.svg]["out"]
    if media in C.CHART_ASSETS:
        return f"{prefix}{C.CHART_DIR}/{C.CHART_ASSETS[media]}.png"
    return prefix + C.ASSETS[media]["out"]


def asset_alt(media: str, fill: Fill, slide_title: str) -> str:
    if fill.svg:
        return ""
    if media in C.CHART_ASSETS:
        return f"Graphique d'origine (image provisoire) : {slide_title}"
    return C.ASSETS[media]["alt"]


def data_attrs(role: str, nd: Node, idx_in_role: int, extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    spec = dict(C.ANIM.get(role, {}))
    if not spec:
        return {}
    if role == "block":
        spec["anim"] = edge_anim(nd)
    out = OrderedDict()
    out["data-anim"] = spec["anim"]
    out["data-delay"] = str(spec.get("delay", 0) + idx_in_role * spec.get("step", 0))
    if "dur" in spec:
        out["data-dur"] = str(spec["dur"])
    if "ease" in spec:
        out["data-ease"] = spec["ease"]
    if "loop" in spec:
        out["data-loop"] = spec["loop"]
    if extra:
        out.update(extra)
    return out


def attrs_html(d: Dict[str, str]) -> str:
    return "".join(f' {k}="{esc_attr(v)}"' for k, v in d.items())


class SlideBuilder:
    """Transforme les nœuds d'une slide Canva en éléments (HTML + règles CSS)."""

    def __init__(self, canva: int, family: Optional[str], slide_title: str, prefix: str = "",
                 typo_registry=None):
        self.canva = canva
        self.family = family
        self.slide_title = slide_title
        self.prefix = prefix                         # préfixe des URL d'assets (« » pour le deck, « ../../../ » pour les recettes)
        self.typo_registry = typo_registry if typo_registry is not None else TypoRegistry()
        self.elems: List[Elem] = []
        self.role_count: Dict[str, int] = defaultdict(int)
        self.name_count: Dict[str, int] = defaultdict(int)

    # ---- noms
    def make_name(self, role: str, nd: Node) -> str:
        base = role
        if role in ("leaf", "block") and nd.kind == "shape":
            base = f"{role}-{pos_tag(nd)}"
        if role == "slide-title":
            base = "title"
        if self.family and not base.startswith(self.family + "-"):
            base = f"{self.family}-{base}"
        self.name_count[base] += 1
        n = self.name_count[base]
        return base if n == 1 else f"{base}-{n}"

    # ---- formes
    def add_shape(self, nd: Node, role: Optional[str] = None, name: Optional[str] = None) -> Elem:
        role = role or shape_role(nd, self.canva)
        name = name or self.make_name(role, nd)
        idx = self.role_count[role]
        self.role_count[role] += 1
        e = Elem(node=nd, role=role, name=name)
        fill, stroke = nd.fill, nd.stroke
        sem = semantic_class(role, nd)
        classes = " ".join(c for c in (role, sem, name if name != role else "") if c)
        anim = data_attrs(role, nd, idx)
        e.anim = anim
        at = attrs_html(anim)

        # --- images (feuille, verre, swirl, photo, graphique, couverture)
        if fill is not None and fill.kind == "blip":
            url = asset_url(fill.media, fill, self.prefix)
            alt = asset_alt(fill.media, fill, self.slide_title)
            decorative = alt == ""
            img_attrs = f'src="{url}" alt="{esc_attr(alt)}"' + (' aria-hidden="true"' if decorative else "") + ' draggable="false"'
            needs_window = (role in ("photo", "cover", "chart-slot")) or nd.geom == "rrect" or any(abs(v) > 1e-6 for v in fill.rect)
            rot, radii, _, fh, fv = bake_orientation(nd)
            if needs_window:
                d = box_decls(nd, rot, fh, fv)
                rc = radius_css(radii)
                if rc:
                    d["border-radius"] = rc
                e.decls = d
                e.sub["> img"] = img_inner_decls(fill)
                img_cls = ' class="chart-original"' if role == "chart-slot" else ""
                e.html = f'<div class="{classes}"{at}><img{img_cls} {img_attrs}></div>'
            else:
                e.decls = box_decls(nd, rot, fh, fv)
                e.html = f'<img class="{classes}" {img_attrs}{at}>'
            self.elems.append(e)
            return e

        # --- lignes
        if nd.geom == "line":
            sw = stroke.w
            rnd = stroke.cap == "rnd"
            ext = sw if rnd else 0.0
            d = OrderedDict()
            if nd.h < 0.01:        # horizontale
                d["left"] = px(nd.left - ext / 2)
                d["top"] = px(nd.cy - sw / 2)
                d["width"] = px(nd.w + ext)
                d["height"] = px(sw)
            else:                  # verticale
                d["left"] = px(nd.cx - sw / 2)
                d["top"] = px(nd.top - ext / 2)
                d["width"] = px(sw)
                d["height"] = px(nd.h + ext)
            d["background"] = rgba(stroke.color, stroke.alpha)
            if rnd:
                d["border-radius"] = px(sw / 2)
            e.decls = d
            e.html = f'<div class="{classes}"{at}></div>'
            self.elems.append(e)
            return e

        # --- formes pleines / cadres (rect, rrect, ellipse)
        if nd.geom in ("rect", "rrect", "ellipse"):
            rot, radii, angle, fh, fv = bake_orientation(nd)
            grow = stroke.w / 2 if stroke is not None else 0.0
            d = box_decls(nd, rot, fh, fv, grow)
            if nd.geom == "ellipse":
                d["border-radius"] = "50%"
            else:
                rc = radius_css(radii, grow)
                if rc:
                    d["border-radius"] = rc
            if fill is not None and fill.kind == "solid":
                bg = rgba(fill.color, fill.alpha)
                if bg != ROLE_DEFAULT_BG.get(role):
                    d["background"] = bg
            elif fill is not None and fill.kind == "grad":
                d["background"] = gradient_css(fill, angle)
            if stroke is not None:
                border = f"{px(stroke.w)} {'solid' if stroke.dash == 'solid' else 'dashed'} {rgba(stroke.color, stroke.alpha)}"
                if border != ROLE_DEFAULT_BORDER.get(role):
                    d["border"] = border
            e.decls = d
            e.html = f'<div class="{classes}"{at}></div>'
            self.elems.append(e)
            return e

        # --- chemin libre : SVG en ligne
        pw, ph = nd.path_size
        kx, ky = nd.w / pw, nd.h / ph
        parts = []
        for s in nd.path:
            if s[0] == "M":
                parts.append(f"M{fnum(s[1][0] * kx)} {fnum(s[1][1] * ky)}")
            elif s[0] == "L":
                parts.append(f"L{fnum(s[1][0] * kx)} {fnum(s[1][1] * ky)}")
            elif s[0] == "C":
                parts.append("C" + " ".join(f"{fnum(p[0] * kx)} {fnum(p[1] * ky)}" for p in s[1:]))
            else:
                parts.append("Z")
        fillc = rgba(fill.color, fill.alpha) if fill is not None and fill.kind == "solid" else "none"
        strokec = f' stroke="{rgba(stroke.color, stroke.alpha)}" stroke-width="{fnum(stroke.w)}"' if stroke is not None else ""
        e.decls = box_decls(nd, nd.rot, nd.flip_h, nd.flip_v)
        e.html = (f'<svg class="{classes}" viewBox="0 0 {fnum(nd.w)} {fnum(nd.h)}" aria-hidden="true"{at}>'
                  f'<path d="{" ".join(parts)}" fill="{fillc}"{strokec}/></svg>')
        self.elems.append(e)
        return e

    # ---- textes
    def add_text(self, nd: Node, role: Optional[str] = None, name: Optional[str] = None,
                 text_map=None) -> Elem:
        role = role or text_role(nd, self.canva)
        name = name or self.make_name(role, nd)
        idx = self.role_count[role]
        self.role_count[role] += 1
        e = Elem(node=nd, role=role, name=name)

        runs = [r for p in nd.paras for r in p.runs]
        first, p0 = runs[0], nd.paras[0]
        style_key = (first.face, round(first.size, 2), None if p0.line_h is None else round(p0.line_h, 2),
                     first.color, p0.algn, round(first.spc, 2), first.bold)
        for p in nd.paras:
            for r in p.runs:
                k = (r.face, round(r.size, 2), None if p.line_h is None else round(p.line_h, 2),
                     r.color, p.algn, round(r.spc, 2), r.bold)
                if k != style_key:
                    raise ValueError(f"style de texte hétérogène dans {nd.name} (slide {self.canva})")
        font = FONTS[first.face]
        typo: "OrderedDict[str, str]" = OrderedDict()
        typo["font-family"] = font["css"]
        if font["weight"] != 400:
            typo["font-weight"] = str(font["weight"])
        typo["font-size"] = px(first.size)
        if p0.line_h is not None:
            typo["line-height"] = px(p0.line_h)
        elif p0.line_pct is not None:
            typo["line-height"] = fnum(p0.line_pct, 3)
        typo["color"] = "#" + first.color
        if p0.algn != "l":
            typo["text-align"] = {"ctr": "center", "r": "right", "l": "left", "just": "justify"}[p0.algn]
        if abs(first.spc) > 0.01:
            typo["letter-spacing"] = px(first.spc)
        last_txt = nd.paras[-1].runs[-1].text
        if p0.algn != "l" and last_txt != last_txt.rstrip():
            typo["white-space"] = "pre"             # LibreOffice compte l'espace final dans le centrage
        e.typo_cls = self.typo_registry.cls(role, style_key)
        e.typo = typo

        d: "OrderedDict[str, str]" = OrderedDict()
        d["left"] = px(nd.left)
        d["top"] = px(nd.top)
        d["width"] = px(nd.w)
        dy = canva_dy(first.face, first.size, p0.line_h)
        if abs(dy) > 0.005:
            d["margin-top"] = px(dy)
        e.decls = d

        def conv(t: str) -> str:
            return text_map(t) if text_map else t

        paras_html = []
        for p in nd.paras:
            txt = "".join(r.text for r in p.runs)
            paras_html.append(f"<p>{esc(conv(txt))}</p>")
        anim = data_attrs(role, nd, idx)
        e.anim = anim
        sem = semantic_class(role, nd)
        e.html = f'<div class="tx{" " + sem if sem else ""} {e.typo_cls} {name}"{attrs_html(anim)}>{"".join(paras_html)}</div>'
        self.elems.append(e)
        return e


class TypoRegistry:
    """Attribue une classe de typographie `ts-<role>[-n]` à chaque jeu de paramètres de texte."""

    def __init__(self):
        self.by_role: Dict[str, List[Tuple]] = defaultdict(list)

    def cls(self, role: str, key: Tuple) -> str:
        lst = self.by_role[role]
        if key not in lst:
            lst.append(key)
        i = lst.index(key)
        return f"ts-{role}" if i == 0 else f"ts-{role}-{i + 1}"
