// Restaureringen före varje rulle (puzzle i story.js). Byggda för en tumme på en telefon: stora reglage, tryck och gnugg.
//   timecode – rulle 1: dra ljudspåret tills smällen i bild och pipet i ljudet ligger i synk (drift = var målet ligger)
//   occult   – rulle 2: en stjärna blinkar bakom ringarna i morse; läs bokstäverna (svaret = word)
//   clean    – rulle 3: gnugga bort bruset från rutan tills stolen syns, säg vem som sitter där (who)
//   tally    – rulle 4: räkna strecken på röstkortet (marks), inte det BRIGHTWAVE säger (callers)
//   headcount – rulle 5: räkna personerna i tagning ett och två (takes = [6, 5]); räknaren i hörnet ljuger (corner)
//   splice   – rulle 6: byt plats på rutorna ur kojscenen tills de går i ordning (frames)
//   drift    – rulle 7: tryck på stormens huvud i tre foton (head, tail = longituder), räkna ut dagen då det når svansen
//   tune     – rulle 8: promofiltret + ratten tills bandet under promon tickar i streck (khz, filter), håll kvar
// Rulle 5–8 är lite svårare och har hjälp så att ingen fastnar: ledtrådar efter fel (eller tid) och till sist
// «SKIP · ROUGH CUT» som klipper in rullen ändå.
// mountPuzzle(root, def, { onSolve, onFail, reelNr, namn }) → { stop(), solve() }   namn(who) = namnet som det syns (glömd → ▒▒▒)
// onSolve({ fel, hoppat, exakt }): antal fel, om spelaren hoppade över, exakt = perfekt (TIMECODE på 00 rutor)
import * as A from './audio.js';
import { t } from './i18n.js';
import { saturnDisc, figur, Feed } from './feed.js';
import { SIX } from './story.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const tid = () => performance.now() / 1000;
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

export function mountPuzzle(root, def, { onSolve, onFail, reelNr, namn = (w) => w, rubrik = null }) {
  root.innerHTML = '';
  const head = el('div', 'pz-head', `<div class="pz-title">${rubrik || t('RESTORE · REEL {0}', String(reelNr).padStart(2, '0'))}</div><div class="pz-name"></div><div class="pz-sub"></div>`);
  root.append(head);
  const sub = head.querySelector('.pz-sub'), nm = head.querySelector('.pz-name');
  const api = { stop() {}, solve: () => done() };
  let solved = false, nFel = 0, hj = null;
  const done = (o = {}) => { if (solved) return; solved = true; api.stop(); hj?.stopp(); A.stopTone(); A.setStatic(0); A.klar(); root.classList.add('pz-ok'); onSolve({ fel: nFel, hoppat: !!o.hoppat, exakt: !!o.exakt }); };
  const fail = () => { nFel++; A.fel(); onFail && onFail(); hj?.fel(); };
  const hjalp = (ledtradar, o) => (hj = hjalpare(root, ledtradar, done, { ...o, nr: reelNr }));
  const F = { timecode, occult, clean, tally, headcount, splice, drift, tune, plume, spokes, hexagon, rewind }[def.type];
  if (F) F(root, def, { sub, nm, done, api, fail, namn, hjalp });
  else { sub.textContent = '…'; setTimeout(done, 400); }
  return api;
}

function canvasBox(root, h = 0.5, cls = '') {
  const wrap = el('div', 'pz-canvas ' + cls); const cv = el('canvas'); wrap.append(cv); root.append(wrap);
  const fit = () => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(10, r.width * dpr); cv.height = Math.max(10, r.width * h * dpr); cv.style.height = r.width * h + 'px'; };
  fit(); return { cv, ctx: cv.getContext('2d'), fit, wrap };
}
function meter(root, label) { const m = el('div', 'pz-meter', `<div></div><span>${label}</span>`); root.append(m); return { m, set: (k, on) => { m.firstChild.style.width = Math.max(0, Math.min(1, k)) * 100 + '%'; m.classList.toggle('on', !!on); }, label: (s) => { m.lastChild.textContent = s; } }; }

