# -*- coding: utf-8 -*-
"""
deck_config.py — Tables de configuration du convertisseur (aucun code de traitement ici).

  * DECK        : slides Canva reprises dans le deck (id de js/order.js, rang NN, numéro(s) Canva…)
  * FAMILIES    : slides qui partagent la même mise en page (noms de classes préfixés -> CSS mutualisé)
  * ASSETS      : médias du PPTX -> fichiers de assets/ (nom sémantique, usage, texte alternatif)
  * ANIM        : attributs d'animation par défaut selon le rôle (ordre : décor -> titre -> graphique)
  * HARVEST     : modèles de design (Canva 23-28) convertis en recettes HTML
"""

# --------------------------------------------------------------------------------------
# Slides reprises (rang NN = rang de l'id dans js/order.js, 1-indexé)
# --------------------------------------------------------------------------------------
DECK = [
    # nn, id, canva (liste : plusieurs slides Canva fusionnées), short, steps, transition, family
    dict(nn=1,  id="title",              canva=[1],      short="Couverture",          steps=0, transition="fade",  family=None),
    dict(nn=2,  id="plan",               canva=[2],      short="Plan",                steps=0, transition="fade",  family=None),
    dict(nn=5,  id="verre-1",            canva=[3],      short="1er verre",           steps=0, transition="pour",  family="verre"),
    dict(nn=6,  id="histoire-intro",     canva=[4],      short="Histoire du thé",     steps=0, transition="wipe",  family="hist"),
    dict(nn=7,  id="histoire-1",         canva=[5],      short="Les origines",        steps=0, transition="slide", family="hist"),
    dict(nn=8,  id="histoire-2",         canva=[6],      short="L'arrivée",           steps=0, transition="slide", family="hist"),
    dict(nn=9,  id="histoire-3",         canva=[7],      short="Un produit de luxe",  steps=0, transition="slide", family="hist"),
    dict(nn=10, id="histoire-4",         canva=[8],      short="La diffusion",        steps=0, transition="slide", family="hist"),
    dict(nn=11, id="histoire-5",         canva=[9],      short="Une tradition",       steps=0, transition="slide", family="hist"),
    dict(nn=12, id="the-importations",   canva=[10, 11], short="Importations de thé", steps=1, transition="slide", family="courbe"),
    dict(nn=13, id="the-cafe",           canva=[12],     short="Thé ou café ?",       steps=0, transition="slide", family="courbe"),
    dict(nn=14, id="the-kg-hab",         canva=[13],     short="Thé par habitant",    steps=0, transition="slide", family="haut"),
    dict(nn=15, id="sucre-importations", canva=[14],     short="Importations de sucre", steps=0, transition="slide", family="haut"),
    dict(nn=18, id="verre-2",            canva=[15],     short="2e verre",            steps=0, transition="pour",  family="verre"),
    dict(nn=19, id="fournisseurs",       canva=[16],     short="Fournisseurs",        steps=0, transition="slide", family="duo"),
    dict(nn=21, id="prix-2020",          canva=[17],     short="Prix du sucre",       steps=0, transition="slide", family="duo"),
    dict(nn=22, id="facture",            canva=[18],     short="Facture",             steps=0, transition="slide", family="duo"),
    dict(nn=23, id="miroir",             canva=[19],     short="Miroir",              steps=0, transition="slide", family="duo"),
    dict(nn=24, id="budgets",            canva=[20],     short="Budgets",             steps=0, transition="slide", family="duo"),
    dict(nn=25, id="verre-3",            canva=[21],     short="3e verre",            steps=0, transition="pour",  family="verre"),
    dict(nn=29, id="diabete",            canva=[22],     short="Diabète",             steps=0, transition="slide", family="duo"),
]

# Éléments Canva à ignorer (restes de modèle, invisibles ou hors sujet) : (n° Canva, nom de forme)
IGNORED = {
    (14, "TextBox 8"),    # « Lorem ipsum… » (reste de modèle)
    (14, "TextBox 9"),    # « 02 » parasite
}

