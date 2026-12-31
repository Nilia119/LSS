#!/usr/bin/env node
/*
 * Baut LSS-Skriptzentrale.user.js aus src/kern.js und allen Einzelskripten.
 *
 * Aufruf (im Ordner lss-skriptzentrale):   node build.js
 *
 * Gesucht werden alle ../lss-*\/*.user.js (außer diesem Ordner). Jedes Einzelskript
 * wird unverändert als Modul eingepackt; Name, Version und Beschreibung kommen
 * aus seinem ==UserScript==-Kopf, die Speicher-Schlüssel aus `const …KEY = '…'`
 * und die Menüeinträge aus `id: 'xyz-nav'` / `id: 'xyz-float'`.
 * Vorher schreibt daten.js die Fahrzeug- und Gebäudetabellen in die Skripte, die sie brauchen.
 * Was sich für Nutzer geändert hat, steht in neuigkeiten.json. Fehlt dort die aktuelle
 * Version eines Moduls, bricht der Bau ab.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const MANAGER_VERSION = '1.3.6';
// Reihenfolge im Menü (und beim Start). Unbekannte Module kommen alphabetisch danach.
const ORDER = ['lss-namensgenerator', 'lss-wachen-namensgenerator', 'lss-alarm-assistent', 'lss-sprechwunsch-assistent', 'lss-ausbildungs-filter', 'lss-verbandsschul-lehrgaenge', 'lss-personal-uebersicht', 'lss-ausbau-planer', 'lss-krankenhaus-uebersicht', 'lss-statistik', 'lss-heatmap', 'lss-landkreise', 'lss-uhr', 'lss-statuszaehler', 'lss-einsatzliste', 'lss-einsatzfenster', 'lss-einsatzhelfer', 'lss-gebaeudeansicht', 'lss-tagescredits', 'lss-sprechwuensche', 'lss-schnellknoepfe', 'lss-kleine-helfer', 'lss-erweiterungs-manager', 'lss-dashboard', 'lss-profil'];

const here = __dirname;
const root = path.resolve(here, '..');
const self = path.basename(here);

function meta(src, key) {
  const m = src.match(new RegExp('^//\\s*@' + key + '\\s+(.+)$', 'm'));
  return m ? m[1].trim() : '';
}

const found = [];
for (const dir of fs.readdirSync(root).sort()) {
  if (!dir.startsWith('lss-') || dir === self) continue;
  const full = path.join(root, dir);
  if (!fs.statSync(full).isDirectory()) continue;
  for (const f of fs.readdirSync(full).sort()) {
    if (f.endsWith('.user.js')) found.push({ dir, file: path.join(full, f) });
  }
}
found.sort((a, b) => {
  const ia = ORDER.indexOf(a.dir), ib = ORDER.indexOf(b.dir);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.dir.localeCompare(b.dir);
});

require('./daten.js')(root);   // Tabellen in den Skripten aus src/fahrzeuge.json und src/gebaeude.json auffrischen

const mods = [];
for (const { dir, file } of found) {
  const src = fs.readFileSync(file, 'utf8');
  const head = src.match(/\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==\s*/);
  if (!head) { console.warn('übersprungen (kein Tampermonkey-Kopf): ' + file); continue; }
  const grants = [...head[0].matchAll(/@grant\s+(\S+)/g)].map((m) => m[1]);
  if (grants.some((g) => g !== 'none')) {
    console.warn('Achtung: ' + file + ' nutzt @grant ' + grants.join(', ') + '. Die Skriptzentrale läuft mit @grant none, GM_*-Funktionen fehlen dann.');
  }
  const body = src.slice(head.index + head[0].length).trim();
  const keys = [...body.matchAll(/const\s+[A-Z_]*KEY[A-Z_]*\s*=\s*'([^']+)'/g)].map((m) => m[1]);
  const storeKey = (body.match(/const\s+STORE_KEY\s*=\s*'([^']+)'/) || [])[1] || keys[0] || null;
  const launchIds = [...new Set([...body.matchAll(/id:\s*'([a-z0-9]+-(?:nav|float))'/g)].map((m) => m[1]))]
    .sort((a, b) => (a.endsWith('-nav') ? 0 : 1) - (b.endsWith('-nav') ? 0 : 1));
  const hook = (body.match(/window\.(__lss[A-Za-z0-9_]+)\s*=/) || [])[1] || null;
  const usesTheme = storeKey && /\btheme:\s*'(dark|light)'/.test(body);
  // Module mit `const LSZ_MENU_VISIBLE = true` behalten ihren Menüeintrag (z. B. Übersichten)
  const menuVisible = /\bLSZ_MENU_VISIBLE\s*=\s*true\b/.test(body);
  // Module mit eigenem Tab (`const TAB_URL = '/…#lss-…'`) bekommen in der Skriptzentrale einen Knopf dafür
  const tabUrl = (body.match(/const\s+TAB_URL\s*=\s*'([^']+)'/) || [])[1] || null;
  // Erweiterungen: eigener Reiter und eigenes Menü, Einstellungen als JSON in LSZ_OPTIONS
  const ext = /\bLSZ_KIND\s*=\s*'erweiterung'/.test(body);
  const optSrc = body.match(/const\s+LSZ_OPTIONS\s*=\s*(\[[\s\S]*?\n?\s*\]);/);
  const options = ext && optSrc ? JSON.parse(optSrc[1]) : [];
  if (options.length && !storeKey) throw new Error(file + ': LSZ_OPTIONS braucht einen STORE_KEY');
  const info = {
    id: dir.replace(/^lss-/, ''),
    name: meta(src, 'name').replace(/^LSS\s+/, ''),
    version: meta(src, 'version'),
    description: meta(src, 'description'),
    storeKeys: [...new Set(keys)],
    themeKey: usesTheme ? storeKey : null,
    launchIds,
    hook,
    menuVisible,
    tabUrl,
    ext,
    options,
    source: path.relative(root, file),
  };
  mods.push({ info, body });
}

