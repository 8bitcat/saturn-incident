// Restaureringen före varje rulle (puzzle i story.js). Byggda för en tumme på en telefon: stora reglage, tryck och gnugg.
//   timecode – rulle 1: dra ljudspåret tills smällen i bild och pipet i ljudet ligger i synk (drift = var målet ligger)
//   occult   – rulle 2: en stjärna blinkar bakom ringarna i morse; läs bokstäverna (svaret = word)
//   clean    – rulle 3: gnugga bort bruset från rutan tills stolen syns, säg vem som sitter där (who)
//   tally    – rulle 4: räkna strecken på röstkortet (marks), inte det BRIGHTWAVE säger (callers)
// mountPuzzle(root, def, { onSolve, onFail, reelNr, namn }) → { stop(), solve() }   namn(who) = namnet som det syns (glömd → ▒▒▒)
import * as A from './audio.js';
import { t } from './i18n.js';
import { saturnDisc, figur } from './feed.js';
import { SIX } from './story.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const tid = () => performance.now() / 1000;
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

export function mountPuzzle(root, def, { onSolve, onFail, reelNr, namn = (w) => w }) {
  root.innerHTML = '';
  const head = el('div', 'pz-head', `<div class="pz-title">${t('RESTORE · REEL {0}', String(reelNr).padStart(2, '0'))}</div><div class="pz-name"></div><div class="pz-sub"></div>`);
  root.append(head);
  const sub = head.querySelector('.pz-sub'), nm = head.querySelector('.pz-name');
  const api = { stop() {}, solve: () => done() };
  let solved = false;
  const done = () => { if (solved) return; solved = true; api.stop(); A.stopTone(); A.setStatic(0); A.klar(); root.classList.add('pz-ok'); onSolve(); };
  const fail = () => { A.fel(); onFail && onFail(); };
  const F = { timecode, occult, clean, tally }[def.type];
  if (F) F(root, def, { sub, nm, done, api, fail, namn });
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
function timecode(root, def, { sub, nm, done, api }) {
  nm.textContent = t('A/V SYNC');
  sub.innerHTML = def.tutorial
    ? t('The reel has drifted: the sound comes late. <b>Drag the sound track</b> until the bang lines up with the white flash frame. Then hold it.')
    : t('Line up the bang with the flash frame and hold it.');
  const { cv, ctx, wrap } = canvasBox(root, 0.62);
  const m = meter(root, t('SYNC LOCK'));
  const rad = el('label', 'pz-slider', `<span>◀ ${t('SOUND')} ▶</span>`); const inp = el('input'); inp.type = 'range'; inp.min = 0; inp.max = 1000;
  const mal = def.drift, start = mal > 0.5 ? mal - 0.34 : mal + 0.34;
  inp.value = Math.round(start * 1000); rad.append(inp); root.append(rad);
  if (def.tutorial) { const hand = el('div', 'pz-hint', `<span>☝</span> ${t('drag')}`); wrap.append(hand); inp.addEventListener('input', () => hand.remove(), { once: true }); }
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
    // spelhuvudet
    ctx.fillStyle = inne ? 'rgba(143,240,164,0.9)' : 'rgba(255,79,176,0.9)'; ctx.fillRect(mid - 1, by - 2, 2, ay + ah - by + 4);
    ctx.fillStyle = '#f4f1e8'; ctx.font = `bold ${Math.round(w / 34)}px "Courier New", monospace`; ctx.textAlign = 'left';
    ctx.fillText(`${t('OFFSET')} ${fel >= 0 ? '+' : '−'}${String(Math.round(Math.abs(fel) * 30)).padStart(2, '0')} ${t('FRAMES')}`, w * 0.03, ay + ah + h * 0.065);
    A.setStatic(0.1 + Math.min(1, Math.abs(fel) * 3) * 0.3, 0.1);
    if (lock >= 1) { run = false; done(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.stop = () => { run = false; A.setStatic(0); };
}

// ---------- OCCULT: stjärnan bakom ringarna blinkar i morse ----------
const MORSE = { S: '...', I: '..', X: '-..-', H: '....', E: '.', T: '-', O: '---', A: '.-', N: '-.', M: '--' };
function occult(root, def, { sub, nm, done, api, fail }) {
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
  const bort = el('button', 'pz-key pz-back', '⌫'); bort.onclick = () => { A.knapp(); skrivet = skrivet.slice(0, -1); rita(); }; knappar.append(bort);
  let run = true, t0 = tid(), var0 = false;
  const ljuskurva = [];
  const loop = () => {
    if (!run) return;
    const w = cv.width, h = cv.height, nu = (tid() - t0) % varv, pa = pulser.some(([a, b]) => nu >= a && nu < b);
    if (pa !== var0) { if (pa) A.setTone(true, 880, 0.035); else A.setTone(false); var0 = pa; }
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
function clean(root, def, { sub, nm, done, api, fail, namn }) {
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
function tally(root, def, { sub, nm, done, api, fail }) {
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
  ok.onclick = () => {
    if (n === def.marks) { msg.textContent = t('{0} marks. {1} callers. Who cast the other {2}?', def.marks, def.callers, def.marks - def.callers); done(); return; }
    fail(); msg.textContent = n === def.callers ? t("That's what Brightwave says. Count what's on the card.") : t("That doesn't match the card. Count again.");
  };
  A.setStatic(0.06);
  api.stop = () => A.setStatic(0);
  api.satt = (v) => { n = v; visa(); };   // (testerna)
  void tid;
}
