// Demo-Daten für die vier abgestimmten Entwürfe (und Nacht/Hochwasser).
// Aufruf: index.html?demo=winter | sommer | sturm | idar | nacht | flut
// Die Werte sind Beispielwerte wie in den Entwürfen, keine echten Daten.

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isoH = (d) => `${iso(d)}T${pad(d.getHours())}:00`;

function tag(max, min, code, regen = 0, extra = {}) {
  return { max, min, code, regen, schnee: 0, boe: 30, uv: 1, et0: 0.4, rad: 2.5, ...extra };
}

function wetterDaten(s) {
  const heute = new Date(s.jetzt); heute.setHours(0, 0, 0, 0);
  const start = new Date(heute); start.setDate(start.getDate() - 7);
  const tage = [...s.vergangen, ...s.tage, ...s.tage.slice(-2)];
  const daily = {
    time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [], snowfall_sum: [],
    wind_gusts_10m_max: [], wind_direction_10m_dominant: [], sunrise: [], sunset: [], daylight_duration: [], uv_index_max: [],
    et0_fao_evapotranspiration: [], shortwave_radiation_sum: [],
  };
  const hourly = {
    time: [], temperature_2m: [], precipitation: [], precipitation_probability: [], snowfall: [], weather_code: [],
    wind_gusts_10m: [], surface_pressure: [], pressure_msl: [], soil_temperature_0cm: [], soil_temperature_6cm: [], uv_index: [],
  };
  tage.forEach((t, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    const [auf, unter] = s.sonne;
    daily.time.push(iso(d));
    daily.weather_code.push(t.code);
    daily.temperature_2m_max.push(t.max);
    daily.temperature_2m_min.push(t.min);
    daily.precipitation_sum.push(t.regen);
    daily.snowfall_sum.push(t.schnee);
    daily.wind_gusts_10m_max.push(t.boe);
    daily.wind_direction_10m_dominant.push(225);
    daily.sunrise.push(`${iso(d)}T${auf}`);
    daily.sunset.push(`${iso(d)}T${unter}`);
    daily.daylight_duration.push(0);
    daily.uv_index_max.push(t.uv);
    daily.et0_fao_evapotranspiration.push(t.et0);
    daily.shortwave_radiation_sum.push(t.rad);
    const istHeute = i === 7;
    for (let h = 0; h < 24; h++) {
      const z = new Date(d); z.setHours(h);
      // Temperaturgang: Tiefstwert um 6 Uhr, Höchstwert um 15 Uhr
      const f = h < 6 ? (6 - h) / 15 : h <= 15 ? (h - 6) / 9 : 1 - (h - 15) / 15;
      const temp = t.min + (t.max - t.min) * (0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, f))));
      const regenStd = istHeute && s.regenStunden ? s.regenStunden : [8, 18];
      const nass = t.regen > 0 && h >= regenStd[0] && h < regenStd[1];
      hourly.time.push(isoH(z));
      hourly.temperature_2m.push(Math.round(temp * 10) / 10);
      hourly.precipitation.push(nass ? Math.round((t.regen / (regenStd[1] - regenStd[0])) * 10) / 10 || 0.1 : 0);
      hourly.precipitation_probability.push(nass ? 80 : 10);
      hourly.snowfall.push(nass && t.schnee > 0 ? 0.5 : 0);
      hourly.weather_code.push(nass ? t.code : Math.min(t.code, 3));
      const boe = istHeute && s.boeenHeute?.[h] != null ? s.boeenHeute[h] : Math.round(t.boe * (0.55 + 0.45 * Math.sin(Math.PI * Math.max(0, h - 4) / 20)));
      hourly.wind_gusts_10m.push(boe);
      hourly.surface_pressure.push(1012 - (istHeute && s.druckFall ? Math.max(0, h - 8) * 1.4 : 0));
      hourly.pressure_msl.push(Math.round((s.druck ?? 1018) - (istHeute ? (s.druckFall ? Math.max(0, h - 8) * 1.4 : (s.druckTrend ?? -0.6) * (24 - h)) : 0)));
      const bodenNacht = s.bodenNacht ?? -2;
      hourly.soil_temperature_0cm.push(Math.round((h >= 20 || h < 8 ? Math.min(temp, temp + bodenNacht) : temp + 1) * 10) / 10);
      hourly.soil_temperature_6cm.push(s.boden6 ?? Math.round(temp));
      hourly.uv_index.push(h > 7 && h < 19 ? t.uv * Math.sin(Math.PI * (h - 7) / 12) : 0);
    }
  });
  const a = s.aktuell;
  return {
    current: {
      time: isoH(new Date(s.jetzt)), temperature_2m: a.temp, apparent_temperature: a.gefuehlt, weather_code: a.code, is_day: 1,
      precipitation: a.regen ?? 0, snowfall: a.schnee ?? 0, wind_speed_10m: Math.round(a.boe * 0.6), wind_gusts_10m: a.boe,
      wind_direction_10m: a.richtung ?? 225, surface_pressure: 1008,
      pressure_msl: null, relative_humidity_2m: a.feuchte ?? 87, dew_point_2m: a.taupunkt ?? Math.round(a.temp - (100 - (a.feuchte ?? 87)) / 5),
    },
    hourly, daily,
  };
}

