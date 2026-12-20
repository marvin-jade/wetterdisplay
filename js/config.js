// Feste Einstellungen der Wetterseite.
// Alles, was sich ändern kann (Orte, Schwellen, Intervalle), steht hier.

export const ORTE = {
  kapellen: {
    name: 'Kapellen',
    lat: 51.128,
    lon: 6.623, // Open-Meteo Geocoding: Kapellen, Grevenbroich
    dwdKreis: '105162000', // Rhein-Kreis Neuss (Ersatzquelle warnings.json)
  },
  idar: {
    name: 'Idar-Oberstein',
    lat: 49.714,
    lon: 7.308,
    dwdKreis: '107134000', // Landkreis Birkenfeld
  },
};

export const INTERVALL = {
  wetter: 10 * 60 * 1000, // Open-Meteo
  warnungen: 5 * 60 * 1000, // DWD über Bright Sky
  pegel: 15 * 60 * 1000, // data/pegel.json (von der GitHub Action)
  pollen: 60 * 60 * 1000,
  versionCheck: 30 * 60 * 1000, // neue Version der Seite? -> neu laden
  neuLaden: 6 * 60 * 60 * 1000, // Seite spätestens alle 6 Std. neu laden
  idarZurueck: 2 * 60 * 1000, // Idar-Ansicht: nach 2 Min. zurück
};

// Ab wann Daten als „alt“ gelten und mit „Stand: …“ markiert werden
export const ALT_NACH = {
  wetter: 35 * 60 * 1000,
  pegel: 2 * 60 * 60 * 1000,
};

// Sommer-Kacheln (Gießen, UV, Pollen) in diesen Monaten (1 = Januar)
export const SOMMER_MONATE = [5, 6, 7, 8, 9];

export const SCHWELLE = {
  sturmBoeen: 75, // km/h: ab hier Alarm-Modus Wind (auch ohne DWD-Warnung)
  sturmTag: 65, // km/h Tageshöchstböe: Plakette „Sturm“ (DWD: Sturmböen ab Bft 8)
  boeenGelb: 60, // km/h: Böen-Zahl wird orange
  hitze: 30, // °C Tageshöchstwert: Plakette „Hitze“
  trockenMm: 0.5, // mm/Tag: darunter „trocken“
  giessenBilanz: -10, // mm Wasserbilanz 7 Tage: darunter „Abends gießen“
};