// ---------- TIMECODE: bild och ljud i synk ----------
// Överst bildspåret: rutor där klappan slår ihop i en vit ruta. Under ljudspåret: vågformen med smällen. Spelaren drar
// ljudspåret (eller reglaget) tills smällen ligger under den vita rutan. Varje varv blinkar bilden och pipet hörs – när
// de kommer samtidigt är spåren i synk. Håll det i synk en stund så låser bandet.
function timecode(root, def, { sub, nm, done, api, hjalp }) {
  nm.textContent = t('A/V SYNC');
  sub.innerHTML = def.tutorial
    ? t('The reel has drifted: the sound comes late. <b>Drag the sound track</b> until the bang lines up with the white flash frame. Then leave it there until SYNC LOCK fills.')
    : t('Line up the bang with the flash frame and leave it there until SYNC LOCK fills.');
  const { cv, ctx, wrap } = canvasBox(root, 0.62);
  const m = meter(root, t('SYNC LOCK'));
  const rad = el('label', 'pz-slider', `<span>◀ ${t('SOUND')} ▶</span>`); const inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 1000;
  const mal = def.drift, start = mal > 0.5 ? mal - 0.34 : mal + 0.34;
  inp.value = Math.round(start * 1000); rad.append(inp); root.append(rad);
  if (def.tutorial) { const hand = el('div', 'pz-hint', `<span>☝</span> ${t('drag')}`); wrap.append(hand); inp.addEventListener('input', () => hand.remove(), { once: true }); }
  // hjälpen (rapporten 17 dec, u2): rulle 1–4 hade ingen, och 25 % av de nya spelarna slutade här
  hjalp([t('The tall spike in the sound track is the bang. Slide it right until it sits under the white CLAP frame.'), t('Watch OFFSET under the picture: get it to 00 FRAMES, then let go and wait for SYNC LOCK.')], { sek: 50, ledSek: [20, 34] });
  let val = start, lock = 0, run = true, last = tid(), fas = 0, dra = null;
  inp.oninput = () => { val = inp.value / 1000; };
  // dra direkt på ljudspåret i bilden
  cv.addEventListener('pointerdown', (e) => { dra = { x: e.clientX, v: val }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!dra) return; const w = cv.getBoundingClientRect().width; val = Math.max(0, Math.min(1, dra.v - (e.clientX - dra.x) / w)); inp.value = Math.round(val * 1000); });
  cv.addEventListener('pointerup', () => { dra = null; });
  const loop = () => {
    if (!run) return;
    const n = tid(), dt = Math.min(0.1, n - last); last = n;
    const fel = val - mal, inne = Math.abs(fel) < def.tol;
    lock = Math.max(0, Math.min(1, lock + (inne ? dt / 1.2 : -dt / 0.6))); m.set(lock, inne);
    // varvet: bilden blinkar vid fas 0, pipet kommer fel * 1,4 s senare (eller tidigare)
    const P = 1.6, gammal = fas; fas = (fas + dt) % P;
    const pipVid = ((fel * 1.4) % P + P) % P;
    const korsar = gammal <= fas ? gammal < pipVid && pipVid <= fas : pipVid > gammal || pipVid <= fas;
    if (korsar) { A.pip(330, 0.07, 0.12, 'square'); A.pip(160, 0.12, 0.1, 'sine'); }
    const w = cv.width, h = cv.height, mid = w / 2, fw = w / 9;
    ctx.fillStyle = '#0b0a12'; ctx.fillRect(0, 0, w, h);
    // bildspåret: nio rutor, klappan i mitten
    const by = h * 0.08, bh = h * 0.38;
    for (let i = -1; i < 10; i++) {
      const x = i * fw, k = i - 4; ctx.fillStyle = '#1c1826'; ctx.fillRect(x + 2, by, fw - 4, bh);
      ctx.fillStyle = '#0b0a12'; for (let p = 0; p < 4; p++) { ctx.fillRect(x + fw * 0.15 + p * fw * 0.2, by - h * 0.05, fw * 0.1, h * 0.035); ctx.fillRect(x + fw * 0.15 + p * fw * 0.2, by + bh + h * 0.015, fw * 0.1, h * 0.035); }
      if (k === 0) { ctx.fillStyle = fas < 0.12 ? '#ffffff' : '#e8e4da'; ctx.fillRect(x + 4, by + 3, fw - 8, bh - 6); ctx.fillStyle = '#ff4fb0'; ctx.font = `bold ${Math.round(fw * 0.22)}px Arial`; ctx.textAlign = 'center'; ctx.fillText('CLAP', x + fw / 2, by + bh * 0.58); }
      else { const vinkel = Math.min(0.9, Math.abs(k) * 0.25); ctx.save(); ctx.translate(x + fw * 0.25, by + bh * 0.35); ctx.fillStyle = '#e8e4da'; ctx.fillRect(0, 0, fw * 0.5, bh * 0.35); ctx.rotate(-vinkel); ctx.fillStyle = '#ff4fb0'; ctx.fillRect(0, -bh * 0.12, fw * 0.5, bh * 0.1); ctx.restore(); }
    }
    // ljudspåret: vågform med smällen, förskjuten med val
    const ay = h * 0.6, ah = h * 0.32, dx = (val - mal) * w * 0.75;
    ctx.fillStyle = '#12101c'; ctx.fillRect(0, ay, w, ah);
    ctx.strokeStyle = inne ? '#8ff0a4' : '#3ff0ff'; ctx.lineWidth = Math.max(1, w / 260); ctx.beginPath();
    for (let x = 0; x <= w; x += 2) { const d = Math.abs(x - (mid + dx)), spik = Math.exp(-(d * d) / (w * w * 0.0006)); const y = (Math.sin(x * 0.21) * 0.08 + Math.sin(x * 0.047) * 0.06 + (Math.random() - 0.5) * 0.08) * (1 - spik) + spik * (x % 4 ? 0.9 : -0.9); ctx[x ? 'lineTo' : 'moveTo'](x, ay + ah / 2 - y * ah * 0.45); }
    ctx.stroke();
    // m4: ett svagt spöke under CLAP visar var smällen ska sitta (bara på första rullen)
    if (def.tutorial && !inne) { ctx.save(); ctx.setLineDash([w / 120, w / 120]); ctx.strokeStyle = 'rgba(244,241,232,0.28)'; ctx.lineWidth = Math.max(1, w / 300); ctx.beginPath(); ctx.moveTo(mid - fw * 0.35, ay + ah / 2); ctx.lineTo(mid, ay + ah * 0.06); ctx.lineTo(mid + fw * 0.35, ay + ah / 2); ctx.lineTo(mid, ay + ah * 0.94); ctx.closePath(); ctx.stroke(); ctx.restore(); }
    // spelhuvudet
    ctx.fillStyle = inne ? 'rgba(143,240,164,0.9)' : 'rgba(255,79,176,0.9)'; ctx.fillRect(mid - 1, by - 2, 2, ay + ah - by + 4);
    ctx.fillStyle = '#f4f1e8'; ctx.font = `bold ${Math.round(w / 34)}px "Courier New", monospace`; ctx.textAlign = 'left';
    ctx.fillText(`${t('OFFSET')} ${fel >= 0 ? '+' : '−'}${String(Math.round(Math.abs(fel) * 30)).padStart(2, '0')} ${t('FRAMES')}`, w * 0.03, ay + ah + h * 0.065);
    A.setStatic(0.1 + Math.min(1, Math.abs(fel) * 3) * 0.3, 0.1);
    if (lock >= 1) { run = false; done({ exakt: Math.round(Math.abs(fel) * 30) === 0 }); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- OCCULT: stjärnan bakom ringarna blinkar i morse ----------
const MORSE = { S: '...', I: '..', X: '-..-', H: '....', E: '.', T: '-', O: '---', A: '.-', N: '-.', M: '--' };
function occult(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('STAR BEHIND THE RINGS');
  sub.innerHTML = t('A star blinks behind the rings: short and long flashes, a pause between letters. Read the {0} letters and tap them in.', def.word.length);
  const { cv, ctx } = canvasBox(root, 0.56);
  // tidslinjen: prick = 0,25 s, streck = 0,75 s, 0,25 s mellan tecken, 1 s mellan bokstäver, 2,2 s innan det börjar om
  const pulser = []; let x = 0.6;
  for (const ch of def.word) { for (const s of MORSE[ch]) { const d = s === '.' ? 0.25 : 0.75; pulser.push([x, x + d]); x += d + 0.25; } x += 0.9; }
  const varv = x + 1.6;
  const kort = el('div', 'pz-morse'); kort.innerHTML = ['S', 'H', 'I', 'E', 'X', 'T', 'O', 'A'].map((c) => `<span><b>${c}</b>${MORSE[c].replace(/\./g, '·').replace(/-/g, '−')}</span>`).join('');
  root.append(kort);
  const svar = el('div', 'pz-slots'); root.append(svar);
  const knappar = el('div', 'pz-letters'); root.append(knappar);
  let skrivet = '';
  const rita = () => { svar.innerHTML = [...def.word].map((_, i) => `<span class="${i < skrivet.length ? 'on' : i === skrivet.length ? 'nu' : ''}">${skrivet[i] || '_'}</span>`).join(''); };
  rita();
  for (const c of ['S', 'H', 'I', 'E', 'X', 'T', 'O', 'A']) {
    const b = el('button', 'pz-key', c);
    b.onclick = () => {
      A.knapp(); skrivet += c; rita();
      if (skrivet.length < def.word.length) return;
      if (skrivet === def.word) { run = false; setTimeout(done, 350); }
      else { fail(); svar.classList.add('bad'); setTimeout(() => { skrivet = ''; svar.classList.remove('bad'); rita(); }, 700); }
    };
    knappar.append(b);
  }
  hjalp([t('Count the flashes in one group. Three short flashes, then a pause = S.'), t('Two short flashes = I. Long, short, short, long = X.'), t('The word is a number. It is how many people the show sent.')], { sek: 60, fel: 3, ledSek: [30], fore: knappar, visa: (i) => { if (i >= 1) ledLys = true; } });
  const bort = el('button', 'pz-key pz-back', '⌫'); bort.onclick = () => { A.knapp(); skrivet = skrivet.slice(0, -1); rita(); }; knappar.append(bort);
  let run = true, t0 = tid(), var0 = false, ledLys = false;
  const ljuskurva = [];
  // vilken bokstav som blinkar just nu (för att tända dess tangent efter andra ledtråden)
  const bokstavVid = (nu) => { let x0 = 0.6; for (const ch of def.word) { let x1 = x0; for (const s of MORSE[ch]) x1 += (s === '.' ? 0.25 : 0.75) + 0.25; if (nu >= x0 - 0.3 && nu < x1 + 0.4) return ch; x0 = x1 + 0.9; } return ''; };
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height, nu = (tid() - t0) % varv, pa = pulser.some(([a, b]) => nu >= a && nu < b);
    if (pa !== var0) { if (pa) A.setTone(true, 880, 0.035); else A.setTone(false); var0 = pa; }
    if (ledLys) { const ch = bokstavVid(nu); knappar.querySelectorAll('.pz-key').forEach((b) => b.classList.toggle('lys', b.textContent === ch)); }
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + ((i * 37) % 10) / 14})`; ctx.fillRect((i * 97) % w, (i * 53) % (h * 0.7), 1.5, 1.5); }
    // ringarna snett framifrån, planeten åt vänster
    saturnDisc(ctx, w * 0.2, h * 0.42, h * 0.22, 0.2, 0.9);
    // ringarna i förgrunden: tunna band med Cassinidelningen, stjärnan lyser igenom
    [[0.36, 0.012, 0.3], [0.375, 0.02, 0.5], [0.4, 0.008, 0.15], [0.412, 0.025, 0.55], [0.442, 0.012, 0.35], [0.46, 0.006, 0.2]].forEach(([y0, hh, a]) => { ctx.fillStyle = `rgba(217,199,154,${a})`; ctx.fillRect(0, h * y0, w, Math.max(1, h * hh)); });
    // stjärnan bakom ringen
    const sx = w * 0.68, sy = h * 0.42, gl = pa ? 1 : 0.06;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 0.18); rg.addColorStop(0, `rgba(255,255,240,${gl})`); rg.addColorStop(0.2, `rgba(180,230,255,${gl * 0.6})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(sx - h * 0.2, sy - h * 0.2, h * 0.4, h * 0.4);
    ctx.fillStyle = pa ? '#ffffff' : '#334'; ctx.fillRect(sx - 2, sy - 2, 4, 4);
    // ljuskurvan nedtill (det spelaren kan läsa av i lugn och ro)
    ljuskurva.push(pa ? 1 : 0); if (ljuskurva.length > 360) ljuskurva.shift();
    const ky = h * 0.93, kh = h * 0.18;
    ctx.fillStyle = '#12101c'; ctx.fillRect(0, ky - kh, w, kh + 2);
    ctx.strokeStyle = '#3ff0ff'; ctx.lineWidth = Math.max(1.5, w / 260); ctx.beginPath();
    ljuskurva.forEach((v, i) => { const xx = w - (ljuskurva.length - i) * (w / 360); ctx[i ? 'lineTo' : 'moveTo'](xx, ky - 3 - v * (kh - 8)); });
    ctx.stroke();
    ctx.fillStyle = '#7d7890'; ctx.font = `${Math.round(w / 40)}px "Courier New", monospace`; ctx.textAlign = 'left'; ctx.fillText(t('LIGHT CURVE'), 6, ky - kh + w / 36);
    A.setStatic(0.08, 0.2);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setTone(false); A.setStatic(0); };
}