// Neuigkeiten: neueste zuerst, und jede aktuelle Version braucht einen Eintrag
const news = JSON.parse(fs.readFileSync(path.join(here, 'neuigkeiten.json'), 'utf8'))
  .map((n, i) => ({ n, i })).sort((a, b) => b.n.datum.localeCompare(a.n.datum) || a.i - b.i).map((x) => x.n);
const current = [{ id: 'skriptzentrale', version: MANAGER_VERSION }].concat(mods.map((m) => m.info));
const problems = [];
// Erste Meldung eines Moduls: So wird eine neue Erweiterung einmal vorgestellt, auch wenn sie noch aus ist
const firstOf = {};
for (const n of news) firstOf[n.modul] = n;
for (const n of Object.values(firstOf)) n.erste = 1;
// In die Skriptzentrale kommt nur, was höchstens 90 Tage alt ist, aber immer die letzten 10 Tage mit Änderungen
const newsMin = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
const newsDays = [...new Set(news.map((n) => n.datum))].sort().reverse().slice(0, 10);
const newsKept = news.filter((n) => n.datum >= newsMin || newsDays.includes(n.datum));
const newsIds = new Set();
for (const n of news) {
  const id = n.modul + ' ' + n.version;
  if (!/^\d{4}-\d\d-\d\d$/.test(n.datum) || !Array.isArray(n.text) || !n.text.length) problems.push(id + ': datum (JJJJ-MM-TT) oder text fehlt');
  if (!current.some((c) => c.id === n.modul)) problems.push(id + ': dieses Modul gibt es nicht');
  if (newsIds.has(id)) problems.push(id + ': steht doppelt darin');
  newsIds.add(id);
}
for (const c of current) if (!newsIds.has(c.id + ' ' + c.version)) problems.push(c.id + ' ' + c.version + ': Eintrag fehlt');
if (problems.length) {
  console.error('Nicht gebaut. Bitte neuigkeiten.json ergänzen (kurz, für Spieler verständlich):\n  ' + problems.join('\n  '));
  process.exit(1);
}

const list = '[\n' + mods.map(({ info, body }) =>
  '    /* ===== Modul: ' + info.name + ' ' + info.version + ' (' + info.source + ') ===== */\n' +
  '    Object.assign(' + JSON.stringify(info) + ', { run: function () {\n' + body + '\n    } })').join(',\n') + '\n  ]';

const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + pad(d.getUTCHours()) + pad(d.getUTCMinutes());
const version = MANAGER_VERSION + '.' + stamp;

const kern = fs.readFileSync(path.join(here, 'src', 'kern.js'), 'utf8')
  .replace(/^\/\*[\s\S]*?\*\/\s*/, '')          // Kommentar über dem Kern weglassen
  .split('__MANAGER_VERSION__').join(version)
  .split('__VEHICLE_TYPES__').join(JSON.stringify(JSON.parse(fs.readFileSync(path.join(here, 'src', 'fahrzeuge.json'), 'utf8'))))
  .split('__NEWS_LIST__').join(JSON.stringify(newsKept));
const idx = kern.indexOf('__MODULE_LIST__');
if (idx < 0) throw new Error('Platzhalter __MODULE_LIST__ fehlt in src/kern.js');
const code = kern.slice(0, idx) + list + kern.slice(idx + '__MODULE_LIST__'.length);

const header = `// ==UserScript==
// @name         LSS Skriptzentrale
// @namespace    lss-skriptzentrale
// @version      ${version}
// @description  Alle eigenen LSS-Skripte in einem: ${mods.map((m) => m.info.name).join(', ')}. Module im Profil-Menü unter „Skriptzentrale“ ein-/ausschalten, Einstellungen öffnen und sichern.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/LSS-Skriptzentrale.user.js
// @downloadURL  https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/LSS-Skriptzentrale.user.js
// @supportURL   https://github.com/Nilia119/LSS
// ==/UserScript==

// Automatisch gebaut von build.js am ${d.toISOString()} – nicht von Hand ändern,
// sondern das Einzelskript bzw. src/kern.js bearbeiten und neu bauen.
`;

const out = path.join(here, 'LSS-Skriptzentrale.user.js');
fs.writeFileSync(out, header + code);
console.log('gebaut: ' + out + ' (v' + version + ')');
for (const { info } of mods) {
  console.log('  ' + info.name.padEnd(26) + info.version.padEnd(8) + ' Schlüssel: ' + info.storeKeys.join(', ') + '  Menü: ' + (info.launchIds.join(', ') || '–'));
}
