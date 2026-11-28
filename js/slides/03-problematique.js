/* ATAY — slide « problematique » — NOUVELLE slide (canva: null), style HARVEST R3 « Moments Shared Over Tea » (collage de photos).
 * Titre : « Trois verres par jour, des centaines de milliers de tonnes par an ».
 * Contenu : slide d'origine (src/05_presentation.py, § 2) via data/problematique.js (aucun texte ni chiffre retapé ici) :
 *   paragraphe d'introduction (2 compteurs : thé et sucre, moyenne 2023–2025), encadré « Problématique », les trois verres
 *   (1er / 2e / 3e : question + mots-clés), « Fil rouge ».
 *
 * Mise en page : collage de photos à gauche (bloc olive décalé + 3 photos arrondies), titre aligné à droite, puis le texte.
 *   La grande photo du bas (3e photo du collage) n'existe qu'à l'étape 0 : elle s'efface quand l'encadré arrive à sa place.
 *
 * ÉTAPES (steps: 3)
 *   0  collage (photos révélées par masque, blocs olive qui glissent) + titre mot à mot + paragraphe (les deux nombres comptent)
 *   1  l'encadré « Problématique » balaie la place de la grande photo, qui s'efface
 *   2  les trois verres se remplissent en cascade (niveaux de la slide d'origine : 35 / 55 / 75 %) ; leur texte monte
 *   3  le bandeau olive « Fil rouge » glisse depuis la droite ; ses quatre expressions-clés se soulignent
 *   Chaque étape = des classes s1 / s2 / s3 posées sur la racine : tout est piloté par le CSS (idempotent, réversible, annulable).
 *
 * INTERACTIONS
 *   • clic / Entrée / Espace sur un verre → navigation vers le verre correspondant (data-go) ; survol : le verre s'incline, les autres s'estompent ;
 *   • survol / focus des deux nombres du paragraphe → info-bulle (kg par habitant, M USD, rapport sucre / thé : data_prep/resultats.json) ;
 *     clic sur un nombre : le compteur repart ;
 *   • photos : survol = zoom + déplacement inverse du pointeur (kit HARVEST) ; navigation « 1er · 2e · 3e verre » (kit).
 *
 * Aucune ressource réseau ; aucune variable globale hors window.ATAY. */
