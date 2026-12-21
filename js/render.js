// Baut das HTML der Seite aus dem Anzeige-Modell (Aufbau wie in den Entwürfen).

import { wetterSymbol, papaGesicht, MINI, tonne } from './icons.js';
import { SPRUCH_BILD } from './spruchbilder.js';
import { fmtTemp, fmtZahl } from './model.js';
import { SCHWELLE } from './config.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BERGE = `<svg class="berge" width="1280" height="300" viewBox="0 0 1280 300" aria-hidden="true">
<path d="M0 300V150L90 110L170 135L300 40L380 90L470 60L600 140L720 55L800 95L900 30L1010 120L1110 75L1200 115L1280 90V300Z" fill="rgba(255,255,255,0.05)"/>
<path d="M300 40L330 62L355 55L380 90L345 75L320 82ZM900 30L930 55L955 48L985 80L950 66L925 72ZM720 55L745 75L770 70L800 95L765 85Z" fill="rgba(255,255,255,0.07)"/>
<path d="M0 300V215L140 160L250 200L380 140L520 210L660 165L800 220L950 150L1100 205L1280 170V300Z" fill="rgba(255,255,255,0.07)"/></svg>`;

// Dezente Jahreszeit-Motive im Hintergrund (hinter den Kacheln)
function zufall(i) { const x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x); }

function deko(jz) {
  if (jz === 'fruehling' || jz === 'herbst') {
    const farben = jz === 'herbst' ? ['#E8590C', '#D97706', '#B45309', '#C2410C'] : ['#F9A8D4', '#FBCFE8', '#FFFFFF', '#F472B6'];
    const form = jz === 'herbst'
      ? (f) => `<path d="M12 2l2 5 5-2-2 5 5 2-6 2 1 6-5-4-5 4 1-6-6-2 5-2-2-5 5 2z" fill="${f}"/><path d="M12 12v10" stroke="${f}" stroke-width="1.5"/>`
      : (f) => `<g fill="${f}">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6" rx="3.6" ry="5" transform="rotate(${a} 12 12)"/>`).join('')}</g><circle cx="12" cy="12" r="2.4" fill="#FCD34D"/>`;
    return `<div class="deko" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => {
      const x = Math.round(zufall(i) * 1240), gr = 18 + Math.round(zufall(i + 50) * 16);
      const dauer = 22 + Math.round(zufall(i + 100) * 16), verz = -Math.round(zufall(i + 150) * dauer);
      return `<svg class="fall" style="left:${x}px;animation-duration:${dauer}s;animation-delay:${verz}s" width="${gr}" height="${gr}" viewBox="0 0 24 24">${form(farben[i % farben.length])}</svg>`;
    }).join('')}</div>`;
  }
  if (jz === 'winter') {
    // Schneeflocken rieseln ganz langsam
    const flocke = '<g transform="translate(12 12)" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" fill="none"><path d="M0-10v20M-8.7-5l17.4 10M-8.7 5L8.7-5M-2.5-7.5L0-5l2.5-2.5M-2.5 7.5L0 5l2.5 2.5"/></g>';
    return `<div class="deko" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => {
      const x = Math.round(zufall(i + 7) * 1240), gr = 22 + Math.round(zufall(i + 57) * 26);
      const dauer = 34 + Math.round(zufall(i + 107) * 20), verz = -Math.round(zufall(i + 157) * dauer);
      return `<svg class="fall" style="left:${x}px;animation-duration:${dauer}s;animation-delay:${verz}s" width="${gr}" height="${gr}" viewBox="-1 -1 26 26">${flocke}</svg>`;
    }).join('')}</div>`;
  }
  return '';
}

// Nachts funkeln ein paar Sterne im oberen Bereich
function sterne() {
  return `<div class="deko" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => {
    const x = Math.round(zufall(i + 300) * 1260), y = Math.round(zufall(i + 350) * 300);
    const gr = 2 + Math.round(zufall(i + 400) * 2), verz = -(zufall(i + 450) * 5).toFixed(1);
    return `<i class="stern" style="left:${x}px;top:${y}px;width:${gr}px;height:${gr}px;animation-delay:${verz}s"></i>`;
  }).join('')}</div>`;
}

