// ⭐ Betygsfrågan (Carls regel 8, förlaga mobilfabriken/js/core/betyg.js): Apples egen ruta (SKStoreReviewController via
// @capacitor-community/in-app-review) visas bara i ett glatt ögonblick – ett klarat minispel eller en restaurerad rulle –
// aldrig under första sessionen och aldrig för en helt ny spelare (minst tre glada ögonblick), högst var 120:e dag.
// Apple visar dessutom själv rutan högst tre gånger om året. På webben händer ingenting.
import { APP_ID } from './config.js';
const NYCKEL = 'saturn2011:betyg';   // { senast: ms, n: antal frågor, glada: antal glada ögonblick, orsak }
export const DAGAR = 120;
const las = () => { try { const v = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const spara = (v) => { try { localStorage.setItem(NYCKEL, JSON.stringify(v)); } catch { /* ok */ } };
const plugin = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.InAppReview || null : null; } catch { return null; } };
export const betygLage = () => las();

// «Betygsätt»-knappen i inställningarna öppnar App Store direkt på «Skriv ett omdöme» (aldrig Apples ruta från en knapp)
export const betygsattLank = () => `https://apps.apple.com/app/id${APP_ID}?action=write-review`;

// ny: true under första sessionen – då frågas aldrig, hur glad stunden än är
export function betygOgonblick(orsak, { ny = false, fordrojning = 2200 } = {}) {
  if (typeof window === 'undefined') return false;
  const s = las();
  s.glada = (s.glada | 0) + 1;
  spara(s);
  const P = plugin() || window.__betygTest || null;
  if (!P?.requestReview) return false;
  if (ny || s.glada < 3) return false;
  if (s.senast && Date.now() - s.senast < DAGAR * 864e5) return false;
  s.senast = Date.now(); s.n = (s.n | 0) + 1; s.orsak = String(orsak || '').slice(0, 12);
  spara(s);
  globalThis.stats8?.h('betyg_fragad');
  setTimeout(() => { try { P.requestReview()?.catch?.(() => {}); } catch { /* ok */ } }, fordrojning);
  return true;
}
