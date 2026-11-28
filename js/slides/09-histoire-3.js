/* ATAY — slide « histoire-3 » — Canva 7 — 3. Un produit de luxe
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre et du texte.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-3",
  n: 3,                                   // chapitre 3 sur 5 (point courant)
  title: "3. Un produit de luxe",
  short: "Un produit de luxe",
  transition: "slide",
  body: "Au début, le thé est rare et coûteux : seules les familles riches et les grandes personnalités peuvent se le permettre.",
  photo: {
    file: "hist-luxe.jpg",
    alt: "Photographie d'archive : personnes assises sous une tente",
    crop: { left:0, top:-60.382, width:100, height:220.764 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: -0.6, y: -0.6 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-3 .hist-title { left:247.55px; top:251.16px; width:841.31px; margin-top:-4.2px; }
#slide-histoire-3 .hist-body { left:247.55px; top:555.24px; width:795.28px; margin-top:4.82px; }
`
}));