// Kleine Deko in Papas Sprechblase an Feiertagen
const FEST_DEKO = {
  weihnachten: '<svg class="fest-deko dc-bob" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.2 2.6 2.8.2-2.1 1.9.7 2.8L12 8l-2.6 1.5.7-2.8L8 4.8l2.8-.2z" fill="#F5B82E"/><path d="M12 7l-4 5h2l-4 5h4l-3 3h10l-3-3h4l-4-5h2z" fill="#2F9E5B"/><rect x="11" y="20" width="2" height="2.5" fill="#8B5A2B"/><circle cx="10" cy="14" r="1" fill="#E5484D"/><circle cx="14" cy="17" r="1" fill="#F5B82E"/></svg>',
  silvester: '<svg class="fest-deko dc-pulse" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" stroke="#F5B82E"/><circle cx="12" cy="12" r="2" fill="#E5484D" stroke="none"/></svg>',
  karneval: '<svg class="fest-deko dc-bob" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20L12 3l9 17z" fill="#E5484D"/><path d="M7.5 11.5h9M5.5 15.5h13" stroke="#F5B82E" stroke-width="2"/><circle cx="12" cy="3" r="2" fill="#F5B82E"/></svg>',
  ostern: '<svg class="fest-deko dc-bob" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13" rx="7" ry="9" fill="#F9A8D4"/><path d="M5.3 11c2-1.5 4.5 1.5 6.7 0s4.7 1.5 6.7 0M5.5 15.5c2-1.5 4.5 1.5 6.5 0s4.5 1.5 6.5 0" stroke="#fff" stroke-width="1.6" fill="none"/></svg>',
};

export function renderSeite(m, { pille, countdown, fotos = {}, nachmittagsFoto = null, fotosMoeglich = false, vollbild = false, akku = null }) {
  if (vollbild && nachmittagsFoto && !m.leer) return vollbildSeite(m, nachmittagsFoto);
  if (m.leer) {
    return `<div class="screen thema-nacht"><div class="laden">Wetterdaten werden geladen …</div></div>`;
  }
  return `<div class="screen thema-${m.thema} jz-${m.jahreszeit}" data-k="${m.thema === 'idar' ? 'idar' : 'kapellen'}">
${m.thema === 'idar' ? BERGE : deko(m.jahreszeit)}${m.thema === 'nacht' ? sterne() : ''}
${kopf(m, pille, countdown, fotos, akku)}
${m.warnung ? warnZeile(m.warnung) : ''}
<div class="haupt">
${jetztKachel(m)}
<div class="rechts">
${nachmittagsFoto ? fotoKachel(nachmittagsFoto) : tageKachel(m.tage, fotosMoeglich)}
<div class="kacheln">${m.kacheln.map(kachel).join('')}</div>
</div>
</div>
</div>`;
}

// Kleine Akkuanzeige unter der Uhr (nur wenn das Gerät den Stand verrät)
function akkuAnzeige(a) {
  if (!a) return '';
  const niedrig = a.level <= 20 && !a.laden;
  const breite = Math.max(1.5, (Math.min(100, a.level) / 100) * 17).toFixed(1);
  return `<div class="akku${niedrig ? ' akku-niedrig' : ''}"><svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
<rect x="1" y="1" width="24" height="14" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="26" y="5" width="3" height="6" rx="1" fill="currentColor"/>
<rect x="4.5" y="4.5" width="${breite}" height="7" rx="1.5" fill="currentColor"/>${a.laden ? '<path d="M14 2.5L9 9h4l-1 4.5L17 7h-4z" fill="#FFC94D" stroke="#0E2340" stroke-width="0.8"/>' : ''}</svg><span>${a.level} %</span></div>`;
}

function kopf(m, pille, countdown, fotos, akku) {
  const pilleHtml = m.ort === 'idar'
    ? `<div class="pillen-spalte">
<button class="pille pille-zurueck" data-aktion="kapellen">${MINI.haus}<span class="pille-name">Kapellen</span><span class="pille-temp">${esc(pille?.temp ?? '–')}</span>${MINI.chevron}</button>
<div class="countdown">zurück nach Kapellen in ${esc(countdown)}</div></div>`
    : `<button class="pille" data-aktion="idar">${pille ? wetterSymbol(pille.art, 34) : ''}<span class="pille-name">Idar-Oberstein</span><span class="pille-temp">${esc(pille?.temp ?? '–')}</span>${MINI.chevron}</button>`;
  return `<div class="kopf">
<div><h1>${esc(m.titel)}</h1><div class="datum">${esc(m.datum)}${m.stand ? ` · <span class="stand">${esc(m.stand)}</span>` : ''}</div></div>
${pilleHtml}
<div class="kopf-rechts">
<div class="papa">${papaGesicht(m.papa.stimmung, fotos[m.papa.stimmung])}<div class="blase${m.papa.stimmung === 'erschrocken' ? ' blase-alarm' : ''}">${m.papa.fest ? FEST_DEKO[m.papa.fest] : ''}${esc(m.papa.blase)}</div></div>
<div class="uhr-block"><div class="uhr" id="uhr">${esc(m.uhr)}</div>${akkuAnzeige(akku)}</div>
</div>
</div>`;
}

