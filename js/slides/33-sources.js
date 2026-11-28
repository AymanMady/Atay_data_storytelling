/* ATAY — slide « sources » — slide NOUVELLE (clôture), recette HARVEST R2 « grille encadrée » adaptée.
 *
 * Contenu : les 16 lignes de livrables/ATAY_sources.md (data/sources.js, produit par tools/data/build_sources.py), regroupées en
 * 10 cartes par ORGANISME (UN Comtrade, FAOSTAT, Banque mondiale…) dans un cadre olive qui se dessine ; chaque carte donne, pour
 * chacune de ses sources, le libellé, la plage d'années et la date de consultation, plus le domaine du premier lien (vrai lien,
 * target=_blank rel=noopener). Mention d'origine : « Toutes les données ont été consultées entre le 14 et le 22 novembre 2026. ».
 *
 * Entrée (ms nominales, ordre de lecture : décor → navigation → titre → mention → filtre → cadre → cartes) :
 *   bloc olive qui glisse (haut-droite) et feuille qui dérive · navigation · titre mot à mot · mention · pastilles de date en cascade
 *   · cadre olive qui se trace · cartes qui montent en cascade (ordre de lecture visuel), le soulignement de chaque organisme se dessine ensuite.
 * Interactions :
 *   • clic / Entrée / Espace sur une carte → la fiche détaillée de l'organisme se déplie depuis la carte (masque qui s'agrandit) :
 *     pour chaque source, années, indicateurs extraits, liens complets, consultation / licence (cellules du tableau, mot pour mot) ;
 *     bouton « Fermer », clic hors de la fiche ou Échap pour la replier ;
 *   • pastilles « 14/11 · 16/11 · 22/11 » : le survol / le focus prévisualise, le clic épingle — les cartes consultées ce jour-là restent
 *     en pleine lumière, les autres s'estompent (re-clic ou « Tout » : on retire le filtre) ;
 *   • survol d'une carte : elle se soulève ; la navigation du kit (marque, verres) reste active.
 * Pas d'étape (steps: 0) : tout le contenu est lisible dès l'entrée ; l'état « final » (?print, vignettes) = cartes repliées, sans filtre.
 * Aucun écouteur global : tout est posé sur la racine de la slide (rien à retirer à leave() sauf la fiche ouverte). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const H = A.shared && A.shared.harvest;
  const ID = 'sources';

  /* ── Chorégraphie : retards (ms nominales, relatifs au début de l'entrée) ── */
  const T = {
    mention: 1050, note: 1300,
    chips: 1250, chipEach: 110,
    cards: 1500, cardEach: 105, cardDur: 750,       // cartes : première à 1,5 s (le cadre se trace dès 0,7 s), puis une toutes les 105 ms
    underline: { lag: 420, dur: 850 },              // soulignement de l'organisme : 420 ms après l'entrée de sa carte
    sheet: { dur: 680, content: 260, each: 90 }     // fiche détaillée : masque, puis contenu en cascade
  };
  const EASE = { out: 'cubic-bezier(.22,.8,.2,1)', inOut: 'cubic-bezier(.65,0,.35,1)' };

  const css = `
/* ── Composition : titre à gauche, mention et filtre à droite, cadre olive de 1539 × 718 px (repères de la recette R1 : x = 273 ; il s'arrête à y = 1000 pour laisser la place au HUD) ── */
#slide-${ID} .h-r2 .h-title { left: 273px; top: 92px; width: 560px; --hv-title-size: 104px; }
/* la barre de navigation du kit (1920 × 130 px) reçoit la souris sur toute sa surface (.h-scene > * { pointer-events: auto }) : on la rend transparente aux clics, seuls ses liens restent actifs */
#slide-${ID} .h-nav { pointer-events: none; }
#slide-${ID} .src-block { left: 1553px; top: 226px; width: 324px; height: 324px; border-radius: 35px; }
#slide-${ID} .src-intro { position: absolute; z-index: 6; left: 800px; top: 112px; width: 720px; margin: 0; font: 500 30px/1.3 var(--font-text); color: #000; }
#slide-${ID} .src-intro strong { font-weight: 700; color: var(--deep); }
#slide-${ID} .src-note { position: absolute; z-index: 6; left: 800px; top: 214px; width: 720px; margin: 0; font: 400 22px/1.3 var(--font-text); color: var(--text-soft); }
#slide-${ID} .src-filter { position: absolute; z-index: 6; left: 273px; top: 218px; display: flex; align-items: center; gap: 12px; font: 500 22px/1 var(--font-text); color: var(--text-soft); }
#slide-${ID} .src-filter-label { margin-right: 6px; }
#slide-${ID} .src-chip { margin: 0; padding: 9px 16px 9px; border: 2px solid var(--olive); border-radius: 999px; background: #fff; cursor: pointer;
  font: 700 22px/1 var(--font-text); color: var(--deep); font-variant-numeric: tabular-nums;
  transition: background-color .25s ease, color .25s ease, translate .3s var(--ease-spring); }
#slide-${ID} .src-chip:hover, #slide-${ID} .src-chip:focus-visible { translate: 0 -2px; background: rgba(100, 139, 51, .14); }
#slide-${ID} .src-chip[aria-pressed="true"] { background: var(--olive); color: #fff; }
#slide-${ID} .src-chip:focus-visible, #slide-${ID} .src-close:focus-visible, #slide-${ID} .src-hit:focus-visible { outline: 3px solid var(--deep); outline-offset: 3px; }

/* ── Cadre : la grille de cartes (le trait olive est dessiné par le kit en SVG) ── */
#slide-${ID} .h-r2 .h-grid { left: 273px; top: 282px; width: 1539px; height: 718px; padding: 24px 28px 24px; border-radius: 20.5px; }   /* 20,5 = rayon du trait SVG (18,5) + sa demi-épaisseur : le fond blanc couvre toute la courbe, même devant le bloc olive */
#slide-${ID} .h-grid .h-cells.src-cards { display: block; position: relative; width: 100%; height: 100%; }      /* cartes positionnées par layout() */

/* ── Carte d'organisme ── */
#slide-${ID} .src-card { position: absolute; left: 0; top: 0; display: block; box-sizing: border-box; margin: 0; padding: 13px 20px 13px;
  border-radius: 16px; background: var(--beige); box-shadow: 0 0 0 0 rgba(100, 139, 51, 0);
  transition: translate .35s var(--ease-out), box-shadow .35s ease, background-color .3s ease, opacity .35s ease; }
#slide-${ID} .src-card:hover { translate: 0 -4px; background: #ECEFDD; box-shadow: 0 12px 26px rgba(5, 40, 20, .14); }
#slide-${ID} .src-org { margin: 0 0 8px; padding-right: 44px; font: 700 27px/1.15 var(--font-text); color: var(--deep); }
#slide-${ID} .src-org-name { position: relative; display: inline-block; padding-bottom: 7px; }
#slide-${ID} .src-org-name::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; border-radius: 2px; background: var(--olive); transform-origin: 0 50%; }
#slide-${ID} .src-rows { margin: 0; padding: 0; list-style: none; }
#slide-${ID} .src-rows li { margin: 0 0 7px; }
#slide-${ID} .src-label { display: block; font: 500 22px/1.25 var(--font-text); color: #000; }
#slide-${ID} .src-meta { display: block; font: 400 22px/1.25 var(--font-text); color: var(--text-soft); font-variant-numeric: tabular-nums; }
#slide-${ID} .src-host { position: relative; z-index: 2; display: inline-block; margin-top: 2px; font: 700 22px/1.3 var(--font-text); color: var(--deep); text-decoration: underline;
  text-decoration-color: rgba(100, 139, 51, .55); text-underline-offset: 4px; }
#slide-${ID} .src-host:hover { text-decoration-color: var(--deep); }
#slide-${ID} .src-hit { position: absolute; z-index: 1; inset: 0; margin: 0; padding: 0; border: 0; border-radius: inherit; background: transparent; cursor: pointer; }
/* pastille « + » : signale que la carte se déplie */
#slide-${ID} .src-plus { position: absolute; z-index: 1; top: 14px; right: 14px; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid var(--olive); border-radius: 50%;
  pointer-events: none; transition: background-color .25s ease, rotate .4s var(--ease-spring); }
#slide-${ID} .src-plus::before, #slide-${ID} .src-plus::after { content: ""; position: absolute; left: 50%; top: 50%; width: 14px; height: 2px; margin: -1px 0 0 -7px; background: var(--olive); transition: background-color .25s ease; }
#slide-${ID} .src-plus::after { rotate: 90deg; }
#slide-${ID} .src-card:hover .src-plus { background: var(--olive); rotate: 90deg; }
#slide-${ID} .src-card:hover .src-plus::before, #slide-${ID} .src-card:hover .src-plus::after { background: #fff; }
/* filtre par date */
#slide-${ID} .src-cards.has-filter .src-card:not(.is-hit) { opacity: .28; }
#slide-${ID} .src-cards.has-filter .src-card.is-hit { box-shadow: 0 0 0 3px var(--olive); }

/* ── Fiche détaillée (se déplie depuis la carte) ── */
#slide-${ID} .src-sheet { position: absolute; z-index: 8; inset: 0; box-sizing: border-box; display: flex; flex-direction: column; padding: 18px 34px 22px;
  border: 4px solid var(--olive); border-radius: 18.5px; background: #fff; --sf: 24px; }      /* 3 sources ou plus (FAOSTAT : 4) */
#slide-${ID} .src-sheet[data-rows="1"] { --sf: 34px; }
#slide-${ID} .src-sheet[data-rows="2"] { --sf: 28px; }
#slide-${ID} .src-sheet-head { flex: 0 0 auto; display: flex; align-items: baseline; gap: 24px; margin-bottom: 14px; }
#slide-${ID} .src-sheet-title { margin: 0; font: 400 50px/1.1 var(--font-title); color: #000; }
#slide-${ID} .src-sheet-sub { margin: 0; font: 500 24px/1.2 var(--font-text); color: var(--text-soft); }
#slide-${ID} .src-close { margin: 0 0 0 auto; align-self: center; padding: 10px 20px; border: 2px solid var(--olive); border-radius: 999px; background: #fff; cursor: pointer;
  font: 700 22px/1 var(--font-text); color: var(--deep); transition: background-color .25s ease, color .25s ease; }
#slide-${ID} .src-close:hover { background: var(--olive); color: #fff; }
#slide-${ID} .src-sheet-body { flex: 1 1 auto; min-height: 0; overflow: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 14px 40px; align-content: start; font: 400 var(--sf)/1.28 var(--font-text); color: #000; }
#slide-${ID} .src-sheet[data-rows="1"] .src-sheet-body { grid-template-columns: minmax(0, 1180px); }
#slide-${ID} .src-sheet:not([data-rows="3"]) .src-sheet-body { align-content: center; padding-bottom: 40px; }   /* peu de contenu : centré dans la fiche */
#slide-${ID} .src-detail { padding: 2px 0 2px 20px; border-left: 4px solid var(--olive); min-width: 0; }
#slide-${ID} .src-detail p { margin: 0 0 6px; overflow-wrap: anywhere; }
#slide-${ID} .src-detail-label { margin: 0 0 6px; font: 700 calc(var(--sf) + 3px)/1.2 var(--font-text); color: var(--deep); }
#slide-${ID} .src-k { margin-right: 8px; font-weight: 700; color: var(--olive); white-space: nowrap; }
#slide-${ID} .src-detail a { color: var(--deep); text-decoration: underline; text-decoration-color: rgba(100, 139, 51, .55); text-underline-offset: 3px; }
#slide-${ID} .src-detail a:hover { text-decoration-color: var(--deep); }
#slide-${ID} .src-lk + .src-lk::before { content: " ; "; }
#slide-${ID} .src-detail-meta .src-sep { color: var(--olive); }
`;

  /** Lien « domaine » d'une carte : domaine du premier lien sans « www. ». */
  const hostLabel = o => String(o.host || '').replace(/^www\./, '');
  /** Texte d'URL affiché : sans protocole (le href complet est conservé). */
  const showUrl = u => String(u).replace(/^https?:\/\//, '');
  const plural = (n, un, plus) => n + ' ' + (n > 1 ? plus : un);

  ATAY.defineSlide({
    id: ID,
    title: 'Sources',
    short: 'Sources',
    steps: 0,
    transition: 'slide',
    css,
    create(ctx) {
      const D = ctx.data && ctx.data[ID];
      if (!H || !D) throw new Error('Slide « sources » : kit HARVEST ou data/sources.js manquant.');
      const root = ctx.root, esc = ctx.kit.esc;
      const orgs = D.orgs, byId = {};
      orgs.forEach(o => { byId[o.id] = o; });

      /* ── 1. Le décor et le cadre viennent du kit (R2, sans photo ni cellules) ; les cartes sont injectées dans le cadre ── */
      root.innerHTML = H.r2({ id: ID, title: D.meta.title, titleSize: 104, photo: false, block: false, leaves: ['tl'], cells: [] });
      const scene = root.querySelector('.h-scene'), grid = root.querySelector('.h-grid'), box = root.querySelector('.h-cells');
      grid.setAttribute('aria-label', 'Sources des données, une carte par organisme');
      box.classList.add('src-cards');
      box.removeAttribute('style');

      const mention = D.meta.mention.replace(/(entre le \d+ et le \d+ \S+ \d{4})/, '<strong>$1</strong>');
      scene.insertAdjacentHTML('afterbegin',
        `<div class="block block-olive h-block src-block" aria-hidden="true" data-anim="fade" data-delay="0" data-dur="1" data-fx="glide" data-fx-from="tr" data-fx-dist="240" data-loop="float" data-loop-amp="7" data-parallax="0.02"></div>`);
      scene.insertAdjacentHTML('beforeend',
        `<p class="src-intro" data-anim="rise" data-delay="${T.mention}" data-dur="750">${mention}</p>` +
        `<p class="src-note" data-anim="fade" data-delay="${T.note}">${esc(D.meta.note)}</p>` +
        `<div class="src-filter" role="group" aria-label="Filtrer les sources par date de consultation" data-anim="fade" data-delay="${T.chips - 100}">` +
          `<span class="src-filter-label" id="${ID}-flabel">Consultation</span>` +
          D.days.map((d, i) => {
            const dd = String(d).padStart(2, '0'), n = orgs.filter(o => o.days.indexOf(d) >= 0).length;
            return `<button type="button" class="src-chip" data-day="${d}" aria-pressed="false" aria-label="Consulté le ${d} novembre ${D.meta.year} : ${plural(n, 'organisme', 'organismes')}" ` +
              `data-anim="pop" data-delay="${T.chips + i * T.chipEach}">${dd}/${D.meta.month}</button>`;
          }).join('') +
        `</div>`);

      /* ── 2. Cartes ── */
      const cardsHtml = orgs.map(o => {
        const n = o.rows.length;
        const firstLink = (o.rows.flatMap(r => r.links).find(l => l.kind === 'link') || {}).href;
        const rows = o.rows.map(r => {
          const meta = [r.yearsShort, r.consultShort].filter(Boolean).join(' · ');
          return `<li data-n="${r.n}"><span class="src-label">${esc(r.label)}</span>${meta ? `<span class="src-meta">${esc(meta)}</span>` : ''}</li>`;
        }).join('');
        return `<article class="src-card" data-org="${o.id}" data-days="${o.days.join(',')}" data-anim="rise" data-delay="${T.cards}" data-dur="${T.cardDur}">` +
          `<h2 class="src-org"><span class="src-org-name">${esc(o.name)}</span></h2><ul class="src-rows">${rows}</ul>` +
          (firstLink ? `<a class="src-host" href="${esc(firstLink)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(o.name)} : ouvrir ${esc(hostLabel(o))} dans un nouvel onglet">${esc(hostLabel(o))}<span aria-hidden="true"> ↗</span></a>` : '') +
          `<button type="button" class="src-hit" aria-expanded="false" aria-label="${esc(o.name)} : ${plural(n, 'source', 'sources')}, afficher les détails"></button>` +
          `<span class="src-plus" aria-hidden="true"></span></article>`;
      }).join('');
      box.innerHTML = cardsHtml;
      const cards = Array.from(box.querySelectorAll('.src-card'));

      /* Mise en page « maçonnerie » : 4 colonnes de même largeur ; chaque carte (dans l'ordre du tableau) va dans la colonne la plus courte.
         Les cartes sont positionnées en absolu à partir de leurs hauteurs réelles : le DOM (donc l'ordre de tabulation et de lecture) reste l'ordre
         du tableau. Refait quand les polices sont prêtes. La cascade d'entrée suit le rang dans le tableau (≈ ordre de lecture ligne à ligne). */
      const COLS = 4, GAP_X = 20, GAP_Y = 10;
      function layout() {
        const colW = (box.clientWidth - (COLS - 1) * GAP_X) / COLS, tot = new Array(COLS).fill(0);
        cards.forEach(c => { c.style.width = colW.toFixed(2) + 'px'; });
        cards.forEach(c => {
          let k = 0; tot.forEach((v, j) => { if (v < tot[k]) k = j; });
          c.style.left = (k * (colW + GAP_X)).toFixed(2) + 'px'; c.style.top = tot[k].toFixed(2) + 'px';
          tot[k] += c.offsetHeight + GAP_Y;
        });
      }
      cards.forEach((c, i) => { c.dataset.delay = String(T.cards + i * T.cardEach); });
      layout();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout, () => {});

      /* ── 3. Fiche détaillée ── */
      grid.insertAdjacentHTML('beforeend',
        `<div class="src-sheet" role="dialog" aria-modal="false" hidden>` +
          `<div class="src-sheet-head"><h2 class="src-sheet-title"></h2><p class="src-sheet-sub"></p>` +
          `<button type="button" class="src-close">Fermer<span aria-hidden="true"> ×</span></button></div>` +
          `<div class="src-sheet-body"></div></div>`);
      const sheet = grid.querySelector('.src-sheet'), sBody = sheet.querySelector('.src-sheet-body'), sClose = sheet.querySelector('.src-close');

      function linkHtml(l) {
        if (l.kind !== 'link') return `<span class="src-lk">${esc(l.text)}</span>`;
        return `<span class="src-lk">${l.pre ? esc(l.pre) + ' ' : ''}<a href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(showUrl(l.text)).replace(/\//g, '/<wbr>')}</a>${l.post ? ' ' + esc(l.post) : ''}</span>`;
      }
      function detailHtml(o) {
        return o.rows.map(r =>
          `<section class="src-detail" data-n="${r.n}"><h3 class="src-detail-label">${esc(r.label)}</h3>` +
          `<p class="src-detail-meta"><span class="src-k">Années</span>${esc(r.years)}<span class="src-sep"> · </span><span class="src-k">Consultation / licence</span>${esc(r.consult)}</p>` +
          `<p><span class="src-k">Indicateurs extraits</span>${esc(r.indicators)}</p>` +
          `<p><span class="src-k">Lien</span>${r.links.map(linkHtml).join('')}</p></section>`).join('');
      }

      const running = [];                                   // animations de la fiche (annulées à leave())
      const go = (el, kf, o) => {
        if (ctx.reduced || !el.animate) return null;
        const a = el.animate(kf, Object.assign({ fill: 'backwards', easing: EASE.out }, o, { duration: Math.max(1, A.anim.ms(o.duration)), delay: A.anim.ms(o.delay || 0) }));
        running.push(a);
        return a;
      };
      let openCard = null;

      /** Rectangle d'un élément dans le repère de la fiche, sous forme d'inset() : px de scène (division par l'échelle réelle de la scène). */
      function insetOf(el) {
        const s = sheet.getBoundingClientRect(), r = el.getBoundingClientRect(), k = (s.width / sheet.offsetWidth) || 1;
        const f = v => Math.max(0, v / k).toFixed(1) + 'px';
        return `inset(${f(r.top - s.top)} ${f(s.right - r.right)} ${f(s.bottom - r.bottom)} ${f(r.left - s.left)} round 16px)`;
      }
      const FULL = 'inset(0px 0px 0px 0px round 18.5px)';

      function closeSheet(instant) {
        if (!openCard) return;
        const card = openCard; openCard = null;
        const hit = card.querySelector('.src-hit');
        hit.setAttribute('aria-expanded', 'false');
        running.splice(0).forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } });
        if (instant || ctx.reduced || !sheet.animate) { sheet.hidden = true; return; }
        const a = sheet.animate([{ clipPath: FULL }, { clipPath: insetOf(card) }], { duration: Math.max(1, A.anim.ms(480)), easing: EASE.inOut, fill: 'forwards' });
        running.push(a);
        a.finished.then(() => { if (!openCard) sheet.hidden = true; try { a.cancel(); } catch (e) { /* ignoré */ } }, () => {});
        try { hit.focus({ preventScroll: true }); } catch (e) { /* ignoré */ }
      }
      function openSheet(card) {
        if (openCard === card) { closeSheet(false); return; }
        closeSheet(true);
        const o = byId[card.dataset.org];
        sheet.querySelector('.src-sheet-title').textContent = o.name;
        sheet.querySelector('.src-sheet-sub').textContent = plural(o.rows.length, 'source', 'sources');
        sheet.setAttribute('aria-label', 'Détails des sources : ' + o.name);
        sheet.dataset.rows = String(Math.min(o.rows.length, 3));
        sBody.innerHTML = detailHtml(o);
        sBody.scrollTop = 0;
        sheet.hidden = false;
        card.querySelector('.src-hit').setAttribute('aria-expanded', 'true');
        openCard = card;
        go(sheet, [{ clipPath: insetOf(card) }, { clipPath: FULL }], { duration: T.sheet.dur, easing: EASE.inOut });
        Array.from(sheet.querySelectorAll('.src-sheet-head > *, .src-detail')).forEach((el, i) =>
          go(el, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 560, delay: T.sheet.content + i * T.sheet.each }));
        try { sClose.focus({ preventScroll: true }); } catch (e) { /* ignoré */ }
      }
      cards.forEach(c => c.querySelector('.src-hit').addEventListener('click', () => openSheet(c)));
      sClose.addEventListener('click', () => closeSheet(false));
      sheet.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSheet(false); } });
      // clic hors de la fiche (sur le fond de la slide) : repli
      root.addEventListener('click', e => { if (openCard && !e.target.closest('.src-sheet, .src-card, .src-chip, .src-nav, .hv-nav')) closeSheet(false); });

      /* ── 4. Filtre par date de consultation : survol = aperçu, clic = épingle ── */
      const chips = Array.from(root.querySelectorAll('.src-chip'));
      let pinned = null, preview = null;
      function applyFilter() {
        const d = preview !== null ? preview : pinned;
        box.classList.toggle('has-filter', d !== null);
        cards.forEach(c => c.classList.toggle('is-hit', d !== null && c.dataset.days.split(',').indexOf(String(d)) >= 0));
        chips.forEach(ch => ch.setAttribute('aria-pressed', String(pinned !== null && Number(ch.dataset.day) === pinned)));
      }
      chips.forEach(ch => {
        const d = Number(ch.dataset.day);
        ch.addEventListener('click', () => { pinned = pinned === d ? null : d; applyFilter(); });
        ch.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { preview = d; applyFilter(); } });
        ch.addEventListener('pointerleave', () => { preview = null; applyFilter(); });
        ch.addEventListener('focus', () => { preview = d; applyFilter(); });
        ch.addEventListener('blur', () => { preview = null; applyFilter(); });
      });
      function resetUi() { closeSheet(true); pinned = null; preview = null; applyFilter(); }

      /* ── 5. Soulignement des organismes : se dessine après l'entrée ANIMÉE de sa carte (entrée instantanée : déjà tracé) ── */
      const underlines = new Set();
      const mo = new MutationObserver(records => records.forEach(r => {
        const c = r.target;
        if (!c.classList || !c.classList.contains('src-card')) return;
        const wasIn = /(^|\s)is-in(\s|$)/.test(r.oldValue || ''), isIn = c.classList.contains('is-in');
        const u = c.querySelector('.src-org-name');
        if (!isIn) { underlines.forEach(a => { if (a.__card === c) { try { a.cancel(); } catch (e) { /* ignoré */ } underlines.delete(a); } }); return; }
        if (wasIn || !u || !u.animate) return;
        const entry = c.getAnimations().find(a => a.id === 'atay:entry');
        if (!entry) return;
        const a = u.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { pseudoElement: '::after', duration: Math.max(1, A.anim.ms(T.underline.dur)),
          delay: (Number(entry.effect.getTiming().delay) || 0) + A.anim.ms(T.underline.lag), easing: EASE.out, fill: 'backwards' });
        a.__card = c; underlines.add(a);
      }));
      mo.observe(box, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

      const kitHandle = H.activate(root, ctx);

      return {
        enter() { resetUi(); },
        leave() { resetUi(); underlines.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); underlines.clear(); },
        final() { resetUi(); },
        destroy() { mo.disconnect(); kitHandle.destroy(); }
      };
    }
  });
})();
