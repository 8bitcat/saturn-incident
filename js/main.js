// 2011 SATURN INCIDENT – spelets skal: start, forumnamn, rullarna (REELS), tråden, dokumenten (FILES), besättningen
// (CREW), uppspelningen, LOG-mekaniken, minispelen, köpet, notiserna, betygsfrågan, «Fler spel» och statistiken.
// Berättelsen ligger i story.js (STORY.md). Utseendet är VHS-band och realityserie 2011 – inte Jupiters radio.
// All text går genom t() (js/i18n.js). Spelets texter är engelska.
import { VERSION, SAVE_KEY, APP_ID, slappDatum, slappt, nu } from './config.js';
import { t } from './i18n.js';
import { REELS, COMING, INTRO_POSTS, DOCS, CREW, SIX, LABELS, BOARD, ALWAYS_POST, ENDINGS, SVAR, KOM, TAVLA, TAVLA_KLAR, LOOP, LOOP_POST } from './story.js';
import { Feed, portratt, tallyPortratt } from './feed.js';
import { ACHIEVEMENTS, TALLY_FILE } from './samling.js';
import { mountPuzzle } from './puzzles.js';
import * as A from './audio.js';
import * as K from './kop.js';
import * as NT from './notiser.js';
import { betygOgonblick, betygsattLank } from './betyg.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appuppdatering.js';
import * as GC from './gc.js';
import { startaLankar } from './lankar.js';
import * as GD from './guide.js';
import * as DO from './dropout.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view'), ov = $('#overlay'), tabs = $('#tabs');
const Q = new URLSearchParams(location.search);
const pad = (n) => String(n).padStart(2, '0');
const REEL = (id) => REELS.find((r) => r.id === id);
const sleep0 = (ms) => new Promise((r) => setTimeout(r, ms));
const stat = (h) => { try { globalThis.stats8?.h(h); } catch { /* ok */ } };

// ---------- sparfil ----------
// log = { [LOG-id]: { DALE: true, … } } – vilka ansikten spelaren har loggat (unionen av alla genomspelningar: bandet
// minns). missad = { PERSON: rullen där personen först glömdes }, aterfunnen = { PERSON: true } när hen hittats igen.
// Utbyggnaden (rulle 5–8) lägger till fält; gamla sparfiler får dem från fresh() vid laddningen:
//   pussel = { rulle: { fel, hoppat, exakt } } bästa resultatet per minispel
//   etiketter = { rulle: tid } hittade bandetiketter (E3), look = 'standard' | 'broadcast' (belöningen, SETUP)
//   bedrifter = { id: tid } (E5, samling.js), premiar = rullen som sågs inom ett dygn från sändningen
//   oppnat = { rulle: true } (NEW-märket på rulle 5–8 försvinner), annonserad = { rulle: true } («Previously on…»-rutan)
//   sett = { bedr, etik, vol, tally } – vad spelaren har sett på FILES/CREW (NEW-märkena, E6)
//   gc = { id: true } bedrifter som Game Center har tagit emot (1.1, js/gc.js)
//   svar = { rulle: 0|1|2 } vad spelaren svarade i tråden efter rullen (s3, SVAR i story.js)
//   tavla = { fall: tid } rätt kopplade fall på bevistavlan (s4, TAVLA i story.js)
//   loop = { rulle: tid } rullar sedda i LOOP 2,078 efter slutet (s6, LOOP i story.js)
const fresh = () => ({ v: 1, handle: '', decoded: {}, played: {}, read: {}, seen: {}, log: {}, missad: {}, aterfunnen: {}, sound: true, music: true, fast: false, runs: 0, sessioner: 0, loggat: false,
  pussel: {}, etiketter: {}, look: 'standard', bedrifter: {}, premiar: 0, oppnat: {}, annonserad: {}, sett: { bedr: {}, etik: {}, vol: {}, tally: false }, gc: {}, svar: {}, tavla: {}, loop: {} });
let S;
let fanns = false;
try { const r = localStorage.getItem(SAVE_KEY); const j = JSON.parse(r || 'null'); fanns = !!j?.handle; S = { ...fresh(), ...(j && j.v ? j : {}) }; S.sett = { ...fresh().sett, ...(S.sett || {}) }; S.svar ||= {}; S.tavla ||= {}; S.loop ||= {}; } catch { S = fresh(); }
const save = () => { S.sedd = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* ok */ } };
if (S.handle) { S.sessioner++; save(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S.handle) save(); });
A.setMuted(!S.sound); A.setMusikAv(!S.music);
globalThis.stats8?.start('saturnincident', { version: VERSION, befintlig: fanns });

const today = () => new Date().toISOString().slice(0, 10);
const sub = (s) => String(s).replaceAll('{handle}', S.handle || 'anon').replaceAll('{today}', today());

// ---------- LOG: vem är loggad, vem är glömd ----------
const LOGS = {};   // LOG-id → { reel, folk }
for (const r of REELS) for (const e of r.ev) if (e.k === 'log') LOGS[e.id] = { reel: r.id, folk: e.folk };
// glömd = finns i en LOG som spelaren har mött men inte loggat. Det enda sättet tillbaka: spela om rullen och logga hen.
export function glomda() {
  const g = new Set();
  for (const [id, L] of Object.entries(LOGS)) { const l = S.log[id]; if (!l) continue; for (const w of L.folk) if (!l[w]) g.add(w); }
  return g;
}
const glomd = (w) => glomda().has(w);
const namn = (w) => (glomd(w) ? '▒▒▒' : CREW[w]?.name || w);
// personernas namn i text (repliker, dokument, tråden) – glömda blir ▒
const ORD = { DALE: ['Dale', 'Whitaker', 'Captain', 'Capt'], PRIYA: ['Priya', 'Nair'], LENA: ['Lena', 'Kowalski'], MARCUS: ['Marcus', 'Moose', 'Bell'], SAM: ['Sam', 'Samantha', 'Delgado'], ELI: ['Eli', 'Cho'] };
function skrubba(text, g = glomda()) {
  let s = String(text);
  for (const w of g) for (const o of ORD[w] || []) s = s.replace(new RegExp(`(?<![A-Za-z])${o}(?![A-Za-z])`, 'gi'), (m) => '▒'.repeat(m.length));
  return s;
}
const tt = (s, g) => sub(skrubba(t(s), g));
// en LOG är klar: spara, och räkna ut vem som blev glömd eller hittades igen
function sparaLogg(id, loggade) {
  const fore = glomda();
  const l = S.log[id] || (S.log[id] = {});
  for (const w of loggade) l[w] = true;
  for (const w of LOGS[id].folk) if (!l[w]) l[w] = false;
  S.loggat = true;
  const efter = glomda(), nya = [...efter].filter((w) => !fore.has(w)), hittade = [...fore].filter((w) => !efter.has(w));
  for (const w of nya) { if (!S.missad[w]) S.missad[w] = LOGS[id].reel; delete S.aterfunnen[w]; }
  for (const w of hittade) S.aterfunnen[w] = true;
  save();
  return { nya, hittade, efter };
}

// ---------- klocka och räkneverk ----------
setInterval(() => { const d = new Date(); $('#clock').innerHTML = `${pad(d.getHours())}<i>:</i>${pad(d.getMinutes())}`; }, 1000);
$('#clock').textContent = new Date().toTimeString().slice(0, 5);

// ---------- tråden ----------
// Varje inlägg har en nyckel (sedda inlägg sparas per nyckel, eftersom «who is that?»-inläggen kommer och går).
const VEM = {
  DALE: "who is the older guy with the wristwatch? he's flying the ship in reel 1 and he's not on the crew sheet",
  PRIYA: "who is the woman with the stethoscope? she takes everyone's pulse. nobody on the crew list is a doctor",
  LENA: "who's the one at the window with the pencil behind her ear? she knows everything about the storm and nobody knows her",
  MARCUS: "who is the tall guy cracking jokes? the laugh track laughs at him. he's not on the list",
  SAM: "who is that? the girl with the braids, writing on her hand. the crew list says five",
  ELI: "who is holding the camera? somebody has to be. the list says five",
};
const antalRemsor = () => Object.keys(S.dropout || {}).length;
const dropoutIdag = () => !!S.played[1] && antalRemsor() < DO.REMSOR && !(S.dropout || {})[DO.dagNyckel(nu())];
function allPosts() {
  const g = glomda(), out = INTRO_POSTS.map((p, i) => ({ k: 'i' + i, u: p[0], b: p[1] }));
  // efter rulle 8: count_me_in har «alltid» stått överst, ovanför trådstarten – och räknas som sett
  if (S.played[8]) { out.unshift({ k: 'alltid', u: ALWAYS_POST[0], b: ALWAYS_POST[1] }); S.seen.alltid = true; }
  const slutPosts = S.ending && ENDINGS[S.ending] ? ENDINGS[S.ending].posts.map((p, i) => ({ k: `slut:${S.ending}:${i}`, u: p[0], b: p[1] })) : [];
  for (const r of REELS) {
    if (!S.played[r.id]) continue;
    r.posts.forEach((p, i) => out.push({ k: `r${r.id}:${i}`, u: p[0], b: p[1] }));
    // s1: dagens dropout – ett inlägg per tvättad remsa, efter rulle 1
    if (r.id === 1) DO.POSTS.slice(0, antalRemsor()).forEach((p, i) => out.push({ k: 'd:' + i, u: p[0], b: p[1] }));
    // s7: när Halcyon-dokumentet är läst kommenterar kat_static det efter rulle 4
    if (r.id === 4 && S.read.halcyon) out.push({ k: 'halcyon', u: 'kat_static', b: "Someone opened the Halcyon transfer sheet from the reel 4 canister. Same Kestrel, same recorder. If you weren't here for HALCYON_FDR.bin, that thread is still up: 2011 Jupiter Incident. Different planet. Same silence." });
    // s3: den frivillige minns vad du svarade efter förra rullen
    const forra = SVAR[r.id - 1]?.val[S.svar[r.id - 1]];
    if (forra) out.push({ k: 'e:' + r.id, u: forra[2], b: KOM[forra[0]][r.id % 3] + ' "' + forra[1] + '"' });
    // s3: ditt svar efter rullen och den frivilliges svar
    const mitt = SVAR[r.id]?.val[S.svar[r.id]];
    if (mitt) out.push({ k: 's:' + r.id, u: '{handle}', b: mitt[1] }, { k: 's:' + r.id + ':v', u: mitt[2], b: mitt[3] });
    for (const w of SIX) {
      if (S.missad[w] !== r.id) continue;
      if (g.has(w)) out.push({ k: 'g:' + w, u: ['lurker_77', 'reelrat', 'tapehead_99'][SIX.indexOf(w) % 3], b: VEM[w], spok: true });
      else if (S.aterfunnen[w]) out.push({ k: 'f:' + w, u: 'kat_static', b: `Oh. It's ${CREW[w].name === 'MOOSE' ? 'Marcus' : CREW[w].full.replace(/^Capt\. |^Dr\. /, '').split(' ')[0]}. ${CREW[w].full}. How did all of us forget?` });
    }
  }
  // s4: bevistavlans dolda inlägg, i den ordning de kopplades
  TAVLA.filter((f) => S.tavla[f.id]).sort((a, b) => S.tavla[a.id] - S.tavla[b.id]).forEach((f) => out.push({ k: 'b:' + f.id, u: f.post[0], b: f.post[1] }));
  if (TAVLA.every((f) => S.tavla[f.id])) out.push({ k: 'b:klar', u: TAVLA_KLAR[0], b: TAVLA_KLAR[1] });
  out.push(...slutPosts);
  if (REELS.every((r) => S.loop[r.id])) out.push({ k: 'loop', u: LOOP_POST[0], b: LOOP_POST[1] });
  return out;
}
const nyaPosts = () => allPosts().filter((p) => !S.seen[p.k]).length;
function updateBadge() { const n = nyaPosts(), b = $('#badge'); b.hidden = n <= 0; b.textContent = n; nyttMarken(); }

