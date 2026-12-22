// Steuerung: Daten regelmäßig holen, Ansicht wechseln, neu zeichnen.

import { INTERVALL, FOTO_ORDNER } from './config.js';
import { holeWetter, holeWarnungen, holePegel, holePollen, holeNormalwerte, holeVersion, holeRadar, holeRhein, holeAbfall, holeRadarFilm, holeRueckblick, ausCache } from './data.js';
import { radarFilmStarten, radarFilmStoppen } from './radarfilm.js';
import { baueModell, pillenModell, fmtUhr, SPRUECHE, festtag } from './model.js';
import { renderSeite } from './render.js';
import { ladeFotos, zeigeFotoEinstellungen } from './fotos.js';
import { morph } from './morph.js';
import { ladeOrdnerFotos } from './ordner.js';

const params = new URLSearchParams(location.search);
const demoName = params.get('demo');

const zustand = {
  ansicht: 'kapellen',
  idarBis: 0,
  wetter: null, wetterIdar: null, warnungen: null, warnungenIdar: null, pegel: null, pollen: null, normal: null, radar: null, rhein: null, abfall: null,
  demoJetzt: null,
  fotos: {},
  ordner: { gesicht: {}, nachmittag: [] },
  fotoModus: false, fotoNr: -1, fotoSeit: 0, vollbild: false,
  rueckblick: null,
  spruchBis: 0, spruchNr: 0, // rheinischer Spruch nur nach Tipp auf Opas Foto
  gross: null, grossBis: 0, radarFilm: null, // große Ansicht einer Kachel
};

const SPRUCH_DAUER = 10 * 1000; // Sprechblase bleibt 10 Sekunden
let spruchTimer = null;
const GROSS_DAUER = 2 * 60 * 1000; // große Ansicht schließt nach 2 Minuten von selbst
let grossTimer = null;

async function radarFilmLaden() {
  // höchstens alle 5 Minuten neu (ca. 0,5 MB)
  if (zustand.radarFilm && !zustand.radarFilm.fehler && Date.now() - zustand.radarFilm.geladen < 5 * 60e3) return;
  if (demoName) {
    const { radarFilmDemo } = await import('./demo.js');
    zustand.radarFilm = { ...radarFilmDemo(jetzt()), geladen: Date.now() };
  } else {
    try {
      zustand.radarFilm = { ...(await holeRadarFilm()), geladen: Date.now() };
    } catch (err) {
      console.warn('Radarfilm', err);
      zustand.radarFilm = { fehler: true, geladen: Date.now() };
    }
  }
  zeichnen();
}

function grossOeffnen(key) {
  zustand.gross = key;
  zustand.grossBis = Date.now() + GROSS_DAUER;
  clearTimeout(grossTimer);
  grossTimer = setTimeout(() => { zustand.gross = null; zeichnen(); }, GROSS_DAUER);
  if (key.startsWith('radar')) radarFilmLaden();
}

const buehne = document.getElementById('buehne');
let letztesHtml = '';

const jetzt = () => (zustand.demoJetzt ? new Date(zustand.demoJetzt.getTime() + (Date.now() - start)) : new Date());
const start = Date.now();

// ---------- Zeichnen ----------

// Papas Gesicht: Fotos aus dem Ordner „Opa“ vor den über ?fotos gespeicherten
function aktuelleFotos(t) {
  const fotos = { ...zustand.fotos };
  const schritt = Math.floor(t.getTime() / FOTO_ORDNER.gesichtWechsel);
  for (const [s, urls] of Object.entries(zustand.ordner.gesicht)) fotos[s] = urls[schritt % urls.length];
  return fotos;
}

// Fotomodus: Tippen auf die 5-Tage-Kurve zeigt die Fotos aus dem Ordner
// „Nachmittag“ (jede Minute das nächste), Tippen aufs Foto schaltet zurück.
const fotosMoeglich = (m) => zustand.ordner.nachmittag.length > 0 && !m.leer && zustand.ansicht === 'kapellen';

function nachmittagsFoto(m) {
  if (!zustand.fotoModus || !fotosMoeglich(m)) return null;
  const liste = zustand.ordner.nachmittag;
  const weiter = Math.floor((Date.now() - zustand.fotoSeit) / FOTO_ORDNER.wechsel);
  return liste[(zustand.fotoNr + weiter) % liste.length];
}

