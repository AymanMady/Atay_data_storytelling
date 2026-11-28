/* ATAY — slide « histoire-4 » — Canva 8 — 4. La diffusion — Début du XXe siècle
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre et du texte.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-4",
  n: 4,                                   // chapitre 4 sur 5 (point courant)
  title: "4. La diffusion — Début du XXe siècle",
  short: "La diffusion",
  transition: "slide",
  body: "Le thé se répand progressivement dans les différentes régions et commence à entrer dans le quotidien des Mauritaniens.",
  photo: {
    file: "hist-diffusion.jpg",
    alt: "Des Mauritaniens partagent le thé, assis sur un tapis devant une case en paille",
    crop: { left:0, top:-23.611, width:100, height:147.222 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: 0.3, y: 0.8 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-4 .hist-title { left:247.55px; top:251.16px; width:1046.88px; margin-top:-4.2px; }
#slide-histoire-4 .hist-body { left:247.55px; top:555.24px; width:839.77px; margin-top:4.82px; }
`
}));
