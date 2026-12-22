// Datenabruf mit Zwischenspeicher: Fällt eine Quelle aus, liefern wir die
// letzten guten Werte weiter (mit Zeitstempel für „Stand: …“).

import { ORTE, RHEIN, RADAR_UMKREIS } from './config.js';

const PREFIX = 'wd1:';

function lesen(key) {
  try { return JSON.parse(localStorage.getItem(PREFIX + key)); } catch { return null; }
}
function schreiben(key, data) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify({ t: Date.now(), data })); } catch { /* Speicher voll: egal */ }
}

async function holeJson(url, { timeout = 20000, text = false } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return text ? await r.text() : await r.json();
  } finally {
    clearTimeout(timer);
  }
}

// Liefert { data, t, alt } – alt=true, wenn aus dem Speicher statt frisch.
export async function mitCache(key, laden) {
  try {
    const data = await laden();
    schreiben(key, data);
    return { data, t: Date.now(), alt: false };
  } catch (err) {
    console.warn('Quelle ausgefallen:', key, err);
    const c = lesen(key);
    if (c) return { data: c.data, t: c.t, alt: true };
    return { data: null, t: 0, alt: true, fehler: String(err) };
  }
}

export function ausCache(key) {
  const c = lesen(key);
  return c ? { data: c.data, t: c.t, alt: true } : null;
}

// ---------- Open-Meteo ----------

const CURRENT = 'temperature_2m,apparent_temperature,weather_code,is_day,precipitation,snowfall,wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure,pressure_msl,relative_humidity_2m,dew_point_2m';
const HOURLY = 'temperature_2m,precipitation,precipitation_probability,snowfall,weather_code,wind_gusts_10m,surface_pressure,pressure_msl,soil_temperature_0cm,soil_temperature_6cm,uv_index';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max,wind_direction_10m_dominant,sunrise,sunset,daylight_duration,uv_index_max,et0_fao_evapotranspiration,shortwave_radiation_sum';

export function wetterUrl(ort) {
  const { lat, lon } = ORTE[ort];
  return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + `&current=${CURRENT}&hourly=${HOURLY}&daily=${DAILY}`
    + '&past_days=7&forecast_days=7&timezone=Europe%2FBerlin&wind_speed_unit=kmh';
}

export const holeWetter = (ort) => mitCache('wetter:' + ort, () => holeJson(wetterUrl(ort)));

export function holePollen() {
  const { lat, lon } = ORTE.kapellen;
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}`
    + '&current=european_aqi&hourly=alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen&forecast_days=1&timezone=Europe%2FBerlin';
  return mitCache('pollen', () => holeJson(url));
}

// Wetter-Rückblick: Höchst-/Tiefstwert und Niederschlag je Kalendertag seit 1940
// (ERA5 über das Open-Meteo-Archiv, Modellwerte für Kapellen, keine Messstation).
// Einmal im Jahr laden; gespeichert als { jahr0, tage: { 'MM-TT': [[max, min, regen], …] } }.
export async function holeRueckblick() {
  const jetztJahr = new Date().getFullYear();
  const c = lesen('rueckblick');
  if (c && c.data?.bis === jetztJahr - 1) return c.data;
  const { lat, lon } = ORTE.kapellen;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}`
    + `&start_date=1940-01-01&end_date=${jetztJahr - 1}-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FBerlin`;
  try {
    const j = await holeJson(url, { timeout: 90000 });
    const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
    const tage = {};
    j.daily.time.forEach((d, i) => {
      const md = d.slice(5);
      (tage[md] ||= []).push([Number(d.slice(0, 4)), r1(j.daily.temperature_2m_max[i]), r1(j.daily.temperature_2m_min[i]), r1(j.daily.precipitation_sum[i])]);
    });
    const data = { von: 1940, bis: jetztJahr - 1, tage };
    schreiben('rueckblick', data);
    return data;
  } catch (err) {
    console.warn('Rückblick nicht ladbar', err);
    return c ? c.data : null;
  }
}

