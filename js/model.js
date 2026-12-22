// Aus den Rohdaten wird ein „Anzeige-Modell“: welche Texte, Zahlen,
// Symbole, welches Design. Keine DOM-Zugriffe hier.

import { SCHWELLE, JAHRESZEIT, INTERVALL, RHEIN, KARNEVAL_RUF } from './config.js';
import { tagIndex } from './data.js';

const WOCHENTAG_KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const RICHTUNG = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];

export const fmtTemp = (t) => (t == null || Number.isNaN(t) ? '–' : `${Math.round(t) === 0 ? 0 : Math.round(t)}°`.replace('-', '−'));
export const fmtZahl = (n) => String(Math.round(n)).replace('-', '−');
const zweistellig = (n) => String(n).padStart(2, '0');
export const fmtUhr = (d) => `${zweistellig(d.getHours())}:${zweistellig(d.getMinutes())}`;
export const fmtDatum = (d) => `${WOCHENTAG[d.getDay()]}, ${d.getDate()}. ${MONAT[d.getMonth()]}`;
const isoTag = (d) => `${d.getFullYear()}-${zweistellig(d.getMonth() + 1)}-${zweistellig(d.getDate())}`;

// ---------- Wettercodes (WMO, wie bei Open-Meteo) ----------

const REGEN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);
const SCHNEE = new Set([71, 73, 75, 77, 85, 86]);
const GEWITTER = new Set([95, 96, 99]);

export function beschreibung(code, tag = true) {
  const t = {
    0: tag ? 'Sonnig' : 'Klar', 1: tag ? 'Überwiegend sonnig' : 'Überwiegend klar', 2: 'Teils bewölkt', 3: 'Bedeckt',
    45: 'Nebel', 48: 'Nebel mit Reif',
    51: 'Leichter Nieselregen', 53: 'Nieselregen', 55: 'Starker Nieselregen',
    56: 'Gefrierender Niesel', 57: 'Gefrierender Niesel',
    61: 'Leichter Regen', 63: 'Regen', 65: 'Starker Regen', 66: 'Gefrierender Regen', 67: 'Gefrierender Regen',
    71: 'Leichter Schneefall', 73: 'Schneefall', 75: 'Starker Schneefall', 77: 'Schneegriesel',
    80: 'Regenschauer', 81: 'Regenschauer', 82: 'Heftige Schauer', 85: 'Schneeschauer', 86: 'Schneeschauer',
    95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel',
  };
  return t[code] ?? 'Wechselhaft';
}

export function symbolArt(code, tag = true, temp = 5) {
  if (code === 0 || code === 1) return tag ? 'sonne' : 'mond';
  if (code === 2) return tag ? 'heiter' : 'heiterNacht';
  if (code === 3) return 'wolke';
  if (code === 45 || code === 48) return 'nebel';
  if (GEWITTER.has(code)) return 'gewitter';
  if (SCHNEE.has(code)) return 'schnee';
  if (code === 56 || code === 57 || code === 66 || code === 67) return 'schneeregen';
  if (REGEN.has(code)) return temp <= 2 ? 'schneeregen' : 'regen';
  return 'wolke';
}

const istNass = (code) => REGEN.has(code) || SCHNEE.has(code) || GEWITTER.has(code);

// ---------- Hilfen für Open-Meteo-Zeitreihen ----------

function stundenIndex(w, jetzt) {
  const zeiten = w.hourly.time;
  let i = 0;
  for (let k = 0; k < zeiten.length; k++) {
    if (new Date(zeiten[k]) <= jetzt) i = k; else break;
  }
  return i;
}

function tagesIndex(w, jetzt) {
  const heute = isoTag(jetzt);
  const i = w.daily.time.indexOf(heute);
  return i >= 0 ? i : 0;
}

function uhrText(iso) {
  return `${new Date(iso).getHours()} Uhr`;
}

// ---------- Hinweise ----------

function regenHinweis(w, h, ort) {
  const p = w.hourly.precipitation, zeiten = w.hourly.time, codes = w.hourly.weather_code;
  const schneeJetzt = SCHNEE.has(w.current.weather_code) || (w.current.snowfall ?? 0) > 0;
  const nassJetzt = (w.current.precipitation ?? 0) > 0 || istNass(w.current.weather_code);
  const wort = (i) => (SCHNEE.has(codes[i]) ? 'Schnee' : (w.hourly.temperature_2m[i] <= 2 ? 'Schneeregen' : 'Regen'));
  if (nassJetzt) {
    let k = h + 1;
    while (k < p.length && k <= h + 24 && p[k] >= 0.1) k++;
    const art = schneeJetzt ? 'Schnee' : (w.current.temperature_2m <= 2 ? 'Schneeregen' : wort(h));
    if (k > h + 24) return { icon: 'tropfen', ton: 'lo', text: `${art} den ganzen Tag` };
    return { icon: 'tropfen', ton: 'lo', text: `${art} bis ca. ${uhrText(zeiten[k])}` };
  }
  for (let k = h + 1; k <= h + 6 && k < p.length; k++) {
    if (p[k] >= 0.2) return { icon: 'tropfen', ton: 'lo', text: `${wort(k)} ab ca. ${uhrText(zeiten[k])}` };
  }
  return null;
}

function normalHinweis(w, d, normal) {
  if (!normal) return null;
  const tag = w.daily.time[d];
  const soll = normal[tagIndex(tag)];
  if (soll == null) return null;
  const ist = (w.daily.temperature_2m_max[d] + w.daily.temperature_2m_min[d]) / 2;
  const diff = Math.round(ist - soll);
  if (diff >= 1) return { icon: 'pfeilHoch', ton: 'hi', text: `${diff}° wärmer als üblich` };
  if (diff <= -1) return { icon: 'pfeilRunter', ton: 'frost', text: `${-diff}° kälter als üblich` };
  return { icon: 'haken', ton: 'green', text: 'So warm wie üblich' };
}

function druckHinweis(w, h) {
  const p = w.hourly.surface_pressure;
  if (h < 3 || p[h] == null || p[h - 3] == null) return null;
  const d = p[h] - p[h - 3];
  if (d <= -3) return { icon: 'pfeilRunter', ton: 'alarm', text: 'Luftdruck fällt stark' };
  if (d <= -1.5) return { icon: 'pfeilRunter', ton: 'hi', text: 'Luftdruck fällt' };
  return null;
}

function uvHinweis(w, d) {
  const uv = Math.round(w.daily.uv_index_max[d] ?? 0);
  if (uv >= 6) return { icon: 'uv', ton: 'uv', text: `UV ${uv} · Sonnencreme!` };
  if (uv >= 3) return { icon: 'uv', ton: 'uv', text: `UV ${uv} · mittel` };
  return null;
}