# --------------------------------------------------------------------------------------
# Médias -> assets
# kind : 'cutout' (détouré avec alpha -> WebP), 'photo' (-> JPEG progressif), 'chart' (PNG copié tel quel)
# --------------------------------------------------------------------------------------
ASSETS = {
    "image1.png":  dict(out="assets/img/plate-pour.webp", kind="cutout",
                        use="Couverture (slide Titre) : plateau, deux verres et théière qui verse le thé",
                        alt="Plateau de thé mauritanien : deux verres et une théière qui verse le thé"),
    "image2.png":  dict(out="assets/img/leaf.webp", kind="cutout",
                        use="Feuille verte avec ombre portée douce (décor récurrent, posée en coin et pivotée)",
                        alt=""),
    "image7.png":  dict(out="assets/img/glass.webp", kind="cutout",
                        use="Verre de thé mauritanien (mousse + thé), détouré : slide Plan et slides des 3 verres",
                        alt=""),
    "image8.png":  dict(out="assets/img/hist-intro.jpg", kind="photo",
                        use="Histoire du thé (intro) : un homme verse le thé sous une tente",
                        alt="Un homme verse le thé dans des verres alignés sur un plateau, sous une tente"),
    "image9.png":  dict(out="assets/img/hist-chine.jpg", kind="photo",
                        use="Histoire 1 (Les origines — La Chine) : gravure ancienne d'une maison de thé",
                        alt="Gravure ancienne : maison de thé et plantations en Chine"),
    "image10.png": dict(out="assets/img/hist-caravane.jpg", kind="photo",
                        use="Histoire 2 (L'arrivée en Mauritanie) : caravane de chameaux (noir et blanc)",
                        alt="Photographie d'archive : caravane de chameaux dans le désert"),
    "image11.png": dict(out="assets/img/hist-luxe.jpg", kind="photo",
                        use="Histoire 3 (Un produit de luxe) : photographie d'archive (noir et blanc)",
                        alt="Photographie d'archive : personnes assises sous une tente"),
    "image12.png": dict(out="assets/img/hist-diffusion.jpg", kind="photo",
                        use="Histoire 4 (La diffusion) : le thé partagé sur un tapis devant une case en paille",
                        alt="Des Mauritaniens partagent le thé, assis sur un tapis devant une case en paille"),
    "image13.png": dict(out="assets/img/hist-tradition.jpg", kind="photo",
                        use="Histoire 5 (La naissance d'une tradition) : une femme sert le thé dans une case",
                        alt="Une femme sert le thé dans une case en paille"),
    # modèles HARVEST (Canva 23-28)
    "image25.jpeg": dict(out="assets/img/harvest-camomile-cup.jpg", kind="photo",
                         use="HARVEST « Benefits of Tea » (R4) : mains tenant une tasse avec une camomille",
                         alt="Deux mains tiennent une tasse de thé ornée avec une fleur de camomille"),
    "image26.jpeg": dict(out="assets/img/harvest-tea-pour.jpg", kind="photo",
                         use="HARVEST « Brewing the Perfect Cup » (R1) : thé versé, infuseurs et fleurs séchées",
                         alt="Thé versé dans une tasse en verre, infuseurs et fleurs séchées"),
    "image27.jpeg": dict(out="assets/img/harvest-cup-biscuits.jpg", kind="photo",
                         use="HARVEST « Brewing the Perfect Cup » (R1) : tasse blanche et biscuits",
                         alt="Tasse blanche de thé sur une soucoupe avec deux biscuits"),
    "image28.jpeg": dict(out="assets/img/harvest-cookies-cup.jpg", kind="photo",
                         use="HARVEST « A Journey in Aroma » (R2) : tasse ancienne et biscuits",
                         alt="Tasse en porcelaine et assiette de biscuits"),
    "image29.jpeg": dict(out="assets/img/harvest-glass-tray.jpg", kind="photo",
                         use="HARVEST « Moments Shared Over Tea » (R3) : verre de thé sur un plateau en bois",
                         alt="Verre de thé avec sachet sur un plateau en bois"),
    "image30.jpeg": dict(out="assets/img/harvest-tea-tray.jpg", kind="photo",
                         use="HARVEST « Moments Shared Over Tea » (R3) : service à thé vu du dessus",
                         alt="Service à thé vu du dessus : tasses et feuilles de thé"),
    "image31.jpeg": dict(out="assets/img/harvest-saucer-light.jpg", kind="photo",
                         use="HARVEST « Moments Shared Over Tea » (R3) : tasse de thé en contre-jour",
                         alt="Tasse de thé sur une soucoupe dans la lumière du matin"),
}

# SVG vectoriels des tourbillons (svgBlip des Freeform 2 et 3 de la slide Plan)
SVG_ASSETS = {
    "image4.svg": dict(out="assets/svg/swirl-plan.svg", use="Tourbillon de traits verts (bas-gauche de la slide Plan)", src_png="image3.png"),
    "image6.svg": dict(out="assets/svg/wave-plan.svg",  use="Vague de traits verts (haut-droite de la slide Plan)", src_png="image5.png"),
}

# Graphiques d'origine (PNG, provisoires : remplacés par des graphiques D3)
CHART_ASSETS = {
    "image14.png": "the-importations",
    "image15.png": "the-importations-cafe",
    "image16.png": "the-cafe",
    "image17.png": "the-kg-hab",
    "image18.png": "sucre-importations",
    "image19.png": "fournisseurs",
    "image20.png": "prix-2020",
    "image21.png": "facture",
    "image22.png": "miroir",
    "image23.png": "budgets",
    "image24.png": "diabete",
}
CHART_DIR = "assets/img/_charts_original"