// Lässt sich das erste Bild nicht laden (z. B. „Localhost File Access“ aus),
// bleibt alles wie ohne Fotos statt einer leeren Fläche.
const ladbar = (url) => new Promise((ok) => {
  const img = new Image();
  img.addEventListener('load', () => ok(true));
  img.addEventListener('error', () => ok(false));
  img.src = url;
});

async function ordnerEinlesen() {
  const o = ladeOrdnerFotos(params.get('ordner') || undefined);
  const erstes = o.nachmittag[0] || Object.values(o.gesicht)[0]?.[0];
  if (erstes && !(await ladbar(erstes))) {
    console.warn('Fotos aus dem Ordner nicht ladbar – Localhost File Access in Fully an?', erstes);
    return;
  }
  zustand.ordner = o;
  letztesHtml = '';
  zeichnen();
}

// Ändert sich die große Temperatur, läuft die Zahl in ca. 1 s vom alten zum neuen Wert
let letzteTemp = null;
const tempWert = (s) => { const z = Number(String(s).replace('−', '-').replace('°', '')); return Number.isFinite(z) ? z : null; };
function temperaturLaufen() {
  const el = buehne.querySelector('.temp-gross');
  const ziel = el ? tempWert(el.textContent) : null;
  const start = letzteTemp;
  letzteTemp = ziel;
  if (start == null || ziel == null || start === ziel || Math.abs(ziel - start) > 40) return;
  const t0 = performance.now(), dauer = 1000, endText = el.textContent;
  const schritt = (t) => {
    if (el.textContent !== `${zeige}`) return; // inzwischen neu gezeichnet
    const f = Math.min(1, (t - t0) / dauer);
    const n = Math.round(start + (ziel - start) * (1 - Math.pow(1 - f, 3)));
    zeige = f < 1 ? `${n}°`.replace('-', '−') : endText;
    el.textContent = zeige;
    if (f < 1) requestAnimationFrame(schritt);
  };
  let zeige = `${start}°`.replace('-', '−');
  el.textContent = zeige;
  requestAnimationFrame(schritt);
}

// Akkustand: in Fully über die JavaScript-Schnittstelle, sonst über die
// Battery-API des Browsers (falls vorhanden). Ohne beides keine Anzeige.
let batterie = null;
navigator.getBattery?.().then((b) => { batterie = b; }).catch(() => {});
function akkuStand() {
  if (demoName && params.get('akku')) {
    const [l, laden] = params.get('akku').split(',');
    return { level: Number(l), laden: laden === 'laden' };
  }
  try {
    if (typeof window.fully?.getBatteryLevel === 'function') {
      const v = Number(window.fully.getBatteryLevel());
      // Fully liefert den Stand in Prozent; sicherheitshalber auch 0…1 annehmen
      if (Number.isFinite(v) && v >= 0) return { level: Math.round(v > 1 ? v : v * 100), laden: !!window.fully.isPlugged?.() };
    }
  } catch { /* Schnittstelle aus */ }
  if (batterie) return { level: Math.round(batterie.level * 100), laden: batterie.charging };
  return null;
}