// ---------- samlingarna: bandetiketter (E3), frivilliga (E2), bedrifter (E5) och NEW-märkena (E6) ----------
const nEtiketter = () => LABELS.filter((l) => S.etiketter[l.id]).length;
function mottaFrivilliga() { const m = new Set(); for (const p of allPosts()) if (S.seen[p.k] && BOARD[p.u]) m.add(p.u); return m; }
function kollaBedrifter(tyst = false) {
  const c = { S, glomda: glomda(), LOGS, etiketter: nEtiketter(), LABELS: LABELS.length, lasta: DOCS.filter((d) => S.read[d.id]).length, DOCS: DOCS.length, mott: mottaFrivilliga().size, BOARD: Object.keys(BOARD).length };
  const nya = ACHIEVEMENTS.filter((a) => !S.bedrifter[a.id] && a.ok(c));
  if (!nya.length) return nya;
  for (const a of nya) { S.bedrifter[a.id] = Date.now(); if (!tyst) toast('★ ' + t('ACHIEVEMENT UNLOCKED'), t(a.title)); }
  save(); updateBadge(); GC.synka(S, save);
  return nya;
}
// NEW på flikarna: en ny rulle är sänd men inte öppnad, nya bedrifter/etiketter, Tallyns kort eller nya frivilliga
function nyttMarken() {
  const ny = {
    reels: REELS.some((r) => r.id >= 5 && slappt(r.id) && !S.played[r.id] && !S.oppnat[r.id]) || dropoutIdag(),
    files: ACHIEVEMENTS.some((a) => S.bedrifter[a.id] && !S.sett.bedr[a.id]) || LABELS.some((l) => S.etiketter[l.id] && !S.sett.etik[l.id]),
    crew: (!!S.played[8] && !S.sett.tally) || (!!S.played[1] && [...mottaFrivilliga()].some((u) => !S.sett.vol[u])),   // u6: inte NEW innan rulle 1
  };
  for (const [k, v] of Object.entries(ny)) tabs.querySelector(`[data-tab=${k}]`)?.classList.toggle('ny', v && tab !== k);
}
// små skyltar överst (bedrift, bandetikett) – en i taget
const toastKo = [];
function toast(rubrik, text) { toastKo.push([rubrik, text]); if (toastKo.length === 1) nastaToast(); }
// a1: skylten väntar medan RESTORED-stämpeln och starten på rullen visas, och läggs nedtill under en rulle (tidkoden sitter överst)
let toastVanta = 0;
function nastaToast() {
  const x = toastKo[0]; if (!x) return;
  if (Date.now() < toastVanta) { setTimeout(nastaToast, toastVanta - Date.now() + 50); return; }
  const d = el('div', 'toast' + (!ov.hidden && ov.classList.contains('play-ov') ? ' nere' : ''), `<small>${esc(x[0])}</small><b>${esc(x[1])}</b>`); $('#app').append(d); A.pip(1568, 0.08, 0.05, 'square');
  setTimeout(() => { d.classList.add('ut'); setTimeout(() => { d.remove(); toastKo.shift(); nastaToast(); }, 350); }, 2600);
}
function userCol(u) {
  if (u === S.handle) return 'var(--cyan)';
  let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h},70%,72%)`;
}

// ---------- flikar ----------
let tab = 'reels';
tabs.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; A.initAudio(); A.knapp(); show(b.dataset.tab);
  if (turSteg >= 0 && TUR[turSteg]?.[0] === b.dataset.tab) { GD.stang(); setTimeout(() => tur(turSteg + 1), 450); }
});
function show(name) {
  tab = name; tabs.hidden = false; A.setMusic(1); A.setStatic(0); A.setHum(0.3);
  tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  view.scrollTop = 0; view.className = 'tab-' + name; view.onclick = null;
  ({ reels: renderReels, thread: renderThread, files: renderFiles, crew: renderCrew, settings: renderSettings })[name]();
  updateBadge();
}

// ---------- start ----------
let feed = null;
function boot() {
  tabs.hidden = true; A.initAudio(); A.setMusic(1);
  const nasta = nextReel();
  view.className = 'tab-boot';
  view.innerHTML = `<div class="boot">
    <div class="tv"><canvas id="bootcv"></canvas></div>
    <div class="logo"><small>${esc(t('BRIGHTWAVE · UNAIRED FOOTAGE'))}</small><h1>2011 SATURN<br>INCIDENT</h1><div class="six"><b>SIX</b> TO <b>SATURN</b> · ${esc(t('MERIDIAN DAILIES'))}</div></div>
    <p class="warn">${esc(t('A work of fiction. Any resemblance to real missions or people is coincidental. Psychological horror. Best with headphones.'))}</p>
    <button class="vcr big" id="go"><span class="ic">▶</span>${esc(t('PLAY'))}<small>${esc(nasta ? `REEL ${pad(nasta.id)} · ${t(nasta.title)}` : t('TAPE LIBRARY'))}</small></button>
    <div class="boot-row"><button class="vcr" id="lib"><span class="ic">⏏</span>${esc(t('REELS'))}</button><button class="vcr" id="more"><span class="ic">✚</span>${esc(t('MORE GAMES'))}</button></div>
    <div class="sysver" id="sysver"></div>
  </div>`;
  visaVersion();
  // guiden steg 1 (ny spelare): PLAY
  if (!S.handle && S.guide !== 'klar') { S.guide = 1; GD.peka('#go', { nr: 1, rubrik: t('Load the first reel'), text: t('Tap PLAY. The board will ask for a handle.'), onSkip: guideKlar }); }
  feed?.stop(); feed = new Feed($('#bootcv')); feed.look = S.look; feed.tc = 'LOOP 2,077'; feed.datum = 'JAN 09 2011'; feed.staticBase = 0.08; feed.setScene({ s: 'saturnus' }); feed.resize(); feed.start();
  $('#go').onclick = () => {
    GD.stang(); A.initAudio(); A.knapp(true); A.inmatning(); feed.fx('tracking', 1);
    setTimeout(() => {
      feed.stop();
      if (!S.handle) return askHandle();
      const r = nextReel();
      show('reels');
      if (r) openReel(r);
    }, 650);
  };
  $('#lib').onclick = () => { GD.stang(); A.knapp(); feed.stop(); if (!S.handle) askHandle(); else show('reels'); };
  $('#more').onclick = () => { A.knapp(); fler(); };
  comeback();
}
// E6: «Previously on SIX TO SATURN…» när en ny rulle har gått i luften sedan förra besöket (en gång per rulle). Visas bara
// för den som har sett rullen före – annars markeras rullen tyst som annonserad.
function comeback() {
  if (!S.handle) return;
  const sanda = REELS.filter((r) => r.id >= 5 && slappt(r.id) && !S.annonserad[r.id]);
  if (!sanda.length) return;
  sanda.forEach((r) => { S.annonserad[r.id] = true; }); save();
  const r = sanda.find((x) => !S.played[x.id] && S.played[x.id - 1]);
  if (!r) return;
  const m = el('div', 'modal', `<div class="bumper prev"><small>BRIGHTWAVE</small><h3>${esc(t('PREVIOUSLY ON SIX TO SATURN…'))}</h3>
    <p class="recap">${esc(sub(skrubba(t(r.recap || ''))))}</p>
    <div class="onair"><span class="nytag">${esc(t('NEW'))}</span> REEL ${pad(r.id)} · ${esc(t(r.title))}</div><p>${esc(t('is on the air.'))}</p>
    <button class="vcr big" id="cbgo"><span class="ic">▶</span>${esc(t('WATCH NOW'))}</button><button class="vcr" id="cbnej">${esc(t('LATER'))}</button></div>`);
  view.append(m);
  $('#cbgo', m).onclick = () => { A.initAudio(); A.knapp(true); m.remove(); feed?.stop(); show('reels'); openReel(r); };
  $('#cbnej', m).onclick = () => { A.knapp(); m.remove(); };
}
async function visaVersion() {
  const box = $('#sysver'); if (!box) return;
  const i = await appinfo();
  if (!box.isConnected) return;
  box.textContent = `SYS GAME ${i.spel} · APP ${i.app || 'WEB'} · OTA ${i.paket || '–'}${i.vantar ? ` · NEXT ${i.vantar}` : ''}`;
}
vidAppinfo(visaVersion);

function askHandle() {
  tabs.hidden = true; view.className = 'tab-boot';
  const def = 'anon_' + String(Math.floor(1000 + Math.random() * 9000));
  view.innerHTML = `<div class="boot handle">
    <div class="board-h"><b>/deepsig/</b> › /ringside/</div>
    <p>${esc(t('Twelve tape reels labelled MERIDIAN DAILIES just surfaced on the board. The archive needs volunteers to restore them. Pick a handle – the other archivists will see it.'))}</p>
    <label class="tapelabel"><small>${esc(t('VOLUNTEER'))}</small><input id="h" maxlength="16" value="${def}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <p class="fine">${esc(t('Letters, numbers and _'))}</p>
    <button class="vcr big" id="ok"><span class="ic">●</span>${esc(t('JOIN THE RESTORATION'))}</button>
  </div>`;
  const ok = () => {
    const v = $('#h').value.trim().replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if (v.length < 2) { $('#h').parentNode.classList.add('shake'); setTimeout(() => $('#h').parentNode.classList.remove('shake'), 300); return; }
    GD.stang(); S.handle = v; S.sessioner = Math.max(1, S.sessioner); save(); A.knapp(true); stat('intro_klar'); show('thread');
  };
  if (S.guide === 1) { S.guide = 2; GD.peka(['.handle .tapelabel', '#ok'], { nr: 2, rubrik: t('Join the board'), text: t('Keep the handle or type your own – it will end up on the tapes. Then tap JOIN THE RESTORATION.'), onSkip: guideKlar }); }
  $('#ok').onclick = ok; $('#h').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
}

// ---------- rullarna ----------
function reelState(r) {
  if (S.played[r.id]) return 'done';
  if (!slappt(r.id)) return 'coming';   // skriven men inte sänd än: «NEXT EPISODE» med nedräkning
  if (S.decoded[r.id]) return 'ready';
  const prev = REELS[REELS.indexOf(r) - 1];
  return !prev || S.played[prev.id] ? 'next' : 'locked';
}
const nextReel = () => REELS.find((r) => ['next', 'ready'].includes(reelState(r)));
// rullarna som inte är sända än, i ordning: skrivna rullar före sitt datum + teasers (COMING har titel och teaser för 5–12)
const kommande = () => COMING.filter((c) => !REEL(c.id) || reelState(REEL(c.id)) === 'coming');
const nastaAvsnitt = () => kommande()[0];
const ANTAL = new Set([...REELS, ...COMING].map((r) => r.id)).size;
function nedrakning(ms) {
  if (ms <= 0) return t('UPLOADING…');
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60;
  return d > 0 ? `${d}D ${pad(h)}H ${pad(m)}M` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}
// en reels missade ansikten (glömda personer som först glömdes på den rullen)
const saknasPa = (r) => [...glomda()].filter((w) => Object.entries(LOGS).some(([id, L]) => L.reel === r.id && S.log[id] && S.log[id][w] === false));
let rakna = 0;
function renderReels() {
  clearInterval(rakna);
  const nDone = REELS.filter((r) => S.played[r.id]).length, g = glomda();
  view.innerHTML = `<div class="sec-h"><span>MERIDIAN DAILIES</span><b>${esc(t('{0}/{1} RESTORED', nDone, ANTAL))}</b></div>
    <div class="reelinfo">${esc(t('Raw, unaired footage from SIX TO SATURN (Brightwave, 2011). Cancelled after six episodes "for technical reasons".'))}<br><span class="onTape">${esc(t('FACES ON TAPE'))} <b>${6 - g.size}/6</b></span> <span class="loop">LOOP ${loopNu() ? '2,078' : '2,077'}</span></div>${loopNu() ? `<div class="loopinfo"><b>LOOP 2,078 · ${REELS.filter((r) => S.loop[r.id]).length}/${REELS.length}</b> ${esc(t('The tape has started over. Replay any reel: it is not quite the same this time.'))}</div>` : ''}
    <div id="dropout"></div><div id="reels"></div>`;
  const box = $('#reels');
  dropoutKort($('#dropout'));
  for (const r of REELS) {
    if (reelState(r) === 'coming') continue;
    const st = reelState(r), paid = K.last(r.id) && st !== 'done', miss = st === 'done' ? saknasPa(r) : [];
    // u4: en låst rulle säger efter vilken rulle den öppnas, och rulle 4 visar att den ingår i säsongspasset redan innan
    const prev = REELS[REELS.indexOf(r) - 1], efter = st === 'locked' && prev ? t('AFTER REEL {0}', pad(prev.id)) : '';
    const label = paid ? '🔒 ' + t('SEASON PASS') : { done: '▶ ' + t('REPLAY'), ready: '▶ ' + t('PLAY'), next: '◉ ' + t('RESTORE'), locked: efter || t('NOT YET') }[st];
    // bandetiketten: antalet i besättningen, inte rullens nummer (se tråden: «MERIDIAN – 6», på rulle 1 med en 7:a under)
    // från rulle 5: «MERIDIAN – 5», samma penna, en annan hand (tapehead_99 i tråden efter rulle 4)
    const etikett = r.id === 1 && S.played[2] ? 'MERIDIAN – <s>7</s>6' : r.id >= 5 ? 'MERIDIAN – 5' : 'MERIDIAN – 6';
    const b = el('button', `tape ${st}${paid ? ' paid' : ''}`, `<div class="spine"><span>REEL</span><b>${pad(r.id)}</b></div>
      <div class="lbl"><div class="hand${r.id >= 5 ? ' alt' : ''}">${etikett}</div><div class="ttl">${r.id >= 5 && st !== 'done' && !S.oppnat[r.id] ? `<span class="nytag">${esc(t('NEW'))}</span> ` : ''}${esc(t(r.title))}</div><small>${esc(r.ep)} · ${esc(r.date)}</small>
      ${miss.length ? `<div class="miss">${esc(t('{0} FACE NOT ON TAPE · REPLAY', miss.length))}</div>` : ''}</div>
      <div class="st">${esc(label)}${paid && efter ? `<small>${esc(efter)}</small>` : ''}</div>`);
    b.onclick = () => { A.initAudio(); A.knapp(); openReel(r, b); };
    // a5: en ny rulle att restaurera glider in med spårningsbrus första gången arkivet visar den
    if (st === 'next' && S.nastaVisad !== r.id) { b.classList.add('inglid'); S.nastaVisad = r.id; save(); setTimeout(() => A.tracking(0.4), 250); }
    if (upplast && r.id > K.FREE) { b.classList.add('upplast'); b.style.animationDelay = (r.id - K.FREE - 1) * 0.2 + 's'; }
    box.append(b);
  }
  // nästa avsnitt: släpps en i veckan, med nedräkning
  const kom = kommande();
  // u4: bara nästa avsnitt syns, resten fälls ihop till en rad som öppnas med ett tryck
  let ihop = null;
  if (kom.length > 2 && !S.visaAlla) {
    const sista = kom[kom.length - 1];
    ihop = el('button', 'tape coming ihop', `<div class="spine"><span>REEL</span><b>${pad(kom[1].id)}+</b></div><div class="lbl"><div class="ttl">${esc(t('REELS {0}–{1}', pad(kom[1].id), pad(sista.id)))}</div><small>${esc(t('One a week until {0}', sandDag(slappDatum(sista.id))))}</small></div><div class="st">▾ ${esc(t('SHOW'))}</div>`);
    ihop.onclick = () => { A.knapp(); S.visaAlla = true; save(); renderReels(); };
  }
  for (const c of kom) {
    if (ihop && c !== kom[0]) { if (ihop.isConnected) continue; box.append(ihop); continue; }
    const ms = slappDatum(c.id) - nu(), forst = c === kom[0];
    const b = el('button', 'tape coming' + (forst ? ' first' : ''), `<div class="spine"><span>REEL</span><b>${pad(c.id)}</b></div>
      <div class="lbl"><div class="hand alt">MERIDIAN – ${S.played[4] ? '5' : '▒'}</div><div class="ttl">${forst ? `<span class="nexttag">${esc(t('NEXT EPISODE'))}</span> ` : ''}${esc(t(c.title))}</div><small>${esc(sub(t(c.teaser)))}</small></div>
      <div class="st"><span class="cd" data-id="${c.id}">${esc(nedrakning(ms))}</span></div>`);
    b.onclick = () => { A.knapp(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 300); };
    box.append(b);
  }
  rakna = setInterval(() => { if (tab !== 'reels' || !$('#reels')) return clearInterval(rakna); document.querySelectorAll('.cd').forEach((x) => { x.textContent = nedrakning(slappDatum(+x.dataset.id) - nu()); if (slappt(+x.dataset.id) && REEL(+x.dataset.id)) { clearInterval(rakna); renderReels(); } }); }, 1000);
}
function openReel(r, knappEl) {
  const st = reelState(r);
  if (st === 'locked' || st === 'coming') { A.fel(); knappEl?.classList.add('shake'); setTimeout(() => knappEl?.classList.remove('shake'), 300); return; }
  if (r.id >= 5 && !S.oppnat[r.id]) { S.oppnat[r.id] = true; save(); updateBadge(); }
  if (K.last(r.id) && st !== 'done') { paywall(() => openReel(r), 'rulle' + r.id); return; }
  if (st === 'next') openPuzzle(r); else play(r);
}

// ---------- köpet ----------
async function paywall(after, kalla = 'annat') {
  const app = K.iApp(), harProdukt = app && !!(await K.hamtaPris());
  stat('sparr_visad'); stat(`sparr_visad_${kalla}`);   // p1: varifrån spärren öppnades
  ov.hidden = false; ov.className = 'paywall-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">✕</button><span class="ov-t">${esc(t('SEASON PASS'))}</span></div>
    <div class="paywall">
      <div class="vhsbox"><div class="vb-top">BRIGHTWAVE HOME VIDEO</div><div class="vb-t"><b>SIX</b><i>TO</i><b>SATURN</b></div><div class="vb-s">${esc(t('THE COMPLETE SEASON'))}</div>
        <div class="vb-ring"></div><div class="vb-reels">${esc(t('REELS 4–12 · UNAIRED'))}</div><div class="vb-new">${esc(t('NEW REEL EVERY TUESDAY'))}</div></div>
      <h2>${esc(t('TO BE CONTINUED…'))}</h2>
      <p>${esc(t('Reels 1–3 are free. One purchase restores the whole season: the vote night, the same Tuesday, the sixth bunk, the storm\'s head, Enceladus, Eli\'s cut and the last reel – the one with your handle on the vote screen.'))}</p>
      ${harProdukt ? `<button class="vcr big" id="buy"><span class="ic">▶</span>${esc(t('UNLOCK THE SEASON'))}<small id="pris">${esc(K.prisText() || '')}</small></button>
        <button class="vcr" id="rest">${esc(t('RESTORE PURCHASE'))}</button><p class="fine">${esc(t('One-time purchase. No subscription. Follows your Apple ID.'))}</p>`
      : app ? `<p class="fine">${esc(t('The season pass is not available in the App Store yet. Check back soon.'))}</p>`
      : `<p class="fine">${esc(t('The full season is in the iPhone app.'))}</p><a class="vcr big" id="get" href="${K.APPSTORE}" target="_blank" rel="noopener"><span class="ic">⏏</span>${esc(t('GET THE APP'))}</a>`}
      <p class="pz-msg" id="msg"></p>
      <button class="vcr" id="later">${esc(t('NOT NOW'))}</button>
    </div>`;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; ov.className = ''; };
  $('.x', ov).onclick = close; $('#later').onclick = () => { A.knapp(); close(); };
  if (!harProdukt) return;
  K.hamtaPris().then((p) => { if (p && $('#pris')) $('#pris').textContent = p; });
  const res = (r) => {
    // a7: kassetterna 4–12 glider in en i taget med REC-lampan, sedan fortsätter det spelaren var på väg till
    if (r === 'ok') { A.klar(); close(); const fore = tab; upplast = true; show('reels'); setTimeout(() => { upplast = false; if (fore === 'settings') show('settings'); else after?.(); }, 2600); return; }
    $('#msg').textContent = { vantar: t('The purchase is waiting for approval. It unlocks when it is done.'), inget: t('No purchase to restore on this Apple ID.'), fel: t('The purchase did not go through. Try again in a moment.'), avbrutet: '' }[r] || '';
  };
  $('#buy').onclick = async () => { $('#buy').disabled = true; res(await K.kopa()); if ($('#buy')) $('#buy').disabled = false; };
  $('#rest').onclick = async () => res(await K.aterstall());
}

