# Överlämning – 2011 Saturn Incident (2026-12-17, bekräftad 2026-12-18: inget pågår, ingen vakt, inga köjobb)

## Läget nu
- **1.1 är ute** (bygge 3, READY_FOR_SALE, kollat 17 dec med `asc-app.mjs koll`):
  - 12 Game Center-prestationer (850 p)
  - URL-schemat `saturnincident://` (`js/lankar.js`)
  - 174 länder, Kina av
- **1.0** (bygge 2) lanserades 2026-12-13. Säsongsköpet `io.eightbitcat.saturnincident.season` ($2.99) är APPROVED.
  Rulle 1–3 är gratis, och köpet låser upp rulle 4 och framåt.
- **Spelversionen är 1.0.4** (OTA, tagg v1.0.4, 17 dec). Hela apprapporten (28 förslag, p6 hoppad) är byggd i
  1.0.2–1.0.4, se BESLUT.md 17 dec:
  - guide i 5 steg, hjälp och SKIP i minispel 1–4, notisfrågan först när väntan börjar, mätning per steg
  - NEXT TIME ON efter rulle 3, dela en ruta, Halcyon-dokumentet, dagens dropout (s1)
  - rulle 9–12 med valet och två slut (s2), svara i tråden (s3), bevistavlan under FILES (s4), LOOP 2,078 efter slutet (s6)
  - Rulle 5–8 kom i 1.0.1.
- **In-App Event «Reel 05 premiere»** (6847283196) är PUBLISHED: syns från 15 dec, pågår 22 dec 18:00 UTC–19 jan.
  Länken pekar fortfarande på webben (`https://8bitcat.github.io/saturn-incident/`).
- **Rullarnas datum** (`RULLE5` i `js/config.js`): rulle 5 öppnar 2026-12-22 18:00 UTC, sedan en i veckan till rulle
  12 den 2027-02-09 (rulle 9: 19 jan, 10: 26 jan, 11: 2 feb, 12: 9 feb).
- **PPO-provet** «LOG first with captions» (7854a123, 50 % av besökarna, en-US, bilder i `app/store/skarmbilder/en-b`)
  väntar på App Review (reviewSubmission a0dd3523).
- **Jupiter (p4):** Saturn först i More games plus ett inlägg efter slutet ligger i jupiter-incident e573a66 och följer med
  Jupiters 0.8.2.

## Väntar på
- **Apple:** PPO-provet (WAITING_FOR_REVIEW, kolla med `node app/tools/asc-ppo.mjs lage`).
- **Byggkön och grafikkortet:** inga jobb från det här projektet. Inga bakgrundsskal eller vakter körs.

## Nästa steg (när du väcks)
1. **Eventets länk (rekommenderat: låt den vara till efter premiären).** Att byta till `saturnincident://reel/5`
   kan kräva en ny granskning av eventet, och då riskerar vi att det inte syns 22 dec. Webblänken fungerar.
   Vill Carl byta: ändra `lank` för `rulle5` i `app/tools/asc-event.mjs`, kör `node app/tools/asc-event.mjs skapa rulle5`
   och, om läget ändras, `skicka rulle5`. Nästa event (rulle 9 eller slutet) får djuplänken från början.
2. **PPO:** när provet är ACCEPTED, kör `node app/tools/asc-ppo.mjs starta` och låt det gå 14 dagar. Behåll den
   vinnande bildserien.
3. **1.2 (nytt bygge):** Game Center-prestationer för rulle 9–12, slutet, bevistavlan och loopen (150 sparade poäng).
   Det kräver inskick i App Store Connect. Nästa In-App Event (rulle 9 den 19 jan) får djuplänken `saturnincident://reel/9`.
   - OTA görs för hand: `tools/slapp.mjs` kör `git add -A` och pushar som det aktiva gh-kontot. Pusha i stället med
     8bitcat-token och sätt `GH_TOKEN` för `app/paket.mjs` (se BESLUT.md 14 och 17 dec).
4. **Filmen (om Carl vill):**
   - Byt rymdbilderna 01, 04, 05 och 16 mot riktiga Cassini-foton (fria, källa NASA/JPL-Caltech/Space Science
     Institute), och Saturnus i fönstren mot ett riktigt foto.
   - Lägg sedan in filmerna i rulle 1–4 via OTA.

## Öppna frågor till Carl
- Hör han fortfarande att munnen är off i någon tagning? Läppsynken är uppmätt på munnen (0–80 ms i alla
  tagningar). Lenas långa replik (14) har svag korrelation och kräver i så fall en ny rendering.
- Ska rymdbilderna bytas mot Cassini-foton (rekommenderat)?
- Ska eventets länk bytas till djuplänken nu, med risken för ny granskning (rekommenderat: nej)?

## Var bevisen finns
- **Beslut och val:** `BESLUT.md`. **Projektminne:** `project_saturn-incident.md` i Claudes minne.
- **App Store:** `node app/tools/asc-app.mjs koll`, `node app/tools/asc-gc.mjs lista`,
  `node app/tools/asc-event.mjs lage`.
- **Filmprovet:** `tools/film/prov.mjs`, `tools/film/kor-prov.sh` (vakt var 5:e min) och `tools/film/munsynk.py`.
  Resultat i `tools/out/prov/` (`prov.mp4` är v3.1). Sidan: https://claude.ai/artifact/PQqSALFPpjUi49jQ5zWPMY
- **Utbyggnaden:** skärmbilder i `shots/utbyggnad/`. Playtest: `node tools/serve.mjs 8951` och sedan
  `PORT=8951 node tools/play-test.mjs` (inga ✗ i 1.0.4).
- **Apprapporten:** https://kingensdator.taildec823.ts.net/rapport/saturn-incident/ (alla 28 förslag bockade i tornet).
- **Bygge hemma:** `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/saturn-incident/ios-linux/bygg.sh saturn <ver>`
  (via `_lock/BYGGKO.md`).
- **Lärdom för filmprompter** (Z-Image och LTX med cfg 1): skriv aldrig «no X», det lockar fram X. Se minnet
  `film-prompt-inga-nej`.
