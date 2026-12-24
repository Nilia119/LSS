# LSS Skriptzentrale

Ein Tampermonkey-Skript, das alle eigenen LSS-Skripte als Module enthält und sie über ein Menü im Spiel verwaltet.

## Installieren

<<<<<<< HEAD
1. In Tampermonkey die Einzelskripte (Namensgenerator, Alarm-Assistent, Sprechwunsch-Assistent, Ausbildungs-Filter, Verbandsschul-Lehrgänge, Personal-Übersicht, Ausbau-Planer, Statistik, Landkreise) **ausschalten**. Sonst laufen sie doppelt.
=======
1. In Tampermonkey die Einzelskripte (Namensgenerator, Alarm-Assistent, Sprechwunsch-Assistent, Ausbildungs-Filter, Verbandsschul-Lehrgänge, Personal-Übersicht, Ausbau-Planer, Krankenhaus-Übersicht, Statistik, Heatmap) **ausschalten**. Sonst laufen sie doppelt.
>>>>>>> origin/main
2. `LSS-Skriptzentrale.user.js` als neues Skript in Tampermonkey einfügen und speichern.
3. Leitstellenspiel neu laden. Im Profil-Menü steht jetzt **Skriptzentrale** (direkt unter „Erweiterungs-Manager“, falls vorhanden).

Die Einstellungen der Module bleiben erhalten, weil die Module dieselben Speicher-Schlüssel nutzen wie die Einzelskripte.

## Was die Skriptzentrale kann

- **Module**: jedes Modul ein-/ausschalten (wirkt nach dem Neuladen), Einstellungen des Moduls öffnen, Modul auf Grundeinstellungen zurücksetzen, Status sehen (läuft, aus, Fehler, läuft doppelt als Einzelskript).
- **Sicherung**: Einstellungen aller Module als JSON-Datei speichern oder in die Zwischenablage kopieren und wieder importieren. Beim Import werden nur Schlüssel der eigenen Module übernommen. Die gesammelten Zahlen der Statistik sind nicht dabei, sie haben eine eigene Sicherung (Statistik → Daten & Einstellungen).
- **Darstellung**: Farbschema der Skriptzentrale, auf Wunsch für alle Module gleichzeitig.

Module mit `const LSZ_MENU_VISIBLE = true` (z. B. die Personal-Übersicht) behalten ihren eigenen Eintrag im Profil-Menü; in der Skriptzentrale heißt ihr Knopf dann „Öffnen“ statt „Einstellungen“.

Die Skriptzentrale selbst klickt nichts im Spiel. Was ein Modul tut, bleibt genau wie im Einzelskript.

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

Die Einzelskripte bleiben die Quelle. Nach einer Änderung neu bauen:

```
cd lss-skriptzentrale
node build.js
```

`build.js` sammelt alle `lss-*/*.user.js`, packt sie unverändert als Module ein und liest Name, Version, Beschreibung, Speicher-Schlüssel (`const …KEY = '…'`) und Menüeintrag (`id: 'xyz-nav'`) automatisch aus. Ein neues Skript in einem neuen `lss-…`-Ordner taucht beim nächsten Bauen von selbst als Modul auf. Danach die neue `LSS-Skriptzentrale.user.js` in Tampermonkey einfügen; die Version enthält Datum und Uhrzeit des Baus.

Dateien:
- `LSS-Skriptzentrale.user.js` – das fertige Skript für Tampermonkey (gebaut, nicht von Hand ändern)
- `src/kern.js` – die Skriptzentrale selbst (Menü, Ein/Aus, Sicherung)
- `build.js` – setzt beides zusammen