// ---------- tråden ----------
let threadAnim = 0;
async function renderThread() {
  const my = ++threadAnim, g = glomda();
  view.innerHTML = `<div class="th-h"><b>/deepsig/</b> › /ringside/ – ${esc(t('MERIDIAN DAILIES restoration'))}<br>${esc(t('posting as'))} <b class="me">${S.ending === 'keep' ? '▒▒▒▒▒▒' : esc(S.handle)}</b></div><div id="posts"></div>`;
  const box = $('#posts'), posts = allPosts();
  const addPost = (p, i) => {
    const u = sub(p.u), ago = Math.max(1, (posts.length - i) * 7 + (u.length % 5));
    const d = el('div', 'post' + (p.spok ? ' spok' : ''), `<div class="u" style="color:${userCol(u)}">${esc(u)}<small>${esc(ago < 60 ? t('{0}m ago', ago) : t('{0}h ago', Math.floor(ago / 60)))}</small></div><div class="b">${esc(tt(p.b, g))}</div>`);
    box.append(d);
  };
  const forst = posts.findIndex((p) => !S.seen[p.k]);
  const gamla = forst < 0 ? posts.length : Math.max(0, forst - 0);
  posts.slice(0, gamla).forEach(addPost);
  // u6: ett tryck på tråden (eller på den nedtonade knappen) visar alla nya inlägg direkt
  let hoppa = false, vakna = null;
  const vanta = (ms) => new Promise((r) => { const tm = setTimeout(r, ms); vakna = () => { clearTimeout(tm); r(); }; });
  const visaAlla = () => { if (hoppa) return; hoppa = true; vakna?.(); };
  const nx = nextReel();
  let b = null;
  if (nx) { b = el('button', 'vcr big', `<span class="ic">▶</span>${esc(t('RESTORE REEL {0}', pad(nx.id)))}<small>${esc(t(nx.title))}</small>`); b.id = 'threadgo'; }
  if (gamla < posts.length) { view.onclick = (e) => { if (tab === 'thread' && my === threadAnim && !e.target.closest('#threadgo:not(.vantar)')) visaAlla(); }; if (b) b.classList.add('vantar'); }
  if (b) box.append(b);
  for (let i = gamla; i < posts.length; i++) {
    if (my !== threadAnim || tab !== 'thread') return;
    if (S.seen[posts[i].k] || hoppa) { addPost(posts[i], i); S.seen[posts[i].k] = true; if (b) box.append(b); continue; }
    const ty = el('div', 'typing', `${esc(t('{0} is typing', sub(posts[i].u)))}<span class="blink">…</span> <small>${esc(t('tap to show all'))}</small>`); box.append(ty); if (b) box.append(b);
    view.scrollTop = view.scrollHeight;
    await vanta(Math.min(2000, 500 + posts[i].b.length * 12) * (S.fast ? 0.35 : 1));
    if (my !== threadAnim) return;
    ty.remove(); addPost(posts[i], i); if (b) box.append(b); if (!hoppa) A.pip(posts[i].spok ? 300 : 1500, 0.03, 0.04, 'square');
    S.seen[posts[i].k] = true; save(); updateBadge(); view.scrollTop = view.scrollHeight;
  }
  if (my !== threadAnim) return;
  view.onclick = null; save(); updateBadge();
  kollaBedrifter();
  svarsRuta(box, b);
  if (nx) { b.classList.remove('vantar'); b.onclick = () => { GD.stang(); A.knapp(true); show('reels'); openReel(nx); };
    if (S.guide === 2 && nx.id === 1) { S.guide = 3; GD.peka(b, { nr: 3, rubrik: t('Restore reel 01'), text: t('The board needs the reels restored one by one. Tap RESTORE REEL 01.'), onSkip: guideKlar }); } }
  else if (S.played[4] && nastaAvsnitt()) box.append(el('div', 'post sys', `<div class="b">${esc(t('Next reel uploads in {0}.', nedrakning(slappDatum(nastaAvsnitt().id) - nu())))}</div>`));
  view.scrollTop = view.scrollHeight;
}

