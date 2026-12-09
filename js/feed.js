// Den grova, ditherade "videobilden" – samma stil som 2011 Jupiter Incident. Saturnus med ringar ritas här så att
// både startskärmen och tools/ikon.mjs (appikonen) använder samma ritning.
export function saturnDisc(g, cx, cy, r, tilt = 0.32, ljus = 1) {
  const ring = (fram) => {
    // ringarna: tre band, bakre halvan före klotet och främre halvan efter
    for (const [rr, f, a] of [[2.25, '#8a7a5c', 0.55], [1.95, '#d9c79a', 0.9], [1.6, '#b9a06e', 0.75]]) {
      g.save(); g.translate(cx, cy); g.rotate(-0.38); g.scale(1, tilt);
      g.beginPath(); g.arc(0, 0, r * rr, fram ? 0 : Math.PI, fram ? Math.PI : Math.PI * 2);
      g.strokeStyle = f; g.globalAlpha = a * ljus; g.lineWidth = r * 0.22; g.stroke(); g.restore();
    }
  };
  ring(false);
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  const band = ['#e8d6a6', '#cdb27a', '#e2cc96', '#b8955e', '#d8c08a', '#a8854f', '#e6d4a2'];
  for (let i = 0; i < band.length; i++) { g.fillStyle = band[i]; g.globalAlpha = ljus; g.fillRect(cx - r, cy - r + (i * 2 * r) / band.length, 2 * r, (2 * r) / band.length + 1); }
  // skugga på nattsidan
  const s = g.createRadialGradient(cx - r * 0.45, cy - r * 0.4, r * 0.2, cx, cy, r * 1.15);
  s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.85)');
  g.globalAlpha = 1; g.fillStyle = s; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.restore();
  ring(true);
  g.globalAlpha = 1;
}

// Bayer-dither + få nivåer, som spelets kamerabild
export function dither(g, N, M = N) {
  const img = g.getImageData(0, 0, N, M), d = img.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, t = ((B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) / 5;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(Math.min(1, Math.max(0, d[i + c] / 255 + t)) * 4) / 4 * 255;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

export function stjarnor(g, N, M = N, n = 60, frö = 7) {
  let s = frö; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(Math.floor(r() * N), Math.floor(r() * M), 1, 1); }
}
