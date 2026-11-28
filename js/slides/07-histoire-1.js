/* ATAY — slide « histoire-1 » — Canva 5 — 1. Les origines — La Chine
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre et du texte.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-1",
  n: 1,                                   // chapitre 1 sur 5 (point courant)
  title: "1. Les origines — La Chine",
  short: "Les origines",
  transition: "slide",
  body: "Le thé est originaire d'Asie, notamment de Chine, où il était consommé bien avant son arrivée en Afrique.",
  photo: {
    file: "hist-chine.jpg",
    alt: "Gravure ancienne : maison de thé et plantations en Chine",
    crop: { left:0, top:-21.969, width:100, height:143.938 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: -0.7, y: 0.4 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-1 .hist-title { left:247.55px; top:251.16px; width:841.31px; margin-top:-4.2px; }
#slide-histoire-1 .hist-body { left:247.55px; top:555.24px; width:795.28px; margin-top:4.82px; }
`
}));