// s3: svara i tråden – efter den senast spelade rullen, en gång per rulle
function svarsRuta(box, fore) {
  const r = Math.max(0, ...REELS.filter((x) => S.played[x.id]).map((x) => x.id)), q = SVAR[r];
  if (!q || S.svar[r] != null || S.ending) return;
  const d = el('div', 'svarbox', `<small>${esc(t('REPLY AS {0}', S.handle))}</small><b>${esc(t(q.fraga))}</b>`);
  q.val.forEach((v, i) => {
    const k = el('button', 'svarval', esc(tt(v[1], glomda())));
    k.onclick = (e) => { e.stopPropagation(); A.knapp(true); S.svar[r] = i; save(); stat(`svar_r${r}_${v[0]}`); renderThread(); };
    d.append(k);
  });
  if (fore) box.insertBefore(d, fore); else box.append(d);
}

// ---------- dokumenten ----------
function renderFiles() {
  const docs = DOCS.filter((d) => S.played[d.after] && (!d.efter || S.read[d.efter])), nya = docs.filter((d) => !S.read[d.id]).length;
  const nE = nEtiketter(), nB = ACHIEVEMENTS.filter((a) => S.bedrifter[a.id]).length;
  view.innerHTML = `<div class="sec-h"><span>${esc(t('TAPE LABELS'))}</span><b>${nE}/${LABELS.length}</b></div>
    <div class="reelinfo">${esc(nE >= LABELS.length ? t('All eight found. Reward unlocked: the BRIGHTWAVE BROADCAST look – switch it on in SETUP.') : t('Every reel hides one tape label somewhere in the picture. Tap it when you see it. Find all eight for a reward.'))}</div><div id="etiketter"></div>
    <div class="sec-h"><span>${esc(t('FOUND IN THE CANISTERS'))}</span><b>${docs.length}/${DOCS.length}${nya ? ` · ${esc(t('{0} NEW', nya))}` : ''}</b></div>
    <div class="reelinfo">${esc(t('Paper that was packed with the reels. Each restored reel gives up what was in its canister.'))}</div><div id="docs"></div>
    ${S.played[1] ? `<div class="sec-h"><span>${esc(t('THE LOST FRAME'))}</span><b>${antalRemsor()}/${DO.REMSOR}</b></div>
    <div class="reelinfo">${esc(antalRemsor() >= DO.REMSOR ? t('Stuck to the leader of reel 1. Launch day, June 2007. Count the shadows.') : t("Stuck to the leader of reel 1. Clean one strip a day in TODAY'S DROPOUT under REELS."))}</div><div class="lostframe"><canvas id="lostcv"></canvas></div>` : ''}
    ${tavlaFall().length ? `<div class="sec-h"><span>${esc(t('EVIDENCE BOARD'))}</span><b>${TAVLA.filter((f) => S.tavla[f.id]).length}/${TAVLA.length}</b></div>
    <div class="reelinfo">${esc(t('Pin the papers to what they prove. A document, a face, a number. Every right string turns up something in THREAD.'))}</div><div class="tavla" id="tavla"></div>` : ''}
    <div class="sec-h"><span>${esc(t('ACHIEVEMENTS'))}</span><b>${nB}/${ACHIEVEMENTS.length}</b></div><div id="bedrifter"></div>
    ${GC.harGC() ? `<button class="vcr" id="gcfiles"><span class="ic">★</span>${esc(t('GAME CENTER'))}</button>` : ''}`;
  if ($('#lostcv')) requestAnimationFrame(() => { const c = $('#lostcv'); if (c) DO.ritaRutan(c, antalRemsor(), SIX.filter((w) => !glomda().has(w))); });
  ritaTavla();
  // bandetiketterna: åtta platser, ▒ för de som saknas
  const et = $('#etiketter');
  for (const L of LABELS) {
    const har = !!S.etiketter[L.id], ny = har && !S.sett.etik[L.id];
    et.append(el('div', 'etk' + (har ? ' har' : '') + (ny ? ' ny' : ''), `<small>REEL ${pad(L.id)}</small><b>${har ? esc(L.text) : '▒▒▒▒▒▒'}</b>`));
    if (har) S.sett.etik[L.id] = true;
  }
  // bedrifterna (samling.js)
  const bx = $('#bedrifter');
  for (const a of ACHIEVEMENTS) {
    const har = !!S.bedrifter[a.id], ny = har && !S.sett.bedr[a.id];
    bx.append(el('div', 'ach' + (har ? ' har' : '') + (ny ? ' ny' : ''), `<i>${har ? '★' : '☆'}</i><div><b>${esc(t(a.title))}</b><small>${esc(t(a.desc))}</small></div>`));
    if (har) S.sett.bedr[a.id] = true;
  }
  if ($('#gcfiles')) $('#gcfiles').onclick = () => { A.knapp(); GC.visaGC(); };
  save();
  const box = $('#docs');
  if (!docs.length) box.append(el('p', 'empty', esc(t('Nothing yet. Restore REEL 01 to open its canister.'))));
  for (const d of docs) {
    const ext = d.name.split('.').pop().toUpperCase();
    const b = el('button', 'doc' + (S.read[d.id] ? '' : ' ny'), `<span class="ext">${esc(ext)}</span><span class="nm">${esc(skrubba(sub(d.name)))}</span><span class="from">REEL ${pad(d.after)}</span>`);
    b.onclick = () => { A.initAudio(); A.knapp(); openDoc(d); };
    box.append(b);
  }
}
// ---------- s4: bevistavlan ----------
// ett fall syns när första rullen bakom dess dokument är spelad; det går att koppla när alla dokument är lästa
const tavlaFall = () => TAVLA.filter((f) => f.kraver.every((id) => S.played[DOCS.find((d) => d.id === id)?.after]));
const tavlaOppen = (f) => f.kraver.every((id) => S.read[id]);
function tavlaNamn(v) {
  const [typ, x] = [v[0], v.slice(2)];
  if (typ === 'f') { const w = CREW[x]; if (x === 'TALLY') return { txt: t('THE TALLY'), col: w.col, typ: t('FACE') }; return { txt: glomda().has(x) ? '▒▒▒' : w.name, col: w.col, typ: t('FACE') }; }
  if (typ === 'd') { const d = DOCS.find((y) => y.id === x); return { txt: skrubba(sub(d.name)), col: '#d9c48e', typ: t('PAPER') }; }
  return { txt: x, col: 'var(--cream)', typ: t('NUMBER') };
}
function ritaTavla() {
  const box = $('#tavla'); if (!box) return;
  tavlaFall().forEach((f, i) => {
    const klar = !!S.tavla[f.id], oppen = tavlaOppen(f), svar = klar ? tavlaNamn(f.ratt) : null;
    const kallor = f.kraver.map((id) => DOCS.find((d) => d.id === id)).map((d) => `<span class="tk-doc${S.read[d.id] ? '' : ' olast'}">${esc(skrubba(sub(d.name)))}</span>`).join('');
    const k = el('button', 'tkort' + (klar ? ' klar' : '') + (oppen ? '' : ' last'), `<i class="tk-pin"></i><small>${esc(t('CASE {0}', i + 1))}</small>${kallor}
      <b>${esc(t(f.fraga))}</b><span class="tk-svar">${klar ? `<em style="color:${svar.col}">${esc(svar.txt)}</em>` : esc(oppen ? t('TAP TO PIN A STRING') : t('Read the papers first'))}</span>`);
    k.style.setProperty('--rot', ((i % 3) - 1) * 0.8 + 'deg');
    k.dataset.fall = f.id;
    if (!klar && oppen) k.onclick = () => { A.initAudio(); A.knapp(); tavlaVal(f); };
    box.append(k);
  });
}
function tavlaVal(f) {
  const m = el('div', 'modal', `<div class="bumper tavlaval"><small>${esc(t('EVIDENCE BOARD'))}</small><p>${esc(t(f.fraga))}</p><div class="tv-val"></div><button class="vcr" id="tvnej">${esc(t('NOT NOW'))}</button></div>`);
  const lista = $('.tv-val', m);
  [...f.val].sort(() => Math.random() - 0.5).forEach((v) => {
    const n = tavlaNamn(v), b = el('button', 'tvk', `<small>${esc(n.typ)}</small><b style="color:${n.col}">${esc(n.txt)}</b>`);
    b.dataset.val = v;
    b.onclick = () => {
      if (v !== f.ratt) { A.fel(); b.classList.remove('skak'); void b.offsetWidth; b.classList.add('skak', 'fel'); b.disabled = true; stat('tavla_fel'); return; }
      A.klar(); S.tavla[f.id] = Date.now(); save(); stat(`tavla_${f.id}`); m.remove();
      if (TAVLA.every((x) => S.tavla[x.id])) stat('tavla_klar');
      toast('📌 ' + t('STRING PINNED'), t('Something new turned up in THREAD.'));
      show('files'); requestAnimationFrame(() => $(`[data-fall="${f.id}"]`)?.scrollIntoView({ block: 'center' }));
    };
    lista.append(b);
  });
  $('#tvnej', m).onclick = () => { A.knapp(); m.remove(); };
  $('#app').append(m);
}