// ---------- CLEAN: gnugga bort bruset ----------
function clean(root, def, { sub, nm, done, api, fail, namn, hjalp }) {
  nm.textContent = t('DIARY ROOM · LAST FRAME');
  sub.innerHTML = t('The last frame is buried in noise. <b>Rub the picture</b> to clean it until you can see who is in the chair.');
  const { cv, ctx } = canvasBox(root, 0.75, 'pz-rub');
  const m = meter(root, t('CLEANED'));
  const C = 32, R = 24, rensat = new Float32Array(C * R);
  // bilden under bruset: biktbåset med personen i stolen
  const N = 120, M = 90, lo = document.createElement('canvas'); lo.width = N; lo.height = M; const g = lo.getContext('2d');
  const gr = g.createRadialGradient(60, 40, 5, 60, 45, 90); gr.addColorStop(0, '#4a1a52'); gr.addColorStop(1, '#0e0412'); g.fillStyle = gr; g.fillRect(0, 0, N, M);
  g.fillStyle = '#b02a78'; g.beginPath(); g.ellipse(60, 40, 34, 36, 0, Math.PI, 0); g.fill(); g.fillRect(26, 40, 68, 50); g.fillStyle = '#8a1f5e'; g.fillRect(18, 56, 16, 40); g.fillRect(86, 56, 16, 40);
  figur(g, def.who, 60, 38, 1.25, 0, { stilla: true });
  g.fillStyle = '#ff4fb0'; g.font = 'bold 9px Arial'; g.fillText('DIARY', 4, 11);
  let run = true, klar = false, brusT = 0;
  const gnugga = (e) => {
    if (klar) return;
    const r = cv.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * C, cy = (e.clientY - r.top) / r.height * R;
    let any = false;
    for (let y = Math.floor(cy - 3); y <= cy + 3; y++) for (let x = Math.floor(cx - 3); x <= cx + 3; x++) {
      if (x < 0 || y < 0 || x >= C || y >= R) continue; const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d > 3.2) continue;
      const i = y * C + x, f = rensat[i]; rensat[i] = Math.min(1, f + (1 - d / 3.4) * 0.35); if (rensat[i] > f) any = true;
    }
    if (any && Math.random() < 0.3) A.pip(2000 + Math.random() * 1500, 0.02, 0.02, 'triangle');
  };
  let ner = false;
  cv.addEventListener('pointerdown', (e) => { ner = true; cv.setPointerCapture(e.pointerId); gnugga(e); });
  cv.addEventListener('pointermove', (e) => { if (ner) gnugga(e); });
  cv.addEventListener('pointerup', () => { ner = false; });
  const vem = el('div', 'pz-who'); vem.hidden = true; root.append(vem);
  hjalp([t('Keep your finger down and rub back and forth over the whole picture, like cleaning a window.'), t('Look at the hair: braids. Who wore braids on reel 1?')], { sek: 60, fel: 2, ledSek: [25] });
  const fraga = () => {
    klar = true; rensat.fill(1); vem.hidden = false;
    vem.innerHTML = `<p>${t('Who is in the chair?')}</p>`;
    const rad = el('div', 'pz-names'); vem.append(rad);
    for (const w of SIX) {
      const b = el('button', 'pz-namebtn', namn(w));
      b.onclick = () => { if (w === def.who) { A.knapp(true); b.classList.add('ok'); run = false; setTimeout(done, 500); } else { b.classList.add('bad'); fail(); } };
      rad.append(b);
    }
  };
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height; brusT++;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(lo, 0, 0, w, h);
    const cw = w / C, ch = h / R; let sum = 0;
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
      const k = rensat[y * C + x]; sum += k; if (k >= 1) continue;
      for (let p = 0; p < 3; p++) { const v = Math.floor(Math.random() * 200 + 30); ctx.fillStyle = `rgba(${v},${v},${v + 15},${(1 - k) * 0.95})`; ctx.fillRect(x * cw + (p % 2) * cw / 2, y * ch + (p > 1 ? ch / 2 : 0), cw / 2 + 1, ch / 2 + 1); }
      ctx.fillStyle = `rgba(20,18,30,${(1 - k) * 0.5})`; ctx.fillRect(x * cw, y * ch, cw + 1, ch + 1);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
    const andel = sum / (C * R); m.set(andel / def.tol, andel >= def.tol);
    if (!klar && andel >= def.tol) fraga();
    A.setStatic(klar ? 0.03 : 0.25 * (1 - andel), 0.1);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
  void brusT;
}

