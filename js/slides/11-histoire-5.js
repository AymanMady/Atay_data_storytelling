/* ATAY — slide « histoire-5 » — Canva 9 — 5. La naissance d'une tradition
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre et du texte.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-5",
  n: 5,                                   // chapitre 5 sur 5 (point courant)
  title: "5. La naissance d'une tradition",
  short: "Une tradition",
  transition: "slide",
  body: "Le thé devient un symbole d'hospitalité, de respect et de partage entre les familles, les amis et les visiteurs.",
  photo: {
    file: "hist-tradition.jpg",
    alt: "Une femme sert le thé dans une case en paille",
    crop: { left:0, top:-6.206, width:100, height:147.221 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: -0.8, y: 0.2 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-5 .hist-title { left:247.55px; top:251.16px; width:1046.88px; margin-top:-4.2px; }
#slide-histoire-5 .hist-body { left:247.55px; top:555.24px; width:839.77px; margin-top:4.82px; }
`
}));
