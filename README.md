# Wetterdisplay

Wetterseite für ein Tablet (Samsung Galaxy Tab A8, quer, 1280 × 800 CSS-Pixel) in Kapellen.
Statische Seite (HTML/CSS/JS), gehostet auf GitHub Pages. Kein Server, keine Schlüssel.

**Adresse fürs Tablet:** https://marvin-jade.github.io/wetterdisplay/

## Vorschau der Zustände (Demo-Daten)

| Zustand | Link |
|---|---|
| Winter, Regen (Standard) | `?demo=winter` |
| Frühling | `?demo=fruehling` |
| Sommer, Sonne, hell | `?demo=sommer` |
| Herbst | `?demo=herbst` |
| Sturm-Alarm | `?demo=sturm` |
| Idar-Oberstein | `?demo=idar` |
| Nach Sonnenuntergang | `?demo=nacht` |
| Hochwasser-Alarm Erft | `?demo=flut` |

Ohne `?demo=…` zeigt die Seite echte Daten.

## Datenquellen

| Was | Quelle | Abruf |
|---|---|---|
| Wetter jetzt, stündlich, 7 Tage, Boden, ET0, UV, Strahlung | [Open-Meteo Forecast](https://open-meteo.com/en/docs) | direkt im Browser, alle 10 Min. |
| Pollen | Open-Meteo Air Quality | direkt, stündlich |
| „wärmer/kälter als üblich“ | Open-Meteo Archiv (ERA5), Mittel 1991–2020 je Kalendertag ±7 Tage | einmal, dann 1 Jahr gespeichert |
| DWD-Warnungen | [Bright Sky](https://brightsky.dev/docs/#/operations/getAlerts) (Gemeinde Grevenbroich bzw. Idar-Oberstein); Ersatz: DWD `warnings.json` (Kreis) | direkt, alle 5 Min. |
| Erft | Hochwasserportal NRW, Pegel **Neubrück** (2747900000200, Info-Stufen 145/155/180 cm); Ersatz **Glesch** (2747390000100, 170/180/195 cm) | GitHub Action, alle 15 Min. → `data/pegel.json` |
| Nahe | Hochwasservorhersagezentrale RLP, Pegel **Oberstein 2** (25400258, Meldehöhe 160 cm) | GitHub Action, alle 15 Min. → `data/pegel.json` |

Die Pegelportale erlauben keine Abrufe von fremden Webseiten (kein CORS). Deshalb holt die
GitHub Action (`.github/workflows/pages.yml`, Skript `scripts/fetch-pegel.mjs`) die Werte
und legt sie neben die Seite. Neubrück wird automatisch durch Glesch ersetzt, wenn das Portal
eine Störung meldet oder der Wert seit 4 Stunden unverändert ist.

Fällt eine Quelle aus, zeigt die Seite die zuletzt gespeicherten Werte mit „Stand …“.

## Verhalten

- Daten werden regelmäßig neu geholt; nach dem Einschalten (Strom wieder an) sofort.
- Die Seite lädt sich neu, wenn eine neue Version veröffentlicht wurde (Prüfung alle 30 Min.),
  und sonst spätestens alle 6 Stunden.
- Antippen der Idar-Oberstein-Pille wechselt die Ansicht, nach 3 Minuten geht es zurück.
- Einstellungen (Orte, Schwellen, Intervalle) stehen in `js/config.js`.

## Annahmen (bitte prüfen)

- **Jahreszeiten** meteorologisch: Frühling März–Mai, Sommer Juni–August, Herbst September–November, Winter Dezember–Februar.
  - Frühling: helles Design grünlich, fallende Blüten; Garten-Kachel Spätfrost bzw. Bodentemperatur zum Säen (ab 10 °C); Pollen und UV als Hinweise; Solaranlage.
  - Sommer: wie Entwurf `Hell` (Gießen/Wasserbilanz, UV, Pollen, Solaranlage).
  - Herbst: helles Design warm/orange, fallendes Laub; Garten-Kachel Frost mit „Kübel reinholen!“ bei Nachtfrost; Wind & Solar.
  - Winter: wie Entwurf `Main` (Nacht-/Bodenfrost, Wind & Solar), dezente Eiskristalle.
  - Regen-, Nacht- und Sturm-Design bleiben in allen Jahreszeiten gleich.
- **Hintergrund:** tagsüber hell, bei Regen blau, nach Sonnenuntergang dunkelblau, bei Sturm-Alarm dunkelgrau.
  Bewölkt, aber trocken am Tag zählt als hell.
- **Sturm-Alarm:** laufende DWD-Warnung vor Sturm-/Orkanböen oder aktuelle Böen ab 75 km/h.
  Plakette „Sturm“ im 5-Tage-Ausblick ab 65 km/h Tageshöchstböe.
- **Hochwasser-Alarm:** Erft ab Informationsstufe 1.
- **Solar:** nur grob „schwach / mittel / gut / sehr gut“ nach Globalstrahlung des Tages, bis kWp und Dachausrichtung bekannt sind.
- **Pollen-Stufen** sind grobe eigene Grenzen (Pollen/m³), keine amtliche DWD-Skala.
- **Straßenglätte (Idar):** Bodentemperatur ≤ 0,5 °C und Niederschlag in den Stunden davor, oder DWD-Glättewarnung.
- **Papa-Gesicht:** Foto, wenn auf dem Tablet eins hinterlegt ist (siehe unten), sonst die gezeichnete Figur aus dem Entwurf. Fünfte Stimmung „heiter“
  (Brille, Lächeln) für trockenes, bewölktes Wetter und abends.

## Wechselnde Kacheln (alle 10 Minuten)

Im Normalfall wechseln unten zwei Plätze alle 10 Minuten:
- Mitte: **Erft** → **Rhein (Pegel Düsseldorf)** → **Rückblick**. Rhein-Quelle: [PEGELONLINE](https://www.pegelonline.wsv.de) der WSV, Trend über 6 Std., Linie = Hochwassermarke I.
  - Rückblick: derselbe Kalendertag vor 10, 25, 50 oder 75 Jahren, dazu wärmster/kältester Tag seit 1940. ERA5-Modellwerte über das [Open-Meteo-Archiv](https://open-meteo.com/en/docs/historical-weather-api) (ca. 25-km-Raster, keine Messstation), einmal im Jahr geladen.
- Rechts: **Regenradar** → **Mond** → **Müll** (Solar seit 22.12. auf Marvs Wunsch raus).
  - Regenradar: DWD-Radar und -Vorhersage über [Bright Sky](https://brightsky.dev), 1-km-Raster im Umkreis von 15 km. „Es regnet“, „Regen kommt in ca. … Min.“ oder „Kein Regen“. Zieht in der nächsten Stunde Regen heran, bleibt das Radar stehen.
  - Mond: berechnet (mittlerer Mondzyklus), auf etwa einen halben Tag genau.
- **Antippen öffnet groß** (Erft, Rhein, Radar, Müll, Rückblick): 7-Tage-Pegelverlauf, Radarfilm (40 km, ca. 1 Std. zurück bis 1 Std. Vorhersage, nur beim Antippen geladen), nächste Abfuhrtage, Rückblick seit 1940. Nochmal tippen oder nach 2 Minuten zurück.

Unter dem Garten steht eine kleine Kachel, die alle 15 Minuten wechselt: **Luftdruck** (auf
Meereshöhe, Tendenz über 3 Std.), **Luftfeuchte** mit Taupunkt und **Pollenflug** (Open-Meteo/CAMS,
nur in der Saison) bzw. außerhalb der Saison die **Luftqualität** (Europäischer Luftqualitätsindex,
Stufen der EEA). Die Einordnungen „nasskalt“, „schwül“ (Taupunkt ab 16°) usw. sind eigene Annahmen.

Bei Sturm- oder Hochwasser-Alarm und in der Idar-Ansicht wechselt nichts.
Demo der Kacheln: `?demo=winter&wechsel=1` (0 bis 5).

## Müllabfuhr

`data/abfall.json` enthält die Abfuhrtermine 2027 für die Bezirke Restmüll 3, Bio 3,
Papier 6, Gelbe Tonne 1, dazu Weihnachtsbaum (12.1.) und das Schadstoffmobil am
Kirmesplatz Kapellen. Übertragen aus dem
[Abfallkalender Grevenbroich 2027 von Schönmackers](https://www.schoenmackers.de/rund-um-service-abfallkalender-2027/)
(PDF, Farben der Kästchen ausgewertet). Die Kachel läuft im Wechsel mit; ab 14 Uhr am
Vortag bis 10 Uhr am Abfuhrtag steht sie fest („Morgen“ / „Heute“).
Außerhalb von `gueltig` wird nichts angezeigt. **Jedes Jahr neu übertragen**, sobald
das neue PDF erscheint (meist im Dezember).

## Rheinische Wettersprüche

Tippt man auf Opas Foto oben, sagt er in einer großen Sprechblase einen rheinischen Spruch
zum Wetter von heute. Die Blase verschwindet nach 10 Sekunden oder beim nächsten Tipp. Gibt es
mehrere Sprüche zur Lage, kommt bei jedem Tipp der nächste. Die erste zutreffende Lage gewinnt:

| Lage | Sprüche |
|---|---|
| Sturm: DWD-Sturmwarnung oder Böen ab 75 km/h | „Wat fott es, es fott.“ · „Et hätt noch immer joot jejange.“ |
| Starkregen: ab 4 mm in der Stunde | „Et plästert!“ · „Dat me Säcke op de Ledder kann wäsche!“ (bergisch) |
| Hitze: Höchstwert heute ab 30 °C | „Maach et joot, ävver nit esu off.“ |
| Schnee | „Et kütt, wie et kütt.“ (kein schneespezifischer Spruch belegt) |
| Dauerregen: Regen jetzt und ab 10 mm am Tag | „Wat wellste maache?“ · „Et is am dröppeln dran.“ |
| Niesel: Regen jetzt, unter 1 mm in der Stunde | „Wenn et nit rähnt, dann dröppelt et.“ · „Et is am dröppeln.“ |
| Regen zieht auf: trocken, in den nächsten 3 Std. ab 0,5 mm | „Et bezieht sich.“ |
| Frost: jetzt 0 °C oder kälter | „Heut is es aber wieder biestich kalt.“ · „Et es, wie et es.“ |
| Grau und kalt: bedeckt/Nebel, unter 6 °C | „Uselich!“ |
| Umschwung: Höchstwert morgen mind. 8 Grad anders | „Et bliev nix, wie et wor.“ · „Et gibt ander Wetter.“ |
| Sonne: heiter/klar am Tag, trocken | „Drinkste eine met?“ |
| sonst | „Et kütt, wie et kütt.“ |

Auswahl von Marv bestätigt am 22.12.2026. Quellen (rheinisch/kölsch belegt, nicht speziell Grevenbroich):
[WZ: Wie der Regen auf die Sprache abfärbt](https://www.wz.de/nrw/burscheid-und-region/wie-der-regen-auf-die-sprache-abfaerbt_aid-25450033),
[LVR-Mitmachwörterbuch der rheinischen Umgangssprache](https://mitmachwoerterbuch.lvr.de/liste.php) (biestich, bezieht sich, ander Wetter),
[Mit Vergnügen Köln: Kölsche Redensarten](https://koeln.mitvergnuegen.com/2018/21-koelsche-redensarten-die-du-kennen-solltest/),
[Kölsches Grundgesetz (leinetal24)](https://www.leinetal24.de/welt/regeln-brauhaus-speisekarte-stadt-koeln-eigenes-grundgesetz-artikel-zr-93278334.html).
Regeln in `js/model.js` (`spruchModell`), Bilder in `js/spruchbilder.js`.

Vorschau (nur Demo): `?demo=winter&spruch=frost` öffnet die Blase mit dieser Lage.

## Kleine Extras

- **Überblenden:** Wechselt eine Kachel, ein Foto oder die Ansicht (Idar), blendet das Neue in knapp 1 s ein (`data-k` in `render.js`, `morph.js`).
- **Hintergrund:** Im Winter rieseln blasse Schneeflocken, im Frühling/Herbst fallen Blüten/Blätter, nachts funkeln Sterne.
- **Feiertagsgrüße:** Papa wünscht frohe Weihnachten (24.–26.12.), einen guten Rutsch (31.12.), ein frohes neues Jahr (1.1.), frohe Ostern (Ostersonntag/-montag) und ruft `KARNEVAL_RUF` (`config.js`, Standard „Helau!“) am 11.11., an Weiberfastnacht und Rosenmontag. Nicht bei Sturm- oder Hochwasser-Alarm. Demo: `?demo=winter&fest=2026-12-24`.
- **Sonnenuntergang:** In den letzten 30 Minuten vor Sonnenuntergang glüht die Sonne orange, in der Mitte steht „Untergang in … Min.“. Demo: `?demo=winter&zeit=16:10`.
- **Akku:** Links neben der Uhr steht der Akkustand (Fully: `getBatteryLevel`/`isPlugged`, sonst Battery-API des Browsers; ohne beides keine Anzeige). Ab 20 % ohne Ladekabel rot, Blitz beim Laden. Demo: `?akku=15` oder `?akku=42,laden`.
- **Temperatur:** Ändert sich die große Zahl, läuft sie in ca. 1 s vom alten zum neuen Wert.

## Papa-Fotos

Auf dem Tablet `https://marvin-jade.github.io/wetterdisplay/?fotos` öffnen und je Stimmung
(strahlend, heiter, grummelig, frierend, erschrocken) ein Foto wählen. Die Fotos werden
quadratisch zugeschnitten und **nur im Browser dieses Geräts** gespeichert, nicht im Repository.
Fehlt ein Foto, zeigt die Seite die gezeichnete Figur. Achtung: Löscht man die Browserdaten
von Fully Kiosk, sind auch die Fotos weg.

## Fotos aus Ordnern auf dem Tablet (Fully Kiosk PLUS)

Mit Fully PLUS liest die Seite zwei Ordner auf dem Tablet (`js/ordner.js`, `FOTO_ORDNER` in `js/config.js`):

- `Pictures/Wetterdisplay/Opa/`: Fotos für Papas Gesicht oben. Der Dateiname beginnt mit der
  Stimmung, z. B. `strahlend.jpg`, `strahlend-2.jpg`, `grummelig.jpg`. Mehrere Fotos je Stimmung
  wechseln stündlich. Sie gehen den über `?fotos` gespeicherten vor.
- `Pictures/Wetterdisplay/Nachmittag/`: Fotomodus. Einmal auf die 5-Tage-Kurve tippen, dann laufen
  an ihrer Stelle die Fotos (jede Minute das nächste, bei jedem Öffnen ein neues). Tippen aufs Foto
  schaltet zurück. Der Knopf unten rechts im Foto zeigt die Fotos im Vollbild; Tippen irgendwo führt zurück zur Wetteransicht.

Nötig in Fully: „Enable JavaScript Interface (PLUS)“ (Ordner auflisten mit `fully.getFileList`) und
„Localhost File Access (PLUS)“ (Bilder über `https://localhost/…`). Fully warnt, dass dann jede
geladene Webseite die lokalen Dateien lesen kann, deshalb die URL-Whitelist auf diese Seite
beschränken. Anderer Ordner: Start-URL mit `?ordner=/pfad`. Ohne Fully oder wenn die Bilder nicht
ladbar sind, bleibt alles wie bisher. Die Fotos bleiben auf dem Tablet und kommen nie ins Repository.

## Tablet einrichten (Fully Kiosk Browser)

- Start-URL: https://marvin-jade.github.io/wetterdisplay/
- „Sleep on Power Disconnect“ und „Turn Screen On on Power Connect“ an.
- Bildschirm nicht drehen lassen (Querformat fest).
- Das WLAN-Passwort gehört nicht in dieses Repository.
