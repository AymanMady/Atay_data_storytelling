#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/sources.js  (slide nouvelle « Sources », clôture ; recette HARVEST R2).

Contenu : les 16 lignes du tableau de livrables/ATAY_sources.md (source, lien, années, indicateurs, consultation / licence),
regroupées par ORGANISME (10 cartes : UN Comtrade, FAOSTAT, Banque mondiale, PAM / WFP, OMS, ONU, Ministère des Finances,
Natural Earth, MauriData, Cours) dans l'ordre de première apparition. La mention « Toutes les données ont été consultées entre
le 14 et le 22 novembre 2026 » est le texte d'origine (src/05_presentation.py, section « # 18. Conclusion et sources »).

Règles :
  * aucun chiffre ni libellé retapé : tout vient du tableau markdown (découpé sur « | »), la mention vient de src/05_presentation.py ;
  * la cellule « Lien » est analysée en éléments : liens réels (href) et notes ; « …/ABC » (abréviation d'une URL de la même famille)
    est résolu par rapport au lien précédent, le texte affiché reste celui du tableau ; une URL qui se termine par « … » garde ce
    texte, son href est coupé avant « … » ;
  * « jours de consultation » : « 14–16/11/2026 » → [14, 15, 16] ; « 22/11/2026 » → [22] ; « — » → [] (sert au filtre par date de la slide) ;
  * ASSERTIONS : 16 lignes, 10 organismes, au moins un lien par ligne sauf Cours et MauriData, la plage de dates de la mention
    (14 → 22) est exactement celle du tableau, le fichier écrit se recharge dans node et contient les mêmes données.

Lancement :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_sources.py
"""
import datetime
import json
import re
import subprocess
import unicodedata
from pathlib import Path
from urllib.parse import urlparse

ID = "sources"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
WEB = RACINE / "presentation_web"
MD = RACINE / "livrables" / "ATAY_sources.md"
PRES = RACINE / "src" / "05_presentation.py"
OUT = WEB / "data" / f"{ID}.js"

URL = re.compile(r"https?://[^\s;]+")
DATE = re.compile(r"(\d{1,2})(?:[–-](\d{1,2}))?/(\d{2})/(\d{4})")
YEARS = re.compile(r"\d{4}(?:[–-]\d{4})?")


def slug(texte: str) -> str:
    """« Ministère des Finances de Mauritanie » → « ministere-des-finances-de-mauritanie » (identifiant HTML stable)."""
    s = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def liens(cellule: str):
    """Cellule « Lien » → liste d'éléments {kind:'link', pre, text, href, post} ou {kind:'note', text}."""
    items, precedent = [], None
    for seg in [s.strip() for s in cellule.split(" ; ") if s.strip()]:
        m = URL.search(seg)
        if m:
            texte = m.group(0)
            href = texte[:-1] if texte.endswith("…") else texte
            items.append({"kind": "link", "pre": seg[:m.start()].strip(), "text": texte, "href": href, "post": seg[m.end():].strip()})
            precedent = href
        elif seg.startswith("…/") and precedent:
            # abréviation : même dossier que le lien précédent
            items.append({"kind": "link", "pre": "", "text": seg, "href": precedent.rsplit("/", 1)[0] + seg[1:], "post": ""})
        else:
            items.append({"kind": "note", "text": seg})
    return items


def jours(consult: str):
    """« 14–16/11/2026 (licence CC BY 4.0) » → ('14–16/11/2026', [14, 15, 16], [14, 16])  (court, tous les jours, extrémités)."""
    m = DATE.search(consult)
    if not m:
        return "", [], []
    d1 = int(m.group(1))
    d2 = int(m.group(2)) if m.group(2) else d1
    return m.group(0), list(range(d1, d2 + 1)), sorted({d1, d2})


def lire_tableau():
    lignes = [l for l in MD.read_text(encoding="utf-8").splitlines() if l.startswith("|")]
    entete, _sep, corps = lignes[0], lignes[1], lignes[2:]
    cols = [c.strip() for c in entete.strip().strip("|").split("|")]
    assert cols == ["Source", "Lien", "Années", "Indicateurs extraits", "Consultation / licence"], cols
    rows = []
    for l in corps:
        cells = [c.strip() for c in l.strip().strip("|").split("|")]
        assert len(cells) == 5, l
        rows.append(dict(zip(["source", "lien", "years", "indicators", "consult"], cells)))
    return rows


def mention():
    """Texte d'origine de la mention et de sa phrase suivante (src/05_presentation.py, « # 18. Conclusion et sources »)."""
    m = re.search(r"(Toutes les données ont été consultées entre le (\d+) et le (\d+) (\w+) (\d{4})\.) (Scripts, données préparées et journal de nettoyage fournis avec la présentation\.)",
                  PRES.read_text(encoding="utf-8"))
    assert m, "mention « Toutes les données ont été consultées… » introuvable dans src/05_presentation.py"
    return m.group(1), m.group(6), int(m.group(2)), int(m.group(3))


def main():
    rows = lire_tableau()
    assert len(rows) == 16, f"{len(rows)} lignes au lieu de 16"
    orgs, ordre = {}, []
    extremites = set()
    for n, r in enumerate(rows, start=1):
        org, _, label = r["source"].partition(" — ")
        assert label, f"ligne {n} : pas de « — » dans la source"
        court, tous, bouts = jours(r["consult"])
        extremites.update(bouts)
        ym = YEARS.search(r["years"])
        row = {
            "n": n, "source": r["source"], "label": label,
            "links": liens(r["lien"]), "linkRaw": r["lien"],
            "years": r["years"], "yearsShort": ym.group(0) if ym else "",
            "indicators": r["indicators"],
            "consult": r["consult"], "consultShort": court, "days": tous,
        }
        if org not in orgs:
            orgs[org] = {"id": slug(org), "name": org, "rows": []}
            ordre.append(org)
        orgs[org]["rows"].append(row)
    orgs_list = [orgs[o] for o in ordre]
    for o in orgs_list:
        liens_o = [x for r in o["rows"] for x in r["links"] if x["kind"] == "link"]
        o["host"] = urlparse(liens_o[0]["href"]).hostname if liens_o else ""
        o["yearsShort"] = " · ".join(dict.fromkeys(r["yearsShort"] for r in o["rows"] if r["yearsShort"]))
        o["days"] = sorted({d for r in o["rows"] for d in r["days"]})
    texte, note, j1, j2 = mention()
    assert (min(extremites), max(extremites)) == (j1, j2), f"plage de la mention {j1}–{j2} ≠ tableau {min(extremites)}–{max(extremites)}"
    assert len(orgs_list) == 10, len(orgs_list)
    assert sum(len(o["rows"]) for o in orgs_list) == 16
    for o in orgs_list:
        if o["id"] not in ("cours", "mauridata"):
            assert any(x["kind"] == "link" for r in o["rows"] for x in r["links"]), f"{o['name']} : aucun lien"
    data = {
        "meta": {"title": "Sources", "mention": texte, "note": note, "firstDay": j1, "lastDay": j2, "month": "11", "year": "2026",
                 "rows": 16, "orgs": len(orgs_list), "file": "livrables/ATAY_sources.md"},
        "days": sorted(extremites),
        "orgs": orgs_list,
    }
    header = (
        "/* ATAY — données de la slide « sources » (clôture, recette HARVEST R2) — FICHIER GÉNÉRÉ, ne pas éditer à la main.\n"
        f"   Script générateur : presentation_web/tools/data/build_sources.py        Date : {datetime.date.today().isoformat()}\n"
        "   Sources :\n"
        "     livrables/ATAY_sources.md                  16 lignes (Source ; Lien ; Années ; Indicateurs extraits ; Consultation / licence) → orgs[].rows[]\n"
        "                                                regroupées par organisme (partie avant « — » de la colonne Source) ; Lien analysé en links[] (liens réels + notes)\n"
        "     src/05_presentation.py  « # 18. Conclusion et sources »   mention d'origine « Toutes les données ont été consultées entre le 14 et le 22 novembre 2026. » → meta.mention ; phrase suivante « Scripts, données préparées… » → meta.note\n"
        "   Dérivés : yearsShort (première plage d'années), consultShort / days (jours de consultation, filtre par date), host (domaine du premier lien). */\n"
    )
    js = header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['" + ID + "'] = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    OUT.write_text(js, encoding="utf-8")
    # contrôle : le fichier se recharge dans node et donne les mêmes données
    code = ("const fs=require('fs'),vm=require('vm');const ctx={window:{}};vm.createContext(ctx);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),ctx);"
            f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == json.loads(json.dumps(data)), "le fichier chargé dans node diffère des données calculées"
    print(f"{OUT.relative_to(RACINE)} : {len(orgs_list)} organismes, 16 lignes, jours {data['days']}, mention « {texte} »")
    for o in orgs_list:
        print(f"  {o['name']:<38} {len(o['rows'])} ligne(s)  {o['yearsShort']:<22} jours {o['days']}  {o['host']}")


if __name__ == "__main__":
    main()