(function () {
  'use strict';
  const A = window.ATAY;
  const H = A.shared && A.shared.harvest;
  const D = A.data && A.data.problematique;
  const TITLE = D ? D.title : 'Trois verres par jour, des centaines de milliers de tonnes par an';

  /* Chorégraphie d'entrée (ms nominales) : le kit pose décor → nav → titre (≈ 520 → 1 500 ms) ; le paragraphe suit le titre. */
  const T = { intro: 1350, introDur: 800, leaf: 1100 };

  /* Géométrie du verre (viewBox 72 × 100) : trapèze du verre d'origine ; le liquide (mousse 15 u + thé) monte de 0 à son niveau. */
  const GLASS = { path: 'M3 3H69L56 97H16Z', top: 3, bottom: 97, foam: 15 };
  const liquidShift = level => (GLASS.bottom - GLASS.top - GLASS.foam) - level * (GLASS.bottom - GLASS.top);   // décalage du groupe « liquide » (u)

  /* ── Petits outils ───────────────────────────────────────────────────────────────────────────────────────── */
  const esc = s => A.kit.esc(s);
  const decimalsOf = v => { const p = String(v).split('.'); return p[1] ? p[1].length : 0; };

  /** Paragraphe d'introduction : le gabarit des données, avec deux compteurs animés à la place des marqueurs. */
  function introHtml() {
    const kit = A.kit, I = D.intro;
    // le gabarit écrit déjà « t de thé » : le compteur ne porte que le nombre
    const num = (value, tip) =>
      `<span class="pb-num" data-count="${value}" data-decimals="0" data-tip="${tip}" tabindex="0">${kit.fr(value)}</span>`;
    return esc(I.template)
      .replace('{the_t}', num(I.the_t, 'the'))
      .replace('{sucre_t}', num(I.sucre_t, 'sucre'))
      .replace(/ ([:;?!»])/g, kit.NBSP + '$1');
  }

  /** « Fil rouge : … » : le corps du texte, avec ses quatre expressions-clés enveloppées dans <mark> (soulignées à l'étape 3). */
  function filHtml() {
    const F = D.filRouge, NB = A.kit.NBSP;
    let body = esc(F.text);
    F.highlights.forEach((h, j) => { body = body.replace(esc(h), `<mark class="pb-key" style="--j:${j}">${esc(h)}</mark>`); });
    return `<span class="pb-fil-txt"><span class="pb-fil-lab">${esc(F.label)}${NB}:</span> ${body}</span>`;
  }

  /** Un verre dessiné (trapèze vert profond, mousse + thé orange) ; --fy = décalage final du liquide. */
  function glassSvg(k, level) {
    const fy = liquidShift(level).toFixed(2);
    const id = 'pb-clip-' + k;
    return `<svg class="pb-glass" viewBox="0 0 72 100" aria-hidden="true" focusable="false" data-loop="sway" data-loop-amp="1.4">` +
      `<defs><clipPath id="${id}"><path d="${GLASS.path}"/></clipPath></defs>` +
      `<g clip-path="url(#${id})"><g class="pb-liquid" style="--fy:${fy}px">` +
      `<rect x="0" y="${GLASS.top}" width="72" height="${GLASS.foam}" fill="#EFE4CF"/>` +
      `<rect x="0" y="${GLASS.top + GLASS.foam}" width="72" height="100" fill="#B9782D"/></g></g>` +
      `<path d="${GLASS.path}" fill="none" stroke="#086536" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }

  function verresHtml() {
    const items = D.verres.map((v, k) =>
      `<button type="button" class="pb-verre" data-go="${esc(v.to)}" style="--k:${k}" ` +
      `aria-label="${esc(v.label)} : ${esc(v.question)} Aller à ${k === 0 ? 'le premier' : k === 1 ? 'le deuxième' : 'le troisième'} verre">` +
      glassSvg(k, v.level) +
      `<span class="pb-vtxt"><span class="pb-vlab">${esc(v.label)}</span><span class="pb-vq">${esc(v.question).replace(/ \?/, A.kit.NBSP + '?')}</span>` +
      `<span class="pb-vkw">${esc(v.keywords)}</span></span></button>`).join('');
    return `<div class="pb-verres" data-from="2" data-anim="fade" data-dur="400" role="group" aria-label="Les trois verres : une question chacun">${items}</div>`;
  }

  function cardHtml() {
    const P = D.problematique;
    return `<div class="pb-card" data-from="1" data-anim="wipe-x" data-dur="900" role="group" aria-label="${esc(P.label)}">` +
      `<p class="pb-card-label">${esc(P.label)}</p><p class="pb-card-q">${esc(P.question).replace(/ \?/, A.kit.NBSP + '?')}</p></div>`;
  }

  function leafHtml() {
    return `<div class="h-leaf h-leaf--bl" aria-hidden="true" data-anim="fade" data-dur="1" data-delay="${T.leaf}" data-fx="leaf" data-fx-from="bl" data-loop="sway" data-loop-amp="2.6" data-parallax="0.045">` +
      `<img src="${A.kit.asset('img/leaf.webp')}" alt="" draggable="false"></div>`;
  }

  /* ── CSS de la slide (préfixé #slide-problematique ; la spécificité d'un #id l'emporte sur le kit) ─────────── */
  const CSS = `
/* Colonne de droite : x 817 → 1812 (995 px). Collage de gauche : géométrie R3, la photo du bas est allongée jusqu'à y 984. */
#slide-problematique .h-r3 .h-title { left: 817px; top: 104px; width: 995px; text-wrap: balance; }
#slide-problematique .h-r3 .h-photo--bl { height: 496px; }
#slide-problematique .h-r3 .h-photo--br { left: 817px; top: 424px; width: 995px; height: 560px; }
#slide-problematique .h-r3 .h-block--br { top: 790px; left: 1566px; }

/* Étape 1 : la grande photo (et son bloc olive) s'efface, l'encadré prend sa place */
#slide-problematique .h-photo--br, #slide-problematique .h-block--br {
  transition: opacity calc(600ms * var(--tm)) var(--ease-out), scale calc(700ms * var(--tm)) var(--ease-out), filter .4s ease, box-shadow .35s ease; }
#slide-problematique.s1 .h-photo--br, #slide-problematique.s1 .h-block--br { opacity: 0; scale: .95; pointer-events: none; }

/* Paragraphe d'introduction (aligné à droite comme le titre) */
#slide-problematique .pb-intro { position: absolute; left: 817px; top: 282px; width: 995px; margin: 0; z-index: 6; text-align: right;
  font: 400 27px/1.45 var(--font-text); color: #000; text-wrap: pretty; }
#slide-problematique .pb-num { font-weight: 700; color: var(--deep); font-variant-numeric: tabular-nums; white-space: nowrap; cursor: help;
  border-bottom: 3px solid rgba(100, 139, 51, .5); transition: border-color .25s ease, color .25s ease; }
#slide-problematique .pb-num:hover, #slide-problematique .pb-num:focus-visible { border-bottom-color: var(--olive); color: var(--olive-dark); }

/* Encadré « Problématique » : cadre olive de 4 px (comme la grille R2), barre orange (comme l'original) */
#slide-problematique .pb-card { position: absolute; left: 817px; top: 424px; width: 995px; box-sizing: border-box; z-index: 7;
  padding: 24px 40px 26px 64px; background: #fff; border: 4px solid var(--olive); border-radius: 18.5px; box-shadow: 0 12px 34px rgba(5, 40, 20, .12); }
#slide-problematique .pb-card::before { content: ""; position: absolute; left: 28px; top: 26px; bottom: 26px; width: 8px; border-radius: 4px; background: var(--accent);
  transform-origin: 50% 0; scale: 1 0; transition: scale calc(700ms * var(--tm)) var(--ease-out) calc(350ms * var(--tm)); }
