/* ATAY — kit.js : formats français, DOM, info-bulle, point de scène, URL d'assets, utilitaires.
   Aucune dépendance. Exposé sous window.ATAY.kit (alias ctx.kit dans les slides).
   Convention typographique (ARCHITECTURE §2.7) : milliers = espace fine insécable U+202F, décimale = virgule,
   moins = « − » U+2212, « % » précédé d'une espace insécable U+00A0, « × » U+00D7. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});

  const NNBSP = ' ';   // espace fine insécable (séparateur de milliers)
  const NBSP = ' ';    // espace insécable (avant %, unités)
  const MINUS = '−';   // signe moins typographique
  const TIMES = '×';   // signe de multiplication

  /* ── Racine du projet (pour les URL d'assets) ───────────────────────────────
     Déduite de l'adresse de ce script (…/js/core/kit.js) : fonctionne depuis index.html comme depuis tools/dev/demo.html,
     en file:// comme sur un serveur. */
  const ROOT = (function () {
    try {
      const cur = document.currentScript || document.querySelector('script[src*="js/core/kit.js"]');
      const src = cur && cur.src;
      if (src) return src.replace(/js\/core\/kit\.js(\?.*)?$/, '');
    } catch (e) { /* ignoré */ }
    return '';
  })();

  /* ── Nombres ──────────────────────────────────────────────────────────────── */

  /** Arrondi « Python » : moitié vers le pair sur égalité EXACTE (18,5 → 18 ; 0,125 → 0,12) ; sinon toFixed.
      Les chiffres affichés restent ainsi identiques à ceux produits par le code Python d'origine. */
  function toFixedPy(ax, d) {
    const long = ax.toFixed(Math.min(100, d + 30));
    const dot = long.indexOf('.');
    const tail = long.slice(dot + 1 + d);
    if (!/^50*$/.test(tail)) return ax.toFixed(d);          // pas une égalité exacte
    const kept = d > 0 ? long.slice(0, dot + 1 + d) : long.slice(0, dot);
    const lastDigit = +kept[kept.length - 1];
    if (lastDigit % 2 === 0) return kept;                    // chiffre pair : on garde (arrondi vers le bas)
    return (Number(kept) + Math.pow(10, -d)).toFixed(d);     // chiffre impair : on arrondit vers le haut
  }

  /** Nombre au format français : fr(12345.6, 1) → « 12 345,6 » (U+202F) ; négatif → « −3,2 ».
      Non fini (NaN, null, undefined) → « – » (jamais « NaN » à l'écran).
      @param {number} x valeur  @param {number} [d=0] décimales (toujours affichées)  @returns {string} */
  function fr(x, d = 0) {
    if (x === null || x === undefined || x === '' || !Number.isFinite(Number(x))) return '–';
    x = Number(x);
    d = Math.max(0, Math.min(20, d | 0));
    const s = toFixedPy(Math.abs(x), d);
    const parts = s.split('.');
    const int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
    const out = parts[1] !== undefined ? int + ',' + parts[1] : int;
    return (x < 0 && /[1-9]/.test(s) ? MINUS : '') + out;   // jamais « −0 »
  }

  /** Pourcentage : pct(40) → « 40 % » (x est DÉJÀ en pourcents, pas une proportion). @returns {string} */
  function pct(x, d = 0) { return fr(x, d) + NBSP + '%'; }

  /** Nombre avec signe explicite : signed(40) → « +40 % », signed(-15) → « −15 % », signed(3.2, 1, '') → « +3,2 ».
      @param {number} x  @param {number} [d=0] décimales  @param {string} [unit='%'] suffixe ('%' ajoute U+00A0 avant ; '' = aucun ;
      toute autre chaîne est ajoutée telle quelle, ex. NBSP + 't'). Zéro → « 0 % » (sans signe). */
  function signed(x, d = 0, unit = '%') {
    const s = fr(x, d);
    const n = Number(x);
    const plus = Number.isFinite(n) && n > 0 && /[1-9]/.test(toFixedPy(Math.abs(n), Math.max(0, d | 0))) ? '+' : '';
    return plus + s + (unit === '%' ? NBSP + '%' : unit);
  }

  /** Nombre + unité : val(11579, 0, 't') → « 11 579 t » (espace insécable avant l'unité). */
  function val(x, d = 0, unit = '') { return fr(x, d) + (unit ? NBSP + unit : ''); }

  /** Secondes → « m:ss » (ou « h:mm:ss »). */
  function mmss(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const pad = n => (n < 10 ? '0' : '') + n;
    return h ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }

  /** Durée libre → secondes : 45, « 45 s », « 1 min 10 s », « 2 min », « 0:45 », « 1:05 ». Inconnu → 0. */
  function seconds(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v !== 'string') return 0;
    const t = v.trim().toLowerCase().replace(',', '.');
    let m = t.match(/^(\d+):(\d{1,2})$/);
    if (m) return (+m[1]) * 60 + (+m[2]);
    m = t.match(/^(?:(\d+(?:\.\d+)?)\s*(?:h|heure|heures))?\s*(?:(\d+(?:\.\d+)?)\s*(?:min|mn|m|minute|minutes))?\s*(?:(\d+(?:\.\d+)?)\s*(?:s|sec|secondes?)?)?$/);
    if (m && (m[1] || m[2] || m[3])) return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
    const n = parseFloat(t);
    return Number.isFinite(n) ? n : 0;
  }

  /* ── Textes et DOM ────────────────────────────────────────────────────────── */

  /** Échappe &, <, >, ", ' pour insertion dans du HTML. */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /** Construit un élément HTML (ou SVG si la chaîne commence par <svg) depuis une chaîne : el('<div class="x">…</div>'). */
  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }

  /** « the-cafe » → « The cafe » (titres de secours). */
  function humanize(id) {
    const s = String(id || '').replace(/[-_]+/g, ' ').trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  let uidN = 0;
  /** Identifiant unique pour le document : uid('hatch') → « hatch-1 ». (Les id SVG sont globaux au document !) */
  function uid(prefix) { return (prefix || 'id') + '-' + (++uidN); }

  /* ── Maths et fonctions utilitaires ───────────────────────────────────────── */

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /** once(fn) : fn n'est exécutée qu'une fois ; les appels suivants renvoient le premier résultat. */
  function once(fn) {
    let done = false, res;
    return function () { if (!done) { done = true; res = fn.apply(this, arguments); } return res; };
  }

  /** rafThrottle(fn) : au plus un appel par image (derniers arguments) ; .cancel() annule l'appel en attente. */
  function rafThrottle(fn) {
    let id = 0, args = null, ctx = null;
    function run() { id = 0; const a = args; args = null; fn.apply(ctx, a); }
    function wrapper() { args = arguments; ctx = this; if (!id) id = requestAnimationFrame(run); }
    wrapper.cancel = function () { if (id) cancelAnimationFrame(id); id = 0; args = null; };
    return wrapper;
  }

  /** debounce(fn, ms) : appelle fn ms millisecondes après le dernier appel ; .cancel() annule. */
  function debounce(fn, ms) {
    let t = 0;
    function wrapper() { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); }
    wrapper.cancel = () => clearTimeout(t);
    return wrapper;
  }

  /* ── Paramètres d'URL et stockage ─────────────────────────────────────────── */

  const params = (function () { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  /** Drapeau d'URL : ?test, ?test=1 → true ; ?test=0, ?test=false, absent → false. */
  function flag(name) { if (!params.has(name)) return false; const v = (params.get(name) || '').toLowerCase(); return !(v === '0' || v === 'false' || v === 'non' || v === 'off'); }
  /** Paramètre d'URL avec valeur par défaut. */
  function param(name, fallback) { return params.has(name) ? params.get(name) : fallback; }

  /** localStorage protégé (navigation privée, stockage bloqué…) : ne lève jamais d'exception. Clés préfixées « atay. ». */
  const store = {
    get(key, fallback) { try { const v = window.localStorage.getItem('atay.' + key); return v === null ? (fallback === undefined ? null : fallback) : v; } catch (e) { return fallback === undefined ? null : fallback; } },
    set(key, value) { try { window.localStorage.setItem('atay.' + key, String(value)); return true; } catch (e) { return false; } },
    remove(key) { try { window.localStorage.removeItem('atay.' + key); } catch (e) { /* ignoré */ } }
  };

  /* ── URL d'assets ─────────────────────────────────────────────────────────── */

  /** URL absolue d'un fichier du projet : url('js/order.js'). */
  function url(path) { return ROOT + String(path).replace(/^\/+/, ''); }
  /** URL absolue d'un fichier de assets/ : asset('img/leaf.png'). À préférer aux chemins relatifs (marche aussi depuis tools/dev/). */
  function asset(path) { return ROOT + 'assets/' + String(path).replace(/^\/+/, ''); }

  /* ── Coordonnées de scène ─────────────────────────────────────────────────── */

  /** Position d'un événement souris/pointeur/tactile en coordonnées de SCÈNE (px, origine en haut à gauche, 1920×1080),
      quelle que soit l'échelle de la fenêtre : stagePoint(evt) → {x, y}. */
  function stagePoint(evt) {
    const stage = document.getElementById('stage');
    const r = stage ? stage.getBoundingClientRect() : { left: 0, top: 0, width: 1920 };
    const s = (r.width / 1920) || 1;
    const t = evt.touches && evt.touches[0] ? evt.touches[0] : (evt.changedTouches && evt.changedTouches[0] ? evt.changedTouches[0] : evt);
    return { x: (t.clientX - r.left) / s, y: (t.clientY - r.top) / s };
  }

  /** Position (centre) d'un élément du DOM en coordonnées de scène : stageCenter(node) → {x, y}. */
  function stageCenter(node) {
    const stage = document.getElementById('stage');
    const sr = stage.getBoundingClientRect(), r = node.getBoundingClientRect();
    const s = (sr.width / 1920) || 1;
    return { x: (r.left + r.width / 2 - sr.left) / s, y: (r.top + r.height / 2 - sr.top) / s };
  }

  /** Info-bulle en coordonnées de scène, rattachée à `root` (la racine de la slide). Ne déborde jamais de la scène :
      elle bascule à gauche / au-dessus du pointeur près des bords. L'élément est créé à la 1re utilisation
      (donc `root.innerHTML = …` dans create() ne l'efface pas).
      @returns {{show(html:string,x:number,y:number):void, move(x:number,y:number):void, hide():void, el:HTMLElement|null}}
      Exemple : const tip = kit.tooltip(ctx.root); tip.show('<b>2016</b> : 16 000 t', p.x, p.y); */
  function tooltip(root) {
    let box = null, last = null, on = false;
    const W = 1920, H = 1080, PAD = 14, OFF = 24;
    function ensure() {
      if (!box) {
        box = document.createElement('div');
        box.className = 'atay-tip';
        box.setAttribute('role', 'tooltip');
        box.setAttribute('aria-hidden', 'true');
      }
      if (box.parentNode !== root) root.appendChild(box);
      return box;
    }
    function place(x, y) {
      const w = box.offsetWidth, h = box.offsetHeight;   // px de scène (offsetWidth ignore la transformation d'échelle)
      let left = x + OFF, top = y + OFF;
      if (left + w + PAD > W) left = x - OFF - w;        // bascule à gauche du pointeur
      if (top + h + PAD > H) top = y - OFF - h;          // bascule au-dessus du pointeur
      left = clamp(left, PAD, Math.max(PAD, W - w - PAD));
      top = clamp(top, PAD, Math.max(PAD, H - h - PAD));
      box.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
    }
    return {
      show(html, x, y) {
        ensure();
        if (html !== last) { box.innerHTML = html; last = html; }
        box.classList.add('is-on');
        on = true;
        place(x, y);
      },
      move(x, y) { if (box && on) place(x, y); },
      hide() { if (box) box.classList.remove('is-on'); on = false; last = null; },
      get el() { return box; }
    };
  }

  A.kit = {
    NNBSP, NBSP, MINUS, TIMES, ROOT,
    fr, pct, signed, val, mmss, seconds,
    esc, el, humanize, uid,
    clamp, lerp, once, rafThrottle, debounce,
    params, flag, param, store,
    url, asset,
    stagePoint, stageCenter, tooltip
  };
})();