// Pollen: Höchstwert heute (Pollen/m³). Grenzen grob angelehnt an gängige
// Belastungsstufen – Annahme, keine amtliche DWD-Skala.
const POLLEN = [
  ['grass_pollen', 'Gräserpollen', [5, 30, 80]],
  ['birch_pollen', 'Birkenpollen', [10, 50, 100]],
  ['alder_pollen', 'Erlenpollen', [10, 50, 100]],
  ['mugwort_pollen', 'Beifußpollen', [5, 20, 50]],
  ['ragweed_pollen', 'Ambrosiapollen', [5, 10, 20]],
];
function pollenHoechst(pollen) {
  let best = null;
  for (const [key, name, grenzen] of POLLEN) {
    const werte = (pollen?.hourly?.[key] || []).filter((v) => v != null);
    if (!werte.length) continue;
    const stufe = grenzen.filter((g) => Math.max(...werte) >= g).length; // 0..3
    if (stufe > 0 && (!best || stufe > best.stufe)) best = { name, stufe };
  }
  return best;
}

function pollenHinweis(pollen) {
  if (!pollen?.hourly) return null;
  let best = null;
  for (const [key, name, grenzen] of POLLEN) {
    const werte = (pollen.hourly[key] || []).filter((v) => v != null);
    if (!werte.length) continue;
    const max = Math.max(...werte);
    const stufe = grenzen.filter((g) => max >= g).length; // 0..3
    if (stufe > 0 && (!best || stufe > best.stufe)) best = { name, stufe };
  }
  if (!best || best.stufe < 2) return null;
  return { icon: 'pollen', ton: 'green', text: `${best.name}: ${best.stufe === 3 ? 'stark' : 'mäßig'}` };
}

// ---------- Wetter-Rückblick (heute vor … Jahren) ----------

export function rueckblickModell(rb, jetzt) {
  if (!rb?.tage) return null;
  const p2 = (n) => String(n).padStart(2, '0');
  const md = `${p2(jetzt.getMonth() + 1)}-${p2(jetzt.getDate())}`;
  const reihe = (rb.tage[md] || []).filter((r) => r[1] != null && r[2] != null);
  if (reihe.length < 10) return null;
  // Jeden Tag ein anderer Abstand: vor 10, 25, 50 oder 75 Jahren
  const tagImJahr = Math.floor((jetzt - new Date(jetzt.getFullYear(), 0, 0)) / 86400000);
  const versatz = [10, 25, 50, 75][tagImJahr % 4];
  const damals = reihe.find((r) => r[0] === jetzt.getFullYear() - versatz) || reihe[0];
  const warm = reihe.reduce((a, r) => (r[1] > a[1] ? r : a));
  const kalt = reihe.reduce((a, r) => (r[2] < a[2] ? r : a));
  const schnitt = (rs) => (rs.length ? Math.round((rs.reduce((s, r) => s + r[1], 0) / rs.length) * 10) / 10 : null);
  const erste = reihe.slice(0, 30), letzte = reihe.slice(-30);
  return {
    jahr: damals[0], vor: jetzt.getFullYear() - damals[0], max: damals[1], min: damals[2], regen: damals[3],
    tagText: `${jetzt.getDate()}. ${MONAT[jetzt.getMonth()]}`,
    warm: { jahr: warm[0], wert: warm[1] }, kalt: { jahr: kalt[0], wert: kalt[2] },
    reihe: reihe.map((r) => ({ jahr: r[0], max: r[1], min: r[2] })),
    frueher: { von: erste[0][0], bis: erste[erste.length - 1][0], max: schnitt(erste) },
    spaeter: { von: letzte[0][0], bis: letzte[letzte.length - 1][0], max: schnitt(letzte) },
  };
}

// Schlüssel einer Kachel (Überblenden, große Ansicht)
export const kachelSchluessel = (k) => `${k.typ}-${k.fluss || ''}`;
// Diese Kacheln lassen sich antippen und groß öffnen
export const GROSS_TYPEN = new Set(['pegel', 'radar', 'abfall', 'rueckblick']);

// ---------- Feiertagsgrüße ----------

// Ostersonntag (Gaußsche Osterformel, Variante nach Meeus/Jones/Butcher)
export function ostersonntag(jahr) {
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(jahr, monat - 1, tag);
}

export function festtag(jetzt) {
  const md = `${jetzt.getMonth() + 1}-${jetzt.getDate()}`;
  if (['12-24', '12-25', '12-26'].includes(md)) return { art: 'weihnachten', text: 'Frohe Weihnachten!' };
  if (md === '12-31') return { art: 'silvester', text: 'Guten Rutsch!' };
  if (md === '1-1') return { art: 'silvester', text: 'Frohes neues Jahr!' };
  if (md === '11-11') return { art: 'karneval', text: KARNEVAL_RUF };
  const ostern = ostersonntag(jetzt.getFullYear());
  const tage = Math.round((new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()) - ostern) / 86400000);
  if (tage === -52 || tage === -48) return { art: 'karneval', text: KARNEVAL_RUF }; // Weiberfastnacht, Rosenmontag
  if (tage === 0 || tage === 1) return { art: 'ostern', text: 'Frohe Ostern!' };
  return null;
}

// ---------- Kleine Kachel unter dem Garten ----------
// Wechselt alle 15 Minuten: Luftdruck, Luftfeuchte, Pollen bzw. Luftqualität.

// Europäischer Luftqualitätsindex, Stufen der EEA (wie bei Open-Meteo)
const AQI = [[20, 'Gut', 'green'], [40, 'Ordentlich', 'green'], [60, 'Mäßig', 'hi'], [80, 'Schlecht', 'alarm'], [100, 'Sehr schlecht', 'alarm'], [Infinity, 'Extrem schlecht', 'alarm']];

