// Papa-Fotos: werden nur auf dem Tablet gespeichert (IndexedDB), nicht im
// öffentlichen Repository. Einstellen über index.html?fotos

import { papaGesicht } from './icons.js';

export const STIMMUNGEN = [
  ['strahlend', 'Strahlend', 'Sonne'],
  ['heiter', 'Heiter', 'trocken, bewölkt, abends'],
  ['grummelig', 'Grummelig', 'Regen'],
  ['frierend', 'Frierend', 'Frost, Schnee'],
  ['erschrocken', 'Erschrocken', 'Sturm, Hochwasser'],
];

function db() {
  return new Promise((ok, fehler) => {
    const r = indexedDB.open('wetterdisplay', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fehler(r.error);
  });
}

async function speicher(modus, fn) {
  const d = await db();
  return new Promise((ok, fehler) => {
    const tx = d.transaction('fotos', modus);
    const ergebnis = fn(tx.objectStore('fotos'));
    tx.oncomplete = () => ok(ergebnis.result);
    tx.onerror = () => fehler(tx.error);
  });
}

// { stimmung: objectURL }
export async function ladeFotos() {
  try {
    const urls = {};
    for (const [s] of STIMMUNGEN) {
      const blob = await speicher('readonly', (st) => st.get(s));
      if (blob) urls[s] = URL.createObjectURL(blob);
    }
    return urls;
  } catch (err) {
    console.warn('Fotos nicht ladbar', err);
    return {};
  }
}

// Quadratisch zuschneiden (Mitte) und auf 300 × 300 verkleinern
async function verkleinern(datei) {
  const bild = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  const seite = Math.min(bild.width, bild.height);
  const c = document.createElement('canvas');
  c.width = c.height = 300;
  c.getContext('2d').drawImage(bild, (bild.width - seite) / 2, (bild.height - seite) / 2, seite, seite, 0, 0, 300, 300);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
}

export function zeigeFotoEinstellungen(buehne) {
  const zeichne = async () => {
    const urls = await ladeFotos();
    buehne.innerHTML = `<div class="screen thema-nacht fotos-seite">
<div class="kopf"><div><h1>Papa-Fotos</h1><div class="datum">Je Stimmung ein Foto vom Gesicht. Die Fotos bleiben nur auf diesem Gerät.</div></div>
<a class="pille" href="./">Fertig</a></div>
<div class="fotos-raster">${STIMMUNGEN.map(([s, name, wann]) => `<div class="karte foto-karte">
<div class="foto-gross">${urls[s] ? `<img src="${urls[s]}" alt="">` : papaGesicht(s)}</div>
<div class="k-titel">${name}</div><div class="k-unter">${wann}</div>
<label class="knopf">Foto wählen<input type="file" accept="image/*" data-stimmung="${s}" hidden></label>
${urls[s] ? `<button class="knopf knopf-leise" data-weg="${s}">Entfernen</button>` : ''}
</div>`).join('')}</div>
</div>`;
  };
  buehne.addEventListener('change', async (e) => {
    const s = e.target.dataset?.stimmung;
    if (!s || !e.target.files?.[0]) return;
    const blob = await verkleinern(e.target.files[0]);
    await speicher('readwrite', (st) => st.put(blob, s));
    zeichne();
  });
  buehne.addEventListener('click', async (e) => {
    const s = e.target.dataset?.weg;
    if (!s) return;
    await speicher('readwrite', (st) => st.delete(s));
    zeichne();
  });
  document.body.style.cursor = 'auto';
  zeichne();
}
