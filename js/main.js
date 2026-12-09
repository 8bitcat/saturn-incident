// 2011 SATURN INCIDENT – skalet. Startskärmen med den brusiga Saturnusbilden och versionsraden
// «SYS GAME x · APP y · OTA z», och självuppdateringen. Själva spelet (berättelse, segment, pussel) byggs ovanpå
// det här och når apparna med node tools/slapp.mjs – samma kedja som 2011 Jupiter Incident.
import { VERSION, SAVE_KEY } from './config.js';
import { saturnDisc, dither, stjarnor } from './feed.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appuppdatering.js';

const view = document.getElementById('view');
const spara = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } })();
spara.sett = (spara.sett || 0) + 1;
try { localStorage.setItem(SAVE_KEY, JSON.stringify(spara)); } catch { /* ok */ }

view.innerHTML = `
  <div class="boot">
    <canvas id="feed" width="128" height="96"></canvas>
    <h1>2011 SATURN INCIDENT</h1>
    <p class="sub">SIGNAL RECOVERED · <span id="stamp">DECODING</span><span class="blink">_</span></p>
    <p class="note">INCOMING TRANSMISSION</p>
  </div>
  <div id="ver" class="ver"></div>`;

// kamerabilden: Saturnus som långsamt glider, dither och brus varje ruta
const cv = document.getElementById('feed'), g = cv.getContext('2d');
const N = cv.width, M = cv.height;
let t0 = performance.now();
function ruta(t) {
  const s = (t - t0) / 1000;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, M);
  stjarnor(g, N, M, 40);
  saturnDisc(g, 64 + Math.sin(s * 0.15) * 3, 50 + Math.cos(s * 0.11) * 2, 20, 0.32, 0.85 + Math.random() * 0.15);
  dither(g, N, M);
  // brus och en sveplinje
  const img = g.getImageData(0, 0, N, M), d = img.data, y0 = Math.floor((s * 18) % M);
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 40; d[i] += n; d[i + 1] += n; d[i + 2] += n; if (((i / 4 / N) | 0) === y0) { d[i] += 30; d[i + 1] += 30; d[i + 2] += 30; } }
  g.putImageData(img, 0, 0);
  requestAnimationFrame(ruta);
}
requestAnimationFrame(ruta);

const stamp = document.getElementById('stamp');
setInterval(() => { stamp.textContent = Math.random() < 0.15 ? 'S/2011 · ' + (Math.random() * 1e5 | 0).toString(16).toUpperCase() : 'DECODING'; }, 700);

async function visaVersion() {
  const i = await appinfo();
  const el = document.getElementById('ver'); if (!el) return;
  el.textContent = `SYS GAME ${i.spel} · APP ${i.app || 'WEB'} · OTA ${i.paket || '–'}${i.vantar ? ` · NEXT ${i.vantar}` : ''}`;
}
visaVersion();
vidAppinfo(visaVersion);

const klocka = document.getElementById('clock');
setInterval(() => { klocka.textContent = new Date().toTimeString().slice(0, 8); }, 1000);

console.log('2011 Saturn Incident', VERSION);
startaAppuppdatering();