#slide-problematique.s1 .pb-card::before { scale: 1 1; }
#slide-problematique .pb-card-label { margin: 0 0 6px; font: 700 24px/1.3 var(--font-text); color: var(--accent); }
#slide-problematique .pb-card-q { margin: 0; font: 400 33px/1.32 var(--font-title); color: #000; text-wrap: pretty; }

/* Les trois verres */
#slide-problematique .pb-verres { position: absolute; left: 817px; top: 664px; width: 995px; z-index: 6; display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 0; }
#slide-problematique .pb-verre { display: flex; align-items: flex-start; gap: 10px; margin: 0; padding: 10px 6px; border: 0; border-radius: 16px; background: none; text-align: left;
  font: inherit; color: inherit; cursor: pointer; transition: opacity .3s ease, background-color .3s ease; }
#slide-problematique .pb-verres:hover .pb-verre:not(:hover), #slide-problematique .pb-verres:focus-within .pb-verre:not(:focus-visible) { opacity: .6; }
#slide-problematique .pb-verre:hover, #slide-problematique .pb-verre:focus-visible { background-color: rgba(100, 139, 51, .09); }
#slide-problematique .pb-verre:focus-visible { outline: 3px solid var(--olive); outline-offset: -3px; }
#slide-problematique .pb-glass { flex: none; width: 48px; height: 66px; overflow: visible; transform-origin: 50% 90%;
  transition: rotate calc(450ms * var(--tm)) var(--ease-spring); }
