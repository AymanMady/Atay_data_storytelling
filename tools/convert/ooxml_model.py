# -*- coding: utf-8 -*-
"""
ooxml_model.py — Lecture d'une slide Canva (PPTX dézippé) en modèle de nœuds absolus.

Ce module ne produit AUCUN HTML : il transforme le XML d'une slide en une liste plate de
« nœuds » (formes et textes) dans l'ordre d'empilement du PPTX, avec :
  * la position / taille / rotation / flips ABSOLUS (groupes imbriqués composés : décalage,
    mise à l'échelle chOff/chExt, rotation du groupe) exprimés en px de la scène 1920 x 1080 ;
  * la géométrie reconnue : rectangle, rectangle arrondi (rayons par coin), ellipse, ligne,
    sinon chemin libre (path) ;
  * le remplissage (uni, dégradé linéaire avec alpha, image avec recadrage fillRect) et le trait ;
  * le texte (paragraphes, interlignes, polices, couleurs, espacement des lettres).

Unités : 1 px = 9525 EMU ; 1 pt = 4/3 px ; sz en 1/100 pt ; rot en 1/60000 degré.

Règle de rotation (OOXML) : une forme est d'abord retournée (flipH / flipV autour de son centre),
puis tournée de `rot` degrés dans le sens horaire. La rotation d'un groupe s'ajoute à celle de
ses enfants. (Le rendu LibreOffice des slides de référence ne respecte PAS cette règle pour les
images tournées et pour les dégradés des groupes tournés ; le rendu Canva — vérifié sur le PDF
Canva de la slide 19 — la respecte : c'est elle qui est implémentée ici.)
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from lxml import etree

EMU_PX = 9525.0
NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "asvg": "http://schemas.microsoft.com/office/drawing/2016/SVG/main",
}
R_EMBED = "{%s}embed" % NS["r"]


def q(el, xp):
    return el.xpath(xp, namespaces=NS)


def q1(el, xp):
    r = q(el, xp)
    return r[0] if r else None


def local(el) -> str:
    return etree.QName(el).localname


# --------------------------------------------------------------------------------------
# Modèle
# --------------------------------------------------------------------------------------
@dataclass
class Fill:
    kind: str                                  # 'solid' | 'grad' | 'blip'
    color: str = "000000"                      # hex sans '#'
    alpha: float = 1.0
    stops: List[Tuple[float, str, float]] = field(default_factory=list)   # (pos 0..1, hex, alpha)
    angle: float = 0.0                         # OOXML : degrés, sens horaire depuis l'axe x (0 = gauche -> droite)
    rot_with_shape: bool = True
    media: Optional[str] = None                # nom du fichier dans ppt/media (PNG/JPEG de repli)
    svg: Optional[str] = None                  # nom du SVG si svgBlip
    rect: Tuple[float, float, float, float] = (0.0, 0.0, 0.0, 0.0)        # fillRect l,t,r,b (fractions, négatif = débordement)


@dataclass
class Stroke:
    w: float                                   # px
    color: str
    alpha: float = 1.0
    dash: str = "solid"
    cap: str = "flat"


@dataclass
class Run:
    text: str
    size: float                                # px
    color: str
    face: str                                  # typeface PPTX (Vidaloka, Work Sans, Work Sans Bold…)
    bold: bool = False
    spc: float = 0.0                           # espacement des lettres en px


@dataclass
class Para:
    algn: str                                  # l | ctr | r
    line_h: Optional[float]                    # interligne exact en px (spcPts) ou None
    line_pct: Optional[float]                  # interligne proportionnel (spcPct) ou None
    runs: List[Run]


@dataclass
class Node:
    canva: int
    id: int
    name: str                                  # nom Canva (« Freeform 6 », « TextBox 7 »…)
    kind: str                                  # 'shape' | 'text'
    group: str = ""                            # chemin de groupes « Group 3/Group 5 »
    # géométrie absolue (px, scène 1920x1080)
    cx: float = 0.0
    cy: float = 0.0
    w: float = 0.0
    h: float = 0.0
    rot: float = 0.0                           # degrés, sens horaire, composé avec les groupes
    flip_h: bool = False
    flip_v: bool = False
    geom: str = "rect"                         # rect | rrect | ellipse | line | path
    radii: List[Tuple[float, float]] = field(default_factory=lambda: [(0, 0)] * 4)   # tl,tr,br,bl (rx,ry) px
    path: Optional[list] = None                # segments (coordonnées en px locales) si geom == 'path'
    path_size: Tuple[float, float] = (0, 0)
    fill: Optional[Fill] = None
    stroke: Optional[Stroke] = None
    # texte
    paras: List[Para] = field(default_factory=list)
    anchor: str = "t"
    insets: Tuple[float, float, float, float] = (0, 0, 0, 0)               # l,t,r,b en px
    # sémantique (rempli plus tard par html_emit)
    role: str = ""
    cls: str = ""
    z: int = 0
    in_rotated_group: bool = False             # rot issue d'un groupe tourné (utile pour le mode compat LO)

    @property
    def left(self):
        return self.cx - self.w / 2

    @property
    def top(self):
        return self.cy - self.h / 2

    def text(self) -> str:
        """Texte brut du nœud : paragraphes joints par un espace, espaces de fin retirés."""
        out = []
        for p in self.paras:
            t = "".join(r.text for r in p.runs).strip()
            if t:
                out.append(t)
        return " ".join(out)


# --------------------------------------------------------------------------------------
# Matrices 2D homogènes (axes écran : y vers le bas ; angle positif = sens horaire)
# --------------------------------------------------------------------------------------
def _T(tx, ty):
    return np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1.0]])


def _S(sx, sy):
    return np.array([[sx, 0, 0], [0, sy, 0], [0, 0, 1.0]])


def _R(deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def parse_xfrm(x):
    off, ext = q1(x, "a:off"), q1(x, "a:ext")
    d = dict(
        x=int(off.get("x")) / EMU_PX, y=int(off.get("y")) / EMU_PX,
        w=int(ext.get("cx")) / EMU_PX, h=int(ext.get("cy")) / EMU_PX,
        rot=int(x.get("rot") or 0) / 60000.0,
        fh=x.get("flipH") == "true", fv=x.get("flipV") == "true",
    )
    ch_off, ch_ext = q1(x, "a:chOff"), q1(x, "a:chExt")
    if ch_off is not None:
        d.update(chx=int(ch_off.get("x")) / EMU_PX, chy=int(ch_off.get("y")) / EMU_PX,
                 chw=int(ch_ext.get("cx")) / EMU_PX, chh=int(ch_ext.get("cy")) / EMU_PX)
    return d


def node_matrix(xf):
    """Matrice « repère local de la forme (0..w, 0..h) -> repère du parent »."""
    cx, cy = xf["x"] + xf["w"] / 2, xf["y"] + xf["h"] / 2
    sx = -1.0 if xf["fh"] else 1.0
    sy = -1.0 if xf["fv"] else 1.0
    return _T(cx, cy) @ _R(xf["rot"]) @ _S(sx, sy) @ _T(-xf["w"] / 2, -xf["h"] / 2)


def group_child_matrix(xf):
    """Matrice « repère enfant (chOff/chExt) -> repère du parent » pour un groupe."""
    sx = xf["w"] / xf["chw"] if xf["chw"] else 1.0
    sy = xf["h"] / xf["chh"] if xf["chh"] else 1.0
    return node_matrix(xf) @ _S(sx, sy) @ _T(-xf["chx"], -xf["chy"])


# --------------------------------------------------------------------------------------
# Couleurs, remplissages, traits
# --------------------------------------------------------------------------------------
def parse_color(el):
    c = q1(el, "a:srgbClr")
    if c is None:
        raise ValueError("couleur non gérée : " + etree.tostring(el).decode()[:120])
    a = q1(c, "a:alpha")
    return c.get("val").upper(), (int(a.get("val")) / 100000.0 if a is not None else 1.0)


def parse_fill(spPr, rels) -> Optional[Fill]:
    for ch in spPr:
        t = local(ch)
        if t == "noFill":
            return None
        if t == "solidFill":
            col, al = parse_color(ch)
            return Fill("solid", color=col, alpha=al)
        if t == "gradFill":
            stops = []
            for gs in q(ch, "a:gsLst/a:gs"):
                col, al = parse_color(gs)
                stops.append((int(gs.get("pos")) / 100000.0, col, al))
            lin = q1(ch, "a:lin")
            ang = int(lin.get("ang")) / 60000.0 if lin is not None else 0.0
            return Fill("grad", stops=stops, angle=ang, rot_with_shape=(ch.get("rotWithShape", "true") == "true"))
        if t == "blipFill":
            blip = q1(ch, "a:blip")
            media = Path(rels[blip.get(R_EMBED)]).name
            svg = q1(blip, ".//asvg:svgBlip")
            svg_name = Path(rels[svg.get(R_EMBED)]).name if svg is not None else None
            fr = q1(ch, ".//a:fillRect")
            rect = tuple(int(fr.get(k) or 0) / 100000.0 for k in ("l", "t", "r", "b")) if fr is not None else (0, 0, 0, 0)
            return Fill("blip", media=media, svg=svg_name, rect=rect)
    return None


def parse_stroke(spPr) -> Optional[Stroke]:
    ln = q1(spPr, "a:ln")
    if ln is None or q1(ln, "a:noFill") is not None or q1(ln, "a:solidFill") is None:
        return None
    col, al = parse_color(q1(ln, "a:solidFill"))
    dash = q1(ln, "a:prstDash")
    return Stroke(w=int(ln.get("w", "0")) / EMU_PX, color=col, alpha=al,
                  dash=dash.get("val") if dash is not None else "solid", cap=ln.get("cap", "flat"))


# --------------------------------------------------------------------------------------
# Géométrie : reconnaissance des rectangles / rectangles arrondis / ellipses
# --------------------------------------------------------------------------------------
def parse_path(path_el):
    """Segments d'un a:path : [('M',p), ('L',p), ('C',c1,c2,p), ('Z',)] en unités du chemin."""
    segs = []
    for c in path_el:
        t = local(c)
        pts = [(int(p.get("x")), int(p.get("y"))) for p in q(c, "a:pt")]
        if t == "moveTo":
            segs.append(("M", pts[0]))
        elif t == "lnTo":
            segs.append(("L", pts[0]))
        elif t == "cubicBezTo":
            segs.append(("C", pts[0], pts[1], pts[2]))
        elif t == "close":
            segs.append(("Z",))
        else:
            raise ValueError("segment de chemin non géré : " + t)
    return segs