function warnZeile(w) {
  return `<div class="warnung${w.rot ? ' warnung-rot' : ''}">${MINI.warn(w.rot ? 's-alarm' : 's-warn')}
<span class="warn-text">${esc(w.text)}${w.weitere > 0 ? ` <span class="warn-mehr">+${w.weitere} weitere</span>` : ''}</span>
<span class="warn-quelle">Warnung DWD</span></div>`;
}

function jetztKachel(m) {
  const j = m.jetzt;
  const hinweise = j.hinweise.map((h) => {
    const icon = typeof MINI[h.icon] === 'function' ? MINI[h.icon]() : MINI[h.icon];
    return `<div class="hinweis ton-${h.ton}">${icon}<span>${esc(h.text)}</span></div>`;
  }).join('');
  const spruch = j.spruch
    ? `<div class="spruch"><svg viewBox="0 0 200 150" aria-hidden="true">${SPRUCH_BILD[j.spruch.bild] || ''}</svg><span>${esc(j.spruch.text)}</span></div>`
    : '';
  return `<div class="karte jetzt${j.spruch ? ' mit-spruch' : ''}">
<div>
<div class="jetzt-oben">${wetterSymbol(j.art, j.spruch ? 112 : 150, { anim: true })}<div class="temp-gross">${esc(j.temp)}</div></div>
<div class="jetzt-text">${esc(j.text)}</div>
<div class="jetzt-unter">${esc(j.unter)}</div>
</div>
<div class="hinweise">${hinweise}${spruch}</div>
${sonnenBogen(j.sonne)}
</div>`;
}

function sonnenBogen(s) {
  let sonne = '';
  if (s.anteil != null) {
    const a = Math.PI * (1 - Math.min(1, Math.max(0, s.anteil)));
    const x = (192 + 172 * Math.cos(a)).toFixed(1), y = (100 - 80 * Math.sin(a)).toFixed(1);
    sonne = `<path d="M20 100 A172 80 0 0 1 ${x} ${y}" fill="none" class="s-sunarc" stroke-width="4" stroke-linecap="round"/>
<circle class="dc-glow c-sun" cx="${x}" cy="${y}" r="19" opacity="0.4"/><circle class="c-sun" cx="${x}" cy="${y}" r="11"/>`;
  }
  return `<div class="bogen${s.abendglut ? ' abendglut' : ''}"><svg width="384" height="112" viewBox="0 0 384 112" aria-hidden="true">
<line x1="6" y1="100" x2="378" y2="100" class="s-linie" stroke-width="2"/>
<path d="M20 100 A172 80 0 0 1 364 100" fill="none" class="s-linie2" stroke-width="3" stroke-dasharray="6 8"/>
${sonne}</svg>
<div class="bogen-zeiten"><span>${esc(s.auf)}</span><span class="muted">${esc(s.mitte)}</span><span>${esc(s.unter)}</span></div></div>`;
}

// ---------- 5 Tage mit geschwungenen Trendlinien ----------

