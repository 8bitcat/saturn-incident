// Köpet i App Store Connect via API (kopierad från jupiter-incident/app/tools/asc-iap.mjs 2026-12-13).
// STORY.md «Decisions» 3 (Carl 2026-12-13): rulle 1–3 gratis, ett engångsköp ($2.99, USA som basland) låser upp hela
// säsongen – rulle 4–12, också de som kommer en i veckan. NON_CONSUMABLE io.eightbitcat.saturnincident.season.
// Apple räknar om priset i övriga länder. Alla länder utom Kina. Appens sida: js/kop.js. Bara engelska (en-US).
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar aldrig in något
// (köpet följer med appversionen i asc-app.mjs skicka, eftersom det är appens första köp).
//   node app/tools/asc-iap.mjs lista          vad som finns
//   node app/tools/asc-iap.mjs allt           skapa det som saknas: produkt, språk, pris, länder, granskningsbild, Review Notes
//   node app/tools/asc-iap.mjs bild [fil]     byt granskningsbild (standard app/store/iap/granskning.jpg)
//   node app/tools/asc-iap.mjs pris           sätt om priset (USA bas, $2.99) – ersätter det gamla schemat
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6845260554';   // 2011 Saturn Incident
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // node tools/skarmbilder.mjs --iap tar den (1242×2208 JPEG)
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (p) => p.catch((e) => { if (e.status === 404) return null; throw e; });

const REVIEW = 'Reels 1–3 are free. On the REELS tab, tap REEL 04 (it shows "SEASON PASS" with a lock) to open the season pass screen with "UNLOCK THE SEASON" (StoreKit price) and "RESTORE PURCHASE". The same screen opens from SETUP (gear tab) → Season pass → UNLOCK, and Restore is also under SETUP. The purchase is a one-time non-consumable that unlocks reel 4 now and reels 5–12, which arrive one a week as content updates of the game. No subscription.';
const P = { namn: 'Full Season', sku: 'io.eightbitcat.saturnincident.season', typ: 'NON_CONSUMABLE', usd: 2.99, loc: { 'en-US': ['Full Season', 'Unlock reels 4–12 as they arrive weekly.'] } };
for (const [l, [n, d]] of Object.entries(P.loc)) { if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`); }

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.length + ' st: ' + loc.map((l) => l.attributes.locale).sort().join(' '), pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

async function sattPris(id) {
  const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
  const pt = pts.map((p) => ({ id: p.id, pris: +p.attributes.customerPrice })).sort((a, b) => Math.abs(a.pris - P.usd) - Math.abs(b.pris - P.usd))[0];
  if (!pt) throw new Error('inga prispunkter i USD');
  await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
  console.log(`  + pris $${pt.pris} (USA bas)`);
}

const cmd = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'lista';
if (cmd === 'pris') { for (const iap of (await befintliga()).filter((x) => x.attributes.productId === P.sku)) { await sattPris(iap.id); console.log(await status(iap)); } }
if (cmd === 'lista') { const l = await befintliga(); for (const iap of l) console.log(await status(iap)); if (!l.length) console.log('(inget köp än)'); }
if (cmd === 'bild') {
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId === P.sku)) {
    const b = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (b?.data) await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${b.data.id}`);
    console.log(await laddaUppBild(iap.id, process.argv[3] || BILD));
  }
}
if (cmd === 'allt') {
  let iap = (await befintliga()).find((x) => x.attributes.productId === P.sku);
  if (!iap) {
    iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, reviewNote: REVIEW, familySharable: false }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
    console.log(`+ skapad: ${P.sku} (${iap.id})`);
  } else if (iap.attributes.reviewNote !== REVIEW) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: REVIEW } } }); console.log('~ Review Notes');
  }
  const id = iap.id;
  const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  for (const [locale, [name, description]] of Object.entries(P.loc)) {
    const fin = har.find((x) => x.attributes.locale === locale);
    if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name}`); }
    else if (fin.attributes.name !== name || fin.attributes.description !== description) { await call('PATCH', `/v1/inAppPurchaseLocalizations/${fin.id}`, { data: { type: 'inAppPurchaseLocalizations', id: fin.id, attributes: { name, description } } }); console.log(`  ~ ${locale}: ${name}`); }
  }
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  if (!sched?.data) await sattPris(id);
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  if (!avail?.data) {
    const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');
    await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: false }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } });
    console.log(`  + ${terr.length} länder (utan Kina)`);
  }
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  if (!bild?.data && fs.existsSync(BILD)) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
  else if (!bild?.data) console.log('  (granskningsbild saknas: kör node tools/skarmbilder.mjs --iap)');
  console.log('--- läget nu:', await status(iap));
}
