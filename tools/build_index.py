#!/usr/bin/env python3
"""Régénère les balises <link> et <script> de index.html (ARCHITECTURE §3).

Usage (depuis n'importe où) :
    python3 presentation_web/tools/build_index.py            # met index.html à jour
    python3 presentation_web/tools/build_index.py --check    # code de sortie 1 si index.html n'est pas à jour (n'écrit rien)

Deux blocs sont réécrits, entre leurs marqueurs :
  <!-- styles:start --> … <!-- styles:end -->    css/tokens.css, css/base.css, css/chrome.css (si présent), css/components.css,
                                                  puis les autres css/*.css par ordre alphabétique ;
  <!-- scripts:start --> … <!-- scripts:end -->  D3 → js/order.js → js/core/{kit,anim,charts,icons,transitions,quiz,engine}.js
                                                  → fichiers d'interface de js/core/ (chrome, overview, notes, scroll, print, puis tout autre
                                                  js/core/*.js non reconnu, hors boot.js et fichiers commençant par « _ »)
                                                  → data/*.js (notes.js inclus) → js/slides/_shared-*.js → js/slides/NN-*.js (triés)
                                                  → js/core/boot.js.

Propriétés : idempotent (relancer ne change rien), tolère les dossiers vides ou absents, écriture ATOMIQUE
(fichier temporaire dans le même dossier puis renommage : index.html n'est jamais à moitié écrit).
Aucune dépendance (bibliothèque standard uniquement).
"""
from __future__ import annotations

import argparse
import os
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # presentation_web/
INDEX = ROOT / "index.html"

CSS_ORDER = ["tokens.css", "base.css", "chrome.css", "components.css"]
CORE_ENGINE = ["kit.js", "anim.js", "charts.js", "icons.js", "transitions.js", "quiz.js", "engine.js"]
CORE_UI = ["chrome.js", "overview.js", "notes.js", "scroll.js", "print.js"]
CORE_LAST = "boot.js"
INDENT = "  "


def files(directory: Path, pattern: str) -> list[Path]:
    """Fichiers (pas les dossiers) d'un dossier, triés par nom ; liste vide si le dossier n'existe pas."""
    if not directory.is_dir():
        return []
    return sorted(p for p in directory.glob(pattern) if p.is_file())


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def css_block() -> list[str]:
    css_dir = ROOT / "css"
    present = {p.name: p for p in files(css_dir, "*.css")}
    ordered = [present[n] for n in CSS_ORDER if n in present]
    ordered += [p for n, p in sorted(present.items()) if n not in CSS_ORDER]
    return [f'<link rel="stylesheet" href="{rel(p)}">' for p in ordered]


def script_paths() -> list[Path]:
    out: list[Path] = []
    vendor = ROOT / "vendor"
    d3 = [p for p in files(vendor, "d3*.js")]
    # D3 d'abord ; si plusieurs versions, la plus récente par ordre alphabétique (la prépondérance est au nom exact).
    exact = vendor / "d3.v7.9.0.min.js"
    if exact.is_file():
        out.append(exact)
    elif d3:
        out.append(d3[-1])
    if (ROOT / "js" / "order.js").is_file():
        out.append(ROOT / "js" / "order.js")
    core = ROOT / "js" / "core"
    out += [core / n for n in CORE_ENGINE if (core / n).is_file()]
    known = set(CORE_ENGINE) | {CORE_LAST}
    ui = [core / n for n in CORE_UI if (core / n).is_file()]
    known |= set(CORE_UI)
    ui += [p for p in files(core, "*.js") if p.name not in known and not p.name.startswith("_")]
    out += ui
    out += files(ROOT / "data", "*.js")
    slides = ROOT / "js" / "slides"
    out += files(slides, "_shared-*.js")
    out += [p for p in files(slides, "*.js") if re.match(r"^\d+-.+\.js$", p.name)]
    if (core / CORE_LAST).is_file():
        out.append(core / CORE_LAST)
    return out


def replace_block(text: str, start: str, end: str, lines: list[str]) -> str:
    """Remplace ce qui est entre deux marqueurs (conserve l'indentation du marqueur de début)."""
    pattern = re.compile(r"(?P<indent>[ \t]*)" + re.escape(start) + r".*?" + re.escape(end), re.S)
    m = pattern.search(text)
    if not m:
        raise SystemExit(f"index.html : marqueurs {start} … {end} introuvables.")
    indent = m.group("indent")
    body = "".join(f"{indent}{line}\n" for line in lines)
    return text[: m.start()] + f"{indent}{start}\n{body}{indent}{end}" + text[m.end():]


def render() -> str:
    if not INDEX.is_file():
        raise SystemExit(f"{INDEX} est introuvable.")
    text = INDEX.read_text(encoding="utf-8")
    text = replace_block(text, "<!-- styles:start -->", "<!-- styles:end -->", css_block())
    scripts = [f'<script src="{rel(p)}"></script>' for p in script_paths()]
    text = replace_block(text, "<!-- scripts:start -->", "<!-- scripts:end -->", scripts)
    return text


def write_atomic(path: Path, content: str) -> None:
    """Écrit dans un fichier temporaire du même dossier puis renomme (atomique sur un même système de fichiers)."""
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
            fh.flush()
            os.fsync(fh.fileno())
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true", help="ne rien écrire ; sortie 1 si index.html n'est pas à jour")
    args = ap.parse_args(argv)
    new = render()
    old = INDEX.read_text(encoding="utf-8")
    if new == old:
        print("index.html est déjà à jour.")
        return 0
    if args.check:
        print("index.html n'est PAS à jour : relancer tools/build_index.py", file=sys.stderr)
        return 1
    write_atomic(INDEX, new)
    n_js = new.count("<script src=")
    n_css = new.count('rel="stylesheet"')
    print(f"index.html mis à jour : {n_css} feuille(s) de style, {n_js} script(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
