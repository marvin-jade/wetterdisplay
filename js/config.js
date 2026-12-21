// Feste Einstellungen der Wetterseite.
// Alles, was sich ändern kann (Orte, Schwellen, Intervalle), steht hier.

// Rheinpegel (PEGELONLINE der WSV)
export const RHEIN = { station: 'DÜSSELDORF', name: 'Düsseldorf' };

// Regenradar: Umkreis in Metern um Kapellen
export const RADAR_UMKREIS = 15000;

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

// Papas Gruß an Weiberfastnacht, Rosenmontag und am 11.11.
export const KARNEVAL_RUF = 'Alaaf!';

// Fotos aus Ordnern auf dem Tablet (nur Fully Kiosk PLUS, siehe js/ordner.js)
export const FOTO_ORDNER = {
  basis: '/storage/emulated/0/Pictures/Wetterdisplay',
  opa: 'Opa', // Papas Gesicht oben
  nachmittag: 'Nachmittag', // Fotomodus: Tippen auf die 5-Tage-Kurve
  wechsel: 60 * 1000, // im Fotomodus nächstes Foto nach 1 Minute
  gesichtWechsel: 60 * 60 * 1000, // mehrere Fotos je Stimmung: stündlich wechseln
  neuEinlesen: 30 * 60 * 1000, // Ordner neu einlesen
};

export const INTERVALL = {
  wetter: 10 * 60 * 1000, // Open-Meteo
  warnungen: 5 * 60 * 1000, // DWD über Bright Sky
  pegel: 15 * 60 * 1000, // data/pegel.json (von der GitHub Action)
  pollen: 60 * 60 * 1000,
  radar: 5 * 60 * 1000, // DWD-Radar über Bright Sky
  rhein: 15 * 60 * 1000, // PEGELONLINE Düsseldorf
  kachelWechsel: 10 * 60 * 1000, // wechselnde Kacheln
  zusatzWechsel: 15 * 60 * 1000, // kleine Kachel unter dem Garten
  abfall: 6 * 60 * 60 * 1000, // data/abfall.json (feste Termine)
  versionCheck: 30 * 60 * 1000, // neue Version der Seite? -> neu laden
  neuLaden: 6 * 60 * 60 * 1000, // Seite spätestens alle 6 Std. neu laden
  idarZurueck: 3 * 60 * 1000, // Idar-Ansicht: nach 3 Min. zurück
};

// Ab wann Daten als „alt“ gelten und mit „Stand: …“ markiert werden
export const ALT_NACH = {
  wetter: 35 * 60 * 1000,
  pegel: 2 * 60 * 60 * 1000,
};

// Jahreszeit je Monat (meteorologisch). Bestimmt Kacheln, Hinweise und Farben.
export const JAHRESZEIT = {
  1: 'winter', 2: 'winter', 3: 'fruehling', 4: 'fruehling', 5: 'fruehling', 6: 'sommer',
  7: 'sommer', 8: 'sommer', 9: 'herbst', 10: 'herbst', 11: 'herbst', 12: 'winter',
};

export const SCHWELLE = {
  sturmBoeen: 75, // km/h: ab hier Alarm-Modus Wind (auch ohne DWD-Warnung)
  sturmTag: 65, // km/h Tageshöchstböe: Plakette „Sturm“ (DWD: Sturmböen ab Bft 8)
  boeenGelb: 60, // km/h: Böen-Zahl wird orange
  hitze: 30, // °C Tageshöchstwert: Plakette „Hitze“
  starkregen: 4, // mm in der aktuellen Stunde: Spruch „Et plästert!“
  dauerregen: 10, // mm am Tag bei Regen jetzt: Spruch „Wat wellste maache?“
  uselich: 6, // °C, bedeckt/Nebel ohne Regen: Spruch „Uselich!“
  umschwung: 8, // Grad Unterschied Höchstwert heute/morgen: Spruch „Et bliev nix, wie et wor.“
  trockenMm: 0.5, // mm/Tag: darunter „trocken“
  giessenBilanz: -10,
  aussaatBoden: 10, // °C Bodentemperatur (6 cm): ab hier „warm genug zum Säen“ // mm Wasserbilanz 7 Tage: darunter „Abends gießen“
};
