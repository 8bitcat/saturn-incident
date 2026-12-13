// Allt ljud görs i Web Audio, utan ljudfiler (samma grund som 2011 Jupiter Incident): bandsus och brum från en
// gammal videobandspelare, BRIGHTWAVE-jinglar, burkskratt, applåder, telefonerna på röstlinjen, gruset mot skrovet,
// radions tickande, spolning, trackingstörningar och minispelens toner. Startas vid första tryck (iOS kräver det).
let ctx = null, master = null, noiseBuf = null, bed = null, hum = null, tone = null;
let muted = false, musikAv = false, tystEl = null, topp = null, musOnskad = 0;

// iPhone: Web Audio följer annars ljudlöst-knappen. 'playback' = som en videoapp. Äldre iOS: ett tyst <audio> i loop.
function ljudlage() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* ok */ }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (!ios || tystEl) return;
  try {
    const n = 2000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, str) => [...str].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    tystEl = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); tystEl.loop = true; tystEl.setAttribute('playsinline', '');
    tystEl.play().catch(() => { tystEl = null; });
  } catch { tystEl = null; }
}
for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, () => initAudio(), true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });

// «Spelas nu» på låsskärmen: annars visar iOS sidans adress
export function nuSpelas(rad = '') {
  const ms = navigator.mediaSession; if (!ms || typeof MediaMetadata === 'undefined') return;
  try {
    const src = new URL('css/ikon-512.png', location.href).href;
    ms.metadata = new MediaMetadata({ title: rad || '2011 Saturn Incident', artist: rad ? '2011 Saturn Incident' : 'Meridian dailies', album: 'SIX TO SATURN', artwork: [{ src, sizes: '512x512', type: 'image/png' }] });
    ms.setActionHandler('play', () => { initAudio(); ms.playbackState = 'playing'; });
    ms.setActionHandler('pause', () => { ctx?.suspend().catch(() => {}); ms.playbackState = 'paused'; });
    ms.playbackState = 'playing';
  } catch { /* äldre webbläsare */ }
}

export function initAudio() {
  ljudlage();
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!navigator.mediaSession?.metadata) nuSpelas();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
  topp = ctx.createAnalyser(); topp.fftSize = 2048; master.connect(topp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // bandsuset: brus genom ett högpassfilter, nivån styrs av setStatic
  const n = noise(true), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
  const g = ctx.createGain(); g.gain.value = 0; n.connect(hp); hp.connect(g); g.connect(master); n.start();
  bed = { g };
  // brummet från bandspelaren (60 Hz + övertoner, mycket lågt) – setHum
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), hg = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = 'sine'; o.frequency.value = 120; o2.type = 'triangle'; o2.frequency.value = 60; lp.type = 'lowpass'; lp.frequency.value = 400;
  hg.gain.value = 0; o.connect(lp); o2.connect(lp); lp.connect(hg); hg.connect(master); o.start(); o2.start();
  hum = { g: hg };
  setTimeout(() => { if (musOnskad > 0) setMusic(musOnskad); }, 0);
}

export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05); }
export function setMusikAv(av) { musikAv = av; setMusic(musOnskad); }
function noise(loop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; if (loop) s.loopStart = Math.random(); return s; }
const now = () => ctx.currentTime;
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };

export function setStatic(level, t = 0.2) { if (bed) bed.g.gain.setTargetAtTime(Math.max(0, level) * 0.12, now(), t); }
export function setHum(level, t = 0.6) { if (hum) hum.g.gain.setTargetAtTime(Math.max(0, level) * 0.05, now(), t); }

