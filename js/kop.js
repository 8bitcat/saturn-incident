// Köpet (STORY.md «Decisions» 3, Carl 2026-12-13): rulle 1–3 är gratis, ett engångsköp ($2.99, USA som bas) låser upp
// hela säsongen – rulle 4–12, också de som släpps varje vecka framöver. io.eightbitcat.saturnincident.season,
// NON_CONSUMABLE, följer Apple-kontot (Återställ köp). iPhone-appen: @capgo/native-purchases (StoreKit 2), samma mönster
// som 2011 Jupiter Incident Lite. Köpknappen visas bara när App Store har produkten (före godkännandet finns den inte).
// På webben finns inget köp: spärren pekar till appen. ?unlock=all och window.__sat.opp styr testerna.
export const FREE = 3;
export const SKU = 'io.eightbitcat.saturnincident.season';
export const APPSTORE = 'https://apps.apple.com/app/id6845260554';
const NYCKEL = 'saturn2011:kop';

const plugg = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const iApp = () => !!plugg();
let agd = false;
try { agd = JSON.parse(localStorage.getItem(NYCKEL) || '{}').season === true; } catch { /* ok */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify({ season: agd })); } catch { /* ok */ } };
export const ager = () => agd || window.__sat?.opp === true;
export const last = (reelId) => reelId > FREE && !ager();

let pris = null;
export async function hamtaPris() {
  const P = plugg(); if (!P) return null;
  if (pris) return pris;
  try { const r = await P.getProducts({ productIdentifiers: [SKU], productType: 'inapp' }); pris = r?.products?.[0]?.priceString || null; } catch { /* ok */ }
  return pris;
}
function bokfor(tx) {
  if (tx?.productIdentifier !== SKU) return false;
  if (tx.revocationDate) { agd = false; spara(); return false; }
  if (agd) return false;
  agd = true; spara(); return true;
}
// → 'ok' | 'avbrutet' | 'vantar' | 'fel' | 'webb'
export async function kopa() {
  const P = plugg(); if (!P) return 'webb';
  try {
    const tx = await P.purchaseProduct({ productIdentifier: SKU, productType: 'inapp', quantity: 1, isConsumable: false });
    bokfor(tx); if (agd) globalThis.stats8?.h('kop'); return agd ? 'ok' : 'fel';
  } catch (e) {
    const m = String(e?.message || e || '');
    return /pending/i.test(m) ? 'vantar' : /cancel/i.test(m) ? 'avbrutet' : 'fel';
  }
}
export async function aterstall(tyst = false) {
  const P = plugg(); if (!P) return 'webb';
  try {
    if (!tyst) await P.restorePurchases();
    const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    for (const tx of r?.purchases || []) bokfor(tx);
    return agd ? 'ok' : 'inget';
  } catch { return 'fel'; }
}
// vid start: lyssna på köp som blir klara (t.ex. godkända av en förälder) och återställ tyst – låser återbetalda köp
export function startKop(onChange) {
  const P = plugg(); if (!P) return;
  try { P.addListener?.('transactionUpdated', (tx) => { if (bokfor(tx)) onChange?.(); }); } catch { /* ok */ }
  setTimeout(() => { aterstall(true).then(() => onChange?.()).catch(() => {}); }, 2500);
  hamtaPris();
}
export const prisText = () => pris || '';   // priset kommer från Apple; utan svar visas inget pris
