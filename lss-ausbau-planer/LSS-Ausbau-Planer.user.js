// ==UserScript==
// @name         LSS Ausbau-Planer
// @namespace    lss-ausbau-planer
// @version      0.12.5
// @description  Ausbau-Planer und Fahrzeug-Verteiler: zeigt pro Wache, welche Erweiterungen, Ausbaustufen und Fahrzeuge laut deinem Standard fehlen (mit Kosten), und wo Fahrzeuge zu viel oder zu wenig stehen. Regeln je Wachentyp, Sonderwachen (z. B. jede 5. Wache) und Ausnahmen je Wache. Sparziele: zeigt anhand deiner Einnahmen aus der Statistik, wann die Credits für eine Anschaffung reichen. Liest nur, kauft und verschiebt nie selbst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.12.4';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Es ruft /api/buildings und /api/vehicles ab (zwei Abfragen
   * beim Öffnen bzw. bei „Neu laden“), für die Sparziele dazu den Kontostand (/api/userinfo)
   * und die im Browser gespeicherten Tageswerte des Moduls Statistik. Es kauft keine Fahrzeuge oder Erweiterungen, baut nichts aus
   * und verschiebt keine Fahrzeuge. Links führen nur auf die passende Seite im Spiel.
   */

  // Oberfläche nur auf der Hauptseite. Die Regeln (Soll je Wache) stehen auf allen Seiten bereit,
  // z. B. für den Fahrzeugvorschlag des Namensgenerators auf der Kaufseite.
  const MAIN = window.top === window && (location.pathname === '/' || location.pathname === '');

  const STORE_KEY = 'lssAusbauPlaner.v1';
  const DEFAULTS = {
    theme: 'dark',
    // Wachennummer: erste Klammer dieses Musters im Wachennamen. Erste alleinstehende Zahl (ab 2 Ziffern),
    // passt auf „NI-H FW 0013 | LGH …“ und auf Wachen im Aufbau ohne „|“: „NI-H FW 0124 SEH Bilm“
    numRe: '(?:^|\\s)(\\d{2,6})(?=\\s|\\||$)',
    stage: '',                // Ausbau-Reiter: '' alle, 'aufbau' nur Wachen im Aufbau (Name ohne „|“), 'fertig' nur mit „|“
    numFrom: 'name',          // 'name' = aus dem Namen, 'order' = Reihenfolge (Gebäude-ID) je Wachentyp
    autoLevel: true,          // fehlende Ausbaustufen aus den Stellplätzen ableiten
    aliases: [
      'HLF = HLF 20', 'LF = LF 20', 'DLK = DLK 23', 'DLK 23/12 = DLK 23', 'FWK = FwK',
      'GW-G = GW-Gefahrgut', 'GW-Mess = GW-Messtechnik', 'GW-H = GW-Höhenrettung', 'GW-Atemschutz = GW-A',
      'GW-L = GW-L2', 'L2 = GW-L2', 'AB-A = AB-Atemschutz', 'AB-G = AB-Gefahrgut', 'AB-Dekon = AB-Dekon-P',
      'AB-ELW = AB-Einsatzleitung', 'AB-SLM = AB-Sonderlöschmittel', 'Anh-S = Anh Schlauch', 'SW = SW 2000',
      'TeSi = GW-TeSi', 'Bt = GW-Bt', 'ELW-SEG = ELW 1 (SEG)', 'KTW-B = KTW Typ B',
      '# Gruppe: jeder der Typen zählt, z. B.:', '# LF-alle = LF 20 | LF 10 | HLF 20 | HLF 10',
    ].join('\n'),
    noSurplus: '',            // diese Fahrzeuge nie als überzählig zeigen (Liste wie im Soll)
    rules: [],                // siehe newRule()
    st: {},                   // Ausnahmen je Wache: { id: { mode: 'auto'|'own'|'skip', on: [], off: [], text: '', note: '' } }
    typeFilter: '',
    onlyGaps: true,
    showNoPlan: false,
    sort: 'cost',
    smallShare: true,         // Kleinwachen nutzen auch die Regeln der normalen Wache
    goals: [],                // Sparziele in Kaufreihenfolge, siehe goalItems()
    goalMode: 'plus',         // 'plus' = Einnahmen, 'net' = Einnahmen minus Ausgaben, 'own' = goalRate
    goalDays: 30, goalRate: 0, goalReserve: 0,
    limits: '',               // eigene Höchstzahlen: „THW: 2x GKW“ je Zeile
  };
  function newRuleId() { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s || {});
    if (!Array.isArray(s.rules)) s.rules = [];
    if (!s.st || typeof s.st !== 'object') s.st = {};
    s.goals = (Array.isArray(s.goals) ? s.goals : []).filter((g) => g && typeof g.ref === 'string' && (!g.ref.startsWith('own:') || g.cost > 0));
    if (!['plus', 'net', 'own'].includes(s.goalMode)) s.goalMode = DEFAULTS.goalMode;
    if (![7, 30, 90].includes(s.goalDays)) s.goalDays = DEFAULTS.goalDays;
    s.goalRate = Math.max(0, +s.goalRate || 0); s.goalReserve = Math.max(0, +s.goalReserve || 0);
    if (s.numRe === '(\\d+)\\s*\\|') s.numRe = DEFAULTS.numRe;
    for (const ex of Object.values(s.st)) {
      if (!ex || typeof ex !== 'object') continue;
      ex.on = (Array.isArray(ex.on) ? ex.on : []).filter((x) => typeof x === 'string' && x);
      ex.off = (Array.isArray(ex.off) ? ex.off : []).filter((x) => typeof x === 'string' && x);
    }   // altes Muster verlangte das „|“
    // Regeln ohne oder mit doppelter ID (Fehler beim Kopieren bis v0.1.1) reparieren
    const seen = new Set();
    s.rules = s.rules.filter((r) => r && typeof r === 'object').map((r) => {
      r = newRule(Object.assign({}, r, { id: r.id && !seen.has(r.id) ? r.id : undefined }));
      seen.add(r.id);
      return r;
    });
    return s;
  }
  let S = loadSettings();
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  /*
   * Spieldaten, aus dem Spiel gelesen (Dezember 2026). Zum Ändern lss-skriptzentrale/src/fahrzeuge.json und gebaeude.json bearbeiten, build.js trägt sie hier ein.
   * Fahrzeuge: id: [Name, Credits, [Gebäudetypen]]
   * Gebäude:   id: [Name, Start-Stellplätze (-1 = keine), max. Stufe, [Preis je Stufe], [[Erweiterung, Credits, Stellplätze, Anzahl]]]
   */
  const VEH = {"0":["LF 20",5000,[0,18]],"1":["LF 10",5000,[0,18]],"2":["DLK 23",10000,[0,18]],"3":["ELW 1",10000,[0,18]],"4":["RW",12180,[0,18]],"5":["GW-A",11680,[0,18]],"6":["LF 8/6",5000,[0,18]],"7":["LF 20/16",5000,[0,18]],"8":["LF 10/6",5000,[0,18]],"9":["LF 16-TS",5000,[0,18]],"10":["GW-Öl",12000,[0,18]],"11":["GW-L2-Wasser",17300,[0,18]],"12":["GW-Messtechnik",18300,[0,18]],"13":["SW 1000",17300,[0,18]],"14":["SW 2000",17300,[0,18]],"15":["SW 2000-Tr",17300,[0,18]],"16":["SW-KatS",17300,[0,18]],"17":["TLF 2000",5000,[0,18]],"18":["TLF 3000",5000,[0,18]],"19":["TLF 8/8",5000,[0,18]],"20":["TLF 8/18",5000,[0,18]],"21":["TLF 16/24-Tr",5000,[0,18]],"22":["TLF 16/25",5000,[0,18]],"23":["TLF 16/45",5000,[0,18]],"24":["TLF 20/40",5000,[0,18]],"25":["TLF 20/40-SL",5000,[0,18]],"26":["TLF 16",5000,[0,18]],"27":["GW-Gefahrgut",19200,[0,18]],"28":["RTW",5000,[0,2,12,18,20,25]],"29":["NEF",20000,[0,2,18,20,25]],"30":["HLF 20",20000,[0,18]],"31":["RTH",300000,[5]],"32":["FuStW",5000,[6,19]],"33":["GW-Höhenrettung",19500,[0,18]],"34":["ELW 2",25500,[0,18]],"35":["leBefKw",10000,[11]],"36":["MTW",2500,[0,18]],"37":["TSF-W",5000,[0,18]],"38":["KTW",5000,[0,2,18,20,25]],"39":["GKW",13000,[9]],"40":["MTW-TZ",2500,[9]],"41":["MzGW (FGr N)",15000,[9]],"42":["LKW K 9",15000,[9]],"43":["BRmG R",15000,[9]],"44":["Anh DLE",10000,[9]],"45":["MLW 5",2500,[9]],"46":["WLF",5000,[0,18]],"47":["AB-Rüst",6000,[0,18]],"48":["AB-Atemschutz",6000,[0,18]],"49":["AB-Öl",6000,[0,18]],"50":["GruKw",10000,[11]],"51":["FüKW (Polizei)",17500,[11,17]],"52":["GefKw",13000,[6,11,19]],"53":["Dekon-P",23100,[0,18]],"54":["AB-Dekon-P",6000,[0,18]],"55":["KdoW-LNA",20000,[2,20]],"56":["KdoW-OrgL",20000,[2,20]],"57":["FwK",30000,[0,18]],"58":["KTW Typ B",5000,[12]],"59":["ELW 1 (SEG)",5000,[12]],"60":["GW-San",10000,[12]],"61":["Polizeihubschrauber",300000,[13]],"62":["AB-Schlauch",6000,[0,18]],"63":["GW-Taucher",10000,[0,12,15,18]],"64":["GW-Wasserrettung",10000,[0,12,15,18]],"65":["LKW 7 Lkr 19 tm",15000,[9]],"66":["Anh MzB",6000,[9]],"67":["Anh SchlB",6000,[9]],"68":["Anh MzAB",6000,[9]],"69":["Tauchkraftwagen",10000,[9]],"70":["MZB",6000,[0,12,15,18]],"71":["AB-MZB",6000,[0,18]],"72":["WaWe 10",32000,[11]],"73":["GRTW",25000,[0,2,18,20,25]],"74":["NAW",25000,[0,2,18,20,25]],"75":["FLF",80000,[0,18]],"76":["Rettungstreppe",20000,[0,18]],"77":["AB-Gefahrgut",6000,[0,18]],"78":["AB-Einsatzleitung",6000,[0,18]],"79":["SEK - ZF",10000,[11,17]],"80":["SEK - MTF",10000,[11,17]],"81":["MEK - ZF",10000,[11,17]],"82":["MEK - MTF",10000,[11,17]],"83":["GW-Werkfeuerwehr",15000,[0,18]],"84":["ULF mit Löscharm",20000,[0,18]],"85":["TM 50",20000,[0,18]],"86":["Turbolöscher",12500,[0,18]],"87":["TLF 4000",5000,[0,18]],"88":["KLF",5000,[0,18]],"89":["MLF",5000,[0,18]],"90":["HLF 10",20000,[0,18]],"91":["Rettungshundefahrzeug",25000,[12,21]],"92":["Anh Hund",6000,[9]],"93":["MTW-O",19000,[9]],"94":["DHuFüKW",15000,[6,11,17,19]],"95":["Polizeimotorrad",3000,[6,19]],"96":["Außenlastbehälter (allgemein)",50000,[13]],"97":["ITW",30000,[0,2,18,20,25]],"98":["Zivilstreifenwagen",5000,[6,19]],"100":["MLW 4",15000,[9]],"101":["Anh SwPu",15000,[9]],"102":["Anh 7",15000,[9]],"103":["FuStW (DGL)",25000,[6,19]],"104":["GW-L1",8000,[0,18]],"105":["GW-L2",12000,[0,18]],"106":["MTF-L",4000,[0,18]],"107":["LF-L",9000,[0,18]],"108":["AB-L",7000,[0,18]],"109":["MzGW SB",15000,[9]],"110":["NEA50",10000,[9]],"111":["NEA50",10000,[0,18]],"112":["NEA200",50000,[9]],"113":["NEA200",50000,[0,18]],"114":["GW-Lüfter",25000,[0,18]],"115":["Anh Lüfter",10000,[0,18]],"116":["AB-Lüfter",7000,[0,18]],"117":["AB-Tank",4000,[0,18]],"118":["Kleintankwagen",10000,[0,18]],"119":["AB-Lösch",8000,[0,18]],"120":["Tankwagen",15000,[0,18]],"121":["GTLF",10000,[0,18]],"122":["LKW 7 Lbw (FGr E)",15000,[9]],"123":["LKW 7 Lbw (FGr WP)",15000,[9]],"124":["MTW-OV",15000,[9]],"125":["MTW-Tr UL",10000,[9]],"126":["MTF Drohne",10000,[0,18]],"127":["GW-UAS",10000,[12]],"128":["ELW Drohne",20000,[0,18]],"129":["ELW 2 Drohne",35000,[0,18]],"130":["GW-Bt",35000,[12]],"131":["Bt-Kombi",25000,[12]],"132":["FKH",20000,[12]],"133":["Bt LKW",15000,[12]],"134":["Pferdetransporter klein",20000,[11,24]],"135":["Pferdetransporter groß",120000,[11,24]],"136":["Anh Pferdetransport",15000,[11,24]],"137":["Zugfahrzeug Pferdetransport",5000,[11,24]],"138":["GW-Verpflegung",20000,[0,18]],"139":["GW-Küche",35000,[0,18]],"140":["MTW-Verpflegung",15000,[0,18]],"141":["FKH",10000,[0,18]],"142":["AB-Küche",7000,[0,18]],"143":["Anh Schlauch",5000,[0,18]],"144":["FüKW (THW)",15000,[9]],"145":["FüKomKW",25000,[9]],"146":["Anh FüLa",10000,[9]],"147":["FmKW",20000,[9]],"148":["MTW-FGr K",20000,[9]],"149":["GW-Bergrettung (NEF)",25000,[25]],"150":["GW-Bergrettung",15000,[25]],"151":["ELW Bergrettung",25000,[25]],"152":["ATV",5000,[25]],"153":["Hundestaffel (Bergrettung)",25000,[25]],"154":["Schneefahrzeug",10000,[25]],"155":["Anh Höhenrettung (Bergrettung)",10000,[25]],"156":["Polizeihubschrauber mit verbauter Winde",400000,[13]],"157":["RTH Winde",400000,[5]],"158":["GW-Höhenrettung (Bergrettung)",25000,[25]],"159":["Seenotrettungskreuzer",75000,[26]],"160":["Seenotrettungsboot",50000,[26]],"161":["Hubschrauber (Seenotrettung)",400000,[28]],"162":["RW-Schiene",18500,[0,18]],"163":["HLF Schiene",30000,[0,18]],"164":["AB-Schiene",7000,[0,18]],"165":["LauKw",32000,[11]],"166":["PTLF 4000",10000,[0,18]],"167":["SLF",10000,[0,18]],"168":["Anh Sonderlöschmittel",5000,[0,18]],"169":["AB-Sonderlöschmittel",6000,[0,18]],"170":["AB-Wasser/Schaum",6000,[0,18]],"171":["GW-TeSi",35000,[12]],"172":["LKW Technik (Notstrom)",30000,[12]],"173":["MTW-TeSi",20000,[12]],"174":["Anh TeSi",10000,[12]],"175":["Anh NEA 50",10000,[12]],"176":["LKW 7 Lbw (FGr Log-V)",15000,[9]],"177":["MTW-FGr Log-V",2500,[9]],"178":["Anh 12 Lbw (FGr Log-V)",5000,[9]],"179":["AB-NEA50",5000,[0,18]],"180":["AB-NEA200",8000,[0,18]],"181":["MzGW (FGr BrB)",15000,[9]],"182":["Mobilkran",30000,[9]],"183":["Anh Plattform (FGr BrB)",6000,[9]],"184":["FuStW (AP)",12500,[6,19,29]],"185":["GW-Tierrettung",15000,[0,18]],"186":["Anh Tierrettung",6500,[0,18]],"187":["TLF 3000 W",5000,[0,18]],"188":["TLF 5000 W",5000,[0,18]],"189":["GTLF 10000 W",10000,[0,18]],"190":["GW-Waldbrand",20000,[0,18]],"191":["Anh Waldbrand",15000,[0,18]],"192":["AB-Waldbrand",6000,[0,18]],"193":["ITH",400000,[5]]};   // aus src/
  const BLD = {"0":["Feuerwache",1,19,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Abrollbehälter-Stellplatz",100000,1,10],["Abrollbehälter-Stellplatz",150000,1,3],["Anhänger-Stellplatz",75000,1,5],["Bahnrettung",125000,1,1],["Drohneneinheit",150000,1,1],["Flughafenfeuerwehr",300000,0,1],["Großlüfter",75000,0,1],["Großwache",1000000,10,1],["Netzersatzanlage 200",200000,2,1],["Netzersatzanlage 50",100000,0,1],["Rettungsdienst",100000,0,1],["Tierrettung",100000,1,1],["Verpflegungsdienst",200000,2,1],["Wald- und Vegetationsbrandbekämpfung",200000,4,1],["Wasserrettung",400000,0,1],["Werkfeuerwehr",100000,0,1]]],"1":["Feuerwehrschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"2":["Rettungswache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Großwache",1000000,10,1]]],"3":["Rettungsschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"4":["Krankenhaus",-1,20,[19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000],[["Allgemeine Chirurgie",10000,0,1],["Allgemeine Innere",10000,0,1],["Großkrankenhaus",200000,0,1],["Gynäkologie",70000,0,1],["Kardiochirurgie",70000,0,1],["Kardiologie",70000,0,1],["Neurochirurgie",70000,0,1],["Neurologie",70000,0,1],["Unfallchirurgie",70000,0,1],["Urologie",70000,0,1]]],"5":["Rettungshubschrauber-Station",1,-1,[1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000],[["Windenrettung",200000,0,1]]],"6":["Polizeiwache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Autobahnpolizei",75000,2,1],["Dienstgruppenleitung",200000,1,1],["Diensthundestaffel",100000,1,1],["Großgewahrsam",200000,1,1],["Großwache",1000000,10,1],["Kriminalpolizei",100000,0,1],["Motorradstaffel",75000,2,1],["Zelle",25000,0,10]]],"7":["Leitstelle",-1,0,[],[]],"8":["Polizeischule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"9":["THW",1,0,[],[["1. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung",25000,2,1],["1. Technischer Zug: Zugtrupp",25000,1,1],["2. Technischer Zug - Bergungsgruppe",25000,1,1],["2. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung",25000,2,1],["2. Technischer Zug: Zugtrupp",25000,1,1],["Fachgruppe Brückenbau",50000,3,1],["Fachgruppe Elektroversorgung",200000,2,1],["Fachgruppe Logistik-Verpflegung",50000,3,1],["Fachgruppe Ortung",450000,4,1],["Fachgruppe Räumen",25000,4,1],["Fachgruppe Schwere Bergung",200000,1,1],["Fachgruppe Wassergefahren",500000,5,1],["Fachgruppe Wasserschaden/Pumpen",200000,4,1],["Fachzug Führung und Kommunikation",300000,5,1],["Ortsverbands-Mannschaftstransportwagen",50000,2,1],["Trupp Unbemannte Luftfahrtsysteme",50000,1,1]]],"10":["THW Bundesschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"11":["Bereitschaftspolizei",4,0,[],[["2. Zug der 1. Hundertschaft",25000,4,1],["3. Zug der 1. Hundertschaft",25000,5,1],["Diensthundestaffel",100000,3,1],["MEK: 1. Zug",100000,5,1],["MEK: 2. Zug",100000,5,1],["Reiterstaffel",300000,6,1],["SEK: 1. Zug",100000,5,1],["SEK: 2. Zug",100000,5,1],["Sonderfahrzeug: Gefangenenkraftwagen",25000,1,1],["Sonderfahrzeug: Lautsprecherkraftwagen",100000,1,1],["Technischer Zug: Wasserwerfer",25000,4,1]]],"12":["Schnelleinsatzgruppe (SEG)",1,0,[],[["Betreuungs- und Verpflegungsdienst",200000,10,1],["Führung",25000,1,1],["Rettungshundestaffel",350000,2,1],["Sanitätsdienst",25000,4,1],["SEG Drohne",50000,1,1],["Technik und Sicherheit",200000,6,1],["Wasserrettung",500000,3,1]]],"13":["Polizeihubschrauberstation",1,-1,[1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000],[["Außenlastbehälter",200000,1,1],["Windenrettung",200000,0,1]]],"14":["Bereitstellungsraum",-1,0,[],[]],"15":["Wasserrettung",1,5,[10000,50000,100000,100000,100000],[]],"16":["Verbandszellen",-1,0,[],[["Großgewahrsam",200000,0,1],["Zelle",25000,0,10]]],"17":["Polizei-Sondereinheiten",0,0,[],[["Diensthundestaffel",100000,3,1],["MEK: 1. Zug",100000,5,1],["MEK: 2. Zug",100000,5,1],["SEK: 1. Zug",100000,5,1],["SEK: 2. Zug",100000,5,1]]],"18":["Feuerwache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[["Abrollbehälter-Stellplatz",100000,1,2],["Anhänger-Stellplatz",75000,1,2],["Bahnrettung",125000,1,1],["Drohneneinheit",150000,1,1],["Flughafenfeuerwehr",300000,0,10],["Großlüfter",75000,0,1],["Netzersatzanlage 50",100000,0,1],["Rettungsdienst",100000,0,1],["Tierrettung",100000,1,1],["Verpflegungsdienst",200000,2,1],["Wald- und Vegetationsbrandbekämpfung",200000,4,1],["Wasserrettung",400000,0,1],["Werkfeuerwehr",100000,0,1]]],"19":["Polizeiwache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[["Autobahnpolizei",75000,2,1],["Dienstgruppenleitung",200000,1,1],["Diensthundestaffel",100000,1,1],["Kriminalpolizei",100000,0,1],["Motorradstaffel",75000,2,1],["Zelle",25000,0,2]]],"20":["Rettungswache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[]],"21":["Rettungshundestaffel",2,5,[10000,50000,100000,100000,100000],[]],"22":["Großer Komplex",0,5,[],[]],"23":["Kleiner Komplex",0,5,[],[]],"24":["Reiterstaffel",6,0,[],[["Reiterstaffel",300000,6,6]]],"25":["Bergrettungswache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Drohneneinheit",75000,0,1],["Höhenrettung",50000,2,1],["Rettungsdienst",100000,0,1],["Rettungshundestaffel",350000,2,1]]],"26":["Seenotrettungswache",1,4,[10000,50000,100000,100000],[]],"27":["Schule für Seefahrt und Seenotrettung",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"28":["Hubschrauberstation (Seenotrettung)",1,0,[],[]],"29":["Autobahnpolizei",1,9,[10000,50000,100000,100000,100000,100000,100000,100000,100000],[["Zelle",25000,0,10]]]};   // aus src/

  // Besatzung (höchstens) je Fahrzeugtyp
  const CREW = {"0":9,"1":9,"2":3,"3":3,"4":3,"5":3,"6":9,"7":9,"8":9,"9":9,"10":3,"11":3,"12":3,"13":3,"14":6,"15":3,"16":3,"17":3,"18":3,"19":3,"20":3,"21":3,"22":6,"23":3,"24":3,"25":3,"26":3,"27":3,"28":2,"29":2,"30":9,"31":2,"32":2,"33":9,"34":6,"35":3,"36":9,"37":6,"38":2,"39":9,"40":4,"41":9,"42":3,"43":0,"44":0,"45":6,"46":3,"47":0,"48":0,"49":0,"50":9,"51":3,"52":2,"53":6,"54":0,"55":1,"56":1,"57":2,"58":2,"59":2,"60":6,"61":3,"62":0,"63":2,"64":6,"65":2,"66":0,"67":0,"68":0,"69":2,"70":0,"71":0,"72":5,"73":6,"74":3,"75":3,"76":2,"77":0,"78":0,"79":4,"80":9,"81":4,"82":9,"83":9,"84":3,"85":3,"86":3,"87":3,"88":6,"89":6,"90":9,"91":5,"92":0,"93":5,"94":2,"95":1,"96":0,"97":3,"98":2,"100":7,"101":0,"102":0,"103":2,"104":6,"105":6,"106":6,"107":9,"108":0,"109":9,"110":0,"111":0,"112":0,"113":0,"114":2,"115":0,"116":0,"117":0,"118":3,"119":0,"120":3,"121":3,"122":3,"123":3,"124":7,"125":4,"126":5,"127":4,"128":5,"129":6,"130":3,"131":9,"132":0,"133":3,"134":4,"135":2,"136":0,"137":6,"138":6,"139":3,"140":6,"141":0,"142":0,"143":0,"144":4,"145":7,"146":0,"147":7,"148":4,"149":6,"150":6,"151":3,"152":1,"153":5,"154":1,"155":0,"156":3,"157":2,"158":4,"159":9,"160":2,"161":4,"162":3,"163":9,"164":0,"165":5,"166":2,"167":2,"168":0,"169":0,"170":0,"171":5,"172":6,"173":7,"174":0,"175":0,"176":3,"177":5,"178":0,"179":0,"180":0,"181":9,"182":1,"183":0,"184":2,"185":6,"186":0,"187":3,"188":3,"189":3,"190":3,"191":0,"192":0,"193":4};   // aus src/
  const typeName = (t) => (BLD[t] ? BLD[t][0] : 'Gebäudetyp ' + t);
  const vehName = (id) => (VEH[id] ? VEH[id][0] : 'Typ ' + id);
  const vehPrice = (id) => (VEH[id] ? VEH[id][1] : 0);
  const fits = (vid, btype) => !VEH[vid] || VEH[vid][2].includes(Number(btype));
  // Gebäudetypen, die geplant werden können (nicht Schulen, Leitstelle, Krankenhaus, Bereitstellungsraum)
  const PLAN_TYPES = Object.keys(BLD).map(Number).filter((t) => ![1, 3, 4, 7, 8, 10, 14, 16, 27].includes(t));

  const norm = (n) => String(n || '').toLowerCase().replace(/ß/g, 'ss').replace(/[\s\-–_.:]+/g, '');
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const fmtCr = (n) => fmt(n) + ' Cr';

  /* ------------------------------------------------------------------ *
   * Namen im Soll-Text auflösen
   * ------------------------------------------------------------------ */
  const VBYNAME = {};
  for (const [id, v] of Object.entries(VEH)) (VBYNAME[norm(v[0])] = VBYNAME[norm(v[0])] || []).push(Number(id));
  // Erweiterungen je Gebäudetyp: normName -> { name, slots: [Credits…], parking }
  const EXT = {};
  for (const [t, b] of Object.entries(BLD)) {
    const m = {};
    for (const [name, cr, park, cnt] of b[4]) {
      const k = norm(name);
      if (!m[k]) m[k] = { name, slots: [], parking: park };
      for (let i = 0; i < cnt; i++) m[k].slots.push(cr);
    }
    EXT[t] = m;
  }
  /*
   * Reservierte Stellplätze: Gebäudetyp: { s: [Start-Stellplätze], e: [[Stellplätze je Erweiterung], nur reserviert 1/0] }
   * Jeder Stellplatz ist eine Liste von Fahrzeugtypen, die dort stehen dürfen. Mehrere Typen = geteilter Platz (z. B. TeSi).
   */
  const RES = {"0":{"s":[],"e":[[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,169,170,179,180]],1],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,169,170,179,180]],1],[[[70,111,115,141,143,168,186,191]],1],[[[162,163]],0],[[[126,128,129]],0],[[],0],[[],0],[[],0],[[[113],[180]],1],[[],0],[[],0],[[[11,104,105,106,107,108,185,186]],0],[[[138,139,140,141],[138,139,140,141]],0],[[[187,188,189,190,191,192,11,104,105,106,107,46]],0],[[],0],[[],0]]},"1":{"s":[],"e":[[[],0]]},"2":{"s":[],"e":[[[],0]]},"3":{"s":[],"e":[[[],0]]},"4":{"s":[],"e":[[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0]]},"5":{"s":[],"e":[[[],0]]},"6":{"s":[],"e":[[[[184],[184]],0],[[[103]],0],[[[94]],0],[[[52]],1],[[],0],[[],0],[[[95],[95]],0],[[],0]]},"7":{"s":[],"e":[]},"8":{"s":[],"e":[[[],0]]},"9":{"s":[[39]],"e":[[[[41],[110]],1],[[[40]],1],[[[39]],1],[[[41],[110]],1],[[[40]],1],[[[181],[182],[183]],1],[[[122],[112]],1],[[[176],[177],[178]],1],[[[92],[92],[93],[93]],1],[[[42],[43],[44],[45]],1],[[[109]],1],[[[65],[66],[67],[68],[69]],1],[[[123],[100],[101],[102]],1],[[[144],[145],[146],[147],[148]],1],[[[124],[124]],1],[[[125]],1]]},"10":{"s":[],"e":[[[],0]]},"11":{"s":[[35],[50],[50],[50]],"e":[[[[35],[50],[50],[50]],1],[[[35],[50],[50],[50],[51]],1],[[[94],[94],[94]],1],[[[51],[81],[81],[81],[82]],1],[[[51],[81],[81],[81],[82]],1],[[[134,135,136],[134,135,136],[134,135,136],[137],[137],[137]],0],[[[51],[79],[79],[79],[80]],1],[[[51],[79],[79],[79],[80]],1],[[[52]],1],[[[165]],1],[[[35],[72],[72],[72]],1]]},"12":{"s":[[58]],"e":[[[[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[133],[133],[133]],1],[[[59]],1],[[[91],[91]],1],[[[28],[58],[58],[60]],1],[[[127]],1],[[[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175]],1],[[[64],[70],[63]],1]]},"13":{"s":[],"e":[[[[96]],1],[[],0]]},"14":{"s":[],"e":[]},"15":{"s":[],"e":[]},"16":{"s":[],"e":[[[],0],[[],0]]},"17":{"s":[],"e":[[[[94],[94],[94]],1],[[[51],[81],[81],[81],[82]],1],[[[51],[81],[81],[81],[82]],1],[[[51],[79],[79],[79],[80]],1],[[[51],[79],[79],[79],[80]],1]]},"18":{"s":[],"e":[[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,169,170,179,180]],1],[[[70,111,115,141,143,168,186,191]],1],[[[162,163]],0],[[[126,128]],0],[[],0],[[],0],[[],0],[[],0],[[[11,104,105,106,107,108,185,186]],0],[[[138,139,140,141],[138,139,140,141]],0],[[[187,188,189,190,191,192,11,104,105,106,107,46]],0],[[],0],[[],0]]},"19":{"s":[],"e":[[[[184],[184]],0],[[[103]],0],[[[94]],0],[[],0],[[[95],[95]],0],[[],0]]},"20":{"s":[],"e":[]},"21":{"s":[],"e":[]},"22":{"s":[],"e":[]},"23":{"s":[],"e":[]},"24":{"s":[],"e":[[[[134,135,136],[134,135,136],[134,135,136],[137],[137],[137]],0]]},"25":{"s":[],"e":[[[],0],[[[155,158],[155,158]],1],[[],0],[[[153],[153]],1]]},"26":{"s":[],"e":[]},"27":{"s":[],"e":[[[],0]]},"28":{"s":[],"e":[]},"29":{"s":[],"e":[[[],0]]}};   // aus src/
  const RESTRICT = {};   // Gebäudetyp -> Fahrzeugtypen, die nur auf reservierten Plätzen stehen dürfen
  for (const [t, b] of Object.entries(BLD)) {
    const r = RES[t] || { s: [], e: [] };
    const set = new Set(r.s.flat());
    b[4].forEach(([name, , , cnt], i) => {
      const e = EXT[t][norm(name)];
      const [lots, only] = r.e[i] || [[], 0];
      if (!e.lots) { e.lots = []; e.only = []; }
      for (let j = 0; j < cnt; j++) { e.lots.push(lots); e.only.push(!!only); }
      if (only) lots.flat().forEach((x) => set.add(x));
    });
    RESTRICT[t] = set;
  }
  // reservierte Stellplätze einer Wache bei so vielen Erweiterungen je Art
  function lotsFor(btype, counts) {
    const out = ((RES[btype] || {}).s || []).slice();
    for (const [k, e] of Object.entries(EXT[btype] || {})) {
      const n = Math.min(counts[k] || 0, e.lots.length);
      for (let i = 0; i < n; i++) if (e.only[i]) out.push(...e.lots[i]);
    }
    return out;
  }
  // Fahrzeuge (Typ-Liste) auf Stellplätze verteilen; Rückgabe: Indizes der Fahrzeuge ohne Platz
  function unplaced(types, lots) {
    const owner = new Array(lots.length).fill(-1);
    const tryV = (vi, seen) => {
      for (let li = 0; li < lots.length; li++) {
        if (seen[li] || !lots[li].includes(types[vi])) continue;
        seen[li] = 1;
        if (owner[li] < 0 || tryV(owner[li], seen)) { owner[li] = vi; return true; }
      }
      return false;
    };
    const out = [];
    types.forEach((t, vi) => { if (!tryV(vi, new Array(lots.length).fill(0))) out.push(vi); });
    return out;
  }
  const lotCount = (lots, t) => lots.filter((l) => l.includes(t)).length;

  let ALIAS = null;   // normName -> { name, targets: [Text], group: bool }
  function aliases() {
    if (ALIAS) return ALIAS;
    ALIAS = {};
    String(S.aliases || '').split('\n').forEach((line) => {
      const l = line.trim();
      if (!l || l.startsWith('#')) return;
      const i = l.indexOf('=');
      if (i < 1) return;
      const name = l.slice(0, i).trim();
      const targets = l.slice(i + 1).split('|').map((x) => x.trim()).filter(Boolean);
      if (targets.length) ALIAS[norm(name)] = { name, targets, group: targets.length > 1 };
    });
    return ALIAS;
  }
  // Fahrzeug-IDs zu einem Namen (ohne Gruppen), passend zu den Gebäudetypen
  function idsOf(name, types, depth) {
    const k = norm(name);
    let ids = VBYNAME[k];
    if (!ids && (depth || 0) < 4) {
      const a = aliases()[k];
      if (a && !a.group) return idsOf(a.targets[0], types, (depth || 0) + 1);
    }
    if (!ids) return null;
    const ok = ids.filter((id) => !types || !types.length || types.some((t) => fits(id, t)));
    return ok.length ? ok : ids;
  }
  const GROUPS = {};   // Gruppenname -> [Fahrzeug-IDs]
  /*
   * Soll-Text lesen: „3x HLF, 1x ELW 1, Erw: Rettungsdienst, Stufe 6“
   * Trennzeichen: Komma, Semikolon, Zeilenumbruch. Ohne Anzahl = 1. Negative Anzahl (-1x) nur bei Ergänzungen.
   * Ergebnis: { veh: { 'v:30': 3, 'g:LF-alle': 2 }, ext: { normName: n }, level: n|null, bad: [Text] }
   */
  const parseCache = new Map();
  function parseItems(text, types) {
    const ck = text + '\u0001' + (types || []).join(',');
    if (parseCache.has(ck)) return parseCache.get(ck);
    const out = { veh: {}, ext: {}, level: null, bad: [] };
    // Name auflösen: erst wie geschrieben, dann ohne Klammern („GW-H (Reserve)“ → „GW-H“)
    const resolve = (name, forceExt) => {
      if (!forceExt) {
        const a = aliases()[norm(name)];
        if (a && a.group) {
          const ids = [...new Set(a.targets.flatMap((t) => idsOf(t, types) || []))];
          if (ids.length) { GROUPS[a.name] = ids; return { veh: 'g:' + a.name }; }
        }
        const ids = idsOf(name, types);
        if (ids) return { veh: 'v:' + ids[0] };
      }
      const k = norm(name);
      if ((types || []).some((t) => EXT[t] && EXT[t][k])) return { ext: k };
      return null;
    };
    String(text || '').replace(/•/g, ',').split(/[,;\n]+/).forEach((raw) => {
      let s = raw.replace(/^\s*Wache\s*\d+\s*:/i, '').trim();
      if (!s) return;
      const lv = s.match(/^(?:Ausbau)?stufe\s*(\d+)$|^level\s*(\d+)$/i);
      if (lv) { out.level = Math.max(out.level || 0, Number(lv[1] || lv[2])); return; }
      let n = 1;
      const m = s.match(/^([+-]?\d+)\s*[x×*]?\s+(.+)$/i) || s.match(/^([+-]?\d+)\s*[x×*]\s*(.+)$/i);
      if (m) { n = Number(m[1]); s = m[2].trim(); }
      let forceExt = false;
      const e = s.match(/^(?:Erw(?:eiterung)?|E)\s*:\s*(.+)$/i);
      if (e) { forceExt = true; s = e[1].trim(); }
      const plain = s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
      const r = resolve(s, forceExt) || (plain && plain !== s ? resolve(plain, forceExt) : null);
      if (r && r.veh) out.veh[r.veh] = (out.veh[r.veh] || 0) + n;
      else if (r && r.ext) out.ext[r.ext] = (out.ext[r.ext] || 0) + n;
      else out.bad.push(raw.trim());
    });
    parseCache.set(ck, out);
    return out;
  }
  const keyIds = (key) => (key.startsWith('g:') ? (GROUPS[key.slice(2)] || []) : [Number(key.slice(2))]);
  const keyName = (key) => (key.startsWith('g:') ? key.slice(2) : vehName(key.slice(2)));
  const keyPrice = (key) => vehPrice(keyIds(key)[0]);
  function extName(k, btype) { const e = EXT[btype] && EXT[btype][k]; if (e) return e.name; for (const m of Object.values(EXT)) if (m[k]) return m[k].name; return k; }

  /* ------------------------------------------------------------------ *
   * Daten abrufen (nur lesen)
   * ------------------------------------------------------------------ */
  let BUILDINGS = null, VBY = {}, loading = null, loadError = '', loadedAt = null;
  function loadData(force) {
    if (BUILDINGS && !force) return Promise.resolve();
    if (loading) return loading;
    // Gemeinsame Datenbasis der Skriptzentrale nutzen, sonst selbst laden
    const j = (u) => (window.__lssData ? window.__lssData.get(u, { force: force === 'hard' }) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
    loadError = '';
    loading = Promise.all([j('/api/buildings'), j('/api/vehicles')]).then(([bl, vl]) => {
      // Kopien für Kleinwachen (geteilte Objekte der Datenbasis nicht verändern)
      BUILDINGS = (Array.isArray(bl) ? bl : []).map((b) => (b.small_building && SMALL_OF[b.building_type] != null
        ? Object.assign({}, b, { building_type: SMALL_OF[b.building_type] }) : b));
      VBY = {};
      (Array.isArray(vl) ? vl : []).forEach((v) => { (VBY[v.building_id] = VBY[v.building_id] || []).push(v); });
      loadedAt = new Date();
      NUM = null;
    }).catch((e) => { loadError = e.message; }).finally(() => { loading = null; });
    return loading;
  }

  // Name ohne „|“ = Wache noch im Aufbau (dein Merkmal in der Leitstelle)
  const isAufbau = (b) => !String(b.caption || '').includes('|');

  /* ---------- Wachennummer ---------- */
  let NUM = null;   // building_id -> Nummer | null
  function numbers() {
    if (NUM) return NUM;
    if (!BUILDINGS) return {};   // noch nicht geladen: nichts merken, sonst blieben die Nummern leer
    NUM = {};
    if (S.numFrom === 'order') {
      const byType = {};
      (BUILDINGS || []).forEach((b) => (byType[b.building_type] = byType[b.building_type] || []).push(b));
      Object.values(byType).forEach((list) => list.sort((a, b) => a.id - b.id).forEach((b, i) => { NUM[b.id] = i + 1; }));
      return NUM;
    }
    let re = null;
    try { re = new RegExp(S.numRe || '(\\d+)'); } catch (e) { re = /(\d+)\s*\|/; }
    (BUILDINGS || []).forEach((b) => {
      const m = String(b.caption || '').match(re);
      const v = m ? Number(m[1] != null ? m[1] : m[0]) : NaN;
      NUM[b.id] = Number.isFinite(v) ? v : null;
    });
    return NUM;
  }
  function numOf(b) {
    const n = numbers();
    if (b.id in n) return n[b.id];
    if (S.numFrom === 'order') return null;
    let re = null;
    try { re = new RegExp(S.numRe || '(\\d+)'); } catch (e) { re = /(\d+)/; }
    const m = String(b.caption || '').match(re);
    const v = m ? Number(m[1] != null ? m[1] : m[0]) : NaN;
    return Number.isFinite(v) ? v : null;
  }
  function parseNums(text) {
    const set = new Set();
    String(text || '').split(/[,;\s]+/).forEach((p) => {
      const m = p.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
      for (let i = Math.min(a, b); i <= Math.max(a, b) && i - a < 5000; i++) set.add(i);
    });
    return set;
  }

  /* ------------------------------------------------------------------ *
   * Regeln
   * ------------------------------------------------------------------ */
  // when: 'all' = alle Wachen der Typen, 'mod' = Nummer % n in rest, 'nums' = Nummernliste,
  //       'name' = Name enthält Text, 'manual' = nur wenn bei der Wache eingeschaltet
  // op:   'add' = ergänzt, 'set' = setzt die genannten Werte, 'replace' = ersetzt alles bisherige
  function newRule(o) {
    const r = Object.assign({ name: 'Neue Regel', on: true, types: [0], when: 'all', n: 10, rest: '0', nums: '', text: '', op: 'add', items: '', train: '' }, o || {});
    if (typeof r.train !== 'string') r.train = '';
    r.types = Array.isArray(r.types) ? r.types.slice() : [0];   // eigene Liste, nicht die der Vorlage
    r.id = (o && o.id) || newRuleId();
    return r;
  }
  // Kleinwachen: die API meldet sie als Typ 0/2/6 mit small_building. Hier zählen sie als 18/20/19.
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const BASE_OF = { 18: 0, 20: 2, 19: 6 };
  // Gebäudetypen, deren Regeln für diese Wache gelten
  const typesOf = (b) => (S.smallShare && BASE_OF[b.building_type] != null ? [b.building_type, BASE_OF[b.building_type]] : [b.building_type]);
  const ruleFor = (r, b) => r.types.some((t) => typesOf(b).includes(t));
  function ruleMatches(r, b) {
    if (!r.on || !ruleFor(r, b)) return false;
    const nr = numOf(b);
    switch (r.when) {
      case 'all': return true;
      case 'mod': {
        if (nr == null || !(r.n > 0)) return false;
        const rests = String(r.rest || '0').split(/[,;\s]+/).filter(Boolean).map(Number);
        return rests.includes(nr % r.n);
      }
      case 'nums': return nr != null && parseNums(r.nums).has(nr);
      case 'name': return !!r.text && String(b.caption || '').toLowerCase().includes(String(r.text).toLowerCase());
      default: return false;   // manual
    }
  }
  function whenText(r) {
    switch (r.when) {
      case 'all': return 'alle Wachen';
      case 'mod': return r.rest === '0' || r.rest === '' ? 'jede ' + r.n + '. Wache (Nummer teilbar durch ' + r.n + ')' : 'Nummer ÷ ' + r.n + ' Rest ' + r.rest;
      case 'nums': return 'Nummern ' + (r.nums || '–');
      case 'name': return 'Name enthält „' + (r.text || '') + '“';
      default: return 'nur von Hand bei der Wache';
    }
  }

  /* ------------------------------------------------------------------ *
   * Soll und Ist je Wache
   * ------------------------------------------------------------------ */
  const opApply = (dst, src, op) => {
    // „setzt“: positive Anzahl ersetzt, negative zieht ab (z. B. „-2x RTW“)
    for (const [k, n] of Object.entries(src)) dst[k] = op === 'set' && n >= 0 ? n : (dst[k] || 0) + n;
  };
  function sollOf(b) {
    const ex = S.st[b.id] || {};
    const types = [b.building_type];
    const soll = { veh: {}, ext: {}, level: null, rules: [], bad: [], mode: ex.mode || 'auto' };
    if (ex.mode === 'skip') return soll;
    if (ex.mode === 'own') {
      const p = parseItems(ex.text || '', types);
      opApply(soll.veh, p.veh, 'add'); opApply(soll.ext, p.ext, 'add'); soll.level = p.level; soll.bad = p.bad.slice();
      return soll;
    }
    const on = ex.on || [], off = ex.off || [];
    for (const r of S.rules) {
      if (!ruleFor(r, b) || off.includes(r.id)) continue;
      if (!(ruleMatches(r, b) || (r.on && on.includes(r.id)))) continue;
      const p = parseItems(r.items, types);
      if (r.op === 'replace') { soll.veh = {}; soll.ext = {}; soll.level = null; }
      opApply(soll.veh, p.veh, r.op); opApply(soll.ext, p.ext, r.op);
      if (p.level != null) soll.level = r.op === 'add' ? Math.max(soll.level || 0, p.level) : p.level;
      soll.rules.push(r);
      p.bad.forEach((x) => soll.bad.push(x));
    }
    if (ex.text) {
      const p = parseItems(ex.text, types);
      opApply(soll.veh, p.veh, 'add'); opApply(soll.ext, p.ext, 'add');
      if (p.level != null) soll.level = p.level;
      p.bad.forEach((x) => soll.bad.push(x));
    }
    for (const k of Object.keys(soll.veh)) if (soll.veh[k] <= 0) delete soll.veh[k];
    for (const k of Object.keys(soll.ext)) if (soll.ext[k] <= 0) delete soll.ext[k];
    return soll;
  }
  /*
   * Ausbildungen für die Personal-Übersicht: „3x Notarzt, 1x LNA, alle Intensivpflege“.
   * Ohne Anzahl gilt 1, „alle“ = jede angestellte Person der Wache (-1).
   */
  function parseTrain(text) {
    const out = {};
    String(text || '').split(/[,;\n]+/).forEach((part) => {
      let t = part.trim();
      if (!t || t.startsWith('#')) return;
      let n = 1, m;
      if ((m = t.match(/^alle\s*(?:x|×)?\s+(.+)$/i))) { n = -1; t = m[1]; }
      else if ((m = t.match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i))) { n = Number(m[1]); t = m[2]; }
      else if ((m = t.match(/^(.+?)\s*[:=]\s*(alle|\d+)$/i))) { n = /alle/i.test(m[2]) ? -1 : Number(m[2]); t = m[1]; }
      t = t.trim();
      if (t) out[t] = n;
    });
    return out;
  }
  // Ausbildungs-Soll einer Wache aus den passenden Regeln: { Ausbildung: { n, rules: [Regelnamen] } }
  function trainOf(b) {
    const ex = S.st[b.id] || {};
    const out = {};
    if (ex.mode === 'skip' || ex.mode === 'own') return out;
    const on = ex.on || [], off = ex.off || [];
    for (const r of S.rules) {
      if (!ruleFor(r, b) || off.includes(r.id)) continue;
      if (!(ruleMatches(r, b) || (r.on && on.includes(r.id)))) continue;
      if (r.op === 'replace') for (const k of Object.keys(out)) delete out[k];
      for (const [k, n] of Object.entries(parseTrain(r.train))) {
        const x = out[k] = out[k] || { n: 0, rules: [] };
        if (r.op === 'set' || n === -1 || x.n === -1) x.n = n === -1 || r.op === 'set' ? n : -1;
        else x.n += n;
        if (!x.rules.includes(r.name)) x.rules.push(r.name);
      }
    }
    for (const k of Object.keys(out)) if (out[k].n === 0 || out[k].n < -1) delete out[k];
    return out;
  }
  const hasSoll = (s) => Object.keys(s.veh).length || Object.keys(s.ext).length || s.level != null;

  let NOSURPLUS = null;
  function noSurplusIds() {
    if (NOSURPLUS) return NOSURPLUS;
    NOSURPLUS = new Set();
    const p = parseItems(S.noSurplus || '', PLAN_TYPES);
    for (const k of Object.keys(p.veh)) keyIds(k).forEach((id) => NOSURPLUS.add(id));
    return NOSURPLUS;
  }

  // eigene Höchstzahlen je Gebäudetyp: „Rettungswache: 1x NEF“, „SEG: 6x TeSi-alle“
  let LIMITS = null;
  function ownLimits(b) {
    if (!LIMITS) {
      LIMITS = { byType: {}, bad: [] };
      String(S.limits || '').split('\n').forEach((line) => {
        const l = line.trim();
        if (!l || l.startsWith('#')) return;
        const i = l.indexOf(':');
        if (i < 1) { LIMITS.bad.push(l); return; }
        const tn = norm(l.slice(0, i));
        const t = Object.keys(BLD).map(Number).find((x) => norm(typeName(x)) === tn || norm(typeName(x).replace(/\s*\(.*\)/, '')) === tn && !BASE_OF[x]
          || (tn === 'seg' && x === 12) || (tn === 'bepol' && x === 11) || (tn === 'rw' && x === 2) || (tn === 'fw' && x === 0));
        if (t == null) { LIMITS.bad.push(l); return; }
        const p = parseItems(l.slice(i + 1), [t]);
        LIMITS.byType[t] = Object.assign(LIMITS.byType[t] || {}, p.veh);
        p.bad.forEach((x) => LIMITS.bad.push(x));
      });
    }
    const out = {};
    typesOf(b).slice().reverse().forEach((t) => Object.assign(out, LIMITS.byType[t] || {}));
    return out;
  }

  // Ergebnis je Wache (wird pro Darstellung einmal berechnet)
  let PLAN = null;
  function plan() {
    if (PLAN) return PLAN;
    PLAN = {};
    for (const b of BUILDINGS || []) {
      if (!PLAN_TYPES.includes(b.building_type)) continue;
      PLAN[b.id] = planOf(b);
    }
    return PLAN;
  }
  function planOf(b) {
    const soll = sollOf(b);
    const vs = VBY[b.id] || [];
    const left = {};   // Fahrzeugtyp -> [Fahrzeuge], noch nicht einem Soll zugeordnet
    vs.forEach((v) => (left[v.vehicle_type] = left[v.vehicle_type] || []).push(v));
    const missVeh = {}, have = {};
    // erst feste Typen, dann Gruppen
    const keys = Object.keys(soll.veh).sort((a, c) => (a[0] === 'g' ? 1 : 0) - (c[0] === 'g' ? 1 : 0));
    for (const key of keys) {
      let need = soll.veh[key], got = 0;
      for (const id of keyIds(key)) {
        const l = left[id] || [];
        while (need > 0 && l.length) { l.pop(); need--; got++; }
      }
      have[key] = got;
      if (need > 0) missVeh[key] = need;
    }
    const surplus = {};   // Fahrzeugtyp -> [Fahrzeuge]
    if (hasSoll(soll)) for (const [id, l] of Object.entries(left)) if (l.length && !noSurplusIds().has(Number(id))) surplus[id] = l;
    // Erweiterungen
    const ext = Array.isArray(b.extensions) ? b.extensions : [];
    const built = {}, inBau = {};
    ext.forEach((e) => {
      const k = norm(e.caption);
      if (e.available === false) inBau[k] = (inBau[k] || 0) + 1; else built[k] = (built[k] || 0) + 1;
    });
    const missExt = {};
    let costExt = 0;
    for (const [k, n] of Object.entries(soll.ext)) {
      const hv = (built[k] || 0) + (inBau[k] || 0);
      if (n > hv) {
        missExt[k] = n - hv;
        const slots = (EXT[b.building_type] && EXT[b.building_type][k] && EXT[b.building_type][k].slots) || [];
        for (let i = hv; i < n; i++) costExt += slots[Math.min(i, slots.length - 1)] || 0;
      }
    }
    /*
     * Höchstzahlen: Fahrzeuge mit reservierten Plätzen (GKW beim THW, TeSi/Betreuung bei der SEG, ABs …)
     * und eigene Höchstzahlen aus den Einstellungen.
     */
    const bt = b.building_type, R = RESTRICT[bt] || new Set();
    const istBy = {};
    vs.forEach((v) => { istBy[v.vehicle_type] = (istBy[v.vehicle_type] || 0) + 1; });
    const cntNow = {};
    for (const k of new Set([...Object.keys(built), ...Object.keys(inBau)])) cntNow[k] = (built[k] || 0) + (inBau[k] || 0);
    const lotsNow = lotsFor(bt, cntNow);
    const rIst = vs.map((v) => Number(v.vehicle_type)).filter((t) => R.has(t));
    const limOver = {}, limNotes = [], autoExt = {};
    unplaced(rIst, lotsNow).forEach((i) => { limOver[rIst[i]] = (limOver[rIst[i]] || 0) + 1; });
    if (R.size && hasSoll(soll)) {
      // geplanter Bestand: je Typ das Größere aus Ist und Soll
      const planned = [];
      R.forEach((t) => { const n = Math.max(istBy[t] || 0, soll.veh['v:' + t] || 0); for (let i = 0; i < n; i++) planned.push(t); });
      const cnt = Object.assign({}, cntNow);
      for (const [k, n] of Object.entries(soll.ext)) cnt[k] = Math.max(cnt[k] || 0, n);
      let un = unplaced(planned, lotsFor(bt, cnt));
      // fehlende Plätze: passende Erweiterungen dazunehmen
      let guard = 0;
      while (un.length && guard++ < 60) {
        const want = planned[un[0]];
        const k = Object.keys(EXT[bt] || {}).find((x) => { const e = EXT[bt][x], i = cnt[x] || 0; return i < e.lots.length && e.only[i] && e.lots[i].some((l) => l.includes(want)); });
        if (!k) break;
        cnt[k] = (cnt[k] || 0) + 1; autoExt[k] = (autoExt[k] || 0) + 1;
        un = unplaced(planned, lotsFor(bt, cnt));
      }
      if (un.length) {
        const by = {};
        un.forEach((i) => { by[planned[i]] = (by[planned[i]] || 0) + 1; });
        const all = {}; Object.entries(EXT[bt] || {}).forEach(([k, e]) => { all[k] = e.lots.length; });
        const lotsAll = lotsFor(bt, all);
        Object.entries(by).forEach(([t, n]) => limNotes.push(n + '× ' + vehName(t) + ' zu viel im Soll (höchstens ' + lotCount(lotsAll, Number(t)) + ' Plätze, ggf. geteilt)'));
      }
      for (const [k, n] of Object.entries(autoExt)) {
        const have = (cntNow[k] || 0) + (missExt[k] || 0);
        missExt[k] = (missExt[k] || 0) + n;
        const slots = EXT[bt][k].slots;
        for (let i = have; i < have + n; i++) costExt += slots[Math.min(i, slots.length - 1)] || 0;
      }
    }
    // eigene Höchstzahlen
    for (const [key, max] of Object.entries(ownLimits(b))) {
      const ids = keyIds(key);
      const ist = ids.reduce((s2, id) => s2 + (istBy[id] || 0), 0);
      const sol = key.startsWith('g:') ? (soll.veh[key] || 0) + ids.reduce((s2, id) => s2 + (soll.veh['v:' + id] || 0), 0) : (soll.veh[key] || 0);
      if (ist > max) limNotes.push(keyName(key) + ': ' + ist + ' da, höchstens ' + max);
      else if (sol > max) limNotes.push(keyName(key) + ': Soll ' + sol + ', höchstens ' + max);
    }
    let costVeh = 0;
    for (const [k, n] of Object.entries(missVeh)) costVeh += n * keyPrice(k);
    // Ausbaustufe und Stellplätze
    const bd = BLD[b.building_type];
    const level = Number(b.level) || 0;
    // Stellplätze: jetzt (Stufe + gebaute/im Bau befindliche Erweiterungen) und höchstens möglich (max. Stufe + alle Erweiterungen)
    let capNow = null, capMax = null;
    if (bd && bd[1] >= 0) {
      const ex = EXT[b.building_type] || {};
      const maxLv = bd[2] >= 0 ? bd[2] : bd[3].length;
      capNow = bd[1] + level + Object.entries(ex).reduce((s, [k, e]) => s + Math.min(e.slots.length, (built[k] || 0) + (inBau[k] || 0)) * (e.parking || 0), 0);
      capMax = bd[1] + maxLv + Object.values(ex).reduce((s, e) => s + e.slots.length * (e.parking || 0), 0);
    }
    let wantLevel = soll.level, park = null, parkNeed = null, levelNote = '';
    if (bd && bd[1] >= 0 && hasSoll(soll)) {
      const extPark = (counts) => Object.entries(counts).reduce((s, [k, n]) => s + n * ((EXT[b.building_type][k] || {}).parking || 0), 0);
      const extAfter = {};
      for (const k of new Set([...Object.keys(built), ...Object.keys(inBau), ...Object.keys(soll.ext)])) extAfter[k] = Math.max((built[k] || 0) + (inBau[k] || 0), soll.ext[k] || 0);
      const vehAfter = vs.length - Object.values(surplus).reduce((s, l) => s + l.length, 0) + Object.values(missVeh).reduce((s, n) => s + n, 0);
      const lv = Math.max(level, wantLevel || 0);
      park = bd[1] + lv + extPark(extAfter);
      parkNeed = vehAfter;
      if (S.autoLevel && bd[2] > 0 && parkNeed > park) {
        const need = lv + (parkNeed - park);
        wantLevel = Math.min(need, bd[2]);
        park = bd[1] + wantLevel + extPark(extAfter);
        if (need > bd[2]) levelNote = 'Auch mit Stufe ' + bd[2] + ' fehlen ' + (parkNeed - park) + ' Stellplätze';
      }
    }
    let costLevel = 0;
    if (wantLevel != null && wantLevel > level && bd) for (let i = level; i < wantLevel; i++) costLevel += bd[3][Math.min(i, bd[3].length - 1)] || 0;
    const missLevel = wantLevel != null && wantLevel > level ? wantLevel : null;
    const gaps = Object.keys(missVeh).length + Object.keys(missExt).length + (missLevel ? 1 : 0) + limNotes.length + Object.keys(limOver).length;
    return { b, soll, missVeh, have, surplus, built, inBau, missExt, missLevel, level, park, parkNeed, levelNote, nVeh: vs.length, capNow, capMax, lotsNow, rIst, limOver, limNotes, autoExt, istBy,
      costVeh, costExt, costLevel, cost: costVeh + costExt + costLevel, gaps,
      nSurplus: Object.values(surplus).reduce((s, l) => s + l.length, 0) };
  }
  function invalidate() { STAFF_CACHE.clear(); LIMITS = null; PLAN = null; NOSURPLUS = null; ALIAS = null; parseCache.clear(); }

  /* ------------------------------------------------------------------ *
   * Fahrzeug-Verteiler
   * ------------------------------------------------------------------ */
  function dist(a, b) {
    if (a.latitude == null || b.latitude == null) return Infinity;
    const R = 6371, rad = Math.PI / 180;
    const dLa = (b.latitude - a.latitude) * rad, dLo = (b.longitude - a.longitude) * rad;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function distribution() {
    const P = Object.values(plan()).filter((p) => p.soll.mode !== 'skip' && hasSoll(p.soll));
    const rows = {};   // key -> { key, soll, have, miss: [{p, n}], over: [{p, v}] }
    const row = (key) => (rows[key] = rows[key] || { key, soll: 0, have: 0, missN: 0, miss: [], over: [], moves: [] });
    for (const p of P) {
      for (const [key, n] of Object.entries(p.soll.veh)) { const r = row(key); r.soll += n; r.have += p.have[key] || 0; }
      for (const [key, n] of Object.entries(p.missVeh)) { const r = row(key); r.missN += n; r.miss.push({ p, n }); }
    }
    // Überzählige Fahrzeuge allen Zeilen zuordnen, deren Typen sie abdecken
    const planned = new Set(Object.keys(rows).flatMap(keyIds));
    for (const p of P) for (const [id, l] of Object.entries(p.surplus)) {
      if (!planned.has(Number(id))) continue;
      for (const key of Object.keys(rows)) if (keyIds(key).includes(Number(id))) l.forEach((v) => rows[key].over.push({ p, v }));
    }
    // Vorschläge: nächstgelegenes überzähliges Fahrzeug, das auf die Zielwache passt
    const used = new Set(), incoming = {};
    const order = Object.values(rows).sort((a, c) => (a.key[0] === 'g' ? 1 : 0) - (c.key[0] === 'g' ? 1 : 0));
    for (const r of order) {
      for (const m of r.miss) {
        for (let i = 0; i < m.n; i++) {
          let best = null, bd = Infinity;
          for (const o of r.over) {
            if (used.has(o.v.id) || o.p === m.p || !fits(o.v.vehicle_type, m.p.b.building_type)) continue;
            // reservierte Plätze am Ziel: ist dort heute ein Platz frei?
            const t = Number(o.v.vehicle_type);
            if ((RESTRICT[m.p.b.building_type] || new Set()).has(t)) {
              const inc = (incoming[m.p.b.id] = incoming[m.p.b.id] || []);
              if (unplaced(m.p.rIst.concat(inc, [t]), m.p.lotsNow).length) continue;
            }
            const d = dist(o.p.b, m.p.b);
            if (d < bd) { bd = d; best = o; }
          }
          if (!best) break;
          used.add(best.v.id);
          if ((RESTRICT[m.p.b.building_type] || new Set()).has(Number(best.v.vehicle_type))) incoming[m.p.b.id].push(Number(best.v.vehicle_type));
          r.moves.push({ from: best.p, v: best.v, to: m.p, km: bd });
        }
      }
    }
    for (const r of Object.values(rows)) r.overN = r.over.length;
    return Object.values(rows).sort((a, c) => (c.missN + c.overN) - (a.missN + a.overN) || keyName(a.key).localeCompare(keyName(c.key), 'de'));
  }

  /* ------------------------------------------------------------------ *
   * Sparziele: wann reichen die Credits für eine Anschaffung?
   * ------------------------------------------------------------------ *
   * Ziel: { ref, label, name?, cost? }. ref sagt, was gekauft werden soll:
   *   st:<Wache>:all | st:<Wache>:lvl | st:<Wache>:e:<Erweiterung> | st:<Wache>:v:<Fahrzeug>
   *   veh:<Fahrzeug> (alle fehlenden dieses Typs) | own:<Nr> (eigener Betrag in cost)
   * Kosten kommen immer frisch aus dem Plan: Was gekauft ist, fällt aus dem Ziel heraus.
   */
  const addDays = (k, n) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  // „1.500.000“, „1,5 Mio“, „500k“ → Zahl, sonst null
  function parseCr(t) {
    const m = String(t || '').trim().match(/^([\d.,\s\u00a0]+?)\s*(k|tsd\.?|m|mio\.?|mrd\.?)?\s*(?:cr|credits)?\.?$/i);
    if (!m) return null;
    let s = m[1].replace(/[\s\u00a0]/g, '');
    const u = (m[2] || '').toLowerCase();
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');   // Tausenderpunkte
    else s = s.replace(',', '.');
    const v = Number(s) * (!u ? 1 : u[0] === 'k' || u[0] === 't' ? 1e3 : u.startsWith('mrd') ? 1e9 : 1e6);
    return s && Number.isFinite(v) ? Math.round(v) : null;
  }

  // Tageswerte des Moduls Statistik lesen. Die Datenbank wird nie angelegt oder verändert.
  function readStats() {
    return new Promise((ok) => {
      let r;
      try { r = indexedDB.open('lssStatistik'); } catch (e) { ok(null); return; }
      r.onupgradeneeded = () => r.transaction.abort();   // gibt es noch nicht: Statistik legt sie selbst an
      r.onerror = () => ok(null);
      r.onsuccess = () => {
        const d = r.result, out = {};
        const done = (v) => { d.close(); ok(v); };
        try {
          const t = d.transaction(['days', 'snaps'], 'readonly');
          const today = todayKey();
          const q = t.objectStore('days').getAll(IDBKeyRange.bound(addDays(today, -90), addDays(today, -1)));
          q.onsuccess = () => { out.days = q.result; };
          const c = t.objectStore('snaps').openCursor(null, 'prev');
          c.onsuccess = () => { out.snap = c.result && c.result.value; };
          t.oncomplete = () => done(out);
          t.onerror = t.onabort = () => done(null);
        } catch (e) { done(null); }
      };
    });
  }
  // Rückerstattungen und Verkäufe sind keine laufenden Einnahmen
  const REFUND = /^Abbrechen:|Rückerstattung|abgerissen|verkauft/i;
  let MONEY = null, moneyLoading = null;   // { at, cur, curAt, days: [{ d, plus, net }] }
  function loadMoney() {
    if (moneyLoading) return moneyLoading;
    const load = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    const account = load('/api/userinfo').catch(() => load('/api/credits')).catch(() => null);
    moneyLoading = Promise.all([account, readStats()]).then(([u, st]) => {
      const live = u && typeof u.credits_user_current === 'number';
      const snap = st && st.snap;
      // nur abgeschlossene Tage: ein halber Tag würde den Schnitt drücken
      const days = ((st && st.days) || []).filter((x) => x.final && Array.isArray(x.rows)).map((x) => ({
        d: x.d,
        plus: x.rows.reduce((s, r) => s + (r[1] > 0 && !REFUND.test(r[0]) ? r[1] : 0), 0),
        net: x.rows.reduce((s, r) => s + r[1], 0),
      }));
      MONEY = { at: Date.now(), cur: live ? u.credits_user_current : snap ? snap.cur : null, curAt: live ? null : snap ? snap.t : null, days };
    }).finally(() => { moneyLoading = null; if (tab === 'goals') render(true); });
    return moneyLoading;
  }
  // Credits pro Tag nach den Einstellungen: { perDay, n } (n = ausgewertete Tage)
  function income() {
    if (S.goalMode === 'own') return { perDay: S.goalRate, n: 0 };
    const from = addDays(todayKey(), -S.goalDays);
    const l = MONEY ? MONEY.days.filter((x) => x.d >= from) : [];
    return { perDay: l.length ? l.reduce((s, x) => s + x[S.goalMode], 0) / l.length : 0, n: l.length };
  }

  // Einzelposten einer Wache, die laut Plan fehlen
  function partsOf(p) {
    const bt = p.b.building_type, out = [];
    if (p.missLevel != null) out.push({ part: 'lvl', cost: p.costLevel, text: 'Stufe ' + p.level + ' → ' + p.missLevel });
    for (const [k, n] of Object.entries(p.missExt)) {
      const slots = (EXT[bt] && EXT[bt][k] && EXT[bt][k].slots) || [], hv = (p.built[k] || 0) + (p.inBau[k] || 0);
      let cost = 0;
      for (let i = hv; i < hv + n; i++) cost += slots[Math.min(i, slots.length - 1)] || 0;
      out.push({ part: 'e:' + k, cost, text: (n > 1 ? n + '× ' : '') + extName(k, bt) });
    }
    for (const [k, n] of Object.entries(p.missVeh)) out.push({ part: 'v:' + k, cost: n * keyPrice(k), text: n + '× ' + keyName(k), n });
    return out.map((x) => Object.assign(x, { id: p.b.id + '|' + x.part }));
  }
  // Was gehört heute noch zu diesem Ziel? { title, b?, items: [{ id, cost, text }], gone? }
  function goalItems(g) {
    let m;
    if ((m = g.ref.match(/^st:(\d+):(.+)$/))) {
      const p = plan()[m[1]];
      if (!p) return { title: g.label, items: [], gone: true };
      const items = partsOf(p).filter((x) => m[2] === 'all' || x.part === m[2]);
      return { title: m[2] === 'all' ? 'Alles Fehlende' : items.length ? items[0].text : g.label, b: p.b, items };
    }
    if ((m = g.ref.match(/^veh:(.+)$/))) {
      const items = Object.values(plan()).flatMap((p) => partsOf(p).filter((x) => x.part === 'v:' + m[1]));
      const n = items.reduce((s, x) => s + x.n, 0);
      return { title: 'Alle fehlenden ' + keyName(m[1]) + (n ? ' (' + n + '×)' : ''), items };
    }
    return { title: g.name, items: [{ id: g.ref, cost: g.cost, text: g.name }] };
  }
  /*
   * Die Ziele werden der Reihe nach erfüllt: Das Guthaben (ohne Reserve) füllt erst das oberste.
   * Posten, die schon in einem Ziel darüber stecken, zählen nicht doppelt (shared).
   */
  function forecast() {
    const inc = income(), seen = new Set();
    let left = Math.max(0, ((MONEY && MONEY.cur) || 0) - S.goalReserve), sum = 0;
    const start = ((MONEY && MONEY.cur) || 0) - S.goalReserve;
    const list = S.goals.map((g) => {
      const it = goalItems(g);
      const full = it.items.reduce((s, x) => s + x.cost, 0);
      const cost = it.items.filter((x) => !seen.has(x.id)).reduce((s, x) => s + x.cost, 0);
      it.items.forEach((x) => seen.add(x.id));
      const saved = Math.min(left, cost);
      left -= saved; sum += cost;
      const open = Math.max(0, sum - start);
      return Object.assign(it, { g, cost, shared: full - cost, saved, open, days: open <= 0 ? 0 : inc.perDay > 0 ? Math.ceil(open / inc.perDay) : null });
    });
    return { inc, list, sum };
  }

  const hasGoal = (ref) => S.goals.some((g) => g.ref === ref);
  function toggleGoal(ref, label) {
    if (hasGoal(ref)) S.goals = S.goals.filter((g) => g.ref !== ref);
    else S.goals.push({ ref, label });
    save(); render(true);
  }
  function goalBtn(ref, label, text) {
    const on = hasGoal(ref);
    return h('button', { class: 'lap-btn sm', title: on ? 'Aus den Sparzielen entfernen' : 'Als Sparziel merken: Der Reiter „Sparziele“ zeigt, wann die Credits reichen', 'aria-pressed': String(on),
      onclick: (e) => { e.stopPropagation(); toggleGoal(ref, label); } }, (on ? '✓ ' : '+ ') + (text || 'Sparziel'));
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

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--info:#79c0ff;--btn:#33383f;--chip:#2f343b';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--info:#1a5fb4;--btn:#f0f0f0;--chip:#eceff3';
  const CSS = `
  .lap-theme{${VARS}}
  .lap-theme.light{${VARS_LIGHT}}
  #lap-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lap-box{background:var(--bg);color:var(--fg);width:min(1400px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lap-box *{box-sizing:border-box}
  #lap-box,#lap-box p,#lap-box label,#lap-box span,#lap-box h3,#lap-box h4,#lap-box legend,#lap-box td,#lap-box th,#lap-box li{color:var(--fg)}
  #lap-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lap-box header h3{margin:0;font-size:16px;flex:1}
  #lap-box .muted{color:var(--fg2) !important}
  #lap-box .ok{color:var(--ok) !important}
  #lap-box .warn{color:var(--warn) !important}
  #lap-box .err{color:var(--err) !important}
  #lap-box .info{color:var(--info) !important}
  #lap-box a{color:var(--link)}
  #lap-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lap-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lap-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lap-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lap-bar:empty{display:none}
  #lap-body{flex:1;overflow:auto;padding:0 14px 12px;overscroll-behavior:contain}
  .lap-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lap-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff !important}
  .lap-btn.danger{border-color:var(--err);color:var(--err) !important}
  .lap-btn.sm{padding:0 6px;font-size:12px}
  .lap-btn:disabled{opacity:.5;cursor:default}
  .lap-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lap-box input[type=text],#lap-box input[type=number],#lap-box select,#lap-box textarea{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lap-box textarea{width:100%;min-height:54px;resize:vertical;font:12px/1.4 Consolas,Menlo,monospace}
  #lap-box input[type=number]{width:64px}
  #lap-box option{color:var(--in-fg);background:var(--in-bg)}
  #lap-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center;cursor:pointer}
  .lap-tbl{border-collapse:separate;border-spacing:0;font-size:12px;width:100%;margin-top:6px}
  .lap-tbl th,.lap-tbl td{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}
  .lap-tbl th{position:sticky;top:0;background:var(--bg2);z-index:2;user-select:none;white-space:nowrap}
  .lap-tbl th.s{cursor:pointer}
  .lap-tbl th.sorted{color:var(--accent) !important}
  .lap-tbl td.r,.lap-tbl th.r{text-align:right;white-space:nowrap}
  .lap-tbl tbody tr.row{cursor:pointer}
  .lap-tbl tbody tr.row:hover td{background:var(--bg3)}
  .lap-tbl tr.open td{background:var(--bg3)}
  .lap-tbl tr.det td{background:var(--bg2);padding:8px 12px}
  .lap-tbl tfoot td{background:var(--bg2);font-weight:600;border-top:2px solid var(--line);position:sticky;bottom:0}
  .lap-chip{display:inline-block;border-radius:10px;padding:0 7px;margin:1px 3px 1px 0;background:var(--chip);font-size:11.5px;line-height:18px;white-space:nowrap;border:1px solid transparent}
  .lap-chip.miss{border-color:var(--err);color:var(--err) !important}
  .lap-chip.ext{border-color:var(--warn);color:var(--warn) !important}
  .lap-chip.bau{border-color:var(--fg2);color:var(--fg2) !important;border-style:dashed}
  .lap-chip.over{border-color:var(--info);color:var(--info) !important}
  .lap-chip.rule{color:var(--fg2) !important}
  .lap-chip.bad{border-color:var(--err);color:var(--err) !important;text-decoration:line-through}
  .lap-card{border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin:10px 0;background:var(--bg2)}
  .lap-card.off{opacity:.6}
  #lap-inline{margin:8px 0;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lap-inline fieldset{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 12px;max-width:1100px}
  #lap-inline legend{color:var(--fg);font-weight:600;font-size:13px;width:auto;border:0;margin:0;padding:0 4px}
  #lap-inline td,#lap-inline th,#lap-inline b,#lap-inline div{color:var(--fg)}
  #lap-inline .muted{color:var(--fg2) !important}#lap-inline .ok{color:var(--ok) !important}#lap-inline .err{color:var(--err) !important}#lap-inline .warn{color:var(--warn) !important}
  .lap-card.min{padding:5px 12px;margin:4px 0}
  .lap-card .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lap-card .hd input[type=text].name{font-weight:600;min-width:220px;flex:1}
  .lap-card .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0}
  .lap-types{display:flex;flex-wrap:wrap;gap:2px 10px;max-height:72px;overflow:auto}
  #lap-box fieldset{border:1px solid var(--line);border-radius:6px;margin:12px 0;padding:8px 12px}
  #lap-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  .lap-goaladd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}
  .lap-goal{display:flex;gap:16px;align-items:flex-start}
  .lap-goal .main{flex:1;min-width:0}
  .lap-goal .when{text-align:right;white-space:nowrap}
  .lap-goal .when b{font-size:15px}
  .lap-goal .act{display:flex;gap:4px}
  .lap-prog{height:8px;border-radius:4px;background:var(--bg3);overflow:hidden;margin:6px 0 4px}
  .lap-prog i{display:block;height:100%;background:var(--ok)}
  .lap-help{font-size:12px;margin:6px 0}
  .lap-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .lap-mini{width:100%;border-collapse:collapse;font-size:12px}
  .lap-mini td,.lap-mini th{padding:2px 8px 2px 0;border-bottom:1px solid var(--line);text-align:left}
  .lap-mini td.r,.lap-mini th.r{text-align:right}
  `;
  function ensureStyle() { if (!document.getElementById('lap-style')) document.head.append(h('style', { id: 'lap-style' }, CSS)); }
  const themeClass = () => 'lap-theme' + (S.theme === 'light' ? ' light' : '');

  let tab = 'plan', search = '', openRow = null, openDist = null, sortDir = -1;
  let scrollLock = null;
  function closeUI() {
    const ov = document.getElementById('lap-overlay');
    if (ov) ov.remove();
    if (scrollLock) { document.documentElement.style.overflow = scrollLock.html; document.body.style.overflow = scrollLock.body; scrollLock = null; }
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.target.blur(); e.stopPropagation(); return; }
    e.stopPropagation(); closeUI();
  }
  function openUI() {
    closeUI();
    ensureStyle();
    const ov = h('div', { id: 'lap-overlay', onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lap-box', class: themeClass(), role: 'dialog', 'aria-label': 'Ausbau-Planer' },
        h('header', null,
          h('h3', null, 'Ausbau-Planer ', h('span', { class: 'muted', style: { fontSize: '12px', fontWeight: 'normal' } }, 'v' + VERSION)),
          h('span', { id: 'lap-status', class: 'muted' }),
          h('button', { class: 'lap-btn', title: 'Wachen und Fahrzeuge neu vom Spiel holen', onclick: () => reload('hard') }, 'Neu laden'),
          h('button', { class: 'lap-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lap-tabs' },
          [['plan', 'Ausbau'], ['dist', 'Verteilung'], ['goals', 'Sparziele'], ['rules', 'Regeln'], ['st', 'Ausnahmen'], ['settings', 'Einstellungen']].map(([k, l]) =>
            h('button', { 'data-tab': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lap-bar' }),
        h('div', { id: 'lap-body' })));
    document.body.append(ov);
    scrollLock = { html: document.documentElement.style.overflow, body: document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onEsc, true);
    if (!S.rules.length) tab = 'rules';
    render();
    reload(!BUILDINGS);
  }
  function reload(force) {
    if (force === undefined) force = true;
    const st = document.getElementById('lap-status');
    if (st) st.textContent = 'lädt …';
    MONEY = null;
    loadData(force).then(() => { invalidate(); render(); });
  }
  function renderStatus() {
    const st = document.getElementById('lap-status');
    if (!st) return;
    st.className = loadError ? 'err' : 'muted';
    st.textContent = loadError ? 'Fehler: ' + loadError
      : loading ? 'lädt …'
        : BUILDINGS ? (BUILDINGS.length + ' Gebäude, ' + Object.values(VBY).reduce((s, l) => s + l.length, 0) + ' Fahrzeuge · Stand ' + loadedAt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })) : '';
  }

  function render(keep) {
    const box = document.getElementById('lap-box');
    if (!box) return;
    box.className = themeClass();
    box.querySelectorAll('#lap-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const body = document.getElementById('lap-body'), bar = document.getElementById('lap-bar');
    const top = body.scrollTop;
    renderStatus();
    body.innerHTML = ''; bar.innerHTML = '';
    if (tab === 'rules') renderRules(body, bar);
    else if (tab === 'settings') renderSettings(body);
    else if (!BUILDINGS) body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, loadError ? 'Daten konnten nicht geladen werden.' : 'Lade Wachen und Fahrzeuge …'));
    else if (tab === 'plan') renderPlan(body, bar);
    else if (tab === 'dist') renderDist(body, bar);
    else if (tab === 'goals') renderGoals(body, bar);
    else if (tab === 'st') renderStations(body, bar);
    if (keep) body.scrollTop = top;
  }
  const rerender = () => { invalidate(); render(true); };
  const link = (b) => h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener', onclick: (e) => e.stopPropagation() }, b.caption);

  /* ---------- Reiter: Ausbau ---------- */
  function typeSelect() {
    const types = [...new Set(Object.values(plan()).map((p) => p.b.building_type))].sort((a, c) => typeName(a).localeCompare(typeName(c), 'de'));
    return h('select', { onchange: (e) => { S.typeFilter = e.target.value; save(); render(); } },
      h('option', { value: '' }, 'Alle Wachentypen'),
      types.map((t) => h('option', { value: String(t), selected: String(S.typeFilter) === String(t) }, typeName(t))));
  }
  function searchBox() {
    const inp = h('input', { type: 'text', placeholder: 'Wache suchen …', value: search, style: { width: '200px' } });
    let t = null;
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { search = inp.value; render(); const n = document.querySelector('#lap-bar input[type=text]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); });
    return inp;
  }
  function filtered() {
    const q = search.trim().toLowerCase();
    return Object.values(plan()).filter((p) => {
      if (S.typeFilter !== '' && String(p.b.building_type) !== String(S.typeFilter)) return false;
      if (q && !String(p.b.caption).toLowerCase().includes(q) && String(numbers()[p.b.id]) !== q.replace(/^0+(?=\d)/, '')) return false;
      return true;
    });
  }
  function chipsMiss(p) {
    const bt = p.b.building_type;
    return [
      p.missLevel != null ? h('span', { class: 'lap-chip ext', title: p.levelNote || ('Stellplätze nach Ausbau: ' + p.park + ', Fahrzeuge laut Soll: ' + p.parkNeed) }, 'Stufe ' + p.level + ' → ' + p.missLevel) : null,
      p.levelNote ? h('span', { class: 'lap-chip miss' }, p.levelNote) : null,
      staffChip(p),
      Object.entries(p.missExt).map(([k, n]) => h('span', { class: 'lap-chip ext', title: p.autoExt[k] ? 'Nötig für die reservierten Stellplätze der Soll-Fahrzeuge' : null }, (n > 1 ? n + '× ' : '') + extName(k, bt) + (p.autoExt[k] ? ' (für Stellplätze)' : ''))),
      p.limNotes.map((t) => h('span', { class: 'lap-chip miss', title: 'Höchstzahl überschritten' }, '⚠ ' + t)),
      Object.entries(p.limOver).map(([t, n]) => h('span', { class: 'lap-chip miss', title: 'Mehr Fahrzeuge als passende reservierte Stellplätze (z. B. GKW beim THW)' }, '⚠ ' + n + '× ' + vehName(t) + ' ohne passenden Platz')),
      Object.entries(p.soll.ext).filter(([k]) => p.inBau[k]).map(([k]) => h('span', { class: 'lap-chip bau', title: 'Erweiterung wird gerade gebaut' }, extName(k, bt) + ' (im Bau)')),
      Object.entries(p.missVeh).map(([k, n]) => h('span', { class: 'lap-chip miss', title: fmtCr(keyPrice(k)) + ' je Fahrzeug' }, n + '× ' + keyName(k))),
    ];
  }
  // „7 / 8 (max. 20)“: Fahrzeuge / Stellplätze jetzt (max. möglich)
  function capCell(p) {
    if (p.capNow == null) return h('td', { class: 'r muted' }, p.nVeh);
    const full = p.nVeh > p.capNow;
    return h('td', { class: 'r', title: 'Fahrzeuge auf der Wache / Stellplätze mit heutiger Stufe und Erweiterungen (höchstens möglich mit allen Ausbaustufen und Erweiterungen). Ca.-Wert: Abrollbehälter- und Anhänger-Stellplätze zählen mit.' },
      h('span', { class: full ? 'warn' : '' }, p.nVeh + ' / ' + p.capNow), h('span', { class: 'muted' }, ' (max. ' + p.capMax + ')'));
  }
  function chipsOver(p) {
    return Object.entries(p.surplus).map(([id, l]) => h('span', { class: 'lap-chip over', title: l.map((v) => v.caption).join('\n') }, '+' + l.length + ' ' + vehName(id)));
  }
  function renderPlan(body, bar) {
    const onlyGaps = h('input', { type: 'checkbox', checked: S.onlyGaps, onchange: (e) => { S.onlyGaps = e.target.checked; save(); render(); } });
    const noPlan = h('input', { type: 'checkbox', checked: S.showNoPlan, onchange: (e) => { S.showNoPlan = e.target.checked; save(); render(); } });
    bar.append(typeSelect(), searchBox(),
      h('label', null, onlyGaps, 'nur Wachen mit Lücken'),
      h('label', null, noPlan, 'Wachen ohne Soll zeigen'),
      h('select', { title: 'Wachen im Aufbau erkennt der Planer am fehlenden „|“ im Namen', onchange: (e) => { S.stage = e.target.value; save(); render(); } },
        [['', 'im Aufbau und fertig'], ['aufbau', 'nur im Aufbau (ohne „|“)'], ['fertig', 'nur fertige (mit „|“)']].map(([v, l]) => h('option', { value: v, selected: S.stage === v }, l))),
      h('button', { class: 'lap-btn', onclick: () => exportCsv() }, 'CSV'));
    const all = filtered();
    const noSoll = all.filter((p) => !hasSoll(p.soll));
    let list = all.filter((p) => (S.showNoPlan || hasSoll(p.soll)) && (!S.onlyGaps || p.gaps || p.nSurplus || !hasSoll(p.soll))
      && (!S.stage || (S.stage === 'aufbau') === isAufbau(p.b)));
    const nr = numbers();
    const cmp = {
      cost: (a, c) => a.cost - c.cost,
      name: (a, c) => String(c.b.caption).localeCompare(String(a.b.caption), 'de'),
      nr: (a, c) => (nr[c.b.id] ?? 1e9) - (nr[a.b.id] ?? 1e9),
      gaps: (a, c) => a.gaps - c.gaps,
      over: (a, c) => a.nSurplus - c.nSurplus,
      cap: (a, c) => (a.capNow ? a.nVeh / a.capNow : 0) - (c.capNow ? c.nVeh / c.capNow : 0),
    }[S.sort] || ((a, c) => a.cost - c.cost);
    list.sort((a, c) => sortDir * cmp(a, c) || String(a.b.caption).localeCompare(String(c.b.caption), 'de'));
    const tot = list.reduce((s, p) => ({ veh: s.veh + p.costVeh, ext: s.ext + p.costExt, lvl: s.lvl + p.costLevel }), { veh: 0, ext: 0, lvl: 0 });
    if (!S.rules.length) body.append(h('p', { class: 'warn', style: { marginTop: '10px' } }, 'Noch keine Regeln. Lege im Reiter „Regeln“ deinen Standard je Wachentyp an (es gibt Vorlagen).'));
    else if (noSoll.length && !S.showNoPlan) body.append(h('p', { class: 'muted lap-help' }, (noSoll.length === 1 ? '1 Wache hat' : noSoll.length + ' Wachen haben') + ' kein Soll (keine Regel passt oder „nicht planen“). Einblenden mit „Wachen ohne Soll zeigen“.'));
    const th = (k, l, cls) => h('th', { class: 's ' + (cls || '') + (S.sort === k ? ' sorted' : ''), onclick: () => { if (S.sort === k) sortDir = -sortDir; else { S.sort = k; sortDir = k === 'name' || k === 'nr' ? -1 : -1; } save(); render(); } }, l + (S.sort === k ? (sortDir < 0 ? ' ▼' : ' ▲') : ''));
    const tb = h('tbody');
    for (const p of list) {
      const isOpen = openRow === p.b.id;
      tb.append(h('tr', { class: 'row' + (isOpen ? ' open' : ''), onclick: () => { openRow = isOpen ? null : p.b.id; render(true); } },
        h('td', null, link(p.b), isAufbau(p.b) && numbers()[p.b.id] != null ? h('span', { class: 'lap-chip rule', title: 'Name ohne „|“: Wache im Aufbau' }, 'im Aufbau') : null, p.soll.mode !== 'auto' || (S.st[p.b.id] && (S.st[p.b.id].text || (S.st[p.b.id].on || []).length || (S.st[p.b.id].off || []).length))
          ? h('span', { class: 'lap-chip rule', title: 'Ausnahme für diese Wache' }, p.soll.mode === 'skip' ? 'nicht planen' : p.soll.mode === 'own' ? 'eigenes Soll' : 'angepasst') : null),
        h('td', { class: 'r muted' }, nr[p.b.id] ?? '–'),
        h('td', { class: 'muted' }, typeName(p.b.building_type)),
        h('td', null, !hasSoll(p.soll) ? h('span', { class: 'muted' }, p.soll.mode === 'skip' ? 'wird nicht geplant' : 'kein Soll') : p.gaps ? chipsMiss(p) : h('span', { class: 'ok' }, '✓ komplett'),
          p.soll.bad.length ? h('span', { class: 'lap-chip bad', title: 'Nicht erkannt: ' + p.soll.bad.join(', ') }, p.soll.bad.length + ' unbekannt') : null),
        h('td', null, chipsOver(p)),
        capCell(p),
        h('td', { class: 'r' }, p.cost ? fmtCr(p.cost) : '')));
      if (isOpen) tb.append(h('tr', { class: 'det' }, h('td', { colspan: 7 }, detail(p))));
    }
    // Kaufliste: fehlende Fahrzeuge und Erweiterungen über alle gezeigten Wachen
    const buyV = {}, buyE = {};
    list.forEach((p) => {
      for (const [k, n] of Object.entries(p.missVeh)) buyV[k] = (buyV[k] || 0) + n;
      for (const [k, n] of Object.entries(p.missExt)) { const name = extName(k, p.b.building_type); buyE[name] = (buyE[name] || 0) + n; }
    });
    body.append(h('table', { class: 'lap-tbl' },
      h('thead', null, h('tr', null, th('name', 'Wache'), th('nr', 'Nr.', 'r'), h('th', null, 'Typ'), th('gaps', 'Fehlt'), th('over', 'Überzählig'), th('cap', 'Fahrzeuge / Plätze', 'r'), th('cost', 'Kosten', 'r'))),
      tb,
      h('tfoot', null, h('tr', null, h('td', { colspan: 6 }, list.length + ' Wachen · Fahrzeuge ' + fmtCr(tot.veh) + ' · Erweiterungen ' + fmtCr(tot.ext) + ' · Ausbaustufen ' + fmtCr(tot.lvl)),
        h('td', { class: 'r' }, fmtCr(tot.veh + tot.ext + tot.lvl))))));
    if (Object.keys(buyV).length || Object.keys(buyE).length) {
      body.append(h('div', { class: 'lap-grid2', style: { marginTop: '12px' } },
        h('fieldset', null, h('legend', null, 'Fehlende Fahrzeuge (gezeigte Wachen)'),
          h('table', { class: 'lap-mini' }, Object.entries(buyV).sort((a, c) => c[1] * keyPrice(c[0]) - a[1] * keyPrice(a[0])).map(([k, n]) =>
            h('tr', null, h('td', null, keyName(k)), h('td', { class: 'r' }, n + '×'), h('td', { class: 'r muted' }, fmtCr(n * keyPrice(k))))))),
        h('fieldset', null, h('legend', null, 'Fehlende Erweiterungen (gezeigte Wachen)'),
          h('table', { class: 'lap-mini' }, Object.entries(buyE).sort((a, c) => c[1] - a[1]).map(([k, n]) => h('tr', null, h('td', null, k), h('td', { class: 'r' }, n + '×')))))));
    }
  }

  // Aufgeklappte Zeile: Soll/Ist im Detail und Ausnahmen
  /* ------------------------------------------------------------------ *
   * Personal: Wer ist frei, welcher Zug/welche Fachgruppe kann voll besetzt gekauft werden?
   * Daten aus der Personal-Übersicht (gleicher Speicher) oder auf Knopfdruck für eine Wache geladen.
   * ------------------------------------------------------------------ */
  const PU_STORE = 'lssPersonalUebersicht.daten.v1';
  const PERS = {};   // eigene Abrufe in dieser Sitzung: id -> Daten
  const STAFF_CACHE = new Map();   // Hinweis 👥 je Wache, bis zur nächsten Neuberechnung
  const pu = () => window.__lssPersonalUebersicht || null;
  function persOf(id) {
    if (PERS[id]) return PERS[id];
    const live = pu() && pu().data ? pu().data()[id] : null;
    if (live) return live;
    try { return (JSON.parse(localStorage.getItem(PU_STORE)) || {})[id] || null; } catch (e) { return null; }
  }
  function loadPers(id) {
    if (!pu() || !pu().parsePersonals) return Promise.reject(new Error('Personal-Übersicht ist nicht aktiv'));
    return fetch('/buildings/' + encodeURIComponent(id) + '/personals', { credentials: 'include' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((html) => { const d = pu().parsePersonals(html); if (!d) throw new Error('Personal-Tabelle nicht gefunden'); d.t = Date.now(); PERS[id] = d; return d; });
  }
  // Sitze eines Fahrzeugtyps: [{ tr: Ausbildung | '', n }]. Anhänger ohne Besatzung geben ihre Ausbildung an das Zugfahrzeug der Gruppe.
  function seatsOf(vid) {
    const req = pu() && pu().VREQ ? pu().VREQ[vid] : null;
    const max = req ? req[1] : (CREW[vid] || 0);
    const out = [];
    let left = max;
    if (req) for (const [tr, n] of req[2]) { const k = n === 0 ? left : Math.min(n, left); if (k > 0) { out.push({ tr, n: k }); left -= k; } }
    if (left > 0) out.push({ tr: '', n: left });
    return { max, seats: out, trailer: max === 0 && req ? req[2] : null };
  }
  // Gruppe besetzen: { need, flow, short: { Ausbildung: fehlt }, free }
  function staffCheck(vids, d) {
    const seats = {};
    const trailerReq = [];
    vids.forEach((vid) => {
      const s = seatsOf(vid);
      if (s.trailer) s.trailer.forEach(([tr, n]) => trailerReq.push([tr, n]));
      s.seats.forEach((x) => { seats[x.tr] = (seats[x.tr] || 0) + x.n; });
    });
    // Ausbildung der Anhänger: aus den Sitzen ohne eigene Ausbildung nehmen
    trailerReq.forEach(([tr, n]) => {
      const k = n === 0 ? (seats[''] || 0) : Math.min(n, seats[''] || 0);
      if (k > 0) { seats[''] -= k; seats[tr] = Math.max(seats[tr] || 0, k); }
    });
    const need = Object.values(seats).reduce((a, b) => a + b, 0);
    const groups = Object.entries(d.fs || {}).map(([k, n]) => ({ tr: k ? k.split('|') : [], n }));
    // Max-Flow: Sitzart -> Personengruppe (jede freie Person zählt nur einmal)
    const S0 = Object.entries(seats).filter(([, n]) => n > 0);
    const cap = S0.map(([tr]) => groups.map((g) => (tr === '' || g.tr.includes(tr) ? Infinity : 0)));
    const sLeft = S0.map(([, n]) => n), gLeft = groups.map((g) => g.n);
    const flowE = S0.map(() => groups.map(() => 0));
    let flow = 0;
    for (;;) {
      // BFS über Restgraph: Quelle -> Sitz i -> Gruppe j (-> Sitz i' rückwärts) -> Senke
      const prevS = S0.map(() => null), prevG = groups.map(() => null);
      const qS = [], seenS = S0.map(() => false), seenG = groups.map(() => false);
      S0.forEach((x, i) => { if (sLeft[i] > 0) { seenS[i] = true; qS.push(i); } });
      let end = -1;
      while (qS.length && end < 0) {
        const i = qS.shift();
        for (let j = 0; j < groups.length && end < 0; j++) {
          if (seenG[j] || !(cap[i][j] > flowE[i][j])) continue;
          seenG[j] = true; prevG[j] = i;
          if (gLeft[j] > 0) { end = j; break; }
          for (let i2 = 0; i2 < S0.length; i2++) if (!seenS[i2] && flowE[i2][j] > 0) { seenS[i2] = true; prevS[i2] = j; qS.push(i2); }
        }
      }
      if (end < 0) break;
      let j = end;
      gLeft[j]--;
      for (;;) {
        const i = prevG[j];
        flowE[i][j]++;
        if (prevS[i] == null) { sLeft[i]--; break; }
        const j2 = prevS[i]; flowE[i][j2]--; j = j2;
      }
      flow++;
    }
    const short = {};
    S0.forEach(([tr], i) => { if (tr && sLeft[i] > 0) short[tr] = sLeft[i]; });
    return { need, flow, missing: need - flow, short, free: d.f || 0 };
  }
  // Kaufeinheiten einer Wache: fehlende Soll-Fahrzeuge nach Erweiterung (Zug/Fachgruppe) bzw. Regel gruppiert.
  // Ohne Soll: Fahrzeuge der Erweiterungen mit eigenen Stellplätzen, die noch nicht auf der Wache stehen.
  function buyGroups(p) {
    const bt = p.b.building_type, ex = EXT[bt] || {};
    // nur Erweiterungen, die gebaut oder im Bau sind
    const have = new Set((p.b.extensions || []).map((e) => norm(e.caption)));
    const hasVid = (k, vid) => ex[k].only.some((o, i) => o && ex[k].lots[i].some((l) => l.includes(vid)));
    const extOf = (vid) => Object.keys(ex).find((k) => have.has(k) && hasVid(k, vid)) || Object.keys(ex).find((k) => hasVid(k, vid));
    const groups = {};
    const add = (name, vid, n) => { const g = (groups[name] = groups[name] || { name, v: {} }); g.v[vid] = (g.v[vid] || 0) + n; };
    if (hasSoll(p.soll)) {
      for (const [key, n] of Object.entries(p.missVeh)) {
        const vid = keyIds(key)[0];
        const k = extOf(vid);
        if (k && !have.has(k)) continue;   // Erweiterung fehlt noch: steht oben bei den fehlenden Erweiterungen
        const rule = !k && p.soll.rules.find((r) => parseItems(r.items, [bt]).veh[key]);
        add(k ? ex[k].name : rule ? rule.name : 'Weitere Fahrzeuge', vid, n);
      }
    } else {
      const haveV = {};
      (VBY[p.b.id] || []).forEach((v) => { haveV[v.vehicle_type] = (haveV[v.vehicle_type] || 0) + 1; });
      for (const [k, e] of Object.entries(ex)) {
        if (!have.has(k)) continue;
        const lots = e.lots.slice(0, 1).flat().filter((l) => l.length === 1).map((l) => l[0]);
        if (!lots.length) continue;
        const want = {};
        lots.forEach((t) => { want[t] = (want[t] || 0) + 1; });
        for (const [t, n] of Object.entries(want)) { const m = n - (haveV[t] || 0); if (m > 0) add(e.name, Number(t), m); }
      }
    }
    return Object.values(groups).map((g) => {
      const vids = Object.entries(g.v).flatMap(([vid, n]) => Array(n).fill(Number(vid)));
      return Object.assign(g, { vids, cost: vids.reduce((a, v) => a + vehPrice(v), 0) });
    });
  }
  function staffBox(p, onUpdate) {
    const b = p.b, d = persOf(b.id);
    const ui = S.ui || (S.ui = {});
    // Ein-/Ausklappen: Zustand bleibt gemerkt (S.ui), umgeschaltet wird ohne Neuberechnung
    const fold = (key, label, summary, body, extra) => {
      const sumEl = h('span', { class: 'muted', style: { marginLeft: '6px', fontWeight: 'normal' } }, summary || '');
      const arrow = h('span', { style: { display: 'inline-block', width: '14px' } });
      let fb = null;
      const set = () => { const min = !!ui[key]; if (fb) fb.textContent = min ? 'Ausklappen' : 'Einklappen'; arrow.textContent = min ? '▸' : '▾'; body.style.display = min ? 'none' : ''; sumEl.style.display = min ? '' : 'none'; };
      const tgl = () => { ui[key] = !ui[key]; save(); set(); };
      fb = h('button', { class: 'lap-btn sm', style: { marginLeft: '8px' }, onclick: tgl });
      const head = h('div', { style: { marginTop: '6px' } },
        h('span', { class: 'lap-fold', style: { cursor: 'pointer', userSelect: 'none' }, title: 'Ein- oder ausklappen', onclick: tgl }, arrow, h('b', null, label), sumEl), fb, extra || null);
      set();
      return h('div', null, head, body);
    };
    const body = h('div');
    const btn = h('button', { class: 'lap-btn sm', style: { marginLeft: '8px' }, onclick: () => {
      btn.disabled = true; btn.textContent = 'lädt …';
      loadPers(b.id).then(() => (onUpdate ? onUpdate() : render(true))).catch((e) => { btn.textContent = 'Fehler: ' + e.message; });
    } }, d ? 'Personal neu laden' : 'Personal laden');
    const wrap = (summary) => h('div', { style: { marginTop: '10px' } }, fold('staffMin', 'Personal und Kaufeinheiten', summary, body, btn));
    if (!pu()) { body.append(h('div', { class: 'lap-help muted' }, 'Dafür muss die Personal-Übersicht eingeschaltet sein (sie kennt die Ausbildungen je Fahrzeug).')); return wrap(''); }
    if (!d) { body.append(h('div', { class: 'lap-help muted' }, 'Noch keine Personaldaten für diese Wache.')); return wrap('keine Personaldaten'); }
    const age = d.t ? Math.round((Date.now() - d.t) / 3600000) : null;
    if (d.fs == null) { body.append(h('div', { class: 'lap-help warn' }, 'Die gespeicherten Daten kennen „frei/gebunden“ noch nicht. Bitte Personal neu laden.')); return wrap('bitte neu laden'); }
    const groups = buyGroups(p);
    // Ausbildungen, die für diese Kaufeinheiten zählen
    const trs = [...new Set(groups.flatMap((g) => g.vids.flatMap((v) => seatsOf(v).seats.map((x) => x.tr).concat((seatsOf(v).trailer || []).map((x) => x[0])))).filter(Boolean))]
      .filter((tr) => ((d.e || {})[tr] || 0) > 0);   // Ausbildungen, die niemand hat, stehen unten bei „fehlen“
    const freeWith = (tr) => Object.entries(d.fs).reduce((a, [k, n]) => a + (k.split('|').includes(tr) ? n : 0), 0);
    body.append(h('div', { class: 'lap-help' }, 'Personal ' + d.n + ', davon frei (keinem Fahrzeug fest zugewiesen) ' + d.f + (d.u ? ', im Unterricht ' + d.u : ''),
      age != null ? h('span', { class: 'muted' }, ' · Stand vor ' + (age < 1 ? 'unter 1' : age) + ' Std.') : null));
    if (trs.length) body.append(fold('staffTrMin', 'Ausbildungen', trs.length + (trs.length === 1 ? ' Ausbildung' : ' Ausbildungen'),
      h('table', { class: 'lap-mini', style: { maxWidth: '520px' } },
        h('tr', null, h('th', null, 'Ausbildung'), h('th', { class: 'r' }, 'haben'), h('th', { class: 'r' }, 'davon frei')),
        trs.map((tr) => h('tr', null, h('td', null, tr), h('td', { class: 'r' }, (d.e || {})[tr] || 0), h('td', { class: 'r' }, freeWith(tr)))))));
    if (!groups.length) { body.append(h('div', { class: 'lap-help muted' }, 'Keine fehlenden Fahrzeuge.')); return wrap('keine fehlenden Fahrzeuge'); }
    const checks = groups.map((g) => staffCheck(g.vids, d));
    const okN = checks.filter((c) => !c.missing).length;
    const okSum = okN + ' von ' + groups.length + ' Kaufeinheiten voll besetzt kaufbar';
    body.append(fold('staffKfMin', 'Kaufeinheiten', okSum,
      h('table', { class: 'lap-mini' },
        h('tr', null, h('th', null, 'Kaufeinheit'), h('th', null, 'Fahrzeuge'), h('th', { class: 'r' }, 'Besatzung'), h('th', null, 'Ergebnis'), h('th', { class: 'r' }, 'Kosten')),
        groups.map((g, i) => {
          const c = checks[i];
          const by = {}; g.vids.forEach((v) => { by[v] = (by[v] || 0) + 1; });
          return h('tr', null, h('td', null, g.name), h('td', null, Object.entries(by).map(([v, n]) => n + '× ' + vehName(v)).join(', ')),
            h('td', { class: 'r' }, c.need),
            h('td', { class: c.missing ? 'err' : 'ok' }, c.missing
              ? (c.missing === 1 ? 'fehlt 1 Person' : 'fehlen ' + c.missing + ' Personen') + (Object.keys(c.short).length ? ' (' + Object.entries(c.short).map(([t, n]) => n + '× ' + t).join(', ') + ')' : '')
              : '✓ kann voll besetzt gekauft werden'),
            h('td', { class: 'r muted' }, fmtCr(g.cost)));
        }))));
    body.append(h('div', { class: 'lap-help muted' }, 'Jede freie Person zählt je Kaufeinheit nur einmal, auch wenn sie mehrere Ausbildungen hat. Kaufeinheiten werden einzeln geprüft, nicht zusammen. Besatzung = höchste Besatzung der Fahrzeuge.'));
    return wrap(okSum);
  }
  function staffChip(p) {
    if (!pu() || !pu().data) return null;
    const d = PERS[p.b.id] || pu().data()[p.b.id];
    if (!d || d.fs == null) return null;
    const ck = p.b.id + ':' + (d.t || 0);
    if (!STAFF_CACHE.has(ck)) STAFF_CACHE.set(ck, buyGroups(p).filter((g) => !staffCheck(g.vids, d).missing).map((g) => g.name));
    const ok = STAFF_CACHE.get(ck).map((name) => ({ name }));
    return ok.length ? h('span', { class: 'lap-chip', style: { borderColor: 'var(--ok)', color: 'var(--ok)' }, title: 'Mit dem freien Personal voll besetzt kaufbar' }, '👥 ' + ok.map((g) => g.name).join(', ')) : null;
  }

  function detail(p) {
    const b = p.b, bt = b.building_type;
    const vs = VBY[b.id] || [];
    const istBy = {};
    vs.forEach((v) => { istBy[v.vehicle_type] = (istBy[v.vehicle_type] || 0) + 1; });
    // reservierte Plätze je Typ: heute (höchstens), geteilte Plätze werden mitgezählt
    const R = RESTRICT[bt] || new Set();
    const allCnt = {}; Object.entries(EXT[bt] || {}).forEach(([k, e]) => { allCnt[k] = e.lots.length; });
    const lotsAll = lotsFor(bt, allCnt);
    const maxCell = (t) => {
      t = Number(t);
      if (!R.has(t)) return h('td', { class: 'r muted' }, '');
      const shared = [...new Set(lotsAll.filter((l) => l.includes(t) && l.length > 1).flat())].filter((x) => x !== t);
      return h('td', { class: 'r muted', title: shared.length ? 'Plätze geteilt mit: ' + shared.map(vehName).join(', ') : 'eigene reservierte Plätze' },
        lotCount(p.lotsNow, t) + ' (max. ' + lotCount(lotsAll, t) + ')' + (shared.length ? ' geteilt' : ''));
    };
    const goal = (part, label) => goalBtn('st:' + b.id + ':' + part, label);
    const vehRows = Object.entries(p.soll.veh).map(([k, n]) => h('tr', null, h('td', null, keyName(k)), h('td', { class: 'r' }, n), h('td', { class: 'r' }, p.have[k] || 0),
      k.startsWith('v:') ? maxCell(k.slice(2)) : h('td', null, ''),
      h('td', { class: 'r ' + (p.missVeh[k] ? 'err' : 'ok') }, p.missVeh[k] ? ['−' + p.missVeh[k] + ' ', goal('v:' + k, keyName(k))] : '✓')));
    Object.entries(p.surplus).forEach(([id, l]) => vehRows.push(h('tr', null, h('td', null, vehName(id)), h('td', { class: 'r muted' }, '–'), h('td', { class: 'r' }, istBy[id]),
      maxCell(id), h('td', { class: 'r info' }, '+' + l.length))));
    const extRows = Object.entries(p.soll.ext).map(([k, n]) => h('tr', null, h('td', null, extName(k, bt)), h('td', { class: 'r' }, n), h('td', { class: 'r' }, (p.built[k] || 0) + (p.inBau[k] ? ' (+' + p.inBau[k] + ' im Bau)' : '')),
      h('td', { class: 'r ' + (p.missExt[k] ? 'warn' : 'ok') }, p.missExt[k] ? ['−' + p.missExt[k] + ' ', goal('e:' + k, extName(k, bt))] : '✓')));
    Object.entries(p.autoExt).filter(([k]) => !p.soll.ext[k]).forEach(([k, n]) => extRows.push(h('tr', null, h('td', null, extName(k, bt), h('span', { class: 'muted' }, ' (für Stellplätze)')),
      h('td', { class: 'r' }, (p.built[k] || 0) + (p.inBau[k] || 0) + n), h('td', { class: 'r' }, (p.built[k] || 0) + (p.inBau[k] ? ' (+' + p.inBau[k] + ' im Bau)' : '')), h('td', { class: 'r warn' }, '−' + n + ' ', goal('e:' + k, extName(k, bt))))));
    return h('div', null,
      p.cost ? h('div', { style: { marginBottom: '8px' } }, goalBtn('st:' + b.id + ':all', 'Alles Fehlende', 'Alles Fehlende als Sparziel (' + fmtCr(p.cost) + ')')) : null,
      h('div', { class: 'lap-grid2' },
        h('div', null,
          h('b', null, 'Fahrzeuge'),
          h('table', { class: 'lap-mini' }, h('tr', null, h('th', null, ''), h('th', { class: 'r' }, 'Soll'), h('th', { class: 'r' }, 'Ist'), h('th', { class: 'r', title: 'Reservierte Stellplätze für diesen Typ: heute (höchstens mit allen Erweiterungen)' }, 'Plätze'), h('th', { class: 'r' }, '')), vehRows),
          h('div', { style: { marginTop: '6px' } }, h('a', { href: '/buildings/' + b.id + '/vehicles/new', target: '_blank', rel: 'noopener' }, '→ Fahrzeug kaufen (Seite im Spiel)'))),
        h('div', null,
          h('b', null, 'Erweiterungen und Ausbau'),
          h('table', { class: 'lap-mini' }, h('tr', null, h('th', null, ''), h('th', { class: 'r' }, 'Soll'), h('th', { class: 'r' }, 'Ist'), h('th', { class: 'r' }, '')), extRows,
            p.park != null ? h('tr', null, h('td', null, 'Ausbaustufe'), h('td', { class: 'r' }, p.missLevel != null ? p.missLevel : (p.soll.level ?? '–')), h('td', { class: 'r' }, p.level),
              h('td', { class: 'r ' + (p.missLevel != null ? 'warn' : 'ok') }, p.missLevel != null ? [fmtCr(p.costLevel) + ' ', goal('lvl', 'Ausbaustufe')] : '✓')) : null,
                        p.capNow != null ? h('tr', null, h('td', null, 'Stellplätze heute / höchstens'), h('td', { class: 'r' }, ''), h('td', { class: 'r' }, p.nVeh + ' Fz / ' + p.capNow), h('td', { class: 'r muted' }, 'max. ' + p.capMax)) : null,
            p.park != null ? h('tr', null, h('td', { class: 'muted' }, 'Stellplätze (ca.) nach Ausbau'), h('td', { class: 'r muted' }, p.parkNeed), h('td', { class: 'r muted' }, p.park), h('td', null, '')) : null),
          h('div', { style: { marginTop: '6px' } }, h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener' }, '→ Wache öffnen (Ausbau und Erweiterungen)')))),
      h('div', { class: 'lap-help muted' }, 'Regeln: ', p.soll.mode === 'own' ? 'eigenes Soll dieser Wache' : p.soll.rules.length ? p.soll.rules.map((r) => h('span', { class: 'lap-chip rule' }, r.name)) : 'keine',
        ' · Nummer: ', numbers()[b.id] ?? 'keine'),
      staffBox(p),
      exceptionEditor(b));
  }

  /* ---------- Reiter: Sparziele ---------- */
  const draft = { name: '', cost: '' };   // Eingabe für ein eigenes Ziel, übersteht Neuzeichnen
  function whenReached(days) {
    if (days == null) return ['–', ''];
    if (days <= 0) return ['Jetzt möglich', ''];
    if (days > 3650) return ['in über 10 Jahren', ''];
    const d = new Date(addDays(todayKey(), days) + 'T12:00:00Z');
    return [d.toLocaleDateString('de-DE', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }), days === 1 ? 'morgen' : 'in ' + fmt(days) + ' Tagen'];
  }
  function renderGoals(body, bar) {
    if (!moneyLoading && (!MONEY || Date.now() - MONEY.at > 5 * 60e3)) loadMoney();
    if (!MONEY) { body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Lade Kontostand und Einnahmen …')); return; }
    const sel = (list, val, fn) => h('select', { onchange: (e) => { fn(e.target.value); save(); render(true); } }, list.map(([v, l]) => h('option', { value: String(v), selected: String(v) === String(val) }, l)));
    const crInput = (val, fn) => h('input', { type: 'text', value: val ? fmt(val) : '', placeholder: '0', style: { width: '110px' }, onchange: (e) => { const v = e.target.value.trim() ? parseCr(e.target.value) : 0; if (v != null) { fn(v); save(); } render(true); } });
    bar.append(
      h('label', { title: 'Einnahmen: alles, was reinkommt, ohne Rückerstattungen. Übrig: Einnahmen minus alle Ausgaben, also dein bisheriges Spartempo.' }, 'Rechnen mit ',
        sel([['plus', 'Einnahmen (nichts anderes kaufen)'], ['net', 'was nach Ausgaben übrig blieb'], ['own', 'eigenem Wert']], S.goalMode, (v) => { S.goalMode = v; })),
      S.goalMode === 'own' ? h('label', null, crInput(S.goalRate, (v) => { S.goalRate = v; }), 'Cr pro Tag')
        : h('label', null, 'Schnitt aus ', sel([[7, '7 Tagen'], [30, '30 Tagen'], [90, '90 Tagen']], S.goalDays, (v) => { S.goalDays = Number(v); })),
      h('label', { title: 'So viel soll immer auf dem Konto bleiben' }, 'Reserve ', crInput(S.goalReserve, (v) => { S.goalReserve = v; }), 'Cr'));

    const f = forecast(), inc = f.inc;
    body.append(h('p', { style: { marginTop: '10px' } },
      'Kontostand: ', h('b', null, MONEY.cur == null ? 'nicht lesbar' : fmtCr(MONEY.cur)),
      MONEY.curAt ? h('span', { class: 'muted' }, ' (Stand ' + new Date(MONEY.curAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ')') : null,
      ' · ', S.goalMode === 'net' ? 'Übrig pro Tag: ' : 'Einnahmen pro Tag: ', h('b', null, S.goalMode === 'own' || inc.n ? fmtCr(inc.perDay) : 'unbekannt'),
      S.goalMode !== 'own' && inc.n ? h('span', { class: 'muted' }, ' (Schnitt aus ' + (inc.n === 1 ? '1 erfassten Tag' : inc.n + ' erfassten Tagen') + ')') : null));
    if (S.goalMode !== 'own' && !inc.n) body.append(h('p', { class: 'warn' }, 'Es gibt noch keine abgeschlossenen Tage aus der Statistik. Schalte das Modul „Statistik“ ein und lass das Spiel kurz offen, oder rechne mit einem eigenen Wert.'));
    else if (inc.perDay <= 0) body.append(h('p', { class: 'warn' }, S.goalMode === 'own' ? 'Trage oben ein, wie viele Credits du pro Tag sparen willst.' : 'In diesem Zeitraum hast du so viel ausgegeben wie eingenommen. Ein Termin lässt sich damit nicht berechnen. Stelle oben auf „Einnahmen“ um.'));

    // Ziel hinzufügen
    const stations = Object.values(plan()).filter((p) => p.cost > 0 && !hasGoal('st:' + p.b.id + ':all')).sort((a, c) => String(a.b.caption).localeCompare(String(c.b.caption), 'de'));
    const byVeh = {};
    Object.values(plan()).forEach((p) => { for (const [k, n] of Object.entries(p.missVeh)) byVeh[k] = (byVeh[k] || 0) + n; });
    const vehs = Object.entries(byVeh).filter(([k]) => !hasGoal('veh:' + k)).sort((a, c) => keyName(a[0]).localeCompare(keyName(c[0]), 'de'));
    const add = (ref, label) => { if (ref && !hasGoal(ref)) toggleGoal(ref, label); };
    const msg = h('span', { class: 'err' });
    const name = h('input', { type: 'text', value: draft.name, placeholder: 'z. B. 2x HLF 20 oder Neue Feuerwache', 'aria-label': 'Eigenes Ziel', style: { width: '260px' } });
    const cost = h('input', { type: 'text', value: draft.cost, placeholder: 'Credits', 'aria-label': 'Kosten des eigenen Ziels', style: { width: '110px' } });
    // Preis erkannter Fahrzeuge vorschlagen, z. B. „2x HLF 20“
    const guess = () => {
      const p = parseItems(name.value, PLAN_TYPES);
      if (p.bad.length || Object.keys(p.ext).length || p.level != null) return null;
      const sum = Object.entries(p.veh).reduce((s, [k, n]) => s + Math.max(0, n) * keyPrice(k), 0);
      return sum || null;
    };
    const hint = () => { const g = guess(); cost.placeholder = g ? fmt(g) : 'Credits'; };
    hint();
    name.addEventListener('input', () => { draft.name = name.value; hint(); });
    cost.addEventListener('input', () => { draft.cost = cost.value; });
    const addOwn = () => {
      const c = cost.value.trim() ? parseCr(cost.value) : guess();
      if (!name.value.trim()) { msg.textContent = 'Bitte einen Namen eingeben.'; return; }
      if (!c) { msg.textContent = 'Bitte die Kosten eingeben, z. B. 1.500.000 oder 1,5 Mio.'; return; }
      S.goals.push({ ref: 'own:' + newRuleId(), label: name.value.trim(), name: name.value.trim(), cost: c });
      draft.name = draft.cost = '';
      save(); render(true);
    };
    [name, cost].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') addOwn(); }));
    body.append(h('fieldset', null, h('legend', null, 'Sparziel hinzufügen'),
      h('div', { class: 'lap-goaladd' },
        h('select', { 'aria-label': 'Alles Fehlende einer Wache', style: { maxWidth: '340px' }, onchange: (e) => add('st:' + e.target.value + ':all', 'Alles Fehlende') },
          h('option', { value: '' }, stations.length ? 'Alles Fehlende einer Wache …' : 'Keine Wache mit Lücken'),
          stations.map((p) => h('option', { value: String(p.b.id) }, p.b.caption + ' · ' + fmtCr(p.cost)))),
        h('select', { 'aria-label': 'Alle fehlenden Fahrzeuge eines Typs', style: { maxWidth: '300px' }, onchange: (e) => add('veh:' + e.target.value, 'Alle fehlenden ' + keyName(e.target.value)) },
          h('option', { value: '' }, vehs.length ? 'Alle fehlenden Fahrzeuge eines Typs …' : 'Keine fehlenden Fahrzeuge'),
          vehs.map(([k, n]) => h('option', { value: k }, keyName(k) + ' (' + n + '×) · ' + fmtCr(n * keyPrice(k)))))),
      h('div', { class: 'lap-goaladd' }, name, cost, h('button', { class: 'lap-btn', onclick: addOwn }, 'Eigenes Ziel hinzufügen'), msg),
      h('div', { class: 'lap-help muted' }, 'Einzelne Fahrzeuge, Erweiterungen oder Ausbaustufen einer Wache: im Reiter „Ausbau“ die Wache aufklappen und „+ Sparziel“ drücken.')));

    if (!f.list.length) { body.append(h('p', { class: 'muted' }, 'Noch keine Sparziele.')); return; }
    const move = (i, d) => { const [g] = S.goals.splice(i, 1); S.goals.splice(i + d, 0, g); save(); render(true); };
    f.list.forEach((x, i) => {
      const done = !x.items.length;
      const pct = x.cost ? Math.floor(x.saved / x.cost * 100) : 100;
      const [date, rel] = whenReached(MONEY.cur == null ? null : x.days);
      const shown = x.items.slice(0, 12);
      body.append(h('div', { class: 'lap-card lap-goal' + (done ? ' off' : '') },
        h('div', { class: 'main' },
          h('div', null, h('b', null, (i + 1) + '. ' + x.title), x.b ? [' · ', link(x.b)] : null),
          done ? h('div', { class: x.gone ? 'warn' : 'ok' }, x.gone ? 'Diese Wache gibt es im Planer nicht mehr.' : '✓ Erledigt: Laut Planer fehlt hier nichts mehr.')
            : [
              h('div', { class: 'lap-prog', role: 'progressbar', 'aria-label': 'Gespart', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct }, h('i', { style: { width: pct + '%' } })),
              h('div', { class: 'muted' }, x.cost ? fmt(x.saved) + ' von ' + fmtCr(x.cost) + ' (' + pct + ' %)' : 'Komplett in den Zielen darüber enthalten',
                x.shared && x.cost ? ' · weitere ' + fmtCr(x.shared) + ' stecken schon in Zielen darüber' : ''),
              x.b && x.items.length > 1 ? h('div', null, shown.map((t) => h('span', { class: 'lap-chip' }, t.text)), x.items.length > shown.length ? h('span', { class: 'muted' }, '+' + (x.items.length - shown.length) + ' weitere') : null) : null,
            ]),
        done ? null : h('div', { class: 'when' }, h('b', { class: x.days === 0 && MONEY.cur != null ? 'ok' : '' }, date), h('div', { class: 'muted' }, rel)),
        h('div', { class: 'act' },
          h('button', { class: 'lap-btn sm', disabled: i === 0, title: 'Früher kaufen', 'aria-label': 'Früher kaufen', onclick: () => move(i, -1) }, '↑'),
          h('button', { class: 'lap-btn sm', disabled: i === f.list.length - 1, title: 'Später kaufen', 'aria-label': 'Später kaufen', onclick: () => move(i, 1) }, '↓'),
          h('button', { class: 'lap-btn sm danger', title: 'Sparziel entfernen', 'aria-label': 'Sparziel entfernen', onclick: () => toggleGoal(x.g.ref) }, '×'))));
    });
    body.append(h('p', { class: 'muted lap-help' }, 'Zusammen ' + fmtCr(f.sum) + '. Die Ziele werden von oben nach unten gekauft, spätere Ziele warten auf die früheren. Der Termin ist eine Schätzung aus deinem Tagesschnitt. Gekaufte Teile fallen nach „Neu laden“ von selbst aus dem Ziel.'));
  }

  /* ---------- Ausnahmen je Wache ---------- */
  function currentText(b) {
    const by = {};
    (VBY[b.id] || []).forEach((v) => { by[v.vehicle_type] = (by[v.vehicle_type] || 0) + 1; });
    const parts = Object.entries(by).sort((a, c) => c[1] - a[1]).map(([id, n]) => n + 'x ' + vehName(id));
    const ex = {};
    (b.extensions || []).forEach((e) => { ex[e.caption] = (ex[e.caption] || 0) + 1; });
    Object.entries(ex).forEach(([name, n]) => parts.push((n > 1 ? n + 'x ' : '') + 'Erw: ' + name));
    if (b.level) parts.push('Stufe ' + b.level);
    return parts.join(', ');
  }
  function setEx(id, patch) {
    const ex = Object.assign({ mode: 'auto', on: [], off: [], text: '' }, S.st[id] || {}, patch);
    if (ex.mode === 'auto' && !ex.text && !ex.on.length && !ex.off.length && !ex.note) delete S.st[id]; else S.st[id] = ex;
    save();
  }
  function exceptionEditor(b) {
    const ex = Object.assign({ mode: 'auto', on: [], off: [], text: '', note: '' }, S.st[b.id] || {});
    const rules = S.rules.filter((r) => ruleFor(r, b));
    const mode = h('select', { onchange: (e) => { setEx(b.id, { mode: e.target.value }); rerender(); } },
      [['auto', 'Regeln anwenden'], ['own', 'Eigenes Soll (Regeln ignorieren)'], ['skip', 'Nicht planen (Wache passt nicht ins Schema)']]
        .map(([v, l]) => h('option', { value: v, selected: ex.mode === v }, l)));
    const ta = h('textarea', { placeholder: ex.mode === 'own' ? 'z. B. 2x HLF, 1x ELW 1, 1x GTLF, Erw: Rettungsdienst' : 'Ergänzung zu den Regeln, z. B. 1x GW-Öl, -1x HLF' }, ex.text || '');
    ta.addEventListener('change', () => { setEx(b.id, { text: ta.value.trim() }); rerender(); });
    const note = h('input', { type: 'text', placeholder: 'Notiz (z. B. Moorwache)', value: ex.note || '', style: { flex: '1' } });
    note.addEventListener('change', () => { setEx(b.id, { note: note.value.trim() }); });
    const ruleBoxes = rules.map((r) => {
      const auto = ruleMatches(r, b);
      const active = ex.off.includes(r.id) ? false : auto || ex.on.includes(r.id);
      const cb = h('input', { type: 'checkbox', checked: active, disabled: !r.on, onchange: (e) => {
        const on = ex.on.filter((x) => x !== r.id), off = ex.off.filter((x) => x !== r.id);
        if (e.target.checked && !auto) on.push(r.id);
        if (!e.target.checked && auto) off.push(r.id);
        setEx(b.id, { on, off }); rerender();
      } });
      return h('label', { title: whenText(r) + (auto ? ' (passt automatisch)' : '') }, cb, r.name + (auto ? '' : ' *'));
    });
    const p = ex.text ? parseItems(ex.text, [b.building_type]) : null;
    return h('fieldset', { onclick: (e) => e.stopPropagation() }, h('legend', null, 'Ausnahme für diese Wache'),
      h('div', { class: 'row', style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } }, mode,
        h('button', { class: 'lap-btn sm', title: 'Aktuelle Fahrzeuge und Erweiterungen als eigenes Soll übernehmen', onclick: () => { setEx(b.id, { mode: 'own', text: currentText(b) }); rerender(); } }, 'Ist als Soll übernehmen'),
        note),
      ex.mode === 'auto' && ruleBoxes.length ? h('div', { class: 'lap-help' }, h('span', { class: 'muted' }, 'Regeln für diese Wache (* = nur von Hand): '), h('div', { class: 'lap-types' }, ruleBoxes)) : null,
      ex.mode !== 'skip' ? ta : null,
      p ? feedback(p, [b.building_type]) : null);
  }
  // Ausnahmen: Wachen suchen, mehrere anhaken und auf einmal einstellen
  const SEL = new Set();
  let stFilter = 'all', lastSel = null;
  function renderStations(body, bar) {
    const nr = numbers();
    const fsel = h('select', { onchange: (e) => { stFilter = e.target.value; render(); } },
      [['all', 'alle Wachen'], ['ex', 'nur mit Ausnahme'], ['noex', 'nur ohne Ausnahme'], ['nonum', 'ohne Nummer im Namen'], ['nosoll', 'ohne Soll'], ['gaps', 'mit Lücken'], ['aufbau', 'im Aufbau (ohne „|“)']]
        .map(([v, l]) => h('option', { value: v, selected: stFilter === v }, l)));
    bar.append(typeSelect(), searchBox(), fsel);
    const list = filtered().filter((p) => {
      switch (stFilter) {
        case 'ex': return !!S.st[p.b.id];
        case 'noex': return !S.st[p.b.id];
        case 'nonum': return nr[p.b.id] == null;
        case 'nosoll': return !hasSoll(p.soll);
        case 'gaps': return p.gaps > 0;
        case 'aufbau': return isAufbau(p.b);
        default: return true;
      }
    }).sort((a, c) => (nr[a.b.id] ?? 1e9) - (nr[c.b.id] ?? 1e9) || String(a.b.caption).localeCompare(String(c.b.caption), 'de'));
    // Auswahl auf sichtbare Wachen begrenzen
    const visible = new Set(list.map((p) => p.b.id));
    [...SEL].forEach((id) => { if (!visible.has(id)) SEL.delete(id); });
    const selected = () => list.filter((p) => SEL.has(p.b.id));
    const bulk = (fn) => { selected().forEach((p) => fn(p.b)); save(); rerender(); };
    // Regeln, die zu mindestens einer ausgewählten Wache passen
    const selRules = S.rules.filter((r) => selected().some((p) => ruleFor(r, p.b)));
    const ruleSel = h('select', null, h('option', { value: '' }, 'Regel wählen …'),
      selRules.map((r) => h('option', { value: r.id }, r.name + (r.when === 'manual' ? ' (von Hand)' : ''))));
    const setRule = (on) => {
      const id = ruleSel.value; if (!id) return;
      const r = S.rules.find((x) => x.id === id);
      bulk((b) => {
        if (!ruleFor(r, b)) return;
        const ex = Object.assign({ mode: 'auto', on: [], off: [], text: '' }, S.st[b.id] || {});
        const auto = ruleMatches(r, b);
        const onL = ex.on.filter((x) => x !== id), offL = ex.off.filter((x) => x !== id);
        if (on && !auto) onL.push(id);
        if (!on && auto) offL.push(id);
        setEx(b.id, { on: onL, off: offL, mode: ex.mode === 'skip' && on ? 'auto' : ex.mode });
      });
    };
    const n = SEL.size;
    body.append(h('div', { class: 'lap-card', style: { position: 'sticky', top: '0', zIndex: 3 } },
      h('div', { class: 'row' },
        h('b', null, n ? n + ' ausgewählt' : 'Wachen anhaken, dann hier einstellen'),
        h('button', { class: 'lap-btn sm', disabled: !n, onclick: () => bulk((b) => setEx(b.id, { mode: 'skip' })) }, 'Nicht planen'),
        h('button', { class: 'lap-btn sm', disabled: !n, title: 'Heutige Fahrzeuge und Erweiterungen als eigenes Soll', onclick: () => bulk((b) => setEx(b.id, { mode: 'own', text: currentText(b) })) }, 'Ist als Soll übernehmen'),
        h('button', { class: 'lap-btn sm', disabled: !n, onclick: () => bulk((b) => setEx(b.id, { mode: 'auto' })) }, 'Regeln anwenden'),
        h('button', { class: 'lap-btn sm danger', disabled: !n, onclick: () => bulk((b) => { delete S.st[b.id]; }) }, 'Ausnahme löschen')),
      h('div', { class: 'row' },
        h('span', { class: 'muted' }, 'Regel für die Auswahl:'), ruleSel,
        h('button', { class: 'lap-btn sm', disabled: !n, onclick: () => setRule(true) }, 'einschalten'),
        h('button', { class: 'lap-btn sm', disabled: !n, onclick: () => setRule(false) }, 'ausschalten'),
        h('span', { class: 'muted' }, 'z. B. eine Regel „nur von Hand“ wie Moorwache allen ausgewählten Wachen geben'))));
    const all = h('input', { type: 'checkbox', title: 'alle gezeigten auswählen', checked: list.length > 0 && list.every((p) => SEL.has(p.b.id)),
      onchange: (e) => { list.forEach((p) => (e.target.checked ? SEL.add(p.b.id) : SEL.delete(p.b.id))); render(true); } });
    const tb = h('tbody');
    list.slice(0, 1500).forEach((p, idx) => {
      const ex = S.st[p.b.id] || {};
      const isOpen = openRow === p.b.id;
      const cb = h('input', { type: 'checkbox', checked: SEL.has(p.b.id), onclick: (e) => {
        e.stopPropagation();
        // Umschalt-Klick: Bereich auswählen
        if (e.shiftKey && lastSel != null && lastSel < list.length) { const [a, c] = [Math.min(lastSel, idx), Math.max(lastSel, idx)]; for (let i = a; i <= c; i++) { if (e.target.checked) SEL.add(list[i].b.id); else SEL.delete(list[i].b.id); } }
        else if (e.target.checked) SEL.add(p.b.id); else SEL.delete(p.b.id);
        lastSel = idx; render(true);
      } });
      const quick = (mode, label, title) => h('button', { class: 'lap-btn sm' + ((ex.mode || (S.st[p.b.id] ? 'auto' : '')) === mode ? ' primary' : ''), title,
        onclick: (e) => { e.stopPropagation(); setEx(p.b.id, mode === 'own' ? { mode, text: ex.mode === 'own' && ex.text ? ex.text : currentText(p.b) } : { mode }); rerender(); } }, label);
      tb.append(h('tr', { class: 'row' + (isOpen ? ' open' : ''), onclick: () => { openRow = isOpen ? null : p.b.id; render(true); } },
        h('td', { onclick: (e) => e.stopPropagation() }, cb),
        h('td', null, link(p.b)),
        h('td', { class: 'r muted' }, nr[p.b.id] ?? '–'),
        h('td', { class: 'muted' }, typeName(p.b.building_type)),
        capCell(p),
        h('td', null, p.soll.mode === 'own' ? h('span', { class: 'lap-chip rule' }, 'eigenes Soll') : p.soll.mode === 'skip' ? h('span', { class: 'lap-chip rule' }, 'nicht planen')
          : p.soll.rules.length ? p.soll.rules.map((r) => h('span', { class: 'lap-chip rule' }, r.name)) : h('span', { class: 'muted' }, 'keine Regel')),
        h('td', { class: 'muted' }, [ex.text && ex.mode !== 'own' ? 'Ergänzung: ' + ex.text : '', ex.note].filter(Boolean).join(' · ').slice(0, 80)),
        h('td', { style: { whiteSpace: 'nowrap' } }, quick('skip', 'Nicht planen', 'Wache passt nicht ins Schema'), ' ', quick('own', 'Ist als Soll', 'Heutigen Stand als Soll übernehmen'), ' ',
          S.st[p.b.id] ? h('button', { class: 'lap-btn sm danger', title: 'Ausnahme löschen', onclick: (e) => { e.stopPropagation(); delete S.st[p.b.id]; save(); rerender(); } }, '×') : null)));
      if (isOpen) tb.append(h('tr', { class: 'det' }, h('td', { colspan: 8 }, detail(p))));
    });
    body.append(h('p', { class: 'lap-help muted' }, list.length + ' Wachen. Zeile anklicken = Details und Regeln einzeln an/aus. Umschalt-Klick auf ein Häkchen wählt einen Bereich.',
      list.length > 1500 ? ' Es werden nur die ersten 1500 gezeigt, bitte filtern.' : ''));
    body.append(h('table', { class: 'lap-tbl' }, h('thead', null, h('tr', null, h('th', null, all), h('th', null, 'Wache'), h('th', { class: 'r' }, 'Nr.'), h('th', null, 'Typ'), h('th', { class: 'r' }, 'Fahrzeuge / Plätze'), h('th', null, 'Regeln'), h('th', null, 'Ergänzung / Notiz'), h('th', null, 'Schnell'))), tb));
  }

  /* ---------- Reiter: Verteilung ---------- */
  function renderDist(body, bar) {
    bar.append(h('span', { class: 'muted' }, 'Vergleicht Soll und Ist je Fahrzeugtyp über alle geplanten Wachen (Wachen mit „nicht planen“ zählen nicht). Vorschläge: nächstgelegene Wache mit überzähligem Fahrzeug. Verschieben musst du selbst im Spiel.'));
    const rows = distribution();
    if (!rows.length) { body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, 'Noch kein Soll für Fahrzeuge. Lege zuerst Regeln an.')); return; }
    const tb = h('tbody');
    let buy = 0;
    for (const r of rows) {
      const isOpen = openDist === r.key;
      const toBuy = Math.max(0, r.missN - r.moves.length);
      buy += toBuy * keyPrice(r.key);
      tb.append(h('tr', { class: 'row' + (isOpen ? ' open' : ''), onclick: () => { openDist = isOpen ? null : r.key; render(true); } },
        h('td', null, keyName(r.key)),
        h('td', { class: 'r' }, r.soll), h('td', { class: 'r' }, r.have + r.overN),
        h('td', { class: 'r ' + (r.missN ? 'err' : 'muted') }, r.missN ? r.missN + ' an ' + r.miss.length + ' Wachen' : '–'),
        h('td', { class: 'r ' + (r.overN ? 'info' : 'muted') }, r.overN ? r.overN + ' an ' + new Set(r.over.map((o) => o.p.b.id)).size + ' Wachen' : '–'),
        h('td', { class: 'r' }, r.moves.length || ''),
        h('td', { class: 'r' }, toBuy ? toBuy + '× · ' + fmtCr(toBuy * keyPrice(r.key)) : '')));
      if (isOpen) tb.append(h('tr', { class: 'det' }, h('td', { colspan: 7 }, distDetail(r))));
    }
    body.append(h('table', { class: 'lap-tbl' },
      h('thead', null, h('tr', null, h('th', null, 'Fahrzeug'), h('th', { class: 'r' }, 'Soll'), h('th', { class: 'r' }, 'Ist'), h('th', { class: 'r' }, 'Zu wenig'), h('th', { class: 'r' }, 'Zu viel'), h('th', { class: 'r' }, 'Verschieben'), h('th', { class: 'r' }, 'Noch kaufen'))),
      tb,
      h('tfoot', null, h('tr', null, h('td', { colspan: 6 }, 'Kosten nach allen Verschiebungen'), h('td', { class: 'r' }, fmtCr(buy))))));
  }
  function distDetail(r) {
    const moved = new Set(r.moves.map((m) => m.v.id));
    const restOver = r.over.filter((o) => !moved.has(o.v.id));
    const movedTo = {};
    r.moves.forEach((m) => { movedTo[m.to.b.id] = (movedTo[m.to.b.id] || 0) + 1; });
    return h('div', { class: 'lap-grid2' },
      h('div', null,
        h('b', null, 'Verschiebe-Vorschläge (' + r.moves.length + ')'),
        r.moves.length ? h('table', { class: 'lap-mini' }, h('tr', null, h('th', null, 'Fahrzeug'), h('th', null, 'von'), h('th', null, 'nach'), h('th', { class: 'r' }, 'km')),
          r.moves.map((m) => h('tr', null,
            h('td', null, h('a', { href: '/vehicles/' + m.v.id, target: '_blank', rel: 'noopener' }, m.v.caption)),
            h('td', null, link(m.from.b)), h('td', null, link(m.to.b)),
            h('td', { class: 'r muted' }, Number.isFinite(m.km) ? m.km.toFixed(1) : '?')))) : h('p', { class: 'muted' }, 'Keine passenden überzähligen Fahrzeuge.'),
        restOver.length ? h('div', { style: { marginTop: '8px' } }, h('b', null, 'Danach noch zu viel (' + restOver.length + ')'),
          h('div', null, restOver.map((o) => h('span', { class: 'lap-chip over' }, h('a', { href: '/vehicles/' + o.v.id, target: '_blank', rel: 'noopener' }, o.v.caption), ' · ' + o.p.b.caption)))) : null),
      h('div', null,
        h('b', null, 'Wachen mit zu wenig (' + r.miss.length + ')'),
        h('table', { class: 'lap-mini' }, r.miss.map((m) => h('tr', null, h('td', null, link(m.p.b)), h('td', { class: 'r err' }, '−' + m.n),
          h('td', { class: 'r muted' }, movedTo[m.p.b.id] ? movedTo[m.p.b.id] + ' durch Verschieben' : ''))))));
  }

  /* ---------- Reiter: Regeln ---------- */
  function feedback(p, types) {
    const chips = [];
    if (p.level != null) chips.push(h('span', { class: 'lap-chip' }, 'Stufe ' + p.level));
    Object.entries(p.ext).forEach(([k, n]) => chips.push(h('span', { class: 'lap-chip ext' }, (n !== 1 ? n + '× ' : '') + extName(k, types[0]))));
    Object.entries(p.veh).forEach(([k, n]) => chips.push(h('span', { class: 'lap-chip', title: k.startsWith('g:') ? 'Gruppe: ' + keyIds(k).map(vehName).join(', ') : fmtCr(keyPrice(k)) }, n + '× ' + keyName(k) + (k.startsWith('g:') ? ' (Gruppe)' : ''))));
    p.bad.forEach((x) => chips.push(h('span', { class: 'lap-chip bad', title: 'Nicht erkannt. Tippfehler? Sonst unter Einstellungen einen Kurznamen anlegen.' }, x)));
    return h('div', { class: 'lap-help' }, chips.length ? chips : h('span', { class: 'muted' }, 'leer'));
  }
  const OPEN_TYPES = new Set();   // Regeln, deren Typ-Auswahl aufgeklappt bleibt
  function ruleCard(r, i) {
    const upd = (patch, redraw) => { Object.assign(r, patch); save(); invalidate(); if (redraw) render(true); else { const c = document.getElementById('lap-rc-' + r.id); if (c) c.replaceWith(ruleCard(r, i)); } };
    const name = h('input', { type: 'text', class: 'name', value: r.name });
    name.addEventListener('change', () => upd({ name: name.value.trim() || 'Regel' }));
    const typeBoxes = PLAN_TYPES.map((t) => h('label', null, h('input', { type: 'checkbox', checked: r.types.includes(t), onchange: (e) => {
      const types = r.types.filter((x) => x !== t); if (e.target.checked) types.push(t); upd({ types });
    } }), typeName(t)));
    const shown = PLAN_TYPES.filter((t) => r.types.includes(t)).map(typeName).join(', ') || 'kein Typ gewählt';
    const when = h('select', { onchange: (e) => upd({ when: e.target.value }) },
      [['all', 'alle Wachen dieses Typs (Standard)'], ['mod', 'jede N. Wache (nach Nummer)'], ['nums', 'bestimmte Nummern'], ['name', 'Name enthält'], ['manual', 'nur von Hand bei der Wache']]
        .map(([v, l]) => h('option', { value: v, selected: r.when === v }, l)));
    const n = h('input', { type: 'number', min: 1, value: r.n });
    n.addEventListener('change', () => upd({ n: Math.max(1, Number(n.value) || 1) }));
    const rest = h('input', { type: 'text', value: r.rest, style: { width: '70px' }, title: 'Rest der Division, mehrere mit Komma. 0 = Nummer ist durch N teilbar.' });
    rest.addEventListener('change', () => upd({ rest: rest.value.trim() || '0' }));
    const nums = h('input', { type: 'text', value: r.nums, placeholder: 'z. B. 3, 7, 20-25', style: { width: '200px' } });
    nums.addEventListener('change', () => upd({ nums: nums.value.trim() }));
    const txt = h('input', { type: 'text', value: r.text, placeholder: 'z. B. Moorwache', style: { width: '200px' } });
    txt.addEventListener('change', () => upd({ text: txt.value.trim() }));
    const op = h('select', { onchange: (e) => upd({ op: e.target.value }) },
      [['add', 'ergänzt das bisherige Soll'], ['set', 'setzt die genannten Anzahlen'], ['replace', 'ersetzt das ganze bisherige Soll']]
        .map(([v, l]) => h('option', { value: v, selected: r.op === v }, l)));
    const items = h('textarea', { placeholder: '3x HLF, 1x ELW 1, 1x WLF, 1x AB-L, Erw: Abrollbehälter-Stellplatz, Stufe 6' }, r.items);
    items.addEventListener('change', () => upd({ items: items.value }));
    items.addEventListener('input', () => { const fb = document.getElementById('lap-fb-' + r.id); if (fb) fb.replaceChildren(feedback(parseItems(items.value, r.types), r.types)); });
    const trainFb = (text) => {
      const e = Object.entries(parseTrain(text));
      return h('div', { class: 'lap-help' }, e.length ? e.map(([k, n]) => h('span', { class: 'lap-chip', title: 'Sollwert für die Personal-Übersicht' }, (n === -1 ? 'alle' : n + '×') + ' ' + k))
        : h('span', { class: 'muted' }, 'keine Ausbildungen'));
    };
    const train = h('input', { type: 'text', value: r.train, placeholder: 'z. B. 4x Notarzt, 1x LNA, alle Intensivpflege', style: { flex: '1', minWidth: '260px' },
      title: 'Wie viele Personen jeder passenden Wache sollen die Ausbildung haben? Die Personal-Übersicht zeigt fehlende Ausbildungen dann als Lücke.' });
    train.addEventListener('change', () => upd({ train: train.value.trim() }));
    train.addEventListener('input', () => { const fb = document.getElementById('lap-tf-' + r.id); if (fb) fb.replaceChildren(trainFb(train.value)); });
    // aus einer Wache übernehmen
    const src = h('select', { onchange: (e) => {
      const b = (BUILDINGS || []).find((x) => String(x.id) === e.target.value);
      if (b) { items.value = currentText(b); upd({ items: items.value }); }
    } }, h('option', { value: '' }, 'Inhalt aus Wache übernehmen …'),
    (BUILDINGS || []).filter((b) => ruleFor(r, b)).sort((a, c) => String(a.caption).localeCompare(String(c.caption), 'de')).slice(0, 800)
      .map((b) => h('option', { value: String(b.id) }, b.caption)));
    const count = BUILDINGS ? BUILDINGS.filter((b) => ruleMatches(r, b) && (!S.st[b.id] || (S.st[b.id].mode || 'auto') === 'auto')).length : null;
    const toggle = h('button', { class: 'lap-btn sm', title: r.min ? 'Regel aufklappen' : 'Regel einklappen', onclick: () => upd({ min: !r.min }) }, r.min ? '▸' : '▾');
    if (r.min) {
      // eingeklappt: nur Kopfzeile und eine Zusammenfassung
      const sum = [shown, whenText(r), { add: 'ergänzt', set: 'setzt', replace: 'ersetzt' }[r.op] || r.op].join(' · ');
      return h('div', { class: 'lap-card min' + (r.on ? '' : ' off'), id: 'lap-rc-' + r.id },
        h('div', { class: 'hd' }, toggle,
          h('input', { type: 'checkbox', checked: r.on, title: 'Regel an/aus', onchange: (e) => upd({ on: e.target.checked }) }),
          h('b', { style: { cursor: 'pointer' }, onclick: () => upd({ min: false }) }, r.name),
          h('span', { class: 'muted', style: { flex: '1' } }, sum),
          h('span', { class: 'muted' }, count != null ? 'passt auf ' + count + ' Wachen' : ''),
          h('button', { class: 'lap-btn sm', title: 'nach oben', disabled: i === 0, onclick: () => { S.rules.splice(i - 1, 0, S.rules.splice(i, 1)[0]); save(); rerender(); } }, '↑'),
          h('button', { class: 'lap-btn sm', title: 'nach unten', disabled: i === S.rules.length - 1, onclick: () => { S.rules.splice(i + 1, 0, S.rules.splice(i, 1)[0]); save(); rerender(); } }, '↓')),
        h('div', { class: 'lap-help muted', style: { margin: '2px 0 0 30px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, String(r.items || '').replace(/\s+/g, ' ').trim() || 'kein Soll'));
    }
    return h('div', { class: 'lap-card' + (r.on ? '' : ' off'), id: 'lap-rc-' + r.id },
      h('div', { class: 'hd' }, toggle,
        h('input', { type: 'checkbox', checked: r.on, title: 'Regel an/aus', onchange: (e) => upd({ on: e.target.checked }) }), name,
        h('span', { class: 'muted' }, count != null ? 'passt auf ' + count + ' Wachen' : ''),
        h('button', { class: 'lap-btn sm', title: 'nach oben', disabled: i === 0, onclick: () => { S.rules.splice(i - 1, 0, S.rules.splice(i, 1)[0]); save(); rerender(); } }, '↑'),
        h('button', { class: 'lap-btn sm', title: 'nach unten', disabled: i === S.rules.length - 1, onclick: () => { S.rules.splice(i + 1, 0, S.rules.splice(i, 1)[0]); save(); rerender(); } }, '↓'),
        h('button', { class: 'lap-btn sm', onclick: () => { S.rules.splice(i + 1, 0, newRule(Object.assign({}, r, { id: undefined, name: r.name + ' (Kopie)' }))); save(); rerender(); } }, 'Kopieren'),
        h('button', { class: 'lap-btn sm danger', onclick: () => { if (confirm('Regel „' + r.name + '“ löschen?')) { S.rules.splice(i, 1); save(); rerender(); } } }, 'Löschen')),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Gilt für:'),
        h('details', { open: OPEN_TYPES.has(r.id), ontoggle: (e) => { if (e.target.open) OPEN_TYPES.add(r.id); else OPEN_TYPES.delete(r.id); } }, h('summary', null, shown), h('div', { class: 'lap-types', style: { maxHeight: '140px', marginTop: '4px' } }, typeBoxes))),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Wann:'), when,
        r.when === 'mod' ? [h('span', null, 'N ='), n, h('span', { class: 'muted' }, 'Rest'), rest, h('span', { class: 'muted' }, '(Nummer ÷ N lässt diesen Rest)')] : null,
        r.when === 'nums' ? nums : null, r.when === 'name' ? txt : null,
        h('span', { class: 'muted' }, 'Wirkung:'), op),
      items,
      h('div', { id: 'lap-fb-' + r.id }, feedback(parseItems(r.items, r.types), r.types)),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Ausbildungen → Personal-Übersicht:'), train),
      h('div', { id: 'lap-tf-' + r.id }, trainFb(r.train)),
      h('div', { class: 'row' }, src));
  }
  function renderRules(body, bar) {
    bar.append(
      h('button', { class: 'lap-btn primary', onclick: () => { ruleQ = ''; ruleType = ''; ruleOn = ''; S.rules.push(newRule()); save(); rerender(); } }, '+ Neue Regel'),
      h('button', { class: 'lap-btn', onclick: () => addTemplate('fw') }, 'Vorlage: Feuerwache 10er-Block'),
      h('button', { class: 'lap-btn', onclick: () => addTemplate('seg') }, 'Vorlage: SEG mit TeSi/Betreuung'),
      h('button', { class: 'lap-btn', onclick: () => addTemplate('rw') }, 'Vorlage: Rettungswache'));
    body.append(h('div', { class: 'lap-help muted', style: { marginTop: '10px' } },
      h('div', null, 'Regeln werden von oben nach unten angewendet. Eine Standard-Regel („alle Wachen“) legt das Grund-Soll fest, Sonderwachen-Regeln („jede N. Wache“, „Nummern“, „Name enthält“) ergänzen oder ersetzen es.'),
      h('div', null, 'Ausbildungen → Personal-Übersicht: „4x Notarzt, alle Intensivpflege“ legt fest, wie viele Personen jeder passenden Wache die Ausbildung haben sollen („alle“ = jede angestellte Person). Die Personal-Übersicht nimmt den höchsten Wert aus Fahrzeugen, ihren eigenen Sollwerten und diesen Regeln. „Wirkung“ gilt hier genauso: ergänzt = addiert, setzt = überschreibt.'),
      h('div', null, 'Soll-Text: Einträge mit Komma trennen. „3x HLF“ = Fahrzeug, „Erw: Rettungsdienst“ = Erweiterung, „Stufe 6“ = Ausbaustufe. Ohne Anzahl gilt 1. Kurznamen und Gruppen stehen unter Einstellungen.'),
      h('div', null, 'Wachennummer: ', S.numFrom === 'order' ? 'Reihenfolge des Baus je Wachentyp' : 'aus dem Namen, z. B. „NI-H FW 0013 | LGH Krähenwinkel“ → 13, auch ohne „|“ (im Aufbau)', '. Jede 5. Wache = N 5, Rest 0; jede 10. ab Nr. 3 = N 10, Rest 3.')));
    // Filter: Suche, Wachentyp, an/aus; Ein-/Ausklappen
    const q = ruleQ.trim().toLowerCase();
    const shownRules = S.rules.map((r, i) => [r, i]).filter(([r]) =>
      (!q || String(r.name).toLowerCase().includes(q) || String(r.items || '').toLowerCase().includes(q))
      && (ruleType === '' || r.types.includes(Number(ruleType)))
      && (ruleOn === '' || (ruleOn === 'on') === !!r.on));
    const qIn = h('input', { type: 'text', placeholder: 'Regel suchen (Name oder Soll) …', value: ruleQ, style: { width: '230px' } });
    let qt = null;
    qIn.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { ruleQ = qIn.value; render(true); const n = document.getElementById('lap-rq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); });
    qIn.id = 'lap-rq';
    const usedTypes = [...new Set(S.rules.flatMap((r) => r.types))].sort((a, c) => typeName(a).localeCompare(typeName(c), 'de'));
    const tSel = h('select', { onchange: (e) => { ruleType = e.target.value; render(true); } }, h('option', { value: '' }, 'alle Wachentypen'),
      usedTypes.map((t) => h('option', { value: String(t), selected: String(t) === ruleType }, typeName(t) + ' (' + S.rules.filter((r) => r.types.includes(t)).length + ')')));
    const oSel = h('select', { onchange: (e) => { ruleOn = e.target.value; render(true); } },
      [['', 'an und aus'], ['on', 'nur eingeschaltete'], ['off', 'nur ausgeschaltete']].map(([v, l]) => h('option', { value: v, selected: v === ruleOn }, l)));
    const setMin = (v) => { shownRules.forEach(([r]) => { r.min = v; }); save(); render(true); };
    body.append(h('div', { class: 'row', style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', margin: '10px 0 0', position: 'sticky', top: '0', background: 'var(--bg)', zIndex: 3, padding: '6px 0' } },
      qIn, tSel, oSel,
      h('button', { class: 'lap-btn sm', onclick: () => setMin(true) }, 'Alle einklappen'),
      h('button', { class: 'lap-btn sm', onclick: () => setMin(false) }, 'Alle aufklappen'),
      h('span', { class: 'muted' }, shownRules.length + ' von ' + S.rules.length + ' Regeln')));
    shownRules.forEach(([r, i]) => body.append(ruleCard(r, i)));
  }
  let ruleQ = '', ruleType = '', ruleOn = '';
  function addTemplate(kind) {
    const add = [];
    if (kind === 'fw') {
      // aus deiner Planungstabelle (10er-Block, Endziffer der Wachennummer)
      const block = [
        '3x HLF, 1x ELW 1, 1x WLF, 1x GW-G, 1x AB-L, Erw: Abrollbehälter-Stellplatz',
        '3x HLF, 1x ELW 2, 1x DLK, 1x GW-Mess',
        '2x HLF, 1x ELW 1, 1x GTLF, 1x GW-A, 1x GW-H',
        '3x HLF, 1x ELW 2, 1x DLK, 1x GW-Mess',
        '3x HLF, 1x ELW 1, 1x GW-G, 1x GW-L2, 1x Anh Schlauch, Erw: Anhänger-Stellplatz',
        '3x HLF, 1x ELW 2, 1x WLF, 1x Dekon-P, 1x AB-L, Erw: Abrollbehälter-Stellplatz',
        '2x HLF, 1x ELW 1, 1x SLF, 1x DLK, 1x GW-Öl',
        '3x HLF, 1x ELW 2, 1x GW-G, 1x GW-Mess',
        '3x HLF, 1x ELW 1, 1x GTLF, 1x DLK, 1x GW-A',
        '3x HLF, 1x ELW 2, 1x Dekon-P, 1x GW-Mess',
      ];
      block.forEach((items, k) => add.push(newRule({ name: 'Feuerwache Endziffer ' + k, types: [0], when: 'mod', n: 10, rest: String(k), op: 'add', items })));
    } else if (kind === 'seg') {
      add.push(newRule({ name: 'SEG Standard', types: [12], when: 'all', items: 'Erw: Führung, Erw: Sanitätsdienst, 1x ELW 1 (SEG), 2x KTW Typ B, 1x GW-San' }));
      add.push(newRule({ name: 'SEG Technik und Sicherheit (jede 5.)', types: [12], when: 'mod', n: 5, rest: '0', items: 'Erw: Technik und Sicherheit, 1x GW-TeSi, 1x MTW-TeSi, 1x LKW Technik (Notstrom), 1x Anh TeSi' }));
      add.push(newRule({ name: 'SEG Betreuung (jede 10.)', types: [12], when: 'mod', n: 10, rest: '0', items: 'Erw: Betreuungs- und Verpflegungsdienst, 1x GW-Bt, 1x Bt-Kombi, 1x Bt LKW, 1x FKH' }));
    } else if (kind === 'rw') {
      add.push(newRule({ name: 'Rettungswache Standard', types: [2, 20], when: 'all', items: '4x RTW, 1x NEF' }));
    }
    S.rules.push(...add); save(); rerender();
  }

  /* ---------- Reiter: Einstellungen ---------- */
  function renderSettings(body) {
    const theme = h('select', { onchange: (e) => { S.theme = e.target.value; save(); render(); } },
      [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: S.theme === v }, l)));
    const numFrom = h('select', { onchange: (e) => { S.numFrom = e.target.value; save(); NUM = null; rerender(); } },
      [['name', 'aus dem Wachennamen'], ['order', 'Reihenfolge des Baus je Wachentyp']].map(([v, l]) => h('option', { value: v, selected: S.numFrom === v }, l)));
    const re = h('input', { type: 'text', value: S.numRe, style: { width: '200px', fontFamily: 'monospace' } });
    const reInfo = h('span', { class: 'muted' });
    const test = () => {
      let r = null; try { r = new RegExp(re.value); } catch (e) { reInfo.textContent = 'Muster ungültig'; reInfo.className = 'err'; return; }
      const ex = (BUILDINGS || []).filter((b) => PLAN_TYPES.includes(b.building_type)).slice(0, 400);
      const ok = ex.filter((b) => r.test(b.caption)).length;
      const sample = ex.find((b) => r.test(b.caption));
      const m = sample && sample.caption.match(r);
      reInfo.className = 'muted';
      reInfo.textContent = ex.length ? ok + ' von ' + ex.length + ' Wachen haben eine Nummer' + (m ? ', z. B. „' + sample.caption + '“ → ' + Number(m[1] != null ? m[1] : m[0]) : '') : '';
    };
    re.addEventListener('input', test);
    re.addEventListener('change', () => { S.numRe = re.value; save(); NUM = null; invalidate(); });
    test();
    const autoLevel = h('input', { type: 'checkbox', checked: S.autoLevel, onchange: (e) => { S.autoLevel = e.target.checked; save(); invalidate(); } });
    const smallShare = h('input', { type: 'checkbox', checked: S.smallShare, onchange: (e) => { S.smallShare = e.target.checked; save(); invalidate(); } });
    const al = h('textarea', { style: { minHeight: '180px' } }, S.aliases);
    al.addEventListener('change', () => { S.aliases = al.value; save(); invalidate(); });
    const ns = h('textarea', { placeholder: 'z. B. MTW, 1x KdoW' }, S.noSurplus);
    const lim = h('textarea', { placeholder: 'THW: 2x GKW\nSEG: 6x TeSi-alle\nRettungswache: 1x NEF' }, S.limits);
    lim.addEventListener('change', () => { S.limits = lim.value; save(); invalidate(); });
    ns.addEventListener('change', () => { S.noSurplus = ns.value; save(); invalidate(); });
    body.append(
      h('fieldset', null, h('legend', null, 'Wachennummer'),
        h('div', { class: 'lap-help' }, h('label', null, 'Nummer ', numFrom)),
        h('div', { class: 'lap-help' }, h('label', null, 'Muster (erste Klammer = Nummer) ', re), ' ', reInfo),
        h('div', { class: 'lap-help muted' }, 'Standard: die erste alleinstehende Zahl im Namen. Passt auf „NI-H FW 0013 | LGH Krähenwinkel“ → 13 und auf Wachen im Aufbau ohne „|“: „NI-H FW 0124 SEH Bilm“ → 124. Führende Nullen sind egal.')),
      h('fieldset', null, h('legend', null, 'Kurznamen und Gruppen'),
        h('div', { class: 'lap-help muted' }, 'Eine Zeile je Name: „Kurzname = Fahrzeugname“. Mit „|“ entsteht eine Gruppe: jedes der Fahrzeuge zählt (z. B. LF-alle = LF 20 | LF 10 | HLF 20). Zeilen mit # sind Kommentare.'),
        al),
      h('fieldset', null, h('legend', null, 'Planung'),
        h('div', { class: 'lap-help' }, h('label', null, smallShare, 'Kleinwachen nutzen auch die Regeln der normalen Wache (Feuerwache, Rettungswache, Polizeiwache). Aus: Kleinwachen brauchen eigene Regeln.')),
        h('div', { class: 'lap-help' }, h('label', null, autoLevel, 'Fehlende Ausbaustufen aus den Stellplätzen ableiten (ca.: Start-Stellplätze + Stufe + Erweiterungen)')),
        h('div', { class: 'lap-help muted' }, 'Diese Fahrzeuge nie als überzählig zeigen:'), ns,
        h('div', { class: 'lap-help muted' }, 'Eigene Höchstzahlen je Wachentyp (zusätzlich zu den reservierten Stellplätzen des Spiels). Eine Zeile je Typ, z. B. „THW: 2x GKW“. Gruppen aus den Kurznamen zählen zusammen, z. B. „SEG: 6x TeSi-alle“ mit „TeSi-alle = GW-TeSi | MTW-TeSi | LKW Technik (Notstrom) | Anh TeSi | Anh NEA 50“.'), lim),
      h('fieldset', null, h('legend', null, 'Darstellung'), h('label', null, 'Farbschema ', theme)),
      h('fieldset', null, h('legend', null, 'Regeln sichern'),
        h('div', { class: 'lap-help muted' }, 'Regeln, Ausnahmen und Kurznamen als Text kopieren oder einfügen (die Sicherung der Skriptzentrale enthält sie ebenfalls).'),
        h('button', { class: 'lap-btn', onclick: () => { navigator.clipboard.writeText(JSON.stringify({ rules: S.rules, st: S.st, aliases: S.aliases, noSurplus: S.noSurplus }, null, 1)).then(() => alertish('In die Zwischenablage kopiert.')); } }, 'Kopieren'), ' ',
        h('button', { class: 'lap-btn', onclick: () => importRules() }, 'Einfügen …'),
        h('span', { id: 'lap-msg', class: 'muted', style: { marginLeft: '8px' } })));
  }
  function alertish(t) { const m = document.getElementById('lap-msg'); if (m) m.textContent = t; }
  function importRules() {
    const t = prompt('Gesicherte Regeln hier einfügen (ersetzt Regeln, Ausnahmen und Kurznamen):');
    if (!t) return;
    try {
      const d = JSON.parse(t);
      if (!Array.isArray(d.rules)) throw new Error('keine Regeln gefunden');
      S.rules = d.rules.map((r) => newRule(r));
      if (d.st && typeof d.st === 'object') S.st = d.st;
      if (typeof d.aliases === 'string') S.aliases = d.aliases;
      if (typeof d.noSurplus === 'string') S.noSurplus = d.noSurplus;
      save(); rerender(); alertish(S.rules.length + ' Regeln übernommen.');
    } catch (e) { alertish('Einfügen fehlgeschlagen: ' + e.message); }
  }

  function exportCsv() {
    const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const lines = [['Wache', 'ID', 'Nr', 'Typ', 'Fehlende Fahrzeuge', 'Fehlende Erweiterungen', 'Stufe Ist', 'Stufe Soll', 'Überzählig', 'Fahrzeuge', 'Stellplätze jetzt', 'Stellplätze max.', 'Kosten Fahrzeuge', 'Kosten Erweiterungen', 'Kosten Stufen', 'Kosten gesamt'].map(q).join(';')];
    const nr = numbers();
    filtered().filter((p) => hasSoll(p.soll)).forEach((p) => {
      lines.push([p.b.caption, p.b.id, nr[p.b.id] ?? '', typeName(p.b.building_type),
        Object.entries(p.missVeh).map(([k, n]) => n + 'x ' + keyName(k)).join(', '),
        Object.entries(p.missExt).map(([k, n]) => n + 'x ' + extName(k, p.b.building_type)).join(', '),
        p.level, p.missLevel ?? '', Object.entries(p.surplus).map(([id, l]) => l.length + 'x ' + vehName(id)).join(', '),
        p.nVeh, p.capNow ?? '', p.capMax ?? '', p.costVeh, p.costExt, p.costLevel, p.cost].map(q).join(';'));
    });
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: 'lss-ausbau-' + new Date().toISOString().slice(0, 10) + '.csv', style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lap-nav')) return;
    const item = () => h('li', { id: 'lap-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-calendar', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Ausbau-Planer'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lpu-nav') || document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    // Schwebender Ersatzknopf nur auf der Hauptseite, nie über Spielseiten (z. B. Ausbilden)
    if (!document.getElementById('lap-float') && window.top === window && (location.pathname === '/' || location.pathname === '')) {
      document.body.append(h('button', { id: 'lap-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '58px', zIndex: 9999 }, onclick: () => openUI() }, 'Ausbau-Planer'));
    }
  }
  if (MAIN) addProfileEntry();

  /* ---------- Auf der Wache im Spiel: „Fahrzeug kaufen“ und Wachenseite ---------- */
  const PAGE = location.pathname.match(/^\/buildings\/(\d+)(\/vehicles\/new)?\/?$/);
  if (PAGE) {
    const bid = Number(PAGE[1]);
    const getJ = (u) => fetch(u, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    const place = (box) => {
      const old = document.getElementById('lap-inline'); if (old) old.remove();
      const after = document.getElementById('lng-buy') || document.querySelector('h1');
      if (after && after.after) after.after(box); else document.body.prepend(box);
    };
    const typeOf = (b) => Number(b.small_building && SMALL_OF[b.building_type] != null ? SMALL_OF[b.building_type] : b.building_type);
    const show = async (first) => {
      let b = null, vl = null;
      // Krankenhaus, Leitstelle, Schulen: nichts zu planen, also gar nicht erst nachfragen
      const known = first && window.__lssData ? await window.__lssData.building(bid).catch(() => null) : null;
      if (known && !PLAN_TYPES.includes(typeOf(known))) return;
      // Auf der Kaufseite hat der Namensgenerator Wache und Fahrzeuge gerade erst geholt
      const st = first && window.__lssStation && window.__lssStation.id === bid ? await window.__lssStation.data.catch(() => null) : null;
      if (st && st.building && st.building.building_type != null) { b = st.building; vl = st.vehicles; } else try {
        [b, vl] = await Promise.all([getJ('/api/buildings/' + bid), getJ('/api/buildings/' + bid + '/vehicles')]);
      } catch (e) { return; }
      if (!b || !PLAN_TYPES.includes(typeOf(b))) return;
      if (b.small_building && SMALL_OF[b.building_type] != null) b = Object.assign({}, b, { building_type: SMALL_OF[b.building_type] });
      VBY[b.id] = Array.isArray(vl) ? vl : (vl && vl.result) || [];
      // Personal einmal frisch holen, wenn nichts da oder älter als 30 Minuten
      const d = persOf(b.id);
      if (first && pu() && (!d || d.fs == null || Date.now() - (d.t || 0) > 30 * 60e3)) { try { await loadPers(b.id); } catch (e) { /* Hinweis im Kasten */ } }
      invalidate();
      ensureStyle();
      const box = h('div', { id: 'lap-inline', class: themeClass() }, h('fieldset', null, h('legend', null, 'Ausbau-Planer'), staffBox(planOf(b), () => show(false))));
      place(box);
    };
    setTimeout(() => show(true), 600);
  }

  /*
   * Fahrzeug-Soll einer Wache für andere Module (z. B. Namensgenerator auf der Kaufseite).
   * b: Gebäude wie in /api/buildings, vehicles: Fahrzeuge der Wache. Liest nur.
   * Rückgabe: null (keine Regel) | { quelle, skip, items: [{ name, soll, ist }], extra: [{ name, n }] }
   */
  function vorschlagFor(b0, vehicles) {
    if (!b0) return null;
    const b = b0.small_building && SMALL_OF[b0.building_type] != null ? Object.assign({}, b0, { building_type: SMALL_OF[b0.building_type] }) : b0;
    if (!PLAN_TYPES.includes(Number(b.building_type))) return null;
    const soll = sollOf(b);
    if (soll.mode === 'skip') return { skip: true, quelle: 'Ausbau-Planer: Wache auf „Nicht planen“', items: [], extra: [] };
    if (!Object.keys(soll.veh).length) return null;
    const left = {};
    (vehicles || []).forEach((v) => (left[v.vehicle_type] = left[v.vehicle_type] || []).push(v));
    const keys = Object.keys(soll.veh).sort((a, c) => (a[0] === 'g' ? 1 : 0) - (c[0] === 'g' ? 1 : 0));
    const got = {};
    for (const key of keys) {
      let need = soll.veh[key]; got[key] = 0;
      for (const id of keyIds(key)) { const l = left[id] || []; while (need > 0 && l.length) { l.pop(); need--; got[key]++; } }
    }
    const extra = Object.entries(left).filter(([, l]) => l.length).map(([id, l]) => ({ name: vehName(id), n: l.length }));
    return {
      skip: false,
      quelle: 'Ausbau-Planer: ' + (soll.mode === 'own' ? 'eigenes Soll' : soll.rules.map((r) => r.name).join(' + ') || 'Ergänzung der Wache'),
      items: Object.keys(soll.veh).map((key) => ({ name: keyName(key), soll: soll.veh[key], ist: got[key] || 0 })),
      extra,
    };
  }

  window.__lssAusbauPlaner = { open: openUI, VERSION, menuVisible: LSZ_MENU_VISIBLE, parseItems, planOf: (b) => planOf(b), vorschlag: vorschlagFor,
    // für die Auslastung: Fahrzeugtypen zu einem Soll-Eintrag (Typ oder Gruppe)
    keyIds,
    // für die Personal-Übersicht: Ausbildungs-Soll je Wache aus den Regeln
    trainOf: (b) => trainOf(b), hasTrain: () => S.rules.some((r) => r.on && Object.keys(parseTrain(r.train)).length),
    trainReady: () => S.numFrom !== 'order' || !!BUILDINGS, load: () => loadData() };
})();