export function blip(f = 1200, len = 0.04, vol = 0.06) {
  if (!ctx) return;
  const t = now(), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.01);
}
// knapparna i menyerna: en mekanisk knapp på en videobandspelare (klick + kort motorsurr)
export function knapp(hog = false) {
  if (!ctx) return;
  const t = now(), n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  bp.type = 'bandpass'; bp.frequency.value = hog ? 2600 : 1700; bp.Q.value = 2; env(g, t, 0.002, 0.35, 0.03);
  n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.05);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hog ? 140 : 95, t + 0.03); o.frequency.linearRampToValueAtTime(hog ? 180 : 120, t + 0.12);
  og.gain.setValueAtTime(0, t + 0.03); og.gain.linearRampToValueAtTime(0.025, t + 0.05); og.gain.linearRampToValueAtTime(0, t + 0.14);
  o.connect(og); og.connect(master); o.start(t + 0.03); o.stop(t + 0.15);
}
// kassetten åker in i bandspelaren
export function inmatning() {
  if (!ctx) return;
  const t = now();
  [0, 0.18, 0.42].forEach((d, i) => { const n = noise(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900 + i * 500; env(g, t + d, 0.003, 0.5, 0.08); n.connect(lp); lp.connect(g); g.connect(master); n.start(t + d); n.stop(t + d + 0.12); });
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t + 0.45); o.frequency.linearRampToValueAtTime(110, t + 1.1);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  g.gain.setValueAtTime(0, t + 0.45); g.gain.linearRampToValueAtTime(0.06, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 1.15);
  o.connect(lp); lp.connect(g); g.connect(master); o.start(t + 0.45); o.stop(t + 1.2);
}

export function glitchSnd(amount = 1) {
  if (!ctx) return;
  const t0 = now();
  for (let i = 0; i < 6 * amount; i++) {
    const t = t0 + Math.random() * 0.5 * amount, n = noise(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 4000;
    g.gain.setValueAtTime(0.22, t); g.gain.setValueAtTime(0, t + 0.02 + Math.random() * 0.06);
    n.connect(hp); hp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.1);
  }
}
// trackingstörningen: suset sveper och en låg ton vobblar (bandet glider i spelaren)
export function tracking(amount = 0.6) {
  if (!ctx) return;
  const t = now(), d = 0.8 + amount * 1.4, n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  bp.type = 'bandpass'; bp.Q.value = 1.5; bp.frequency.setValueAtTime(900, t);
  for (let k = 0; k < 6; k++) bp.frequency.linearRampToValueAtTime(600 + Math.random() * 2400, t + (k + 1) * d / 6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18 * amount + 0.05, t + 0.1); g.gain.linearRampToValueAtTime(0, t + d);
  n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + d + 0.05);
  const o = ctx.createOscillator(), og = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  o.type = 'square'; o.frequency.value = 59; lfo.frequency.value = 7; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency);
  og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.03, t + 0.1); og.gain.linearRampToValueAtTime(0, t + d);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
  o.connect(lp); lp.connect(og); og.connect(master); o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
}
// spolning bakåt: bandet tjuter uppåt och tjattrar
export function rewind(sec = 1.4) {
  if (!ctx) return;
  const t = now(), o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(2600, t + sec);
  bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.2;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.15); g.gain.setValueAtTime(0.06, t + sec - 0.1); g.gain.linearRampToValueAtTime(0, t + sec);
  o.connect(bp); bp.connect(g); g.connect(master); o.start(t); o.stop(t + sec + 0.05);
  for (let i = 0; i < 26; i++) { const tt = t + (i / 26) * sec, n = noise(), hp = ctx.createBiquadFilter(), ng = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 2500; env(ng, tt, 0.002, 0.08, 0.02); n.connect(hp); hp.connect(ng); ng.connect(master); n.start(tt); n.stop(tt + 0.04); }
}

