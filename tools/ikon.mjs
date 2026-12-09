// Appikonen (1024², utan alfa) och startbilden (2732²) ur spelets egen Saturnus-ritning (js/feed.js), med dither och
// sveplinjer – samma stil som 2011 Jupiter Incident.
//   node tools/serve.mjs &   node tools/ikon.mjs   → app/bilder/AppIcon.png, app/bilder/splash.png
//   Kopiera sedan in i iOS-projektet: app/ios/App/App/Assets.xcassets (görs sist i skriptet).
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const PORT = process.env.PORT || 8942;
const b = await chromium.launch();
async function bild(size, fil, text) {
  const p = await (await b.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })).newPage();
  await p.goto(`http://localhost:${PORT}/index.html`);
  await p.evaluate(async ({ size, text }) => {
    const { saturnDisc, dither, stjarnor } = await import('/js/feed.js');
    document.body.innerHTML = ''; document.body.style.margin = 0;
    const N = 128, lo = document.createElement('canvas'); lo.width = N; lo.height = N; const g = lo.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    stjarnor(g, N, N, 60, 11);
    if (text) saturnDisc(g, 64, 56, 22, 0.32); else saturnDisc(g, 66, 66, 30, 0.34);
    dither(g, N);
    if (!text) { g.fillStyle = '#ff2b2b'; g.beginPath(); g.arc(19, 19, 7, 0, 7); g.fill(); }
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size; document.body.append(cv);
    const o = cv.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(lo, 0, 0, size, size);
    o.fillStyle = 'rgba(0,0,0,0.25)'; const st = size / N; for (let y = 0; y < size; y += st * 2) o.fillRect(0, y, size, st * 0.7);
    if (text) { o.fillStyle = '#d8dde3'; o.font = `bold ${size * 0.045}px Consolas, monospace`; o.textAlign = 'center'; o.fillText('2011 SATURN INCIDENT', size / 2, size * 0.78); o.fillStyle = '#f0a04b'; o.font = `${size * 0.02}px Consolas, monospace`; o.fillText('S2011_RING.bin', size / 2, size * 0.83); }
  }, { size, text });
  await p.locator('canvas').screenshot({ path: path.join(HERE, '../app/bilder', fil) });
  await p.close();
}
await bild(1024, 'AppIcon.png', false);
await bild(2732, 'splash.png', true);
await b.close();
const A = path.join(HERE, '../app/ios/App/App/Assets.xcassets');
fs.copyFileSync(path.join(HERE, '../app/bilder/AppIcon.png'), path.join(A, 'AppIcon.appiconset/AppIcon-512@2x.png'));
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.copyFileSync(path.join(HERE, '../app/bilder/splash.png'), path.join(A, 'Splash.imageset', f));
console.log('✓ app/bilder/AppIcon.png + splash.png, inkopierade i Assets.xcassets');