// ---------- TALLY: räkna strecken på röstkortet ----------
function tally(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('VOTE RESULT CARD · EPISODE 4');
  sub.innerHTML = t('Brightwave says {0} people called. Count the tally marks on the card. Tap a group to tick it off.', def.callers);
  const kort = el('div', 'pz-card'); root.append(kort);
  kort.innerHTML = `<div class="pc-top"><b>BRIGHTWAVE</b> VOTE LINE · EP.4 · ${t('FOR ENTERTAINMENT ONLY')}</div><div class="pc-row"><span>${t('TOTAL CALLERS')}</span><b>${def.callers}</b></div><div class="pc-marks"></div><div class="pc-row"><span>${t('RESULT')}</span><b class="hand">DELGADO</b></div>`;
  const box = kort.querySelector('.pc-marks'), r = rng(def.marks * 7 + 3);
  // grupper om fem (fyra streck + ett snett), resten som lösa streck. Sex streck i en annan hand (det ingen ringde in)
  const grupper = []; let kvar = def.marks; while (kvar >= 5) { grupper.push(5); kvar -= 5; } if (kvar) grupper.push(kvar);
  grupper.forEach((n, gi) => {
    const b = el('button', 'pc-group' + (gi >= grupper.length - 2 ? ' annan' : '')); b.style.transform = `rotate(${(r() - 0.5) * 10}deg) translateY(${(r() - 0.5) * 6}px)`;
    const sv = `<svg viewBox="0 0 60 44" aria-hidden="true">${Array.from({ length: Math.min(4, n) }, (_, i) => `<path d="M${10 + i * 11 + (r() - 0.5) * 2} ${6 + r() * 3} L${9 + i * 11 + (r() - 0.5) * 3} ${38 - r() * 3}"/>`).join('')}${n === 5 ? `<path d="M3 ${30 + r() * 4} L${53 + r() * 3} ${12 + r() * 4}"/>` : ''}</svg>`;
    b.innerHTML = sv; b.onclick = () => { A.pip(1400, 0.03, 0.04, 'square'); b.classList.toggle('bock'); };
    box.append(b);
  });
  const rad = el('div', 'pz-count'); root.append(rad);
  let n = def.callers;
  rad.innerHTML = `<button class="pz-key" id="tm">−</button><div class="pz-num"><span id="tn">${n}</span><small>${t('MARKS')}</small></div><button class="pz-key" id="tp">+</button>`;
  const visa = () => { rad.querySelector('#tn').textContent = n; };
  rad.querySelector('#tm').onclick = () => { A.knapp(); n = Math.max(0, n - 1); visa(); };
  rad.querySelector('#tp').onclick = () => { A.knapp(); n = Math.min(99, n + 1); visa(); };
  const ok = el('button', 'vcr big', t('CONFIRM COUNT')); root.append(ok);
  const msg = el('div', 'pz-msg'); root.append(msg);
  hjalp([t('Each bundle of four lines with one across is 5. Tap a bundle to tick it off, then count: 5, 10, 15…'), t('There are seven full bundles and two loose lines. The last two bundles are in a different hand.')], { sek: 75, fel: 3, ledSek: [40] });
  box.firstChild?.classList.add('visa');
  ok.onclick = () => {
    if (n === def.marks) { msg.textContent = t('{0} marks. {1} callers. Who cast the other {2}?', def.marks, def.callers, def.marks - def.callers); done(); return; }
    fail(); msg.textContent = n === def.callers ? t("That's what Brightwave says. Count what's on the card.") : t("That doesn't match the card. Count again.");
  };
  A.setStatic(0.06);
  api.stop = () => A.setStatic(0);
  api.satt = (v) => { n = v; visa(); };   // (testerna)
  void tid;
}

// ---------- hjälpen i de nya pusslen: ingen ska fastna ----------
// En ledtråd per fel (eller efter ledSek sekunder), och efter `fel` fel eller `sek` sekunder en knapp som klipper in
// rullen ändå. Att hoppa räknas inte som perfekt (bandetiketter och bedrifter), men berättelsen går vidare.
// p1 (rapporten 17 dec): ledtrådar och hopp mäts per minispel
const st8 = (h) => { try { globalThis.stats8?.h(h); } catch { /* ok */ } };
function hjalpare(root, ledtradar, done, { sek = 60, fel = 3, ledSek = [], visa: vid = () => {}, fore = null, nr = 0 } = {}) {
  const box = el('div', 'pz-help'); if (fore) root.insertBefore(box, fore); else root.append(box);
  // syns ledtråden eller SKIP under skärmkanten rullas den fram (rapporten 17 dec)
  const fram = () => setTimeout(() => { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch { /* ok */ } }, 60);
  let n = 0, visad = -1, skipVisad = false;
  const visa = (i) => {
    i = Math.min(i, ledtradar.length - 1); if (i <= visad) return; visad = i;
    let p = box.querySelector('.pz-hinttext'); if (!p) { p = el('p', 'pz-hinttext'); box.prepend(p); }
    if (i === 0) { st8('pussel_ledtrad'); st8(`pussel${nr}_ledtrad`); }
    p.innerHTML = `<b>${t('HINT')}</b> ${ledtradar[i]}`; vid(i); A.pip(1500, 0.05, 0.04, 'triangle'); fram();
  };
  const skip = () => {
    if (skipVisad) return; skipVisad = true;
    const b = el('button', 'vcr pz-skip', `⏭ ${t('SKIP · USE A ROUGH CUT')}`); b.onclick = () => { A.knapp(); st8('pussel_hoppat'); st8(`pussel${nr}_hoppat`); done({ hoppat: true }); };
    box.append(b); fram();
  };
  const tms = [setTimeout(skip, sek * 1000), ...ledSek.map((s2, i) => setTimeout(() => visa(i), s2 * 1000))];
  return { fel() { n++; visa(n - 1); if (n >= fel) skip(); }, stopp() { tms.forEach(clearTimeout); }, visa, skip };
}
// räknare med − och + (HEADCOUNT, DRIFT)
function raknare(root, label, start, max, onCh = () => {}) {
  const rad = el('div', 'pz-count');
  rad.innerHTML = `<button class="pz-key minus">−</button><div class="pz-num"><span>${start}</span><small>${label}</small></div><button class="pz-key plus">+</button>`;
  root.append(rad);
  let v = start; const sp = rad.querySelector('span');
  const satt = (x) => { v = Math.max(0, Math.min(max, x)); sp.textContent = v; onCh(v); };
  rad.querySelector('.minus').onclick = () => { A.knapp(); satt(v - 1); };
  rad.querySelector('.plus').onclick = () => { A.knapp(); satt(v + 1); };
  return { rad, get v() { return v; }, satt };
}

// ---------- HEADCOUNT: samma frukost två dagar i rad – sex, sedan fem ----------
// Två bandrutor rullar bredvid varandra (riktiga Feed-bilder med tracking och gungande handkamera). Räknaren i hörnet
// säger 6 i båda tagningarna – den ljuger. Eli syns i kanten med kameran och räknas.
function headcount(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('BREAKFAST · TAKE ONE / TAKE TWO');
  sub.innerHTML = t('Two takes of the same breakfast, one day apart. <b>Count every person in each take</b> – the one holding the camera too. Do not trust the counter in the corner.');
  const feeds = [], tm = [], rak = [];
  def.takes.forEach((ant, i) => {
    const folk = ant >= 6 ? SIX : SIX.filter((w) => w !== 'SAM').slice(0, ant);
    const box = el('div', 'pz-take', `<div class="pz-takeh">${t('TAKE {0}', i + 1)} · DAY 1,43${i}</div>`);
    const cv = el('canvas'); box.append(cv); root.append(box);
    const f = new Feed(cv); f.tc = `HEADCOUNT ${def.corner}`; f.datum = 'FEB 01 2011'; f.staticBase = 0.12; f.playVisas = 0;
    f.setScene({ s: 'kabin', folk }); f.t = i * 3.1; f.resize(); f.start(); feeds.push(f);
    tm.push(setInterval(() => f.fx('tracking', 0.7 + Math.random() * 0.4), 2100 + i * 900));
    rak.push(raknare(box, t('PEOPLE'), 0, 12));
  });
  const ok = el('button', 'vcr big', t('CONFIRM HEADCOUNT')); root.append(ok);
  const msg = el('div', 'pz-msg'); root.append(msg);
  hjalp([t('Count the camera operator too: Eli is at the right edge, holding the camera.'), t('Take one is the whole crew from the count-off. In take two, look along the table for seat five.')]);
  ok.onclick = () => {
    const [a, b] = rak.map((x) => x.v), [x, y] = def.takes;
    if (a === x && b === y) { msg.textContent = t('Take one: {0}. Take two: {1}. The counter in the corner said {2} both times.', x, y, def.corner); done(); return; }
    fail();
    msg.textContent = a === x && b === def.corner ? t("That's what the counter in the corner says. Count the people in take two.") : t("{0} and {1} doesn't match the tape. Count again.", a, b);
  };
  const onR = () => feeds.forEach((f) => f.resize()); window.addEventListener('resize', onR);
  A.setStatic(0.08);
  api.stop = () => { feeds.forEach((f) => f.stop()); tm.forEach(clearInterval); window.removeEventListener('resize', onR); A.setStatic(0); };
}

