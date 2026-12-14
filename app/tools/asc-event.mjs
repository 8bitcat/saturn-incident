// Händelser i App Store (In-App Events) för 2011 Saturn Incident via API (2026-12-14, Expandera E5). Kopia av
// mobilfabrikens asc-event.mjs. Händelsen syns på produktsidan och i sökresultaten. Appen har inget URL-schema, så
// händelsen saknar djuplänk (den öppnar appen). Bara en-US, som appen.
// Nyckeln (94H7H2CY53) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage | skapa [id] | bilder <id> | skicka <id>
// Bilderna ligger i app/store/event/<id>/en/kort.jpg (1920×1080) och sida.jpg (1080×1920), gjorda ur filmprovets bilder.
// Inskick utan att fråga (rules/appstore.md, Carl 2026-12-13). Apple: inga emojier i texterna.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6845260554';
const APPMAPP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

// App Store-språk → bildmapp (app/store/event/<id>/<mapp>/, samma mappar som app/store/ramar)
export const BILDMAPP = { 'en-US': 'en', sv: 'sv', 'es-ES': 'es', 'es-MX': 'mx', 'de-DE': 'de', 'fr-FR': 'fr', it: 'it', 'pt-BR': 'br', 'pt-PT': 'pt', 'nl-NL': 'nl', no: 'nb', da: 'da', pl: 'pl', id: 'id', tr: 'tr', vi: 'vi', 'ar-SA': 'ar' };
// text per språk: [namn ≤30, kort ≤50, lång ≤120]
export const EVENTS = {
  // Rulle 5 öppnar tisdag 22 dec 18:00 UTC (js/config.js RULLE5), sedan en rulle i veckan till och med rulle 8 (12 jan).
  rulle5: {
    ref: 'Reel 05 premiere', lank: 'https://8bitcat.github.io/saturn-incident/', badge: 'PREMIERE', purpose: 'ATTRACT_NEW_USERS', priority: 'HIGH',
    publish: '2026-12-15T18:00:00Z', start: '2026-12-22T18:00:00Z', slut: '2027-01-19T18:00:00Z',
    text: {
      'en-US': ['Reel 05: The Same Tuesday', 'New episodes of SIX TO SATURN every Tuesday', 'Day 1,431 replays day 1,430 word for word. One of the six is gone and nobody looks for her. Log every face.'],
    },
  },
};
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
  if (/\p{Extended_Pictographic}/u.test(n + k + lang)) throw new Error(`${id} ${l}: emoji i texten`);
  if (!BILDMAPP[l]) throw new Error(`${id}: okänt språk ${l}`);
}
const dagar = (E) => (Date.parse(E.slut) - Date.parse(E.start)) / 864e5;
for (const [id, E] of Object.entries(EVENTS)) if (dagar(E) > 31) throw new Error(`${id}: ${dagar(E).toFixed(1)} dagar (högst 31)`);

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1] = process.argv;
if (!cmd) console.log('node app/tools/asc-event.mjs lage | skapa [id] | bilder <id> | skicka <id>');
if (cmd === 'lage') {
  for (const e of await finns()) {
    const lok = await alla(`/v1/appEvents/${e.id}/localizations?limit=50`);
    let bilder = 0;
    for (const l of lok) bilder += (await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)).length;
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge, e.attributes.deepLink, JSON.stringify(e.attributes.territorySchedules?.[0] ? { publish: e.attributes.territorySchedules[0].publishStart, start: e.attributes.territorySchedules[0].eventStart, slut: e.attributes.territorySchedules[0].eventEnd, länder: e.attributes.territorySchedules[0].territories?.length } : {}), `${lok.length} språk, ${bilder} bilder`);
  }
}
if (cmd === 'skapa') {
  const terr = (await alla('/v1/territories?limit=200')).map((t) => t.id).filter((t) => t !== 'CHN');   // appen finns inte i Kina
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, deepLink: E.lank, badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [locale, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = path.join(APPMAPP, 'store', 'event', a1 || '');
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, f = path.join(mapp, BILDMAPP[loc] || 'en', fil);
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        if (!fs.existsSync(f)) throw new Error(`saknas: ${f} – kör node app/tools/event-bilder.mjs`);
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    // återanvänd ett tomt utkast (ett misslyckat inskick lämnar ett kvar, och tomma utkast går inte att avbryta: 409)
    const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[state]=READY_FOR_REVIEW&limit=20`));
    let sub = null;
    for (const u of utkast) if (!(await alla(`/v1/reviewSubmissions/${u.id}/items?limit=5`)).length) { sub = { data: u }; break; }
    sub ||= await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