def _bez(p0, c1, c2, p3, t):
    u = 1 - t
    return (u ** 3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p3[0],
            u ** 3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p3[1])


def classify_path(segs, pw, ph):
    """
    Reconnaît un rectangle (éventuellement arrondi, rayons par coin) ou une ellipse.
    Retourne ('rrect', [(rx,ry) tl,tr,br,bl] en unités du chemin) | ('ellipse', None) | (None, None).
    Un coin peut être décrit par 1 ou plusieurs courbes de Bézier consécutives.
    """
    eps = 1e-6 + 0.0015 * max(pw, ph)
    cur = start = None
    items = []                                   # ('L', a, b) | ('C', a, c1, c2, b)
    for s in segs:
        if s[0] == "M":
            cur = start = s[1]
        elif s[0] == "L":
            if cur is not None and (abs(cur[0] - s[1][0]) > eps or abs(cur[1] - s[1][1]) > eps):
                items.append(("L", cur, s[1]))
            cur = s[1]
        elif s[0] == "C":
            items.append(("C", cur, s[1], s[2], s[3]))
            cur = s[3]
        elif s[0] == "Z":
            if cur is not None and start is not None and (abs(cur[0] - start[0]) > eps or abs(cur[1] - start[1]) > eps):
                items.append(("L", cur, start))
            cur = start
    if not items:
        return None, None

    def near(a, b):
        return abs(a - b) <= eps

    def on_vert_edge(p):
        return near(p[0], 0) or near(p[0], pw)

    def on_horiz_edge(p):
        return near(p[1], 0) or near(p[1], ph)

    lines = [it for it in items if it[0] == "L"]
    curves = [it for it in items if it[0] == "C"]

    # Ellipse : aucune ligne, tous les points échantillonnés sur l'ellipse inscrite
    if not lines:
        rx, ry = pw / 2.0, ph / 2.0
        worst = 0.0
        for it in curves:
            for t in (0.25, 0.5, 0.75):
                x, y = _bez(it[1], it[2], it[3], it[4], t)
                worst = max(worst, abs(math.hypot((x - rx) / rx, (y - ry) / ry) - 1.0))
        return ("ellipse", None) if worst < 0.02 else (None, None)

    # Rectangle (arrondi) : lignes alignées sur les bords de la boîte
    for _, a, b in lines:
        if near(a[0], b[0]):
            if not (near(a[0], 0) or near(a[0], pw)):
                return None, None
        elif near(a[1], b[1]):
            if not (near(a[1], 0) or near(a[1], ph)):
                return None, None
        else:
            return None, None

    # Regrouper les courbes consécutives (liste cyclique) en « chaînes de coin »
    n = len(items)
    first_line = next(i for i, it in enumerate(items) if it[0] == "L")
    order = [items[(first_line + k) % n] for k in range(n)]
    chains, cur_chain = [], []
    for it in order:
        if it[0] == "C":
            cur_chain.append(it)
        elif cur_chain:
            chains.append(cur_chain)
            cur_chain = []
    if cur_chain:
        chains.append(cur_chain)

    radii = {"tl": (0.0, 0.0), "tr": (0.0, 0.0), "br": (0.0, 0.0), "bl": (0.0, 0.0)}
    for ch in chains:
        ps, pe = ch[0][1], ch[-1][4]
        if on_vert_edge(ps) and not on_horiz_edge(ps) and on_horiz_edge(pe) and not on_vert_edge(pe):
            pv, phz = ps, pe
        elif on_vert_edge(pe) and not on_horiz_edge(pe) and on_horiz_edge(ps) and not on_vert_edge(ps):
            pv, phz = pe, ps
        else:
            return None, None
        corner = (pv[0], phz[1])
        rx, ry = abs(phz[0] - corner[0]), abs(pv[1] - corner[1])
        sxg = 1 if near(corner[0], 0) else -1
        syg = 1 if near(corner[1], 0) else -1
        ccx, ccy = corner[0] + sxg * rx, corner[1] + syg * ry
        for it in ch:                                   # l'arc doit coller à l'ellipse du coin
            for t in (0.0, 0.33, 0.66, 1.0):
                x, y = _bez(it[1], it[2], it[3], it[4], t)
                if abs(math.hypot((x - ccx) / rx, (y - ccy) / ry) - 1.0) > 0.03:
                    return None, None
        name = ("t" if near(corner[1], 0) else "b") + ("l" if near(corner[0], 0) else "r")
        radii[name] = (rx, ry)
    return "rrect", [radii["tl"], radii["tr"], radii["br"], radii["bl"]]