# --------------------------------------------------------------------------------------
# Animations par défaut (ordre de lecture : décor -> titre -> graphique -> détails)
#   anim   : valeur de data-anim ; delay/dur en ms ; step : retard ajouté par répétition du même rôle
#   loop   : data-loop ambiant
# --------------------------------------------------------------------------------------
ANIM = {
    "cover":   dict(anim="fade",   delay=0,    dur=1000),
    "veil":    dict(anim="wipe-x", delay=150,  dur=1100),
    "swirl":   dict(anim="fade",   delay=0,    dur=1400),
    "wave":    dict(anim="fade",   delay=150,  dur=1400),
    "block":   dict(anim="right",  delay=0,    dur=800),          # sens ajusté selon le bord le plus proche
    "frame":   dict(anim="wipe-x", delay=150,  dur=900),
    "photo":   dict(anim="zoom",   delay=0,    dur=900),
    "overlay": dict(anim="wipe-x", delay=250,  dur=1000),
    "leaf":    dict(anim="drop",   delay=250,  dur=900, step=150, loop="sway"),
    "glass":   dict(anim="rise",   delay=300,  dur=900, step=150, loop="steam"),
    "chart-slot": dict(anim="fade", delay=900,  dur=900),
    "card":    dict(anim="pop",    delay=700,  dur=700),
    "pill":    dict(anim="wipe-x", delay=900,  dur=700),
    "knob":    dict(anim="pop",    delay=1100, dur=500, ease="spring"),
    "tag":     dict(anim="left",   delay=100,  dur=800),
    "rule":    dict(anim="wipe-x", delay=500,  dur=700),
    # textes
    "hero":          dict(anim="zoom", delay=450, dur=1000),
    "subtitle":      dict(anim="rise", delay=800, dur=800),
    "tag-text":      dict(anim="fade", delay=500, dur=700),
    "by-label":      dict(anim="fade", delay=1000, dur=600),
    "by-name":       dict(anim="fade", delay=1200, dur=600),
    "plan-title":    dict(anim="rise", delay=300, dur=800),
    "plan-item":     dict(anim="left", delay=600, dur=800, step=220),
    "verre-label":   dict(anim="rise", delay=450, dur=800),
    "verre-question": dict(anim="rise", delay=650, dur=800),
    "hist-title":    dict(anim="rise", delay=500, dur=800),
    "hist-body":     dict(anim="rise", delay=750, dur=800),
    "slide-title":   dict(anim="rise", delay=500, dur=800),
    # textes des recettes HARVEST (hors deck : donnent le mouvement conseillé aux slides nouvelles)
    "nav-brand":     dict(anim="fade", delay=100, dur=600),
    "nav-link":      dict(anim="fade", delay=250, dur=600, step=120),
    "title":         dict(anim="rise", delay=500, dur=800),
    "num":           dict(anim="pop",  delay=900, dur=600, step=250, ease="spring"),
    "item-title":    dict(anim="rise", delay=800, dur=700, step=150),
    "body":          dict(anim="rise", delay=950, dur=800, step=150),
}

# --------------------------------------------------------------------------------------
# Modèles HARVEST (Canva 23-28 ; 26 = 25) -> recettes HTML autonomes
# --------------------------------------------------------------------------------------
HARVEST = [
    dict(canva=23, file="h23.html", recipe="R4", model="Benefits of Tea",         title="Plein cadre photo + carte"),
    dict(canva=24, file="h24.html", recipe="R1", model="Brewing the Perfect Cup",  title="Graphique + panneau"),
    dict(canva=25, file="h25.html", recipe="R2", model="A Journey in Aroma",       title="Grille encadrée"),
    dict(canva=27, file="h27.html", recipe="R3", model="Moments Shared Over Tea",  title="Collage photos"),
    dict(canva=28, file="h28.html", recipe="R5", model="THANK YOU",                title="Plein olive + cadre"),
]

# Textes factices du modèle -> texte neutre (par numéro Canva puis texte d'origine)
HARVEST_TEXT = {
    "HARVEST": "MARQUE",
    "About Us": "Lien 1",
    "Contact Us": "Lien 2",
    "Benefits of Tea": "Titre de la slide",
    "Brewing the Perfect Cup": "Titre de la slide",
    "A Journey in Aroma": "Titre de la slide",
    "Moments Shared Over Tea": "Titre de la slide",
    "THANK YOU": "MOT-CLÉ",
    "Journey 1": "Titre 1",
    "Journey 2": "Titre 2",
    "Journey 3": "Titre 3",
    "Journey 4": "Titre 4",
}
NEUTRAL_PHRASE = "Texte neutre à remplacer par le message de la slide : une idée, un chiffre, une phrase courte. "
