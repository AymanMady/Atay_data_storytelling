#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/js/slides/_shared-plan-svg.js : la géométrie des deux tracés décoratifs de la slide « plan »
(assets/svg/swirl-plan.svg et assets/svg/wave-plan.svg) sous forme de listes de sous-tracés.

Pourquoi : un <img src="….svg"> ne peut pas être animé. Pour « tracer » les tourbillons (stroke-dashoffset), la slide les
insère en SVG en ligne, UN <path> PAR SOUS-TRACÉ (chaque fil du tourbillon est un contour fermé distinct) ; chacun est ainsi
tracé sur sa propre longueur. Comme un <path> isolé ne peut pas commencer par un « m » relatif, on convertit seulement
le point de départ de chaque sous-tracé en coordonnées absolues (le reste des commandes, relatives, est recopié tel quel).
Aucune donnée n'est inventée : les chemins viennent mot pour mot des deux SVG du PPTX (convertisseur).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_plan_svg.py
"""
import re
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent.parent
OUT = WEB / "js" / "slides" / "_shared-plan-svg.js"
SOURCES = {"swirl": WEB / "assets/svg/swirl-plan.svg", "wave": WEB / "assets/svg/wave-plan.svg"}

NUM = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
ARGS = {"m": 2, "l": 2, "t": 2, "h": 1, "v": 1, "c": 6, "s": 4, "q": 4, "a": 7, "z": 0}


def tokens(d):
    """Découpe un attribut d en [(commande, [nombres])] (répétitions implicites déjà séparées en commandes complètes)."""
    out = []
    for m in re.finditer(r"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)", d):
        cmd, body = m.group(1), m.group(2)
        nums = [float(x) for x in NUM.findall(body)]
        n = ARGS[cmd.lower()]
        if n == 0:
            out.append((cmd, []))
            continue
        for i in range(0, len(nums), n):
            chunk = nums[i:i + n]
            if len(chunk) == n:
                out.append((cmd if i == 0 else ("l" if cmd == "m" else "L" if cmd == "M" else cmd), chunk))
    return out


def split_subpaths(d):
    """Renvoie la liste des sous-tracés, chacun commençant par un « M » absolu."""
    x = y = sx = sy = 0.0
    subs = []          # [(M abs, [commandes])]
    cur = None
    for cmd, a in tokens(d):
        rel = cmd.islower()
        c = cmd.lower()
        if c == "m":
            nx, ny = (x + a[0], y + a[1]) if rel else (a[0], a[1])
            x, y, sx, sy = nx, ny, nx, ny
            cur = [(nx, ny), []]
            subs.append(cur)
            continue
        if c == "z":
            cur[1].append("z")
            x, y = sx, sy
            continue
        # texte de la commande telle quelle (nombres arrondis à 2 décimales, sans zéros inutiles)
        txt = cmd + " ".join(("%.2f" % v).rstrip("0").rstrip(".") for v in a)
        cur[1].append(txt)
        if c == "h":
            x = x + a[0] if rel else a[0]
        elif c == "v":
            y = y + a[0] if rel else a[0]
        else:
            ex, ey = a[-2], a[-1]
            x, y = (x + ex, y + ey) if rel else (ex, ey)
    out = []
    for (mx, my), cmds in subs:
        fmt = lambda v: ("%.2f" % v).rstrip("0").rstrip(".")
        out.append("M" + fmt(mx) + " " + fmt(my) + "".join(cmds))
    return out


def main():
    parts = []
    for name, src in SOURCES.items():
        svg = src.read_text(encoding="utf-8")
        vb = re.search(r'viewBox="([^"]+)"', svg).group(1)
        fills = set(re.findall(r'<stop stop-color="(#[0-9a-fA-F]{6})"', svg)) | set(re.findall(r'<path fill="(#[0-9a-fA-F]{6})"', svg))
        assert len(fills) == 1, (name, fills)             # une seule couleur : #4dbf38 (dégradé uniforme pour la vague)
        d = re.search(r'<path [^>]*\bd="([^"]+)"', svg).group(1)
        subs = split_subpaths(d)
        total = len(re.findall(r"[Mm]", d))
        assert len(subs) == total, (name, len(subs), total)
        parts.append((name, vb, fills.pop(), subs))
        print(name, "viewBox", vb, "couleur", parts[-1][2], "sous-tracés", len(subs), "octets", sum(len(s) for s in subs))

    lines = [
        "/* ATAY — géométrie des tracés décoratifs de la slide « plan » (swirl-plan.svg, wave-plan.svg).",
        " * @generated par tools/data/build_plan_svg.py — ne pas éditer à la main (relancer le script).",
        " * Un élément par sous-tracé : la slide les insère en SVG en ligne pour pouvoir les « tracer » (stroke-dashoffset). */",
        "(function () {",
        "  const A = (window.ATAY = window.ATAY || {});",
        "  A.planSvg = {",
    ]
    for i, (name, vb, color, subs) in enumerate(parts):
        lines.append("    %s: { viewBox: '%s', color: '%s', paths: [" % (name, vb, color))
        lines.append(",\n".join("      '" + s + "'" for s in subs))
        lines.append("    ] }" + ("," if i < len(parts) - 1 else ""))
    lines += ["  };", "})();", ""]
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print("écrit", OUT, OUT.stat().st_size, "octets")


if __name__ == "__main__":
    sys.exit(main())