async function openDoc(d, tillbaka = 'files') {
  const my = ++runId, g = glomda();
  ov.hidden = false; ov.className = 'doc-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">◀ ${esc(t(tillbaka === 'crew' ? 'CREW' : 'FILES'))}</button><span class="ov-t">${esc(skrubba(sub(d.name), g))}</span></div><div class="paper"><div class="docbody"></div></div>`;
  const body = $('.docbody', ov);
  const stang = () => { runId++; ov.hidden = true; ov.innerHTML = ''; ov.className = ''; show(tillbaka); };
  $('.x', ov).onclick = stang;
  let snabb = false; body.onclick = () => { snabb = true; };
  for (const rad of d.lines) {
    if (my !== runId) return;
    const txt = tt(rad, g), r = el('div', 'docline' + (/^\(|^Operator|handwritten/i.test(rad) ? ' hand' : '')); body.append(r);
    for (let i = 0; i < txt.length; i += 3) { if (my !== runId) return; r.textContent = txt.slice(0, i + 3); if (!snabb) await sleep0(12); }
    if (!snabb) { A.pip(2400, 0.01, 0.02, 'square'); await sleep0(180); }
  }
  if (my !== runId) return;
  S.read[d.id] = true; save(); kollaBedrifter();
  // s7: Halcyon-dokumentet länkar till syskonspelet
  if (d.lank === 'jupiter') { const j = el('a', 'vcr big', `<span class="ic">▶</span>${esc(t('OPEN HALCYON_FDR.bin'))}<small>2011 JUPITER INCIDENT · APP STORE</small>`); j.href = 'https://apps.apple.com/app/id6843643256?pt=129555837&ct=saturnincident-halcyon&mt=8'; j.target = '_blank'; j.rel = 'noopener'; j.onclick = () => stat('jupiter_lank'); body.append(j); }
  const b = el('button', 'vcr', esc(t(tillbaka === 'crew' ? 'BACK TO CREW' : 'BACK TO FILES'))); b.onclick = stang; body.append(b);
}

// ---------- besättningen ----------
const ROLL = { DALE: 'Captain · ex-navy test pilot', PRIYA: 'Flight surgeon', LENA: 'Planetary scientist', MARCUS: 'Stand-up comic · open casting', SAM: 'Phone-vote winner · the audience favourite', ELI: 'Camera operator & editor' };
function renderCrew() {
  const g = glomda();
  view.innerHTML = `<div class="sec-h"><span>${esc(t('THE SIX'))}</span><b>${esc(t('FACES ON TAPE'))} ${6 - g.size}/6</b></div>
    <div class="reelinfo">${esc(t('Archivists remember people. Anyone you fail to log on a reel is forgotten – here, in the files and on the board. Replay that reel and log them to bring them back.'))}</div><div id="crew"></div>`;
  const box = $('#crew');
  for (const w of SIX) {
    const gl = g.has(w), sett = Object.entries(LOGS).some(([id, L]) => L.folk.includes(w) && S.log[id]);
    const st = gl ? `<span class="bad">${esc(t('NOT ON TAPE · REPLAY REEL {0}', pad(S.missad[w] || 1)))}</span>` : sett ? `<span class="good">● ${esc(t('ON TAPE'))}</span>` : `<span class="dim">${esc(t('NOT LOGGED YET'))}</span>`;
    const c = el('div', 'crewcard' + (gl ? ' glomd' : ''), `<canvas></canvas><div class="cc-t"><div class="hand" style="color:${gl ? '#888' : CREW[w].col}">${esc(namn(w))}</div><div class="full">${gl ? '▒▒▒▒ ▒▒▒▒▒▒' : esc(CREW[w].full)}</div><div class="role">SEAT ${CREW[w].seat} · ${gl ? '▒▒▒▒▒▒' : esc(t(ROLL[w]))}</div><div class="cst">${st}</div></div>`);
    box.append(c);
    portratt($('canvas', c), w, gl);
  }
  // E2: efter rulle 8 – Tallyns kort, en svärtad akt som öppnas som ett dokument
  if (S.played[8]) {
    const c = el('button', 'crewcard tallycard' + (S.sett.tally ? '' : ' ny'), `<canvas></canvas><div class="cc-t"><div class="hand">▒▒▒▒▒</div><div class="full">${esc(t('THE TALLY'))}</div><div class="role">SEAT 7 · ▒▒▒▒▒▒▒</div><div class="cst"><span class="bad">● ${esc(t('COUNTING'))}</span> · ${esc(t('OPEN FILE'))}</div></div>`);
    box.append(c); tallyPortratt($('canvas', c));
    c.onclick = () => { A.initAudio(); A.knapp(); openDoc(TALLY_FILE, 'crew'); };
    S.sett.tally = true;
  }
  // E2: forumets frivilliga – samlas när man mött dem i tråden
  const mott = mottaFrivilliga(), alla = Object.keys(BOARD);
  view.append(el('div', 'sec-h', `<span>${esc(t('THE BOARD'))}</span><b>${esc(t('VOLUNTEERS MET'))} ${mott.size}/${alla.length}</b>`));
  view.append(el('div', 'reelinfo', esc(t('The archive volunteers on /deepsig/ › /ringside/. You meet them in the thread as the reels come in.'))));
  const bd = el('div', 'board'); view.append(bd);
  for (const u of alla) {
    const m = mott.has(u), ny = m && !S.sett.vol[u], spok = u === 'count_me_in' && S.played[8], bio = spok ? BOARD[u].bio2 : BOARD[u].bio;
    bd.append(el('div', 'vol' + (m ? '' : ' okand') + (ny ? ' ny' : '') + (spok ? ' spok' : ''), m ? `<b style="color:${userCol(u)}">${esc(u)}</b><small>${esc(t(bio))}</small>` : `<b>▒▒▒▒▒▒▒▒</b><small>${esc(t('Not met yet.'))}</small>`));
    if (m) S.sett.vol[u] = true;
  }
  save();
}

// ---------- guiden: klar, och rundturen från SETUP (How to play) ----------
function guideKlar() { if (S.guide === 'klar') return; S.guide = 'klar'; save(); stat('guide_klar'); }
const TUR = [
  ['reels', 'REELS', 'Your tapes. Restore them in order – the puzzle first, then the reel. A new reel airs every Tuesday.'],
  ['thread', 'THREAD', 'The board reacts after every reel. Read it: someone always notices something.'],
  ['files', 'FILES', 'Paper from the canisters, the tape label hidden in every reel, and your achievements.'],
  ['crew', 'CREW', 'Faces on tape. Anyone you miss on a reel is forgotten – replay that reel and log them to bring them back.'],
];
let turSteg = -1;
function tur(i) {
  turSteg = i;
  if (i >= TUR.length) { turSteg = -1; guideKlar(); return; }
  const [flik, namnet, text] = TUR[i];
  GD.peka(`#tabs [data-tab=${flik}]`, { nr: i + 1, av: TUR.length, rubrik: namnet, text: t(text), onSkip: () => { turSteg = -1; guideKlar(); } });
}
// ---------- inställningar ----------
function renderSettings() {
  const app = K.iApp();
  view.innerHTML = `<div class="sec-h"><span>${esc(t('SETUP'))}</span><b>MENU</b></div>
    <div class="set-row">${esc(t('How to play'))} <button class="vcr sm" id="howto">? ${esc(t('START'))}</button></div>
    <div class="set-row">${esc(t('Sound'))} <button class="vcr sm" id="snd">${esc(S.sound ? t('ON') : t('OFF'))}</button></div>
    <div class="set-row">${esc(t('Music'))} <button class="vcr sm" id="mus">${esc(S.music ? t('ON') : t('OFF'))}</button></div>
    <div class="set-row">${esc(t('Text speed'))} <button class="vcr sm" id="spd">${esc(S.fast ? t('FAST') : t('NORMAL'))}</button></div>
    <div class="set-row">${esc(t('VHS look'))} ${nEtiketter() >= LABELS.length ? `<button class="vcr sm${S.look === 'broadcast' ? ' hot' : ''}" id="look">${esc(S.look === 'broadcast' ? t('BRIGHTWAVE BROADCAST') : t('STANDARD'))}</button>` : `<span class="dim">🔒 ${esc(t('{0}/{1} TAPE LABELS', nEtiketter(), LABELS.length))}</span>`}</div>
    <div class="set-row">${esc(t('Board handle'))} <span class="hand me">${esc(S.handle)}</span></div>
    <div class="set-row">${esc(t('Season pass'))} ${K.ager() ? `<span class="good">${esc(t('UNLOCKED'))}</span>` : `<button class="vcr sm hot" id="unl">🔒 ${esc(t('UNLOCK'))}</button>`}</div>
    ${app && !K.ager() ? `<div class="set-row">${esc(t('Restore purchase'))} <button class="vcr sm" id="rst">${esc(t('RESTORE'))}</button></div>` : ''}
    <div class="set-row">${esc(t('Rate the game'))} <a class="vcr sm" id="rate" href="${betygsattLank()}" target="_blank" rel="noopener">★ ${esc(t('RATE'))}</a></div>
    ${GC.harGC() ? `<div class="set-row">${esc(t('Game Center'))} <button class="vcr sm" id="gcset">★ ${esc(t('OPEN'))}</button></div>` : ''}
    <div class="set-row">${esc(t('More games from 8bitcat'))} <button class="vcr sm" id="more">✚ ${esc(t('OPEN'))}</button></div>
    <div class="set-row">${esc(t('Privacy'))} <a class="vcr sm" href="privacy.html" target="_blank" rel="noopener">${esc(t('READ'))}</a></div>
    <div class="set-row">${esc(t('Erase all progress'))} <button class="vcr sm danger" id="wipe">${esc(t('ERASE'))}</button></div>
    <div class="credits">2011 SATURN INCIDENT ${VERSION}${app ? ' (app)' : ''}<br>${esc(t('A game by 8bitcat.'))}<br>${esc(t('A work of fiction. Meridian, Kestrel Aerospace, Brightwave, SIX TO SATURN and every person on the tapes are invented.'))}</div>`;
  $('#howto').onclick = () => { A.knapp(); tur(0); };
  $('#snd').onclick = () => { S.sound = !S.sound; A.setMuted(!S.sound); save(); A.knapp(); renderSettings(); };
  $('#mus').onclick = () => { S.music = !S.music; A.setMusikAv(!S.music); save(); A.knapp(); renderSettings(); };
  $('#spd').onclick = () => { S.fast = !S.fast; save(); A.knapp(); renderSettings(); };
  if ($('#look')) $('#look').onclick = () => { S.look = S.look === 'broadcast' ? 'standard' : 'broadcast'; save(); A.knapp(true); renderSettings(); };
  $('#more').onclick = () => { A.knapp(); fler(); };
  if ($('#gcset')) $('#gcset').onclick = () => { A.knapp(); GC.visaGC(); };
  if ($('#unl')) $('#unl').onclick = () => paywall(renderSettings, 'setup');
  if ($('#rst')) $('#rst').onclick = async () => { $('#rst').textContent = '…'; const r = await K.aterstall(); $('#rst').textContent = r === 'ok' ? t('UNLOCKED') : r === 'inget' ? t('NOTHING TO RESTORE') : t('TRY AGAIN'); };
  $('#wipe').onclick = () => { if (!confirm(t('Erase all progress, every logged face and your handle?'))) return; const keep = { sound: S.sound, music: S.music }; S = { ...fresh(), ...keep }; save(); boot(); };
}

// ---------- Fler spel från 8bitcat (Carls regel 9; förlaga Santa Surfer MORE) ----------
// Alla våra appar som är ute i App Store, utom den här, med ikonerna i img/more/<id>.jpg (ligger i appen).
const MORE = [
  { id: '6843643256', en: '2011 Jupiter Incident', sv: '2011 Jupiter Incident' },
  { id: '6843678986', en: '2011 Jupiter Incident Lite', sv: '2011 Jupiter Incident Lite' },
  { id: '6846173985', en: 'Santa Surfer', sv: 'Santa Surfer' },
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6841989640', sv: 'Momiji: Lär dig japanska', en: 'Momiji: Learn Japanese' },
  { id: '6840662887', sv: 'Strength Stretching', en: 'Strength Stretching' },
  { id: '6821125548', sv: 'Pixelskolan: Matte & läxor', bara: 'sv' },
  { id: '6842198520', sv: 'Elprisprognos: Elpris idag', bara: 'sv' },
];
function fler() {
  const lang = document.documentElement.lang || 'en';
  ov.hidden = false; ov.className = 'more-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">✕</button><span class="ov-t">${esc(t('MORE FROM 8BITCAT'))}</span></div>
    <div class="more"><p class="fine">${esc(t('Our other games in the App Store.'))}</p>${MORE.filter((g) => g.id !== APP_ID && (!g.bara || g.bara === lang)).map((g) => `<a class="game" href="https://apps.apple.com/app/id${g.id}?pt=129555837&ct=saturnincident-flerspel&mt=8" target="_blank" rel="noopener"><img src="img/more/${g.id}.jpg" alt=""><span>${esc(g[lang] || g.en || g.sv)}</span><b>▶</b></a>`).join('')}</div>`;
  $('.x', ov).onclick = () => { ov.hidden = true; ov.innerHTML = ''; ov.className = ''; };
}

// ---------- s2: valet efter rulle 12 och sluten ----------
function slutVal(r, my) {
  const alla = glomda().size === 0;
  const m = el('div', 'modal', `<div class="bumper slutval"><small>BRIGHTWAVE · ${esc(t('THE LAST VOTE'))}</small><h3>${esc(S.handle)}</h3>
    <p>${esc(t('Keep the reels, and the crew stays on tape – remembered, looping the same Tuesday. Wipe them, and the loop ends. Nobody remembers anyone.'))}</p>
    <button class="vcr big" id="slutkeep"><span class="ic">●</span>${esc(alla ? t('KEEP THE REELS') : t('KEEP THE REELS (FIVE)'))}</button>
    <button class="vcr" id="sluterase"><span class="ic">⏏</span>${esc(t('WIPE THE REELS'))}</button>
    ${alla ? '' : `<p class="fine">${esc(t('Not everyone is on tape. Replay their reel to bring them back before you choose.'))}</p>`}</div>`);
  ov.append(m); A.bling(); stat('slutval_visat');
  $('#slutkeep', m).onclick = () => { A.knapp(true); m.remove(); slut('keep', my); };
  $('#sluterase', m).onclick = () => { A.knapp(); m.remove(); slut('erase', my); };
}
async function slut(kind, my) {
  const E = ENDINGS[kind];
  S.ending = kind; S.endings = { ...(S.endings || {}), [kind]: Date.now() }; save(); stat('slut_' + kind); kollaBedrifter(); updateBadge();
  feed?.stop(); A.setStatic(0.05);
  ov.className = 'slut-ov';
  ov.innerHTML = `<div class="ov-top"><span class="ov-t">${esc(t(E.title))}</span></div><div class="slut"><div class="slut-t"></div></div>`;
  const box = $('.slut-t', ov), rad = async (txt, cls = '') => { const d = el('p', cls); box.append(d); const s2 = sub(t(txt)); for (let i = 0; i <= s2.length; i += 2) { if (my !== runId) return; d.textContent = s2.slice(0, i + 2); await sleep0(S.fast ? 4 : 22); } await sleep0(S.fast ? 150 : 700); };
  for (const x of E.text) await rad(x);
  await rad(E.last, 'last');
  box.append(el('hr'));
  for (const x of ENDINGS.efter) await rad(x, 'efter');
  if (my !== runId) return;
  const j = el('a', 'vcr', `<span class="ic">▶</span>${esc(t('HALCYON · 2011 JUPITER INCIDENT'))}`); j.href = 'https://apps.apple.com/app/id6843643256?pt=129555837&ct=saturnincident-slut&mt=8'; j.target = '_blank'; j.rel = 'noopener'; j.onclick = () => stat('jupiter_lank_slut');
  const tr = el('button', 'vcr big', `<span class="ic">☰</span>${esc(t('OPEN THREAD'))}`); tr.id = 'slutThread'; tr.onclick = () => { A.knapp(); ov.hidden = true; ov.innerHTML = ''; ov.className = ''; show('thread'); };
  const bk = el('button', 'vcr', `<span class="ic">⏏</span>${esc(t('BACK TO REELS'))}`); bk.onclick = () => { A.knapp(); closeOv(); show('reels'); };
  box.append(tr, j, bk);
}

// ---------- s1: dagens dropout ----------
function dropoutKort(ruta) {
  if (!S.played[1]) return;
  const n = antalRemsor();
  if (n >= DO.REMSOR) { ruta.innerHTML = `<div class="dropout klar"><b>${esc(t('LOST FRAME RESTORED'))}</b><span>${esc(t('All {0} strips are clean. See FILES.', DO.REMSOR))}</span></div>`; return; }
  if (!dropoutIdag()) {
    const imorgon = new Date(nu()); imorgon.setHours(24, 0, 0, 0);
    ruta.innerHTML = `<div class="dropout gjord"><small>${esc(t("TODAY'S DROPOUT"))} · ${n}/${DO.REMSOR}</small><b>${esc(t('DONE FOR TODAY'))}</b><span>${esc(t('Next strip in {0}', nedrakning(imorgon - nu())))}</span></div>`;
    return;
  }
  const b = el('button', 'dropout', `<small>${esc(t("TODAY'S DROPOUT"))} · ${n}/${DO.REMSOR}</small><b>${esc(t('CLEAN A STRIP OF THE LOST FRAME'))}</b><span>${esc(t('One small restoration a day · about a minute'))}</span><i>▶</i>`);
  b.id = 'dropgo'; b.onclick = () => { A.initAudio(); A.knapp(true); oppnaDropout(); };
  ruta.append(b);
}
function oppnaDropout() {
  const g = glomda(), dag = DO.dagNyckel(nu()), def = DO.dagensPussel(nu(), SIX.filter((w) => !g.has(w)));
  A.setMusic(0); A.setHum(0.4); ov.hidden = false; ov.className = 'pz-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">◀ ${esc(t('REELS'))}</button><span class="ov-t">${esc(t("TODAY'S DROPOUT"))} · ${esc(t('STRIP {0} OF {1}', antalRemsor() + 1, DO.REMSOR))}</span></div><div class="pz"></div>`;
  stat('dropout_oppnad');
  const pz = curPz = mountPuzzle($('.pz', ov), def, {
    reelNr: 0, namn, rubrik: esc(t("TODAY'S DROPOUT · {0}", dag)),
    onSolve: () => {
      S.dropout = { ...(S.dropout || {}), [dag]: Date.now() }; save(); updateBadge(); stat('dropout_klar');
      NT.dropoutImorgon?.(antalRemsor() < DO.REMSOR);
      $('.pz', ov)?.append(el('div', 'stampel', esc(t('STRIP {0} CLEAN', antalRemsor())))); A.slutare();
      setTimeout(() => { if (curPz !== pz) return; curPz = null; closeOv(); show('thread'); }, 1500);
    },
    onFail: () => { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); },
  });
  $('.x', ov).onclick = () => { pz.stop(); curPz = null; closeOv(); };
}