// ---------- SPLICE: kojscenen är klippt i fel ordning ----------
// Sex stillbilder ur scenen där Dale drar undan draperiet till koj sex. Tryck på två rutor för att byta plats på dem.
// Draperiet öppnas lite mer för varje ruta; kantkoderna (räknade i streck) syns först efter andra ledtråden.
const STRECK = (n) => '||||/ '.repeat(Math.floor(n / 5)) + '|'.repeat(n % 5);
function splice(root, def, { sub, nm, done, api, fail, hjalp }) {
  const N = def.frames || 6;
  nm.textContent = t('BUNK SIX · SPLICED OUT OF ORDER');
  sub.innerHTML = t('Somebody cut the bunk scene out of order. <b>Tap two frames to swap them</b> until the scene runs from the first frame to the last. Then check the splice.');
  // stillbilderna ritas en gång med samma scen som rullen (feed.js «kojer»)
  const bilder = Array.from({ length: N }, (_, k) => {
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270;
    const f = new Feed(cv); f.playVisas = 0; f.datum = 'FEB 01 2011'; f.tc = `22:3${k}`; f.staticBase = 0.1; f.frozen = true; f.t = k * 0.5;
    f.setScene({ s: 'kojer', folk: ['DALE', 'PRIYA'], dorr: k / (N - 1) }); f.draw();
    return cv.toDataURL('image/png');
  });
  // blanda så att ingen ruta står rätt från början
  const r = rng(N * 13 + 5); let ord = [...Array(N).keys()];
  do { for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } } while (ord.some((k, i) => k === i));
  const remsa = el('div', 'pz-strip'); root.append(remsa);
  let vald = -1, koder = false;
  const rita = (bra = []) => {
    remsa.innerHTML = '';
    ord.forEach((k, i) => {
      const b = el('button', 'pz-frame' + (i === vald ? ' sel' : '') + (bra[i] ? ' ok' : ''), `<img src="${bilder[k]}" alt=""><span class="pos">${i + 1}</span>${koder ? `<span class="kod">${STRECK(k + 1)}</span>` : ''}`);
      b.dataset.k = k;
      b.onclick = () => {
        if (vald < 0) { vald = i; A.pip(1200, 0.03, 0.04, 'square'); rita(); return; }
        if (vald !== i) { [ord[vald], ord[i]] = [ord[i], ord[vald]]; A.slutare(); }
        vald = -1; rita();
      };
      remsa.append(b);
    });
  };
  rita();
  const ok = el('button', 'vcr big', t('CHECK THE SPLICE')); root.append(ok);
  const msg = el('div', 'pz-msg'); root.append(msg);
  hjalp([t('The curtain on bunk six opens a little more in every frame. In the first frame it is closed.'), t('Look under the frames: somebody counted the edge codes in tally marks.')], { visa: (i) => { if (i >= 1) { koder = true; rita(); } } });
  ok.onclick = () => {
    const bra = ord.map((k, i) => k === i), n = bra.filter(Boolean).length;
    if (n === N) { msg.textContent = t('The curtain opens. The bunk is made.'); rita(bra); done(); return; }
    fail(); msg.textContent = t('{0}/{1} frames in the right place.', n, N); rita(bra);
  };
  A.setStatic(0.05);
  api.stop = () => A.setStatic(0);
}