function pegelSerie(jetzt, wert, start) {
  const serie = [];
  for (let i = 168; i >= 0; i--) {
    const t = new Date(jetzt.getTime() - i * 3600e3);
    t.setMinutes(0, 0, 0);
    serie.push([t.toISOString(), Math.round(start + (wert - start) * Math.pow((168 - i) / 168, 2))]);
  }
  return serie;
}

function pegel(jetzt, erft, erftStart, nahe = 118) {
  return {
    updated: jetzt.toISOString(),
    erft: [{
      id: '2747900000200', name: 'Neubrück', value: erft, time: jetzt.toISOString(), info: [145, 155, 180], remark: '', stuck: false,
      series: pegelSerie(jetzt, erft, erftStart),
    }],
    nahe: { id: '25400258', name: 'Oberstein 2', value: nahe, time: jetzt.toISOString(), mh: [160], series: pegelSerie(jetzt, nahe, nahe) },
  };
}

const warn = (event, severity, onset, expires, description = '') => ({ event, headline: '', description, severity, onset: onset.toISOString(), expires: expires.toISOString() });
const um = (basis, tagPlus, stunde) => { const d = new Date(basis); d.setDate(d.getDate() + tagPlus); d.setHours(stunde, 0, 0, 0); return d; };

const WINTER_VERGANGEN = Array.from({ length: 7 }, () => tag(6, 1, 61, 3, { et0: 0.3 }));

// Regenradar: Regengebiet zieht von Westen heran. ankunft = Minuten bis Kapellen (null = kein Regen)
function radarDemo(jetzt, ankunft) {
  const bilder = [];
  for (let m = -10; m <= 120; m += 5) {
    const t = new Date(jetzt.getTime() + m * 60e3);
    const g = Array.from({ length: 31 }, () => new Array(31).fill(0));
    if (ankunft != null) {
      const mitteX = 15 - (ankunft - m) / 5; // 1 km je 5 Minuten
      for (let y = 0; y < 31; y++) for (let x = 0; x < 31; x++) {
        const dx = (x - mitteX) / 5, dy = (y - 13) / 8;
        const v = Math.max(0, 1 - dx * dx - dy * dy);
        g[y][x] = Math.round(v * v * 45);
      }
    }
    bilder.push({ t: t.toISOString(), g });
  }
  return { pos: { x: 15, y: 15 }, bilder };
}

function rheinDemo(jetzt, wert, vor6h) {
  const werte = [];
  for (let m = -24 * 60; m <= 0; m += 15) {
    const t = new Date(jetzt.getTime() + m * 60e3);
    const f = Math.min(1, (m + 6 * 60) / (6 * 60));
    werte.push([t.toISOString(), Math.round(m < -6 * 60 ? vor6h : vor6h + (wert - vor6h) * f)]);
  }
  return { kenn: { MW: 257, M_I: 710, M_II: 880, HSW: 880 }, werte };
}