function kurve(punkte) {
  // Catmull-Rom als kubische Bézier-Kurven
  let d = `M${punkte[0][0].toFixed(1)} ${punkte[0][1].toFixed(1)}`;
  for (let i = 0; i < punkte.length - 1; i++) {
    const p0 = punkte[Math.max(0, i - 1)], p1 = punkte[i], p2 = punkte[i + 1], p3 = punkte[Math.min(punkte.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function rueckwaerts(punkte) {
  // gleiche Kurve, rückwärts (für die Fläche zwischen den Linien)
  const r = [...punkte].reverse();
  return kurve(r).replace(/^M[^C]*/, `L${r[0][0].toFixed(1)} ${r[0][1].toFixed(1)}`);
}

// Foto aus dem Tablet-Ordner, gleiche Größe wie die 5-Tage-Kurve. Tippen schaltet um.
const VOLLBILD_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const fotoKachel = (url) => `<div class="karte foto-tage" data-k="foto" data-aktion="tage"><img data-k="${esc(url)}" src="${esc(url)}" alt="">
<button class="vollbild-knopf" data-aktion="vollbild" aria-label="Foto im Vollbild">${VOLLBILD_ICON}</button></div>`;

// Fotos bildschirmfüllend. Tippen irgendwo führt zurück zur Wetteransicht.
function vollbildSeite(m, url) {
  const j = m.jetzt;
  return `<div class="screen thema-nacht vollbild" data-k="vollbild" data-aktion="wetter">
<img class="vb-hinten" data-k="${esc(url)}" src="${esc(url)}" alt=""><img class="vb-foto" data-k="${esc(url)}" src="${esc(url)}" alt="">
<div class="vb-leiste">${wetterSymbol(j.art, 44)}<span class="vb-temp">${esc(j.temp)}</span><span id="uhr" class="vb-uhr"></span></div>
<div class="vb-zurueck">${MINI.chevron.replace('d="M9 6l6 6-6 6"', 'd="M15 6l-6 6 6 6"')}<span>Zurück zum Wetter</span></div>
</div>`;
}

function tageKachel(tage, antippbar = false) {
  const xs = tage.map((_, i) => 70 + 148 * i);
  const alle = tage.flatMap((t) => [t.max, t.min]);
  const hi = Math.max(...alle), lo = Math.min(...alle);
  const y = (t) => 36 + ((hi - t) / Math.max(4, hi - lo)) * 64 + (hi - lo < 4 ? (64 - ((hi - lo) / 4) * 64) / 2 : 0);
  const mitRand = (werte) => {
    const p = werte.map((t, i) => [xs[i], y(t)]);
    const n = p.length;
    const a = [0, p[0][1] + (p[0][1] - p[1][1]) * 0.12];
    const b = [732, p[n - 1][1] + (p[n - 1][1] - p[n - 2][1]) * 0.12];
    return [a, ...p, b];
  };
  const oben = mitRand(tage.map((t) => t.max)), unten = mitRand(tage.map((t) => t.min));
  const flaeche = `${kurve(oben)} ${rueckwaerts(unten)} Z`;
  const linien = xs.map((x) => `<line x1="${x}" y1="6" x2="${x}" y2="130" class="s-muted" stroke-opacity="0.25" stroke-width="1.5" stroke-dasharray="3 5"/>`).join('');
  const marken = tage.map((t, i) => `<circle class="c-hi" cx="${xs[i]}" cy="${y(t.max).toFixed(1)}" r="6"/><text class="t-text" x="${xs[i]}" y="${(y(t.max) - 12).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="800">${esc(fmtTemp(t.max))}</text>`
    + `<circle class="c-lo" cx="${xs[i]}" cy="${y(t.min).toFixed(1)}" r="5"/><text class="t-muted" x="${xs[i]}" y="${(y(t.min) + 27).toFixed(1)}" text-anchor="middle" font-size="21" font-weight="600">${esc(fmtTemp(t.min))}</text>`).join('');
  const PLAKETTE = { sturm: 'Sturm', frost: 'Frost', hitze: 'Hitze', gewitter: 'Gewitter', schnee: 'Schnee', glaette: 'Glätte' };
  return `<div class="karte tage" data-k="tage"${antippbar ? ' data-aktion="fotos"' : ''}>
<div class="tage-raster">${tage.map((t) => `<div class="tag"><div class="tag-name">${esc(t.name)}</div>${wetterSymbol(t.art, 54, { anim: ['wind', 'regen', 'schneeregen', 'schnee', 'sturmregen'].includes(t.art) })}</div>`).join('')}</div>
<svg width="732" height="136" viewBox="0 0 732 136" role="img" aria-label="Temperaturverlauf der nächsten Tage" class="kurven">
<defs><linearGradient id="tf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-hi" stop-opacity="0.28"/><stop offset="1" class="stop-lo" stop-opacity="0.22"/></linearGradient>
<linearGradient id="tmg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="732" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.096" stop-color="#fff" stop-opacity="1"/><stop offset="0.904" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="tm" maskUnits="userSpaceOnUse" x="0" y="0" width="732" height="136"><rect x="0" y="0" width="732" height="136" fill="url(#tmg)"/></mask></defs>
${linien}
<g mask="url(#tm)"><path d="${flaeche}" fill="url(#tf)"/>
<path d="${kurve(oben)}" fill="none" class="s-hi" stroke-width="4" stroke-linecap="round"/>
<path d="${kurve(unten)}" fill="none" class="s-lo" stroke-width="4" stroke-linecap="round"/></g>
${marken}
</svg>
<div class="tage-raster">${tage.map((t) => `<div class="tag tag-unten"><div class="nieder ton-${t.niederschlag.ton}">${esc(t.niederschlag.text)}</div>${t.plakette ? `<div class="plakette p-${t.plakette}">${PLAKETTE[t.plakette]}</div>` : '<div class="plakette-leer"></div>'}</div>`).join('')}</div>
</div>`;
}

// ---------- Kacheln ----------

// Kleine Kachel unter dem Garten (Luftdruck, Luftfeuchte, Pollen/Luftqualität)
const ZUSATZ_ICON = {
  druck: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/><path d="M8 5.5l1 1.7M16 5.5l-1 1.7"/></svg>',
  feucht: '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="#4a90d9"/><path d="M9 14a3 3 0 0 0 3 3" stroke="#fff" stroke-width="1.5" fill="none"/></svg>',
  luft: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5cc98a" stroke-width="2" stroke-linecap="round"><path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/></svg>',
  pollen: '<svg width="28" height="28" viewBox="0 0 24 24" fill="#e8c34a"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="4.5" r="2"/><circle cx="12" cy="19.5" r="2"/><circle cx="4.5" cy="12" r="2"/><circle cx="19.5" cy="12" r="2"/><circle cx="6.7" cy="6.7" r="1.6"/><circle cx="17.3" cy="17.3" r="1.6"/><circle cx="17.3" cy="6.7" r="1.6"/><circle cx="6.7" cy="17.3" r="1.6"/></svg>',
};

function zusatzKachel(z) {
  const lang = z.wert.length > 8 ? ' z-lang' : '';
  return `<div class="karte kachel kachel-zusatz">${ZUSATZ_ICON[z.art]}
<div class="z-mitte"><div class="z-label">${esc(z.label)}</div><div class="z-wert${lang}">${esc(z.wert)}${z.einheit ? ` <small>${esc(z.einheit)}</small>` : ''}</div></div>
<div class="z-rechts"><span class="ton-${z.oben.ton}">${esc(z.oben.text)}</span><br><span class="z-unten">${esc(z.unten)}</span></div>
</div>`;
}

// data-k: Wechselt der Schlüssel, wird die Kachel ersetzt und sanft eingeblendet (siehe morph.js)
const mitSchluessel = (html, k) => html.replace('<div class="karte', `<div data-k="${esc(k)}" class="karte`);

function kachel(k) {
  const innen = mitSchluessel(kachelInhalt(k), `${k.typ}-${k.fluss || ''}`);
  if (k.zusatz) return `<div class="spalte">${innen}${mitSchluessel(zusatzKachel(k.zusatz), k.zusatz.art)}</div>`;
  return innen;
}

function kachelInhalt(k) {
  switch (k.typ) {
    case 'frost': return frostKachel(k);
    case 'giessen': return giessKachel(k);
    case 'aussaat': return aussaatKachel(k);
    case 'pegel': return pegelKachel(k);
    case 'windsolar': return windSolarKachel(k);
    case 'solar': return solarKachel(k);
    case 'wind': return windKachel(k);
    case 'strasse': return strassenKachel(k);
    case 'sturm': return sturmKachel(k);
    case 'flut': return flutKachel(k);
    case 'radar': return radarKachel(k);
    case 'mond': return mondKachel(k);
    case 'abfall': return abfallKachel(k);
    default: return '';
  }
}

const kopfzeile = (icon, titel) => `<div class="k-kopf">${icon}<span>${esc(titel)}</span></div>`;

function frostKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.blatt, 'Garten')}
<div class="k-wert-zeile">${k.frost ? MINI.schneeflocke() : MINI.thermo()}<div class="k-wert${k.frost ? ' ton-frost' : ''}">${esc(k.wert)}</div></div>
<div class="k-titel">${esc(k.titel)}</div>
<div class="k-unter">${esc(k.unter)}</div>
${fussZeile(k.fuss)}
</div>`;
}

const fussZeile = (f) => `<div class="k-fuss ${f.ok ? 'ton-green' : 'ton-hi'}">${f.ok ? MINI.haken : /trocken/.test(f.text) ? MINI.tropfen : MINI.warn('s-hi', 24)}<span>${esc(f.text)}</span></div>`;

function aussaatKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.spross, 'Garten')}
<div class="k-wert-zeile">${k.spaetfrost ? MINI.schneeflocke() : MINI.thermo()}<div class="k-wert${k.spaetfrost ? ' ton-frost' : ''}">${esc(k.wert)}</div></div>
<div class="k-titel">${esc(k.titel)}</div>
<div class="k-unter">${esc(k.unter)}</div>
${fussZeile(k.fuss)}
</div>`;
}

function giessKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.blatt, 'Garten')}
<div class="k-wert-zeile">${MINI.giessTropfen}<div class="k-wert k-wert-52${k.trocken ? ' ton-trocken' : ' ton-green'}">${esc(k.wert)}<span class="einheit"> mm</span></div></div>
<div class="k-titel">${esc(k.titel)}</div>
<div class="k-unter">Boden ${k.boden != null ? esc(fmtZahl(k.boden)) : '–'} °C</div>
<div class="k-fuss ${k.giessen ? 'ton-lo' : 'ton-green'}">${k.giessen ? MINI.tropfen : MINI.haken}<span>${k.giessen ? 'Abends gießen' : 'Nicht gießen nötig'}</span></div>
</div>`;
}

function roehre(p, hoch = 170) {
  const grenze = p.grenze || p.wert || 1;
  const yTop = Math.max(8, Math.min(164, 166 - (p.wert / grenze) * 132));
  const welle = `M-56 ${yTop.toFixed(1)} c7 -6 21 -6 28 0 s21 6 28 0 s21 -6 28 0 s21 6 28 0 s21 -6 28 0 s21 6 28 0 V170 H-56 Z`;
  return `<svg width="56" height="${hoch}" viewBox="0 0 56 170" aria-hidden="true">