// ---------- minispelet före rullen ----------
let curPz = null, upplast = false;
function openPuzzle(r) {
  A.setMusic(0); A.setHum(0.4); ov.hidden = false; ov.className = 'pz-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">◀ ${esc(t('REELS'))}</button><span class="ov-t">REEL ${pad(r.id)} · ${esc(t(r.title))}</span></div><div class="pz"></div>`;
  const pz = curPz = mountPuzzle($('.pz', ov), r.puzzle, {
    reelNr: r.id, namn,
    onSolve: (res = {}) => {
      S.decoded[r.id] = true;
      // bästa resultatet sparas: ett hopp ersätts av en riktig lösning, fel räknas som minst, exakt en gång = exakt
      const f = S.pussel[r.id];
      S.pussel[r.id] = !f || (f.hoppat && !res.hoppat) ? { fel: res.fel || 0, hoppat: !!res.hoppat, exakt: !!res.exakt } : { fel: Math.min(f.fel, res.hoppat ? f.fel : res.fel || 0), hoppat: f.hoppat && !!res.hoppat, exakt: f.exakt || !!res.exakt };
      toastVanta = Date.now() + 1100 + 3000;
      save(); kollaBedrifter();
      stat(`pussel${r.id}_klar`);   // p1: alla minispel mäts, inte bara det första
      betygOgonblick('pussel', { ny: S.sessioner < 2 });
      // a6: stämpeln RESTORED och en snabb spolning in i rullen i stället för ett rakt klipp
      $('.pz', ov)?.append(el('div', 'stampel', esc(t('RESTORED')))); A.slutare();
      setTimeout(() => { if (curPz === pz) play(r, { spola: true }); }, 1100);
    },
    onFail: () => { ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 300); },
  });
  $('.x', ov).onclick = () => { GD.stang(); pz.stop(); curPz = null; closeOv(); };
  if (S.guide === 3 && r.id === 1) {
    S.guide = 4; const sl = $('.pz-slider', ov);
    if (sl) { GD.peka(sl, { nr: 4, rubrik: t('Sync the sound'), text: t('Drag the SOUND slider until the bang sits under the white CLAP frame. Then leave it there.'), onSkip: guideKlar }); $('input', sl)?.addEventListener('input', () => GD.stang(), { once: true }); }
  }
}
function closeOv() { if (turSteg < 0) GD.stang(); A.stopTone(); ov.hidden = true; ov.innerHTML = ''; ov.className = ''; A.setStatic(0); feed?.stop(); show(tab === 'boot' ? 'reels' : tab); }

