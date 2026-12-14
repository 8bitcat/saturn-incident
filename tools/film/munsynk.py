"""Mät läppsynk (Carl 14 dec: «rösten är off på hur munnen rör sig») direkt i bilden: munrörelse (bild till bild i munområdet) mot röstens energi.
python munsynk.py <tagning.mp4> [...]  → per tagning: bästa förskjutning (ms, + = rösten kommer EFTER munnen) och korrelation."""
import sys, subprocess, numpy as np, cv2

FPS = 24
casc = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')


def mun(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or FPS
    rut, prev, rorelse, morker = None, None, [], []
    while True:
        ok, f = cap.read()
        if not ok: break
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        ans = casc.detectMultiScale(g, 1.1, 5, minSize=(60, 60))
        if len(ans):
            x, y, w, h = max(ans, key=lambda a: a[2] * a[3])
            ny = (x + w * 0.25, y + h * 0.66, w * 0.5, h * 0.30)
            rut = ny if rut is None else tuple(0.7 * a + 0.3 * b for a, b in zip(rut, ny))
        if rut is None:
            rorelse.append(0); morker.append(0); continue
        x, y, w, h = (int(v) for v in rut)
        r = cv2.resize(g[y:y + h, x:x + w], (64, 32)).astype(np.float32)
        rorelse.append(0 if prev is None else float(np.mean(np.abs(r - prev))))
        morker.append(float(np.mean(r < np.percentile(r, 20) + 1)) if r.size else 0)
        prev = r
    return (np.array(morker) if '--oppen' in sys.argv else np.array(rorelse)), fps


def rost(path, fps, n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32)
    hop = int(16000 / fps)
    e = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) if (i + 1) * hop <= len(a) else 0 for i in range(n)])
    return e


def z(v):
    v = v - v.mean(); s = v.std()
    return v / s if s > 0 else v


UT = {}
for p in [a for a in sys.argv[1:] if a.endswith('.mp4')]:
    m, fps = mun(p)
    e = rost(p, fps, len(m))
    # rösten som «tal på/av» glättad, munrörelsen glättad
    k = np.ones(3) / 3
    mz, ez = z(np.convolve(m, k, 'same')), z(np.convolve(e, k, 'same'))
    best = (0, -9)
    for lag in range(-10, 11):   # ±10 bilder ≈ ±420 ms
        if lag >= 0: c = np.corrcoef(mz[:len(mz) - lag], ez[lag:])[0, 1]
        else: c = np.corrcoef(mz[-lag:], ez[:lag])[0, 1]
        if c > best[1]: best = (lag, c)
    c0 = np.corrcoef(mz, ez)[0, 1]
    namn = p.replace('\\', '/').split('/')[-1][:-4]
    ms = best[0] * 1000 / fps
    UT[namn] = {'ms': round(ms), 'korr': round(float(best[1]), 2)}
    print(f"{namn:22s} förskjutning {best[0] * 1000 / fps:+6.0f} ms  korr {best[1]:.2f} (vid 0: {c0:.2f})  bilder {len(m)}")

# --json <fil>: skriv rättningen som prov.mjs klipp läser (tools/out/prov/munsynk.json). Munnen öppnar sig naturligt ~40 ms
# före ljudet; rätta bara när avvikelsen från det är minst två bilder (80 ms) och korrelationen håller (≥ 0,35).
if '--json' in sys.argv:
    import json, os
    fil = sys.argv[sys.argv.index('--json') + 1]
    gammal = json.load(open(fil, encoding='utf-8')) if os.path.exists(fil) else {}
    for namn, m in UT.items():
        if m['korr'] >= 0.35 and abs(m['ms'] - 40) >= 80:
            gammal[namn] = gammal.get(namn, 0) - (m['ms'] - 40)
    json.dump(gammal, open(fil, 'w', encoding='utf-8'), indent=1)
    print('munsynk.json:', gammal)
