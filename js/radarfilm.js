// Regenradar als Film: malt die Radarbilder (81 × 81 km, 1 Feld = 1 km) nacheinander in eine Leinwand.

import { ORTE } from './config.js';
import { fmtUhr } from './model.js';

// Orte zur Orientierung (Breite, Länge)
const ORIENTIERUNG = [
  ['Neuss', 51.1981, 6.6917, 'unten'],
  ['Düsseldorf', 51.2277, 6.7735],
  ['Mönchengladbach', 51.1805, 6.4428],
  ['Köln', 50.9375, 6.9603],
  ['Bergheim', 50.9553, 6.6414],
];

// Umrechnung Breite/Länge → Rasterfelder relativ zum Abfrageort (im Browser aus den Bright-Sky-Daten bestimmt, Raster leicht gedreht)
function rasterVersatz(lat, lon) {
  const dLat = lat - ORTE.kapellen.lat, dLon = lon - ORTE.kapellen.lon;
  return [6.94 * dLat + 73.36 * dLon, -116.48 * dLat + 4.27 * dLon];
}

const RGB = [null, [156, 200, 242], [74, 144, 217], [36, 87, 166], [123, 63, 184]];
const stufe = (v) => (v >= 40 ? 4 : v >= 15 ? 3 : v >= 6 ? 2 : v >= 2 ? 1 : 0);

let lauf = null;

export function radarFilmStoppen() {
  if (lauf) clearTimeout(lauf.timer);
  lauf = null;
}

// film: { pos: {x, y}, bilder: [{ t, g }] }, jetzt: Date
export function radarFilmStarten(canvas, film, jetzt) {
  if (lauf?.canvas === canvas && lauf.film === film) return;
  radarFilmStoppen();
  if (!canvas || !film?.bilder?.length) return;
  const bilder = film.bilder.map((b) => ({ ...b, ms: new Date(b.t).getTime() }));
  const t0 = jetzt().getTime();
  let jetztNr = 0;
  bilder.forEach((b, i) => { if (b.ms <= t0) jetztNr = i; });
  lauf = { canvas, film, nr: 0, timer: null };

  const ctx = canvas.getContext('2d');
  const W = canvas.width, n = bilder[0].g.length, zelle = W / n;
  const kleinCanvas = document.createElement('canvas');
  kleinCanvas.width = n; kleinCanvas.height = n;
  const klein = kleinCanvas.getContext('2d');
  const { x: px, y: py } = film.pos;
  const stil = getComputedStyle(canvas);
  const farbe = (name, ersatz) => stil.getPropertyValue(name).trim() || ersatz;
  const orte = ORIENTIERUNG.map(([name, lat, lon, lage]) => {
    const [dx, dy] = rasterVersatz(lat, lon);
    return { name, lage, x: (px + dx + 0.5) * zelle, y: (py + dy + 0.5) * zelle };
  }).filter((o) => Math.hypot(o.x - W / 2, o.y - W / 2) < W / 2 - 30);

  const zeitEl = document.getElementById('radar-zeit');
  const fortschritt = document.getElementById('radar-fortschritt');
  const jetztMarke = document.getElementById('radar-jetzt');
  if (jetztMarke) jetztMarke.style.left = `${(jetztNr / Math.max(1, bilder.length - 1)) * 100}%`;

  const malen = (b) => {
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, W / 2, W / 2 - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = farbe('--roehre', 'rgba(255,255,255,0.12)');
    ctx.fillRect(0, 0, W, W);
    // Raster erst klein malen, dann weich vergrößern
    const bild = klein.createImageData(n, n);
    for (let y = 0; y < n; y++) {
      const zeile = b.g[y];
      for (let x = 0; x < n; x++) {
        const s = stufe(zeile[x]);
        if (!s) continue;
        const i = (y * n + x) * 4, f = RGB[s];
        bild.data[i] = f[0]; bild.data[i + 1] = f[1]; bild.data[i + 2] = f[2]; bild.data[i + 3] = 225;
      }
    }
    klein.putImageData(bild, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = `blur(${Math.round(zelle * 0.6)}px)`;
    ctx.drawImage(kleinCanvas, 0, 0, W, W);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    ctx.restore();
    // Kreise 10, 20, 30 km
    ctx.strokeStyle = farbe('--linie2', 'rgba(255,255,255,0.35)');
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    for (const km of [10, 20, 30]) {
      ctx.beginPath();
      ctx.arc((px + 0.5) * zelle, (py + 0.5) * zelle, km * zelle, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Orte
    ctx.font = '700 38px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const o of orte) {
      ctx.fillStyle = farbe('--text', '#fff');
      ctx.beginPath(); ctx.arc(o.x, o.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      const ty = o.lage === 'unten' ? o.y + 46 : o.y - 20;
      ctx.strokeText(o.name, o.x, ty);
      ctx.fillText(o.name, o.x, ty);
    }
    // Kapellen
    ctx.fillStyle = '#e2574c'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc((px + 0.5) * zelle, (py + 0.5) * zelle, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = farbe('--text', '#fff'); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.strokeText('Kapellen', (px + 0.5) * zelle + 28, (py + 0.5) * zelle + 13);
    ctx.fillText('Kapellen', (px + 0.5) * zelle + 28, (py + 0.5) * zelle + 13);
  };

  const schritt = () => {
    if (!lauf || !canvas.isConnected) { radarFilmStoppen(); return; }
    const nr = lauf.nr;
    const b = bilder[nr];
    malen(b);
    const diff = Math.round((b.ms - t0) / 60e3);
    if (zeitEl) {
      zeitEl.textContent = `${fmtUhr(new Date(b.ms))} Uhr · ${Math.abs(diff) < 3 ? 'jetzt' : diff < 0 ? `vor ${-diff} Min.` : `Vorhersage +${diff} Min.`}`;
      zeitEl.classList.toggle('vorhersage', diff >= 3);
    }
    if (fortschritt) fortschritt.style.width = `${(nr / Math.max(1, bilder.length - 1)) * 100}%`;
    lauf.nr = (nr + 1) % bilder.length;
    // am Ende kurz stehen bleiben
    lauf.timer = setTimeout(schritt, nr === bilder.length - 1 ? 2000 : nr === jetztNr ? 1200 : 450);
  };
  schritt();
}