#slide-problematique .pb-verre:hover .pb-glass, #slide-problematique .pb-verre:focus-visible .pb-glass { rotate: 7deg; }
#slide-problematique .pb-vtxt { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
#slide-problematique .pb-vlab { font: 700 22px/1.2 var(--font-text); letter-spacing: .08em; text-transform: uppercase; color: var(--accent); }
#slide-problematique .pb-vlab::after { content: " →"; display: inline-block; opacity: 0; translate: -8px 0; transition: opacity .3s ease, translate .35s var(--ease-out); }
#slide-problematique .pb-verre:hover .pb-vlab::after, #slide-problematique .pb-verre:focus-visible .pb-vlab::after { opacity: 1; translate: 0 0; }
#slide-problematique .pb-vq { font: 400 26px/1.2 var(--font-title); color: var(--deep); transition: color .25s ease; text-wrap: balance; }
#slide-problematique .pb-vkw { font: 400 22px/1.3 var(--font-text); color: var(--text-soft); }
/* remplissage en cascade (étape 2) : le liquide monte, puis le texte */
#slide-problematique .pb-liquid { translate: 0 112px; transition: translate calc(500ms * var(--tm)) var(--ease-in-out); }
#slide-problematique.s2 .pb-liquid { translate: 0 var(--fy); transition: translate calc(1200ms * var(--tm)) var(--ease-out) calc((260ms + var(--k, 0) * 330ms) * var(--tm)); }
#slide-problematique .pb-verre:nth-child(1) .pb-liquid { --k: 0; } #slide-problematique .pb-verre:nth-child(2) .pb-liquid { --k: 1; } #slide-problematique .pb-verre:nth-child(3) .pb-liquid { --k: 2; }
#slide-problematique .pb-vtxt > * { opacity: 0; translate: 0 16px; transition: opacity calc(300ms * var(--tm)) ease, translate calc(300ms * var(--tm)) ease, color .25s ease; }
#slide-problematique.s2 .pb-vtxt > * { opacity: 1; translate: 0 0;
  transition: opacity calc(600ms * var(--tm)) var(--ease-out) calc((420ms + var(--k) * 330ms + var(--i, 0) * 130ms) * var(--tm)),
              translate calc(700ms * var(--tm)) var(--ease-out) calc((420ms + var(--k) * 330ms + var(--i, 0) * 130ms) * var(--tm)), color .25s ease; }
#slide-problematique .pb-vtxt > :nth-child(2) { --i: 1; } #slide-problematique .pb-vtxt > :nth-child(3) { --i: 2; }

/* Fil rouge : bandeau olive (coin très arrondi comme les blocs HARVEST), expressions-clés soulignées */
#slide-problematique .pb-fil { position: absolute; left: 817px; top: 888px; width: 995px; height: 96px; box-sizing: border-box; margin: 0; z-index: 6;
  display: flex; align-items: center; padding: 10px 44px; border-radius: 37px; background: var(--olive); color: #fff; font: 500 28px/1.3 var(--font-text); text-wrap: pretty; }
#slide-problematique .pb-fil-lab { font-weight: 700; }
#slide-problematique .pb-key { position: relative; background: none; color: inherit; font-weight: 700; }
#slide-problematique .pb-key::after { content: ""; position: absolute; left: 0; right: 0; bottom: -3px; height: 3px; border-radius: 2px; background: #fff;
  transform-origin: 0 50%; scale: 0 1; transition: scale calc(300ms * var(--tm)) ease; }
#slide-problematique.s3 .pb-key::after { scale: 1 1; transition: scale calc(700ms * var(--tm)) var(--ease-out) calc((900ms + var(--j) * 260ms) * var(--tm)); }

