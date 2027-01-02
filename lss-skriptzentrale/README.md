# LSS Skriptzentrale

Ein Tampermonkey-Skript, das alle eigenen LSS-Skripte als Module enthält und sie über ein Menü im Spiel verwaltet.

## Installieren

1. In Tampermonkey die Einzelskripte (Namensgenerator, Alarm-Assistent, Sprechwunsch-Assistent, Ausbildungs-Filter, Verbandsschul-Lehrgänge, Personal-Übersicht, Ausbau-Planer, Krankenhaus-Übersicht, Statistik, Heatmap, Landkreise) **ausschalten**. Sonst laufen sie doppelt.
2. `LSS-Skriptzentrale.user.js` als neues Skript in Tampermonkey einfügen und speichern.
3. Leitstellenspiel neu laden. Im Profil-Menü steht jetzt **Skriptzentrale** (direkt unter „Erweiterungs-Manager“, falls vorhanden).

Die Einstellungen der Module bleiben erhalten, weil die Module dieselben Speicher-Schlüssel nutzen wie die Einzelskripte.

## Was die Skriptzentrale kann

- **Module**: jedes Modul ein-/ausschalten (wirkt nach dem Neuladen), Einstellungen des Moduls öffnen, Modul auf Grundeinstellungen zurücksetzen, Status sehen (läuft, aus, Fehler, läuft doppelt als Einzelskript).
  Suche nach Modulen, Filter „An“/„Aus“, Gruppen „Übersichten“ und „Helfer im Spiel“ und ein Schnellstart für die Übersichten. Lange Beschreibungen sind auf zwei Zeilen gekürzt („mehr lesen“). Der zuletzt benutzte Reiter bleibt gemerkt.
- **Eigener Tab**: „In neuem Tab öffnen ↗“ öffnet die Skriptzentrale unter `/credits/daily#lss-skriptzentrale` (eine leichte Spielseite ohne Karte; hinter `/` darf der Reiter stehen, z. B. `#lss-skriptzentrale/backup`). Die Menüeinträge der Module gibt es dort nicht, deshalb öffnet „Einstellungen“ das Modul im Tab mit dem Spiel (über `BroadcastChannel('lssSkriptzentrale')`). Ist keiner offen, öffnet sich das Spiel in einem neuen Tab mit `/#lsz-oeffnen=<modul>`. Module mit eigenem Tab (`const TAB_URL = '…'`, z. B. Statistik) öffnen direkt dort. Einrichtung, Neuigkeiten-Meldung und Export-Erinnerung erscheinen nur im Spiel-Tab.
- **Einrichtung**: Module auswählen und festlegen, wie Wachen und Fahrzeuge heißen sollen, mit Vorschau an den eigenen Wachen. Neue Spieler werden einmal danach gefragt. Ohne Einrichtung starten die Namensgeneratoren mit neutralen Vorgaben (kein fester Ort). Wer Wachen in den Regionen NI-H, NI-DH, NI-HM, NI-HI, NI-HOL oder NI-SHG hat, bekommt weiter die Vorlage „Niedersachsen“ und keine Frage.
- **Neuigkeiten**: Nach einem Update erscheint eine Meldung, was sich geändert hat. Sie kommt nach jedem Neuladen wieder, bis man „Verstanden“ klickt. Der Reiter zeigt alle Einträge zum Nachlesen. Neue Spieler bekommen keine Meldung. Änderungen an ausgeschalteten Modulen stehen nur im Reiter, eine neue Erweiterung wird aber einmal gemeldet, obwohl sie noch aus ist.
- **Sicherung**: alle Daten aller Module samt Statistik als eine XLSX-Datei speichern und wieder einlesen, auch in einem anderen Browser. Alle 7 Tage (einstellbar, 0 = nie) fragt die Skriptzentrale danach, ein Klick auf „Ja“ lädt die Datei herunter. Eingelesen wird nur das Blatt „Sicherung“, die übrigen Blätter sind zum Ansehen. Dazu gibt es wie bisher die reinen Einstellungen als JSON.
- **Darstellung**: Farbschema der Skriptzentrale, auf Wunsch für alle Module gleichzeitig.

Module mit `const LSZ_MENU_VISIBLE = true` (z. B. die Personal-Übersicht) behalten ihren eigenen Eintrag im Profil-Menü; in der Skriptzentrale heißt ihr Knopf dann „Öffnen“ statt „Einstellungen“.

Die Skriptzentrale selbst klickt nichts im Spiel. Was ein Modul tut, bleibt genau wie im Einzelskript.

## Erweiterungen

Kleine Ergänzungen der Spielseiten stehen im Menü **Erweiterungen** (Leiste oben) und im gleichnamigen Reiter, nicht unter „Module“. Sie sind aus, bis man sie einschaltet. Ein Skript gehört dazu, wenn es `const LSZ_KIND = 'erweiterung'` enthält. Seine Einstellungen beschreibt es als reines JSON in `const LSZ_OPTIONS = […];` (Aufbau siehe `renderExt` in `src/kern.js`), die Oberfläche dafür baut die Skriptzentrale. Gespeichert werden sie unter dem `STORE_KEY` des Skripts.