// ---------- uppspelningen ----------
let runId = 0, skipNow = null;
function sleep(ms) { return new Promise((r) => { const tm = setTimeout(r, ms); skipNow = () => { clearTimeout(tm); r(); }; }); }
// filmerna (som Jupiter): film/del/tider.json säger för varje replik (s<rulle>-<replik>, VO räknas) vilken tagning den
// ligger i och när den hörs. Finns tagningen spelas den ovanpå bilden; annars ritad bild och text som vanligt.
let tider = null;
const hamtaTider = () => tider || (tider = fetch('film/del/tider.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
function startaFilm(v, nm) {
  return new Promise((r) => {
    let klar = false; const fin = (ok) => { if (!klar) { klar = true; clearTimeout(tm); v.oncanplay = v.onerror = null; r(ok); } };
    const tm = setTimeout(() => fin(false), 5000);
    v.oncanplay = () => fin(true); v.onerror = () => fin(false);
    v.src = `film/del/${nm}.mp4`; v.load();
  }).then((ok) => (ok ? v.play().then(() => true, () => false) : false));
}
function filmTill(v, tt0, my) {
  return new Promise((r) => {
    const fin = () => { clearInterval(iv); r(); };
    const iv = setInterval(() => { if (my !== runId || v.ended || v.paused || v.currentTime >= tt0) fin(); }, 60);
    skipNow = () => { try { v.currentTime = Math.min(tt0, v.duration || tt0); } catch { /* ok */ } fin(); };
  });
}

// s6: LOOP 2,078 – efter slutet är varje omspelning lite annorlunda
const loopNu = () => !!S.ending && !!S.played[12];
function loopEv(r) {
  const ev = [...r.ev];
  for (const v of LOOP[r.id] || []) {
    const i = ev.findIndex((e) => (e.k === 'say' || e.k === 'note') && !e.loop && e.text.includes(v.efter));
    if (i >= 0) ev.splice(i + 1, 0, ...v.ev);
  }
  return ev;
}

async function play(r, { spola = false } = {}) {
  const my = ++runId; A.setMusic(0); A.inmatning(); curPz = null;
  ov.hidden = false; ov.className = 'play-ov';
  ov.innerHTML = `<div class="ov-top"><button class="x back">◀ ${esc(t('REELS'))}</button><span class="ov-t">REEL ${pad(r.id)} · ${esc(t(r.title))}</span></div>
    <div class="feedwrap"><canvas></canvas><video class="film" playsinline webkit-playsinline preload="auto" hidden></video><div class="lower"></div><div class="skipchip">${esc(t('TAP TO SKIP'))} ›</div><div class="logbox" hidden></div></div>
    <div class="under"><div class="trans"><div class="trans-h"><span>${esc(r.ep)}</span></div><div class="chat"></div></div>
    <aside class="editlog${innerWidth < 600 ? ' ihop' : ''}"><div class="el-h">${esc(skrubba("ELI'S TAPE LOG"))}</div><div class="el-n"></div><div class="el-body"></div></aside></div>`;
  const cv = $('canvas', ov), low = $('.lower', ov), chat = $('.chat', ov), film = $('video.film', ov), edit = $('.el-body', ov);
  const loop = loopNu() && !!S.played[r.id], evs = loop ? loopEv(r) : r.ev;
  const tid = loop ? {} : await hamtaTider(); let filmNu = '';   // s6: loopen har inga filmer (repliker läggs till)
  if (my !== runId) return;
  const filmAv = () => { film.pause(); film.hidden = true; film.removeAttribute('src'); filmNu = ''; };
  feed?.stop(); feed = new Feed(cv); feed.look = S.look; feed.tc = loop ? r.tc.replace(/^DAY [\d,]+/, 'LOOP 2,078') : r.tc; feed.datum = dateStamp(r.date); feed.glomda = glomda(); feed.sjunde = loop;
  feed.setScene(r.ev.find((e) => e.k === 'scene')?.o || r.scene); feed.resize(); feed.start(); if (spola) { feed.fx('rewind'); A.rewind(); } A.nuSpelas(`REEL ${pad(r.id)} · ${t(r.title)}`);
  const onR = () => feed && feed.resize(); window.addEventListener('resize', onR);
  $('.feedwrap', ov).onclick = () => { A.initAudio(); skipNow && skipNow(); };
  const avsluta = () => { runId++; filmAv(); feed.stop(); window.removeEventListener('resize', onR); };
  // u3: fråga innan en rulle som inte är sedd lämnas (allt på rullen börjar om)
  $('.x', ov).onclick = () => {
    if (!S.played[r.id] && my === runId) { const spelar = !film.paused; film.pause(); if (!confirm(t('Leave reel {0}? It starts over next time.', pad(r.id)))) { if (spelar) film.play().catch(() => {}); return; } }
    avsluta(); closeOv();
  };
  // u3: Elis lapp är hopfälld på telefonen och visar hur många rader som kommit; ett tryck fäller ut den
  const logg = $('.editlog', ov); let antalEdit = 0;
  logg.onclick = () => { A.knapp(); logg.classList.toggle('ihop'); logg.classList.remove('ny'); edit.scrollTop = edit.scrollHeight; };
  A.setHum(0.5); A.setStatic(0.05);
  const line = (cls, html, col) => { const d = el('div', 'l ' + cls, html); if (col) d.style.color = col; chat.append(d); while (chat.children.length > 120) chat.firstChild.remove(); chat.scrollTop = chat.scrollHeight; };
  const sp = S.fast ? 0.55 : 1;
  let sayIdx = 0, etk = null;
  const bortEtk = () => { etk?.remove(); etk = null; };
  await sleep(800);
  if (loop) { S.loop[r.id] = Date.now(); save(); stat(`loop_r${r.id}`); }
  for (let e of evs) {
    if (my !== runId) return;
    if (e.k === 'eko') {   // s3: ditt senaste svar i tråden syns i bild
      const n = Math.max(0, ...Object.keys(S.svar).map(Number).filter((x) => x < r.id && SVAR[x]?.val[S.svar[x]]));
      if (!n) continue;
      e = { k: 'note', text: e.text.replace('{svar}', SVAR[n].val[S.svar[n]][1]), mitt: true };
    }
    if (e.k === 'say') {
      const idx = e.loop ? -1 : sayIdx++, g = feed.glomda, txt = tt(e.text, g), m = e.loop ? null : tid[`s${pad(r.id)}-${pad(idx)}`];
      if (e.loop) { feed.fx('tracking', 0.4); A.tracking(0.3); }
      if (filmNu && film.paused && !film.ended) filmAv();
      if (m && filmNu === m.film) { await filmTill(film, m.fran - 0.1, my); if (my !== runId) return; }
      if (e.vo) { low.innerHTML = `<div class="lt vo"><b>BRIGHTWAVE</b><span>${esc(txt)}</span></div>`; line('vo', `<span class="u">BRIGHTWAVE</span>${esc(txt)}`); }
      else if (e.who === 'TALLY') { low.innerHTML = `<div class="lt tally"><span>${esc(txt)}</span></div>`; line('tally', esc(txt)); feed.fx('tracking', 0.3); }
      else if (g.has(e.who)) { low.innerHTML = `<div class="lt unk"><b>${esc(t('[unknown speaker]'))}</b><span>${esc(txt)}</span></div>`; line('unk', `<span class="u">${esc(t('[unknown speaker]'))}</span>${esc(txt)}`); }
      else { const w = CREW[e.who] || { name: e.who, col: '#fff' }; low.innerHTML = `<div class="lt"><b style="background:${w.col}">${esc(w.name)}</b><span>${esc(txt)}</span></div>`; line('crew', `<span class="u" style="color:${w.col}">${esc(w.name)}</span>${esc(txt)}`); }
      feed.speaker = e.who;
      const readMs = (1200 + txt.length * 46) * sp;
      if (m && m.forst && !filmNu) { film.muted = !S.sound; if (await startaFilm(film, m.film)) { filmNu = m.film; film.hidden = false; A.setStatic(0); } }
      if (m && filmNu === m.film) { await filmTill(film, m.till, my); if (m.sist) { await filmTill(film, m.slut, my); filmAv(); A.setStatic(0.05); } feed.speaker = null; continue; }
      await sleep(readMs);
      feed.speaker = null;
    } else if (e.k === 'note') {
      const txt = tt(e.text, feed.glomda), up = /^\[uplink: (.*)\]$/.exec(txt), promo = /^\[promo: (.*)\]$/.exec(txt);
      if (promo) { low.innerHTML = `<div class="vote promo"><small>BRIGHTWAVE · ${esc(t('NEXT TIME ON SIX TO SATURN'))}</small><b>${esc(promo[1])}</b></div>`; A.bling(); }
      else if (up && /VOTE RESULT/.test(up[1])) low.innerHTML = `<div class="vote"><small>BRIGHTWAVE · ${esc(up[1])}</small><b class="rolling">▒▒▒</b></div>`;
      else if (up) { low.innerHTML = `<div class="vote"><small>BRIGHTWAVE · ${esc(t('VOTE RESULT – FOR FUN ONLY'))}</small><b>${esc(up[1])}</b></div>`; A.bling(); }
      else low.innerHTML = `<div class="lt note${e.mitt ? ' mitt' : ''}">${esc(txt)}</div>`;
      line(e.mitt ? 'note mitt' : 'note', esc(txt));
      await sleep(1400 * sp);
    } else if (e.k === 'tc') feed.tc = loop ? e.text.replace(/^DAY [\d,]+/, 'LOOP 2,078') : e.text;
    else if (e.k === 'scene') { bortEtk(); feed.setScene(e.o); }
    else if (e.k === 'label') etk = visaEtikett(r, e);
    else if (e.k === 'wait') await sleep(e.ms * sp);
    else if (e.k === 'fx') doFx(e.name, e.arg);
    else if (e.k === 'edit') {
      const d = el('div', 'el-l'); edit.append(d); const txt = tt(e.text, feed.glomda);
      for (let i = 0; i <= txt.length; i += 2) { d.textContent = txt.slice(0, i + 2); await sleep0(18); if (my !== runId) return; }
      edit.scrollTop = edit.scrollHeight; A.pip(1800, 0.02, 0.02, 'triangle');
      $('.el-n', logg).textContent = '✎ ' + ++antalEdit; if (logg.classList.contains('ihop')) { logg.classList.remove('ny'); void logg.offsetWidth; logg.classList.add('ny'); }
      await sleep(700 * sp);
    } else if (e.k === 'log') { bortEtk(); await logga(e, r, my); }
    if (my !== runId) return;
  }
  if (my !== runId) return;
  bortEtk();
  const forstaGangen = !S.played[r.id];
  S.played[r.id] = true; S.decoded[r.id] = true;
  // premiären: en ny rulle sedd inom ett dygn från sändningen (bedriften SAME TIME NEXT WEEK)
  if (forstaGangen && r.id >= 5 && nu() >= slappDatum(r.id) && nu() - slappDatum(r.id) < 864e5) S.premiar ||= r.id;
  save(); updateBadge(); kollaBedrifter();
  if (r.id === 1 && forstaGangen) stat('forsta_vinst');
  if (forstaGangen) stat(`rulle${r.id}_klar`);
  low.innerHTML = `<div class="lt note">[ ${esc(t('END OF REEL'))} ]</div>`;
  $('.skipchip', ov)?.remove(); A.setHum(0.2);
  // a4: ett andetag efter rullen – bandet spolar tillbaka i 1,5 s innan knapparna kommer
  const rutan = rutaAv(cv, r);   // s5: rutan tas innan bandet spolas, knappen nedan delar den
  feed.fx('rewind'); A.rewind(); await sleep0(S.fast ? 400 : 1500);
  if (my !== runId) return;
  // s2: sista rullen slutar med valet, inte med knapparna
  if (r.ending) { slutVal(r, my); return; }
  const foot = el('div', 'ov-foot'); ov.append(foot);
  const stopFeed = () => { feed.stop(); window.removeEventListener('resize', onR); };
  const nNew = nyaPosts(), nx = nextReel();
  // rapporten 17 dec (u1): när nästa rulle redan går att spela är den den stora knappen, och en rad säger vad som väntar.
  // Förut var OPEN THREAD störst och notisfrågan («every Tuesday») kom efter rulle 1 – 40 % klarade rulle 1, 5 % rulle 2.
  const bt = el('button', nx ? 'vcr' : 'vcr big', `<span class="ic">☰</span>${esc(nNew > 0 ? t('OPEN THREAD ({0} new)', nNew) : t('OPEN THREAD'))}`); bt.id = 'footThread';
  bt.onclick = () => { A.knapp(); stopFeed(); ov.hidden = true; ov.innerHTML = ''; ov.className = ''; show('thread'); };
  if (nx) {
    const redo = REELS.filter((x) => slappt(x.id) && !S.played[x.id]).length, kom = nastaAvsnitt();
    foot.append(el('div', 'nextep redo', `<small>${esc(t('REEL {0} IS READY NOW', pad(nx.id)))}</small><b>${esc(redo > 1 ? t('{0} MORE REELS TONIGHT', redo) : t('ONE MORE REEL TONIGHT'))}</b>${kom ? `<span>${esc(t('Reel {0} airs {1}', pad(kom.id), sandDag(slappDatum(kom.id))))}</span>` : ''}`));
    const bn = el('button', 'vcr big', `<span class="ic">▶</span>${esc(t('NEXT: REEL {0}', pad(nx.id)))}<small>${esc(t(nx.title))}</small>`); bn.id = 'footNext'; bn.onclick = () => { A.knapp(); stopFeed(); show('reels'); openReel(nx); }; foot.append(bn);
  }
  foot.append(bt);
  if (nx) { /* nästa rulle ovan */ }
  else if (S.played[4] && nastaAvsnitt()) { const c = nastaAvsnitt(); foot.append(el('div', 'nextep', `<small>${esc(t('NEXT EPISODE'))}</small><b>REEL ${pad(c.id)} · ${esc(t(c.title))}</b><span>${esc(nedrakning(slappDatum(c.id) - nu()))}</span>`)); }
  const bd = el('button', 'vcr sm', `<span class="ic">⤴</span>${esc(t('SHARE A FRAME'))}`); bd.id = 'footShare'; bd.onclick = async () => { A.knapp(); share(await rutan); };
  const bb = el('button', 'vcr', `<span class="ic">⏏</span>${esc(t('BACK TO REELS'))}`); bb.id = 'footReels'; bb.onclick = () => { A.knapp(); stopFeed(); closeOv(); show('reels'); }; foot.append(bb, bd);
  // glada ögonblick: först notisfrågan (en gång, efter första rullen), annars kanske betygsfrågan
  // notisfrågan först när väntan på nästa sändning börjar (ingen spelbar rulle kvar), så att «every Tuesday» stämmer
  // p3: i slutet av rulle 3 (sista gratisrullen) en «NEXT TIME ON»-skylt med VHS-asken och säsongspasset, en gång
  if (forstaGangen && r.id === K.FREE && K.last(K.FREE + 1) && !S.teaserVisad) { S.teaserVisad = true; save(); nastaGang(foot); }
  else if (forstaGangen && (Q.get('notisruta') === '1' || (!nx && await NT.kanFraga()))) notisRuta(foot, r.id);
  else if (forstaGangen) betygOgonblick('rulle', { ny: S.sessioner < 2 });
}
// E3: rullens gömda bandetikett syns i bilden tills nästa scen eller LOG; ett tryck och den är tagen
function visaEtikett(r, e) {
  const L = LABELS.find((l) => l.id === r.id);
  if (!L || S.etiketter[r.id]) return null;
  const b = el('button', 'etikett', `<span>${esc(L.text)}</span>`);
  b.style.left = e.x * 100 + '%'; b.style.top = e.y * 100 + '%';
  b.onclick = (ev) => {
    ev.stopPropagation(); if (S.etiketter[r.id]) return;
    S.etiketter[r.id] = Date.now(); save(); A.slutare(); feed?.fx('flash', 0.3);
    b.classList.add('tagen'); setTimeout(() => b.remove(), 650);
    toast(t('TAPE LABEL FOUND · {0}/{1}', nEtiketter(), LABELS.length), L.text); kollaBedrifter(); updateBadge();
  };
  // m11: den allra första etiketten glimmar och säger «Tap it!» en gång, så att samlingen upptäcks
  if (!nEtiketter() && !S.tipsEtikett) { b.classList.add('forsta'); b.dataset.tips = t('Tap it!'); S.tipsEtikett = true; save(); }
  const wrap = $('.feedwrap', ov); wrap.append(b);
  // a3: etiketten hålls innanför bildens kant
  requestAnimationFrame(() => {
    if (!b.isConnected) return;
    const W = wrap.getBoundingClientRect(), R = b.getBoundingClientRect(), k = 6;
    const dx = R.left < W.left + k ? W.left + k - R.left : R.right > W.right - k ? W.right - k - R.right : 0;
    const dy = R.top < W.top + k ? W.top + k - R.top : R.bottom > W.bottom - k ? W.bottom - k - R.bottom : 0;
    if (dx || dy) { b.style.left = `calc(${e.x * 100}% + ${dx}px)`; b.style.top = `calc(${e.y * 100}% + ${dy}px)`; }
  });
  return b;
}
// «TUE 22 DEC» för sändningsdagen (lokal tid)
const sandDag = (ms) => { const d = new Date(ms); return `${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()]} ${d.getDate()} ${MAN[d.getMonth()]}`; };
const MAN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const dateStamp = (d) => { const [y, m, dd] = String(d).split('-'); return y ? `${MAN[+m - 1]} ${dd} ${y}` : ''; };

function doFx(name, arg) {
  if (name === 'glitch') { feed.fx('glitch', arg); A.glitchSnd(Math.min(2, arg || 1)); }
  else if (name === 'tracking') { feed.fx('tracking', arg ?? 0.6); A.tracking(arg ?? 0.6); }
  else if (name === 'rewind') { feed.fx('rewind'); A.rewind(); }
  else if (name === 'static') { feed.fx('static', arg ?? 0.5); A.setStatic(arg ?? 0.5); setTimeout(() => A.setStatic(0.05), 1600); }
  else if (name === 'ping') { A.ping(arg || 6); feed.fx('flash', 0.12); }
  else if (name === 'laugh') A.laugh();
  else if (name === 'applause') { A.applause(); feed.scene.jubel = true; setTimeout(() => { if (feed) feed.scene.jubel = false; }, 3000); }
  else if (name === 'phone') A.phone(arg || 6);
  else if (name === 'tick') A.tick(arg || 3);
  else if (name === 'dark') { feed.fx('dark'); A.setStatic(0.25); setTimeout(() => A.setStatic(0.03), 1200); }
  else if (name === 'light') feed.fx('light');
}

// ---------- LOG: bilden fryses och spelaren trycker på varje ansikte ----------
async function logga(e, r, my) {
  skipNow = null;
  feed.setScene({ ...feed.scene, folk: e.folk }); feed.frozen = true; feed.playVisas = 0; feed.speaker = null;
  $('.lower', ov).innerHTML = '';
  A.setStatic(0.1); A.pip(880, 0.08, 0.06, 'square');
  const box = $('.logbox', ov), forst = !S.loggat, guideNu = forst && S.guide === 4, sek = forst ? 10 : e.folk.length > 3 ? 7 : 6;
  box.hidden = false; box.className = 'logbox';
  box.innerHTML = `<div class="log-h"><b>● LOG</b><span>${esc(t(e.text))}</span></div>${forst ? `<div class="log-tut">${esc(t('TAP EVERY FACE ON TAPE'))}</div>` : ''}<div class="log-bar"><i></i></div><div class="log-res"></div>`;
  await sleep0(60);
  const loggade = new Set(), pos = feed.positions(), knappar = {};
  let slut = false, klar;
  const vantan = new Promise((res) => { klar = res; });
  for (const p of pos) {
    const b = el('button', 'face'); b.dataset.who = p.who;
    b.style.left = p.x * 100 + '%'; b.style.top = p.y * 100 + '%'; b.style.setProperty('--s', Math.max(0.12, p.r * 2) * 100 + '%');
    b.onclick = (ev) => {
      ev.stopPropagation(); if (slut || loggade.has(p.who)) return;
      if (S.guide === 5) { GD.stang(); guideKlar(); }
      loggade.add(p.who); b.classList.add('ok'); A.slutare(); feed.fx('flash', 0.2);
      b.innerHTML = `<span class="tag" style="--c:${glomd(p.who) ? '#bbb' : CREW[p.who].col}">${esc(namn(p.who))}</span>`;
      if (loggade.size === pos.length) klar('alla');
    };
    knappar[p.who] = b; box.append(b);
  }
  if (guideNu) { S.guide = 5; GD.peka($('.feedwrap', ov), { nr: 5, rubrik: t('Log every face'), text: t('Tap every face on tape before the bar runs out. Anyone you miss is forgotten.'), onSkip: guideKlar }); }
  const bar = $('.log-bar i', box), t0 = performance.now();
  const ticka = () => { if (slut || my !== runId) return; const k = 1 - (performance.now() - t0) / (sek * 1000); bar.style.width = Math.max(0, k) * 100 + '%'; bar.classList.toggle('snart', k < 0.35); if (k <= 0) { klar('tid'); return; } requestAnimationFrame(ticka); };
  requestAnimationFrame(ticka);
  const sista = setInterval(() => { if (!slut && (performance.now() - t0) / (sek * 1000) > 0.65) A.pip(1300, 0.03, 0.03, 'square'); }, 500);
  await vantan; slut = true; clearInterval(sista);
  if (S.guide === 5) { GD.stang(); guideKlar(); }
  if (my !== runId) return;
  $('.log-tut', box)?.remove();
  const missade = e.folk.filter((w) => !loggade.has(w)), res = sparaLogg(e.id, loggade);
  kollaBedrifter();
  for (const w of missade) { const b = knappar[w]; if (b) { b.classList.add('miss'); b.innerHTML = `<span class="tag">▒▒▒</span>`; } }
  const ut = $('.log-res', box);
  if (missade.length) { A.glomt(); feed.fx('glitch', 1.2); feed.fx('tracking', 0.8); ut.innerHTML = `<b class="bad">${esc(t(missade.length === 1 ? '1 FACE NOT LOGGED' : '{0} FACES NOT LOGGED', missade.length))}</b><span>${esc(t('The tape will forget them.'))}</span>${S.tipsGlomd ? '' : `<span class="found">${esc(t('Replay this reel later to bring them back.'))}</span>`}`; S.tipsGlomd = true; save(); }
  else { A.klar(); ut.innerHTML = `<b class="good">${esc(t('ALL FACES ON TAPE'))}</b>`; }
  if (res.hittade.length) ut.innerHTML += `<span class="found">${esc(t('FOUND AGAIN: {0}', res.hittade.map((w) => CREW[w].name).join(', ')))}</span>`;
  feed.glomda = res.efter;
  await sleep0(missade.length || res.hittade.length ? 2300 : 1300);
  if (my !== runId) return;
  box.hidden = true; box.innerHTML = ''; feed.frozen = false; feed.playVisas = 1.2; A.setStatic(0.05);
}

// ---------- notisfrågan: spelets egen ruta först, sedan iOS ----------
function nastaGang(foot) {
  const r4 = REEL(K.FREE + 1);
  const m = el('div', 'modal', `<div class="bumper teaser"><small>BRIGHTWAVE · ${esc(t('NEXT TIME ON SIX TO SATURN'))}</small>
    <div class="vhswrap"><div class="vhsbox"><div class="vb-top">BRIGHTWAVE HOME VIDEO</div><div class="vb-t"><b>SIX</b><i>TO</i><b>SATURN</b></div><div class="vb-s">${esc(t('THE COMPLETE SEASON'))}</div><div class="vb-ring"></div></div></div>
    <h3>REEL ${pad(r4.id)} · ${esc(t(r4.title))}</h3>
    <p class="onair">${esc(t('Live vote night. Six crew on the ballot. The tape keeps rolling after the broadcast ends.'))}</p>
    <p>${esc(t('Reels 1–3 were free. One purchase restores the rest of the season.'))}</p>
    <button class="vcr big" id="tsea"><span class="ic">▶</span>${esc(t('SEE THE SEASON PASS'))}</button><button class="vcr" id="tnej">${esc(t('NOT NOW'))}</button></div>`);
  (foot.parentNode || ov).append(m); A.bling(); stat('teaser_visad');
  $('#tsea', m).onclick = () => { A.knapp(true); m.remove(); feed?.stop(); paywall(() => openReel(r4), 'r3slut'); };
  $('#tnej', m).onclick = () => { A.knapp(); m.remove(); };
}
function notisRuta(foot, rulle = 0) {
  stat('notis_fragad'); stat(`notis_fragad_r${rulle}`);   // p1: efter vilken rulle frågan kom
  const m = el('div', 'modal', `<div class="bumper"><small>BRIGHTWAVE</small><h3>${esc(t("DON'T MISS AN EPISODE"))}</h3>
    <p>${esc(t('A new reel is restored every Tuesday. Want a heads-up when the next one is ready?'))}</p>
    <button class="vcr big" id="nja"><span class="ic">●</span>${esc(t('YES, TELL ME'))}</button><button class="vcr" id="nnej">${esc(t('NOT NOW'))}</button></div>`);
  (foot.parentNode || ov).append(m);
  $('#nja', m).onclick = async () => { A.knapp(true); m.remove(); await NT.begar(); };
  $('#nnej', m).onclick = () => { A.knapp(); m.remove(); NT.fragad(NT.fragorHittills() + 1); };
}

// s5: dela en frusen ruta ur rullen, utan avslöjanden: bara bilden, «WHO IS THAT?» och en länk till spelet
async function share(bild = null) {
  const data = { title: '2011 Saturn Incident', text: t('Who is that? I found this on the Meridian tapes. #2011SaturnIncident'), url: K.APPSTORE };
  try {
    if (bild && navigator.canShare) { const f = new File([bild], 'meridian-tape.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ ...data, files: [f] }); stat('delat_bild'); return; } }
    if (navigator.share) { await navigator.share(data); stat('delat'); return; }
  } catch { return; }
  try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); stat('delat_kopia'); } catch { /* ok */ }
}
// rutan: bilden från bandet med en VHS-rad överst och spelets namn nederst
function rutaAv(cv, r) {
  return new Promise((res) => {
    try {
      const w = 960, h = Math.round(w * cv.height / cv.width), lag = 64, c = document.createElement('canvas'); c.width = w; c.height = h + lag * 2;
      const x = c.getContext('2d'); x.fillStyle = '#08070c'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; x.drawImage(cv, 0, lag, w, h);
      x.fillStyle = '#ff4fb0'; x.font = 'bold 30px "Arial Black", Impact, sans-serif'; x.textAlign = 'left'; x.fillText(t('WHO IS THAT?'), 24, 44);
      x.fillStyle = '#3ff0ff'; x.font = 'bold 20px "Courier New", monospace'; x.textAlign = 'right'; x.fillText(`MERIDIAN DAILIES · REEL ${pad(r.id)}`, w - 24, 42);
      x.fillStyle = '#f4f1e8'; x.font = 'bold 30px "Arial Black", Impact, sans-serif'; x.textAlign = 'left'; x.fillText('2011 SATURN INCIDENT', 24, h + lag + 44);
      x.fillStyle = '#8a8496'; x.font = '18px "Courier New", monospace'; x.textAlign = 'right'; x.fillText(t('App Store · iPhone'), w - 24, h + lag + 40);
      c.toBlob((b) => res(b), 'image/png');
    } catch { res(null); }
  });
}

// djuplänk (js/lankar.js): stäng det som är öppet (uppspelning, minispel, dokument) och gå till fliken/rullen
function oppnaLank({ flik, rulle }) {
  if (!S.handle) return;   // första starten: forumnamnet kommer först
  runId++; curPz?.stop?.(); curPz = null; A.stopTone(); A.setStatic(0); feed?.stop();
  ov.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch { /* ok */ } });
  ov.hidden = true; ov.innerHTML = ''; ov.className = '';
  show(flik);
  const r = rulle ? REEL(rulle) : null;
  if (r && !['locked', 'coming'].includes(reelState(r))) openReel(r);
}