<defs><clipPath id="roehre"><rect x="8" y="4" width="40" height="162" rx="20"/></clipPath></defs>
<rect x="8" y="4" width="40" height="162" rx="20" class="c-roehre"/>
<g clip-path="url(#roehre)"><path class="dc-wave c-water" d="${welle}"/></g>
<line x1="4" y1="34" x2="52" y2="34" class="s-grenze" stroke-width="2.5" stroke-dasharray="5 4"/></svg>`;
}

function stufenPille(p) {
  return `<div class="stufe stufe-${p.stufe}"><span class="punkt"></span>${esc(p.stufenText)}</div>`;
}

function pegelKachel(k) {
  const p = k.pegel;
  if (!p) {
    return `<div class="karte kachel">${kopfzeile(MINI.wellen, k.fluss)}<div class="k-unter" style="margin-top:20px">Pegeldaten gerade nicht verfügbar</div></div>`;
  }
  return `<div class="karte kachel${k.alarm ? ' kachel-alarm' : ''}">
${kopfzeile(MINI.wellen, k.fluss)}
<div class="pegel-inhalt">${roehre(p)}
<div>
<div class="pegel-wert${p.wert >= 1000 ? ' sehr-lang' : p.wert >= 200 ? ' lang' : ''}">${esc(p.wert)}<span class="einheit"> cm</span></div>
<div class="pegel-trend">${esc(p.trend.pfeil)} ${esc(p.trend.text)}</div>
${stufenPille(p)}
<div class="k-klein">${p.standText ? esc(p.standText) : p.ersatz ? `Pegel ${esc(p.name)}` : `Linie: ${esc(p.grenzeName)}`}</div>
</div></div>
</div>`;
}

function windSolarKachel(k) {
  const w = k.wind, s = k.solar;
  return `<div class="karte kachel">
