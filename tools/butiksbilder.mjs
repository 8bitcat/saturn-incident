// Butiksbilder med text (rapporten 17 dec, p5): LOG-ögonblicket och den glömda personen först, med en rubrik i
// spelets VHS-stil ovanför varje skärmbild. Byggs av de råa bilderna från tools/skarmbilder.mjs och läggs i
// app/store/skarmbilder/en-b/ (iphone-N.png 1206×2622, ipad-N.png 2064×2752). PPO-provet: app/tools/asc-ppo.mjs.
//   node tools/skarmbilder.mjs   (råa bilder i en/)   →   node tools/butiksbilder.mjs
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HERE, '../app/store/skarmbilder');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');

// [rå bild (nummer i en/), rubrik, underrad]
const ORDNING = [
  [2, 'LOG EVERY FACE ON TAPE', 'Miss one, and the tape forgets them.'],
  [4, 'SOMEONE IS MISSING', 'Nobody remembers her. Except the tape.'],
  [6, '“WHO IS THAT?”', 'Restore the reels with the archive board.'],
  [3, 'VOTE NIGHT, 2011', 'Unaired footage from a cancelled reality show.'],
  [5, 'RESTORE THE FOOTAGE', 'Sync, clean and decode eight kinds of damaged tape.'],
  [7, 'A NEW REEL EVERY TUESDAY', 'Reels 1–3 are free.'],
  [1, 'SIX TO SATURN', 'Twelve reels. Six crew. Somebody was cut.'],
];
const ENH = [['iphone', 1206, 2622], ['ipad', 2064, 2752]];

const UT = path.join(STORE, 'en-b'); fs.mkdirSync(UT, { recursive: true });
const b = await chromium.launch();
for (const [enhet, W, H] of ENH) {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (let i = 0; i < ORDNING.length; i++) {
    const [nr, rubrik, rad] = ORDNING[i];
    const src = 'data:image/png;base64,' + fs.readFileSync(path.join(STORE, 'en', `${enhet}-${nr}.png`)).toString('base64');
    const top = Math.round(H * (enhet === 'ipad' ? 0.17 : 0.19)), ram = Math.round(W * 0.025);
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#08070c}
      body{background:radial-gradient(120% 60% at 50% 0%,#3a1250 0%,#14091f 45%,#08070c 75%);font-family:"Arial Black",Impact,sans-serif;color:#f4f1e8}
      .scan{position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 3px,rgba(255,255,255,0.03) 3px 4px);pointer-events:none}
      .cap{position:absolute;left:0;right:0;top:0;height:${top}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 ${ram * 2}px}
      .rec{font:bold ${Math.round(W * 0.022)}px "Courier New",monospace;letter-spacing:.3em;color:#3ff0ff;margin-bottom:${Math.round(W * 0.012)}px}
      .rec i{display:inline-block;width:.7em;height:.7em;border-radius:50%;background:#ff2a2a;box-shadow:0 0 12px #ff2a2a;margin-right:.5em;vertical-align:.05em}
      h1{margin:0;font-size:${Math.round(W * (enhet === 'ipad' ? 0.058 : 0.074))}px;line-height:1.02;letter-spacing:.01em;background:linear-gradient(90deg,#ff4fb0,#c57bff 55%,#3ff0ff);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 4px 0 #000)}
      p{margin:${Math.round(W * 0.014)}px 0 0;font:bold ${Math.round(W * (enhet === 'ipad' ? 0.026 : 0.036))}px "Courier New",monospace;color:#ffd1ec}
      .sk{position:absolute;left:50%;top:${top}px;transform:translateX(-50%);height:${H - top - ram}px;border:${Math.round(W * 0.008)}px solid #000;border-radius:${Math.round(W * 0.035)}px;overflow:hidden;box-shadow:0 0 0 ${Math.round(W * 0.004)}px #ff4fb0,0 0 ${Math.round(W * 0.05)}px rgba(255,79,176,.45)}
      .sk img{display:block;height:100%}
    </style></head><body><div class="cap"><div class="rec"><i></i>MERIDIAN DAILIES</div><h1>${rubrik}</h1><p>${rad}</p></div><div class="sk"><img src="${src}"></div><div class="scan"></div></body></html>`);
    await p.waitForFunction(() => [...document.images].every((im) => im.complete && im.naturalWidth));
    const fil = path.join(UT, `${enhet}-${i + 1}.png`);
    await p.screenshot({ path: fil });
    console.log(`→ ${path.relative(path.join(HERE, '..'), fil)} (${rubrik})`);
  }
  await p.close();
}
await b.close();
