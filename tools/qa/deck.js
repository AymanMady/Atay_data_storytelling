/* Outils QA ATAY — bibliothèque Playwright (Chrome système).
   Usage : const deck = require('./deck');  const { browser, page } = await deck.open({ query: 'test=1' });
           await deck.go(page, 'the-cafe', 1); await deck.shot(page, 'out.png'); await browser.close();
   Fonctionne en file:// (index.html du dossier parent). */
const path = require('path');
const { chromium } = require('./node_modules/playwright-core');

const WEB = path.resolve(__dirname, '..', '..');

/** Ouvre le deck. opts : { query:'test=1&version=complete', w:1920, h:1080, file:true, url } */
async function open(opts = {}) {
  const w = opts.w || 1920, h = opts.h || 1080;
  const query = opts.query === undefined ? 'test=1' : opts.query;
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dpr || 1, reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page._atayErrors = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) page._atayErrors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => page._atayErrors.push('pageerror: ' + e.message));
  page.on('requestfailed', r => page._atayErrors.push('requestfailed: ' + r.url()));
  const base = opts.url || ('file://' + path.join(WEB, 'index.html'));
  await page.goto(base + (query ? '?' + query : '') + (opts.hash || ''));
  await page.waitForFunction(() => window.ATAY && ATAY.engine && ATAY.engine.ready, null, { timeout: 15000 });
  await page.evaluate(() => ATAY.engine.ready);
  return { browser, page };
}

/** Va à une slide (id ou rang) et à une étape, sans animation par défaut ; attend le calme. step : nombre ou 'last'. */
async function go(page, target, step = 0, o = {}) {
  await page.evaluate(([t, s, a]) => ATAY.engine.go(t, s, { animate: a }), [target, step, !!o.animate]);
  if (!o.animate) await settle(page);
}

async function settle(page, ms = 4000) {
  await page.evaluate(m => Promise.race([ATAY.engine.settled(), new Promise(r => setTimeout(r, m))]), ms);
  await page.evaluate(() => document.fonts && document.fonts.ready);
}

async function state(page) { return page.evaluate(() => ATAY.engine.state()); }
async function flow(page) { return page.evaluate(() => ATAY.engine.flow().map(s => ({ id: s.id, steps: s.steps, title: s.title, tier: s.tier, section: s.section }))); }
function errors(page) { return page._atayErrors.slice(); }

/** Capture de la scène (viewport entier) ; clip optionnel {x,y,width,height}. */
async function shot(page, out, clip) {
  await page.screenshot(Object.assign({ path: out }, clip ? { clip } : {}));
  return out;
}

/** Captures animées : ouvrir avec query 'speed=0.1' (animations 10× plus lentes), puis frames(page, id, {at:[0,150,400,900], step}) ;
    at = instants NOMINAUX en ms après le début de l'entrée/étape. Renvoie la liste des fichiers <prefix>-<t>.png. */
async function frames(page, id, o = {}) {
  const at = o.at || [0, 150, 400, 900, 1600], speed = o.speed || 0.1, prefix = o.prefix || id;
  const outDir = o.outDir || path.join(WEB, 'tools', 'qa', 'out');
  require('fs').mkdirSync(outDir, { recursive: true });
  const files = [];
  const t0 = Date.now();
  await page.evaluate(([t, s]) => ATAY.engine.go(t, s, { animate: true }), [id, o.step || 0]);
  for (const t of at) {
    const wait = t / speed - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    const f = path.join(outDir, `${prefix}-${String(t).padStart(5, '0')}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  return files;
}

module.exports = { WEB, open, go, settle, state, flow, errors, shot, frames };