${kopfzeile(MINI.wind, 'Wind & Solar')}
<div class="k-wert-zeile k-baseline"><div class="k-wert">${esc(fmtZahl(w.jetzt))}</div><div class="k-einheit">km/h Böen</div></div>
<div class="k-titel ${w.ausblick.wert >= SCHWELLE.boeenGelb ? 'ton-hi' : 'muted'}">${esc(w.ausblick.text)}</div>
<div class="k-fuss-block">
<div class="k-fuss-zeile">${MINI.sonneKlein}<span>Solar: ${esc(s.kurz)}</span></div>
<div class="balken"><div style="width:${Math.round(s.anteil * 100)}%"></div></div>
</div>
</div>`;
}

function solarKachel(k) {
  const s = k.solar, w = k.wind;
  return `<div class="karte kachel">
${kopfzeile(MINI.solar, 'Solaranlage')}
<div class="k-wert-zeile"><div class="k-wert k-wert-48">${esc(s.kurz[0].toUpperCase() + s.kurz.slice(1))}</div></div>
<div class="k-titel ton-${s.ton}">${esc(s.text)}</div>
<div class="k-unter">Ertrag heute, grob geschätzt</div>
<div class="balken"><div style="width:${Math.round(s.anteil * 100)}%"></div></div>
<div class="k-unter k-unten">Wind ${esc(fmtZahl(w.jetzt))} km/h · ${w.jetzt >= SCHWELLE.boeenGelb ? 'stürmisch' : w.jetzt >= 30 ? 'windig' : 'ruhig'}</div>
</div>`;
}

function windKachel(k) {
  const w = k.wind;
  return `<div class="karte kachel">
