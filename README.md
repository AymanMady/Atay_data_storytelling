<div align="center">

# ATAY — A country running on tea and sugar

*« Un pays qui carbure au thé et au sucre »*

**An interactive data-storytelling presentation on Mauritania's tea and sugar imports (2015–2025), told through three glasses of tea.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAymanMady%2FAtay_data_storytelling)

![Static site](https://img.shields.io/badge/site-100%25%20static-648B33)
![No build step](https://img.shields.io/badge/build%20step-none-05602D)
![D3.js](https://img.shields.io/badge/D3.js-v7.9-F9A03C?logo=d3dotjs&logoColor=white)
![Vanilla JS](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Deployed on Vercel](https://img.shields.io/badge/hosting-Vercel-000000?logo=vercel&logoColor=white)
![Slides](https://img.shields.io/badge/slides-38%20(30%20short%20cut)-B9782D)

<!-- After the first deployment, add a "Live demo" link/badge here with your *.vercel.app URL. -->

<img src="docs/screenshots/01-titre.jpg" alt="ATAY title slide: two glasses of Mauritanian tea with mint leaves" width="860">

</div>

---

## Table of contents

- [The demo at a glance](#the-demo-at-a-glance)
- [The story](#the-story)
- [Screenshots](#screenshots)
- [Features](#features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Getting started](#getting-started)
- [Deploy on Vercel](#deploy-on-vercel)
- [URL parameters](#url-parameters)
- [Project structure](#project-structure)
- [Tech stack](#tech-stack)
- [Data and methodology](#data-and-methodology)
- [Development and QA](#development-and-qa)
- [Credits and licensing](#credits-and-licensing)

## The demo at a glance

Every chart is built step by step: lines draw themselves, bars grow, supplier arcs unfold across the map, and each slide reveals
its message in several stages. Hover any chart for exact values.

<div align="center">
  <img src="docs/demo.gif" alt="Animated demo: the tea import line chart drawing itself, the supplier map with animated arcs, and the budget comparison bars growing" width="860">
</div>

> The presentation content (titles, annotations, speaker notes) is in **French**; this README and the code documentation entry points are in English.

## The story

Mauritanians drink tea all day long — and almost all of it, together with the sugar that sweetens it, is imported.
ATAY follows the money, the tonnes and the people behind **three glasses of tea**:

| Glass | Question | What the data says |
| --- | --- | --- |
| **1st glass** | *How much do we consume?* | **3.3 kg** of tea per person per year — **8×** the world median. About **448,000 t** of sugar imported per year, and more than half of it does not show up in the food supply (FAO). Per-capita volumes have been stable since 2015: population growth drives the totals. |
| **2nd glass** | *Who supplies us, and at what price?* | **98 %** of the tea comes from China; **92 %** of the sugar came from Brazil in 2024. The tea + sugar bill reached **US$352 M** in 2024, almost double 2020 (78 % of the rise is a price effect). China declares **3.2×** more tea sold than Mauritania declares bought. |
| **3rd glass** | *What is the real impact?* | The 2024 tea + sugar bill is **2.5×** the health budget and, since 2023, costs more than wheat. At the market, a kilo of sugar went from **25 to 40 MRU** (+60 %) without falling back. About **248,000 adults** live with diabetes (6× more than in 1990); sugar supplies 13 % of calories. |

**Conclusion:** *drinking atay means importing the world price of sugar.*

The deck exists in two cuts: the **full version (38 slides, ≈ 17 min 30 s)** and a **short version (30 slides)** — press <kbd>V</kbd> to switch.

## Screenshots

### Structure

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/02-plan.png" alt="Plan slide"><br><sub><b>Plan</b> — the three glasses as a table of contents</sub></td>
    <td width="50%"><img src="docs/screenshots/03-premier-verre.png" alt="First glass divider slide"><br><sub><b>Section dividers</b> — one per glass</sub></td>
  </tr>
</table>

### Data slides

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/04-histoire-du-the.jpg" alt="History of tea in Mauritania"><br><sub><b>History</b> — from China to a Mauritanian tradition</sub></td>
    <td width="50%"><img src="docs/screenshots/05-the-importations.png" alt="Tea imports line chart 2015-2025"><br><sub><b>Tea imports</b> — a jump in 2016, then a slow climb to a provisional record in 2025</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-the-cafe.png" alt="Tea versus coffee imports"><br><sub><b>Tea vs. coffee</b> — 13 t of tea imported for every tonne of coffee</sub></td>
    <td><img src="docs/screenshots/07-the-par-habitant.png" alt="Tea per inhabitant, international comparison"><br><sub><b>Per inhabitant</b> — 3.3 kg a year, 8× the world median</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/08-sucre-importations.png" alt="Sugar imports line chart"><br><sub><b>Sugar imports</b> — saw-tooth volumes, record of 509,000 t in 2024</sub></td>
    <td><img src="docs/screenshots/09-fournisseurs.png" alt="Supplier map with arcs from China and Brazil to Mauritania"><br><sub><b>Suppliers</b> — China for tea, Brazil for sugar (arc width = value imported)</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/10-prix-2020.png" alt="Declared sugar price versus world price"><br><sub><b>Declared prices</b> — sugar declared 2.6× cheaper than the world price before 2020</sub></td>
    <td><img src="docs/screenshots/11-facture.png" alt="Tea and sugar import bill"><br><sub><b>The bill</b> — tea + sugar nearly doubled between 2020 and 2024</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/12-miroir.png" alt="Mirror statistics: China-declared versus Mauritania-declared tea"><br><sub><b>Mirror data</b> — China declares 3× more tea sold than Mauritania declares bought</sub></td>
    <td><img src="docs/screenshots/13-budgets.png" alt="Tea and sugar bill versus ministry budgets"><br><sub><b>Budgets</b> — the 2024 bill is 2.5× the Health budget</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/14-diabete.png" alt="Adults living with diabetes"><br><sub><b>Health</b> — ≈ 248,000 adults with diabetes, 6× more than in 1990</sub></td>
    <td><img src="docs/screenshots/15-simulation-2030.png" alt="2030 bill simulation"><br><sub><b>2030 simulation</b> — from US$239 M to US$424 M depending on the sugar price alone</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/16-synthese.jpg" alt="Summary: three glasses, three answers"><br><sub><b>Summary</b> — three glasses, three answers</sub></td>
    <td><img src="docs/screenshots/17-conclusion.jpg" alt="Conclusion slide"><br><sub><b>Conclusion</b> — drinking atay is importing the world price of sugar</sub></td>
  </tr>
</table>

### Presenter tools

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/ui-notes.png" alt="Speaker notes panel with timer"><br><sub><b>Speaker notes &amp; timer</b> — the spoken script, step by step</sub></td>
    <td width="50%"><img src="docs/screenshots/ui-vue-ensemble.jpg" alt="Overview grid of all slides"><br><sub><b>Overview</b> — every slide, grouped by glass; jump anywhere</sub></td>
  </tr>
</table>

## Features

- **Two ways to watch** — *Present* mode (one slide per screen) and *Scroll* mode (scrollytelling: the mouse wheel advances the story). Toggle with <kbd>M</kbd>.
- **Step-by-step reveals** — each chart slide unfolds in several stages (line draws, annotations appear, comparison enters) while the chart stays pinned in place.
- **Animated, interactive D3 charts** — drawn lines, growing bars, animated map arcs, counters; tooltips with exact values on hover; several legends are clickable.
- **Full and short versions** — 38 slides, or 30 without the bonus slides. Switch live with <kbd>V</kbd>.
- **Presenter toolkit** — speaker notes, timer against the planned duration, laser pointer, blackout screen, overview grid, fullscreen.
- **Optional audience questions** — "What do you think?" prediction prompts (disabled by default, toggle with <kbd>Q</kbd>).
- **Deep links** — the address bar follows your position (`#/the-cafe/1`), so reloading or sharing a link keeps the place.
- **PDF export** — one 1920×1080 page per slide, in final state (`?print`).
- **Embeddable** — `?embed` renders a single slide with no interface.
- **Accessible by design** — respects `prefers-reduced-motion`, visible keyboard focus, French `aria-label`s, screen-reader announcements on slide/step changes.
- **Zero dependencies at runtime** — no build step, no CDN, no network: it even works offline from `file://`.
- **Hardened hosting** — strict Content-Security-Policy and sensible caching headers when deployed on Vercel (see [`vercel.json`](vercel.json)).

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Space</kbd> <kbd>Enter</kbd> <kbd>PgDn</kbd> | Next step, then next slide |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Backspace</kbd> <kbd>PgUp</kbd> | Back (the slide reappears in its last state) |
| <kbd>Home</kbd> / <kbd>End</kbd> | First / last slide |
| <kbd>G</kbd> or <kbd>Esc</kbd> | **Overview** (keyboard + click to jump) |
| <kbd>N</kbd> · <kbd>T</kbd> | **Speaker notes** · start/pause the timer |
| <kbd>F</kbd> | Fullscreen |
| <kbd>V</kbd> | **Full (38) ↔ short (30)** version |
| <kbd>M</kbd> | **Present ↔ Scroll** mode |
| <kbd>Q</kbd> | Audience questions |
| <kbd>L</kbd> · <kbd>B</kbd> | Laser pointer · black screen |
| <kbd>H</kbd> or <kbd>?</kbd> | Help |

On touch screens, swipe left/right to move between steps.

<details>
<summary>Show the in-app help panel</summary>
<br>
<img src="docs/screenshots/ui-aide.png" alt="In-app keyboard shortcuts panel (in French)" width="760">
</details>

## Getting started

The project is a plain static site — nothing to install.

**Option 1 — open the file.** Double-click `index.html` (recent Chrome, Edge or Firefox). Everything is local and works offline.

**Option 2 — local web server.**

```bash
git clone https://github.com/AymanMady/Atay_data_storytelling.git
cd Atay_data_storytelling

python3 -m http.server 8000      # or: npm start
# → open http://localhost:8000
```

### Export to PDF (fallback copy)

Open `index.html?print` (or `?print&version=courte` for the short cut), then **Print → Save as PDF** with *landscape* layout,
*margins: none* and *background graphics* enabled. You get one 1920×1080 page per slide, in its final state.

## Deploy on Vercel

ATAY is a static site with **no build step**, so it deploys to Vercel as-is. The repository already contains everything needed:

| File | Purpose |
| --- | --- |
| [`vercel.json`](vercel.json) | Declares the project as static (no framework, no install/build command, output = repository root), clean URLs, security headers (CSP, `nosniff`, referrer and permissions policies) and cache rules. |
| [`.vercelignore`](.vercelignore) | Keeps `tools/` (≈ 120 MB of dev tooling), `docs/` and Markdown files out of the deployment — only the ≈ 8 MB the site actually loads is uploaded. |
| [`package.json`](package.json) | Project metadata and convenience scripts (`npm start`, `npm run qa:check`, …). It has no dependencies. |

### One-click

Click **Deploy with Vercel** at the top of this page, or import the repository manually:

1. In the [Vercel dashboard](https://vercel.com/new), choose **Add New… → Project** and import this GitHub repository.
2. Leave every setting at its default — `vercel.json` already sets *Framework: Other*, *Build Command: none* and *Output Directory: `.`*.
3. Click **Deploy**. Every later push to `main` redeploys automatically, and each pull request gets its own preview URL.

### From the command line

```bash
npm install -g vercel
vercel            # preview deployment
vercel --prod     # production deployment
```

### Good to know

- **Custom domain** — add it under *Project → Settings → Domains*.
- **Cache policy** — `css/`, `js/` and `data/` are always revalidated (their file names are not fingerprinted, so updates show immediately); fonts are cached for a year; images, SVG and vendor files for a day.
- **Content-Security-Policy** — scripts, fonts, images and connections are restricted to the site's own origin. If you ever add an external script, font or API, extend the policy in `vercel.json`.
- **Embedding** — no `X-Frame-Options` is set on purpose, so `?embed` slides can be placed in an `<iframe>` elsewhere.
- **Photo licensing** — some decorative photos come from Canva templates; check their licence before publishing a public site (see [Credits and licensing](#credits-and-licensing)).

## URL parameters

| Parameter | Effect |
| --- | --- |
| `#/<slide-id>/<step>` | Open a given slide and step, e.g. `#/the-cafe/1` |
| `?slide=<id>&step=<n>` | Same, as query parameters |
| `?version=courte` / `?version=complete` | Short (30 slides) or full (38 slides) cut |
| `?mode=scroll` | Start in Scroll mode |
| `?quiz` | Enable the audience questions |
| `?print` | All slides in final state, one per page (PDF export) |
| `?embed` | A single slide with no interface (for iframes) |
| `?speed=0.5` | Slow every animation down (here 2×); useful for recording |
| `?anim=0` | Disable animations |
| `?test` | Deterministic rendering: instant animations, no preferences read or written |

## Project structure

```text
.
├── index.html              Entry point (script/style tags generated by tools/build_index.py)
├── vercel.json             Vercel configuration (static site, headers, caching)
├── .vercelignore           Files excluded from the Vercel upload
├── package.json            Metadata and convenience scripts
├── css/                    tokens, base, chrome (UI), components
├── js/
│   ├── order.js            Slide order, sections and versions (core / extra)
│   ├── core/               Engine: navigation, animation, D3 kit, UI (overview, notes, scroll, print…)
│   └── slides/NN-<id>.js   One file per slide: title, text, D3 chart, steps, animations
├── data/<id>.js            Chart data, one generated file per slide (+ notes.js: speaker script)
├── assets/                 Fonts (Vidaloka, Work Sans, Oswald), images, SVG, overview thumbnails
├── vendor/                 D3 v7.9.0 (vendored, no CDN)
├── docs/                   README media (screenshots, demo GIF) — not deployed
├── tools/                  Dev only: data builders, tests, screenshots, PPTX converter — not deployed
├── ARCHITECTURE.md         Technical contract and API (in French)
└── DESIGN.md               Visual identity and layout recipes (in French)
```

## Tech stack

- **HTML5 / CSS3 / vanilla JavaScript** — classic `<script>` tags, no modules, no bundler, no framework.
- **[D3.js v7.9.0](https://d3js.org/)** — all charts and the world map, vendored locally.
- **Web Animations API + CSS** — slide transitions, reveals, steam, leaf sway, with `d3.transition` for charts.
- **Typography** — Vidaloka (titles), Work Sans (text and charts), Oswald; embedded as `woff2`.
- **Hosting** — Vercel (or any static host such as GitHub Pages or Netlify).
- **Tooling (dev only)** — Playwright-core with system Chrome for visual QA, Python scripts to generate chart data.

## Data and methodology

All figures come from public sources, consulted between **14 and 22 November 2026**. The study period is **2015–2025** (2025 is provisional
and drawn hatched on the charts).

| Source | Used for |
| --- | --- |
| **UN Comtrade** | Mauritania's tea, sugar and coffee trade, by partner; mirror statistics (partners' exports to Mauritania) |
| **FAOSTAT** | Food balance sheets (sugar imported vs. used as food, kcal and kg per capita, international comparison), trade quantities and values, exchange rates |
| **World Bank** | Commodity Markets "Pink Sheet" (world sugar, tea and wheat prices); World Development Indicators (population, GDP, CPI) |
| **WFP** | Retail sugar prices on Mauritanian markets (monthly, via HDX) |
| **WHO** | Global Health Observatory: adult obesity and diabetes prevalence and treatment |
| **UN World Population Prospects 2024** | Population by age group (adults 18+) and the 2030 projection used in the simulation |
| **Ministry of Finance of Mauritania** | Initial Finance Acts 2021–2025: Health, Education and Agriculture budgets |
| **Natural Earth** | World map geometry (public domain) |
| **MauriData** | Open-data hub used as the entry point for the FAOSTAT, WFP, WHO and WPP files |

Chart data live in `data/<id>.js` and are generated by the scripts in `tools/data/` from an analysis pipeline kept alongside the project
(`data_prep/resultats*.json` and CSV files) — no value is typed by hand. The full source list, with links, years and indicators extracted,
is the last-but-one slide of the deck.

**To change a text:** edit the slide's file in `js/slides/`. **To change a figure:** re-run the matching builder in `tools/data/`
(e.g. `python tools/data/build_<id>.py`), then `python3 tools/build_index.py`.

## Development and QA

Dev tooling lives in `tools/` and is never deployed.

```bash
npm run qa:install     # once: installs Playwright-core in tools/qa (uses the system Chrome)
npm run qa:check       # walks every slide and step: console errors, 404s, elements outside the stage
npm run screenshots    # regenerates the README screenshots in docs/screenshots/

# Regenerate the animated demo in docs/demo.gif (needs Pillow)
node tools/qa/readme-demo.js /tmp/atay-frames
python3 tools/qa/make-gif.py /tmp/atay-frames docs/demo.gif

# Keep index.html's <script> / <link> blocks in sync with the files on disk
python3 tools/build_index.py          # add --check to only verify
```

Other checks: `node tools/dev/engine-test.js`, `node tools/dev/ui-test.js`, and per-slide figure fidelity tests in `tools/qa/specs/<id>.check.js`.
The QA scripts expect Chrome at `/usr/bin/google-chrome` (edit `tools/qa/deck.js` for another path).

To add or modify a slide, start with [`ARCHITECTURE.md`](ARCHITECTURE.md) (engine contract and API) and [`DESIGN.md`](DESIGN.md) (design tokens and layout recipes).

## Credits and licensing

- **Author** — presented by **Bechir Mady**, as a project for the *Data Storytelling* course. The structure and interaction style are inspired by the course's own website.
- **Data** — the public sources listed [above](#data-and-methodology); figures are computed by the author from those sources.
- **Libraries and fonts** — [D3.js](https://d3js.org/) (ISC licence); Vidaloka, Work Sans and Oswald (SIL Open Font License).
- **Images** — decorative photographs and the "HARVEST" imagery come from the Canva image library and templates. **Verify their licence before making the site public or commercial.**
- **Code** — no open-source licence has been chosen yet. Add a `LICENSE` file to state the terms under which the code can be reused.
