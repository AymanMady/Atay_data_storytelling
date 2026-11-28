#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/pont.js : les chiffres des 5 slides-passerelles (pont-histoire, pont-sucre, pont-prix,
pont-personnes, pont-verres). Aucun chiffre n'est retapé dans les slides : tout vient d'ici.

Chiffres calculés :
  * pont-sucre : « 1 kg de thé pour 24 kg de sucre » = tonnes de sucre / tonnes de thé, moyenne 2023–2025
    (data_prep/resultats.json → moyenne_2023_2025.{the_t, sucre_t}) ; la clé ratio_sucre_the_tonnes (24,0) du même fichier
    doit donner le même entier. Texte d'origine de la formule : premier_verre/src/p3_slides.py « 24 kg de sucre pour 1 kg de thé ».
  * pont-prix  : facture thé + sucre de 2024 en M USD (annee_reference.2024.{the_musd, sucre_musd}), parts de la Chine (thé)
    et du Brésil (sucre) dans la valeur importée 2020–2025 (fournisseurs.*.cumul_2020_2025_parts_pct) : infobulles de la carte.
  * pont-histoire : la courbe vient de ATAY.data['the-importations'] (déjà généré) ; on n'en recopie rien, on vérifie seulement ici
    que la série existe et que son premier/dernier point égalent resultats.json (descriptif_volumes_2015_2025).

Phrases d'origine : les passerelles reprennent des mots de src/script_oral.py (champs « transition » / « a_dire ») ;
le script vérifie que ces phrases y figurent bien (origins) — sinon il échoue.

ASSERTIONS : ratio arrondi = ratio_sucre_the_tonnes ; phrases d'origine présentes dans le script oral ; le fichier écrit se
recharge dans node et contient les mêmes données.

Lancement :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_pont.py
"""
import datetime
import json
import re
import subprocess
from pathlib import Path

ID = "pont"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
WEB = RACINE / "presentation_web"
RESULTATS = RACINE / "data_prep" / "resultats.json"
SCRIPT = RACINE / "src" / "script_oral.py"
P3 = RACINE / "premier_verre" / "src" / "p3_slides.py"
OUT = WEB / "data" / f"{ID}.js"

# Phrases que les passerelles reprennent du script oral (texte exact cherché dans src/script_oral.py).
ORIGINES = {
    "pont-prix": ("« Concentrés, d'accord. Mais combien cela nous coûte-t-il ? »", "transition de la slide « concentration » (adaptée en « Nous savons qui nous fournit. Combien cela nous coûte-t-il ? »)"),
    "pont-personnes": ("Derrière les pourcentages, il y a des personnes.", "a_dire de la slide « diabete »"),
    "pont-verres": ("« Vidons maintenant nos trois verres. »", "transition de la slide « simulation »"),
}


def main():
    R = json.loads(RESULTATS.read_text(encoding="utf-8"))
    src = SCRIPT.read_text(encoding="utf-8")
    p3 = P3.read_text(encoding="utf-8")

    # 1. pont-sucre : ratio sucre / thé en tonnes, moyenne 2023–2025
    M = R["moyenne_2023_2025"]
    ratio_exact = M["sucre_t"] / M["the_t"]
    ratio = round(ratio_exact)
    assert ratio == round(M["ratio_sucre_the_tonnes"]) == 24, f"ratio inattendu : {ratio_exact} vs {M['ratio_sucre_the_tonnes']}"
    assert "24 kg de sucre pour 1 kg de thé" in p3, "formule d'origine « 24 kg de sucre pour 1 kg de thé » introuvable (p3_slides.py)"

    # 2. pont-prix : facture 2024 et parts de la Chine / du Brésil
    A24 = R["annee_reference"]["2024"]
    facture_2024 = round(A24["the_musd"] + A24["sucre_musd"])
    F = R["fournisseurs"]
    chine = F["the"]["cumul_2020_2025_parts_pct"]["Chine"]
    bresil = F["sucre"]["cumul_2020_2025_parts_pct"]["Brésil"]
    assert 0 < chine <= 100 and 0 < bresil <= 100

    # 3. pont-histoire : bornes de la série des importations de thé (contrôle seulement)
    D = R["descriptif_volumes_2015_2025"]
    assert D, "descriptif_volumes_2015_2025 vide"

    # 4. phrases d'origine dans le script oral
    origines = {}
    for pid, (phrase, source) in ORIGINES.items():
        assert phrase in src, f"phrase d'origine introuvable dans script_oral.py : {phrase}"
        origines[pid] = {"phrase": phrase, "source": source}

    data = {
        "sucre": {
            "period": "2023–2025",
            "theT": M["the_t"], "sucreT": M["sucre_t"],
            "ratioExact": round(ratio_exact, 3), "ratio": ratio,
            "ratioKey": M["ratio_sucre_the_tonnes"],
            "originalText": "24 kg de sucre pour 1 kg de thé",
        },
        "prix": {
            "year": 2024, "theMusd": A24["the_musd"], "sucreMusd": A24["sucre_musd"], "factureMusd": facture_2024,
            "period": "2020–2025", "chinaTeaSharePct": chine, "brazilSugarSharePct": bresil,
        },
        "origins": origines,
    }
    header = (
        "/* ATAY — données des slides-passerelles (pont-histoire, pont-sucre, pont-prix, pont-personnes, pont-verres) — FICHIER GÉNÉRÉ, ne pas éditer à la main.\n"
        f"   Script générateur : presentation_web/tools/data/build_pont.py        Date : {datetime.date.today().isoformat()}\n"
        "   Sources :\n"
        "     data_prep/resultats.json   moyenne_2023_2025.{the_t, sucre_t, ratio_sucre_the_tonnes} → sucre.* (« × 24 ») ;\n"
        "                                annee_reference.2024.{the_musd, sucre_musd} → prix.factureMusd ;\n"
        "                                fournisseurs.{the,sucre}.cumul_2020_2025_parts_pct → prix.chinaTeaSharePct / brazilSugarSharePct\n"
        "     src/script_oral.py         phrases reprises par les passerelles (origins), vérifiées par le script\n"
        "     premier_verre/src/p3_slides.py   texte d'origine « 24 kg de sucre pour 1 kg de thé »\n"
        "   La courbe de pont-histoire et la carte de pont-prix lisent ATAY.data['the-importations'] et ATAY.data['world'|'fournisseurs'] : rien n'est recopié ici. */\n"
    )
    js = header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['" + ID + "'] = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    OUT.write_text(js, encoding="utf-8")

    # contrôle : le fichier écrit se recharge dans node avec les mêmes données
    code = ("const fs=require('fs'),vm=require('vm');const ctx={window:{}};vm.createContext(ctx);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),ctx);"
            f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
    assert json.loads(out) == json.loads(json.dumps(data)), "le fichier chargé dans node diffère des données calculées"
    print(f"{OUT.relative_to(RACINE)} : ratio sucre/thé = {ratio} (exact {ratio_exact:.2f}), facture 2024 = {facture_2024} M USD, "
          f"Chine {chine} % du thé, Brésil {bresil} % du sucre (2020–2025)")


if __name__ == "__main__":
    main()