// Langjähriges Mittel (ERA5, 1991–2020) der Tagesmitteltemperatur je Kalendertag,
// geglättet über ±7 Tage. Wird einmal geladen und ein Jahr lang behalten.
export async function holeNormalwerte() {
  const c = lesen('normal');
  if (c && Date.now() - c.t < 365 * 24 * 3600 * 1000) return c.data;
  const { lat, lon } = ORTE.kapellen;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}`
    + '&start_date=1991-01-01&end_date=2020-12-31&daily=temperature_2m_mean&timezone=Europe%2FBerlin';
  try {
    const j = await holeJson(url, { timeout: 60000 });
    const summe = new Array(366).fill(0), anzahl = new Array(366).fill(0);
    j.daily.time.forEach((d, i) => {
      const v = j.daily.temperature_2m_mean[i];
      if (v == null) return;
      const k = tagIndex(d);
      summe[k] += v; anzahl[k]++;
    });
    const roh = summe.map((s, k) => (anzahl[k] ? s / anzahl[k] : null));
    const glatt = roh.map((_, k) => {
      let s = 0, n = 0;
      for (let d = -7; d <= 7; d++) {
        const v = roh[(k + d + 366) % 366];
        if (v != null) { s += v; n++; }
      }
      return n ? Math.round((s / n) * 10) / 10 : null;
    });
    schreiben('normal', glatt);
    return glatt;
  } catch (err) {
    console.warn('Normalwerte nicht ladbar', err);
    return c ? c.data : null;
  }
}

// Index 0..365 nach Monat/Tag (29. Feb. hat einen eigenen Platz)
export function tagIndex(isoDatum) {
  const m = +isoDatum.slice(5, 7), d = +isoDatum.slice(8, 10);
  const vorher = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  return vorher[m - 1] + d - 1;
}

// ---------- DWD-Warnungen ----------
// Hauptquelle: Bright Sky (api.brightsky.dev), Gemeinde-genau, CORS erlaubt.
// Ersatz: DWD warnings.json (Kreis-genau, JSONP).

export function holeWarnungen(ort) {
  const { lat, lon, dwdKreis } = ORTE[ort];
  return mitCache('warn:' + ort, async () => {
    try {
      const j = await holeJson(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}&tz=Europe/Berlin`);
      return (j.alerts || []).map((a) => ({
        event: a.event_de || '',
        headline: a.headline_de || '',
        description: a.description_de || '',
        severity: a.severity || 'minor', // minor | moderate | severe | extreme
        onset: a.onset,
        expires: a.expires,
      }));
    } catch (err) {
      console.warn('Bright Sky ausgefallen, nehme DWD warnings.json', err);
      const txt = await holeJson('https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json', { text: true });
      const j = JSON.parse(txt.replace(/^[^(]*\(/, '').replace(/\);?\s*$/, ''));
      const stufen = ['minor', 'minor', 'moderate', 'severe', 'extreme'];
      return [...(j.warnings?.[dwdKreis] || []), ...(j.vorabInformation?.[dwdKreis] || [])].map((w) => ({
        event: w.event || '',
        headline: w.headline || '',
        description: w.description || '',
        severity: stufen[Math.min(4, Math.max(1, w.level - 1))] || 'minor',
        onset: new Date(w.start).toISOString(),
        expires: w.end ? new Date(w.end).toISOString() : null,
      }));
    }
  });
}

// ---------- Pegel (von der GitHub Action erzeugt, gleiche Herkunft) ----------

export const holePegel = () => mitCache('pegel', () => holeJson('data/pegel.json?t=' + Date.now()));

export async function holeVersion() {
  try {
    const j = await holeJson('version.json?t=' + Date.now());
    return j.version || null;
  } catch { return null; }
}

// ---------- Regenradar (DWD über Bright Sky) ----------
// precipitation_5 = Niederschlag in 0,01 mm je 5 Minuten, 1-km-Raster.
// Enthält die letzten Messungen und die Vorhersage für die nächsten Stunden.

export const holeRadar = () => mitCache('radar', async () => {
  const o = ORTE.kapellen;
  const j = await holeJson(`https://api.brightsky.dev/radar?lat=${o.lat}&lon=${o.lon}&distance=${RADAR_UMKREIS}&format=plain`);
  return {
    pos: j.latlon_position,
    bilder: j.radar.map((r) => ({ t: r.timestamp, g: r.precipitation_5 })),
  };
});

// Großes Radar (Film): 40 km Umkreis, nur bei Bedarf geladen (ca. 0,5 MB).
// Bright Sky liefert etwa 1 Stunde Rückblick und 1 Stunde Vorhersage in 5-Minuten-Schritten.
export async function holeRadarFilm() {
  const o = ORTE.kapellen;
  const j = await holeJson(`https://api.brightsky.dev/radar?lat=${o.lat}&lon=${o.lon}&distance=40000&format=plain`, { timeout: 30000 });
  return { pos: j.latlon_position, bilder: j.radar.map((r) => ({ t: r.timestamp, g: r.precipitation_5 })) };
}

// ---------- Rheinpegel (PEGELONLINE) ----------

const PEGELONLINE = 'https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations/';

export const holeRhein = () => mitCache('rhein', async () => {
  const st = encodeURIComponent(RHEIN.station);
  const [info, werte] = await Promise.all([
    holeJson(`${PEGELONLINE}${st}.json?includeTimeseries=true&includeCharacteristicValues=true`),
    holeJson(`${PEGELONLINE}${st}/W/measurements.json?start=P7D`),
  ]);
  const w = info.timeseries.find((t) => t.shortname === 'W');
  const kenn = Object.fromEntries((w?.characteristicValues || []).map((c) => [c.shortname, c.value]));
  return { kenn, werte: werte.map((m) => [m.timestamp, m.value]) };
});

// ---------- Müllabfuhr (aus dem Abfallkalender-PDF übertragen) ----------

export const holeAbfall = () => mitCache('abfall', () => holeJson('data/abfall.json?t=' + Math.floor(Date.now() / 3600e3)));