# --------------------------------------------------------------------------------------
# Texte
# --------------------------------------------------------------------------------------
def parse_text(sp):
    tb = q1(sp, "p:txBody")
    if tb is None:
        return [], "t", (0, 0, 0, 0)
    bp = q1(tb, "a:bodyPr")
    insets = tuple(int(bp.get(k, "0")) / EMU_PX for k in ("lIns", "tIns", "rIns", "bIns")) if bp is not None else (0, 0, 0, 0)
    anchor = bp.get("anchor", "t") if bp is not None else "t"
    paras = []
    for p in q(tb, "a:p"):
        ppr = q1(p, "a:pPr")
        algn = (ppr.get("algn") if ppr is not None else None) or "l"
        sp_pts = q1(ppr, "a:lnSpc/a:spcPts") if ppr is not None else None
        sp_pct = q1(ppr, "a:lnSpc/a:spcPct") if ppr is not None else None
        runs = []
        for r in q(p, "a:r"):
            rpr = q1(r, "a:rPr")
            t = "".join(q(r, "a:t/text()"))
            if not t:
                continue
            lat = q1(rpr, "a:latin")
            sf = q1(rpr, "a:solidFill")
            col = parse_color(sf)[0] if sf is not None else "000000"
            runs.append(Run(
                text=t, size=int(rpr.get("sz")) / 100.0 * 4.0 / 3.0, color=col,
                face=lat.get("typeface") if lat is not None else "Work Sans",
                bold=rpr.get("b") == "true", spc=int(rpr.get("spc") or 0) / 100.0 * 4.0 / 3.0))
        paras.append(Para(
            algn=algn,
            line_h=int(sp_pts.get("val")) / 100.0 * 4.0 / 3.0 if sp_pts is not None else None,
            line_pct=int(sp_pct.get("val")) / 100000.0 if sp_pct is not None else None,
            runs=runs))
    # les paragraphes vides en fin de boîte n'ont aucun effet visible : on les retire
    while paras and not paras[-1].runs:
        paras.pop()
    return paras, anchor, insets


