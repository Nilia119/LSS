// ==UserScript==
// @name         LSS Alarm-Assistent
// @namespace    lss-alarm-assistent
// @version      1.18.2
// @description  Wählt im Einsatzfenster anhand der Einsatzart passende AAO-Einträge vor. Alarmiert wird nie automatisch: den Alarm-Knopf drückst du selbst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '1.18.2';

  /*
   * Wichtig: Dieses Script klickt höchstens AAO-Knöpfe (die wählen im Spiel nur
   * Fahrzeuge aus). Den Alarm-Knopf fasst es niemals an.
   */

  const STORE_KEY = 'lssAlarmAssistent.v1';
  const REQ_KEY = 'lssAlarmAssistent.req.v1';   // kleine Ablage: Anforderungen je gesehener Einsatzart
  const REQ_MAX = 400;
  const LOG_KEY = 'laaVerlauf';   // Verlauf der Merkungen (Name bewusst ohne „lss“: eine Wiederherstellung der Sicherung setzt ihn nicht mit zurück, so fällt sie auf)
  const LOG_MAX = 150;
  const REQ_TTL = 14 * 24 * 3600 * 1000;

  /* ------------------------------------------------------------------ *
   * Anforderungen, wie sie auf den Einsatz-Hilfeseiten stehen (Stand 12/2026)
   * plus Muster, an denen eine AAO mit passendem Namen erkannt wird.
   * ------------------------------------------------------------------ */
  const GUESS = [
    ['Betreuungs- und Verpflegungsausstattung', /^Betreuungs-?\s*und\s*Verpflegungsausstattung$/i],
    ['Löschfahrzeuge', /^(H?LF|LF[ -]?\d.*|HLF[ -]?\d.*|Löschfahrzeug.*|TSF.*|MLF|KLF)$/i],
    ['Löschfahrzeuge oder Rüstwagen', /^(H?LF|Löschfahrzeug.*)$/i],
    ['Löschfahrzeuge, Rüstwagen oder Gerätewagen Öl', /^(H?LF|Löschfahrzeug.*)$/i],
    ['Feuerlöschpumpen (z. B. LF)', /^(H?LF|Löschfahrzeug.*|Pumpe.*)$/i],
    ['ELW 1', /^ELW[ -]?1$/i],
    ['ELW 2', /^ELW[ -]?2$/i],
    ['Drehleitern', /^(DLK.*|DL|DLA.*|Drehleiter.*)$/i],
    ['Rüstwagen', /^(RW|Rüstwagen)$/i],
    ['GW-A', /^(GW[ -]?A|AB[ -]?A.*|Atemschutz.*)$/i],
    ['GW-Öl', /^(GW[ -]?Öl|AB[ -]?Öl|Öl.*)$/i],
    ['GW-Mess', /^GW[ -]?Mess.*$/i],
    ['GW-Gefahrgut', /^(GW[ -]?G(efahrgut)?|AB[ -]?Gefahrgut|Gefahrgut)$/i],
    ['Dekon-P', /^(Dekon[ -]?P|AB[ -]?Dekon.*)$/i],
    ['Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)', /^(SW.*|Schlauch.*|GW[ -]?L2.*|AB[ -]?Schlauch)$/i],
    ['GW-Höhenrettung', /^(GW[ -]?H(öhenrettung)?|Höhenrettung)$/i],
    ['Feuerwehrkräne (FwK)', /^(FwK|Kran)$/i],
    ['Lüfter', /^(GW[ -]?Lüfter|Lüfter|AB[ -]?Lüfter)$/i],
    ['Teleskopmasten', /^(TM[ -]?50|Teleskop.*)$/i],
    ['Turbolöscher', /^Turbolöscher$/i],
    ['ULF mit Löscharm', /^ULF.*$/i],
    ['GW-Werkfeuerwehr', /^GW[ -]?(Werkfeuerwehr|WF)$/i],
    ['Flugfeldlöschfahrzeuge', /^(FLF|Flugfeld.*)$/i],
    ['Rettungstreppen', /^Rettungstreppe.*$/i],
    ['GW-Taucher', /^(GW[ -]?Taucher|Taucher)$/i],
    ['Boote', /^(Boot.*|MZB|GW[ -]?Wasserrettung)$/i],
    ['GW-Waldbrand', /^GW[ -]?Waldbrand$/i],
    ['TLF-W', /^TLF.*W$/i],
    ['Drohneneinheiten', /^(Drohne.*|ELW Drohne|GW[ -]?UAS)$/i],
    ['Bahnrettungsfahrzeuge', /^(Bahn.*|RW[ -]?Schiene|HLF[ -]?Schiene)$/i],
    ['GW-Tierrettung', /^(GW[ -]?Tierrettung|Tierrettung)$/i],
    ['RTW', /^RTW$/i],
    ['GW-San', /^GW[ -]?San$/i],
    ['NEA50', /^NEA[ -]?50.*$/i],
    ['NEA200', /^NEA[ -]?200.*$/i],
    ['Rettungshundestaffeln', /^(Rettungshund.*|RHS)$/i],
    ['Funkstreifenwagen', /^(FuStW|Funkstreifenwagen|Streife)$/i],
    ['Funkstreifenwagen oder Polizeimotorräder', /^(FuStW|Funkstreifenwagen|Streife)$/i],
    ['Funkstreifenwagen oder Zivilstreifenwagen', /^(FuStW|Funkstreifenwagen|Streife)$/i],
    ['Funkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorrad', /^(FuStW|Funkstreifenwagen|Streife)$/i],
    ['Funkstreifenwagen (Dienstgruppenleitung)', /^(FuStW[ -]?\(?DGL\)?|DGL)$/i],
    ['FuStW (AP)', /^FuStW[ -]?\(?AP\)?$/i],
    ['Zivilstreifenwagen', /^(Zivil.*|ZivSt.*)$/i],
    ['Polizeimotorräder', /^(Krad|Motorrad|Polizeimotorrad)$/i],
    ['Polizeihubschrauber', /^(Polizeihubschrauber|PolHub|Pol[ -]?RTH)$/i],
    ['DHuFüKW', /^(DHuFüKW|Hund.*)$/i],
    ['GruKw', /^GruKw$/i],
    ['leBefKw', /^leBefKw$/i],
    ['FüKW (Polizei)', /^FüKW( \(?Pol(izei)?\)?)?$/i],
    ['GefKw', /^GefKw$/i],
    ['Wasserwerfer', /^(WaWe.*|Wasserwerfer)$/i],
    ['LauKw', /^LauKw$/i],
    ['Polizeipferde', /^(Pferd.*|Reiter.*)$/i],
    ['SEK-Fahrzeuge', /^SEK.*$/i],
    ['MEK-Fahrzeuge', /^MEK.*$/i],
    ['GKW', /^GKW$/i],
    ['MTW-TZ', /^MTW[ -]?TZ$/i],
    ['MzGW (FGr N)', /^MzGW( \(?FGr N\)?)?$/i],
    ['MzGW SB', /^MzGW[ -]?SB$/i],
    ['LKW K 9', /^LKW[ -]?K[ -]?9$/i],
    ['BRmG R', /^BRmG[ -]?R$/i],
    ['Anhänger Drucklufterzeugung', /^(Anh[ -]?DLE|DLE)$/i],
    ['Schmutzwasserpumpen', /^(Anh[ -]?SwPu|Pumpe.*|Schmutzwasser.*)$/i],
    ['FüKW (THW)', /^FüKW[ -]?\(?THW\)?$/i],
    ['FüKomKW', /^FüKomKW$/i],
    ['FmKW', /^FmKW$/i],
    ['Anh FüLa', /^Anh[ -]?FüLa$/i],
    ['MTW FGr K', /^MTW[ -]?FGr[ -]?K$/i],
    ['Mobilkräne', /^Mobilkran$/i],
    ['MzGW (FGr BrB)', /^MzGW[ -]?\(?FGr[ -]?BrB\)?$/i],
    ['Anh Plattform (FGr BrB)', /^Anh[ -]?Plattform.*$/i],
    ['GW-TeSi', /^GW[ -]?TeSi$/i],
    ['MTW-TeSi', /^MTW[ -]?TeSi$/i],
    ['Anh TeSi', /^Anh[ -]?TeSi$/i],
    ['Bergrettungsfahrzeuge', /^(GW[ -]?Bergrettung.*|Bergrettung)$/i],
    ['GW-Bergrettung', /^GW[ -]?Bergrettung.*$/i],
    ['ELW Bergrettung', /^ELW[ -]?Bergrettung$/i],
    ['Höhenrettung (Bergrettung)', /^GW[ -]?Höhenrettung[ -]?\(?Bergrettung\)?$/i],
    ['Hubschrauber mit Winde', /^(RTH[ -]?Winde|.*Winde)$/i],
    ['ATV', /^ATV$/i],
    ['Seenotrettungsboote oder Seenotrettungskreuzer', /^(Seenot.*|SRB|SRK)$/i],
    ['Seenotrettungskreuzer', /^(Seenotrettungskreuzer|SRK)$/i],
    ['Hubschrauber (Seenotrettung)', /^(SAR.*|Hubschrauber[ -]?\(?Seenot.*)$/i],
    ['Außenlastbehälter (allgemein)', /^(Außenlast.*|ALB|Bambi.*)$/i],
  ];
  const KNOWN_LABELS = GUESS.map((g) => g[0]);
  // Zeilen der Hilfeseite, die keine Fahrzeuge sind
  const NOT_VEHICLE = /^(Credits|Voraussetzung|POI|Einsatzart|Minimum|Min\.|Wasserbedarf|Sonderlöschmittel|Maximale|Mindest|Dauer|Patienten|Gefangene|Wahrscheinlichkeit)|nur wenn vorhanden|nur angefordert/i;

  // LSS-Fahrzeugtypen (ID -> Name), Stand Dezember 2026
  const LSS_TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-KatS","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50","111":"NEA50","112":"NEA200","113":"NEA200","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};   // aus src/

  // Vorgaben: Anforderung -> Gruppen-Knopf (nach AAO-Name). In „Zuordnung“ änderbar.
  const DEFAULT_GROUPS = {
    'Boote': 'ZBoot',
    'BRmG R': 'THW BrR Zg',
    'Anhänger Drucklufterzeugung': 'THW BrR Zg',
    'GKW': 'G+Tz+N+OV',
    'MTW-TZ': 'G+Tz+N+OV',
    'MzGW (FGr N)': 'G+Tz+N+OV',
  };
  // Anhänger mit festem Zugfahrzeug: das Spiel schickt und zählt das Zugfahrzeug mit
  // (BRmG R kommt immer mit einem LKW K 9, das bei „LKW K 9“ angerechnet wird)
  const TRACTOR_OF = { '43': '42' };
  const isTrailerType = (t) => /^Anh\b/.test(LSS_TYPES[t] || '') || Object.prototype.hasOwnProperty.call(TRACTOR_OF, t);
  // Vorgabe: „schnellstes Fahrzeug“-Regeln. Typ (AAO) = wenn dieser Typ am schnellsten ist, stattdessen diese AAO klicken
  const DEFAULT_FASTEST = 'Rüstwagen: RW, HLF 20, HLF 10, GKW (G+Tz+N+OV)';
  // Vorgabe: welche Fahrzeugtypen eine Anforderung erfüllen (nach der Liste von jxn_30 im LSS-Forum,
  // „Welche Fahrzeuge ersetzen welche Fahrzeuge?“, plus FuStW (AP) als FuStW). Damit wird z. B. bei
  // 4 FuStW + 1 FuStW (DGL) der DGL auf die FuStW angerechnet: 3 FuStW + 1 DGL.
  const DEFAULT_REPLACE = "Löschfahrzeuge: LF 20, LF 10, TLF 2000, TLF 3000, TLF 8/8, TLF 8/18, TLF 16/24-Tr, TLF 16/25, TLF 16/45, TLF 20/40, TLF 20/40-SL, TLF 16, HLF 20, TSF-W, LF 8/6, LF 20/16, LF 10/6, TLF 4000, KLF, MLF, LF 16-TS, HLF 10, LF-L, AB-Lösch, GTLF, HLF Schiene, TLF 3000 W, TLF 5000 W, GTLF 10000 W, PTLF 4000, SLF\nFeuerlöschpumpen (z. B. LF): LF 20, LF 10, TLF 2000, TLF 3000, TLF 8/8, TLF 8/18, TLF 16/24-Tr, TLF 16/25, TLF 16/45, TLF 20/40, TLF 20/40-SL, TLF 16, HLF 20, TSF-W, LF 8/6, LF 20/16, LF 10/6, TLF 4000, KLF, MLF, LF 16-TS, HLF 10, LF-L, AB-Lösch, GTLF, HLF Schiene, TLF 3000 W, TLF 5000 W, GTLF 10000 W, Anh SwPu, Anh 7\nLöschfahrzeuge oder Rüstwagen: LF 20, LF 10, TLF 2000, TLF 3000, TLF 8/8, TLF 8/18, TLF 16/24-Tr, TLF 16/25, TLF 16/45, TLF 20/40, TLF 20/40-SL, TLF 16, HLF 20, TSF-W, LF 8/6, LF 20/16, LF 10/6, TLF 4000, KLF, MLF, LF 16-TS, HLF 10, LF-L, AB-Lösch, GTLF, HLF Schiene, TLF 3000 W, TLF 5000 W, GTLF 10000 W, RW, AB-Rüst, RW-Schiene\nLöschfahrzeuge, Rüstwagen oder Gerätewagen Öl: LF 20, LF 10, TLF 2000, TLF 3000, TLF 8/8, TLF 8/18, TLF 16/24-Tr, TLF 16/25, TLF 16/45, TLF 20/40, TLF 20/40-SL, TLF 16, HLF 20, TSF-W, LF 8/6, LF 20/16, LF 10/6, TLF 4000, KLF, MLF, LF 16-TS, HLF 10, LF-L, AB-Lösch, GTLF, HLF Schiene, TLF 3000 W, TLF 5000 W, GTLF 10000 W, RW, AB-Rüst, RW-Schiene, GW-Öl, AB-Öl\nRüstwagen: RW, HLF 20, HLF 10, GKW, AB-Rüst, RW-Schiene, HLF Schiene\nELW 1: ELW 1, ELW 2, AB-Einsatzleitung, ELW Drohne, ELW 2 Drohne\nELW 2: ELW 2, AB-Einsatzleitung, ELW 2 Drohne\nDrehleitern: DLK 23, TM 50\nTeleskopmasten: TM 50\nFunkstreifenwagen: FuStW, FuStW (DGL), FuStW (AP)\nFunkstreifenwagen (Dienstgruppenleitung): FuStW (DGL)\nFuStW (AP): FuStW (AP)\nFunkstreifenwagen oder Polizeimotorräder: FuStW, FuStW (DGL), FuStW (AP), Polizeimotorrad\nFunkstreifenwagen oder Zivilstreifenwagen: FuStW, FuStW (DGL), FuStW (AP), Zivilstreifenwagen\nFunkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorrad: FuStW, FuStW (DGL), FuStW (AP), Zivilstreifenwagen, Polizeimotorrad\nPolizeimotorräder: Polizeimotorrad\nZivilstreifenwagen: Zivilstreifenwagen\nPolizeihubschrauber: Polizeihubschrauber, Polizeihubschrauber mit verbauter Winde\nGW-A: GW-A, AB-Atemschutz\nGW-Öl: GW-Öl, AB-Öl\nGW-Mess: GW-Messtechnik\nGW-Gefahrgut: GW-Gefahrgut, AB-Gefahrgut\nDekon-P: Dekon-P, AB-Dekon-P\nGW-Höhenrettung: GW-Höhenrettung, Anh Höhenrettung (Bergrettung), GW-Höhenrettung (Bergrettung)\nHöhenrettung (Bergrettung): Anh Höhenrettung (Bergrettung), GW-Höhenrettung (Bergrettung)\nFeuerwehrkräne (FwK): FwK, Mobilkran\nMobilkräne: FwK, Mobilkran\nSchlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches): GW-L2-Wasser, SW 1000, SW 2000, SW 2000-Tr, SW-Kats, AB-Schlauch, Anh SwPu, Anh 7, Anh Schlauch, GW-Waldbrand, Anh Waldbrand, AB-Waldbrand\nSchmutzwasserpumpen: Anh SwPu, Anh 7\nGW-Waldbrand: GW-Waldbrand, Anh Waldbrand, AB-Waldbrand\nTLF-W: TLF 3000 W, TLF 5000 W, GTLF 10000 W\nGW-Taucher: GW-Taucher, Tauchkraftwagen\nBoote: Anh MzB, Anh SchlB, Anh MzAB, MZB, AB-MZB\nLüfter: GW-Lüfter, Anh Lüfter, AB-Lüfter\nDrohneneinheiten: MTW-Tr UL, MTF Drohne, GW-UAS, ELW Drohne, ELW 2 Drohne\nNEA50: NEA50 (THW), NEA50 (FW), NEA200 (THW), NEA200 (FW), Anh NEA 50, AB-NEA50\nNEA200: NEA200 (THW), NEA200 (FW), AB-NEA200\nBahnrettungsfahrzeuge: RW-Schiene, HLF Schiene, AB-Schiene\nRettungshundestaffeln: Rettungshundefahrzeug, Anh Hund\nGW-Tierrettung: GW-Tierrettung, Anh Tierrettung\nHubschrauber mit Winde: Polizeihubschrauber mit verbauter Winde, RTH Winde\nBergrettungsfahrzeuge: GW-Bergrettung (NEF), GW-Bergrettung, ELW Bergrettung, ATV, GW-Höhenrettung (Bergrettung), RTH Winde\nGW-Bergrettung: GW-Bergrettung (NEF), GW-Bergrettung\nSeenotrettungsboote oder Seenotrettungskreuzer: Seenotrettungskreuzer, Seenotrettungsboot\nSeenotrettungskreuzer: Seenotrettungskreuzer";

  // Knopf „Rettungsdienst“: je Zeile „Fahrzeug: Menge“. Menge: 100 % (der Patienten), 3 (fest), 1 je 5 (Patienten),
  // Einsatz (Wahrscheinlichkeit laut Einsatz, z. B. NEF 20 %), dahinter optional „ab 10“ (erst ab 10 Patienten).
  const DEFAULT_RD_RULES = 'RTW: 100 %\nNEF: Einsatz';

  /* ------------------------------------------------------------------ *
   * Einstellungen
   * ------------------------------------------------------------------ */
  const DEFAULTS = {
    theme: 'dark',
    autoSelect: true,        // beim Öffnen des Einsatzes direkt vorauswählen
    onlyIfEmpty: true,       // nur wenn noch kein Fahrzeug angehakt ist
    useMissing: true,        // bei laufenden Einsätzen „Fehlende Fahrzeuge“ auswerten
    subtractDriving: true,   // eigene Fahrzeuge auf Anfahrt von den fehlenden abziehen
    learnedFastest: true,
    policeSwap: true,        // FuStW durch schnellere Polizeimotorräder/Zivilstreifenwagen ersetzen, soweit der Einsatz es erlaubt
    noSubst: null,           // null = Vorgabe DEFAULT_NO_SUBST
    rdHeli: true,            // Hubschrauber (RTH, RTH Winde, ITH) trotz „Rettungsdienst nie vorwählen“ erlauben
    aaoSwap: 'RTH: RTHI',    // AAO durch andere AAO ersetzen, wenn deren Fahrzeug schneller ist („AAO: Ersatz-AAO, …“)    // gemerkte Einzel-AAO: schnellstes gleichwertiges Fahrzeug nehmen (auch anderer Organisationen)
    maxPerAlarm: 100,        // höchstens so viele Fahrzeuge auf einmal vorwählen (0 = unbegrenzt), Rest per „Rest vorwählen“
    rdButton: false,         // Knopf „RD“ im Einsatzfenster (nur wenn in den Einstellungen eingeschaltet)
    rdRules: DEFAULT_RD_RULES, // Regeln für den Knopf „Rettungsdienst“
    hotkey: 'Enter',         // Taste für „Vorauswählen“ im Einsatzfenster ('' = aus)
    suppressAlert: true,     // Spiel-Popups „Es fehlen: …“ im Einsatzfenster unterdrücken (stehen im Feld)
    chanceMin: 101,          // Wahrscheinliche Anforderungen ab X % mitnehmen (101 = nie)
    onlyLearned: true,       // nur gemerkte Einsatzarten vorwählen, keine eigenen Vorschläge
    useNameAao: true,        // AAO mit genau dem Einsatznamen hat Vorrang
    loadAll: true,           // nachladen, wenn die geladenen Fahrzeuge nicht reichen
    learnHint: true,         // Knopf „Für diese Einsatzart merken“ anzeigen
    noRd: true,              // Rettungsdienst (RTW, NEF, KTW …) nie automatisch vorwählen
    fastest: DEFAULT_FASTEST, // Regeln „schnellstes Fahrzeug aus mehreren Typen“
    replace: DEFAULT_REPLACE, // welche Fahrzeugtypen welche Anforderung erfüllen (Ersatzfahrzeuge)
    map: {},                 // Anforderung -> { aao: '' (automatisch) | 'none' | AAO-ID, per: 0 (automatisch) | Zahl }
    learned: {},             // Einsatzart-Schlüssel -> { name, picks: { aaoId: Anzahl } }
    flags: {},               // Einsatzart-Schlüssel -> { t, name, note }: Auswahl als fehlerhaft markiert
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    return Object.assign(clone(DEFAULTS), s || {});
  }
  let S = loadSettings();
  // Speichern immer auf dem aktuellen Stand im Speicher: Jedes Einsatzfenster und die Hauptseite haben eine
  // eigene Kopie der Einstellungen. Früher schrieb jedes Fenster seine ganze (evtl. veraltete) Kopie zurück und
  // löschte so Einsatzarten, die inzwischen in einem anderen Fenster gemerkt wurden.
  // patch(frisch) ändert nur, was sich wirklich geändert hat. Rückgabe: true = gespeichert
  function readLog() { try { const l = JSON.parse(localStorage.getItem(LOG_KEY)); return l && Array.isArray(l.list) ? l : { list: [], keys: null }; } catch (e) { return { list: [], keys: null }; } }
  function writeLog(l) { if (l.list.length > LOG_MAX) l.list = l.list.slice(-LOG_MAX); try { localStorage.setItem(LOG_KEY, JSON.stringify(l)); } catch (e) { /* Speicher voll: Verlauf ist verzichtbar */ } }
  const sameEntry = (a, b) => JSON.stringify((a && a.picks) || null) === JSON.stringify((b && b.picks) || null) && JSON.stringify((a && a.extra) || null) === JSON.stringify((b && b.extra) || null);
  const WIN = () => { try { const i = missionTypeInfo(); return (i ? 'Einsatzfenster ' + i.key : location.pathname); } catch (e) { return location.pathname; } };
  // Fehlen Merkungen, die nach der letzten eigenen Änderung noch da waren, hat sie etwas außerhalb des Assistenten
  // entfernt oder zurückgesetzt (z. B. eine Wiederherstellung). Das im Verlauf festhalten, samt altem Inhalt.
  function checkOutside(learned) {
    const l = readLog();
    if (!l.keys) { l.keys = Object.keys(learned || {}); l.snap = learned || {}; writeLog(l); return; }
    const gone = l.keys.filter((k) => !(learned || {})[k]);
    const changed = Object.keys(learned || {}).filter((k) => l.snap && l.snap[k] && !sameEntry(l.snap[k], learned[k]));
    if (!gone.length && !changed.length) return;
    gone.forEach((k) => l.list.push({ t: Date.now(), key: k, act: 'außerhalb entfernt', old: (l.snap || {})[k] || null, win: WIN() }));
    changed.forEach((k) => l.list.push({ t: Date.now(), key: k, act: 'außerhalb geändert', old: l.snap[k], win: WIN() }));
    l.keys = Object.keys(learned || {}); l.snap = learned || {};
    writeLog(l);
  }
  function saveSettings(patch) {
    const fresh = loadSettings();
    checkOutside(fresh.learned);
    const beforeL = Object.assign({}, fresh.learned);
    if (patch) patch(fresh); else Object.assign(fresh, S, { learned: Object.assign({}, fresh.learned, S.learned) });
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(fresh));
    } catch (e) {
      // Speicher voll (alle Scripte teilen sich etwa 5 MB): Anforderungs-Zwischenspeicher opfern und erneut versuchen
      try { localStorage.removeItem(REQ_KEY); localStorage.setItem(STORE_KEY, JSON.stringify(fresh)); } catch (e2) {
        window.alert('Alarm-Assistent: Speichern fehlgeschlagen, der Browser-Speicher ist voll (' + ((e2 && e2.message) || e2) + ').');
        return false;
      }
    }
    S = fresh;
    // Verlauf: jede Änderung an Merkungen mit Fenster und altem Inhalt
    const afterL = fresh.learned || {};
    const keys = [...new Set(Object.keys(beforeL).concat(Object.keys(afterL)))];
    const ch = keys.filter((k) => !sameEntry(beforeL[k], afterL[k]) || (!beforeL[k]) !== (!afterL[k]));
    if (ch.length) {
      const l = readLog();
      ch.forEach((k) => l.list.push({ t: Date.now(), key: k, act: !afterL[k] ? 'gelöscht' : (!beforeL[k] ? 'neu gemerkt' : 'geändert'), old: beforeL[k] || null, neu: afterL[k] || null, win: WIN() }));
      l.keys = Object.keys(afterL); l.snap = afterL;
      writeLog(l);
    }
    return true;
  }
  // Änderungen aus anderen Fenstern übernehmen
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) S = loadSettings(); });
  try { checkOutside(S.learned); } catch (e) { /* Verlauf ist verzichtbar */ }

  const norm = (s) => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ------------------------------------------------------------------ *
   * AAO-Einträge des Spielers (über die Spiel-Schnittstelle, sonst aus dem Fenster)
   * ------------------------------------------------------------------ */
  // Schlüssel in einer AAO, die keine Fahrzeuge sind
  const NON_VEHICLE_KEYS = /^(equipment_mode|wasser_amount.*|water_amount.*|water_damage_pump_value.*|police_horse_count|foam.*|reset)$/;
  // Gemeinsame Datenbasis der Skriptzentrale nutzen (lädt Wachen/Fahrzeuge nur einmal für alle Module), sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  let AAOS = null;
  let ALLOW_RD = false; // Knopf „Rettungsdienst“: Rettungsdienst ausnahmsweise erlauben
  const noRdOn = () => S.noRd && !ALLOW_RD;
  let aaosLoaded = false;     // erneutes Laden (AAOS = null) holt frisch vom Spiel
  async function loadAaos() {
    if (AAOS) return AAOS;
    const force = aaosLoaded;
    aaosLoaded = true;
    let list = [];
    // AAO-Knöpfe im Einsatzfenster sind der aktuelle Stand des Spiels
    const domIds = aaoButtons().map((b) => b.id.slice(4));
    try {
      let data = await lssJson('/api/v1/aaos', { force });
      // Neuer AAO-Eintrag, den der Zwischenspeicher noch nicht kennt: sofort neu vom Spiel holen
      const known = new Set((Array.isArray(data) ? data : []).map((a) => String(a.id)));
      if (!force && domIds.some((id) => !known.has(id))) data = await lssJson('/api/v1/aaos', { force: true });
      {
        list = (Array.isArray(data) ? data : []).map((a) => {
          const entries = {};
          Object.entries(a.vehicle_classes || {}).forEach(([k, v]) => { entries[k] = Number(v); });
          // Fahrzeugtypen: "28" oder "[160, 159]" -> t:28 / t:160,159
          Object.entries(a.vehicle_types || {}).forEach(([k, v]) => { entries['t:' + String(k).replace(/[\[\]\s]/g, '')] = Number(v); });
          Object.entries(a.vehicle_type_captions || {}).forEach(([k, v]) => { entries['c:' + k] = Number(v); });
          const veh = Object.entries(entries).filter(([k, v]) => v > 0 && !NON_VEHICLE_KEYS.test(k));
          return {
            id: String(a.id), caption: String(a.caption || '').trim(), entries,
            single: veh.length === 1 ? veh[0][0] : null,
            per: veh.length === 1 ? veh[0][1] : 1,
            // Nur „Liter Wasser“ ohne Einschränkung: „nur TLF“ / „nur Großtankfahrzeuge“ ist eine Bedingung an die Fahrzeugart
            // (z. B. AAO „TLF“ mit 100 l nur TLF), keine Wasser-AAO; sonst würde sie für 4.650 l 47× geklickt
            waterAny: veh.length === 0 ? Object.keys(entries).filter((k) => /^(wasser_amount|water_amount)/.test(k)).reduce((n, k) => n + (Number(entries[k]) || 0), 0) : 0,
            water: veh.length === 0 && !Object.keys(entries).some((k) => /^(wasser_amount_.+|water_amount_.+)$/.test(k) && entries[k] > 0) ? Number(entries.wasser_amount || 0) : 0,
            empty: Object.keys(entries).filter((k) => entries[k] > 0).length === 0,
          };
        }).filter((a) => !a.empty);
      }
    } catch (e) { /* Fallback unten */ }
    // Gelöschte AAO-Einträge: im Einsatzfenster nur nehmen, was es dort als Knopf gibt
    if (list.length && domIds.length) { const dom = new Set(domIds); list = list.filter((a) => dom.has(a.id)); }
    if (!list.length) list = aaosFromDom();
    list.sort((a, b) => a.caption.localeCompare(b.caption, 'de'));
    AAOS = list;
    return list;
  }
  function aaoButtons() {
    return Array.from(document.querySelectorAll('a[id^="aao_"]')).filter((a) => /^aao_\d+$/.test(a.id));
  }
  function captionOf(btn) {
    const c = btn.cloneNode(true);
    c.querySelectorAll('.label,.badge,[id^="aao_timer_"]').forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function aaosFromDom() {
    return aaoButtons().map((b) => ({ id: b.id.slice(4), caption: captionOf(b), per: 1, single: null, entries: {}, water: 0 }));
  }

  // Anforderung -> Schlüssel im AAO-Editor (Reihenfolge = Vorrang). t:NN = Fahrzeugtyp-ID
  const CLASS_MAP = {
    'Löschfahrzeuge': ['fire', 'lf_only'],
    'Löschfahrzeuge oder Rüstwagen': ['fire', 'lf_only'],
    'Löschfahrzeuge, Rüstwagen oder Gerätewagen Öl': ['fire', 'lf_only'],
    'Feuerlöschpumpen (z. B. LF)': ['fire', 'lf_only'],
    'ELW 1': ['elw1_or_elw_drone', 'elw', 'elw1_or_elw2'],
    'ELW 2': ['elw2_or_elw2_drone', 'elw2', 'elw2_or_ab_elw'],
    'Drehleitern': ['dlk', 'dlk_or_tm50'],
    'Rüstwagen': ['rw_only', 'rw', 'ab_ruest_rw'],
    'GW-A': ['gwa', 'gw_atemschutz_only', 'ab_atemschutz_only'],
    'GW-Atemschutz': ['gwa', 'gw_atemschutz_only', 'ab_atemschutz_only'],
    'GW-Öl': ['gwoel', 'gw_oel_only', 'ab_oel_only'],
    'GW-Mess': ['gwmesstechnik'],
    'GW-Gefahrgut': ['gwgefahrgut', 'gw_gefahrgut_only', 'ab_gefahrgut_only'],
    'Dekon-P': ['dekon_p', 'only_dekon_p', 'only_ab_dekon_p'],
    'Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)': ['gwl2wasser', 'gwl2wasser_all', 'gwl2wasser_only', 'abl2wasser_only'],
    'GW-Höhenrettung': ['gwhoehenrettung'],
    'Feuerwehrkräne (FwK)': ['fwk'],
    'Lüfter': ['ventilation'],
    'Teleskopmasten': ['tm50'],
    'Turbolöscher': ['turboloescher'],
    'ULF mit Löscharm': ['ulf'],
    'GW-Werkfeuerwehr': ['gw_werkfeuerwehr'],
    'Flugfeldlöschfahrzeuge': ['arff'],
    'Rettungstreppen': ['rettungstreppe'],
    'GW-Taucher': ['gw_taucher', 'thw_tauchkraftwagen_or_gw_taucher'],
    'Boote': ['boot', 'boote'],
    'GW-Waldbrand': ['wildfire_equipment', 't:190'],
    'TLF-W': ['t:187,188', 't:187', 't:188'],
    'Drohneneinheiten': ['drone'],
    'Bahnrettungsfahrzeuge': ['railway_fire'],
    'Betreuungs- und Verpflegungsausstattung': ['care_service_equipment'],
    'GW-Tierrettung': ['animal_rescue'],
    'RTW': ['rtw'],
    'NEF': ['nef'],
    'RTH': ['rth_only'],
    'NAW': ['t:74'],
    'GRTW': ['grtw'],
    'KTW Typ B': ['ktw_b'],
    'KdoW-LNA': ['kdow_lna'],
    'KdoW-OrgL': ['kdow_orgl'],
    'ELW 1 (SEG)': ['seg_elw'],
    'Hubschrauber mit Winde': ['lift'],
    'GW-San': ['gw_san'],
    'NEA50': ['energy_supply'],
    'NEA200': ['energy_supply_2'],
    'Rettungshundestaffeln': ['rescue_dogs', 'rescue_dogs_thw'],
    'Funkstreifenwagen': ['fustw', 't:32,184', 't:32'],
    'Funkstreifenwagen oder Polizeimotorräder': ['fustw_or_police_motorcycle', 'fustw', 't:32,184', 't:32'],
    'Funkstreifenwagen oder Zivilstreifenwagen': ['fustw', 't:32,184', 't:32'],
    'Funkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorrad': ['fustw_or_police_motorcycle', 'fustw', 't:32,184', 't:32'],
    'Funkstreifenwagen (Dienstgruppenleitung)': ['t:103'],
    'FuStW (AP)': ['t:184'],
    'Zivilstreifenwagen': ['t:98', 'civil_patrolcar'],
    'Polizeimotorräder': ['police_motorcycle', 't:95'],
    'Polizeihubschrauber': ['polizeihubschrauber', 't:61,156', 't:61'],
    'DHuFüKW': ['k9', 't:94'],
    'GruKw': ['grukw'],
    'leBefKw': ['lebefkw'],
    'FüKW (Polizei)': ['fukw'],
    'GefKw': ['gefkw'],
    'Wasserwerfer': ['wasserwerfer'],
    'LauKw': ['t:165'],
    'SEK-Fahrzeuge': ['sek_zf', 'sek_mtf'],
    'MEK-Fahrzeuge': ['mek_zf', 'mek_mtf'],
    'GKW': ['gkw'],
    'MTW-TZ': ['thw_mtw'],
    'MzGW (FGr N)': ['thw_mzkw'],
    'MzGW SB': ['t:109'],
    'LKW K 9': ['thw_lkw'],
    'BRmG R': ['thw_brmg_r'],
    'Anhänger Drucklufterzeugung': ['thw_dle'],
    'Schmutzwasserpumpen': ['water_damage_pump', 't:101'],
    'FüKW (THW)': ['t:144'],
    'FüKomKW': ['t:145'],
    'Anh FüLa': ['t:146'],
    'FmKW': ['t:147'],
    'MTW FGr K': ['t:148'],
    'Mobilkräne': ['t:182'],
    'MzGW (FGr BrB)': ['t:181'],
    'Anh Plattform (FGr BrB)': ['t:183'],
    'GW-TeSi': ['t:171'],
    'MTW-TeSi': ['t:173'],
    'Anh TeSi': ['t:174'],
    'ATV': ['t:152'],
    'Seenotrettungsboote oder Seenotrettungskreuzer': ['t:160,159', 't:160', 't:159'],
    'Seenotrettungskreuzer': ['t:159'],
    'Hubschrauber (Seenotrettung)': ['t:161'],
    'Außenlastbehälter (allgemein)': ['t:96'],
  };

  // Anforderung -> { aao, per, how } (how = 'manuell' | 'erkannt')
  function resolveMapping(label, aaos, need) {
    need = need || 1;
    const m = S.map[label] || {};
    if (m.aao === 'none') return null;
    let aao = null; let how = 'manuell';
    if (m.aao) aao = aaos.find((a) => a.id === String(m.aao)) || null;
    if (!aao && !m.aao && DEFAULT_GROUPS[label]) {
      aao = aaos.find((a) => nameKey(a.caption) === nameKey(DEFAULT_GROUPS[label])) || null;
      if (aao) { how = 'Gruppen-Knopf'; if (!(Number(m.per) > 0)) return { aao, per: groupPer(aao, label), how }; }
    }
    if (!aao) {
      how = 'erkannt';
      // 1) AAO mit genau einem Fahrzeugtyp der passenden Klasse.
      //    Bevorzugt: kein Überschuss, dann wenige Klicks, dann Reihenfolge in CLASS_MAP.
      //    Eine AAO, die nach dem Fahrzeug heißt („LF“, „FuStW“), schlägt Einsatz-AAO wie „Küchenbrand“.
      const keys = CLASS_MAP[label] || [];
      const g0 = GUESS.find((x) => x[0] === label);
      const c = [];
      keys.forEach((key, ki) => aaos.filter((a) => a.single === key).forEach((a) => {
        const clicks = Math.ceil(need / a.per);
        const named = g0 && g0[1].test(a.caption.replace(/\s*\[[^\]]*\]\s*/g, '')) ? 0 : 1;
        c.push({ a, named, over: clicks * a.per - need, clicks, ki });
      }));
      c.sort((x, y) => (x.named - y.named) || (x.over - y.over) || (x.clicks - y.clicks) || (x.ki - y.ki) || (x.a.caption.length - y.a.caption.length));
      if (c.length) aao = c[0].a;
      if (aao && noRdOn() && aaoHasRd(aao)) aao = null;
      // 1b) kleine Gruppen-AAO, die das Fahrzeug enthält (z. B. „Tesi“ = GW-TeSi + MTW-TeSi + Anh TeSi)
      if (!aao && keys.length) {
        const size = (a) => Object.entries(a.entries || {}).filter(([k, v]) => v > 0 && !NON_VEHICLE_KEYS.test(k)).reduce((n, [, v]) => n + v, 0);
        const g = aaos.filter((a) => !a.single && keys.some((k) => (a.entries || {})[k] > 0) && size(a) <= 5 && !(noRdOn() && aaoHasRd(a)))
          .sort((x, y) => size(x) - size(y) || x.caption.length - y.caption.length);
        if (g.length) { aao = Object.assign({}, g[0], { per: keys.reduce((n, k) => Math.max(n, Number((g[0].entries || {})[k]) || 0), 0) || 1 }); }
      }
      // 2) passender Name
      if (!aao) {
        const g = GUESS.find((x) => x[0] === label);
        const nl = norm(label);
        const cands = aaos.filter((a) => (g && g[1].test(a.caption.replace(/\s*\[[^\]]*\]\s*/g, ''))) || norm(a.caption) === nl);
        cands.sort((a, b) => (!!b.single - !!a.single) || (a.per - b.per) || (a.caption.length - b.caption.length));
        aao = cands[0] || null;
      }
    }
    if (!aao) return null;
    return { aao, per: Number(m.per) > 0 ? Number(m.per) : (aao.per || 1), how };
  }

  // Rettungsdienst (wird auf Wunsch nie automatisch vorgewählt)
  const RD_LABELS = /^(RTW|NEF|NAW|KTW.*|RTH|GW-San|ELW 1 \(SEG\)|KdoW.*|GRTW|ITW|Hubschrauber mit Winde)$/i;
  const RD_TYPES = new Set(['28', '29', '31', '38', '55', '56', '58', '59', '60', '73', '74', '97', '149', '157', '193']);
  function isRdKey(k) {
    if (k.startsWith('t:')) return k.slice(2).split(',').some((t) => RD_TYPES.has(t));
    if (k.startsWith('c:')) return /RTW|NEF|NAW|KTW|RTH|ITW/i.test(k);
    return /(^|_)(rtw|nef|naw|ktw|ktw_b|rth|rth_only|grtw|gw_san|seg_elw|kdow_lna|kdow_orgl|itw)(_|$)/.test(k);
  }
  // Hubschrauber des Rettungsdienstes: eigener Haken „Hubschrauber trotzdem vorwählen“
  const HELI_TYPES = new Set(['31', '157', '193']);
  function isHeliKey(k) {
    if (k.startsWith('t:')) return k.slice(2).split(',').every((t) => HELI_TYPES.has(t));
    if (k.startsWith('c:')) return /^c:(RTH|ITH)/i.test(k);
    return /^(rth_only|rth|lift)$/.test(k);
  }
  const aaoHasRd = (a) => Object.entries(a.entries || {}).some(([k, v]) => v > 0 && isRdKey(k) && !(S.rdHeli && isHeliKey(k)));
  const isRdLabel = (label) => RD_LABELS.test(label) && !(S.rdHeli && /^(RTH|Hubschrauber mit Winde)$/i.test(label));

  // Wie viele Fahrzeuge der gesuchten Art bringt eine Gruppen-AAO je Klick?
  function groupPer(aao, label) {
    const keys = CLASS_MAP[label] || [];
    return keys.reduce((n, k) => Math.max(n, Number((aao.entries || {})[k]) || 0), 0) || 1;
  }

  // „Rüstwagen: RW, HLF 20, HLF 10, GKW (G+Tz+N+OV)“ -> { Rüstwagen: [{ types:[4], aao:null }, …] }
  const TYPE_BY_NAME = Object.fromEntries(Object.entries(LSS_TYPES).map(([id, n]) => [norm(n), id]));
  // Neue Fahrzeugtypen des Spiels: Namen aus dem AAO-Formular des Spiels („/aaos/new“, Felder
  // vehicle_type_ids[Nummer]) lesen und zur eingebauten Liste hinzufügen. Gespeichert für 7 Tage; taucht im
  // Einsatzfenster eine unbekannte Typ-Nummer auf, wird sofort neu gelesen.
  const TYPES_KEY = 'lssAlarmAssistent.types.v1';
  function addGameTypes(map) {
    let n = 0;
    Object.entries(map || {}).forEach(([id, name]) => {
      if (!/^\d+$/.test(id) || !name || LSS_TYPES[id] != null) return;
      LSS_TYPES[id] = name; n++;
      if (TYPE_BY_NAME[norm(name)] == null) TYPE_BY_NAME[norm(name)] = id;
    });
    return n;
  }
  try { addGameTypes((JSON.parse(localStorage.getItem(TYPES_KEY)) || {}).map); } catch (e) { /* egal */ }
  let gameTypesLoad = null;
  function loadGameTypes(force) {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(TYPES_KEY)); } catch (e) { c = null; }
    if (!force && c && Date.now() - c.t < 7 * 864e5) return Promise.resolve(0);
    if (gameTypesLoad) return gameTypesLoad;
    gameTypesLoad = fetch('/aaos/new', { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const map = {};
      doc.querySelectorAll('input[name^="vehicle_type_ids["]').forEach((i) => {
        const id = (i.name.match(/^vehicle_type_ids\[(\d+)\]$/) || [])[1];
        if (!id) return;
        const lab = doc.querySelector('label[for="aao_' + i.name + '"]') || (i.closest('.form-group') || {}).querySelector?.('label');
        const name = lab ? lab.textContent.replace(/\s+/g, ' ').trim() : '';
        if (name) map[id] = name;
      });
      if (!Object.keys(map).length) return 0;
      try { localStorage.setItem(TYPES_KEY, JSON.stringify({ t: Date.now(), map })); } catch (e) { /* Speicher voll: egal */ }
      return addGameTypes(map);
    }).catch(() => 0).finally(() => { gameTypesLoad = null; });
    return gameTypesLoad;
  }
  const unknownTypeOnPage = () => Array.from(document.querySelectorAll('.vehicle_checkbox[vehicle_type_id]'))
    .some((c) => LSS_TYPES[String(c.getAttribute('vehicle_type_id'))] == null);
  // Eine Regelzeile auswerten. Ein Eintrag ist „Typ“, „Typ (AAO)“ oder nur „(AAO)“:
  // bei „(AAO)“ ohne Typ werden die festen Fahrzeugtypen dieser AAO genommen.
  function parseFastestLine(line, aaos) {
    line = line.replace(/#.*/, '').trim();
    const m = line.match(/^(.+?)\s*:\s*(.+)$/);
    if (!m) return line ? { label: '', opts: [], problems: ['Kein „:“ gefunden. Format: „Anforderung: Typ, Typ (AAO), (AAO)“'] } : null;
    const opts = []; const problems = [];
    m[2].split(',').forEach((part) => {
      part = part.trim();
      if (!part) return;
      const pm = part.match(/^(.*?)\s*(?:\((.+)\))?$/);
      const typeName = (pm[1] || '').trim(); const aaoName = pm[2] ? pm[2].trim() : '';
      const aao = aaoName && aaos ? aaos.find((a) => nameKey(a.caption) === nameKey(aaoName)) || null : null;
      if (aaoName && aaos && !aao) problems.push('AAO „' + aaoName + '“ nicht gefunden');
      if (typeName) {
        const id = TYPE_BY_NAME[norm(typeName)];
        if (id == null) problems.push('Fahrzeugtyp „' + typeName + '“ unbekannt (Name wie im Spiel, z. B. „Anh SwPu“)');
        else opts.push({ type: id, aaoName });
        return;
      }
      if (!aaoName) return;
      if (!aaos) { opts.push({ type: null, aaoName }); return; }
      if (!aao) return;
      const types = Object.keys(aao.entries || {}).filter((k) => /^t:/.test(k) && aao.entries[k] > 0)
        .flatMap((k) => k.slice(2).split(',')).filter((id) => LSS_TYPES[id] != null);
      if (!types.length) problems.push('AAO „' + aao.caption + '“ enthält keinen festen Fahrzeugtyp. Schreib den Typ davor, z. B. „Anh SwPu (' + aao.caption + ')“');
      [...new Set(types)].forEach((id) => opts.push({ type: id, aaoName }));
    });
    return { label: m[1].trim(), opts, problems };
  }
  function parseFastest(text, aaos) {
    const out = {};
    String(text || '').split(/\n/).forEach((line) => {
      const r = parseFastestLine(line, aaos || AAOS);
      if (r && r.label && r.opts.length) out[r.label] = r.opts.filter((o) => o.type != null).length ? r.opts.filter((o) => o.type != null) : r.opts;
    });
    return out;
  }
  // Tippfehler-tolerant: „Schmutzwasserpunpen“ findet „Schmutzwasserpumpen“
  function editDist(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const tmp = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
    }
    return d[b.length];
  }
  function similarLabel(a, b) {
    const x = norm(a), y = norm(b);
    return x === y || (Math.min(x.length, y.length) >= 6 && editDist(x, y) <= Math.max(1, Math.floor(Math.min(x.length, y.length) / 8)));
  }
  function findRule(fast, label) {
    if (fast[label]) return fast[label];
    const k = Object.keys(fast).find((x) => norm(x) === norm(label)) || Object.keys(fast).find((x) => similarLabel(x, label));
    return k ? fast[k] : null;
  }
  /* ---------- Ersatzfahrzeuge: welche Typen erfüllen welche Anforderung ---------- */
  function parseReplaceLine(line) {
    line = line.replace(/#.*/, '').trim();
    if (!line) return null;
    const m = line.match(/^(.+?)\s*:\s*(.+)$/);
    if (!m) return { label: '', types: [], problems: ['Kein „:“ gefunden. Format: „Anforderung: Typ, Typ, Typ“'] };
    const types = []; const problems = [];
    m[2].split(',').map((x) => x.trim()).filter(Boolean).forEach((name) => {
      const id = TYPE_BY_NAME[norm(name)];
      if (id == null) problems.push('Fahrzeugtyp „' + name + '“ unbekannt');
      else if (!types.includes(id)) types.push(id);
    });
    return { label: m[1].trim(), types, problems };
  }
  function parseReplace(text) {
    const out = {};
    String(text || '').split(/\n/).forEach((line) => { const r = parseReplaceLine(line); if (r && r.label && r.types.length) out[r.label] = r.types; });
    return out;
  }
  // Fahrzeugtypen (IDs), die eine Anforderung erfüllen: Ersatzregeln, gleicher Typname oder bekanntes Namensmuster
  function typesForLabel(label) {
    const r = findReplace(parseReplace(S.replace), label);
    if (r && r.length) return r.map(String);
    const same = Object.keys(LSS_TYPES).filter((id) => norm(LSS_TYPES[id]) === norm(label));
    if (same.length) return same;
    const g = GUESS.find((x) => norm(x[0]) === norm(label));
    return g ? Object.keys(LSS_TYPES).filter((id) => g[1].test(LSS_TYPES[id])) : [];
  }
  function findReplace(rep, label) {
    if (rep[label]) return rep[label];
    const k = Object.keys(rep).find((x) => norm(x) === norm(label)) || Object.keys(rep).find((x) => similarLabel(x, label));
    return k ? rep[k] : null;
  }
  // Anforderungen gegeneinander anrechnen: ein Fahrzeug für eine engere Anforderung (z. B. FuStW (DGL))
  // zählt auch für jede weitere Anforderung, die es ebenfalls erfüllt (z. B. Funkstreifenwagen).
  // Reihenfolge: engste Anforderung zuerst; jedes eingeplante Fahrzeug wird bei den weiteren mitgezählt.
  function applyReplacements(need, plan) {
    const rep = parseReplace(S.replace);
    const items = need.map((r, i) => ({ r, i, types: findReplace(rep, r.label) }));
    const withT = items.filter((x) => x.types).sort((a, b) => (a.types.length - b.types.length) || (a.i - b.i));
    const planned = []; // { types:Set, n, label }
    const result = new Map();
    withT.forEach((x) => {
      const set = new Set(x.types);
      let have = 0; const from = [];
      planned.forEach((p) => {
        if ([...p.types].every((t) => set.has(t))) {
          have += p.n; from.push(p.n + '× ' + p.label);
          // schon angerechnet: diese Typen später nicht noch einmal als „kommt mit“ zählen
          plan.credited = plan.credited || {};
          const c = plan.credited[x.r.label] = plan.credited[x.r.label] || new Set();
          p.types.forEach((t) => c.add(String(t)));
        }
      });
      const n = Math.max(0, x.r.n - have);
      if (have > 0) {
        if (n === 0) plan.skipped.push(x.r.n + '× ' + x.r.label + ' (abgedeckt durch ' + from.join(', ') + ')');
        else plan.replaced = (plan.replaced || []).concat(x.r.label + ': ' + x.r.n + ' → ' + n + ' (' + from.join(', ') + ' zählt mit)');
      }
      if (n > 0) planned.push({ types: set, n, label: x.r.label });
      result.set(x.i, n);
    });
    return items.map((x) => (result.has(x.i) ? Object.assign({}, x.r, { n: result.get(x.i) }) : x.r)).filter((r) => r.n > 0);
  }

  // Für die Einstellungen: jede Zeile mit Ergebnis oder Problem
  function checkFastest(text, aaos) {
    const labels = KNOWN_LABELS.concat(Object.keys(CLASS_MAP));
    return String(text || '').split(/\n/).map((line) => {
      const r = parseFastestLine(line, aaos);
      if (!r) return null;
      const problems = r.problems.slice();
      let label = r.label;
      if (label && !labels.some((l) => norm(l) === norm(label))) {
        const near = labels.find((l) => similarLabel(l, label));
        if (near) { problems.push('Anforderung heißt im Spiel „' + near + '“, wird trotzdem erkannt'); label = near; }
        else problems.push('Anforderung „' + label + '“ ist unbekannt. Schreib sie wie unter „Benötigte Fahrzeuge“ im Spiel');
      }
      const ok = r.opts.filter((o) => o.type != null);
      if (!ok.length && r.opts.length) return { label, ok: true, text: 'AAO werden geladen …', problems };
      return { label, ok: ok.length > 0, text: ok.map((o) => LSS_TYPES[o.type] + (o.aaoName ? ' → ' + o.aaoName : '')).join(', '), problems };
    }).filter(Boolean);
  }

  // Wasser in Litern -> passende Wasser-AAO(s): kleinste, die reicht; sonst die größte mehrfach
  function resolveWater(liters, aaos) {
    let w = aaos.filter((a) => a.water > 0).sort((a, b) => a.water - b.water);
    // Gibt es den Wasserbalken, wird ohnehin nach jedem Klick nachgerechnet: dann taugen auch AAO wie „TLF“
    // (100 l nur TLF = genau ein Fahrzeug), sofern es keine reine Wasser-AAO gibt
    if (!w.length && waterBar()) {
      const any = aaos.filter((a) => a.waterAny > 0).sort((a, b) => b.waterAny - a.waterAny);
      if (any.length) return { aao: any[0], clicks: 1, iter: true };
    }
    if (!w.length || !(liters > 0)) return null;
    const fit = w.find((a) => a.water >= liters);
    if (fit) return { aao: fit, clicks: 1 };
    const big = w[w.length - 1];
    const clicks = Math.ceil(liters / big.water);
    // Nie mehr als 10 Klicks für Wasser: dann lieber „ohne Zuordnung“ zeigen
    return clicks > 10 ? null : { aao: big, clicks };
  }

  // Name für den Vergleich Einsatz <-> AAO: ohne [..], Groß/Klein, Sonderzeichen
  const nameKey = (s) => norm(String(s || '').replace(/\[[^\]]*\]/g, ''));

  /* ------------------------------------------------------------------ *
   * Einsatzart und Anforderungen
   * ------------------------------------------------------------------ */
  function missionTypeInfo() {
    const help = document.querySelector('#mission_help');
    if (!help) return null;
    const url = new URL(help.getAttribute('href') || '', location.origin);
    const id = (url.pathname.match(/\/einsaetze\/(\d+)/) || [])[1];
    if (!id) return null;
    const gi = document.querySelector('#mission_general_info');
    let oi = url.searchParams.get('overlay_index');
    if ((oi == null || oi === '') && gi) oi = gi.getAttribute('data-overlay-index');
    if (oi === 'null') oi = '';
    const ao = url.searchParams.get('additive_overlays') || (gi && gi.getAttribute('data-additive-overlays')) || '';
    // Zusatz-Buchstaben sortiert, damit „+cad“ und „+acd“ dieselbe Variante sind
    const aoS = ao && ao !== 'null' ? String(ao).split(/[,\s]*/).filter(Boolean).sort().join('') : '';
    const key = id + (oi ? '-' + oi : '') + (aoS ? '+' + aoS : '');
    const nameEl = document.querySelector('#missionH1');
    const name = nameEl ? nameEl.textContent.replace(/\s+/g, ' ').trim() : '';
    return { id, key, helpUrl: url.pathname + url.search, name };
  }

  // Gemerkte Einzel-AAO (z. B. „GW-S“) -> alle Fahrzeugtypen, die das Spiel für dieselbe Anforderung gelten lässt
  // (Liste „Ersatzfahrzeuge“, nach jxn_30 im LSS-Forum), z. B. für Schlauchwagen auch Anh SwPu des THW.
  // Gibt es für die Anforderung eine Regel „schnellstes Fahrzeug“ (Rüstwagen -> GKW über G+Tz+N+OV), gilt die.
  // Abrollbehälter bleiben außen vor (brauchen einen WLF); feste Typ-AAO (FuStW, DGL …) bleiben unverändert.
  // Nicht als Ersatz verwenden (⚙ → Ersatzfahrzeuge): Sonderfahrzeuge, die sonst z. B. zu normalen Bränden fahren.
  // Gilt nur, solange für die Anforderung noch andere Typen übrig bleiben.
  const DEFAULT_NO_SUBST = 'ELW 2, ELW 2 Drohne, NEA200 (THW), NEA200 (FW), TLF 3000 W, TLF 5000 W, GTLF 10000 W, HLF Schiene, RW-Schiene, GW-Waldbrand, Anh Waldbrand, Polizeihubschrauber mit verbauter Winde, RTH Winde, GW-Höhenrettung (Bergrettung), Mobilkran, FwK, GTLF, PTLF 4000, SLF, ULF mit Löscharm, Turbolöscher, FLF';
  const noSubstSet = () => new Set(String(S.noSubst == null ? DEFAULT_NO_SUBST : S.noSubst).split(',').map((x) => norm(x)).filter(Boolean));
  // Typen, die für eine Anforderung als gleichwertig gewählt werden dürfen (Liste „Ersatzfahrzeuge“)
  function substTypes(label) {
    let types = (findReplace(parseReplace(S.replace), label) || []).map(String).filter((t) => !/^AB-/.test(LSS_TYPES[t] || ''));
    const no = noSubstSet();
    const plain = types.filter((t) => !no.has(norm(LSS_TYPES[t])));
    if (plain.length) types = plain;
    return types;
  }
  function equivalentOpts(aao, fast, aaos) {
    if (!aao || !aao.single || /^(t|c):/.test(aao.single)) return null;
    // „Weist Ausrüstung automatisch zu“: Das Spiel nimmt auch Rollcontainer (AB-L mit Modul), nach Typ fänden wir die nicht
    if ((aao.entries || {}).equipment_mode > 0) return null;
    const label = Object.keys(CLASS_MAP).find((l) => (CLASS_MAP[l] || []).includes(aao.single));
    if (!label) return null;
    const rule = findRule(fast, label);
    if (rule && rule.length) {
      const opts = rule.filter((o) => o.type != null).map((o) => Object.assign({}, o, { aao: o.aaoName ? aaos.find((a) => nameKey(a.caption) === nameKey(o.aaoName)) || null : null }));
      return opts.length > 1 ? { label, opts } : null;
    }
    const types = substTypes(label);
    return types.length > 1 ? { label, opts: types.map((type) => ({ type, aaoName: '', aao: null })) } : null;
  }
  // Gemerkte Zuordnung: genau diese Variante, sonst die Grund-Einsatzart, sonst eine andere Variante derselben Art
  const normKey = (k) => { const m = String(k).match(/^([^+]*)(?:\+(.*))?$/); return m[1] + (m[2] ? '+' + m[2].split('').sort().join('') : ''); };
  // Schlüssel -> Hilfeseite dieser Variante
  const helpUrlOf = (k) => {
    const m = String(k).match(/^(\d+)(?:-([^+]+))?(?:\+(.+))?$/);
    if (!m) return null;
    const q = []; if (m[2]) q.push('overlay_index=' + m[2]); if (m[3]) q.push('additive_overlays=' + m[3]);
    return '/einsaetze/' + m[1] + (q.length ? '?' + q.join('&') : '');
  };
  function findLearned(info) {
    const L = S.learned || {};
    if (L[info.key]) return { entry: L[info.key], key: info.key };
    const same = Object.keys(L).find((k) => normKey(k) === normKey(info.key) && L[k] && L[k].picks);
    if (same) return { entry: L[same], key: same };
    // Nur die Grundart gemerkt (z. B. „131“ für „131+a“): das ist eine andere Variante, also als solche kennzeichnen
    if (L[info.id]) return { entry: L[info.id], key: String(info.id), variant: String(info.id) !== String(info.key) };
    const base = String(info.id);
    const other = Object.keys(L).filter((k) => k.split(/[-+]/)[0] === base && L[k] && L[k].picks)
      .sort((a, b) => (L[b].t || 0) - (L[a].t || 0))[0];
    return other ? { entry: L[other], key: other, variant: true } : null;
  }
  function readReqCache() { try { return JSON.parse(localStorage.getItem(REQ_KEY)) || {}; } catch (e) { return {}; } }
  function writeReqCache(c) {
    const keys = Object.keys(c);
    if (keys.length > REQ_MAX) keys.sort((a, b) => c[a].t - c[b].t).slice(0, keys.length - REQ_MAX).forEach((k) => delete c[k]);
    try { localStorage.setItem(REQ_KEY, JSON.stringify(c)); } catch (e) { /* Speicher voll: egal */ }
  }

  function parseHelpPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const h1 = doc.querySelector('h1');
    const name = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
    const table = Array.from(doc.querySelectorAll('table')).find((t) => /Benötigte Fahrzeuge/i.test(t.querySelector('thead') ? t.querySelector('thead').textContent : ''));
    const req = []; const chances = []; let water = 0; const patients = {};
    if (table) {
      table.querySelectorAll('tbody tr').forEach((tr) => {
        const td = tr.querySelectorAll('td');
        if (td.length < 2) return;
        const a = td[0].textContent.replace(/\s+/g, ' ').trim();
        const v = td[1].textContent.replace(/\s+/g, ' ').trim();
        if (!/^\d[\d.]*$/.test(v)) return; // z. B. „Zwischen 20 und 60“
        const n = Number(v.replace(/\./g, ''));
        if (!n) return;
        const ch = a.match(/^(.*?)\s*Anforderungswahrscheinlichkeit$/i);
        if (ch) { chances.push([ch[1], n]); return; }
        if (/^Wahrscheinlichkeit, dass ein Patient transportiert/i.test(a)) { chances.push(['Transport', n]); return; }
        if (/^Mindest Patientenanzahl/i.test(a)) { patients.min = n; return; }
        if (/^Maximale Patientenanzahl/i.test(a)) { patients.max = n; return; }
        if (/^Wasserbedarf/i.test(a)) { water = n; return; }
        if (NOT_VEHICLE.test(a.replace(/^Benötigte\s+/i, ''))) return;
        req.push({ label: a.replace(/^Benötigte\s+/i, ''), n });
      });
    }
    // Wahrscheinlichkeit der passenden Anforderung zuordnen (Namen sind dort leicht anders, z. B. „Drehleiter“)
    chances.forEach(([lab, p]) => {
      const nl = norm(lab);
      const hit = req.find((r) => norm(r.label) === nl) || req.filter((r) => norm(r.label).startsWith(nl) || nl.startsWith(norm(r.label))).sort((x, y) => x.label.length - y.label.length)[0];
      if (hit) hit.chance = p;
    });
    // „Weitere Informationen“: wie viele FuStW durch Polizeimotorräder bzw. Zivilstreifenwagen ersetzt werden dürfen (-1 = alle)
    const police = { moto: 0, civil: 0 };
    doc.querySelectorAll('tr').forEach((tr) => {
      const td = tr.querySelectorAll('td');
      if (td.length < 2) return;
      const a = td[0].textContent.replace(/\s+/g, ' ').trim();
      const v = td[1].textContent.replace(/\s+/g, ' ').trim();
      const n = /^ja$/i.test(v) ? -1 : (/^\d+$/.test(v) ? Number(v) : 0);
      if (!n) return;
      if (/^Polizeimotorrad kann Funkstreifenwagen ersetzen/i.test(a) || /Funkstreifenwagen.*durch Polizeimotorr(ä|ae)der ersetzt/i.test(a)) police.moto = n;
      else if (/^Zivilstreifenwagen kann Funkstreifenwagen ersetzen/i.test(a) || /Funkstreifenwagen.*durch Zivilstreifenwagen ersetzt/i.test(a)) police.civil = n;
    });
    return { name, req, water, chances: Object.fromEntries(chances), patients, police };
  }

  async function loadRequirements(info, needChances) {
    const cache = readReqCache();
    const hit = cache[info.key];
    if (hit && hit.police && Date.now() - hit.t < REQ_TTL && (!needChances || (hit.chances && hit.patients))) return hit;
    const res = await fetch(info.helpUrl, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('Einsatz-Hilfeseite: HTTP ' + res.status);
    const parsed = parseHelpPage(await res.text());
    const entry = { t: Date.now(), name: parsed.name || info.name, req: parsed.req, water: parsed.water, chances: parsed.chances, patients: parsed.patients, police: parsed.police };
    cache[info.key] = entry;
    writeReqCache(cache);
    return entry;
  }

  // „Zusätzlich benötigte Fahrzeuge: 2 Löschfahrzeuge, 1 ELW 1“ -> [{label, n}]
  // Tabelle „Am Einsatzort fehlend | Auf Anfahrt | Noch benötigt | Ausgewählt“, die
  // die Fehl-Meldung des Spiels ersetzt und versteckt. „Noch benötigt“ zieht Fahrzeuge auf Anfahrt schon ab.
  function parseMissingTable(known) {
    const clean = (x) => String(x || '').replace(/\s+/g, ' ').trim();
    const tables = Array.from(document.querySelectorAll('table')).filter((t) => {
      if (t.closest('#laa-panel, #laa-overlay')) return false;
      const head = Array.from(t.querySelectorAll('thead th, tr:first-child th')).map((th) => clean(th.textContent));
      return head.some((x) => /^noch ben(ö|oe)tigt/i.test(x));
    });
    if (!tables.length) return null;
    const out = []; const unknown = []; let water = 0; let any = false;
    tables.forEach((t) => {
      const head = Array.from(t.querySelectorAll('thead th, tr:first-child th')).map((th) => clean(th.textContent));
      const col = head.findIndex((x) => /^noch ben(ö|oe)tigt/i.test(x));
      Array.from(t.querySelectorAll('tbody tr')).forEach((tr) => {
        const cells = Array.from(tr.children).map((td) => clean(td.textContent));
        if (cells.length <= col) return;
        any = true;
        const name = cells[0];
        const n = Number(String(cells[col]).replace(/\./g, '').replace(',', '.'));
        if (!name || !Number.isFinite(n) || n <= 0) return;
        // Wassermenge, aber nicht Fahrzeuge wie „Wasserwerfer“ oder „GW-L2 Wasser“
        if (/wasser/i.test(name) && !/(GW|SW|wagen|fahrzeug|tank|werfer|WaWe|rettung)/i.test(name)) { water += n; return; }
        if (/sonderl(ö|oe)schmittel$|schaum|personal|^\d/i.test(name) && !/(fahrzeug|wagen|anh|ab-|tlf|lf)/i.test(name.replace(/sonderl(ö|oe)schmittel/i, ''))) return;
        const lab = matchMissingLabel(name, known);
        if (lab) out.push({ label: lab, n }); else unknown.push(n + ' ' + name);
      });
    });
    if (!any) return null;
    return { list: out, unknown, raw: 'Tabelle „Noch benötigt“', water, afterDriving: true };
  }
  // Name aus der Fehl-Meldung -> bekannte Anforderung. Auch „Löschfahrzeuge (LF)“, „LKW Kipper (LKW K 9)“
  function matchMissingLabel(name, known) {
    const tryOne = (txt) => {
      txt = String(txt || '').trim();
      if (!txt) return null;
      const nl = norm(txt);
      const g = GUESS.find((x) => x[1].test(txt));
      return known.find((l) => norm(l) === nl) || (g && g[0]) ||
        known.filter((l) => { const k = norm(l); return k && nl && (k.startsWith(nl) || nl.startsWith(k)); }).sort((a, b) => a.length - b.length)[0] || null;
    };
    const inner = (name.match(/\(([^()]+)\)\s*$/) || [])[1];
    const outer = name.replace(/\s*\([^()]*\)\s*$/, '');
    // Bekannte Anforderung mit Klammer (z. B. „Funkstreifenwagen (Dienstgruppenleitung)“) zuerst vollständig
    const exact = known.find((l) => norm(l) === norm(name));
    const g = GUESS.find((x) => x[1].test(name));
    return exact || (g && g[0]) || (inner && tryOne(inner)) || tryOne(outer) || tryOne(name);
  }

  function parseMissing(labels) {
    const el = document.querySelector('#missing_text');
    const table = parseMissingTable(labels.concat(KNOWN_LABELS));
    // Die Tabelle gilt nur, wenn die Meldung des Spiels versteckt ist oder fehlt; sonst die Meldung
    const hidden = el && (el.classList.contains('hidden') || el.style.display === 'none' || (!el.offsetParent && !el.getClientRects().length && document.body.getClientRects().length));
    // Die Tabelle („Noch benötigt“ zieht Fahrzeuge auf Anfahrt schon ab) hat Vorrang, wenn sie da ist
    if (table && (table.list.length || table.water || !el || hidden)) return table;
    if (table && !table.list.length && !table.unknown.length) return table;
    if (!el) return null;
    const clean = (x) => x.replace(/\s+/g, ' ').trim();
    const txt = clean(el.textContent);
    // Versteckte Meldung trotzdem lesen, sofern sie Text enthält
    if (!txt) return table;
    // Teile der Meldung: wenn das Spiel sie getrennt auszeichnet, nur Fahrzeuge (und Wasser) lesen
    const partsEl = Array.from(el.querySelectorAll('[data-requirement-type]'));
    const sections = partsEl.length
      ? partsEl.filter((e) => !/personnel|personal|staff/i.test(e.getAttribute('data-requirement-type'))).map((e) => clean(e.textContent))
      : [txt];
    const known = labels.concat(KNOWN_LABELS);
    const out = []; const unknown = []; let water = 0;
    // Einträge beginnen mit einer Zahl. Getrennt wird nur an „, 3 …“ / „; 3 …“ / „und 3 …“,
    // weil Anforderungen selbst Kommas enthalten („Löschfahrzeuge, Rüstwagen oder Gerätewagen Öl“, „Schlauchwagen (GW-L2 Wasser, SW 1000 …)“).
    const items = [];
    sections.forEach((sec) => {
      // Personal-Teil abschneiden, falls im selben Text („… Benötigtes Personal: 10 Feuerwehrleute“)
      sec = sec.replace(/\.?\s*(Benötigtes|Zusätzlich benötigtes|Fehlendes)\s+Personal\b.*$/i, '');
      const wb = sec.match(/Wasser(?:bedarf)?\s*:\s*([\d.]+)\s*l\b/i) || sec.match(/([\d.]+)\s*l(?:iter)?\.?\s+Wasser\b/i);
      if (wb) { water += Number(wb[1].replace(/\./g, '')); sec = sec.replace(wb[0], ''); }
      if (!/\d/.test(sec)) return;
      const body = sec.includes(':') ? sec.slice(sec.indexOf(':') + 1) : sec;
      body.split(/\s*(?:[,;]|\bund\b)\s*(?=\d)/).map((x) => x.trim().replace(/[.,;]+$/, '').trim()).filter(Boolean).forEach((x) => items.push(x));
    });
    items.forEach((part) => {
      const m = part.match(/^(\d+)\s*x?\s+(.+)$/i);
      // Personal (Feuerwehrleute, Polizisten, Helfer …) gehört nicht zu den Fahrzeugen
      if (m && /^(feuerwehrleute|feuerwehrmann|polizist|helfer|einsatzleiter|thw-helfer|personal|betreuungshelfer|verpflegungshelfer)/i.test(m[2].trim())) return;
      if (!m) { unknown.push(part); return; }
      const nl = norm(m[2]);
      // Abkürzungen wie im Spiel („FuStW“) über die bekannten Namensmuster, erst danach Präfix-Vergleich
      // (sonst würde „FuStW“ als „FuStW (AP)“ gelesen)
      const g = GUESS.find((x) => x[1].test(m[2].trim()));
      const lab = known.find((l) => norm(l) === nl) || (g && g[0]) ||
        known.filter((l) => { const k = norm(l); return k.startsWith(nl) || nl.startsWith(k); }).sort((a, b) => a.length - b.length)[0] ||
        matchMissingLabel(m[2].trim(), known);
      if (lab) out.push({ label: lab, n: Number(m[1]) }); else unknown.push(part);
    });
    return { list: out, unknown, raw: txt, water };
  }

  // Eigene Fahrzeuge auf Anfahrt von der Fehl-Meldung abziehen (das Spiel zählt dort nur Fahrzeuge vor Ort).
  // Typ über die Fahrzeugliste der Skriptzentrale bzw. /api/vehicles; Verbandsfahrzeuge bleiben unberücksichtigt.
  // Rollcontainer-Module (z. B. AB-L mit „RC-Modul: Atemschutz“): Ladung → Anforderung, wie im Einsatzfenster
  const MODULES = {
    breathing_protection: /^GW-?A\b|Atemschutz/i, decon: /Dekon/i, hazmat: /Gefahrgut/i, hight_rescue: /Höhenrettung(?! \(Berg)/i,
    hose_water: /Schlauchwagen|GW-?L2.?Wasser/i, oil: /GW-?Öl|Gerätewagen Öl/i, animal_rescue: /Tierrettung/i, railway_fire: /Schiene|Bahnrettung/i,
    wildfire: /Waldbrand/i, rescue_lift: /Winde/i, police_lift: /Winde/i, mountain_drone: /Drohne/i
  };
  const modFits = (mods, label) => (mods || []).some((m) => MODULES[m] && MODULES[m].test(label));
  const checkboxMods = (c) => String(c.getAttribute('data-equipment-types') || '').split(',').map((x) => x.trim()).filter(Boolean);
  const apiMods = (v) => (Array.isArray(v && v.equipments) ? v.equipments : []).map((e) => (typeof e === 'string' ? e : e && (e.equipment_type || e.type || e.key || e.name))).filter(Boolean).map(String);

  // Wasserbalken des Spiels: Bedarf, an der Einsatzstelle, auf Anfahrt, ausgewählt (mit allen Zuschlägen).
  // Rückgabe: noch offene Liter ohne bzw. mit Auswahl, oder null, wenn es keinen Balken gibt
  function waterBar() {
    const h = document.querySelector('[id^="mission_water_holder_"]');
    const any = h && h.querySelector('[data-need_water]');
    if (!any) return null;
    const num = (c) => { const x = h.querySelector('[class*="mission_water_bar_' + c + '_"]'); const m = x && x.textContent.match(/:\s*(-?[\d.]+)/); return m ? Math.max(0, Number(m[1].replace(/\./g, ''))) : 0; };
    const open = Math.max(0, Number(any.getAttribute('data-need_water')) - num('at_mission') - num('driving'));
    return { open, afterSel: Math.max(0, open - num('selected')) };
  }
  // Fehlendes Wasser laut Meldung um Wasser auf Anfahrt kürzen (die Meldung zählt nur, was schon vor Ort ist)
  function waterLeft(w) {
    if (!(w > 0)) return 0;
    const b = waterBar();
    return b ? Math.min(w, b.open) : w;
  }

  async function subtractDriving(list, plan) {
    if (!S.subtractDriving) return list;
    const ids = Array.from(document.querySelectorAll('#mission_vehicle_driving tbody tr a[href*="/vehicles/"]'))
      .map((a) => ((a.getAttribute('href') || '').match(/\/vehicles\/(\d+)/) || [])[1]).filter(Boolean);
    if (!ids.length) return list;
    let vehicles = [];
    try { vehicles = await lssJson('/api/vehicles'); } catch (e) { return list; }
    const typeOf = new Map((Array.isArray(vehicles) ? vehicles : []).map((v) => [String(v.id), String(v.vehicle_type)]));
    const modsOf = new Map((Array.isArray(vehicles) ? vehicles : []).map((v) => [String(v.id), apiMods(v)]));
    // Ladung, die das Spiel in der Zeile anzeigt, hat Vorrang
    document.querySelectorAll('#mission_vehicle_driving tbody tr').forEach((tr) => {
      const a = tr.querySelector('a[href*="/vehicles/"]');
      const id = a && ((a.getAttribute('href') || '').match(/\/vehicles\/(\d+)/) || [])[1];
      const shown = Array.from(tr.querySelectorAll('[data-equipment-type]')).map((x) => x.getAttribute('data-equipment-type'));
      if (id && shown.length) modsOf.set(id, shown);
    });
    // Abrollbehälter und Anhänger stehen nicht als eigene Zeile, sondern nur als Bild mit ihrem Namen
    // in der Zeile des WLF bzw. Zugfahrzeugs (z. B. AB-Gefahrgut auf dem WLF): über den Namen zuordnen
    const byCaption = new Map((Array.isArray(vehicles) ? vehicles : []).map((v) => [String(v.caption || '').trim(), String(v.id)]));
    document.querySelectorAll('#mission_vehicle_driving tbody tr img[title]').forEach((im) => {
      const id = byCaption.get(String(im.getAttribute('title') || '').trim());
      if (id && !ids.includes(id)) ids.push(id);
    });
    const rep = parseReplace(S.replace);
    const rest = list.map((r) => { const t = findReplace(rep, r.label) || typesForLabel(r.label); return Object.assign({}, r, { types: t && t.length ? t.map(String) : null }); });
    const used = [];
    [...new Set(ids)].forEach((id) => {
      const t = typeOf.get(String(id));
      if (t == null) return;
      // Ein Fahrzeug zählt im Spiel für jede Anforderung, die es erfüllt (z. B. FuStW (DGL) für DGL und FuStW,
      // HLF für Löschfahrzeug und Rüstwagen)
      const hits = rest.filter((r) => r.n > 0 && r.types && r.types.includes(t));
      hits.forEach((r) => { r.n -= 1; });
      if (hits.length) used.push(LSS_TYPES[t] || ('Typ ' + t));
      // Rollcontainer an Bord zählen für ihre Anforderung (je Modul eins)
      (modsOf.get(String(id)) || []).forEach((m) => {
        const r = rest.find((x) => x.n > 0 && !hits.includes(x) && MODULES[m] && MODULES[m].test(x.label));
        if (!r) return;
        r.n -= 1; used.push('Rollcontainer ' + r.label + ' (' + (LSS_TYPES[t] || 'Typ ' + t) + ')');
      });
    });
    if (used.length) {
      const cnt = {}; used.forEach((u) => { cnt[u] = (cnt[u] || 0) + 1; });
      plan.replaced = (plan.replaced || []).concat('auf Anfahrt: ' + Object.entries(cnt).map(([k, v]) => v + '× ' + k).join(', '));
    }
    rest.filter((r) => r.n <= 0 && list.find((x) => x.label === r.label)).forEach((r) => plan.skipped.push(list.find((x) => x.label === r.label).n + '× ' + r.label + ' (schon auf Anfahrt)'));
    return rest.filter((r) => r.n > 0).map(({ types, ...r }) => r);
  }

  function vehiclesAlreadyAssigned() {
    return document.querySelectorAll('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr').length;
  }
  function checkedCount() {
    return document.querySelectorAll('.vehicle_checkbox:checked').length;
  }

  /* ------------------------------------------------------------------ *
   * Plan erstellen: welche AAO wie oft
   * ------------------------------------------------------------------ */
  async function buildPlan(info) {
    const aaos = await loadAaos();
    const plan = { source: '', steps: [], unmapped: [], skipped: [], note: '' };
    const byId = (id) => aaos.find((a) => a.id === String(id)) || { id: String(id), caption: 'AAO ' + id, per: 1 };

    // 0) Laufender Einsatz (Fahrzeuge schon unterwegs oder vor Ort): nur nachalarmieren, was laut Spiel noch fehlt.
    //    Gemerkte Zuordnung und AAO mit Einsatznamen würden sonst die ganze Vorlage noch einmal auswählen.
    if (vehiclesAlreadyAssigned() > 0) {
      let reqs = null;
      try { reqs = await loadRequirements(info); } catch (e) { reqs = { req: [], water: 0 }; }
      const miss = S.useMissing ? parseMissing(reqs.req.map((r) => r.label)) : null;
      if (!miss || (!miss.list.length && !miss.water)) {
        plan.note = 'Es sind schon Fahrzeuge unterwegs oder vor Ort, und das Spiel meldet keine fehlenden Fahrzeuge. Nichts vorgewählt.';
        return plan;
      }
      plan.source = 'nachalarmieren: fehlende Fahrzeuge laut Einsatz';
      if (miss.unknown.length) plan.note = 'Nicht zugeordnet: ' + miss.unknown.join(', ');
      addNeedSteps(plan, miss.afterDriving ? miss.list : await subtractDriving(miss.list, plan), miss.afterDriving ? miss.water : waterLeft(miss.water), aaos);
      return plan;
    }

    // 1) Gemerkte Zuordnung für diese Einsatzart
    S = loadSettings();
    const lf = findLearned(info);
    const learned = lf && lf.entry;
    if (learned && learned.picks && Object.keys(learned.picks).length) {
      plan.source = 'gemerkte Zuordnung' + (lf.variant ? ' (gemerkt für Variante ' + lf.key + ', bitte prüfen)' : '');
      const fast = parseFastest(S.fastest, aaos);
      plan.caps = {}; plan.learnedPlan = true;
      // Höchstzahl DGL auch hier: so viele, wie die Einsatzart bzw. die Fehl-Meldung verlangt
      try {
        const reqs = await loadRequirements(info);
        const miss = vehiclesAlreadyAssigned() > 0 ? parseMissing(reqs.req.map((r) => r.label)) : null;
        const list = miss && miss.list.length ? miss.list : reqs.req;
        if (list && (list.length || reqs.req.length)) {
          CAP_TYPES.forEach((t) => {
            plan.caps[t] = list.filter((r) => { const ty = typesForLabel(r.label); return ty.length === 1 && ty[0] === t; }).reduce((m, r) => Math.max(m, r.n), 0);
          });
        }
      } catch (e) { /* ohne Anforderungen keine Höchstzahl */ }
      // Gemerkte AAO alarmieren genau ihre Fahrzeuge: jede DGL, die ein gemerkter Knopf fest mitbringt
      // (eigene DGL-AAO oder Gruppe wie „3xFuStW+DGL“), gilt immer, auch wenn der Einsatz keine verlangt.
      // Die Höchstzahl greift nur noch für Fahrzeuge, die der Assistent selbst aussucht.
      const learnedCap = {};
      Object.entries(learned.picks).forEach(([id, n]) => {
        const aao = byId(id);
        if (!aao) return;
        CAP_TYPES.forEach((t) => {
          let k = 0;
          for (const [key, v] of Object.entries(aao.entries || {})) {
            if (!(v > 0)) continue;
            const ty = key.startsWith('t:') ? key.slice(2).split(',') : CLASS_TYPES[key];
            if (ty && ty.length && ty.every((x) => String(x) === t)) k += Number(v);
          }
          if (k) learnedCap[t] = (learnedCap[t] || 0) + n * k;
        });
      });
      Object.entries(learnedCap).forEach(([t, n]) => { plan.caps[t] = Math.max(plan.caps[t] || 0, n); });
      Object.entries(learned.picks).forEach(([id, n]) => {
        const aao = byId(id);
        if (noRdOn() && aaoHasRd(aao)) { plan.skipped.push(aao.caption + ' (enthält Rettungsdienst)'); return; }
        const alt = S.learnedFastest !== false ? equivalentOpts(aao, fast, aaos) : null;
        if (alt) {
          const cnt = n * Math.max(1, aao.per || 1);
          plan.steps.push({ kind: 'fastest', learnedId: id, learnedN: n, n: cnt, opts: alt.opts, clicks: cnt,
            aao: { id: 'fast:learned:' + aao.id, caption: aao.caption + ' oder gleichwertig', base: aao.caption },
            label: 'gemerkt, schnellstes aus ' + alt.opts.length + ' Typen', how: 'gemerkt',
            title: alt.opts.map((o) => LSS_TYPES[o.type]).join(', ') });
        } else plan.steps.push({ aao, clicks: n, label: 'gemerkt', learnedId: id, learnedN: n });
      });
      // Zusätzlich gemerkte Anforderungen (aus „diese Variante zusätzlich“, ohne eigenen AAO-Knopf)
      if (!lf.variant && Array.isArray(learned.extra) && learned.extra.length) {
        const caps = plan.caps;
        plan.extraNeeds = learned.extra.map((r) => ({ label: r.label, n: r.n }));
        addExtraSteps(plan, plan.extraNeeds, 0, aaos, 'gemerkt: ');
        plan.caps = caps;
      }
      // Gemerkt nur für eine andere Variante: mit den Anforderungen genau dieser Variante abgleichen
      plan.learnedKey = lf.key; plan.learnedVariant = !!lf.variant;
      if (lf.variant) plan.variantInfo = { loaded: lf.key, more: [], less: [], water: 0 };
      if (lf.variant) {
        try {
          const url = helpUrlOf(lf.key);
          const mine = await loadRequirements(info);
          const other = url ? await loadRequirements({ key: lf.key, helpUrl: url, name: info.name }) : null;
          if (other && mine) {
            const nOf = (list, label) => (list.find((r) => r.label === label) || { n: 0 }).n;
            const more = mine.req.filter((r) => !(r.chance != null && r.chance < 100 && r.chance < S.chanceMin))
              .map((r) => Object.assign({}, r, { n: r.n - nOf(other.req, r.label) })).filter((r) => r.n > 0);
            const less = other.req.map((r) => ({ label: r.label, n: r.n - nOf(mine.req, r.label) })).filter((r) => r.n > 0);
            const water = Math.max(0, (mine.water || 0) - (other.water || 0));
            if (more.length || water) {
              const caps = plan.caps;
              plan.extraNeeds = more.map((r) => ({ label: r.label, n: r.n }));
              addExtraSteps(plan, plan.extraNeeds, water, aaos, 'diese Variante zusätzlich: ');
              plan.caps = caps;
            }
            plan.variantInfo = { loaded: lf.key, more, less, water, checked: true };
          }
        } catch (e) { /* ohne Anforderungen kein Abgleich */ }
      }
      return plan;
    }
    if (S.onlyLearned) {
      plan.source = 'nur gemerkte Einsatzarten';
      plan.note = 'Für diese Einsatzart ist noch nichts gemerkt. Klick die passenden AAO-Knöpfe selbst und dann „Für diese Einsatzart merken“.';
      return plan;
    }
    const reqs = await loadRequirements(info);
    const name = reqs.name || info.name;

    // 2) AAO, die genau so heißt wie der Einsatz
    if (S.useNameAao && name) {
      const same = aaos.find((a) => !a.single && nameKey(a.caption) === nameKey(name)) || aaos.find((a) => nameKey(a.caption) === nameKey(name));
      if (same && noRdOn() && aaoHasRd(same)) plan.note = 'AAO „' + same.caption + '“ enthält Rettungsdienst und wird deshalb nicht benutzt.';
      else if (same) { plan.source = 'AAO „' + same.caption + '“ (gleicher Name wie der Einsatz)'; plan.steps.push({ aao: same, clicks: 1, label: name }); return plan; }
    }

    // 3) Aus den Anforderungen der Einsatzart (neuer Einsatz, noch kein Fahrzeug unterwegs)
    let need = null; let water = 0;
    {
      plan.source = 'Anforderungen der Einsatzart';
      need = []; water = reqs.water || 0;
      reqs.req.forEach((r) => {
        if (r.chance != null && r.chance < 100 && r.chance < S.chanceMin) plan.skipped.push(r.label + ' (nur ' + r.chance + ' % wahrscheinlich)');
        else need.push(r);
      });
    }
    addNeedSteps(plan, need, water, aaos);
    return plan;
  }

  // Benötigte Fahrzeuge -> Schritte (Regeln „schnellstes Fahrzeug“, Gruppen-Knöpfe, Einzel-AAO, Wasser)
  // Anforderungen, die nur ein bestimmter Fahrzeugtyp erfüllt. Viele AAO enthalten mehrere Typen
  // (z. B. „FuStW“ = FuStW oder FuStW (AP)); dann würde das Spiel evtl. den falschen schicken.
  // Ohne eigene Zuordnung wird hier direkt das schnellste freie Fahrzeug genau dieses Typs angehakt.
  // Anforderungen einzeln einplanen und jeden Schritt seiner Anforderung zuordnen (für − + ✕ im Alarmfenster)
  function addExtraSteps(plan, list, water, aaos, prefix) {
    // Gemerkte AAO bleiben wie gemerkt: Die Ergänzung darf nicht festlegen, welche Typen „gebraucht“ werden,
    // sonst würden Anhänger der gemerkten Gruppen (Anh SwPu, Anh TeSi, Anh SchlB …) wieder abgewählt
    const keep = { neededTypes: plan.neededTypes, tractorNeed: plan.tractorNeed };
    list.forEach((r, i) => {
      const before = plan.steps.length;
      addNeedSteps(plan, [r], i === 0 ? water : 0, aaos);
      plan.steps.slice(before).forEach((st) => { st.label = prefix + st.label; st.extraLabel = r.label; st.extraN = r.n; });
    });
    plan.neededTypes = keep.neededTypes; plan.tractorNeed = keep.tractorNeed;
  }
  const EXACT_TYPES = { 'Funkstreifenwagen': ['32'] };
  // Typen, von denen nie mehr vorgewählt wird, als der Einsatz ausdrücklich verlangt; Ersatz dafür: FuStW
  const CAP_TYPES = ['103'];
  const CAP_REFILL = { '103': ['32', '184'] };
  function addNeedSteps(plan, need, water, aaos) {
    // Alle Fahrzeugtypen, die der Einsatz braucht. Damit nimmt das Script Anhänger wieder heraus, die ein
    // Gruppen-Knopf mitbringt, die aber nicht gebraucht werden (z. B. Anh DLE aus „THW BrR Zg“, wenn nur
    // BRmG R fehlt): Ihr Zugfahrzeug würde sonst als zusätzliches LKW K 9 o. Ä. mitfahren.
    const needTypes = new Set(); let allKnown = true;
    need.forEach((r) => { const t = typesForLabel(r.label); if (!t.length) allKnown = false; t.forEach((x) => needTypes.add(x)); });
    plan.neededTypes = allKnown ? needTypes : null;
    // Wie viele Zugfahrzeug-Typen (LKW K 9) höchstens gebraucht werden; Zugfahrzeuge der Anhänger zählen mit
    plan.tractorNeed = {};
    Object.values(TRACTOR_OF).forEach((tt) => {
      plan.tractorNeed[tt] = need.filter((r) => typesForLabel(r.label).includes(tt)).reduce((m, r) => Math.max(m, r.n), 0);
    });
    // Höchstzahl für knappe Sonderfahrzeuge (FuStW (DGL)): nie mehr als die eigene Anforderung verlangt
    plan.caps = {};
    CAP_TYPES.forEach((t) => {
      plan.caps[t] = need.filter((r) => { const ty = typesForLabel(r.label); return ty.length === 1 && ty[0] === t; }).reduce((m, r) => Math.max(m, r.n), 0);
    });
    need = applyReplacements(need, plan);
    const fast = Object.assign({}, parseFastest(S.fastest, aaos));
    Object.entries(EXACT_TYPES).forEach(([label, types]) => {
      if (!findRule(fast, label) && !(S.map[label] && S.map[label].aao)) fast[label] = types.map((type) => ({ type, aaoName: '' }));
    });
    // Hubschrauber mit Winde: ein RTH ohne Winde zählt nicht. Ohne AAO der Klasse „Beliebiger Hubschrauber mit Winde“
    // (auch wenn unter Zuordnung z. B. „RTH“ eingetragen ist) direkt das schnellste Fahrzeug mit Winde nehmen
    // (Liste „Ersatzfahrzeuge“: RTH Winde, Polizeihubschrauber mit verbauter Winde …).
    const WINCH = 'Hubschrauber mit Winde';
    if (need.some((r) => norm(r.label) === norm(WINCH)) && !findRule(fast, WINCH)) {
      const mm = S.map[WINCH] && S.map[WINCH].aao ? aaos.find((a) => a.id === String(S.map[WINCH].aao)) : null;
      const liftAao = mm && (mm.single === 'lift' || (mm.entries || {}).lift > 0);
      const wt = typesForLabel(WINCH).filter((t) => t !== '31');
      const autoLift = !mm && aaos.some((a) => a.single === 'lift');
      if (!liftAao && !autoLift && wt.length) fast[WINCH] = wt.map((type) => ({ type, aaoName: '' }));
    }
    // Fahrzeugklassen, die die gewählten AAO schon mitbringen (z. B. „ZBoot“ = Boot + TKW/GW-Taucher)
    const supply = {};
    const addSupply = (aao, clicks) => Object.entries(aao.entries || {}).forEach(([k, v]) => {
      if (Number(v) > 0 && !NON_VEHICLE_KEYS.test(k)) supply[k] = (supply[k] || 0) + Number(v) * clicks;
      // BRmG R bringt sein LKW K 9 als Zugfahrzeug mit
      if (Number(v) > 0 && (k === 'thw_brmg_r' || k === 't:43')) supply.thw_lkw = (supply.thw_lkw || 0) + Number(v) * clicks;
    });
    // Ersatzfahrzeuge aus den Regeln „schnellstes Fahrzeug“ (z. B. Rüstwagen: RW, HLF, GKW) zählen ebenfalls:
    // je Ersatztyp der Fahrzeugtyp selbst und die Klasse einer gleichnamigen Einzel-AAO („GKW“ -> gkw)
    const substKeys = (label) => {
      const rule = findRule(fast, label);
      const repTypes = findReplace(parseReplace(S.replace), label) || [];
      if (!rule && !repTypes.length) return [];
      const keys = new Set();
      const addType = (type) => {
        keys.add('t:' + type);
        const single = aaos.find((a) => a.single && !/^t:/.test(a.single) && nameKey(a.caption) === norm(LSS_TYPES[type]));
        if (single) keys.add(single.single);
      };
      const credited = (plan.credited || {})[label] || new Set();
      (rule || []).forEach((o) => { if (o.type != null && !credited.has(String(o.type))) addType(o.type); });
      repTypes.filter((t) => !credited.has(String(t))).forEach(addType);
      (CLASS_MAP[label] || []).forEach((k) => keys.delete(k));
      return [...keys];
    };
    const covered = (label) => (CLASS_MAP[label] || []).reduce((n, k) => Math.max(n, supply[k] || 0), 0) +
      substKeys(label).reduce((n, k) => n + (supply[k] || 0), 0);
    // Gruppen-AAO zuerst einplanen, damit ihre Mitfahrer bei den übrigen Anforderungen angerechnet werden
    const mapped = need.map((r, i) => ({ r, i, m: findRule(fast, r.label) ? null : resolveMapping(r.label, aaos, r.n) }));
    const isGroup = (x) => x.m && !x.m.aao.single && Object.keys(x.m.aao.entries || {}).length > 1;
    mapped.sort((a, b) => (isGroup(b) - isGroup(a)) || (a.i - b.i));
    mapped.forEach(({ r: r0, m: pre }) => {
      let r = r0;
      if (noRdOn() && isRdLabel(r.label)) { plan.skipped.push(r.n + '× ' + r.label + ' (Rettungsdienst)'); return; }
      const rule = findRule(fast, r.label);
      if (rule) {
        // Bringt eine schon geplante AAO ein passendes Ersatzfahrzeug mit (z. B. GKW im THW-Zug), zählt es mit
        const haveR = covered(r.label);
        if (haveR >= r.n) { plan.skipped.push(r.n + '× ' + r.label + ' (kommt schon mit einer anderen AAO mit)'); return; }
        r = Object.assign({}, r, { n: r.n - haveR });
        const opts = rule.map((o) => Object.assign({}, o, { aao: o.aaoName ? aaos.find((a) => nameKey(a.caption) === nameKey(o.aaoName)) || null : null }));
        plan.steps.push({ kind: 'fastest', n: r.n, opts, clicks: r.n, aao: { id: 'fast:' + r.label, caption: opts.map((o) => LSS_TYPES[o.type]).join('/') + ' (schnellste)' }, label: r.n + '× ' + r.label, how: 'Regel' });
        return;
      }
      const m = pre;
      if (!m) { plan.unmapped.push(r.n + '× ' + r.label); return; }
      const ex = plan.steps.find((s) => s.aao.id === m.aao.id);
      if (ex) { // gleiche AAO für mehrere Anforderungen: nicht doppelt
        const more = Math.ceil(r.n / m.per) - ex.clicks;
        if (more > 0) { ex.clicks += more; addSupply(m.aao, more); }
        ex.label += ', ' + r.label;
        ex.req = null; // mehrere Anforderungen auf einem Knopf: fest klicken
        return;
      }
      const have = covered(r.label);
      if (have >= r.n) { plan.skipped.push(r.n + '× ' + r.label + ' (kommt schon mit einer anderen AAO mit)'); return; }
      // Einzel-AAO mit Fahrzeugklasse: schnellstes gleichwertiges Fahrzeug laut „Ersatzfahrzeuge“ (z. B. TM 50 für DLK)
      if (S.learnedFastest !== false && m.aao.single && !/^(t|c):/.test(m.aao.single)) {
        const st = substTypes(r.label);
        if (st.length > 1) {
          const nn = r.n - have;
          plan.steps.push({ kind: 'fastest', n: nn, clicks: nn, opts: st.map((type) => ({ type, aaoName: '', aao: null })),
            aao: { id: 'fast:sub:' + r.label, caption: m.aao.caption + ' oder gleichwertig', base: m.aao.caption },
            label: nn + '× ' + r.label + (have ? ' (' + have + ' kommen schon mit)' : '') + ', schnellstes aus ' + st.length + ' Typen',
            title: st.map((t) => LSS_TYPES[t]).join(', '), how: 'Ersatzliste',
            // beim Klicken mitzählen, was schon angehakt ist (z. B. HLF Schiene aus „Schiene“ zählt als LF)
            // ohne Typen, die schon über eine engere Anforderung angerechnet sind (sonst doppelt abgezogen)
            subst: { n: r.n, types: (findReplace(parseReplace(S.replace), r.label) || st).map(String).filter((t) => !((plan.credited || {})[r.label] || new Set()).has(t)) } });
          return;
        }
      }
      const clicks = Math.ceil((r.n - have) / m.per);
      // Einzel-AAO: beim Klicken mitzählen, was schon angehakt ist (auch durch andere AAO, z. B. HLF Schiene als LF)
      const reqTypes = m.aao.single ? findReplace(parseReplace(S.replace), r.label) : null;
      plan.steps.push({ aao: m.aao, clicks, label: (r.n - have) + '× ' + r.label + (have ? ' (' + have + ' kommen schon mit)' : ''), how: m.how,
        req: reqTypes ? { label: r.label, n: r.n, types: reqTypes.map(String).filter((t) => !((plan.credited || {})[r.label] || new Set()).has(t)) } : null });
      addSupply(m.aao, clicks);
    });
    if (water > 0) {
      const w = resolveWater(water, aaos);
      if (w) plan.steps.push({ aao: w.aao, clicks: w.clicks, water, label: water.toLocaleString('de-DE') + ' l Wasser', how: 'erkannt' });
      else plan.unmapped.push(water.toLocaleString('de-DE') + ' l Wasser');
    }
  }

  // Extra-Knopf: fehlende Fahrzeuge laut Einsatzfenster; ohne Meldung die Anforderungen der Einsatzart
  async function buildMissingPlan(info) {
    const aaos = await loadAaos();
    const plan = { source: '', steps: [], unmapped: [], skipped: [], note: '' };
    let reqs = null;
    try { reqs = await loadRequirements(info); } catch (e) { reqs = { req: [], water: 0 }; }
    const miss = parseMissing(reqs.req.map((r) => r.label));
    let need; let water;
    if (miss && (miss.list.length || miss.water)) {
      plan.source = 'fehlende Fahrzeuge laut Einsatzfenster';
      need = miss.afterDriving ? miss.list : await subtractDriving(miss.list, plan); water = miss.afterDriving ? miss.water : waterLeft(miss.water);
      if (miss.unknown.length) plan.note = 'Nicht zugeordnet: ' + miss.unknown.join(', ');
    } else if (vehiclesAlreadyAssigned() > 0) {
      // Laufender Einsatz ohne Fehl-Meldung: nichts doppelt schicken
      plan.source = 'fehlende Fahrzeuge laut Einsatzfenster';
      plan.note = 'Es sind schon Fahrzeuge unterwegs oder vor Ort, und das Spiel meldet keine fehlenden Fahrzeuge. Nichts vorgewählt.';
      return plan;
    } else {
      plan.source = 'Anforderungen der Einsatzart (das Spiel meldet keine fehlenden Fahrzeuge)';
      need = []; water = reqs.water || 0;
      reqs.req.forEach((r) => {
        if (r.chance != null && r.chance < 100 && r.chance < S.chanceMin) plan.skipped.push(r.label + ' (nur ' + r.chance + ' % wahrscheinlich)');
        else need.push(r);
      });
    }
    addNeedSteps(plan, need, water, aaos);
    return plan;
  }

  const loadMoreBtn = () => Array.from(document.querySelectorAll('.missing_vehicles_load, #mission_vehicle_load_more, a[href*="load_all"]')).find((b) => b.offsetParent !== null || b.getClientRects().length);
  const hasLoadMore = () => !!loadMoreBtn();
  // Einmal „Fahrzeuge nachladen“ klicken und warten, bis neue Fahrzeuge da sind. false = nichts mehr zum Nachladen
  async function loadMoreOnce() {
    const btn = loadMoreBtn();
    if (!btn) return false;
    const before = document.querySelectorAll('.vehicle_checkbox').length;
    btn.click();
    for (let t = 0; t < 30; t++) { await sleep(200); if (document.querySelectorAll('.vehicle_checkbox').length !== before) break; }
    return true;
  }

  const vehCount = (aao) => {
    const veh = Object.entries(aao.entries || {}).filter(([k, v]) => v > 0 && !NON_VEHICLE_KEYS.test(k));
    if (!veh.length || veh.some(([k]) => /_and_/.test(k))) return null;
    return veh.reduce((n, [, v]) => n + v, 0);
  };
  const checkedIds = () => new Set(Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).map((c) => c.value || c.id));
  let UNIT_SEQ = 0;
  // Laufende Anfragen des Spiels zählen. Beim Klick auf eine AAO mit Rollcontainer (z. B. „GW-A“ → AB-L mit
  // Modul Atemschutz) fragt das Spiel erst /vehicles/ID/aao_settings ab und hakt das Fahrzeug knapp 1 s später an.
  let PENDING = 0; let MOD_GAIN = 0;
  (() => {
    const pw = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    try {
      const X = pw.XMLHttpRequest && pw.XMLHttpRequest.prototype;
      if (X && !X.__laaHooked) {
        X.__laaHooked = true;
        const open = X.open; const send = X.send;
        X.open = function (m, u) { this.__laaUrl = String(u || ''); return open.apply(this, arguments); };
        X.send = function () {
          if (/\/vehicles\/\d+\/aao|aao_settings|equipment/i.test(this.__laaUrl || '')) {
            PENDING++;
            let done = false;
            const fin = () => { if (!done) { done = true; PENDING = Math.max(0, PENDING - 1); } };
            this.addEventListener('loadend', fin);
            setTimeout(fin, 5000);
          }
          return send.apply(this, arguments);
        };
      }
    } catch (e) { /* ohne Zählung */ }
  })();
  async function waitRequests(max) {
    const pw = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    const t0 = Date.now();
    await sleep(30);
    while (Date.now() - t0 < (max || 3000) && PENDING > 0) await sleep(50);
  }
  const clickAao = async (id) => {
    const btn = document.getElementById('aao_' + id);
    if (!btn) return false;
    const pre = new Set(document.querySelectorAll('.vehicle_checkbox:checked'));
    // Schlüssel des Knopfs (gwoel="1" …): Die Fahrzeug-Checkboxen tragen dieselben Attribute, auch für aufgeladene Module
    // Nur bei „Weist Ausrüstung automatisch zu“: Sonst trägt z. B. ein Boot samt Zugfahrzeug mehrere Merkmale,
    // und ein fehlendes zweites Boot sähe wie „erfüllt“ aus (dann würde nicht nachgeladen)
    const modAao = Number(btn.getAttribute('equipment_mode')) > 0;
    const keys = !modAao ? [] : Array.from(btn.attributes).filter((a) => /^\d+$/.test(a.value) && Number(a.value) > 0 && !/^(id|class|href|style|title|tabindex|reset|all_ok|equipment_mode|custom|vehicle_type_ids|.*amount.*|.*pump_value.*|police_horse_count|data-.*|aria-.*)$/i.test(a.name)).map((a) => a.name);
    const keySum = () => Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).reduce((n, c) => n + keys.reduce((m, k) => m + (Number(c.getAttribute(k)) || 0), 0), 0);
    const sum0 = keys.length ? keySum() : 0;
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await sleep(120);
    await waitRequests(3000);
    // Modul auf ein schon angehaktes Fahrzeug geladen (AB-L mit Öl bekommt Höhenrettung dazu): erfüllt, ohne neuen Haken
    if (keys.length) {
      const added = Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => !pre.has(c)).length;
      const gain = keySum() - sum0;
      if (gain > added) MOD_GAIN += gain - added;
    }
    // Was dieser eine Klick angehakt hat, gehört zusammen (z. B. THW-Zug, SEG BT): bei der Höchstzahl je Alarm
    // nur gemeinsam zurückstellen
    const unit = 'aao' + id + ':' + (++UNIT_SEQ);
    document.querySelectorAll('.vehicle_checkbox:checked').forEach((c) => { if (!pre.has(c) && !c.__laaUnit) { c.__laaUnit = unit; c.__laaUnitAao = id; } });
    return true;
  };
  // Freie Fahrzeuge der Typen, schnellstes zuerst (Liste im Spiel ist nach Zeit sortiert; sortvalue falls vorhanden)
  function fastestFree(types) {
    const set = new Set(types.map(String));
    return Array.from(document.querySelectorAll('.vehicle_checkbox')).map((c, i) => {
      const sv = Number((document.getElementById('vehicle_sort_' + c.value) || { getAttribute: () => null }).getAttribute('sortvalue'));
      return { c, t: Number.isFinite(sv) && sv > 0 ? sv : 1e9 + i };
    }).filter((x) => !x.c.checked && !x.c.disabled && set.has(String(x.c.getAttribute('vehicle_type_id'))))
      .sort((a, b) => a.t - b.t).map((x) => x.c);
  }

  // Wartet, bis sich die Fahrzeugliste und die Haken nicht mehr ändern (max. ca. 4 s)
  async function settle() {
    await waitRequests(4000);
    let last = ''; let stable = 0;
    for (let i = 0; i < 20 && stable < 3; i++) {
      await sleep(200);
      const now = document.querySelectorAll('.vehicle_checkbox').length + '/' + document.querySelectorAll('.vehicle_checkbox:checked').length;
      stable = now === last ? stable + 1 : 0; last = now;
    }
  }

  // Klickt den Plan ab. Rückgabe: erwartete Anzahl Fahrzeuge (null = nicht abschätzbar)
  // Angehakte Fahrzeuge, die eine Anforderung erfüllen (nach Typ)
  // Zugfahrzeuge angehakter Anhänger (z. B. LKW K 9 des BRmG R) zählen mit, wenn sie nicht selbst angehakt sind
  // label: Anforderung; dann zählen auch Rollcontainer-Module an anderen Fahrzeugen (AB-L mit Öl und Höhenrettung = 2)
  const selectedOfTypes = (types, label) => {
    const checked = Array.from(document.querySelectorAll('.vehicle_checkbox:checked'));
    const ids = new Set(checked.map((c) => String(c.value)));
    let n = checked.filter((c) => types.includes(String(c.getAttribute('vehicle_type_id'))) ||
      (label && checkboxMods(c).some((m) => MODULES[m] && MODULES[m].test(label)))).length;
    checked.forEach((c) => {
      const tr = TRACTOR_OF[String(c.getAttribute('vehicle_type_id'))];
      const tv = c.getAttribute('tractive_vehicle_id');
      if (tr && types.includes(tr) && !(tv && ids.has(String(tv)))) n++;
    });
    return n;
  };
  // Angehakte FuStW (nie FuStW (DGL)) durch schnellere Polizeimotorräder/Zivilstreifenwagen ersetzen,
  // höchstens so viele, wie der Einsatz erlaubt (abzüglich der schon angehakten, auf Anfahrt oder vor Ort)
  const POLICE_FUSTW = ['32', '184'];
  async function swapPolice(plan, before) {
    plan.policeSwapped = null;
    if (S.policeSwap === false) return;
    const info = missionTypeInfo();
    if (!info) return;
    let reqs;
    try { reqs = await loadRequirements(info); } catch (e) { return; }
    const pol = reqs && reqs.police;
    if (!pol || (!pol.moto && !pol.civil)) return;
    const ticked = () => Array.from(document.querySelectorAll('.vehicle_checkbox:checked'));
    const typeOfC = (c) => String(c.getAttribute('vehicle_type_id'));
    const fustwNeed = (reqs.req.find((r) => r.label === 'Funkstreifenwagen') || { n: 0 }).n;
    const capOf = (n) => (n < 0 ? Math.max(fustwNeed, ticked().filter((c) => POLICE_FUSTW.includes(typeOfC(c))).length) : n);
    const left = { '95': capOf(pol.moto), '98': capOf(pol.civil) };
    // schon angehakt
    ticked().forEach((c) => { const t = typeOfC(c); if (left[t] != null) left[t]--; });
    // schon auf Anfahrt oder vor Ort
    const ids = Array.from(document.querySelectorAll('#mission_vehicle_driving tbody tr a[href*="/vehicles/"], #mission_vehicle_at_mission tbody tr a[href*="/vehicles/"]'))
      .map((a) => ((a.getAttribute('href') || '').match(/\/vehicles\/(\d+)/) || [])[1]).filter(Boolean);
    if (ids.length) {
      try {
        const vehicles = await lssJson('/api/vehicles');
        const typeOf = new Map((Array.isArray(vehicles) ? vehicles : []).map((v) => [String(v.id), String(v.vehicle_type)]));
        [...new Set(ids)].forEach((id) => { const t = typeOf.get(id); if (left[t] != null) left[t]--; });
      } catch (e) { return; }
    }
    const sortOf = (c, i) => { const sv = Number((document.getElementById('vehicle_sort_' + c.value) || { getAttribute: () => null }).getAttribute('sortvalue')); return Number.isFinite(sv) && sv > 0 ? sv : 1e9 + i; };
    const done = { '95': 0, '98': 0 };
    for (let guard = 0; guard < 30; guard++) {
      const allowed = Object.keys(left).filter((t) => left[t] > 0);
      if (!allowed.length) break;
      // langsamster vom Assistenten angehakter FuStW
      const all = Array.from(document.querySelectorAll('.vehicle_checkbox'));
      const mine = all.map((c, i) => ({ c, t: sortOf(c, i) })).filter((x) => x.c.checked && !before.has(x.c.value || x.c.id) && POLICE_FUSTW.includes(typeOfC(x.c))).sort((a, b) => b.t - a.t);
      const cand = all.map((c, i) => ({ c, t: sortOf(c, i) })).filter((x) => !x.c.checked && !x.c.disabled && allowed.includes(typeOfC(x.c))).sort((a, b) => a.t - b.t);
      if (!mine.length || !cand.length || !(cand[0].t < mine[0].t)) break;
      const ty = typeOfC(cand[0].c);
      cand[0].c.click();
      await sleep(60);
      if (!cand[0].c.checked) { left[ty] = 0; continue; } // Spiel nimmt den Haken nicht an
      mine[0].c.click();
      await sleep(60);
      left[ty]--; done[ty]++;
    }
    const txt = Object.keys(done).filter((t) => done[t]).map((t) => done[t] + '× ' + LSS_TYPES[t]);
    if (txt.length) plan.policeSwapped = txt.join(' und ') + ' statt FuStW (schneller, vom Einsatz erlaubt)';
  }
  // Überzählige DGL u. Ä. abwählen und, wo sie als FuStW gezählt hätten, durch das schnellste freie FuStW ersetzen
  async function enforceCaps(plan, before) {
    if (!plan.caps) return;
    for (const t of Object.keys(plan.caps)) {
      const cap = plan.caps[t];
      const sel = Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => String(c.getAttribute('vehicle_type_id')) === t);
      let surplus = sel.length - cap;
      if (surplus <= 0) continue;
      // zuletzt gelistete (langsamere) zuerst abwählen, eigene Haken von vorher nicht anfassen
      const removable = sel.filter((c) => !before.has(c.value || c.id)).reverse();
      let removed = 0;
      for (const c of removable) { if (surplus <= 0) break; c.click(); surplus--; removed++; }
      if (!removed) continue;
      await sleep(100);
      // Zählten sie für eine breitere Anforderung (Funkstreifenwagen), dort durch FuStW ersetzen
      const broad = plan.learnedPlan || (plan.steps || []).some((st) => (st.req && st.req.types.includes(t)) || st.kind === 'fastest');
      let refilled = 0;
      if (broad) {
        for (let i = 0; i < removed; i++) {
          const free = fastestFree(CAP_REFILL[t] || []);
          if (!free.length) break;
          free[0].click(); refilled++;
          await sleep(60);
        }
      }
      plan.capped = plan.capped || [];
      plan.capped.push(removed + '× ' + LSS_TYPES[t] + ' abgewählt (nur ' + cap + ' benötigt)' + (refilled ? ', dafür ' + refilled + '× ' + LSS_TYPES[CAP_REFILL[t][0]] : ''));
    }
  }
  // Nicht benötigte Anhänger, die ein Gruppen-Knopf mitgebracht hat, wieder abwählen. Rückgabe: Anzahl
  async function trimTrailers(plan, before) {
    if (!plan.neededTypes) return 0;
    const extra = Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => {
      const t = String(c.getAttribute('vehicle_type_id'));
      return !before.has(c.value || c.id) && isTrailerType(t) && !plan.neededTypes.has(t);
    });
    extra.forEach((c) => {
      c.click();
      const name = LSS_TYPES[String(c.getAttribute('vehicle_type_id'))] || 'Anhänger';
      plan.trimmed = plan.trimmed || {};
      plan.trimmed[name] = (plan.trimmed[name] || 0) + 1;
    });
    if (extra.length) await sleep(150);
    // Zu viele Zugfahrzeug-Typen (z. B. LKW K 9 im Gruppen-Knopf zusätzlich zum LKW K 9 des BRmG R): Überzählige abwählen
    let more = 0;
    for (const tt of [...new Set(Object.values(TRACTOR_OF))]) {
      const lim = (plan.tractorNeed || {})[tt];
      if (lim == null) continue;
      // nur, wenn ein angehakter Anhänger dieses Zugfahrzeug schon mitbringt
      if (!Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).some((c) => TRACTOR_OF[String(c.getAttribute('vehicle_type_id'))] === tt)) continue;
      let surplus = selectedOfTypes([tt]) - lim;
      if (surplus <= 0) continue;
      const checked = Array.from(document.querySelectorAll('.vehicle_checkbox:checked'));
      const pulling = new Set(checked.map((c) => c.getAttribute('tractive_vehicle_id')).filter(Boolean).map(String));
      for (const c of checked.slice().reverse()) {
        if (surplus <= 0) break;
        if (String(c.getAttribute('vehicle_type_id')) !== tt || before.has(c.value || c.id) || pulling.has(String(c.value))) continue;
        c.click(); surplus--; more++;
        const name = LSS_TYPES[tt];
        plan.trimmed = plan.trimmed || {};
        plan.trimmed[name] = (plan.trimmed[name] || 0) + 1;
      }
    }
    if (more) await sleep(150);
    return extra.length + more;
  }

  // Regeln „AAO ersetzen“: „RTH: RTHI“ = statt „RTH“ darf „RTHI“ geklickt werden, wenn dessen schnellstes freies
  // Fahrzeug schneller ist. Nur in diese Richtung. Fahrzeugtypen einer AAO: feste Typen, sonst bekannte Klassen.
  const CLASS_TYPES = { rth_only: ['31', '157'], hlf_or_rw_and_lf: ['30', '90', '163'] };
  // Weitere Schlüssel aus dem AAO-Editor (Fahrzeugtypen nach Namen)
  const MORE_KEYS = {
    tlf_only: /^(TLF|GTLF|PTLF)\b/, hlf_only: /^HLF (10|20)$/, ab_einsatzleitung_only: /^AB-Einsatzleitung$/, ab_ruest: /^AB-Rüst$/,
    ab_atemschutz_only: /^AB-Atemschutz$/, gw_atemschutz_only: /^GW-A$/, ab_oel_only: /^AB-Öl$/, gw_oel_only: /^GW-Öl$/,
    gwl2wasser_only: /^(GW-L2-Wasser|SW .*|SW-KatS)$/, abl2wasser_only: /^AB-Schlauch$/, gwl2wasser_all: /^(GW-L2-Wasser|SW .*|SW-KatS|AB-Schlauch|Anh Schlauch)$/,
    ab_gefahrgut_only: /^AB-Gefahrgut$/, only_ab_dekon_p: /^AB-Dekon-P$/, mtw: /^MTW$/, pump: /^(Anh SwPu|Anh 7)$/,
    water_carrier: /^(Tankwagen|Kleintankwagen|AB-Tank|GTLF)$/, ktw: /^KTW$/, ktw_or_rtw: /^(KTW|RTW)$/, ktw_or_rtw_2: /^(KTW|RTW|ITW)$/,
    nef_only: /^NEF$/, naw: /^(NAW|ITW)$/, grtw0: /^GRTW$/, grtw1: /^GRTW$/, rescue_dogs_seg: /^Rettungshundefahrzeug$/,
    mountain_height_rescue: /^(Anh Höhenrettung \(Bergrettung\)|GW-Höhenrettung \(Bergrettung\))$/, helicopter_bucket: /^Außenlastbehälter/,
    police_car_or_service_group_leader: /^FuStW( \(DGL\))?$/, thw_mlw5: /^MLW 5$/, thw_tauchkraftwagen: /^Tauchkraftwagen$/,
    thw_anh_mzab: /^Anh MzAB$/, thw_anh_schlb: /^Anh SchlB$/, thw_anh_mzb: /^Anh MzB$/, thw_lkw_7_lkr_19_tm: /^LKW 7 Lkr 19 tm$/,
    gw_wasserrettung: /^GW-Wasserrettung$/, mzb: /^MZB$/,
    // Kombi-Bedingungen ohne eigenes Attribut an der Checkbox: nach Typ (NAW/ITW, sonst RTW mit NEF bzw. RTH)
    naw_or_rtw_and_nef: /^(NAW|ITW|RTW)$/, naw_or_rtw_and_nef_or_rth: /^(NAW|ITW|RTW)$/
  };
  Object.entries(MORE_KEYS).forEach(([k, re]) => { if (!CLASS_TYPES[k]) CLASS_TYPES[k] = Object.keys(LSS_TYPES).filter((t) => re.test(LSS_TYPES[t])); });
  function aaoTypes(aao) {
    const out = new Set();
    for (const [k, v] of Object.entries(aao.entries || {})) {
      if (!(v > 0) || NON_VEHICLE_KEYS.test(k)) continue;
      if (k.startsWith('t:')) { k.slice(2).split(',').forEach((t) => out.add(t)); continue; }
      const ty = CLASS_TYPES[k];
      if (!ty) return null; // Klasse unbekannt: nicht vergleichen
      ty.forEach((t) => out.add(t));
    }
    return out.size ? [...out] : null;
  }
  function parseSwap(text) {
    const out = {};
    String(text || '').split(/\n/).forEach((line) => {
      const m = line.replace(/#.*/, '').match(/^\s*(.+?)\s*:\s*(.+?)\s*$/);
      if (m) out[nameKey(m[1])] = m[2].split(',').map((x) => x.trim()).filter(Boolean);
    });
    return out;
  }
  const freeTime = (types) => {
    const set = new Set(types.map(String));
    let best = Infinity;
    Array.from(document.querySelectorAll('.vehicle_checkbox')).forEach((c, i) => {
      if (c.checked || c.disabled || !set.has(String(c.getAttribute('vehicle_type_id')))) return;
      const sv = Number((document.getElementById('vehicle_sort_' + c.value) || { getAttribute: () => null }).getAttribute('sortvalue'));
      const t = Number.isFinite(sv) && sv > 0 ? sv : 1e9 + i;
      if (t < best) best = t;
    });
    return best;
  };
  // Welche AAO für diesen Klick? Gibt die AAO zurück (Original oder schnellerer Ersatz)
  function chooseAao(aao) {
    if (!AAOS || !S.aaoSwap) return aao;
    const alts = parseSwap(S.aaoSwap)[nameKey(aao.caption)];
    if (!alts || !alts.length) return aao;
    const own = aaoTypes(aao);
    if (!own) return aao;
    let best = aao; let bestT = freeTime(own);
    alts.forEach((name) => {
      const a = AAOS.find((x) => nameKey(x.caption) === nameKey(name));
      if (!a || !document.getElementById('aao_' + a.id) || (noRdOn() && aaoHasRd(a))) return;
      const ty = aaoTypes(a);
      if (!ty) return;
      const t = freeTime(ty);
      if (t < bestT) { best = a; bestT = t; }
    });
    return best;
  }
  async function clickChosen(step) {
    const a = chooseAao(step.aao);
    if (a !== step.aao) { step.swapped = step.swapped || {}; step.swapped[a.caption] = (step.swapped[a.caption] || 0) + 1; }
    return clickAao(a.id);
  }

  const REFUSED = new WeakSet(); // Fahrzeuge, deren Haken das Spiel nicht angenommen hat
  async function clickPlan(plan) {
    let want = 0;
    const planAaoIds = new Set(plan.steps.filter((s) => s.kind !== 'fastest').map((s) => s.aao.id));
    const usedGroup = new Set();
    // Reihenfolge: zuerst feste Knöpfe (Gruppen, Wasser, gemerkte), dann „schnellstes Fahrzeug“,
    // zuletzt Einzel-AAO, die nur noch so oft klicken, wie danach wirklich fehlt
    // Wasser zuletzt: Die Fahrzeuge bringen selbst Wasser mit, und eine Wasser-AAO soll keine TLF-W o. Ä. wegnehmen
    const isWaterAao = (st) => st.water || (st.aao && st.aao.waterAny > 0 && !Object.entries(st.aao.entries || {}).some(([k, v]) => v > 0 && !NON_VEHICLE_KEYS.test(k)));
    const rank = (st) => (isWaterAao(st) ? 3 : st.subst ? 2 : st.kind === 'fastest' ? 1 : st.req ? 2 : 0);
    // Einzel-AAO: speziellere Anforderung zuerst (z. B. Bahnrettung vor Löschfahrzeugen, DGL vor FuStW)
    const spec = (st) => (st.req ? st.req.types.length : st.subst ? st.subst.types.length : 0);
    const ordered = plan.steps.map((st, i) => [st, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || spec(a[0]) - spec(b[0]) || a[1] - b[1]).map((x) => x[0]);
    for (const step of ordered) {
      step.swapped = null;
      // Wasser erst nach dem Nachladen: Die dann gefundenen Fahrzeuge (z. B. TLF-W) bringen selbst Wasser mit
      if (plan.deferWater && isWaterAao(step)) { step.deferred = true; continue; }
      if (step.req) {
        const per = Math.max(1, step.aao.per || 1);
        const start = selectedOfTypes(step.req.types, step.req.label);
        step.lastTotal = document.querySelectorAll('.vehicle_checkbox:checked').length;
        const need = Math.max(0, step.req.n - start);
        step.done = 0;
        want = want == null ? null : want + need;
        let have = start;
        for (let i = 0; i < Math.ceil(need / per) + 1 && have < step.req.n; i++) {
          if (!(await clickChosen(step))) { step.missing = true; break; }
          step.done++;
          const total = document.querySelectorAll('.vehicle_checkbox:checked').length;
          const now = selectedOfTypes(step.req.types, step.req.label);
          if (now <= have && total <= (step.lastTotal || 0)) break; // Klick hat nichts mehr angehakt
          step.lastTotal = total;
          have = now;
        }
        // Reicht die AAO nicht, den Rest mit anderen AAO auffüllen, deren Fahrzeuge die Anforderung ebenso erfüllen
        // (z. B. „W-GTLF“ für TLF-W, wenn „W-TLF“ keinen mehr findet)
        if (have < step.req.n) {
          const all = await loadAaos();
          const reqSet = new Set(step.req.types.map(String));
          const alts = all.filter((x) => x.id !== step.aao.id && /^\d+$/.test(x.id) && x.single && !(x.entries || {}).reset)
            .filter((x) => { const ty = aaoTypes(x); return ty && ty.length && ty.every((t) => reqSet.has(String(t))); });
          for (const alt of alts) {
            for (let i = 0; i < step.req.n && have < step.req.n; i++) {
              const t0 = document.querySelectorAll('.vehicle_checkbox:checked').length;
              if (!(await clickAao(alt.id))) break;
              const now = selectedOfTypes(step.req.types, step.req.label);
              if (now <= have && document.querySelectorAll('.vehicle_checkbox:checked').length <= t0) break;
              have = now;
              step.filled = step.filled || {}; step.filled[alt.caption] = (step.filled[alt.caption] || 0) + 1;
            }
            if (have >= step.req.n) break;
          }
        }
        if (start > 0) step.counted = start;
        continue;
      }
      if (step.kind === 'fastest') {
        step.picked = []; step.short = false;
        const cnt = step.subst ? Math.max(0, step.subst.n - selectedOfTypes(step.subst.types)) : step.n;
        for (let i = 0; i < cnt; i++) {
          // Knappe Typen (FuStW (DGL)) nur, solange ihre eigene Anforderung noch nicht erfüllt ist
          const caps = plan.caps || {};
          const allowed = step.opts.map((o) => String(o.type)).filter((t) => !CAP_TYPES.includes(t) ||
            document.querySelectorAll('.vehicle_checkbox:checked[vehicle_type_id="' + t + '"]').length < (caps[t] || 0));
          const free = fastestFree(allowed).filter((x) => !REFUSED.has(x));
          if (!free.length) { want = want == null ? null : want + 1; step.short = true; continue; }
          let c = free[0];
          // Direkt anhaken und prüfen, ob das Spiel den Haken annimmt (z. B. ELW Drohne ohne Drohne an Bord nicht).
          // Sonst das nächste freie Fahrzeug nehmen.
          const optOf = (x) => step.opts.find((o) => String(o.type) === String(x.getAttribute('vehicle_type_id')));
          if (!(optOf(c) && optOf(c).aao)) {
            let ok = false;
            for (const cand of free.slice(0, 8)) {
              c = cand;
              if (optOf(c) && optOf(c).aao) { ok = true; break; }
              c.click();
              await sleep(80);
              if (c.checked) { ok = true; c.__laaDone = true; break; }
              REFUSED.add(c);
              step.refused = (step.refused || 0) + 1;
            }
            if (!ok) { want = want == null ? null : want + 1; step.short = true; continue; }
          }
          const opt = step.opts.find((o) => String(o.type) === String(c.getAttribute('vehicle_type_id')));
          if (opt && opt.aao) {
            step.picked.push(LSS_TYPES[opt.type] + ' → ' + opt.aao.caption);
            // Gruppe ist ohnehin im Plan oder schon geklickt (nach dem Nachladen wiederholt sie das Spiel): nicht noch einmal
            if (plan.noGroup || planAaoIds.has(opt.aao.id) || usedGroup.has(opt.aao.id)) continue;
            usedGroup.add(opt.aao.id);
            const n = vehCount(opt.aao);
            want = want == null || n == null ? null : want + n;
            if (!(await clickAao(opt.aao.id))) step.missing = true;
          } else {
            step.picked.push(LSS_TYPES[opt ? opt.type : ''] || 'Fahrzeug');
            if (!c.__laaDone) { c.click(); await sleep(60); }
            delete c.__laaDone;
            want = want == null ? null : want + 1;
          }
        }
        continue;
      }
      // Wasser-AAO ohne Fahrzeugklasse: zählt für die erwartete Fahrzeugzahl nicht (sonst wäre sie unbekannt
      // und es würde gar nicht mehr nachgeladen)
      const n = isWaterAao(step) ? 0 : vehCount(step.aao);
      want = want == null || n == null ? null : want + n * step.clicks;
      // Wasser: nach jedem Klick am Wasserbalken des Spiels nachrechnen, bis der Bedarf gedeckt ist (höchstens 15 Klicks)
      if (step.water && waterBar()) {
        step.clicks = 0;
        for (let i = 0; i < 15; i++) {
          const b = waterBar();
          if (!b || b.afterSel <= 0) break;
          const before = document.querySelectorAll('.vehicle_checkbox:checked').length;
          if (!(await clickChosen(step))) { step.missing = true; break; }
          const b2 = waterBar();
          step.clicks++;
          if (document.querySelectorAll('.vehicle_checkbox:checked').length <= before && b2 && b2.afterSel >= b.afterSel) break; // nichts mehr frei
        }
        continue;
      }
      // Gleichwertige AAO (z. B. „W-TLF“ und „W-GTLF“, beide TLF-W): Anforderungsgruppe aus der Ersatzliste,
      // die alle Fahrzeugtypen dieser AAO enthält (engste zuerst)
      const own = step.learnedId && n ? aaoTypes(step.aao) : null;
      let grp = null;
      if (own && own.length) {
        grp = Object.values(parseReplace(S.replace)).map((ts) => ts.map(String)).filter((ts) => own.every((t) => ts.includes(String(t))))
          .sort((x, y) => x.length - y.length)[0] || null;
      }
      const g0 = grp ? selectedOfTypes(grp) : 0;
      for (let i = 0; i < step.clicks; i++) if (!(await clickChosen(step))) { step.missing = true; break; }
      // Gemerkte AAO zuerst; was danach noch fehlt, mit der gleichwertigen AAO auffüllen
      if (grp) {
        const target = n * step.clicks;
        let have = selectedOfTypes(grp) - g0;
        if (have < target) {
          const gset = new Set(grp);
          const alts = (await loadAaos()).filter((x) => x.id !== step.aao.id && /^\d+$/.test(x.id) && x.single)
            .filter((x) => { const ty = aaoTypes(x); return ty && ty.length && ty.every((t) => gset.has(String(t))) && !ty.some((t) => CAP_TYPES.includes(String(t))); });
          for (const alt of alts) {
            while (have < target) {
              const t0 = checkedIds().size;
              if (!(await clickAao(alt.id))) break;
              const now = selectedOfTypes(grp) - g0;
              if (now <= have && checkedIds().size <= t0) break;
              have = now;
              step.filled = step.filled || {}; step.filled[alt.caption] = (step.filled[alt.caption] || 0) + 1;
            }
            if (have >= target) break;
          }
        }
      }
    }
    return want;
  }

  // Browser-Popups des Spiels wie „Es fehlen: 1 Beliebiges Bahnrettungsfahrzeug.“ abfangen.
  // Dauerhaft im Einsatzfenster, weil das Spiel sie auch später zeigt (z. B. nach „Mehr Fahrzeuge laden“).
  let GAME_MSGS = null; let alertPanel = null; let LAST_GAME_MSGS = [];
  function installAlertFilter() {
    const pw = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (pw.__laaAlert) return;
    const orig = pw.alert;
    pw.__laaAlert = true;
    pw.alert = function (msg) {
      const t = String(msg == null ? '' : msg).trim();
      if (S.suppressAlert !== false && /^(Es fehl|Nicht genug|.*\bfehl(t|en)\b)/i.test(t)) {
        if (GAME_MSGS) { if (!GAME_MSGS.includes(t)) GAME_MSGS.push(t); }
        else if (alertPanel) alertPanel.status('Spiel meldet: ' + t, 'warn');
        return undefined;
      }
      return orig.apply(this, arguments);
    };
  }

  let applying = false;
  /* ---------- Abgleich: gemerkte Zuordnung gegen die Vorgabe der Einsatzart ---------- */
  // Jede gemerkte AAO wird in „Plätze“ zerlegt (ein Platz = ein Fahrzeug mit den Typen, die dort fahren können).
  // Jede Anforderung bekommt passende Plätze, engste Anforderung zuerst. Ändert nichts, zeigt nur an.
  function keyTypes(k) {
    if (k.startsWith('t:')) return k.slice(2).split(',');
    if (CLASS_TYPES[k]) return CLASS_TYPES[k];
    const label = Object.keys(CLASS_MAP).find((l) => (CLASS_MAP[l] || [])[0] === k) || Object.keys(CLASS_MAP).find((l) => (CLASS_MAP[l] || []).includes(k));
    return label ? typesForLabel(label) : [];
  }
  async function compareLearned(info) {
    const lf = findLearned(info);
    if (!lf) return null;
    const aaos = await loadAaos();
    const reqs = await loadRequirements(info, true);
    const slots = [];
    Object.entries(lf.entry.picks || {}).forEach(([id, n]) => {
      const a = aaos.find((x) => x.id === String(id));
      if (!a) { slots.push({ types: [], from: 'AAO ' + id, unknown: true }); return; }
      for (let i = 0; i < n; i++) {
        Object.entries(a.entries || {}).forEach(([k, v]) => {
          if (!(v > 0) || NON_VEHICLE_KEYS.test(k)) return;
          const types = keyTypes(k);
          for (let j = 0; j < v; j++) slots.push({ types, from: a.caption, key: k });
        });
      }
    });
    // Zusätzlich gemerkte Anforderungen ohne eigenen AAO-Knopf (z. B. „12× Funkstreifenwagen“, „2× ELW 1“)
    if (!lf.variant && Array.isArray(lf.entry.extra)) lf.entry.extra.forEach((r) => {
      const types = typesForLabel(r.label);
      for (let j = 0; j < (r.n || 0); j++) slots.push({ types, from: r.label });
    });
    // Anforderungen: Fahrzeuge der Hilfeseite, dazu Rettungsdienst aus Patienten und Wahrscheinlichkeiten
    const need = reqs.req.map((r) => ({ label: r.label, n: r.n, chance: r.chance, types: typesForLabel(r.label) }));
    const pat = readPatients();
    const P = pat.n || (reqs.patients && (reqs.patients.max || reqs.patients.min)) || 0;
    const ch = reqs.chances || {};
    const hasReq = (lab) => need.some((r) => norm(r.label) === norm(lab));
    // RTH/ITH zählen hier als Notarzt (NEF), nicht zusätzlich als RTW; NAW ist beides
    const RTW_TYPES = Object.keys(LSS_TYPES).filter((t) => ['RTW', 'NAW', 'GRTW'].includes(LSS_TYPES[t]));
    if (P > 0 && !hasReq('RTW')) need.push({ label: 'RTW', n: P, types: RTW_TYPES, rd: true, note: P + ' Patient' + (P === 1 ? '' : 'en') });
    const NEF_TYPES = Object.keys(LSS_TYPES).filter((t) => ['NEF', 'NAW', 'RTH', 'RTH Winde', 'ITH', 'GW-Bergrettung (NEF)'].includes(LSS_TYPES[t]));
    Object.entries(ch).forEach(([lab, p]) => {
      if (/^Transport$/i.test(lab) || hasReq(lab) || !P) return;
      const types = norm(lab) === norm('NEF') ? NEF_TYPES : typesForLabel(lab);
      if (!types.length) return;
      need.push({ label: lab, n: Math.max(1, Math.ceil(P * p / 100 - 1e-9)), chance: p, types, rd: true });
    });
    // Wie im Spiel zählt ein Fahrzeug für jede Anforderung, die es erfüllt (HLF für Löschfahrzeug und Rüstwagen,
    // GKW für GKW und Rüstwagen, ELW 2 für ELW 2 und ELW 1). Sicher zählt ein Platz nur, wenn jeder Typ, der dort
    // fahren kann, die Anforderung erfüllt; erfüllen nur manche (z. B. „LF oder gleichwertig“ als Rüstwagen), heißt das „vielleicht“.
    const sub = (sl, set) => sl.types.length && sl.types.every((t) => set.has(String(t)));
    const some = (sl, set) => sl.types.some((t) => set.has(String(t)));
    const usedSlot = new Set();
    need.forEach((r) => {
      const set = new Set(r.types.map(String));
      r.have = 0; r.maybe = 0; r.slots = [];
      slots.forEach((sl, i) => {
        if (sub(sl, set)) { r.have++; r.slots.push(i); usedSlot.add(i); } else if (some(sl, set)) { r.maybe++; usedSlot.add(i); }
      });
    });
    // „zu viel“ nur für Fahrzeuge, die auch keine andere Anforderung braucht (5 FuStW sind für
    // „Funkstreifenwagen oder Polizeimotorräder“ zu viel, werden aber bei „Funkstreifenwagen“ gebraucht)
    // Ein überzähliges Fahrzeug wird nur bei einer Anforderung als „zu viel“ gezeigt.
    need.forEach((r) => { r.more = 0; r.left = r.have; });
    slots.forEach((sl, i) => {
      const own = need.filter((o) => o.slots.includes(i));
      if (!own.length || own.some((o) => o.left <= o.n)) return;
      own.forEach((o) => o.left--);
      own[0].more++;
    });
    const tname = (sl) => sl.types.length ? ' (' + sl.types.slice(0, 3).map((t) => LSS_TYPES[t] || t).join('/') + (sl.types.length > 3 ? ' …' : '') + ')' : ' (Fahrzeugart unbekannt)';
    const extra = {};
    slots.forEach((sl, i) => {
      if (usedSlot.has(i)) return;
      const k = sl.from + (sl.types.length === 1 && norm(LSS_TYPES[sl.types[0]]) === norm(sl.from) ? '' : tname(sl));
      extra[k] = (extra[k] || 0) + 1;
    });
    return { key: lf.key, variant: !!lf.variant, need, extra, water: reqs.water || 0, P, transport: ch.Transport };
  }

  /* ---------- Knopf „Rettungsdienst“ ---------- */
  // Patienten im Einsatzfenster. Jeder Patient braucht ein RTW (oder NAW, RTH, ITH; GRTW = 3).
  // „Wir benötigen: NEF, LNA, RTW“ je Patient zählt zusätzlich als Mindestbedarf.
  const PATIENT_TOKEN = { LNA: 'KdoW-LNA', OrgL: 'KdoW-OrgL' };
  const PER_PATIENT = /^(RTW|NEF|RTH|ITH|ITW|KTW|NAW|KTW Typ B)$/i;
  function readPatients(doc) {
    doc = doc || document;
    const ps = Array.from(doc.querySelectorAll('.mission_patient'));
    let n = ps.length;
    if (!n) { const m = ((doc.getElementById('patient_button_text') || {}).textContent || '').match(/(\d+)\s+Patient/); if (m) n = Number(m[1]); }
    const demand = {};
    ps.forEach((p) => {
      const a = p.querySelector('.alert');
      const m = a && a.textContent.match(/ben(?:ö|oe)tigen:\s*(.+)/i);
      if (!m) return;
      new Set(m[1].split(',').map((x) => x.trim()).filter(Boolean)).forEach((tok) => {
        const lab = PATIENT_TOKEN[tok] || tok;
        const d = demand[lab] = demand[lab] || { n: 0, per: PER_PATIENT.test(tok) };
        d.n += 1;
      });
    });
    Object.values(demand).forEach((d) => { if (!d.per) d.n = 1; }); // LNA, OrgL: einer für den ganzen Einsatz
    return { n, demand };
  }
  // Fahrzeugtypen unterwegs / vor Ort, gezählt je Typ-ID
  function missionTypeCount(sel) {
    const c = {};
    document.querySelectorAll(sel + ' tbody tr a[vehicle_type_id]').forEach((a) => { const t = a.getAttribute('vehicle_type_id'); c[t] = (c[t] || 0) + 1; });
    return c;
  }
  // Fahrzeuge, die einen Patienten wie ein RTW übernehmen (GRTW mit Notarzt bis zu 3)
  const TRANSPORT_WEIGHT = { RTW: 1, NAW: 1, RTH: 1, 'RTH Winde': 1, ITH: 1, GRTW: 3 };
  function rdTypeWeights(label) {
    if (norm(label) === norm('RTW')) {
      const w = {}; Object.keys(LSS_TYPES).forEach((id) => { if (TRANSPORT_WEIGHT[LSS_TYPES[id]]) w[id] = TRANSPORT_WEIGHT[LSS_TYPES[id]]; });
      return w;
    }
    const w = {}; typesForLabel(label).forEach((t) => { w[t] = 1; });
    return w;
  }
  const countTypes = (cnt, w) => Object.entries(cnt).reduce((n, [t, k]) => n + (w[t] || 0) * k, 0);
  function parseRdRule(line) {
    const m = String(line).match(/^\s*([^:]+?)\s*:\s*(.+?)\s*$/);
    if (!m) return { label: '', raw: String(line).trim(), bad: true };
    let expr = m[2]; let min = 0;
    const ab = expr.match(/^(.*?)\s+ab\s+(\d+)(?:\s*Patient\w*)?$/i);
    if (ab) { expr = ab[1]; min = Number(ab[2]); }
    const r = { label: m[1], min, raw: line.trim() };
    let x;
    if ((x = expr.match(/^(\d+(?:[.,]\d+)?)\s*%(?:\s*(?:der|aller)?\s*Patient\w*)?$/i))) { r.kind = 'pct'; r.a = Number(x[1].replace(',', '.')); }
    else if (/^(laut\s+)?Einsatz|^Wahrscheinlich/i.test(expr)) r.kind = 'chance';
    else if ((x = expr.match(/^(\d+)\s*(?:je|pro|\/)\s*(\d+)(?:\s*Patient\w*)?$/i))) { r.kind = 'per'; r.a = Number(x[1]); r.b = Math.max(1, Number(x[2])); }
    else if ((x = expr.match(/^(\d+)$/))) { r.kind = 'fix'; r.a = Number(x[1]); }
    else return Object.assign(r, { bad: true });
    return r;
  }
  const parseRdRules = (text) => String(text || '').split(/\n/).filter((l) => l.trim() && !/^\s*(#|\/\/)/.test(l)).map(parseRdRule).filter(Boolean);
  function rdChance(chances, label) {
    const c = chances || {}; const nl = norm(label);
    const k = Object.keys(c).find((x) => norm(x) === nl) || Object.keys(c).find((x) => nl.startsWith(norm(x)) || norm(x).startsWith(nl));
    return k ? c[k] : null;
  }
  async function buildRdPlan(info) {
    const aaos = await loadAaos();
    const plan = { source: '', steps: [], unmapped: [], skipped: [], note: '' };
    const pat = readPatients();
    const P = pat.n;
    let chances = {};
    try { chances = (await loadRequirements(info, true)).chances || {}; } catch (e) { /* ohne Wahrscheinlichkeiten */ }
    const drv = missionTypeCount('#mission_vehicle_driving');
    const atm = missionTypeCount('#mission_vehicle_at_mission');
    plan.source = 'Rettungsdienst: ' + P + ' Patient' + (P === 1 ? '' : 'en');
    const need = new Map(); // norm(label) -> { label, n }
    const why = [];
    const put = (label, n, text) => {
      const k = norm(label); const cur = need.get(k);
      if (!cur || n > cur.n) need.set(k, { label: cur ? cur.label : label, n });
      if (text) why.push(text);
    };
    parseRdRules(S.rdRules).forEach((r) => {
      if (r.bad) { why.push('Regel nicht verstanden: „' + r.raw + '“'); return; }
      if (P < r.min) return;
      let want = 0; let how = '';
      if (r.kind === 'pct') { want = Math.ceil(P * r.a / 100 - 1e-9); how = r.a + ' % von ' + P; }
      else if (r.kind === 'per') { want = Math.ceil(P / r.b) * r.a; how = r.a + ' je ' + r.b + ' Patienten'; }
      else if (r.kind === 'fix') { want = r.a; how = 'fest'; }
      else {
        const ch = rdChance(chances, r.label);
        if (ch == null) { why.push(r.label + ': keine Wahrscheinlichkeit laut Einsatz'); return; }
        want = Math.ceil(P * ch / 100 - 1e-9); how = ch + ' % von ' + P + ' laut Einsatz';
      }
      const w = rdTypeWeights(r.label);
      const have = countTypes(drv, w) + countTypes(atm, w);
      const n = Math.max(0, want - have);
      put(r.label, n, r.label + ': ' + want + ' (' + how + ')' + (have ? ' − ' + have + ' unterwegs/vor Ort' : '') + ' = ' + n);
    });
    // Was Patienten ausdrücklich melden („Wir benötigen: …“), abzüglich Fahrzeuge auf Anfahrt
    Object.entries(pat.demand).forEach(([label, d]) => {
      const onWay = countTypes(drv, rdTypeWeights(label));
      const n = Math.max(0, d.n - onWay);
      const k = norm(label);
      if (!need.has(k) || need.get(k).n < n) put(label, n, label + ': ' + d.n + ' laut Patienten' + (onWay ? ' − ' + onWay + ' unterwegs' : '') + ' = ' + n);
    });
    const list = Array.from(need.values()).filter((r) => r.n > 0);
    if (!P && !list.length) { plan.note = 'Keine Patienten im Einsatzfenster.'; return plan; }
    plan.note = why.join('; ');
    if (list.length) addNeedSteps(plan, list, 0, aaos);
    plan.rd = true;
    return plan;
  }

  /* ---------- Höchstzahl je Alarm und „Rest vorwählen“ ---------- */
  const missionIdOf = () => (location.pathname.match(/\/missions\/(\d+)/) || [])[1] || '';
  const REST_KEY = () => 'lssAlarmAssistent.rest.' + missionIdOf();
  function readRest() {
    try {
      const r = JSON.parse(sessionStorage.getItem(REST_KEY()));
      if (!r || Date.now() - r.t > 30 * 60 * 1000) return null;
      const ids = r.ids.filter((id) => { const c = document.getElementById('vehicle_checkbox_' + id) || document.querySelector('.vehicle_checkbox[value="' + id + '"]'); return c && !c.disabled; });
      return ids.length ? ids : null;
    } catch (e) { return null; }
  }
  function writeRest(ids) {
    try { if (ids && ids.length) sessionStorage.setItem(REST_KEY(), JSON.stringify({ ids, t: Date.now() })); else sessionStorage.removeItem(REST_KEY()); } catch (e) { /* egal */ }
  }
  // Zu viele angehakt: von jedem Fahrzeugtyp anteilig die am weitesten entfernten zurückstellen
  // (Liste des Spiels ist nach Entfernung sortiert). Anhänger und ihr Zugfahrzeug bleiben zusammen.
  function limitSelection(before) {
    const lim = Number(S.maxPerAlarm) || 0;
    if (lim <= 0) return null;
    const all = Array.from(document.querySelectorAll('.vehicle_checkbox:checked'));
    if (all.length <= lim) return null;
    const fresh = all.filter((c) => !before.has(c.value || c.id));
    let excess = all.length - lim;
    const byUnit = {};
    fresh.forEach((c) => { if (c.__laaUnit) (byUnit[c.__laaUnit] = byUnit[c.__laaUnit] || []).push(c); });
    const byVal = new Map(fresh.map((c) => [c.value, c]));
    const seen = new Set(); const units = [];
    fresh.forEach((c) => {
      if (seen.has(c)) return;
      const u = c.__laaUnit ? byUnit[c.__laaUnit].slice() : [c];
      u.forEach((x) => seen.add(x));
      // Anhänger und Zugfahrzeug zusammenhalten, auch über AAO-Klicks hinweg
      for (let i = 0; i < u.length; i++) {
        const x = u[i];
        const tr = x.getAttribute('tractive_vehicle_id');
        const add = (o) => { if (o && !seen.has(o)) { (o.__laaUnit ? byUnit[o.__laaUnit] : [o]).forEach((y) => { if (!seen.has(y)) { seen.add(y); u.push(y); } }); } };
        if (tr && tr !== '0') add(byVal.get(tr));
        fresh.forEach((o) => { if (o.getAttribute('tractive_vehicle_id') === x.value) add(o); });
      }
      units.push(u);
    });
    const groups = {};
    units.forEach((u) => { const t = u.length > 1 && u[0].__laaUnitAao ? 'aao' + u[0].__laaUnitAao : (u[0].getAttribute('vehicle_type_id') || '?'); (groups[t] = groups[t] || { all: 0, keep: [] }).keep.push(u); groups[t].all += u.length; });
    const drop = []; const dropUnits = [];
    while (excess > 0) {
      const g = Object.values(groups).filter((x) => x.keep.length)
        // Gruppe, die nach dem Zurückstellen anteilig am meisten behält; Einzelstücke (ELW SEG, LNA) zuletzt
        .map((x) => ({ x, after: (x.keep.reduce((n, u) => n + u.length, 0) - x.keep[x.keep.length - 1].length) / x.all }))
        .sort((a, b) => b.after - a.after || b.x.all - a.x.all).map((y) => y.x)[0];
      if (!g) break;
      const u = g.keep.pop();
      dropUnits.push(u); excess -= u.length;
    }
    // Zu viel zurückgestellt (große Gruppe): kleinere Einheiten wieder mitnehmen, solange sie passen
    dropUnits.slice().sort((x, y) => x.length - y.length).forEach((u) => {
      if (excess < 0 && u.length <= -excess) { dropUnits.splice(dropUnits.indexOf(u), 1); excess += u.length; }
    });
    dropUnits.forEach((u) => drop.push(...u));
    drop.forEach((c) => { if (c.checked) c.click(); });
    const ids = drop.map((c) => c.value).filter(Boolean);
    writeRest(ids);
    return { kept: document.querySelectorAll('.vehicle_checkbox:checked').length, rest: ids.length };
  }
  function limitText(l) {
    return l ? ' Höchstens ' + S.maxPerAlarm + ' je Alarm: ' + l.rest + ' Fahrzeug(e) zurückgestellt. Nach dem Alarmieren „Rest vorwählen“' + (S.hotkey ? ' (' + keyLabel(S.hotkey) + ')' : '') + '.' : '';
  }

  async function applyPlan(plan, panel) {
    if (applying) return;
    applying = true;
    // Meldungen des Spiels wie „XYZ fehlt“ nicht als Browser-Popup zeigen, sondern im Feld sammeln
    const gameMsgs = [];
    GAME_MSGS = gameMsgs;
    try {
      const before = checkedIds();
      // Meldet das Spiel beim Gruppen-Knopf fehlende Anhänger, die der Einsatz gar nicht verlangt (z. B. BRmG R aus
      // „THW BrR Zg“, wenn nur Anh DLE gebraucht wird), zählen sie nicht als erwartet: sonst lädt das Script unnötig nach
      const unneeded = () => {
        if (!plan.neededTypes) return 0;
        const per = {};
        gameMsgs.forEach((m) => String(m).split(/Es fehlen:?/i).flatMap((x) => x.split(/\s*,\s*(?=\d)/)).forEach((x) => {
          const mm = x.trim().replace(/[.\s]+$/, '').match(/^(\d+)\s*[x×]?\s+(.+)$/i);
          if (!mm) return;
          const name = mm[2].trim();
          const same = Object.keys(LSS_TYPES).filter((id) => norm(LSS_TYPES[id]) === norm(name));
          const types = same.length ? same : typesForLabel(name);
          if (types.length && types.every((t) => !plan.neededTypes.has(t))) per[name] = Math.max(per[name] || 0, Number(mm[1]));
        }));
        return Object.values(per).reduce((a, b) => a + b, 0);
      };
      const wantNow = () => (want == null ? null : want - unneeded() - MOD_GAIN);
      // Nur nachladen, wenn wirklich etwas fehlt: das Spiel hat „Es fehlen …“ gemeldet oder ein „schnellstes“-Schritt
      // fand kein Fahrzeug. Sonst lädt das Script bei Rollcontainern unnötig nach (ein AB-L trägt mehrere Module,
      // zählt aber als ein Fahrzeug).
      const modsInPlay = () => Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).some((c) => checkboxMods(c).length);
      const shortNow = () => !modsInPlay() || gameMsgs.some((m) => /fehl/i.test(String(m))) || plan.steps.some((st) => st.kind === 'fastest' && st.short) || plan.steps.some((st) => st.missing);
      MOD_GAIN = 0;
      plan.deferWater = !!(S.loadAll && hasLoadMore() && plan.steps.some((st) => st.water || (st.aao && st.aao.waterAny > 0)));
      let want = await clickPlan(plan);
      plan.trimmed = null; plan.capped = null;
      let trimmed = await trimTrailers(plan, before);
      await enforceCaps(plan, before);
      if (want != null) want -= trimmed;
      let got = checkedIds().size - before.size;
      let reloaded = false;
      // Nur nachladen, wenn die geladenen Fahrzeuge nicht gereicht haben, und nur so oft wie nötig (höchstens 3×)
      // Fand ein „schnellstes“-Schritt kein freies Fahrzeug oder fehlt ein Knopf, wird immer nachgeladen
      const hardShort = () => plan.steps.some((st) => (st.kind === 'fastest' && st.short) || st.missing);
      for (let round = 1; round <= 3 && S.loadAll && ((want != null && got < wantNow()) || hardShort()) && shortNow() && hasLoadMore(); round++) {
        panel.status('Nicht genug Fahrzeuge geladen (' + got + ' von ' + wantNow() + '). Lade weitere (' + round + '. Mal) …');
        // Eigene Auswahl zurücknehmen, dann nachladen. Das Spiel wiederholt nach dem Nachladen
        // die zuvor geklickten AAO selbst; nur wenn danach nichts angehakt ist, wählt das Script neu.
        Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => !before.has(c.value || c.id)).forEach((c) => c.click());
        await sleep(200);
        if (!(await loadMoreOnce())) break;
        await settle();
        got = checkedIds().size - before.size;
        if (got === 0) {
          MOD_GAIN = 0;
          want = await clickPlan(plan);
        } else {
          // Direkt angehakte Fahrzeuge („schnellstes Fahrzeug“) wiederholt das Spiel nicht: die neu wählen
          // dazu „schnellstes“-Schritte, die vor dem Nachladen kein freies Fahrzeug fanden
          const direct = plan.steps.filter((st) => st.kind === 'fastest' && (st.short || (st.picked || []).some((x) => !x.includes('→'))));
          if (direct.length) await clickPlan({ steps: direct, caps: plan.caps, noGroup: true });
        }
        // Das Spiel wählt nach dem Nachladen die Gruppen-Knöpfe samt Anhänger erneut aus
        const prevTrim = plan.trimmed; plan.trimmed = null;
        const t2 = await trimTrailers(plan, before);
        if (!plan.trimmed) plan.trimmed = prevTrim;
        if (want != null && t2 > trimmed) want -= (t2 - trimmed);
        trimmed = Math.max(trimmed, t2);
        plan.capped = null;
        await enforceCaps(plan, before);
        got = checkedIds().size - before.size;
        reloaded = true;
      }
      // Zurückgestellte Wasser-AAO jetzt klicken (nach dem Vorwählen und ggf. Nachladen)
      if (plan.deferWater) {
        plan.deferWater = false;
        const ws = plan.steps.filter((st) => st.deferred);
        if (ws.length) { await clickPlan({ steps: ws, caps: plan.caps, noGroup: true }); ws.forEach((st) => { st.deferred = false; }); got = checkedIds().size - before.size; }
      }
      await swapPolice(plan, before);
      const polTxt = plan.policeSwapped ? ' ' + plan.policeSwapped + '.' : '';
      const missing = [];
      // Meldungen des Spiels können vor dem Nachladen gekommen sein: was inzwischen angehakt ist, nicht mehr als fehlend zeigen
      const typesOfName = (name) => {
        const one = (x) => {
          const same = Object.keys(LSS_TYPES).filter((id) => norm(LSS_TYPES[id]) === norm(x));
          if (same.length) return same;
          const t = typesForLabel(x);
          if (t.length) return t;
          const lab = matchMissingLabel(x, KNOWN_LABELS);
          return lab ? typesForLabel(lab) : [];
        };
        let t = one(name);
        // „Beliebiges Boot“, „Beliebiger Hubschrauber mit Winde“: Wortlaut des AAO-Editors
        if (!t.length && /^Beliebige[snr]?\s+/i.test(name)) {
          const rest = name.replace(/^Beliebige[snr]?\s+/i, '');
          t = one(rest);
          if (!t.length) { const lab = Object.keys(CLASS_MAP).find((l) => norm(l).startsWith(norm(rest)) || norm(rest).startsWith(norm(l))); if (lab) t = typesForLabel(lab); }
        }
        if (t.length || !/ oder /i.test(name)) return t;
        // „GW-A oder AB-Atemschutz“, „Dekon-P oder AB-Dekon-P“: alle Teile zusammen
        return [...new Set(String(name).split(/\s+oder\s+|\s*,\s*/i).flatMap(one))];
      };
      const newOf = (types, label) => Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => !before.has(c.value || c.id) &&
        (types.includes(String(c.getAttribute('vehicle_type_id'))) || (label && modFits(checkboxMods(c), label)))).length;
      const resolved = [];
      const stillMissing = (item) => {
        const m = String(item).match(/^(\d+)\s*[x×]?\s+(.+)$/i);
        if (!m) return true;
        const types = typesOfName(m[2].trim());
        if (!types.length && !Object.values(MODULES).some((re) => re.test(m[2].trim()))) return true;
        // Vom Script bewusst wieder abgewählte, für den Einsatz nicht nötige Anhänger (z. B. BRmG R aus „THW BrR Zg“,
        // wenn nur Anh DLE gebraucht wird) fehlen nicht, auch wenn das Spiel sie beim Klick auf den Gruppen-Knopf meldet
        if (plan.neededTypes && types.every((t) => !plan.neededTypes.has(t)) && (plan.trimmed || {})[LSS_TYPES[types[0]]]) { resolved.push(item); return false; }
        const have = newOf(types, m[2].trim());
        if (have >= Number(m[1])) { resolved.push(item); return false; }
        return have > 0 ? (Number(m[1]) - have) + ' ' + m[2].trim() : true;
      };
      // Eine Meldung kann mehrere Sätze enthalten: „Es fehlen: 3 leBefKw. Es fehlen: 9 GruKw. …“
      const msgItems = (m) => String(m).split(/Es fehlen:?/i).map((x) => x.trim().replace(/[.\s]+$/, ''))
        .filter(Boolean).flatMap((x) => x.split(/\s*,\s*(?=\d)/)).map((x) => x.trim()).filter(Boolean);
      // Nach dem Nachladen: Was das Spiel vorher als fehlend gemeldet hat und noch immer nicht angehakt ist,
      // mit der AAO des Plans, die dieses Fahrzeug bringt, noch einmal anklicken (jetzt sind mehr Fahrzeuge geladen)
      if (reloaded) {
        const aaoTy = (a) => [...new Set(Object.entries((a && a.entries) || {}).filter(([k, v]) => v > 0 && !NON_VEHICLE_KEYS.test(k)).flatMap(([k]) => keyTypes(k)))];
        const seen = new Set();
        for (const m of gameMsgs.slice()) for (const x of msgItems(m)) {
          const mm = String(x).match(/^(\d+)\s*[x×]?\s+(.+)$/i);
          if (!mm || seen.has(mm[2])) continue;
          seen.add(mm[2]);
          const types = typesOfName(mm[2].trim());
          if (!types.length) continue;
          const left = Number(mm[1]) - newOf(types, mm[2].trim());
          if (left <= 0) continue;
          const st = plan.steps.find((s2) => s2.aao && /^\d+$/.test(String(s2.aao.id)) && aaoTy(s2.aao).some((t) => types.includes(t)));
          if (!st) continue;
          for (let i = 0; i < left; i++) await clickAao(st.aao.id);
          await sleep(150);
        }
        await trimTrailers(plan, before);
        got = checkedIds().size - before.size;
      }
      const openItems = [];
      gameMsgs.forEach((m) => msgItems(m).forEach((x) => { const r = stillMissing(x); if (r) { const t = r === true ? x : r; missing.push(t); openItems.push(t); } }));
      plan.steps.forEach((st) => {
        if (st.kind === 'fastest' && st.short) {
          // Hat eine andere AAO passende Fahrzeuge angehakt, fehlt nichts
          const types = st.opts.map((o) => String(o.type));
          const got2 = Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => !before.has(c.value || c.id) && types.includes(String(c.getAttribute('vehicle_type_id')))).length;
          if (got2 >= (st.n || 0)) return;
          const left = Math.max(1, (st.n || 0) - Math.max(got2, (st.picked || []).length));
          missing.push(left + ' ' + (st.aao.base || String(st.label).replace(/^.*?\d+× /, '').replace(/,\s*schnellstes aus \d+ Typen$/, '')));
        } else if (st.missing) missing.push((st.aao && st.aao.caption) + ' (kein Fahrzeug / Knopf)');
      });
      // Wasser: Ist der Bedarf laut Wasserbalken mit Anfahrt und Auswahl gedeckt, fehlt es nicht
      const wb = waterBar();
      (plan.unmapped || []).forEach((u) => { if (/ l Wasser$/.test(u) && wb && wb.afterSel <= 0) return; missing.push(u + ' (ohne Zuordnung)'); });
      if (panel.missing) panel.missing(missing);
      const short = !missing.length && want != null && got < wantNow() ? ' Es fehlen ' + (wantNow() - got) + ' Fahrzeug(e).' : '';
      const limited = limitSelection(before);
      if (limited) got = checkedIds().size - before.size;
      const picks = plan.steps.filter((s) => s.kind === 'fastest' && s.picked && s.picked.length).map((s) => (s.aao.base || s.label.replace(/^\d+× /, '').replace(/,\s*schnellstes aus \d+ Typen$/, '')) + ': ' + s.picked.join(', '));
      if (gameMsgs.length) plan.gameMsgs = gameMsgs;
      LAST_GAME_MSGS = gameMsgs.slice();
      const swapTxt = plan.steps.filter((s) => s.swapped).map((s) => Object.entries(s.swapped).map(([k, v]) => v + '× ' + k + ' statt ' + s.aao.caption + ' (schneller)').join(', '));
      plan.steps.filter((s) => s.filled).forEach((s) => swapTxt.push(Object.entries(s.filled).map(([k, v]) => v + '× ' + k).join(', ') + ' zusätzlich für ' + (s.req ? s.req.label : s.aao.caption)));
      const trimTxt = (swapTxt.length ? swapTxt.join('; ') + '. ' : '') + (plan.trimmed ? 'Nicht benötigt und wieder abgewählt: ' + Object.entries(plan.trimmed).map(([k, v]) => v + '× ' + k).join(', ') + '. ' : '');
      // Nur zeigen, was nach dem Nachladen noch fehlt; ist alles da, kein Rückblick
      const openMsgs = openItems.length ? ['Es fehlen: ' + openItems.join(', ')] : [];
      const allOk = !missing.length && !(want != null && got < wantNow()) && !plan.steps.some((st) => st.missing);
      if (allOk) {
        panel.status('✓ Alles vorgewählt: ' + got + ' Fahrzeug(e)' + (reloaded ? ' (nach Nachladen)' : '') + '.' + polTxt + limitText(limited) + ' Prüfen und selbst alarmieren.', 'ok');
        return;
      }
      panel.status((openMsgs.length ? 'Spiel meldet: ' + openMsgs.join(' | ') + ' – ' : '') + (picks.length ? 'Schnellste: ' + picks.join('; ') + '. ' : '') + trimTxt + (plan.capped ? plan.capped.join('; ') + '. ' : '') + got + ' Fahrzeug(e) vorgewählt' + (reloaded ? ' (nach Nachladen)' : '') + '.' + polTxt + short + limitText(limited) + ' Prüfen und selbst alarmieren.' +
        (plan.steps.some((s) => s.missing) ? ' Achtung: nicht alle AAO-Knöpfe gefunden.' : ''), (short || openMsgs.length) ? 'warn' : 'muted');
    } finally { GAME_MSGS = null; applying = false; if (typeof onApplied === 'function') onApplied(); }
  }
  let onApplied = null;

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--hover:#3a3322;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--hover:#fff4d6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0';
  const CSS = `
  .laa-theme{${VARS}}
  .laa-theme.light{${VARS_LIGHT}}
  #laa-panel .laa-cmp{border:1px solid var(--line);border-radius:4px;padding:3px 6px;margin:4px 0}
  #laa-panel .laa-cmp-h{font-weight:600;margin-bottom:2px}
  #laa-panel .laa-cmp-r{margin:1px 0}
  #laa-panel .ok{color:var(--ok)} #laa-panel .err{color:var(--err);font-weight:600}
  #laa-panel .laa-missing{color:var(--err);font-weight:600;border:1px solid var(--err);border-radius:4px;padding:3px 6px;margin:4px 0}
  #laa-panel .laa-miss-hint{font-weight:400;color:var(--fg2)}
  #laa-panel.laa-flagged{border:2px solid var(--warn);border-left:4px solid var(--warn)}
  #laa-panel .laa-flag{color:var(--warn);font-weight:600;margin:2px 0}
  #laa-panel .laa-variant{color:#fff;background:#b3261e;border-radius:4px;padding:5px 8px;margin:3px 0;font-weight:500}
  #laa-panel .laa-loaded{color:#ff6b6b;font-weight:700}
  #laa-panel{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:6px;padding:6px 10px;margin:6px 0;font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #laa-panel *{box-sizing:border-box}
  #laa-panel .laa-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  #laa-panel .laa-title{font-weight:600;margin-right:auto}
  #laa-panel ul{margin:4px 0 2px 16px;padding:0}
  #laa-panel li{margin:0}
  #laa-panel .muted{color:var(--fg2)}
  #laa-panel .warn{color:var(--warn)}
  #laa-panel .ok{color:var(--ok)}
  .laa-mini{padding:0 5px;margin-left:3px;font-size:11px;line-height:16px}
  .laa-edit{margin-left:6px;opacity:.55}
  li:hover>.laa-edit{opacity:1}
  .laa-mini-sel{font-size:11px;padding:1px 6px;width:170px;max-width:100%;margin:0;background:var(--in-bg);color:var(--in-fg);border:1px solid var(--in-line);border-radius:4px}
  .laa-pick{max-height:180px;overflow-y:auto;width:260px;max-width:100%;margin-top:2px;background:var(--in-bg);color:var(--in-fg);border:1px solid var(--in-line);border-radius:4px}
  .laa-pick-i{padding:2px 6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .laa-pick-i:hover{background:var(--hover)}
  .laa-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:2px 8px;cursor:pointer;color:var(--fg);font:inherit}
  .laa-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .laa-btn:disabled{opacity:.5;cursor:default}
  #laa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #laa-box{background:var(--bg);color:var(--fg);width:min(1000px,96vw);height:min(860px,92vh);border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #laa-box *{box-sizing:border-box}
  #laa-box,#laa-box p,#laa-box label,#laa-box span,#laa-box legend,#laa-box h3{color:var(--fg)}
  #laa-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #laa-box header h3{margin:0;font-size:16px;flex:1}
  #laa-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #laa-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #laa-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #laa-body{flex:1;overflow:auto;padding:12px 14px}
  #laa-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #laa-box table{border-collapse:collapse;width:100%}
  #laa-box th,#laa-box td{border-bottom:1px solid var(--line) !important;padding:4px 6px !important;text-align:left;vertical-align:middle;background:var(--bg) !important;color:var(--fg) !important}
  #laa-box tbody tr:nth-child(even) td{background:var(--bg3) !important}
  #laa-box tbody tr:hover td{background:var(--hover) !important}
  #laa-box th{position:sticky;top:-12px;background:var(--bg2) !important;z-index:1;font-weight:600}
  #laa-box .muted,#laa-box td.muted{color:var(--fg2) !important}
  #laa-box input[type=text],#laa-box input[type=number],#laa-box select,#laa-box textarea{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #laa-box option{color:var(--in-fg);background:var(--in-bg)}
  #laa-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 8px 0}
  #laa-panel .laa-addrow{margin:4px 0 0 0;padding:0}
  #laa-panel .laa-flex{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0;padding:0}
  #laa-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #laa-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #laa-box .w-full{width:100%}
  `;
  function ensureStyle() { if (!document.getElementById('laa-style')) document.head.append(h('style', { id: 'laa-style' }, CSS)); }
  function themeClass() { return 'laa-theme' + (S.theme === 'light' ? ' light' : ''); }

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => {
      if (v == null) return;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v);
    });
    kids.flat().forEach((c) => { if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* ---------- Einsatzfenster ---------- */
  let clickLog = {};      // AAO-Klicks des Spielers in diesem Fenster (für „merken“)
  // Hotkey für „Vorauswählen“. Einmal je Fenster; die Taste wird abgefangen, damit das Spiel sie nicht
  // selbst auswertet (z. B. Enter als Formular-Absenden). Nicht in Textfeldern und nicht im Einstellungsfenster.
  let hotkeyRun = null;
  function installHotkey() {
    if (window.__laaHotkey) return;
    window.__laaHotkey = true;
    document.addEventListener('keydown', (e) => {
      const key = S.hotkey;
      if (!key || !hotkeyRun || e.key !== key || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat) return;
      const el = e.target;
      if (el && (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) ||
        (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit)$/i.test(el.type || '')))) return;
      if (document.getElementById('laa-overlay')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      hotkeyRun();
    }, true);
  }
  const keyLabel = (k) => (k === ' ' ? 'Leertaste' : k || 'aus');

  async function initMission() {
    // Sperre: nur einmal pro Einsatzfenster, auch wenn das Script doppelt geladen wurde
    const root = document.documentElement;
    if (root.hasAttribute('data-laa-init') || document.getElementById('laa-panel')) return;
    root.setAttribute('data-laa-init', '1');
    if (document.querySelector('.mission-success')) return; // Einsatz beendet
    installAlertFilter();
    loadGameTypes(false).then(() => { if (unknownTypeOnPage()) loadGameTypes(true); });
    const info = missionTypeInfo();
    if (!info) return;
    // AAO-Knöpfe kommen evtl. etwas später
    for (let i = 0; i < 25 && !aaoButtons().length; i++) await sleep(200);
    if (!aaoButtons().length) return;
    ensureStyle();

    const listEl = h('div');
    const statusEl = h('div', { class: 'muted' }, 'Lade Anforderungen …');
    const missEl = h('div', { class: 'laa-missing', style: { display: 'none' } });
    const runBtn = h('button', { type: 'button', class: 'laa-btn primary', disabled: true }, 'Vorauswählen');
    if (S.hotkey) runBtn.title = 'Taste: ' + keyLabel(S.hotkey);
    const learnBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Merkt sich die AAO-Knöpfe, die du in diesem Fenster selbst geklickt hast, für alle Einsätze dieser Art.' }, 'Für diese Einsatzart merken');
    const forgetBtn = h('button', { type: 'button', class: 'laa-btn', style: { display: 'none' } }, 'Gemerktes löschen');
    const missBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Liest die fehlenden Fahrzeuge aus dem Einsatzfenster (sonst die Anforderungen der Einsatzart) und wählt sie über deine AAO-Knöpfe und Gruppen vor. Alarmieren musst du selbst.' }, 'Fehlende vorwählen');
    const rdBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Wählt Rettungsdienst nach Patientenzahl vor: RTW je Patient und was unter ⚙ → Rettungsdienst eingestellt ist (z. B. NEF, RTH, ELW SEG). Fahrzeuge auf Anfahrt und vor Ort werden abgezogen.' }, 'RD');
    const flagBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Auswahl als fehlerhaft markieren (z. B. wenn nach dem Alarm Fahrzeuge fehlen). Beim nächsten Einsatz dieser Art wird das Feld umrahmt und ein Hinweis gezeigt.' }, '⚑');
    let addOpen = false; let cmpOpen = false;
    const titleLoaded = h('span', { class: 'laa-loaded' });
    const cmpBtn = h('button', { type: 'button', class: 'laa-btn', style: { display: 'none' }, title: 'Gemerkte AAO mit der Vorgabe dieser Einsatzart vergleichen (ändert nichts)' }, 'Abgleich');
    const cmpEl = h('div', { class: 'laa-cmp', style: { display: 'none' } });
    const addBtn = h('button', { type: 'button', class: 'laa-btn', style: { display: 'none' }, title: 'Weitere AAO zur gemerkten Einsatzart hinzufügen' }, '+');
    const restBtn = h('button', { type: 'button', class: 'laa-btn primary', style: { display: 'none' }, title: 'Wählt die Fahrzeuge vor, die wegen der Höchstzahl je Alarm zurückgestellt wurden.' }, 'Rest vorwählen');
    const panel = h('div', { id: 'laa-panel', class: themeClass(), 'data-version': VERSION },
      h('div', { class: 'laa-head' },
        h('span', { class: 'laa-title' }, 'Alarm-Assistent', h('span', { class: 'muted' }, ' · Einsatzart ' + info.key), titleLoaded),
        restBtn, S.rdButton ? rdBtn : null, runBtn, missBtn, S.learnHint ? learnBtn : null, forgetBtn,
        cmpBtn, flagBtn, addBtn, h('button', { type: 'button', class: 'laa-btn', title: 'Einstellungen', onclick: () => openUI() }, '⚙')),
      listEl, cmpEl, missEl, statusEl);
    panel.status = (t, cls) => { statusEl.className = cls || 'muted'; statusEl.textContent = t; };
    // Was nicht vorgewählt werden konnte, rot und einzeln: Spiel-Meldungen „Es fehlen: …“, „schnellstes“ ohne
    // freies Fahrzeug, fehlende AAO-Knöpfe, Anforderungen ohne Zuordnung. Mit „+“ lässt sich eine AAO ergänzen.
    panel.missing = (items) => {
      missEl.innerHTML = '';
      const list = [...new Set((items || []).filter(Boolean))];
      missEl.style.display = list.length ? '' : 'none';
      if (!list.length) return;
      missEl.append(h('b', null, 'Fehlend: '), list.join(', '), h('span', { class: 'laa-miss-hint' }, ' · mit „+“ eine passende AAO hinzufügen'));
    };
    alertPanel = panel;
    installAlertFilter();

    const first = aaoButtons()[0];
    const anchor = document.querySelector('#mission-aao-group') || first.closest('.tab-content') || first.closest('#mission-form > div') || first.parentElement;
    const tabs = anchor.previousElementSibling && anchor.previousElementSibling.matches('ul.nav-tabs, #aao-tabs') ? anchor.previousElementSibling : anchor;
    if (document.getElementById('laa-panel')) return;
    tabs.before(panel);
    // Falls eine zweite (ältere) Installation noch ein Feld einfügt: wieder entfernen und Hinweis zeigen
    let warned = false;
    new MutationObserver(() => {
      document.querySelectorAll('#laa-panel').forEach((p) => {
        if (p === panel) return;
        p.remove();
        if (!warned) { warned = true; panel.status('Hinweis: Der Alarm-Assistent ist in Tampermonkey doppelt installiert (zweites Feld entfernt). Bitte eine Installation löschen, sonst wird evtl. doppelt vorgewählt.', 'warn'); }
      });
    }).observe(document.body, { childList: true, subtree: true });

    // Klicks des Spielers mitschreiben (nur echte Klicks, nicht die eigenen)
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[id^="aao_"]');
      if (!a || !e.isTrusted || !/^aao_\d+$/.test(a.id)) return;
      const id = a.id.slice(4);
      clickLog[id] = (clickLog[id] || 0) + 1;
    }, true);

    let plan = null;
    const showPlan = (pl) => {
      listEl.innerHTML = '';
      listEl.append(h('div', { class: 'muted' }, 'Quelle: ' + (pl.source || '–')));
      if (pl.steps.length) listEl.append(h('ul', null, pl.steps.map((s) => h('li', s.title ? { title: 'Gleichwertig: ' + s.title } : null, s.clicks + '× ', h('b', null, s.aao.caption), h('span', { class: 'muted' }, '  ← ' + s.label + (s.how === 'erkannt' ? ' (automatisch erkannt)' : ''))))));
      if (pl.unmapped.length) listEl.append(h('div', { class: 'warn' }, 'Ohne AAO-Zuordnung: ' + pl.unmapped.join(', ') + ' (⚙ → Zuordnung)'));
      if (pl.replaced && pl.replaced.length) listEl.append(h('div', { class: 'muted' }, 'Ersatzfahrzeuge angerechnet: ' + pl.replaced.join('; ')));
      if (pl.skipped.length) listEl.append(h('div', { class: 'muted' }, 'Nicht vorgewählt: ' + pl.skipped.join(', ')));
      if (pl.note) listEl.append(h('div', { class: 'muted' }, pl.note));
    };
    missBtn.onclick = async () => {
      if (applying) return;
      missBtn.disabled = true;
      try {
        AAOS = null;
        const mp = await buildMissingPlan(info);
        showPlan(mp);
        if (!mp.steps.length) panel.status('Nichts vorzuwählen.', 'warn');
        else await applyPlan(mp, panel);
      } catch (e) { panel.status('Fehler: ' + e.message, 'warn'); }
      missBtn.disabled = false;
    };
    const showRest = () => {
      const r = readRest();
      restBtn.style.display = r ? '' : 'none';
      restBtn.textContent = 'Rest vorwählen' + (r ? ' (' + r.length + ')' : '');
      if (S.hotkey) restBtn.title = 'Taste: ' + keyLabel(S.hotkey) + '. ' + restBtn.title.replace(/^Taste: [^.]*\. /, '');
      return r;
    };
    onApplied = showRest;
    cmpBtn.onclick = () => { cmpOpen = !cmpOpen; cmpBtn.classList.toggle('primary', cmpOpen); if (cmpOpen) showCompare(); else cmpEl.style.display = 'none'; };
    const showCompare = async () => {
      cmpEl.style.display = ''; cmpEl.innerHTML = '';
      cmpEl.append(h('div', { class: 'muted' }, 'Vergleiche mit der Vorgabe …'));
      let c = null;
      try { c = await compareLearned(info); } catch (e) { cmpEl.innerHTML = ''; cmpEl.append(h('div', { class: 'warn' }, 'Abgleich nicht möglich: ' + e.message)); return; }
      cmpEl.innerHTML = '';
      if (!c) { cmpEl.append(h('div', { class: 'muted' }, 'Für diese Einsatzart ist nichts gemerkt.')); return; }
      cmpEl.append(h('div', { class: 'laa-cmp-h' }, 'Abgleich der Merkung' + (c.variant ? ' (von Variante ' + c.key + ')' : '') + ' mit der Vorgabe von ' + info.key + ':'));
      const aaosNow = await loadAaos();
      const rows = [];
      c.need.forEach((r) => {
        const maybe = r.chance != null && r.chance < 100;
        const lab = r.n + '× ' + r.label + (r.note ? ' (' + r.note + ')' : '') + (maybe ? ' (' + r.chance + ' %)' : '');
        let cls; let txt;
        if (r.have >= r.n && !r.more) { cls = 'ok'; txt = '✓ passt'; }
        else if (r.have >= r.n) { cls = 'muted'; txt = '↑ ' + r.more + ' zu viel'; }
        else if (r.have + r.maybe >= r.n) { cls = 'warn'; txt = '? nur vielleicht: ' + r.have + ' sicher, ' + r.maybe + ' je nach Fahrzeug'; }
        else if (maybe) { cls = 'muted'; txt = '? vielleicht nötig, gemerkt ' + r.have; }
        else { cls = 'err'; txt = '✗ zu wenig: ' + r.have + ' von ' + r.n; }
        const row = h('div', { class: 'laa-cmp-r' }, h('span', { class: cls }, txt), ' ', lab);
        if (r.have < r.n) {
          // Vorschlag: die einfachste AAO, die genau dieses Fahrzeug bringt (z. B. „AH DLE“ statt ganzem „THW BrR Zg“)
          const left = r.n - r.have;
          const keys = CLASS_MAP[r.label] || [];
          const tset = new Set(r.types.map(String));
          const singles = aaosNow.filter((x) => x.single && /^\d+$/.test(x.id) && (keys.includes(x.single) ||
            (/^t:/.test(x.single) && x.single.slice(2).split(',').every((t) => tset.has(t)))) && !(noRdOn() && aaoHasRd(x) && !r.rd))
            .map((x) => ({ x, clicks: Math.ceil(left / (x.per || 1)) })).sort((p, q) => (p.clicks * (p.x.per || 1) - left) - (q.clicks * (q.x.per || 1) - left) || p.clicks - q.clicks || p.x.caption.length - q.x.caption.length);
          const m0 = resolveMapping(r.label, aaosNow, left);
          const m = (m0 && m0.aao && m0.aao.single) || !singles.length ? m0 : { aao: singles[0].x, per: singles[0].x.per || 1 };
          if (m && /^\d+$/.test(m.aao.id)) {
            const clicks = Math.ceil((r.n - r.have) / (m.per || 1));
            row.append(' ', h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'In die Merkung übernehmen', onclick: () => { editLearned(m.aao.id, clicks); } }, '+ ' + clicks + '× ' + m.aao.caption));
          }
        }
        rows.push(row);
      });
      Object.entries(c.extra).forEach(([k, n]) => rows.push(h('div', { class: 'laa-cmp-r' }, h('span', { class: 'warn' }, '+ zusätzlich'), ' ' + n + '× ' + k + ' (keine Anforderung)')));
      if (c.water) rows.push(h('div', { class: 'laa-cmp-r muted' }, 'Wasserbedarf laut Einsatz: ' + c.water.toLocaleString('de-DE') + ' l (nicht geprüft)'));
      if (c.transport != null && c.P) rows.push(h('div', { class: 'laa-cmp-r muted' }, 'Transport ins Krankenhaus: ' + c.transport + ' %'));
      rows.forEach((r) => cmpEl.append(r));
    };
    addBtn.onclick = () => { addOpen = !addOpen; refresh(); };
    restBtn.onclick = () => {
      if (applying) return;
      const ids = readRest();
      if (!ids) { showRest(); return; }
      const before = checkedIds();
      ids.forEach((id) => { const c = document.getElementById('vehicle_checkbox_' + id) || document.querySelector('.vehicle_checkbox[value="' + id + '"]'); if (c && !c.checked && !c.disabled) c.click(); });
      writeRest(null);
      const l = limitSelection(before);
      showRest();
      panel.status((checkedIds().size - before.size) + ' zurückgestellte(s) Fahrzeug(e) vorgewählt.' + limitText(l) + ' Prüfen und selbst alarmieren.', 'muted');
    };
    rdBtn.onclick = async () => {
      if (applying) return;
      rdBtn.disabled = true;
      ALLOW_RD = true;
      try {
        AAOS = null;
        const rp = await buildRdPlan(info);
        showPlan(rp);
        if (!rp.steps.length) panel.status('Kein Rettungsdienst vorzuwählen.' + (rp.note ? ' ' + rp.note : ''), 'warn');
        else await applyPlan(rp, panel);
      } catch (e) { panel.status('Fehler: ' + e.message, 'warn'); }
      ALLOW_RD = false;
      rdBtn.disabled = false;
    };
    // Markierung „fehlerhaft“: gilt für den Schlüssel der gemerkten Zuordnung (sonst diese Einsatzart)
    const flagKey = () => { const lf = findLearned(info); return lf && !lf.variant ? lf.key : info.key; };
    const findFlag = () => {
      const F = S.flags || {};
      const k = [flagKey(), info.key].find((x) => F[x]) || Object.keys(F).find((x) => normKey(x) === normKey(info.key));
      return k ? { key: k, flag: F[k] } : null;
    };
    const missingNow = () => {
      const parts = [];
      const mt = document.getElementById('missing_text');
      const t = mt ? mt.textContent.replace(/\s+/g, ' ').trim() : '';
      if (t) parts.push(t);
      LAST_GAME_MSGS.forEach((m) => { if (!parts.includes(m)) parts.push(m); });
      return parts.join(' | ').slice(0, 300);
    };
    const clearFlag = (silent) => {
      const f0 = findFlag();
      if (!f0) return false;
      saveSettings((f) => { f.flags = Object.assign({}, f.flags); delete f.flags[f0.key]; });
      if (!silent) panel.status('Markierung entfernt.', 'ok');
      return true;
    };
    flagBtn.onclick = () => {
      if (findFlag()) { clearFlag(); refresh(); return; }
      const key = flagKey();
      saveSettings((f) => { f.flags = Object.assign({}, f.flags, { [key]: { t: Date.now(), name: info.name, note: missingNow() } }); });
      refresh().then(() => panel.status('Als fehlerhaft markiert. Beim nächsten Einsatz dieser Art (' + key + ') wird das Feld umrahmt.', 'warn'));
    };
    const refresh = async () => {
      AAOS = null;
      plan = await buildPlan(info);
      listEl.innerHTML = '';
      const learned = findLearned(info);
      const fl = findFlag();
      panel.classList.toggle('laa-flagged', !!fl);
      flagBtn.classList.toggle('primary', !!fl);
      flagBtn.title = fl ? 'Markierung „fehlerhaft“ entfernen' : flagBtn.title.replace(/^Markierung „fehlerhaft“ entfernen$/, 'Auswahl als fehlerhaft markieren');
      if (fl) {
        const d = new Date(fl.flag.t || Date.now());
        const when = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        listEl.append(h('div', { class: 'laa-flag' }, '⚑ Auswahl am ' + when + ' als fehlerhaft markiert' + (fl.flag.note ? ': ' + fl.flag.note : '') + '. Bitte anpassen (− + ✕, „+“ oder neu merken). ',
          h('button', { type: 'button', class: 'laa-btn laa-mini', onclick: () => { clearFlag(); refresh(); } }, 'Markierung entfernen')));
      }
      // Nur die Merkung einer anderen Variante geladen: deutlich rot sagen, welche, und was abweicht
      const vi = plan.variantInfo;
      titleLoaded.textContent = vi ? ' · geladen: ' + vi.loaded : '';
      if (vi) {
        const fmt = (l) => l.map((r) => r.n + '× ' + r.label).join(', ');
        const nMore = vi.more.reduce((n, r) => n + r.n, 0); const nLess = vi.less.reduce((n, r) => n + r.n, 0);
        listEl.append(h('div', { class: 'laa-variant' },
          h('b', null, 'Für Einsatzart ' + info.key + ' ist nichts gemerkt. '), 'Geladen wurde die Merkung von ' + vi.loaded + '. ',
          !vi.checked ? 'Die Anforderungen beider Varianten ließen sich nicht vergleichen, bitte Auswahl prüfen. ' : null,
          vi.checked && !nMore && !nLess && !vi.water ? 'Laut Einsatzarten brauchen beide dieselben Fahrzeuge. ' : null,
          nMore ? nMore + ' Fahrzeug(e) zu wenig in der Merkung, werden ergänzt: ' + fmt(vi.more) + '. ' : null,
          vi.water ? vi.water.toLocaleString('de-DE') + ' l Wasser mehr, wird ergänzt. ' : null,
          nLess ? nLess + ' Fahrzeug(e) zu viel: ' + fmt(vi.less) + ', bitte abwählen. ' : null,
          'Auswahl prüfen und mit „Für diese Einsatzart merken“ eine eigene Merkung für ' + info.key + ' anlegen.'));
      }
      // Nur eine Merkung genau dieser Einsatzart löschen lassen, nie die geladene einer anderen Variante
      forgetBtn.style.display = learned && !plan.learnedVariant ? '' : 'none';
      addBtn.style.display = '';
      cmpBtn.style.display = learned ? '' : 'none';
      cmpBtn.classList.toggle('primary', cmpOpen);
      if (cmpOpen && learned) showCompare(); else cmpEl.style.display = 'none';
      listEl.append(h('div', { class: 'muted' }, 'Quelle: ' + (plan.source || '–')));
      if (plan.steps.length) listEl.append(h('ul', null, plan.steps.map((s) => h('li', s.title ? { title: 'Gleichwertig: ' + s.title } : null, s.clicks + '× ', h('b', null, s.aao.caption), h('span', { class: 'muted' }, '  ← ' + s.label + (s.how === 'erkannt' ? ' (automatisch erkannt)' : '')),
        s.extraLabel ? h('span', { class: 'laa-edit' },
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal weniger', onclick: () => editLearned(null, null, { label: s.extraLabel, delta: -1 }) }, '−'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal mehr', onclick: () => editLearned(null, null, { label: s.extraLabel, delta: +1 }) }, '+'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'für diese Einsatzart nicht vorwählen', onclick: () => editLearned(null, null, { label: s.extraLabel, delta: null }) }, '✕')) :
        s.learnedId ? h('span', { class: 'laa-edit' },
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal weniger', onclick: () => editLearned(s.learnedId, -1) }, '−'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal mehr', onclick: () => editLearned(s.learnedId, +1) }, '+'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'aus der Merkung entfernen', onclick: () => editLearned(s.learnedId, null) }, '✕')) : null))));
      {
        // Weiteren AAO-Knopf hinzufügen: bei gemerkten Einsatzarten in die Merkung und gleich vorwählen,
        // sonst nur vorwählen (zählt für „Für diese Einsatzart merken“ mit)
        // Eigene Auswahlliste im Feld statt <select>: die Liste des Browsers ragt im Einsatzfenster über den Rand
        // und ist im dunklen Schema kaum lesbar. Eintippen filtert.
        const all = aaoButtons().map((b) => ({ id: b.id.slice(4), cap: captionOf(b) })).filter((x) => /^\d+$/.test(x.id) && x.cap)
          .sort((a, b) => a.cap.localeCompare(b.cap, 'de', { numeric: true }));
        const pick = h('div', { class: 'laa-pick', style: { display: 'none' } });
        const inp = h('input', { type: 'text', class: 'laa-mini-sel', placeholder: 'AAO hinzufügen …', autocomplete: 'off' });
        const fill = () => {
          const q = norm(inp.value);
          pick.innerHTML = '';
          const hits = all.filter((x) => !q || norm(x.cap).includes(q));
          hits.forEach((x) => pick.append(h('div', { class: 'laa-pick-i', onmousedown: (e) => { e.preventDefault(); pick.style.display = 'none'; addAao(x.id, x.cap); } }, x.cap)));
          if (!hits.length) pick.append(h('div', { class: 'muted', style: { padding: '2px 6px' } }, 'keine AAO gefunden'));
        };
        inp.onfocus = () => { fill(); pick.style.display = ''; };
        inp.oninput = fill;
        inp.onblur = () => { setTimeout(() => { pick.style.display = 'none'; }, 150); };
        inp.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Escape') { inp.blur(); }
          if (e.key === 'Enter') { e.preventDefault(); const f = pick.querySelector('.laa-pick-i'); if (f) f.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); }
        };
        // eigene Klasse statt „row“: Bootstrap im Spiel gibt .row negative Außenabstände (ragte links über den Rand)
        if (addOpen) {
          listEl.append(h('div', { class: 'laa-addrow' }, h('div', { class: 'laa-flex' }, inp,
            h('span', { class: 'muted' }, !plan.learnedKey ? ' Klick wählt die AAO gleich vor (merken mit „Für diese Einsatzart merken“).' : plan.learnedVariant ? ' Klick wählt vor und merkt für diese Variante (' + info.key + ').' : ' Klick wählt vor und übernimmt die AAO in die Merkung.')), pick));
          setTimeout(() => inp.focus(), 0);
        }
      }
      if (plan.unmapped.length) listEl.append(h('div', { class: 'warn' }, 'Ohne AAO-Zuordnung: ' + plan.unmapped.join(', ') + ' (⚙ → Zuordnung)'));
      if (plan.replaced && plan.replaced.length) listEl.append(h('div', { class: 'muted' }, 'Ersatzfahrzeuge angerechnet: ' + plan.replaced.join('; ')));
      if (plan.skipped.length) listEl.append(h('div', { class: 'muted' }, 'Nicht vorgewählt: ' + plan.skipped.join(', ')));
      if (plan.note) listEl.append(h('div', { class: 'muted' }, plan.note));
      runBtn.disabled = !plan.steps.length;
      panel.status(plan.steps.length ? 'Bereit. Der Alarm wird nie automatisch ausgelöst.' : 'Nichts vorzuwählen.');
    };

    // Gemerkte Zuordnung direkt ändern: delta +1/−1, null = entfernen. Bei übernommener Variante als eigene Merkung
    // für genau diese Variante speichern.
    const addAao = async (id, cap) => {
      if (applying) return;
      if (plan && plan.learnedKey) editLearned(id, +1);
      clickLog[id] = (clickLog[id] || 0) + 1;
      const before = checkedCount();
      await clickAao(id);
      await settle();
      panel.status('„' + cap + '“ geklickt: ' + Math.max(0, checkedCount() - before) + ' Fahrzeug(e) dazu vorgewählt.' + (plan && plan.learnedKey ? ' In der Merkung ergänzt.' : ''), 'ok');
    };
    const editLearned = (aaoId, delta, extraEdit) => {
      if (!plan || !plan.learnedKey) return;
      const from = plan.learnedVariant ? plan.learnedKey : plan.learnedKey;
      const target = plan.learnedVariant ? info.key : plan.learnedKey;
      saveSettings((f) => {
        f.learned = Object.assign({}, f.learned);
        const src = f.learned[from] || { picks: {} };
        const e = { name: src.name || info.name, picks: Object.assign({}, src.picks), t: Date.now() };
        // Zusatz-Anforderungen dieser Variante bleiben erhalten (sonst verschwänden sie mit der ersten Änderung)
        const extra = (plan.extraNeeds || []).map((r) => ({ label: r.label, n: r.n }));
        if (aaoId != null) {
          const id = String(aaoId);
          if (delta == null) delete e.picks[id];
          else { e.picks[id] = Math.max(0, (e.picks[id] || 0) + delta); if (!e.picks[id]) delete e.picks[id]; }
        }
        if (extraEdit) {
          const x = extra.find((r) => r.label === extraEdit.label);
          if (x) { x.n = extraEdit.delta == null ? 0 : Math.max(0, x.n + extraEdit.delta); }
        }
        const ex = extra.filter((r) => r.n > 0);
        if (ex.length) e.extra = ex;
        f.learned[target] = e;
      });
      clearFlag(true);
      refresh().then(() => panel.status('Merkung geändert (' + (plan.learnedVariant ? info.key : target) + ').', 'ok'));
    };
    runBtn.onclick = () => plan && applyPlan(plan, panel);
    // Ist beim Öffnen nichts zu tun gewesen (Meldung des Spiels kam evtl. erst später), neu einlesen
    hotkeyRun = async () => {
      if (applying) return;
      if (readRest()) { restBtn.click(); return; }
      if (runBtn.disabled) { try { await refresh(); } catch (e) { /* Status zeigt refresh */ } }
      if (!runBtn.disabled) runBtn.click();
    };
    installHotkey();
    learnBtn.onclick = () => {
      const picks = Object.assign({}, clickLog);
      if (!Object.keys(picks).length) { panel.status('Klicke zuerst die gewünschten AAO-Knöpfe selbst an, dann „merken“.', 'warn'); return; }
      const entry = { name: info.name, picks, t: Date.now() };
      if (!saveSettings((f) => { f.learned = Object.assign({}, f.learned, { [info.key]: entry }); })) return;
      clearFlag(true);
      panel.status('Gemerkt für Einsatzart ' + info.key + (info.name ? ' (' + info.name + ')' : '') + '.', 'ok');
      refresh();
    };
    forgetBtn.onclick = async () => {
      const lf = findLearned(info);
      // Früher wurde hier auch die Merkung der Grundart oder einer anderen Variante gelöscht, wenn für diese
      // Variante nichts gemerkt war (z. B. 695+b beim Löschen in einem 695-Fenster)
      if (!lf || lf.variant) { panel.status('Für Einsatzart ' + info.key + ' ist nichts gemerkt. Die geladene Merkung ' + (lf ? 'von ' + lf.key + ' ' : '') + 'bleibt erhalten. Löschen geht unter ⚙ → Gemerkte Einsatzarten.', 'warn'); return; }
      const key = lf.key; const old = lf.entry;
      saveSettings((f) => { f.learned = Object.assign({}, f.learned); delete f.learned[key]; });
      await refresh();
      panel.status('Merkung für Einsatzart ' + key + ' gelöscht. ', 'ok');
      statusEl.append(h('button', { type: 'button', class: 'laa-btn', onclick: () => {
        saveSettings((f) => { f.learned = Object.assign({}, f.learned); if (!f.learned[key]) f.learned[key] = old; });
        refresh().then(() => panel.status('Merkung für Einsatzart ' + key + ' wiederhergestellt.', 'ok'));
      } }, 'Rückgängig'));
    };

    try {
      await refresh();
      if (showRest()) panel.status('Vom letzten Alarm sind noch Fahrzeuge zurückgestellt: „Rest vorwählen“' + (S.hotkey ? ' (' + keyLabel(S.hotkey) + ')' : '') + '.', 'warn');
      else if (S.autoSelect && plan.steps.length && (!S.onlyIfEmpty || checkedCount() === 0)) await applyPlan(plan, panel);
    } catch (e) {
      panel.status('Fehler: ' + e.message, 'warn');
    }
  }

  /* ---------- Einstellungen ---------- */
  let UI = { tab: 'map' };
  function openUI(tab) {
    S = loadSettings();
    loadGameTypes(false).then((n) => { if (n && document.getElementById('laa-overlay')) render(); });
    if (document.getElementById('laa-overlay')) return;
    ensureStyle();
    UI.tab = tab || 'map';
    document.body.append(h('div', { id: 'laa-overlay', onclick: (e) => { if (e.target.id === 'laa-overlay') closeUI(); } },
      h('div', { id: 'laa-box', class: themeClass() },
        h('header', null, h('h3', null, 'Alarm-Assistent'), h('button', { class: 'laa-btn', onclick: closeUI }, 'Schließen')),
        h('div', { id: 'laa-tabs' }), h('div', { id: 'laa-body' }), h('div', { id: 'laa-foot' }))));
    render();
  }
  function closeUI() { const o = document.getElementById('laa-overlay'); if (o) o.remove(); }
  function setFoot(...kids) { const f = document.getElementById('laa-foot'); if (f) { f.innerHTML = ''; f.append(...kids.flat().filter((x) => x != null)); } }
  function render() {
    const tabs = document.getElementById('laa-tabs'); if (!tabs) return;
    tabs.innerHTML = '';
    [['map', 'Zuordnung Anforderung → AAO'], ['learned', 'Gemerkte Einsatzarten'], ['settings', 'Einstellungen']].forEach(([id, l]) =>
      tabs.append(h('button', { class: UI.tab === id ? 'on' : '', onclick: () => { UI.tab = id; render(); } }, l)));
    const body = document.getElementById('laa-body'); body.innerHTML = ''; setFoot('');
    Promise.resolve({ map: renderMap, learned: renderLearned, settings: renderSettings }[UI.tab](body))
      .catch((e) => body.append(h('p', { style: { color: '#ff7b72' } }, 'Fehler: ' + e.message)));
  }

  async function renderMap(body) {
    body.append(h('p', { class: 'muted' }, 'Lade deine AAO …'));
    AAOS = null;
    aaosLoaded = true;   // Zuordnungs-Seite: immer frisch vom Spiel
    const aaos = await loadAaos();
    body.innerHTML = '';
    if (!aaos.length) { body.append(h('p', null, 'Keine AAO gefunden. Bist du eingeloggt?')); return; }
    const t = clone(S.map);
    const cache = readReqCache();
    const seen = new Set(KNOWN_LABELS);
    Object.values(cache).forEach((e) => (e.req || []).forEach((r) => seen.add(r.label)));
    Object.keys(t).forEach((l) => seen.add(l));
    const filter = h('input', { type: 'text', placeholder: 'Filter …', oninput: () => draw() });
    const onlyOpen = h('input', { type: 'checkbox', onchange: () => draw() });
    body.append(h('p', { class: 'muted' }, 'Für jede Anforderung der Einsatz-Hilfeseiten: welcher deiner AAO-Knöpfe deckt sie ab, und wie viele Fahrzeuge bringt ein Klick? „automatisch“ sucht eine AAO mit passendem Namen (z. B. „LF“, „ELW 1“, „DLK“). Wird mehr gebraucht als ein Klick bringt, klickt das Script die AAO mehrmals.'),
      h('div', { class: 'row' }, filter, h('label', null, onlyOpen, ' nur Anforderungen ohne Treffer')));
    const tbody = h('tbody');
    body.append(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Anforderung'), h('th', null, 'AAO-Knopf'), h('th', null, 'Fahrzeuge pro Klick'), h('th', null, 'Ergebnis'))), tbody));
    const labels = Array.from(seen).sort((a, b) => a.localeCompare(b, 'de'));
    function draw() {
      tbody.innerHTML = '';
      const f = norm(filter.value);
      const saved = S.map; S.map = t; // Vorschau mit ungespeicherten Werten
      const fastRules = parseFastest(S.fastest, aaos);
      labels.forEach((label) => {
        if (f && !norm(label).includes(f)) return;
        const m = t[label] || (t[label] = { aao: '', per: 0 });
        const res = resolveMapping(label, aaos);
        if (onlyOpen.checked && res) return;
        const sel = h('select', { onchange: (e) => { m.aao = e.target.value; draw(); } },
          h('option', { value: '', selected: !m.aao }, 'automatisch'),
          h('option', { value: 'none', selected: m.aao === 'none' }, '– nie vorwählen –'),
          aaos.map((a) => h('option', { value: a.id, selected: String(m.aao) === a.id }, a.caption)));
        const per = h('input', { type: 'number', min: 0, step: 1, style: { width: '70px' }, value: m.per || '', placeholder: 'auto', oninput: (e) => { m.per = Number(e.target.value) || 0; } });
        tbody.append(h('tr', null, h('td', null, label), h('td', null, sel), h('td', null, per),
          h('td', { class: res || findRule(fastRules, label) ? '' : 'muted' }, findRule(fastRules, label) ? 'Regel „schnellstes Fahrzeug“ (Einstellungen): ' + findRule(fastRules, label).map((o) => LSS_TYPES[o.type] + (o.aaoName ? ' (' + o.aaoName + ')' : '')).join(', ') : res ? res.aao.caption + ' (' + res.per + ' je Klick, ' + res.how + ')' : 'kein Treffer')));
      });
      S.map = saved;
    }
    draw();
    setFoot(h('button', { class: 'laa-btn primary', onclick: () => {
      Object.keys(t).forEach((k) => { if (!t[k].aao && !t[k].per) delete t[k]; });
      saveSettings((f) => { f.map = t; }); setFoot(h('span', null, 'Gespeichert.'));
    } }, 'Speichern'));
  }

  function renderLearned(body) {
    const entries = Object.entries(S.learned);
    body.append(h('p', { class: 'muted' }, 'Im Einsatzfenster klickst du die passenden AAO-Knöpfe selbst und dann „Für diese Einsatzart merken“. Ab dann wählt das Script bei dieser Einsatzart genau diese Knöpfe vor (hat Vorrang vor der Zuordnung).'));
    if (!entries.length) { body.append(h('p', null, 'Noch nichts gemerkt.')); return; }
    loadAaos().then((aaos) => {
      const cap = (id) => (aaos.find((a) => a.id === id) || { caption: 'AAO ' + id }).caption;
      const tbody = h('tbody');
      entries.sort((a, b) => a[0].localeCompare(b[0], 'de', { numeric: true })).forEach(([key, v]) => {
        const fl = (S.flags || {})[key];
        tbody.append(h('tr', null, h('td', null, key, fl ? h('span', { style: { color: '#f0b44c' }, title: 'als fehlerhaft markiert' + (fl.note ? ': ' + fl.note : '') }, ' ⚑') : null), h('td', null, v.name || ''),
          h('td', null, Object.entries(v.picks || {}).map(([id, n]) => n + '× ' + cap(id)).join(', ')),
          h('td', null, h('button', { class: 'laa-btn', onclick: () => { saveSettings((f) => { f.learned = Object.assign({}, f.learned); delete f.learned[key]; }); render(); } }, 'Löschen'))));
      });
      body.append(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Einsatzart'), h('th', null, 'Name'), h('th', null, 'AAO'), h('th', null, ''))), tbody));
      renderLog(body, cap);
    });
  }
  // Verlauf der Merkungen mit „Wiederherstellen“
  function renderLog(body, cap) {
    const l = readLog();
    if (!l.list.length) return;
    const fmtE = (e) => (e && e.picks ? Object.entries(e.picks).map(([id, n]) => n + '× ' + cap(id)).join(', ') : '–');
    const tb = h('tbody');
    l.list.slice().reverse().slice(0, 60).forEach((x) => {
      const d = new Date(x.t);
      tb.append(h('tr', null,
        h('td', null, d.toLocaleDateString('de-DE') + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })),
        h('td', null, x.key), h('td', { style: /außerhalb/.test(x.act) ? { color: '#f0b44c' } : null }, x.act), h('td', { class: 'muted' }, x.win || ''),
        h('td', null, fmtE(x.old)),
        h('td', null, x.old && x.old.picks ? h('button', { class: 'laa-btn', title: 'Den Stand vor dieser Änderung wieder als Merkung für ' + x.key + ' speichern', onclick: () => {
          saveSettings((f) => { f.learned = Object.assign({}, f.learned, { [x.key]: Object.assign({}, x.old, { t: Date.now() }) }); });
          render();
        } }, 'Wiederherstellen') : null)));
    });
    body.append(h('h4', { style: { marginTop: '14px' } }, 'Verlauf'),
      h('p', { class: 'muted' }, 'Jede Änderung an den Merkungen, mit dem Fenster, in dem sie passiert ist, und dem Stand davor. „außerhalb“ heißt: nicht über den Alarm-Assistenten geändert, z. B. durch eine Wiederherstellung.'),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Wann'), h('th', null, 'Einsatzart'), h('th', null, 'Was'), h('th', null, 'Wo'), h('th', null, 'Stand davor'), h('th', null, ''))), tb));
  }

  function renderSettings(body) {
    const t = clone(S);
    // Regeln „schnellstes Fahrzeug“ sofort prüfen und das Ergebnis je Zeile zeigen
    const fastCheck = h('div', { style: { marginTop: '6px', fontSize: '12px' } });
    let fastAaos = AAOS;
    function showFastCheck() {
      fastCheck.innerHTML = '';
      checkFastest(t.fastest, fastAaos).forEach((r) => {
        fastCheck.append(h('div', { style: { color: r.ok && !r.problems.some((p) => !/trotzdem erkannt/.test(p)) ? '#6fcf73' : '#f0b44c' } },
          (r.ok ? '✓ ' : '⚠ ') + (r.label || '?') + ': ' + (r.ok ? r.text : 'wird nicht benutzt') + (r.problems.length ? ' (' + r.problems.join('; ') + ')' : '')));
      });
    }
    if (!fastAaos) loadAaos().then((a) => { fastAaos = a; showFastCheck(); }).catch(() => {});
    setTimeout(showFastCheck, 0);
    const field = (label, input) => h('div', { class: 'row' }, h('label', { style: { minWidth: '230px' } }, label), input);
    const chk = (k, text) => h('label', null, h('input', { type: 'checkbox', checked: t[k], onchange: (e) => { t[k] = e.target.checked; } }), ' ' + text);
    body.append(h('fieldset', null, h('legend', null, 'Verhalten'),
      field('Beim Öffnen eines Einsatzes', chk('autoSelect', 'automatisch vorauswählen (sonst nur per Knopf „Vorauswählen“)')),
      field('', chk('onlyIfEmpty', 'nur wenn noch kein Fahrzeug angehakt ist')),
      field('Laufende Einsätze', chk('useMissing', '„Fehlende Fahrzeuge“ des Spiels nachalarmieren lassen (Vorauswahl)')),
      field('Taste für „Vorauswählen“', h('span', null,
        h('input', { type: 'text', readOnly: true, value: keyLabel(t.hotkey), style: { width: '110px' }, title: 'Hier klicken und die gewünschte Taste drücken',
          onkeydown: (e) => { e.preventDefault(); e.stopPropagation(); if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return; t.hotkey = e.key === 'Escape' ? '' : e.key; e.target.value = keyLabel(t.hotkey); } }),
        h('span', { class: 'muted' }, ' Feld anklicken und Taste drücken, Esc = aus. Wirkt nicht in Textfeldern.'))),
      field('', chk('rdHeli', 'Hubschrauber (RTH, RTH Winde, ITH) trotzdem vorwählen, RTW, NEF usw. bleiben ausgenommen')),
      field('Gleichwertige Fahrzeuge', chk('learnedFastest', 'statt einer Einzel-AAO (z. B. „DLK“, „GW-S“) das schnellste Fahrzeug aus der Liste „Ersatzfahrzeuge“ nehmen, auch von anderen Organisationen (gemerkte Einsatzarten und Vorschläge)')),
      field('FuStW ersetzen', chk('policeSwap', 'angehakte FuStW automatisch durch schnellere Polizeimotorräder oder Zivilstreifenwagen ersetzen, aber nur so viele, wie der Einsatz erlaubt („… durch Polizeimotorräder ersetzt werden können“). FuStW (DGL) bleiben immer.')),
      field('Popup „Es fehlen …“', chk('suppressAlert', 'nicht als Browser-Meldung zeigen, sondern im Feld des Assistenten')),
      field('', chk('subtractDriving', 'eigene Fahrzeuge auf Anfahrt davon abziehen (das Spiel zählt bei „fehlt“ nur Fahrzeuge vor Ort)')),
      field('Vorschläge', chk('onlyLearned', 'nur gemerkte Einsatzarten vorwählen (keine eigenen Vorschläge aus Einsatz-AAO oder Anforderungen)')),
      field('Einsatz-AAO', chk('useNameAao', 'AAO mit genau dem Einsatznamen hat Vorrang')),
      field('Rettungsdienst', chk('noRd', 'nie automatisch vorwählen (RTW, NEF, KTW, NAW …), auch nicht über Einsatz-AAO')),
      field('Höchstzahl je Alarm', h('span', null, h('input', { type: 'number', min: 0, max: 999, style: { width: '70px' }, value: t.maxPerAlarm, oninput: (e) => { t.maxPerAlarm = Number(e.target.value) || 0; } }),
        h('span', { class: 'muted' }, ' Fahrzeuge (0 = unbegrenzt). Darüber wird anteilig zurückgestellt, nach dem Alarmieren „Rest vorwählen“.'))),
      field('Fahrzeugliste', chk('loadAll', 'weitere Fahrzeuge nachladen, wenn die geladenen nicht reichen')),
      field('Wahrscheinliche Fahrzeuge', h('span', null, 'mitnehmen ab ', h('input', { type: 'number', min: 0, max: 101, style: { width: '70px' }, value: t.chanceMin, oninput: (e) => { t.chanceMin = Number(e.target.value); } }), ' %  ', h('span', { class: 'muted' }, '(101 = nie, 0 = immer)'))),
      field('Knopf „merken“', chk('learnHint', 'im Einsatzfenster anzeigen'))));
    body.append(h('fieldset', null, h('legend', null, 'Schnellstes Fahrzeug aus mehreren Typen'),
      h('p', { class: 'muted' }, 'Eine Zeile pro Anforderung: „Anforderung: Typ, Typ, Typ“. Es wird jeweils das schnellste freie Fahrzeug dieser Typen angehakt. Steht hinter einem Typ eine AAO in Klammern, wird bei diesem Typ stattdessen die AAO geklickt, z. B. damit das GKW mit seinem Zug kommt. Typnamen wie im Spiel (RW, HLF 20, GKW …).'),
      h('textarea', { rows: 4, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace' }, value: t.fastest, oninput: (e) => { t.fastest = e.target.value; showFastCheck(); } }),
      fastCheck,
      h('div', { class: 'row', style: { marginTop: '6px' } }, h('button', { class: 'laa-btn', onclick: (e) => { t.fastest = DEFAULT_FASTEST; e.target.closest('fieldset').querySelector('textarea').value = DEFAULT_FASTEST; showFastCheck(); } }, 'Vorgabe wiederherstellen'))));
    const repCheck = h('div', { style: { marginTop: '6px', fontSize: '12px' } });
    function showRepCheck() {
      repCheck.innerHTML = '';
      const labels = KNOWN_LABELS.concat(Object.keys(CLASS_MAP));
      String(t.replace || '').split(/\n/).map(parseReplaceLine).filter(Boolean).forEach((r) => {
        const probs = r.problems.slice();
        if (r.label && !labels.some((l) => norm(l) === norm(r.label))) {
          const near = labels.find((l) => similarLabel(l, r.label));
          probs.push(near ? 'heißt im Spiel „' + near + '“, wird trotzdem erkannt' : 'Anforderung unbekannt, schreib sie wie unter „Benötigte Fahrzeuge“');
        }
        if (!probs.length) return; // nur Zeilen mit Hinweisen zeigen
        repCheck.append(h('div', { style: { color: '#f0b44c' } }, '⚠ ' + (r.label || '?') + ': ' + probs.join('; ')));
      });
      if (!repCheck.childNodes.length) repCheck.append(h('div', { style: { color: '#6fcf73' } }, '✓ Alle Zeilen erkannt.'));
    }
    setTimeout(showRepCheck, 0);
    body.append(h('fieldset', null, h('legend', null, 'Ersatzfahrzeuge (was ersetzt was)'),
      h('p', { class: 'muted' }, 'Eine Zeile pro Anforderung: „Anforderung: Typ, Typ, …“ = diese Fahrzeugtypen erfüllen die Anforderung. Werden zwei Anforderungen gleichzeitig gebraucht und erfüllt ein Fahrzeug beide (z. B. FuStW (DGL) zählt auch als Funkstreifenwagen), wird es nur einmal gewählt: aus 4 FuStW + 1 DGL werden 3 FuStW + 1 DGL. Vorbefüllt nach der Liste von jxn_30 im LSS-Forum.'),
      h('textarea', { rows: 8, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace', whiteSpace: 'pre' }, value: t.replace, oninput: (e) => { t.replace = e.target.value; showRepCheck(); } }),
      repCheck,
      h('div', { class: 'row', style: { marginTop: '6px' } }, h('button', { class: 'laa-btn', onclick: (e) => { t.replace = DEFAULT_REPLACE; e.target.closest('fieldset').querySelector('textarea').value = DEFAULT_REPLACE; showRepCheck(); } }, 'Vorgabe wiederherstellen')),
      h('p', { class: 'muted', style: { marginTop: '10px' } }, 'Nicht als Ersatz verwenden (Fahrzeugtypen mit Komma getrennt): Diese Typen wählt der Assistent nicht als gleichwertiges Fahrzeug aus, außer eine Anforderung lässt nur solche Typen zu. Abrollbehälter werden nie direkt als Ersatz gewählt (sie brauchen einen WLF).'),
      h('textarea', { rows: 3, class: 'w-full', value: t.noSubst == null ? DEFAULT_NO_SUBST : t.noSubst, oninput: (e) => { t.noSubst = e.target.value; } }),
      h('div', { class: 'row', style: { marginTop: '6px' } }, h('button', { class: 'laa-btn', onclick: (e) => { t.noSubst = null; e.target.closest('div').previousElementSibling.value = DEFAULT_NO_SUBST; } }, 'Vorgabe wiederherstellen'))));
    body.append(h('fieldset', null, h('legend', null, 'AAO durch schnellere AAO ersetzen'),
      h('p', { class: 'muted' }, 'Je Zeile „AAO: Ersatz-AAO, …“. Beispiel „RTH: RTHI“: Wo sonst „RTH“ geklickt wird, nimmt der Assistent „RTHI“, wenn dessen Fahrzeug schneller da ist. Nur in diese Richtung, auch bei gemerkten Einsatzarten. Geht nur für AAO mit festen Fahrzeugtypen oder der Klasse RTH. Eine Winde ist damit nicht garantiert.'),
      h('textarea', { rows: 3, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace', whiteSpace: 'pre' }, value: t.aaoSwap || '', oninput: (e) => { t.aaoSwap = e.target.value; } })));
    const rdCheck = h('div', { style: { marginTop: '6px', fontSize: '12px' } });
    const showRdCheck = () => {
      rdCheck.innerHTML = '';
      parseRdRules(t.rdRules).forEach((r) => rdCheck.append(h('div', { style: { color: r.bad ? '#f0b44c' : '#6fcf73' } }, r.bad ? '⚠ „' + r.raw + '“ nicht verstanden' :
        '✓ ' + r.label + ': ' + (r.kind === 'pct' ? r.a + ' % der Patienten' : r.kind === 'per' ? r.a + ' je ' + r.b + ' Patienten' : r.kind === 'fix' ? r.a + ' fest' : 'Wahrscheinlichkeit laut Einsatz') + (r.min ? ', ab ' + r.min + ' Patienten' : ''))));
    };
    setTimeout(showRdCheck, 0);
    body.append(h('fieldset', null, h('legend', null, 'Knopf „RD“ (Rettungsdienst)'),
      field('Im Einsatzfenster', chk('rdButton', 'Knopf „RD“ anzeigen (aus = kein Knopf). Wählt auch vor, wenn „Rettungsdienst nie automatisch“ an ist, aber nur auf Klick.')),
      h('p', { class: 'muted' }, 'Je Zeile „Fahrzeug: Menge“, Fahrzeug wie unter Zuordnung (RTW, NEF, RTH, KdoW-LNA, KdoW-OrgL, ELW 1 (SEG), GRTW …). Menge: „100 %“ = Anteil der Patienten (aufgerundet), „2“ = feste Anzahl, „1 je 10“ = eins je 10 Patienten, „Einsatz“ = Wahrscheinlichkeit laut Einsatz (z. B. NEF 20 %). Dahinter optional „ab 10“ = erst ab 10 Patienten. Fahrzeuge auf Anfahrt und vor Ort werden abgezogen. Was ein Patient ausdrücklich braucht („Wir benötigen: NEF, LNA“), kommt immer mindestens dazu. Beispiel: „ELW 1 (SEG): 1 ab 10“, „NEF: 30 %“, „KdoW-OrgL: 1 ab 20“.'),
      h('textarea', { rows: 4, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace', whiteSpace: 'pre' }, value: t.rdRules, oninput: (e) => { t.rdRules = e.target.value; showRdCheck(); } }),
      rdCheck,
      h('div', { class: 'row', style: { marginTop: '6px' } }, h('button', { class: 'laa-btn', onclick: (e) => { t.rdRules = DEFAULT_RD_RULES; e.target.closest('fieldset').querySelector('textarea').value = DEFAULT_RD_RULES; showRdCheck(); } }, 'Vorgabe wiederherstellen'))));
    body.append(h('fieldset', null, h('legend', null, 'Darstellung'),
      field('Farbschema', h('select', { onchange: (e) => { t.theme = e.target.value; } },
        [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: t.theme === v }, l))))));
    const io = h('textarea', { rows: 6, class: 'w-full', placeholder: 'Export hier einfügen und „Import“ klicken' });
    body.append(h('fieldset', null, h('legend', null, 'Sichern / Übertragen'),
      h('p', { class: 'muted' }, 'Zuordnungen und gemerkte Einsatzarten als Text sichern oder auf einen anderen Rechner übertragen.'),
      io,
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('button', { class: 'laa-btn', onclick: () => { io.value = JSON.stringify(S, null, 1); io.select(); } }, 'Export anzeigen'),
        h('button', { class: 'laa-btn', onclick: () => {
          try { const imp = JSON.parse(io.value); if (!imp || typeof imp.map !== 'object') throw new Error('kein gültiger Export'); localStorage.setItem(STORE_KEY, JSON.stringify(imp)); S = loadSettings(); render(); }
          catch (e) { window.alert('Import fehlgeschlagen: ' + e.message); }
        } }, 'Import'),
        h('button', { class: 'laa-btn', onclick: () => { localStorage.removeItem(REQ_KEY); window.alert('Zwischenspeicher der Einsatzanforderungen geleert.'); } }, 'Anforderungs-Speicher leeren'),
        h('button', { class: 'laa-btn', onclick: () => {
          if (!window.confirm('Wirklich alle Einstellungen, Zuordnungen und gemerkten Einsatzarten löschen?')) return;
          localStorage.removeItem(STORE_KEY); localStorage.removeItem(REQ_KEY); S = loadSettings(); render();
        } }, 'Alles zurücksetzen'))));
    setFoot(h('button', { class: 'laa-btn primary', onclick: () => {
      const keys = ['autoSelect', 'onlyIfEmpty', 'useMissing', 'subtractDriving', 'learnedFastest', 'policeSwap', 'hotkey', 'suppressAlert', 'onlyLearned', 'useNameAao', 'noRd', 'loadAll', 'chanceMin', 'learnHint', 'theme', 'fastest', 'replace', 'rdHeli', 'aaoSwap', 'noSubst', 'maxPerAlarm', 'rdButton', 'rdRules'];
      saveSettings((f) => { keys.forEach((k) => { f[k] = t[k]; }); });
      const box = document.getElementById('laa-box'); if (box) box.className = themeClass();
      setFoot(h('span', null, 'Gespeichert.'));
    } }, 'Speichern'));
  }

  /* ---------- Menüeintrag auf der Hauptseite ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('laa-nav')) return;
    const item = () => h('li', { id: 'laa-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-bell', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Alarm-Assistent (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lng-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('laa-float')) {
      ensureStyle();
      document.body.append(h('button', { id: 'laa-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '34px', zIndex: 9999 }, onclick: () => openUI() }, 'Alarm-Assistent'));
    }
  }

  if (/^\/missions\/\d+/.test(location.pathname)) initMission();
  else if (window.top === window && (location.pathname === '/' || location.pathname === '')) addProfileEntry();

  // Für Tests ohne Spiel
  window.__lssAlarmAssistent = { checkFastest, parseFastest, parseHelpPage, parseMissing, resolveMapping, buildPlan, loadSettings, setSettings: (s) => { S = s; }, setAaos: (a) => { AAOS = a; } };
})();