// ---------- DRIFT: stormens huvud jagar sin egen svans ----------
// Tre remsor av samma latitud (0–360° longitud), en vecka isär. Molnet går från svansen österut till huvudet (den ljusa
// knuten). Spelaren trycker på huvudet i varje foto och räknar sedan ut hur många dagar efter sista fotot gapet blir noll.
function drift(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('WHITE STORM · THREE PHOTOS');
  sub.innerHTML = t("Three photos of the storm's latitude, one week apart. <b>Tap the storm's head</b> – the bright knot at its front – in each photo. Then work out how many days after the last photo the head reaches its own tail.");
  const { cv, ctx } = canvasBox(root, 0.9, 'pz-drift');
  const NR = def.head.length, sp = [], hittad = Array(NR).fill(false);
  let proj = false, dagar = 0, run = true;
  const X0 = 0.05, XW = 0.9, rad = (i) => 0.07 + i * 0.235, RH = 0.14;   // remsornas läge (andel av bredd/höjd)
  const xAv = (lon) => X0 + (((lon % 360) + 360) % 360) / 360 * XW;
  const diff = (a, b) => { const d = (((a - b) % 360) + 540) % 360 - 180; return Math.abs(d); };
  const fart = (def.head[NR - 1] - def.head[0]) / ((NR - 1) * 7), sfart = (def.tail[NR - 1] - def.tail[0]) / ((NR - 1) * 7);
  // fasta blixtar (distraktioner) per remsa
  const rr = rng(77), blixt = def.head.map(() => Array.from({ length: 3 }, () => 360 * rr()));
  const remsa = (y, head, tail) => {
    const w = cv.width, h = cv.height, y0 = y * h, hh = RH * h, x0 = X0 * w, xw = XW * w;
    const gr = ctx.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, '#8a6f45'); gr.addColorStop(0.5, '#c9ad78'); gr.addColorStop(1, '#8a6f45');
    ctx.fillStyle = gr; ctx.fillRect(x0, y0, xw, hh);
    // molnbandet: från svansen österut till huvudet, tjockare mot huvudet
    const lang = ((head - tail) % 360 + 360) % 360;
    for (let d = 0; d <= lang; d += 1.5) {
      const lon = tail + d, k = d / lang, x = x0 + xw * (((lon % 360) + 360) % 360) / 360;
      ctx.fillStyle = `rgba(252,248,232,${0.15 + k * 0.6})`; const b = hh * (0.12 + k * 0.4);
      ctx.fillRect(x, y0 + hh / 2 - b / 2 + Math.sin(lon * 0.3) * hh * 0.08, xw / 240 + 1, b);
    }
    // huvudet: den ljusa knuten
    const hxx = xAv(head) * w;
    const rg = ctx.createRadialGradient(hxx, y0 + hh / 2, 0, hxx, y0 + hh / 2, hh * 0.55); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.5, 'rgba(255,252,236,0.8)'); rg.addColorStop(1, 'rgba(255,252,236,0)');
    ctx.fillStyle = rg; ctx.fillRect(hxx - hh, y0, hh * 2, hh);
    return { y0, hh, hxx };
  };
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height, tt = tid();
    ctx.fillStyle = '#0b0a12'; ctx.fillRect(0, 0, w, h);
    const fs = Math.round(w / 34);
    for (let i = 0; i < NR; i++) {
      const g0 = remsa(rad(i), def.head[i], def.tail[i]);
      blixt[i].forEach((lon, j) => { if (Math.sin(tt * 3 + j * 2 + i) > 0.6) { ctx.fillStyle = 'rgba(200,230,255,0.9)'; ctx.fillRect(xAv(lon) * w - 1, g0.y0 + g0.hh * (0.25 + j * 0.2), 3, 3); } });
      // gradnätet
      ctx.fillStyle = 'rgba(20,16,30,0.55)'; ctx.font = `${Math.round(fs * 0.8)}px "Courier New", monospace`; ctx.textAlign = 'center';
      for (let lon = 0; lon <= 360; lon += 30) { const x = xAv(lon === 360 ? 359.99 : lon) * w; ctx.fillRect(x, g0.y0, 1, g0.hh); if (lon % 90 === 0) { ctx.fillStyle = '#7d7890'; ctx.fillText(lon + '°', Math.min(w - fs, Math.max(fs, x)), g0.y0 + g0.hh + fs * 0.95); ctx.fillStyle = 'rgba(20,16,30,0.55)'; } }
      ctx.textAlign = 'left'; ctx.fillStyle = '#f4f1e8'; ctx.font = `bold ${fs}px "Courier New", monospace`;
      ctx.fillText(`DAY ${String(def.days[i]).replace(/(\d)(\d{3})$/, '$1,$2')}`, X0 * w, g0.y0 - fs * 0.35);
      ctx.textAlign = 'right'; ctx.fillStyle = hittad[i] ? '#8ff0a4' : '#ffb347';
      ctx.fillText(`${t('HEAD')} ${hittad[i] ? def.head[i] + '°' : '?'} · ${t('TAIL')} ${def.tail[i]}°`, (X0 + XW) * w, g0.y0 - fs * 0.35);
      if (hittad[i]) { ctx.strokeStyle = '#8ff0a4'; ctx.lineWidth = Math.max(2, w / 200); ctx.beginPath(); ctx.arc(g0.hxx, g0.y0 + g0.hh / 2, g0.hh * 0.6, 0, 7); ctx.stroke(); }
      else if (sp.length === i && Math.floor(tt * 2) % 2) { ctx.strokeStyle = 'rgba(255,79,176,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(X0 * w - 2, g0.y0 - 2, XW * w + 4, g0.hh + 4); }
    }
    // prognosen (efter andra ledtråden): var huvudet och svansen är om «dagar» dagar
    if (proj) {
      const hh = def.head[NR - 1] + fart * dagar, tl = def.tail[NR - 1] + sfart * dagar, y = rad(NR) - 0.01;
      ctx.globalAlpha = 0.75; const g0 = remsa(y, hh, tl); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#3ff0ff'; ctx.setLineDash([4, 4]); ctx.strokeRect(X0 * w, g0.y0, XW * w, g0.hh); ctx.setLineDash([]);
      ctx.fillStyle = '#3ff0ff'; ctx.textAlign = 'left'; ctx.font = `bold ${fs}px "Courier New", monospace`; ctx.fillText(t('FORECAST · +{0} DAYS', dagar), X0 * w, g0.y0 - fs * 0.35);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const msg = el('div', 'pz-msg'); root.append(msg);
  const steg2 = el('div', 'pz-step2'); steg2.hidden = true; root.append(steg2);
  steg2.append(el('p', 'pz-q', t('How many days after DAY {0} does the head reach the tail?', String(def.days[NR - 1]).replace(/(\d)(\d{3})$/, '$1,$2'))));
  const rak = raknare(steg2, t('DAYS'), 0, 150, (v) => { dagar = v; inp.value = v; });
  const sl = el('label', 'pz-slider', `<span>◀ ${t('DAYS')} ▶</span>`); const inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 150; inp.value = 0; sl.append(inp); steg2.append(sl);
  inp.oninput = () => { dagar = +inp.value; rak.satt(dagar); };
  const ok = el('button', 'vcr big', t('PREDICT')); steg2.append(ok);
  cv.addEventListener('pointerdown', (e) => {
    const i = sp.length; if (i >= NR) return;
    const b = cv.getBoundingClientRect(), fx = (e.clientX - b.left) / b.width, fy = (e.clientY - b.top) / b.height;
    if (fy < rad(i) - 0.03 || fy > rad(i) + RH + 0.03) { msg.textContent = t('Tap the photo for DAY {0}.', String(def.days[i]).replace(/(\d)(\d{3})$/, '$1,$2')); return; }
    const lon = (fx - X0) / XW * 360;
    if (diff(lon, def.head[i]) <= 14) {
      sp.push(lon); hittad[i] = true; A.slutare(); msg.textContent = '';
      if (sp.length === NR) { steg2.hidden = false; msg.textContent = t('Head tracked in all three photos.'); }
    } else { fail(); msg.textContent = diff(lon, def.tail[i]) <= 25 ? t("That's the tail – the thin end. The head is the bright knot at the front.") : t('Only cloud there. Find the brightest knot.'); }
  });
  hjalp([t('The gap runs from the head forward to the tail: 224°, then 196°, then 168°.'), t('The gap closes 28° every 7 days. How many days until it is zero? The forecast strip shows your answer.')], { visa: (i) => { if (i >= 1) proj = true; } });
  ok.onclick = () => {
    if (Math.abs(dagar - def.answer) <= def.tol) { msg.textContent = t('Day {0}. The head meets the tail. The day ends.', String(def.days[NR - 1] + def.answer).replace(/(\d)(\d{3})$/, '$1,$2')); run = false; done(); return; }
    fail(); msg.textContent = t('On that day the head and the tail are still apart.');
  };
  api.stop = () => { run = false; };
  api.mal = () => def.head.map((lon, i) => ({ x: xAv(lon), y: rad(i) + RH / 2 }));   // (testerna: var huvudena är)
}

// ---------- TUNE: radiobandet under promon ----------
// Vattenfallet: frekvens 50–500 kHz åt höger, tiden rinner nedåt. Promon är breda skurar i talets takt. Promofiltret
// dämpar dem när det står rätt, och då syns ett tunt band som blinkar i fyror – Saturnus radio som räknar i streck.
// Ratten (frekvensen) och filtret ska stå rätt samtidigt en stund, då låser signalen.
function tune(root, def, { sub, nm, done, api, hjalp }) {
  nm.textContent = t('UNDER THE PROMO · RADIO BAND');
  sub.innerHTML = t('The Brightwave promo is drowning something out. <b>Turn the promo filter</b> until the voice fades, then <b>sweep the dial</b> until you find the thin band that ticks. Hold it there.');
  const { cv, ctx } = canvasBox(root, 0.62);
  const m = meter(root, t('SIGNAL LOCK'));
  const F0 = 50, F1 = 500, BIN = 150, RADER = 90;
  const sl = (namn, min, max, v) => { const l = el('label', 'pz-slider', `<span>${namn}</span>`); const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.value = v; l.append(i); root.append(l); return i; };
  const filt = sl(t('PROMO FILTER'), 0, 1000, 120), ratt = sl(`◀ ${t('DIAL')} ▶`, F0 * 10, F1 * 10, 4200);
  const lasning = el('div', 'pz-readout'); root.append(lasning);
  const wf = new Float32Array(BIN * RADER), bild = document.createElement('canvas'); bild.width = BIN; bild.height = RADER;
  const bg = bild.getContext('2d'), px = bg.createImageData(BIN, RADER);
  let run = true, lock = 0, last = tid(), tickVar = false;
  const t0 = tid();
  const loop = () => {
    if (!run) return;
    const n = tid(), dt = Math.min(0.1, n - last); last = n;
    const fv = filt.value / 1000, khz = ratt.value / 10, el2 = n - t0;
    const fk = Math.max(0, 1 - Math.abs(fv - def.filter) / 0.25);   // hur mycket promon dämpas (1 = helt rätt)
    // tickandet: fyra tick à 0,3 s, sedan en paus – som streck på ett kort
    const fas = el2 % 1.8, tick = fas < 1.2 && (fas % 0.3) < 0.13;
    const naraK = Math.exp(-((khz - def.khz) ** 2) / (2 * 9 ** 2));
    if (tick && !tickVar && naraK > 0.15) A.pip(2200, 0.03, 0.02 + 0.07 * naraK * (0.3 + 0.7 * fk), 'square');
    tickVar = tick;
    // ny rad överst i vattenfallet
    wf.copyWithin(BIN, 0, BIN * (RADER - 1));
    const tal = Math.max(0, Math.sin(el2 * 9.5) * Math.sin(el2 * 2.3 + 1)) ** 0.6;
    for (let b = 0; b < BIN; b++) {
      const f = F0 + (b / (BIN - 1)) * (F1 - F0);
      const promo = tal * (Math.exp(-((f - 90) ** 2) / 1800) + 0.7 * Math.exp(-((f - 175) ** 2) / 2600) + 0.4 * Math.exp(-((f - 260) ** 2) / 3000)) * (1 - 0.92 * fk);
      const skr = tick ? 0.34 * Math.exp(-((f - def.khz) ** 2) / 8) : 0;
      wf[b] = Math.min(1, promo + skr + Math.random() * 0.09);
    }
    const w = cv.width, h = cv.height, d = px.data;
    for (let i = 0; i < BIN * RADER; i++) {
      const v = wf[i] < 0.05 ? 0 : wf[i], j = i * 4;
      d[j] = 255 * Math.min(1, v * 2); d[j + 1] = 255 * Math.max(0, v - 0.35) * 1.5; d[j + 2] = v ? 70 + 185 * Math.min(1, v * 1.3) : 10; d[j + 3] = 255;
    }
    bg.putImageData(px, 0, 0);
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(bild, 0, 0, w, h * 0.86);
    const nx = (khz - F0) / (F1 - F0) * w, inne = Math.abs(khz - def.khz) <= def.tol && Math.abs(fv - def.filter) <= def.ftol;
    ctx.fillStyle = inne ? '#8ff0a4' : '#f4f1e8'; ctx.fillRect(nx - 1, 0, 2, h * 0.86);
    ctx.fillStyle = '#12101c'; ctx.fillRect(0, h * 0.86, w, h * 0.14);
    ctx.fillStyle = '#7d7890'; ctx.font = `${Math.round(w / 38)}px "Courier New", monospace`; ctx.textAlign = 'left';
    for (const f of [100, 200, 300, 400]) { const x = (f - F0) / (F1 - F0) * w; ctx.fillRect(x, h * 0.86, 1, h * 0.03); ctx.fillText(`${f}`, x + 3, h * 0.97); }
    ctx.textAlign = 'right'; ctx.fillStyle = '#3ff0ff'; ctx.fillText(`${khz.toFixed(1)} kHz`, w - 6, h * 0.97);
    lock = Math.max(0, Math.min(1, lock + (inne ? dt / 1.5 : -dt / 0.8))); m.set(lock, inne);
    lasning.textContent = `${t('PROMO')} ${Math.round((1 - 0.92 * fk) * 100)}% · ${naraK > 0.5 && fk > 0.6 ? (tick ? '| | | |' : '· · · ·') : '~ ~ ~ ~'}`;
    A.setStatic(0.06 + (1 - fk) * 0.18, 0.1);
    if (lock >= 1) { run = false; lasning.textContent = '||||  ||||  ||||  ' + t('It ticks in fours. Then a line through them.'); done(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  hjalp([t('First turn the PROMO FILTER until the bright bursts on the left fade away.'), t('Then sweep the DIAL slowly between 150 and 250 kHz. Look for a thin line that blinks in fours.')], { ledSek: [25, 40], sek: 55 });
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- rulle 9–12 (s2, rapporten 17 dec): PLUME, SPOKES, HEXAGON, REWIND ----------
// PLUME: Enceladus gejsrar pulserar oregelbundet. Tryck SHOOT när plymen är som ljusast (mätaren över strecket), tre gånger.
function plume(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('ENCELADUS · ICE GEYSERS');
  sub.innerHTML = t('The geysers pulse. <b>Tap SHOOT</b> when the plume is at its brightest – the meter past the white line. Get {0} good frames.', def.shots);
  const { cv, ctx } = canvasBox(root, 0.62);
  const m = meter(root, t('FRAMES {0}/{1}', 0, def.shots));
  const knapp = el('button', 'vcr big pz-shoot', `● ${t('SHOOT')}`); root.append(knapp);
  hjalp([t('Watch the plume, not the button. It swells for a moment, then drops. Shoot at the top of the swell.'), t('The white line on the meter is the target. The plume crosses it about once every two seconds.')], { sek: 70, fel: 3, ledSek: [30] });
  let run = true, ljus = 0, fick = 0, blixt = 0; const t0 = tid();
  knapp.onclick = () => {
    blixt = 1; A.slutare?.();
    if (ljus >= def.top) { fick++; A.pip(1400, 0.06, 0.05, 'triangle'); m.label(t('FRAMES {0}/{1}', fick, def.shots)); m.set(fick / def.shots, true); if (fick >= def.shots) { run = false; done(); } }
    else fail();
  };
  const loop = () => {
    if (!run) return;
    const n = tid() - t0, w = cv.width, h = cv.height;
    ljus = Math.max(0, Math.sin(n * 3.1) * 0.55 + Math.sin(n * 1.27 + 1) * 0.35 + 0.1);
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.12})`; ctx.fillRect((i * 97) % w, (i * 53) % h, 2, 2); }
    const cx = w * 0.5, cy = h * 0.78, r = w * 0.22;
    ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(160,190,210,0.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(cx - r * 0.6 + i * r * 0.28, cy - r * 0.18, r * 0.08, 2);
    for (let j = 0; j < 4; j++) { const x = cx - r * 0.45 + j * r * 0.3, hh = h * (0.25 + 0.45 * ljus) * (0.8 + 0.2 * Math.sin(n * 5 + j));
      const gr = ctx.createLinearGradient(0, cy - r * 0.2, 0, cy - r * 0.2 - hh); gr.addColorStop(0, `rgba(220,240,255,${0.35 + 0.6 * ljus})`); gr.addColorStop(1, 'rgba(220,240,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - 3, cy - r * 0.2); ctx.lineTo(x - 14 - 20 * ljus, cy - r * 0.2 - hh); ctx.lineTo(x + 14 + 20 * ljus, cy - r * 0.2 - hh); ctx.lineTo(x + 3, cy - r * 0.2); ctx.fill(); }
    // mätaren i hörnet
    const mx = w * 0.92, mh = h * 0.7, my = h * 0.15;
    ctx.fillStyle = '#1c1826'; ctx.fillRect(mx, my, w * 0.04, mh);
    ctx.fillStyle = ljus >= def.top ? '#8ff0a4' : '#3ff0ff'; ctx.fillRect(mx, my + mh * (1 - Math.min(1, ljus)), w * 0.04, mh * Math.min(1, ljus));
    ctx.fillStyle = '#fff'; ctx.fillRect(mx - 4, my + mh * (1 - def.top), w * 0.04 + 8, 2);
    if (blixt > 0) { ctx.fillStyle = `rgba(255,255,255,${blixt * 0.6})`; ctx.fillRect(0, 0, w, h); blixt = Math.max(0, blixt - 0.08); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; };
}

// SPOKES: mörka ekrar dyker upp på ringarna och bleknar på en dryg sekund. Tryck på dem innan de är borta.
function spokes(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('RING SPOKES · BEHIND MARCUS');
  sub.innerHTML = t('Dark spokes form on the rings and fade within moments. <b>Tap each spoke</b> before it fades. Photograph {0}.', def.need);
  const { cv, ctx } = canvasBox(root, 0.62);
  const m = meter(root, t('SPOKES {0}/{1}', 0, def.need));
  hjalp([t('The spokes appear on the bright ring band in the middle. Tap right on the dark streak.'), t('Tapping empty ring counts as a miss. Wait for a streak, then tap it.')], { sek: 75, fel: 4, ledSek: [35] });
  let run = true, fick = 0, nasta = 0.6; const t0 = tid(), ekrar = [], r = rng(def.need * 13);
  cv.addEventListener('pointerdown', (e) => {
    if (!run) return;
    const R = cv.getBoundingClientRect(), x = (e.clientX - R.left) / R.width * cv.width, y = (e.clientY - R.top) / R.height * cv.height;
    const hit = ekrar.find((k) => !k.tagen && Math.abs(k.x - x) < cv.width * 0.06 && Math.abs(y - cv.height * 0.5) < cv.height * 0.2);
    if (hit) { hit.tagen = true; fick++; A.pip(1500, 0.05, 0.05, 'triangle'); m.label(t('SPOKES {0}/{1}', fick, def.need)); m.set(fick / def.need, true); if (fick >= def.need) { run = false; done(); } }
    else fail();
  });
  const loop = () => {
    if (!run) return;
    const n = tid() - t0, w = cv.width, h = cv.height;
    if (n > nasta) { ekrar.push({ x: w * (0.1 + r() * 0.8), f: n, tagen: false }); nasta = n + 0.9 + r() * 0.9; }
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect((i * 89) % w, (i * 47) % h, 2, 2); }
    const gr = ctx.createLinearGradient(0, h * 0.38, 0, h * 0.62); gr.addColorStop(0, 'rgba(217,199,154,0)'); gr.addColorStop(0.5, 'rgba(240,226,190,0.95)'); gr.addColorStop(1, 'rgba(217,199,154,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, h * 0.38, w, h * 0.24);
    for (let i = ekrar.length - 1; i >= 0; i--) {
      const k = ekrar[i], age = n - k.f, liv = def.liv;
      if (age > liv || k.tagen && age > 0.3) { ekrar.splice(i, 1); continue; }
      const a = k.tagen ? 0.9 : Math.min(1, age * 4) * (1 - age / liv);
      ctx.fillStyle = k.tagen ? `rgba(143,240,164,${a})` : `rgba(40,28,18,${a})`; ctx.fillRect(k.x - w * 0.012, h * 0.39, w * 0.024, h * 0.22);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; };
}

// HEXAGON: sexhörningen på nordpolen. Tryck hörnen medsols, med början i det som lyser, innan bilden bryts upp.
function hexagon(root, def, { sub, nm, done, api, fail, hjalp }) {
  nm.textContent = t('NORTH POLE · THE SIX-SIDED STORM');
  sub.innerHTML = t('Trace the storm before the frame breaks up: <b>tap the six corners clockwise</b>, starting with the one that glows.');
  const { cv, ctx } = canvasBox(root, 0.75);
  const m = meter(root, t('FRAME'));
  hjalp([t('Start at the glowing corner and go round like a clock: right, then down.'), t('A wrong corner starts the trace over. The frame holds for {0} seconds.', def.sek)], { sek: 80, fel: 3, ledSek: [30] });
  let run = true, steg = 0; const start = def.start % 6; let t0 = tid();
  const hornen = () => { const w = cv.width, h = cv.height, R = Math.min(w, h) * 0.34; return Array.from({ length: 6 }, (_, i) => { const v = -Math.PI / 2 + i * Math.PI / 3; return [w / 2 + R * Math.cos(v), h / 2 + R * Math.sin(v)]; }); };
  cv.addEventListener('pointerdown', (e) => {
    if (!run) return;
    const R = cv.getBoundingClientRect(), x = (e.clientX - R.left) / R.width * cv.width, y = (e.clientY - R.top) / R.height * cv.height;
    const H = hornen(), mal = H[(start + steg) % 6];
    if (Math.hypot(mal[0] - x, mal[1] - y) < cv.width * 0.09) { steg++; A.pip(900 + steg * 120, 0.05, 0.05, 'triangle'); if (steg >= 6) { run = false; done(); } }
    else if (H.some(([hx, hy]) => Math.hypot(hx - x, hy - y) < cv.width * 0.09)) { steg = 0; t0 = tid(); fail(); }
  });
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height, kvar = 1 - (tid() - t0) / def.sek;
    if (kvar <= 0) { steg = 0; t0 = tid(); fail(); }
    m.set(kvar, kvar > 0.35);
    ctx.fillStyle = '#0a0d14'; ctx.fillRect(0, 0, w, h);
    const H = hornen();
    ctx.fillStyle = '#c8b27a'; ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.46, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a6a8a'; ctx.beginPath(); H.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8ff0a4'; ctx.lineWidth = Math.max(2, w / 160); ctx.beginPath();
    for (let i = 0; i <= steg && i < 6; i++) { const [x, y] = H[(start + i) % 6]; ctx[i ? 'lineTo' : 'moveTo'](x, y); } if (steg >= 1) ctx.stroke();
    H.forEach(([x, y], i) => { const nr = (i - start + 6) % 6, nastaHorn = nr === steg; ctx.fillStyle = nr < steg ? '#8ff0a4' : nastaHorn && steg === 0 ? `rgba(255,79,176,${0.6 + 0.4 * Math.sin(tid() * 8)})` : 'rgba(244,241,232,0.55)'; ctx.beginPath(); ctx.arc(x, y, w * 0.025, 0, 7); ctx.fill(); });
    // bilden bryts upp när tiden rinner ut
    const brus = Math.max(0, 0.5 - kvar) * 2;
    for (let i = 0; i < brus * 400; i++) { const v = Math.random() * 255 | 0; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 4, 2); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; };
}

// REWIND: håll REW tills bandräknaren står på början. Släpper man glider bandet framåt igen.
function rewind(root, def, { sub, nm, done, api, hjalp }) {
  nm.textContent = t('REWIND TO THE FIRST FRAME');
  sub.innerHTML = t('The last reel only plays from the start. <b>Hold ◀◀ REW</b> until the counter reads 0000. If you let go, the tape creeps forward again.');
  const vis = el('div', 'pz-counter', '1463'); root.append(vis);
  const m = meter(root, t('REWIND'));
  const knapp = el('button', 'vcr big pz-rew', `◀◀ ${t('REW')}`); root.append(knapp);
  hjalp([t('Press and keep your finger on the button. It takes a few seconds.')], { sek: 60, fel: 9, ledSek: [12] });
  let run = true, hall = false, v = 1, last = tid();
  const ned = (e) => { e.preventDefault(); hall = true; A.rewind?.(); }, upp = () => { hall = false; };
  knapp.addEventListener('pointerdown', ned); knapp.addEventListener('pointerup', upp); knapp.addEventListener('pointerleave', upp); knapp.addEventListener('pointercancel', upp);
  const loop = () => {
    if (!run) return;
    const n = tid(), dt = Math.min(0.1, n - last); last = n;
    v = Math.max(0, Math.min(1, v + (hall ? -dt / def.sek : dt / 8)));
    vis.textContent = String(Math.round(v * 1463)).padStart(4, '0'); m.set(1 - v, hall);
    if (v <= 0) { run = false; done(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; };
}