# --------------------------------------------------------------------------------------
# Parcours d'une slide
# --------------------------------------------------------------------------------------
def load_rels(ppt_dir: Path, n: int):
    t = etree.parse(str(ppt_dir / "slides" / "_rels" / f"slide{n}.xml.rels"))
    return {r.get("Id"): r.get("Target") for r in t.getroot()}


def _abs_geometry(P, xf):
    """Centre, taille, rotation absolus d'une forme dont xfrm est dans le repère de matrice P."""
    ctr = P @ np.array([xf["x"] + xf["w"] / 2, xf["y"] + xf["h"] / 2, 1.0])
    sx, sy = math.hypot(P[0, 0], P[1, 0]), math.hypot(P[0, 1], P[1, 1])
    det = P[0, 0] * P[1, 1] - P[0, 1] * P[1, 0]
    rot_p = math.degrees(math.atan2(P[1, 0], P[0, 0]))
    if det <= 0:
        raise ValueError("groupe retourné (miroir) : non géré")
    if abs(sx - sy) > 1e-3 * max(sx, sy) and abs(rot_p) > 1e-6:
        raise ValueError("mise à l'échelle non uniforme sous un groupe tourné : non géré")
    return ctr[0], ctr[1], xf["w"] * sx, xf["h"] * sy, rot_p


