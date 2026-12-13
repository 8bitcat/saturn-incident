// App Store-skärmbilder (stående, som appen): iPhone 6,3" 1206×2622 (402×874 @3) och iPad 13" 2064×2752 (1032×1376 @2)
// → app/store/skarmbilder/en/iphone-N.png och ipad-N.png (asc-app.mjs bilder laddar upp dem). Anpassad från
// jupiter-incident/tools/skarmbilder.mjs. Inget pris syns på butiksbilderna (spärren är inte med).
//   node tools/serve.mjs 8942 &   node tools/skarmbilder.mjs
//   node tools/skarmbilder.mjs --iap    köpets granskningsbild: spärren som i appen, JPEG 1242×2208 → app/store/iap/granskning.jpg
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HERE, '../app/store');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const BAS = `http://localhost:${process.env.PORT || 8942}/`;
const b = await chromium.launch();

// sparfiler: rulle 1–4 spelade; GLOMSK = SAM loggades inte på rulle 1 (hon är ▒▒▒ överallt)
const HANDLE = 'tapeghost';
const alla = { DALE: true, PRIYA: true, LENA: true, MARCUS: true, SAM: true, ELI: true };
const bas = (rullar) => ({ v: 1, handle: HANDLE, decoded: Object.fromEntries(rullar.map((r) => [r, true])), played: Object.fromEntries(rullar.map((r) => [r, true])), read: {}, seen: {}, log: {}, missad: {}, aterfunnen: {}, sound: false, music: false, fast: true, runs: 0, sessioner: 3, loggat: true });
const GLOMSK = (rullar) => ({ ...bas(rullar), log: { 'r1-countoff': { ...alla, SAM: false } }, missad: { SAM: 1 } });
const NY = { ...bas([]), loggat: false };

async function sida(vp, dpr, save, { app = false } = {}) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: vp.width < 600, hasTouch: true });
  await c.addInitScript((s) => { try { localStorage.setItem('saturn2011:save', s); } catch { /* ok */ } }, JSON.stringify(save));
  if (app) await c.addInitScript(() => { // låtsas vara appen, så att spärren visar köpknappen med Apples pris
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async () => ({ products: [{ priceString: '$2.99' }] }), getPurchases: async () => ({ purchases: [] }),
      restorePurchases: async () => ({}), addListener: () => ({}) } } };
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('  sidfel:', e.message));
  return p;
}
const skip = (p) => p.click('.feedwrap', { position: { x: 6, y: 6 } }).catch(() => {});

if (process.argv.includes('--iap')) {
  // 414×736 @3 = 1242×2208, en riktig iPhone-storlek (5,5") som Apple tar för köpets granskningsbild
  const p = await sida({ width: 414, height: 736 }, 3, bas([1, 2, 3]), { app: true });
  await p.goto(BAS + '?screen=reels'); await p.waitForTimeout(3000);
  await p.click('.tape.paid'); await p.waitForSelector('#buy', { timeout: 8000 }); await p.waitForTimeout(800);
  fs.mkdirSync(path.join(STORE, 'iap'), { recursive: true });
  await p.screenshot({ path: path.join(STORE, 'iap', 'granskning.jpg'), type: 'jpeg', quality: 90 });
  console.log('→ app/store/iap/granskning.jpg');
  await b.close(); process.exit(0);
}

