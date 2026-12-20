// SVG-Symbole nach den Entwürfen. Farben kommen über CSS-Klassen aus dem
// jeweiligen Design (hell, Regen, Nacht, Sturm, Idar).

const SONNEN_STRAHLEN = [
  [32, 6, 32, 12], [32, 52, 32, 58], [6, 32, 12, 32], [52, 32, 58, 32],
  [13.6, 13.6, 17.8, 17.8], [46.2, 46.2, 50.4, 50.4], [13.6, 50.4, 17.8, 46.2], [46.2, 17.8, 50.4, 13.6],
];

const WOLKE = 'M18 40h30a10 10 0 0 0 1-19.9A14 14 0 0 0 22 16a12 12 0 0 0-4 24z';
const WOLKE_TIEF = 'M16 46h32a10 10 0 0 0 1-19.9A14 14 0 0 0 22 22a12 12 0 0 0-6 24z';
const WOLKE_KLEIN = 'M22 50h26a9 9 0 0 0 1-17.9A12 12 0 0 0 26 30a10 10 0 0 0-4 20z';

function sonne(anim, gross) {
  const strahlen = SONNEN_STRAHLEN.map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`).join('');
  const glow = gross && anim ? '<circle class="dc-glow c-sun" cx="32" cy="32" r="18" opacity="0.45"/>' : '';
  return `${glow}<g class="${anim ? 'dc-spin ' : ''}s-sun" stroke-width="4" stroke-linecap="round">${strahlen}</g><circle class="c-sun" cx="32" cy="32" r="13"/>`;
}

function mond() {
  return '<path class="c-moon" d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z"/>';
}

function tropfen(anim, n = 3) {
  const xs = n === 2 ? [26, 36] : [24, 33, 42];
  return xs.map((x, i) =>
    `<line class="${anim ? 'dc-drop ' : ''}s-rain" ${anim ? `style="animation-delay:${(i * 0.45).toFixed(2)}s"` : ''} x1="${x}" y1="46" x2="${x - 2}" y2="${anim ? 52 : 53}" stroke-width="${anim ? 3 : 3.5}" stroke-linecap="round"/>`).join('');
}

function flocken(anim, xs = [24, 34, 44]) {
  return xs.map((x, i) =>
    `<circle class="${anim ? 'dc-snow ' : ''}c-snow" ${anim ? `style="animation-delay:${(i * 0.8).toFixed(1)}s"` : ''} cx="${x}" cy="${i % 2 ? 54 : 50}" r="3"/>`).join('');
}

function wind(anim, cls = 's-wind') {
  const a = anim ? 'dc-wind ' : 'dc-wind ';
  return `<g fill="none" class="${cls}" stroke-width="4" stroke-linecap="round">
<path class="${a}" d="M8 24h32a7 7 0 1 0-7-7"/>
<path class="${a}" style="animation-delay:.5s" d="M8 34h42a7 7 0 1 1-7 7"/>
<path class="${a}" style="animation-delay:1s" d="M8 44h22"/></g>`;
}

// art: sonne | mond | heiter | heiterNacht | wolke | regen | schnee | schneeregen | gewitter | nebel | wind | sturmregen
export function wetterSymbol(art, size, { anim = false } = {}) {
  const gross = size > 80;
  let inhalt = '';
  switch (art) {
    case 'sonne': inhalt = sonne(anim || !gross ? anim : anim, gross); break;
    case 'mond': inhalt = mond(); break;
    case 'heiter':
      inhalt = `<circle class="c-sun" cx="24" cy="22" r="11"/><path class="c-cloud" d="${WOLKE_KLEIN}"/>`; break;
    case 'heiterNacht':
      inhalt = `<path class="c-moon" d="M28 8a14 14 0 1 0 9 22A11 11 0 0 1 28 8z"/><path class="c-cloud" d="${WOLKE_KLEIN}"/>`; break;
    case 'wolke':
      inhalt = `<path class="c-cloud2${anim ? ' dc-drift' : ''}" d="${WOLKE_TIEF}"/>`; break;
    case 'regen':
      inhalt = `<path class="c-cloud${anim ? ' dc-drift' : ''}" d="${WOLKE}"/>${tropfen(anim, gross ? 3 : 2)}`; break;
    case 'schnee':
      inhalt = `<path class="c-cloud${anim ? ' dc-drift' : ''}" d="${WOLKE}"/>${flocken(anim)}`; break;
    case 'schneeregen':
      inhalt = `<path class="c-cloud${anim ? ' dc-drift' : ''}" d="${WOLKE}"/>`
        + `<circle class="${anim ? 'dc-snow ' : ''}c-snow" cx="24" cy="50" r="3"/>`
        + `<line class="${anim ? 'dc-drop ' : ''}s-rain" style="animation-delay:.4s" x1="35" y1="46" x2="33" y2="53" stroke-width="3.5" stroke-linecap="round"/>`
        + `<circle class="${anim ? 'dc-snow ' : ''}c-snow" style="animation-delay:1.2s" cx="44" cy="50" r="3"/>`;
      break;
    case 'gewitter':
      inhalt = `<path class="c-cloud2" d="M16 40h32a10 10 0 0 0 1-19.9A14 14 0 0 0 22 16a12 12 0 0 0-6 24z"/><path class="dc-flash c-flash" d="M34 38l-7 11h6l-3 10 10-13h-6l3-8z"/>`; break;
    case 'nebel':
      inhalt = `<path class="c-cloud2" d="M16 34h32a10 10 0 0 0 1-19.9A14 14 0 0 0 22 10a12 12 0 0 0-6 24z"/>
<g class="s-cloud" stroke-width="4" stroke-linecap="round"><line x1="10" y1="44" x2="54" y2="44"/><line x1="16" y1="52" x2="48" y2="52"/></g>`; break;
    case 'wind': inhalt = wind(anim); break;
    case 'sturmregen':
      inhalt = `<path class="c-cloud2${anim ? ' dc-shake' : ''}" d="M18 36h30a10 10 0 0 0 1-19.9A14 14 0 0 0 22 12a12 12 0 0 0-4 24z"/>`
        + [26, 35, 44].map((x, i) => `<line class="${anim ? 'dc-rain ' : ''}s-rain" style="animation-delay:${i * 0.25}s" x1="${x}" y1="42" x2="${x - 4}" y2="50" stroke-width="3" stroke-linecap="round"/>`).join('')
        + `<path class="dc-wind s-white" d="M1 22h14" fill="none" stroke-width="3" stroke-linecap="round"/><path class="dc-wind s-white" style="animation-delay:.4s" d="M3 29h12" fill="none" stroke-width="3" stroke-linecap="round"/>`;
      break;
    default: inhalt = `<path class="c-cloud2" d="${WOLKE_TIEF}"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${inhalt}</svg>`;
}

// Papa-Gesichter aus den Entwürfen.
// stimmung: strahlend | heiter | grummelig | frierend | erschrocken
export function papaGesicht(stimmung, foto) {
  const kopf = (cy = 37, r = 22) => `<circle cx="34" cy="${cy}" r="${r}" fill="#F1C7A1"/>`;
  const haare = (y = 38) => `<path d="M12.5 ${y}c0-9 3-15 7-18-1 6-1 12 0 18z" fill="#D5DAE1"/><path d="M55.5 ${y}c0-9-3-15-7-18 1 6 1 12 0 18z" fill="#D5DAE1"/>`;
  const brille = (y = 36) => `<g fill="none" stroke="#2B3A4C" stroke-width="2"><circle cx="27" cy="${y}" r="5.5"/><circle cx="41" cy="${y}" r="5.5"/><path d="M32.5 ${y}h3"/></g>`;
  let bg, cls, label, inner;
  switch (stimmung) {
    case 'strahlend':
      bg = '#FFC94D'; cls = 'dc-bob'; label = 'Papa strahlt mit Sonnenbrille';
      inner = kopf() + haare()
        + '<rect x="20" y="31" width="13" height="9" rx="3.5" fill="#1E2A38"/><rect x="35" y="31" width="13" height="9" rx="3.5" fill="#1E2A38"/>'
        + '<path d="M33 34h2" stroke="#1E2A38" stroke-width="2"/><path d="M23 33.5l4-1.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>'
        + '<path d="M25 45q9 11 18 0z" fill="#8A3B2E"/><path d="M27 45.5h14" stroke="#FFFFFF" stroke-width="2"/>';
      break;
    case 'heiter':
      bg = '#B9DBFF'; cls = 'dc-bob'; label = 'Papa lächelt';
      inner = kopf() + haare() + brille()
        + '<circle cx="27" cy="36.5" r="1.8" fill="#2B3A4C"/><circle cx="41" cy="36.5" r="1.8" fill="#2B3A4C"/>'
        + '<path d="M26 46q8 7 16 0" fill="none" stroke="#8A3B2E" stroke-width="2.8" stroke-linecap="round"/>';
      break;
    case 'frierend':
      bg = '#A8E1FF'; cls = 'dc-tremble'; label = 'Papa friert mit Schal';
      inner = kopf(36, 21)
        + '<path d="M13.5 37c0-9 3-15 7-18-1 6-1 12 0 18z" fill="#D5DAE1"/><path d="M54.5 37c0-9-3-15-7-18 1 6 1 12 0 18z" fill="#D5DAE1"/>'
        + brille(34)
        + '<path d="M25 34.5h4M39 34.5h4" stroke="#2B3A4C" stroke-width="2" stroke-linecap="round"/>'
        + '<path d="M26 46l2.7-2 2.7 2 2.6-2 2.7 2 2.7-2 2.6 2" fill="none" stroke="#8A3B2E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<path d="M14 53q20 9 40 0v7q-20 8-40 0z" fill="#E05252"/><path d="M44 57v9" stroke="#E05252" stroke-width="6" stroke-linecap="round"/>';
      break;
    case 'erschrocken':
      bg = '#FF6B6B'; cls = 'dc-tremble'; label = 'Papa guckt erschrocken';
      inner = kopf() + haare() + brille()
        + '<circle cx="27" cy="36" r="2.6" fill="#2B3A4C"/><circle cx="41" cy="36" r="2.6" fill="#2B3A4C"/>'
        + '<path d="M21 26q4-4 9-2M47 26q-4-4-9-2" fill="none" stroke="#6B7480" stroke-width="2.6" stroke-linecap="round"/>'
        + '<ellipse cx="34" cy="49" rx="4.5" ry="5.5" fill="#8A3B2E"/>';
      break;
    default: // grummelig
      bg = '#8EC5FF'; cls = 'dc-bob'; label = 'Papa guckt grummelig';
      inner = kopf() + haare() + brille()
        + '<circle cx="27" cy="36.5" r="1.8" fill="#2B3A4C"/><circle cx="41" cy="36.5" r="1.8" fill="#2B3A4C"/>'
        + '<path d="M21 27l8 2.5M47 27l-8 2.5" stroke="#6B7480" stroke-width="2.6" stroke-linecap="round"/>'
        + '<path d="M27 50q7-5 14 0" fill="none" stroke="#8A3B2E" stroke-width="2.8" stroke-linecap="round"/>'
        + '<path class="dc-drop" d="M48 14s4 4.5 4 7a4 4 0 0 1-8 0c0-2.5 4-7 4-7z" fill="#3E8EF0"/>';
  }
  if (foto) return `<div class="papa-foto ${cls}" style="background:${bg}"><img src="${foto}" alt="${label}"></div>`;
  return `<svg class="${cls}" width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="${label}"><circle cx="34" cy="34" r="33" fill="${bg}"/>${inner}</svg>`;
}

// Kleine Symbole für Kopfzeilen der Kacheln und Hinweise
export const MINI = {
  tonne: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linejoin="round" aria-hidden="true" class="s-lo"><path d="M4 7h16M9 7V4h6v3M6 7l1.2 13h9.6L18 7"/></svg>',
  radar: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="s-lo"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6-6"/></svg>',
  mond: '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path class="c-sun" d="M15 3a9 9 0 1 0 6 15.5A8 8 0 0 1 15 3z"/></svg>',
  blatt: '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path class="c-green" d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path class="s-bg" d="M5 19l7-7" stroke-width="1.6" stroke-linecap="round"/></svg>',
  wellen: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" class="s-lo"><path d="M2 9c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/></svg>',
  wind: '<svg width="34" height="34" viewBox="0 0 64 64" fill="none" stroke-width="5" stroke-linecap="round" aria-hidden="true" class="s-text"><path class="dc-wind" d="M6 24h32a7 7 0 1 0-7-7"/><path class="dc-wind" style="animation-delay:.6s" d="M6 36h42a7 7 0 1 1-7 7"/></svg>',
  solar: '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><rect class="c-lo" x="3" y="9" width="18" height="10" rx="1.5"/><path d="M9 9v10M15 9v10M3 14h18" stroke="#FFFFFF" stroke-width="1.2"/><circle class="c-sun" cx="18" cy="4.5" r="3"/></svg>',
  strasse: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="s-hi"><path d="M8 3L4 21"/><path d="M16 3l4 18"/><path d="M12 5v2M12 11v2M12 17v2"/></svg>',
  warn: (cls = 's-warn', size = 30) => `<svg class="dc-pulse ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><path d="M12 17.5v.01"/></svg>`,
  tropfen: '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path class="c-rain" d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
  pfeilHoch: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
  pfeilRunter: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></svg>',
  uv: '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle class="c-sun" cx="12" cy="12" r="5"/><g class="s-sun" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5"/><path d="M12 19.5V22"/><path d="M2 12h2.5"/><path d="M19.5 12H22"/></g></svg>',
  pollen: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" class="s-green"><path d="M12 22V9"/><path class="c-green" d="M12 9c0-3 2-5 5-6 0 3-2 5-5 6z"/><path class="c-green" d="M12 14c0-3-2-5-5-6 0 3 2 5 5 6z"/></svg>',
  haken: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',
  sonneKlein: '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle class="c-sun" cx="12" cy="12" r="5"/><g class="s-sun" stroke-width="2" stroke-linecap="round"><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/></g></svg>',
  schneeflocke: (size = 58) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" class="s-frost"><g class="dc-spin"><path d="M12 2v20"/><path d="M3.3 7l17.4 10"/><path d="M3.3 17L20.7 7"/><path d="M9.5 3.5L12 6l2.5-2.5"/><path d="M9.5 20.5L12 18l2.5 2.5"/></g></svg>`,
  thermo: (size = 58) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" class="s-text"><path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7" stroke-width="2.6"/></svg>`,
  giessTropfen: '<svg width="52" height="58" viewBox="0 0 24 28" aria-hidden="true"><path class="dc-drop c-lo" d="M12 2s7 7.5 7 12.5a7 7 0 0 1-14 0C5 9.5 12 2 12 2z"/></svg>',
  spross: '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path class="s-green" d="M12 21v-9" stroke-width="2.2" stroke-linecap="round" fill="none"/><path class="c-green" d="M12 12c0-4 2.5-7 7-7 0 4-2.5 7-7 7z"/><path class="c-green" d="M12 14c0-3.5-2.2-6-6-6 0 3.5 2.2 6 6 6z"/><path class="s-muted" d="M6 21h12" stroke-width="2" stroke-linecap="round"/></svg>',
  haus: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="s-text"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  chevron: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="s-muted"><path d="M9 6l6 6-6 6"/></svg>',
};

// Mülltonne in der Farbe der Abfallart
const TONNE_FARBE = { rest: '#7d848c', bio: '#8b5a3c', papier: '#2f6fb8', gelb: '#f2c200' };
export function tonne(art, size = 52) {
  if (art === 'baum') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l9 12h-5l7 10h-6l6 8H9l6-8H9l7-10h-5z" fill="#3f9e4d"/><rect x="18" y="33" width="4" height="5" fill="#8b5a3c"/></svg>`;
  }
  if (art === 'schadstoff') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="6" fill="#e2574c"/><path d="M20 10l9 17H11z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 16v5M20 24v.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }
  const f = TONNE_FARBE[art] || '#888';
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="7" width="26" height="5" rx="2" fill="${f}"/><path d="M9 13h22l-2 22H11z" fill="${f}"/><path d="M15 17v14M20 17v14M25 17v14" stroke="rgba(0,0,0,0.2)" stroke-width="1.6"/><circle cx="13" cy="36" r="2.4" fill="#333"/><circle cx="27" cy="36" r="2.4" fill="#333"/></svg>`;
}
