// Djuplänkar (1.1, 2026-12-14): URL-schemat saturnincident:// (CFBundleURLTypes i Info.plist, båda mallarna).
//   saturnincident://reel/5        rulle 5 (låst eller inte sänd än → listan REELS)
//   saturnincident://reels         listan REELS
//   saturnincident://files | thread | crew | settings    den fliken
// iPhone-appen får länken genom @capacitor/app (appUrlOpen; vid kallstart levereras den när lyssnaren läggs till).
// På webben och i appversion 1.0 (ingen App-plugin) händer ingenting.
const FLIKAR = { reels: 'reels', reel: 'reels', tapes: 'reels', thread: 'thread', board: 'thread', files: 'files', crew: 'crew', settings: 'settings', setup: 'settings' };

// 'saturnincident://reel/5' → { flik: 'reels', rulle: 5 }; okänd länk → null
export function tolka(url) {
  const m = /^saturnincident:\/{0,2}([a-z]+)(?:[/-]?0*(\d+))?\/?(?:[?#].*)?$/i.exec(String(url || '').trim());
  if (!m) return null;
  const flik = FLIKAR[m[1].toLowerCase()];
  if (!flik) return null;
  return { flik, rulle: flik === 'reels' && m[2] ? Number(m[2]) : null };
}

export function startaLankar(oppna) {
  let App = null;
  try { App = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.App || null : null; } catch { /* ok */ }
  if (!App) return;
  try { Promise.resolve(App.addListener('appUrlOpen', (e) => { const l = tolka(e?.url); if (l) oppna(l); })).catch(() => {}); } catch { /* ok */ }
}