def _norm_rot(r):
    r = (r + 180.0) % 360.0 - 180.0
    return 180.0 if abs(r + 180.0) < 1e-9 else r


def parse_slide(ppt_dir: Path, n: int) -> List[Node]:
    rels = load_rels(ppt_dir, n)
    tree = etree.parse(str(ppt_dir / "slides" / f"slide{n}.xml"))
    root = q1(tree.getroot(), ".//p:spTree")
    nodes: List[Node] = []

    def walk(container, P, gpath, rotated_group):
        for el in container:
            tag = local(el)
            if tag == "sp":
                nodes.extend(parse_sp(el, P, gpath, rotated_group))
            elif tag == "grpSp":
                xf = parse_xfrm(q1(el, "p:grpSpPr/a:xfrm"))
                nm = q1(el, "p:nvGrpSpPr/p:cNvPr").get("name")
                Pc = P @ group_child_matrix(xf)
                walk(el, Pc, (gpath + "/" if gpath else "") + nm, rotated_group or abs(_norm_rot(xf["rot"])) > 1e-6)
            elif tag in ("pic", "cxnSp"):
                raise ValueError(f"slide {n} : élément {tag} non géré")

    def parse_sp(sp, P, gpath, rotated_group):
        cnv = q1(sp, "p:nvSpPr/p:cNvPr")
        name, sid = cnv.get("name"), int(cnv.get("id"))
        spPr = q1(sp, "p:spPr")
        xf = parse_xfrm(q1(spPr, "a:xfrm"))
        cx, cy, w, h, rot_p = _abs_geometry(P, xf)
        out = []
        is_txbox = q1(sp, "p:nvSpPr/p:cNvSpPr").get("txBox") == "true"
        paras, anchor, insets = parse_text(sp)
        has_text = any(p.runs for p in paras)

        # --- forme graphique (hors boîtes de texte)
        if not is_txbox:
            fill = parse_fill(spPr, rels)
            stroke = parse_stroke(spPr)
            geom, radii, path, psize = "rect", [(0, 0)] * 4, None, (0, 0)
            prst = q1(spPr, "a:prstGeom")
            cust = q1(spPr, "a:custGeom")
            if prst is not None:
                kind = prst.get("prst")
                if kind == "line":
                    geom = "line"
                elif kind == "rect":
                    geom = "rect"
                else:
                    raise ValueError(f"prstGeom non géré : {kind}")
            elif cust is not None:
                pel = q1(cust, ".//a:path")
                pw, ph = float(pel.get("w")), float(pel.get("h"))
                segs = parse_path(pel)
                kind, rr = classify_path(segs, pw, ph)
                if kind == "rrect":
                    kx, ky = (w / pw if pw else 1.0), (h / ph if ph else 1.0)
                    radii = [(rx * kx, ry * ky) for rx, ry in rr]
                    geom = "rrect" if any(rx > 0.01 or ry > 0.01 for rx, ry in radii) else "rect"
                elif kind == "ellipse":
                    geom = "ellipse"
                else:
                    geom, path, psize = "path", segs, (pw, ph)
            if fill is not None or stroke is not None:
                nd = Node(canva=n, id=sid, name=name, kind="shape", group=gpath, cx=cx, cy=cy, w=w, h=h,
                          rot=_norm_rot(xf["rot"] + rot_p), flip_h=xf["fh"], flip_v=xf["fv"],
                          geom=geom, radii=radii, path=path, path_size=psize, fill=fill, stroke=stroke,
                          in_rotated_group=rotated_group)
                out.append(nd)

        # --- texte
        if has_text:
            out.append(Node(canva=n, id=sid, name=name, kind="text", group=gpath, cx=cx, cy=cy, w=w, h=h,
                            rot=_norm_rot(xf["rot"] + rot_p), paras=paras, anchor=anchor, insets=insets))
        return out

    walk(root, np.eye(3), "", False)
    for i, nd in enumerate(nodes):
        nd.z = i
    return nodes


def rotated_bbox(nd: Node):
    """Boîte englobante (x, y, w, h) du rectangle tourné d'un nœud, en px."""
    a = math.radians(nd.rot)
    c, s = math.cos(a), math.sin(a)
    hw, hh = nd.w / 2, nd.h / 2
    xs = [nd.cx + dx * c - dy * s for dx in (-hw, hw) for dy in (-hh, hh)]
    ys = [nd.cy + dx * s + dy * c for dx in (-hw, hw) for dy in (-hh, hh)]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
