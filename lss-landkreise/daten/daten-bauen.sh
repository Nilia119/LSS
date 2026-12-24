#!/bin/sh
# Baut kreise.json und gemeinden-XX.json aus dem amtlichen Datensatz VG250 (Shape) des
# Bundesamts für Kartographie und Geodäsie. Er erscheint jährlich neu:
# https://daten.gdz.bkg.bund.de/produkte/vg/vg250_ebenen_0101/aktuell/
#
# Aufruf:  sh daten-bauen.sh <Ordner mit VG250_KRS.shp und VG250_GEM.shp>
# Braucht: npm install -g mapshaper
# Danach DATA_VERSION und DATA_SOURCE in LSS-Landkreise.user.js anpassen.
set -eu
src=$1
out=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
mkdir "$tmp/laender"   # mapshaper hält Ordner mit Punkt im Namen für Dateien
# p = Punkt für die Beschriftung
fields='id=AGS, n=GEN, b=BEZ, p=[+this.innerX.toFixed(3), +this.innerY.toFixed(3)]'

# Einmal vereinfachen (auf etwa 120 m genau) und die Kreise aus den Gemeinden zusammensetzen,
# damit beide Grenzen genau aufeinander liegen. GF 4 = Landfläche ohne Küstenmeer.
mapshaper "$src/VG250_GEM.shp" encoding=utf8 -proj wgs84 -filter 'GF == 4' -dissolve AGS copy-fields=GEN,BEZ \
  -simplify visvalingam weighted interval=120 keep-shapes -clean -o "$tmp/gem.json" format=topojson no-quantization

mapshaper "$tmp/gem.json" -each 'AGS=AGS.slice(0,5)' -dissolve AGS \
  -join "$src/VG250_KRS.shp" encoding=utf8 where='GF == 4' keys=AGS,AGS string-fields=AGS fields=GEN,BEZ \
  -each "$fields" -filter-fields id,n,b,p -rename-layers kreise \
  -o "$out/kreise.json" format=topojson quantization=40000

mapshaper "$tmp/gem.json" -each "$fields" -each 'land=AGS.slice(0,2)' \
  -filter-fields id,n,b,p,land -split land -filter-fields id,n,b,p target='*' \
  -o "$tmp/laender" format=topojson singles quantization=20000 target='*'
for f in "$tmp"/laender/[01][0-9].json; do mv "$f" "$out/gemeinden-$(basename "$f")"; done
ls -l "$out"