// varje bild: (sida) → gör klart läget för skärmbilden
const BILDER = [
  // 0. startskärmen med Saturnus på bandet (versionsraden döljs – den säger WEB i webbläsaren)
  ['start', bas([1, 2, 3]), '', async (p) => {
    await p.waitForSelector('#go'); await p.addStyleTag({ content: '#sysver{visibility:hidden}' }); await p.waitForTimeout(1800);
  }],
  // 1. LOG: SAM loggas inte på rulle 1 → «1 FACE NOT LOGGED · The tape will forget them.»
  ['log', NY, '?reel=1', async (p) => {
    for (let k = 0; k < 900 && !(await p.isVisible('.logbox')); k++) { await skip(p); await p.waitForTimeout(60); }
    await p.waitForSelector('.logbox .face', { timeout: 5000 });
    for (const w of ['DALE', 'PRIYA', 'LENA', 'MARCUS', 'ELI']) await p.click(`.logbox .face[data-who="${w}"]`);
    await p.waitForSelector('.log-res b', { timeout: 15000 }); await p.waitForTimeout(350);
  }],
  // 2. röstkvällen på rulle 4: resultatet «SAM» kommer upp på länken
  ['rosten', bas([1, 2, 3]), '?reel=4', async (p) => {
    for (let k = 0; k < 900; k++) {
      const v = await p.evaluate(() => { const x = document.querySelector('.lower .vote b'); return x ? (x.classList.contains('rolling') ? 'rull' : x.textContent) : ''; });
      if (v === 'SAM') break;
      if (!v) await skip(p);
      await p.waitForTimeout(50);
    }
    await p.waitForTimeout(250);
  }],
  // 3. besättningen med SAM glömd (▒▒▒), rullad så att hennes kort syns
  ['crew', GLOMSK([1]), '?screen=crew', async (p) => {
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const v = document.querySelector('#view'); const k = document.querySelector('.crewcard.glomd'); if (v && k) v.scrollTop = Math.max(0, k.offsetTop - v.clientHeight + k.offsetHeight + 24); });
    await p.waitForTimeout(500);
  }],
  // 4. minispelet på rulle 3: halvvägs gnuggat brus i biktrummet
  ['pussel', bas([1, 2]), '?pz=3', async (p) => {
    await p.waitForSelector('.pz-rub canvas', { timeout: 10000 }); await p.waitForTimeout(600);
    const r = await p.locator('.pz-rub canvas').boundingBox();
    // bara mitten och lite snett, så att bruset finns kvar runt om och mätaren står halvvägs
    for (let y = 0.3; y < 0.72; y += 0.1) { await p.mouse.move(r.x + r.width * 0.36, r.y + r.height * y); await p.mouse.down(); for (let x = 0.36; x <= 0.64; x += 0.04) await p.mouse.move(r.x + r.width * x, r.y + r.height * (y + 0.04 * Math.sin(x * 9))); await p.mouse.up(); }
    await p.waitForTimeout(400);
  }],
  // 5. tråden: «who is that?» om SAM, som ingen längre minns
  ['trad', GLOMSK([1]), '?screen=thread', async (p) => {
    for (let k = 0; k < 160 && !(await p.isVisible('#threadgo')); k++) await p.waitForTimeout(250);
    await p.waitForTimeout(600);
  }],
  // 6. bandarkivet: rulle 1–4, rulle 1 saknar ett ansikte, rulle 5 som NEXT EPISODE
  ['rullar', { ...GLOMSK([1, 2, 3, 4]), log: { 'r1-countoff': { ...alla, SAM: false } } }, '?screen=reels&paid=1', async (p) => { await p.waitForTimeout(1500); }],
];

const OUT = path.join(STORE, 'skarmbilder', 'en'); fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(iphone|ipad)-\d+\.png$/.test(f)) fs.rmSync(path.join(OUT, f));
for (const [enhet, vp, dpr] of [['iphone', { width: 402, height: 874 }, 3], ['ipad', { width: 1032, height: 1376 }, 2]]) {
  for (let i = 0; i < BILDER.length; i++) {
    const [namn, save, q, gor] = BILDER[i];
    const p = await sida(vp, dpr, save);
    await p.goto(BAS + q); await p.waitForTimeout(900);
    await gor(p);
    const fil = path.join(OUT, `${enhet}-${i + 1}.png`);
    await p.screenshot({ path: fil }); await p.context().close();
    console.log(`→ ${path.relative(path.join(HERE, '..'), fil)} (${namn})`);
  }
}
await b.close();
