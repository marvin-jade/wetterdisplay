// Fotos aus Ordnern auf dem Tablet. Funktioniert nur in Fully Kiosk mit
// PLUS-Lizenz und den Einstellungen „Enable JavaScript Interface“ und
// „Localhost File Access“. Die Fotos bleiben auf dem Tablet; die Seite zeigt
// sie über https://localhost/… an, nichts davon landet im Repository.
//
//   <basis>/Opa/        Fotos für Papas Gesicht oben. Dateiname beginnt mit
//                       der Stimmung: strahlend, heiter, grummelig, frierend,
//                       erschrocken (z. B. strahlend.jpg, strahlend-2.jpg).
//   <basis>/Nachmittag/ Fotos, die nachmittags statt der 5-Tage-Kurve laufen.
//
// Anderer Basisordner: Start-URL mit ?ordner=/pfad/zum/ordner

import { FOTO_ORDNER } from './config.js';

const BILD = /\.(jpe?g|png|webp)$/i;

// fully.getFileList liefert laut Doku ein JSON-Array; ob Einträge Namen oder
// Objekte sind, ist dort nicht beschrieben – wir nehmen beides.
function liste(pfad) {
  try {
    const roh = window.fully?.getFileList?.(pfad);
    if (!roh) return [];
    const arr = JSON.parse(roh);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((e) => (typeof e === 'string' ? e : e?.name ?? e?.filename ?? e?.file ?? e?.path ?? ''))
      .map((n) => String(n).split('/').pop())
      .filter((n) => BILD.test(n) && !n.startsWith('.'))
      .sort((a, b) => a.localeCompare(b, 'de'));
  } catch (err) {
    console.warn('Fotoordner nicht lesbar:', pfad, err);
    return [];
  }
}

const url = (pfad, name) => 'https://localhost' + encodeURI(`${pfad}/${name}`);

export const fullyDa = () => typeof window.fully?.getFileList === 'function';

// { gesicht: { strahlend: [url, …], … }, nachmittag: [url, …] }
export function ladeOrdnerFotos(basis = FOTO_ORDNER.basis) {
  const leer = { gesicht: {}, nachmittag: [] };
  if (!fullyDa()) return leer;
  const g = `${basis}/${FOTO_ORDNER.opa}`, n = `${basis}/${FOTO_ORDNER.nachmittag}`;
  for (const name of liste(g)) {
    const s = name.toLowerCase().match(/^[a-zäöü]+/)?.[0];
    if (s) (leer.gesicht[s] ||= []).push(url(g, name));
  }
  leer.nachmittag = liste(n).map((name) => url(n, name));
  return leer;
}