function zusatzModell(w, h, pollen, takt) {
  const cur = w.current;
  const werte = [];
  // Luftdruck auf Meereshöhe (wie beim Barometer), Tendenz über 3 Stunden
  const p = w.hourly.pressure_msl;
  const jetztP = cur.pressure_msl ?? p?.[h];
  if (jetztP != null) {
    const d = h >= 3 && p?.[h] != null && p?.[h - 3] != null ? p[h] - p[h - 3] : null;
    let trend = { text: '→ gleich', ton: 'muted' };
    if (d != null && d <= -3) trend = { text: '↘ fällt stark', ton: 'alarm' };
    else if (d != null && d <= -1) trend = { text: '↘ fällt', ton: 'hi' };
    else if (d != null && d >= 1) trend = { text: '↗ steigt', ton: 'green' };
    werte.push({ art: 'druck', label: 'Luftdruck', wert: String(Math.round(jetztP)), einheit: 'hPa', oben: trend,
      unten: d == null ? '' : `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(Math.round(d))} in 3 Std.` });
  }
  // Luftfeuchte mit Taupunkt
  const rf = cur.relative_humidity_2m, tp = cur.dew_point_2m, t = cur.temperature_2m;
  if (rf != null) {
    let gefuehl = { text: 'angenehm', ton: 'green' };
    if (tp != null && tp >= 16) gefuehl = { text: 'schwül', ton: 'hi' };
    else if (rf >= 85 && t < 10) gefuehl = { text: 'nasskalt', ton: 'lo' };
    else if (rf >= 85) gefuehl = { text: 'feucht', ton: 'lo' };
    else if (rf < 40) gefuehl = { text: 'trocken', ton: 'hi' };
    werte.push({ art: 'feucht', label: 'Luftfeuchte', wert: String(Math.round(rf)), einheit: '%', oben: gefuehl,
      unten: tp == null ? '' : `Taup. ${fmtTemp(tp)}` });
  }
  // Pollen in der Saison, sonst Luftqualität
  const pol = pollenHoechst(pollen);
  const aqi = pollen?.current?.european_aqi;
  if (pol) {
    const stufe = ['', 'gering', 'mäßig', 'stark'][pol.stufe];
    const kurz = { Gräserpollen: 'Gräser', Birkenpollen: 'Birke', Erlenpollen: 'Erle', Beifußpollen: 'Beifuß', Ambrosiapollen: 'Ambrosia' };
    werte.push({ art: 'pollen', label: 'Pollenflug', wert: kurz[pol.name] || pol.name, einheit: '',
      oben: { text: stufe, ton: pol.stufe >= 3 ? 'alarm' : pol.stufe === 2 ? 'hi' : 'green' }, unten: 'heute' });
  } else if (aqi != null) {
    const [, text, ton] = AQI.find(([g]) => aqi < g);
    werte.push({ art: 'luft', label: 'Luftqualität', wert: text, einheit: '', oben: { text: 'EU-Index', ton: 'muted' }, unten: String(Math.round(aqi)) });
  }
  return werte.length ? werte[takt % werte.length] : null;
}

// ---------- DWD-Warnungen ----------

const SCHWERE = { minor: 1, moderate: 2, severe: 3, extreme: 4 };