// burkskratt: tio röster som säger «ha» om och om, genom formantfilter (vokalen a)
export function laugh(sec = 2.6, styrka = 1) {
  if (!ctx) return;
  const t0 = now() + 0.03, ut = ctx.createGain(); ut.gain.setValueAtTime(0, t0); ut.gain.linearRampToValueAtTime(styrka, t0 + 0.25); ut.gain.setValueAtTime(styrka, t0 + sec * 0.6); ut.gain.linearRampToValueAtTime(0, t0 + sec);
  const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 760; f1.Q.value = 3; f2.frequency.value = 1150; f2.Q.value = 4;
  const sum = ctx.createGain(); sum.gain.value = 1.6; sum.connect(f1); sum.connect(f2); f1.connect(ut); f2.connect(ut); ut.connect(master);
  for (let v = 0; v < 10; v++) {
    const f0 = 140 + Math.random() * 190; let t = t0 + Math.random() * 0.4;
    while (t < t0 + sec - 0.2) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * (1 + Math.random() * 0.06), t); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + 0.13);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.14);
      o.connect(g); g.connect(sum); o.start(t); o.stop(t + 0.16);
      t += 0.16 + Math.random() * 0.08 + (Math.random() < 0.15 ? 0.35 : 0);
    }
  }
  const n = noise(), bp = ctx.createBiquadFilter(), ng = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8; ng.gain.value = 0.05;
  n.connect(bp); bp.connect(ng); ng.connect(ut); n.start(t0); n.stop(t0 + sec);
}
// studiopubliken applåderar: hundratals små klapp som sväller och klingar av
export function applause(sec = 3) {
  if (!ctx) return;
  const t0 = now() + 0.02, n = Math.round(sec * 70);
  for (let i = 0; i < n; i++) {
    const k = i / n, t = t0 + k * sec + Math.random() * 0.05, a = Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * (1 - Math.max(0, k - 0.6) / 0.4);
    const s = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 1800; bp.Q.value = 1.4;
    env(g, t, 0.002, 0.02 + a * 0.16 * Math.random(), 0.035); s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + 0.06);
  }
  bling(t0);
}
// BRIGHTWAVE-jingeln: tre ljusa ackordslag och en glittrande topp (2011 års programvinjett)
export function bling(t0) {
  if (!ctx) return;
  t0 = t0 ?? now();
  [[64, 68, 71, 76], [66, 69, 73, 78], [68, 71, 76, 80]].forEach((ack, i) => {
    const t = t0 + i * 0.16;
    ack.forEach((m) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.value = hz(m); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; env(g, t, 0.01, 0.022, i === 2 ? 0.9 : 0.14); o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + 1.1); });
  });
  for (let i = 0; i < 8; i++) { const t = t0 + 0.5 + i * 0.05, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(88 + (i % 4) * 3); env(g, t, 0.005, 0.03, 0.3); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4); }
}
// telefonerna på röstlinjen: amerikansk ringsignal (440+480 Hz, 2 s på), n telefoner om varandra
export function phone(n = 6) {
  if (!ctx) return;
  const t0 = now() + 0.02, antal = Math.min(9, n);
  for (let k = 0; k < antal; k++) {
    const t = t0 + k * (3.2 / antal) + Math.random() * 0.2, len = 1.4 + Math.random() * 0.6, pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, vol = 0.03 / (1 + k * 0.12);
    const g = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain(); am.type = 'square'; am.frequency.value = 20; amg.gain.value = vol * 0.5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.02); g.gain.setValueAtTime(vol * 0.5, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.03);
    am.connect(amg); amg.connect(g.gain);
    for (const f of [440, 480]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + len + 0.05); }
    am.start(t); am.stop(t + len + 0.05);
    if (pan) { pan.pan.value = (Math.random() * 2 - 1) * 0.8; g.connect(pan); pan.connect(master); } else g.connect(master);
  }
}
// radion tickar som en klocka (Saturnus kilometervågor): n tick
export function tick(n = 3, mellan = 0.62) {
  if (!ctx) return;
  const t0 = now() + 0.05;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * mellan, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.03);
    env(g, t, 0.001, 0.12, 0.05); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.08);
    const s = noise(), hp = ctx.createBiquadFilter(), sg = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 3500; env(sg, t, 0.001, 0.12, 0.015); s.connect(hp); hp.connect(sg); sg.connect(master); s.start(t); s.stop(t + 0.03);
  }
}
// grus och is mot skrovet: metalliska pling med eko
export function ping(n = 6) {
  if (!ctx) return;
  const t0 = now() + 0.02;
  for (let i = 0; i < n; i++) {
    const t = t0 + Math.random() * (0.4 + n * 0.12), f = 2200 + Math.random() * 3600;
    for (const [mul, a] of [[1, 0.06], [2.76, 0.025], [5.4, 0.012]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * mul / 2; env(g, t, 0.001, a, 0.25 + Math.random() * 0.3); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.7); }
    const s = noise(), hp = ctx.createBiquadFilter(), sg = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 4000; env(sg, t, 0.001, 0.2, 0.01); s.connect(hp); hp.connect(sg); sg.connect(master); s.start(t); s.stop(t + 0.03);
  }
}
// kamerans slutare när ett ansikte loggas
export function slutare() {
  if (!ctx) return;
  const t = now();
  [0, 0.07].forEach((d, i) => { const n = noise(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = i ? 2400 : 1500; bp.Q.value = 1.2; env(g, t + d, 0.001, 0.4, 0.04); n.connect(bp); bp.connect(g); g.connect(master); n.start(t + d); n.stop(t + d + 0.07); });
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 2093; env(g, t + 0.1, 0.002, 0.03, 0.08); o.connect(g); g.connect(master); o.start(t + 0.1); o.stop(t + 0.22);
}
// ett ansikte som inte loggades: tonen faller och bruset tar det
export function glomt() {
  if (!ctx) return;
  const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(70, t + 1.4);
  g.gain.setValueAtTime(0.08, t); g.gain.linearRampToValueAtTime(0, t + 1.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.55);
  glitchSnd(0.8);
}
// notisplinget och den låga stötten i skräckögonblick
export function ding() {
  if (!ctx) return;
  const t0 = now();
  [[1568, 0], [2093, 0.11]].forEach(([f, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; env(g, t0 + d, 0.008, 0.09, 0.5); o.connect(g); g.connect(master); o.start(t0 + d); o.stop(t0 + d + 0.55); });
}
export function stinger(styrka = 1) {
  if (!ctx) return;
  const t0 = now();
  [233, 247, 262, 370].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? 'square' : 'sawtooth';
    o.frequency.setValueAtTime(f * 1.5, t0); o.frequency.exponentialRampToValueAtTime(f * 0.6, t0 + 1.2);
    g.gain.setValueAtTime(0.1 * styrka, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 1.35);
  });
}
// minispelens toner: en ren ton som kan slås på och av, och ett kort pip i en given frekvens
export function setTone(on, freq = 440, vol = 0.04) {
  if (!ctx) return;
  if (on && !tone) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); tone = { o, g }; }
  if (!tone) return;
  if (!on) { tone.g.gain.setTargetAtTime(0, now(), 0.02); return; }
  tone.o.frequency.setTargetAtTime(freq, now(), 0.01); tone.g.gain.setTargetAtTime(vol, now(), 0.01);
}
export function stopTone() { if (!tone) return; const t = tone; tone = null; t.g.gain.setTargetAtTime(0, now(), 0.03); setTimeout(() => { try { t.o.stop(); } catch { /* ok */ } }, 300); }
export function pip(f = 1000, len = 0.08, vol = 0.07, typ = 'sine', nar = 0) {
  if (!ctx) return;
  const t = now() + nar, o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.setValueAtTime(vol, t + len - 0.01); g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.02);
}
// spelaren klarade något: två glada toner + BRIGHTWAVE-glitter
export function klar() { if (!ctx) return; pip(784, 0.1, 0.07, 'square'); pip(1175, 0.22, 0.07, 'square', 0.1); bling(now() + 0.3); }
export function fel() { if (!ctx) return; pip(180, 0.25, 0.08, 'sawtooth'); glitchSnd(0.4); }

