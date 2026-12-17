// Guiden (grundregel 1c, rapporten 17 dec u5): pekar på de riktiga knapparna. Resten av skärmen tonas ner och går inte
// att trycka på; steget går vidare först när spelaren trycker på just den knappen (eller gör det som steget säger).
// Bara steg som enbart förklarar något får «NEXT». Lappen kan hoppas över, och guiden startas igen i SETUP.
//   peka(mal, { text, rubrik, nr, av, onSkip, forklara })  →  { stang() }
//   mal = element, selektor eller en lista av dem (följs varje bildruta, så att den hänger med när sidan rullar eller ritas om)
import { t } from './i18n.js';

let aktiv = null;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function stang() { aktiv?.stang(); aktiv = null; }
export const visas = () => !!aktiv;

export function peka(mal, { text, rubrik = '', nr = 1, av = 5, onSkip = () => {}, forklara = null } = {}) {
  stang();
  const app = document.getElementById('app');
  const lager = el('div', 'guide');
  // fyra skuggor runt hålet: tonar ner och tar emot tryck utanför knappen
  const sk = ['t', 'b', 'l', 'r'].map((k) => { const d = el('div', 'g-sk g-' + k); lager.append(d); return d; });
  const ram = el('div', 'g-ram'); lager.append(ram);
  const lapp = el('div', 'g-lapp', `<b>${esc(t('{0} / {1}', nr, av))}${rubrik ? ' · ' + esc(rubrik) : ''}</b><span>${esc(text)}</span><div class="g-rad">${forklara ? `<button class="vcr sm hot g-nasta">${esc(t('NEXT'))}</button>` : ''}<button class="vcr sm g-hoppa">${esc(t('SKIP GUIDE'))}</button></div>`);
  lager.append(lapp);
  app.append(lager);
  let slut = false, raf = 0;
  // flera mål (t.ex. namnfältet + knappen) ger ett gemensamt hål
  const hitta = () => [].concat(mal).map((m) => (typeof m === 'string' ? document.querySelector(m) : m)).filter((e) => e && e.isConnected && e.getClientRects().length);
  const forsta = hitta()[0]; if (forsta) forsta.scrollIntoView({ block: 'nearest' });
  const lagg = () => {
    if (slut) return;
    const es = hitta(), A = app.getBoundingClientRect();
    if (es.length) {
      const rs = es.map((e) => e.getBoundingClientRect()), p = 6;
      const r = { left: Math.min(...rs.map((q) => q.left)), top: Math.min(...rs.map((q) => q.top)), right: Math.max(...rs.map((q) => q.right)), bottom: Math.max(...rs.map((q) => q.bottom)) };
      r.width = r.right - r.left; r.height = r.bottom - r.top;
      const x = r.left - A.left - p, y = r.top - A.top - p, w = r.width + p * 2, h = r.height + p * 2;
      sk[0].style.cssText = `left:0;top:0;right:0;height:${Math.max(0, y)}px`;
      sk[1].style.cssText = `left:0;top:${y + h}px;right:0;bottom:0`;
      sk[2].style.cssText = `left:0;top:${y}px;width:${Math.max(0, x)}px;height:${h}px`;
      sk[3].style.cssText = `left:${x + w}px;top:${y}px;right:0;height:${h}px`;
      ram.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; ram.hidden = false;
      // lappen där det finns plats: ovanför om knappen sitter i nedre halvan, annars under
      const nere = y + h / 2 > A.height / 2;
      lapp.style.top = nere ? 'auto' : Math.min(A.height - 150, y + h + 14) + 'px';
      lapp.style.bottom = nere ? Math.max(8, A.height - y + 14) + 'px' : 'auto';
    } else { sk.forEach((d, i) => { d.style.cssText = i ? 'display:none' : 'inset:0'; }); ram.hidden = true; lapp.style.top = '40%'; lapp.style.bottom = 'auto'; }
    raf = requestAnimationFrame(lagg);
  };
  lagg();
  const api = { stang() { if (slut) return; slut = true; cancelAnimationFrame(raf); lager.remove(); if (aktiv === api) aktiv = null; } };
  lapp.querySelector('.g-hoppa').onclick = () => { api.stang(); onSkip(); };
  if (forklara) lapp.querySelector('.g-nasta').onclick = () => { api.stang(); forklara(); };
  aktiv = api;
  return api;
}
