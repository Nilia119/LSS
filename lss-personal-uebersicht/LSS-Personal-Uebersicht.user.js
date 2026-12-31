// ==UserScript==
// @name         LSS Personal-Übersicht
// @namespace    lss-personal-uebersicht
// @version      0.15.4
// @description  Tabelle über alle eigenen Wachen: Personal, Ausbildungen je Wache und Lücken gegenüber dem Bedarf der Fahrzeuge auf der Wache und deinen Sollwerten. Zeigt, wo du als Nächstes ausbilden solltest. Reiter „Lehrgänge“: laufende Lehrgänge mit Endzeit, freie Schulräume und was als Nächstes ausgebildet werden sollte. Liest nur, handelt nie selbst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.15.4';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Es ruft /api/buildings und die Personal-Seite
   * jeder Wache (/buildings/ID/personals) ab, nacheinander und gebremst, genau wie
   * beim Öffnen der Seiten von Hand. Es wählt niemanden aus und startet keine Ausbildung.
   */

  // Oberfläche und Hintergrund-Abrufe nur auf der Hauptseite. Die Fahrzeugdaten (VREQ) und das Lesen einer
  // Personal-Seite stehen auch auf den Wachenseiten bereit (für den Ausbau-Planer).
  const MAIN = window.top === window && (location.pathname === '/' || location.pathname === '');

  const STORE_KEY = 'lssPersonalUebersicht.v1';
  const CACHE_STORE = 'lssPersonalUebersicht.daten.v1';   // abgerufene Zahlen (nicht Teil der Sicherung)
  const DEFAULTS = {
    theme: 'dark',
    parallel: 2,          // so viele Abfragen gleichzeitig
    fullCrew: true,       // jede Ausbildung für die ganze (maximale) Besatzung zählen
    wlfFromAB: true,      // WLF-Besatzung braucht die Ausbildungen der Abrollbehälter auf der Wache
    wlfExtra: [],         // diese Ausbildungen braucht jede WLF-Besatzung zusätzlich
    autoPerHour: 0,       // im Hintergrund so viele Wachen pro Stunde aktualisieren (0 = aus)
    autoAdapt: false,     // Takt aus der Wachenzahl berechnen: jede Wache einmal in maxAgeH Stunden
    stationTargets: {},   // Sollwerte einzelner Wachen: { building_id: { Ausbildung: Anzahl | -1 } }
    prio: [],             // vorgemerkte Wachen: werden bei der automatischen Aktualisierung zuerst geholt
    pauseMs: 350,         // Pause nach jeder Abfrage
    maxAgeH: 24,          // „Veraltete laden“: älter als so viele Stunden
    targets: {},          // Sollwerte: { Wachentyp: { Ausbildung: Anzahl } }, -1 = alle Angestellten
    hiddenCols: [],       // ausgeblendete Ausbildungs-Spalten
    onlyGaps: false,
    typeFilter: '',
    lstFilter: '',
    smallShare: true,     // Kleinwachen nutzen die Sollwerte der normalen Wache
    useVehicles: true,    // Bedarf aus den Fahrzeugen der Wache ableiten
    usePlanner: true,     // Ausbildungen aus den Regeln des Ausbau-Planers als Sollwerte nutzen
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s || {});
    if (!s.targets || typeof s.targets !== 'object') s.targets = {};
    if (!Array.isArray(s.hiddenCols)) s.hiddenCols = [];
    if (!s.stationTargets || typeof s.stationTargets !== 'object') s.stationTargets = {};
    return s;
  }
  let S = loadSettings();
  let saveSettings = function () { localStorage.setItem(STORE_KEY, JSON.stringify(S)); };

  // DATA[buildingId] = { t: Zeitpunkt, n: Personal, u: im Unterricht, e: { Ausbildung: Anzahl } }
  let DATA = {};
  try { DATA = JSON.parse(localStorage.getItem(CACHE_STORE)) || {}; } catch (e) { DATA = {}; }
  let saveTimer = null;
  let saveData = function () {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try { localStorage.setItem(CACHE_STORE, JSON.stringify(DATA)); } catch (e) { console.warn('[Personal-Übersicht] Speichern fehlgeschlagen:', e); }
    }, 800);
  }

  const BTYPES = {
    0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus', 5: 'RTH-Station',
    6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW-Bundesschule', 11: 'Bereitschaftspolizei',
    12: 'SEG', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum', 15: 'Wasserrettung', 16: 'Verbandszellen',
    17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)', 20: 'Rettungswache (Kleinwache)',
    21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel', 25: 'Bergrettungswache',
    26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)',
  };
  const SCHOOL_TYPES = [1, 3, 8, 10, 27];

  // Lehrgänge je Ausbildung: [Schulart, Lehrgang, Tage]
  const SCHOOLING = {"GW-Messtechnik":[["Feuerwehr","GW-Messtechnik Lehrgang",3]],"GW-Gefahrgut":[["Feuerwehr","GW-Gefahrgut Lehrgang",3]],"GW-Höhenrettung":[["Feuerwehr","Höhenrettung Lehrgang",4]],"ELW 2":[["Feuerwehr","ELW 2 Lehrgang",7]],"Wechsellader":[["Feuerwehr","Wechsellader Lehrgang",2]],"Dekon-P":[["Feuerwehr","Dekon-P Lehrgang",3]],"Feuerwehrkran":[["Feuerwehr","Feuerwehrkran Lehrgang",3]],"GW-Wasserrettung":[["Feuerwehr","GW-Wasserrettung Lehrgang",3],["Rettungsdienst","GW-Wasserrettung Lehrgang",3],["THW","Fachgruppe Wassergefahren",3]],"GW-Taucher":[["Feuerwehr","GW-Taucher Lehrgang",5],["Rettungsdienst","GW-Taucher Lehrgang",5],["THW","Fachgruppe Bergungstaucher",5]],"Notarzt":[["Feuerwehr","Notarzt-Ausbildung",7],["Rettungsdienst","Notarzt-Ausbildung",7]],"Flugfeldlöschfahrzeug":[["Feuerwehr","Flugfeldlöschfahrzeug-Ausbildung",7]],"Rettungstreppe":[["Feuerwehr","Rettungstreppen-Ausbildung",2]],"Werkfeuerwehr":[["Feuerwehr","Werkfeuerwehr-Ausbildung",2]],"Intensivpflege":[["Feuerwehr","Intensivpflege",3],["Rettungsdienst","Intensivpflege",3]],"NEA200":[["Feuerwehr","NEA200 Fortbildung",7]],"Drohnen-Schulung":[["Feuerwehr","Drohnen-Schulung",3]],"Feuerwehr-Verpflegungseinheit":[["Feuerwehr","Feuerwehr-Verpflegungseinheit",3]],"Verpflegungshelfer":[["Feuerwehr","Verpflegungshelfer",3],["Rettungsdienst","Verpflegungshelfer",3],["THW","Verpflegungshelfer",3]],"Bahnrettung":[["Feuerwehr","Bahnrettung",3]],"Wald- und Vegetationsbrandbekämpfung":[["Feuerwehr","Wald- und Vegetationsbrandbekämpfung",1]],"Zugführer (leBefKw)":[["Polizei","Zugführer (leBefKw)",7]],"Hundertschaftsführer (FüKw)":[["Polizei","Hundertschaftsführer (FüKw)",7]],"Polizeihubschrauber":[["Polizei","Polizeihubschrauber",7]],"Wasserwerfer":[["Polizei","Wasserwerfer",7]],"SEK":[["Polizei","SEK",7]],"MEK":[["Polizei","MEK",7]],"Hundeführer (Schutzhund)":[["Polizei","Hundeführer (Schutzhund)",7]],"Motorradstaffel":[["Polizei","Motorradstaffel",3]],"Brandbekämpfung":[["Polizei","Brandbekämpfung",3]],"Kriminalpolizist":[["Polizei","Kriminalpolizei",7]],"Dienstgruppenleitung":[["Polizei","Dienstgruppenleitung",7]],"Reiterstaffel":[["Polizei","Reiterstaffel",3]],"Windenoperator":[["Polizei","Windenoperator",5],["Rettungsdienst","Windenoperator",5],["Wasserrettung","Windenoperator",5]],"Lautsprecheroperator":[["Polizei","Lautsprecheroperator",3]],"Autobahnpolizei":[["Polizei","Autobahnpolizei",3]],"LNA":[["Rettungsdienst","LNA-Ausbildung",9]],"OrgL":[["Rettungsdienst","OrgL-Ausbildung",11]],"Einsatzleitung (SEG)":[["Rettungsdienst","SEG - Einsatzleitung",4]],"GW-San":[["Rettungsdienst","SEG - GW-San",3]],"Rettungshundeführer":[["Rettungsdienst","Rettungshundeführer",5]],"Drohnenoperator":[["Rettungsdienst","Drohnenoperator",3]],"Betreuungshelfer":[["Rettungsdienst","Betreuungsdienst",3]],"Höhenretter":[["Rettungsdienst","Höhenretter",5]],"EL Bergrettung":[["Rettungsdienst","Einsatzleiter Bergrettung",5]],"SEG - Technik und Sicherheit":[["Rettungsdienst","Technik und Sicherheit",5]],"Zugtrupp":[["THW","Zugtrupp",7]],"Fachgruppe Räumen":[["THW","Fachgruppe Räumen",7]],"Rettungshundeführer (THW)":[["THW","Fachgruppe Rettungshundeführer",5]],"Fachgruppe Wasserschaden/Pumpen":[["THW","Fachgruppe Wasserschaden/Pumpen",7]],"FGr SB":[["THW","Fachgruppe Schwere Bergung",7]],"FGr E":[["THW","Fachgruppe Elektroversorgung",7]],"Tr UL":[["THW","Trupp Unbemannte Luftfahrtsysteme",3]],"Fachzug Führung und Kommunikation":[["THW","Fachzug Führung und Kommunikation",7]],"Logistik-Verpflegung":[["THW","Logistik-Verpflegung",3]],"Fachgruppe Brückenbau":[["THW","Fachgruppe Brückenbau",3]],"Kranführer":[["THW","Kranführer",3]],"Seenotretter":[["Wasserrettung","Seenotretter",5]],"Hubschrauberpilot (Seenotrettung)":[["Wasserrettung","Hubschrauberpilot (Seenotrettung)",5]],"Notfallsanitäter mit Wasserrettungsausbildung":[["Wasserrettung","Wasserrettungsausbildung für Notfallsanitäter",7]]};

  // Welche Ausbildungen zu welcher Wache passen (Organisation des Personals). Komplexe: alle.
  const ORG_OF = { 0: 'Feuerwehr', 18: 'Feuerwehr', 2: 'Rettungsdienst', 20: 'Rettungsdienst', 5: 'Rettungsdienst', 12: 'Rettungsdienst',
    15: 'Rettungsdienst', 21: 'Rettungsdienst', 25: 'Rettungsdienst', 6: 'Polizei', 19: 'Polizei', 11: 'Polizei', 13: 'Polizei', 17: 'Polizei',
    24: 'Polizei', 29: 'Polizei', 9: 'THW', 26: 'Wasserrettung', 28: 'Wasserrettung' };
  // true, wenn die Ausbildung an Wachen dieses Typs vorkommen kann. Unbekannte Ausbildungen immer zeigen.
  function fitsType(tr, btype) {
    const org = ORG_OF[btype];
    const defs = SCHOOLING[tr];
    if (!org || !defs) return true;
    return defs.some((d) => d[0] === org);
  }
  function fits(tr, b) {
    if (fitsType(tr, b.building_type)) return true;
    const d = DATA[b.id];   // was die Wache schon hat oder braucht, immer zeigen
    return !!((d && d.e[tr]) || needOf(b)[tr]);
  }

  /*
   * Ausbildungsbedarf je Fahrzeugtyp: Typ-ID: [Name, Besatzung max., [[Ausbildung, Anzahl]]]
   * Anzahl 0 = die ganze Besatzung braucht sie. Namen wie in der Personal-Liste des Spiels.
   * Ausbildungen laut Fahrzeugmarkt (Dezember 2026). Bei Fahrzeugen mit Besatzung zählt immer die ganze Besatzung,
   * auch wenn das Spiel weniger verlangt. Zum Ändern hier die 0 durch eine Anzahl ersetzen.
   */
  const VREQ = {
    12:["GW-Messtechnik",3,[["GW-Messtechnik", 0]]],
    27:["GW-Gefahrgut",3,[["GW-Gefahrgut", 0]]],
    29:["NEF",2,[["Notarzt", 0]]],
    31:["RTH",2,[["Notarzt", 0]]],
    33:["GW-Höhenrettung",9,[["GW-Höhenrettung", 0]]],
    34:["ELW 2",6,[["ELW 2", 0]]],
    35:["leBefKw",3,[["Zugführer (leBefKw)", 0]]],
    40:["MTW-TZ",4,[["Zugtrupp", 0]]],
    42:["LKW K 9",3,[["Fachgruppe Räumen", 0]]],
    45:["MLW 5",6,[["Fachgruppe Räumen", 0]]],
    46:["WLF",3,[["Wechsellader", 0]]],
    51:["FüKW (Polizei)",3,[["Hundertschaftsführer (FüKw)", 0]]],
    53:["Dekon-P",6,[["Dekon-P", 0]]],
    54:["AB-Dekon-P",0,[["Dekon-P", 0]]],
    55:["KdoW-LNA",1,[["LNA", 0]]],
    56:["KdoW-OrgL",1,[["OrgL", 0]]],
    57:["FwK",2,[["Feuerwehrkran", 0]]],
    59:["ELW 1 (SEG)",2,[["Einsatzleitung (SEG)", 0]]],
    60:["GW-San",6,[["GW-San", 0]]],
    61:["Polizeihubschrauber",3,[["Polizeihubschrauber", 0]]],
    63:["GW-Taucher",2,[["GW-Taucher", 0]]],
    64:["GW-Wasserrettung",6,[["GW-Wasserrettung", 0]]],
    66:["Anh MzB",0,[["GW-Wasserrettung", 0]]],
    67:["Anh SchlB",0,[["GW-Wasserrettung", 0]]],
    68:["Anh MzAB",0,[["GW-Wasserrettung", 0]]],
    69:["Tauchkraftwagen",2,[["GW-Taucher", 0]]],
    70:["MZB",0,[["GW-Wasserrettung", 0]]],
    71:["AB-MZB",0,[["GW-Wasserrettung", 0]]],
    72:["WaWe 10",5,[["Wasserwerfer", 0]]],
    73:["GRTW",6,[["Notarzt", 0]]],
    74:["NAW",3,[["Notarzt", 0]]],
    75:["FLF",3,[["Flugfeldlöschfahrzeug", 0]]],
    76:["Rettungstreppe",2,[["Rettungstreppe", 0]]],
    79:["SEK - ZF",4,[["SEK", 0]]],
    80:["SEK - MTF",9,[["SEK", 0]]],
    81:["MEK - ZF",4,[["MEK", 0]]],
    82:["MEK - MTF",9,[["MEK", 0]]],
    83:["GW-Werkfeuerwehr",9,[["Werkfeuerwehr", 0]]],
    84:["ULF mit Löscharm",3,[["Werkfeuerwehr", 0]]],
    85:["TM 50",3,[["Werkfeuerwehr", 0]]],
    86:["Turbolöscher",3,[["Werkfeuerwehr", 0]]],
    91:["Rettungshundefahrzeug",5,[["Rettungshundeführer", 0]]],
    92:["Anh Hund",0,[["Rettungshundeführer (THW)", 4]]],
    94:["DHuFüKW",2,[["Hundeführer (Schutzhund)", 0]]],
    95:["Polizeimotorrad",1,[["Motorradstaffel", 0]]],
    96:["Außenlastbehälter (allgemein)",0,[["Brandbekämpfung", 0]]],
    97:["ITW",3,[["Intensivpflege", 0], ["Notarzt", 0]]],
    98:["Zivilstreifenwagen",2,[["Kriminalpolizist", 0]]],
    100:["MLW 4",7,[["Fachgruppe Wasserschaden/Pumpen", 0]]],
    101:["Anh SwPu",0,[["Fachgruppe Wasserschaden/Pumpen", 1]]],
    102:["Anh 7",0,[["Fachgruppe Wasserschaden/Pumpen", 1]]],
    103:["FuStW (DGL)",2,[["Dienstgruppenleitung", 0]]],
    109:["MzGW SB",9,[["FGr SB", 0]]],
    112:["NEA200",0,[["FGr E", 1]]],
    113:["NEA200",0,[["NEA200", 1]]],
    125:["MTW-Tr UL",4,[["Tr UL", 0]]],
    126:["MTF Drohne",5,[["Drohnen-Schulung", 0]]],
    127:["GW-UAS",4,[["Drohnenoperator", 0]]],
    128:["ELW Drohne",5,[["Drohnen-Schulung", 0]]],
    129:["ELW 2 Drohne",6,[["Drohnen-Schulung", 0], ["ELW 2", 0]]],
    130:["GW-Bt",3,[["Betreuungshelfer", 0], ["Verpflegungshelfer", 0]]],
    131:["Bt-Kombi",9,[["Betreuungshelfer", 0]]],
    133:["Bt LKW",3,[["Betreuungshelfer", 0], ["Verpflegungshelfer", 0]]],
    134:["Pferdetransporter klein",4,[["Reiterstaffel", 0]]],
    135:["Pferdetransporter groß",2,[["Reiterstaffel", 0]]],
    136:["Anh Pferdetransport",0,[["Reiterstaffel", 0]]],
    138:["GW-Verpflegung",6,[["Feuerwehr-Verpflegungseinheit", 0], ["Verpflegungshelfer", 0]]],
    139:["GW-Küche",3,[["Feuerwehr-Verpflegungseinheit", 0], ["Verpflegungshelfer", 0]]],
    140:["MTW-Verpflegung",6,[["Feuerwehr-Verpflegungseinheit", 0]]],
    144:["FüKW (THW)",4,[["Fachzug Führung und Kommunikation", 0]]],
    145:["FüKomKW",7,[["Fachzug Führung und Kommunikation", 0]]],
    147:["FmKW",7,[["Fachzug Führung und Kommunikation", 0]]],
    148:["MTW-FGr K",4,[["Fachzug Führung und Kommunikation", 0]]],
    149:["GW-Bergrettung (NEF)",6,[["Notarzt", 0]]],
    151:["ELW Bergrettung",3,[["EL Bergrettung", 0]]],
    153:["Hundestaffel (Bergrettung)",5,[["Rettungshundeführer", 0]]],
    155:["Anh Höhenrettung (Bergrettung)",0,[["Höhenretter", 4]]],
    156:["Polizeihubschrauber mit verbauter Winde",3,[["Polizeihubschrauber", 0], ["Windenoperator", 0]]],
    157:["RTH Winde",2,[["Windenoperator", 0], ["Notarzt", 0]]],
    158:["GW-Höhenrettung (Bergrettung)",4,[["Höhenretter", 0]]],
    159:["Seenotrettungskreuzer",9,[["Seenotretter", 0]]],
    161:["Hubschrauber (Seenotrettung)",4,[["Hubschrauberpilot (Seenotrettung)", 0], ["Windenoperator", 0], ["Notfallsanitäter mit Wasserrettungsausbildung", 0]]],
    162:["RW-Schiene",3,[["Bahnrettung", 0]]],
    163:["HLF Schiene",9,[["Bahnrettung", 0]]],
    165:["LauKw",5,[["Lautsprecheroperator", 0]]],
    171:["GW-TeSi",5,[["SEG - Technik und Sicherheit", 0]]],
    172:["LKW Technik (Notstrom)",6,[["SEG - Technik und Sicherheit", 0]]],
    173:["MTW-TeSi",7,[["SEG - Technik und Sicherheit", 0]]],
    174:["Anh TeSi",0,[["SEG - Technik und Sicherheit", 2]]],
    175:["Anh NEA 50",0,[["SEG - Technik und Sicherheit", 2]]],
    176:["LKW 7 Lbw (FGr Log-V)",3,[["Logistik-Verpflegung", 0], ["Verpflegungshelfer", 0]]],
    177:["MTW-FGr Log-V",5,[["Logistik-Verpflegung", 0]]],
    180:["AB-NEA200",0,[["NEA200", 1]]],
    181:["MzGW (FGr BrB)",9,[["Fachgruppe Brückenbau", 0]]],
    182:["Mobilkran",1,[["Kranführer", 0]]],
    183:["Anh Plattform (FGr BrB)",0,[["Fachgruppe Brückenbau", 6]]],
    184:["FuStW (AP)",2,[["Autobahnpolizei", 0]]],
    187:["TLF 3000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    188:["TLF 5000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    189:["GTLF 10000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    190:["GW-Waldbrand",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    191:["Anh Waldbrand",0,[["Wald- und Vegetationsbrandbekämpfung", 1]]],
    192:["AB-Waldbrand",0,[["Wald- und Vegetationsbrandbekämpfung", 1]]],
    193:["ITH",4,[["Intensivpflege", 0], ["Notarzt", 0]]],
  };

  // Ausbildungsnamen vereinheitlichen: Groß-/Kleinschreibung, Leerzeichen und Bindestriche sind egal
  // (z. B. „Hundertschaftsführer (FüKW)“ im Spiel = „Hundertschaftsführer (FüKw)“ in den Fahrzeugdaten)
  const normName = (n) => String(n || '').toLowerCase().replace(/[\s\-–_.]+/g, '').replace(/ß/g, 'ss');
  const CANON = {};
  Object.keys(SCHOOLING).forEach((n) => { CANON[normName(n)] = n; });
  Object.values(VREQ).forEach((v) => v[2].forEach(([n]) => { if (!CANON[normName(n)]) CANON[normName(n)] = n; }));
  const canon = (n) => CANON[normName(n)] || n;
  function canonData(d) {
    if (!d || !d.e) return d;
    const e = {};
    for (const [k, v] of Object.entries(d.e)) { const c = canon(k); e[c] = (e[c] || 0) + v; }
    d.e = e;
    return d;
  }
  Object.values(DATA).forEach(canonData);

  // Wechselladerfahrzeuge und Abrollbehälter (AB-…)
  const WLF_TYPES = [46];
  // Ausbildungen, die für eine WLF-Besatzung keinen Sinn ergeben (nicht zur Auswahl)
  const WLF_NOT = ['Feuerwehrkran', 'Flugfeldlöschfahrzeug', 'GW-Messtechnik', 'Intensivpflege', 'Notarzt', 'Rettungstreppe'];
  const isAB = (t) => !!(VREQ[t] && /^AB-/.test(VREQ[t][0]));
  const AB_TRAININGS = [...new Set(Object.keys(VREQ).filter(isAB).flatMap((t) => VREQ[t][2].map((x) => x[0])))];

  const typeName = (t) => BTYPES[t] || ('Gebäudetyp ' + t);
  // Kleinwache -> normale Wache (für gemeinsame Sollwerte)
  const SMALL = { 18: 0, 19: 6, 20: 2 };
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const tKey = (t) => (S.smallShare && SMALL[t] != null ? SMALL[t] : t);
  const tKeyName = (k) => typeName(k) + (S.smallShare && Object.values(SMALL).includes(Number(k)) ? ' (inkl. Kleinwachen)' : '');

  /* ------------------------------------------------------------------ *
   * Daten abrufen (nur lesen)
   * ------------------------------------------------------------------ */
  // Gemeinsame Datenbasis der Skriptzentrale nutzen (lädt Wachen/Fahrzeuge nur einmal für alle Module), sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  let BUILDINGS = null;       // Liste aus /api/buildings
  let buildingsLoading = null;
  let VBY = {};               // building_id -> Fahrzeuge aus /api/vehicles
  let vehiclesOk = null;      // true/false nach dem Laden

  function loadBuildings(force) {
    if (BUILDINGS && !force) return Promise.resolve(BUILDINGS);
    if (buildingsLoading) return buildingsLoading;
    const vehicles = lssJson('/api/vehicles', { force })
      .then((list) => {
        VBY = {};
        (Array.isArray(list) ? list : []).forEach((v) => { (VBY[v.building_id] = VBY[v.building_id] || []).push(v); });
        vehiclesOk = true;
      })
      .catch((e) => { vehiclesOk = false; console.warn('[Personal-Übersicht] /api/vehicles:', e); });
    buildingsLoading = lssJson('/api/buildings', { force })
      .then((list) => vehicles.then(() => { // Kleinwachen meldet die API als Typ 0/2/6 mit small_building: hier als 18/20/19 führen (Kopien, Datenbasis nicht verändern)
        BUILDINGS = (Array.isArray(list) ? list : []).map((b) => (b.small_building && SMALL_OF[b.building_type] != null ? Object.assign({}, b, { building_type: SMALL_OF[b.building_type] }) : b)); BUILDINGS.at = Date.now(); return BUILDINGS; }))
      .finally(() => { buildingsLoading = null; });
    return buildingsLoading;
  }

  // Personal-Tabelle einer Wache auswerten. Spalten werden über die Überschrift gefunden.
  function parsePersonals(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('#personal_table') ||
      Array.from(doc.querySelectorAll('table')).find((t) => /Ausbildung/i.test((t.querySelector('thead') || t).textContent));
    if (!table) return null;
    const heads = Array.from(table.querySelectorAll('thead th'));
    let eCol = heads.findIndex((th) => /Ausbildung/i.test(th.textContent));
    let sCol = heads.findIndex((th) => /Status/i.test(th.textContent));
    if (eCol < 0) eCol = 1;
    // Spalte „Gebunden an“ (Fahrzeug, dem die Person fest zugewiesen ist); sonst die Spalte nach den Ausbildungen
    let bCol = heads.findIndex((th) => /Gebunden|Fahrzeug|zugewiesen/i.test(th.textContent));
    if (bCol < 0 || bCol === eCol) bCol = eCol + 1;
    const rows = Array.from(table.querySelectorAll('tbody tr')).filter((tr) => tr.children.length > eCol);
    const e = {};
    let u = 0, f = 0;
    const fs = {};   // freie Personen nach Ausbildungs-Kombination: { 'A|B': Anzahl, '': ohne Ausbildung }
    for (const tr of rows) {
      // Ausbildungen können mit Komma, Zeilenumbruch oder als eigene Elemente (Labels) im Feld stehen
      const cell = tr.children[eCol].cloneNode(true);
      cell.querySelectorAll('br').forEach((br) => br.replaceWith(','));
      cell.querySelectorAll('span,a,div,li,p,small,label').forEach((el) => el.append(','));
      const parts = (cell.textContent || '').split(/[,;\n]/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const set = [...new Set(parts.map(canon))];
      for (const p of set) e[p] = (e[p] || 0) + 1;
      const bound = tr.children[bCol] && (tr.children[bCol].textContent || '').trim().length > 0;
      if (!bound) { f++; const k = set.sort().join('|'); fs[k] = (fs[k] || 0) + 1; }
      const st = sCol >= 0 && tr.children[sCol] ? tr.children[sCol].textContent : tr.textContent;
      if (/Unterricht|in Ausbildung/i.test(st || '')) u++;
    }
    return { n: rows.length, u, e, f, fs };
  }

  const queue = [];
  let running = 0;
  let loadGen = 0;
  const failed = {};
  const progress = { total: 0, done: 0 };

  function enqueue(ids) {
    const set = new Set(queue);
    ids.forEach((id) => { id = String(id); if (!set.has(id)) { queue.push(id); set.add(id); } });
    progress.total = progress.done + queue.length + running;
    pump();
    renderStatus();
  }
  function stopLoading() { queue.length = 0; loadGen++; progress.total = progress.done + running; renderStatus(); }

  function pump() {
    while (running < Math.max(1, Math.min(10, S.parallel)) && queue.length) {
      const id = queue.shift();
      const myGen = loadGen;
      running++;
      fetch('/buildings/' + encodeURIComponent(id) + '/personals', { credentials: 'include' })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((html) => {
          const res = parsePersonals(html);
          if (!res) throw new Error('Personal-Tabelle nicht gefunden');
          res.t = Date.now();
          DATA[id] = res;
          delete failed[id];
          saveData();
        })
        .catch((e) => { failed[id] = e.message; console.warn('[Personal-Übersicht] Wache ' + id + ':', e.message); })
        .finally(() => {
          progress.done++;
          setTimeout(() => { running--; if (myGen === loadGen) pump(); else if (!running) renderStatus(); scheduleRender(); }, Math.max(0, S.pauseMs));
        });
    }
  }

  function staffBuildings() {
    return (BUILDINGS || []).filter((b) => (b.personal_count || 0) > 0 && !SCHOOL_TYPES.includes(b.building_type) && b.building_type !== 7 && b.building_type !== 4);
  }
  function loadAll(mode) {
    const maxAge = Math.max(1, S.maxAgeH) * 3600e3;
    const ids = staffBuildings().filter((b) => {
      const d = DATA[b.id];
      if (mode === 'all') return true;
      return !d || Date.now() - d.t > maxAge || failed[b.id];
    }).map((b) => b.id);
    progress.done = 0;
    enqueue(ids);
  }

  /* ------------------------------------------------------------------ *
   * Auswertung
   * ------------------------------------------------------------------ */
  function allTrainings() {
    const tot = {};
    for (const b of staffBuildings()) {
      const d = DATA[b.id];
      if (d) for (const [k, v] of Object.entries(d.e)) tot[k] = (tot[k] || 0) + v;
    }
    for (const t of Object.values(S.targets)) for (const k of Object.keys(t || {})) if (!(k in tot)) tot[k] = 0;
    for (const b of staffBuildings()) for (const k of Object.keys(needOf(b))) if (!(k in tot)) tot[k] = 0;
    return Object.keys(tot).sort((a, b) => tot[b] - tot[a] || a.localeCompare(b, 'de')).map((k) => ({ name: k, total: tot[k] }));
  }
  // Bedarf je Ausbildung: Summe über die Fahrzeuge der Wache, mindestens aber der eigene Sollwert
  const needCache = new Map();
  function needOf(b) {
    if (needCache.has(b.id)) return needCache.get(b.id);
    const need = {};
    if (S.useVehicles) {
      const add = (tr, k, label) => {
        if (!(k > 0)) return;
        const x = need[tr] = need[tr] || { veh: 0, own: 0, src: [] };
        x.veh += k;
        x.src.push(label + ' (' + k + ')');
      };
      const vs = VBY[b.id] || [];
      const seatsOf = (v) => {
        const o = v.max_personnel_override;
        if (o != null && o !== '' && !isNaN(Number(o))) return Number(o);
        const req = VREQ[v.vehicle_type];
        return req ? req[1] : (WLF_TYPES.includes(Number(v.vehicle_type)) ? 3 : 0);
      };
      for (const v of vs) {
        const req = VREQ[v.vehicle_type];
        if (!req || isAB(v.vehicle_type)) continue;
        const seats = seatsOf(v);
        for (const [tr, n] of req[2]) {
          const k = S.fullCrew ? seats : (n > 0 ? Math.min(n, seats || n) : seats);
          add(tr, k, v.caption || req[0]);
        }
      }
      // Wechsellader: die Besatzung aller WLF der Wache braucht die Ausbildungen der Abrollbehälter
      const wlfs = vs.filter((v) => WLF_TYPES.includes(Number(v.vehicle_type)));
      const wlfSeats = wlfs.reduce((n, v) => n + seatsOf(v), 0);
      if (wlfSeats) {
        const abTr = {};
        if (S.wlfFromAB) for (const v of vs) if (isAB(v.vehicle_type)) for (const [tr] of VREQ[v.vehicle_type][2]) (abTr[tr] = abTr[tr] || []).push(v.caption || VREQ[v.vehicle_type][0]);
        for (const tr of (S.wlfExtra || []).filter((n) => !WLF_NOT.includes(canon(n)))) (abTr[canon(tr)] = abTr[canon(tr)] || []).push('Auswahl');
        for (const [tr, srcs] of Object.entries(abTr)) add(tr, wlfSeats, 'WLF für ' + [...new Set(srcs)].join(', '));
      }
    }
    const t = S.targets[tKey(b.building_type)] || {};
    const d = DATA[b.id];
    const staff = d ? d.n : (b.personal_count || 0);
    for (const [tr0, want] of Object.entries(t)) {
      const tr = canon(tr0);
      if (want === -1) { const x = need[tr] = need[tr] || { veh: 0, own: 0, src: [] }; x.own = staff; x.all = true; }
      else if (want > 0) (need[tr] = need[tr] || { veh: 0, own: 0, src: [] }).own = want;
    }
    // Regeln des Ausbau-Planers (Feld „Ausbildungen → Personal-Übersicht“), z. B. mehr Notärzte an jeder 10. Rettungswache
    const AP = window.__lssAusbauPlaner;
    if (S.usePlanner && AP && AP.trainOf) {
      let pt = {};
      try { pt = AP.trainOf(b) || {}; } catch (e) { pt = {}; }
      for (const [tr0, x0] of Object.entries(pt)) {
        const tr = canon(tr0);
        const v = x0.n === -1 ? staff : x0.n;
        if (!(v > 0)) continue;
        const x = need[tr] = need[tr] || { veh: 0, own: 0, src: [] };
        if (v > x.own) { x.own = v; x.all = x0.n === -1; x.plan = x0.rules.join(' + '); }
      }
    }
    for (const [tr0, want] of Object.entries(S.stationTargets[b.id] || {})) {
      const tr = canon(tr0);
      const v = want === -1 ? staff : want;
      if (!(v > 0)) continue;
      const x = need[tr] = need[tr] || { veh: 0, own: 0, src: [] };
      if (v >= x.own) { x.own = v; x.all = want === -1; x.station = true; x.plan = null; }
    }
    for (const x of Object.values(need)) x.want = Math.max(x.veh, x.own);
    needCache.set(b.id, need);
    return need;
  }
  function targetOf(b, tr) { const x = needOf(b)[tr]; return x ? x.want : 0; }
  function gapsOf(b) {
    const d = DATA[b.id];
    let sum = 0;
    const list = [];
    for (const [tr, x] of Object.entries(needOf(b))) {
      if (!(x.want > 0)) continue;
      const have = d ? (d.e[tr] || 0) : 0;
      if (d && have < x.want) { sum += x.want - have; list.push({ tr, have, want: x.want, src: x.src, own: x.own }); }
    }
    return { sum, list, any: Object.keys(needOf(b)).length > 0 };
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'value') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--gap:rgba(255,123,114,.16)';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--gap:rgba(201,48,44,.1)';
  const CSS = `
  .lpu-theme{${VARS}}
  .lpu-theme.light{${VARS_LIGHT}}
  #lpu-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lpu-box{background:var(--bg);color:var(--fg);width:min(1400px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5);position:relative}
  #lpu-box *{box-sizing:border-box}
  #lpu-box,#lpu-box p,#lpu-box label,#lpu-box span,#lpu-box h3,#lpu-box legend,#lpu-box td,#lpu-box th{color:var(--fg)}
  #lpu-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lpu-box header h3{margin:0;font-size:16px;flex:1}
  #lpu-box .muted{color:var(--fg2) !important}
  #lpu-box .ok{color:var(--ok) !important}
  #lpu-box .warn{color:var(--warn) !important}
  #lpu-box .err{color:var(--err) !important}
  #lpu-box a{color:var(--link)}
  #lpu-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lpu-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lpu-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lpu-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lpu-status{padding:6px 14px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px}
  #lpu-body{flex:1;overflow:auto;padding:0 14px 12px;overscroll-behavior:contain}
  #lpu-overlay{overscroll-behavior:contain}
  .lpu-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lpu-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff !important}
  .lpu-btn:disabled{opacity:.5;cursor:default}
  .lpu-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lpu-box input[type=text],#lpu-box input[type=number],#lpu-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lpu-box input[type=number]{width:64px}
  #lpu-box option{color:var(--in-fg);background:var(--in-bg)}
  #lpu-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center;cursor:pointer}
  #lpu-box details{position:relative}
  #lpu-box details summary{cursor:pointer;list-style:none}
  #lpu-box details .lpu-cols{position:absolute;z-index:3;background:var(--bg2);border:1px solid var(--line);border-radius:6px;padding:8px 10px;max-height:50vh;overflow:auto;min-width:260px;box-shadow:0 6px 20px rgba(0,0,0,.4)}
  #lpu-box details .lpu-cols label{display:flex;margin:2px 0}
  #lpu-tbl{border-collapse:separate;border-spacing:0;font-size:12px;min-width:100%}
  #lpu-tbl th,#lpu-tbl td{border-bottom:1px solid var(--line);padding:3px 6px;white-space:nowrap;text-align:right}
  #lpu-tbl th{position:sticky;top:0;background:var(--bg2);z-index:2;cursor:pointer;user-select:none;vertical-align:bottom}
  #lpu-tbl th.tr{writing-mode:vertical-rl;transform:rotate(180deg);text-align:left;max-height:150px;font-weight:normal;padding:6px 3px}
  #lpu-tbl th.sorted{color:var(--accent) !important}
  #lpu-tbl td.l,#lpu-tbl th.l{text-align:left}
  #lpu-tbl td.name{position:sticky;left:0;background:var(--bg);max-width:260px;overflow:hidden;text-overflow:ellipsis}
  #lpu-tbl th.name{left:0;z-index:3}
  #lpu-tbl tbody tr:hover td{background:var(--bg3)}
  #lpu-tbl td.gap{background:var(--gap);color:var(--err) !important;font-weight:600;cursor:pointer}
  #lpu-tbl td.met{color:var(--ok) !important}
  #lpu-tbl td.zero{color:var(--fg2) !important}
  #lpu-tbl td.click{cursor:pointer}
  #lpu-tbl tfoot td{background:var(--bg2);font-weight:600;border-top:2px solid var(--line)}
  #lpu-tbl tfoot td.name{background:var(--bg2)}
  .lpu-pop{position:fixed;z-index:100001;background:var(--bg2);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 10px;box-shadow:0 6px 20px rgba(0,0,0,.5);font:12px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:340px}
  .lpu-pop a{display:block;color:var(--link)}
  .lpu-pop b,.lpu-pop span{color:var(--fg)}
  #lpu-box fieldset{border:1px solid var(--line);border-radius:6px;margin:12px 0;padding:8px 12px}
  #lpu-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lpu-box .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  .lpu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:4px 16px}
  .lpu-trow{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .lpu-tin{display:inline-flex;gap:8px;align-items:center}
  .lpu-mini{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:3px;padding:0 4px;font-size:11px;line-height:16px;cursor:pointer;margin-right:2px;opacity:.6}
  .lpu-mini:hover,.lpu-mini.on{opacity:1}
  .lpu-mini.on{border-color:var(--warn)}
  .lpu-sug{border-collapse:collapse;width:100%}
  .lpu-sug td{border-top:1px solid var(--line);padding:3px 8px 3px 0;vertical-align:top;white-space:normal}
  .lpu-sug td.l{text-align:left}
  .lpu-ctab th{text-align:right;padding:3px 8px 3px 0;font-weight:600;white-space:nowrap;user-select:none}.lpu-ctab th.l{text-align:left}.lpu-ctab th.sorted{color:var(--accent) !important}
  .lpu-ctab td{text-align:right;white-space:nowrap}.lpu-ctab td.l{text-align:left;white-space:normal}.lpu-ctab tfoot td{font-weight:600}
  .lpu-grp{margin:4px 0 6px}.lpu-grp>summary{cursor:pointer;padding:4px 0;list-style:none}.lpu-grp>summary::-webkit-details-marker{display:none}.lpu-grp>summary::before{content:'▸ '}.lpu-grp[open]>summary::before{content:'▾ '}.lpu-ctab td.l+td.l,.lpu-ctab td:last-child,.lpu-ctab th:last-child{padding-left:14px}
  `;
  function ensureStyle() { if (!document.getElementById('lpu-style')) document.head.append(h('style', { id: 'lpu-style' }, CSS)); }
  function themeClass() { return 'lpu-theme' + (S.theme === 'light' ? ' light' : ''); }

  let tab = 'table';
  let sortKey = 'gaps', sortDir = -1;
  let search = '';

  let scrollLock = null;
  function closeUI() {
    const ov = document.getElementById('lpu-overlay');
    if (ov) ov.remove();
    closePop();
    if (scrollLock) { document.documentElement.style.overflow = scrollLock.html; document.body.style.overflow = scrollLock.body; scrollLock = null; }
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (document.querySelector('.lpu-pop')) closePop(); else closeUI();
  }

  function openUI() {
    closeUI();
    ensureStyle();
    const ov = h('div', { id: 'lpu-overlay', onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lpu-box', class: themeClass(), role: 'dialog', 'aria-label': 'Personal-Übersicht' },
        h('header', null,
          h('h3', null, 'Personal-Übersicht ', h('span', { class: 'muted', style: { fontSize: '12px', fontWeight: 'normal' } }, 'v' + VERSION)),
          h('button', { class: 'lpu-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lpu-tabs' },
          [['table', 'Wachen'], ['suggest', 'Vorschläge'], ['courses', 'Lehrgänge'], ['targets', 'Sollwerte'], ['station', 'Wachen-Sollwerte'], ['settings', 'Einstellungen']].map(([k, l]) =>
            h('button', { 'data-tab': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lpu-status' }),
        h('div', { id: 'lpu-bar' }),
        h('div', { id: 'lpu-body' })));
    document.body.append(ov);
    // Seite dahinter nicht mitscrollen
    scrollLock = { html: document.documentElement.style.overflow, body: document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onEsc, true);
    // Nur einmal zeichnen: erst wenn alles da ist, was die Tabelle braucht
    const AP = window.__lssAusbauPlaner, early = !!BUILDINGS;
    let plan = null;
    if (S.usePlanner && AP && AP.trainReady && !AP.trainReady() && !render.apWait) { render.apWait = true; plan = AP.load().catch(() => null); }
    if (early && !plan) render(); else renderStatus();
    Promise.all([loadBuildings(), plan]).then(() => {
      // Beim ersten Öffnen ohne Daten: fehlende gleich laden
      const first = !staffBuildings().some((b) => DATA[b.id]);
      if (first) loadAll('missing');
      if (first || !early || plan) render();
    }).catch((e) => {
      const st = document.getElementById('lpu-status');
      if (st) { st.innerHTML = ''; st.append(h('span', { class: 'err' }, 'Wachenliste konnte nicht geladen werden: ' + e.message)); }
    });
  }

  let renderTimer = null, took = 0;   // Dauer des letzten Zeichnens: große Tabellen beim Laden seltener neu zeichnen
  function scheduleRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(() => {
      renderTimer = null;
      if (tab !== 'table') { renderStatus(); return; }
      const t = performance.now();
      render(true);
      took = performance.now() - t;
    }, Math.min(3000, Math.max(400, took * 10)));
  }

  function render(keepScroll) {
    const box = document.getElementById('lpu-box');
    if (!box) return;
    needCache.clear();
    const AP = window.__lssAusbauPlaner;
    if (S.usePlanner && AP && AP.trainReady && !AP.trainReady() && !render.apWait) {
      render.apWait = true;   // Wachennummer nach Bau-Reihenfolge: der Ausbau-Planer braucht erst die Wachenliste
      AP.load().then(() => render(true));
    }
    box.className = themeClass();
    box.querySelectorAll('#lpu-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const body = document.getElementById('lpu-body');
    const bar = document.getElementById('lpu-bar');
    const top = body.scrollTop, left = body.scrollLeft;
    renderStatus();
    if (tab === 'table') {
      if (!keepScroll || !bar.childElementCount) renderBar(bar);
      body.innerHTML = '';
      renderTable(body);
      if (keepScroll) { body.scrollTop = top; body.scrollLeft = left; }
    } else {
      bar.innerHTML = '';
      bar.style.display = 'none';
      body.innerHTML = '';
      if (tab === 'targets') renderTargets(body); else if (tab === 'suggest') renderSuggest(body); else if (tab === 'courses') renderCourses(body); else if (tab === 'station') renderStation(body); else renderSettings(body);
      return;
    }
    bar.style.display = '';
  }

  function renderStatus() {
    const st = document.getElementById('lpu-status');
    if (!st) return;
    st.innerHTML = '';
    if (!BUILDINGS) { st.append(h('span', { class: 'muted' }, 'Lade Wachenliste …')); return; }
    const list = staffBuildings();
    const have = list.filter((b) => DATA[b.id]).length;
    const busy = running > 0 || queue.length > 0;
    const nFail = Object.keys(failed).length;
    const oldest = list.reduce((m, b) => (DATA[b.id] ? Math.min(m, DATA[b.id].t) : m), Infinity);
    st.append(...[
      h('span', null, have + ' von ' + list.length + ' Wachen mit Personal geladen'),
      busy ? h('span', { class: 'warn' }, '· lädt ' + progress.done + ' / ' + progress.total + ' …') : null,
      nFail ? h('span', { class: 'err', title: Object.entries(failed).slice(0, 10).map(([k, v]) => k + ': ' + v).join('\n') }, '· ' + nFail + ' fehlgeschlagen') : null,
      !busy && oldest < Infinity ? h('span', { class: 'muted' }, '· Stand ab ' + new Date(oldest).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })) : null,
      h('span', { style: { flex: '1' } }),
      busy
        ? h('button', { class: 'lpu-btn', onclick: stopLoading }, 'Abbrechen')
        : [
          h('button', { class: 'lpu-btn primary', title: 'Wachen ohne Daten, mit Fehler oder älter als ' + S.maxAgeH + ' h', onclick: () => loadAll('missing') }, 'Fehlende/veraltete laden'),
          h('button', { class: 'lpu-btn', onclick: () => { SCH = null; loadBuildings(true).then(() => loadAll('all')); } }, 'Alle neu laden'),
        ]].flat().filter(Boolean));
  }

  function renderBar(bar) {
    bar.innerHTML = '';
    const lsts = (BUILDINGS || []).filter((b) => b.building_type === 7).sort((a, b) => String(a.caption).localeCompare(String(b.caption), 'de'));
    const types = [...new Set(staffBuildings().map((b) => b.building_type))].sort((a, b) => typeName(a).localeCompare(typeName(b), 'de'));
    const q = h('input', { type: 'text', placeholder: 'Wache suchen …', value: search, style: { width: '180px' }, oninput: () => { search = q.value; render(true); } });
    const typeSel = h('select', { onchange: () => { S.typeFilter = typeSel.value; saveSettings(); render(true); } },
      h('option', { value: '' }, 'Alle Wachentypen'), types.map((t) => h('option', { value: String(t), selected: String(S.typeFilter) === String(t) }, typeName(t))));
    const lstSel = h('select', { onchange: () => { S.lstFilter = lstSel.value; saveSettings(); render(true); } },
      h('option', { value: '' }, 'Alle Leitstellen'), lsts.map((b) => h('option', { value: String(b.id), selected: String(S.lstFilter) === String(b.id) }, b.caption)));
    const gaps = h('input', { type: 'checkbox', checked: S.onlyGaps, onchange: () => { S.onlyGaps = gaps.checked; saveSettings(); render(true); } });
    const vis = visibleRows();
    const trs = allTrainings().filter((t) => vis.some((b) => fits(t.name, b)));
    const cols = h('details', null, h('summary', { class: 'lpu-btn' }, 'Spalten (' + trs.filter((t) => !S.hiddenCols.includes(t.name)).length + '/' + trs.length + ')'),
      h('div', { class: 'lpu-cols' },
        h('div', { class: 'row' },
          h('button', { class: 'lpu-btn', onclick: () => { S.hiddenCols = []; saveSettings(); render(); } }, 'Alle'),
          h('button', { class: 'lpu-btn', onclick: () => { S.hiddenCols = trs.map((t) => t.name); saveSettings(); render(); } }, 'Keine'),
          h('button', { class: 'lpu-btn', title: 'Nur Ausbildungen, die laut Fahrzeugen oder Sollwerten gebraucht werden', onclick: () => {
            const wanted = new Set(staffBuildings().flatMap((b) => Object.keys(needOf(b))));
            S.hiddenCols = trs.map((t) => t.name).filter((n) => !wanted.has(n)); saveSettings(); render();
          } }, 'Mit Bedarf')),
        trs.map((t) => {
          const cb = h('input', { type: 'checkbox', checked: !S.hiddenCols.includes(t.name), onchange: () => {
            S.hiddenCols = S.hiddenCols.filter((n) => n !== t.name);
            if (!cb.checked) S.hiddenCols.push(t.name);
            saveSettings(); render(true);
          } });
          return h('label', null, cb, t.name, h('span', { class: 'muted' }, '(' + t.total + ')'));
        })));
    bar.append(q, typeSel, lstSel, h('label', null, gaps, 'Nur Wachen mit Lücken'), cols,
      h('button', { class: 'lpu-btn', onclick: exportCsv }, 'Als CSV speichern'));
  }

  function visibleRows() {
    const s = search.trim().toLowerCase();
    return staffBuildings().filter((b) => {
      if (S.typeFilter !== '' && String(b.building_type) !== String(S.typeFilter)) return false;
      if (S.lstFilter && String(b.leitstelle_building_id) !== String(S.lstFilter)) return false;
      if (s && !String(b.caption || '').toLowerCase().includes(s)) return false;
      if (S.onlyGaps && !(gapsOf(b).sum > 0)) return false;
      return true;
    });
  }
  function lstName(b) {
    const l = b.leitstelle_building_id && (BUILDINGS || []).find((x) => x.id === b.leitstelle_building_id);
    return l ? l.caption : '';
  }

  function sortValue(b, key) {
    const d = DATA[b.id];
    if (key === 'name') return String(b.caption || '').toLowerCase();
    if (key === 'type') return typeName(b.building_type);
    if (key === 'lst') return lstName(b).toLowerCase();
    if (key === 'staff') return d ? d.n : (b.personal_count || 0);
    if (key === 'target') return b.personal_count_target || 0;
    if (key === 'edu') return d ? d.u : -1;
    if (key === 'gaps') return gapsOf(b).sum;
    if (key === 'upd') { const t = (schedCache || {})[b.id]; return t || ((DATA[b.id] || {}).t || 0); }
    if (key.startsWith('tr:')) return d ? (d.e[key.slice(3)] || 0) : -1;
    return 0;
  }

  let schedCache = null;
  function renderTable(body) {
    if (!BUILDINGS) return;
    schedCache = autoSchedule();
    const rows = visibleRows();
    // nur Spalten, die zu mindestens einer angezeigten Wache passen
    const trs = allTrainings().filter((t) => !S.hiddenCols.includes(t.name) && rows.some((b) => fits(t.name, b)));
    rows.sort((a, b) => {
      const va = sortValue(a, sortKey), vb = sortValue(b, sortKey);
      return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir || String(a.caption).localeCompare(String(b.caption), 'de');
    });
    const th = (key, label, cls, title) => h('th', {
      class: (cls || '') + (sortKey === key ? ' sorted' : ''), title: title || 'Sortieren',
      onclick: () => { if (sortKey === key) sortDir = -sortDir; else { sortKey = key; sortDir = key === 'name' || key === 'type' || key === 'lst' || key === 'upd' ? 1 : -1; } render(true); },
    }, label, sortKey === key ? (sortDir > 0 ? ' ▲' : ' ▼') : '');
    const hasTarget = staffBuildings().some((b) => b.personal_count_target != null);
    const sums = { staff: 0, edu: 0, gaps: 0, tr: {} };
    const sched = schedCache;
    const autoOn = autoRate() > 0;
    const prioSet = new Set((S.prio || []).map(String));
    const today = new Date().toDateString();
    const fmtT = (t) => { const dt = new Date(t); const hm = dt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      return dt.toDateString() === today ? hm : dt.toLocaleDateString('de-DE', { weekday: 'short' }) + ' ' + hm; };
    const fmtD = (t) => new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    const tbody = h('tbody', null, rows.map((b) => {
      const d = DATA[b.id];
      const g = gapsOf(b);
      if (d) { sums.staff += d.n; sums.edu += d.u; }
      sums.gaps += g.sum;
      return h('tr', null,
        h('td', { class: 'l name', title: b.caption },
          h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener' }, b.caption),
          failed[b.id] ? h('span', { class: 'err', title: failed[b.id] }, ' ⚠') : null),
        h('td', { class: 'l muted' }, typeName(b.building_type)),
        h('td', { class: 'l muted' }, lstName(b)),
        h('td', { title: d ? 'Laut Personal-Seite' : 'Laut Wachenliste (Ausbildungen noch nicht geladen)' }, d ? d.n : h('span', { class: 'muted' }, String(b.personal_count || 0))),
        hasTarget ? h('td', { class: 'muted' }, b.personal_count_target != null ? String(b.personal_count_target) : '') : null,
        h('td', { class: d && d.u ? 'warn' : 'zero' }, d ? String(d.u) : '–'),
        h('td', { class: 'l lpu-upd', title: (d ? 'Zuletzt geprüft: ' + fmtD(d.t) : 'Noch nicht geprüft') + (autoOn && sched[b.id] ? '\nNächste automatische Aktualisierung: ' + fmtD(sched[b.id]) : '') },
          h('button', { class: 'lpu-mini', title: 'Jetzt aktualisieren', onclick: (e) => { e.stopPropagation(); progress.done = 0; enqueue([b.id]); } }, '↻'),
          autoOn ? h('button', { class: 'lpu-mini' + (prioSet.has(String(b.id)) ? ' on' : ''), title: prioSet.has(String(b.id)) ? 'Vormerkung aufheben' : 'Vormerken: bei der automatischen Aktualisierung zuerst', onclick: (e) => { e.stopPropagation(); togglePrio(b.id); } }, '📌') : null,
          h('span', { class: 'muted' }, autoOn && sched[b.id] ? ' ' + fmtT(sched[b.id]) : '')),
        h('td', { class: g.sum ? 'gap' : (d ? 'met' : 'zero'), title: g.list.map((x) => x.tr + ': ' + x.have + ' von ' + x.want).join('\n'), onclick: g.sum ? (e) => showPop(e, b, g.list) : null },
          d ? (g.sum ? String(g.sum) : (g.any ? '✓' : '')) : '…'),
        trs.map((t) => {
          const have = d ? (d.e[t.name] || 0) : null;
          const want = targetOf(b, t.name);
          if (have != null) sums.tr[t.name] = (sums.tr[t.name] || 0) + have;
          if (!fits(t.name, b)) return h('td', { class: 'zero', title: t.name + ': passt nicht zu ' + typeName(b.building_type) }, '');
          if (have == null) return h('td', { class: 'zero' }, '…');
          if (want) {
            const short = have < want;
            return h('td', { class: short ? 'gap' : 'met', title: t.name + ': ' + have + ' von ' + want + ' benötigt' + (needOf(b)[t.name].src.length ? '\nFahrzeuge: ' + needOf(b)[t.name].src.join(', ') : '') + (needOf(b)[t.name].own ? '\nSollwert' + (needOf(b)[t.name].plan ? ' (Ausbau-Planer: ' + needOf(b)[t.name].plan + ')' : '') + ': ' + needOf(b)[t.name].own : ''), onclick: (e) => showPop(e, b, [Object.assign({ tr: t.name, have, want }, needOf(b)[t.name])]) },
              have + '/' + want);
          }
          return h('td', { class: have ? 'click' : 'zero', title: t.name + ': ' + have, onclick: (e) => showPop(e, b, [{ tr: t.name, have, want: 0 }]) }, String(have));
        }));
    }));
    const table = h('table', { id: 'lpu-tbl' },
      h('thead', null, h('tr', null,
        th('name', 'Wache', 'l name'), th('type', 'Typ', 'l'), th('lst', 'Leitstelle', 'l'),
        th('staff', 'Personal'), hasTarget ? th('target', 'Soll', '', 'Eingestelltes Ziel-Personal der Wache') : null,
        th('edu', 'Im Unterricht', '', 'Personal, das gerade in einer Ausbildung ist'),
        th('upd', autoRate() > 0 ? 'Nächste' : 'Akt.', 'l', autoRate() > 0 ? 'Uhrzeit der nächsten automatischen Aktualisierung. ↻ = jetzt, 📌 = vormerken' : '↻ = jetzt aktualisieren. Automatische Aktualisierung in den Einstellungen.'),
        th('gaps', 'Lücken', '', 'Summe der fehlenden Ausbildungen gegenüber dem Bedarf (Fahrzeuge der Wache und deine Sollwerte)'),
        trs.map((t) => th('tr:' + t.name, t.name, 'tr', t.name + ' (insgesamt ' + t.total + ')')))),
      tbody,
      h('tfoot', null, h('tr', null,
        h('td', { class: 'l name' }, rows.length + ' Wachen'), h('td'), h('td'),
        h('td', null, String(sums.staff)), hasTarget ? h('td') : null, h('td', null, String(sums.edu)), h('td'),
        h('td', { class: sums.gaps ? 'err' : '' }, String(sums.gaps)),
        trs.map((t) => h('td', null, String(sums.tr[t.name] || 0))))));
    body.append(table);
    if (!rows.length) body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, staffBuildings().length ? 'Keine Wache passt zu den Filtern.' : 'Keine Wachen mit Personal gefunden.'));
    if (!Object.keys(S.targets).length) {
      body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Tipp: Der Bedarf kommt aus den Fahrzeugen der Wache. Unter „Sollwerte“ kannst du je Wachentyp zusätzlich Mindestzahlen festlegen, für Sonderwachen (z. B. jede 10. Wache) im Ausbau-Planer bei der Regel unter „Ausbildungen → Personal-Übersicht“.'));
    }
  }

  /* ---------- Klick auf eine Zelle: Links zur Wache und zu den Schulen ---------- */
  function closePop() { document.querySelectorAll('.lpu-pop').forEach((p) => p.remove()); document.removeEventListener('mousedown', popOutside, true); }
  function popOutside(e) { if (!e.target.closest('.lpu-pop')) closePop(); }
  function showPop(ev, b, items) {
    ev.stopPropagation();
    closePop();
    const schools = (BUILDINGS || []).filter((x) => SCHOOL_TYPES.includes(x.building_type))
      .sort((a, c) => a.building_type - c.building_type || String(a.caption).localeCompare(String(c.caption), 'de'));
    const pop = h('div', { class: 'lpu-pop ' + themeClass() },
      h('b', null, b.caption),
      items.map((x) => h('div', null, h('span', null, x.tr + ': ' + x.have + (x.want ? ' von ' + x.want + (x.have < x.want ? ', es fehlen ' + (x.want - x.have) : '') : '')),
        x.src && x.src.length ? h('div', { class: 'muted' }, 'Fahrzeuge: ' + x.src.join(', ')) : null,
        x.own ? h('div', { class: 'muted' }, (x.station ? 'Sollwert dieser Wache: ' : x.plan ? 'Ausbau-Planer (' + x.plan + '): ' : 'Eigener Sollwert: ') + (x.all ? 'alle (' + x.own + ')' : x.own)) : null)),
      h('div', { style: { margin: '6px 0 2px' } },
        h('a', { href: '/buildings/' + b.id + '/personals', target: '_blank', rel: 'noopener' }, '→ Personal der Wache'),
        h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener' }, '→ Wache öffnen'),
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); closePop(); stSel = b.id; tab = 'station'; render(); } }, '→ Sollwerte für diese Wache')),
      schools.length ? h('div', null, h('span', { class: 'muted' }, 'Ausbilden in:'),
        schools.slice(0, 12).map((s) => h('a', { href: '/buildings/' + s.id, target: '_blank', rel: 'noopener' }, '→ ' + s.caption + ' (' + typeName(s.building_type) + ')'))) : null,
      h('div', { class: 'muted', style: { marginTop: '4px' } }, 'Auf der Schulseite blendet der Ausbildungs-Filter fertige Wachen aus.'));
    ensureStyle();
    document.body.append(pop);
    const r = ev.currentTarget.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left)) + 'px';
    pop.style.top = (r.bottom + ph + 8 < window.innerHeight ? r.bottom + 4 : Math.max(8, r.top - ph - 4)) + 'px';
    setTimeout(() => document.addEventListener('mousedown', popOutside, true), 0);
  }

  /* ---------- Vorschläge für die nächsten Lehrgänge ---------- */
  // Schulen, Klassenräume und laufende Lehrgänge (eigene + Verband). Alles nur gelesen.
  const SCHOOL_OF = { Feuerwehr: 1, Rettungsdienst: 3, Polizei: 8, THW: 10, Wasserrettung: 27 };
  const SEATS = 10;            // Plätze pro Klassenraum
  let SCH = null;              // { own: [...], alliance: [...], courses: [...], errors: [] }
  let schLoading = null;

  function roomsOf(b) {
    const ext = Array.isArray(b.extensions) ? b.extensions : [];
    return 1 + ext.filter((e) => /Klassenraum/i.test(e.caption || '') && e.available !== false && e.enabled !== false).length;
  }
  // Belegte Räume: aus /api/schoolings bzw. /api/alliance_schoolings (ein Lehrgang belegt einen Raum, bis er endet)
  function busyOf(b, running) {
    if (running) return running.filter((c) => c.building_id === b.id && c.end > Date.now()).length;
    if (Array.isArray(b.schoolings)) return b.schoolings.filter((s) => !s.finish_time || new Date(s.finish_time) > new Date()).length;
    return null;
  }
  // Lehrgänge aus der API: { result: [{ id, education_title, running, open_spaces, finish_time, building_id }] }
  function apiSchoolings(u) {
    return fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))))
      .then((d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : [])));
  }
  // Lehrgangsname -> Ausbildung (wie in der Personal-Liste)
  function trainingOfCourse(text) {
    const t = String(text || '').replace(/\s+/g, ' ');
    let best = null;
    for (const [tr, list] of Object.entries(SCHOOLING)) {
      for (const [, cap] of list) if (t.includes(cap) && (!best || cap.length > best.len)) best = { tr, len: cap.length };
    }
    return best && best.tr;
  }
  function parseSchoolings(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const out = [];
    doc.querySelectorAll('table').forEach((table) => {
      // Überschrift vor der Tabelle entscheidet: eigene oder Verband
      let el = table, head = '';
      for (let i = 0; i < 8 && el && !head; i++) {
        el = el.previousElementSibling || (el.parentElement && el.parentElement.previousElementSibling);
        if (el && /^H[1-5]$/.test(el.tagName)) head = el.textContent;
      }
      const ths = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent.trim());
      const seatCol = ths.findIndex((t) => /frei|Plätze/i.test(t));
      table.querySelectorAll('tbody tr').forEach((tr) => {
        const a = tr.querySelector('a[href*="/schoolings/"]');
        if (!a) return;
        const training = trainingOfCourse(tr.textContent);
        if (!training) return;
        let free = null;
        if (seatCol >= 0 && tr.children[seatCol]) { const m = tr.children[seatCol].textContent.match(/\d+/); if (m) free = parseInt(m[0], 10); }
        if (free == null) { const m = tr.textContent.match(/(\d+)\s*(?:freie?|Plätze)/i); if (m) free = parseInt(m[1], 10); }
        out.push({ training, href: a.getAttribute('href'), text: a.textContent.trim() || training, free,
          alliance: /Verband|offen/i.test(head), head: head.trim(), row: tr.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) });
      });
    });
    return out;
  }
  function loadSchools(force) {
    if (SCH && !force) return Promise.resolve(SCH);
    if (schLoading) return schLoading;
    const errors = [];
    const j = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    schLoading = Promise.all([
      loadBuildings(),
      lssJson('/api/alliance_buildings', { force }).catch((e) => { errors.push('Verbandsgebäude: ' + e.message); return []; }),
      fetch('/schoolings', { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('/schoolings: HTTP ' + r.status))))
        .then(parseSchoolings).catch((e) => { errors.push('Lehrgänge: ' + e.message); return []; }),
      apiSchoolings('/api/schoolings').catch((e) => { errors.push('Eigene Lehrgänge: ' + e.message); return null; }),
      apiSchoolings('/api/alliance_schoolings').catch(() => []),
    ]).then(([own, ally, courses, mine, allyRun]) => {
      // laufende Lehrgänge (eigene zuerst, doppelte aus der Verbandsliste weg)
      let running = null;
      if (mine) {
        const seen = new Set();
        running = mine.map((c) => Object.assign({ mine: true }, c)).concat(allyRun.map((c) => Object.assign({ mine: false }, c)))
          .filter((c) => c && c.id != null && !seen.has(c.id) && seen.add(c.id))
          .map((c) => ({ id: c.id, title: String(c.education_title || ''), training: trainingOfCourse(c.education_title), running: c.running !== false,
            free: Number.isFinite(Number(c.open_spaces)) ? Number(c.open_spaces) : null, end: c.finish_time ? new Date(c.finish_time).getTime() : 0,
            building_id: c.building_id, mine: c.mine }))
          .filter((c) => c.end > Date.now())
          .sort((a, b) => a.end - b.end);
      }
      const schools = (list, alliance) => (Array.isArray(list) ? list : []).filter((b) => SCHOOL_TYPES.includes(b.building_type))
        .map((b) => ({ id: b.id, caption: b.caption, type: b.building_type, rooms: roomsOf(b), busy: busyOf(b, running), alliance,
          ends: running ? running.filter((c) => c.building_id === b.id).map((c) => c.end) : [] }));
      SCH = { own: schools(own, false), alliance: schools(ally, true), courses, running, errors, at: Date.now() };
      return SCH;
    }).finally(() => { schLoading = null; });
    return schLoading;
  }

  const KIND_ORDER = ['Feuerwehr', 'Rettungsdienst', 'Polizei', 'THW', 'Wasserrettung', ''];
  const MAX_SCHOOLS = 5;
  function suggestions() {
    // fehlende Personen je Ausbildung und Schulart (Notarzt an Feuerwache -> Feuerwehrschule, an Rettungswache -> Rettungsschule)
    const miss = {};
    for (const b of staffBuildings()) {
      for (const g of gapsOf(b).list) {
        const defs = SCHOOLING[g.tr] || [];
        const org = ORG_OF[b.building_type];
        const def = defs.find((d) => d[0] === org) || defs[0] || null;
        const kind = def ? def[0] : '';
        const key = g.tr + '|' + kind;
        const x = miss[key] = miss[key] || { tr: g.tr, kind, days: def ? def[2] : null, missing: 0, stations: [] };
        x.missing += g.want - g.have;
        x.stations.push({ b, n: g.want - g.have });
      }
    }
    const freeRooms = (sc) => (sc.busy == null ? sc.rooms : Math.max(0, sc.rooms - sc.busy));
    const groups = {};
    for (const x of Object.values(miss)) {
      x.stations.sort((a, b) => b.n - a.n);
      x.courses = SCH ? SCH.courses.filter((c) => c.training === x.tr && c.alliance && (c.free == null || c.free > 0)) : [];
      x.freeSeats = x.courses.reduce((s, c) => s + (c.free || 0), 0);
      x.needCourses = Math.ceil(Math.max(0, x.missing - x.freeSeats) / SEATS);
      (groups[x.kind] = groups[x.kind] || { kind: x.kind, items: [], missing: 0 }).items.push(x);
      groups[x.kind].missing += x.missing;
    }
    return KIND_ORDER.filter((k) => groups[k]).map((k) => {
      const g = groups[k];
      g.items.sort((a, b) => b.missing - a.missing || b.stations.length - a.stations.length);
      const type = SCHOOL_OF[k];
      // eigene zuerst (meiste freie Räume), dann Verband; höchstens 5
      const mine = SCH ? SCH.own.filter((s) => s.type === type).sort((a, b) => freeRooms(b) - freeRooms(a)) : [];
      const ally = SCH ? SCH.alliance.filter((s) => s.type === type).sort((a, b) => freeRooms(b) - freeRooms(a)) : [];
      g.ownRooms = mine.reduce((s, sc) => s + freeRooms(sc), 0);
      g.allyRooms = ally.reduce((s, sc) => s + freeRooms(sc), 0);
      g.schools = mine.concat(ally).slice(0, MAX_SCHOOLS).map((sc) => Object.assign({ free: freeRooms(sc) }, sc));
      g.moreSchools = mine.length + ally.length - g.schools.length;
      g.needCourses = g.items.reduce((s, x) => s + x.needCourses, 0);
      g.typeName = type != null ? typeName(type) : 'Ohne bekannte Schule';
      return g;
    });
  }

  function renderSuggest(body) {
    if (!SCH) {
      body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Lade Schulen, Klassenräume und Lehrgänge …'));
      loadSchools().then(() => { if (tab === 'suggest') render(); }).catch((e) => { body.append(h('p', { class: 'err' }, e.message)); });
      return;
    }
    const groups = suggestions();
    const busyKnown = SCH.own.some((s) => s.busy != null);
    const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
    const room = (n) => n + (n === 1 ? ' Klassenraum' : ' Klassenräume');
    body.append(h('div', { class: 'row', style: { marginTop: '10px' } },
      h('span', { class: 'muted' }, SCH.own.length + ' eigene Schulen, ' + SCH.alliance.length + ' Verbandsschulen, ' + SCH.courses.filter((c) => c.alliance).length + ' offene Verbandslehrgänge erkannt.'),
      h('button', { class: 'lpu-btn', onclick: () => { SCH = null; render(); } }, 'Schulen neu laden')),
      h('div', null, SCH.errors.length ? h('p', { class: 'warn' }, SCH.errors.join(' · ')) : null));
    if (!groups.length) {
      body.append(h('p', { class: 'muted' }, staffBuildings().some((b) => DATA[b.id]) ? 'Keine Lücken gefunden. Alles ausgebildet!' : 'Lade zuerst die Wachen im Reiter „Wachen“.'));
      return;
    }
    for (const g of groups) {
      const enough = g.ownRooms >= g.needCourses;
      body.append(h('fieldset', null,
        h('legend', null, g.typeName + ' – ' + g.missing + (g.missing === 1 ? ' Person fehlt, ' : ' Personen fehlen, ') + g.needCourses + (g.needCourses === 1 ? ' Lehrgang' : ' Lehrgänge') + ' nötig'),
        g.kind ? h('div', { style: { marginBottom: '6px' } },
          h('span', { class: enough ? 'ok' : 'warn' }, 'Eigene: ' + room(g.ownRooms) + (busyKnown ? ' frei' : '')),
          ' · Verband: ' + room(g.allyRooms) + (enough ? '' : ' (eigene reichen nicht)'),
          g.schools.length ? h('div', null, 'Schulen: ', g.schools.map((s, k) => [k ? ', ' : '',
            link('/buildings/' + s.id, s.caption), h('span', { class: 'muted' }, ' (' + (s.alliance ? 'Verband, ' : '') + room(s.free) + ')')]),
          g.moreSchools > 0 ? h('span', { class: 'muted' }, ' und ' + g.moreSchools + ' weitere') : '') : h('div', { class: 'warn' }, 'Keine passende Schule gefunden.')) : null,
        h('table', { class: 'lpu-sug' }, h('tbody', null, g.items.map((x, i) => h('tr', null,
          h('td', { class: 'l' }, h('b', null, (i + 1) + '. ' + x.tr)),
          h('td', null, x.missing + (x.missing === 1 ? ' fehlt' : ' fehlen')),
          h('td', { class: 'l' }, x.needCourses ? x.needCourses + ' × ' + SEATS + ' Plätze' + (x.days ? ', ' + x.days + ' Tag' + (x.days > 1 ? 'e' : '') : '') : 'reicht mit Verbandsplätzen',
            x.freeSeats ? [' · Verband frei: ', x.courses.slice(0, 3).map((c, k) => [k ? ', ' : '', link(c.href, (c.free != null ? c.free + ' Plätze' : 'Lehrgang'))])] : null),
          h('td', { class: 'l muted' }, x.stations.slice(0, 5).map((s, k) => [k ? ', ' : '', link('/buildings/' + s.b.id + '/personals', s.b.caption), ' (' + s.n + ')']),
            x.stations.length > 5 ? ' +' + (x.stations.length - 5) + ' Wachen' : '')))))));
    }
    body.append(h('p', { class: 'muted' }, 'Je Schulart die Lehrgänge mit den meisten fehlenden Personen zuerst. Ein Lehrgang hat ' + SEATS + ' Plätze pro Klassenraum; gezeigt werden höchstens ' + MAX_SCHOOLS + ' Schulen, eigene zuerst. ' +
      (busyKnown ? '' : 'Ob ein Klassenraum gerade belegt ist, liefert das Spiel hier nicht mit; gezählt werden alle vorhandenen Räume. ') +
      'Gestartet wird nichts: die Links öffnen nur die Seiten.'));
  }

  /* ---------- Lehrgänge: laufende Lehrgänge, freie Räume, was als Nächstes ---------- */
  const fmtLeft = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? d + ' T ' + hh + ' Std' : hh ? hh + ' Std ' + mm + ' Min' : mm + ' Min';
  };
  const fmtEnd = (t) => {
    const dt = new Date(t), hm = dt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    return (dt.toDateString() === new Date().toDateString() ? 'heute' : dt.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })) + ' ' + hm;
  };
  const COURSE_CLOSED = new Set();   // zugeklappte Schularten im Reiter „Lehrgänge“
  const COURSE_SORT = { key: '', dir: -1 };   // Sortierung der Lehrgangs-Tabellen ('' = meiste fehlende zuerst)
  function renderCourses(body) {
    if (!SCH) {
      body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Lade Schulen, Klassenräume und Lehrgänge …'));
      loadSchools().then(() => { if (tab === 'courses') render(); }).catch((e) => { body.append(h('p', { class: 'err' }, e.message)); });
      return;
    }
    const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
    const now = Date.now();
    const run = SCH.running || [];
    const schoolName = (id) => { const sc = SCH.own.concat(SCH.alliance).find((x) => x.id === id); return sc ? sc.caption : 'Schule ' + id; };
    const freeOf = (sc) => (sc.busy == null ? sc.rooms : Math.max(0, sc.rooms - sc.busy));
    const nextFree = (sc) => (freeOf(sc) > 0 ? 0 : (sc.ends.length ? Math.min(...sc.ends) : 0));
    body.append(h('div', { class: 'row', style: { marginTop: '10px' } },
      h('span', { class: 'muted' }, 'Stand ' + new Date(SCH.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' · ' + run.filter((c) => c.mine).length + ' eigene Lehrgänge laufen.'),
      h('button', { class: 'lpu-btn', onclick: () => { SCH = null; render(); } }, 'Neu laden')),
      h('div', null, SCH.errors.length ? h('p', { class: 'warn' }, SCH.errors.join(' · ')) : null,
        SCH.running == null ? h('p', { class: 'warn' }, 'Die laufenden Lehrgänge ließen sich nicht abrufen. Belegte Räume sind deshalb unbekannt.') : null));

    // 1. Als Nächstes ausbilden: je Schulart eine aufklappbare Tabelle, eine Zeile je Ausbildung mit Lücken
    const groups = suggestions().filter((g) => g.kind && g.items.length);
    const tage = (n) => n + (n === 1 ? ' Tag' : ' Tage');
    const COLS = [
      ['tr', 'Ausbildung', 'l'], ['missing', 'Fehlen', ''], ['courses', 'Lehrgänge', '', 'je ' + SEATS + ' Plätze'], ['days', 'Dauer', ''],
      ['one', 'Zeit mit 1 Raum', '', 'alle Lehrgänge nacheinander'], ['par', 'Zeit mit allen Räumen', '', 'Lehrgänge gleichzeitig in allen eigenen Klassenräumen dieser Schulart'], ['going', 'Läuft gerade', 'l'],
    ];
    const cs = COURSE_SORT;
    const typeOfSchool = {};
    SCH.own.concat(SCH.alliance).forEach((sc) => { typeOfSchool[sc.id] = sc.type; });
    const groupBox = (g) => {
      const mine = SCH.own.filter((sc) => sc.type === SCHOOL_OF[g.kind]);
      const rooms = mine.reduce((n, sc) => n + sc.rooms, 0);
      const freeN = mine.reduce((n, sc) => n + freeOf(sc), 0);
      const free = mine.filter((sc) => freeOf(sc) > 0).sort((a, b) => freeOf(b) - freeOf(a));
      const soon = mine.map(nextFree).filter((t) => t > now).sort((a, b) => a - b)[0];
      // Zeitbedarf: Personen ÷ Plätze je Lehrgang = Lehrgänge, nacheinander (1 Raum) oder gleichzeitig (alle eigenen Räume)
      const rows = g.items.map((x, i) => {
        const courses = Math.ceil(x.missing / SEATS);
        const going = run.filter((c) => c.training === x.tr && (!typeOfSchool[c.building_id] || typeOfSchool[c.building_id] === SCHOOL_OF[g.kind]));
        return { x, rank: i, tr: x.tr, missing: x.missing, courses, days: x.days || 0,
          one: x.days ? courses * x.days : 0, par: x.days && rooms ? Math.ceil(courses / rooms) * x.days : 0, going: going.length, goingEnd: going.length ? going[going.length - 1].end : 0 };
      });
      if (cs.key) rows.sort((a, b) => (cs.key === 'tr' ? a.tr.localeCompare(b.tr, 'de') : a[cs.key] - b[cs.key]) * cs.dir || a.rank - b.rank);
      const sumMissing = rows.reduce((n, r) => n + r.missing, 0), maxOne = rows.reduce((n, r) => n + r.one, 0);
      const th = ([k, label, cls, tip]) => h('th', { class: (cls || '') + (cs.key === k ? ' sorted' : ''), title: (tip ? tip + '. ' : '') + 'Klicken zum Sortieren', style: { cursor: 'pointer' },
        onclick: () => { if (cs.key === k) cs.dir = -cs.dir; else { cs.key = k; cs.dir = k === 'tr' ? 1 : -1; } render(); } }, label + (cs.key === k ? (cs.dir > 0 ? ' ▲' : ' ▼') : ''));
      const open = !COURSE_CLOSED.has(g.kind);
      return h('details', { class: 'lpu-grp', open, ontoggle: (e) => { if (e.target.open) COURSE_CLOSED.delete(g.kind); else COURSE_CLOSED.add(g.kind); } },
        h('summary', null, h('b', null, g.typeName), ' – ' + sumMissing + (sumMissing === 1 ? ' Person fehlt' : ' Personen fehlen') + ' in ' + rows.length + (rows.length === 1 ? ' Ausbildung' : ' Ausbildungen') + ' · ',
          !mine.length ? h('span', { class: 'muted' }, 'keine eigene Schule')
            : freeN ? h('span', { class: 'ok' }, freeN + ' von ' + rooms + ' Klassenräumen frei')
              : h('span', { class: 'warn' }, 'alle ' + rooms + ' Klassenräume belegt' + (soon ? ', nächster frei ' + fmtEnd(soon) + ' (in ' + fmtLeft(soon - now) + ')' : ''))),
        free.length ? h('div', { class: 'muted', style: { margin: '4px 0' } }, 'Freie Räume: ', free.slice(0, 6).map((sc, k) => [k ? ', ' : '', link('/buildings/' + sc.id, sc.caption), ' (' + freeOf(sc) + ')']),
          free.length > 6 ? ' und ' + (free.length - 6) + ' weitere Schulen' : '') : null,
        h('table', { class: 'lpu-sug lpu-ctab' },
          h('thead', null, h('tr', null, COLS.map(th))),
          h('tbody', null, rows.map((r) => h('tr', null,
            h('td', { class: 'l' }, r.rank === 0 ? h('b', null, '→ ' + r.tr) : r.tr),
            h('td', null, String(r.missing)),
            h('td', null, String(r.courses)),
            h('td', null, r.days ? tage(r.days) : '–'),
            h('td', null, r.days ? tage(r.one) : '–'),
            h('td', null, r.days && rooms ? tage(r.par) : '–'),
            h('td', { class: 'l muted' }, r.going ? r.going + '× bis ' + fmtEnd(r.goingEnd) : '')))),
          rows.length > 1 ? h('tfoot', null, h('tr', null, h('td', { class: 'l muted' }, 'Summe'), h('td', null, String(sumMissing)), h('td', null, String(rows.reduce((n, r) => n + r.courses, 0))),
            h('td', null, ''), h('td', { class: 'muted' }, maxOne ? tage(maxOne) : ''), h('td', null, ''), h('td', null, ''))) : null),
        mine.length ? h('div', { class: 'muted', style: { margin: '2px 0 8px' } }, 'Alle Räume = deine ' + rooms + (rooms === 1 ? ' Klassenraum' : ' Klassenräume') + ' an ' + mine.length + (mine.length === 1 ? ' Schule' : ' Schulen') + '.') : null);
    };
    body.append(h('fieldset', null, h('legend', null, 'Als Nächstes ausbilden'),
      groups.length ? groups.map(groupBox) : h('p', { class: 'muted' }, staffBuildings().some((b) => DATA[b.id]) ? 'Keine Lücken gefunden. Alles ausgebildet!' : 'Lade zuerst die Wachen im Reiter „Wachen“.'),
      h('p', { class: 'muted' }, 'Je Schulart alle Ausbildungen mit Lücken, zuerst die mit den meisten fehlenden Personen (wie im Reiter „Vorschläge“). Spaltenköpfe sortieren, Überschriften klappen ein und aus. Personen, die gerade im Lehrgang sind, zählen erst nach dem Ende. Zeit: Lehrgänge (je ' + SEATS + ' Plätze) × Dauer, mit allen Räumen laufen sie gleichzeitig, wenn sonst nichts die Räume belegt.')));

    // 2. Schulen und freie Räume
    const own = SCH.own.slice().sort((a, b) => a.type - b.type || freeOf(b) - freeOf(a) || String(a.caption).localeCompare(String(b.caption), 'de'));
    body.append(h('fieldset', null, h('legend', null, 'Eigene Schulen – ' + own.reduce((n, sc) => n + freeOf(sc), 0) + ' von ' + own.reduce((n, sc) => n + sc.rooms, 0) + ' Klassenräumen frei'),
      own.length ? h('table', { class: 'lpu-sug' }, h('tbody', null, own.map((sc) => {
        const nf = nextFree(sc), f = freeOf(sc);
        return h('tr', null,
          h('td', { class: 'l' }, link('/buildings/' + sc.id, sc.caption)),
          h('td', { class: 'l muted' }, typeName(sc.type)),
          h('td', null, h('span', { class: f ? 'ok' : 'warn' }, f + ' von ' + sc.rooms + ' frei')),
          h('td', { class: 'l muted' }, sc.ends.length ? 'nächstes Ende ' + fmtEnd(Math.min(...sc.ends)) + (nf ? ' (in ' + fmtLeft(nf - now) + ')' : '') : ''));
      }))) : h('p', { class: 'muted' }, 'Keine eigenen Schulen gefunden.')));

    // 3. Laufende Lehrgänge
    body.append(h('fieldset', null, h('legend', null, 'Laufende Lehrgänge (' + run.length + ')'),
      run.length ? h('table', { class: 'lpu-sug' }, h('tbody', null,
        h('tr', null, ['Ende', 'Noch', 'Lehrgang', 'Schule', 'Freie Plätze'].map((t) => h('td', { class: 'l muted' }, t))),
        run.map((c) => h('tr', null,
          h('td', { class: 'l' }, fmtEnd(c.end)),
          h('td', { class: 'l' }, fmtLeft(c.end - now)),
          h('td', { class: 'l' }, link('/schoolings/' + c.id, c.title || c.training || 'Lehrgang'), c.mine ? null : h('span', { class: 'muted' }, ' (Verband)')),
          h('td', { class: 'l' }, link('/buildings/' + c.building_id, schoolName(c.building_id))),
          h('td', null, c.free == null ? '' : String(c.free)))))) : h('p', { class: 'muted' }, SCH.running == null ? 'Unbekannt.' : 'Gerade läuft kein Lehrgang.'),
      h('p', { class: 'muted' }, 'Eigene Lehrgänge und offene Lehrgänge im Verband, nach Endzeit sortiert. Gestartet wird nichts: die Links öffnen nur die Seiten.')));
  }

  /* ---------- Sollwerte ---------- */
  let targetType = null;
  function renderTargets(body) {
    const types = [...new Set(staffBuildings().map((b) => tKey(b.building_type)))].sort((a, b) => typeName(a).localeCompare(typeName(b), 'de'));
    if (targetType == null || !types.includes(targetType)) targetType = types[0];
    if (targetType == null) { body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Noch keine Wachen geladen.')); return; }
    const sel = h('select', { onchange: () => { targetType = parseInt(sel.value, 10); render(); } },
      types.map((t) => h('option', { value: String(t), selected: t === targetType }, tKeyName(t) + ' (' + staffBuildings().filter((b) => tKey(b.building_type) === t).length + ')')));
    const small = h('input', { type: 'checkbox', checked: S.smallShare, onchange: () => { S.smallShare = small.checked; saveSettings(); targetType = tKey(targetType); render(); } });
    // Ausbildungen, die an Wachen dieses Typs vorkommen, zuerst
    const ofType = {};
    staffBuildings().filter((b) => tKey(b.building_type) === targetType).forEach((b) => {
      const d = DATA[b.id]; if (d) Object.entries(d.e).forEach(([k, v]) => { ofType[k] = (ofType[k] || 0) + v; });
    });
    const t = S.targets[targetType] || {};
    // alle Ausbildungen, die zum Wachentyp passen, auch wenn noch niemand sie hat (z. B. Hundertschaftsführer (FüKw))
    const names = [...new Set(allTrainings().map((x) => x.name).concat(Object.keys(SCHOOLING)))].filter((n) => fitsType(n, targetType) || ofType[n] || (S.targets[targetType] || {})[n]).sort((a, b) => ((ofType[b] || 0) - (ofType[a] || 0)) || a.localeCompare(b, 'de'));
    const custom = h('input', { type: 'text', placeholder: 'Ausbildung von Hand hinzufügen', style: { width: '220px' } });
    body.append(
      h('fieldset', null, h('legend', null, 'Sollwerte je Wachentyp'),
        h('p', { class: 'muted' }, 'Wie viele Personen pro Wache dieses Typs sollen die Ausbildung haben? Leer oder 0 heißt: egal, „Alle“ heißt: jede angestellte Person der Wache. Die Namen kommen von den Personal-Seiten deiner Wachen.'),
        h('div', { class: 'row' }, h('label', null, 'Wachentyp: ', sel),
          h('button', { class: 'lpu-btn', onclick: () => { delete S.targets[targetType]; saveSettings(); render(); } }, 'Alle Sollwerte dieses Typs löschen')),
        h('div', { class: 'row' }, h('label', null, small, 'Kleinwachen (Feuer, Rettung, Polizei) nutzen die Sollwerte der normalen Wache')),
        h('p', { class: 'muted' }, 'So wird gerechnet: Bedarf = was die Fahrzeuge der Wache brauchen, oder dein Sollwert, wenn er höher ist. Sollwerte kommen von hier, aus den Regeln des Ausbau-Planers (Feld „Ausbildungen → Personal-Übersicht“, z. B. mehr Notärzte an jeder 10. Rettungswache) und aus den Wachen-Sollwerten; es zählt der höchste. Lücke = Bedarf − Personen der Wache, die die Ausbildung schon haben, nie unter 0. Die Spalte „Lücken“ ist die Summe davon. Personen „im Unterricht“ zählen noch nicht, weil die Personal-Seite nicht verrät, welche Ausbildung sie gerade machen. Wachen ohne geladene Daten (…) und Wachentypen ohne Sollwerte haben keine Lücken.'),
        names.length ? h('div', { class: 'lpu-grid' }, names.map((n) => {
          const store = () => {
            const v = all.checked ? -1 : Math.max(0, parseInt(inp.value, 10) || 0);
            const cur = S.targets[targetType] = S.targets[targetType] || {};
            if (v) cur[n] = v; else delete cur[n];
            if (!Object.keys(cur).length) delete S.targets[targetType];
            inp.disabled = all.checked;
            saveSettings();
          };
          const inp = h('input', { type: 'number', min: '0', max: '999', value: t[n] > 0 ? String(t[n]) : '', disabled: t[n] === -1, onchange: store });
          const all = h('input', { type: 'checkbox', checked: t[n] === -1, title: 'Alle Angestellten der Wache sollen die Ausbildung haben', onchange: store });
          return h('div', { class: 'lpu-trow' }, h('span', null, n, ofType[n] ? h('span', { class: 'muted' }, ' (' + ofType[n] + ' vorhanden)') : null),
            h('span', { class: 'lpu-tin' }, inp, h('label', { title: 'Alle Angestellten der Wache sollen die Ausbildung haben' }, all, 'Alle')));
        })) : h('p', { class: 'muted' }, 'Noch keine Ausbildungen bekannt. Lade zuerst die Wachen.'),
        h('div', { class: 'row', style: { marginTop: '10px' } }, custom,
          h('button', { class: 'lpu-btn', onclick: () => {
            const n = custom.value.trim(); if (!n) return;
            const cur = S.targets[targetType] = S.targets[targetType] || {};
            if (!cur[n]) cur[n] = 1;
            saveSettings(); render();
          } }, 'Hinzufügen'))));
  }

  /* ---------- Sollwerte für einzelne Wachen ---------- */
  let stSearch = '';
  let stSel = null;      // gewählte building_id
  let stCopyArmed = null;
  function stationTrainingNames(b) {
    const d = DATA[b.id];
    const own = S.stationTargets[b.id] || {};
    const names = new Set(Object.keys(SCHOOLING).filter((n) => fitsType(n, b.building_type)));
    if (d) Object.keys(d.e).forEach((n) => names.add(n));
    Object.keys(needOf(b)).forEach((n) => names.add(n));
    Object.keys(own).forEach((n) => names.add(canon(n)));
    return [...names].sort((a, c) => a.localeCompare(c, 'de'));
  }
  function renderStation(body) {
    const all = staffBuildings();
    const q = stSearch.trim().toLowerCase();
    const hits = q ? all.filter((b) => String(b.caption || '').toLowerCase().includes(q) || String(b.id) === q) : [];
    const withOwn = all.filter((b) => S.stationTargets[b.id] && Object.keys(S.stationTargets[b.id]).length);
    const search = h('input', { type: 'text', placeholder: 'Wache suchen (Name oder ID) …', value: stSearch, style: { width: '260px' }, oninput: () => {
      stSearch = search.value; render(); const s2 = document.querySelector('#lpu-body input[type=text]'); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); }
    } });
    const pick = (b) => h('a', { href: '#', style: { marginRight: '10px', display: 'inline-block' }, onclick: (e) => { e.preventDefault(); stSel = b.id; render(); } },
      b.caption, h('span', { class: 'muted' }, ' (' + typeName(b.building_type) + ')'));
    body.append(h('fieldset', null, h('legend', null, 'Sollwerte für einzelne Wachen'),
      h('p', { class: 'muted' }, 'Für Wachen mit Sonderaufgaben, z. B. eine Polizeiwache, die Personal für die BePol ausbildet. Diese Werte gelten zusätzlich zum Bedarf der Fahrzeuge und zu den Sollwerten des Wachentyps; es zählt jeweils der höchste Wert.'),
      h('div', { class: 'row' }, search, q ? h('span', { class: 'muted' }, hits.length + ' Treffer') : null),
      q ? h('div', null, hits.slice(0, 40).map(pick), hits.length > 40 ? h('span', { class: 'muted' }, '… Suche genauer eingeben') : null) : null,
      withOwn.length ? h('div', { style: { marginTop: '8px' } }, h('span', { class: 'muted' }, 'Wachen mit eigenen Sollwerten (' + withOwn.length + '): '), withOwn.slice(0, 60).map(pick)) : null));
    const b = stSel != null && all.find((x) => String(x.id) === String(stSel));
    if (!b) return;
    const d = DATA[b.id];
    const t = S.stationTargets[b.id] || {};
    const need = needOf(b);
    const store = (n, v) => {
      const cur = S.stationTargets[b.id] = S.stationTargets[b.id] || {};
      if (v) cur[n] = v; else delete cur[n];
      if (!Object.keys(cur).length) delete S.stationTargets[b.id];
      saveSettings();
      render();
    };
    let armed = false;
    const copyBtn = h('button', { class: 'lpu-btn', disabled: !(q && hits.length > 1 && Object.keys(t).length), title: 'Überträgt diese Sollwerte auf alle Treffer der Suche oben',
      onclick: () => {
        if (!armed) { armed = true; copyBtn.textContent = 'Wirklich auf ' + hits.length + ' Wachen übertragen?'; clearTimeout(stCopyArmed); stCopyArmed = setTimeout(() => { armed = false; copyBtn.textContent = 'Auf alle Treffer der Suche übertragen'; }, 4000); return; }
        const src = S.stationTargets[b.id] || {};
        hits.forEach((x) => { S.stationTargets[x.id] = Object.assign({}, S.stationTargets[x.id] || {}, src); });
        saveSettings(); render();
      } }, 'Auf alle Treffer der Suche übertragen');
    body.append(h('fieldset', null,
      h('legend', null, b.caption + ' – ' + typeName(b.building_type)),
      h('div', { class: 'row' },
        h('span', { class: 'muted' }, (d ? d.n : (b.personal_count || 0)) + ' Angestellte' + (d ? '' : ' (Ausbildungen noch nicht geladen)')),
        h('a', { href: '/buildings/' + b.id + '/personals', target: '_blank', rel: 'noopener' }, 'Personal öffnen'),
        h('button', { class: 'lpu-btn', disabled: !Object.keys(t).length, onclick: () => { delete S.stationTargets[b.id]; saveSettings(); render(); } }, 'Alle eigenen Sollwerte dieser Wache löschen'),
        copyBtn),
      h('div', { class: 'lpu-grid' }, stationTrainingNames(b).map((n) => {
        const key = Object.keys(t).find((k) => canon(k) === n) || n;
        const val = t[key];
        const upd = () => store(key, al.checked ? -1 : Math.max(0, parseInt(inp.value, 10) || 0));
        const inp = h('input', { type: 'number', min: '0', max: '999', value: val > 0 ? String(val) : '', disabled: val === -1, onchange: upd });
        const al = h('input', { type: 'checkbox', checked: val === -1, onchange: upd });
        const x = need[n];
        const have = d ? (d.e[n] || 0) : null;
        return h('div', { class: 'lpu-trow' },
          h('span', null, n, h('span', { class: 'muted' }, ' (' + (have == null ? '?' : have) + ' vorhanden' + (x && x.veh ? ', Fahrzeuge brauchen ' + x.veh : '') + ')')),
          h('span', { class: 'lpu-tin' }, inp, h('label', null, al, 'Alle')));
      }))));
  }

  /* ---------- Einstellungen ---------- */
  function renderSettings(body) {
    const num = (k, min, max, label, hint) => {
      const inp = h('input', { type: 'number', min: String(min), max: String(max), value: String(S[k]), onchange: () => {
        S[k] = Math.max(min, Math.min(max, parseInt(inp.value, 10) || min)); inp.value = String(S[k]); saveSettings();
      } });
      return h('div', { class: 'row' }, h('label', null, inp, label), hint ? h('span', { class: 'muted' }, hint) : null);
    };
    const theme = h('select', { onchange: () => { S.theme = theme.value; saveSettings(); render(); } },
      [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: S.theme === v }, l)));
    const size = (localStorage.getItem(CACHE_STORE) || '').length;
    body.append(
      h('fieldset', null, h('legend', null, 'Abruf'),
        num('parallel', 1, 10, 'Abfragen gleichzeitig', 'Mehr ist schneller, belastet das Spiel aber stärker. 2 bis 4 sind gute Werte.'),
        (() => { const cb = h('input', { type: 'checkbox', checked: S.autoAdapt, onchange: () => { S.autoAdapt = cb.checked; saveSettings(); render(); } });
          return h('div', { class: 'row' }, h('label', null, cb, 'Takt an die Wachenzahl anpassen'),
            h('span', { class: 'muted' }, 'Jede Wache wird einmal innerhalb der unten eingestellten Stunden (veraltet ab) aktualisiert, gleichmäßig verteilt. Neue Wachen erhöhen den Takt von selbst. Sind Wachen veraltet (z. B. nach einer Nacht ohne Spiel), läuft es schneller, bis sie aufgeholt sind, höchstens dreifach.')); })(),
        S.autoAdapt ? null : num('autoPerHour', 0, 3600, 'Wachen pro Stunde automatisch aktualisieren', '0 = aus, 60 = jede Minute eine Wache. Läuft, solange das Spiel offen ist; vorgemerkte zuerst, dann die am längsten nicht geprüfte.'),
        (() => {
          const n = staffBuildings().length, a = autoRate();
          if (!a || !n) return null;
          const hrs = n / a;
          return h('p', { class: 'muted' }, 'Ein kompletter Durchlauf über ' + n + ' Wachen dauert bei ' + a + '/h etwa ' + (hrs < 1 ? Math.round(hrs * 60) + ' Minuten' : hrs.toFixed(1).replace('.', ',') + ' Stunden') + '. ' +
            (S.autoAdapt
              ? 'Ist das Spiel aus (z. B. nachts), passiert nichts; beim nächsten Öffnen werden veraltete Wachen schneller aufgeholt (höchstens dreifacher Takt), die ältesten zuerst. '
              : 'Ist das Spiel aus (z. B. nachts), passiert nichts; beim nächsten Öffnen geht es ohne Nachholen im selben Takt weiter, die ältesten Wachen zuerst. ') +
            (hrs > 24 ? 'Tipp: Bei so vielen Wachen lohnt „Fehlende/veraltete laden“ von Hand oder ein höherer Wert.' : ''));
        })(),
        num('pauseMs', 0, 5000, 'ms Pause nach jeder Abfrage'),
        num('maxAgeH', 1, 720, 'Stunden: ab dann gilt eine Wache als veraltet')),
      h('fieldset', null, h('legend', null, 'Bedarf'),
        (() => { const cb = h('input', { type: 'checkbox', checked: S.useVehicles, onchange: () => { S.useVehicles = cb.checked; saveSettings(); } });
          return h('div', { class: 'row' }, h('label', null, cb, 'Bedarf aus den Fahrzeugen der Wache berechnen')); })(),
        (() => { const cb = h('input', { type: 'checkbox', checked: S.usePlanner, onchange: () => { S.usePlanner = cb.checked; saveSettings(); } });
          const AP = window.__lssAusbauPlaner;
          return h('div', { class: 'row' }, h('label', null, cb, 'Ausbildungen aus den Regeln des Ausbau-Planers als Sollwerte nutzen'),
            h('span', { class: 'muted' }, AP && AP.trainOf ? (AP.hasTrain() ? '(Regeln mit Ausbildungen vorhanden)' : '(noch keine Regel mit Ausbildungen: im Ausbau-Planer unter „Regeln“ eintragen)') : '(Ausbau-Planer ab 0.7.0 nicht aktiv)')); })(),
        (() => { const cb = h('input', { type: 'checkbox', checked: S.fullCrew, onchange: () => { S.fullCrew = cb.checked; saveSettings(); } });
          return h('div', { class: 'row' }, h('label', null, cb, 'Immer die ganze (maximale) Besatzung zählen'), h('span', { class: 'muted' }, 'z. B. NAW: alle Plätze Notarzt statt nur 1')); })(),
        h('div', { class: 'row', style: { marginTop: '8px' } }, h('b', null, 'WLF / Abrollbehälter')),
        (() => { const cb = h('input', { type: 'checkbox', checked: S.wlfFromAB, onchange: () => { S.wlfFromAB = cb.checked; saveSettings(); } });
          return h('div', { class: 'row' }, h('label', null, cb, 'WLF-Besatzung braucht die Ausbildungen aller Abrollbehälter auf der Wache'), h('span', { class: 'muted' }, '(' + AB_TRAININGS.join(', ') + ')')); })(),
        h('div', { class: 'muted' }, 'Zusätzlich für jede WLF-Besatzung verlangen:'),
        h('div', { class: 'lpu-grid' }, [...new Set(AB_TRAININGS.concat(Object.keys(SCHOOLING).filter((n) => SCHOOLING[n].some((d) => d[0] === 'Feuerwehr'))))].filter((n) => !WLF_NOT.includes(n)).sort((a, b) => a.localeCompare(b, 'de')).map((n) => {
          const cb = h('input', { type: 'checkbox', checked: (S.wlfExtra || []).includes(n), onchange: () => {
            S.wlfExtra = (S.wlfExtra || []).filter((x) => x !== n); if (cb.checked) S.wlfExtra.push(n); saveSettings();
          } });
          return h('label', null, cb, n);
        })),
        h('p', { class: 'muted' }, 'Pro Fahrzeug zählt die maximale Besatzung (oder die beim Fahrzeug eingestellte Höchstbesatzung). Ist „ganze Besatzung“ aus, zählt nur das Minimum des Spiels (z. B. NAW: 1 Notarzt). Ein eigener Sollwert gilt, wenn er höher ist.'),
        h('p', { class: 'muted' }, 'Fahrzeugliste: ' + (vehiclesOk === true ? Object.values(VBY).reduce((n, l) => n + l.length, 0) + ' Fahrzeuge geladen' : vehiclesOk === false ? 'konnte nicht geladen werden' : 'noch nicht geladen'))),
      h('fieldset', null, h('legend', null, 'Darstellung'), h('div', { class: 'row' }, h('label', null, 'Farbschema ', theme))),
      h('fieldset', null, h('legend', null, 'Gespeicherte Daten'),
        h('p', { class: 'muted' }, 'Die abgerufenen Zahlen liegen im Browser (' + (size / 1024).toFixed(1) + ' KB), damit die Tabelle beim nächsten Öffnen sofort da ist. Sie sind nicht Teil der Sicherung der Skriptzentrale.'),
        h('button', { class: 'lpu-btn', onclick: () => { DATA = {}; localStorage.removeItem(CACHE_STORE); render(); } }, 'Abgerufene Daten löschen')),
      h('p', { class: 'muted' }, 'Das Modul liest nur die Wachenliste und die Personal-Seiten deiner Wachen. Es wählt niemanden aus und startet keine Ausbildung.'));
  }

  /* ---------- CSV ---------- */
  function exportCsv() {
    const rows = visibleRows();
    const trs = allTrainings().filter((t) => !S.hiddenCols.includes(t.name)).map((t) => t.name);
    const q = (v) => { const s = String(v == null ? '' : v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const lines = [['Wache', 'ID', 'Typ', 'Leitstelle', 'Personal', 'Im Unterricht', 'Lücken'].concat(trs).map(q).join(';')];
    for (const b of rows) {
      const d = DATA[b.id];
      lines.push([b.caption, b.id, typeName(b.building_type), lstName(b), d ? d.n : b.personal_count, d ? d.u : '', gapsOf(b).sum]
        .concat(trs.map((t) => (d ? (d.e[t] || 0) : ''))).map(q).join(';'));
    }
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: 'lss-personal-' + new Date().toISOString().slice(0, 10) + '.csv', style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lpu-nav')) return;
    const item = () => h('li', { id: 'lpu-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-education', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Personal-Übersicht'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    // Schwebender Ersatzknopf nur auf der Hauptseite, nie über Spielseiten (z. B. Ausbilden)
    if (!document.getElementById('lpu-float') && window.top === window && (location.pathname === '/' || location.pathname === '')) {
      document.body.append(h('button', { id: 'lpu-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '33px', zIndex: 9999 }, onclick: () => openUI() }, 'Personal-Übersicht'));
    }
  }
  if (MAIN) addProfileEntry();

  /* ---------- Bedarf für den Ausbildungs-Filter bereitstellen ---------- */
  // Der Ausbildungs-Filter liest diesen Schlüssel auf der Schulseite und zeigt „benötigt“ je Wache.
  const NEED_STORE = 'lssPersonalUebersicht.bedarf.v1';
  let needTimer = null;
  function exportNeeds() {
    if (needTimer) return;
    needTimer = setTimeout(() => {
      needTimer = null;
      if (!BUILDINGS) return;
      needCache.clear();
      const st = {};
      for (const b of staffBuildings()) {
        const n = {};
        for (const [tr, x] of Object.entries(needOf(b))) if (x.want > 0) n[tr] = x.want;
        if (Object.keys(n).length) st[b.id] = n;
      }
      const courses = {};
      for (const [tr, list] of Object.entries(SCHOOLING)) for (const [, cap] of list) courses[normName(cap)] = tr;
      try { localStorage.setItem(NEED_STORE, JSON.stringify({ at: Date.now(), courses, st })); } catch (e) { console.warn('[Personal-Übersicht] Bedarf speichern:', e); }
    }, 1500);
  }
  const _saveData = saveData;
  saveData = function () { _saveData(); exportNeeds(); };
  const _saveSettings = saveSettings;
  saveSettings = function () { _saveSettings(); exportNeeds(); };
  // Beim Laden des Spiels: Bedarf auffrischen, wenn er älter als 6 Stunden ist
  (() => {
    let old = 0;
    try { old = (JSON.parse(localStorage.getItem(NEED_STORE)) || {}).at || 0; } catch (e) { old = 0; }
    if (MAIN && Date.now() - old > 6 * 3600e3 && Object.keys(DATA).length) setTimeout(() => loadBuildings().then(exportNeeds).catch(() => {}), 8000);
  })();

  /* ---------- Automatisch im Hintergrund aktualisieren (nur lesen) ---------- */
  // Wachen pro Stunde: fest eingestellt, oder an die Wachenzahl angepasst (jede Wache einmal in maxAgeH Stunden)
  function autoRate() {
    if (!S.autoAdapt) return Math.max(0, Math.min(3600, S.autoPerHour || 0));
    const list = staffBuildings(), n = list.length;
    if (!n) return 0;
    const hrs = Math.max(1, S.maxAgeH);
    const base = Math.max(1, Math.ceil(n / hrs));
    // Nachholen: Wachen, die älter als „veraltet ab“ sind (z. B. weil das Spiel nachts zu war),
    // werden in etwa 2 Stunden aufgeholt, aber höchstens mit dem dreifachen Grundtakt.
    const limit = Date.now() - hrs * 3600e3;
    const overdue = list.filter((b) => ((DATA[b.id] || {}).t || 0) < limit).length;
    return Math.min(3600, base * 3, Math.max(base, Math.ceil(overdue / 2)));
  }
  let autoLast = 0;
  // Reihenfolge: erst vorgemerkte Wachen, dann die am längsten nicht geprüften
  function autoOrder() {
    const list = staffBuildings();
    const prio = (S.prio || []).map(String);
    const byId = new Map(list.map((b) => [String(b.id), b]));
    const first = prio.map((id) => byId.get(id)).filter(Boolean);
    const rest = list.filter((b) => !prio.includes(String(b.id))).sort((a, b) => ((DATA[a.id] || {}).t || 0) - ((DATA[b.id] || {}).t || 0));
    return first.concat(rest);
  }
  // building_id -> geplanter Zeitpunkt der nächsten automatischen Aktualisierung
  function autoSchedule() {
    const n = autoRate();
    const out = {};
    if (!n) return out;
    const step = 3600e3 / n;
    let at = Math.max(Date.now(), autoLast + step);
    for (const b of autoOrder()) { out[b.id] = at; at += step; }
    return out;
  }
  function togglePrio(id) {
    id = String(id);
    const p = (S.prio || []).map(String);
    S.prio = p.includes(id) ? p.filter((x) => x !== id) : p.concat(id);
    saveSettings();
    render(true);
  }
  if (MAIN) setInterval(() => {
    const n = autoRate();
    if (!n || running || queue.length) return;
    if (Date.now() - autoLast < 3600e3 / n) return;
    autoLast = Date.now();
    const pick = () => {
      const next = autoOrder()[0];
      if (!next) return;
      S.prio = (S.prio || []).filter((id) => String(id) !== String(next.id));
      saveSettings();
      progress.done = 0;
      enqueue([next.id]);
    };
    if (!BUILDINGS || autoLast - (BUILDINGS.at || 0) > 3600e3) loadBuildings(true).then((l) => { l.at = Date.now(); pick(); }).catch(() => {});
    else pick();
  }, 1000);

  // Für Tests ohne Spiel
  window.__lssPersonalUebersicht = { open: openUI, parsePersonals, loadSettings, VERSION, menuVisible: LSZ_MENU_VISIBLE, VREQ, canon, data: () => DATA };
})();
