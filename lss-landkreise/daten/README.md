# Grenzdaten

Vereinfachte Grenzen der Kreise und Gemeinden (Landflächen) als TopoJSON, Gebietsstand 01.01.2026.
Das Modul `LSS-Landkreise.user.js` lädt sie von hier, wenn die Grenzen zum ersten Mal eingeschaltet werden.

- `kreise.json`: 401 Landkreise und kreisfreie Städte. Daraus ergeben sich auch Bundesländer und Regierungsbezirke.
- `gemeinden-XX.json`: Gemeinden je Bundesland (XX = Landesschlüssel).
- `daten-bauen.sh`: baut beides aus dem Original neu.

## Quelle und Lizenz

© [BKG](https://www.bkg.bund.de) (2026) [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), [Datenquellen](https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf)

Datensatz: Verwaltungsgebiete 1 : 250 000 (VG250), Stand 01.01.2026. Die Daten wurden verändert: Grenzen vereinfacht, Felder umbenannt, Kreise aus den Gemeinden zusammengesetzt.
