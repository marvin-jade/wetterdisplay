// Steuerung: Daten regelmäßig holen, Ansicht wechseln, neu zeichnen.

import { INTERVALL } from './config.js';
import { holeWetter, holeWarnungen, holePegel, holePollen, holeNormalwerte, holeVersion, holeRadar, holeRhein, holeAbfall, ausCache } from './data.js';
import { baueModell, pillenModell, fmtUhr, SPRUECHE } from './model.js';
import { renderSeite } from './render.js';
import { ladeFotos, zeigeFotoEinstellungen } from './fotos.js';
import { morph } from './morph.js';

const params = new URLSearchParams(location.search);
const demoName = params.get('demo');

const zustand = {
  ansicht: 'kapellen',
  idarBis: 0,
  wetter: null, wetterIdar: null, warnungen: null, warnungenIdar: null, pegel: null, pollen: null, normal: null, radar: null, rhein: null, abfall: null,
  demoJetzt: null,
  fotos: {},
};

const buehne = document.getElementById('buehne');
let letztesHtml = '';

const jetzt = () => (zustand.demoJetzt ? new Date(zustand.demoJetzt.getTime() + (Date.now() - start)) : new Date());
const start = Date.now();

// ---------- Zeichnen ----------

function zeichnen() {
  const t = jetzt();
  if (zustand.ansicht === 'idar' && !zustand.demoJetzt && Date.now() > zustand.idarBis) zustand.ansicht = 'kapellen';
  // Nur im Demo-Modus: ?wechsel=<n> wählt die wechselnden Kacheln fest
  const wechsel = demoName && params.get('wechsel') != null ? Number(params.get('wechsel')) : undefined;
  const m = baueModell({ ...zustand, ansicht: zustand.ansicht, jetzt: t, takt: wechsel });
  // Nur im Demo-Modus: ?spruch=<name> zeigt einen bestimmten Spruch
  const spruchTest = demoName && params.get('spruch');
  if (spruchTest && SPRUECHE[spruchTest] && m.jetzt) m.jetzt.spruch = { bild: spruchTest, text: SPRUECHE[spruchTest] };
  const pille = pillenModell(zustand.ansicht === 'idar' ? zustand.wetter : zustand.wetterIdar, t);
  // Uhr und Countdown werden separat gesetzt, damit Animationen nicht jede Sekunde neu starten
  const html = renderSeite({ ...m, uhr: '' }, { pille, countdown: '', fotos: zustand.fotos });
  if (html !== letztesHtml) {
    morph(buehne, html);
    letztesHtml = html;
  }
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
  if (knopf.dataset.aktion === 'idar') {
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
  import('./demo.js').then(({ demoDaten }) => {
    const d = demoDaten(demoName);
    const huelle = (data) => ({ data, t: d.jetzt.getTime(), alt: false });
    Object.assign(zustand, {
      demoJetzt: d.jetzt,
      ansicht: d.ansicht || 'kapellen',
      wetter: huelle(d.wetter), wetterIdar: huelle(d.wetterIdar),
      warnungen: huelle(d.warnungen), warnungenIdar: huelle(d.warnungenIdar),
      pegel: huelle(d.pegel), pollen: d.pollen ? huelle(d.pollen) : null, normal: d.normal,
      radar: d.radar ? huelle(d.radar) : null, rhein: d.rhein ? huelle(d.rhein) : null,
      abfall: d.abfall ? huelle(d.abfall) : null,
    });
    zeichnen();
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
  ladeFotos().then((f) => { zustand.fotos = f; if (demoName) startDemo(); else startEcht(); });
}