kollaBedrifter(true);   // gamla sparfiler: det som redan är gjort låses upp tyst (syns som NEW på FILES)

// ---------- test/genvägar: ?reel=2 spelar en rulle, ?pz=3 öppnar ett minispel, ?unlock=all, ?screen=crew ----------
window.__sat = {
  get S() { return S; }, get feed() { return feed; }, glomda: () => [...glomda()], solve: () => curPz && curPz.solve(), pz: () => curPz, REELS, LOGS,
  play: (id) => play(REEL(id)), puzzle: (id) => openPuzzle(REEL(id)), paywall, show, notisRuta, opp: false, niva: () => A.niva(),
};
if (Q.get('fast') === '1') S.fast = true;
if (Q.get('unlock') === 'all') { window.__sat.opp = true; REELS.forEach((r) => { S.decoded[r.id] = true; S.played[r.id] = true; }); S.handle ||= 'tester'; }
if (Q.get('paid') === '1') window.__sat.opp = true;
if (Q.get('reel')) { window.__sat.opp = true; S.handle ||= 'tester'; show('reels'); play(REEL(+Q.get('reel'))); }
else if (Q.get('pz')) { window.__sat.opp = true; S.handle ||= 'tester'; show('reels'); openPuzzle(REEL(+Q.get('pz'))); }
else if (Q.get('screen')) { S.handle ||= 'tester'; show(Q.get('screen')); }
else boot();
// rita om bara den vy som faktiskt visas när köpkontrollen svarar
K.startKop(() => { if (!ov.hidden) return; if (tab === 'reels' && $('#reels')) renderReels(); else if (tab === 'settings' && $('#wipe')) renderSettings(); });
startaAppuppdatering();
// Game Center (1.1): tyst inloggning, sedan det som redan är upplåst (sparfiler från 1.0.1) – en gång per bedrift
GC.startaGC(); GC.synka(S, save);
// djuplänkar (1.1): saturnincident://reel/5 öppnar rulle 5, eller listan REELS om den är låst eller inte sänd än
startaLankar(oppnaLank);
NT.startaNotiser(() => ({ spelade: REELS.filter((r) => S.played[r.id]).length, tillgangliga: REELS.filter((r) => slappt(r.id)).length }));
console.log('2011 Saturn Incident', VERSION);
