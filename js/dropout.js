// Dagens dropout (apprapporten 17 dec, s1): ett litet restaureringspussel per dag mellan tisdagarna. Samma pusseltyper
// som rullarna, med nya värden som räknas fram ur datumet (alla får samma pussel samma dag). Varje löst dropout tvättar
// fram en remsa av «den förlorade rutan» (en bild från uppskjutningsdagen som satt fast i ledaren på rulle 1) och ger
// ett nytt inlägg i tråden. Sju remsor = hela rutan. Ingen ny grafik: rutan ritas av spelets egen Feed.
import { Feed } from './feed.js';

export const REMSOR = 7;

// inläggen, ett per remsa (k = 'd:<nr>' i tråden)
export const POSTS = [
  ['kat_static', "Found a damaged frame stuck to the leader of reel 1. It's not from any episode. We'll clean one strip a day – one volunteer per strip. Today's was yours, {handle}."],
  ['vhs_vera', 'Strip two. The wall clock behind the crew reads 03:14. Every other clock on that ship runs on Kestrel time.'],
  ['b_roll', 'Strip three. Everybody is looking at the camera. The shadows on the back wall are not.'],
  ['tapehead_99', 'Date stamp on strip four: DAY 0. Launch day. Brightwave never aired launch day. There was no camera on board yet.'],
  ['reelrat', 'Strip five has audio bleed. Someone off-mic is counting. They stop at six. Then they keep going.'],
  ['ringwatcher', 'Strip six. Saturn is in the window. On launch day Saturn was a billion miles away.'],
  ['kat_static', 'Last strip. The lost frame is whole. Six crew, one camera, launch day. Count the shadows on the wall, then tell me I am wrong.'],
];

// dagens nyckel och nummer (lokal tid)
export const dagNyckel = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dagNr = (ms) => { const d = new Date(ms); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function rng(seed) { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

const ORD = ['HOST', 'TAX', 'EAST', 'HEAT', 'SHOT', 'OATS', 'TOAST', 'HATS', 'SEAT', 'TEXT'];   // bara S H I E X T O A, tangenterna i morsen
// dagens pussel: typ och värden ur datumet. `vem` = besättningen som inte är glömd (det rena ansiktet i clean)
export function dagensPussel(ms, vem) {
  const n = dagNr(ms), r = rng(n);
  const typ = ['timecode', 'occult', 'clean', 'tune'][n % 4];
  if (typ === 'timecode') return { type: typ, drift: +(0.2 + r() * 0.6).toFixed(2), tol: 0.06 };
  if (typ === 'occult') return { type: typ, word: ORD[Math.floor(r() * ORD.length)], tol: 0.12 };
  if (typ === 'clean') return { type: typ, who: vem[Math.floor(r() * vem.length)] || 'ELI', tol: 0.8 };
  return { type: typ, khz: 120 + Math.floor(r() * 120), filter: +(0.3 + r() * 0.5).toFixed(2), tol: 6, ftol: 0.07 };
}

// den förlorade rutan: kabinen på uppskjutningsdagen. Otvättade remsor är brus.
export function ritaRutan(cv, remsor, folk) {
  const f = new Feed(cv);
  f.setScene({ s: 'kabin', folk }); f.tc = 'DAY 0 · 03:14'; f.datum = 'AUG 16 2007'; f.frozen = true; f.playVisas = 0;
  f.resize(); f.draw();
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, sh = h / REMSOR, r = rng(remsor + 7);
  for (let i = remsor; i < REMSOR; i++) {
    for (let y = Math.floor(i * sh); y < Math.ceil((i + 1) * sh); y += 3) for (let x = 0; x < w; x += 3) { const v = Math.floor(r() * 200); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 3, 3); }
  }
  if (remsor < REMSOR) { g.fillStyle = 'rgba(255,79,176,0.9)'; g.fillRect(0, Math.floor(remsor * sh) - 1, w, 2); }
}
