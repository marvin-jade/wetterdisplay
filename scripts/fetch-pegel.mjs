// Holt die Pegeldaten für Erft (NRW) und Nahe (RLP) und schreibt sie nach
// data/pegel.json. Läuft in der GitHub Action, weil beide Portale keine
// Abrufe von fremden Webseiten (CORS) erlauben.
//
//   node scripts/fetch-pegel.mjs [ausgabe.json]

import { writeFile, readFile } from 'node:fs/promises';

const AUSGABE = process.argv[2] || 'data/pegel.json';
const NRW = 'https://www.hochwasserportal.nrw.de/data/internet';
const RLP = 'https://www.hochwasser.rlp.de/api/v1';

const ERFT = [
  { id: '2747900000200', name: 'Neubrück' },
  { id: '2747390000100', name: 'Glesch' },
];
const NAHE = { id: '25400258', name: 'Oberstein 2', mhErsatz: 160 };

async function json(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'wetterdisplay (GitHub Action)' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

const zahl = (v) => (v === '' || v == null || Number.isNaN(+v) ? null : +v);

// Stündliche Werte (volle Stunden) plus den letzten Wert
function stuendlich(punkte) {
  const out = punkte.filter(([t], i) => new Date(t).getUTCMinutes() === 0 || i === punkte.length - 1);
  return out.map(([t, v]) => [new Date(t).toISOString(), v]);
}

// Wert hängt, wenn er sich seit mindestens 4 Stunden nicht verändert hat
function haengt(punkte) {
  if (punkte.length < 2) return false;
  const letzter = punkte[punkte.length - 1];
  let i = punkte.length - 1;
  while (i > 0 && punkte[i - 1][1] === letzter[1]) i--;
  return new Date(letzter[0]) - new Date(punkte[i][0]) >= 4 * 3600e3;
}

async function erft() {
  const liste = await json(`${NRW}/layers/10/index.json`);
  const ergebnis = [];
  for (const st of ERFT) {
    try {
      const info = liste.find((x) => x.station_no === st.id) || {};
      const woche = await json(`${NRW}/stations/100/${st.id}/S/week.json`);
      const punkte = (woche[0]?.data || []).filter(([, v]) => v != null).map(([t, v]) => [t, +v]);
      const letzter = punkte[punkte.length - 1];
      ergebnis.push({
        id: st.id,
        name: st.name,
        value: letzter ? letzter[1] : zahl(info.ts_value),
        time: letzter ? new Date(letzter[0]).toISOString() : info.timestamp ? new Date(info.timestamp).toISOString() : null,
        info: [zahl(info.LANUV_Info_1), zahl(info.LANUV_Info_2), zahl(info.LANUV_Info_3)],
        mw: zahl(info.LANUV_MW),
        remark: (info.INTERNET_BEMERKUNG || '').trim(),
        stuck: haengt(punkte),
        series: stuendlich(punkte),
      });
    } catch (err) {
      console.error('Erft', st.name, err.message);
    }
  }
  return ergebnis;
}

async function nahe() {
  const site = await json(`${RLP}/measurement-site/${NAHE.id}`);
  let mh = NAHE.mhErsatz;
  try {
    const cfg = await json(`${RLP}/config`);
    mh = zahl(cfg.measurementsite?.[NAHE.id]?.mh1) ?? mh;
  } catch (err) {
    console.error('RLP config', err.message);
  }
  const punkte = (site.W?.measurements || []).filter((p) => p.y != null).map((p) => [p.x, +p.y]);
  const letzter = punkte[punkte.length - 1];
  return {
    id: NAHE.id,
    name: NAHE.name,
    value: letzter ? letzter[1] : zahl(site.W?.yLast),
    time: letzter ? new Date(letzter[0]).toISOString() : site.W?.xLast ?? null,
    mh: [mh],
    remark: '',
    stuck: haengt(punkte),
    series: stuendlich(punkte),
  };
}

let alt = {};
try { alt = JSON.parse(await readFile(AUSGABE, 'utf8')); } catch { /* erste Ausführung */ }

const [e, n] = await Promise.allSettled([erft(), nahe()]);
if (e.status === 'rejected') console.error('Erft fehlgeschlagen:', e.reason?.message);
if (n.status === 'rejected') console.error('Nahe fehlgeschlagen:', n.reason?.message);

const daten = {
  updated: new Date().toISOString(),
  // Bei einem Ausfall die letzten Werte behalten (die Seite zeigt dann „Stand …“)
  erft: e.status === 'fulfilled' && e.value.length ? e.value : alt.erft || [],
  nahe: n.status === 'fulfilled' ? n.value : alt.nahe || null,
};
await writeFile(AUSGABE, JSON.stringify(daten));
console.log('Erft:', daten.erft.map((s) => `${s.name} ${s.value} cm (${s.time})${s.remark ? ' – ' + s.remark : ''}${s.stuck ? ' [hängt]' : ''}`).join('; '));
console.log('Nahe:', daten.nahe ? `${daten.nahe.name} ${daten.nahe.value} cm (${daten.nahe.time})` : '–');
if (e.status === 'rejected' && n.status === 'rejected') process.exit(1);
