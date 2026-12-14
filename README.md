# 2011 SATURN INCIDENT

Found-footage horror game for iPhone and web – the sister game to
[2011 Jupiter Incident](https://github.com/8bitcat/jupiter-incident), built and shipped the same way.
A work of fiction. Right now this is the shell: start screen, version line and self-update.

Play: https://8bitcat.github.io/saturn-incident/

## Files
- `index.html`, `css/style.css` – the shell (portrait, mobile first)
- `js/main.js` – start screen and the version line `SYS GAME x · APP y · OTA z`
- `js/feed.js` – the low-res dithered "video" (Saturn with rings)
- `js/appuppdatering.js` – the iPhone app updates itself from GitHub releases (Capgo, manual mode)
- `app/` – Capacitor 8 iOS wrapper; `codemagic.yaml` builds it to TestFlight

## Test
```
node tools/serve.mjs 8942       # http://localhost:8942
node tools/ikon.mjs             # app icon + splash (server must be running)
node tools/play-test.mjs        # playtest reels 1–8 in Chromium (PORT=8951 for another port)
```
Reels 5–8 ship in the app already and open by date (`RULLE5` in `js/config.js`, one a week).
On a local server only: `?alla=1` opens every written reel before its date, `?nu=2026-12-22T19:00:00Z`
fakes the clock, `?paid=1` skips the season pass, `?pz=7` / `?reel=7` open a puzzle / reel.

## Release (web + app, no new App Store build)
```
node tools/slapp.mjs 0.0.2 "What's new"
```
Bumps `js/config.js` + `version.json`, commits, tags, pushes (GitHub Pages = the web) and uploads
`saturn-incident-<v>.zip` to the GitHub release. The app picks it up on next start and switches the start after.

## New App Store build
`node D:/GamesProjects/snabbfilen/app/tools/codemagic.mjs start 6b19d43bd374fe746096e92c ios-testflight main`
