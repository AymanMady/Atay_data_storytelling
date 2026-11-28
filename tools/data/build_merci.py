#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/merci.js  (slide nouvelle « Merci — Des questions ? », clôture ; recette HARVEST R5 « THANK YOU »).

Textes :
  * mot géant « Merci » et phrase d'adieu : dernière phrase du script oral — « Merci, je suis prêt pour vos questions. » —
    lue dans src/script_oral.py (slide 18, champ a_dire) ; le mot géant est son premier mot, le sous-titre « Des questions ? »
    reprend « pour vos questions » sous forme de question (texte imposé par la direction créatrice de la slide) ;
  * signature « Béchir Mady · @Data storytelling · ATAY — Un pays qui carbure au thé et au sucre » : les trois éléments existent sur la
    couverture Canva (ppt/slides/slide1.xml : « @Data storytelling », « BECHIR MADY », « ATAY », « Un pa » + « ys qui carbure au thé et au sucre »).
    Le script vérifie que chacun y figure (comparaison insensible à la casse et aux accents) ; l'orthographe « Béchir Mady » est celle du brief.

ASSERTIONS : la phrase d'adieu est bien la dernière du script, la couverture contient les trois éléments de la signature, le fichier
écrit se recharge dans node et contient les mêmes données.

Lancement :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_merci.py
"""
import datetime
import json
import re
import subprocess
import unicodedata
from pathlib import Path

ID = "merci"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
WEB = RACINE / "presentation_web"
SCRIPT = RACINE / "src" / "script_oral.py"
SLIDE1 = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides" / "slide1.xml"
OUT = WEB / "data" / f"{ID}.js"

AUTEUR = "Béchir Mady"                                 # orthographe du brief (la couverture Canva est en capitales sans accent)
SOUS_TITRE = "Des questions ?"                          # texte imposé par la direction créatrice de la slide


def sans_accent(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def main():
    # 1. phrase d'adieu : dernière phrase du script oral (slide 18)
    src = SCRIPT.read_text(encoding="utf-8")
    m = re.search(r"(Merci, je suis prêt pour vos questions\.)\",\s*\n\s*graphique=", src)
    assert m, "phrase « Merci, je suis prêt pour vos questions. » introuvable en fin de a_dire (slide 18) dans src/script_oral.py"
    phrase = m.group(1)
    mot = phrase.split(",")[0]                          # « Merci »

    # 2. couverture Canva : « @Data storytelling », « BECHIR MADY », « ATAY », sous-titre (texte coupé en deux runs)
    runs = re.findall(r"<a:t>([^<]*)</a:t>", SLIDE1.read_text(encoding="utf-8"))
    plein = "".join(runs)
    handle = next(r for r in runs if r.startswith("@"))
    sous = "Un pays qui carbure au thé et au sucre"
    assert sous in "".join(runs[runs.index("Un pa"):]), "sous-titre de la couverture introuvable"
    assert sans_accent(AUTEUR) in sans_accent(plein) and "ATAY" in runs, "auteur ou « ATAY » absents de la couverture"

    data = {
        "word": mot,
        "sub": SOUS_TITRE,
        "farewell": phrase,
        "signature": {"author": AUTEUR, "handle": handle, "project": "ATAY", "tagline": sous},
    }
    header = (
        "/* ATAY — données de la slide « merci » (clôture, recette HARVEST R5) — FICHIER GÉNÉRÉ, ne pas éditer à la main.\n"
        f"   Script générateur : presentation_web/tools/data/build_merci.py        Date : {datetime.date.today().isoformat()}\n"
        "   Sources :\n"
        "     src/script_oral.py (slide 18, a_dire)                      dernière phrase « Merci, je suis prêt pour vos questions. » → farewell ; premier mot → word\n"
        "     tools/reference/pptx_unzipped/ppt/slides/slide1.xml        couverture Canva : « @Data storytelling », « BECHIR MADY », « ATAY », sous-titre → signature\n"
        "     brief de la slide                                          sous-titre « Des questions ? » → sub ; orthographe « Béchir Mady » */\n"
    )
    js = header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['" + ID + "'] = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    OUT.write_text(js, encoding="utf-8")
    code = ("const fs=require('fs'),vm=require('vm');const ctx={window:{}};vm.createContext(ctx);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),ctx);"
            f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == json.loads(json.dumps(data)), "le fichier chargé dans node diffère des données calculées"
    print(f"{OUT.relative_to(RACINE)} : mot « {mot} », sous-titre « {SOUS_TITRE} », signature {data['signature']}")


if __name__ == "__main__":
    main()