export function demoDaten(name) {
  const szenarien = {
    winter: () => {
      const jetzt = new Date(2026, 11, 19, 14, 30);
      const s = {
        jetzt, sonne: ['08:33', '16:29'], regenStunden: [9, 17], bodenNacht: -6,
        vergangen: WINTER_VERGANGEN,
        tage: [tag(6, 2, 61, 3, { boe: 45 }), tag(8, 4, 63, 6, { boe: 70 }), tag(5, 1, 3, 1), tag(4, -2, 2, 0), tag(3, -3, 0, 0)],
        aktuell: { temp: 4, gefuehlt: 1, code: 61, regen: 0.4, boe: 42 },
      };
      const idar = { ...s, sonne: ['08:22', '16:34'], tage: [tag(3, -1, 61, 4, { boe: 40 }), tag(5, 1, 63, 8, { boe: 75 }), tag(1, -3, 73, 0, { schnee: 3 }), tag(0, -5, 2), tag(-1, -6, 0)], aktuell: { temp: 2, gefuehlt: -2, code: 61, regen: 0.3, boe: 35 } };
      return {
        jetzt, wetter: wetterDaten(s), wetterIdar: wetterDaten(idar),
        warnungen: [warn('STURMBÖEN', 'moderate', um(jetzt, 1, 12), um(jetzt, 1, 20), 'Es treten Sturmböen mit Geschwindigkeiten um 70 km/h auf.')],
        warnungenIdar: [warn('GLÄTTE', 'minor', um(jetzt, 0, 18), um(jetzt, 1, 10))],
        pegel: pegel(jetzt, 142, 120), normal: new Array(366).fill(2),
      };
    },
    sommer: () => {
      const jetzt = new Date(2026, 6, 18, 14, 30);
      const s = {
        jetzt, sonne: ['05:39', '21:41'], boden6: 21,
        vergangen: Array.from({ length: 7 }, () => tag(27, 15, 0, 0, { et0: 4.6, uv: 7, rad: 26 })),
        tage: [tag(28, 15, 0, 0, { uv: 7, rad: 27, et0: 5 }), tag(31, 17, 0, 0, { uv: 8, rad: 27 }), tag(24, 16, 95, 8, { boe: 55 }), tag(22, 14, 2, 2), tag(25, 13, 0, 0)],
        aktuell: { temp: 26, gefuehlt: 27, code: 0, boe: 15, feuchte: 48, taupunkt: 14 },
      };
      return {
        jetzt, wetter: wetterDaten(s), wetterIdar: wetterDaten({ ...s, aktuell: { ...s.aktuell, temp: 24 } }),
        warnungen: [], warnungenIdar: [],
        pegel: pegel(jetzt, 86, 92), normal: new Array(366).fill(19),
        pollen: { hourly: { grass_pollen: [10, 40, 95, 60], birch_pollen: [0, 1], alder_pollen: [0], mugwort_pollen: [2], ragweed_pollen: [0] } },
      };
    },
    sturm: () => {
      const jetzt = new Date(2026, 11, 20, 16, 10);
      const boeen = []; [53, 65, 78, 85, 82, 68, 56, 44].forEach((v, i) => { boeen[15 + i] = v; }); boeen[16] = 65;
      const s = {
        jetzt, sonne: ['08:34', '16:30'], regenStunden: [11, 20], druckFall: true, boeenHeute: boeen,
        vergangen: WINTER_VERGANGEN,
        tage: [tag(9, 4, 63, 12, { boe: 85 }), tag(5, 1, 3, 1), tag(4, -2, 2), tag(3, -3, 0), tag(4, 0, 3)],
        aktuell: { temp: 8, gefuehlt: 3, code: 63, regen: 1.2, boe: 65 },
      };
      return {
        jetzt, wetter: wetterDaten(s), wetterIdar: wetterDaten({ ...s, aktuell: { ...s.aktuell, temp: 5 } }),
        warnungen: [warn('STURMBÖEN', 'severe', um(jetzt, 0, 12), um(jetzt, 0, 22), 'Es treten Sturmböen mit Geschwindigkeiten bis 85 km/h auf.')],
        warnungenIdar: [],
        pegel: pegel(jetzt, 151, 110), normal: new Array(366).fill(3),
      };
    },
  };
  szenarien.fruehling = () => {
    const jetzt = new Date(2027, 3, 17, 11, 15);
    const s = {
      jetzt, sonne: ['06:38', '20:26'], boden6: 11,
      vergangen: Array.from({ length: 7 }, () => tag(15, 4, 2, 1, { et0: 2.2, uv: 4, rad: 15 })),
      tage: [tag(17, 5, 1, 0, { uv: 5, rad: 19, et0: 3 }), tag(14, 3, 80, 4, { boe: 45 }), tag(12, 1, 3, 1), tag(16, 6, 2), tag(19, 8, 0)],
      aktuell: { temp: 13, gefuehlt: 12, code: 1, boe: 18 },
    };
    return {
      jetzt, wetter: wetterDaten(s), wetterIdar: wetterDaten({ ...s, aktuell: { ...s.aktuell, temp: 10 } }),
      warnungen: [], warnungenIdar: [],
      pegel: pegel(jetzt, 80, 95), normal: new Array(366).fill(10),
      pollen: { hourly: { grass_pollen: [0, 2], birch_pollen: [20, 120, 80], alder_pollen: [5], mugwort_pollen: [0], ragweed_pollen: [0] } },
    };
  };
  szenarien.herbst = () => {
    const jetzt = new Date(2026, 9, 24, 15, 40);
    const s = {
      jetzt, sonne: ['08:21', '18:26'], bodenNacht: -3,
      vergangen: Array.from({ length: 7 }, () => tag(12, 5, 61, 2, { et0: 0.9 })),
      tage: [tag(11, 1, 2, 0, { boe: 35, rad: 7 }), tag(10, -1, 45, 0), tag(13, 6, 63, 7, { boe: 70 }), tag(12, 7, 61, 3, { boe: 55 }), tag(11, 4, 3, 0)],
      aktuell: { temp: 10, gefuehlt: 8, code: 2, boe: 32 },
    };
    return {
      jetzt, wetter: wetterDaten(s), wetterIdar: wetterDaten({ ...s, aktuell: { ...s.aktuell, temp: 8 } }),
      warnungen: [], warnungenIdar: [],
      pegel: pegel(jetzt, 74, 70), normal: new Array(366).fill(10),
    };
  };
  szenarien.idar = () => ({ ...szenarien.winter(), ansicht: 'idar' });
  szenarien.nacht = () => {
    const d = szenarien.winter();
    d.jetzt = new Date(2026, 11, 19, 20, 45);
    d.warnungen = [];
    return d;
  };
  szenarien.flut = () => {
    const d = szenarien.winter();
    d.warnungen = [];
    d.pegel = pegel(d.jetzt, 158, 90);
    return d;
  };
  const f = szenarien[name] || szenarien.winter;
  const d = f();
  const extra = {
    winter: [0, 208, 214], sommer: [null, 165, 170], sturm: [0, 260, 230], fruehling: [null, 240, 238],
    herbst: [40, 190, 191], idar: [0, 208, 214], nacht: [0, 208, 214], flut: [0, 725, 640],
  }[name] || [0, 208, 214];
  d.radar = d.radar || radarDemo(d.jetzt, extra[0]);
  d.rhein = d.rhein || rheinDemo(d.jetzt, extra[1], extra[2]);
  // Müllabfuhr: in der Nacht-Demo morgen Restmüll + Gelbe Tonne (steht dann fest), sonst übermorgen
  const iso = (plus) => { const x = new Date(d.jetzt); x.setDate(x.getDate() + plus); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  d.abfall = d.abfall || { gueltig: ['2000-01-01', '2099-12-31'], schadstoffOrt: 'Kapellen, Kirmesplatz Am Burghof, 11–12 Uhr',
    termine: [{ datum: iso(name === 'nacht' ? 1 : 2), art: 'rest' }, { datum: iso(name === 'nacht' ? 1 : 2), art: 'gelb' }, { datum: iso(5), art: 'papier' }] };
  return d;
}

// Großes Radar (Film) für die Demo: 81 × 81 km, ein Regenband zieht von Westen durch, 1 Std. zurück bis 1 Std. voraus
export function radarFilmDemo(jetzt) {
  const n = 81, bilder = [];
  for (let m = -60; m <= 60; m += 5) {
    const g = Array.from({ length: n }, () => new Array(n).fill(0));
    const front = 10 + (m + 60) * 0.42; // ca. 25 km/h nach Osten
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const band = Math.exp(-(((x - front - (y - 40) * 0.35) / 7) ** 2));
      const zelle = 0.55 + 0.45 * Math.sin(x * 0.31 + y * 0.23) * Math.cos(y * 0.17 - x * 0.07);
      g[y][x] = Math.round(band * zelle * 48 * (y > 6 && y < 76 ? 1 : 0.3));
    }
    bilder.push({ t: new Date(jetzt.getTime() + m * 60e3).toISOString(), g });
  }
  return { pos: { x: 39.79, y: 39.85 }, bilder };
}

// Wetter-Rückblick für die Demo: erfundene, aber plausible Werte je Kalendertag (nur Demo!)
export function rueckblickDemo(jetzt) {
  const p2 = (x) => String(x).padStart(2, '0');
  const md = `${p2(jetzt.getMonth() + 1)}-${p2(jetzt.getDate())}`;
  const reihe = [];
  let s = 7;
  const zufall = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let j = 1940; j < jetzt.getFullYear(); j++) {
    const basis = 4 + (j - 1940) * 0.025;
    const max = Math.round((basis + (zufall() - 0.5) * 14) * 10) / 10;
    const min = Math.round((max - 3 - zufall() * 6) * 10) / 10;
    reihe.push([j, max, min, zufall() < 0.5 ? 0 : Math.round(zufall() * 80) / 10]);
  }
  return { von: 1940, bis: jetzt.getFullYear() - 1, tage: { [md]: reihe } };
}