function schoeneWorte(s) {
  // „STURMBÖEN“ -> „Sturmböen“, „FROST“ -> „Frost“
  return s.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

export function aktiveWarnungen(liste, jetzt) {
  if (!liste) return [];
  return liste
    .filter((a) => (!a.expires || new Date(a.expires) > jetzt) && new Date(a.onset) <= new Date(jetzt.getTime() + 36 * 3600e3))
    .sort((a, b) => (SCHWERE[b.severity] || 0) - (SCHWERE[a.severity] || 0) || new Date(a.onset) - new Date(b.onset));
}

function zeitraum(a, jetzt) {
  const von = new Date(a.onset), bis = a.expires ? new Date(a.expires) : null;
  const tagText = (d) => {
    const diff = Math.round((new Date(isoTag(d)) - new Date(isoTag(jetzt))) / 864e5);
    if (diff === 0) return 'heute';
    if (diff === 1) return 'morgen';
    return WOCHENTAG[d.getDay()];
  };
  const bisText = bis ? (isoTag(bis) === isoTag(von) || (von <= jetzt && isoTag(bis) === isoTag(jetzt)) ? `${bis.getHours()} Uhr` : `${tagText(bis)} ${bis.getHours()} Uhr`) : '';
  if (von <= jetzt) return bis ? `jetzt bis ${bisText}` : 'jetzt';
  const start = `${tagText(von)} ${von.getHours()}`;
  return bis ? `${start[0].toUpperCase()}${start.slice(1)} bis ${bisText}` : `${start[0].toUpperCase()}${start.slice(1)} Uhr`;
}

function warnText(a, jetzt) {
  let name = schoeneWorte(a.event || a.headline.replace(/^Amtliche (Unwetter)?warnung vor /i, ''));
  const kmh = [...(a.description || '').matchAll(/(\d{2,3})\s*km\/h/g)].map((m) => +m[1]);
  if (kmh.length) name += ` bis ${Math.max(...kmh)} km/h`;
  return `${name} · ${zeitraum(a, jetzt)}`;
}

const istSturmWarnung = (a) => /STURM|ORKAN/i.test(a.event || a.headline);
const istGlaetteWarnung = (a) => /GLÄTTE|GLATTEIS|GLAETTE/i.test(a.event || a.headline);

// ---------- Pegel ----------

function pegelAuswahl(pegel, fluss, jetzt) {
  if (!pegel?.data) return null;
  if (fluss === 'erft') {
    const liste = pegel.data.erft || [];
    // Neubrück bevorzugt; Glesch, wenn Neubrück gestört ist oder hängt
    const gut = liste.find((s) => !s.remark && !s.stuck && s.value != null);
    const s = gut || liste.find((x) => x.value != null);
    return s ? { ...s, stand: pegel.t, ersatz: s !== liste[0] } : null;
  }
  const s = pegel.data.nahe;
  return s && s.value != null ? { ...s, stand: pegel.t, ersatz: false } : null;
}

function pegelModell(s, jetzt) {
  if (!s) return null;
  const grenzen = s.info || s.mh || [];
  const stufe = grenzen.filter((g) => g != null && s.value >= g).length;
  // Trend: Vergleich mit dem Wert vor ca. 3 Stunden
  let trend = { pfeil: '→', text: 'gleich' };
  const serie = s.series || [];
  if (serie.length > 3) {
    const zielZeit = new Date(s.time).getTime() - 3 * 3600e3;
    let alt = serie[0];
    for (const p of serie) if (new Date(p[0]).getTime() <= zielZeit) alt = p;
    const d = s.value - alt[1];
    if (d >= 10) trend = { pfeil: '↗', text: 'steigt' };
    else if (d >= 2) trend = { pfeil: '↗', text: 'steigt leicht' };
    else if (d <= -10) trend = { pfeil: '↘', text: 'fällt' };
    else if (d <= -2) trend = { pfeil: '↘', text: 'fällt leicht' };
  }
  const datenZeit = new Date(s.time);
  const alt = jetzt - datenZeit > 3 * 3600e3;
  const stufenText = s.info
    ? ['Normal', 'Info-Stufe 1', 'Info-Stufe 2', 'Info-Stufe 3'][stufe]
    : ['Normal', 'Meldehöhe'][Math.min(stufe, 1)];
  return {
    name: s.name, wert: Math.round(s.value), stufe, stufenText, trend,
    grenze: grenzen[0], grenzeName: s.info ? 'Info-Stufe' : 'Meldehöhe',
    grenzen: grenzen.filter((g) => g != null), grenzNamen: s.info ? ['Info 1', 'Info 2', 'Info 3'] : ['Meldehöhe'],
    serie, alt, standText: alt ? `Stand ${fmtUhr(datenZeit)}${isoTag(datenZeit) !== isoTag(jetzt) ? ` (${datenZeit.getDate()}.${datenZeit.getMonth() + 1}.)` : ''}` : null,
    ersatz: s.ersatz,
  };
}

// ---------- Hauptfunktion ----------

export function baueModell({ ansicht, jetzt, wetter, wetterIdar, warnungen, warnungenIdar, pegel, pollen, normal, radar, rhein, abfall, rueckblick, takt: taktVorgabe }) {
  const ort = ansicht === 'idar' ? 'idar' : 'kapellen';
  const wRes = ort === 'idar' ? wetterIdar : wetter;
  const w = wRes?.data;
  if (!w) return { leer: true, ort };

  const h = stundenIndex(w, jetzt);
  const d = tagesIndex(w, jetzt);
  const jahreszeit = JAHRESZEIT[jetzt.getMonth() + 1];
  const sommer = jahreszeit === 'sommer';
  const cur = w.current;
  const sonnenaufgang = new Date(w.daily.sunrise[d]);
  const sonnenuntergang = new Date(w.daily.sunset[d]);
  const istTag = jetzt >= sonnenaufgang && jetzt < sonnenuntergang;

  // Warnungen
  const warnListe = aktiveWarnungen((ort === 'idar' ? warnungenIdar : warnungen)?.data, jetzt);
  const laufend = warnListe.filter((a) => new Date(a.onset) <= jetzt);
  const warnung = warnListe[0] ? {
    text: warnText(warnListe[0], jetzt),
    rot: (SCHWERE[warnListe[0].severity] || 1) >= 3 || (istSturmWarnung(warnListe[0]) && new Date(warnListe[0].onset) <= jetzt),
    weitere: warnListe.length - 1,
  } : null;

  // Böen der nächsten Stunden
  const boeen = w.hourly.wind_gusts_10m;
  const naechste8 = [];
  for (let k = h; k < h + 8 && k < boeen.length; k++) naechste8.push({ stunde: new Date(w.hourly.time[k]).getHours(), wert: boeen[k] });
  const maxBoe8 = Math.max(...naechste8.map((x) => x.wert));
  const windAlarm = ort === 'kapellen'
    && (laufend.some(istSturmWarnung) || (cur.wind_gusts_10m ?? 0) >= SCHWELLE.sturmBoeen);

  // Pegel
  const fluss = ort === 'idar' ? 'nahe' : 'erft';
  const pegelM = pegelModell(pegelAuswahl(pegel, fluss, jetzt), jetzt);
  const flutAlarm = ort === 'kapellen' && pegelM && !pegelM.alt && pegelM.stufe >= 1;

  // Design
  let thema;
  if (ort === 'idar') thema = 'idar';
  else if (windAlarm) thema = 'sturm';
  else if (!istTag) thema = 'nacht';
  else if (istNass(cur.weather_code) || (cur.precipitation ?? 0) > 0) thema = 'regen';
  else thema = 'hell';

  // „Jetzt“
  const nass = istNass(cur.weather_code) || (cur.precipitation ?? 0) > 0;
  let art = symbolArt(cur.weather_code, istTag, cur.temperature_2m);
  let text = beschreibung(cur.weather_code, istTag);
  if (REGEN.has(cur.weather_code) && ![56, 57, 66, 67].includes(cur.weather_code) && cur.temperature_2m <= 2) text = 'Schneeregen';
  if (windAlarm) { art = nass ? 'sturmregen' : 'wind'; text = nass ? 'Sturm und Regen' : 'Stürmisch'; }
  else if ((cur.wind_gusts_10m ?? 0) >= SCHWELLE.boeenGelb && !nass) { art = 'wind'; text = 'Windig'; }

  const hinweise = [];
  const add = (x) => { if (x && hinweise.length < 2) hinweise.push(x); };
  add(regenHinweis(w, h, ort));
  if (windAlarm) add(druckHinweis(w, h));
  if (ort === 'idar') {
    const kap = wetter?.data?.current?.temperature_2m;
    if (kap != null) {
      const diff = Math.round(cur.temperature_2m - kap);
      add(diff <= -1 ? { icon: 'pfeilRunter', ton: 'frost', text: `${-diff}° kälter als in Kapellen` }
        : diff >= 1 ? { icon: 'pfeilHoch', ton: 'hi', text: `${diff}° wärmer als in Kapellen` }
          : { icon: 'haken', ton: 'green', text: 'So warm wie in Kapellen' });
    }
  } else {
    if (sommer) { add(uvHinweis(w, d)); add(pollenHinweis(pollen?.data)); }
    if (jahreszeit === 'fruehling') { add(pollenHinweis(pollen?.data)); add(uvHinweis(w, d)); }
    add(normalHinweis(w, d, normal));
  }
  if (hinweise.length < 2) add({ icon: 'sonneKlein', ton: 'uv', text: 'Heute bleibt es trocken' });

  const spruch = spruchModell(w, d, h, laufend.some(istSturmWarnung));

  // Sonnenbogen
  const hellMin = Math.round((sonnenuntergang - sonnenaufgang) / 60000);
  const restMin = (sonnenuntergang - jetzt) / 60000;
  let bogenMitte;
  const abendglut = istTag && restMin > 0 && restMin <= 30;
  if (abendglut) bogenMitte = `Untergang in ${Math.max(1, Math.round(restMin))} Min.`;
  else if (istTag && restMin <= 45) bogenMitte = 'gleich dunkel';
  else if (!istTag && jetzt < sonnenaufgang && (sonnenaufgang - jetzt) / 60000 <= 60) bogenMitte = 'gleich hell';
  else bogenMitte = `${Math.floor(hellMin / 60)} Std. ${hellMin % 60} Min. hell`;
  const sonne = {
    auf: fmtUhr(sonnenaufgang), unter: fmtUhr(sonnenuntergang), mitte: bogenMitte,
    anteil: istTag ? (jetzt - sonnenaufgang) / (sonnenuntergang - sonnenaufgang) : null,
    abendglut,
  };

  // 5 Tage
  const tage = [];
  for (let k = d; k < d + 5 && k < w.daily.time.length; k++) {
    const datum = new Date(w.daily.time[k] + 'T12:00');
    const max = w.daily.temperature_2m_max[k], min = w.daily.temperature_2m_min[k];
    const regen = w.daily.precipitation_sum[k] ?? 0, schnee = w.daily.snowfall_sum[k] ?? 0;
    const boeMax = w.daily.wind_gusts_10m_max[k] ?? 0;
    const code = w.daily.weather_code[k];
    let plakette = null;
    if (boeMax >= SCHWELLE.sturmTag) plakette = 'sturm';
    else if (GEWITTER.has(code)) plakette = 'gewitter';
    else if (max >= SCHWELLE.hitze) plakette = 'hitze';
    else if (ort === 'idar' && min <= 0 && regen >= SCHWELLE.trockenMm) plakette = 'glaette';
    else if (schnee >= 1) plakette = 'schnee';
    else if (min < 0) plakette = 'frost';
    let niederschlag;
    if (schnee >= 1) niederschlag = { text: `${Math.round(schnee)} cm Schnee`, ton: 'snow' };
    else if (regen >= SCHWELLE.trockenMm) niederschlag = { text: `${Math.max(1, Math.round(regen))} mm`, ton: 'lo' };
    else niederschlag = { text: 'trocken', ton: 'muted' };
    tage.push({
      name: k === d ? 'Heute' : WOCHENTAG_KURZ[datum.getDay()],
      art: boeMax >= SCHWELLE.sturmTag ? 'wind' : symbolArt(code, true, (max + min) / 2),
      max, min, niederschlag, plakette,
    });
  }

  // Kacheln
  const kacheln = [];
  const details = {}; // große Ansicht, auch für gerade nicht sichtbare Wechselkacheln
  const wind = {
    jetzt: cur.wind_gusts_10m ?? 0,
    richtung: RICHTUNG[Math.round(((cur.wind_direction_10m ?? 0) % 360) / 45) % 8],
    ausblick: windAusblick(w, d, h, jetzt),
  };
  const solar = solarStufe(w.daily.shortwave_radiation_sum[d]);

  if (ort === 'idar') {
    kacheln.push({ typ: 'strasse', ...strassenModell(w, h, jetzt, laufend.some(istGlaetteWarnung) || warnListe.some(istGlaetteWarnung)) });
    kacheln.push({ typ: 'pegel', fluss: 'Nahe', pegel: pegelM });
    kacheln.push({ typ: 'wind', wind });
  } else if (windAlarm) {
    kacheln.push({ typ: 'sturm', boeen: naechste8, max: Math.max(maxBoe8, cur.wind_gusts_10m ?? 0) });
    kacheln.push({ typ: 'pegel', fluss: 'Erft', pegel: pegelM, alarm: flutAlarm });
  } else if (flutAlarm) {
    kacheln.push({ typ: 'flut', fluss: 'Erft', pegel: pegelM });
    kacheln.push({ typ: 'windsolar', wind, solar });
  } else {
    const garten = {
      winter: () => ({ typ: 'frost', ...frostModell(w, d, h, jetzt, 'winter') }),
      herbst: () => ({ typ: 'frost', ...frostModell(w, d, h, jetzt, 'herbst') }),
      fruehling: () => ({ typ: 'aussaat', ...aussaatModell(w, d, h, jetzt) }),
      sommer: () => ({ typ: 'giessen', ...giessModell(w, d, h) }),
    }[jahreszeit]();
    garten.zusatz = zusatzModell(w, h, pollen?.data, taktVorgabe ?? Math.floor(jetzt.getTime() / INTERVALL.zusatzWechsel));
    kacheln.push(garten);
    // Wechselnde Kacheln: alle 10 Minuten die nächste
    const takt = taktVorgabe ?? Math.floor(jetzt.getTime() / INTERVALL.kachelWechsel);
    const rheinM = rheinModell(rhein, jetzt);
    const fluesse = [{ typ: 'pegel', fluss: 'Erft', pegel: pegelM }];
    if (rheinM) fluesse.push({ typ: 'pegel', fluss: 'Rhein', pegel: rheinM });
    // Mittlere Kachel: Erft → Rhein → Rückblick
    const mitte = [...fluesse];
    const rueckM = rueckblickModell(rueckblick, jetzt);
    if (rueckM) mitte.push({ typ: 'rueckblick', ...rueckM });
    kacheln.push(mitte[takt % mitte.length]);
    const radarM = radarModell(radar, jetzt);
    const dritte = [
      ...(radarM ? [{ typ: 'radar', ...radarM }] : []),
      { typ: 'mond', ...mondModell(jetzt) },
    ];
    const abfallM = abfallModell(abfall, jetzt);
    if (abfallM) dritte.push({ typ: 'abfall', ...abfallM });
    for (const k of [...mitte, ...dritte]) details[kachelSchluessel(k)] = k;
    // Vorrang: Tonne raus (Vorabend/Morgen), dann Regen in der nächsten Stunde
    kacheln.push(abfallM?.jetztWichtig ? { typ: 'abfall', ...abfallM }
      : radarM?.bald ? { typ: 'radar', ...radarM } : dritte[takt % dritte.length]);
  }

  // Papa
  let stimmung, blase;
  const temp = cur.temperature_2m;
  if (windAlarm) { stimmung = 'erschrocken'; blase = 'Alles festbinden!'; }
  else if (flutAlarm) { stimmung = 'erschrocken'; blase = 'Die Erft ist hoch!'; }
  else if (temp <= 0 || SCHNEE.has(cur.weather_code)) { stimmung = 'frierend'; blase = ort === 'idar' ? "Brrr, da ist's kalt!" : "Brrr, ist das kalt!"; }
  else if (nass || hinweise[0]?.icon === 'tropfen') { stimmung = 'grummelig'; blase = 'Schirm nicht vergessen!'; }
  else if (istTag && (cur.weather_code <= 1)) {
    stimmung = 'strahlend';
    blase = (sommer || jahreszeit === 'fruehling') && temp >= 15 ? 'Ab in den Garten!' : jahreszeit === 'herbst' ? 'Schöner Herbsttag!' : 'Herrliches Wetter!';
  } else if (!istTag) { stimmung = 'heiter'; blase = jetzt.getHours() >= 18 ? 'Schönen Abend!' : 'Guten Morgen!'; }
  else { stimmung = 'heiter'; blase = 'Bleibt trocken heute.'; }
  // Feiertagsgruß – nicht bei Sturm- oder Hochwasser-Alarm
  const fest = !windAlarm && !flutAlarm ? festtag(jetzt) : null;
  if (fest) blase = fest.text;

  return {
    ort, thema, sommer, jahreszeit,
    titel: ort === 'idar' ? 'Idar-Oberstein' : 'Kapellen',
    datum: fmtDatum(jetzt),
    uhr: fmtUhr(jetzt),
    stand: wRes.alt ? `Stand ${fmtUhr(new Date(wRes.t))}` : null,
    papa: { stimmung, blase, fest: fest?.art || null },
    details: { ...Object.fromEntries(kacheln.map((k) => [kachelSchluessel(k), k])), ...details },
    warnung,
    jetzt: {
      art, temp: fmtTemp(cur.temperature_2m), text,
      unter: `Gefühlt ${fmtTemp(cur.apparent_temperature)} · heute ${fmtTemp(w.daily.temperature_2m_max[d])} / ${fmtTemp(w.daily.temperature_2m_min[d])}`,
      hinweise, sonne, spruch,
    },
    tage,
    kacheln,
    windAlarm, flutAlarm,
  };
}

// Kleines Modell für die Pille in der Kopfzeile (der andere Ort)
export function pillenModell(wRes, jetzt) {
  const w = wRes?.data;
  if (!w) return null;
  const d = tagesIndex(w, jetzt);
  const tag = jetzt >= new Date(w.daily.sunrise[d]) && jetzt < new Date(w.daily.sunset[d]);
  return { art: symbolArt(w.current.weather_code, tag, w.current.temperature_2m), temp: fmtTemp(w.current.temperature_2m) };
}

function windAusblick(w, d, h, jetzt) {
  // Höchste Böe im Rest des Tages oder morgen, je nachdem was mehr ist
  const boeen = w.hourly.wind_gusts_10m, zeiten = w.hourly.time;
  const heute = isoTag(jetzt);
  let restHeute = 0;
  for (let k = h + 1; k < zeiten.length && zeiten[k].startsWith(heute); k++) restHeute = Math.max(restHeute, boeen[k]);
  const morgen = w.daily.wind_gusts_10m_max[d + 1] ?? 0;
  if (morgen > restHeute) return { text: `Morgen bis ${fmtZahl(morgen)}`, wert: morgen };
  return { text: `Heute noch bis ${fmtZahl(restHeute)}`, wert: restHeute };
}

function solarStufe(mj) {
  // Globalstrahlung des Tages in MJ/m². Grobe Einteilung (Annahme), bis
  // kWp und Ausrichtung der Anlage bekannt sind.
  const v = mj ?? 0;
  if (v >= 18) return { text: 'Sehr guter Tag', kurz: 'sehr gut', anteil: Math.min(1, v / 28), ton: 'green' };
  if (v >= 10) return { text: 'Guter Tag', kurz: 'gut', anteil: v / 28, ton: 'green' };
  if (v >= 4) return { text: 'Mittlerer Tag', kurz: 'mittel', anteil: v / 28, ton: 'hi' };
  return { text: 'Schwacher Tag', kurz: 'schwach', anteil: Math.max(0.06, v / 28), ton: 'muted' };
}

function frostModell(w, d, h, jetzt, jahreszeit) {
  // Kommende Nacht: von jetzt bis morgen 10 Uhr
  const zeiten = w.hourly.time;
  const ende = new Date(jetzt); ende.setDate(ende.getDate() + (jetzt.getHours() >= 10 ? 1 : 0)); ende.setHours(10, 0, 0, 0);
  let bodenMin = Infinity, luftMin = Infinity, abBoden = null, abLuft = null;
  for (let k = h; k < zeiten.length && new Date(zeiten[k]) <= ende; k++) {
    const b = w.hourly.soil_temperature_0cm[k], l = w.hourly.temperature_2m[k];
    if (b != null) { bodenMin = Math.min(bodenMin, b); if (b < 0 && !abBoden) abBoden = zeiten[k]; }
    if (l != null) { luftMin = Math.min(luftMin, l); if (l < 0 && !abLuft) abLuft = zeiten[k]; }
  }
  const bilanz = wasserBilanz(w, d);
  const regenBald = (w.daily.precipitation_sum[d] ?? 0) + (w.daily.precipitation_sum[d + 1] ?? 0) >= 2;
  const genug = bilanz >= -5 || regenBald;
  const frostDa = bodenMin < 0 || luftMin < 0;
  // Fußzeile: im Herbst Hinweis auf Kübelpflanzen, sonst Wasserbilanz
  const fuss = jahreszeit === 'herbst' && luftMin < 0
    ? { ok: false, text: 'Kübel reinholen!' }
    : { ok: genug, text: genug ? 'Genug Regen' : 'Eher trocken' };
  if (frostDa) {
    const nachts = luftMin < 0 ? 'Nachtfrost' : 'Bodenfrost nachts';
    const ab = luftMin < 0 ? abLuft : abBoden;
    const titel = luftMin < 0 && bodenMin < 0 ? 'Nacht- und Bodenfrost' : nachts;
    return { wert: fmtTemp(Math.min(bodenMin, luftMin)), frost: true, titel, unter: new Date(ab) <= jetzt ? 'jetzt' : `ab ca. ${uhrText(ab)}`, fuss };
  }
  return { wert: fmtTemp(Math.min(bodenMin, luftMin)), frost: false, titel: 'Kein Frost', unter: 'tiefster Wert heute Nacht', fuss };
}

function wasserBilanz(w, d) {
  // Niederschlag minus Verdunstung (ET0) der letzten 7 vollen Tage
  let s = 0;
  for (let k = Math.max(0, d - 7); k < d; k++) s += (w.daily.precipitation_sum[k] ?? 0) - (w.daily.et0_fao_evapotranspiration[k] ?? 0);
  return s;
}

function giessModell(w, d, h) {
  const bilanz = wasserBilanz(w, d);
  const regenBald = (w.daily.precipitation_sum[d] ?? 0) + (w.daily.precipitation_sum[d + 1] ?? 0);
  const giessen = bilanz <= SCHWELLE.giessenBilanz && regenBald < 5;
  return {
    wert: `${bilanz > 0 ? '+' : ''}${fmtZahl(bilanz)}`,
    trocken: bilanz < -5,
    titel: bilanz < -5 ? 'zu trocken (7 Tage)' : bilanz > 5 ? 'gut nass (7 Tage)' : 'ausgeglichen (7 Tage)',
    boden: w.hourly.soil_temperature_6cm[h],
    giessen,
    regenBald,
  };
}

function strassenModell(w, h, jetzt, dwdGlaette) {
  const zeiten = w.hourly.time;
  let ab = null, bodenMin = Infinity;
  for (let k = h; k < h + 24 && k < zeiten.length; k++) {
    const b = w.hourly.soil_temperature_0cm[k];
    bodenMin = Math.min(bodenMin, b);
    let nass = false;
    for (let j = Math.max(0, k - 3); j <= k; j++) if ((w.hourly.precipitation[j] ?? 0) >= 0.1 || (w.hourly.snowfall[j] ?? 0) > 0) nass = true;
    if (b <= 0.5 && nass && !ab) ab = zeiten[k];
  }
  const boden = w.hourly.soil_temperature_0cm[h];
  if (dwdGlaette || ab) {
    const wann = ab ? (new Date(ab) <= jetzt ? 'jetzt' : `ab ca. ${uhrText(ab)}`) : 'laut DWD';
    return { wert: 'Glatt', ton: 'hi', unter: wann, boden, rat: 'Besuch lieber tagsüber' };
  }
  if (bodenMin <= 0) return { wert: 'Vorsicht', ton: 'hi', unter: 'Reifglätte möglich', boden, rat: 'Morgens vorsichtig fahren' };
  return { wert: 'Frei', ton: 'green', unter: 'keine Glätte erwartet', boden, rat: 'Gute Fahrt!' };
}

function aussaatModell(w, d, h, jetzt) {
  // Frühling: Spätfrost in der kommenden Nacht? Sonst: Boden warm genug zum Säen?
  const frost = frostModell(w, d, h, jetzt, 'fruehling');
  const boden = w.hourly.soil_temperature_6cm[h];
  if (frost.frost) {
    return { spaetfrost: true, wert: frost.wert, titel: 'Spätfrost nachts', unter: frost.unter, fuss: { ok: false, text: 'Blüten schützen!' } };
  }
  const warm = boden != null && boden >= SCHWELLE.aussaatBoden;
  return {
    spaetfrost: false,
    wert: boden != null ? `${fmtZahl(boden)}°` : '–',
    titel: 'Boden (6 cm)',
    unter: `Nacht: tiefstens ${frost.wert}`,
    fuss: { ok: warm, text: warm ? 'Gut zum Säen' : 'Zu kalt zum Säen' },
  };
}

// ---------- Rheinischer Spruch zur Wetterlage ----------
// Belegte Sprüche (Quellen im README). Die erste zutreffende Lage gewinnt;
// an normalen Tagen gibt es keinen Spruch.

// Belegte rheinische Sprüche je Wetterlage (Quellen im README). Mehrere = wechseln bei jedem Tipp.
export const SPRUECHE = {
  sturm: ['„Wat fott es, es fott.“', '„Et hätt noch immer joot jejange.“'],
  plaestert: ['„Et plästert!“', '„Dat me Säcke op de Ledder kann wäsche!“'],
  hitze: ['„Maach et joot, ävver nit esu off.“'],
  schnee: ['„Et kütt, wie et kütt.“'],
  dauerregen: ['„Wat wellste maache?“', '„Et is am dröppeln dran.“'],
  niesel: ['„Wenn et nit rähnt, dann dröppelt et.“', '„Et is am dröppeln.“'],
  bezieht: ['„Et bezieht sich.“'],
  frost: ['„Heut is es aber wieder biestich kalt.“', '„Et es, wie et es.“'],
  uselich: ['„Uselich!“'],
  wechsel: ['„Et bliev nix, wie et wor.“', '„Et gibt ander Wetter.“'],
  sonne: ['„Drinkste eine met?“'],
  normal: ['„Et kütt, wie et kütt.“'],
};

export function spruchModell(w, d, h, sturmWarnung) {
  const cur = w.current;
  const regenStunde = w.hourly.precipitation[h] ?? 0;
  const regenBald = [1, 2, 3].reduce((s, i) => s + (w.hourly.precipitation[h + i] ?? 0), 0);
  const regenHeute = w.daily.precipitation_sum[d] ?? 0;
  const maxHeute = w.daily.temperature_2m_max[d];
  const maxMorgen = w.daily.temperature_2m_max[d + 1];
  const nass = REGEN.has(cur.weather_code) || (cur.precipitation ?? 0) > 0;
  const schnee = SCHNEE.has(cur.weather_code);
  const regel = [
    ['sturm', sturmWarnung || (cur.wind_gusts_10m ?? 0) >= SCHWELLE.sturmBoeen],
    ['plaestert', !schnee && regenStunde >= SCHWELLE.starkregen],
    ['hitze', maxHeute >= SCHWELLE.hitze],
    ['schnee', schnee],
    ['dauerregen', nass && regenHeute >= SCHWELLE.dauerregen],
    ['niesel', nass && regenStunde < 1],
    ['bezieht', !nass && regenBald >= 0.5],
    ['frost', cur.temperature_2m <= 0],
    ['uselich', !nass && [3, 45, 48].includes(cur.weather_code) && cur.temperature_2m < SCHWELLE.uselich],
    ['wechsel', maxMorgen != null && Math.abs(maxMorgen - maxHeute) >= SCHWELLE.umschwung],
    ['sonne', !nass && [0, 1].includes(cur.weather_code) && w.current.is_day !== 0],
  ];
  const treffer = regel.find(([, ja]) => ja);
  const bild = treffer ? treffer[0] : 'normal';
  return { bild, texte: SPRUECHE[bild] };
}

// ---------- Rheinpegel ----------

export function rheinModell(res, jetzt) {
  const r = res?.data;
  if (!r?.werte?.length) return null;
  const [zeit, wert] = r.werte[r.werte.length - 1];
  const marken = [r.kenn.M_I, r.kenn.M_II].filter((x) => x != null);
  const stufe = marken.filter((m) => wert >= m).length;
  const ziel = new Date(zeit).getTime() - 6 * 3600e3;
  let alt = r.werte[0];
  for (const p of r.werte) if (new Date(p[0]).getTime() <= ziel) alt = p;
  const d = wert - alt[1];
  const trend = d >= 20 ? { pfeil: '↗', text: 'steigt' } : d >= 5 ? { pfeil: '↗', text: 'steigt leicht' }
    : d <= -20 ? { pfeil: '↘', text: 'fällt' } : d <= -5 ? { pfeil: '↘', text: 'fällt leicht' } : { pfeil: '→', text: 'gleich' };
  const datenZeit = new Date(zeit);
  const veraltet = jetzt - datenZeit > 3 * 3600e3;
  return {
    name: RHEIN.name, wert: Math.round(wert), stufe: Math.min(stufe, 2), trend,
    stufenText: ['Normal', 'Hochwassermarke I', 'Hochwassermarke II'][Math.min(stufe, 2)],
    grenze: marken[0], grenzeName: 'Marke I',
    alt: veraltet, standText: veraltet ? `Stand ${fmtUhr(datenZeit)}` : `Pegel ${RHEIN.name}`,
    ersatz: false, serie: r.werte, grenzen: marken, grenzNamen: ['Marke I', 'Marke II'],
  };
}

// ---------- Regenradar ----------
// Schwelle: ab 0,02 mm je 5 Minuten zählt es als Regen (Messrauschen raus).

const RADAR_REGEN = 2;
const RADAR_NAH = 2; // Rasterzellen (km) um Kapellen

export function radarModell(res, jetzt) {
  const r = res?.data;
  if (!r?.bilder?.length) return null;
  const t0 = jetzt.getTime();
  const bilder = r.bilder.map((b) => ({ ...b, ms: new Date(b.t).getTime() }));
  const ab = bilder.filter((b) => b.ms >= t0 - 5 * 60e3);
  if (!ab.length) return null;
  const cx = Math.round(r.pos.x), cy = Math.round(r.pos.y);
  const nah = (g) => {
    let m = 0;
    for (let y = cy - RADAR_NAH; y <= cy + RADAR_NAH; y++) for (let x = cx - RADAR_NAH; x <= cx + RADAR_NAH; x++) m = Math.max(m, g[y]?.[x] ?? 0);
    return m;
  };
  const ende = ab[ab.length - 1];
  const regnet = nah(ab[0].g) >= RADAR_REGEN;
  let text, unter, bald = false;
  if (regnet) {
    const trocken = ab.find((b) => nah(b.g) < RADAR_REGEN);
    text = 'Es regnet';
    unter = trocken ? `Pause ab ca. ${fmtUhr(new Date(trocken.ms))}` : `bis mind. ${fmtUhr(new Date(ende.ms))}`;
  } else {
    const kommt = ab.find((b) => nah(b.g) >= RADAR_REGEN);
    if (kommt) {
      const min = Math.max(5, Math.round((kommt.ms - t0) / 60e3 / 5) * 5);
      text = 'Regen kommt';
      unter = `in ca. ${min} Min. (${fmtUhr(new Date(kommt.ms))})`;
      bald = min <= 60;
    } else {
      text = 'Kein Regen';
      unter = `in Sicht bis ${fmtUhr(new Date(ende.ms))}`;
    }
  }
  return { text, unter, bald, regnet, karte: ab[0].g, pos: r.pos, alt: res.alt };
}

// ---------- Mond (berechnet) ----------
// Mittlerer synodischer Monat; Referenz-Neumond 6.1.2000 18:14 UTC.
// Genauigkeit: etwa ein halber Tag.

const SYNODISCH = 29.530588853;
const NEUMOND_REF = Date.UTC(2000, 0, 6, 18, 14);
const MOND_NAMEN = ['Neumond', 'Zunehmende Sichel', 'Erstes Viertel', 'Zunehmender Mond', 'Vollmond', 'Abnehmender Mond', 'Letztes Viertel', 'Abnehmende Sichel'];

export function mondModell(jetzt) {
  const tage = (jetzt.getTime() - NEUMOND_REF) / 864e5;
  const alter = ((tage % SYNODISCH) + SYNODISCH) % SYNODISCH;
  const anteil = alter / SYNODISCH;
  const beleuchtet = (1 - Math.cos(2 * Math.PI * anteil)) / 2;
  const name = MOND_NAMEN[Math.floor(anteil * 8 + 0.5) % 8];
  const bisVoll = ((0.5 - anteil + 1) % 1) * SYNODISCH;
  const bisNeu = (1 - anteil) * SYNODISCH;
  const datum = (d) => { const x = new Date(jetzt.getTime() + d * 864e5); return `${WOCHENTAG_KURZ[x.getDay()]}, ${x.getDate()}.${x.getMonth() + 1}.`; };
  const naechstes = bisVoll < bisNeu
    ? (bisVoll < 0.5 ? 'Heute Vollmond' : `Vollmond ${datum(bisVoll)}`)
    : (bisNeu < 0.5 ? 'Heute Neumond' : `Neumond ${datum(bisNeu)}`);
  return { anteil, beleuchtet, name, prozent: Math.round(beleuchtet * 100), naechstes };
}

// ---------- Müllabfuhr ----------
// Termine aus data/abfall.json. Wichtig ab 14 Uhr am Vortag bis 10 Uhr am Abfuhrtag.

export const ABFALL_NAME = {
  rest: 'Restmüll', bio: 'Biotonne', papier: 'Papier', gelb: 'Gelbe Tonne',
  baum: 'Weihnachtsbaum', schadstoff: 'Schadstoffmobil',
};
const ABFALL_REIHE = ['rest', 'bio', 'papier', 'gelb', 'baum', 'schadstoff'];

export function abfallModell(res, jetzt) {
  const a = res?.data;
  if (!a?.termine?.length) return null;
  const heute = isoTag(jetzt);
  // Nur zeigen, solange der Kalender den heutigen Tag abdeckt
  if (heute < a.gueltig[0] || heute > a.gueltig[1]) return null;
  const morgenD = new Date(jetzt); morgenD.setDate(morgenD.getDate() + 1);
  const morgen = isoTag(morgenD);
  const std = jetzt.getHours();
  const am = (tag) => a.termine.filter((t) => t.datum === tag).map((t) => t.art)
    .sort((x, y) => ABFALL_REIHE.indexOf(x) - ABFALL_REIHE.indexOf(y));
  let wann, arten, jetztWichtig = false;
  if (std < 10 && am(heute).length) { wann = 'Heute'; arten = am(heute); jetztWichtig = true; }
  else if (std >= 14 && am(morgen).length) { wann = 'Morgen'; arten = am(morgen); jetztWichtig = true; }
  else {
    const naechster = a.termine.find((t) => t.datum > heute || (t.datum === heute && std < 10));
    if (!naechster) return null;
    arten = am(naechster.datum);
    const d = new Date(naechster.datum + 'T12:00');
    wann = naechster.datum === heute ? 'Heute' : naechster.datum === morgen ? 'Morgen'
      : `${WOCHENTAG_KURZ[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`;
  }
  // Für die große Ansicht: die nächsten Abfuhrtage
  const tageListe = [...new Set(a.termine.filter((t) => t.datum >= heute).map((t) => t.datum))].slice(0, 8);
  const naechste = tageListe.map((tag) => {
    const d = new Date(tag + 'T12:00');
    return { text: tag === heute ? 'Heute' : tag === morgen ? 'Morgen' : `${WOCHENTAG_KURZ[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`, arten: am(tag), namen: am(tag).map((x) => ABFALL_NAME[x]) };
  });
  return {
    wann, jetztWichtig, arten, naechste,
    namen: arten.map((x) => ABFALL_NAME[x]),
    hinweis: arten.includes('schadstoff') ? a.schadstoffOrt : (jetztWichtig && wann === 'Morgen' ? 'Heute Abend rausstellen' : null),
  };
}
