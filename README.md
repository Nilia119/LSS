# LSS-Scripte

Eigene Tampermonkey-Skripte für das [Leitstellenspiel](https://www.leitstellenspiel.de).

## Installieren (mit automatischen Updates)

1. Tampermonkey im Browser installieren.
2. Diesen Link öffnen, Tampermonkey zeigt dann „Installieren“ an:
   **https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/LSS-Skriptzentrale.user.js**
3. Einzelskripte, die schon in Tampermonkey stehen, ausschalten, sonst laufen sie doppelt.

Tampermonkey prüft danach selbst (standardmäßig täglich) auf neue Versionen. Sofort prüfen: Tampermonkey-Dashboard → Skript → „Nach Updates suchen“.

## Inhalt

| Ordner | Inhalt |
|---|---|
| `lss-skriptzentrale/` | Die Skriptzentrale: bündelt alle Module in einem Skript (`LSS-Skriptzentrale.user.js`, gebaut mit `node build.js`). Siehe [README](lss-skriptzentrale/README.md). |
| `lss-*/` | Die einzelnen Module als Einzelskripte (Quelle für den Build) und Export-Konsolen. |

## Neue Version veröffentlichen

```
cd lss-skriptzentrale
node build.js
git add -A && git commit -m "…" && git push
```

`build.js` setzt die Version automatisch auf Datum und Uhrzeit, daran erkennt Tampermonkey das Update.
