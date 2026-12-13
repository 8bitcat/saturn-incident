// Språket. Engelska är grunden: den engelska texten är nyckeln och t('…') slår upp den i js/i18n/<id>.js
// (export default { "English": "Översättning" }), samma upplägg som 2011 Jupiter Incident. Än så länge finns bara
// engelska – fler språk läggs i LANGS + js/i18n/ när manuset är klart. {0}, {1} = värden; {handle}/{today} byts i main.js.
export const LANGS = [['en', 'English']];
const IDS = LANGS.map((l) => l[0]);
const KEY = 'saturn2011:lang';
function pick() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && IDS.includes(q)) return q;
    const s = localStorage.getItem(KEY);
    if (s && IDS.includes(s)) return s;
  } catch { /* ingen lagring */ }
  for (const l of (typeof navigator !== 'undefined' && navigator.languages) || []) { const b = String(l).toLowerCase().split('-')[0]; if (IDS.includes(b)) return b; }
  return 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : pick();
let D = {};
if (LANG !== 'en') { try { D = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', LANG, e?.message); } }
export function t(s, ...a) { let r = D[s] ?? s; a.forEach((v, i) => { r = r.replaceAll('{' + i + '}', v); }); return r; }
export function setLang(id) { try { localStorage.setItem(KEY, id); } catch { /* ok */ } location.reload(); }
if (typeof document !== 'undefined') document.documentElement.lang = LANG;
