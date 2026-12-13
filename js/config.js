export const VERSION = '0.0.1';
export const SHARE_URL = 'https://8bitcat.github.io/saturn-incident/';
export const SAVE_KEY = 'saturn2011:save'; // 8bitcat.github.io delar localStorage mellan spelen – håll prefixet
export const APP_ID = '6845260554';        // 2011 Saturn Incident i App Store Connect (codemagic.yaml)
// Släppplanen (STORY.md «Release plan»): rulle 1–4 vid lanseringen, sedan en ny rulle varje tisdag – som en realityserie.
// Datumet för rulle 5; rulle 6–12 kommer en vecka i taget efter den. Ändra här när lanseringsdagen är bestämd.
// Innehållet i en ny rulle når appen med OTA (tools/slapp.mjs) – datumet styr bara nedräkningen och släppnotisen.
export const RULLE5 = '2027-01-05T18:00:00Z';
export const VECKA = 7 * 86400000;
export const slappDatum = (id) => Date.parse(RULLE5) + (id - 5) * VECKA;
