export const VERSION = '0.0.1';
export const SHARE_URL = 'https://8bitcat.github.io/saturn-incident/';
export const SAVE_KEY = 'saturn2011:save'; // 8bitcat.github.io delar localStorage mellan spelen – håll prefixet
export const APP_ID = '6845260554';        // 2011 Saturn Incident i App Store Connect (codemagic.yaml)
// Släppplanen (STORY.md «Release plan»): rulle 1–4 vid lanseringen (2026-12-13), sedan en ny rulle varje tisdag – som en
// realityserie. Rulle 5 öppnar tisdagen en vecka efter lanseringen (Carls «Expandera», 2026-12-14): 5 = 22 dec,
// 6 = 29 dec, 7 = 5 jan, 8 = 12 jan, och så vidare en vecka i taget. Innehållet ligger redan i appen (OTA via
// tools/slapp.mjs); datumet styr när rullen går från «NEXT EPISODE»-nedräkning till spelbar, och släppnotisen.
export const RULLE5 = '2026-12-22T18:00:00Z';
export const VECKA = 7 * 86400000;
export const slappDatum = (id) => Date.parse(RULLE5) + (id - 5) * VECKA;

// Provkörning (tools/play-test.mjs): ?alla=1 öppnar alla skrivna rullar före sina datum, ?nu=2026-12-22T19:00:00Z
// låtsas att klockan är en annan. Gäller bara på en lokal webbserver (localhost/127.0.0.1 över http) – aldrig i
// iPhone-appen (capacitor://) och aldrig på 8bitcat.github.io.
const DEV = (() => {
  try {
    if (typeof location === 'undefined' || window.Capacitor?.isNativePlatform?.()) return null;
    return /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? new URLSearchParams(location.search) : null;
  } catch { return null; }
})();
const FORSKJUT = DEV?.get('nu') ? (Date.parse(DEV.get('nu')) || Date.now()) - Date.now() : 0;
export const nu = () => Date.now() + FORSKJUT;
export const ALLA = DEV?.get('alla') === '1';
// rulle 1–4 finns från start; 5 och framåt när datumet har passerat
export const slappt = (id) => id < 5 || ALLA || nu() >= slappDatum(id);