// högsta nivån just nu (0–1), för testerna
export function niva() { if (!topp) return 0; const d = new Float32Array(topp.fftSize); topp.getFloatTimeDomainData(d); return d.reduce((m, x) => Math.max(m, Math.abs(x)), 0); }

// ---------- musiken i menyerna: en sliten VHS-loungeslinga (programmets väntemusik från 2011) ----------
// E♭-dur med elpianoackord Ebmaj9 – Cm9 – Abmaj7(#11) – B♭6sus4, bandet vobblar (wow och flutter), och ibland
// saktar hela bandet in en halvton som om spelaren tappar fart. Tystnar när en rulle eller ett minispel öppnas.
const ACKORD = [[39, 55, 58, 62, 65], [36, 55, 58, 62, 63], [44, 55, 60, 62, 67], [46, 56, 58, 62, 65]];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
let mus = null;
function musikBuss() {
  if (mus) return mus;
  const ut = ctx.createGain(); ut.gain.value = 0; ut.connect(master);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(ut);
  const eko = ctx.createDelay(1); eko.delayTime.value = 0.36; const ekoG = ctx.createGain(); ekoG.gain.value = 0.3; eko.connect(ekoG); ekoG.connect(eko); ekoG.connect(lp);
  const wow = ctx.createOscillator(), wowG = ctx.createGain(); wow.frequency.value = 0.55; wowG.gain.value = 9; wow.connect(wowG); wow.start();
  const flt = ctx.createOscillator(), fltG = ctx.createGain(); flt.frequency.value = 6.3; fltG.gain.value = 3; flt.connect(fltG); flt.start();
  mus = { ut, lp, eko, wowG, fltG, niva: 0, nasta: 0, i: 0, timer: 0 };
  return mus;
}
function ackord(t0, notes, sakta) {
  const LEN = 4.2, g = ctx.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + 0.04); g.gain.exponentialRampToValueAtTime(0.25, t0 + LEN * 0.8); g.gain.linearRampToValueAtTime(0, t0 + LEN + 0.6);
  g.connect(mus.lp); g.connect(mus.eko);
  notes.forEach((m, i) => {
    const bas = i === 0, o = ctx.createOscillator(), og = ctx.createGain();
    o.type = bas ? 'triangle' : 'sine'; o.frequency.value = hz(bas ? m + 12 : m); og.gain.value = bas ? 0.07 : 0.03;
    mus.wowG.connect(o.detune); mus.fltG.connect(o.detune);
    if (sakta) o.detune.setValueAtTime(0, t0 + LEN * 0.55); if (sakta) o.detune.linearRampToValueAtTime(-110, t0 + LEN);
    o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + LEN + 0.7);
    if (!bas) { const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'sine'; o2.frequency.value = hz(m) * 4; env(g2, t0, 0.003, 0.012, 0.5); o2.connect(g2); g2.connect(g); o2.start(t0); o2.stop(t0 + 0.6); }
  });
  return LEN;
}
function musikVarv() {
  if (!mus || mus.niva <= 0) { if (mus) mus.timer = 0; return; }
  mus.timer = setTimeout(musikVarv, 400);
  if (ctx.state !== 'running') return;
  const t = now();
  if (mus.nasta < t + 1.2) { const s = Math.max(mus.nasta, t + 0.1); const sakta = mus.i > 6 && Math.random() < 0.12; mus.nasta = s + ackord(s, ACKORD[mus.i++ % ACKORD.length], sakta); }
}
export function setMusic(niva = 1) {
  musOnskad = niva;
  if (!ctx) return;
  musikBuss();
  const n = musikAv ? 0 : niva;
  mus.niva = n;
  mus.ut.gain.setTargetAtTime(n * 0.8, now(), n > 0 ? 1.2 : 0.4);
  if (n > 0 && !mus.timer) musikVarv();
}
