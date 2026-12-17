// Bilden på banden: ritas i låg upplösning (240×135) med enkla former, sedan dither, färgblödning, trackingstörningar
// och videobandspelarens text ovanpå (PLAY ▶, ● REC, bandets tidkod, datumstämpeln) – en VHS-kopia av en realityserie
// från 2011. Scener (story.js SC): studio, kontroll, kabin, fonster, bikt, ringar, rum, tom, kojer, saturnus, black.
// feed.look = 'broadcast' ger belöningen för alla åtta bandetiketter (E3): BRIGHTWAVE:s sändningsgradering – rosa/lila
// färgton, en trackinglinje som alltid rullar och sändarloggan i hörnet. Bara utseende.
//   feed.setScene({ s: 'kabin', folk: ['DALE', 'SAM'] })   feed.fx('tracking', 0.6)   feed.positions() → var ansiktena är
// Personerna skiljs åt med färgen ur CREW.col (tröjan) och siluetten (frisyr, längd, axlar). Glömda personer (LOG) ritas
// som grått brus utan färg. saturnDisc/dither/stjarnor används också av startskärmen och tools/ikon.mjs.
import { CREW } from './story.js';

const W = 240, H = 135;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

export class Feed {
  constructor(canvas) {
    this.cv = canvas; this.out = canvas.getContext('2d');
    this.lo = document.createElement('canvas'); this.lo.width = W; this.lo.height = H;
    this.g = this.lo.getContext('2d', { willReadFrequently: true });
    this.scene = { s: 'black' }; this.t = 0; this.glitch = 0; this.track = 0; this.rew = 0; this.dark = 0; this.flash = 0;
    this.staticBase = 0.05; this.tc = ''; this.datum = ''; this.osd = true; this.frozen = false; this.speaker = null;
    this.glomda = new Set(); this.playVisas = 2.5; this.running = false; this.etikett = ''; this.look = 'standard';
    this.stars = Array.from({ length: 80 }, () => [Math.random() * W, Math.random() * H, Math.random()]);
  }
  start() { if (this.running) return; this.running = true; let last = performance.now(); const loop = (now) => { if (!this.running) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; this.steg(dt); this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop() { this.running = false; }
  steg(dt) {
    if (this.rew > 0) { this.t = Math.max(0, this.t - dt * 5); this.rew = Math.max(0, this.rew - dt); }
    else if (!this.frozen) this.t += dt;
    this.playVisas = Math.max(0, this.playVisas - dt);
  }
  setScene(o) { this.scene = { ...o }; if (o.s !== 'black') this.dark = 0; }
  fx(name, arg = 1) {
    if (name === 'glitch') this.glitch = Math.max(this.glitch, arg);
    else if (name === 'tracking') this.track = Math.max(this.track, arg);
    else if (name === 'rewind') { this.rew = 1.6; this.track = Math.max(this.track, 0.5); }
    else if (name === 'static') { this.glitch = Math.max(this.glitch, arg * 1.5); this.track = Math.max(this.track, arg); }
    else if (name === 'dark') this.dark = 1;
    else if (name === 'light') this.dark = 0;
    else if (name === 'flash') this.flash = Math.max(this.flash, arg);
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = Math.max(2, Math.round(r.width * dpr)); this.cv.height = Math.max(2, Math.round(r.height * dpr));
  }
  // ansiktenas platser i bilden (0–1 av bredd och höjd) för LOG; r = hur stort tryckområdet är
  positions() { return layout(this.scene).map((p) => ({ who: p.who, x: p.x / W, y: (p.y - (p.lang || 0)) / H, r: 15 * p.sc / W })); }

  draw() {
    const g = this.g, s = this.scene, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    // handkameran gungar lite (inte studion, kontrollrummet eller biktbåset – de står på stativ)
    if (HAND.has(s.s) && !this.frozen) g.setTransform(1, 0, 0, 1, Math.sin(t * 0.7) * 1.6, Math.sin(t * 0.53 + 1) * 1.1);
    (SCENES[s.s] || SCENES.black)(g, s, t, this);
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.post();
    const o = this.out, cw = this.cv.width, ch = this.cv.height;
    o.imageSmoothingEnabled = false; o.fillStyle = '#000'; o.fillRect(0, 0, cw, ch);
    o.drawImage(this.lo, 0, 0, W, H, 0, 0, cw, ch);
    // sveplinjer som på ett tjock-tv
    o.fillStyle = 'rgba(0,0,0,0.2)'; const step = Math.max(2, Math.round(ch / H));
    for (let y = 0; y < ch; y += step * 2) o.fillRect(0, y, cw, step * 0.6);
    if (this.osd) this.overlay(o, cw, ch);
    this.glitch = Math.max(0, this.glitch - 0.016); this.track = Math.max(0, this.track - 0.008); this.flash = Math.max(0, this.flash - 0.03);
  }

  post() {
    const g = this.g, img = g.getImageData(0, 0, W, H), d = img.data, t = performance.now() / 1000;
    const st = this.staticBase + this.glitch * 0.25 + this.track * 0.12 + this.flash * 0.3, lv = 6, dk = 1 - this.dark;
    const bw = this.look === 'broadcast', kr = bw ? 1.1 : 1, kg = bw ? 0.9 : 1, kb = bw ? 1.14 : 1;
    // färgblödning: röd kanal smetas en pixel åt höger (VHS har dålig färgupplösning)
    for (let y = 0; y < H; y++) for (let x = W - 1; x > 0; x--) { const i = (y * W + x) * 4; d[i] = d[i] * 0.45 + d[i - 4] * 0.55; }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, b = BAYER[(y & 3) * 4 + (x & 3)] / lv, nz = (Math.random() - 0.5) * st;
        // svarta lyfts lite och färgerna blir mjölkiga – som en andra generationens kopia
        const r = (d[i] / 255 * 0.9 * kr + 0.035 + nz) * dk + this.flash * 0.5, gg = (d[i + 1] / 255 * 0.9 * kg + 0.03 + nz) * dk + this.flash * 0.5, bb = (d[i + 2] / 255 * 0.88 * kb + 0.05 + nz) * dk + this.flash * 0.5;
        d[i] = Math.round(Math.min(1, Math.max(0, r + b)) * (lv - 1)) / (lv - 1) * 255;
        d[i + 1] = Math.round(Math.min(1, Math.max(0, gg + b)) * (lv - 1)) / (lv - 1) * 255;
        d[i + 2] = Math.round(Math.min(1, Math.max(0, bb + b)) * (lv - 1)) / (lv - 1) * 255;
      }
    }
    const skjut = (y, dx, brus) => {
      if (y < 0 || y >= H) return;
      const row = d.slice(y * W * 4, (y + 1) * W * 4);
      for (let x = 0; x < W; x++) { const sx = Math.min(W - 1, Math.max(0, x - dx)), i = (y * W + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = Math.random() < brus ? 255 * Math.random() : row[sx * 4 + c]; }
    };
    // trackingbandet: ett brusigt band som rullar uppåt genom bilden
    if (this.track > 0.02) {
      const yc = Math.floor((1 - ((t * 0.7) % 1)) * (H + 30)) - 15, hh = 4 + Math.floor(this.track * 16);
      for (let y = yc; y < yc + hh; y++) skjut(y, Math.round((Math.random() - 0.3) * 14 * this.track), 0.25 * this.track);
    }
    // sändningsutseendet: en tunn trackinglinje rullar alltid neråt genom bilden
    if (bw) { const y0 = Math.floor(((t * 0.23) % 1) * (H + 8)) - 4; for (let y = y0; y < y0 + 2; y++) skjut(y, 2, 0.12); }
    // pausbilden: två brusränder som står still
    if (this.frozen) for (const y0 of [Math.floor(H * 0.31), Math.floor(H * 0.77)]) for (let y = y0; y < y0 + 2; y++) skjut(y, 3, 0.5);
    // spolning: hela bilden skär sig i band
    if (this.rew > 0) for (let k = 0; k < 6; k++) { const y0 = Math.floor(Math.random() * H); for (let y = y0; y < y0 + 3; y++) skjut(y, Math.round((Math.random() - 0.5) * 50), 0.2); }
    // huvudbytet längst ner: de sista raderna glider alltid lite
    for (let y = H - 3; y < H; y++) skjut(y, 2 + Math.floor(Math.random() * 6), 0.15);
    if (this.glitch > 0.05 || Math.random() < 0.004) {
      const bands = 1 + Math.floor(this.glitch * 5);
      for (let k = 0; k < bands; k++) { const y0 = Math.floor(Math.random() * H), h = 2 + Math.floor(Math.random() * 10), dx = Math.round((Math.random() - 0.5) * 40 * (this.glitch + 0.3)); for (let y = y0; y < y0 + h; y++) skjut(y, dx, 0.02); }
    }
    g.putImageData(img, 0, 0);
  }

  // videobandspelarens och kamerans text ovanpå bilden (i full upplösning)
  overlay(o, cw, ch) {
    const u = ch / H, f = (px, b = true) => `${b ? 'bold ' : ''}${Math.round(px * u)}px "Courier New", Courier, monospace`, s = this.scene;
    o.textBaseline = 'top';
    const txt = (str, x, y, col = '#f4f1e8', px = 7.5, hoger = false) => {
      o.font = f(px); const w = o.measureText(str).width, xx = hoger ? x - w : x;
      o.fillStyle = 'rgba(0,0,0,0.55)'; o.fillText(str, xx + u * 0.7, y + u * 0.7); o.fillStyle = col; o.fillText(str, xx, y); return w;
    };
    const blink = Math.floor(performance.now() / 500) % 2;
    // vänster överkant: bandspelarens läge
    if (this.rew > 0) txt('◀◀ REW', 7 * u, 6 * u);
    else if (this.frozen) txt('❚❚ PAUSE', 7 * u, 6 * u);
    else if (this.playVisas > 0) txt('PLAY ▶', 7 * u, 6 * u);
    else if (KAMERA.has(s.s)) { if (blink) { o.fillStyle = '#ff2a2a'; o.beginPath(); o.arc(10.5 * u, 10 * u, 2.6 * u, 0, 7); o.fill(); } txt('REC', 15 * u, 6 * u); }
    else if (s.s === 'kontroll') txt('KESTREL · NET 2', 7 * u, 6 * u, '#b8c4cc', 6.5);
    else if (s.s === 'rum') txt('VOTE LINE · BURBANK', 7 * u, 6 * u, '#ffd1ec', 6.5);
    // höger överkant: bandets tidkod (TC-händelsen)
    if (this.tc) txt(this.tc, cw - 7 * u, 6 * u, '#f4f1e8', 6.5, true);
    // nederkant: kamerans datumstämpel (den klassiska orangea) och SP
    if (KAMERA.has(s.s) && this.datum) txt(this.datum, 7 * u, ch - 15 * u, '#ffb347', 7);
    txt('SP', cw - 7 * u, ch - 15 * u, '#f4f1e8', 6.5, true);
    // BRIGHTWAVE-loggan i hörnet när det är sänt material
    if (s.s === 'studio' || s.s === 'rum') {
      const x = cw - 38 * u, y = ch - 31 * u;
      o.globalAlpha = 0.85; o.fillStyle = '#ff4fb0'; o.beginPath(); o.arc(x, y, 6 * u, 0, 7); o.fill();
      o.strokeStyle = '#3ff0ff'; o.lineWidth = 1.2 * u; o.beginPath(); o.ellipse(x, y, 10 * u, 3 * u, -0.3, 0, 7); o.stroke();
      o.globalAlpha = 1; o.font = f(5.5); o.fillStyle = '#fff'; o.fillText('BW', x - 3.6 * u, y - 2.8 * u);
    }
    if (this.look === 'broadcast') { o.globalAlpha = 0.8; txt('BRIGHTWAVE · BROADCAST MASTER', 44 * u, 6.5 * u, '#ff9fd4', 5); o.globalAlpha = 1; }
    if (this.etikett) txt(this.etikett, cw / 2 - o.measureText(this.etikett).width / 2, ch - 15 * u, '#ffd1ec', 6.5);
  }
}
const HAND = new Set(['kabin', 'fonster', 'tom', 'kojer']);        // handkamera: gungar
const KAMERA = new Set(['kabin', 'fonster', 'bikt', 'ringar', 'tom', 'saturnus', 'kojer']);   // Elis kameror ombord: REC + datumstämpel

// ---------- var personerna står i varje scen (samma för ritningen och för LOG-trycken) ----------
function layout(s) {
  const folk = (s.folk || []).filter((w) => CREW[w] && CREW[w].seat);
  if (s.s === 'kabin' || s.s === 'tom') {
    const ovr = folk.filter((w) => w !== 'ELI'), eli = folk.includes('ELI'), x0 = 28, x1 = eli ? 184 : 212, n = ovr.length;
    const ut = ovr.map((w, i) => ({ who: w, x: n === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (n - 1), y: 63 + (i % 2) * 6, sc: 0.85, lang: w === 'MARCUS' ? 4 : w === 'DALE' ? 1 : 0 }));
    if (eli) ut.push({ who: 'ELI', x: 221, y: 70, sc: 1.2, kamera: true });
    return ut;
  }
  if (s.s === 'fonster') {
    const n = folk.length;
    return folk.map((w, i) => ({ who: w, x: n === 1 ? 168 : 66 + (i * 108) / Math.max(1, n - 1), y: 84 + (i % 2) * 4, sc: 1.1, siluett: true, lang: w === 'MARCUS' ? 4 : 0 }));
  }
  if (s.s === 'bikt') return folk.slice(0, 1).map((w) => ({ who: w, x: 120, y: 54, sc: 1.6, lang: 0 }));
  // kojerna: den förste står bredvid koj sex (nere till höger) och tar ett steg bakåt när draperiet dras; övriga längre in
  if (s.s === 'kojer') return folk.map((w, i) => ({ who: w, x: i ? 86 - (i - 1) * 44 : 138 - (s.dorr || 0) * 8, y: 72 + (i % 2) * 3, sc: 0.95, lang: w === 'MARCUS' ? 4 : w === 'DALE' ? 1 : 0 }));
  return [];
}

// ---------- personerna ----------
const DRAG = {
  DALE: { hy: '#d8a689', har: '#a7a7a2', bred: 1.15, frisyr: 'kort' },
  PRIYA: { hy: '#a8714f', har: '#15110f', bred: 0.9, frisyr: 'knut' },
  LENA: { hy: '#ebbd9f', har: '#8d6136', bred: 0.92, frisyr: 'rufsig' },
  MARCUS: { hy: '#6a4530', har: '#120d0b', bred: 1.25, frisyr: 'twists' },
  SAM: { hy: '#c28b63', har: '#140f0d', bred: 0.88, frisyr: 'flator' },
  ELI: { hy: '#e2b68e', har: '#151515', bred: 1, frisyr: 'mossa' },
};
const mork = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.round((n >> 16) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`; };

// x, y = huvudets mitt; sc = storlek. o: { rim, siluett, glomd, prat, kamera, t }
let STAT = null;
export function figur(g, who, x, y, sc, t, o = {}) {
  // glömd: personen ritas för sig och varje pixel byts mot grått brus – en form utan färg och utan ansikte
  if (o.glomd && !o.inre) {
    const w = Math.ceil(72 * sc), h = Math.ceil(84 * sc), oy = Math.ceil(16 * sc);
    STAT ||= document.createElement('canvas');
    if (STAT.width < w || STAT.height < h) { STAT.width = Math.max(STAT.width, w); STAT.height = Math.max(STAT.height, h); }
    const s = STAT.getContext('2d', { willReadFrequently: true }); s.clearRect(0, 0, STAT.width, STAT.height);
    figur(s, who, w / 2, oy, sc, t, { ...o, inre: true });
    const img = s.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { const v = 40 + Math.random() * 190; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() < 0.12 ? 0 : 235; }
    s.putImageData(img, 0, 0);
    const dx = Math.random() < 0.12 ? (Math.random() - 0.5) * 8 : 0;
    g.drawImage(STAT, 0, 0, w, h, Math.round(x - w / 2 + dx), Math.round(y - oy), w, h);
    return;
  }
  const D = DRAG[who] || DRAG.ELI, col = CREW[who]?.col || '#888', r = 8.5 * sc, bob = o.stilla ? 0 : Math.sin(t * 0.9 + x * 0.1) * 0.9 * sc;
  y += bob;
  g.save();
  const grå = o.inre ? (k) => `rgb(${Math.round(150 * k)},${Math.round(150 * k)},${Math.round(150 * k)})` : null;
  const tröja = grå ? grå(0.8) : o.siluett ? mork(col, 0.55) : col, tröjaM = grå ? grå(0.6) : mork(col, o.siluett ? 0.4 : 0.7);
  const hy = grå ? grå(0.95) : o.siluett ? mork(D.hy, 0.6) : D.hy, har = grå ? grå(0.45) : o.siluett ? mork(D.har.length === 7 ? D.har : '#222222', 0.8) : D.har;
  // kroppen: axlar och bröst
  const bw = 21 * sc * D.bred;
  g.fillStyle = tröja; g.beginPath(); g.ellipse(x, y + r + 12 * sc, bw, 11 * sc, 0, Math.PI, 0); g.fill();
  g.fillRect(x - bw, y + r + 12 * sc, bw * 2, 40 * sc);
  g.fillStyle = tröjaM; g.fillRect(x - bw, y + r + 22 * sc, bw * 0.25, 30 * sc); g.fillRect(x + bw * 0.75, y + r + 22 * sc, bw * 0.25, 30 * sc);
  // hals
  g.fillStyle = hy; g.fillRect(x - 3 * sc, y + r * 0.6, 6 * sc, 6 * sc);
  // hår bakom huvudet
  g.fillStyle = har;
  if (D.frisyr === 'rufsig') { g.beginPath(); g.ellipse(x, y + 3 * sc, r * 1.35, r * 1.45, 0, 0, 7); g.fill(); }
  if (D.frisyr === 'flator') { g.beginPath(); g.ellipse(x, y - 1 * sc, r * 1.12, r * 1.1, 0, 0, 7); g.fill(); g.fillRect(x - r * 1.05, y, 3 * sc, 20 * sc); g.fillRect(x + r * 1.05 - 3 * sc, y, 3 * sc, 20 * sc); }
  if (D.frisyr === 'knut') { g.beginPath(); g.arc(x, y - r * 1.05, r * 0.5, 0, 7); g.fill(); }
  // huvudet
  g.fillStyle = hy; g.beginPath(); g.ellipse(x, y, r * 0.88, r, 0, 0, 7); g.fill();
  if (o.rim && !o.glomd) { g.strokeStyle = o.rim; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke(); g.beginPath(); g.arc(x, y + r + 18 * sc, bw, -Math.PI * 0.95, -Math.PI * 0.6); g.stroke(); }
  // hår ovanpå
  g.fillStyle = har;
  if (D.frisyr === 'kort') { g.fillRect(x - r * 0.85, y - r * 1.05, r * 1.7, r * 0.55); }
  else if (D.frisyr === 'knut' || D.frisyr === 'flator') { g.beginPath(); g.ellipse(x, y - r * 0.5, r * 0.92, r * 0.62, 0, Math.PI, 0); g.fill(); }
  else if (D.frisyr === 'rufsig') { g.beginPath(); g.ellipse(x, y - r * 0.55, r, r * 0.6, 0, Math.PI, 0); g.fill(); if (!grå) { g.fillStyle = '#f2c43a'; g.fillRect(x + r * 0.6, y - r * 0.6, 4 * sc, 1); } }
  else if (D.frisyr === 'twists') { for (let k = -3; k <= 3; k++) { g.beginPath(); g.arc(x + k * r * 0.28, y - r * 0.85 - Math.abs(k % 2) * sc, r * 0.24, 0, 7); g.fill(); } }
  else if (D.frisyr === 'mossa') { g.fillRect(x - r * 0.95, y - r * 1.15, r * 1.9, r * 0.75); g.fillStyle = grå ? grå(0.35) : '#2a2a2a'; g.fillRect(x - r * 0.98, y - r * 0.5, r * 1.96, r * 0.22); }
  // ansiktet: ögon, mun (öppnas när personen pratar), Elis skägg, Daves klocka syns inte här
  if (!o.siluett && !o.glomd && sc > 0.6) {
    g.fillStyle = '#1a1210'; g.fillRect(Math.round(x - r * 0.38), Math.round(y - r * 0.05), Math.max(1, sc), Math.max(1, sc)); g.fillRect(Math.round(x + r * 0.28), Math.round(y - r * 0.05), Math.max(1, sc), Math.max(1, sc));
    if (who === 'ELI') { g.fillStyle = 'rgba(20,16,14,0.55)'; g.beginPath(); g.ellipse(x, y + r * 0.55, r * 0.6, r * 0.38, 0, 0, Math.PI); g.fill(); }
    const oppen = o.prat ? Math.abs(Math.sin(t * 11)) * 1.6 * sc : 0;
    g.fillStyle = '#5a2a22'; g.fillRect(Math.round(x - r * 0.2), Math.round(y + r * 0.45), Math.max(1, r * 0.4), Math.max(1, 0.6 * sc + oppen));
  }
  // Elis kamera framför ansiktet
  if (o.kamera) { g.fillStyle = grå ? grå(0.3) : '#1c1c20'; g.fillRect(x - r * 1.5, y - r * 0.2, r * 1.2, r * 0.9); g.fillStyle = grå ? grå(0.5) : '#3a3a44'; g.beginPath(); g.arc(x - r * 1.5, y + r * 0.25, r * 0.38, 0, 7); g.fill(); if (!grå && Math.floor(t * 2) % 2) { g.fillStyle = '#ff2a2a'; g.fillRect(x - r * 0.5, y - r * 0.1, 1, 1); } }
  // Priyas stetoskop, Sams anteckningar på handen syns inte i den här upplösningen
  if (who === 'PRIYA' && !o.siluett && !grå) { g.strokeStyle = '#c8ccd0'; g.lineWidth = 1; g.beginPath(); g.arc(x, y + r + 8 * sc, 7 * sc, 0.2, Math.PI - 0.2); g.stroke(); }
  g.restore();
}

// ---------- scenerna ----------
const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
function starfield(g, f, t, k = 1) { for (const [x, y, b] of f.stars) { g.fillStyle = `rgba(255,255,255,${(0.3 + b * 0.7) * k * (0.8 + 0.2 * Math.sin(t * 3 + x))})`; g.fillRect(x, y, 1, 1); } }
function folkRitas(g, s, t, f, extra = {}) {
  const lista = layout(s).sort((a, b) => a.y - b.y);
  // s6: LOOP 2,078 – ett ansikte för mycket: en grå, brusig gestalt längst bak som inte går att logga
  if (f.sjunde && lista.length) {
    const xs = lista.map((p) => p.x).sort((x, y) => x - y), mitt = xs.length > 1 ? (xs[Math.floor(xs.length / 2) - 1] + xs[Math.floor(xs.length / 2)]) / 2 : xs[0] + 30;
    const b = lista[0], fl = Math.sin(t * 1.7) > -0.35;
    if (fl) { g.save(); g.globalAlpha = 0.7; figur(g, 'ELI', mitt, b.y - (b.lang || 0) - 10 * b.sc, b.sc * 0.8, t, { glomd: true, stilla: f.frozen }); g.restore(); }
  }
  for (const p of lista) figur(g, p.who, p.x, p.y - (p.lang || 0), p.sc, t, { rim: p.siluett ? CREW[p.who].col : extra.rim, siluett: p.siluett, glomd: f.glomda.has(p.who), prat: f.speaker === p.who, kamera: p.kamera, stilla: f.frozen });
}

const SCENES = {
  black(g) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); },

  // BRIGHTWAVE-studion: lila och rosa, strålkastare som sveper, ring-loggan med en sexa, publiken i mörkret
  studio(g, s, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#22093e'); gr.addColorStop(0.6, '#5c1660'); gr.addColorStop(1, '#14061e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) {
      const a = Math.sin(t * 0.6 + i * 1.7) * 0.5, x0 = 30 + i * 60;
      g.fillStyle = i % 2 ? 'rgba(63,240,255,0.10)' : 'rgba(255,79,176,0.12)';
      g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + Math.sin(a) * 120 - 26, H); g.lineTo(x0 + Math.sin(a) * 120 + 26, H); g.fill();
    }
    // loggan: Saturnusring i neon med en sexa
    const cx = 150, cy = 48;
    g.strokeStyle = '#ff4fb0'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 44, 13, -0.2, 0, 7); g.stroke();
    g.fillStyle = '#3ff0ff'; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = '#22093e'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('6', cx, cy + 2);
    g.strokeStyle = '#ff4fb0'; g.beginPath(); g.ellipse(cx, cy, 44, 13, -0.2, 0.15, Math.PI - 0.4); g.stroke();
    g.fillStyle = '#ffd1ec'; g.font = 'bold 9px Arial, sans-serif'; g.fillText('SIX TO SATURN', cx, cy + 30);
    // golvet glänser
    g.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 98; y < H; y += 5) g.fillRect(0, y, W, 1);
    // värden vid podiet
    g.fillStyle = '#2a0f30'; g.fillRect(36, 78, 34, 30); g.fillStyle = '#ff4fb0'; g.fillRect(36, 78, 34, 3);
    const hy = 50 + Math.sin(t * 1.3) * 0.8;
    g.fillStyle = '#ff6fb5'; g.beginPath(); g.ellipse(53, hy + 22, 15, 10, 0, Math.PI, 0); g.fill(); g.fillRect(38, hy + 22, 30, 14);
    g.fillStyle = '#e9b99c'; g.beginPath(); g.arc(53, hy, 8, 0, 7); g.fill();
    g.fillStyle = '#f1d27a'; g.beginPath(); g.ellipse(53, hy - 3, 10, 7, 0, Math.PI, 0); g.fill(); g.fillRect(43, hy - 3, 4, 9); g.fillRect(59, hy - 3, 4, 9);
    g.fillStyle = '#222'; g.fillRect(61, hy + 8, 2, 6);
    // publiken
    for (let i = 0; i < 16; i++) { const x = i * 16 + 4, y = 124 + (i % 3) * 2 + Math.sin(t * 4 + i) * (s.jubel ? 2 : 0.6); g.fillStyle = '#0d0410'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillRect(x - 9, y + 4, 18, 10); }
  },

  // Kestrels flygledning: konsoler med gröna skärmar, väggskärmen med banan in mot Saturnus, flygledaren i headset
  kontroll(g, s, t) {
    g.fillStyle = '#0c1218'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#121c26'; g.fillRect(20, 6, 200, 52); g.strokeStyle = '#2a3a48'; g.strokeRect(20.5, 6.5, 200, 52);
    g.strokeStyle = 'rgba(120,220,160,0.6)'; g.beginPath(); g.ellipse(150, 32, 40, 14, 0, 0, 7); g.stroke();
    g.fillStyle = '#d9c79a'; g.beginPath(); g.arc(150, 32, 6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,190,90,0.8)'; g.beginPath(); g.moveTo(34, 50); g.quadraticCurveTo(80, 44, 110 + Math.sin(t) * 0.5, 36); g.stroke();
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ffbe5a' : '#7a5a2a'; g.fillRect(109, 35, 3, 3);
    g.fillStyle = 'rgba(120,220,160,0.7)'; for (let i = 0; i < 6; i++) g.fillRect(28, 12 + i * 5, 20 + ((i * 37) % 30), 1);
    for (let rad = 0; rad < 2; rad++) {
      const y = 70 + rad * 26;
      g.fillStyle = rad ? '#1a232c' : '#141c24'; g.fillRect(0, y, W, 14);
      for (let i = 0; i < 7; i++) { const on = Math.sin(t * (1.1 + i * 0.3) + i + rad) > -0.6; g.fillStyle = on ? (i % 3 ? 'rgba(110,220,150,0.8)' : 'rgba(255,190,90,0.8)') : '#20303a'; g.fillRect(8 + i * 33, y - 9, 22, 9); }
    }
    // operatörer vid konsolerna (statister)
    for (const [x, y] of [[40, 62], [176, 62], [92, 88]]) { g.fillStyle = '#1c2630'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillRect(x - 8, y + 4, 16, 8); }
    // flygledaren i förgrunden
    const x = 132, y = 88 + Math.sin(t * 0.8) * 0.7;
    g.fillStyle = '#e8e8e4'; g.beginPath(); g.ellipse(x, y + 26, 24, 12, 0, Math.PI, 0); g.fill(); g.fillRect(x - 24, y + 26, 48, 30);
    g.fillStyle = '#8a1f2a'; g.fillRect(x - 2, y + 15, 4, 20);
    g.fillStyle = '#d6a585'; g.beginPath(); g.ellipse(x, y, 9, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#7d7d78'; g.fillRect(x - 9, y - 2, 3, 6); g.fillRect(x + 6, y - 2, 3, 6);
    g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(x - 10, y + 2); g.lineTo(x - 4, y + 8); g.stroke();
  },

  // Meridians kabin: ljusa paneler från 2007, ribbor i taket, kojerna, ett litet fönster med stjärnor
  kabin(g, s, t, f) {
    const L = s.s === 'tom' ? 0.55 : 1, fl = Math.random() < 0.01 ? 0.75 : 1;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, rgb([96, 92, 82], L * fl)); gr.addColorStop(0.55, rgb([150, 142, 124], L * fl)); gr.addColorStop(1, rgb([70, 66, 60], L));
    g.fillStyle = gr; g.fillRect(-4, -4, W + 8, H + 8);
    g.strokeStyle = rgb([60, 58, 52], L); g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(W / 2, -70 + i * 7, 190, 95, 0, 0, Math.PI); g.stroke(); }
    // paneler och kojerna längs väggen
    for (let i = 0; i < 7; i++) { const x = 4 + i * 34; g.fillStyle = rgb([172, 164, 146], L * 0.92); g.fillRect(x, 30, 30, 34); g.strokeStyle = rgb([92, 88, 78], L); g.strokeRect(x + 0.5, 30.5, 30, 34); }
    g.fillStyle = rgb([62, 76, 96], L); for (let i = 0; i < 3; i++) g.fillRect(10 + i * 80, 68, 60, 8);
    // fönstret
    g.fillStyle = '#000'; g.beginPath(); g.arc(120, 22, 11, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(120, 22, 11, 0, 7); g.clip(); starfield(g, f, t, 0.8); saturnDisc(g, 124, 26, 6, 0.32, 0.9); g.restore();
    g.strokeStyle = rgb([200, 196, 184], L); g.lineWidth = 2; g.beginPath(); g.arc(120, 22, 12, 0, 7); g.stroke();
    // lysrör
    g.fillStyle = `rgba(255,250,235,${0.7 * L * fl})`; g.fillRect(40, 2, 50, 2); g.fillRect(150, 2, 50, 2);
    // ledstången och golvet
    g.fillStyle = rgb([210, 200, 170], L); g.fillRect(0, 80, W, 2);
    g.fillStyle = rgb([48, 46, 44], L); g.fillRect(-4, 112, W + 8, 30);
    folkRitas(g, s, t, f);
  },
  tom(g, s, t, f) { SCENES.kabin(g, { ...s, s: 'tom', folk: [] }, t, f); },

  // fönstret: Saturnus och ringarna fyller rutan, besättningen i motljus med färgad kant
  fonster(g, s, t, f) {
    g.fillStyle = '#2a2a2c'; g.fillRect(-4, -4, W + 8, H + 8);
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(120, 48, 92, 46, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.ellipse(120, 48, 92, 46, 0, 0, 7); g.clip();
    starfield(g, f, t, 0.7); saturnDisc(g, 132, 54, 30, 0.3, 1);
    if (s.storm !== false) { g.fillStyle = 'rgba(250,248,235,0.55)'; g.save(); g.beginPath(); g.arc(132, 54, 30, 0, 7); g.clip(); g.fillRect(100, 43 + Math.sin(t * 0.2), 64, 4); g.restore(); }
    // s2 – frost med handavtryck som räknar ner (rulle 9): s.frost = antal händer
    if (s.frost) { g.fillStyle = 'rgba(230,240,250,0.22)'; g.fillRect(28, 2, 184, 92); for (let i = 0; i < s.frost; i++) { const hx = 52 + i * 30, hy = 30 + (i % 2) * 14; g.fillStyle = 'rgba(8,10,16,0.55)'; g.fillRect(hx, hy, 9, 11); for (let k = 0; k < 4; k++) g.fillRect(hx + k * 2 + 1, hy - 5, 1, 5); g.fillRect(hx - 3, hy + 2, 3, 1); } }
    g.restore();
    g.strokeStyle = '#6a6a6e'; g.lineWidth = 5; g.beginPath(); g.ellipse(120, 48, 93, 47, 0, 0, 7); g.stroke();
    g.fillStyle = '#1d1d1f'; g.fillRect(-4, 100, W + 8, 40);
    folkRitas(g, s, t, f);
  },

  // biktbåset: rosa fåtölj, mörklila vägg med neonskylten DIARY, en person i taget nära kameran
  bikt(g, s, t, f) {
    const gr = g.createRadialGradient(120, 50, 10, 120, 60, 150); gr.addColorStop(0, '#4a1a52'); gr.addColorStop(1, '#0e0412');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,79,176,0.25)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 30, 0); g.lineTo(i * 30 - 20, H); g.stroke(); }
    g.fillStyle = Math.random() < 0.02 ? '#7a2a5a' : '#ff4fb0'; g.font = 'bold 11px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('DIARY', 12, 10);
    g.fillStyle = '#3ff0ff'; g.fillRect(12, 23, 34, 1);
    // fåtöljen
    g.fillStyle = '#b02a78'; g.beginPath(); g.ellipse(120, 52, 46, 50, 0, Math.PI, 0); g.fill(); g.fillRect(74, 52, 92, 60);
    g.fillStyle = '#8a1f5e'; g.fillRect(64, 72, 22, 50); g.fillRect(154, 72, 22, 50);
    g.fillStyle = '#c63a8c'; g.fillRect(84, 100, 72, 14);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(120, 60, 30, 34, 0, 0, 7); g.fill();
    folkRitas(g, s, t, f);
  },

  // kojerna: sex kojer i två våningar längs väggen, draperier, muggstället med sex muggar. Koj sex (nere till höger) är
  // «förråd»: draperiet dras undan med s.dorr (0–1) och bakom ligger en bäddad säng med något skrivet på kudden.
  kojer(g, s, t, f) {
    const fl = Math.random() < 0.012 ? 0.75 : 1, k = Math.max(0, Math.min(1, s.dorr || 0));
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, rgb([88, 84, 76], fl)); gr.addColorStop(0.6, rgb([132, 124, 108], fl)); gr.addColorStop(1, rgb([60, 56, 52]));
    g.fillStyle = gr; g.fillRect(-4, -4, W + 8, H + 8);
    // muggstället: sex muggar, en av dem oanvänd
    g.fillStyle = rgb([70, 66, 60]); g.fillRect(8, 12, 50, 2);
    ['#e8c27a', '#8fd3c8', '#ff9e7a', '#ffcf4a', '#9ec3ff', '#d0d0d0'].forEach((c, i) => { g.fillStyle = c; g.fillRect(10 + i * 8, 5, 5, 7); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(15 + i * 8, 7, 1, 3); });
    // kojerna
    const KX = [70, 128, 186], KY = [8, 46];
    for (let rad = 0; rad < 2; rad++) for (let i = 0; i < 3; i++) {
      const x = KX[i] - 26, y = KY[rad], nr = rad * 3 + i + 1;
      g.fillStyle = rgb([176, 168, 150]); g.fillRect(x - 3, y - 2, 58, 36);
      g.fillStyle = rgb([34, 32, 36]); g.fillRect(x, y, 52, 31);
      g.fillStyle = rgb([200, 196, 184]); g.fillRect(x + 2, y + 22, 48, 6);   // madrassen
      if (nr < 6) {
        // använda kojer: skrynklig filt, en kudde, draperiet halvt draget
        g.fillStyle = ['#6a7aa0', '#8a6a5a', '#5a7a6a', '#7a5a80', '#7a7a5a'][nr - 1]; g.fillRect(x + 14, y + 18, 36, 7); g.fillRect(x + 20, y + 15, 14, 4);
        g.fillStyle = '#e8e4da'; g.fillRect(x + 4, y + 17, 10, 5);
        g.fillStyle = rgb([92, 104, 128]); g.fillRect(x, y, 14 + (nr * 7) % 12, 31);
      } else {
        // koj sex: bäddad med sjukhushörn, kudden med text i blått bläck
        g.fillStyle = '#d8d4cc'; g.fillRect(x + 14, y + 19, 36, 6); g.fillStyle = '#b8b4ac'; g.fillRect(x + 14, y + 19, 36, 1);
        g.fillStyle = '#f2efe6'; g.fillRect(x + 3, y + 15, 12, 8);
        g.fillStyle = '#2a3a9a'; for (let l = 0; l < 3; l++) g.fillRect(x + 4, y + 16 + l * 2, 4 + ((l * 5) % 7), 1);
        // draperiet: täcker allt när dorr = 0
        const dw = Math.round(52 * (1 - k));
        g.fillStyle = rgb([92, 104, 128]); g.fillRect(x + 52 - dw, y, dw, 31);
        g.fillStyle = rgb([70, 80, 100]); for (let v = x + 52 - dw + 3; v < x + 52; v += 6) g.fillRect(v, y, 1, 31);
      }
      g.fillStyle = rgb([60, 58, 52]); g.font = 'bold 5px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(String(nr), x + 46, y + 1);
    }
    g.fillStyle = `rgba(255,250,235,${0.6 * fl})`; g.fillRect(60, 1, 120, 1);
    g.fillStyle = rgb([48, 46, 44]); g.fillRect(-4, 112, W + 8, 30);
    folkRitas(g, s, t, f);
  },

  // ringplanet utifrån: ringarna från kanten som ett tunt ljust band, gruset susar förbi, ekrarna på ringarna
  ringar(g, s, t, f) {
    starfield(g, f, t);
    saturnDisc(g, 40, 150, 120, 0.06, 0.9);
    const y = 70 + Math.sin(t * 0.2) * 2;
    const gr = g.createLinearGradient(0, y - 5, 0, y + 5); gr.addColorStop(0, 'rgba(217,199,154,0)'); gr.addColorStop(0.5, 'rgba(240,226,190,0.95)'); gr.addColorStop(1, 'rgba(217,199,154,0)');
    g.fillStyle = gr; g.fillRect(0, y - 5, W, 10);
    // ekrarna: mörka streck som vrider sig med planeten
    for (let i = 0; i < 6; i++) { const x = (i * 47 + t * 6) % (W + 40) - 20; g.fillStyle = 'rgba(40,30,20,0.55)'; g.fillRect(x, y - 4, 5, 8); }
    // gruset
    for (let i = 0; i < 40; i++) { const k = ((i * 0.137 + t * (0.6 + (i % 5) * 0.2)) % 1), x = W - k * (W + 40), yy = (i * 53) % H; g.fillStyle = `rgba(230,220,200,${0.3 + (i % 3) * 0.2})`; g.fillRect(x, yy, 2 + (i % 3) * 2, 1); }
    // Meridian, liten, på väg genom planet
    const mx = 150 + Math.sin(t * 0.1) * 4, my = y - 18;
    g.fillStyle = '#d8d8d4'; g.fillRect(mx, my, 14, 3); g.fillRect(mx + 3, my - 3, 2, 9); g.fillRect(mx - 6, my + 1, 6, 1);
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a2a' : '#5a1a12'; g.fillRect(mx + 14, my + 1, 1, 1);
  },

  // startskärmen: Saturnus med den vita stormen som slingrar sig runt planeten, Meridian på väg in
  saturnus(g, s, t, f) {
    starfield(g, f, t);
    const cx = 132, cy = 70, r = 40;
    saturnDisc(g, cx, cy, r, 0.3, 1);
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    g.fillStyle = 'rgba(252,250,238,0.7)'; for (let x = cx - r; x < cx + r; x += 2) g.fillRect(x, cy - 14 + Math.sin(x * 0.3 + t * 0.6) * 1.5, 2, 4);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(cx - 6 + ((t * 3) % (r * 2)) - r + 6, cy - 15, 5, 5);
    g.restore();
    const mx = 30 + ((t * 4) % 60), my = 104 - ((t * 4) % 60) * 0.3;
    g.fillStyle = '#d8d8d4'; g.fillRect(mx, my, 9, 2); g.fillRect(mx + 2, my - 2, 1, 6);
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a2a' : '#5a1a12'; g.fillRect(mx + 9, my, 1, 1);
  },

  // s2 – Enceladus förbiflygning: den vita månen med isgejsrar som pulserar, Saturnus stor i bakgrunden
  enceladus(g, s, t, f) {
    starfield(g, f, t);
    saturnDisc(g, 205, 30, 70, 0.28, 0.55);
    const cx = 92, cy = 118, r = 64;
    g.fillStyle = '#dfe7ec'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = '#b9c8d2'; for (let i = 0; i < 4; i++) g.fillRect(cx - 40 + i * 22, cy - r + 14 + i * 3, 14, 1);
    const p = 0.55 + 0.45 * Math.sin(t * 2.2) * Math.sin(t * 0.7 + 1);
    for (let j = 0; j < 4; j++) { const x = cx - 30 + j * 20, hh = 40 + 30 * p; g.fillStyle = `rgba(220,240,255,${0.18 + 0.25 * p})`; g.beginPath(); g.moveTo(x - 2, cy - r + 6); g.lineTo(x - 10 - 6 * p, cy - r + 6 - hh); g.lineTo(x + 10 + 6 * p, cy - r + 6 - hh); g.lineTo(x + 2, cy - r + 6); g.fill(); }
    const mx = 170 - ((t * 5) % 90), my = 64;
    g.fillStyle = '#d8d8d4'; g.fillRect(mx, my, 12, 3); g.fillRect(mx + 3, my - 3, 2, 9);
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a2a' : '#5a1a12'; g.fillRect(mx + 12, my + 1, 1, 1);
  },
  // s2 – nordpolen ovanifrån: sexhörningen, en storm med sex raka sidor, som ett rum byggt för sex
  pol(g, s, t, f) {
    starfield(g, f, t, 0.5);
    const cx = 120, cy = 70, R = 62;
    g.fillStyle = '#c8b27a'; g.beginPath(); g.arc(cx, cy, R + 14, 0, 7); g.fill();
    g.fillStyle = '#a99460'; g.beginPath(); g.arc(cx, cy, R + 4, 0, 7); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(t * 0.03);
    g.fillStyle = '#4a6a8a'; g.beginPath(); for (let i = 0; i < 6; i++) { const v = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](R * 0.8 * Math.cos(v), R * 0.8 * Math.sin(v)); } g.closePath(); g.fill();
    g.strokeStyle = 'rgba(244,241,232,0.5)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#2a3a55'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
    g.restore();
  },

  // röstlinjen i Burbank: rader av telefoner med blinkande lampor, operatörer i headset, streck på tavlan
  rum(g, s, t) {
    g.fillStyle = '#1e1024'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2c1838'; g.fillRect(0, 0, W, 44);
    g.fillStyle = '#e8e4da'; g.fillRect(150, 6, 80, 32);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const x0 = 156 + i * 12; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 2, 12); g.lineTo(x0 + k * 2, 22); g.stroke(); } g.beginPath(); g.moveTo(x0 - 1, 20); g.lineTo(x0 + 8, 13); g.stroke(); }
    g.fillStyle = '#ff4fb0'; g.font = 'bold 9px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('VOTE', 12, 12); g.fillStyle = '#3ff0ff'; g.fillText('NOW', 44, 12);
    for (let rad = 0; rad < 3; rad++) {
      const y = 56 + rad * 26;
      g.fillStyle = '#3a2440'; g.fillRect(0, y + 10, W, 8);
      for (let i = 0; i < 6; i++) {
        const x = 14 + i * 38 + rad * 6, ring = Math.sin(t * 9 + i * 2.1 + rad) > 0.2 && Math.sin(t * 0.7 + i + rad * 2) > -0.2;
        g.fillStyle = '#111'; g.fillRect(x, y + 5, 12, 6); g.fillStyle = ring ? '#ff3030' : '#401010'; g.fillRect(x + 10, y + 5, 2, 2);
        if ((i + rad) % 2 === 0) { const hy = y - 2 + Math.sin(t + i) * 0.5; g.fillStyle = '#4a3550'; g.beginPath(); g.arc(x + 20, hy, 5, 0, 7); g.fill(); g.fillRect(x + 13, hy + 4, 14, 8); g.strokeStyle = '#111'; g.beginPath(); g.arc(x + 20, hy, 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      }
    }
  },
};

// ---------- porträtt till CREW-skärmen: personen nära, dither och brus ----------
export function portratt(cv, who, glomd = false, t = 0) {
  const N = 48, lo = document.createElement('canvas'); lo.width = N; lo.height = N; const g = lo.getContext('2d');
  const col = CREW[who]?.col || '#888';
  const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, glomd ? '#333' : mork(col, 0.35)); gr.addColorStop(1, '#0b0a12');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  figur(g, who, 24, 22, 1.35, t, { glomd, stilla: true });
  if (glomd) { const img = g.getImageData(0, 0, N, N), d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 200; d[i] = d[i + 1] = d[i + 2] = (d[i] + v) / 2; } g.putImageData(img, 0, 0); }
  dither(g, N);
  const o = cv.getContext('2d'); cv.width = N * 3; cv.height = N * 3; o.imageSmoothingEnabled = false; o.drawImage(lo, 0, 0, N * 3, N * 3);
  o.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < N * 3; y += 4) o.fillRect(0, y, N * 3, 1.5);
}

// ---------- Tallyns kort på CREW-skärmen (E2): inget ansikte, bara brus och streck i femgrupper ----------
export function tallyPortratt(cv, t = 0) {
  const N = 48, lo = document.createElement('canvas'); lo.width = N; lo.height = N; const g = lo.getContext('2d');
  const img = g.createImageData(N, N), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 20 + Math.random() * 120; d[i] = v; d[i + 1] = v; d[i + 2] = v + 10; d[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = '#f4f1e8'; g.lineWidth = 1;
  for (let grp = 0; grp < 6; grp++) {
    const x0 = 4 + (grp % 3) * 15, y0 = 8 + Math.floor(grp / 3) * 20;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 3 + 0.5, y0); g.lineTo(x0 + k * 3 + 0.5 + Math.sin(t + grp + k) * 0.4, y0 + 12); g.stroke(); }
    g.beginPath(); g.moveTo(x0 - 1, y0 + 10); g.lineTo(x0 + 11, y0 + 2); g.stroke();
  }
  dither(g, N);
  const o = cv.getContext('2d'); cv.width = N * 3; cv.height = N * 3; o.imageSmoothingEnabled = false; o.drawImage(lo, 0, 0, N * 3, N * 3);
  o.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < N * 3; y += 4) o.fillRect(0, y, N * 3, 1.5);
}

// ---------- Saturnus med ringar (startskärmen och appikonen ritar samma) ----------
export function saturnDisc(g, cx, cy, r, tilt = 0.32, ljus = 1) {
  const ring = (fram) => {
    for (const [rr, f, a] of [[2.25, '#8a7a5c', 0.55], [1.95, '#d9c79a', 0.9], [1.6, '#b9a06e', 0.75]]) {
      g.save(); g.translate(cx, cy); g.rotate(-0.38); g.scale(1, Math.max(0.02, tilt));
      g.beginPath(); g.arc(0, 0, r * rr, fram ? 0 : Math.PI, fram ? Math.PI : Math.PI * 2);
      g.strokeStyle = f; g.globalAlpha = a * ljus; g.lineWidth = r * 0.22; g.stroke(); g.restore();
    }
  };
  ring(false);
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  const band = ['#e8d6a6', '#cdb27a', '#e2cc96', '#b8955e', '#d8c08a', '#a8854f', '#e6d4a2'];
  for (let i = 0; i < band.length; i++) { g.fillStyle = band[i]; g.globalAlpha = ljus; g.fillRect(cx - r, cy - r + (i * 2 * r) / band.length, 2 * r, (2 * r) / band.length + 1); }
  const s = g.createRadialGradient(cx - r * 0.45, cy - r * 0.4, r * 0.2, cx, cy, r * 1.15);
  s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.85)');
  g.globalAlpha = 1; g.fillStyle = s; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.restore();
  ring(true);
  g.globalAlpha = 1;
}

// Bayer-dither + få nivåer, som kamerabilden
export function dither(g, N, M = N) {
  const img = g.getImageData(0, 0, N, M), d = img.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, t = ((B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) / 5;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(Math.min(1, Math.max(0, d[i + c] / 255 + t)) * 4) / 4 * 255;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

export function stjarnor(g, N, M = N, n = 60, frö = 7) {
  let s = frö; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(Math.floor(r() * N), Math.floor(r() * M), 1, 1); }
}