${kopfzeile(MINI.wind, 'Wind')}
<div class="k-wert-zeile k-baseline"><div class="k-wert">${esc(fmtZahl(w.jetzt))}</div><div class="k-einheit">km/h Böen</div></div>
<div class="k-titel ${w.ausblick.wert >= SCHWELLE.boeenGelb ? 'ton-hi' : 'muted'}">${esc(w.ausblick.text)}</div>
<div class="k-unter k-unten">aus ${esc(w.richtung)}</div>
</div>`;
}

function strassenKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.strasse, 'Straße')}
<div class="k-wert-zeile">${k.ton === 'green' ? MINI.thermo(54) : MINI.schneeflocke(54)}<div class="k-wert k-wert-48 ton-${k.ton}">${esc(k.wert)}</div></div>
<div class="k-titel">${esc(k.unter)}</div>
<div class="k-unter">Boden ${k.boden != null ? esc(fmtZahl(k.boden)) : '–'} °C</div>
<div class="k-unten k-rat ton-${k.ton === 'green' ? 'green' : 'warnhell'}">${esc(k.rat)}</div>
</div>`;
}

function sturmKachel(k) {
  const max = Math.max(...k.boeen.map((b) => b.wert), 1);
  const spitze = k.boeen.reduce((a, b) => (b.wert > a.wert ? b : a), k.boeen[0]);
  return `<div class="karte kachel alarm" style="grid-column: span 2">
<div class="k-kopf alarm-kopf">${MINI.warn('s-alarm', 34)}<span>Sturm</span></div>
<div class="alarm-inhalt">
<div class="alarm-zahl"><div class="gross">${esc(fmtZahl(k.max))}</div><div class="alarm-einheit">km/h Böen</div></div>
<div class="balken-diagramm" role="img" aria-label="Böen der nächsten Stunden, am stärksten um ${spitze.stunde} Uhr">
<div class="saeulen">${k.boeen.map((b) => `<div style="height:${Math.max(6, Math.round((b.wert / max) * 100))}%" class="${b.wert >= SCHWELLE.sturmBoeen ? 'rot' : 'gelb'}"></div>`).join('')}</div>
<div class="stunden">${k.boeen.map((b) => `<span>${b.stunde}</span>`).join('')}</div>
</div></div>
<div class="k-fuss-zeile alarm-rat">${MINI.haken}<span>Gartenmöbel und Tonnen sichern</span></div>
</div>`;
}

