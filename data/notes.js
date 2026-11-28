/* ATAY — Notes de l'orateur (script oral).  FICHIER GÉNÉRÉ : ne pas modifier à la main.

   Provenance : les textes sont importés de src/script_oral.py (dictionnaires _BASE et _AJOUTS) ; ses chiffres sont
   calculés depuis data_prep/resultats.json et resultats_complements.json. Les notes « histoire » reprennent le texte
   exact des slides Canva 4 à 9 (ppt/slides/slideN.xml). Les ids et leur ordre viennent de js/order.js.
   Pour changer un texte : modifier src/script_oral.py, puis régénérer.

   Régénération (depuis presentation_web/) :   python3 tools/data/build_notes.py
   Vérifier que ce fichier est à jour :         python3 tools/data/build_notes.py --check

   Forme : ATAY.notes['<id>'] = { duree (secondes), a_dire, graphique, interpretation, transition, origine }
   origine : 'script_oral' | 'script_oral (coupé)' | 'slide' | 'neutre'. Les champs sans texte d'origine restent vides ('').
   a_dire des slides « histoire » : titre puis paragraphe séparés par un saut de ligne (\n).

   Durées : version complète 17:20 (34 slides) ; version courte 11:05 ; slides issues du script 13:40.
   Les slides sans durée propre dans le script (plan, verres, histoire, sources) reçoivent 20 s ; un texte
   coupé en plusieurs slides (slide 5, slide 18) partage sa durée proportionnellement à la longueur du texte dit.

   Correction pilotée par les données (le script oral contient encore l'ancienne valeur) :
     • methode.interpretation : « 19 décisions de nettoyage » -> « 21 décisions de nettoyage » (data_prep/journal_nettoyage.csv (une ligne = une décision tracée) donne 21 ; le script oral écrit « 19 » en dur)

   Empreintes des sources (sha256, 12 premiers caractères) :
     src/script_oral.py                                         8d8907de09b8
     data_prep/resultats.json                                   9761a6f40eac
     data_prep/resultats_complements.json                       e74e09f70b7b
     data_prep/journal_nettoyage.csv                            6b6fda609009
     presentation_web/js/order.js                               724d0589e962
     …/pptx_unzipped/ppt/slides/slide4.xml                      7467660e5cf1
     …/pptx_unzipped/ppt/slides/slide5.xml                      69478e2916f3
     …/pptx_unzipped/ppt/slides/slide6.xml                      f479b7939e97
     …/pptx_unzipped/ppt/slides/slide7.xml                      4b6ffc9f4776
     …/pptx_unzipped/ppt/slides/slide8.xml                      863c6131e7a7
     …/pptx_unzipped/ppt/slides/slide9.xml                      7400c15f235b
*/
(window.ATAY = window.ATAY || {}).notes = {
  "title": {
    "duree": 20,
    "a_dire": "Bonjour. Chez nous, on ne refuse pas un verre d'atay. Trois verres, toujours dans le même ordre. Aujourd'hui, je vous propose de servir ces trois verres autrement : avec des données. Mon sujet : ATAY, un pays qui carbure au thé et au sucre.",
    "graphique": "Aucun : laisser l'image parler quelques secondes.",
    "interpretation": "Créer l'accroche émotionnelle (la « madeleine » du cours) avant les chiffres.",
    "transition": "« Commençons par une question simple : d'où vient ce que nous buvons ? »",
    "origine": "script_oral"
  },
  "plan": {
    "duree": 20,
    "a_dire": "J'y réponds en trois verres : combien, qui et à quel prix, et quel impact.",
    "graphique": "",
    "interpretation": "",
    "transition": "« Avant de remplir le premier verre, quelques mots sur les données. »",
    "origine": "script_oral (coupé)"
  },
  "problematique": {
    "duree": 45,
    "a_dire": "La Mauritanie ne produit ni thé ni sucre. Tout ce qui est dans nos verres traverse une frontière. En moyenne, sur 2023–2025, ce sont 18\u202f430 tonnes de thé et 447\u202f559 tonnes de sucre par an. Ma problématique : que révèlent les données du commerce extérieur sur l'ampleur, le coût et les risques de cette dépendance ? J'y réponds en trois verres : combien, qui et à quel prix, et quel impact.",
    "graphique": "Montrer les trois verres de gauche à droite : ils structurent toute la présentation et reviennent en haut à droite de chaque slide.",
    "interpretation": "Annoncer le fil rouge sans tout dévoiler : stable en volume, plus cher, concentré, mal mesuré.",
    "transition": "« Avant de remplir le premier verre, quelques mots sur les données. »",
    "origine": "script_oral"
  },
  "methode": {
    "duree": 40,
    "a_dire": "J'ai croisé sept sources publiques : les déclarations douanières de la Mauritanie et de ses partenaires dans UN Comtrade, les bilans alimentaires de la FAO, les prix mondiaux et les indicateurs de la Banque mondiale, les prix au marché du PAM, les données de santé de l'OMS, les données de population de l'ONU et les lois de finances votées. Quatre précautions : importer n'est pas consommer ; un prix à l'import n'est pas un prix au marché ; la valeur du sucre a une rupture de série en 2020 ; 2025 est provisoire.",
    "graphique": "Parcourir les cartes de sources de haut en bas, puis les quatre étapes (collecte, nettoyage, exploration, récit).",
    "interpretation": "Pilier « données » du cours : une belle histoire sur de mauvaises données reste une belle erreur. 21 décisions de nettoyage sont tracées dans le journal.",
    "transition": "« Premier verre : combien consommons-nous vraiment ? »",
    "origine": "script_oral"
  },
  "verre-1": {
    "duree": 20,
    "a_dire": "Premier verre : combien consommons-nous vraiment ?",
    "graphique": "",
    "interpretation": "",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "histoire-intro": {
    "duree": 20,
    "a_dire": "L'histoire du thé mauritanien",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "histoire-1": {
    "duree": 20,
    "a_dire": "1. Les origines — La Chine\nLe thé est originaire d'Asie, notamment de Chine, où il était consommé bien avant son arrivée en Afrique.",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "histoire-2": {
    "duree": 20,
    "a_dire": "2. L'arrivée en Mauritanie — XIXe siècle\nAu XIXe siècle, le thé arrive en Mauritanie depuis le Maroc grâce aux caravanes commerciales du Sahara.",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "histoire-3": {
    "duree": 20,
    "a_dire": "3. Un produit de luxe\nAu début, le thé est rare et coûteux : seules les familles riches et les grandes personnalités peuvent se le permettre.",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "histoire-4": {
    "duree": 20,
    "a_dire": "4. La diffusion — Début du XXe siècle\nLe thé se répand progressivement dans les différentes régions et commence à entrer dans le quotidien des Mauritaniens.",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "histoire-5": {
    "duree": 20,
    "a_dire": "5. La naissance d'une tradition\nLe thé devient un symbole d'hospitalité, de respect et de partage entre les familles, les amis et les visiteurs.",
    "graphique": "Photo d'archive",
    "interpretation": "",
    "transition": "",
    "origine": "slide"
  },
  "the-importations": {
    "duree": 25,
    "a_dire": "À gauche le thé, à droite le sucre, en tonnes. Le thé progresse régulièrement jusqu'à un record en 2025, avec un recul marqué en 2020 (−15\u00a0%), une année perturbée par la pandémie — sans que les données en donnent la cause.",
    "graphique": "Les barres orange signalent la plus forte hausse et la plus forte baisse ; 2025 est hachurée car provisoire.",
    "interpretation": "",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "the-cafe": {
    "duree": 35,
    "a_dire": "Dans le monde, on boit surtout du café : la médiane est de 2,75 kg de café par habitant contre 0,41 kg de thé. Chez nous, c'est l'inverse : 3,3 kg de thé pour 0,4 kg de café. En tonnes importées, on fait venir 13 tonnes de thé pour une tonne de café sur 2023–2025. Le café progresse plus vite (+96\u00a0% contre +23\u00a0% pour le thé), surtout le café soluble depuis 2024, mais il part de très bas.",
    "graphique": "À gauche, une paire de barres par année : vert foncé = thé, gris = café en grains, beige = café soluble ; le chiffre orange est le rapport thé/café. À droite, la même comparaison par habitant (FAO 2023) : la Mauritanie est le miroir de la médiane mondiale.",
    "interpretation": "Le rapport baisse (de 21 à 13 tonnes de thé pour une de café entre 2015–17 et 2023–25) : un signal à surveiller chez les jeunes urbains, mais les données ne disent pas qui boit le café. Les tonnes de soluble ne sont pas converties en équivalent grain (1 kg de soluble ≈ 2,6 kg de grains) : le poids du café est donc plutôt sous-estimé. 2025 est provisoire.",
    "transition": "« Revenons au sucre : 86 kg importés par habitant, est-ce vraiment ce que nous mangeons ? »",
    "origine": "script_oral"
  },
  "the-kg-hab": {
    "duree": 40,
    "a_dire": "Selon la FAO, chaque Mauritanien dispose de 3,3 kg de thé par an. C'est 8 fois la médiane mondiale, 2,0 fois le Maroc, 2,7 fois le Royaume-Uni. Nous sommes 17e sur 175 pays, et presque tous ceux qui sont devant nous produisent du thé ou du maté. Pour le sucre, 37,5 kg, 21e rang mondial.",
    "graphique": "Une barre par pays, triée ; la Mauritanie en orange en haut ; la ligne pointillée est la médiane mondiale (0,41 kg).",
    "interpretation": "Ce sont des disponibilités estimées par la FAO, pas des quantités bues mesurées. L'ordre de grandeur, lui, est sans ambiguïté.",
    "transition": "« Ce niveau exceptionnel, comment évolue-t-il dans le temps ? »",
    "origine": "script_oral"
  },
  "sucre-importations": {
    "duree": 15,
    "a_dire": "Le sucre arrive en dents de scie : de −30\u00a0% à +73\u00a0% d'une année à l'autre. Au total, on importe 24 kilos de sucre pour un kilo de thé.",
    "graphique": "Les barres orange signalent la plus forte hausse et la plus forte baisse ; 2025 est hachurée car provisoire.",
    "interpretation": "Les à-coups du sucre reflètent les cargaisons et les stocks, pas la consommation. On raisonne donc sur des moyennes de trois ans.",
    "transition": "« Si les volumes montent, est-ce que chacun de nous consomme plus ? »",
    "origine": "script_oral (coupé)"
  },
  "par-habitant": {
    "duree": 40,
    "a_dire": "Non. Par habitant, le thé passe de 3,65 à 3,56 kg importés, le sucre de 93 à 86 kg. Pendant ce temps la population a augmenté de 26\u00a0%. C'est donc la démographie qui fait grimper les volumes.",
    "graphique": "Les lignes oscillent mais les deux traits orange (moyennes de début et de fin de période) sont presque au même niveau.",
    "interpretation": "Le besoin est structurel : à comportement constant, il croîtra d'environ 3\u00a0% par an avec la population.",
    "transition": "« Le thé, c'est notre boisson. Mais le reste du monde, lui, boit quoi ? »",
    "origine": "script_oral"
  },
  "bilan-sucre": {
    "duree": 45,
    "a_dire": "C'est la découverte la plus surprenante du premier verre. Selon le bilan de la FAO, sur 416 milliers de tonnes de sucre disponibles en 2023, seulement 188 sont comptées comme alimentation : 37,5 kg par personne, environ 103 grammes par jour. Les 55\u00a0% restants sont classés en « autres usages ». Ce poste était de 25 milliers de tonnes en 2013.",
    "graphique": "Barres empilées : vert olive = alimentation, qui progresse régulièrement ; orange = autres usages, qui explose depuis 2019.",
    "interpretation": "Ce poste sert d'équilibrage dans la méthode FAO. Hypothèses : réexportations informelles vers les pays voisins, usages industriels, stocks. Les données ne permettent pas de trancher : je le présente comme une question ouverte.",
    "transition": "« Fin du premier verre : nous consommons beaucoup, de façon stable. Servons le deuxième : qui nous fournit, et à quel prix ? »",
    "origine": "script_oral"
  },
  "verre-2": {
    "duree": 20,
    "a_dire": "Fin du premier verre : nous consommons beaucoup, de façon stable. Servons le deuxième : qui nous fournit, et à quel prix ?",
    "graphique": "",
    "interpretation": "",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "fournisseurs": {
    "duree": 35,
    "a_dire": "Deux routes dominent. Le thé vient de Chine : 98\u00a0% de la valeur depuis 2015, premier fournisseur chaque année. Le sucre vient surtout du Brésil : 69\u00a0% sur 2020–2025, puis le Guatemala et l'Algérie.",
    "graphique": "L'épaisseur du trait est proportionnelle à la valeur importée cumulée 2020–2025 ; vert foncé pour le thé, vert olive pour le sucre.",
    "interpretation": "Nos deux produits du quotidien parcourent des milliers de kilomètres : toute perturbation logistique ou commerciale nous touche.",
    "transition": "« La Chine pour le thé, c'est constant. Pour le sucre, l'histoire est plus mouvementée. »",
    "origine": "script_oral"
  },
  "concentration": {
    "duree": 40,
    "a_dire": "Chaque barre est une année. Le Brésil fournissait 85\u00a0% de nos tonnes en 2016, seulement 20\u00a0% en 2019, et de nouveau 92\u00a0% en 2024. L'indice de concentration HHI est passé de 0,21 à 0,85. L'Algérie, qui pesait 13\u00a0% des tonnes sur la période, a presque disparu.",
    "graphique": "Lire la hauteur du segment vert : il descend jusqu'en 2019 (orange) puis remonte jusqu'en 2024 (orange).",
    "interpretation": "Le HHI est la somme des carrés des parts de marché : 1 signifie un fournisseur unique ; au-delà de 0,25 le marché est très concentré. Cet indicateur n'a pas été vu en cours : je l'ajoute comme outil complémentaire.",
    "transition": "« Concentrés, d'accord. Mais combien cela nous coûte-t-il ? »",
    "origine": "script_oral"
  },
  "prix-2020": {
    "duree": 40,
    "a_dire": "Si on lit naïvement la série, la facture du sucre a été multipliée par 5,6 entre 2019 et 2024. Mais regardez le prix unitaire déclaré : 124 dollars la tonne en 2019, alors que le cours mondial était de 280. Avant 2020, le sucre était déclaré environ 2,6 fois moins cher que le marché mondial. Depuis 2020, il est déclaré à environ une fois et demie le cours du sucre brut, ce qui est normal pour du sucre raffiné, fret compris. Le même saut apparaît en 2020 sur l'huile de soja : de 46 à 148 millions de dollars.",
    "graphique": "Zone orange = période sous-évaluée ; ligne verte = prix déclaré ; ligne pointillée grise = cours mondial.",
    "interpretation": "C'est l'esprit du TP « graphique qui trompe » : une partie de la « flambée » est un changement de mesure. La cause exacte (valorisation douanière) n'est pas documentée dans nos sources : c'est une hypothèse.",
    "transition": "« Le sucre était mal valorisé avant 2020. Et le thé ? »",
    "origine": "script_oral"
  },
  "facture": {
    "duree": 45,
    "a_dire": "En 2024, le thé et le sucre ont coûté 352 millions de dollars, presque le double de 2020, soit environ 13,9 milliards de MRU. Le sucre en représente l'essentiel : 11 fois la facture du thé sur 2020–2025. Pourquoi cette hausse ? Les tonnes n'ont augmenté que de 23\u00a0%, le prix unitaire de 64\u00a0% : 78\u00a0% de la hausse vient des prix.",
    "graphique": "Barres empilées (thé en bas, sucre en haut). Avant la ligne orange de 2020, le sucre est hachuré : ces valeurs ne sont pas comparables.",
    "interpretation": "Décomposition volume/prix (méthode complémentaire au cours) : effet volume = variation des tonnes au prix de 2020 ; effet prix = variation du prix sur les tonnes de 2024.",
    "transition": "« Et pourquoi ces barres hachurées avant 2020 ? C'est la deuxième surprise. »",
    "origine": "script_oral"
  },
  "miroir": {
    "duree": 40,
    "a_dire": "Pour vérifier, j'ai comparé deux déclarations du même commerce : ce que la Mauritanie dit acheter et ce que ses partenaires, la Chine surtout, disent lui vendre. Les tonnes concordent, mais pas les valeurs : en moyenne 3,2 fois plus côté chinois. Sur 2015–2025, l'écart cumulé atteint 499 millions de dollars. La vraie facture du thé 2024 se situe donc quelque part entre 21 et 67 millions de dollars.",
    "graphique": "Chaque année : point vert = valeur déclarée par la Mauritanie, point orange = valeur déclarée par les exportateurs ; la barre grise est l'écart.",
    "interpretation": "Une valeur CAF à l'arrivée devrait être plus élevée que la valeur FOB au départ : c'est l'inverse. Sous-évaluation à l'import ou surfacturation à l'export ? Les données ne permettent pas de conclure.",
    "transition": "« Fin du deuxième verre : deux fournisseurs, une facture qui double, des chiffres fragiles. Troisième verre : quel est le véritable impact ? »",
    "origine": "script_oral"
  },
  "budgets": {
    "duree": 40,
    "a_dire": "En 2024, la facture du thé et du sucre atteint 13,9 milliards d'ouguiyas. C'est 2,5 fois le budget voté du ministère de la Santé (5,7 milliards), 1,6 fois celui de l'Éducation nationale et 3,4 fois celui de l'Agriculture. Sur 2021–2025, nous avons importé pour 55 milliards de thé et de sucre, contre 26,5 milliards votés pour la Santé.",
    "graphique": "Pour chaque année, quatre barres : la facture (vert, thé en bas en vert foncé), puis les budgets de l'Éducation (beige), de la Santé (orange) et de l'Agriculture (gris).",
    "interpretation": "Attention à la comparaison : la facture est payée par les importateurs et les ménages, pas par le budget de l'État. C'est une échelle pour se représenter la somme. Budgets = lois de finances initiales (votées), fonctionnement et investissement sur ressources nationales ; en 2021, l'agriculture était regroupée avec l'élevage (Développement rural). La facture du thé est sans doute sous-évaluée (données miroirs).",
    "transition": "« Et pour les ménages, au marché ? »",
    "origine": "script_oral"
  },
  "verre-3": {
    "duree": 20,
    "a_dire": "Fin du deuxième verre : deux fournisseurs, une facture qui double, des chiffres fragiles. Troisième verre : quel est le véritable impact ?",
    "graphique": "",
    "interpretation": "",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "poids": {
    "duree": 40,
    "a_dire": "Premier impact : la balance commerciale. Depuis 2023, le sucre coûte plus cher au pays que le blé : 292 contre 236 millions de dollars par an en moyenne. En 2024, thé et sucre font 7,3\u00a0% de toutes nos importations de marchandises, 3,2\u00a0% du PIB, soit 68 dollars par habitant.",
    "graphique": "Barres horizontales triées ; le sucre en orange en haut, le thé en vert foncé.",
    "interpretation": "La comparaison porte sur huit grands produits alimentaires, après 2020 (valeurs comparables) : c'est un ordre de grandeur robuste, pas un classement exhaustif.",
    "transition": "« Pour mesurer ce que représente cette facture, comparons-la au budget de l'État. »",
    "origine": "script_oral"
  },
  "menages": {
    "duree": 40,
    "a_dire": "Dans les six marchés suivis par le PAM sans interruption, le kilo de sucre est passé de 25 MRU en 2019 à 40 MRU en 2024 : +60\u00a0%, contre +25\u00a0% pour l'inflation. Le prix au détail suit le cours mondial avec environ 5 mois de retard (r = 0,88). Mais en 2025, le cours mondial a baissé de 17\u00a0% et le prix au marché n'a pas bougé.",
    "graphique": "Trois courbes en base 100 en 2019 : orange = prix au marché, pointillé gris = cours mondial en MRU, vert sauge = inflation.",
    "interpretation": "Le coût déclaré à l'import représente 64\u00a0% du prix de détail en 2024 et 53\u00a0% en 2025 : la marge d'intermédiation s'élargit. Corrélation sur des séries en niveau : elle mesure un co-mouvement, pas une causalité.",
    "transition": "« Le sucre pèse sur le porte-monnaie. Pèse-t-il aussi sur la santé ? »",
    "origine": "script_oral"
  },
  "sante": {
    "duree": 45,
    "a_dire": "Selon la FAO, le sucre fournit 13\u00a0% des calories disponibles, au-dessus du seuil de 10\u00a0% recommandé par l'OMS. L'obésité des adultes est passée de 6,9\u00a0% à 24,1\u00a0% depuis 1990, au-dessus de la moyenne mondiale. Le diabète a doublé, de 5,7 à 11,6\u00a0%. Il reste sous la moyenne mondiale, mais seuls 16\u00a0% des diabétiques sont traités.",
    "graphique": "Deux panneaux : obésité à gauche, diabète à droite ; orange = Mauritanie avec sa zone d'incertitude, pointillé gris = monde.",
    "interpretation": "Je ne dis pas que l'atay cause le diabète : ces données montrent ce qui change, pas pourquoi (CM 1). Les intervalles de l'OMS sont larges.",
    "transition": "« Un pourcentage, c'est abstrait. Combien de personnes cela représente-t-il ? »",
    "origine": "script_oral"
  },
  "diabete": {
    "duree": 35,
    "a_dire": "Derrière les pourcentages, il y a des personnes. En 1990, environ 42 000 adultes vivaient avec le diabète en Mauritanie. En 2022, ils sont environ 248 000 : 6 fois plus. Deux moteurs : la population adulte a été multipliée par 2,6 et la part des malades par 2,3. Et sur environ 182 000 diabétiques de plus de 30 ans, seuls 14\u00a0% sont traités.",
    "graphique": "Une barre par année, en milliers d'adultes ; 2022 en orange. La zone orange claire est l'intervalle d'incertitude de l'OMS, large : de 102 000 à 471 000 en 2022.",
    "interpretation": "Calcul de l'auteur : prévalence BRUTE de l'OMS (10,1\u00a0% en 2022) × population de 18 ans et plus (ONU). Elle diffère de la prévalence standardisée de la slide précédente (11,6\u00a0%), qui sert à comparer des pays d'âges différents. Le sucre n'est pas la seule cause (âge, obésité, sédentarité) : on décrit, on n'attribue pas.",
    "transition": "« Que se passera-t-il demain si rien ne change ? »",
    "origine": "script_oral"
  },
  "simulation": {
    "duree": 40,
    "a_dire": "J'ai fait une simulation, pas une prévision : en 2030 nous serons 6,1 millions d'habitants. À consommation par habitant inchangée, la facture dépendra surtout du cours du sucre : 239 millions de dollars si le cours revient au niveau de 2018, 424 millions s'il retrouve celui de 2023. Chaque hausse de 10\u00a0% du cours coûte environ 28 millions de dollars par an.",
    "graphique": "Barre pleine = 2024 observé ; barres hachurées = trois scénarios simulés.",
    "interpretation": "Hypothèses : population ONU, importations par habitant de 2023–2025, ratio prix import/prix mondial de 2020–2025, dollars courants. Trois risques : prix, concentration des fournisseurs, fiabilité de la mesure.",
    "transition": "« Vidons maintenant nos trois verres. »",
    "origine": "script_oral"
  },
  "synthese": {
    "duree": 40,
    "a_dire": "Premier verre : une consommation massive et stable par habitant, que la démographie fait grossir. Deuxième verre : deux fournisseurs, une facture qui a presque doublé en quatre ans, surtout à cause des prix, et des chiffres douaniers fragiles. Troisième verre : la facture pèse plus que le blé et deux fois et demie le budget de la Santé, le sucre coûte plus cher au marché, et le nombre de diabétiques a été multiplié par six depuis 1990.",
    "graphique": "Lire les trois colonnes de gauche à droite, puis les bandeaux verts.",
    "interpretation": "Chaque chiffre renvoie à une slide précédente : aucune information nouvelle ici.",
    "transition": "« D'où mon message final. »",
    "origine": "script_oral"
  },
  "conclusion": {
    "duree": 32,
    "a_dire": "Boire l'atay, c'est importer le cours mondial du sucre. Notre consommation est stable, mais sa facture dépend de marchés et de fournisseurs que nous ne contrôlons pas, et nous la mesurons mal. Trois pistes, qui sont des propositions et non des résultats : fiabiliser la valorisation douanière avec les données miroirs, suivre le risque prix du sucre, et sensibiliser à la quantité de sucre dans le verre, sans toucher au rituel.",
    "graphique": "",
    "interpretation": "",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "sources": {
    "duree": 20,
    "a_dire": "",
    "graphique": "Aucun ; montrer les sources et les limites si une question porte sur la fiabilité.",
    "interpretation": "Limites : importations ≠ ingestion, valeurs douanières incertaines, pas d'enquête ménages ouverte, 2025 provisoire, corrélations sans causalité.",
    "transition": "",
    "origine": "script_oral (coupé)"
  },
  "merci": {
    "duree": 3,
    "a_dire": "Merci, je suis prêt pour vos questions.",
    "graphique": "",
    "interpretation": "",
    "transition": "Fin — questions.",
    "origine": "script_oral (coupé)"
  }
};