Die Spieldaten stehen an zwei Stellen und lassen sich von Hand ändern: `src/fahrzeuge.json` (`"Nummer": ["Name", Besatzung, Credits, [Gebäudearten]]`) und `src/gebaeude.json` (Ausbaustufen, Erweiterungen, Preise, reservierte Stellplätze, Aufbau siehe Kopf von `daten.js`). Kommt im Spiel etwas dazu, dort eine Zeile ergänzen und neu bauen. Der Bau trägt die Tabellen in Ausbau-Planer, Heatmap und Alarm-Assistent ein und meldet Tippfehler bei Fahrzeugnamen. Skripte lesen die Fahrzeugliste auch über `window.__lssData.types` und `window.__lssData.typeName(nummer)`. Die nötigen Ausbildungen je Fahrzeug stehen in der Personal-Übersicht (`VREQ`).

## Automatische Sicherung

Das Zusatzskript [`sicherung/LSS-Sicherung.user.js`](https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js) bewahrt alle Daten im Speicher von Tampermonkey auf. Nach dem Löschen von Cookies und Websitedaten stellt die Skriptzentrale sie beim nächsten Laden wieder her, bevor die Module starten. Es ist ein eigenes Skript, weil die nötigen `@grant`-Rechte die Module vom Spiel abschotten würden.

Gesichert wird jeder localStorage-Eintrag, dessen Schlüssel mit `lss` und einem Großbuchstaben beginnt (`lssMeinModul.v1`). Neue Module sind damit von selbst dabei. Kurzlebige Einträge gehören in den sessionStorage oder in die Liste `SKIP` in `src/kern.js`. Eine eigene IndexedDB wird **nicht** mitgesichert, das macht nur die Statistik selbst.

## Gemeinsame Datenbasis

Die Skriptzentrale lädt Wachen (`/api/buildings`), Fahrzeuge (`/api/vehicles`), Verbandsgebäude und AAO nur einmal und gibt sie an alle Module weiter. Der Zwischenspeicher liegt im Arbeitsspeicher (Einsatz- und Fahrzeugfenster nutzen den der Hauptseite mit) und in der IndexedDB des Browsers, übersteht also das Neuladen. Wachen und Fahrzeuge gelten 15 Minuten als frisch, Verbandsgebäude und AAO 60 Minuten. Ein erzwungenes Neuladen innerhalb von 30 Sekunden nach dem letzten Abruf nutzt die eben geholten Daten. Im Reiter **Daten** sieht man den Stand und kann neu laden oder den Speicher leeren.

In einem Modul:

```js
// nutzt die Datenbasis, wenn die Skriptzentrale läuft, sonst wie bisher fetch
const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
lssJson('/api/buildings');                  // aus dem Zwischenspeicher, wenn frisch
lssJson('/api/vehicles', { force: true });  // immer neu vom Spiel (z. B. Knopf „Aktualisieren“)
```

Weitere Helfer, wenn `window.__lssData` da ist: `buildings()`, `vehicles()`, `building(id)`, `vehiclesOf(buildingId)`, `allianceBuildings()`, `aaos()`, `invalidate(url)` und `patch(url, id, fn)`, um nach einer eigenen Änderung (z. B. Fahrzeug umbenannt) den gespeicherten Eintrag anzupassen. Die gelieferten Objekte werden von allen Modulen geteilt: nicht verändern, sondern kopieren.

## Ein Skript ändern oder ein neues hinzufügen

Die Einzelskripte bleiben die Quelle. Nach einer Änderung die `@version` erhöhen, in `neuigkeiten.json` einen Eintrag mit Datum, Modul (Ordnername ohne `lss-`), Version und kurzem Text für Spieler ergänzen und neu bauen:

```
cd lss-skriptzentrale
node build.js
```

`build.js` sammelt alle `lss-*/*.user.js`, packt sie unverändert als Module ein und liest Name, Version, Beschreibung, Speicher-Schlüssel (`const …KEY = '…'`) und Menüeintrag (`id: 'xyz-nav'`) automatisch aus. Ein neues Skript in einem neuen `lss-…`-Ordner taucht beim nächsten Bauen von selbst als Modul auf. Fehlt zu einer aktuellen Version der Eintrag in `neuigkeiten.json`, bricht der Bau ab und nennt sie. Bei Änderungen an `src/kern.js`, die Spieler bemerken, `MANAGER_VERSION` in `build.js` erhöhen (Modul `skriptzentrale`). Danach die neue `LSS-Skriptzentrale.user.js` in Tampermonkey einfügen; die Version enthält Datum und Uhrzeit des Baus.

Dateien:
- `LSS-Skriptzentrale.user.js` – das fertige Skript für Tampermonkey (gebaut, nicht von Hand ändern)
- `src/kern.js` – die Skriptzentrale selbst (Menü, Ein/Aus, Sicherung)
- `neuigkeiten.json` – Texte für „Was ist neu“
- `build.js` – setzt alles zusammen
