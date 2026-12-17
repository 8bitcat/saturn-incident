# Överlämning – 2011 Saturn Incident (2026-12-17)

## Läget nu
- **1.1 är ute** (bygge 3, READY_FOR_SALE, kollat 17 dec med `asc-app.mjs koll`):
  - 12 Game Center-prestationer (850 p)
  - URL-schemat `saturnincident://` (`js/lankar.js`)
  - 174 länder, Kina av
- **1.0** (bygge 2) lanserades 2026-12-13. Säsongsköpet `io.eightbitcat.saturnincident.season` ($2.99) är APPROVED.
  Rulle 1–3 är gratis, och köpet låser upp rulle 4 och framåt.
- **Spelversionen är 1.0.1** (OTA, tagg v1.0.1): rulle 5–8, fyra nya pussel, 7 dokument, bandetiketter med
  VHS-utseendet som belöning, 12 prestationer i `js/samling.js`, NEW-märke och «Previously on».
- **In-App Event «Reel 05 premiere»** (6847283196) är PUBLISHED: syns från 15 dec, pågår 22 dec 18:00 UTC–19 jan.
  Länken pekar fortfarande på webben (`https://8bitcat.github.io/saturn-incident/`).
- **Rullarnas datum** (`RULLE5` i `js/config.js`): rulle 5 öppnar 2026-12-22 18:00 UTC, sedan en i veckan till rulle
  8 den 2027-01-12. Rulle 9–12 finns bara som teasers i `COMING` i `js/story.js`.

## Väntar på
- **Apple:** inget. Allt inskickat är godkänt.
- **Byggkön och grafikkortet:** inga jobb från det här projektet. Inga bakgrundsskal eller vakter körs.

## Nästa steg (när du väcks)
1. **Eventets länk (rekommenderat: låt den vara till efter premiären).** Att byta till `saturnincident://reel/5`
   kan kräva en ny granskning av eventet, och då riskerar vi att det inte syns 22 dec. Webblänken fungerar.
   Vill Carl byta: ändra `lank` för `rulle5` i `app/tools/asc-event.mjs`, kör `node app/tools/asc-event.mjs skapa rulle5`
   och, om läget ändras, `skicka rulle5`. Nästa event (rulle 9 eller slutet) får djuplänken från början.
2. **Före 2027-01-12:** skriv rulle 9–12 och slutet (STORY.md) och släpp med OTA.
   - `tools/slapp.mjs` kör `git add -A` och `git push` som det aktiva gh-kontot. Gör stegen för hand som vid 1.0.1
     (se BESLUT.md 14 dec): pusha med 8bitcat-token och sätt `GH_TOKEN` för `app/paket.mjs`.
   - Spara 150 Game Center-poäng till rulle 9–12 (nya prestationer kräver inskick i App Store Connect).
3. **Filmen (om Carl vill):**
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
  `PORT=8951 node tools/play-test.mjs` (76/0).
- **Bygge hemma:** `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/saturn-incident/ios-linux/bygg.sh saturn <ver>`
  (via `_lock/BYGGKO.md`).
- **Lärdom för filmprompter** (Z-Image och LTX med cfg 1): skriv aldrig «no X», det lockar fram X. Se minnet
  `film-prompt-inga-nej`.