function flutKachel(k) {
  const p = k.pegel;
  const serie = p.serie || [];
  let linie = '';
  if (serie.length > 1) {
    const werte = serie.map((s) => s[1]);
    const grenzen = [p.grenze].filter(Boolean);
    const hi = Math.max(...werte, ...grenzen) * 1.05, lo = Math.min(...werte) * 0.95;
    const W = 420, H = 150;
    const xy = (i, v) => [(i / (werte.length - 1)) * W, H - ((v - lo) / (hi - lo)) * H];
    linie = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Pegel der letzten 7 Tage">
${grenzen.map((g) => `<line x1="0" x2="${W}" y1="${xy(0, g)[1].toFixed(1)}" y2="${xy(0, g)[1].toFixed(1)}" class="s-grenze" stroke-width="2.5" stroke-dasharray="6 5"/>`).join('')}
<path d="M${werte.map((v, i) => xy(i, v).map((n) => n.toFixed(1)).join(' ')).join(' L')}" fill="none" class="s-lo" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  return `<div class="karte kachel alarm" style="grid-column: span 2">
<div class="k-kopf alarm-kopf">${MINI.warn('s-alarm', 34)}<span>Erft · ${esc(p.stufenText)}</span></div>
<div class="alarm-inhalt">
<div class="alarm-zahl"><div class="gross">${esc(p.wert)}<span class="einheit"> cm</span></div><div class="alarm-einheit">${esc(p.trend.pfeil)} ${esc(p.trend.text)}</div></div>
<div class="flut-verlauf">${linie}<div class="k-klein">7 Tage · Linie: ${esc(p.grenzeName)} 1</div></div>
</div>
<div class="k-fuss-zeile alarm-rat">${MINI.haken}<span>Keller und Garten im Blick behalten</span></div>
</div>`;
}

// ---------- Regenradar ----------

function radarKarte(k, groesse = 112) {
  const g = k.karte || [];
  const n = g.length || 31;
  let zellen = '';
  for (let y = 0; y < g.length; y++) {
    for (let x = 0; x < g[y].length; x++) {
      const v = g[y][x];
      if (v < 2) continue;
      const stufe = v >= 40 ? 4 : v >= 15 ? 3 : v >= 6 ? 2 : 1;
      zellen += `<rect x="${x}" y="${y}" width="1.05" height="1.05" class="radar-${stufe}"/>`;
    }
  }
  const cx = k.pos.x, cy = k.pos.y, r5 = 5, r10 = 10;
  return `<svg width="${groesse}" height="${groesse}" viewBox="0 0 ${n} ${n}" aria-hidden="true" class="radar-karte">
<defs><clipPath id="radarkreis"><circle cx="${cx}" cy="${cy}" r="${n / 2 - 0.6}"/></clipPath></defs>
<circle cx="${cx}" cy="${cy}" r="${n / 2 - 0.6}" class="c-roehre"/>
<g clip-path="url(#radarkreis)">${zellen}</g>
<circle cx="${cx}" cy="${cy}" r="${r5}" fill="none" class="s-linie2" stroke-width="0.25" stroke-dasharray="0.8 0.8"/>
<circle cx="${cx}" cy="${cy}" r="${r10}" fill="none" class="s-linie2" stroke-width="0.25" stroke-dasharray="0.8 0.8"/>
<circle cx="${cx}" cy="${cy}" r="1.1" class="radar-ort"/></svg>`;
}

function radarKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.radar, 'Regenradar')}
<div class="k-titel radar-text${k.bald || k.regnet ? ' ton-lo' : ''}">${esc(k.text)}</div>
<div class="k-unter">${esc(k.unter)}</div>
<div class="radar-inhalt">${radarKarte(k, 100)}
<div class="k-klein">${k.alt ? 'Radar gerade nicht erreichbar' : 'Kreise:<br>5 und 10 km'}</div>
</div>
</div>`;
}

// ---------- Mond ----------

function mondBild(anteil, r = 38) {
  const c = r + 4, oben = c - r, unten = c + r;
  const rx = Math.abs(Math.cos(2 * Math.PI * anteil)) * r;
  const zunehmend = anteil < 0.5;
  const sichel = anteil < 0.25 || anteil > 0.75;
  let d;
  if (zunehmend) d = `M${c} ${oben} A${r} ${r} 0 0 1 ${c} ${unten} A${rx.toFixed(2)} ${r} 0 0 ${sichel ? 0 : 1} ${c} ${oben}Z`;
  else d = `M${c} ${oben} A${r} ${r} 0 0 0 ${c} ${unten} A${rx.toFixed(2)} ${r} 0 0 ${sichel ? 1 : 0} ${c} ${oben}Z`;
  return `<svg width="${2 * c}" height="${2 * c}" viewBox="0 0 ${2 * c} ${2 * c}" aria-hidden="true" class="mond-bild">
<circle cx="${c}" cy="${c}" r="${r}" class="mond-dunkel"/><path d="${d}" class="mond-hell"/></svg>`;
}

function mondKachel(k) {
  return `<div class="karte kachel">
${kopfzeile(MINI.mond, 'Mond')}
<div class="k-wert-zeile">${mondBild(k.anteil)}<div class="k-wert k-wert-48">${esc(k.prozent)}<span class="einheit"> %</span></div></div>
<div class="k-titel">${esc(k.name)}</div>
<div class="k-unter k-unten">${esc(k.naechstes)}</div>
</div>`;
}

// ---------- Müllabfuhr ----------

function abfallKachel(k) {
  const gross = k.arten.length <= 2 ? 56 : 42;
  return `<div class="karte kachel${k.jetztWichtig ? ' kachel-abfall' : ''}">
${kopfzeile(MINI.tonne, 'Müllabfuhr')}
<div class="k-titel abfall-wann${k.jetztWichtig ? ' ton-hi' : ''}">${esc(k.wann)}</div>
<div class="abfall-tonnen">${k.arten.map((a) => tonne(a, gross)).join('')}</div>
<div class="k-titel abfall-namen">${esc(k.namen.join(' · '))}</div>
${k.hinweis ? `<div class="k-unter k-unten">${esc(k.hinweis)}</div>` : ''}
</div>`;
}
