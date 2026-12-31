/*
 * Schreibt die Spieldaten aus src/fahrzeuge.json und src/gebaeude.json in die Skripte, die sie brauchen.
 * Läuft bei jedem Bau. Ersetzt werden nur Zeilen der Form  const NAME = …;   // aus src/
 *
 * fahrzeuge.json: "Nummer": ["Name", Besatzung, Credits, [Gebäudearten, in denen es stehen kann]]
 * gebaeude.json:  "Nummer": {
 *   name, plaetze: Stellplätze auf Stufe 0 (-1 = keine), stufen: höchste Stufe (-1 = ohne Grenze),
 *   preise: Credits je Stufe, der letzte Preis gilt für alle weiteren,
 *   fuer: Fahrzeuge, für die die ersten Stellplätze reserviert sind,
 *   erweiterungen: [{ name, credits, plaetze, anzahl, fuer: ["2x Typ A / Typ B"], nur: true }]
 * }
 * „/“ trennt Fahrzeuge, die sich einen Platz teilen. „nur“: diese Fahrzeuge dürfen ausschließlich dort stehen.
 * Kleinwachen haben eigene Nummern: 18 Feuerwache, 19 Polizeiwache, 20 Rettungswache.
 */
'use strict';
const fs = require('fs');
const path = require('path');

module.exports = function (root) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'));
  const F = read('fahrzeuge.json'), G = read('gebaeude.json');
  const slots = (list, t, wo) => (list || []).flatMap((text) => {
    const m = text.match(/^(\d+)x (.+)$/);
    if (!m) throw new Error('gebaeude.json, ' + wo + ': „' + text + '“ muss mit einer Anzahl beginnen, z. B. „2x RTW“');
    const ids = m[2].split(' / ').flatMap((name) => {
      const all = Object.keys(F).filter((id) => F[id][0] === name);
      if (!all.length) throw new Error('gebaeude.json, ' + wo + ': Fahrzeug „' + name + '“ steht nicht in fahrzeuge.json');
      const fit = all.filter((id) => F[id][3].includes(Number(t)));
      return (fit.length ? fit : all).map(Number);
    });
    return Array.from({ length: Number(m[1]) }, () => ids);
  });
  const each = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v, k)]));
  const levels = (b) => (b.preise.length ? Array.from({ length: b.stufen < 0 ? 25 : b.stufen }, (_, i) => b.preise[Math.min(i, b.preise.length - 1)]) : []);
  const tables = {
    'lss-ausbau-planer/LSS-Ausbau-Planer.user.js': {
      VEH: each(F, (v) => [v[0], v[2], v[3]]),
      CREW: each(F, (v) => v[1]),
      BLD: each(G, (b) => [b.name, b.plaetze, b.stufen, levels(b), b.erweiterungen.map((e) => [e.name, e.credits, e.plaetze, e.anzahl])]),
      RES: each(G, (b, t) => ({ s: slots(b.fuer, t, b.name), e: b.erweiterungen.map((e) => [slots(e.fuer, t, b.name + ', ' + e.name), e.nur ? 1 : 0]) })),
    },
    'lss-heatmap/LSS-Heatmap.user.js': {
      VEH: each(F, (v) => [v[0], v[3]]),
      BLD: each(G, (b) => [b.name, [...new Set(b.erweiterungen.map((e) => e.name))]]),
    },
    'lss-alarm-assistent/LSS-Alarm-Assistent.user.js': { LSS_TYPES: each(F, (v) => v[0]) },
  };
  for (const [file, list] of Object.entries(tables)) {
    const full = path.join(root, file);
    const old = fs.readFileSync(full, 'utf8');
    let src = old;
    for (const [name, data] of Object.entries(list)) {
      const re = new RegExp('^(\\s*const ' + name + ' = )\\{.*\\};(\\s*// aus src/.*)$', 'm');
      if (!re.test(src)) throw new Error(file + ': Zeile „const ' + name + ' = …; // aus src/“ fehlt');
      src = src.replace(re, (_, a, z) => a + JSON.stringify(data) + ';' + z);
    }
    if (src !== old) fs.writeFileSync(full, src);
  }
};
