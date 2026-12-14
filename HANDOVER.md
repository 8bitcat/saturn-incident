# Överlämning – 2011 Saturn Incident (2026-12-14 23:30)

## Läget nu
- **1.0 är ute** sedan 2026-12-13 (bygge 2, READY_FOR_SALE, 174 länder, Kina av). Säsongsköpet
  `io.eightbitcat.saturnincident.season` ($2.99) är APPROVED. Rulle 1–3 gratis, köpet låser upp rulle 4 och framåt.
- **1.0.1 är ute som självuppdatering** (OTA, tagg v1.0.1, paket på GitHub-releasen, webben visar 1.0.1):
  - rulle 5–8 fullt skrivna, med fyra nya pussel (HEADCOUNT, SPLICE, DRIFT, TUNE) och 7 nya dokument
  - 3 nya frivilliga i tråden och Tally-kortet «FILE 7 OF 6»
  - 8 bandetiketter, med VHS-utseendet som belöning
  - 12 prestationer i `js/samling.js`, NEW-märke och «Previously on»-notisen
- **Rullarnas datum** (`RULLE5` i `js/config.js`): rulle 5 öppnar 2026-12-22 18:00 UTC, sedan en i veckan till rulle
  8 den 2027-01-12. Rulle 9–12 finns bara som teasers i `COMING` i `js/story.js`.

## Väntar på Apple
- **1.1** (reviewSubmission **66897314**, WAITING_FOR_REVIEW, AFTER_APPROVAL):
  - bygge 3 (VALID) och 12 Game Center-prestationer (850 p)
  - URL-schemat `saturnincident://` (`js/lankar.js`)
- **In-App Event «Reel 05 premiere»** (6847283196, reviewSubmission **ba4a48b5**, WAITING_FOR_REVIEW):
  - PREMIERE, 22 dec–19 jan
  - länken pekar nu på webben, eftersom 1.0 saknar URL-schema

## Nästa steg
1. **När 1.1 är godkänd:**
   - byt `lank` för `rulle5` i `app/tools/asc-event.mjs` till `saturnincident://reel/5`
   - kör `node app/tools/asc-event.mjs skapa rulle5`
   - ändras eventets läge, skicka det igen med `skicka rulle5`
2. **Före 2027-01-12:** skriv rulle 9–12 och slutet (STORY.md) och släpp med OTA (`tools/slapp.mjs`).
   - Varning: slapp.mjs kör `git add -A` och `git push` som det aktiva gh-kontot.
   - Gör stegen för hand som vid 1.0.1 (se BESLUT.md 14 dec): pusha med 8bitcat-token, sätt `GH_TOKEN` för
     `app/paket.mjs`.
   - Spara 150 Game Center-poäng till rulle 9–12.
3. **Filmen (om Carl vill):**
   - Byt rymdbilderna 01, 04, 05 och 16 mot riktiga Cassini-foton (fria, källa NASA/JPL-Caltech/Space Science
     Institute), och Saturnus i fönstren mot ett riktigt foto.
   - Sedan läggs filmerna in i rulle 1–4 via OTA.

## Öppna frågor till Carl
- Hör han fortfarande att munnen är off i någon tagning?
  - Läppsynken är nu uppmätt på munnen: 0–80 ms i alla tagningar.
  - Lenas långa replik (14) har svag korrelation mellan mun och ord och kräver i så fall en ny rendering.
- Ska rymdbilderna bytas mot Cassini-foton (rekommenderat)?

## Var bevisen finns
- **Beslut och val:** `BESLUT.md`. **Projektminne:** `project_saturn-incident.md` i Claudes minne.
- **Filmprovet:**
  - `tools/film/prov.mjs`, `tools/film/kor-prov.sh` (vakt var 5:e min, granskningspaus för stillbilder) och
    `tools/film/munsynk.py`
  - resultat i `tools/out/prov/`: v1 och v2 arkiverade, `prov.mp4` är v3.1
  - sidan https://claude.ai/artifact/PQqSALFPpjUi49jQ5zWPMY (den gamla J6XX…-länken finns inte längre)
- **Utbyggnaden:**
  - skärmbilder i `shots/utbyggnad/`
  - playtest: `node tools/serve.mjs 8951` och sedan `PORT=8951 node tools/play-test.mjs` (76/0)
- **App Store:**
  - `node app/tools/asc-app.mjs koll`
  - `node app/tools/asc-gc.mjs lista`
  - `node app/tools/asc-event.mjs lage`
- **Bygge hemma:** `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/saturn-incident/ios-linux/bygg.sh saturn <ver>`
  (via `_lock/BYGGKO.md`).
- **Lärdom för filmprompter** (Z-Image och LTX med cfg 1): skriv aldrig «no X», det lockar fram X. Se minnet
  `film-prompt-inga-nej`.