function zeichnen() {
  const t = jetzt();
  if (zustand.ansicht === 'idar' && !zustand.demoJetzt && Date.now() > zustand.idarBis) zustand.ansicht = 'kapellen';
  // Nur im Demo-Modus: ?wechsel=<n> wählt die wechselnden Kacheln fest
  const wechsel = demoName && params.get('wechsel') != null ? Number(params.get('wechsel')) : undefined;
  const m = baueModell({ ...zustand, ansicht: zustand.ansicht, jetzt: t, takt: wechsel });
  // Nur im Demo-Modus: ?spruch=<name> zeigt einen bestimmten Spruch
  const spruchTest = demoName && params.get('spruch');
  // Spruch nur als Sprechblase nach Tipp auf Opas Foto; passt keiner zum Wetter, kommt der allgemeine
  let spruchBlase = null;
  const sp = spruchTest && SPRUECHE[spruchTest] ? { bild: spruchTest, texte: SPRUECHE[spruchTest] }
    : Date.now() < zustand.spruchBis ? (m.jetzt?.spruch || { bild: 'normal', texte: SPRUECHE.normal }) : null;
  if (sp) spruchBlase = { bild: sp.bild, text: sp.texte[zustand.spruchNr % sp.texte.length] };
  if (m.jetzt) m.jetzt.spruch = null;
  // Nur im Demo-Modus: ?fest=<datum> zeigt den Feiertagsgruß dieses Tages, z. B. ?fest=2026-12-24
  const festTest = demoName && params.get('fest') && festtag(new Date(`${params.get('fest')}T12:00`));
  if (festTest && m.papa) Object.assign(m.papa, { blase: festTest.text, fest: festTest.art });
  const pille = pillenModell(zustand.ansicht === 'idar' ? zustand.wetter : zustand.wetterIdar, t);
  // Uhr und Countdown werden separat gesetzt, damit Animationen nicht jede Sekunde neu starten
  const html = renderSeite({ ...m, uhr: '' }, { pille, countdown: '', fotos: aktuelleFotos(t), nachmittagsFoto: nachmittagsFoto(m), fotosMoeglich: fotosMoeglich(m), vollbild: zustand.vollbild, akku: akkuStand(),
    gross: zustand.gross && Date.now() < zustand.grossBis ? zustand.gross : null, radarFilm: zustand.radarFilm, spruchBlase });
  if (html !== letztesHtml) {
    morph(buehne, html);
    letztesHtml = html;
    temperaturLaufen();
  }
  const leinwand = document.getElementById('radar-film');
  if (leinwand && zustand.radarFilm?.bilder) radarFilmStarten(leinwand, zustand.radarFilm, jetzt);
  else if (!leinwand) radarFilmStoppen();
  const uhr = document.getElementById('uhr');
  if (uhr) uhr.textContent = fmtUhr(t);
  const cd = buehne.querySelector('.countdown');
  if (cd) {
    const rest = zustand.demoJetzt ? 105 : Math.max(0, Math.round((zustand.idarBis - Date.now()) / 1000));
    cd.textContent = `zurück nach Kapellen in ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
  }
}

function skalieren() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  buehne.style.transform = `scale(${s})`;
  buehne.style.left = `${Math.max(0, (window.innerWidth - 1280 * s) / 2)}px`;
  buehne.style.top = `${Math.max(0, (window.innerHeight - 800 * s) / 2)}px`;
}

buehne.addEventListener('click', (e) => {
  const knopf = e.target.closest('[data-aktion]');
  if (!knopf) return;
  if (knopf.dataset.aktion === 'spruch') {
    // nochmal tippen blendet den Spruch wieder aus
    zustand.spruchBis = Date.now() < zustand.spruchBis ? 0 : Date.now() + SPRUCH_DAUER;
    if (zustand.spruchBis) zustand.spruchNr += 1; // beim nächsten Mal der nächste Spruch
    clearTimeout(spruchTimer);
    if (zustand.spruchBis) spruchTimer = setTimeout(() => { zustand.spruchBis = 0; zeichnen(); }, SPRUCH_DAUER);
  } else if (knopf.dataset.aktion === 'gross') {
    grossOeffnen(knopf.dataset.gross);
  } else if (knopf.dataset.aktion === 'klein') {
    zustand.gross = null;
    clearTimeout(grossTimer);
  } else if (knopf.dataset.aktion === 'fotos') {
    // bei jedem Öffnen mit dem nächsten Foto anfangen
    zustand.fotoModus = true;
    zustand.fotoNr += 1;
    zustand.fotoSeit = Date.now();
  } else if (knopf.dataset.aktion === 'tage') {
    zustand.fotoModus = false;
  } else if (knopf.dataset.aktion === 'vollbild') {
    zustand.vollbild = true;
  } else if (knopf.dataset.aktion === 'wetter') {
    // aus dem Vollbild zurück: Wetteransicht, Foto bleibt in der Kachel
    zustand.vollbild = false;
  } else if (knopf.dataset.aktion === 'idar') {
    zustand.ansicht = 'idar';
    zustand.idarBis = Date.now() + INTERVALL.idarZurueck;
  } else {
    zustand.ansicht = 'kapellen';
  }
  zeichnen();
});

// ---------- Daten ----------

const zuletzt = {};
const QUELLEN = {
  wetter: [INTERVALL.wetter, async () => { zustand.wetter = await holeWetter('kapellen'); }],
  wetterIdar: [INTERVALL.wetter, async () => { zustand.wetterIdar = await holeWetter('idar'); }],
  warnungen: [INTERVALL.warnungen, async () => { zustand.warnungen = await holeWarnungen('kapellen'); }],
  warnungenIdar: [INTERVALL.warnungen, async () => { zustand.warnungenIdar = await holeWarnungen('idar'); }],
  pegel: [INTERVALL.pegel, async () => { zustand.pegel = await holePegel(); }],
  pollen: [INTERVALL.pollen, async () => { zustand.pollen = await holePollen(); }],
  radar: [INTERVALL.radar, async () => { zustand.radar = await holeRadar(); }],
  rhein: [INTERVALL.rhein, async () => { zustand.rhein = await holeRhein(); }],
  abfall: [INTERVALL.abfall, async () => { zustand.abfall = await holeAbfall(); }],
  normal: [24 * 3600e3, async () => { zustand.normal = await holeNormalwerte(); }],
  rueckblick: [24 * 3600e3, async () => { zustand.rueckblick = await holeRueckblick(); }],
};

async function aktualisieren(alles = false) {
  const t = Date.now();
  const faellig = Object.entries(QUELLEN).filter(([k, [iv]]) => alles || !zuletzt[k] || t - zuletzt[k] >= iv);
  await Promise.all(faellig.map(async ([k, [, laden]]) => {
    zuletzt[k] = t;
    try { await laden(); } catch (err) { console.warn(k, err); }
  }));
  if (faellig.length) zeichnen();
}

// ---------- Neu laden, damit Updates ankommen ----------

let ersteVersion = null;
async function versionPruefen() {
  const v = await holeVersion();
  if (!v) return;
  if (!ersteVersion) ersteVersion = v;
  else if (v !== ersteVersion) location.reload();
}

// ---------- Start ----------

function startDemo() {
  import('./demo.js').then(({ demoDaten, rueckblickDemo }) => {
    const d = demoDaten(demoName);
    const huelle = (data) => ({ data, t: d.jetzt.getTime(), alt: false });
    Object.assign(zustand, {
      // Nur im Demo-Modus: ?zeit=16:10 stellt die Uhrzeit des Demo-Tages um
      demoJetzt: params.get('zeit') ? new Date(d.jetzt.getFullYear(), d.jetzt.getMonth(), d.jetzt.getDate(), ...params.get('zeit').split(':').map(Number)) : d.jetzt,
      ansicht: d.ansicht || 'kapellen',
      wetter: huelle(d.wetter), wetterIdar: huelle(d.wetterIdar),
      warnungen: huelle(d.warnungen), warnungenIdar: huelle(d.warnungenIdar),
      pegel: huelle(d.pegel), pollen: huelle(d.pollen || { current: { european_aqi: 17 }, hourly: {} }), normal: d.normal,
      radar: d.radar ? huelle(d.radar) : null, rhein: d.rhein ? huelle(d.rhein) : null,
      abfall: d.abfall ? huelle(d.abfall) : null,
      rueckblick: rueckblickDemo(d.jetzt),
    });
    zeichnen();
    ordnerEinlesen();
    document.documentElement.dataset.bereit = '1';
  });
}

function startEcht() {
  // Sofort mit gespeicherten Werten zeichnen, dann frisch laden
  zustand.wetter = ausCache('wetter:kapellen');
  zustand.wetterIdar = ausCache('wetter:idar');
  zustand.warnungen = ausCache('warn:kapellen');
  zustand.warnungenIdar = ausCache('warn:idar');
  zustand.pegel = ausCache('pegel');
  zustand.radar = ausCache('radar');
  zustand.rhein = ausCache('rhein');
  zustand.abfall = ausCache('abfall');
  zustand.pollen = ausCache('pollen');
  zeichnen();
  ordnerEinlesen();
  aktualisieren(true).then(() => { document.documentElement.dataset.bereit = '1'; });
  setInterval(() => aktualisieren(false), 30 * 1000);
  setInterval(zeichnen, 1000);
  setInterval(versionPruefen, INTERVALL.versionCheck);
  versionPruefen();
  // Nach dem Aufwachen (Strom wieder an) gleich alles holen
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aktualisieren(true); });
  window.addEventListener('online', () => aktualisieren(true));
  // Sicherheitshalber regelmäßig komplett neu laden (Speicherlecks, Updates)
  setTimeout(() => location.reload(), INTERVALL.neuLaden);
}

window.addEventListener('resize', skalieren);
skalieren();
if (params.has('fotos')) {
  zeigeFotoEinstellungen(buehne);
} else {
  setInterval(ordnerEinlesen, FOTO_ORDNER.neuEinlesen);
  ladeFotos().then((f) => { zustand.fotos = f; if (demoName) startDemo(); else startEcht(); });
}
