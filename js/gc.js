// Game Center (1.1, 2026-12-14): spelets 12 bedrifter (samling.js ACHIEVEMENTS) som Game Center-prestationer.
// iPhone-appen: egen plugin app/plugins/game-center (Plugins.GameCenter, GameKit), samma som 2011 Jupiter Incident.
// Finns pluginen inte (webben, appversion 1.0 som får spelet via OTA) händer ingenting.
// Id:n är gcId(id) i samling.js och måste finnas i App Store Connect (app/tools/asc-gc.mjs skapar dem). Ingen topplista.
// Inloggningen sker tyst vid start (Apple visar bara «Welcome back», eller sin egen inloggning en gång).
// Varje bedrift rapporteras en gång: S.gc = { id: true } när Game Center har tagit emot den. Gamla sparfiler (bedrifter
// från 1.0.1) och misslyckade rapporter skickas efter inloggningen.
import { ACHIEVEMENTS, gcId } from './samling.js';

const plugg = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.GameCenter || null : null; } catch { return null; } };
let inloggad = null;
function logga() {
  const P = plugg(); if (!P) return Promise.resolve(false);
  return inloggad || (inloggad = P.signIn().then(() => true, () => false));
}
export const harGC = () => !!plugg();
export function startaGC() { logga(); }

// rapportera de upplåsta bedrifter som Game Center inte har fått än
const pagar = new Set();
export async function synka(S, save) {
  if (!plugg()) return;
  const kvar = ACHIEVEMENTS.filter((a) => S.bedrifter?.[a.id] && !S.gc?.[a.id] && !pagar.has(a.id));
  if (!kvar.length || !await logga()) return;
  for (const a of kvar) {
    pagar.add(a.id);
    try { await plugg().unlockAchievement({ achievementID: gcId(a.id) }); (S.gc ||= {})[a.id] = true; save(); } catch { /* försöker igen nästa gång */ }
    pagar.delete(a.id);
  }
}

// Game Center-panelen med spelets prestationer (knappen GAME CENTER)
export async function visaGC() {
  if (!await logga()) return false;
  try { await plugg().showDashboard(); return true; } catch { return false; }
}