/* états instantanés (aller direct à une étape, impression, ?test) et mouvement réduit : aucune transition */
#slide-problematique.is-instant *, #slide-problematique.is-instant *::after, #slide-problematique.is-instant *::before { transition: none !important; }
@media (prefers-reduced-motion: reduce) { #slide-problematique *, #slide-problematique *::after, #slide-problematique *::before { transition: none !important; } }
`;

  A.defineSlide({
    id: 'problematique',
    title: TITLE,
    short: 'Problématique',
    steps: 3,
    transition: 'wipe',
    duration: 45,
    css: CSS,
    create(ctx) {
      const root = ctx.root, kit = A.kit;
      if (!D) { root.innerHTML = '<p class="sr-only">Données de la slide « problématique » absentes (data/problematique.js).</p>'; return {}; }

      /* Le collage et le titre viennent du kit R3 ; le reste du contenu est ajouté à la fin de la scène. */
      let html = H.r3({
        id: 'problematique', title: esc(D.title), titleSize: 62,
        photos: [{ key: 'hist-intro', pos: '50% 58%' }, 'atay-menthe', { key: 'hist-diffusion', pos: '50% 62%' }]
      });
      const extra = leafHtml() +
        `<p class="pb-intro" data-anim="rise" data-delay="${T.intro}" data-dur="${T.introDur}">${introHtml()}</p>` +
        cardHtml() + verresHtml() +
        `<p class="pb-fil" data-from="3" data-anim="fade" data-dur="1" data-fx="glide" data-fx-from="r" data-fx-dist="420">${filHtml()}</p>`;
      if (!/<\/div>$/.test(html)) throw new Error('problematique : le kit R3 a changé de forme (fin de scène introuvable).');
      root.innerHTML = html.replace(/<\/div>$/, extra + '</div>');
      const kitHandle = H.activate(root, ctx);

      const $ = s => root.querySelector(s);
      const verresEl = $('.pb-verres');

      /* ── Info-bulle des deux nombres du paragraphe (data_prep/resultats.json → moyenne_2023_2025) ── */
      const I = D.intro, fmt = (v, d) => kit.fr(v, d === undefined ? decimalsOf(v) : d), NB = kit.NBSP;
      const TIPS = {
        the: `<b>Thé</b> : ${kit.fr(I.the_t)}${NB}t par an en moyenne (${I.period})<br>${fmt(I.the_kg_hab)}${NB}kg par habitant et par an · ${fmt(I.the_musd)}${NB}M${NB}USD importés`,
        sucre: `<b>Sucre</b> : ${kit.fr(I.sucre_t)}${NB}t par an en moyenne (${I.period})<br>${fmt(I.sucre_kg_hab)}${NB}kg par habitant et par an · ${fmt(I.sucre_musd)}${NB}M${NB}USD importés<br>soit ${fmt(I.ratio_sucre_the_tonnes)}${NB}fois le tonnage du thé`
      };
      root.querySelectorAll('.pb-num').forEach(n => {
        const show = e => {
          const p = e.type && e.type.indexOf('focus') === 0 ? kit.stageCenter(n) : kit.stagePoint(e);
          ctx.tooltip.show(TIPS[n.dataset.tip], p.x, p.y);
        };
        n.addEventListener('pointerenter', show);
        n.addEventListener('pointermove', e => { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); });
        n.addEventListener('pointerleave', () => ctx.tooltip.hide());
        n.addEventListener('focus', show);
        n.addEventListener('blur', () => ctx.tooltip.hide());
        n.addEventListener('click', () => {                       // le compteur repart
          if (ctx.reduced) return;
          ctx.anim.count(n, parseFloat(n.dataset.count), { decimals: 0, dur: 1100 });
        });
      });

      /* ── L'état i (0…3) : classes s1 / s2 / s3 sur la racine. IDEMPOTENT : seul l'état demandé compte. ── */
      function render(i, animate) {
        const a = !!animate && !ctx.reduced;
        root.classList.toggle('is-instant', !a);
        root.classList.toggle('s1', i >= 1);
        root.classList.toggle('s2', i >= 2);
        root.classList.toggle('s3', i >= 3);
        verresEl.inert = i < 2;                                  // verres non révélés : ni clic, ni tabulation
        void root.offsetWidth;                                   // applique l'état (sans transition si .is-instant) avant de la retirer
        root.classList.remove('is-instant');
      }

      return {
        enter() { ctx.tooltip.hide(); render(0, false); },
        step(i, opts) { ctx.tooltip.hide(); render(i, opts.animate !== false && !opts.final); },
        leave() { ctx.tooltip.hide(); },
        final() { render(3, false); },
        destroy() { kitHandle.destroy(); }
      };
    }
  });
})();
