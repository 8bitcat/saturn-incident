// Notiser i iPhone-appen – samma kedja som 2011 Jupiter Incident (lokala notiser + bakgrundskoll, ingen server):
//   1. Nytt avsnitt: varje rulle i COMING (5–12) har ett släppdatum (config.js, en i veckan från 2026-12-22). Har spelaren
//      sagt ja schemaläggs «Previously on SIX TO SATURN… Reel 05 is on the air» till den tiden. Schemat görs om vid
//      varje start (datumet kan ha flyttats). Rulle 5–8 ligger redan i appen och blir spelbara av sig själva vid
//      datumet; i spelet kommer samma «Previously on…»-ruta när spelaren öppnar appen (main.js comeback).
//   2. Släppnotis från bakgrundskollen (app/runners/kolla.js): version.json `notis` visas när en nyare version ligger ute.
//   3. Aviserat släpp: version.json `nasta: { tid, notis }` schemaläggs som en lokal notis.
//   4. Kom tillbaka: lämnar spelaren mitt i säsongen kommer en (1) påminnelse efter tre dygn. Den tas bort när appen öppnas.
// Frågan ställs först efter första spelade rullen, och spelets egen ruta (main.js) kommer före iOS-rutan.
import { VERSION, slappDatum } from './config.js';
import { LANG } from './i18n.js';
import { COMING } from './story.js';

const P = (() => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || null : null; } catch { return null; } })();
const LN = P?.LocalNotifications || null, BR = P?.BackgroundRunner || null;
const WEBB = 'https://8bitcat.github.io/saturn-incident/version.json';
const RUNNER = 'io.eightbitcat.saturn.kolla';
const ID_TILLBAKA = 2011, ID_NASTA = 2012, ID_RULLE = 3000, ID_DROPOUT = 2013;   // 3000 + rullens id
const FRAGAT = 'saturn2011:notisfraga', NASTA = 'saturn2011:nasta';
const DYGN = 86400000;

let pa = false;   // spelaren har sagt ja i iOS
export const finns = () => !!LN;

async function tillstand() {
  if (!LN) return false;
  try { pa = (await LN.checkPermissions())?.display === 'granted'; } catch { pa = false; }
  return pa;
}
async function berattaForRunner() {
  if (!BR) return;
  try { await BR.dispatchEvent({ label: RUNNER, event: 'satt', details: { version: VERSION, lang: LANG, pa } }); } catch (e) { console.warn('notiser runner:', e?.message || e); }
}
async function schemalagg(id, at, title, body) {
  if (!LN || !pa || !(at > Date.now())) return;
  try {
    await LN.cancel({ notifications: [{ id }] }).catch(() => {});
    await LN.schedule({ notifications: [{ id, title, body, schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch (e) { console.warn('notiser schemalägg:', e?.message || e); }
}
// ett nytt avsnitt varje vecka
async function avsnitt() {
  for (const c of COMING) await schemalagg(ID_RULLE + c.id, slappDatum(c.id), 'SIX TO SATURN', `Previously on SIX TO SATURN… Reel ${String(c.id).padStart(2, '0')} is on the air: ${c.title}. Log every face.`);
}
async function aviserat() {
  try {
    const r = await fetch(WEBB + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const n = (await r.json()).nasta, x = n?.notis && (n.notis[LANG] || n.notis.en), at = Date.parse(n?.tid || '');
    if (!x || !(at > Date.now())) return;
    const nyckel = n.tid + '|' + LANG;
    if (localStorage.getItem(NASTA) === nyckel) return;
    await schemalagg(ID_NASTA, at, x.title, x.body);
    localStorage.setItem(NASTA, nyckel);
  } catch { /* offline */ }
}

// spel = () => ({ spelade, tillgangliga }) från main.js
export function startaNotiser(spel) {
  if (!LN) return;
  try { LN.addListener('localNotificationActionPerformed', () => globalThis.stats8?.h('notis_oppnad')); } catch { /* ok */ }
  (async () => { await tillstand(); await berattaForRunner(); if (pa) { avsnitt(); aviserat(); } })();
  document.addEventListener('visibilitychange', async () => {
    if (!document.hidden) { try { await LN.cancel({ notifications: [{ id: ID_TILLBAKA }] }); } catch { /* ok */ } tillstand().then(berattaForRunner); return; }
    const s = spel();
    if (!pa || s.spelade < 1 || s.spelade >= s.tillgangliga) return;
    schemalagg(ID_TILLBAKA, Date.now() + 3 * DYGN, '2011 Saturn Incident', `Previously on SIX TO SATURN… ${s.tillgangliga - s.spelade} reel${s.tillgangliga - s.spelade === 1 ? '' : 's'} still waiting to be restored. The tape remembers.`);
  });
}

// Ska spelets egen ruta visas? Bara i appen, bara när iOS inte har frågat än, högst två gånger (efter «Not now»).
export async function kanFraga() {
  if (!LN) return false;
  let n = 0; try { n = +(localStorage.getItem(FRAGAT) || 0); } catch { return false; }
  if (n >= 2) return false;
  try { return (await LN.checkPermissions())?.display === 'prompt'; } catch { return false; }
}
export function fragad(gang = 1) { try { localStorage.setItem(FRAGAT, String(gang)); } catch { /* ok */ } }
export const fragorHittills = () => { try { return +(localStorage.getItem(FRAGAT) || 0); } catch { return 2; } };
// spelaren sa ja i spelets ruta: nu kommer iOS-rutan → 'ja' | 'nej'
export async function begar() {
  if (!LN) return 'nej';
  fragad(2);
  try { await LN.requestPermissions(); } catch { /* ok */ }
  await tillstand(); await berattaForRunner();
  globalThis.stats8?.h(pa ? 'notis_ja' : 'notis_nej');
  if (pa) { avsnitt(); aviserat(); }
  return pa ? 'ja' : 'nej';
}

// s1 (rapporten 17 dec): när dagens dropout är löst kommer en påminnelse nästa dag kl. 18 om att nästa remsa väntar
export async function dropoutImorgon(fler = true) {
  if (!LN || !(await tillstand())) return;
  if (!fler) { try { await LN.cancel({ notifications: [{ id: ID_DROPOUT }] }); } catch { /* ok */ } return; }
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0);
  await schemalagg(ID_DROPOUT, d.getTime(), 'MERIDIAN DAILIES', "Today's dropout is ready: one more strip of the lost frame needs cleaning.");
}
