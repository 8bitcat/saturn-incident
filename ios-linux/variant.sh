# Appvärdena för bygget i WSL (kopierat från mobilfabriken/ios-linux 2026-12-13). Saturn har bara en variant.
#   . ios-linux/variant.sh [saturn]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
VARIANT=${1:-saturn}
case "$VARIANT" in
  saturn) APPNAMN=SaturnIncident; BUNDLE=io.eightbitcat.saturnincident; APPID=6845260554; NAMN="2011 Saturn Incident"; SCHEMA=saturnincident ;;
  *) echo "okänd variant «$VARIANT» (bara saturn)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
