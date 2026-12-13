#!/bin/bash
# Kör hela det realistiska filmprovet (tools/film/prov.mjs) när det är vår tur på grafikkortet:
#   1) väntar tills raden «iOS-appar och storyn» står först i D:\GamesProjects\_lock\KO.md och heavy.lock är ledigt
#   2) tar låset för hela jobbet (KO.md regel 2), startar minnesvakten
#   3) röster (Orpheus) → stillbilder (Z-Image, ComfyUI 8188) → 8188 stängs → video (LTX-2.5, ComfyUI 8189) → klipp
#   4) stänger ComfyUI, släpper låset och tar bort raden i KO.md
# Klara steg hoppas över, så skriptet kan köras om.   nohup bash tools/film/kor-prov.sh >> tools/out/prov/kor.log 2>&1 &
cd /d/GamesProjects/saturn-incident
LOCK=/d/GamesProjects/_lock/heavy.lock KO=/d/GamesProjects/_lock/KO.md RAD='iOS-appar och storyn'
M=C:/Users/palss/AppData/Local/Programs/ComfyUI/resources/ComfyUI
JOUT=D:/GamesProjects/jupiter-incident/tools/out OUT=D:/GamesProjects/saturn-incident/tools/out/prov
mkdir -p tools/out/prov
WINPID=$(cat /proc/$$/winpid)

forst() { awk -F'|' '/^\| *[0-9]+ *\|/ { gsub(/^ +| +$/, "", $3); print $3; exit }' "$KO"; }
lever() { tasklist //FI "PID eq $1" //NH 2>/dev/null | grep -q " $1 "; }
ledigt() {
  [ -f "$LOCK" ] || return 0
  p=$(sed -E 's/.*"pid": *([0-9]+).*/\1/' "$LOCK"); t=$(sed -E 's/.*"t": *([0-9.]+).*/\1/' "$LOCK" | cut -d. -f1)
  [ "$p" = "$WINPID" ] && return 0
  lever "$p" || return 0
  [ $(( $(date +%s) - ${t:-0} )) -gt 10800 ] && return 0
  return 1
}
echo "VÄNTAR PÅ TUR $(date '+%m-%d %H:%M')"
until [ "$(forst)" = "$RAD" ] && ledigt; do sleep 20; done
printf '{"pid": %s, "label": "saturn incident filmprov (Orpheus + Z-Image + LTX-2.5)", "t": %s}' "$WINPID" "$(date +%s)" > "$LOCK"
echo "LÅSET TAGET $(date '+%m-%d %H:%M')"
slapp() {
  grep -q "\"pid\": $WINPID" "$LOCK" 2>/dev/null && rm -f "$LOCK"
  sed -i "/| $RAD |/d" "$KO"
  echo "LÅSET SLÄPPT, raden borttagen ur KO.md $(date '+%m-%d %H:%M')"
}
trap slapp EXIT

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$JOUT/minnesvakt.ps1" >> tools/out/prov/minnesvakt.log 2>&1 &
stang() { powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ?{ \$_.CommandLine -match 'main\.py' -and \$_.CommandLine -match '--port $1' } | %{ Stop-Process -Id \$_.ProcessId -Force -ea 0 }"; sleep 5; }
uppe() { n=0; until curl -s -m 3 http://127.0.0.1:$1/system_stats > /dev/null; do sleep 3; n=$((n+1)); [ $n -gt 120 ] && { echo "COMFY $1 STARTADE INTE"; return 1; }; done; }
# -f: en ComfyUI som svarar 500 (CUDA-minnet slut, 13 dec) räknas som nere och startas om
comfy88() {
  curl -sf -m 3 http://127.0.0.1:8188/system_stats > /dev/null && return
  stang 8188
  (cd "D:/Egen AI/ComfyUi Resources" && PYTHONUTF8=1 .venv/Scripts/python.exe $M/main.py --disable-pinned-memory --cache-ram 16 --user-directory "D:/Egen AI/ComfyUi Resources/user" --input-directory "D:/Egen AI/ComfyUi Resources/input" --output-directory "D:/Egen AI/ComfyUi Resources/output" --front-end-root $M/web_custom_versions/desktop_app --base-directory "D:/Egen AI/ComfyUi Resources" --extra-model-paths-config $JOUT/comfy-paths.yaml --listen 127.0.0.1 --port 8188 > $OUT/comfy88.log 2>&1 &)
  uppe 8188
}
comfy89() {
  curl -sf -m 3 http://127.0.0.1:8189/system_stats > /dev/null && return
  stang 8189
  (cd C:/AI/ComfyUI-ltx25 && PYTHONUTF8=1 .venv/Scripts/python.exe main.py --port 8189 --disable-pinned-memory --cache-ram 16 --disable-auto-launch > $OUT/comfy89.log 2>&1 &)
  uppe 8189
}
kor() { c=$1; shift; for v in 1 2 3 4; do $c; node tools/film/prov.mjs "$@" && return 0; echo "STANNADE ($v) $(date +%H:%M): $*"; sleep 10; done; echo "GAV UPP: $*"; return 1; }

echo "== RÖSTER $(date +%H:%M)"
node tools/film/prov.mjs rost
echo "== STILLBILDER $(date +%H:%M)"
stang 8189
kor comfy88 bild
# Granskning av stillbilderna innan video (v3): Claude tittar, gör om dåliga med «prov.mjs bild <namn> --om --seed N»
# och skapar tools/out/prov/GODKANT. Högst 25 min, sedan går det vidare ändå.
echo "STILLBILDER KLARA, väntar på GODKANT $(date +%H:%M)"
n=0; until [ -f tools/out/prov/GODKANT ] || [ $n -ge 75 ]; do sleep 20; n=$((n+1)); done; rm -f tools/out/prov/GODKANT
echo "GODKÄNT $(date +%H:%M)"
stang 8188
echo "== VIDEO $(date +%H:%M)"
kor comfy89 video
stang 8189
powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | ?{ \$_.CommandLine -match 'minnesvakt' } | %{ Stop-Process -Id \$_.ProcessId -Force -ea 0 }"
echo "ALLT KLART $(date +%H:%M)"
