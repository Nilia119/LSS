// ==UserScript==
// @name         LSS Skriptzentrale
// @namespace    lss-skriptzentrale
// @version      1.2.0.202612310853
// @description  Alle eigenen LSS-Skripte in einem: Namensgenerator, Wachen-Namensgenerator, Alarm-Assistent, Sprechwunsch-Assistent, Ausbildungs-Filter, Verbandsschul-Lehrgänge, Personal-Übersicht, Ausbau-Planer, Krankenhaus-Übersicht, Statistik, Heatmap, Landkreise, Auslastung. Module im Profil-Menü unter „Skriptzentrale“ ein-/ausschalten, Einstellungen öffnen und sichern.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/LSS-Skriptzentrale.user.js
// @downloadURL  https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/LSS-Skriptzentrale.user.js
// @supportURL   https://github.com/Nilia119/LSS
// ==/UserScript==

// Automatisch gebaut von build.js am 2026-12-31T08:53:40.032Z – nicht von Hand ändern,
// sondern das Einzelskript bzw. src/kern.js bearbeiten und neu bauen.
(function () {
  'use strict';
  const VERSION = '1.2.0.202612310853';
  const CFG_KEY = 'lssSkriptzentrale.v1';

  /*
   * Wichtig: Die Skriptzentrale selbst macht im Spiel nichts. Sie startet nur die
   * eingeschalteten Module, zeigt ein Menü zum Ein-/Ausschalten und sichert
   * Einstellungen. Alles, was ein Modul im Spiel tut, bleibt wie im Einzelskript.
   */

  const MODULES = [
    /* ===== Modul: Namensgenerator 1.11.0 (lss-namensgenerator/LSS-Namensgenerator.user.js) ===== */
    Object.assign({"id":"namensgenerator","name":"Namensgenerator","version":"1.11.0","description":"Erzeugt Fahrzeugnamen nach eigenem Schema (FW, RD, Polizei, THW). Vorschau zuerst, umbenannt wird nur per Knopfdruck. Prüfmodus findet abweichende und doppelte Funkrufnamen.","storeKeys":["lssNamensgenerator.v1"],"themeKey":"lssNamensgenerator.v1","launchIds":["lng-nav","lng-float"],"hook":"__lssNamensgenerator","menuVisible":false,"tabUrl":null,"source":"lss-namensgenerator/LSS-Namensgenerator.user.js"}, { run: function () {
(function () {
  'use strict';

  const STORE_KEY = 'lssNamensgenerator.v1';
  const NBSP = ' ';

  /* ------------------------------------------------------------------ *
   * LSS-Fahrzeugtypen (ID -> Name), Stand Dezember 2026
   * ------------------------------------------------------------------ */
  const LSS_TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};

  const ORGS = {
    FW: 'Feuerwehr',
    RD: 'Rettungsdienst',
    POL: 'Polizei',
    THW: 'THW',
    SEG: 'SEG',
    BRSAR: 'BR/SAR (Berg-/Seenotrettung)',
    BEPOL: 'Bereitschaftspolizei',
    RTH: 'Rettungshubschrauber (RTH/ITH)',
    POLH: 'Polizeihubschrauber',
  };

  // LSS-Gebäudetyp -> Organisation (Voreinstellung, pro Wache änderbar)
  const BUILDING_ORG = {
    0: 'FW', 18: 'FW',                 // Feuerwache, Feuerwache (Kleinwache)
    2: 'RD', 20: 'RD', 5: 'RTH',       // Rettungswache (+Klein), Rettungshubschrauber-Station
    12: 'SEG', 15: 'SEG', 21: 'SEG',   // SEG, Wasserrettung, Rettungshundestaffel
    25: 'BRSAR', 26: 'BRSAR',          // Bergrettungswache, Seenotrettungswache
    6: 'POL', 19: 'POL', 11: 'BEPOL',  // Polizeiwache (+Klein), Bereitschaftspolizei
    13: 'POLH', 17: 'POL', 24: 'POL',  // Polizeihubschrauber-Station, Sondereinheiten, Reiterstaffel
    9: 'THW',
  };

  /* ------------------------------------------------------------------ *
   * Voreinstellungen (Kennzahlen nach dem Schema aus Niedersachsen)
   * Felder: org, type (LSS-Typ-ID), kuerzel, nr, fgr (THW), text,
   *         count ('' | 'gerade' | 'ungerade'), shift ('' | '0' | '+1' | '-1')
   * ------------------------------------------------------------------ */
  const r = (org, type, kuerzel, nr, extra) => Object.assign({ org, type, kuerzel, nr: String(nr), fgr: '', text: '', count: '', shift: '' }, extra || {});
  const DEFAULT_ROWS = [
    // Feuerwehr
    r('FW', 30, 'HLF', '48'), r('FW', 90, 'HLF', '46'), r('FW', 0, 'LF', '47'), r('FW', 1, 'LF', '45'),
    r('FW', 37, 'TSF', '41'), r('FW', 88, 'KLF', '49'), r('FW', 89, 'MLF', '42'), r('FW', 6, 'LF', '45'),
    r('FW', 7, 'LF', '47'), r('FW', 8, 'LF', '45'), r('FW', 9, 'LF', '44'),
    r('FW', 17, 'TLF', '20'), r('FW', 18, 'TLF', '21'), r('FW', 19, 'TLF', '20'), r('FW', 20, 'TLF', '20'),
    r('FW', 21, 'TLF', '21'), r('FW', 22, 'TLF', '23'), r('FW', 23, 'TLF', '25'), r('FW', 24, 'TLF', '25'),
    r('FW', 25, 'TLF', '26'), r('FW', 26, 'TLF', '25'), r('FW', 87, 'TLF', '25'), r('FW', 121, 'GTLF', '27'),
    r('FW', 166, 'PTLF', '28'),
    r('FW', 11, 'GW-L2S', '62'), r('FW', 13, 'GW-S 1K', '61'), r('FW', 14, 'GW-S 2K', '62'),
    r('FW', 15, 'GW-S 2KTr', '62'), r('FW', 16, 'GW-S KatS', '62'), r('FW', 143, 'Anh-S', '61'),
    r('FW', 2, 'DLK', '30'),
    r('FW', 3, 'ELW 1', '11', { text: ' C-Dienst' }), r('FW', 34, 'ELW 2', '12', { text: ' B-Dienst' }),
    r('FW', 4, 'RW', '52'), r('FW', 5, 'GW-A', '56'), r('FW', 10, 'GW-ÖL', '59'), r('FW', 12, 'GW-Mess', '70'),
    r('FW', 27, 'GW-G', '73'), r('FW', 33, 'GW-Hör', '59'), r('FW', 36, 'MTW', '17'), r('FW', 46, 'WLF', '66'),
    r('FW', 53, 'Dekon', '72'), r('FW', 57, 'FwK', '53'), r('FW', 118, 'TW 10000', '29'), r('FW', 120, 'TW 20000', '29'),
    r('FW', 63, 'GW-Tauch', '57'), r('FW', 64, 'GW-Wasser', '58'), r('FW', 70, 'Anh-MzB', '77'),
    r('FW', 83, 'GW-Werkfeuerwehr', '59'), r('FW', 84, 'ULF', '28'), r('FW', 85, 'TM 50', '38'), r('FW', 86, 'Tlö', '29'),
    r('FW', 75, 'FLF', '27'), r('FW', 76, 'RTF', '39'),
    r('FW', 104, 'GW-L1', '64'), r('FW', 105, 'GW-L2', '68'), r('FW', 106, 'MTW-L', '68'), r('FW', 107, 'LF-L', '43'),
    r('FW', 108, 'AB-L', '68'), r('FW', 111, 'Anh-NEA50', '55'), r('FW', 113, 'Anh-NEA200', '55'),
    r('FW', 179, 'AB-NEA50', '55'), r('FW', 180, 'AB-NEA200', '55'),
    r('FW', 114, 'Gw-Lü', '59'), r('FW', 115, 'Anh-Lü', '59'), r('FW', 116, 'AB-Lü', '59'),
    r('FW', 126, 'MTW-D', '15'), r('FW', 128, 'ELW 1-D', '11', { text: ' C-Dienst' }), r('FW', 129, 'ELW 2-D', '12', { text: ' B-Dienst' }),
    r('FW', 138, 'GW-V', '76'), r('FW', 139, 'GW-Küche', '76'), r('FW', 140, 'MTW-V', '16'), r('FW', 141, 'Anh-FKH', '76'),
    r('FW', 162, 'RW Schiene', '54'), r('FW', 163, 'LF Schiene', '54'), r('FW', 164, 'AB-Schiene', '54'),
    r('FW', 167, 'SLF', '28'), r('FW', 168, 'Anh-Slm', '59'), r('FW', 169, 'AB-SLM', '59'), r('FW', 170, 'AB-W/S', '24'),
    r('FW', 185, 'GW-Tr', '59'), r('FW', 186, 'Anh-Tr', '59'),
    r('FW', 187, 'TLF-W', '21'), r('FW', 188, 'TLF-W', '25'), r('FW', 189, 'GTLF-W', '27'),
    r('FW', 190, 'GW-WB', '59'), r('FW', 191, 'Anh-WB', '59'), r('FW', 192, 'AB-WB', '59'),
    r('FW', 47, 'AB-Rüst', '52'), r('FW', 48, 'AB-A', '56'), r('FW', 49, 'AB-ÖL', '59'), r('FW', 54, 'AB-Dekon', '72'),
    r('FW', 62, 'AB-S', '62'), r('FW', 71, 'AB-MzB', '77'), r('FW', 77, 'AB-G', '73'), r('FW', 78, 'AB-Einsatzleitung', '12'),
    r('FW', 117, 'AB-Tank', '24'), r('FW', 119, 'AB-Lösch', '24'), r('FW', 142, 'AB-Küche', '76'),
    // Rettungsdienst
    r('RD', 28, 'RTW', '83'), r('RD', 29, 'NEF', '82'), r('RD', 74, 'NAW', '81'),
    r('RD', 55, 'Z KdoW-LNA', '07', { count: 'gerade' }), r('RD', 56, 'Y KdoW-OrgL', '08', { count: 'ungerade' }),
    r('RD', 73, 'GRTW', '88'), r('RD', 38, 'KTW', '92'), r('RD', 97, 'ITW', '87'),
    // Polizei (Nr = Nummernbereich)
    r('POL', 32, 'FuStW', '21-39'), r('POL', 103, 'FuStW (DGL)', '11-19'), r('POL', 98, 'ZStW', '71-89'),
    r('POL', 184, 'FuStW (AP)', '41-59'), r('POL', 95, 'PolKrad', '15-29'), r('POL', 52, 'GefKw', '61-63'),
    r('POL', 94, 'DHuFüKW', '64-69'),
    // THW (gleicher Typ mehrfach = 1., 2., ... Fahrzeug dieses Typs auf der Wache)
    r('THW', 39, 'GKW', '51', { fgr: '22' }), r('THW', 41, 'MzGW', '55', { fgr: '24' }), r('THW', 110, 'NEA50', '78', { fgr: '24' }),
    r('THW', 40, 'MTW-TZ', '10', { fgr: '21' }),
    r('THW', 39, 'GKW', '51', { fgr: '27' }), r('THW', 41, 'MzGW', '55', { fgr: '28' }), r('THW', 110, 'NEA50', '78', { fgr: '28' }),
    r('THW', 40, 'MTW-TZ', '10', { fgr: '26' }),
    r('THW', 42, 'LKW K9', '62', { fgr: '42' }), r('THW', 43, 'BRmG R', '72', { fgr: '42' }), r('THW', 45, 'MLW 5', '78', { fgr: '42' }),
    r('THW', 44, 'A-DLE', '35', { fgr: '42' }),
    r('THW', 69, 'TKW', '56', { fgr: '62' }), r('THW', 65, 'LKW 7 Lkr 19 tm W', '45', { fgr: '62' }),
    r('THW', 66, 'A-MzB', '82', { fgr: '62', shift: '0' }), r('THW', 67, 'A-SchlB', '85', { fgr: '62', shift: '+1' }),
    r('THW', 68, 'A-MzAB', '81', { fgr: '62', shift: '-1' }),
    r('THW', 93, 'MTW-O', '25', { fgr: '44' }), r('THW', 93, 'MTW-O', '26', { fgr: '44' }),
    r('THW', 92, 'Hund', '78', { fgr: '44' }), r('THW', 92, 'Hund', '781', { fgr: '44' }),
    r('THW', 109, 'MzGW SB', '55', { fgr: '38' }),
    r('THW', 122, 'LKW 7 Lbw E', '43', { fgr: '32' }), r('THW', 112, 'NEA200', '78', { fgr: '32' }),
    r('THW', 125, 'MTW-Tr UL', '25', { fgr: '76' }),
    r('THW', 144, 'FüKW', '11', { fgr: '16' }), r('THW', 145, 'FüKomKW', '12', { fgr: '17' }), r('THW', 146, 'A-FüLa', '78', { fgr: '17' }),
    r('THW', 147, 'FmKW', '13', { fgr: '19' }), r('THW', 148, 'MTW-K', '25', { fgr: '19' }),
    r('THW', 177, 'MTW-V', '25', { fgr: '64' }), r('THW', 176, 'LKW 7 Lbw V', '43', { fgr: '64' }), r('THW', 178, 'Anh-12', '78', { fgr: '64' }),
    r('THW', 181, 'MzGW BrB', '55', { fgr: '22' }), r('THW', 182, 'Mkran', '47', { fgr: '22' }), r('THW', 183, 'A-Plf BrB', '78', { fgr: '22' }),
    r('THW', 124, 'MTW-OV', '25', { fgr: '86' }), r('THW', 124, 'MTW-OV', '26', { fgr: '86' }),
    r('THW', 100, 'MLW 4', '34', { fgr: '48' }), r('THW', 123, 'LKW 7 Lbw WP', '43', { fgr: '48' }),
    r('THW', 101, 'A-SwPu', '78', { fgr: '48' }), r('THW', 102, 'Anh-7', '781', { fgr: '48' }),
  ];
  // Ab Version 1.1: Fahrzeuge ohne Regel in der Excel-Tabelle. Nr. ist noch leer -> es wird
  // kein Name erzeugt, bis du im Reiter „Fahrzeugtypen“ eine Nr. einträgst.
  const n = (org, type, kuerzel) => r(org, type, kuerzel, '', { addedIn: '1.1' });
  DEFAULT_ROWS.push(
    // Rettungsdienst
    n('RD', 31, 'RTH'), n('RD', 193, 'ITH'), n('RD', 58, 'KTW-B'),
    // Polizei
    n('POL', 50, 'GruKw'), n('POL', 51, 'FüKW'), n('POL', 35, 'leBefKw'), n('POL', 72, 'WaWe 10'),
    n('POL', 61, 'Pol-Hubschrauber'), n('POL', 156, 'Pol-Hubschrauber W'),
    n('POL', 79, 'SEK-ZF'), n('POL', 80, 'SEK-MTF'), n('POL', 81, 'MEK-ZF'), n('POL', 82, 'MEK-MTF'),
    n('POL', 165, 'LauKw'), n('POL', 134, 'Pferdetrsp. kl'), n('POL', 135, 'Pferdetrsp. gr'),
    n('POL', 136, 'Anh Pferdetrsp'), n('POL', 137, 'Zugfzg Pferdetrsp'),
    // SEG, Wasserrettung, Rettungshunde
    n('SEG', 58, 'KTW-B'), n('SEG', 59, 'ELW 1 SEG'), n('SEG', 60, 'GW-San'), n('SEG', 38, 'KTW'), n('SEG', 28, 'RTW'),
    n('SEG', 130, 'GW-Bt'), n('SEG', 131, 'Bt-Kombi'), n('SEG', 133, 'Bt-LKW'), n('SEG', 132, 'Anh-FKH'),
    n('SEG', 171, 'GW-TeSi'), n('SEG', 172, 'LKW Technik'), n('SEG', 173, 'MTW-TeSi'), n('SEG', 174, 'Anh TeSi'), n('SEG', 175, 'Anh-NEA50'),
    n('SEG', 127, 'GW-UAS'), n('SEG', 91, 'RettHundFzg'),
    n('SEG', 64, 'GW-Wasser'), n('SEG', 63, 'GW-Tauch'), n('SEG', 70, 'MzB'),
    // Berg- und Seenotrettung
    n('BRSAR', 149, 'GW-Berg NEF'), n('BRSAR', 150, 'GW-Berg'), n('BRSAR', 151, 'ELW Berg'), n('BRSAR', 152, 'ATV'),
    n('BRSAR', 153, 'Hundestaffel Berg'), n('BRSAR', 154, 'Schneefzg'), n('BRSAR', 155, 'Anh Höhenrettung'),
    n('BRSAR', 158, 'GW-Höhenrettung Berg'),
    n('BRSAR', 159, 'SRK'), n('BRSAR', 160, 'SRB'), n('BRSAR', 161, 'SAR-Hubschrauber'),
    // Bereitschaftspolizei (ab 1.4)
  );
  // Ab 1.7: Bereitschaftspolizei nach deinem Schema „GruKw Bepo-NI III. Kp I. Zug GrpFhz-01“.
  // Text am Ende darf Platzhalter enthalten. Gleicher Typ mehrfach = 1., 2., … Fahrzeug (FüKw).
  // Züge einer Kompanie: I.–III. GruKw, IV.–V. SEK, VI.–VII. MEK, VIII. WaWe.
  const bp = (type, kuerzel, text) => r('BEPOL', type, kuerzel, '', { text, addedIn: '1.7' });
  const DEFAULT_BEPOL = [
    bp(94, 'DHuFüKw', 'Kompanie Fhz-{lfd2}'),
    bp(51, 'FüKw', 'Kompanie KpFhr'),
    bp(51, 'FüKw', 'Kp IV. Zug ZgFhr-02'),
    bp(51, 'FüKw', 'Kp V. Zug ZgFhr-03'),
    bp(51, 'FüKw', 'Kp VI. Zug ZgFhr-04'),
    bp(51, 'FüKw', 'Kp VII. Zug ZgFhr-05'),
    bp(52, 'GefKw', 'Kompanie'),
    bp(135, 'GroKavKw', 'Kompanie Fhz-{lfd2}'),
    bp(50, 'GruKw', 'Kp {zug}. Zug GrpFhz-{grp2}'),
    bp(137, 'KavKw', 'Kompanie Fhz-{lfd2}'),
    bp(134, 'KlKavKw', 'Kompanie Fhz-{lfd2}'),
    bp(136, 'Anh KavKw', 'Kompanie Fhz-{lfd2}'),
    bp(35, 'leBefKw', 'Kp I. Zug ZgFhr-01'),
    bp(35, 'leBefKw', 'Kp II. Zug ZgFhr-01'),
    bp(35, 'leBefKw', 'Kp III. Zug ZgFhr-01'),
    bp(35, 'leBefKw', 'Kp VIII. Zug ZgFhr-01'),
    bp(72, 'WaWe 10', 'Kp VIII. Zug WaWe-{lfd2}'),
    bp(165, 'LauKw', 'Kompanie'),
    // SEK: IV. und V. Zug, je 1 MTF (GrpFhz) und 3 ZF (ZivFhz)
    bp(80, 'SEK', 'Kp IV. Zug GrpFhz-01'), bp(80, 'SEK', 'Kp V. Zug GrpFhz-01'),
    bp(79, 'SEK', 'Kp IV. Zug ZivFhz-01'), bp(79, 'SEK', 'Kp IV. Zug ZivFhz-02'), bp(79, 'SEK', 'Kp IV. Zug ZivFhz-03'),
    bp(79, 'SEK', 'Kp V. Zug ZivFhz-01'), bp(79, 'SEK', 'Kp V. Zug ZivFhz-02'), bp(79, 'SEK', 'Kp V. Zug ZivFhz-03'),
    // MEK: VI. und VII. Zug, je 1 MTF (GrpFhz) und 3 ZF (ZivFhz)
    bp(82, 'MEK', 'Kp VI. Zug GrpFhz-01'), bp(82, 'MEK', 'Kp VII. Zug GrpFhz-01'),
    bp(81, 'MEK', 'Kp VI. Zug ZivFhz-01'), bp(81, 'MEK', 'Kp VI. Zug ZivFhz-02'), bp(81, 'MEK', 'Kp VI. Zug ZivFhz-03'),
    bp(81, 'MEK', 'Kp VII. Zug ZivFhz-01'), bp(81, 'MEK', 'Kp VII. Zug ZivFhz-02'), bp(81, 'MEK', 'Kp VII. Zug ZivFhz-03'),
  ];
  // Frühere Voreinstellungen der BePol: wer diese unverändert hat, bekommt die neuen
  const OLD_BEPOL_SIGS = [
    'DHuFüKw|Kompanie Fhz-{lfd2};FüKw|Kompanie KpFhr;FüKw|Kp IV. Zug ZgFhr-02;FüKw|Kp V. Zug ZgFhr-03;FüKw|Kp VI. Zug ZgFhr-04;FüKw|Kp VII. Zug ZgFhr-05;GefKw|Kompanie;GroKavKw|Kompanie Fhz-{lfd2};GruKw|Kp {zug}. Zug GrpFhz-{grp2};KavKw|Kompanie Fhz-{lfd2};KlKavKw|Kompanie Fhz-{lfd2};Anh KavKw|Kompanie Fhz-{lfd2};leBefKw|Kompanie Fhz-{lfd2};WaWe 10|Kompanie Fhz-{lfd2};LauKw|Kompanie Fhz-{lfd2}',
    'DHuFüKw|Kompanie Fhz-{lfd2};FüKw|Kompanie KpFhr;FüKw|Kp IV. Zug ZgFhr-02;FüKw|Kp V. Zug ZgFhr-03;FüKw|Kp VI. Zug ZgFhr-04;FüKw|Kp VII. Zug ZgFhr-05;GefKw|Kompanie;GroKavKw|Kompanie Fhz-{lfd2};GruKw|Kp {zug}. Zug GrpFhz-{grp2};KavKw|Kompanie Fhz-{lfd2};KlKavKw|Kompanie Fhz-{lfd2};Anh KavKw|Kompanie Fhz-{lfd2};leBefKw|Kompanie Fhz-{lfd2};WaWe 10|Kp VIII. Zug Fhz-{lfd2};LauKw|Kompanie Fhz-{lfd2}',
  ];
  const bepolSig = (rows) => rows.filter((x) => x.org === 'BEPOL').map((x) => x.kuerzel + '|' + (x.text || '')).join(';');
  // Ab 1.7: Hubschrauber. Die Kennung (Christoph 11, D-HPND) bleibt, nur das Kürzel vorne wird vereinheitlicht.
  // Ab 1.9 getrennt: Rettungshubschrauber (RTH) und Polizeihubschrauber (POLH).
  const lu = (org, type, kuerzel) => r(org, type, kuerzel, '', { addedIn: '1.9' });
  const DEFAULT_LUFT = [lu('RTH', 31, 'RTH'), lu('RTH', 157, 'RTH-W'), lu('RTH', 193, 'ITH'), lu('POLH', 61, 'PolHbs'), lu('POLH', 156, 'PolHbsW')];
  const LUFT_ORG = { 31: 'RTH', 157: 'RTH', 193: 'RTH', 61: 'POLH', 156: 'POLH' };
  DEFAULT_ROWS.push(...DEFAULT_BEPOL, ...DEFAULT_LUFT);



  // Region + Wachen-Kürzel -> Ort (Vorlage „Niedersachsen“)
  const DEFAULT_ORTE = `# Format: [REGION] als Überschrift, darunter KÜRZEL=Ort. Alles hinter # ist Kommentar.
# *=Ort legt den Standard-Ort einer Region fest (wenn das Kürzel fehlt oder unbekannt ist).
# Zeilen vor der ersten Überschrift gelten für alle Regionen.
K=Kater

[NI-H]  # Region Hannover
*=Hannover-Land
HAN=Hannover  # Hannover
BAR=Hannover-Land  # Barsinghausen
BUD=Hannover-Land  # Burgdorf
BUW=Hannover-Land  # Burgwedel
LGH=Hannover-Land  # Langenhagen
GRS=Hannover-Land  # Garbsen
GRD=Hannover-Land  # Gehrden
HEM=Hannover-Land  # Hemmingen
ISH=Hannover-Land  # Isernhagen
LAA=Hannover-Land  # Laatzen
LEH=Hannover-Land  # Lehrte
NRÜ=Hannover-Land  # Neustadt a Rbge
PAT=Hannover-Land  # Pattensen
RON=Hannover-Land  # Ronnenberg
SEH=Hannover-Land  # Sehnde
SLZ=Hannover-Land  # Seelze
SPR=Hannover-Land  # Springe
WEM=Hannover-Land  # Wedemark
WEN=Hannover-Land  # Wennigsen
WUN=Hannover-Land  # Wunstorf

[NI-DH]  # Diepholz
*=Diepholz
BRV=Diepholz  # Bruchhausen-Vilsen
BSS=Diepholz  # Bassum
BST=Diepholz  # Barnstorf
DPH=Diepholz  # Diepholz
KID=Diepholz  # Kirchdorf
LEM=Diepholz  # Lemförde
REH=Diepholz  # Rehden
SFW=Diepholz  # Schwaförden
SIB=Diepholz  # Siedenburg
STR=Diepholz  # Stuhr
SUL=Diepholz  # Sulingen
SYK=Diepholz  # Syke
TWI=Diepholz  # Twistringen
WEY=Diepholz  # Weyhe
WGF=Diepholz  # Wagenfeld

[NI-HM]  # Hameln-Pyrmont
*=Hameln
AER=Hameln  # Aerzen
COP=Hameln  # Coppenbrügge
EMM=Hameln  # Emmerthal
HAM=Hameln  # Hameln
HOD=Hameln  # Hessisch Oldendorf
MÜN=Hameln  # Bad Münder am Deister
PYR=Hameln  # Bad Pyrmont
SZH=Hameln  # Salzhemmendorf

[NI-HI]  # Hildesheim
*=Hildesheim
ALF=Hildesheim  # Alfeld (Leine)
ALG=Hildesheim  # Algermissen
BOC=Hildesheim  # Bockenem
DIE=Hildesheim  # Diekholzen
ELZ=Hildesheim  # Elze
GIE=Hildesheim  # Giesen
HAR=Hildesheim  # Harsum
HIL=Hildesheim  # Hildesheim
HOL=Hildesheim  # Holle
LBL=Hildesheim  # Samtgemeinde Leinebergland
NST=Hildesheim  # Nordstemmen
SAR=Hildesheim  # Sarstedt
SCH=Hildesheim  # Schellerten
SDF=Hildesheim  # Bad Salzdetfurth
SÖH=Hildesheim  # Söhlde

[NI-HOL]  # Holzminden
*=Holzminden
BEV=Holzminden  # Bevern
BOF=Holzminden  # Boffzen
BWP=Holzminden  # Bodenwerder-Polle
DEL=Holzminden  # Delligsen
EST=Holzminden  # Eschershausen-Stadtoldendorf
HZM=Holzminden  # Holzminden

[NI-SHG]  # Schaumburg
*=Schaumburg
AHN=Schaumburg  # Ahnsen
APE=Schaumburg  # Apelern
AUE=Schaumburg  # Auetal
AUH=Schaumburg  # Auhagen
BEC=Schaumburg  # Beckedorf
BUH=Schaumburg  # Buchholz
BÜB=Schaumburg  # Bückeburg
EEH=Schaumburg  # Heeßen
EIL=Schaumburg  # Bad Eilsen
HAG=Schaumburg  # Hagenburg
HAS=Schaumburg  # Haste
HEL=Schaumburg  # Helpsen
HES=Schaumburg  # Hespe
HEU=Schaumburg  # Heuerßen
HOH=Schaumburg  # Hohnhorst
HÜL=Schaumburg  # Hülsede
LAE=Schaumburg  # Lauenau
LAU=Schaumburg  # Lauenhagen
LDH=Schaumburg  # Lindhorst
LUH=Schaumburg  # Luhden
LÜD=Schaumburg  # Lüdersfeld
MEE=Schaumburg  # Meerbeck
MES=Schaumburg  # Messenkamp
NDW=Schaumburg  # Niedernwöhren
NEN=Schaumburg  # Bad Nenndorf
NIE=Schaumburg  # Nienstädt
NOR=Schaumburg  # Nordsehl
OBK=Schaumburg  # Obernkirchen
POH=Schaumburg  # Pohle
POL=Schaumburg  # Pollhagen
RIN=Schaumburg  # Rinteln
ROD=Schaumburg  # Rodenberg
SEG=Schaumburg  # Seggebruch
SGH=Schaumburg  # Sachsenhagen
STH=Schaumburg  # Stadthagen
SUT=Schaumburg  # Suthfeld
WIE=Schaumburg  # Wiedensahl
WÖL=Schaumburg  # Wölpinghausen`;

  // Ergebnis: { '': {KÜRZEL: Ort}, 'NI-H': {KÜRZEL: Ort, '*': Standard}, ... }
  function parseOrte(text) {
    const map = { '': {} };
    let region = '';
    String(text || '').split(/\r?\n/).forEach((line) => {
      const t = line.replace(/#.*$/, '').trim();
      if (!t) return;
      const sec = t.match(/^\[\s*([^\]]*)\s*\]$/);
      if (sec) { region = sec[1].trim().toUpperCase(); map[region] = map[region] || {}; return; }
      const m = t.match(/^([^=]+)=(.+)$/);
      if (!m) return;
      let key = m[1].trim().toUpperCase();
      let reg = region;
      const pre = key.match(/^([^:]+):(.+)$/);  // alternativ: NI-H:LGH=Hannover-Land
      if (pre) { reg = pre[1].trim(); key = pre[2].trim(); }
      map[reg] = map[reg] || {};
      map[reg][key] = m[2].trim();
    });
    return map;
  }
  // Ort für Region + Kürzel: erst in der Region, dann regionsübergreifend, dann Standard der Region
  function lookupOrt(region, kuerzel) {
    const m = orteMap();
    const r = m[region] || {};
    if (kuerzel && r[kuerzel]) return { ort: r[kuerzel], how: 'kuerzel' };
    if (kuerzel && m[''][kuerzel]) return { ort: m[''][kuerzel], how: 'kuerzel' };
    if (kuerzel && !region) {
      const hits = Object.keys(m).filter((k) => k && m[k][kuerzel]);
      if (hits.length === 1) return { ort: m[hits[0]][kuerzel], how: 'kuerzel' };
    }
    if (r['*']) return { ort: r['*'], how: 'region' };
    return { ort: '', how: '' };
  }
  let ORTE_MAP = null;
  function orteMap() { if (!ORTE_MAP) ORTE_MAP = parseOrte(S.orte); return ORTE_MAP; }

  // „NI-H FW 0013 | LGH Krähenwinkel“ -> { region: 'NI-H', nr: '13', kuerzel: 'LGH' }
  function parseCaption(caption) {
    const c = String(caption || '');
    const nrM = c.match(/(\d+)\s*\|/) || c.match(/\d+/);
    const kM = c.match(/\|\s*([A-Za-zÄÖÜäöü]{1,5})(?=\s|$)/) || c.match(/\d+\s+([A-ZÄÖÜ]{1,5})(?=\s|$)/);
    const rM = c.match(/^\s*([A-Za-z]{2}-[A-Za-zÄÖÜäöü0-9]{1,5})(?=\s|$)/);
    return {
      region: rM ? rM[1].toUpperCase() : '',
      kp: (c.match(/\b([IVXLC]+)\.\s*Kp\b/) || [])[1] || '',
      nr: nrM ? String(parseInt(nrM[1] || nrM[0], 10)) : '',
      kuerzel: kM ? kM[1].toUpperCase() : '',
    };
  }

  /* ------------------------------------------------------------------ *
   * Fahrzeugvorschläge (aus „LSS E_Fhz Rechner“)
   * ------------------------------------------------------------------ */
  const DEFAULT_VORSCHLAG = `# Fahrzeugvorschläge pro Wache. Überschrift = Organisation: [FW] [RD] [POL] [THW] [SEG] [BRSAR] [BEPOL]
# Schlüssel: Endziffer der Wachen-Nr. (0 bis 9), gerade, ungerade oder * (alle übrigen).
# Fahrzeuge: Kürzel aus „Fahrzeugtypen“ oder LSS-Fahrzeugname, Text in (Klammern) ist Kommentar.
# Eine einzelne Wache (z. B. Moorwache) bekommt ihren eigenen Vorschlag direkt auf der Wachenseite.

[FW]
0: 3x HLF, 1x ELW 1, 1x WLF, 1x GW-G, 1x AB-L
1: 3x HLF, 1x ELW 2, 1x DLK, 1x GW-Mess
2: 2x HLF, 1x ELW 1, 1x GTLF, 1x GW-A, 1x GW-H (Reserve)
3: 3x HLF, 1x ELW 2, 1x DLK, 1x GW-Mess
4: 3x HLF, 1x ELW 1, 1x GW-G, 1x GW-L2 (Festes RC Schlauch + ÖL + Anh-S)
5: 3x HLF, 1x ELW 2, 1x WLF, 1x Dekon-P, 1x AB-L
6: 2x HLF, 1x ELW 1, 1x SLF, 1x DLK, 1x GW-Öl
7: 3x HLF, 1x ELW 2, 1x GW-G, 1x GW-Mess
8: 3x HLF, 1x ELW 1, 1x GTLF, 1x DLK, 1x GW-A
9: 3x HLF, 1x ELW 2, 1x Dekon-P, 1x GW-Mess

[RD]
0: 1x LNA, 2x RTW, 2x NEF, 10x NAW
gerade: 1x LNA, 4x RTW, 1x NEF
ungerade: 1x OrgL, 4x RTW, 1x NEF

[POL]
# Alle Wachen DGL, Stufe 3 = 4 FuStW. 0er und 5er Wachen Stufe 5: bitte ergänzen.
*: 1x FuStW (DGL), 4x FuStW

[ALIAS]
# Kurzname = Kürzel oder LSS-Fahrzeugname
GW-H = GW-Hör
L2 = GW-L2
LNA = KdoW-LNA
OrgL = KdoW-OrgL
ELW = ELW 1
TLF4K = TLF 4000
DLK 23/12 = DLK
`;

  const norm = (x) => String(x || '').toLowerCase().replace(/[\s\-_.]/g, '');

  function parseVorschlag(text) {
    const out = { alias: {} };
    let sec = '';
    String(text || '').split(/\r?\n/).forEach((line) => {
      const t = line.replace(/#.*$/, '').trim();
      if (!t) return;
      const h1 = t.match(/^\[\s*([^\]]+)\s*\]$/);
      if (h1) { sec = h1[1].trim().toUpperCase(); return; }
      if (sec === 'ALIAS') {
        const m = t.match(/^(.+?)=(.+)$/);
        if (m) out.alias[norm(m[1])] = m[2].trim();
        return;
      }
      const m = t.match(/^([^:]+):(.*)$/);
      if (!m) return;
      out[sec] = out[sec] || {};
      out[sec][m[1].trim().toLowerCase()] = m[2].trim();
    });
    return out;
  }
  // "3x HLF, 1x ELW 1 (Kommentar)" -> [{n:3, name:'HLF', raw:'HLF'}, ...]
  function parseListe(text) {
    return String(text || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = x.match(/^(\d+)\s*[x×]?\s*(.+)$/i);
      return m ? { n: parseInt(m[1], 10), raw: m[2].trim() } : { n: 1, raw: x };
    });
  }
  // Fahrzeugname -> Menge von LSS-Typ-IDs
  function resolveTypes(raw, org, alias) {
    const tryName = (name) => {
      let n = norm(name);
      if (alias[n]) n = norm(alias[n]);
      const byKuerzel = S.rows.filter((r) => r.org === org && norm(r.kuerzel) === n).map((r) => Number(r.type));
      if (byKuerzel.length) return Array.from(new Set(byKuerzel));
      const byName = Object.keys(LSS_TYPES).filter((id) => norm(LSS_TYPES[id]) === n || norm(LSS_TYPES[id].replace(/\s*\(.*\)$/, '')) === n).map(Number);
      if (byName.length) return byName;
      const byKuerzelAll = S.rows.filter((r) => norm(r.kuerzel) === n).map((r) => Number(r.type));
      return Array.from(new Set(byKuerzelAll));
    };
    let ids = tryName(raw);
    let label = raw;
    if (!ids.length && /\(.*\)/.test(raw)) { label = raw.replace(/\s*\(.*?\)\s*/g, ' ').trim(); ids = tryName(label); }
    return { ids, label };
  }
  // Soll/Ist für eine Wache
  function computeVorschlag(station, vehicles) {
    const b = station;
    const st = stationCfg(b);
    const v = parseVorschlag(S.vorschlag);
    const own = (S.stations[b.id] || {}).vorschlag;
    let text = '';
    let quelle = '';
    // Regeln des Ausbau-Planers (falls installiert) haben Vorrang vor dem Vorschlagstext hier
    let planerNote = '';
    if (!(own && own.trim()) && window.__lssAusbauPlaner && typeof window.__lssAusbauPlaner.vorschlag === 'function') {
      let ap = null;
      try { ap = window.__lssAusbauPlaner.vorschlag(b, vehicles); } catch (e) { console.warn('[Namensgenerator] Ausbau-Planer:', e); }
      if (ap && ap.items.length) return { quelle: ap.quelle, items: ap.items.map((x) => Object.assign({ unbekannt: false }, x)), extra: ap.extra };
      if (ap && ap.skip) planerNote = 'Im Ausbau-Planer steht diese Wache auf „Nicht planen“.';
    }
    if (own && own.trim()) { text = own; quelle = 'eigener Vorschlag dieser Wache'; } else {
      const sec = v[st.org] || {};
      const nr = parseInt(st.nr, 10);
      const d = isNaN(nr) ? null : String(nr % 10);
      if (d != null && sec[d] != null) { text = sec[d]; quelle = 'Endziffer ' + d; }
      else if (d != null && sec[nr % 2 === 0 ? 'gerade' : 'ungerade'] != null) { const k = nr % 2 === 0 ? 'gerade' : 'ungerade'; text = sec[k]; quelle = k + ' Wachen-Nr.'; }
      else if (sec['*'] != null) { text = sec['*']; quelle = 'alle Wachen'; }
    }
    if (!text) return { quelle: '', items: [], extra: [], note: planerNote };
    const used = new Set();
    const items = parseListe(text).map((it) => {
      const r = resolveTypes(it.raw, st.org, v.alias);
      const ist = vehicles.filter((x) => r.ids.includes(Number(x.vehicle_type)));
      ist.forEach((x) => used.add(x.id));
      return { name: r.label, soll: it.n, ist: ist.length, unbekannt: !r.ids.length };
    });
    const extraMap = {};
    vehicles.filter((x) => !used.has(x.id)).forEach((x) => {
      const n = LSS_TYPES[x.vehicle_type] || ('Typ ' + x.vehicle_type);
      extraMap[n] = (extraMap[n] || 0) + 1;
    });
    return { quelle, items, extra: Object.entries(extraMap).map(([name, n]) => ({ name, n })) };
  }
  function vorschlagBox(station, vehicles) {
    const r = computeVorschlag(station, vehicles);
    const box = h('fieldset', { class: 'lng-vorschlag' }, h('legend', null, 'Fahrzeugvorschlag' + (r.quelle ? ' (' + r.quelle + ')' : '')));
    if (!r.items.length) {
      box.append(h('p', { class: 'muted' }, r.note || ('Für diese Wache ist kein Vorschlag hinterlegt (Ausbau-Planer → Regeln' + (window.__lssAusbauPlaner ? '' : ', falls installiert,') + ' oder Einstellungen → Fahrzeugvorschläge).')));
      return box;
    }
    const tb = h('tbody');
    let fehlt = 0;
    r.items.forEach((it) => {
      const diff = it.ist - it.soll;
      if (diff < 0) fehlt -= diff;
      const status = it.unbekannt ? 'Name unbekannt' : diff === 0 ? 'passt' : diff < 0 ? 'fehlt ' + (-diff) : (diff + ' mehr');
      tb.append(h('tr', { class: it.unbekannt ? 'warn' : diff < 0 ? 'err' : diff > 0 ? 'warn' : 'ok' },
        h('td', null, it.name), h('td', null, String(it.soll)), h('td', null, String(it.ist)), h('td', { class: 'note' }, status)));
    });
    box.append(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Fahrzeug'), h('th', null, 'Soll'), h('th', null, 'Ist'), h('th', null, 'Status'))), tb));
    box.append(h('p', { style: { margin: '6px 0 0' } }, fehlt ? 'Es fehlen noch ' + fehlt + ' Fahrzeug(e).' : 'Alle vorgeschlagenen Fahrzeuge sind vorhanden.'));
    if (r.extra.length) box.append(h('p', { class: 'muted', style: { margin: '2px 0 0' } }, 'Zusätzlich vorhanden: ' + r.extra.map((x) => x.n + 'x ' + x.name).join(', ')));
    return box;
  }

  // Vorlage „Niedersachsen“: gilt für alle, deren Wachen in einer der Regionen aus DEFAULT_ORTE liegen,
  // und als Grundlage für gespeicherte Einstellungen aus älteren Versionen.
  const DEFAULT_SETTINGS = {
    vorlage: 'ni',
    defaultOrt: 'Hannover-Land',
    orte: DEFAULT_ORTE,
    vorschlag: DEFAULT_VORSCHLAG,
    theme: 'dark',
    nbsp: true,
    delayMs: 400,
    rufname: { FW: 'Florian', RD: 'Rettung', POL: 'Hanno', THW: 'Heros', SEG: '', BRSAR: '', BEPOL: 'Bepo', RTH: '', POLH: '' },
    templates: {
      FW: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr2}-{lfd2}{text}',
      RD: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr2}-{lfd}{_}{text}',
      POL: '{kuerzel} | {rufname}{_}{wache2}/{nr2}',
      THW: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}-{fgr}/{nr}{schicht}',
      SEG: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr}-{lfd}{_}{text}',
      BRSAR: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr}-{lfd}{_}{text}',
      BEPOL: '{kuerzel} {rufname}-{land} {kp}. {text}',
      RTH: '{kuerzel} | {kennung}',
      POLH: '{kuerzel} | {kennung}',
    },
    rows: DEFAULT_ROWS,
    rowsVersion: '1.9',
    // Anfang der Kennung, den „Namen generieren“ vorgibt, wenn ein Hubschrauber noch keine hat
    kennungVorgabe: { RTH: 'Christoph ', POLH: 'D-HPN' },
    // Schichten der THW-Boote (FGr Wassergefahren): I/II/III am Namensende -> Arbeitszeit am Fahrzeug
    schichten: { aktiv: true, typen: [66, 67, 68], I: [2, 10], II: [10, 18], III: [18, 2] },
    stations: {}, // buildingId -> { org: 'FW'|'RD'|'POL'|'THW'|'OFF', nr: '43', ort: '' }
    exceptions: {}, // vehicleId -> { caption, grund, seit } – Ausnahmen, die nicht nach Schema benannt werden
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ------------------------------------------------------------------ *
   * Neutrale Vorgaben für neue Spieler: kein fester Ort, keine Regionsliste
   * ------------------------------------------------------------------ */
  const NEUTRAL_ORTE = `# Format: [REGION] als Überschrift, darunter KÜRZEL=Ort. Alles hinter # ist Kommentar.
# *=Ort legt den Standard-Ort einer Region fest (wenn das Kürzel fehlt oder unbekannt ist).
# Zeilen vor der ersten Überschrift gelten für alle Regionen. Beispiel (ohne # am Zeilenanfang):
# [NW-K]
# *=Köln
# EHR=Köln`;
  const NEUTRAL_VORSCHLAG = DEFAULT_VORSCHLAG.replace(/\[FW\][\s\S]*?(?=\[ALIAS\])/, '# Beispiel (ohne # am Zeilenanfang):\n# [FW]\n# *: 2x HLF, 1x DLK, 1x ELW 1\n\n');
  // Dieselben Fahrzeugtypen und Kennzahlen, aber ohne persönliche Zusätze (C-Dienst, Z/Y KdoW, Züge der BePol)
  const NEUTRAL_ROWS = (() => {
    const seen = new Set();
    return DEFAULT_ROWS.map(clone).filter((x) => {
      if (x.org !== 'BEPOL') return true;
      if (seen.has(x.type)) return false;
      seen.add(x.type);
      return true;
    }).map((x) => {
      if (x.org !== 'THW') x.text = '';
      if (x.org === 'RD') { x.kuerzel = x.kuerzel.replace(/^[ZY] /, ''); x.count = ''; }
      return x;
    });
  })();
  const OHNE_NR = '{kuerzel} | {ort}{_}{wache2}-{lfd}';
  const NEUTRAL_SETTINGS = Object.assign(clone(DEFAULT_SETTINGS), {
    vorlage: 'neutral',
    defaultOrt: '',
    orte: NEUTRAL_ORTE,
    vorschlag: NEUTRAL_VORSCHLAG,
    rufname: { FW: 'Florian', RD: 'Rettung', POL: 'Polizei', THW: 'Heros', SEG: '', BRSAR: '', BEPOL: '', RTH: '', POLH: '' },
    templates: Object.assign({}, DEFAULT_SETTINGS.templates, {
      POL: '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr2}', SEG: OHNE_NR, BRSAR: OHNE_NR, BEPOL: OHNE_NR,
    }),
    rows: NEUTRAL_ROWS,
    kennungVorgabe: { RTH: 'Christoph ', POLH: 'D-H' },
  });
  // Namensschemata für die Einrichtung in der Skriptzentrale
  const allOrgs = (tpl) => Object.assign({}, NEUTRAL_SETTINGS.templates, Object.fromEntries(Object.keys(ORGS).filter((k) => k !== 'RTH' && k !== 'POLH').map((k) => [k, tpl])));
  const SCHEMES = {
    funk: { label: 'Funkrufname mit Kennzahlen', templates: NEUTRAL_SETTINGS.templates },
    einfach: { label: 'Kurz: Fahrzeug, Ort, Wache und laufende Nummer', templates: allOrgs('{kuerzel} {ort} {wache}-{lfd}') },
    wachenname: { label: 'Fahrzeug und Name der Wache', templates: allOrgs('{kuerzel} {lfd2} | {wachenname}') },
    ni: { label: 'Vorlage Niedersachsen (Region Hannover und Umgebung)', templates: DEFAULT_SETTINGS.templates },
  };

  /* ------------------------------------------------------------------ *
   * Speicher
   * ------------------------------------------------------------------ */
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    // Noch nie gespeichert (höchstens das Farbschema aus der Skriptzentrale): neutrale Vorgaben
    if (!s || !Array.isArray(s.rows)) return Object.assign(clone(NEUTRAL_SETTINGS), s && s.theme ? { theme: s.theme } : {});
    const d = clone(s.vorlage === 'neutral' ? NEUTRAL_SETTINGS : DEFAULT_SETTINGS);
    const alt = s.rowsVersion !== '1.9';   // aus einer älteren Version: frühere Vorgaben einmalig ersetzen
    return Object.assign(d, s, {
      rufname: Object.assign(d.rufname, s.rufname || {}, (alt && s.rufname && s.rufname.BEPOL === '') ? { BEPOL: d.rufname.BEPOL } : {}),
      templates: Object.assign(d.templates, s.templates || {}, (s.templates && s.templates.LUFT) ? { RTH: s.templates.LUFT, POLH: s.templates.LUFT } : {}, (alt && s.templates && s.templates.RD === '{kuerzel} | {rufname}{_}{ort}{_}{wache2}/{nr}-{lfd}{_}{text}') ? { RD: d.templates.RD } : {},
        (alt && s.templates && s.templates.BEPOL === '{kuerzel} | {rufname}{_}{wache2}/{nr2}') ? { BEPOL: d.templates.BEPOL } : {}),
      rows: Array.isArray(s.rows) ? (alt ? mergeNewRows(s.rows) : s.rows) : d.rows,
      rowsVersion: '1.9',
      kennungVorgabe: Object.assign(d.kennungVorgabe, s.kennungVorgabe || {}),
      schichten: Object.assign(d.schichten, s.schichten || {}),
      stations: migrateLuftStations(s.stations || {}),
      exceptions: s.exceptions && typeof s.exceptions === 'object' ? s.exceptions : {},
      orte: typeof s.orte === 'string' && (!alt || s.orte.includes('[')) ? s.orte : d.orte,  // sehr alte Liste ohne Regionen ersetzen
    });
  }
  // Neue Organisationen aus Updates in bestehende Einstellungen übernehmen
  // 1.9: alte Organisation „LUFT“ (RTH und Polizei zusammen) aufteilen
  function migrateLuftStations(stations) {
    Object.keys(stations).forEach((id) => { if (stations[id] && stations[id].org === 'LUFT') stations[id].org = ''; });
    return stations;
  }
  function mergeNewRows(rows) {
    rows = rows.map((x) => (x.org === 'LUFT' ? Object.assign({}, x, { org: LUFT_ORG[x.type] || 'RTH' }) : x));
    // BePol-Einträge aus 1.4 (nur Kürzel, sonst leer) durch das neue BePol-Schema ersetzen
    const bep = rows.filter((x) => x.org === 'BEPOL');
    if ((bep.length && bep.every((x) => !String(x.nr || '').trim() && !String(x.text || '').trim())) || OLD_BEPOL_SIGS.includes(bepolSig(rows))) {
      rows = rows.filter((x) => x.org !== 'BEPOL').concat(DEFAULT_BEPOL.map(clone));
    }
    const known = new Set(rows.map((x) => x.org + '|' + x.type));
    return rows.concat(DEFAULT_ROWS.filter((x) => x.addedIn && !known.has(x.org + '|' + x.type)).map(clone));
  }
  function saveSettings() { ORTE_MAP = null; localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  let S = loadSettings();
  const isConfigured = () => { try { return Array.isArray(JSON.parse(localStorage.getItem(STORE_KEY)).rows); } catch (e) { return false; } };
  // Wer nie gespeichert hat, aber Wachen in einer Region der Vorlage „Niedersachsen“ besitzt, behält deren Vorgaben
  const NI_REGIONEN = Object.keys(parseOrte(DEFAULT_ORTE)).filter(Boolean);
  function adoptNi(buildings) {
    if (isConfigured() || !buildings.some((b) => NI_REGIONEN.includes(parseCaption(b.caption).region))) return false;
    S = Object.assign(clone(DEFAULT_SETTINGS), { theme: S.theme });
    saveSettings();
    return true;
  }
  // Einstellungen für ein Schema: Vorlagen und Rufnamen neu, eigene Listen, Wachen und Ausnahmen bleiben
  function schemeSettings(o) {
    const base = clone(o.scheme === 'ni' ? DEFAULT_SETTINGS : NEUTRAL_SETTINGS);
    const own = (k, ...std) => !std.some((x) => JSON.stringify(x) === JSON.stringify(S[k]));
    const out = Object.assign(clone(S), base, { theme: S.theme, nbsp: S.nbsp, delayMs: S.delayMs, stations: clone(S.stations), exceptions: clone(S.exceptions) });
    if (own('rows', DEFAULT_ROWS, NEUTRAL_ROWS)) out.rows = clone(S.rows);
    if (own('orte', DEFAULT_ORTE, NEUTRAL_ORTE)) out.orte = S.orte;
    if (own('vorschlag', DEFAULT_VORSCHLAG, NEUTRAL_VORSCHLAG)) out.vorschlag = S.vorschlag;
    if (o.scheme === 'ni') return out;
    out.templates = clone(SCHEMES[o.scheme].templates);
    out.defaultOrt = String(o.ort || '').trim();
    Object.assign(out.rufname, o.rufname || {});
    return out;
  }
  function applyScheme(o) { S = schemeSettings(o); saveSettings(); }
  // Beispielname für ein Fahrzeug dieses Typs auf der Wache, ohne etwas zu speichern (scheme leer = jetzige Einstellungen)
  function previewScheme(o, building, type) {
    const old = S;
    try {
      if (o.scheme) S = schemeSettings(o);
      ORTE_MAP = null;
      const r = computeNames([{ id: 0, vehicle_type: type, building_id: building.id, caption: '' }], [building])[0];
      return { name: r.newName, note: r.note };
    } finally { S = old; ORTE_MAP = null; }
  }

  /* ------------------------------------------------------------------ *
   * Daten aus LSS
   * ------------------------------------------------------------------ */
  async function getJson(url, fresh) {
    // fresh: am Browser-Zwischenspeicher vorbei (z. B. direkt nach dem Kauf eines Fahrzeugs)
    const res = await fetch(fresh ? url + (url.includes('?') ? '&' : '?') + '_=' + Date.now() : url, { credentials: 'same-origin', cache: fresh ? 'no-store' : 'default' });
    if (!res.ok) throw new Error(url + ' -> HTTP ' + res.status);
    return res.json();
  }
  // Lädt genau eine Wache und ihre Fahrzeuge (nichts wird zwischengespeichert)
  async function loadStation(bid, fresh) {
    bid = Number(bid);
    let b = null;
    let vehicles = null;
    try { b = await getJson('/api/buildings/' + bid, fresh); } catch (e) { b = null; }
    try {
      const j = await getJson('/api/buildings/' + bid + '/vehicles', fresh);
      vehicles = Array.isArray(j) ? j : (j && Array.isArray(j.result) ? j.result : null);
    } catch (e) { vehicles = null; }
    if (!b || !vehicles) {
      // Ersatz: Wachenseite selbst auslesen
      const html = await (await fetch('/buildings/' + bid, { credentials: 'same-origin', cache: fresh ? 'no-store' : 'default' })).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (!b) {
        const h1 = doc.querySelector('h1');
        b = { id: bid, caption: h1 ? h1.textContent.trim().split('\n')[0].trim() : 'Wache ' + bid, building_type: null };
      }
      if (!vehicles) {
        vehicles = [];
        doc.querySelectorAll('#vehicle_table tbody tr, table tbody tr').forEach((tr) => {
          const a = Array.from(tr.querySelectorAll('a[href]')).find((x) => /^\/vehicles\/\d+\/?$/.test(x.getAttribute('href')));
          const t = tr.querySelector('[vehicle_type_id]');
          if (!a || !t) return;
          const id = Number(a.getAttribute('href').match(/\d+/)[0]);
          if (vehicles.some((v) => v.id === id)) return;
          vehicles.push({ id, caption: a.textContent.trim(), vehicle_type: Number(t.getAttribute('vehicle_type_id')), building_id: bid });
        });
      }
    }
    vehicles.forEach((v) => { v.building_id = bid; });
    adoptNi([b]);
    return { building: b, vehicles };
  }
  // Wache eines Fahrzeugs herausfinden (Seite „Fahrzeug bearbeiten“)
  // Liefert { buildingId, vehicle } – vehicle ist null, wenn die API es (noch) nicht kennt
  async function vehicleInfo(vehicleId) {
    try {
      const v = await getJson('/api/vehicles/' + vehicleId, true);
      if (v && v.building_id) return { buildingId: Number(v.building_id), vehicle: v };
    } catch (e) { /* Ersatz unten */ }
    const a = document.querySelector('a[href^="/buildings/"]');
    const m = a && a.getAttribute('href').match(/^\/buildings\/(\d+)/);
    if (m) return { buildingId: Number(m[1]), vehicle: null };
    throw new Error('Wache des Fahrzeugs nicht gefunden');
  }

  // Falls der Gebäudetyp unbekannt ist: Art aus dem Wachennamen raten (FW, RW, POL, THW, SEG, BEPOL …)
  function orgFromCaption(caption) {
    const c = ' ' + String(caption || '').toUpperCase() + ' ';
    if (/\s(BEPOL|BEPO|BPOL|BEREITSCHAFTSPOLIZEI)\s/.test(c)) return 'BEPOL';
    if (/\sPOLH[\s-]/.test(c)) return 'POLH';
    if (/\s(RTHS|RTH)[\s-]/.test(c)) return 'RTH';
    if (/\sPOL\s/.test(c)) return 'POL';
    if (/\sTHW\s/.test(c)) return 'THW';
    if (/\sSEG\s/.test(c)) return 'SEG';
    if (/\s(BR|SAR|BW|SRW)\s/.test(c)) return 'BRSAR';
    if (/\s(RW|RD|RTW)\s/.test(c)) return 'RD';
    if (/\s(FW|FF|BF)\s/.test(c)) return 'FW';
    return '';
  }
  function stationCfg(b) {
    const c = S.stations[b.id] || {};
    const p = parseCaption(b.caption);
    return {
      org: c.org || BUILDING_ORG[b.building_type] || orgFromCaption(b.caption) || 'OFF',
      nr: c.nr != null && c.nr !== '' ? String(c.nr) : p.nr,
      ort: c.ort || '',                     // von Hand eingetragen
      kuerzel: p.kuerzel,
      region: p.region,
      kp: p.kp,
      autoOrt: lookupOrt(p.region, p.kuerzel).ort,
      autoHow: lookupOrt(p.region, p.kuerzel).how,
      configured: !!S.stations[b.id],
    };
  }

  /* ------------------------------------------------------------------ *
   * Namensberechnung
   * ------------------------------------------------------------------ */
  const pad2 = (v) => {
    const n = parseInt(v, 10);
    if (isNaN(n)) return String(v);
    return n < 10 && n >= 0 ? '0' + n : String(n);
  };
  const unpad = (v) => {
    const n = parseInt(v, 10);
    return isNaN(n) ? String(v) : String(n);
  };
  const ROMAN = [' I', ' II', ' III'];

  function fillRaw(tpl, vals) {
    return String(tpl || '').replace(/\{(\w+|_)\}/g, (all, k) => {
      if (k === '_') return S.nbsp ? NBSP : ' ';
      return vals[k] != null ? String(vals[k]) : all;
    });
  }
  const toRoman = (n) => {
    const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = ''; n = Math.max(0, parseInt(n, 10) || 0);
    t.forEach(([v, sym]) => { while (n >= v) { out += sym; n -= v; } });
    return out;
  };
  const usesAny = (tpl, keys) => keys.some((k) => String(tpl || '').includes('{' + k + '}'));
  function fill(tpl, vals) {
    const out = tpl.replace(/\{(\w+|_)\}/g, (all, k) => {
      if (k === '_') return S.nbsp ? NBSP : ' ';
      return vals[k] != null ? String(vals[k]) : all;
    });
    return out.replace(/[\s ]+$/, '').replace(/^[\s ]+/, '');
  }

  /**
   * Berechnet für alle Fahrzeuge der übergebenen Gebäude die neuen Namen.
   * Rückgabe: Liste {vehicle, building, station, row, newName, note}
   */
  function computeNames(vehicles, buildings) {
    const bById = new Map(buildings.map((b) => [b.id, b]));
    const byBuilding = new Map();
    vehicles.forEach((v) => {
      if (!bById.has(v.building_id)) return;
      if (!byBuilding.has(v.building_id)) byBuilding.set(v.building_id, []);
      byBuilding.get(v.building_id).push(v);
    });

    const results = [];
    byBuilding.forEach((list, bid) => {
      const b = bById.get(bid);
      const st = stationCfg(b);
      list.sort((a, c) => a.id - c.id);
      const typeSeen = {};   // typeId -> wie viele Fahrzeuge dieses Typs schon
      const counters = {};   // Zählschlüssel -> laufende Nummer
      list.forEach((v) => {
        const res = { vehicle: v, building: b, station: st, row: null, newName: '', note: '', exception: !!(S.exceptions || {})[v.id] };
        results.push(res);
        if (st.org === 'OFF') { res.note = 'Wache ist deaktiviert'; return; }
        const tpl = S.templates[st.org] || '';
        if (!st.nr && usesAny(tpl, ['wache', 'wache2'])) { res.note = 'Wachen-Nr. fehlt (oben im Fenster eintragen)'; return; }
        const rows = S.rows.filter((x) => x.org === st.org && String(x.type) === String(v.vehicle_type));
        if (!rows.length) { res.note = 'Kein Eintrag für diesen Fahrzeugtyp (Reiter „Fahrzeugtypen“)'; return; }
        if (usesAny(tpl, ['nr', 'nr2']) && !rows.some((x) => String(x.nr || '').trim())) { res.note = 'Nr. für ' + ORGS[st.org] + ' noch nicht festgelegt (Reiter „Fahrzeugtypen“)'; return; }
        const idx = typeSeen[v.vehicle_type] || 0;
        typeSeen[v.vehicle_type] = idx + 1;
        const row = rows[Math.min(idx, rows.length - 1)];
        // Vorlage ohne Kennzahlen: pro Kürzel durchzählen, sonst gäbe es doppelte Namen
        const simple = !usesAny(tpl, ['nr', 'nr2', 'fgr', 'text', 'zug', 'grp', 'grp2']);
        if (!simple && idx >= rows.length && rows.length > 1) res.note = 'Mehr Fahrzeuge dieses Typs als Einträge, letzter Eintrag wiederverwendet';
        res.row = row;

        const key = simple ? 'K|' + row.kuerzel : (row.fgr || '') + '|' + (String(row.nr || '').trim() || ('T' + row.type)) + '|' + (row.count || '');
        const k = (counters[key] || 0) + 1;
        counters[key] = k;
        let lfd = k;
        if (!simple && row.count === 'gerade') lfd = 2 * k;
        if (!simple && row.count === 'ungerade') lfd = 2 * k - 1;

        let nr = row.nr || '';
        const range = nr.match(/^\s*(\d+)\s*-\s*(\d+)\s*$/);
        if (range) {
          const start = parseInt(range[1], 10);
          const end = parseInt(range[2], 10);
          nr = String(start + k - 1);
          if (!simple && start + k - 1 > end) res.note = 'Nummernbereich ' + row.nr + ' überschritten';
        }

        let schicht = '';
        if (row.shift !== '' && row.shift != null) {
          const off = parseInt(row.shift, 10) || 0;
          const w = parseInt(st.nr, 10) || 0;
          schicht = ROMAN[(((w + off) % 3) + 3) % 3];
        }

        const cap = String(v.caption || '');
        const kennung = cap.includes('|') ? cap.slice(cap.lastIndexOf('|') + 1).trim() : '';
        const vals = {
          land: st.region ? st.region.split('-')[0] : '',
          region: st.region || '',
          kp: st.kp || '',
          zug: toRoman(Math.ceil(lfd / 3)), grp: ((lfd - 1) % 3) + 1, grp2: pad2(((lfd - 1) % 3) + 1),
          kennung: kennung,
          kuerzel: row.kuerzel,
          rufname: S.rufname[st.org] || '',
          ort: st.ort || st.autoOrt || S.defaultOrt,
          wache: unpad(st.nr), wache2: pad2(st.nr),
          nr: unpad(nr), nr2: pad2(nr),
          lfd: lfd, lfd2: pad2(lfd),
          fgr: row.fgr || '',
          text: '',
          schicht: schicht,
          lsstyp: LSS_TYPES[v.vehicle_type] || '',
          wachenname: String(b.caption || '').trim(),
        };
        vals.text = fillRaw(row.text || '', vals);
        if (usesAny(tpl, ['kennung']) && !kennung) {
          const vorgabe = (S.kennungVorgabe || {})[st.org] || '';
          res.prefix = vorgabe ? fillRaw(tpl, Object.assign({}, vals, { kennung: vorgabe })) : '';
          res.note = 'Kennung fehlt: auf „Fahrzeug bearbeiten“ mit „Namen generieren“ vorbelegen' + (res.prefix ? ' („' + res.prefix.trim() + ' …“)' : '') + ' und ergänzen';
          return;
        }
        if (usesAny(tpl, ['ort']) && !vals.ort) { res.note = 'Ort fehlt: Standard-Ort oder Region / Kürzel in den Einstellungen eintragen'; return; }
        if (usesAny(tpl, ['kp']) && !st.kp) { res.note = 'Kompanie (z. B. „III. Kp“) nicht im Wachennamen gefunden'; return; }
        if (usesAny(tpl, ['land']) && !vals.land) { res.note = 'Regionskürzel (z. B. NI-H) fehlt im Wachennamen'; return; }
        res.newName = fill(tpl, vals);
        if (!st.ort && st.autoHow !== 'kuerzel' && !res.note && usesAny(tpl, ['ort'])) {
          const wo = st.region ? 'Region ' + st.region : 'ohne Region';
          const fb = st.autoHow === 'region' ? 'Standard-Ort der Region' : 'allgemeiner Standard-Ort';
          res.note = (st.kuerzel ? 'Kürzel ' + st.kuerzel + ' (' + wo + ') unbekannt' : 'Kein Kürzel im Wachennamen') + ', ' + fb + ' verwendet';
        }
        if (res.exception) res.note = 'Ausnahme: wird nicht umbenannt' + (S.exceptions[v.id].grund ? ' (' + S.exceptions[v.id].grund + ')' : '');
      });
    });
    return results;
  }

  /* ------------------------------------------------------------------ *
   * Umbenennen (nur über den Knopf in der Vorschau)
   * ------------------------------------------------------------------ */
  function csrfToken() {
    const m = document.querySelector('meta[name="csrf-token"]');
    return m ? m.getAttribute('content') : '';
  }
  async function renameVehicle(id, name) {
    const body = new URLSearchParams();
    body.set('utf8', '✓');
    body.set('_method', 'put');
    body.set('authenticity_token', csrfToken());
    body.set('vehicle[caption]', name);
    const res = await fetch('/vehicles/' + id, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: body.toString(),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    // Gemeinsame Datenbasis der Skriptzentrale auf den neuen Namen bringen
    try { if (window.__lssData && window.__lssData.patch) window.__lssData.patch('/api/vehicles', id, (v) => { v.caption = name; }); } catch (e) { /* egal */ }
  }
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ------------------------------------------------------------------ *
   * Schichten der THW-Boote: I/II/III am Ende des Namens -> Arbeitszeit-Beginn/-Ende
   * ------------------------------------------------------------------ */
  function schichtAusName(name) {
    const m = String(name || '').replace(/\u00A0/g, ' ').match(/\s(I{1,3})\s*$/);
    return m ? m[1] : '';
  }
  function schichtFuer(vehicleType, name) {
    const sc = S.schichten || {};
    if (!sc.aktiv || !(sc.typen || []).map(Number).includes(Number(vehicleType))) return null;
    const k = schichtAusName(name);
    const z = k && sc[k];
    return z ? { schicht: k, von: Number(z[0]), bis: Number(z[1]) } : null;
  }
  const uhr = (n) => String(n).padStart(2, '0') + ':00';
  // Die beiden Auswahlfelder „Arbeitszeit-Beginn“ und „Arbeitszeit-Ende“ im Bearbeiten-Formular finden
  function findHourSelects(root) {
    const byLabel = (re) => {
      const l = Array.from(root.querySelectorAll('label')).find((x) => re.test(x.textContent));
      if (!l) return null;
      const id = l.getAttribute('for');
      const el = id ? root.querySelector('[id="' + id.replace(/"/g, '') + '"]') : null;
      return (el && el.tagName === 'SELECT') ? el : (l.closest('.form-group') || l.parentElement || root).querySelector('select');
    };
    const byName = (re) => Array.from(root.querySelectorAll('select')).find((x) => re.test(x.name || ''));
    return {
      von: byLabel(/Arbeitszeit[\s-]*Beginn/i) || byName(/working_hour_start|work.*(start|begin)/i),
      bis: byLabel(/Arbeitszeit[\s-]*Ende/i) || byName(/working_hour_end|work.*end/i),
    };
  }
  function setHour(sel, hour) {
    const opt = Array.from(sel.options).find((o) => o.value === String(hour)) ||
      Array.from(sel.options).find((o) => new RegExp('^0?' + hour + ':00$').test(o.textContent.trim()));
    if (!opt) return false;
    sel.value = opt.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  // Arbeitszeit eines Fahrzeugs über sein Bearbeiten-Formular setzen (alle anderen Werte bleiben wie sie sind)
  async function setVehicleHours(id, von, bis) {
    const html = await (await fetch('/vehicles/' + id + '/edit', { credentials: 'same-origin', cache: 'no-store' })).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const sel = findHourSelects(doc);
    if (!sel.von || !sel.bis) throw new Error('Felder für die Arbeitszeit nicht gefunden');
    const form = sel.von.closest('form');
    if (!form) throw new Error('Formular nicht gefunden');
    if (!setHour(sel.von, von) || !setHour(sel.bis, bis)) throw new Error('Uhrzeit nicht auswählbar');
    const body = new URLSearchParams();
    Array.from(form.elements).forEach((el) => {
      if (!el.name || el.disabled) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      if (el.type === 'submit' || el.type === 'button' || el.type === 'file') return;
      if (el.tagName === 'SELECT' && el.multiple) { Array.from(el.selectedOptions).forEach((o) => body.append(el.name, o.value)); return; }
      body.append(el.name, el.value);
    });
    if (!body.has('authenticity_token')) body.set('authenticity_token', csrfToken());
    const res = await fetch(form.getAttribute('action') || ('/vehicles/' + id), {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body.toString(),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const CSS = `
  #lng-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lng-box{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--hover:#3a3322;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--same:#7d838c;--btn:#33383f}
  #lng-box.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--hover:#fff4d6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--same:#999;--btn:#f0f0f0}
  #lng-box{background:var(--bg);color:var(--fg);width:min(1250px,96vw);height:min(880px,92vh);border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lng-box *{box-sizing:border-box}
  #lng-box.lng-inline{width:auto;height:auto;display:block;padding:8px 12px;margin:8px 0;box-shadow:none;border:1px solid var(--line)}
  #lng-box.lng-inline table{width:auto;min-width:420px}
  #lng-box,#lng-box p,#lng-box label,#lng-box span,#lng-box legend,#lng-box h3{color:var(--fg)}
  #lng-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lng-box header h3{margin:0;font-size:16px;flex:1}
  #lng-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lng-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lng-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lng-body{flex:1;overflow:auto;padding:12px 14px}
  #lng-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lng-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:5px 10px;cursor:pointer;color:var(--fg)}
  .lng-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .lng-btn:disabled{opacity:.5;cursor:default}
  #lng-box table{border-collapse:collapse;width:100%;table-layout:auto}
  #lng-box th,#lng-box td{border-bottom:1px solid var(--line) !important;padding:4px 6px !important;text-align:left;vertical-align:middle;background:var(--bg) !important;color:var(--fg) !important}
  #lng-box tbody tr:nth-child(even) td{background:var(--bg3) !important}
  #lng-box tbody tr:hover td{background:var(--hover) !important}
  #lng-box th{position:sticky;top:-12px;background:var(--bg2) !important;z-index:1;font-weight:600}
  #lng-box td a{color:var(--link) !important}
  #lng-box td.newname{min-width:360px;width:34%}
  #lng-box td.newname input{width:100%;font-family:Consolas,Menlo,monospace}
  #lng-box tr.same td{color:var(--same) !important}
  #lng-box tr.warn td.note{color:var(--warn) !important}
  #lng-box tr.ok td.note{color:var(--ok) !important}
  #lng-box tr.err td.note{color:var(--err) !important}
  #lng-box td.muted,#lng-box .muted{color:var(--fg2) !important}
  #lng-box input[type=text],#lng-box input[type=number],#lng-box select,#lng-box textarea{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lng-box input::placeholder,#lng-box textarea::placeholder{color:var(--fg2);opacity:.8}
  #lng-box option{color:var(--in-fg);background:var(--in-bg)}
  #lng-box .w-full{width:100%}
  #lng-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lng-box code{background:var(--bg3);padding:0 3px;border-radius:3px}
  #lng-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lng-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  `;
  function applyTheme() { const b = document.getElementById('lng-box'); if (b) b.classList.toggle('light', S.theme === 'light'); }


  let STATE = { station: null, buildingId: null, results: [], tab: 'preview', onlyChanges: true, busy: false };

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v);
    });
    kids.flat().forEach((c) => { if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  function openUI(buildingId) {
    if (document.getElementById('lng-overlay')) return;
    if (!document.getElementById('lng-style')) document.head.append(h('style', { id: 'lng-style' }, CSS));
    STATE.buildingId = buildingId ? Number(buildingId) : null;
    STATE.station = null;
    STATE.tab = STATE.buildingId ? 'preview' : 'rows';
    const overlay = h('div', { id: 'lng-overlay', onclick: (e) => { if (e.target.id === 'lng-overlay' && !STATE.busy) closeUI(); } },
      h('div', { id: 'lng-box' },
        h('header', null, h('h3', null, 'Namensgenerator'),
          h('button', { class: 'lng-btn', onclick: () => { if (!STATE.busy) closeUI(); } }, 'Schließen')),
        h('div', { id: 'lng-tabs' }),
        h('div', { id: 'lng-body' }),
        h('div', { id: 'lng-foot' })));
    document.body.append(overlay);
    applyTheme();
    render();
  }
  function closeUI() { const o = document.getElementById('lng-overlay'); if (o) o.remove(); }
  function setFoot(...kids) { const f = document.getElementById('lng-foot'); if (f) { f.innerHTML = ''; f.append(...kids.flat().filter((x) => x != null)); } }

  function render() {
    const tabs = document.getElementById('lng-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    (STATE.buildingId ? [['preview', 'Diese Wache umbenennen']] : []).concat([['check', 'Prüfen'], ['rows', 'Fahrzeugtypen'], ['settings', 'Einstellungen']]).forEach(([id, label]) => {
      tabs.append(h('button', { class: STATE.tab === id ? 'on' : '', onclick: () => { if (STATE.busy) return; STATE.tab = id; render(); } }, label));
    });
    const body = document.getElementById('lng-body');
    body.innerHTML = '';
    setFoot('');
    const fn = { preview: renderPreview, check: renderCheck, rows: renderRows, settings: renderSettings }[STATE.tab];
    Promise.resolve(fn(body)).catch((e) => { body.append(h('p', { style: { color: '#c9302c' } }, 'Fehler: ' + e.message)); });
  }

  /* ---------- Reiter: Vorschau ---------- */
  async function renderPreview(body) {
    body.append(h('p', { class: 'muted' }, 'Lade Fahrzeuge dieser Wache …'));
    if (!STATE.station) STATE.station = await loadStation(STATE.buildingId);
    body.innerHTML = '';
    const b = STATE.station.building;
    const cfg = stationCfg(b);
    const saved = Object.assign({ org: '', nr: '', ort: '' }, S.stations[b.id] || {});

    body.append(h('datalist', { id: 'lng-orte' }, [...new Set(Object.values(orteMap()).flatMap((m) => Object.values(m)))].sort().map((o) => h('option', { value: o }))));
    const orgSel = h('select', null, Object.entries(ORGS).concat([['OFF', '– nicht benennen –']]).map(([k, l]) => h('option', { value: k, selected: k === cfg.org }, l)));
    const nrIn = h('input', { type: 'text', size: 5, placeholder: parseCaption(b.caption).nr || '?', value: saved.nr });
    const vorIn = h('input', { type: 'text', size: 30, value: saved.vorschlag || '', placeholder: 'z. B. 1x ELW, 2x GTLF' });
    const ortIn = h('input', { type: 'text', list: 'lng-orte', size: 22, value: saved.ort,
      placeholder: (cfg.autoOrt || S.defaultOrt) + (cfg.autoHow === 'kuerzel' ? ' (automatisch)' : cfg.autoHow === 'region' ? ' (Standard der Region)' : ' (Standard)') });
    body.append(h('fieldset', null, h('legend', null, b.caption),
      h('div', { class: 'row' },
        'Organisation ', orgSel,
        ' Wachen-Nr. ', nrIn,
        ' Ort ', ortIn,
        ' Eigener Vorschlag ', vorIn,
        h('span', { class: 'muted' }, 'Region: ' + (cfg.region || '–') + ', Kürzel: ' + (cfg.kuerzel || '–')),
        h('button', { class: 'lng-btn', onclick: () => {
          const c = { org: orgSel.value === (BUILDING_ORG[b.building_type] || 'OFF') ? '' : orgSel.value, nr: nrIn.value.trim(), ort: ortIn.value.trim(), vorschlag: vorIn.value.trim() };
          if (!c.org && !c.nr && !c.ort && !c.vorschlag) delete S.stations[b.id]; else S.stations[b.id] = c;
          saveSettings();
          drawVorschlag();
          recompute();
        } }, 'Übernehmen')),
      h('p', { class: 'muted', style: { margin: '4px 0 0' } }, 'Leere Felder = automatisch aus dem Wachennamen. Eigener Vorschlag ersetzt den Vorschlag aus den Einstellungen nur für diese Wache.')));
    const vorWrap = h('div');
    body.append(vorWrap);
    function drawVorschlag() { vorWrap.innerHTML = ''; vorWrap.append(vorschlagBox(STATE.station.building, STATE.station.vehicles)); }
    drawVorschlag();

    const only = h('label', null, h('input', { type: 'checkbox', checked: STATE.onlyChanges, onchange: (e) => { STATE.onlyChanges = e.target.checked; drawTable(); } }), ' nur Fahrzeuge mit geändertem Namen zeigen');
    body.append(h('div', { class: 'row' }, only,
      h('button', { class: 'lng-btn', onclick: async () => { STATE.station = await loadStation(STATE.buildingId); drawVorschlag(); recompute(); } }, 'Neu laden')));
    body.append(h('p', { class: 'muted' }, 'Hier wird nur angezeigt. Umbenannt wird erst, wenn du unten auf „Ausgewählte umbenennen“ klickst. Neue Namen kannst du vorher direkt in der Tabelle anpassen.'));
    const tableWrap = h('div', { id: 'lng-table' });
    body.append(tableWrap);

    function recompute() {
      STATE.results = computeNames(STATE.station.vehicles, [STATE.station.building]).map((x) => Object.assign(x, {
        checked: !!x.newName && x.newName !== x.vehicle.caption && !x.exception,
        status: '',
      }));
      drawTable();
    }

    function drawTable() {
      tableWrap.innerHTML = '';
      const rows = STATE.results.filter((x) => !STATE.onlyChanges || (x.newName && x.newName !== x.vehicle.caption) || (!x.newName && x.note) || x.status);
      const tbl = h('table', null, h('thead', null, h('tr', null,
        h('th', null, h('input', { type: 'checkbox', title: 'Alle', onchange: (e) => { rows.forEach((x) => { if (x.newName && !x.exception) x.checked = e.target.checked; }); drawTable(); } })),
        h('th', null, 'Typ'), h('th', null, 'Aktueller Name'), h('th', null, 'Neuer Name'), h('th', null, 'Länge'), h('th', null, 'Hinweis'))));
      const tb = h('tbody');
      rows.forEach((x) => {
        const same = x.newName && x.newName === x.vehicle.caption;
        const cls = x.status === 'ok' ? 'ok' : x.status === 'err' ? 'err' : (same ? 'same' : (x.note ? 'warn' : ''));
        const len = h('td', { class: 'muted' }, x.newName ? String(x.newName.length) : '');
        tb.append(h('tr', { class: cls },
          h('td', null, h('input', { type: 'checkbox', checked: x.checked, disabled: !x.newName || STATE.busy, onchange: (e) => { x.checked = e.target.checked; updateFoot(); } })),
          h('td', null, LSS_TYPES[x.vehicle.vehicle_type] || ('Typ ' + x.vehicle.vehicle_type)),
          h('td', null, h('a', { href: '/vehicles/' + x.vehicle.id, target: '_blank' }, x.vehicle.caption)),
          h('td', { class: 'newname' }, x.newName ? h('input', { type: 'text', class: 'w-full', value: x.newName, disabled: STATE.busy,
            oninput: (e) => { x.newName = e.target.value; len.textContent = String(x.newName.length); } }) : h('span', { class: 'muted' }, '–')),
          len,
          h('td', { class: 'note' }, x.statusText || (same ? 'unverändert' : x.note))));
      });
      tbl.append(tb);
      tableWrap.append(rows.length ? tbl : h('p', { class: 'muted' }, 'Keine Fahrzeuge mit Änderungen gefunden.'));
      updateFoot();
    }

    function updateFoot() {
      const n = STATE.results.filter((x) => x.checked && x.newName).length;
      const skipped = STATE.results.filter((x) => !x.newName).length;
      const boote = bootsSchichten();
      setFoot(
        h('button', { class: 'lng-btn primary', disabled: !n || STATE.busy, onclick: doRename }, 'Ausgewählte umbenennen (' + n + ')'),
        boote.length ? h('button', { class: 'lng-btn', disabled: STATE.busy, onclick: doSchichten,
          title: boote.map((b) => b.vehicle.caption + ' → ' + uhr(b.z.von) + '–' + uhr(b.z.bis)).join('\n') }, 'Bootsschichten setzen (' + boote.length + ')') : null,
        h('span', { class: 'muted' }, STATE.results.length + ' Fahrzeuge geprüft' + (skipped ? ', ' + skipped + ' ohne Namensvorschlag' : '')));
    }

    // Boote, deren aktueller Name mit I, II oder III endet
    function bootsSchichten() {
      return STATE.results.map((x) => ({ x, vehicle: x.vehicle, z: schichtFuer(x.vehicle.vehicle_type, x.vehicle.caption) })).filter((b) => b.z);
    }
    async function doSchichten() {
      const boote = bootsSchichten();
      if (!boote.length) return;
      const liste = boote.map((b) => '• ' + b.vehicle.caption + ': ' + uhr(b.z.von) + ' bis ' + uhr(b.z.bis)).join('\n');
      if (!window.confirm('Arbeitszeit für ' + boote.length + ' Boot(e) nach der Schicht im Namen setzen?\n\n' + liste)) return;
      STATE.busy = true;
      let ok = 0, err = 0;
      for (let i = 0; i < boote.length; i++) {
        const b = boote[i];
        setFoot(h('span', null, 'Setze Arbeitszeit … ' + (i + 1) + ' / ' + boote.length));
        try {
          await setVehicleHours(b.vehicle.id, b.z.von, b.z.bis);
          b.x.status = 'ok'; b.x.statusText = 'Schicht ' + b.z.schicht + ': ' + uhr(b.z.von) + '–' + uhr(b.z.bis) + ' gesetzt'; ok++;
        } catch (e) {
          b.x.status = 'err'; b.x.statusText = 'Arbeitszeit: ' + e.message; err++;
        }
        if (i < boote.length - 1) await sleep(Math.max(100, Number(S.delayMs) || 400));
      }
      STATE.busy = false;
      drawTable();
      setFoot(h('span', null, ok + ' Boot(e) gesetzt' + (err ? ', ' + err + ' Fehler' : '') + '.'), h('button', { class: 'lng-btn', onclick: drawTable }, 'OK'));
    }

    async function doRename() {
      const todo = STATE.results.filter((x) => x.checked && x.newName);
      if (!todo.length) return;
      if (!window.confirm(todo.length + ' Fahrzeug(e) jetzt umbenennen?')) return;
      STATE.busy = true;
      let ok = 0, err = 0;
      for (let i = 0; i < todo.length; i++) {
        const x = todo[i];
        setFoot(h('span', null, 'Benenne um … ' + (i + 1) + ' / ' + todo.length));
        try {
          await renameVehicle(x.vehicle.id, x.newName);
          x.vehicle.caption = x.newName;
          x.status = 'ok'; x.statusText = 'umbenannt'; x.checked = false; ok++;
        } catch (e) {
          x.status = 'err'; x.statusText = 'Fehler: ' + e.message; err++;
        }
        if (i < todo.length - 1) await sleep(Math.max(100, Number(S.delayMs) || 400));
      }
      STATE.busy = false;
      drawTable();
      setFoot(h('span', null, ok + ' umbenannt' + (err ? ', ' + err + ' Fehler' : '') + '.'),
        h('button', { class: 'lng-btn', onclick: drawTable }, 'OK'));
    }

    recompute();
  }

  /* ---------- Reiter: Prüfen (alle Wachen) ---------- */
  // Prüft alle Fahrzeuge: weicht der Name vom Schema ab, gibt es keine Regel, ist ein Funkrufname doppelt?
  // Liest nur. Umbenannt wird erst nach Klick auf „Ausgewählte umbenennen“ und Bestätigung.
  const normCap = (x) => String(x || '').replace(/[\s ]+/g, ' ').trim().toLowerCase();
  let CHECK = null;            // { buildings, vehicles, loadedAt }
  const CHECK_UI = { filter: '', limit: 300, open: { wrong: true, norule: false, dup: true, dupNew: false, exc: false, off: false } };

  // nutzt die gemeinsame Datenbasis der Skriptzentrale, wenn sie läuft, sonst fetch
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : getJson(u));
  async function loadAllVehicles(force) {
    try {
      const j = await lssJson('/api/vehicles', { force: !!force });
      if (Array.isArray(j)) return j;
      if (j && Array.isArray(j.result)) return j.result;
    } catch (e) { /* Ersatz unten */ }
    const all = [];
    let url = '/api/v2/vehicles';
    for (let i = 0; url && i < 200; i++) {
      const j = await getJson(url);
      (j.result || []).forEach((v) => all.push(v));
      const next = j.paging && j.paging.next_page;
      url = next ? next.replace(/^https?:\/\/[^/]+/, '') : '';
    }
    return all;
  }
  async function loadAll(force) {
    const buildings = await lssJson('/api/buildings', { force: !!force });
    const vehicles = await loadAllVehicles(force);
    // Kopien: die Objekte der Datenbasis werden von allen Modulen geteilt
    return { buildings: (Array.isArray(buildings) ? buildings : []).map((b) => Object.assign({}, b)), vehicles: vehicles.map((v) => Object.assign({}, v)), loadedAt: new Date() };
  }

  function computeCheck() {
    const res = computeNames(CHECK.vehicles, CHECK.buildings);
    const g = { wrong: [], norule: [], exc: [], off: [], ok: 0, dup: [], dupNew: [], all: res };
    res.forEach((x) => {
      if (x.exception) g.exc.push(x);
      else if (x.station.org === 'OFF') g.off.push(x);
      else if (!x.newName) g.norule.push(x);
      else if (x.newName !== x.vehicle.caption) g.wrong.push(x);
      else g.ok++;
    });
    // Doppelte aktuelle Namen (über alle Fahrzeuge)
    const byCap = new Map();
    res.forEach((x) => { const k = normCap(x.vehicle.caption); if (!k) return; if (!byCap.has(k)) byCap.set(k, []); byCap.get(k).push(x); });
    byCap.forEach((list) => { if (list.length > 1) g.dup.push(list); });
    // Doppelte Namen nach dem Umbenennen (Sollname, sonst der Name, der bleibt)
    const byNew = new Map();
    res.forEach((x) => {
      const name = x.exception || !x.newName ? x.vehicle.caption : x.newName;
      const k = normCap(name); if (!k) return;
      if (!byNew.has(k)) byNew.set(k, []); byNew.get(k).push(x);
    });
    byNew.forEach((list) => { if (list.length > 1 && list.some((x) => !x.exception && x.newName && x.newName !== x.vehicle.caption)) g.dupNew.push(list); });
    g.dup.sort((a, b) => b.length - a.length); g.dupNew.sort((a, b) => b.length - a.length);
    g.wrong.forEach((x) => { x.checked = x.checked !== false; });
    return g;
  }

  function setException(x, on) {
    S.exceptions = S.exceptions || {};
    if (on) S.exceptions[x.vehicle.id] = { caption: x.vehicle.caption, grund: '', seit: new Date().toISOString().slice(0, 10) };
    else delete S.exceptions[x.vehicle.id];
    saveSettings();
  }

  async function renderCheck(body) {
    body.append(h('p', null, 'Prüft alle Fahrzeuge aller Wachen gegen dein Schema. Hier wird nur angezeigt; umbenannt wird erst nach Klick auf „Ausgewählte umbenennen“.'));
    body.append(h('p', { class: 'muted' }, 'Fahrzeuge, die bewusst anders heißen sollen, markierst du als „Ausnahme“. Sie werden dann nicht mehr als Abweichung gezählt und auch auf der Wachenseite nicht mehr zum Umbenennen angehakt. Ganze Wachen schließt du auf der Wachenseite mit „– nicht benennen –“ aus.'));
    const status = h('span', { class: 'muted' });
    const filterIn = h('input', { type: 'text', size: 28, placeholder: 'Filter: Wache, Name oder Typ', value: CHECK_UI.filter,
      oninput: (e) => { CHECK_UI.filter = e.target.value; draw(); } });
    const loadBtn = h('button', { class: 'lng-btn', onclick: () => load(true) }, CHECK ? 'Neu laden' : 'Alle Fahrzeuge laden');
    body.append(h('div', { class: 'row' }, loadBtn, filterIn, status));
    const wrap = h('div');
    body.append(wrap);
    let G = null;

    async function load(force) {
      if (STATE.busy) return;
      if (force || !CHECK) {
        status.textContent = 'Lade Wachen und Fahrzeuge …';
        loadBtn.disabled = true;
        try { CHECK = await loadAll(force && !!CHECK); } catch (e) { status.textContent = 'Fehler beim Laden: ' + e.message; loadBtn.disabled = false; return; }
        loadBtn.disabled = false; loadBtn.textContent = 'Neu laden';
      }
      G = computeCheck();
      draw();
    }
    const match = (x) => {
      const q = CHECK_UI.filter.trim().toLowerCase();
      if (!q) return true;
      return [x.building.caption, x.vehicle.caption, x.newName, LSS_TYPES[x.vehicle.vehicle_type]].some((s) => String(s || '').toLowerCase().includes(q));
    };
    const typeName = (x) => LSS_TYPES[x.vehicle.vehicle_type] || ('Typ ' + x.vehicle.vehicle_type);
    const wLink = (x) => h('a', { href: '/buildings/' + x.building.id, target: '_blank' }, x.building.caption);
    const vLink = (x) => h('a', { href: '/vehicles/' + x.vehicle.id, target: '_blank' }, x.vehicle.caption);
    const excBtn = (x, on) => h('button', { class: 'lng-btn', disabled: STATE.busy, title: on ? 'Dieses Fahrzeug nicht nach Schema benennen' : 'Wieder nach Schema prüfen',
      onclick: () => { setException(x, on); G = computeCheck(); draw(); } }, on ? 'Ausnahme' : 'Ausnahme aufheben');

    function section(key, title, count, content) {
      const fs = h('fieldset', null, h('legend', { style: { cursor: 'pointer' }, onclick: () => { CHECK_UI.open[key] = !CHECK_UI.open[key]; draw(); } },
        (CHECK_UI.open[key] ? '▾ ' : '▸ ') + title + ' (' + count + ')'));
      if (CHECK_UI.open[key]) fs.append(...[].concat(count ? content() : h('p', { class: 'muted' }, 'Keine.')).flat().filter((x) => x != null));
      return fs;
    }
    function more(n) { return n > CHECK_UI.limit ? h('p', { class: 'muted' }, '… und ' + (n - CHECK_UI.limit) + ' weitere. Mit dem Filter eingrenzen.') : null; }

    function draw() {
      wrap.innerHTML = '';
      if (!G) { wrap.append(h('p', { class: 'muted' }, 'Noch nicht geladen. Das Laden aller Fahrzeuge braucht zwei Abfragen und kann einige Sekunden dauern.')); updateFoot(); return; }
      status.textContent = G.all.length + ' Fahrzeuge geprüft (Stand ' + CHECK.loadedAt.toLocaleTimeString('de-DE') + '): ' + G.ok + ' passen, ' + G.wrong.length + ' weichen ab, ' +
        G.norule.length + ' ohne Regel, ' + G.dup.length + ' doppelte Namen, ' + G.exc.length + ' Ausnahmen.';

      const wrong = G.wrong.filter(match);
      wrap.append(section('wrong', 'Weicht vom Schema ab', wrong.length, () => {
        const tb = h('tbody');
        wrong.slice(0, CHECK_UI.limit).forEach((x) => {
          const len = h('td', { class: 'muted' }, String(x.newName.length));
          const cls = x.status === 'ok' ? 'ok' : x.status === 'err' ? 'err' : x.note ? 'warn' : '';
          tb.append(h('tr', { class: cls },
            h('td', null, h('input', { type: 'checkbox', checked: x.checked, disabled: STATE.busy, onchange: (e) => { x.checked = e.target.checked; updateFoot(); } })),
            h('td', null, wLink(x)), h('td', null, typeName(x)), h('td', null, vLink(x)),
            h('td', { class: 'newname' }, h('input', { type: 'text', class: 'w-full', value: x.newName, disabled: STATE.busy,
              oninput: (e) => { x.newName = e.target.value; len.textContent = String(x.newName.length); } })),
            len, h('td', { class: 'note' }, x.statusText || x.note), h('td', null, excBtn(x, true))));
        });
        return [h('table', null, h('thead', null, h('tr', null,
          h('th', null, h('input', { type: 'checkbox', title: 'Alle sichtbaren', checked: wrong.slice(0, CHECK_UI.limit).every((x) => x.checked),
            onchange: (e) => { wrong.slice(0, CHECK_UI.limit).forEach((x) => { x.checked = e.target.checked; }); draw(); } })),
          h('th', null, 'Wache'), h('th', null, 'Typ'), h('th', null, 'Aktueller Name'), h('th', null, 'Soll-Name'), h('th', null, 'Länge'), h('th', null, 'Hinweis'), h('th', null, ''))), tb), more(wrong.length)];
      }));

      const dup = G.dup.filter((l) => l.some(match));
      wrap.append(section('dup', 'Doppelte Funkrufnamen (jetzt)', dup.length, () => {
        const tb = h('tbody');
        dup.slice(0, CHECK_UI.limit).forEach((list) => {
          list.forEach((x, i) => tb.append(h('tr', { class: 'warn' },
            h('td', null, i ? '' : h('b', null, x.vehicle.caption + ' (' + list.length + 'x)')), h('td', null, wLink(x)), h('td', null, typeName(x)), h('td', null, vLink(x)),
            h('td', { class: 'note' }, x.exception ? 'Ausnahme' : !x.newName ? 'ohne Regel' : x.newName === x.vehicle.caption ? 'Soll-Name, Regel prüfen' : 'Soll: ' + x.newName))));
        });
        return [h('p', { class: 'muted' }, 'Gleicher Name bei mehreren Fahrzeugen (Groß-/Kleinschreibung und Leerzeichen ignoriert). „Soll-Name, Regel prüfen“ heißt: dein Schema selbst erzeugt den Namen doppelt, z. B. weil zwei Wachen dieselbe Nr. haben.'),
          h('table', null, h('thead', null, h('tr', null, h('th', null, 'Name'), h('th', null, 'Wache'), h('th', null, 'Typ'), h('th', null, 'Fahrzeug'), h('th', null, 'Hinweis'))), tb), more(dup.length)];
      }));

      const dupNew = G.dupNew.filter((l) => l.some(match));
      wrap.append(section('dupNew', 'Wären nach dem Umbenennen doppelt', dupNew.length, () => {
        const tb = h('tbody');
        dupNew.slice(0, CHECK_UI.limit).forEach((list) => {
          list.forEach((x, i) => tb.append(h('tr', { class: 'warn' },
            h('td', null, i ? '' : h('b', null, (x.exception || !x.newName ? x.vehicle.caption : x.newName) + ' (' + list.length + 'x)')), h('td', null, wLink(x)), h('td', null, typeName(x)), h('td', null, vLink(x)))));
        });
        return [h('p', { class: 'muted' }, 'Meist zwei Wachen mit derselben Wachen-Nr. und demselben Ort. Wachen-Nr. auf der Wachenseite prüfen.'),
          h('table', null, h('thead', null, h('tr', null, h('th', null, 'Name danach'), h('th', null, 'Wache'), h('th', null, 'Typ'), h('th', null, 'Fahrzeug jetzt'))), tb), more(dupNew.length)];
      }));

      const norule = G.norule.filter(match);
      wrap.append(section('norule', 'Ohne Regel (kein Vorschlag möglich)', norule.length, () => {
        const byReason = {};
        norule.forEach((x) => { (byReason[x.note] = byReason[x.note] || []).push(x); });
        const tb = h('tbody');
        let shown = 0;
        Object.keys(byReason).sort().forEach((reason) => {
          tb.append(h('tr', null, h('td', { colspan: 5 }, h('b', null, reason + ' (' + byReason[reason].length + ')'))));
          byReason[reason].forEach((x) => {
            if (shown++ >= CHECK_UI.limit) return;
            tb.append(h('tr', null, h('td', null, wLink(x)), h('td', null, typeName(x)), h('td', null, vLink(x)), h('td', { class: 'muted' }, ORGS[x.station.org] || x.station.org), h('td', null, excBtn(x, true))));
          });
        });
        return [h('p', { class: 'muted' }, 'Diese Fahrzeuge zählen nicht als Fehler. Entweder im Reiter „Fahrzeugtypen“ eine Regel anlegen oder als Ausnahme markieren.'),
          h('table', null, h('thead', null, h('tr', null, h('th', null, 'Wache'), h('th', null, 'Typ'), h('th', null, 'Name'), h('th', null, 'Organisation'), h('th', null, ''))), tb), more(norule.length)];
      }));

      const exc = G.exc.filter(match);
      wrap.append(section('exc', 'Ausnahmen', exc.length, () => {
        const tb = h('tbody');
        exc.slice(0, CHECK_UI.limit).forEach((x) => {
          const e = S.exceptions[x.vehicle.id] || {};
          tb.append(h('tr', null, h('td', null, wLink(x)), h('td', null, typeName(x)), h('td', null, vLink(x)),
            h('td', { class: 'muted' }, x.newName || '–'),
            h('td', null, h('input', { type: 'text', size: 22, value: e.grund || '', placeholder: 'Grund (optional)', onchange: (ev) => { e.grund = ev.target.value.trim(); saveSettings(); } })),
            h('td', { class: 'muted' }, e.seit || ''), h('td', null, excBtn(x, false))));
        });
        const gone = Object.keys(S.exceptions || {}).filter((id) => !G.all.some((x) => String(x.vehicle.id) === id));
        return [h('table', null, h('thead', null, h('tr', null, h('th', null, 'Wache'), h('th', null, 'Typ'), h('th', null, 'Name'), h('th', null, 'Schema wäre'), h('th', null, 'Grund'), h('th', null, 'seit'), h('th', null, ''))), tb), more(exc.length),
          gone.length ? h('p', { class: 'muted' }, gone.length + ' Ausnahme(n) gehören zu Fahrzeugen, die es nicht mehr gibt. ',
            h('button', { class: 'lng-btn', onclick: () => { gone.forEach((id) => delete S.exceptions[id]); saveSettings(); draw(); } }, 'Aufräumen')) : null];
      }));

      const off = G.off.filter(match);
      wrap.append(section('off', 'Wachen mit „nicht benennen“', off.length, () => {
        const ws = {};
        off.forEach((x) => { ws[x.building.id] = ws[x.building.id] || { x, n: 0 }; ws[x.building.id].n++; });
        return h('p', null, Object.values(ws).map((w, i) => [i ? ', ' : '', wLink(w.x), ' (' + w.n + ')']).flat());
      }));
      updateFoot();
    }

    function updateFoot() {
      const n = G ? G.wrong.filter((x) => x.checked && x.newName && match(x)).length : 0;
      setFoot(h('button', { class: 'lng-btn primary', disabled: !n || STATE.busy, onclick: doRename }, 'Ausgewählte umbenennen (' + n + ')'),
        h('span', { class: 'muted' }, 'Umbenannt werden nur angehakte, sichtbare Zeilen.'));
    }
    async function doRename() {
      const todo = G.wrong.filter((x) => x.checked && x.newName && match(x) && x.status !== 'ok');
      if (!todo.length) return;
      if (!window.confirm(todo.length + ' Fahrzeug(e) jetzt umbenennen?')) return;
      STATE.busy = true;
      let ok = 0, err = 0;
      for (let i = 0; i < todo.length; i++) {
        const x = todo[i];
        setFoot(h('span', null, 'Benenne um … ' + (i + 1) + ' / ' + todo.length));
        try {
          await renameVehicle(x.vehicle.id, x.newName);
          x.vehicle.caption = x.newName;
          x.status = 'ok'; x.statusText = 'umbenannt'; x.checked = false; ok++;
        } catch (e) { x.status = 'err'; x.statusText = 'Fehler: ' + e.message; err++; }
        if (i < todo.length - 1) await sleep(Math.max(100, Number(S.delayMs) || 400));
      }
      STATE.busy = false;
      draw();
      setFoot(h('span', null, ok + ' umbenannt' + (err ? ', ' + err + ' Fehler' : '') + '. '),
        h('button', { class: 'lng-btn', onclick: () => { G = computeCheck(); draw(); } }, 'Liste aktualisieren'));
    }

    if (CHECK) await load(false); else draw();
  }

  /* ---------- Reiter: Fahrzeugtypen ---------- */
  function renderRows(body) {
    let rows = clone(S.rows);
    const orgSel = h('select', { onchange: draw }, Object.entries(ORGS).map(([k, l]) => h('option', { value: k }, l)));
    body.append(h('p', null, 'Ein Eintrag pro Fahrzeugtyp. Gibt es denselben Typ mehrfach (z. B. GKW beim THW), bekommt das 1. Fahrzeug dieses Typs auf der Wache den 1. Eintrag, das 2. den 2. usw. (sortiert nach Kaufdatum).'));
    body.append(h('p', { class: 'muted' }, 'Nr.: Code des Fahrzeugs (Polizei: Bereich wie 21-39). FGr: nur THW. Zählung: laufende Nummer normal, nur gerade oder nur ungerade. Schicht: THW-Rotation I/II/III anhand der Wachen-Nr. (0, +1, -1).'));
    body.append(h('div', { class: 'row' }, 'Organisation: ', orgSel));
    const wrap = h('div');
    body.append(wrap);
    const typeOpts = Object.entries(LSS_TYPES).sort((a, b) => a[1].localeCompare(b[1], 'de', { numeric: true }));

    function draw() {
      wrap.innerHTML = '';
      const org = orgSel.value;
      const tb = h('tbody');
      rows.forEach((row, i) => {
        if (row.org !== org) return;
        const inp = (k, size) => h('input', { type: 'text', size: size, value: row[k] || '', oninput: (e) => { row[k] = e.target.value; } });
        tb.append(h('tr', null,
          h('td', null, h('select', { onchange: (e) => { row.type = Number(e.target.value); } },
            typeOpts.map(([id, name]) => h('option', { value: id, selected: String(id) === String(row.type) }, name + ' (' + id + ')')))),
          h('td', null, inp('kuerzel', 14)),
          h('td', null, inp('nr', 6)),
          org === 'THW' ? h('td', null, inp('fgr', 4)) : null,
          h('td', null, inp('text', 12)),
          h('td', null, h('select', { onchange: (e) => { row.count = e.target.value; } },
            [['', 'normal'], ['gerade', 'gerade'], ['ungerade', 'ungerade']].map(([v, l]) => h('option', { value: v, selected: (row.count || '') === v }, l)))),
          org === 'THW' ? h('td', null, h('select', { onchange: (e) => { row.shift = e.target.value; } },
            [['', '–'], ['0', '0'], ['+1', '+1'], ['-1', '-1']].map(([v, l]) => h('option', { value: v, selected: (row.shift || '') === v }, l)))) : null,
          h('td', null, h('button', { class: 'lng-btn', title: 'nach oben', onclick: () => { move(i, -1); } }, '↑'),
            h('button', { class: 'lng-btn', title: 'Löschen', onclick: () => { rows.splice(i, 1); draw(); } }, '✕'))));
      });
      wrap.append(h('table', null, h('thead', null, h('tr', null,
        h('th', null, 'LSS-Fahrzeugtyp'), h('th', null, 'Kürzel'), h('th', null, 'Nr.'),
        org === 'THW' ? h('th', null, 'FGr') : null, h('th', null, 'Text am Ende'), h('th', null, 'Zählung'),
        org === 'THW' ? h('th', null, 'Schicht') : null, h('th', null, ''))), tb));
    }
    function move(i, dir) {
      const org = rows[i].org;
      let j = i + dir;
      while (j >= 0 && j < rows.length && rows[j].org !== org) j += dir;
      if (j < 0 || j >= rows.length) return;
      [rows[i], rows[j]] = [rows[j], rows[i]];
      draw();
    }
    draw();
    setFoot(
      h('button', { class: 'lng-btn', onclick: () => { rows.push(r(orgSel.value, 0, '', '')); draw(); } }, '+ Eintrag'),
      h('button', { class: 'lng-btn primary', onclick: () => { S.rows = rows; saveSettings(); setFoot(h('span', null, 'Gespeichert.')); setTimeout(render, 800); } }, 'Speichern'),
      h('button', { class: 'lng-btn', onclick: () => { if (window.confirm('Alle Fahrzeugtypen auf die Vorgaben zurücksetzen?')) { rows = clone(S.vorlage === 'neutral' ? NEUTRAL_ROWS : DEFAULT_ROWS); draw(); } } }, 'Auf Standard zurücksetzen'));
  }

  /* ---------- Reiter: Einstellungen ---------- */
  function renderSettings(body) {
    const t = clone(S);
    const field = (label, input) => h('div', { class: 'row' }, h('label', { style: { minWidth: '170px' } }, label), input);
    const txt = (obj, k, size) => h('input', { type: 'text', size: size || 20, value: obj[k] || '', oninput: (e) => { obj[k] = e.target.value; } });

    body.append(h('fieldset', null, h('legend', null, 'Allgemein'),
      field('Darstellung', h('select', { onchange: (e) => { t.theme = e.target.value; } },
        [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: (t.theme || 'dark') === v }, l)))),
      field('Standard-Ort', h('span', null, txt(t, 'defaultOrt'), h('span', { class: 'muted' }, ' (wenn weder Kürzel noch Region bekannt sind)'))),
      field('Geschütztes Leerzeichen', h('label', null, h('input', { type: 'checkbox', checked: t.nbsp, onchange: (e) => { t.nbsp = e.target.checked; } }), ' {_} als geschütztes Leerzeichen')),
      field('Pause zwischen Umbenennungen', h('span', null, h('input', { type: 'number', min: 100, step: 50, value: t.delayMs, oninput: (e) => { t.delayMs = Number(e.target.value); } }), ' ms'))));

    body.append(h('fieldset', null, h('legend', null, 'Region / Kürzel → Ort'),
      h('p', { class: 'muted' }, 'Jede Region beginnt mit einer Überschrift wie [NI-H] (der Anfang des Wachennamens). Darunter eine Zeile pro Kürzel: KÜRZEL=Ort. *=Ort ist der Standard-Ort der Region. Alles hinter # ist Kommentar. Neue Region: einfach unten [NI-CE] und die Kürzel anhängen.'),
      h('textarea', { rows: 14, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace' }, value: t.orte, oninput: (e) => { t.orte = e.target.value; } })));

    body.append(h('fieldset', null, h('legend', null, 'Fahrzeugvorschläge'),
      h('p', { class: 'muted' }, 'Pro Organisation: Endziffer der Wachen-Nr. (0 bis 9), gerade, ungerade oder * und dahinter die Fahrzeuge, z. B. „0: 3x HLF, 1x ELW 1“. Unter [ALIAS] stehen Kurznamen.'),
      h('textarea', { rows: 14, class: 'w-full', style: { fontFamily: 'Consolas,Menlo,monospace' }, value: t.vorschlag, oninput: (e) => { t.vorschlag = e.target.value; } })));

    const rf = h('fieldset', null, h('legend', null, 'Rufnamen'));
    Object.entries(ORGS).forEach(([k, l]) => rf.append(field(l, txt(t.rufname, k))));
    body.append(rf);
    t.kennungVorgabe = Object.assign({}, t.kennungVorgabe || {});
    body.append(h('fieldset', null, h('legend', null, 'Hubschrauber: Anfang der Kennung'),
      h('p', { class: 'muted' }, '„Namen generieren“ auf „Fahrzeug bearbeiten“ trägt bei Hubschraubern ohne Kennung diesen Anfang ein, z. B. „RTH-W | Christoph “. Den Rest ergänzt du selbst.'),
      field(ORGS.RTH, txt(t.kennungVorgabe, 'RTH')), field(ORGS.POLH, txt(t.kennungVorgabe, 'POLH'))));

    t.schichten = clone(t.schichten || DEFAULT_SETTINGS.schichten);
    const hourSel = (k, i) => h('select', { onchange: (e) => { t.schichten[k][i] = Number(e.target.value); } },
      Array.from({ length: 24 }, (_, n) => h('option', { value: String(n), selected: Number(t.schichten[k][i]) === n }, uhr(n))));
    body.append(h('fieldset', null, h('legend', null, 'Schichten der THW-Boote'),
      h('p', { class: 'muted' }, 'Endet der Name eines Bootes auf I, II oder III, setzt „Bootsschichten setzen“ auf der Wache (bzw. „Namen generieren“ beim Fahrzeug) die passende Arbeitszeit. Maßgeblich ist die Nummer im Namen, nicht der Bootstyp.'),
      field('Aktiv', h('label', null, h('input', { type: 'checkbox', checked: t.schichten.aktiv, onchange: (e) => { t.schichten.aktiv = e.target.checked; } }), ' Arbeitszeit nach Schicht setzen')),
      ['I', 'II', 'III'].map((k) => field('Schicht ' + k, h('span', null, hourSel(k, 0), ' bis ', hourSel(k, 1)))),
      field('Fahrzeugtypen (IDs)', h('input', { type: 'text', size: 20, value: (t.schichten.typen || []).join(', '),
        oninput: (e) => { t.schichten.typen = e.target.value.split(/[,;\s]+/).map(Number).filter((n) => !isNaN(n) && String(n) !== ''); } }),
        h('span', { class: 'muted' }, ' Standard: 66, 67, 68 (Anh MzB, Anh SchlB, Anh MzAB)'))));

    const tf = h('fieldset', null, h('legend', null, 'Namensvorlagen'),
      h('p', { class: 'muted' }, 'Platzhalter: {kuerzel} {rufname} {ort} {wache} {wache2} {nr} {nr2} {lfd} {lfd2} {fgr} {text} {schicht} {lsstyp} {wachenname} und {_} für ein Leerzeichen. Die „2“ bedeutet zweistellig mit führender Null.'));
    Object.entries(ORGS).forEach(([k, l]) => tf.append(field(l, h('input', { type: 'text', class: 'w-full', style: { flex: '1' }, value: t.templates[k], oninput: (e) => { t.templates[k] = e.target.value; } }))));
    body.append(tf);

    const io = h('textarea', { rows: 6, class: 'w-full', placeholder: 'Hier Export einfügen und „Import“ klicken' });
    body.append(h('fieldset', null, h('legend', null, 'Sichern / Übertragen'),
      h('p', { class: 'muted' }, 'Alle Einstellungen als Text sichern oder auf einen anderen Rechner übertragen.'),
      io,
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('button', { class: 'lng-btn', onclick: () => { io.value = JSON.stringify(S, null, 1); io.select(); } }, 'Export anzeigen'),
        h('button', { class: 'lng-btn', onclick: () => {
          try {
            const imp = JSON.parse(io.value);
            if (!imp || !Array.isArray(imp.rows)) throw new Error('kein gültiger Export');
            localStorage.setItem(STORE_KEY, JSON.stringify(imp));
            S = loadSettings(); ORTE_MAP = null; applyTheme();
            render();
          } catch (e) { window.alert('Import fehlgeschlagen: ' + e.message); }
        } }, 'Import'),
        h('button', { class: 'lng-btn', onclick: () => {
          if (!window.confirm('Wirklich alles (inkl. Wachen-Einstellungen) zurücksetzen?')) return;
          localStorage.removeItem(STORE_KEY); S = loadSettings(); ORTE_MAP = null; applyTheme(); render();
        } }, 'Alles zurücksetzen'))));

    setFoot(h('button', { class: 'lng-btn primary', onclick: () => {
      S.defaultOrt = t.defaultOrt; S.orte = t.orte; S.vorschlag = t.vorschlag; S.theme = t.theme; S.nbsp = t.nbsp; S.delayMs = t.delayMs; S.rufname = t.rufname; S.kennungVorgabe = t.kennungVorgabe; S.schichten = t.schichten; S.templates = t.templates;
      saveSettings(); applyTheme(); setFoot(h('span', null, 'Gespeichert.'));
    } }, 'Speichern'));
  }

  /* ------------------------------------------------------------------ *
   * Einstiegspunkte im Spiel
   * ------------------------------------------------------------------ */
  function addLaunchers() {
    // 1) Hauptseite: Eintrag in der oberen Menüleiste (sonst schwebender Knopf)
    if (window.top === window) {
      addProfileEntry();
    }
    // 4) Fahrzeug kaufen: Soll/Ist-Box oben auf der Kaufseite dieser Wache
    const buy = location.pathname.match(/^\/buildings\/(\d+)\/vehicles\/new\/?$/);
    if (buy && !document.getElementById('lng-buy')) addBuyBox(Number(buy[1]));

    // 3) Fahrzeug bearbeiten: Knopf neben „Funkrufname“, füllt das Feld (gespeichert wird mit „Speichern“ im Spiel)
    const ve = location.pathname.match(/^\/vehicles\/(\d+)\/edit\/?$/);
    const capInput = document.querySelector('#vehicle_caption, input[name="vehicle[caption]"]');
    if (ve && capInput && !document.getElementById('lng-edit')) addEditButton(Number(ve[1]), capInput);

    // 2) Wachenseite: Knopf „Namen generieren“ für genau diese Wache
    const m = location.pathname.match(/^\/buildings\/(\d+)\/?$/);
    if (m && !document.getElementById('lng-building')) {
      const target = document.querySelector('#iframe-inside-container h1, h1');
      if (target) {
        target.after(h('button', { id: 'lng-building', type: 'button', class: 'btn btn-default btn-sm', style: { margin: '4px 0' },
          onclick: () => openUI(m[1]) }, 'Fahrzeuge dieser Wache umbenennen'));
      }
    }
  }

  async function addBuyBox(bid) {
    if (!document.getElementById('lng-style')) document.head.append(h('style', { id: 'lng-style' }, CSS));
    const wrap = h('div', { id: 'lng-buy' }, h('div', { id: 'lng-box', class: 'lng-inline' }, h('p', { class: 'muted' }, 'Fahrzeugvorschlag wird geladen …')));
    const anchor = document.querySelector('h1') || document.body.firstElementChild;
    if (anchor && anchor.after) anchor.after(wrap); else document.body.prepend(wrap);
    applyTheme();
    const inner = wrap.firstChild;
    try {
      const st = await loadStation(bid);
      inner.innerHTML = '';
      inner.append(vorschlagBox(st.building, st.vehicles));
    } catch (e) {
      inner.innerHTML = '';
      inner.append(h('p', null, 'Fahrzeugvorschlag konnte nicht geladen werden: ' + e.message));
    }
  }

  function addEditButton(vehicleId, input) {
    const info = h('span', { id: 'lng-edit-info', style: { marginLeft: '10px' } });
    const btn = h('button', { id: 'lng-edit', type: 'button', class: 'btn btn-default btn-xs', style: { marginTop: '6px' }, onclick: async () => {
      btn.disabled = true;
      info.textContent = 'Berechne Namen …';
      try {
        // Frisch laden: direkt nach dem Kauf fehlt das neue Fahrzeug sonst oft noch in der Liste der Wache
        const vi = await vehicleInfo(vehicleId);
        const st = await loadStation(vi.buildingId, true);
        if (!st.vehicles.some((x) => Number(x.id) === vehicleId)) {
          if (vi.vehicle) st.vehicles.push(Object.assign({}, vi.vehicle, { building_id: vi.buildingId }));
          else throw new Error('Das Fahrzeug ist in der Liste der Wache noch nicht zu sehen. Bitte in ein paar Sekunden noch einmal versuchen.');
        }
        const res = computeNames(st.vehicles, [st.building]).find((x) => Number(x.vehicle.id) === vehicleId);
        if (res && !res.newName && res.prefix) {
          const old = input.value;
          input.value = res.prefix;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.focus();
          try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* egal */ }
          info.textContent = 'Anfang eingetragen, bitte Kennung ergänzen und dann „Speichern“. Vorher: ' + old;
        } else if (!res || !res.newName) {
          info.textContent = 'Kein Vorschlag: ' + ((res && res.note) || 'unbekannter Grund');
        } else if (res.exception) {
          info.textContent = 'Dieses Fahrzeug ist als Ausnahme markiert (Namensgenerator → Prüfen). Vorschlag wäre: ' + res.newName;
        } else if (res.newName === input.value) {
          info.textContent = 'Name passt bereits.' + (res.note ? ' (' + res.note + ')' : '');
        } else {
          const old = input.value;
          input.value = res.newName;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          info.textContent = 'Eingetragen. Zum Übernehmen unten auf „Speichern“ klicken. Vorher: ' + old + (res.note ? ' (Hinweis: ' + res.note + ')' : '');
        }
        // THW-Boote: Arbeitszeit nach I/II/III im (neuen) Namen eintragen
        const typ = vi.vehicle ? vi.vehicle.vehicle_type : (res && res.vehicle.vehicle_type);
        const z = schichtFuer(typ, input.value);
        if (z) {
          const sel = findHourSelects(document);
          if (sel.von && sel.bis && setHour(sel.von, z.von) && setHour(sel.bis, z.bis)) {
            info.textContent += ' Arbeitszeit für Schicht ' + z.schicht + ' eingetragen: ' + uhr(z.von) + ' bis ' + uhr(z.bis) + '.';
          } else {
            info.textContent += ' Arbeitszeit für Schicht ' + z.schicht + ' konnte nicht eingetragen werden (Felder nicht gefunden).';
          }
        }
      } catch (e) {
        info.textContent = 'Fehler: ' + e.message;
      }
      btn.disabled = false;
    } }, 'Namen generieren');
    input.after(h('div', null, btn, info));
  }

  // Eintrag im Profil-Menü direkt unter „Erweiterungs-Manager“
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lng-nav')) return;
    const item = () => h('li', { id: 'lng-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-tags', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Namensgenerator (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const ext = links.find((a) => /Erweiterungs-Manager/i.test(a.textContent));
    if (ext && ext.closest('li')) { ext.closest('li').after(item()); return; }
    // Erweiterungs-Manager wird evtl. erst später eingefügt: kurz warten
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    // Ersatz: im Profil-Menü (das mit „Logout“) vor dem ersten Trennstrich
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) {
      const div = menu.querySelector(':scope > li.divider');
      if (div) div.before(item()); else menu.prepend(item());
      return;
    }
    // Schwebender Ersatzknopf nur auf der Hauptseite, nie über Spielseiten (z. B. Ausbilden)
    if (!document.getElementById('lng-float') && window.top === window && (location.pathname === '/' || location.pathname === '')) {
      document.body.append(h('button', { id: 'lng-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '8px', zIndex: 9999 },
        onclick: () => openUI() }, 'Namensgenerator'));
    }
  }

  addLaunchers();
  // Für Tests ohne Spiel
  window.__lssNamensgenerator = { schichtFuer, findHourSelects, setVehicleHours, computeVorschlag, computeNames, parseOrte, parseCaption, getSettings: () => S, loadSettings, DEFAULT_ROWS, LSS_TYPES, setSettings: (s) => { S = s; ORTE_MAP = null; },
    // für die Einrichtung in der Skriptzentrale
    schemes: Object.entries(SCHEMES).map(([id, x]) => ({ id, label: x.label })), isConfigured, adoptNi, applyScheme, previewScheme };
})();
    } }),
    /* ===== Modul: Wachen-Namensgenerator 1.2.0 (lss-wachen-namensgenerator/LSS-Wachen-Namensgenerator.user.js) ===== */
    Object.assign({"id":"wachen-namensgenerator","name":"Wachen-Namensgenerator","version":"1.2.0","description":"Schlägt beim Bauen und Umbenennen einer Wache den Namen nach deinem Schema vor (z. B. „NI-H FW 0013 | LGH Krähenwinkel“) mit nächster freier Nummer und Kürzel aus der Regionsliste. Eingetragen wird nur per Klick. Hebt die 40-Zeichen-Grenze von LSSM für Gebäudenamen auf 150 an.","storeKeys":["lssWachenNamen.v1"],"themeKey":"lssWachenNamen.v1","launchIds":["lwn-nav","lwn-float"],"hook":"__lssWachenNamen","menuVisible":false,"tabUrl":null,"source":"lss-wachen-namensgenerator/LSS-Wachen-Namensgenerator.user.js"}, { run: function () {
(function () {
  'use strict';

  /*
   * Was dieses Script tut:
   * - Neben jedem Namensfeld für Gebäude (Bauen und Umbenennen) steht ein Knopf „Name nach Schema“.
   *   Er öffnet eine kleine Leiste mit Region, Art, Nr., Kürzel und Ortsteil. Erst „Ins Namensfeld
   *   übernehmen“ schreibt den Namen ins Feld. Gebaut oder gespeichert wird weiterhin nur über die
   *   Knöpfe des Spiels.
   * - LSSM v4 (Allgemeine Erweiterungen) setzt bei jeder Eingabe maxlength=40 auf das Gebäudenamen-Feld.
   *   Das Spiel erlaubt inzwischen 150 Zeichen. Dieses Script setzt die Grenze danach wieder auf 150
   *   und korrigiert den Zähler „(n/40)“. LSSM selbst wird nicht verändert.
   * - Gelesen wird nur /api/buildings, über die gemeinsame Datenbasis der Skriptzentrale, wenn sie
   *   läuft (sonst selbst, 2 Minuten zwischengespeichert).
   */

  const STORE_KEY = 'lssWachenNamen.v1';
  const NG_STORE = 'lssNamensgenerator.v1';     // Regions-/Kürzelliste des Fahrzeug-Namensgenerators
  const MAX_LEN = 150;
  const LSSM_LEN = 40;
  const NAME_SEL = 'input[name="building[name]"], input[name="building[caption]"]';

  const BUILDING_TYPES = { 0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus',
    5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW Bundesschule',
    11: 'Bereitschaftspolizei', 12: 'Schnelleinsatzgruppe (SEG)', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum',
    15: 'Wasserrettung', 16: 'Verbandszellen', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)',
    20: 'Rettungswache (Kleinwache)', 21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel',
    25: 'Bergrettungswache', 26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)',
    29: 'Autobahnpolizei' };
  // Voreinstellung „Art“ pro Gebäudetyp. Vorrang haben: eigene Einstellung > was in deinen Wachennamen am häufigsten vorkommt > diese Liste.
  const DEFAULT_ART = { 0: 'FW', 18: 'FW', 1: 'FWS', 2: 'RW', 20: 'RW', 3: 'RDS', 4: 'KH', 5: 'RTH', 6: 'POL', 19: 'POL', 7: 'LST', 8: 'POLS',
    9: 'THW', 10: 'THWS', 11: 'BEPOL', 12: 'SEG', 13: 'POLH', 14: 'BR', 15: 'WR', 16: 'ZELL', 17: 'SEK', 21: 'RHS', 22: 'KOMPL', 23: 'KOMPL',
    24: 'REIT', 25: 'BW', 26: 'SRW', 27: 'SEES', 28: 'SAR', 29: 'AP' };

  const DEFAULT_SETTINGS = {
    theme: 'dark',
    template: '{region} {art} {nr} | {kuerzel} {ortsteil}',
    digits: 4,
    scope: 'art',          // Nummernkreis: 'art' = Region + Art, 'region' = ganze Region, 'all' = alle Wachen
    mode: 'luecke',        // 'luecke' = erste freie Nr. ab 1, 'max' = höchste vergebene + 1
    fixMaxLen: true,
    art: {},               // Gebäudetyp -> eigene Art
    lastRegion: '',
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    const d = clone(DEFAULT_SETTINGS);
    if (!s || typeof s !== 'object') return d;
    return Object.assign(d, s, { art: Object.assign({}, s.art || {}) });
  }
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  let S = loadSettings();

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
    kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* ------------------------------------------------------------------ *
   * 1) 40-Zeichen-Grenze von LSSM wieder auf 150 setzen
   * ------------------------------------------------------------------ */
  function fixLen(inp) {
    if (!S.fixMaxLen || !inp || !inp.matches || !inp.matches(NAME_SEL)) return;
    const ml = inp.getAttribute('maxlength');
    if (ml !== null && Number(ml) < MAX_LEN) inp.setAttribute('maxlength', String(MAX_LEN));
    ['placeholder', 'title'].forEach((a) => {
      const v = inp.getAttribute(a);
      if (v && new RegExp('\\b' + LSSM_LEN + '\\b[^\\[\\]]*\\]$').test(v)) inp.setAttribute(a, v.replace(new RegExp('\\b' + LSSM_LEN + '\\b(?=[^\\[\\]]*\\]$)'), String(MAX_LEN)));
    });
    // Zähler „(n/40)“, den LSSM hinter das Label schreibt
    const labels = inp.id ? document.querySelectorAll('label[for="' + inp.id.replace(/"/g, '\\"') + '"] small') : [];
    labels.forEach((sm) => {
      const m = sm.textContent.match(new RegExp('^\\((\\d+)/' + LSSM_LEN + '\\)$'));
      if (!m) return;
      const n = Number(m[1]);
      sm.textContent = '(' + n + '/' + MAX_LEN + ')';
      sm.classList.toggle('text-success', n >= 2 && n <= MAX_LEN);
      sm.classList.toggle('text-danger', !(n >= 2 && n <= MAX_LEN));
    });
  }
  // Läuft nach LSSMs eigenem input-Handler (der hängt am document, dieser am window)
  window.addEventListener('input', (e) => fixLen(e.target));
  window.addEventListener('focusin', (e) => fixLen(e.target));

  /* ------------------------------------------------------------------ *
   * 2) Daten: Wachenliste, Regionen/Kürzel, Schema lesen
   * ------------------------------------------------------------------ */
  // „NI-H FW 0013 | LGH Krähenwinkel“ -> { region, art, nr, kuerzel, ortsteil }
  // Ohne „|“ („NI-H FW 0124 SEH Bilm“) = Wache noch im Aufbau: gehört trotzdem zum Schema (aufbau: true).
  const SCHEMA_RE = /^\s*([A-Za-z]{2}-[A-Za-zÄÖÜäöü0-9]{1,6})\s+([A-Za-zÄÖÜäöü0-9-]{1,10})\s+(\d{1,6})(?:\s*(\|)\s*|\s+)([A-Za-zÄÖÜäöü]{1,6})(?:\s+(.*?))?\s*$/;
  const FIELD_RE = { region: '[A-Za-zÄÖÜäöü0-9]{1,4}(?:-[A-Za-zÄÖÜäöü0-9]{1,6})?', art: '[A-Za-zÄÖÜäöüß0-9.-]{1,24}', nr: '\\d{1,6}', kuerzel: '[A-Za-zÄÖÜäöü]{1,6}', ortsteil: '[^|]+?' };
  const uses = (k, tpl) => String(tpl == null ? S.template : tpl).includes('{' + k + '}');
  // Vorlage mit Region, Art, Nr. und Kürzel in dieser Reihenfolge = das ursprüngliche Schema
  const isClassic = (tpl) => /\{region\}.*\{art\}.*\{nr\}.*\{kuerzel\}/.test(tpl);
  // Eigene Vorlage -> Muster zum Lesen bestehender Namen, z. B. „{art} {nr} {ortsteil}“ für „FW 0001 Köln“.
  // Der Ortsteil darf fehlen; ein „|“ darf fehlen (Wache im Aufbau).
  const RE_CACHE = {};
  function templateRe(tpl) {
    if (tpl in RE_CACHE) return RE_CACHE[tpl];
    const names = [];
    let src = '';
    String(tpl).trim().split(/(\{\w+\}|\s*\|\s*|\s+)/).filter(Boolean).forEach((p) => {
      const f = p.match(/^\{(\w+)\}$/);
      if (f && FIELD_RE[f[1]] && !names.includes(f[1])) {
        names.push(f[1]);
        const g = '(' + FIELD_RE[f[1]] + ')';
        // Trenner davor gehört zum Ortsteil: fehlt er, fehlt auch der Trenner
        if (f[1] === 'ortsteil' && /@SEP@$/.test(src)) src = src.replace(/@SEP@$/, '') + '(?:\\s+' + g + ')?';
        else if (f[1] === 'ortsteil' && /@BAR@$/.test(src)) src = src.replace(/@BAR@$/, '') + '(?:(?:\\s*(\\|)\\s*|\\s+)' + g + ')?';
        else { src += g; }
      } else if (/^\s*\|\s*$/.test(p)) src += '@BAR@';
      else if (/^\s+$/.test(p)) src += '@SEP@';
      else src += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    // Reihenfolge der Klammern merken: „|“ hat eine eigene Klammer
    src = src.replace(/@BAR@/g, '(?:\\s*(\\|)\\s*|\\s+)').replace(/@SEP@/g, '\\s+');
    const order = [];
    let rest = String(tpl);
    rest.replace(/\{(\w+)\}|\|/g, (all, k) => { if (all === '|') order.push('|'); else if (FIELD_RE[k] && !order.includes(k)) order.push(k); return all; });
    let re = null;
    try { re = names.length ? new RegExp('^\\s*' + src + '\\s*$', 'i') : null; } catch (e) { re = null; }
    return (RE_CACHE[tpl] = re && { re, order });
  }
  function parseBy(tpl, caption) {
    const t = templateRe(tpl);
    const m = t && String(caption || '').replace(/\u00a0/g, ' ').match(t.re);
    if (!m) return null;
    const v = {}; let bar = 0, bars = 0;
    t.order.forEach((k, i) => { if (k === '|') { bars++; if (m[i + 1]) bar++; } else v[k] = (m[i + 1] || '').trim(); });
    return { region: (v.region || '').toUpperCase(), art: v.art || '', nr: v.nr ? parseInt(v.nr, 10) : null, nrText: v.nr || '', kuerzel: (v.kuerzel || '').toUpperCase(), ortsteil: v.ortsteil || '', aufbau: bars > bar };
  }
  function parseName(caption, tpl) {
    tpl = tpl == null ? S.template : tpl;
    if (!isClassic(tpl)) return parseBy(tpl, caption);
    const m = String(caption || '').replace(/\u00a0/g, ' ').match(SCHEMA_RE);
    if (!m) return tpl.trim() === DEFAULT_SETTINGS.template ? null : parseBy(tpl, caption);
    return { region: m[1].toUpperCase(), art: m[2].toUpperCase(), nr: parseInt(m[3], 10), nrText: m[3], kuerzel: m[5].toUpperCase(), ortsteil: (m[6] || '').trim(), aufbau: !m[4] };
  }

  // Gängige Schemata; die Einrichtung schlägt das vor, das am besten zu den vorhandenen Namen passt
  const TEMPLATES = [DEFAULT_SETTINGS.template, '{art} {nr} | {ortsteil}', '{art} {nr} {ortsteil}', '{art} {ortsteil} {nr}', '{ortsteil} {art} {nr}'];
  function detect(captions) {
    return TEMPLATES.map((template) => {
      const hits = captions.map((c) => parseName(c, template)).filter(Boolean);
      const padded = hits.map((p) => p.nrText).filter((x) => /^0/.test(x)).map((x) => x.length);
      return { template, count: hits.length, score: hits.reduce((n, p) => n + (p.aufbau ? 0.5 : 1), 0), digits: padded.length ? Math.max(...padded) : hits.length ? 1 : 4 };
    });
  }
  // Schreibweise der Art: im ursprünglichen Schema immer groß („FW“), sonst wie eingetippt („Feuerwache“)
  const artText = (x) => { const s = String(x || '').trim(); return isClassic(S.template) ? s.toUpperCase() : s; };
  const sameArt = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase();

  let CACHE = null;   // { at, buildings } – nur ohne Skriptzentrale
  async function loadBuildings(force) {
    let list;
    if (window.__lssData) list = await window.__lssData.get('/api/buildings', { force: !!force });
    else {
      if (!force && CACHE && Date.now() - CACHE.at < 120000) return CACHE.buildings;
      const res = await fetch('/api/buildings', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('/api/buildings -> HTTP ' + res.status);
      list = await res.json();
    }
    // Kopien (die Objekte der Datenbasis werden geteilt)
    const buildings = (Array.isArray(list) ? list : []).map((b) => Object.assign({}, b, { p: parseName(b.caption) }));
    CACHE = { at: Date.now(), buildings };
    return buildings;
  }

  // Regionsliste aus dem Fahrzeug-Namensgenerator (Einstellungen → Region / Kürzel → Ort). Kommentar hinter # = Gemeinde.
  function orteText() {
    try {
      const ng = window.__lssNamensgenerator;
      if (ng && typeof ng.getSettings === 'function') return ng.getSettings().orte || '';
    } catch (e) { /* weiter */ }
    try { const s = JSON.parse(localStorage.getItem(NG_STORE)); if (s && typeof s.orte === 'string') return s.orte; } catch (e) { /* weiter */ }
    return '';
  }
  // -> { 'NI-H': { label: 'Region Hannover', list: [{ k:'LGH', ort:'Hannover-Land', gemeinde:'Langenhagen' }] } }
  function parseRegions(text) {
    const out = {};
    let region = '';
    String(text || '').split(/\r?\n/).forEach((line) => {
      const comment = (line.match(/#\s*(.*)$/) || [])[1] || '';
      const t = line.replace(/#.*$/, '').trim();
      if (!t) return;
      const sec = t.match(/^\[\s*([^\]]*)\s*\]$/);
      if (sec) { region = sec[1].trim().toUpperCase(); out[region] = out[region] || { label: comment.trim(), list: [] }; return; }
      const m = t.match(/^([^=]+)=(.+)$/);
      if (!m) return;
      let key = m[1].trim().toUpperCase();
      let reg = region;
      const pre = key.match(/^([^:]+):(.+)$/);
      if (pre) { reg = pre[1].trim(); key = pre[2].trim(); }
      if (!reg || key === '*') return;
      out[reg] = out[reg] || { label: '', list: [] };
      if (!out[reg].list.some((x) => x.k === key)) out[reg].list.push({ k: key, ort: m[2].trim(), gemeinde: comment.trim() });
    });
    return out;
  }
  // Regionen aus der Liste plus alles, was in deinen Wachennamen vorkommt
  function regionsWith(buildings) {
    const R = parseRegions(orteText());
    buildings.forEach((b) => {
      if (!b.p || !b.p.region) return;
      const r = R[b.p.region] = R[b.p.region] || { label: '', list: [], learned: true };
      if (b.p.kuerzel && !r.list.some((x) => x.k === b.p.kuerzel)) r.list.push({ k: b.p.kuerzel, ort: '', gemeinde: '', learned: true });
    });
    Object.values(R).forEach((r) => r.list.sort((a, c) => a.k.localeCompare(c.k, 'de')));
    return R;
  }

  // Art pro Gebäudetyp: eigene Einstellung > häufigste in deinen Namen > Voreinstellung
  function learnedArt(buildings) {
    const cnt = {};
    buildings.forEach((b) => {
      if (!b.p || !b.p.art) return;
      const c = cnt[b.building_type] = cnt[b.building_type] || {};
      c[b.p.art] = (c[b.p.art] || 0) + 1;
    });
    const out = {};
    Object.keys(cnt).forEach((t) => { out[t] = Object.entries(cnt[t]).sort((a, c) => c[1] - a[1])[0][0]; });
    return out;
  }
  function artFor(type, buildings) {
    if (type == null || type === '') return '';
    const own = (S.art[type] || '').trim();
    if (own) return artText(own);
    const l = learnedArt(buildings)[type];
    return l || DEFAULT_ART[type] || '';
  }

  // Belegte Nummern im gewählten Nummernkreis (ohne die Wache selbst)
  function taken(buildings, region, art, excludeId) {
    const map = new Map();
    buildings.forEach((b) => {
      if (!b.p || b.p.nr == null || b.id === excludeId) return;
      if (S.scope !== 'all' && b.p.region !== region) return;
      if (S.scope === 'art' && !sameArt(b.p.art, art)) return;
      if (!map.has(b.p.nr)) map.set(b.p.nr, []);
      map.get(b.p.nr).push(b);
    });
    return map;
  }
  function nextFree(map) {
    if (S.mode === 'max') return (map.size ? Math.max(...map.keys()) : 0) + 1;
    let n = 1;
    while (map.has(n)) n++;
    return n;
  }
  const padNr = (n) => { const x = parseInt(n, 10); return isNaN(x) ? String(n || '') : String(x).padStart(Math.max(1, Number(S.digits) || 4), '0'); };
  function makeName(v) {
    return S.template.replace(/\{(\w+)\}/g, (all, k) => (k === 'nr' ? padNr(v.nr) : v[k] != null ? String(v[k]) : all))
      .replace(/\s+/g, ' ').replace(/\s*\|\s*$/, '').trim();
  }

  // nächstgelegene eigene Wache mit Schema-Namen (für neue Wachen: Region und Kürzel vorschlagen)
  function nearest(buildings, lat, lng, excludeId) {
    lat = parseFloat(lat); lng = parseFloat(lng);
    if (isNaN(lat) || isNaN(lng)) return null;
    let best = null;
    const k = Math.cos(lat * Math.PI / 180);
    buildings.forEach((b) => {
      if (!b.p || b.id === excludeId || b.latitude == null) return;
      const dy = (b.latitude - lat) * 111.2, dx = (b.longitude - lng) * 111.2 * k;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (!best || d < best.d) best = { b, d };
    });
    return best;
  }

  /* ------------------------------------------------------------------ *
   * 3) Leiste am Namensfeld
   * ------------------------------------------------------------------ */
  const CSS = `
  .lwn-bar{margin:6px 0 8px;padding:8px 10px;border:1px solid #888;border-radius:6px;font-size:12px;line-height:1.5}
  .lwn-bar .lwn-row{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-bottom:6px}
  .lwn-bar label{font-weight:normal;margin:0;display:inline-flex;gap:4px;align-items:center}
  .lwn-bar input,.lwn-bar select{height:24px;padding:1px 4px;font-size:12px;color:#222;background:#fff;border:1px solid #aaa;border-radius:3px}
  .lwn-bar .lwn-prev{font-family:Consolas,Menlo,monospace;font-size:13px;font-weight:600}
  .lwn-bar .lwn-muted{opacity:.75}
  .lwn-bar .lwn-warn{color:#d9822b}
  .lwn-bar .lwn-err{color:#d9534f}
  .lwn-bar .lwn-ok{color:#3c9a3c}
  #lwn-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lwn-box{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--warn:#f0b44c;--btn:#33383f}
  #lwn-box.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--warn:#a86200;--btn:#f0f0f0}
  #lwn-box{background:var(--bg);color:var(--fg);width:min(1000px,96vw);height:min(860px,92vh);border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lwn-box *{box-sizing:border-box}
  #lwn-box p,#lwn-box label,#lwn-box span,#lwn-box legend,#lwn-box h3,#lwn-box td,#lwn-box th{color:var(--fg)}
  #lwn-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lwn-box header h3{margin:0;font-size:16px;flex:1}
  #lwn-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lwn-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lwn-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lwn-body{flex:1;overflow:auto;padding:12px 14px}
  #lwn-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center}
  .lwn-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:4px 10px;cursor:pointer;color:var(--fg)}
  .lwn-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  #lwn-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lwn-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lwn-box .muted{color:var(--fg2) !important}
  #lwn-box .warn{color:var(--warn) !important}
  #lwn-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lwn-box input[type=text],#lwn-box input[type=number],#lwn-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lwn-box table{border-collapse:collapse;width:100%}
  #lwn-box th,#lwn-box td{border-bottom:1px solid var(--line);padding:3px 6px;text-align:left;background:transparent}
  #lwn-box th{background:var(--bg2);position:sticky;top:-12px}
  #lwn-box a{color:var(--link)}
  #lwn-box code{background:var(--bg3);padding:0 3px;border-radius:3px}
  `;
  function ensureCss() { if (!document.getElementById('lwn-style')) (document.head || document.documentElement).append(h('style', { id: 'lwn-style' }, CSS)); }

  function ctxOf(inp) {
    const form = inp.form || inp.closest('form');
    const q = (n) => (form || document).querySelector('[name="building[' + n + ']"]');
    const act = form ? form.getAttribute('action') || '' : '';
    const m = act.match(/\/buildings\/(\d+)/) || location.pathname.match(/^\/buildings\/(\d+)/);
    return { form, typeSel: q('building_type'), lat: q('latitude'), lng: q('longitude'), bid: m ? Number(m[1]) : null };
  }

  function attach(inp) {
    if (inp.dataset.lwn) return;
    inp.dataset.lwn = '1';
    // Nach Bauen/Umbenennen ist die Gebäudeliste veraltet
    const form = inp.form || inp.closest('form');
    if (form) form.addEventListener('submit', () => {
      CACHE = null;
      try { if (window.__lssData && window.__lssData.invalidate) window.__lssData.invalidate('/api/buildings'); } catch (e) { /* egal */ }
    });
    fixLen(inp);
    ensureCss();
    const holder = h('div', { class: 'lwn-holder' });
    const btn = h('button', { type: 'button', class: 'btn btn-default btn-xs', style: { margin: '4px 0' }, title: 'Namen nach deinem Wachen-Schema vorschlagen' }, 'Name nach Schema');
    btn.addEventListener('click', () => {
      if (holder.firstChild) { holder.innerHTML = ''; return; }
      openBar(inp, holder);
    });
    inp.after(h('div', null, btn, holder));
  }

  async function openBar(inp, holder, force) {
    const bar = h('div', { class: 'lwn-bar' }, h('span', { class: 'lwn-muted' }, 'Lade deine Wachen …'));
    holder.append(bar);
    let buildings;
    try { buildings = await loadBuildings(!!force); } catch (e) { bar.textContent = 'Wachen konnten nicht geladen werden: ' + e.message; return; }
    const ctx = ctxOf(inp);
    const self = ctx.bid ? buildings.find((b) => b.id === ctx.bid) : null;
    const typeNow = () => (ctx.typeSel && ctx.typeSel.value !== '' ? Number(ctx.typeSel.value) : self ? self.building_type : null);
    const R = regionsWith(buildings);
    const cur = parseName(inp.value) || (self && self.p) || null;
    const near = !self ? nearest(buildings, ctx.lat && ctx.lat.value, ctx.lng && ctx.lng.value, null)
      : nearest(buildings, self.latitude, self.longitude, self.id);
    // Region: aktueller Name > nächste Wache > zuletzt benutzt > häufigste
    const freq = {};
    buildings.forEach((b) => { if (b.p) freq[b.p.region] = (freq[b.p.region] || 0) + 1; });
    const topRegion = Object.entries(freq).sort((a, c) => c[1] - a[1]).map((x) => x[0])[0] || '';
    const v = {
      region: !uses('region') ? '' : (cur && cur.region) || (near && near.b.p.region) || S.lastRegion || topRegion,
      art: '', nr: '', kuerzel: (cur && cur.kuerzel) || (near && near.b.p.kuerzel) || '', ortsteil: (cur && cur.ortsteil) || '',
    };
    const touched = { art: false, nr: false, ortsteil: !!v.ortsteil };
    const gemeinde = (reg, k) => { const e = R[reg] && R[reg].list.find((x) => x.k === k); return e ? e.gemeinde || '' : ''; };
    if (!v.ortsteil) v.ortsteil = gemeinde(v.region, v.kuerzel);

    bar.innerHTML = '';
    // Noch keine Region bekannt: frei eintippen statt auswählen
    const freeRegion = !v.region && !Object.keys(R).length;
    const regSel = freeRegion ? h('input', { type: 'text', size: 7, placeholder: 'z. B. NW-K' }) : h('select', null, Object.keys(R).sort().map((k) => h('option', { value: k, selected: k === v.region }, k + (R[k].label ? ' – ' + R[k].label : ''))));
    if (!freeRegion && !R[v.region] && v.region) regSel.prepend(h('option', { value: v.region, selected: true }, v.region));
    const artIn = h('input', { type: 'text', size: 6 });
    const nrIn = h('input', { type: 'text', size: 6 });
    const dlId = 'lwn-k-' + Math.random().toString(36).slice(2, 8);
    const dl = h('datalist', { id: dlId });
    const kIn = h('input', { type: 'text', size: 6, list: dlId, value: v.kuerzel, placeholder: 'LGH' });
    const otIn = h('input', { type: 'text', size: 22, value: v.ortsteil, placeholder: 'Ortsteil' });
    const nrHint = h('span', { class: 'lwn-muted' });
    const prev = h('span', { class: 'lwn-prev' });
    const lenOut = h('span');
    const msg = h('div', { class: 'lwn-muted' });
    const applyBtn = h('button', { type: 'button', class: 'btn btn-success btn-xs' }, 'Ins Namensfeld übernehmen');
    const aufbauCb = h('input', { type: 'checkbox', checked: !!(cur && cur.aufbau) });
    aufbauCb.addEventListener('change', () => update());

    function fillKuerzel() {
      dl.innerHTML = '';
      (R[v.region] ? R[v.region].list : []).forEach((x) => dl.append(h('option', { value: x.k }, x.k + (x.gemeinde ? ' – ' + x.gemeinde : '') + (x.learned ? ' (aus deinen Wachen)' : ''))));
    }
    function update() {
      v.region = uses('region') ? regSel.value.trim().toUpperCase() : '';
      if (!touched.art) { v.art = (cur && self && cur.art && !ctx.typeSel) ? cur.art : artFor(typeNow(), buildings); artIn.value = v.art; } else v.art = artText(artIn.value);
      const map = taken(buildings, v.region, v.art, ctx.bid);
      const free = nextFree(map);
      const keepOwn = cur && self && self.p && cur.nr != null && cur.region === v.region && sameArt(cur.art, v.art) && !map.has(cur.nr);
      if (!touched.nr) { v.nr = keepOwn ? cur.nr : free; nrIn.value = padNr(v.nr); } else v.nr = parseInt(nrIn.value, 10);
      nrHint.textContent = '';
      nrHint.append(keepOwn ? 'bisherige Nr. behalten, ' : '', 'nächste freie: ',
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); touched.nr = true; nrIn.value = padNr(free); update(); } }, padNr(free)));
      v.kuerzel = kIn.value.trim().toUpperCase();
      v.ortsteil = otIn.value.trim();
      // Wache im Aufbau (Name ohne „|“): so lassen, bis du das Häkchen herausnimmst
      const name = aufbauCb.checked ? makeName(v).replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim() : makeName(v);
      prev.textContent = name;
      const n = name.length;
      lenOut.className = n > MAX_LEN ? 'lwn-err' : '';
      lenOut.textContent = n + '/' + MAX_LEN + ' Zeichen' + (n > LSSM_LEN && !S.fixMaxLen ? ' (LSSM begrenzt auf 40, Fix in den Einstellungen ist aus)' : '');
      msg.innerHTML = '';
      const notes = [];
      const clash = uses('nr') && !isNaN(v.nr) && map.get(v.nr);
      if (clash) notes.push(h('span', { class: 'lwn-warn' }, 'Nr. ' + padNr(v.nr) + ' ist schon vergeben: ', clash.map((b, i) => [i ? ', ' : '', h('a', { href: '/buildings/' + b.id, target: '_blank' }, b.caption)])));
      if (uses('art') && !v.art) notes.push(h('span', { class: 'lwn-warn' }, 'Keine Art für diesen Gebäudetyp hinterlegt (Einstellungen).'));
      if (uses('region') && !v.region) notes.push(h('span', { class: 'lwn-warn' }, 'Region fehlt.'));
      if (uses('kuerzel') && v.kuerzel && R[v.region] && !R[v.region].list.some((x) => x.k === v.kuerzel)) notes.push(h('span', { class: 'lwn-warn' }, 'Kürzel ' + v.kuerzel + ' steht nicht in der Regionsliste ' + v.region + '.'));
      if (uses('kuerzel') && !v.kuerzel) notes.push(h('span', { class: 'lwn-warn' }, 'Kürzel fehlt.'));
      if (uses('region') && near && !self && !cur) notes.push(h('span', null, 'Region und Kürzel von der nächsten eigenen Wache (' + near.d.toFixed(1).replace('.', ',') + ' km): ' + near.b.caption + '.'));
      if (uses('kuerzel') && !Object.keys(parseRegions(orteText())).length) notes.push(h('span', null, 'Keine Regionsliste gefunden. Sie kommt aus dem Fahrzeug-Namensgenerator (Einstellungen → Region / Kürzel → Ort); bis dahin werden nur Kürzel aus deinen Wachennamen angeboten.'));
      notes.forEach((x, i) => { if (i) msg.append(h('br')); msg.append(x); });
      applyBtn.disabled = !name || n > MAX_LEN;
    }
    if (freeRegion) regSel.addEventListener('input', () => update());
    regSel.addEventListener('change', () => { S.lastRegion = regSel.value.trim().toUpperCase(); saveSettings(); fillKuerzel(); if (!touched.nr) touched.nr = false; update(); });
    artIn.addEventListener('input', () => { touched.art = true; update(); });
    nrIn.addEventListener('input', () => { touched.nr = true; update(); });
    kIn.addEventListener('input', () => {
      const old = gemeinde(v.region, v.kuerzel);
      if (!touched.ortsteil || otIn.value.trim() === old) { otIn.value = gemeinde(v.region, kIn.value.trim().toUpperCase()); }
      update();
    });
    otIn.addEventListener('input', () => { touched.ortsteil = true; update(); });
    if (ctx.typeSel) ctx.typeSel.addEventListener('change', () => { if (!touched.art) update(); });
    applyBtn.addEventListener('click', () => {
      update();
      const name = prev.textContent;
      if (!name) return;
      fixLen(inp);
      inp.value = name;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      fixLen(inp);
      S.lastRegion = v.region; saveSettings();
      msg.innerHTML = '';
      msg.append(h('span', { class: 'lwn-ok' }, 'Eingetragen. Gebaut bzw. gespeichert wird erst mit dem Knopf des Spiels.'));
    });

    fillKuerzel();
    bar.append(
      h('div', { class: 'lwn-row' },
        // nur die Felder, die in der Vorlage vorkommen
        uses('region') && h('label', null, 'Region', regSel), uses('art') && h('label', null, 'Art', artIn), uses('nr') && [h('label', null, 'Nr.', nrIn), nrHint],
        uses('kuerzel') && h('label', null, 'Kürzel', kIn, dl), uses('ortsteil') && h('label', null, 'Ortsteil', otIn),
        h('button', { type: 'button', class: 'btn btn-default btn-xs', title: 'Wachenliste neu laden (z. B. nach dem Bauen einer Wache)',
          onclick: async () => { holder.innerHTML = ''; CACHE = null; openBar(inp, holder, true); } }, '↻')),
      h('div', { class: 'lwn-row' }, prev, lenOut, applyBtn,
        S.template.includes('|') && h('label', { title: 'Name ohne „|“ = Wache noch nicht fertig ausgebaut (z. B. „NI-H FW 0124 SEH Bilm“)', style: { fontWeight: 'normal', marginLeft: '8px' } }, aufbauCb, ' im Aufbau (ohne „|“)')),
      msg);
    update();
  }

  /* ------------------------------------------------------------------ *
   * 4) Einstellungen und Übersicht (Profil-Menü)
   * ------------------------------------------------------------------ */
  let TAB = 'settings';
  function openUI() {
    if (document.getElementById('lwn-overlay')) return;
    ensureCss();
    const ov = h('div', { id: 'lwn-overlay', onmousedown: (e) => { if (e.target === ov) ov.remove(); } },
      h('div', { id: 'lwn-box', class: S.theme === 'light' ? 'light' : '' },
        h('header', null, h('h3', null, 'Wachen-Namensgenerator'), h('button', { class: 'lwn-btn', onclick: () => ov.remove() }, 'Schließen')),
        h('div', { id: 'lwn-tabs' }), h('div', { id: 'lwn-body' }), h('div', { id: 'lwn-foot' })));
    document.body.append(ov);
    render();
  }
  function setFoot(...kids) { const f = document.getElementById('lwn-foot'); if (f) { f.innerHTML = ''; f.append(...kids.flat().filter((x) => x != null)); } }
  function render() {
    const tabs = document.getElementById('lwn-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    [['settings', 'Einstellungen'], ['check', 'Wachen prüfen']].forEach(([id, l]) => tabs.append(h('button', { class: TAB === id ? 'on' : '', onclick: () => { TAB = id; render(); } }, l)));
    const body = document.getElementById('lwn-body');
    body.innerHTML = '';
    setFoot();
    Promise.resolve((TAB === 'check' ? renderCheck : renderSettings)(body)).catch((e) => body.append(h('p', { class: 'warn' }, 'Fehler: ' + e.message)));
  }

  async function renderSettings(body) {
    const t = clone(S);
    const field = (label, ...input) => h('div', { class: 'row' }, h('label', { style: { minWidth: '190px' } }, label), ...input);
    body.append(h('fieldset', null, h('legend', null, 'Schema'),
      field('Vorlage', h('input', { type: 'text', size: 50, value: t.template, oninput: (e) => { t.template = e.target.value; } })),
      h('p', { class: 'muted' }, 'Platzhalter: {region} {art} {nr} {kuerzel} {ortsteil}. Bestehende Wachennamen werden nach dieser Vorlage gelesen, z. B. „{art} {nr} {ortsteil}“ für „FW 0001 Köln“. Nach dem Speichern zeigt „Wachen prüfen“, wie viele passen.'),
      field('Stellen der Nr.', h('input', { type: 'number', min: 1, max: 6, value: t.digits, oninput: (e) => { t.digits = Number(e.target.value) || 4; } })),
      field('Nummernkreis', h('select', { onchange: (e) => { t.scope = e.target.value; } },
        [['art', 'pro Region und Art (FW und RW zählen getrennt)'], ['region', 'pro Region (alle Arten zusammen)'], ['all', 'über alle Wachen']].map(([v, l]) => h('option', { value: v, selected: t.scope === v }, l)))),
      field('Nächste freie Nr.', h('select', { onchange: (e) => { t.mode = e.target.value; } },
        [['luecke', 'erste Lücke ab 1'], ['max', 'höchste vergebene + 1']].map(([v, l]) => h('option', { value: v, selected: t.mode === v }, l)))),
      field('Zeichengrenze', h('label', null, h('input', { type: 'checkbox', checked: t.fixMaxLen, onchange: (e) => { t.fixMaxLen = e.target.checked; } }),
        ' LSSM-Grenze von 40 Zeichen für Gebäudenamen auf 150 anheben')),
      field('Darstellung', h('select', { onchange: (e) => { t.theme = e.target.value; } }, [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: t.theme === v }, l))))));

    const artBox = h('fieldset', null, h('legend', null, 'Art pro Gebäudetyp'), h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    body.append(artBox);
    const R = parseRegions(orteText());
    body.append(h('fieldset', null, h('legend', null, 'Regionen und Kürzel'),
      h('p', null, Object.keys(R).length
        ? Object.keys(R).length + ' Regionen aus dem Fahrzeug-Namensgenerator: ' + Object.keys(R).map((k) => k + ' (' + R[k].list.length + ' Kürzel)').join(', ') + '.'
        : 'Keine Regionsliste gefunden.'),
      h('p', { class: 'muted' }, 'Die Liste pflegst du im Fahrzeug-Namensgenerator unter Einstellungen → Region / Kürzel → Ort. Der Text hinter # (z. B. „# Langenhagen“) wird hier als Gemeinde angezeigt und als Ortsteil vorgeschlagen.')));
    setFoot(h('button', { class: 'lwn-btn primary', onclick: () => {
      Object.keys(t.art).forEach((k) => { t.art[k] = isClassic(t.template) ? String(t.art[k] || '').trim().toUpperCase() : String(t.art[k] || '').trim(); if (!t.art[k]) delete t.art[k]; });
      if (!String(t.template || '').trim()) t.template = DEFAULT_SETTINGS.template;
      S = Object.assign(S, t); CACHE = null; saveSettings();
      const box = document.getElementById('lwn-box'); if (box) box.classList.toggle('light', S.theme === 'light');
      setFoot(h('span', null, 'Gespeichert.'));
    } }, 'Speichern'));

    let buildings = [];
    try { buildings = await loadBuildings(false); } catch (e) { /* ohne Wachen geht es auch */ }
    const learned = learnedArt(buildings);
    const tb = h('tbody');
    Object.keys(BUILDING_TYPES).forEach((id) => {
      tb.append(h('tr', null, h('td', null, BUILDING_TYPES[id] + ' (' + id + ')'), h('td', { class: 'muted' }, DEFAULT_ART[id] || '–'),
        h('td', { class: 'muted' }, learned[id] || '–'),
        h('td', null, h('input', { type: 'text', size: 8, value: t.art[id] || '', placeholder: learned[id] || DEFAULT_ART[id] || '', oninput: (e) => { t.art[id] = e.target.value; } }))));
    });
    artBox.innerHTML = '';
    artBox.append(h('legend', null, 'Art pro Gebäudetyp'),
      h('p', { class: 'muted' }, 'Leer = automatisch: was in deinen Wachennamen dieses Typs am häufigsten steht, sonst die Voreinstellung.'),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Gebäudetyp'), h('th', null, 'Voreinstellung'), h('th', null, 'aus deinen Namen'), h('th', null, 'Eigene'))), tb));
  }

  async function renderCheck(body) {
    body.append(h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    const buildings = await loadBuildings(true);
    body.innerHTML = '';
    const off = buildings.filter((b) => !b.p).sort((a, c) => a.building_type - c.building_type || String(a.caption).localeCompare(String(c.caption), 'de'));
    const groups = {};
    buildings.forEach((b) => {
      if (!b.p || b.p.nr == null) return;
      const key = (S.scope === 'all' ? '' : b.p.region) + '|' + (S.scope === 'art' ? b.p.art.toUpperCase() : '') + '|' + b.p.nr;
      (groups[key] = groups[key] || []).push(b);
    });
    const dups = Object.values(groups).filter((l) => l.length > 1);
    const link = (b) => h('a', { href: '/buildings/' + b.id, target: '_blank' }, b.caption);
    body.append(h('p', null, buildings.length + ' Gebäude, ' + (buildings.length - off.length) + ' nach Schema benannt (davon ' + buildings.filter((b) => b.p && b.p.aufbau).length + ' im Aufbau, ohne „|“), ' + off.length + ' nicht, ' + dups.length + ' doppelte Nummern.'),
      h('p', { class: 'muted' }, 'Nur Anzeige. Zum Umbenennen die Wache öffnen und am Namensfeld „Name nach Schema“ benutzen.'));
    body.append(h('fieldset', null, h('legend', null, 'Doppelte Nummern im selben Nummernkreis (' + dups.length + ')'),
      dups.length ? h('table', null, h('tbody', null, dups.map((l) => h('tr', null, h('td', null, l.map((b, i) => [i ? ' · ' : '', link(b)])))))) : h('p', { class: 'muted' }, 'Keine.')));
    const tb = h('tbody');
    off.forEach((b) => tb.append(h('tr', null, h('td', { class: 'muted' }, BUILDING_TYPES[b.building_type] || ('Typ ' + b.building_type)), h('td', null, link(b)))));
    body.append(h('fieldset', null, h('legend', null, 'Nicht nach Schema benannt (' + off.length + ')'),
      off.length ? h('table', null, h('thead', null, h('tr', null, h('th', null, 'Gebäudetyp'), h('th', null, 'Name'))), tb) : h('p', { class: 'muted' }, 'Keine.')));
  }

  // Eintrag im Profil-Menü direkt unter „Erweiterungs-Manager“
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lwn-nav')) return;
    const item = () => h('li', { id: 'lwn-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-home', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Wachen-Namensgenerator (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const ext = links.find((a) => /Erweiterungs-Manager/i.test(a.textContent));
    if (ext && ext.closest('li')) { ext.closest('li').after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    // Schwebender Ersatzknopf nur auf der Hauptseite, nie über Spielseiten (z. B. Ausbilden)
    if (!document.getElementById('lwn-float') && window.top === window && (location.pathname === '/' || location.pathname === '')) {
      document.body.append(h('button', { id: 'lwn-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '34px', zIndex: 9999 }, onclick: () => openUI() }, 'Wachen-Namen'));
    }
  }

  /* ------------------------------------------------------------------ *
   * Start: Namensfelder finden (Bauen-Formular wird nachgeladen) und LSSM-Grenze beobachten
   * ------------------------------------------------------------------ */
  function scan() { document.querySelectorAll(NAME_SEL).forEach(attach); }
  let scanTimer = null;
  const obs = new MutationObserver((records) => {
    let added = false;
    for (const r of records) {
      if (r.type === 'attributes') fixLen(r.target);
      else if (r.addedNodes.length) added = true;
    }
    if (added && !scanTimer) scanTimer = setTimeout(() => { scanTimer = null; scan(); }, 250);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['maxlength', 'placeholder', 'title'] });
  scan();
  if (window.top === window) addProfileEntry();

  // Für Tests ohne Spiel
  window.__lssWachenNamen = { parseName, parseRegions, makeName, taken, nextFree, artFor, learnedArt, setSettings: (s) => { S = s; },
    // für die Einrichtung in der Skriptzentrale
    detect, settings: () => clone(S), applySetup: (o) => { S = Object.assign(S, o); CACHE = null; saveSettings(); } };
})();
    } }),
    /* ===== Modul: Alarm-Assistent 1.15.0 (lss-alarm-assistent/LSS-Alarm-Assistent.user.js) ===== */
    Object.assign({"id":"alarm-assistent","name":"Alarm-Assistent","version":"1.15.0","description":"Wählt im Einsatzfenster anhand der Einsatzart passende AAO-Einträge vor. Alarmiert wird nie automatisch: den Alarm-Knopf drückst du selbst.","storeKeys":["lssAlarmAssistent.v1","lssAlarmAssistent.req.v1","lssAlarmAssistent.types.v1"],"themeKey":"lssAlarmAssistent.v1","launchIds":["laa-nav","laa-float"],"hook":"__lssAlarmAssistent","menuVisible":false,"tabUrl":null,"source":"lss-alarm-assistent/LSS-Alarm-Assistent.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '1.15.0';

  /*
   * Wichtig: Dieses Script klickt höchstens AAO-Knöpfe (die wählen im Spiel nur
   * Fahrzeuge aus). Den Alarm-Knopf fasst es niemals an.
   */

  const STORE_KEY = 'lssAlarmAssistent.v1';
  const REQ_KEY = 'lssAlarmAssistent.req.v1';   // kleine Ablage: Anforderungen je gesehener Einsatzart
  const REQ_MAX = 400;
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
  const LSS_TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};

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
  function saveSettings(patch) {
    const fresh = loadSettings();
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
    return true;
  }
  // Änderungen aus anderen Fenstern übernehmen
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) S = loadSettings(); });

  const norm = (s) => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ------------------------------------------------------------------ *
   * AAO-Einträge des Spielers (über die Spiel-Schnittstelle, sonst aus dem Fenster)
   * ------------------------------------------------------------------ */
  // Schlüssel in einer AAO, die keine Fahrzeuge sind
  const NON_VEHICLE_KEYS = /^(equipment_mode|wasser_amount|water_amount.*|police_horse_count|foam.*|reset)$/;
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
            water: veh.length === 0 ? Number(entries.wasser_amount || 0) : 0,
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
    'GW-A': ['gwa'],
    'GW-Öl': ['gwoel'],
    'GW-Mess': ['gwmesstechnik'],
    'GW-Gefahrgut': ['gwgefahrgut', 'gw_gefahrgut_only'],
    'Dekon-P': ['dekon_p', 'only_dekon_p'],
    'Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)': ['gwl2wasser'],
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
        if (g.length) aao = Object.assign({}, g[0], { per: keys.reduce((n, k) => Math.max(n, Number((g[0].entries || {})[k]) || 0), 0) || 1 });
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
    const w = aaos.filter((a) => a.water > 0).sort((a, b) => a.water - b.water);
    if (!w.length || !(liters > 0)) return null;
    const fit = w.find((a) => a.water >= liters);
    if (fit) return { aao: fit, clicks: 1 };
    const big = w[w.length - 1];
    return { aao: big, clicks: Math.ceil(liters / big.water) };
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
    if (L[info.id]) return { entry: L[info.id], key: String(info.id) };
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
    const req = []; const chances = []; let water = 0;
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
    return { name, req, water, chances: Object.fromEntries(chances) };
  }

  async function loadRequirements(info, needChances) {
    const cache = readReqCache();
    const hit = cache[info.key];
    if (hit && Date.now() - hit.t < REQ_TTL && (!needChances || hit.chances)) return hit;
    const res = await fetch(info.helpUrl, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('Einsatz-Hilfeseite: HTTP ' + res.status);
    const parsed = parseHelpPage(await res.text());
    const entry = { t: Date.now(), name: parsed.name || info.name, req: parsed.req, water: parsed.water, chances: parsed.chances };
    cache[info.key] = entry;
    writeReqCache(cache);
    return entry;
  }

  // „Zusätzlich benötigte Fahrzeuge: 2 Löschfahrzeuge, 1 ELW 1“ -> [{label, n}]
  // Tabelle „Am Einsatzort fehlend | Auf Anfahrt | Noch benötigt | Ausgewählt“ (z. B. vom LSS-Manager), die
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
        if (/wasser/i.test(name) && !/(GW|SW|wagen|fahrzeug|tank)/i.test(name)) { water += n; return; }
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
    // Versteckte Meldung (z. B. durch den LSS-Manager ersetzt) trotzdem lesen, sofern sie Text enthält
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
  async function subtractDriving(list, plan) {
    if (!S.subtractDriving) return list;
    const ids = Array.from(document.querySelectorAll('#mission_vehicle_driving tbody tr a[href*="/vehicles/"]'))
      .map((a) => ((a.getAttribute('href') || '').match(/\/vehicles\/(\d+)/) || [])[1]).filter(Boolean);
    if (!ids.length) return list;
    let vehicles = [];
    try { vehicles = await lssJson('/api/vehicles'); } catch (e) { return list; }
    const typeOf = new Map((Array.isArray(vehicles) ? vehicles : []).map((v) => [String(v.id), String(v.vehicle_type)]));
    const rep = parseReplace(S.replace);
    const rest = list.map((r) => { const t = findReplace(rep, r.label) || typesForLabel(r.label); return Object.assign({}, r, { types: t && t.length ? t.map(String) : null }); });
    const used = [];
    [...new Set(ids)].forEach((id) => {
      const t = typeOf.get(String(id));
      if (t == null) return;
      // Ein Fahrzeug zählt im Spiel für jede Anforderung, die es erfüllt (z. B. FuStW (DGL) für DGL und FuStW,
      // HLF für Löschfahrzeug und Rüstwagen)
      const hits = rest.filter((r) => r.n > 0 && r.types && r.types.includes(t));
      if (!hits.length) return;
      hits.forEach((r) => { r.n -= 1; });
      used.push(LSS_TYPES[t] || ('Typ ' + t));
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
      addNeedSteps(plan, miss.afterDriving ? miss.list : await subtractDriving(miss.list, plan), miss.water, aaos);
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
      // Gemerkt nur für eine andere Variante: mit den Anforderungen genau dieser Variante abgleichen
      plan.learnedKey = lf.key; plan.learnedVariant = !!lf.variant;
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
              const before = plan.steps.length;
              addNeedSteps(plan, more, water, aaos);
              plan.caps = caps;
              plan.steps.slice(before).forEach((st) => { st.label = 'diese Variante zusätzlich: ' + st.label; });
            }
            if (less.length) plan.note = (plan.note ? plan.note + ' ' : '') + 'Diese Variante braucht weniger als ' + lf.key + ': ' + less.map((r) => r.n + '× ' + r.label).join(', ') + '. Bitte prüfen und ggf. abwählen.';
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
      if (w) plan.steps.push({ aao: w.aao, clicks: w.clicks, label: water.toLocaleString('de-DE') + ' l Wasser', how: 'erkannt' });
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
      need = miss.afterDriving ? miss.list : await subtractDriving(miss.list, plan); water = miss.water;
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
  const clickAao = async (id) => {
    const btn = document.getElementById('aao_' + id);
    if (!btn) return false;
    const pre = new Set(document.querySelectorAll('.vehicle_checkbox:checked'));
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await sleep(120);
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
  const selectedOfTypes = (types) => {
    const checked = Array.from(document.querySelectorAll('.vehicle_checkbox:checked'));
    const ids = new Set(checked.map((c) => String(c.value)));
    let n = checked.filter((c) => types.includes(String(c.getAttribute('vehicle_type_id')))).length;
    checked.forEach((c) => {
      const tr = TRACTOR_OF[String(c.getAttribute('vehicle_type_id'))];
      const tv = c.getAttribute('tractive_vehicle_id');
      if (tr && types.includes(tr) && !(tv && ids.has(String(tv)))) n++;
    });
    return n;
  };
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
  const CLASS_TYPES = { rth_only: ['31', '157'] };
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
    const rank = (st) => (st.subst ? 2 : st.kind === 'fastest' ? 1 : st.req ? 2 : 0);
    // Einzel-AAO: speziellere Anforderung zuerst (z. B. Bahnrettung vor Löschfahrzeugen, DGL vor FuStW)
    const spec = (st) => (st.req ? st.req.types.length : st.subst ? st.subst.types.length : 0);
    const ordered = plan.steps.map((st, i) => [st, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || spec(a[0]) - spec(b[0]) || a[1] - b[1]).map((x) => x[0]);
    for (const step of ordered) {
      step.swapped = null;
      if (step.req) {
        const per = Math.max(1, step.aao.per || 1);
        const start = selectedOfTypes(step.req.types);
        step.lastTotal = document.querySelectorAll('.vehicle_checkbox:checked').length;
        const need = Math.max(0, step.req.n - start);
        step.done = 0;
        want = want == null ? null : want + need;
        let have = start;
        for (let i = 0; i < Math.ceil(need / per) + 1 && have < step.req.n; i++) {
          if (!(await clickChosen(step))) { step.missing = true; break; }
          step.done++;
          const total = document.querySelectorAll('.vehicle_checkbox:checked').length;
          const now = selectedOfTypes(step.req.types);
          if (now <= have && total <= (step.lastTotal || 0)) break; // Klick hat nichts mehr angehakt
          step.lastTotal = total;
          have = now;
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
      const n = vehCount(step.aao);
      want = want == null || n == null ? null : want + n * step.clicks;
      for (let i = 0; i < step.clicks; i++) if (!(await clickChosen(step))) { step.missing = true; break; }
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
      let want = await clickPlan(plan);
      plan.trimmed = null; plan.capped = null;
      let trimmed = await trimTrailers(plan, before);
      await enforceCaps(plan, before);
      if (want != null) want -= trimmed;
      let got = checkedIds().size - before.size;
      let reloaded = false;
      // Nur nachladen, wenn die geladenen Fahrzeuge nicht gereicht haben, und nur so oft wie nötig (höchstens 3×)
      for (let round = 1; round <= 3 && S.loadAll && want != null && got < want && hasLoadMore(); round++) {
        panel.status('Nicht genug Fahrzeuge geladen (' + got + ' von ' + want + '). Lade weitere (' + round + '. Mal) …');
        // Eigene Auswahl zurücknehmen, dann nachladen. Das Spiel wiederholt nach dem Nachladen
        // die zuvor geklickten AAO selbst; nur wenn danach nichts angehakt ist, wählt das Script neu.
        Array.from(document.querySelectorAll('.vehicle_checkbox:checked')).filter((c) => !before.has(c.value || c.id)).forEach((c) => c.click());
        await sleep(200);
        if (!(await loadMoreOnce())) break;
        await settle();
        got = checkedIds().size - before.size;
        if (got === 0) {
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
      const short = want != null && got < want ? ' Es fehlen ' + (want - got) + ' Fahrzeug(e).' : '';
      const limited = limitSelection(before);
      if (limited) got = checkedIds().size - before.size;
      const picks = plan.steps.filter((s) => s.kind === 'fastest' && s.picked && s.picked.length).map((s) => (s.aao.base || s.label.replace(/^\d+× /, '').replace(/,\s*schnellstes aus \d+ Typen$/, '')) + ': ' + s.picked.join(', '));
      if (gameMsgs.length) plan.gameMsgs = gameMsgs;
      LAST_GAME_MSGS = gameMsgs.slice();
      const swapTxt = plan.steps.filter((s) => s.swapped).map((s) => Object.entries(s.swapped).map(([k, v]) => v + '× ' + k + ' statt ' + s.aao.caption + ' (schneller)').join(', '));
      const trimTxt = (swapTxt.length ? swapTxt.join('; ') + '. ' : '') + (plan.trimmed ? 'Nicht benötigt und wieder abgewählt: ' + Object.entries(plan.trimmed).map(([k, v]) => v + '× ' + k).join(', ') + '. ' : '');
      panel.status((gameMsgs.length ? 'Spiel meldet: ' + gameMsgs.join(' | ') + ' – ' : '') + (picks.length ? 'Schnellste: ' + picks.join('; ') + '. ' : '') + trimTxt + (plan.capped ? plan.capped.join('; ') + '. ' : '') + got + ' Fahrzeug(e) vorgewählt' + (reloaded ? ' (nach Nachladen)' : '') + '.' + short + limitText(limited) + ' Prüfen und selbst alarmieren.' +
        (plan.steps.some((s) => s.missing) ? ' Achtung: nicht alle AAO-Knöpfe gefunden.' : ''), (short || gameMsgs.length) ? 'warn' : 'muted');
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
  #laa-panel.laa-flagged{border:2px solid var(--warn);border-left:4px solid var(--warn)}
  #laa-panel .laa-flag{color:var(--warn);font-weight:600;margin:2px 0}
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
    const runBtn = h('button', { type: 'button', class: 'laa-btn primary', disabled: true }, 'Vorauswählen');
    if (S.hotkey) runBtn.title = 'Taste: ' + keyLabel(S.hotkey);
    const learnBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Merkt sich die AAO-Knöpfe, die du in diesem Fenster selbst geklickt hast, für alle Einsätze dieser Art.' }, 'Für diese Einsatzart merken');
    const forgetBtn = h('button', { type: 'button', class: 'laa-btn', style: { display: 'none' } }, 'Gemerktes löschen');
    const missBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Liest die fehlenden Fahrzeuge aus dem Einsatzfenster (sonst die Anforderungen der Einsatzart) und wählt sie über deine AAO-Knöpfe und Gruppen vor. Alarmieren musst du selbst.' }, 'Fehlende vorwählen');
    const rdBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Wählt Rettungsdienst nach Patientenzahl vor: RTW je Patient und was unter ⚙ → Rettungsdienst eingestellt ist (z. B. NEF, RTH, ELW SEG). Fahrzeuge auf Anfahrt und vor Ort werden abgezogen.' }, 'RD');
    const flagBtn = h('button', { type: 'button', class: 'laa-btn', title: 'Auswahl als fehlerhaft markieren (z. B. wenn nach dem Alarm Fahrzeuge fehlen). Beim nächsten Einsatz dieser Art wird das Feld umrahmt und ein Hinweis gezeigt.' }, '⚑');
    let addOpen = false;
    const addBtn = h('button', { type: 'button', class: 'laa-btn', style: { display: 'none' }, title: 'Weitere AAO zur gemerkten Einsatzart hinzufügen' }, '+');
    const restBtn = h('button', { type: 'button', class: 'laa-btn primary', style: { display: 'none' }, title: 'Wählt die Fahrzeuge vor, die wegen der Höchstzahl je Alarm zurückgestellt wurden.' }, 'Rest vorwählen');
    const panel = h('div', { id: 'laa-panel', class: themeClass(), 'data-version': VERSION },
      h('div', { class: 'laa-head' },
        h('span', { class: 'laa-title' }, 'Alarm-Assistent', h('span', { class: 'muted' }, ' · Einsatzart ' + info.key)),
        restBtn, S.rdButton ? rdBtn : null, runBtn, missBtn, S.learnHint ? learnBtn : null, forgetBtn,
        flagBtn, addBtn, h('button', { type: 'button', class: 'laa-btn', title: 'Einstellungen', onclick: () => openUI() }, '⚙')),
      listEl, statusEl);
    panel.status = (t, cls) => { statusEl.className = cls || 'muted'; statusEl.textContent = t; };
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
      forgetBtn.style.display = learned ? '' : 'none';
      addBtn.style.display = learned ? '' : 'none';
      listEl.append(h('div', { class: 'muted' }, 'Quelle: ' + (plan.source || '–')));
      if (plan.steps.length) listEl.append(h('ul', null, plan.steps.map((s) => h('li', s.title ? { title: 'Gleichwertig: ' + s.title } : null, s.clicks + '× ', h('b', null, s.aao.caption), h('span', { class: 'muted' }, '  ← ' + s.label + (s.how === 'erkannt' ? ' (automatisch erkannt)' : '')),
        s.learnedId ? h('span', { class: 'laa-edit' },
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal weniger', onclick: () => editLearned(s.learnedId, -1) }, '−'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'einmal mehr', onclick: () => editLearned(s.learnedId, +1) }, '+'),
          h('button', { type: 'button', class: 'laa-btn laa-mini', title: 'aus der Merkung entfernen', onclick: () => editLearned(s.learnedId, null) }, '✕')) : null))));
      if (plan.learnedKey) {
        // Weiteren AAO-Knopf zur Merkung hinzufügen, ohne alles neu zu klicken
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
          hits.forEach((x) => pick.append(h('div', { class: 'laa-pick-i', onmousedown: (e) => { e.preventDefault(); pick.style.display = 'none'; editLearned(x.id, +1); } }, x.cap)));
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
            h('span', { class: 'muted' }, plan.learnedVariant ? ' Wird für diese Variante (' + info.key + ') gemerkt.' : ' Klick übernimmt die AAO in die Merkung.')), pick));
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
    const editLearned = (aaoId, delta) => {
      if (!plan || !plan.learnedKey) return;
      const from = plan.learnedVariant ? plan.learnedKey : plan.learnedKey;
      const target = plan.learnedVariant ? info.key : plan.learnedKey;
      saveSettings((f) => {
        f.learned = Object.assign({}, f.learned);
        const src = f.learned[from] || { picks: {} };
        const e = { name: src.name || info.name, picks: Object.assign({}, src.picks), t: Date.now() };
        const id = String(aaoId);
        if (delta == null) delete e.picks[id];
        else { e.picks[id] = Math.max(0, (e.picks[id] || 0) + delta); if (!e.picks[id]) delete e.picks[id]; }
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
    forgetBtn.onclick = () => {
      const lf = findLearned(info);
      saveSettings((f) => { f.learned = Object.assign({}, f.learned); delete f.learned[lf ? lf.key : info.key]; });
      refresh();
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
    });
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
      const keys = ['autoSelect', 'onlyIfEmpty', 'useMissing', 'subtractDriving', 'learnedFastest', 'hotkey', 'suppressAlert', 'onlyLearned', 'useNameAao', 'noRd', 'loadAll', 'chanceMin', 'learnHint', 'theme', 'fastest', 'replace', 'rdHeli', 'aaoSwap', 'noSubst', 'maxPerAlarm', 'rdButton', 'rdRules'];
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
    } }),
    /* ===== Modul: Sprechwunsch-Assistent 0.4.0 (lss-sprechwunsch-assistent/LSS-Sprechwunsch-Assistent.user.js) ===== */
    Object.assign({"id":"sprechwunsch-assistent","name":"Sprechwunsch-Assistent","version":"0.4.0","description":"Markiert im Sprechwunsch-Fenster das passende Krankenhaus bzw. bei Gefangenen die passende Zelle nach deinen Regeln: Fachabteilung, dann Abgabe, dann Entfernung. Angefahren wird nur, wenn du selbst klickst oder den Hotkey drückst.","storeKeys":["lssSprechwunschAssistent.v1"],"themeKey":"lssSprechwunschAssistent.v1","launchIds":["lsa-nav","lsa-float"],"hook":"__lssSprechwunschAssistent","menuVisible":false,"tabUrl":null,"source":"lss-sprechwunsch-assistent/LSS-Sprechwunsch-Assistent.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.4.0';

  /*
   * Wichtig: Dieses Script arbeitet nur im gerade geöffneten Fahrzeugfenster.
   * Es sucht keine Fahrzeuge mit Sprechwunsch heraus und fährt nie von selbst an.
   * Der „Anfahren“-Knopf wird nur gedrückt, wenn du den Hotkey drückst.
   */

  const STORE_KEY = 'lssSprechwunschAssistent.v1';

  /* ------------------------------------------------------------------ *
   * Einstellungen
   * ------------------------------------------------------------------ */
  const DEFAULTS = {
    theme: 'dark',
    deptExtraKm: 30,       // so viele km Umweg sind für die passende Fachabteilung erlaubt
    taxRadiusKm: 5,        // hat der erste Treffer Abgabe: Alternativen bis X km weiter als dieser prüfen
    taxMinPercent: 1,      // ab so viel % zählt ein Krankenhaus als „mit Abgabe“
    maxTaxPercent: 50,     // Verbands-Krankenhäuser mit mehr Abgabe nie wählen
    useAlliance: true,     // Verbands-Krankenhäuser berücksichtigen
    deptRequired: false,   // Fachabteilung Pflicht: nie ohne, egal wie weit
    // Sonderregeln je Fahrzeug (überschreiben die Regeln oben, wenn „on“)
    profiles: {
      itw: { on: true, deptExtraKm: 60, deptRequired: true, taxRadiusKm: 10, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
      air: { on: true, deptExtraKm: 150, deptRequired: true, taxRadiusKm: 25, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
      prison: { on: true, deptExtraKm: 0, deptRequired: false, taxRadiusKm: 5, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
    },
    hotkey: 'Enter',       // Taste: Vorschlag anfahren (leer = aus)
    hotkeyNext: 'n',       // Taste: zum nächsten Vorschlag wechseln
    showList: true,        // Rangliste im Panel zeigen
    fms5Steady: true,      // Status 5 in der Funkliste nicht blinken lassen, dauerhaft rot
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    const out = Object.assign(clone(DEFAULTS), s || {});
    out.profiles = Object.assign({}, clone(DEFAULTS.profiles), out.profiles || {});
    Object.keys(DEFAULTS.profiles).forEach((k) => { out.profiles[k] = Object.assign(clone(DEFAULTS.profiles[k]), out.profiles[k] || {}); });
    return out;
  }
  const RULE_KEYS = ['deptExtraKm', 'deptRequired', 'taxRadiusKm', 'taxMinPercent', 'maxTaxPercent', 'useAlliance'];
  // Fahrzeugtypen: ITW = 97; RTH = 31, RTH Winde = 157, ITH = 193
  const PROFILE_TYPES = { itw: [97], air: [31, 157, 193] };
  const PROFILE_NAMES = { std: 'RTW / Standard', itw: 'ITW', air: 'RTH / ITH', prison: 'Gefangene' };
  let S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  const num = (s) => { const m = String(s || '').replace(/\s/g, '').match(/-?\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : NaN; };
  const fmtKm = (n) => (isFinite(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' km' : '? km');

  /* ------------------------------------------------------------------ *
   * Krankenhäuser aus dem Fahrzeugfenster lesen
   * ------------------------------------------------------------------ */
  const LINK = 'a[href*="/patient/"]';

  function columns(table) {
    const heads = Array.from(table.querySelectorAll('thead th, thead td')).map((th) => th.textContent.replace(/\s+/g, ' ').trim().toLowerCase());
    const find = (re) => heads.findIndex((x) => re.test(x));
    return { dist: find(/entfernung/), free: find(/frei/), dept: find(/fachabteilung|abteilung/), tax: find(/abgabe/) };
  }
  const cellText = (row, i) => (i >= 0 && row.cells[i] ? row.cells[i].textContent.replace(/\s+/g, ' ').trim() : '');

  function readHospitals(root) {
    root = root || document;
    const list = [];
    Array.from(root.querySelectorAll('table')).forEach((table) => {
      if (!table.querySelector(LINK)) return;
      if (/intermediate|station/i.test(table.id) && !/hospital/i.test(table.id)) return; // keine Zwischenstationen
      const col = columns(table);
      const alliance = /alliance/i.test(table.id) || (!/own/i.test(table.id) && col.tax >= 0);
      Array.from(table.querySelectorAll('tbody tr')).forEach((row) => {
        const link = row.querySelector(LINK);
        if (!link || link.classList.contains('disabled') || link.hasAttribute('disabled')) return;
        const deptCell = col.dept >= 0 ? row.cells[col.dept] : null;
        let dept = null; // null = Spalte fehlt (Patient braucht keine Fachabteilung)
        if (deptCell) dept = !!deptCell.querySelector('.label-success') || (/\bja\b/i.test(deptCell.textContent) && !/\bnein\b/i.test(deptCell.textContent));
        const freeTxt = cellText(row, col.free);
        const free = freeTxt ? num(freeTxt) : NaN;
        const name = row.cells[0] ? (row.cells[0].querySelector('a:not(.btn)') || row.cells[0]).textContent.replace(/\s+/g, ' ').trim() : link.textContent.trim();
        list.push({
          row, link, alliance, dept, name,
          dist: num(cellText(row, col.dist)),
          free: isNaN(free) ? null : free,
          tax: alliance ? (num(cellText(row, col.tax)) || 0) : 0,
        });
      });
    });
    return list;
  }

  /* ------------------------------------------------------------------ *
   * Zellen für Gefangene: Knöpfe wie
   * „POL 0014 | Wache(Freie Zellen: 2, Entfernung: 1,2 km)“ bzw. mit „, Abgabe an Besitzer: 10%“
   * ------------------------------------------------------------------ */
  const CELL_TEXT = /^(.*?)\s*\(\s*Freie Zellen:\s*(\d+)\s*,\s*Entfernung:\s*([\d.,]+)\s*km(?:\s*,\s*Abgabe an Besitzer:\s*(\d+(?:[.,]\d+)?)\s*%)?\s*\)/i;
  function isHidden(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.hidden || /\bhidden\b/.test(e.className || '') || /display\s*:\s*none/i.test(e.getAttribute('style') || '')) return true;
    }
    return false;
  }
  function cellButtons(root) {
    return Array.from((root || document).querySelectorAll('a, button')).filter((b) => !b.closest('#lsa-panel') && CELL_TEXT.test(b.textContent.replace(/\s+/g, ' ').trim()));
  }
  function readCells(root) {
    const list = [];
    cellButtons(root).forEach((b) => {
      const m = b.textContent.replace(/\s+/g, ' ').trim().match(CELL_TEXT);
      if (b.classList.contains('disabled') || b.hasAttribute('disabled') || b.classList.contains('btn-danger') || isHidden(b)) return;
      const free = Number(m[2]);
      if (!(free > 0)) return;
      // Verband: Abgabe angegeben oder unter einer Überschrift „Verband…“
      let alliance = m[4] != null;
      if (!alliance) {
        for (let e = b.previousElementSibling || b.parentElement; e && !alliance; e = e.previousElementSibling || null) {
          if (/^H[1-6]$/.test(e.tagName) && /verband/i.test(e.textContent)) alliance = true;
          if (/^H[1-6]$/.test(e.tagName)) break;
        }
      }
      list.push({ row: b, link: b, alliance, dept: null, name: m[1].trim(), dist: num(m[3]), free, tax: alliance && m[4] != null ? num(m[4]) : 0, cell: true });
    });
    return list;
  }

  /* ------------------------------------------------------------------ *
   * Regeln: Fachabteilung > Abgabe (Verband) > Entfernung
   * ------------------------------------------------------------------ */
  function choose(all, s) {
    s = s || S;
    const why = [];
    const dist = (h) => (isFinite(h.dist) ? h.dist : 1e9);
    const byDist = (a, b) => dist(a) - dist(b) || (a.alliance - b.alliance);
    let pool = all.filter((h) => (h.free == null || h.free > 0) && (s.useAlliance || !h.alliance) && !(h.alliance && h.tax > s.maxTaxPercent));
    if (!pool.length) return { pick: null, ranked: [], why: [s.cells ? 'Keine freie Zelle (unter deinen Grenzen) gefunden.' : 'Kein Krankenhaus mit freien Betten (unter deinen Grenzen) gefunden.'] };
    pool.sort(byDist);
    const nearest = pool[0];

    // 1) Fachabteilung
    let group = pool;
    const needsDept = pool.some((h) => h.dept !== null);
    if (needsDept) {
      const withDept = pool.filter((h) => h.dept);
      if (!withDept.length) why.push('Kein freies Krankenhaus mit passender Fachabteilung: nimm das nächstgelegene.');
      else if (!s.deptRequired && dist(withDept[0]) - dist(nearest) > s.deptExtraKm) {
        why.push('Passende Fachabteilung erst in ' + fmtKm(withDept[0].dist) + ' (mehr als ' + s.deptExtraKm + ' km Umweg): nimm das nächstgelegene.');
      } else {
        group = withDept;
        why.push('Fachabteilung passt' + (withDept[0] !== nearest ? ' (' + fmtKm(dist(withDept[0]) - dist(nearest)) + ' Umweg ' + (s.deptRequired && dist(withDept[0]) - dist(nearest) > s.deptExtraKm ? 'in Kauf genommen, Fachabteilung ist Pflicht' : 'erlaubt') + ')' : '') + '.');
      }
    }

    // 2) Abgabe: hat der erste Treffer Abgabe, Alternativen im Umkreis prüfen
    const first = group[0];
    let pick = first;
    const taxed = (h) => h.alliance && h.tax >= s.taxMinPercent;
    if (taxed(first)) {
      const near = group.filter((h) => dist(h) - dist(first) <= s.taxRadiusKm);
      const better = near.slice().sort((a, b) => (a.tax - b.tax) || byDist(a, b))[0];
      if (better && better !== first && better.tax < first.tax) {
        pick = better;
        why.push('Erster Treffer hat ' + first.tax + ' % Abgabe, ' + (better.tax ? better.tax + ' % ' : 'ohne Abgabe ') + 'nur ' + fmtKm(dist(better) - dist(first)) + ' weiter.');
      } else why.push('Erster Treffer hat ' + first.tax + ' % Abgabe, aber innerhalb von ' + s.taxRadiusKm + ' km gibt es nichts Günstigeres.');
    } else why.push(s.cells ? 'Nächstgelegene freie Zelle.' : 'Nächstgelegenes passendes Krankenhaus.');

    const rest = group.filter((h) => h !== pick);
    const others = pool.filter((h) => group.indexOf(h) < 0);
    return { pick, ranked: [pick].concat(rest, others), why };
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--hover:#3a3322;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--hover:#fff4d6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0';
  const CSS = `
  .lsa-theme{${VARS}}
  .lsa-theme.light{${VARS_LIGHT}}
  #lsa-panel{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:6px;padding:6px 10px;margin:6px 0;font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsa-panel *{box-sizing:border-box}
  #lsa-panel .lsa-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  #lsa-panel .lsa-title{font-weight:600;margin-right:auto}
  #lsa-panel .muted{color:var(--fg2)}
  #lsa-panel .warn{color:var(--warn)}
  #lsa-panel .ok{color:var(--ok)}
  #lsa-panel b{color:var(--fg)}
  #lsa-panel ol{margin:4px 0 2px 18px;padding:0}
  #lsa-panel li{margin:0;cursor:pointer}
  #lsa-panel li.on{color:var(--ok);font-weight:600}
  .lsa-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:2px 8px;cursor:pointer;color:var(--fg);font:inherit}
  .lsa-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  tr.lsa-best td{box-shadow:inset 0 2px 0 #2ea043,inset 0 -2px 0 #2ea043;background:rgba(46,160,67,.15) !important}
  tr.lsa-best td:first-child{box-shadow:inset 3px 2px 0 #2ea043,inset 0 -2px 0 #2ea043}
  tr.lsa-best a.btn[href*="/patient/"]{outline:2px solid #2ea043;outline-offset:1px}
  a.lsa-best,button.lsa-best{outline:3px solid #ffd33d !important;outline-offset:2px;box-shadow:0 0 10px #ffd33d !important;font-weight:700}
  #lsa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsa-box{background:var(--bg);color:var(--fg);width:min(640px,96vw);max-height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsa-box *{box-sizing:border-box}
  #lsa-box,#lsa-box p,#lsa-box label,#lsa-box span,#lsa-box legend,#lsa-box h3{color:var(--fg)}
  #lsa-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsa-box header h3{margin:0;font-size:16px;flex:1}
  #lsa-body{flex:1;overflow:auto;padding:12px 14px}
  #lsa-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #lsa-box input[type=text],#lsa-box input[type=number],#lsa-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);width:90px}
  #lsa-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsa-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lsa-box .row > span:first-child{flex:1;min-width:260px}
  #lsa-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lsa-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lsa-box .muted{color:var(--fg2)}
  `;
  function ensureStyle() { if (!document.getElementById('lsa-style')) document.head.append(h('style', { id: 'lsa-style' }, CSS)); }
  /* ---------- Status 5 in der Funkliste: nicht blinken, dauerhaft rot ---------- */
  const FMS5_CSS = [
    '#radio_messages_important .building_list_fms_5,',
    '#radio_messages_important [class*="fms_5"],',
    '#radio_messages_important [class*="fms5"],',
    '#radio_messages_important .blink,',
    '#radio_messages .building_list_fms_5 {',
    '  animation: none !important; -webkit-animation: none !important; transition: none !important;',
    '  opacity: 1 !important; visibility: visible !important;',
    '  background: #ff0000 !important; background-color: #ff0000 !important; background-image: none !important; color: #fff !important; font-weight: bold !important;',
    '  border: 1px solid #ffffff !important; box-shadow: 0 0 6px 2px rgba(255, 0, 0, 0.9) !important;',
    '}'].join('\n');
  function applyFms5Style() {
    const old = document.getElementById('lsa-fms5-style');
    if (!S.fms5Steady) { if (old) old.remove(); return; }
    if (!old) (document.head || document.documentElement).append(h('style', { id: 'lsa-fms5-style' }, FMS5_CSS));
  }
  function themeClass() { return 'lsa-theme' + (S.theme === 'light' ? ' light' : ''); }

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

  /* ---------- Fahrzeugfenster ---------- */
  let state = { ranked: [], idx: 0, why: [] };
  function keyName(k) { return k === ' ' ? 'Leertaste' : k; }

  function describe(hh) {
    return hh.name + ' · ' + fmtKm(hh.dist) + (hh.free != null ? ' · ' + hh.free + (hh.cell ? ' Zellen frei' : ' frei') : '') +
      (hh.dept === true ? ' · Fachabt. ✓' : hh.dept === false ? ' · ohne Fachabt.' : '') +
      (hh.alliance ? ' · Verband ' + hh.tax + ' %' : ' · eigen');
  }

  function mark() {
    document.querySelectorAll('tr.lsa-best').forEach((r) => r.classList.remove('lsa-best'));
    const cur = state.ranked[state.idx];
    if (cur) {
      cur.row.classList.add('lsa-best');
      try { cur.row.scrollIntoView({ block: 'nearest' }); } catch (e) { /* egal */ }
    }
    render();
  }

  function render() {
    const panel = document.getElementById('lsa-panel');
    if (!panel) return;
    const cur = state.ranked[state.idx];
    panel.className = themeClass();
    panel.replaceChildren(...[
      h('div', { class: 'lsa-head' },
        h('span', { class: 'lsa-title' }, 'Sprechwunsch-Assistent'),
        cur ? h('button', { type: 'button', class: 'lsa-btn primary', title: 'Fährt das markierte Krankenhaus an', onclick: go }, 'Anfahren' + (S.hotkey ? ' (' + keyName(S.hotkey) + ')' : '')) : null,
        state.ranked.length > 1 ? h('button', { type: 'button', class: 'lsa-btn', onclick: next }, 'Nächster Vorschlag' + (S.hotkeyNext ? ' (' + keyName(S.hotkeyNext) + ')' : '')) : null,
        h('button', { type: 'button', class: 'lsa-btn', title: 'Einstellungen', onclick: openUI }, '⚙')),
      cur ? h('div', null, state.idx === 0 ? 'Vorschlag: ' : 'Alternative ' + (state.idx + 1) + ': ', h('b', null, cur.name), h('span', { class: 'muted' }, ' · ' + describe(cur).split(' · ').slice(1).join(' · '))) : null,
      h('div', { class: cur ? 'muted' : 'warn' }, state.idx === 0 ? state.why.join(' ') : 'Von dir gewählte Alternative.'),
      S.showList && state.ranked.length > 1 ? h('ol', null, state.ranked.slice(0, 5).map((x, i) =>
        h('li', { class: i === state.idx ? 'on' : '', title: 'Klicken zum Markieren', onclick: () => { state.idx = i; mark(); } }, describe(x)))) : null].filter(Boolean));
  }

  function go() {
    const cur = state.ranked[state.idx];
    if (cur && cur.link) cur.link.click();
  }
  function next() {
    if (!state.ranked.length) return;
    state.idx = (state.idx + 1) % Math.min(state.ranked.length, 5);
    mark();
  }

  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.getElementById('lsa-overlay')) return;
    const k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const want = (x) => x && (x.length === 1 ? x.toLowerCase() : x) === k;
    if (want(S.hotkey) && state.ranked[state.idx]) { e.preventDefault(); e.stopPropagation(); go(); }
    else if (want(S.hotkeyNext) && state.ranked.length > 1) { e.preventDefault(); e.stopPropagation(); next(); }
  }

  let profile = 'std';
  const TYPE_MEMO = 'lssSprechwunschAssistent.typen';   // Fahrzeug-ID -> Fahrzeugtyp (nicht Teil der Sicherung)
  async function detectProfile() {
    const id = (location.pathname.match(/^\/vehicles\/(\d+)/) || [])[1];
    let type = null;
    // Der Fahrzeugtyp ändert sich nie: einmal gemerkt, nie wieder abfragen
    let memo = {};
    try { memo = JSON.parse(localStorage.getItem(TYPE_MEMO)) || {}; } catch (e) { memo = {}; }
    if (memo[id] != null) type = Number(memo[id]);
    // sonst aus der gemeinsamen Datenbasis der Skriptzentrale (keine eigene Abfrage)
    if (type == null && window.__lssData) {
      try { const v = (await window.__lssData.vehicles()).find((x) => String(x.id) === String(id)); if (v) type = Number(v.vehicle_type); } catch (e) { type = null; }
    }
    if (type == null) {
      try {
        const r = await fetch('/api/vehicles/' + id, { credentials: 'same-origin' });
        if (r.ok && /json/.test(r.headers.get('content-type') || '')) type = Number((await r.json()).vehicle_type);
      } catch (e) { type = null; }
    }
    if (type != null && !isNaN(type) && memo[id] == null) {
      const ids = Object.keys(memo);
      if (ids.length > 5000) ids.slice(0, 1000).forEach((k) => delete memo[k]);
      memo[id] = type;
      try { localStorage.setItem(TYPE_MEMO, JSON.stringify(memo)); } catch (e) { /* voll */ }
    }
    if (type != null && !isNaN(type)) return Object.keys(PROFILE_TYPES).find((k) => PROFILE_TYPES[k].indexOf(type) >= 0) || 'std';
    // Ersatz: Fahrzeugtyp aus dem Fenster lesen
    const txt = Array.from(document.querySelectorAll('h1, a[href^="/fahrzeugfarbe/"], a[href*="vehicle_type"]')).map((e) => e.textContent).join(' ');
    if (/\bITW\b/.test(txt)) return 'itw';
    if (/\b(RTH|ITH)\b/.test(txt)) return 'air';
    return 'std';
  }
  function rules() {
    const p = S.profiles[profile];
    if (!p || !p.on) return S;
    const r = Object.assign({}, S);
    RULE_KEYS.forEach((k) => { r[k] = p[k]; });
    return r;
  }

  let mode = 'hospital';
  function evaluate() {
    const list = mode === 'cells' ? readCells(document) : readHospitals(document);
    const r = rules(); r.cells = mode === 'cells';
    const res = choose(list, r);
    const tag = profile !== 'std' && S.profiles[profile] && S.profiles[profile].on ? 'Sonderregel ' + PROFILE_NAMES[profile] + ':' : '';
    state = { ranked: res.ranked.slice(0, 8), idx: 0, why: tag ? [tag].concat(res.why) : res.why };
    mark();
  }

  async function initVehicle() {
    const root = document.documentElement;
    if (root.hasAttribute('data-lsa-init')) return;
    // Krankenhaus-Tabellen erscheinen nur bei Sprechwunsch eines Patienten
    // … und die Zellen-Knöpfe nur bei Gefangenen
    let tables = []; let cells = [];
    for (let i = 0; i < 15; i++) {
      tables = Array.from(document.querySelectorAll('table')).filter((t) => t.querySelector(LINK));
      if (!tables.length) cells = cellButtons(document);
      if (tables.length || cells.length) break;
      await new Promise((ok) => setTimeout(ok, 200));
    }
    if (!tables.length && !cells.length) return;
    root.setAttribute('data-lsa-init', '1');
    ensureStyle();
    mode = tables.length ? 'hospital' : 'cells';
    profile = mode === 'cells' ? 'prison' : await detectProfile();
    const panel = h('div', { id: 'lsa-panel', class: themeClass() });
    if (mode === 'cells') {
      // Panel direkt über den Zellen-Knöpfen (unter „Zelle wählen“)
      cells[0].before(panel);
      tables = [cells[0].parentElement];
    } else {
      const firstTable = tables[0];
      const anchor = (firstTable.closest('.table-responsive') || firstTable);
      // Panel über der ersten Überschrift vor den Tabellen, sonst direkt über der Tabelle
      const prev = anchor.previousElementSibling;
      (prev && /^H[1-6]$/.test(prev.tagName) ? prev : anchor).before(panel);
    }
    evaluate();
    document.addEventListener('keydown', onKey, true);
    // Freie Betten werden vom Spiel nachgeladen: bei Änderungen neu bewerten (Auswahl bleibt, solange möglich)
    let tm = null;
    const obs = new MutationObserver((muts) => {
      if (muts.every((m) => panel.contains(m.target))) return;
      clearTimeout(tm);
      tm = setTimeout(() => { if (state.idx === 0) evaluate(); }, 300);
    });
    tables.forEach((t) => obs.observe(t, { childList: true, subtree: true, characterData: true }));
  }

  /* ---------- Einstellungen ---------- */
  function openUI() {
    if (document.getElementById('lsa-overlay')) return;
    ensureStyle();
    const t = clone(S);
    const numIn = (k, min, max, o) => { o = o || t; return h('input', { type: 'number', min, max, step: 1, value: o[k], oninput: (e) => { o[k] = Number(e.target.value) || 0; } }); };
    const keyIn = (k) => h('input', { type: 'text', value: t[k], placeholder: 'aus', title: 'Feld anklicken und Taste drücken. Entf/Rücktaste = aus.',
      onkeydown: (e) => { e.preventDefault(); e.stopPropagation(); t[k] = /^(Backspace|Delete)$/.test(e.key) ? '' : e.key; e.target.value = t[k]; } });
    const check = (k, o) => { o = o || t; return h('input', { type: 'checkbox', checked: o[k], onchange: (e) => { o[k] = e.target.checked; } }); };
    const ruleRows = (o) => [
      row('Umweg für passende Fachabteilung (km)', numIn('deptExtraKm', 0, 500, o), o === t ? 'Ist das nächste Krankenhaus mit Fachabteilung mehr als so viele km weiter als das nächste überhaupt, wird das nächste genommen.' : null),
      row('Fachabteilung ist Pflicht (Umweg egal)', check('deptRequired', o), o === t ? 'Nur wenn gar kein freies Krankenhaus mit Fachabteilung da ist, wird das nächste genommen.' : null),
      row('Umkreis bei Abgabe (km)', numIn('taxRadiusKm', 0, 300, o), o === t ? 'Hat der erste Treffer Abgabe, wird ein günstigeres Krankenhaus gewählt, wenn es höchstens so viel weiter ist.' : null),
      row('Zählt als Abgabe ab (%)', numIn('taxMinPercent', 0, 100, o)),
      row('Verbands-Krankenhäuser mit mehr Abgabe nie wählen (%)', numIn('maxTaxPercent', 0, 100, o)),
      row('Verbands-Krankenhäuser berücksichtigen', check('useAlliance', o))];
    const profileSet = (k) => h('fieldset', null, h('legend', null, 'Sonderregeln ' + PROFILE_NAMES[k]),
      row('Eigene Regeln für ' + PROFILE_NAMES[k] + ' verwenden', check('on', t.profiles[k]), 'Aus = es gelten die Standard-Regeln.'),
      ruleRows(t.profiles[k]));
    const row = (label, ctrl, hint) => h('div', { class: 'row' }, h('span', null, label, hint ? h('div', { class: 'muted' }, hint) : null), ctrl);
    const foot = h('div', { id: 'lsa-foot' });
    const close = () => ov.remove();
    const ov = h('div', { id: 'lsa-overlay', onclick: (e) => { if (e.target === ov) close(); } },
      h('div', { id: 'lsa-box', class: themeClass() },
        h('header', null, h('h3', null, 'Sprechwunsch-Assistent ' + VERSION), h('button', { class: 'lsa-btn', onclick: close }, 'Schließen')),
        h('div', { id: 'lsa-body' },
          h('fieldset', null, h('legend', null, 'Standard-Regeln (RTW u. a.; Reihenfolge: Fachabteilung > Abgabe > Entfernung)'),
            ruleRows(t)),
          profileSet('itw'),
          profileSet('air'),
          h('fieldset', null, h('legend', null, 'Gefangene (Reihenfolge: Abgabe > Entfernung)'),
            row('Eigene Regeln für Gefangene verwenden', check('on', t.profiles.prison), 'Aus = es gelten die Standard-Regeln (ohne Fachabteilung).'),
            ruleRows(t.profiles.prison).slice(2)),
          h('fieldset', null, h('legend', null, 'Bedienung'),
            row('Hotkey: markiertes Krankenhaus anfahren', keyIn('hotkey'), 'Wirkt nur im geöffneten Fahrzeugfenster und nur, wenn du die Taste drückst.'),
            row('Hotkey: nächster Vorschlag', keyIn('hotkeyNext')),
            row('Rangliste (Top 5) im Panel zeigen', check('showList')),
            row('Status 5 in der Funkliste nicht blinken lassen (dauerhaft rot)', check('fms5Steady'), 'Wirkt sofort nach dem Speichern auf der Hauptseite.'),
            row('Darstellung', h('select', { onchange: (e) => { t.theme = e.target.value; } },
              h('option', { value: 'dark', selected: t.theme !== 'light' }, 'Dunkel'), h('option', { value: 'light', selected: t.theme === 'light' }, 'Hell')))),
          h('p', { class: 'muted' }, 'Das Script fährt nie selbst an und sucht keine Sprechwünsche heraus. Es markiert nur im offenen Fenster.')),
        foot));
    foot.append(
      h('button', { class: 'lsa-btn primary', onclick: () => {
        S = Object.assign(S, t); saveSettings(); applyFms5Style();
        ov.querySelector('#lsa-box').className = themeClass();
        if (document.getElementById('lsa-panel')) evaluate();
        foot.lastChild.textContent = 'Gespeichert.';
      } }, 'Speichern'),
      h('button', { class: 'lsa-btn', onclick: () => {
        if (!window.confirm('Einstellungen auf Standard zurücksetzen?')) return;
        localStorage.removeItem(STORE_KEY); S = loadSettings(); close(); openUI();
      } }, 'Zurücksetzen'),
      h('span', { class: 'muted' }, ''));
    document.body.append(ov);
  }

  /* ---------- Menüeintrag auf der Hauptseite ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lsa-nav')) return;
    const item = () => h('li', { id: 'lsa-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-plus-sign', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Sprechwunsch-Assistent (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('laa-nav') || document.getElementById('lng-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsa-float')) {
      ensureStyle();
      document.body.append(h('button', { id: 'lsa-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '58px', zIndex: 9999 }, onclick: () => openUI() }, 'Sprechwunsch-Assistent'));
    }
  }

  if (/^\/vehicles\/\d+\/?$/.test(location.pathname)) initVehicle();
  else if (window.top === window && (location.pathname === '/' || location.pathname === '')) { applyFms5Style(); addProfileEntry(); }

  // Für Tests ohne Spiel
  window.__lssSprechwunschAssistent = { readHospitals, readCells, choose, loadSettings };
})();
    } }),
    /* ===== Modul: Ausbildungs-Filter 0.4.1 (lss-ausbildungs-filter/LSS-Ausbildungs-Filter.user.js) ===== */
    Object.assign({"id":"ausbildungs-filter","name":"Ausbildungs-Filter","version":"0.4.1","description":"Blendet beim Ausbilden alle Wachen aus, deren Personal die gewählte Ausbildung schon komplett hat (oder gerade macht), und zeigt bei den übrigen an, wie viele noch offen sind. Nutzt auf Wunsch den Bedarf aus der Personal-Übersicht.","storeKeys":["lssAusbildungsFilter.v1"],"themeKey":"lssAusbildungsFilter.v1","launchIds":[],"hook":null,"menuVisible":false,"tabUrl":null,"source":"lss-ausbildungs-filter/LSS-Ausbildungs-Filter.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.4.1';

  /*
   * Wichtig: Dieses Script filtert nur die Anzeige auf der Ausbildungsseite einer Schule.
   * Es wählt kein Personal aus und startet keine Ausbildung. Die Zahlen je Wache kommen zuerst
   * aus den schon abgerufenen Daten der Personal-Übersicht (keine Serveranfrage), dann aus dem,
   * was das Spiel selbst anzeigt. Fehlt beides, fragt es nur die gerade sichtbaren Wachen ab,
   * eine nach der anderen mit Pause (wie das Spiel beim Scrollen). Keine Massenabfragen
   * (Forenregel zu Skripten: keine Massenaktionen mit vielen Serveranfragen).
   */

  if (!/^\/(buildings|schoolings)\/\d+\/?$/.test(location.pathname)) return;

  const STORE_KEY = 'lssAusbildungsFilter.v1';
  const DEFAULTS = {
    theme: 'dark',
    enabled: true,        // fertige Wachen ausblenden
    countInEdu: true,     // „in Ausbildung“ zählt als fertig
    minOpen: 1,           // ausblenden, wenn weniger als X Personen offen sind
    hideEmpty: true,      // Wachen ohne Personal ausblenden
    fetchVisible: true,   // fehlende Zahlen für sichtbare Wachen nachladen (eine Anfrage nach der anderen)
    usePU: true,          // abgerufene Zahlen der Personal-Übersicht nutzen (ohne Serveranfrage)
    showHidden: false,    // ausgeblendete nur abdunkeln statt verstecken
    useNeed: true,        // Bedarf aus der Personal-Übersicht nutzen (nur so viele ausbilden wie benötigt)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    return Object.assign({}, DEFAULTS, s || {});
  }
  let S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  /* ---------- Bedarf aus der Personal-Übersicht (nur lesen) ---------- */
  const NEED_STORE = 'lssPersonalUebersicht.bedarf.v1';
  let NEED = null;
  try { NEED = JSON.parse(localStorage.getItem(NEED_STORE)); } catch (e) { NEED = null; }
  const normName = (n) => String(n || '').toLowerCase().replace(/[\s\-–_.]+/g, '').replace(/ß/g, 'ss');
  // Lehrgang (z. B. „GW-Gefahrgut Lehrgang“) -> Ausbildung in der Personal-Liste („GW-Gefahrgut“)
  function trainingFor(edu) {
    if (!NEED || !edu) return null;
    const courses = NEED.courses || {};
    const trs = Object.values(courses);
    for (const name of [edu.name, edu.full]) {
      if (!name) continue;
      const n = normName(name);
      if (courses[n]) return courses[n];
      const stripped = normName(name.replace(/\s*(Lehrgang|-?Ausbildung|Fortbildung|Schulung)\s*$/i, ''));
      for (const tr of trs) if (normName(tr) === stripped) return tr;
    }
    // Name mit Zusätzen (z. B. Kosten, Dauer, „Verband“): längsten enthaltenen Lehrgangsnamen nehmen
    const n = normName(edu.full || edu.name || '');
    if (n) {
      let best = null, bestLen = 0;
      for (const [c, tr] of Object.entries(courses)) if (c.length > bestLen && n.includes(c)) { best = tr; bestLen = c.length; }
      if (best) return best;
    }
    // Schlüssel des Spiels (z. B. „gw_gefahrgut“) mit dem Namen der Ausbildung vergleichen
    if (edu.key) { const k = normName(edu.key); for (const tr of trs) if (normName(tr) === k) return tr; }
    return null;
  }
  // Abgerufene Zahlen der Personal-Übersicht: PU[buildingId] = { t, n, u, e: { Ausbildung: Anzahl } }
  const PU_STORE = 'lssPersonalUebersicht.daten.v1';
  let PU = null;
  function loadPU() { try { PU = JSON.parse(localStorage.getItem(PU_STORE)) || null; } catch (e) { PU = null; } }
  loadPU();
  window.addEventListener('storage', (e) => { if (e.key === PU_STORE) { loadPU(); scheduleRefresh(); } });
  function fromPU(id, tr) {
    if (!S.usePU || !PU || !tr) return null;
    const d = PU[id];
    if (!d || !d.e) return null;
    return { done: d.e[tr] || 0, inEdu: 0, pu: true, t: d.t || 0, n: d.n };
  }
  function needFor(id, tr) { return NEED && NEED.st && NEED.st[id] ? (NEED.st[id][tr] || 0) : 0; }
  const needActive = (edu) => !!(S.useNeed && trainingFor(edu));

  const num = (s) => { const m = String(s || '').replace(/\./g, '').match(/\d+/); return m ? parseInt(m[0], 10) : NaN; };

  /* ------------------------------------------------------------------ *
   * Seite erkennen
   * ------------------------------------------------------------------ */
  const form = document.querySelector('form[action$="/education"]');

  function eduField() {
    return document.querySelector('select#education_select, select[name="education_select"]') ||
      document.querySelector('input[name="education_select"]:checked');
  }
  // Wert ist im Spiel „schlüssel:nummer“ (z. B. „gw_gefahrgut:1“)
  function currentEdu() {
    const f = eduField();
    if (f && f.value) {
      const parts = String(f.value).split(':');
      const id = parts.length > 1 ? parts[1] : parts[0];
      let name = '';
      if (f.tagName === 'SELECT') name = (f.selectedOptions[0] || {}).textContent || '';
      else name = ((f.closest('label') || f.parentElement || {}).textContent || '');
      // Nur die letzte Klammer (Dauer o. Ä.) abschneiden: „Hundeführer (Schutzhund) (7 Tage)“ -> „Hundeführer (Schutzhund)“.
      // Die volle Beschriftung bleibt für den Abgleich erhalten, falls die Klammer zum Namen gehört (z. B. ohne Dauer).
      const full = name.replace(/\s+/g, ' ').trim();
      return { key: parts[0], id: /^\d+$/.test(id) ? id : null, name: full.replace(/\s*\([^()]*\)\s*$/, '').trim() || full, full, raw: f.value };
    }
    // Seite eines laufenden Lehrgangs (z. B. Verbands-Lehrgang beitreten): keine Auswahl, Lehrgang steht fest
    if (document.querySelector('[name="education_select"]')) return null;
    const key = pageEduKey();
    const name = pageCourseName();
    if (key || name) {
      return { key: key || '', id: pageEduId, name: name || '', raw: 'g:' + (key || name), fixed: true };
    }
    return null;
  }

  // globalEducationKey ist im Spiel ggf. mit let/const angelegt und hängt dann nicht an window
  let scriptKey;
  function pageEduKey() {
    try { if (typeof globalEducationKey !== 'undefined' && globalEducationKey) return String(globalEducationKey); } catch (e) { /* nicht vorhanden */ }
    if (window.globalEducationKey) return String(window.globalEducationKey);
    if (scriptKey === undefined) {
      scriptKey = null;
      for (const sc of document.querySelectorAll('script:not([src])')) {
        const m = sc.textContent.match(/globalEducationKey\s*=\s*["']([^"']+)["']/) || sc.textContent.match(/schooling_disable\(\s*["']([^"']+)["']/);
        if (m) { scriptKey = m[1]; break; }
      }
    }
    return scriptKey;
  }
  // Lehrgangsname aus Überschriften/Titel der Seite, abgeglichen mit den bekannten Lehrgängen
  let courseNameCache;
  function pageCourseName() {
    if (courseNameCache !== undefined) return courseNameCache;
    courseNameCache = null;
    const texts = Array.from(document.querySelectorAll('h1, h2, h3, h4, .breadcrumb, dl, title')).map((e) => e.textContent).join(' | ');
    const n = normName(texts);
    let best = null, bestLen = 0;
    if (NEED && NEED.courses) for (const c of Object.keys(NEED.courses)) if (c.length > bestLen && n.includes(c)) { best = c; bestLen = c.length; }
    if (best) {
      // Originalschreibweise ist nicht nötig, der normierte Name reicht für trainingFor
      courseNameCache = best;
    } else {
      const h = document.querySelector('h1');
      if (h && h.textContent.trim()) courseNameCache = h.textContent.replace(/\s+/g, ' ').trim();
    }
    return courseNameCache;
  }

  /* Auf Lehrgangs-Seiten (/schoolings/…) fehlt die Nummer der Ausbildung. Sie steht in der Auswahl der
     zugehörigen Schule: diese Seite wird einmal gelesen, damit die Zahlen für alle Wachen geladen werden können. */
  let pageEduId = null, fetchSchoolId = schoolIdFromPath(), schoolLookup = null;
  function schoolIdFromPath() { return /^\/buildings\/(\d+)/.test(location.pathname) ? location.pathname.split('/')[2] : null; }
  function lookupSchoolForCourse() {
    if (fetchSchoolId || schoolLookup) return;
    const key = pageEduKey();
    const name = pageCourseName();
    if (!key && !name) return;
    const ids = [...new Set(Array.from(document.querySelectorAll('a[href^="/buildings/"]'))
      .filter((a) => !a.closest('.panel') && /^\/buildings\/\d+\/?$/.test(a.getAttribute('href')))
      .map((a) => a.getAttribute('href').match(/\d+/)[0]))].slice(0, 3);
    if (!ids.length) return;
    schoolLookup = (async () => {
      for (const id of ids) {
        try {
          const r = await fetch('/buildings/' + id, { credentials: 'include' });
          if (!r.ok) continue;
          const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
          const opts = Array.from(doc.querySelectorAll('select[name="education_select"] option, input[name="education_select"]'));
          for (const o of opts) {
            const parts = String(o.value || '').split(':');
            if (parts.length < 2 || !/^\d+$/.test(parts[1])) continue;
            const label = o.tagName === 'OPTION' ? o.textContent : ((o.closest('label') || o.parentElement || {}).textContent || '');
            if ((key && parts[0] === key) || (!key && name && normName(label).includes(normName(name)))) {
              pageEduId = parts[1]; fetchSchoolId = id;
              lastEdu = null; checkEduChange();
              return;
            }
          }
        } catch (e) { console.warn('[Ausbildungs-Filter] Schule ' + id + ':', e.message); }
      }
    })();
  }

  function headings() { return Array.from(document.querySelectorAll('.personal-select-heading[building_id]')); }

  /* ------------------------------------------------------------------ *
   * Zahlen je Wache
   * ------------------------------------------------------------------ */
  // cache[edu.raw][buildingId] = { done, inEdu }
  const cache = {};
  let apiStaff = null;        // building_id -> personal_count aus /api/buildings
  let apiStaffLoading = null;

  function parseCounts(text) {
    const t = String(text || '');
    const d = t.match(/(\d+)\s*ausgebildete?\s*Person/i);
    const i = t.match(/(\d+)\s*in\s*Ausbildung/i);
    let done = d ? parseInt(d[1], 10) : null;
    let inEdu = i ? parseInt(i[1], 10) : null;
    // Ersatz: nur Zahlen in grünen/blauen Labels
    if (done === null) { const m = t.match(/label-success[^>]*>\s*(\d+)/); if (m) done = parseInt(m[1], 10); }
    if (inEdu === null) { const m = t.match(/label-info[^>]*>\s*(\d+)/); if (m) inEdu = parseInt(m[1], 10); }
    return { done, inEdu };
  }

  function staffOf(h) {
    const right = h.querySelector('.pull-right') || h;
    const m = (right.textContent || '').match(/([\d.]+)\s*Angestellte/);
    if (m) return num(m[1]);
    const id = h.getAttribute('building_id');
    if (apiStaff && apiStaff[id] !== undefined) return apiStaff[id];
    return NaN;
  }

  // Gemeinsame Datenbasis der Skriptzentrale nutzen (lädt Wachen/Fahrzeuge nur einmal für alle Module), sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  function ensureApiStaff() {
    if (apiStaff || apiStaffLoading) return;
    apiStaffLoading = lssJson('/api/buildings')
      .then((list) => {
        apiStaff = {};
        (Array.isArray(list) ? list : []).forEach((b) => { apiStaff[String(b.id)] = b.personal_count; });
        refresh();
      })
      .catch((e) => console.warn('[Ausbildungs-Filter] /api/buildings:', e));
  }

  // Zahlen, die das Spiel selbst schon in den Wachen-Kopf geschrieben hat
  function readGameCounts(h, edu) {
    const id = h.getAttribute('building_id');
    const span = h.querySelector('.personal-select-heading-building') || document.getElementById('personal-select-heading-building-' + id);
    if (!span) return;
    const t = span.textContent || '';
    if (!t.trim() || /Lade/i.test(t)) return;
    const c = parseCounts(span.innerHTML + ' ' + t);
    if (c.done === null && c.inEdu === null) return;
    (cache[edu.raw] = cache[edu.raw] || {})[id] = { done: c.done || 0, inEdu: c.inEdu || 0 };
  }

  /* ---------- fehlende Zahlen nur für sichtbare Wachen nachladen (nur lesen) ---------- */
  // Eine Anfrage nach der anderen, mit Pause, nur für Wachen, die gerade im Bild sind und für die es
  // weder Zahlen vom Spiel noch aus der Personal-Übersicht gibt. So wie das Spiel selbst beim Scrollen lädt.
  const PAUSE_MS = 400;
  let gen = 0;
  const queue = [];
  let running = false;
  const failed = {};
  const inflight = new Set();

  function knownFor(edu, id) {
    return !!((cache[edu.raw] && cache[edu.raw][id]) || fromPU(id, trainingFor(edu)));
  }
  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
  }
  function startFetchAll(edu) {
    gen++;
    queue.length = 0;
    if (!S.fetchVisible || !fetchSchoolId || !edu || !edu.id) return;
    const myGen = gen;
    headings().forEach((h) => {
      const id = h.getAttribute('building_id');
      if (knownFor(edu, id) || failed[id] || inflight.has(id) || !inView(h)) return;
      queue.push({ id, edu, gen: myGen });
    });
    pump();
  }

  function pump() {
    if (running) return;
    let job;
    while ((job = queue.shift()) && (job.gen !== gen || knownFor(job.edu, job.id))) { /* überspringen */ }
    if (!job) return;
    running = true;
    inflight.add(job.id);
    fetch('/buildings/' + fetchSchoolId + '/schoolingEducationCheck?education=' + encodeURIComponent(job.edu.id) + '&only_building_id=' + encodeURIComponent(job.id), { credentials: 'include' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((text) => {
        const c = parseCounts(text);
        (cache[job.edu.raw] = cache[job.edu.raw] || {})[job.id] = { done: c.done || 0, inEdu: c.inEdu || 0, unsure: c.done === null && c.inEdu === null };
      })
      .catch((e) => { failed[job.id] = true; console.warn('[Ausbildungs-Filter] Wache ' + job.id + ':', e.message); })
      .finally(() => { inflight.delete(job.id); scheduleRefresh(); setTimeout(() => { running = false; if (queue.length) pump(); else onScroll(); }, PAUSE_MS); });
  }

  let scrollTimer = null;
  function onScroll() {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrollTimer = null; startFetchAll(currentEdu()); }, 300);
  }

  /* ------------------------------------------------------------------ *
   * Anzeigen / Ausblenden
   * ------------------------------------------------------------------ */
  let stats = { total: 0, hidden: 0, known: 0, open: 0 };

  function badgeFor(h) {
    let b = h.querySelector('.lwf-badge');
    if (!b) {
      b = document.createElement('span');
      b.className = 'lwf-badge label';
      const right = h.querySelector('.pull-right');
      if (right) right.prepend(b, ' '); else h.append(' ', b);
    }
    return b;
  }

  function refresh() {
    const edu = currentEdu();
    const list = headings();
    stats = { total: list.length, hidden: 0, known: 0, open: 0, pu: 0, puT: 0 };
    let needApi = false;
    list.forEach((h) => {
      const panel = h.closest('.panel') || h.parentElement;
      const id = h.getAttribute('building_id');
      if (!edu) { setHidden(panel, false); const b = h.querySelector('.lwf-badge'); if (b) b.remove(); return; }
      readGameCounts(h, edu);
      const c = (cache[edu.raw] && cache[edu.raw][id]) || fromPU(id, trainingFor(edu));
      const staff = staffOf(h);
      if (isNaN(staff)) needApi = true;
      const b = badgeFor(h);
      if (!c || isNaN(staff)) {
        b.className = 'lwf-badge label lwf-wait';
        b.textContent = failed[id] ? 'Zahl fehlt' : '…';
        b.title = 'Ausbildungs-Filter: noch keine Zahlen. Sie kommen, sobald die Wache im Bild ist, oder nach einem Abruf in der Personal-Übersicht.';
        setHidden(panel, false);
        return;
      }
      stats.known++;
      if (c.pu) { stats.pu++; if (!stats.puT || c.t < stats.puT) stats.puT = c.t; }
      const trained = c.done + (S.countInEdu ? c.inEdu : 0);
      const tr = needActive(edu) ? trainingFor(edu) : null;
      const want = tr ? Math.min(staff, needFor(id, tr)) : staff;
      const picked = panel ? panel.querySelectorAll('.schooling_checkbox:checked').length : 0;
      const open = Math.max(0, want - trained);
      stats.open += Math.max(0, open - picked);
      if (tr) {
        b.textContent = want === 0 ? 'nicht benötigt' : open > 0 ? 'noch ' + open + ' benötigt' + (picked ? ' (' + picked + ' gewählt)' : '') : 'Bedarf gedeckt';
      } else {
        b.textContent = open > 0 ? 'noch ' + open + ' offen' + (picked ? ' (' + picked + ' gewählt)' : '') : (staff === 0 ? 'kein Personal' : 'alle ausgebildet');
      }
      if (picked && picked >= open && open > 0) b.textContent = open + ' benötigt, ' + picked + ' gewählt ✓';
      b.title = 'Ausbildungs-Filter: ' + staff + ' Angestellte, ' + c.done + ' ausgebildet, ' + c.inEdu + ' in Ausbildung' +
        (tr ? ', Bedarf laut Personal-Übersicht: ' + needFor(id, tr) : '') + (c.unsure ? ' (Antwort des Spiels nicht erkannt, als 0 gezählt)' : '') +
        (c.pu ? '. Zahlen aus der Personal-Übersicht, Stand ' + (c.t ? new Date(c.t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'unbekannt') + ' (laufende Lehrgänge darin nicht mitgezählt)' : '');
      b.className = 'lwf-badge label ' + (open > 0 ? (open < 10 ? 'lwf-few' : 'lwf-many') : 'lwf-none');
      let hide = S.enabled && (staff === 0 ? S.hideEmpty : open < (tr ? 1 : Math.max(1, S.minOpen)));
      // nie ausblenden, wenn dort schon jemand angehakt ist
      if (hide && panel && panel.querySelector('.schooling_checkbox:checked')) hide = false;
      if (hide) stats.hidden++;
      setHidden(panel, hide);
    });
    if (needApi) ensureApiStaff();
    renderStatus(edu);
    // durch Ausblenden rücken neue Wachen ins Bild: deren Zahlen ebenfalls holen
    if (edu && S.fetchVisible && !running && stats.known < stats.total) onScroll();
  }

  function setHidden(panel, hide) {
    if (!panel) return;
    panel.classList.toggle('lwf-hidden', !!hide && !S.showHidden);
    panel.classList.toggle('lwf-dim', !!hide && S.showHidden);
  }

  let refreshTimer = null;
  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => { refreshTimer = null; refresh(); }, 150);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--ok:#6fcf73;--warn:#f0b44c;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--ok:#2a7d2a;--warn:#a86200;--btn:#f0f0f0';
  const css = `
  .lwf-theme{${VARS}}
  .lwf-theme.light{${VARS_LIGHT}}
  #lwf-panel{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin:10px 0;font-size:13px}
  #lwf-panel .lwf-row{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}
  #lwf-panel label{font-weight:normal;margin:0;display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--fg)}
  #lwf-panel input[type=number],#lwf-panel select{background:var(--in-bg);color:var(--in-fg);border:1px solid var(--in-line);border-radius:4px;padding:1px 4px}
  #lwf-panel input[type=number]{width:52px}
  #lwf-panel .lwf-title{font-weight:bold}
  #lwf-panel .lwf-status{color:var(--fg2);margin-top:6px}
  #lwf-panel .lwf-status b{color:var(--fg)}
  #lwf-panel button{background:var(--btn);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 8px;font-size:12px}
  #lwf-panel .lwf-ver{color:var(--fg2);font-size:11px;margin-left:auto}
  .panel.lwf-hidden{display:none !important}
  .panel.lwf-dim{opacity:.35}
  .lwf-badge{margin-right:4px}
  .lwf-badge.lwf-wait{background:#6c757d}
  .lwf-badge.lwf-few{background:#d58512}
  .lwf-badge.lwf-many{background:#2f7ab8}
  .lwf-badge.lwf-none{background:#3d8b3d}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  function themeClass() { return 'lwf-theme' + (S.theme === 'light' ? ' light' : ''); }

  let panelEl = null;
  function buildPanel() {
    if (panelEl && document.contains(panelEl)) return;
    const anchor = document.getElementById('accordion');
    if (!anchor) return;
    panelEl = document.createElement('div');
    panelEl.id = 'lwf-panel';
    panelEl.className = themeClass();
    panelEl.innerHTML = `
      <div class="lwf-row">
        <span class="lwf-title">Ausbildungs-Filter</span>
        <label><input type="checkbox" data-k="enabled"> Fertige Wachen ausblenden</label>
        <label><input type="checkbox" data-k="countInEdu"> „in Ausbildung“ zählt als fertig</label>
        <label>Ausblenden unter <input type="number" min="1" max="999" data-k="minOpen"> offenen</label>
        <label><input type="checkbox" data-k="hideEmpty"> Wachen ohne Personal ausblenden</label>
        <label title="Nutzt die in der Personal-Übersicht abgerufenen Ausbildungen je Wache, ohne neue Anfragen"><input type="checkbox" data-k="usePU"> Zahlen aus Personal-Übersicht</label>
        <label title="Für sichtbare Wachen ohne Zahlen einzeln beim Spiel nachfragen, wie das Spiel beim Scrollen"><input type="checkbox" data-k="fetchVisible"> Sichtbare Wachen nachladen</label>
        <label><input type="checkbox" data-k="showHidden"> Ausgeblendete nur abdunkeln</label>
        <label title="Nur so viele Leute je Wache ausbilden, wie Fahrzeuge und Sollwerte der Personal-Übersicht brauchen"><input type="checkbox" data-k="useNeed"> Bedarf aus Personal-Übersicht</label>
        <label>Darstellung <select data-k="theme"><option value="dark">Dunkel</option><option value="light">Hell</option></select></label>
        <span class="lwf-ver">v${VERSION}</span>
      </div>
      <div class="lwf-status"></div>`;
    panelEl.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k];
      el.addEventListener('change', () => {
        if (el.type === 'checkbox') S[k] = el.checked;
        else if (el.type === 'number') S[k] = Math.max(1, parseInt(el.value, 10) || 1);
        else S[k] = el.value;
        saveSettings();
        panelEl.className = themeClass();
        if (k === 'fetchVisible' || k === 'usePU') startFetchAll(currentEdu());
        refresh();
      });
    });
    const h3 = anchor.previousElementSibling && anchor.previousElementSibling.tagName === 'H3' ? anchor.previousElementSibling : null;
    (h3 || anchor).before(panelEl);
  }

  function renderStatus(edu) {
    if (!panelEl) return;
    const st = panelEl.querySelector('.lwf-status');
    if (!edu) { st.textContent = form ? 'Wähle oben eine Ausbildung, dann werden die fertigen Wachen ausgeblendet.' : 'Der Lehrgang dieser Seite wurde nicht erkannt. Bitte die Export-Konsole ausführen und mir die Datei schicken.'; return; }
    const loading = stats.known < stats.total;
    st.innerHTML = '';
    const add = (t, bold) => { const e = document.createElement(bold ? 'b' : 'span'); e.textContent = t; st.append(e); };
    const tr0 = trainingFor(edu);
    if (edu.name || tr0) { add(tr0 && edu.fixed ? tr0 : edu.name, true); add(': '); }
    if (S.useNeed) {
      const tr = trainingFor(edu);
      if (tr) add('[Bedarf „' + tr + '“ aus der Personal-Übersicht, Stand ' + new Date(NEED.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + '] ');
      else add(NEED ? '[kein Bedarf zu diesem Lehrgang bekannt, es zählt das ganze Personal] ' : '[Personal-Übersicht noch nicht geöffnet, es zählt das ganze Personal] ');
    }
    add(String(stats.hidden), true); add(' von ' + stats.total + ' Wachen ausgeblendet, zusammen '); add(String(stats.open), true); add(needActive(edu) ? ' Personen noch benötigt' : ' Personen noch offen');
    if (loading) {
      add(' (' + stats.known + ' von ' + stats.total + ' Wachen bekannt, der Rest lädt, wenn du hinscrollst)');
    }
    if (stats.pu) add('. ' + stats.pu + ' Wachen nach Daten der Personal-Übersicht' + (stats.puT ? ' (ältester Stand ' + new Date(stats.puT).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ')' : ''));
    else if (S.usePU && !PU && loading) add('. Tipp: Ruf in der Personal-Übersicht einmal alle Wachen ab, dann sind die Zahlen hier sofort da');
    add('. ');
    if (Object.keys(failed).length) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Fehlende erneut laden';
      btn.addEventListener('click', () => { Object.keys(failed).forEach((k) => delete failed[k]); startFetchAll(currentEdu()); refresh(); });
      st.append(btn);
    }
  }

  /* ------------------------------------------------------------------ *
   * Start und Beobachtung
   * ------------------------------------------------------------------ */
  let lastEdu = null;
  function checkEduChange() {
    const edu = currentEdu();
    const raw = edu ? edu.raw : null;
    if (raw === lastEdu) return false;
    lastEdu = raw;
    Object.keys(failed).forEach((k) => delete failed[k]);
    startFetchAll(edu);
    refresh();
    return true;
  }

  let knownCount = 0;
  function onDomChange() {
    if (!document.getElementById('accordion') && !headings().length) return;
    buildPanel();
    const n = headings().length;
    if (n !== knownCount) { knownCount = n; startFetchAll(currentEdu()); }
    scheduleRefresh();
  }

  if (!form && !document.querySelector('.personal-select-heading')) {
    // Seite ist keine Ausbildungsseite (z. B. normale Wache). Später nachgeladene Inhalte trotzdem beachten.
    const mo0 = new MutationObserver(() => {
      if (document.querySelector('.personal-select-heading')) { mo0.disconnect(); init(); }
    });
    mo0.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => mo0.disconnect(), 30000);
    return;
  }
  init();

  function init() {
    buildPanel();
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t && t.name === 'education_select') setTimeout(checkEduChange, 50);
      if (t && t.classList && t.classList.contains('schooling_checkbox')) scheduleRefresh();
    }, true);
    document.addEventListener('ausbildungs-mausschoner:buildings-appended', onDomChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    // Zahlen, die das Spiel nachlädt, und neue Wachen-Panels beobachten
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        const n = m.target;
        if (n && n.closest && (n.closest('#lwf-panel') || n.closest('.lwf-badge'))) continue;
        onDomChange();
        return;
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    // falls ein anderes Script die Ausbildung ohne change-Ereignis setzt
    setInterval(checkEduChange, 1000);
    checkEduChange();
    lookupSchoolForCourse();
    refresh();
    console.log('[Ausbildungs-Filter] v' + VERSION + ' aktiv (Schule ' + (fetchSchoolId || '?') + ', Lehrgang ' + JSON.stringify(currentEdu()) + ')');
  }
})();
    } }),
    /* ===== Modul: Verbandsschul-Lehrgänge 0.4.1 (lss-verbandsschul-lehrgaenge/LSS-Verbandsschul-Lehrgaenge.user.js) ===== */
    Object.assign({"id":"verbandsschul-lehrgaenge","name":"Verbandsschul-Lehrgänge","version":"0.4.1","description":"Verbandsschulen fast wie eigene Schulen: Wachen und Personal schon beim Starten auswählen, nach dem Start öffnet sich der erste Lehrgang mit deiner Auswahl. Jeder Lehrgang wird weiter mit deinem eigenen Klick auf „Ausbilden“ belegt, der nächste öffnet sich mit den restlichen Leuten schon angehakt.","storeKeys":["lssVerbandsLehrgaenge.v1"],"themeKey":"lssVerbandsLehrgaenge.v1","launchIds":[],"hook":"__lssVerbandsLehrgaenge","menuVisible":false,"tabUrl":null,"source":"lss-verbandsschul-lehrgaenge/LSS-Verbandsschul-Lehrgaenge.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.4.1';

  /*
   * Ablauf im Spiel (Stand Dezember 2026):
   * - Verbandsschule (/buildings/ID): Formular mit Räumen, Lehrgang und Verbandsfreigabe, aber ohne Personal-Auswahl.
   *   Nach „Ausbilden“ legt das Spiel je Raum einen eigenen Verbandslehrgang an und springt zurück zur Schule.
   * - Jeder Lehrgang (/schoolings/ID) hat eine eigene Personal-Auswahl mit 10 Plätzen und ein eigenes Formular.
   *
   * Dieses Script:
   * 1. merkt sich beim Start an einer Verbandsschule den Lehrgang und öffnet danach den ersten neuen Lehrgang;
   * 2. erlaubt dort, Personal für alle zusammen gestarteten Lehrgänge auf einmal anzuhaken (Plätze werden addiert);
   * 3. beim Klick auf „Ausbilden“ schickt das Spiel wie immer genau diesen einen Lehrgang ab (nur so viele Leute,
   *    wie dort Platz haben). Danach öffnet das Script den nächsten Lehrgang und hakt die restlichen Leute wieder an;
   *    abschicken musst du jeden Lehrgang selbst.
   *
   * Regel des LSS-Teams (Forum, „Skript vs. Bot“): Scripts dürfen keine Massenaktionen mit vielen Serveranfragen
   * auslösen. Darum schickt dieses Script selbst nichts ab und lädt nur, was du sonst auch von Hand öffnen würdest:
   * die Lehrgangsliste (1 Abfrage) und die Personal-Listen der Wachen, deren Leute du angehakt hast.
   */

  if (window.__lssVerbandsLehrgaenge) return;
  window.__lssVerbandsLehrgaenge = VERSION;

  const STORE_KEY = 'lssVerbandsLehrgaenge.v1';
  const PENDING_SS = 'lssVerbandsLehrgaenge.start';   // gerade an einer Verbandsschule gestartet
  const QUEUE_SS = 'lssVerbandsLehrgaenge.queue';     // restliche Leute und Lehrgänge
  const PICK_LS = 'lssVerbandsLehrgaenge.auswahl';     // an der Verbandsschule angehakte Leute (localStorage)
  const PICK_MAX_AGE = 30 * 60 * 1000;
  const getPick = () => { try { const v = JSON.parse(localStorage.getItem(PICK_LS)); return v && Date.now() - v.at < PICK_MAX_AGE ? v : null; } catch (e) { return null; } };
  // Schrittweise: Plan für die noch offenen Leute (localStorage, übersteht Tabs und Neuladen)
  const PLAN_LS = 'lssVerbandsLehrgaenge.plan';
  const PLAN_MAX_AGE = 30 * 60 * 1000;
  const getPlan = () => { try { const v = JSON.parse(localStorage.getItem(PLAN_LS)); return v && Date.now() - v.at < PLAN_MAX_AGE ? v : null; } catch (e) { return null; } };
  const setPlan = (v) => { if (v == null) localStorage.removeItem(PLAN_LS); else localStorage.setItem(PLAN_LS, JSON.stringify(v)); };
  const setPick = (v) => { if (v == null) localStorage.removeItem(PICK_LS); else localStorage.setItem(PICK_LS, JSON.stringify(v)); };
  const DEFAULTS = {
    theme: 'dark',
    autoJump: true,      // nach dem Start an einer Verbandsschule direkt zur Personal-Auswahl
    autoNext: true,      // nach „Ausbilden“ den nächsten Lehrgang mit den restlichen Leuten öffnen
    sameStartOnly: true, // nur Lehrgänge vorauswählen, die zusammen mit diesem gestartet wurden
    oneByOne: true,      // Lehrgänge einzeln nacheinander öffnen und sofort füllen (Verband kann kaum dazwischen)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    return Object.assign({}, DEFAULTS, s || {});
  }
  const S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  // Protokoll der letzten Schritte (zur Fehlersuche): localStorage['lssVerbandsLehrgaenge.protokoll']
  const LOG = (...a) => {
    console.log('[Verbandsschul-Lehrgänge]', ...a);
    try {
      const k = 'lssVerbandsLehrgaenge.protokoll';
      const list = JSON.parse(localStorage.getItem(k) || '[]');
      list.push(new Date().toLocaleTimeString('de-DE') + ' ' + location.pathname + (window.top !== window ? ' (Fenster)' : '') + ': ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
      localStorage.setItem(k, JSON.stringify(list.slice(-40)));
    } catch (e) { /* egal */ }
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Gemeinsame Datenbasis der Skriptzentrale nutzen, sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const getSession = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  const setSession = (k, v) => { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); };
  const fmtTime = (ms) => new Date(ms).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const SAME_START_MS = 5 * 60 * 1000;  // so dicht beieinander liegendes Ende gilt als „zusammen gestartet“
  const QUEUE_MAX_AGE = 10 * 60 * 1000; // so lange gilt eine angefangene Verteilung
  const freeOnPage = (root) => { const m = ((root || document.body).textContent || '').match(/noch\s+(\d+)\s+Pl(?:ä|a)tze?\s+frei/i); return m ? parseInt(m[1], 10) : NaN; };

  /* ------------------------------------------------------------------ *
   * Offene Verbandslehrgänge (eine Abfrage der Seite Verband → Lehrgänge)
   * ------------------------------------------------------------------ */
  async function openCourses() {
    const r = await fetch('/schoolings', { credentials: 'include' });
    if (!r.ok) throw new Error('/schoolings: HTTP ' + r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html');
    return Array.from(d.querySelectorAll('#schooling_opened_table tbody tr')).map((tr) => {
      const a = tr.querySelector('a[href^="/schoolings/"]');
      const tds = tr.querySelectorAll('td');
      const timer = tr.querySelector('[data-end-time]');
      const num = (td) => (td ? parseInt(td.getAttribute('sortvalue') || td.textContent, 10) : NaN);
      return {
        id: a ? (a.getAttribute('href').match(/\d+/) || [])[0] : null,
        title: a ? a.textContent.trim() : '',
        key: tr.getAttribute('data-education-key') || '',
        free: num(tds[1]),
        cost: num(tds[2]),
        end: timer ? parseInt(timer.getAttribute('data-end-time'), 10) : NaN,
        by: tds[4] ? tds[4].textContent.replace(/\s+/g, ' ').trim() : '',
      };
    }).filter((c) => c.id);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche (Farben wie die anderen Module)
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--ok:#6fcf73;--warn:#f0b44c;--err:#ff6b6b;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--fg:#222;--fg2:#666;--line:#e1e1e1;--ok:#2a7d2a;--warn:#a86200;--err:#c0392b;--btn:#f0f0f0';
  const css = `
  .lvl-theme{${VARS}}
  .lvl-theme.light{${VARS_LIGHT}}
  .lvl-box{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin:10px 0;font-size:13px}
  .lvl-box .lvl-head{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}
  .lvl-box .lvl-title{font-weight:bold}
  .lvl-box .lvl-ver{color:var(--fg2);font-size:11px;margin-left:auto}
  .lvl-box label{font-weight:normal;margin:0;display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--fg)}
  .lvl-box select{background:var(--bg2);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 4px}
  .lvl-box .lvl-list{margin:6px 0 0;display:flex;flex-direction:column;gap:3px}
  .lvl-box .muted{color:var(--fg2)}
  .lvl-box .lvl-status{margin-top:6px;color:var(--fg2)}
  .lvl-box .lvl-status b{color:var(--fg)}
  .lvl-box .ok{color:var(--ok)} .lvl-box .warn{color:var(--warn)} .lvl-box .err{color:var(--err)}
  .lvl-box button{background:var(--btn);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 8px;font-size:12px}
  .lvl-box .lvl-settings{margin-top:6px;padding-top:6px;border-top:1px solid var(--line)}
  `;
  function addStyle() {
    if (document.getElementById('lvl-style')) return;
    const st = document.createElement('style');
    st.id = 'lvl-style';
    st.textContent = css;
    document.head.append(st);
  }
  const themeClass = () => 'lvl-box lvl-theme' + (S.theme === 'light' ? ' light' : '');
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    (kids || []).forEach((k) => e.append(k));
    return e;
  }
  function settingsRow(onChange) {
    const chk = (k, label, title) => {
      const i = el('input', { type: 'checkbox' });
      i.checked = !!S[k];
      i.addEventListener('change', () => { S[k] = i.checked; saveSettings(); if (onChange) onChange(k); });
      return el('label', { title: title || '' }, [i, label]);
    };
    const theme = el('select', {}, [el('option', { value: 'dark', text: 'Dunkel' }), el('option', { value: 'light', text: 'Hell' })]);
    theme.value = S.theme;
    theme.addEventListener('change', () => { S.theme = theme.value; saveSettings(); document.querySelectorAll('.lvl-box').forEach((b) => { b.className = themeClass(); }); });
    return el('div', { class: 'lvl-head lvl-settings' }, [
      chk('oneByOne', 'Übrige Leute danach an der Schule weiter', 'Mehr Leute anhaken, als die gewählten Räume fassen: nach dem Füllen geht es zur Schule zurück, Lehrgang und übrige Leute sind dort wieder eingestellt'),
      chk('autoJump', 'Nach dem Start direkt zur Personal-Auswahl', 'Nach „Ausbilden“ an einer Verbandsschule wird der erste neue Lehrgang geöffnet'),
      chk('autoNext', 'Danach nächsten Lehrgang öffnen', 'Nach „Ausbilden“ den nächsten Lehrgang öffnen und die restlichen Leute dort anhaken'),
      chk('sameStartOnly', 'Nur zusammen gestartete Lehrgänge vorauswählen', 'Sonst werden alle offenen Verbandslehrgänge mit derselben Ausbildung vorausgewählt'),
      el('label', {}, ['Darstellung ', theme]),
    ]);
  }
  function banner(anchor, kids) {
    addStyle();
    const box = el('div', { class: themeClass() }, kids);
    if (anchor) anchor.before(box); else document.body.prepend(box);
    return box;
  }

  /* ------------------------------------------------------------------ *
   * 1) Verbandsschule: Start merken, danach zum ersten neuen Lehrgang
   * ------------------------------------------------------------------ */
  function initSchoolPage(schoolId) {
    const form = document.querySelector('form[action="/buildings/' + schoolId + '/education"]');
    // Eigene Schulen haben die Personal-Auswahl schon im Formular: dort nichts tun
    if (form && form.querySelector('.personal-select-heading')) return;

    const pending = getSession(PENDING_SS);
    if (pending && pending.school === schoolId) {
      setSession(PENDING_SS, null);
      if (Date.now() - pending.at < 3 * 60 * 1000 && !document.querySelector('.alert-danger')) { jumpToNewCourse(pending, form); return; }
    }
    let plan = getPlan();
    if (plan && (plan.school !== schoolId || plan.phase !== 'next' || !plan.people.length)) plan = null;
    if (!form || !form.querySelector('#education_select')) {
      if (plan) {
        banner(document.querySelector('h1'), [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'warn', text: 'Hier ist kein Raum mehr frei. ' + plan.people.length + ' Leute aus deiner Auswahl sind noch nicht zugewiesen.' })]);
        setPlan(null);
      }
      return;
    }

    const rooms = form.querySelector('#building_rooms_use');
    const anchor = rooms ? (rooms.labels && rooms.labels[0]) || rooms : Array.from(form.querySelectorAll('h3')).find((h) => /Lehrgang ausw/i.test(h.textContent));
    banner(anchor, [
      el('div', { class: 'lvl-head' }, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge' }), el('span', { class: 'lvl-ver', text: 'v' + VERSION })]),
      el('div', { class: 'lvl-status' + (plan ? ' ok' : ''), text: plan
        ? 'Noch ' + plan.people.length + ' Leute übrig. „Ausbilden“ öffnet die gewählten Räume, danach füllst du sie mit „Ausbilden“.'
        : !S.autoJump ? 'Unter Verband → Lehrgänge kannst du in einem der neuen Lehrgänge Personal für alle gleichen Lehrgänge auf einmal anhaken.'
          : S.oneByOne ? 'Personal unten wie bei eigenen Schulen anhaken (10 je gewähltem Raum). „Ausbilden“ öffnet die Räume, die füllst du nacheinander mit „Ausbilden“.'
            : 'Personal unten wie bei eigenen Schulen anhaken. Nach „Ausbilden“ öffnet sich der erste neue Lehrgang mit deiner Auswahl; jeden Lehrgang schickst du dort mit „Ausbilden“ ab.' }),
      settingsRow(),
    ]);
    const preview = S.autoJump ? buildPreview(schoolId, form, rooms, plan) : null;

    const remember = (e) => {
      const sel = form.querySelector('#education_select');
      const v = sel ? String(sel.value || '') : '';
      if (!v.includes(':') || !S.autoJump) return;
      if (preview && !preview.ready()) {
        // noch nicht alle Leute wieder angehakt: diesen Klick nicht abschicken
        if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
        preview.say('Moment, deine Auswahl wird noch geladen. Gleich noch einmal auf „Ausbilden“ klicken.', 'warn');
        return;
      }
      const people = preview ? preview.people() : [];
      const step = S.oneByOne && people.length > 0;
      const pend = { school: schoolId, key: v.split(':')[0], edu: v, rooms: rooms ? parseInt(rooms.value, 10) || 1 : 1, at: Date.now(), people };
      setSession(PENDING_SS, pend);
      if (step) {
        const before = plan ? plan.step : 0;
        setPlan({ school: schoolId, key: pend.key, edu: v, people, rooms: pend.rooms, phase: 'started', at: Date.now(), step: before, total: before + Math.ceil(people.length / 10) });
      } else if (people.length) setPick(pend);
      LOG('Start gemerkt:', pend.key, pend.rooms + ' Räume,', people.length + ' Leute' + (step ? ' (schrittweise)' : ''));
    };
    // auch beim Klick auf „Ausbilden“, falls das Spiel das Formular ohne submit-Ereignis abschickt
    let lastRemember = 0;
    const once = (e) => { if (Date.now() - lastRemember < 300 && !(preview && !preview.ready())) return; lastRemember = Date.now(); remember(e); };
    form.addEventListener('submit', once, true);
    form.querySelectorAll('input[type=submit], button[type=submit]').forEach((b) => b.addEventListener('click', once, true));
  }

  /* ---------- Vorschau: Wachen und Personal schon an der Verbandsschule ---------- */
  // Welche eigenen Wachen zu welcher Schule passen (Komplexe immer)
  const WACHEN_FUER_SCHULE = { 1: [0, 18], 3: [2, 20, 5, 12, 15, 21, 25], 8: [6, 19, 11, 13, 17, 24, 29], 10: [9], 27: [26, 28, 15] };
  const KOMPLEXE = [22, 23];

  function buildPreview(schoolId, form, rooms, plan) {
    const eduSel = form.querySelector('#education_select');
    const freeEl = document.getElementById('schooling_free');
    const eduKey = () => { const v = String((eduSel && eduSel.value) || ''); return v.includes(':') ? v.split(':')[0] : null; };
    const maxRooms = rooms ? Math.max(1, ...Array.from(rooms.options).map((o) => parseInt(o.value, 10) || 1)) : 1;
    // wie an eigenen Schulen: 10 Plätze je gewähltem Raum
    const capacity = () => 10 * (rooms ? parseInt(rooms.value, 10) || 1 : 1);
    let ready = !plan;
    const sayEl = el('div', { class: 'lvl-status' });
    // Die Auswahl liegt bewusst außerhalb des Formulars: das Spiel bekommt beim Starten nur Räume und Lehrgang
    const wrap = el('div', { id: 'lvl-preview' });
    const acc = el('div', { id: 'accordion' });
    const search = el('input', { type: 'search', class: 'form-control', placeholder: 'Wache suchen …', style: 'max-width:320px;margin-bottom:8px' });
    wrap.append(el('h3', { text: 'Personal auswählen' }), sayEl, search, acc);
    form.after(wrap);

    const all = () => Array.from(acc.querySelectorAll('input.schooling_checkbox'));
    const checked = () => all().filter((c) => c.checked);
    function sync() {
      if (freeEl) { const want = String(capacity() - checked().length); if (freeEl.textContent.trim() !== want) freeEl.textContent = want; }
      const k = eduKey();
      if (k && checked().length && !S.oneByOne) setPick({ school: schoolId, key: k, rooms: rooms ? parseInt(rooms.value, 10) || 1 : 1, at: Date.now(), people: checked().map((c) => ({ id: c.value, b: c.getAttribute('building_id') })) });
    }
    function disableTrained() {
      const k = eduKey();
      all().forEach((c) => {
        const has = !!k && c.getAttribute(k) === 'true';
        if (has) c.checked = false;
        c.disabled = has || c.hasAttribute('data-lvl-off');
      });
      sync();
    }
    if (freeEl) new MutationObserver(sync).observe(freeEl, { childList: true, characterData: true, subtree: true });
    if (rooms) rooms.addEventListener('change', () => { while (checked().length > capacity()) checked().pop().checked = false; sync(); });
    if (eduSel) eduSel.addEventListener('change', disableTrained);
    search.addEventListener('input', () => {
      const q = search.value.toLowerCase();
      acc.querySelectorAll(':scope > .panel').forEach((p) => p.classList.toggle('building-filtered-by-search', !!q && !(p.getAttribute('search_attribute') || '').toLowerCase().includes(q)));
    });

    acc.addEventListener('click', (e) => {
      const t = e.target;
      const head = t.closest && t.closest('.personal-select-heading');
      if (head && acc.contains(head) && !t.closest('.pull-right .btn')) { toggle(head); return; }
      if (t.classList && t.classList.contains('schooling_checkbox')) {
        if (t.checked && checked().length > capacity()) t.checked = false;
        setTimeout(sync, 0);
        return;
      }
      const sel = t.closest && t.closest('.schooling_select_available, .schooling_select_available_without_education');
      if (sel && acc.contains(sel)) {
        e.preventDefault();
        e.stopPropagation();
        const without = sel.classList.contains('schooling_select_available_without_education');
        const b = sel.getAttribute('building_id');
        acc.querySelectorAll('input.schooling_checkbox[building_id="' + b + '"]').forEach((c) => {
          if (c.checked || c.disabled || checked().length >= capacity()) return;
          if (without) { const ed = document.getElementById('school_personal_education_' + c.value); if (ed && ed.textContent.trim() !== '') return; }
          c.checked = true;
        });
        sync();
      }
    }, true);

    async function toggle(head, forceOpen) {
      const b = head.getAttribute('building_id');
      const body = acc.querySelector('.panel-body[building_id="' + b + '"]');
      if (!body) return;
      const show = forceOpen || body.classList.contains('hidden');
      body.classList.toggle('hidden', !show);
      if (!show || body.dataset.loaded) return;
      body.dataset.loaded = '1';
      try {
        const r = await fetch(head.getAttribute('href'), { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        body.innerHTML = await r.text();
        // Verbandsschule: Spiel-Buttons (Dropdown) bekommen keine Bootstrap-Handler, also das Menü sichtbar machen
        body.querySelectorAll('.dropdown-menu').forEach((m) => { m.style.position = 'static'; m.style.display = 'inline-block'; m.style.border = '0'; m.style.boxShadow = 'none'; m.style.background = 'transparent'; m.style.minWidth = '0'; });
        body.querySelectorAll('.dropdown-toggle').forEach((x) => x.remove());
        // „mit Ausbildung X auswählen“ braucht Spiel-Funktionen, die es hier nicht gibt
        body.querySelectorAll('.schooling_select_available_with_education').forEach((x) => (x.closest('li') || x).remove());
        body.querySelectorAll('input.schooling_checkbox').forEach((c) => { if (c.disabled) c.setAttribute('data-lvl-off', ''); c.removeAttribute('name'); });
        disableTrained();
      } catch (e) {
        body.dataset.loaded = '';
        body.textContent = 'Personal konnte nicht geladen werden: ' + e.message;
      }
    }

    (async () => {
      acc.append(el('p', { class: 'muted', text: 'Lade deine Wachen …' }));
      try {
        let type = parseInt((document.querySelector('h1[building_type]') || { getAttribute: () => '' }).getAttribute('building_type'), 10);
        if (isNaN(type)) {
          const ally = await lssJson('/api/alliance_buildings');
          const me = (Array.isArray(ally) ? ally : []).find((x) => String(x.id) === String(schoolId));
          type = me ? me.building_type : NaN;
        }
        const types = (WACHEN_FUER_SCHULE[type] || []).concat(KOMPLEXE);
        const list = (await lssJson('/api/buildings')).filter((x) => types.includes(x.building_type) && (x.personal_count || 0) > 0)
          .sort((a, b) => String(a.caption).localeCompare(String(b.caption), 'de', { numeric: true }));
        acc.innerHTML = '';
        if (!list.length) { acc.append(el('p', { class: 'muted', text: 'Keine passenden Wachen mit Personal gefunden.' })); return; }
        list.forEach((x) => {
          const panel = el('div', { class: 'building_list buildings_searchable panel panel-default', search_attribute: x.caption, building_type_id: String(x.building_type), building_id: String(x.id) }, [
            el('div', { class: 'panel-heading personal-select-heading', building_id: String(x.id), href: '/buildings/' + x.id + '/schooling_personal_select', style: 'cursor:pointer' }, [
              x.caption + ' ',
              el('div', { class: 'pull-right' }, [
                el('span', { id: 'personal-select-heading-building-' + x.id, class: 'personal-select-heading-building', building_id: String(x.id) }),
                ' ', el('span', { class: 'label label-default', text: x.personal_count + ' Angestellte' }),
              ]),
            ]),
            el('div', { class: 'panel-body hidden', building_id: String(x.id) }, [el('img', { src: '/images/ajax-loader.gif', class: 'ajaxLoader' })]),
          ]);
          acc.append(panel);
        });
        if (!document.getElementById('lvl-preview-style')) {
          const st = document.createElement('style');
          st.id = 'lvl-preview-style';
          st.textContent = '#lvl-preview .building-filtered-by-search{display:none !important}#lvl-preview{margin-bottom:80px}';
          document.head.append(st);
        }
        sync();
        if (plan) await recheck(plan);
      } catch (e) {
        acc.innerHTML = '';
        acc.append(el('p', { class: 'err', text: 'Wachen konnten nicht geladen werden: ' + e.message }));
        ready = true;
      }
    })();

    // schrittweise: Lehrgang und restliche Leute aus dem vorigen Schritt wieder einstellen
    async function recheck(pl) {
      if (eduSel && pl.edu && Array.from(eduSel.options).some((o) => o.value === pl.edu)) {
        eduSel.value = pl.edu;
        eduSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (rooms) {
        const need = Math.max(1, Math.min(maxRooms, Math.ceil(pl.people.length / 10)));
        rooms.value = String(need);
        rooms.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const byB = {};
      pl.people.forEach((x) => { (byB[x.b] = byB[x.b] || []).push(String(x.id)); });
      let ok = 0, gone = 0;
      for (const [b, ids] of Object.entries(byB)) {
        const head = acc.querySelector('.personal-select-heading[building_id="' + b + '"]');
        if (!head) { gone += ids.length; continue; }
        await toggle(head, true);
        const body = acc.querySelector('.panel-body[building_id="' + b + '"]');
        ids.forEach((id) => {
          const c = body && body.querySelector('input.schooling_checkbox[value="' + id + '"]');
          if (c && !c.disabled && checked().length < capacity()) { c.checked = true; ok++; } else if (!c || c.disabled) gone++;
        });
      }
      disableTrained();
      ready = true;
      say(ok + ' Leute wieder angehakt' + (gone ? ', ' + gone + ' nicht mehr verfügbar' : '') + '. Räume sind passend vorgewählt, „Ausbilden“ öffnet sie.', gone ? 'warn' : 'ok');
    }
    function say(t, cls) { sayEl.textContent = t; sayEl.className = 'lvl-status ' + (cls || ''); }

    return { people: () => checked().map((c) => ({ id: c.value, b: c.getAttribute('building_id') })), ready: () => ready, say };
  }

  async function jumpToNewCourse(pending, form) {
    const msg = el('span', { text: 'suche die neuen Lehrgänge …' });
    banner(form || document.querySelector('h1'), [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), msg]);
    try {
      // neu gestartet = Ausbildung passt, alle Plätze frei, Ende frühestens ab dem Startzeitpunkt; neuester zuerst
      const list = (await openCourses()).filter((c) => c.key === pending.key && c.free >= 10 && !(c.end < pending.at)).sort((a, b) => b.end - a.end);
      if (list.length) {
        msg.textContent = 'öffne den ersten neuen Lehrgang …';
        msg.className = 'ok';
        const pl = getPlan();
        if (pl && pl.phase === 'started' && pl.school === pending.school) {
          setPlan(Object.assign(pl, { phase: 'fill', course: list[0].id, at: Date.now() }));
        } else if (pending.people && pending.people.length) {
          setSession(QUEUE_SS, { at: Date.now(), fresh: true, key: pending.key, next: list[0].id, courses: [], people: pending.people, step: 0, total: Math.max(1, pending.rooms || 1) });
        }
        LOG('Sprung zum neuen Lehrgang', list[0].id);
        location.href = '/schoolings/' + list[0].id;
        return;
      }
      LOG('kein neuer Lehrgang gefunden', pending.key);
      msg.textContent = 'Keinen neuen offenen Lehrgang gefunden. Schau unter Verband → Lehrgänge nach.';
      msg.className = 'warn';
    } catch (e) {
      msg.textContent = 'Fehler beim Laden der Lehrgänge: ' + e.message;
      msg.className = 'err';
    }
  }

  /* ------------------------------------------------------------------ *
   * 2) Lehrgang: Personal für mehrere gleiche Lehrgänge in einer Ansicht
   * ------------------------------------------------------------------ */
  function initCoursePage(courseId) {
    const form = document.querySelector('form[action="/schoolings/' + courseId + '/education"]');
    if (!form || !form.querySelector('.personal-select-heading')) return false;
    const eduKey = typeof window.globalEducationKey !== 'undefined' ? String(window.globalEducationKey) : null;
    const freeEl = document.getElementById('schooling_free');
    if (!eduKey || !freeEl) return false;

    let queue = getSession(QUEUE_SS);
    if (queue && (Date.now() - queue.at > QUEUE_MAX_AGE || (queue.next !== courseId && !(queue.fresh && queue.key === eduKey)))) queue = null;
    if (!queue) {
      // Auswahl von der Verbandsschule, auch wenn der Lehrgang von Hand (oder in einem neuen Tab) geöffnet wurde
      const pick = getPick();
      if (pick && pick.key === eduKey && pick.people && pick.people.length) {
        queue = { at: Date.now(), fresh: true, key: eduKey, next: courseId, courses: [], people: pick.people, step: 0, total: Math.max(1, pick.rooms || 1) };
      }
    }
    // schrittweise: Plan hat Vorrang (nur dieser eine Lehrgang wird gefüllt)
    let plan = getPlan();
    if (plan && !(plan.key === eduKey && plan.people.length && (plan.phase === 'fill' || plan.phase === 'started'))) plan = null;
    if (plan) queue = { at: Date.now(), fresh: true, key: eduKey, next: courseId, courses: [], people: plan.people, step: plan.step, total: plan.total };
    LOG('Lehrgang ' + courseId + ' (' + eduKey + '):', plan ? plan.people.length + ' Leute (schrittweise)' : queue ? queue.people.length + ' Leute zum Anhaken' : 'keine gemerkte Auswahl');
    let ready = !queue;     // erst abschicken lassen, wenn alles geladen und angehakt ist
    let notReached = [];    // schrittweise: Leute, die hier keinen Platz mehr hatten

    const listEl = el('div', { class: 'lvl-list' }, [el('span', { class: 'muted', text: 'Lade die offenen Verbandslehrgänge …' })]);
    const statusEl = el('div', { class: 'lvl-status' });
    const noteEl = el('div', { class: 'lvl-status' });   // Hinweise, die stehen bleiben sollen
    const note = (t, cls) => { noteEl.textContent = t; noteEl.className = 'lvl-status ' + (cls || ''); };
    const h3 = Array.from(form.querySelectorAll('h3')).find((h) => /Personal ausw/i.test(h.textContent));
    banner(h3 || form.firstElementChild, [
      el('div', { class: 'lvl-head' }, [el('span', { class: 'lvl-title', text: queue ? 'Verbandsschul-Lehrgänge: Lehrgang ' + (queue.step + 1) + ' von ' + queue.total : 'Verbandsschul-Lehrgänge: Personal für mehrere Lehrgänge auswählen' }), el('span', { class: 'lvl-ver', text: 'v' + VERSION })]),
      listEl, noteEl, statusEl,
      settingsRow((k) => { if (k === 'sameStartOnly' && !queue) applyDefaultChoice(); }),
    ]);

    const own = { id: courseId, free: isNaN(freeOnPage()) ? (parseInt(freeEl.textContent, 10) || 10) : freeOnPage(), self: true, end: NaN, cost: NaN };
    let targets = [own];
    const chosen = new Set([courseId]);
    let loaded = false;

    const checked = () => Array.from(form.querySelectorAll('input.schooling_checkbox:checked'));
    const ordered = () => [own].concat(targets.filter((t) => !t.self && chosen.has(t.id)));
    const capacity = () => ordered().reduce((s, t) => s + Math.max(0, t.free || 0), 0);

    // Das Spiel setzt „Freie Plätze“ selbst auf 10 minus angehakt; hier auf die Summe der gewählten Lehrgänge setzen
    let syncing = false;
    function syncFree() {
      if (syncing) return;
      syncing = true;
      const want = String(capacity() - checked().length);
      if (freeEl.textContent.trim() !== want) freeEl.textContent = want;
      syncing = false;
      renderStatus();
    }
    new MutationObserver(syncFree).observe(freeEl, { childList: true, characterData: true, subtree: true });
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.classList) return;
      if (t.classList.contains('schooling_checkbox')) {
        if (t.checked && checked().length > capacity()) t.checked = false; // nicht mehr Leute als Plätze
        setTimeout(syncFree, 0);
      } else if (t.classList.contains('schooling_select_available') || t.classList.contains('schooling_select_available_without_education')) {
        setTimeout(syncFree, 0);
      }
    });

    function renderStatus() {
      const n = checked().length, cap = capacity();
      const courses = ordered();
      statusEl.innerHTML = '';
      statusEl.append('Angehakt: ', el('b', { text: String(n) }), ' von ', el('b', { text: String(cap) }), ' Plätzen in ', el('b', { text: String(courses.length) }), courses.length === 1 ? ' Lehrgang.' : ' Lehrgängen.');
      if (courses.length > 1 && n > own.free) {
        statusEl.append(' „Ausbilden“ belegt jetzt diesen Lehrgang mit ', el('b', { text: String(own.free) }), ' Leuten' +
          (S.autoNext ? ', danach öffnet sich der nächste mit den restlichen ' + (n - own.free) + ' angehakt.' : '. Die restlichen ' + (n - own.free) + ' bleiben für den nächsten Lehrgang gemerkt.'));
      }
    }

    function sameStart(t) { return !isNaN(own.end) && Math.abs(t.end - own.end) <= SAME_START_MS; }
    function applyDefaultChoice() {
      targets.forEach((t) => { if (!t.self) { if (!S.sameStartOnly || sameStart(t)) chosen.add(t.id); else chosen.delete(t.id); } });
      renderList();
    }
    function renderList() {
      listEl.innerHTML = '';
      targets.forEach((t, i) => {
        const box = el('input', { type: 'checkbox' });
        box.checked = chosen.has(t.id);
        box.disabled = !!t.self || !(t.free > 0);
        box.addEventListener('change', () => { if (box.checked) chosen.add(t.id); else chosen.delete(t.id); syncFree(); });
        const parts = [t.free + ' frei'];
        if (!isNaN(t.cost)) parts.push(t.cost + ' Credits/Tag');
        if (!isNaN(t.end)) parts.push('fertig ' + fmtTime(t.end));
        if (t.by) parts.push(t.by);
        listEl.append(el('label', {}, [box, t.self ? 'Dieser Lehrgang: ' : el('a', { href: '/schoolings/' + t.id, text: 'Lehrgang ' + (i + 1) }), t.self ? '' : ': ', el('span', { class: 'muted', text: parts.join(' · ') })]));
      });
      if (loaded && targets.length === 1) listEl.append(el('span', { class: 'muted', text: 'Keine weiteren offenen Verbandslehrgänge mit dieser Ausbildung.' }));
      syncFree();
    }

    (async () => {
      try {
        const list = await openCourses();
        const me = list.find((c) => c.id === courseId);
        if (me) Object.assign(own, { end: me.end, cost: me.cost, by: me.by });
        const others = list.filter((c) => c.id !== courseId && c.key === eduKey && c.free > 0)
          .sort((a, b) => (sameStart(b) - sameStart(a)) || (a.end - b.end));
        targets = [own].concat(others);
        loaded = true;
        if (plan) {
          // die in diesem Schritt zusammen gestarteten Räume (gleiches Ende) mitbelegen, Rest später
          applyDefaultChoice();
          await preselect(queue.people);
        } else if (queue && queue.fresh) {
          // direkt nach dem Start: Leute aus der Vorschau der Schule, Lehrgänge wie sonst vorauswählen
          applyDefaultChoice();
          await preselect(queue.people);
        } else if (queue) {
          // Reihenfolge und Auswahl aus dem vorigen Lehrgang übernehmen
          const rest = queue.courses.filter((id) => others.some((o) => o.id === id));
          rest.forEach((id) => chosen.add(id));
          targets = [own].concat(rest.map((id) => others.find((o) => o.id === id)), others.filter((o) => !rest.includes(o.id)));
          renderList();
          await preselect(queue.people);
        } else {
          applyDefaultChoice();
        }
        ready = true;
      } catch (e) {
        ready = true;
        listEl.innerHTML = '';
        listEl.append(el('span', { class: 'err', text: 'Offene Lehrgänge konnten nicht geladen werden: ' + e.message }));
      }
    })();

    // Leute aus dem vorigen Lehrgang wieder anhaken: dazu die Wachen aufklappen (lädt deren Personal-Liste wie ein Klick)
    async function preselect(people) {
      const byBuilding = {};
      people.forEach((p) => { (byBuilding[p.b] = byBuilding[p.b] || []).push(String(p.id)); });
      let done = 0, missing = 0;
      notReached = [];
      for (const [b, ids] of Object.entries(byBuilding)) {
        const head = form.querySelector('.personal-select-heading[building_id="' + b + '"]');
        const body = form.querySelector('.panel-body[building_id="' + b + '"]');
        if (!head || !body) { missing += ids.length; continue; }
        if (!body.querySelector('.schooling_checkbox')) {
          if (body.classList.contains('hidden')) head.click();
          for (let i = 0; i < 50 && !body.querySelector('.schooling_checkbox'); i++) await sleep(200);
        } else if (body.classList.contains('hidden')) head.click();
        for (const id of ids) {
          const c = body.querySelector('input.schooling_checkbox[value="' + id + '"]');
          if (c && !c.disabled && checked().length < capacity()) { c.checked = true; done++; }
          else if (c && !c.disabled) notReached.push({ id, b });
          else missing++;
        }
        syncFree();
      }
      if (typeof window.update_costs === 'function') { try { window.update_costs(); } catch (e) { /* nur Anzeige */ } }
      syncFree();
      note((done + ' Personen aus ' + (queue && queue.fresh ? 'deiner Auswahl an der Schule' : 'dem vorigen Lehrgang') + ' angehakt' + (missing ? ', ' + missing + ' nicht mehr verfügbar.' : '.') +
        (plan && notReached.length ? ' Nach „Ausbilden“ geht es mit den restlichen ' + notReached.length + ' zurück zur Schule für den nächsten Lehrgang.' : ' Prüfen und auf „Ausbilden“ klicken.')), missing ? 'warn' : 'ok');
      const first = form.querySelector('input.schooling_checkbox:checked');
      if (first) first.closest('.panel').scrollIntoView({ block: 'center' });
    }

    // „Ausbilden“: nur diesen Lehrgang abschicken, den Rest für den nächsten merken
    form.addEventListener('submit', (e) => {
      if (!ready) {
        LOG('Ausbilden zu früh, abgefangen');
        // zu schnell geklickt: erst laden lassen, sonst ginge der Rest verloren
        e.preventDefault();
        e.stopImmediatePropagation();
        note('Moment, die Auswahl wird noch geladen. Gleich noch einmal auf „Ausbilden“ klicken.', 'warn');
        return;
      }
      if (plan) {
        const steps = ordered().length;
        if (notReached.length) setPlan(Object.assign(plan, { phase: 'next', people: notReached, step: plan.step + steps, at: Date.now() }));
        else setPlan(null);
        LOG('Ausbilden im Lehrgang', checked().length + ' angehakt für ' + steps + ' Lehrgänge, ' + notReached.length + ' für danach');
        // weiter unten: was nicht in diesen Lehrgang passt, geht in die übrigen gerade gestarteten
      }
      const all = checked();
      const courses = ordered();
      setPick(null); // die Auswahl von der Schule ist jetzt verbraucht, der Rest steht in der Warteschlange
      if (all.length <= own.free || courses.length < 2) { setSession(QUEUE_SS, null); return; }
      const rest = all.slice(own.free);
      rest.forEach((c) => { c.checked = false; }); // das Spiel schickt nur die angehakten Leute
      const nextCourses = courses.slice(1).map((t) => t.id);
      setSession(QUEUE_SS, {
        at: Date.now(),
        from: courseId,
        next: nextCourses[0],
        courses: nextCourses.slice(1),
        people: rest.map((c) => ({ id: c.value, b: c.getAttribute('building_id') })),
        step: (queue ? queue.step : 0) + 1,
        total: (queue ? queue.step : 0) + courses.length,
      });
    }, true);
    return true;
  }

  // Nach „Ausbilden“ (Spiel leitet weiter): zum nächsten Lehrgang, wenn noch Leute übrig sind
  function continueQueue() {
    const q0 = getSession(QUEUE_SS);
    if (q0 && q0.next && Date.now() - q0.at < 2 * 60 * 1000 && /^\/(schoolings|buildings)(\/|$)/.test(location.pathname)) return continueCourses();
    return continuePlan();
  }
  function continuePlan() {
    const pl = getPlan();
    if (pl && pl.phase === 'next' && /^\/(schoolings|buildings)(\/|$)/.test(location.pathname) && Date.now() - pl.at < 2 * 60 * 1000 &&
        !new RegExp('^/buildings/' + pl.school + '(/education)?/?$').test(location.pathname)) {
      const anchor = document.querySelector('h1') || document.querySelector('.container');
      if (document.querySelector('.alert-danger')) {
        setPlan(null);
        banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'err', text: 'Das Spiel hat eine Fehlermeldung gezeigt, darum geht es nicht weiter. ' + pl.people.length + ' Leute waren noch nicht zugewiesen.' })]);
        return true;
      }
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'ok', text: 'zurück zur Schule für den nächsten Lehrgang …' })]);
      LOG('zurück zur Schule', pl.school);
      location.href = '/buildings/' + pl.school;
      return true;
    }
    return false;
  }
  function continueCourses() {
    const q = getSession(QUEUE_SS);
    if (!q || !q.next) return false;
    if (Date.now() - q.at > QUEUE_MAX_AGE) { setSession(QUEUE_SS, null); return false; }
    // nur direkt nach dem Abschicken und nur auf Schul-/Lehrgangsseiten (nicht auf der Hauptseite)
    if (!/^\/(schoolings|buildings)(\/|$)/.test(location.pathname) || Date.now() - q.at > 2 * 60 * 1000) return false;
    if (location.pathname === '/schoolings/' + q.next) return false; // dort übernimmt initCoursePage
    const error = document.querySelector('.alert-danger');
    const anchor = document.querySelector('h1') || document.querySelector('.container');
    if (error) {
      setSession(QUEUE_SS, null);
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'err', text: 'Das Spiel hat eine Fehlermeldung gezeigt, darum öffne ich den nächsten Lehrgang nicht. ' + q.people.length + ' Leute waren noch nicht zugewiesen.' })]);
      return true;
    }
    if (!S.autoNext) {
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), q.people.length + ' Leute sind noch übrig. ', el('a', { href: '/schoolings/' + q.next, text: 'Nächsten Lehrgang öffnen' })]);
      return true;
    }
    banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'ok', text: 'öffne den nächsten Lehrgang …' })]);
    location.href = '/schoolings/' + q.next;
    return true;
  }

  /* ------------------------------------------------------------------ *
   * Start
   * ------------------------------------------------------------------ */
  const mB = location.pathname.match(/^\/buildings\/(\d+)(?:\/education)?\/?$/);
  const mS = location.pathname.match(/^\/schoolings\/(\d+)\/?$/);
  if (/^\/(schoolings|buildings)(\/|$)/.test(location.pathname)) { const pl = getPlan(); LOG('Seite geladen', pl ? 'Plan: ' + pl.phase + ', ' + pl.people.length + ' Leute, Schule ' + pl.school : 'kein Plan'); }
  if (continueQueue()) return;
  if (mB && (document.querySelector('form[action$="/education"]') || getSession(PENDING_SS) || getPlan())) {
    const own = !document.querySelector('dl dd a[href^="/alliances/"]');
    if (!own) initSchoolPage(mB[1]);
    else lssJson('/api/buildings').then((list) => {
      if (!(Array.isArray(list) ? list : []).some((b) => String(b.id) === mB[1])) initSchoolPage(mB[1]);
    }).catch(() => { /* ohne Gebäudeliste lieber nichts tun */ });
  }
  else if (mS) {
    // Nur Lehrgänge an Verbandsschulen: Lehrgänge eigener Schulen bleiben genau wie im Spiel
    const sid = ((Array.from(document.scripts).map((x) => x.textContent).join('\n').match(/\/buildings\/(\d+)\/schoolingEducationCheck/)) || [])[1];
    if (sid) {
      lssJson('/api/buildings').then((own) => {
        if ((Array.isArray(own) ? own : []).some((b) => String(b.id) === String(sid))) { LOG('Lehrgang einer eigenen Schule, nichts zu tun'); return; }
        initCoursePage(mS[1]);
      }).catch(() => initCoursePage(mS[1]));
    }
  }
  if (mB || mS) LOG('v' + VERSION + ' aktiv');
})();
    } }),
    /* ===== Modul: Personal-Übersicht 0.15.2 (lss-personal-uebersicht/LSS-Personal-Uebersicht.user.js) ===== */
    Object.assign({"id":"personal-uebersicht","name":"Personal-Übersicht","version":"0.15.2","description":"Tabelle über alle eigenen Wachen: Personal, Ausbildungen je Wache und Lücken gegenüber dem Bedarf der Fahrzeuge auf der Wache und deinen Sollwerten. Zeigt, wo du als Nächstes ausbilden solltest. Reiter „Lehrgänge“: laufende Lehrgänge mit Endzeit, freie Schulräume und was als Nächstes ausgebildet werden sollte. Liest nur, handelt nie selbst.","storeKeys":["lssPersonalUebersicht.v1"],"themeKey":"lssPersonalUebersicht.v1","launchIds":["lpu-nav","lpu-float"],"hook":"__lssPersonalUebersicht","menuVisible":true,"tabUrl":null,"source":"lss-personal-uebersicht/LSS-Personal-Uebersicht.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.15.2';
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

  // Lehrgänge je Ausbildung: [Schulart, Lehrgang, Tage] (Quelle wie unten: LSSM V.4, de_DE)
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
   * Quelle: Fahrzeugdaten des LSS-Managers (LSSM V.4, de_DE), Stand Dezember 2026.
   */
  const VREQ = {
    12:["GW-Messtechnik",3,[["GW-Messtechnik", 0]]], 27:["GW-Gefahrgut",3,[["GW-Gefahrgut", 0]]], 29:["NEF",2,[["Notarzt", 0]]],
    31:["RTH",2,[["Notarzt", 0]]], 33:["GW-Höhenrettung",9,[["GW-Höhenrettung", 0]]], 34:["ELW 2",6,[["ELW 2", 0]]],
    35:["leBefKw",3,[["Zugführer (leBefKw)", 0]]], 40:["MTW-TZ",4,[["Zugtrupp", 0]]], 42:["LKW K 9",3,[["Fachgruppe Räumen", 0]]],
    45:["MLW 5",6,[["Fachgruppe Räumen", 0]]], 46:["WLF",3,[["Wechsellader", 0]]], 51:["FüKW (Polizei)",3,[["Hundertschaftsführer (FüKw)", 0]]],
    53:["Dekon-P",6,[["Dekon-P", 0]]], 54:["AB-Dekon-P",0,[["Dekon-P", 0]]], 55:["KdoW-LNA",1,[["LNA", 0]]], 56:["KdoW-OrgL",1,[["OrgL", 0]]],
    57:["FwK",2,[["Feuerwehrkran", 0]]], 59:["ELW 1 (SEG)",2,[["Einsatzleitung (SEG)", 0]]], 60:["GW-San",6,[["GW-San", 0]]],
    61:["Polizeihubschrauber",3,[["Polizeihubschrauber", 0]]], 63:["GW-Taucher",2,[["GW-Taucher", 0]]],
    64:["GW-Wasserrettung",6,[["GW-Wasserrettung", 0]]], 66:["Anh MzB",0,[["GW-Wasserrettung", 0]]], 67:["Anh SchlB",0,[["GW-Wasserrettung", 0]]],
    68:["Anh MzAB",0,[["GW-Wasserrettung", 0]]], 69:["Tauchkraftwagen",2,[["GW-Taucher", 0]]], 70:["MZB",0,[["GW-Wasserrettung", 0]]],
    71:["AB-MZB",0,[["GW-Wasserrettung", 0]]], 72:["WaWe 10",5,[["Wasserwerfer", 0]]], 73:["GRTW",6,[["Notarzt", 1]]], 74:["NAW",3,[["Notarzt", 1]]],
    75:["FLF",3,[["Flugfeldlöschfahrzeug", 0]]], 76:["Rettungstreppe",2,[["Rettungstreppe", 0]]], 79:["SEK - ZF",4,[["SEK", 0]]],
    80:["SEK - MTF",9,[["SEK", 0]]], 81:["MEK - ZF",4,[["MEK", 0]]], 82:["MEK - MTF",9,[["MEK", 0]]], 83:["GW-Werkfeuerwehr",9,[["Werkfeuerwehr", 0]]],
    84:["ULF mit Löscharm",3,[["Werkfeuerwehr", 0]]], 85:["TM 50",3,[["Werkfeuerwehr", 0]]], 86:["Turbolöscher",3,[["Werkfeuerwehr", 0]]],
    91:["Rettungshundefahrzeug",5,[["Rettungshundeführer", 0]]], 92:["Anh Hund",0,[["Rettungshundeführer (THW)", 0]]],
    94:["DHuFüKW",2,[["Hundeführer (Schutzhund)", 0]]], 95:["Polizeimotorrad",1,[["Motorradstaffel", 0]]],
    96:["Außenlastbehälter (allgemein)",0,[["Brandbekämpfung", 0]]], 97:["ITW",3,[["Intensivpflege", 2], ["Notarzt", 1]]],
    98:["Zivilstreifenwagen",2,[["Kriminalpolizist", 0]]], 100:["MLW 4",7,[["Fachgruppe Wasserschaden/Pumpen", 0]]],
    101:["Anh SwPu",0,[["Fachgruppe Wasserschaden/Pumpen", 1]]], 102:["Anh 7",0,[["Fachgruppe Wasserschaden/Pumpen", 1]]],
    103:["FuStW (DGL)",2,[["Dienstgruppenleitung", 1]]], 109:["MzGW SB",9,[["FGr SB", 0]]], 112:["NEA200",0,[["FGr E", 1]]],
    113:["NEA200",0,[["NEA200", 1]]], 125:["MTW-Tr UL",4,[["Tr UL", 0]]], 126:["MTF Drohne",5,[["Drohnen-Schulung", 4]]],
    127:["GW-UAS",4,[["Drohnenoperator", 0]]], 128:["ELW Drohne",5,[["Drohnen-Schulung", 0]]],
    129:["ELW 2 Drohne",6,[["Drohnen-Schulung", 0], ["ELW 2", 0]]], 130:["GW-Bt",3,[["Betreuungshelfer", 1], ["Verpflegungshelfer", 2]]],
    131:["Bt-Kombi",9,[["Betreuungshelfer", 0]]], 133:["Bt LKW",3,[["Betreuungshelfer", 1], ["Verpflegungshelfer", 2]]],
    134:["Pferdetransporter klein",4,[["Reiterstaffel", 2]]], 135:["Pferdetransporter groß",2,[["Reiterstaffel", 0]]],
    136:["Anh Pferdetransport",0,[["Reiterstaffel", 0]]], 138:["GW-Verpflegung",6,[["Feuerwehr-Verpflegungseinheit", 1], ["Verpflegungshelfer", 2]]],
    139:["GW-Küche",3,[["Feuerwehr-Verpflegungseinheit", 1], ["Verpflegungshelfer", 2]]],
    140:["MTW-Verpflegung",6,[["Feuerwehr-Verpflegungseinheit", 0]]], 144:["FüKW (THW)",4,[["Fachzug Führung und Kommunikation", 0]]],
    145:["FüKomKW",7,[["Fachzug Führung und Kommunikation", 0]]], 147:["FmKW",7,[["Fachzug Führung und Kommunikation", 0]]],
    148:["MTW-FGr K",4,[["Fachzug Führung und Kommunikation", 0]]], 149:["GW-Bergrettung (NEF)",6,[["Notarzt", 1]]],
    151:["ELW Bergrettung",3,[["EL Bergrettung", 0]]], 153:["Hundestaffel (Bergrettung)",5,[["Rettungshundeführer", 0]]],
    155:["Anh Höhenrettung (Bergrettung)",0,[["Höhenretter", 4]]],
    156:["Polizeihubschrauber mit verbauter Winde",3,[["Polizeihubschrauber", 1], ["Windenoperator", 1]]],
    157:["RTH Winde",2,[["Windenoperator", 1], ["Notarzt", 1]]], 158:["GW-Höhenrettung (Bergrettung)",4,[["Höhenretter", 0]]],
    159:["Seenotrettungskreuzer",9,[["Seenotretter", 0]]],
    161:["Hubschrauber (Seenotrettung)",4,[["Hubschrauberpilot (Seenotrettung)", 1], ["Windenoperator", 1], ["Notfallsanitäter mit Wasserrettungsausbildung", 1]]],
    162:["RW-Schiene",3,[["Bahnrettung", 0]]], 163:["HLF Schiene",9,[["Bahnrettung", 0]]], 165:["LauKw",5,[["Lautsprecheroperator", 0]]],
    171:["GW-TeSi",5,[["SEG - Technik und Sicherheit", 0]]], 172:["LKW Technik (Notstrom)",6,[["SEG - Technik und Sicherheit", 1]]],
    173:["MTW-TeSi",7,[["SEG - Technik und Sicherheit", 1]]], 174:["Anh TeSi",0,[["SEG - Technik und Sicherheit", 2]]],
    175:["Anh NEA 50",0,[["SEG - Technik und Sicherheit", 2]]],
    176:["LKW 7 Lbw (FGr Log-V)",3,[["Logistik-Verpflegung", 1], ["Verpflegungshelfer", 2]]], 177:["MTW-FGr Log-V",5,[["Logistik-Verpflegung", 0]]],
    180:["AB-NEA200",0,[["NEA200", 1]]], 181:["MzGW (FGr BrB)",9,[["Fachgruppe Brückenbau", 0]]], 182:["Mobilkran",1,[["Kranführer", 0]]],
    183:["Anh Plattform (FGr BrB)",0,[["Fachgruppe Brückenbau", 6]]], 184:["FuStW (AP)",2,[["Autobahnpolizei", 0]]],
    187:["TLF 3000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]], 188:["TLF 5000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    189:["GTLF 10000 W",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]], 190:["GW-Waldbrand",3,[["Wald- und Vegetationsbrandbekämpfung", 0]]],
    191:["Anh Waldbrand",0,[["Wald- und Vegetationsbrandbekämpfung", 1]]], 192:["AB-Waldbrand",0,[["Wald- und Vegetationsbrandbekämpfung", 1]]],
    193:["ITH",4,[["Intensivpflege", 2], ["Notarzt", 1]]],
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
    render();
    loadBuildings().then(() => {
      // Beim ersten Öffnen ohne Daten: fehlende gleich laden
      if (!staffBuildings().some((b) => DATA[b.id])) loadAll('missing');
      render();
    }).catch((e) => {
      const st = document.getElementById('lpu-status');
      if (st) { st.innerHTML = ''; st.append(h('span', { class: 'err' }, 'Wachenliste konnte nicht geladen werden: ' + e.message)); }
    });
  }

  let renderTimer = null;
  function scheduleRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(() => { renderTimer = null; if (tab === 'table') render(true); else renderStatus(); }, 400);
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
    } }),
    /* ===== Modul: Ausbau-Planer 0.12.1 (lss-ausbau-planer/LSS-Ausbau-Planer.user.js) ===== */
    Object.assign({"id":"ausbau-planer","name":"Ausbau-Planer","version":"0.12.1","description":"Ausbau-Planer und Fahrzeug-Verteiler: zeigt pro Wache, welche Erweiterungen, Ausbaustufen und Fahrzeuge laut deinem Standard fehlen (mit Kosten), und wo Fahrzeuge zu viel oder zu wenig stehen. Regeln je Wachentyp, Sonderwachen (z. B. jede 5. Wache) und Ausnahmen je Wache. Sparziele: zeigt anhand deiner Einnahmen aus der Statistik, wann die Credits für eine Anschaffung reichen. Liest nur, kauft und verschiebt nie selbst.","storeKeys":["lssAusbauPlaner.v1"],"themeKey":"lssAusbauPlaner.v1","launchIds":["lap-nav","lap-float"],"hook":"__lssAusbauPlaner","menuVisible":true,"tabUrl":null,"source":"lss-ausbau-planer/LSS-Ausbau-Planer.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.12.1';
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
   * Spieldaten (Quelle: LSS-Manager V.4, de_DE, Stand Dezember 2026)
   * Fahrzeuge: id: [Name, Credits, [Gebäudetypen]]
   * Gebäude:   id: [Name, Start-Stellplätze (-1 = keine), max. Stufe, [Preis je Stufe], [[Erweiterung, Credits, Stellplätze, Anzahl]]]
   */
  const VEH = {"0":["LF 20",5000,[0,18]],"1":["LF 10",5000,[0,18]],"2":["DLK 23",10000,[0,18]],"3":["ELW 1",10000,[0,18]],"4":["RW",12180,[0,18]],"5":["GW-A",11680,[0,18]],"6":["LF 8/6",5000,[0,18]],"7":["LF 20/16",5000,[0,18]],"8":["LF 10/6",5000,[0,18]],"9":["LF 16-TS",5000,[0,18]],"10":["GW-Öl",12000,[0,18]],"11":["GW-L2-Wasser",17300,[0,18]],"12":["GW-Messtechnik",18300,[0,18]],"13":["SW 1000",17300,[0,18]],"14":["SW 2000",17300,[0,18]],"15":["SW 2000-Tr",17300,[0,18]],"16":["SW-Kats",17300,[0,18]],"17":["TLF 2000",5000,[0,18]],"18":["TLF 3000",5000,[0,18]],"19":["TLF 8/8",5000,[0,18]],"20":["TLF 8/18",5000,[0,18]],"21":["TLF 16/24-Tr",5000,[0,18]],"22":["TLF 16/25",5000,[0,18]],"23":["TLF 16/45",5000,[0,18]],"24":["TLF 20/40",5000,[0,18]],"25":["TLF 20/40-SL",5000,[0,18]],"26":["TLF 16",5000,[0,18]],"27":["GW-Gefahrgut",19200,[0,18]],"28":["RTW",5000,[0,18,2,12,20,25]],"29":["NEF",20000,[0,18,2,20,25]],"30":["HLF 20",20000,[0,18]],"31":["RTH",300000,[5]],"32":["FuStW",5000,[6,19]],"33":["GW-Höhenrettung",19500,[0,18]],"34":["ELW 2",25500,[0,18]],"35":["leBefKw",10000,[11]],"36":["MTW",2500,[0,18]],"37":["TSF-W",5000,[0,18]],"38":["KTW",5000,[0,2,18,20,25]],"39":["GKW",13000,[9]],"40":["MTW-TZ",2500,[9]],"41":["MzGW (FGr N)",15000,[9]],"42":["LKW K 9",15000,[9]],"43":["BRmG R",15000,[9]],"44":["Anh DLE",10000,[9]],"45":["MLW 5",2500,[9]],"46":["WLF",5000,[0,18]],"47":["AB-Rüst",6000,[0,18]],"48":["AB-Atemschutz",6000,[0,18]],"49":["AB-Öl",6000,[0,18]],"50":["GruKw",10000,[11]],"51":["FüKW (Polizei)",17500,[11,17]],"52":["GefKw",13000,[6,11]],"53":["Dekon-P",23100,[0,18]],"54":["AB-Dekon-P",6000,[0,18]],"55":["KdoW-LNA",20000,[2,20]],"56":["KdoW-OrgL",20000,[2,20]],"57":["FwK",30000,[0,18]],"58":["KTW Typ B",5000,[12]],"59":["ELW 1 (SEG)",5000,[12]],"60":["GW-San",10000,[12]],"61":["Polizeihubschrauber",300000,[13]],"62":["AB-Schlauch",6000,[0,18]],"63":["GW-Taucher",10000,[0,12,15,18]],"64":["GW-Wasserrettung",10000,[0,12,15,18]],"65":["LKW 7 Lkr 19 tm",15000,[9]],"66":["Anh MzB",6000,[9]],"67":["Anh SchlB",6000,[9]],"68":["Anh MzAB",6000,[9]],"69":["Tauchkraftwagen",10000,[9]],"70":["MZB",6000,[0,12,15,18]],"71":["AB-MZB",6000,[0,18]],"72":["WaWe 10",32000,[11]],"73":["GRTW",25000,[0,2,18,20,25]],"74":["NAW",25000,[0,2,18,20,25]],"75":["FLF",80000,[0,18]],"76":["Rettungstreppe",20000,[0,18]],"77":["AB-Gefahrgut",6000,[0,18]],"78":["AB-Einsatzleitung",6000,[0,18]],"79":["SEK - ZF",10000,[11,17]],"80":["SEK - MTF",10000,[11,17]],"81":["MEK - ZF",10000,[11,17]],"82":["MEK - MTF",10000,[11,17]],"83":["GW-Werkfeuerwehr",15000,[0,18]],"84":["ULF mit Löscharm",20000,[0,18]],"85":["TM 50",20000,[0,18]],"86":["Turbolöscher",12500,[0,18]],"87":["TLF 4000",5000,[0,18]],"88":["KLF",5000,[0,18]],"89":["MLF",5000,[0,18]],"90":["HLF 10",20000,[0,18]],"91":["Rettungshundefahrzeug",25000,[12,21]],"92":["Anh Hund",6000,[9]],"93":["MTW-O",19000,[9]],"94":["DHuFüKW",15000,[6,11,17,19]],"95":["Polizeimotorrad",3000,[6,19]],"96":["Außenlastbehälter (allgemein)",50000,[13]],"97":["ITW",30000,[0,2,18,20,25]],"98":["Zivilstreifenwagen",5000,[6,19]],"100":["MLW 4",15000,[9]],"101":["Anh SwPu",15000,[9]],"102":["Anh 7",15000,[9]],"103":["FuStW (DGL)",25000,[6,19]],"104":["GW-L1",8000,[0,18]],"105":["GW-L2",12000,[0,18]],"106":["MTF-L",4000,[0,18]],"107":["LF-L",9000,[0,18]],"108":["AB-L",7000,[0,18]],"109":["MzGW SB",15000,[9]],"110":["NEA50",10000,[9]],"111":["NEA50",10000,[0,18]],"112":["NEA200",50000,[9]],"113":["NEA200",50000,[0]],"114":["GW-Lüfter",25000,[0,18]],"115":["Anh Lüfter",10000,[0,18]],"116":["AB-Lüfter",7000,[0,18]],"117":["AB-Tank",4000,[0,18]],"118":["Kleintankwagen",10000,[0,18]],"119":["AB-Lösch",8000,[0,18]],"120":["Tankwagen",15000,[0,18]],"121":["GTLF",10000,[0,18]],"122":["LKW 7 Lbw (FGr E)",15000,[9]],"123":["LKW 7 Lbw (FGr WP)",15000,[9]],"124":["MTW-OV",15000,[9]],"125":["MTW-Tr UL",10000,[9]],"126":["MTF Drohne",10000,[0,18]],"127":["GW-UAS",10000,[12]],"128":["ELW Drohne",20000,[0,18]],"129":["ELW 2 Drohne",35000,[0,18]],"130":["GW-Bt",35000,[12]],"131":["Bt-Kombi",25000,[12]],"132":["FKH",20000,[12]],"133":["Bt LKW",15000,[12]],"134":["Pferdetransporter klein",20000,[11,24]],"135":["Pferdetransporter groß",120000,[11,24]],"136":["Anh Pferdetransport",15000,[11,24]],"137":["Zugfahrzeug Pferdetransport",5000,[11,24]],"138":["GW-Verpflegung",20000,[0,18]],"139":["GW-Küche",35000,[0,18]],"140":["MTW-Verpflegung",15000,[0,18]],"141":["FKH",10000,[0,18]],"142":["AB-Küche",7000,[0,18]],"143":["Anh Schlauch",5000,[0,18]],"144":["FüKW (THW)",15000,[9]],"145":["FüKomKW",25000,[9]],"146":["Anh FüLa",10000,[9]],"147":["FmKW",20000,[9]],"148":["MTW-FGr K",20000,[9]],"149":["GW-Bergrettung (NEF)",25000,[25]],"150":["GW-Bergrettung",15000,[25]],"151":["ELW Bergrettung",25000,[25]],"152":["ATV",5000,[25]],"153":["Hundestaffel (Bergrettung)",25000,[25]],"154":["Schneefahrzeug",10000,[25]],"155":["Anh Höhenrettung (Bergrettung)",10000,[25]],"156":["Polizeihubschrauber mit verbauter Winde",400000,[13]],"157":["RTH Winde",400000,[5]],"158":["GW-Höhenrettung (Bergrettung)",25000,[25]],"159":["Seenotrettungskreuzer",75000,[26]],"160":["Seenotrettungsboot",50000,[26]],"161":["Hubschrauber (Seenotrettung)",400000,[28]],"162":["RW-Schiene",18500,[0,18]],"163":["HLF Schiene",30000,[0,18]],"164":["AB-Schiene",7000,[0,18]],"165":["LauKw",32000,[11]],"166":["PTLF 4000",10000,[0,18]],"167":["SLF",10000,[0,18]],"168":["Anh Sonderlöschmittel",5000,[0,18]],"169":["AB-Sonderlöschmittel",6000,[0,18]],"170":["AB-Wasser/Schaum",6000,[0,18]],"171":["GW-TeSi",35000,[12]],"172":["LKW Technik (Notstrom)",30000,[12]],"173":["MTW-TeSi",20000,[12]],"174":["Anh TeSi",10000,[12]],"175":["Anh NEA 50",10000,[12]],"176":["LKW 7 Lbw (FGr Log-V)",15000,[9]],"177":["MTW-FGr Log-V",2500,[9]],"178":["Anh 12 Lbw (FGr Log-V)",5000,[9]],"179":["AB-NEA50",5000,[0,18]],"180":["AB-NEA200",8000,[0]],"181":["MzGW (FGr BrB)",15000,[9]],"182":["Mobilkran",30000,[9]],"183":["Anh Plattform (FGr BrB)",6000,[9]],"184":["FuStW (AP)",12500,[6,19,29]],"185":["GW-Tierrettung",15000,[0,18]],"186":["Anh Tierrettung",6500,[0,18]],"187":["TLF 3000 W",5000,[0,18]],"188":["TLF 5000 W",5000,[0,18]],"189":["GTLF 10000 W",10000,[0,18]],"190":["GW-Waldbrand",20000,[0,18]],"191":["Anh Waldbrand",15000,[0,18]],"192":["AB-Waldbrand",6000,[0,18]],"193":["ITH",400000,[5]]};
  const BLD = {"0":["Feuerwache",1,19,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Rettungsdienst",100000,0,1],["Abrollbehälter-Stellplatz",100000,1,5],["Wasserrettung",400000,0,1],["Abrollbehälter-Stellplatz",100000,1,1],["Flughafenfeuerwehr",300000,0,1],["Großwache",1000000,10,1],["Abrollbehälter-Stellplatz",100000,1,3],["Werkfeuerwehr",100000,0,1],["Netzersatzanlage 50",100000,0,1],["Netzersatzanlage 200",200000,2,1],["Großlüfter",75000,0,1],["Abrollbehälter-Stellplatz",100000,1,1],["Drohneneinheit",150000,1,1],["Verpflegungsdienst",200000,2,1],["Anhänger-Stellplatz",75000,1,5],["Bahnrettung",150000,1,1],["Abrollbehälter-Stellplatz",150000,1,3],["Tierrettung",100000,1,1],["Wald- und Vegetationsbrandbekämpfung",200000,4,1]]],"1":["Feuerwehrschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"2":["Rettungswache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Großwache",1000000,10,1]]],"3":["Rettungsschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"4":["Krankenhaus",-1,20,[19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000,19000],[["Allgemeine Innere",10000,0,1],["Allgemeine Chirurgie",10000,0,1],["Gynäkologie",70000,0,1],["Urologie",70000,0,1],["Unfallchirurgie",70000,0,1],["Neurologie",70000,0,1],["Neurochirurgie",70000,0,1],["Kardiologie",70000,0,1],["Kardiochirurgie",70000,0,1],["Großkrankenhaus",200000,0,1]]],"5":["Rettungshubschrauber-Station",1,-1,[1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000],[["Windenrettung",200000,0,1]]],"6":["Polizeiwache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Zelle",25000,0,1],["Zelle",25000,0,9],["Diensthundestaffel",100000,1,1],["Kriminalpolizei",100000,0,1],["Dienstgruppenleitung",200000,1,1],["Motorradstaffel",75000,2,1],["Großwache",1000000,10,1],["Großgewahrsam",200000,1,1],["Autobahnpolizei",75000,2,1]]],"7":["Leitstelle",-1,0,[],[]],"8":["Polizeischule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"9":["THW",1,0,[],[["1. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung",25000,2,1],["1. Technischer Zug: Zugtrupp",25000,1,1],["Fachgruppe Räumen",25000,4,1],["Fachgruppe Wassergefahren",500000,5,1],["2. Technischer Zug - Bergungsgruppe",25000,1,1],["2. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung",25000,2,1],["2. Technischer Zug: Zugtrupp",25000,1,1],["Fachgruppe Ortung",450000,4,1],["Fachgruppe Wasserschaden/Pumpen",200000,4,1],["Fachgruppe Schwere Bergung",200000,1,1],["Fachgruppe Elektroversorgung",200000,2,1],["Ortsverbands-Mannschaftstransportwagen",50000,2,1],["Trupp Unbemannte Luftfahrtsysteme",50000,1,1],["Fachzug Führung und Kommunikation",300000,5,1],["Fachgruppe Logistik-Verpflegung",50000,3,1],["Fachgruppe Brückenbau",50000,3,1]]],"10":["THW Bundesschule",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"11":["Bereitschaftspolizei",4,0,[],[["2. Zug der 1. Hundertschaft",25000,4,1],["3. Zug der 1. Hundertschaft",25000,5,1],["Sonderfahrzeug: Gefangenenkraftwagen",25000,1,1],["Technischer Zug: Wasserwerfer",25000,4,1],["SEK: 1. Zug",100000,5,1],["SEK: 2. Zug",100000,5,1],["MEK: 1. Zug",100000,5,1],["MEK: 2. Zug",100000,5,1],["Diensthundestaffel",100000,3,1],["Reiterstaffel",300000,6,1],["Sonderfahrzeug: Lautsprecherkraftwagen",100000,1,1]]],"12":["Schnelleinsatzgruppe (SEG)",1,0,[],[["Führung",25000,1,1],["Sanitätsdienst",25500,4,1],["Wasserrettung",500000,3,1],["Rettungshundestaffel",350000,2,1],["SEG Drohne",50000,1,1],["Betreuungs- und Verpflegungsdienst",200000,10,1],["Technik und Sicherheit",200000,6,1]]],"13":["Polizeihubschrauberstation",1,-1,[1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000,1000000],[["Außenlastbehälter",200000,1,1],["Windenrettung",200000,0,1]]],"14":["Bereitstellungsraum",-1,0,[],[]],"15":["Wasserrettung",1,5,[10000,50000,100000,100000,100000],[]],"16":["Verbandszellen",-1,0,[],[["Zelle",25000,0,1],["Zelle",25000,0,9],["Großgewahrsam",200000,0,1]]],"17":["Polizei-Sondereinheiten",0,0,[],[["SEK: 1. Zug",100000,5,1],["SEK: 2. Zug",100000,5,1],["MEK: 1. Zug",100000,5,1],["MEK: 2. Zug",100000,5,1],["Diensthundestaffel",100000,3,1]]],"18":["Feuerwache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[["Rettungsdienst",100000,0,1],["Abrollbehälter-Stellplatz",100000,1,2],["Wasserrettung",400000,0,1],["Flughafenfeuerwehr",300000,0,10],["Werkfeuerwehr",100000,0,1],["Netzersatzanlage 50",100000,0,1],["Großlüfter",75000,0,1],["Drohneneinheit",150000,1,1],["Verpflegungsdienst",200000,2,1],["Anhänger-Stellplatz",75000,1,2],["Bahnrettung",150000,1,1],["Tierrettung",100000,1,1],["Wald- und Vegetationsbrandbekämpfung",200000,4,1]]],"19":["Polizeiwache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[["Zelle",25000,0,1],["Zelle",25000,0,1],["Diensthundestaffel",100000,1,1],["Kriminalpolizei",100000,0,1],["Dienstgruppenleitung",200000,1,1],["Motorradstaffel",75000,2,1],["Autobahnpolizei",75000,2,1]]],"20":["Rettungswache (Kleinwache)",1,5,[10000,50000,100000,100000,100000],[]],"21":["Rettungshundestaffel",2,5,[10000,50000,100000,100000,100000],[]],"22":["Großer Komplex",0,5,[],[]],"23":["Kleiner Komplex",0,5,[],[]],"24":["Reiterstaffel",6,0,[],[["Reiterstaffel",300000,6,6]]],"25":["Bergrettungswache",1,14,[10000,50000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000,100000],[["Höhenrettung",50000,2,1],["Drohneneinheit",75000,0,1],["Rettungshundestaffel",350000,2,1],["Rettungsdienst",100000,0,1]]],"26":["Seenotrettungswache",1,4,[10000,50000,100000,100000],[]],"27":["Schule für Seefahrt und Seenotrettung",-1,0,[],[["Weiterer Klassenraum",400000,0,3]]],"28":["Hubschrauberstation (Seenotrettung)",1,0,[],[]],"29":["Autobahnpolizei",1,9,[10000,50000,100000,100000,100000,100000,100000,100000,100000],[["Zelle",25000,0,1],["Zelle",25000,0,9]]]};

  // Besatzung (höchstens) je Fahrzeugtyp, Quelle wie oben
  const CREW = {"0":9,"1":9,"2":3,"3":3,"4":3,"5":3,"6":9,"7":9,"8":9,"9":9,"10":3,"11":3,"12":3,"13":3,"14":6,"15":3,"16":3,"17":3,"18":3,"19":3,"20":3,"21":3,"22":6,"23":3,"24":3,"25":3,"26":3,"27":3,"28":2,"29":2,"30":9,"31":2,"32":2,"33":9,"34":6,"35":3,"36":9,"37":6,"38":2,"39":9,"40":4,"41":9,"42":3,"43":0,"44":0,"45":6,"46":3,"47":0,"48":0,"49":0,"50":9,"51":3,"52":2,"53":6,"54":0,"55":1,"56":1,"57":2,"58":2,"59":2,"60":6,"61":3,"62":0,"63":2,"64":6,"65":2,"66":0,"67":0,"68":0,"69":2,"70":0,"71":0,"72":5,"73":6,"74":3,"75":3,"76":2,"77":0,"78":0,"79":4,"80":9,"81":4,"82":9,"83":9,"84":3,"85":3,"86":3,"87":3,"88":6,"89":6,"90":9,"91":5,"92":0,"93":5,"94":2,"95":1,"96":0,"97":3,"98":2,"100":7,"101":0,"102":0,"103":2,"104":6,"105":6,"106":6,"107":9,"108":0,"109":9,"110":0,"111":0,"112":0,"113":0,"114":2,"115":0,"116":0,"117":0,"118":3,"119":0,"120":3,"121":3,"122":3,"123":3,"124":7,"125":4,"126":5,"127":4,"128":5,"129":6,"130":3,"131":9,"132":0,"133":3,"134":4,"135":2,"136":0,"137":6,"138":6,"139":3,"140":6,"141":0,"142":0,"143":0,"144":4,"145":7,"146":0,"147":7,"148":4,"149":6,"150":6,"151":3,"152":1,"153":5,"154":1,"155":0,"156":3,"157":2,"158":4,"159":9,"160":2,"161":4,"162":3,"163":9,"164":0,"165":5,"166":2,"167":2,"168":0,"169":0,"170":0,"171":5,"172":6,"173":7,"174":0,"175":0,"176":3,"177":5,"178":0,"179":0,"180":0,"181":9,"182":1,"183":0,"184":2,"185":6,"186":0,"187":3,"188":3,"189":3,"190":3,"191":0,"192":0,"193":4};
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
   * Reservierte Stellplätze (Quelle wie oben): Gebäudetyp: { s: [Start-Stellplätze], e: [[Stellplätze je Erweiterung], nur reserviert 1/0] }
   * Jeder Stellplatz ist eine Liste von Fahrzeugtypen, die dort stehen dürfen. Mehrere Typen = geteilter Platz (z. B. TeSi).
   */
  const RES = {"0":{"s":[],"e":[[[],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,168,169,179,180]],1],[[],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,168,169,179,180]],1],[[],0],[[],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,168,169,179,180]],0],[[],0],[[],0],[[[113],[180]],1],[[],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,168,169,179,180]],1],[[[126,128,129]],0],[[[138,139,140,141],[138,139,140,141]],0],[[[70,111,115,141,143,168,186,191]],1],[[[162,163]],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164,168,169,179,180]],0],[[[11,104,105,106,107,108,185,186]],0],[[[187,188,189,190,191,192,11,104,105,106,107,46]],0]]},"1":{"s":[],"e":[[[],0]]},"2":{"s":[],"e":[[[],0]]},"3":{"s":[],"e":[[[],0]]},"4":{"s":[],"e":[[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0],[[],0]]},"5":{"s":[],"e":[[[],0]]},"6":{"s":[],"e":[[[],0],[[],0],[[[94]],0],[[],0],[[[103]],0],[[[95],[95]],0],[[],0],[[[52]],1],[[[184],[184]],0]]},"7":{"s":[],"e":[]},"8":{"s":[],"e":[[[],0]]},"9":{"s":[[39]],"e":[[[[41],[110]],1],[[[40]],1],[[[42],[43],[44],[45]],1],[[[65],[66],[67],[68],[69]],1],[[[39]],1],[[[41],[110]],1],[[[40]],1],[[[92],[92],[93],[93]],1],[[[123],[100],[101],[102]],1],[[[109]],1],[[[122],[112]],1],[[[124],[124]],1],[[[125]],1],[[[144],[145],[146],[147],[148]],1],[[[176],[177],[178]],1],[[[181],[182],[183]],1]]},"10":{"s":[],"e":[[[],0]]},"11":{"s":[[35],[50],[50],[50]],"e":[[[[35],[50],[50],[50]],1],[[[35],[50],[50],[50],[51]],1],[[[52]],1],[[[35],[72],[72],[72]],1],[[[51],[79],[79],[79],[80]],1],[[[51],[79],[79],[79],[80]],1],[[[51],[81],[81],[81],[82]],1],[[[51],[81],[81],[81],[82]],1],[[[94],[94],[94]],1],[[[134,135,136],[134,135,136],[134,135,136],[137],[137],[137]],0],[[[165]],1]]},"12":{"s":[[58]],"e":[[[[59]],1],[[[28],[58],[58],[60]],1],[[[63,64,70],[63,64,70],[63,64,70]],1],[[[91],[91]],1],[[[127]],1],[[[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[130,131,132,133],[133],[133],[133]],1],[[[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175],[171,172,173,174,175]],1]]},"13":{"s":[],"e":[[[[96]],1],[[],0]]},"14":{"s":[],"e":[]},"15":{"s":[],"e":[]},"16":{"s":[],"e":[[[],0],[[],0],[[],0]]},"17":{"s":[],"e":[[[[51],[79],[79],[79],[80]],1],[[[51],[79],[79],[79],[80]],1],[[[51],[81],[81],[81],[82]],1],[[[51],[81],[81],[81],[82]],1],[[[94],[94],[94]],1]]},"18":{"s":[],"e":[[[],0],[[[47,48,49,54,62,71,77,78,108,116,117,119,142,164]],1],[[],0],[[],0],[[],0],[[],0],[[],0],[[[126,128]],0],[[[138,139,140,141],[138,139,140,141]],0],[[[70,111,115,141,143,168,186,191]],1],[[[162,163]],0],[[[11,104,105,106,107,108,185,186]],0],[[[187,188,189,190,191,192,11,104,105,106,107,46]],0]]},"19":{"s":[],"e":[[[],0],[[],0],[[[94]],0],[[],0],[[[103]],0],[[[95],[95]],0],[[[184],[184]],0]]},"20":{"s":[],"e":[]},"21":{"s":[],"e":[]},"22":{"s":[],"e":[]},"23":{"s":[],"e":[]},"24":{"s":[],"e":[[[[134,135,136],[134,135,136],[134,135,136],[137],[137],[137]],0]]},"25":{"s":[],"e":[[[[155,158],[155,158]],1],[[],0],[[[153],[153]],1],[[],0]]},"26":{"s":[],"e":[]},"27":{"s":[],"e":[[[],0]]},"28":{"s":[],"e":[]},"29":{"s":[],"e":[[[],0],[[],0]]}};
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
        h('span', { class: 'glyphicon glyphicon-stats', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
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
    const getJ = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    const place = (box) => {
      const old = document.getElementById('lap-inline'); if (old) old.remove();
      const after = document.getElementById('lng-buy') || document.querySelector('h1');
      if (after && after.after) after.after(box); else document.body.prepend(box);
    };
    const show = async (first) => {
      let b, vl;
      try {
        [b, vl] = await Promise.all([getJ('/api/buildings/' + bid), getJ('/api/buildings/' + bid + '/vehicles')]);
      } catch (e) { return; }
      if (!b || !PLAN_TYPES.includes(Number(b.small_building && SMALL_OF[b.building_type] != null ? SMALL_OF[b.building_type] : b.building_type))) return;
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
    } }),
    /* ===== Modul: Krankenhaus-Übersicht 0.1.0 (lss-krankenhaus-uebersicht/LSS-Krankenhaus-Uebersicht.user.js) ===== */
    Object.assign({"id":"krankenhaus-uebersicht","name":"Krankenhaus-Übersicht","version":"0.1.0","description":"Alle eigenen Krankenhäuser und die des Verbands auf einen Blick: freie Betten, Auslastung, fehlende Fachabteilungen und welcher Ausbau sich am ehesten lohnt (mit Kosten). Liest nur, baut nie selbst aus.","storeKeys":["lssKrankenhaus.v1","lssKrankenhaus.verlauf.v1"],"themeKey":"lssKrankenhaus.v1","launchIds":["lkh-nav","lkh-float"],"hook":"__lssKrankenhaus","menuVisible":true,"tabUrl":null,"source":"lss-krankenhaus-uebersicht/LSS-Krankenhaus-Uebersicht.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.1.0';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Es ruft /api/buildings und /api/alliance_buildings ab und auf
   * Knopfdruck („Patienten zählen“) die Seiten der belegten Krankenhäuser. Es baut nichts aus.
   *
   * Nicht im Spiel abrufbar: Krankenhäuser, die einzelne Mitglieder für den Verband freigegeben haben.
   * /api/alliance_buildings enthält nur die Krankenhäuser, die dem Verband selbst gehören.
   */
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssKrankenhaus.v1';
  const HIST_KEY = 'lssKrankenhaus.verlauf.v1';
  const HIST_DAYS = 14;
  const DEFAULTS = {
    theme: 'dark',
    scope: 'all',        // 'all' | 'own' | 'ally'
    onlyFree: false,
    onlyGaps: false,
    sort: 'fill',
    warnFill: 75,        // ab dieser Auslastung (Höchststand in %) werden mehr Betten empfohlen
    sample: true,        // Auslastung im Hintergrund mitschreiben
    count: null,         // zuletzt gezählte Patienten: { at, n: { type_id: Anzahl } }
  };
  function readJson(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  let S = Object.assign({}, DEFAULTS, readJson(STORE_KEY) || {});
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  /*
   * Spieldaten (geprüft im Spiel am 24.12.2026)
   * Betten = 10 + Stufe (höchstens 20) + 10 mit Großkrankenhaus.
   * bonus: Credit-Zuschlag der Abteilung in %. share: Anteil der Einsätze (einsaetze.json), deren Patienten
   * diese Fachrichtung brauchen, in %. need: Abteilung, die vorher gebaut sein muss.
   */
  const TYPE_HOSPITAL = 4, MAX_LEVEL = 20, BASE_BEDS = 10, LEVEL_COST = 19000;
  const BIG = 9, BIG_COST = 200000, BIG_BEDS = 10, BIG_PER = 5;
  const DEPT = {
    0: { name: 'Allgemeine Innere', short: 'Inn', cost: 10000, bonus: 15, share: 53.4 },
    1: { name: 'Allgemeine Chirurgie', short: 'Chir', cost: 10000, bonus: 15, share: 9.2 },
    4: { name: 'Unfallchirurgie', short: 'Unf', cost: 70000, bonus: 15, share: 36, need: 1 },
    7: { name: 'Kardiologie', short: 'Kard', cost: 70000, bonus: 50, share: 0.7, need: 0 },
    5: { name: 'Neurologie', short: 'Neur', cost: 70000, bonus: 50, share: 0.4, need: 0 },
    6: { name: 'Neurochirurgie', short: 'NCh', cost: 70000, bonus: 50, share: 0.14, need: 1 },
    2: { name: 'Gynäkologie', short: 'Gyn', cost: 70000, bonus: 50, share: 0.12, need: 1 },
    3: { name: 'Urologie', short: 'Uro', cost: 70000, bonus: 50, share: 0.09, need: 1 },
    8: { name: 'Kardiochirurgie', short: 'KCh', cost: 70000, bonus: 50, share: 0.04, need: 1 },
  };
  const DEPT_IDS = [0, 1, 4, 7, 5, 6, 2, 3, 8];   // Reihenfolge der Anzeige: häufig gebraucht zuerst

  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const fmtCr = (n) => fmt(n) + ' Cr';
  const fmtPct = (n) => (n > 0 && n < 0.1 ? 'unter 0,1 %' : n.toLocaleString('de-DE', { maximumFractionDigits: n < 10 ? 1 : 0 }) + ' %');
  const fmtWhen = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };

  /* ------------------------------------------------------------------ *
   * Daten abrufen (nur lesen)
   * ------------------------------------------------------------------ */
  let HOSP = null, loading = null, loadedAt = null, allyError = '', ownError = '';
  // Gemeinsame Datenbasis der Skriptzentrale nutzen, sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
  const listOf = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.result) ? d.result : []);

  function toHosp(b, own) {
    const have = {}, bau = {};
    (Array.isArray(b.extensions) ? b.extensions : []).forEach((e) => { if (e.available) have[e.type_id] = true; else bau[e.type_id] = e.available_at || true; });
    const level = Number(b.level) || 0;
    const beds = BASE_BEDS + level + (have[BIG] ? BIG_BEDS : 0);
    const patients = Number(b.patient_count) || 0;
    return {
      id: b.id, own, name: String(b.caption || 'Krankenhaus ' + b.id), lat: b.latitude, lng: b.longitude,
      level, beds, patients, free: Math.max(0, beds - patients), fill: patients / beds,
      have, bau, missing: DEPT_IDS.filter((d) => !have[d] && !bau[d]),
      shared: !!b.is_alliance_shared, pct: b.alliance_share_credits_percentage,
    };
  }
  // maxAge: Betten ändern sich schnell, daher nur kurz zwischengespeicherte Daten nutzen
  function loadData(maxAge) {
    if (loading) return loading;
    const o = maxAge ? { maxAge } : { force: true };
    ownError = ''; allyError = '';
    loading = Promise.all([
      lssJson('/api/buildings', o).catch((e) => { ownError = e.message; return null; }),
      lssJson('/api/alliance_buildings', o).catch((e) => { allyError = e.message; return null; }),
    ]).then(([a, b]) => {
      const pick = (d, own) => listOf(d).filter((x) => x.building_type === TYPE_HOSPITAL).map((x) => toHosp(x, own));
      if (!a && !b) return;
      // Schlägt eine Abfrage fehl, bleiben deren letzte Daten stehen
      const old = HOSP || [];
      const own = a ? pick(a, true) : old.filter((x) => x.own);
      const ids = new Set(own.map((x) => x.id));
      HOSP = own.concat((b ? pick(b, false) : old.filter((x) => !x.own)).filter((x) => !ids.has(x.id)));
      loadedAt = new Date();
      record();
    }).finally(() => { loading = null; });
    return loading;
  }

  /* ---------- Verlauf: Höchststand je Tag, 14 Tage ---------- */
  // { at: Zeit der letzten Messung, d: { id: { 'JJJJ-MM-TT': höchste Patientenzahl } } }
  function loadHist() {
    const x = readJson(HIST_KEY);
    return x && x.d && typeof x.d === 'object' ? x : { at: 0, d: {} };
  }
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function record() {
    const x = loadHist(), today = dayKey(Date.now()), oldest = dayKey(Date.now() - (HIST_DAYS - 1) * 864e5);
    for (const b of HOSP) { const r = x.d[b.id] = x.d[b.id] || {}; r[today] = Math.max(r[today] || 0, b.patients); }
    for (const [id, r] of Object.entries(x.d)) {
      for (const k of Object.keys(r)) if (k < oldest) delete r[k];
      if (!Object.keys(r).length) delete x.d[id];
    }
    x.at = Date.now();
    try { localStorage.setItem(HIST_KEY, JSON.stringify(x)); } catch (e) { /* Speicher voll: Verlauf ist verzichtbar */ }
    for (const b of HOSP) {
      const vals = Object.values(x.d[b.id] || {});
      b.peak = Math.max(b.patients, ...vals); b.days = vals.length;
    }
  }
  const SAMPLE_MS = 30 * 60 * 1000;
  setInterval(() => {
    if (S.sample && !loading && Date.now() - loadHist().at > SAMPLE_MS) loadData(10 * 60 * 1000).catch(() => null);
  }, 5 * 60 * 1000);

  /* ------------------------------------------------------------------ *
   * Auswertung
   * ------------------------------------------------------------------ */
  function dist(a, b) {
    if (a.lat == null || b.lat == null) return Infinity;
    const R = 6371, rad = Math.PI / 180;
    const dLa = (b.lat - a.lat) * rad, dLo = (b.lng - a.lng) * rad;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  // Anteil je Fachrichtung: Einsatzliste als Grundwert (zählt wie 100 Patienten), dazu die gezählten Patienten
  function shares() {
    const n = (S.count && S.count.n) || {}, out = {};
    const base = DEPT_IDS.reduce((s, d) => s + DEPT[d].share, 0);
    const total = DEPT_IDS.reduce((s, d) => s + (n[d] || 0), 0);
    DEPT_IDS.forEach((d) => { out[d] = 100 * ((n[d] || 0) + 100 * DEPT[d].share / base) / (total + 100); });
    return out;
  }
  // Wie viele Großkrankenhäuser noch erlaubt sind (1 je 5 Krankenhäuser, eigene und Verband getrennt)
  function bigLeft(own) {
    const l = HOSP.filter((b) => b.own === own);
    return Math.floor(l.length / BIG_PER) - l.filter((b) => b.have[BIG] || b.bau[BIG]).length;
  }

  /*
   * Empfehlungen. Stufe 3 = hoch, 2 = mittel, 1 = niedrig, innerhalb der Stufe nach Nutzen je Credit.
   * Betten: nach Höchststand der letzten 14 Tage. Abteilungen: Bedarf x Zuschlag x Patienten,
   * weniger wert, wenn ein anderes Krankenhaus in der Nähe die Abteilung schon hat.
   */
  function recommend() {
    const sh = shares(), warn = S.warnFill / 100, out = [];
    const left = { true: bigLeft(true), false: bigLeft(false) };
    for (const b of HOSP) {
      const f = b.peak / b.beds;
      if (f >= warn) {
        const why = 'Höchststand ' + b.peak + ' von ' + b.beds + ' Betten (' + fmtPct(100 * f) + ')';
        const pr = f >= 0.9 ? 3 : 2;
        const add = (what, cost, extra) => out.push({ b, pr, kind: 'beds', what, cost, value: f, why: why + (extra ? '. ' + extra : '') });
        if (b.level < MAX_LEVEL) {
          // Ziel: Höchststand füllt höchstens 70 %. Ist es ganz voll, ist der echte Bedarf größer: dann 50 %.
          const goal = Math.ceil(b.peak / (f >= 1 ? 0.5 : 0.7));
          const n = Math.min(MAX_LEVEL - b.level, Math.max(1, goal - b.beds));
          add('Auf Stufe ' + (b.level + n) + ' ausbauen (+' + n + (n === 1 ? ' Bett)' : ' Betten)'), n * LEVEL_COST);
        } else if (b.bau[BIG]) {
          // Erweiterung läuft schon
        } else if (!b.have[BIG] && left[b.own] > 0) {
          add('Großkrankenhaus bauen (+10 Betten)', BIG_COST, 'Noch ' + left[b.own] + ' möglich');
        } else {
          const near = HOSP.filter((x) => x !== b && x.level < MAX_LEVEL).map((x) => ({ x, km: dist(b, x) })).sort((p, q) => p.km - q.km)[0];
          if (near && near.km <= 20) add('Entlasten: ' + near.x.name + ' ausbauen (' + fmt(near.km) + ' km entfernt, Stufe ' + near.x.level + ')', null, 'Selbst schon voll ausgebaut');
          else add('Weiteres Krankenhaus in der Nähe bauen', null, 'Selbst schon voll ausgebaut');
        }
      }
      for (const d of b.missing) {
        const D = DEPT[d];
        const others = HOSP.filter((x) => x !== b && x.have[d]).map((x) => dist(b, x));
        const km = others.length ? Math.min(...others) : Infinity;
        const needs = D.need != null && !b.have[D.need] && !b.bau[D.need] ? D.need : null;
        const gain = sh[d] * D.bonus / 100;                       // zusätzliche Credits im Schnitt je Patient, in %
        const value = gain * (b.peak + 1) * (0.5 + 0.5 * Math.min(1, km / 30)) / (D.cost / 10000);
        const basic = d === 0 || d === 1;
        out.push({
          b, kind: 'dept', dept: d, cost: D.cost, value,
          pr: basic ? 3 : b.peak > 0 && gain >= 0.5 ? 2 : 1,
          what: D.name + ' bauen',
          why: '+' + D.bonus + ' % Credits für ' + fmtPct(sh[d]) + ' der Patienten. '
            + (km === Infinity ? 'Gibt es noch in keinem Krankenhaus der Liste' : 'Nächste ' + D.name + ' ' + (km < 1 ? 'unter 1' : fmt(km)) + ' km entfernt')
            + (needs != null ? '. Braucht vorher ' + DEPT[needs].name : ''),
        });
      }
    }
    return out.sort((p, q) => q.pr - p.pr || (p.kind === q.kind ? 0 : p.kind === 'beds' ? -1 : 1) || q.value - p.value || p.b.name.localeCompare(q.b.name, 'de'));
  }

  /* ---------- Patienten nach Fachrichtung zählen (nur auf Knopfdruck) ---------- */
  let counting = '';
  async function countPatients() {
    if (counting) return;
    const list = HOSP.filter((b) => b.patients > 0), n = {};
    const byName = {};
    DEPT_IDS.forEach((d) => { byName[DEPT[d].name] = d; });
    let bad = 0, i = 0;
    for (const b of list) {
      counting = 'Zähle ' + (++i) + ' von ' + list.length + ' …';
      render(true);
      try {
        const r = await fetch('/buildings/' + b.id, { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        doc.querySelectorAll('tbody.patients tr').forEach((tr) => {
          const d = tr.cells[1] && byName[tr.cells[1].textContent.trim()];
          if (d != null) n[d] = (n[d] || 0) + 1;
        });
      } catch (e) { bad++; }
      await new Promise((ok) => setTimeout(ok, 150));   // Seiten nacheinander und mit Pause laden
    }
    counting = '';
    if (Object.keys(n).length) { S.count = { at: Date.now(), n, bad }; save(); }
    render(true);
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
  .lkh-theme{${VARS}}
  .lkh-theme.light{${VARS_LIGHT}}
  #lkh-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lkh-box{background:var(--bg);color:var(--fg);width:min(1400px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lkh-box *{box-sizing:border-box}
  #lkh-box,#lkh-box p,#lkh-box label,#lkh-box span,#lkh-box h3,#lkh-box h4,#lkh-box legend,#lkh-box td,#lkh-box th,#lkh-box li{color:var(--fg)}
  #lkh-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lkh-box header h3{margin:0;font-size:16px;flex:1}
  #lkh-box .muted{color:var(--fg2) !important}
  #lkh-box .ok{color:var(--ok) !important}
  #lkh-box .warn{color:var(--warn) !important}
  #lkh-box .err{color:var(--err) !important}
  #lkh-box .info{color:var(--info) !important}
  #lkh-box a{color:var(--link)}
  #lkh-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lkh-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lkh-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lkh-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lkh-bar:empty{display:none}
  #lkh-body{flex:1;overflow:auto;padding:0 14px 12px;overscroll-behavior:contain}
  .lkh-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lkh-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff !important}
  .lkh-btn:disabled{opacity:.5;cursor:default}
  .lkh-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lkh-box input[type=text],#lkh-box input[type=number],#lkh-box select,#lkh-box textarea{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lkh-box input[type=number]{width:64px}
  #lkh-box option{color:var(--in-fg);background:var(--in-bg)}
  #lkh-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center;cursor:pointer}
  .lkh-tbl{border-collapse:separate;border-spacing:0;font-size:12px;width:100%;margin-top:6px}
  .lkh-tbl th,.lkh-tbl td{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}
  .lkh-tbl th{position:sticky;top:0;background:var(--bg2);z-index:2;user-select:none;white-space:nowrap}
  .lkh-tbl th.s{cursor:pointer}
  .lkh-tbl th.sorted{color:var(--accent) !important}
  .lkh-tbl td.r,.lkh-tbl th.r{text-align:right;white-space:nowrap}
  .lkh-tbl tfoot td{background:var(--bg2);font-weight:600;border-top:2px solid var(--line);position:sticky;bottom:0}
  .lkh-chip{display:inline-block;border-radius:10px;padding:0 7px;margin:1px 3px 1px 0;background:var(--chip);font-size:11.5px;line-height:18px;white-space:nowrap;border:1px solid transparent}
  .lkh-chip.miss{border-color:var(--err);color:var(--err) !important}
  .lkh-chip.ext{border-color:var(--warn);color:var(--warn) !important}
  .lkh-chip.bau{border-color:var(--fg2);color:var(--fg2) !important;border-style:dashed}
  .lkh-chip.over{border-color:var(--info);color:var(--info) !important}
  #lkh-box fieldset{border:1px solid var(--line);border-radius:6px;margin:12px 0;padding:8px 12px}
  #lkh-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  .lkh-help{font-size:12px;margin:6px 0}
  .lkh-chip.have{border-color:var(--ok);color:var(--ok) !important}
  .lkh-bar{display:inline-block;width:90px;height:8px;border-radius:4px;background:var(--bg3);border:1px solid var(--line);overflow:hidden;vertical-align:middle;margin-right:6px}
  .lkh-bar i{display:block;height:100%;background:var(--ok)}
  .lkh-bar i.warn{background:var(--warn)}
  .lkh-bar i.err{background:var(--err)}
  .lkh-sum{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 4px}
  .lkh-sum div{border:1px solid var(--line);background:var(--bg2);border-radius:6px;padding:6px 12px}
  .lkh-sum b{font-size:17px;color:var(--fg)}
  #lkh-box footer{padding:6px 14px;border-top:1px solid var(--line);font-size:12px}
  `;

  let tab = 'list', search = '', sortDir = -1, scrollLock = null;
  function closeUI() {
    const ov = document.getElementById('lkh-overlay');
    if (ov) ov.remove();
    if (scrollLock) { document.documentElement.style.overflow = scrollLock.html; document.body.style.overflow = scrollLock.body; scrollLock = null; }
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (e.target && /INPUT|SELECT/.test(e.target.tagName)) { e.target.blur(); return; }
    closeUI();
  }
  const TABS = [['list', 'Krankenhäuser'], ['rec', 'Empfehlungen'], ['dept', 'Fachabteilungen'], ['settings', 'Einstellungen']];
  function openUI() {
    closeUI();
    if (!document.getElementById('lkh-style')) document.head.append(h('style', { id: 'lkh-style' }, CSS));
    const ov = h('div', { id: 'lkh-overlay', onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lkh-box', role: 'dialog', 'aria-label': 'Krankenhaus-Übersicht' },
        h('header', null,
          h('h3', null, 'Krankenhaus-Übersicht ', h('span', { class: 'muted', style: { fontSize: '12px', fontWeight: 'normal' } }, 'v' + VERSION)),
          h('span', { id: 'lkh-status', class: 'muted' }),
          h('button', { class: 'lkh-btn', title: 'Belegung neu vom Spiel holen', onclick: () => reload(0) }, 'Neu laden'),
          h('button', { class: 'lkh-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lkh-tabs' }, TABS.map(([k, l]) => h('button', { 'data-tab': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lkh-bar' }),
        h('div', { id: 'lkh-body' }),
        h('footer', { class: 'muted' }, 'Verband = Krankenhäuser, die dem Verband selbst gehören. Von einzelnen Mitgliedern freigegebene Krankenhäuser liefert das Spiel hier nicht.')));
    document.body.append(ov);
    scrollLock = { html: document.documentElement.style.overflow, body: document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onEsc, true);
    render();
    reload(60 * 1000);
  }
  function reload(maxAge) {
    const p = loadData(maxAge);
    renderStatus();
    p.then(() => render(true));
  }
  function renderStatus() {
    const st = document.getElementById('lkh-status');
    if (!st) return;
    const err = [ownError && 'Eigene: ' + ownError, allyError && 'Verband: ' + allyError].filter(Boolean).join(' · ');
    st.className = err ? 'err' : 'muted';
    st.textContent = loading ? 'lädt …' : err ? 'Fehler: ' + err : loadedAt ? 'Stand ' + loadedAt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  function render(keep) {
    const box = document.getElementById('lkh-box');
    if (!box) return;
    box.className = 'lkh-theme' + (S.theme === 'light' ? ' light' : '');
    box.querySelectorAll('#lkh-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const body = document.getElementById('lkh-body'), bar = document.getElementById('lkh-bar');
    const top = body.scrollTop;
    const typing = document.activeElement && document.activeElement.id === 'lkh-search' ? document.activeElement.selectionStart : null;
    renderStatus();
    body.innerHTML = ''; bar.innerHTML = '';
    if (tab === 'settings') renderSettings(body);
    else if (!HOSP) body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, loading ? 'Lade Krankenhäuser …' : 'Daten konnten nicht geladen werden.'));
    else if (tab === 'list') renderList(body, bar);
    else if (tab === 'rec') renderRec(body, bar);
    else renderDept(body, bar);
    if (keep) body.scrollTop = top;
    const s = document.getElementById('lkh-search');
    if (typing != null && s) { s.focus(); s.setSelectionRange(typing, typing); }
  }

  const link = (b) => h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener' }, b.name);
  const ownerText = (b) => (b.own ? 'Eigenes' : 'Verband');
  function scopeSelect() {
    const s = h('select', { 'aria-label': 'Eigentümer', onchange: () => { S.scope = s.value; save(); render(); } },
      [['all', 'Eigene und Verband'], ['own', 'Nur eigene'], ['ally', 'Nur Verband']].map(([v, l]) => h('option', { value: v, selected: S.scope === v }, l)));
    return s;
  }
  function searchBox() {
    const i = h('input', { id: 'lkh-search', type: 'text', placeholder: 'Name suchen …', value: search, oninput: () => { search = i.value; render(true); } });
    return i;
  }
  function check(key, label) {
    const c = h('input', { type: 'checkbox', checked: S[key], onchange: () => { S[key] = c.checked; save(); render(); } });
    return h('label', null, c, label);
  }
  const inScope = (b) => (S.scope === 'all' || (S.scope === 'own') === b.own) && b.name.toLowerCase().includes(search.trim().toLowerCase());
  const level = (f) => (f >= 0.9 ? 'err' : f >= S.warnFill / 100 ? 'warn' : '');
  const fillBar = (f) => h('span', { class: 'lkh-bar' }, h('i', { class: level(f), style: { width: Math.min(100, Math.round(100 * f)) + '%' } }));

  function deptChips(b) {
    return DEPT_IDS.map((d) => {
      const D = DEPT[d];
      if (b.have[d]) return h('span', { class: 'lkh-chip have', title: D.name + ': vorhanden' }, D.short);
      if (b.bau[d]) return h('span', { class: 'lkh-chip bau', title: D.name + ': im Bau' + (b.bau[d] !== true ? ', fertig ' + fmtWhen(b.bau[d]) : '') }, D.short + ' …');
      return h('span', { class: 'lkh-chip miss', title: D.name + ': fehlt (' + fmtCr(D.cost) + ')' }, D.short);
    });
  }

  const SORT = {
    name: (b) => b.name.toLowerCase(), own: (b) => (b.own ? 0 : 1), free: (b) => b.free, fill: (b) => b.fill, peak: (b) => b.peak / b.beds,
    beds: (b) => b.beds, miss: (b) => b.missing.length,
  };
  function renderList(body, bar) {
    bar.append(scopeSelect(), searchBox(), check('onlyFree', 'nur mit freien Betten'), check('onlyGaps', 'nur mit fehlenden Abteilungen'));
    const list = HOSP.filter((b) => inScope(b) && (!S.onlyFree || b.free > 0) && (!S.onlyGaps || b.missing.length));
    const key = SORT[S.sort] || SORT.fill;
    list.sort((p, q) => { const x = key(p), y = key(q); return (x < y ? -1 : x > y ? 1 : 0) * sortDir || p.name.localeCompare(q.name, 'de'); });
    const sum = (l, f) => l.reduce((s, b) => s + f(b), 0);
    const card = (label, l) => h('div', null, h('span', { class: 'muted' }, label + ' (' + l.length + ')'), h('br'), h('b', null, fmt(sum(l, (b) => b.free))), ' von ' + fmt(sum(l, (b) => b.beds)) + ' Betten frei');
    const own = HOSP.filter((b) => b.own), ally = HOSP.filter((b) => !b.own);
    body.append(h('div', { class: 'lkh-sum' }, card('Eigene', own), card('Verband', ally)));
    const th = (k, l, cls, title) => h('th', { class: 's ' + (cls || '') + (S.sort === k ? ' sorted' : ''), title, onclick: () => {
      if (S.sort === k) sortDir = -sortDir; else { S.sort = k; sortDir = k === 'name' || k === 'own' ? 1 : -1; save(); }
      render(true);
    } }, l + (S.sort === k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''));
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, th('name', 'Krankenhaus'), th('own', 'Gehört'), th('free', 'Frei', 'r'), th('fill', 'Belegt'), th('peak', 'Höchststand', '', 'Höchste gemessene Belegung der letzten ' + HIST_DAYS + ' Tage'),
        th('beds', 'Stufe', 'r'), th('miss', 'Fachabteilungen'))),
      h('tbody', null, list.map((b) => h('tr', { class: 'row' },
        h('td', null, link(b), b.have[BIG] && h('span', { class: 'lkh-chip', style: { marginLeft: '6px' }, title: '10 Betten mehr' }, 'Groß')),
        h('td', null, ownerText(b), b.own && h('span', { class: 'muted' }, b.shared ? ', für Verband frei (' + (b.pct || 0) + ' %)' : ', nicht freigegeben')),
        h('td', { class: 'r' }, h('b', { class: b.free ? 'ok' : 'err' }, b.free)),
        h('td', { style: { whiteSpace: 'nowrap' } }, fillBar(b.fill), b.patients + ' / ' + b.beds),
        h('td', { class: level(b.peak / b.beds), style: { whiteSpace: 'nowrap' } }, b.peak + ' (' + fmtPct(100 * b.peak / b.beds) + ')'),
        h('td', { class: 'r' }, b.level + ' / ' + MAX_LEVEL),
        h('td', null, deptChips(b)))))));
    if (!list.length) body.append(h('p', { class: 'muted' }, 'Kein Krankenhaus passt zu diesen Filtern.'));
    body.append(h('p', { class: 'muted lkh-help' }, '„Belegt“ zählt wie im Spiel auch Patienten, die noch unterwegs sind. Grün = vorhanden, rot = fehlt, gestrichelt = im Bau.'));
  }

  const PRIO = { 3: ['hoch', 'err'], 2: ['mittel', 'warn'], 1: ['niedrig', 'muted'] };
  function renderRec(body, bar) {
    bar.append(scopeSelect(), searchBox());
    const list = recommend().filter((r) => inScope(r.b));
    const cost = list.reduce((s, r) => s + (r.cost || 0), 0);
    const days = Math.max(0, ...HOSP.map((b) => b.days || 0));
    body.append(h('p', { class: 'muted lkh-help' },
      'Zuerst Krankenhäuser, die voll laufen, dann Abteilungen, die für ihren Preis am meisten bringen. Grundlage ist der Höchststand aus ' + days + (days === 1 ? ' Tag' : ' Tagen') + ' Messung, das wird mit der Zeit genauer. Ausbauten beim Verband zahlt die Verbandskasse und du brauchst dort die Rechte dafür.'));
    if (!list.length) { body.append(h('p', { class: 'ok' }, 'Hier fehlt nichts.')); return; }
    const SHOW = 60;
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, h('th', null, 'Priorität'), h('th', null, 'Krankenhaus'), h('th', null, 'Gehört'), h('th', null, 'Ausbau'), h('th', { class: 'r' }, 'Kosten'), h('th', null, 'Warum'))),
      h('tbody', null, list.slice(0, SHOW).map((r) => h('tr', { class: 'row' },
        h('td', { class: PRIO[r.pr][1] }, PRIO[r.pr][0]), h('td', null, link(r.b)), h('td', null, ownerText(r.b)),
        h('td', null, h('b', null, r.what)), h('td', { class: 'r' }, r.cost == null ? '–' : fmtCr(r.cost)), h('td', { class: 'muted' }, r.why)))),
      h('tfoot', null, h('tr', null, h('td', { colspan: 4 }, 'Alle ' + list.length + ' Empfehlungen zusammen'), h('td', { class: 'r' }, fmtCr(cost)), h('td')))));
    if (list.length > SHOW) body.append(h('p', { class: 'muted' }, 'Gezeigt werden die ersten ' + SHOW + '. Mit den Filtern oben eingrenzen.'));
  }

  function renderDept(body, bar) {
    const sh = shares(), own = HOSP.filter((b) => b.own), ally = HOSP.filter((b) => !b.own);
    bar.append(h('button', { class: 'lkh-btn', disabled: !!counting, title: 'Öffnet im Hintergrund nacheinander die Seiten der belegten Krankenhäuser', onclick: countPatients }, counting || 'Patienten zählen'),
      h('span', { class: 'muted' }, S.count
        ? fmt(Object.values(S.count.n).reduce((s, x) => s + x, 0)) + ' Patienten gezählt, ' + fmtWhen(S.count.at) + (S.count.bad ? ' (' + S.count.bad + ' Seiten nicht lesbar)' : '')
        : 'Der Bedarf kommt bisher nur aus der Einsatzliste. Zählen macht ihn genauer.'));
    const cell = (l, d) => {
      const n = l.filter((b) => b.have[d]).length, bau = l.filter((b) => !b.have[d] && b.bau[d]).length;
      return h('td', { class: n === l.length ? 'ok' : '' }, n + ' von ' + l.length + (bau ? ' (+' + bau + ' im Bau)' : ''));
    };
    const miss = (l, d) => l.filter((b) => b.missing.includes(d)).length;
    const costTd = (l, d) => { const n = miss(l, d); return h('td', { class: 'r' }, n ? fmtCr(n * DEPT[d].cost) : '–'); };
    const total = (l) => DEPT_IDS.reduce((s, d) => s + miss(l, d) * DEPT[d].cost, 0);
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, h('th', null, 'Abteilung'), h('th', { class: 'r' }, 'Bedarf'), h('th', { class: 'r' }, 'Zuschlag'), h('th', null, 'Eigene'), h('th', { class: 'r' }, 'Rest kostet'), h('th', null, 'Verband'), h('th', { class: 'r' }, 'Rest kostet'))),
      h('tbody', null, DEPT_IDS.map((d) => h('tr', { class: 'row' },
        h('td', null, DEPT[d].name, h('span', { class: 'muted' }, ' (' + DEPT[d].short + ')')), h('td', { class: 'r' }, fmtPct(sh[d])), h('td', { class: 'r' }, '+' + DEPT[d].bonus + ' %'),
        cell(own, d), costTd(own, d), cell(ally, d), costTd(ally, d)))),
      h('tfoot', null, h('tr', null, h('td', { colspan: 4 }, 'Alles vervollständigen'), h('td', { class: 'r' }, fmtCr(total(own))), h('td'), h('td', { class: 'r' }, fmtCr(total(ally)))))));
    const big = (l, isOwn) => l.filter((b) => b.have[BIG] || b.bau[BIG]).length + ' von ' + Math.floor(l.length / BIG_PER) + ' möglichen' + (bigLeft(isOwn) > 0 ? '' : ' (Grenze erreicht)');
    body.append(h('p', { class: 'lkh-help' }, 'Großkrankenhäuser: eigene ' + big(own, true) + ', Verband ' + big(ally, false) + '. Je 5 Krankenhäuser ist eines erlaubt, es bringt 10 Betten für ' + fmtCr(BIG_COST) + '.'),
      h('p', { class: 'muted lkh-help' }, 'Bedarf = geschätzter Anteil der Patienten, die diese Fachrichtung brauchen. Eine passende Abteilung bringt den Zuschlag und verkürzt die Behandlung um 25 %.'));
  }

  function renderSettings(body) {
    const theme = h('select', { onchange: () => { S.theme = theme.value; save(); render(); } }, [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: S.theme === v }, l)));
    const warn = h('input', { type: 'number', min: 30, max: 100, value: S.warnFill, onchange: () => { S.warnFill = Math.min(100, Math.max(30, Number(warn.value) || DEFAULTS.warnFill)); warn.value = S.warnFill; save(); } });
    body.append(h('fieldset', null, h('legend', null, 'Empfehlungen'), h('label', null, 'Mehr Betten empfehlen ab ', warn, ' % Belegung im Höchststand')),
      h('fieldset', null, h('legend', null, 'Verlauf'), check('sample', 'Belegung alle 30 Minuten mitschreiben, solange das Spiel offen ist'),
        h('p', { class: 'muted lkh-help' }, 'Das sind zwei Abfragen je Messung. Ohne Mitschreiben zählt nur die Belegung beim Öffnen dieses Fensters. Gespeichert wird der Höchststand je Tag für ' + HIST_DAYS + ' Tage.')),
      h('fieldset', null, h('legend', null, 'Farbschema'), theme));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lkh-nav')) return;
    const item = () => h('li', { id: 'lkh-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-plus-sign', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Krankenhaus-Übersicht'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lap-nav') || document.getElementById('lpu-nav') || document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lkh-float')) {
      document.body.append(h('button', { id: 'lkh-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '108px', zIndex: 9999 }, onclick: () => openUI() }, 'Krankenhäuser'));
    }
  }
  addProfileEntry();

  window.__lssKrankenhaus = { open: openUI, VERSION, load: loadData, hospitals: () => HOSP, recommend: () => (HOSP ? recommend() : []) };
})();
    } }),
    /* ===== Modul: Statistik 0.8.0 (lss-statistik/LSS-Statistik.user.js) ===== */
    Object.assign({"id":"statistik","name":"Statistik","version":"0.8.0","description":"Führt dauerhaft Statistik über Credits, Einsätze je Typ, Patienten und Fahrzeuge (Alarmierungen, Kilometer), auch über die 7 Tage hinaus, die das Spiel speichert. Liest nur, handelt nie selbst.","storeKeys":["lssStatistik.v1"],"themeKey":"lssStatistik.v1","launchIds":["lst-nav","lst-float"],"hook":"__lssStatistik","menuVisible":true,"tabUrl":"/credits/daily#lss-statistik","source":"lss-statistik/LSS-Statistik.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.8.0';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Alle paar Minuten ruft es die Tagesübersicht der
   * Credits (/credits/daily) und den Kontostand (/api/userinfo) ab, stündlich dazu
   * Fahrzeuge und Kilometer. Alarmierungen zählt es aus den Funkmeldungen, die das Spiel
   * ohnehin an die Hauptseite schickt. Es klickt und ändert nichts im Spiel.
   */

  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Statistik legt
  const TAB_URL = '/credits/daily#lss-statistik';
  const TAB = location.pathname + location.hash === TAB_URL;
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssStatistik.v1';
  const DEFAULTS = {
    theme: 'dark',
    everyMin: 15,       // Credits alle X Minuten abfragen
    vehicles: true,     // Fahrzeuge und Kilometer stündlich abfragen
    period: '7',
    from: '', to: '',   // eigener Zeitraum
    measure: 'plus',    // Diagramm in der Übersicht
    topN: 10,           // Fahrzeuge je Typ in der aufgeklappten Liste
    group: 'auto',      // Tag / Woche / Monat
    best: '3',          // Bestenliste: letzte X Monate oder 'all'
  };
  const BEST_PERIODS = [['1', 'Letzter Monat bis heute'], ['3', 'Letzte 3 Monate'], ['6', 'Letzte 6 Monate'], ['12', 'Letzte 12 Monate'], ['all', 'Alles']];
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
    s.everyMin = clampMin(s.everyMin);
    s.topN = [5, 10, 25, 50].includes(+s.topN) ? +s.topN : DEFAULTS.topN;
    s.best = BEST_PERIODS.some((x) => x[0] === s.best) ? s.best : DEFAULTS.best;
    return s;
  }
  function clampMin(v) { return Math.min(240, Math.max(5, Math.round(+v) || DEFAULTS.everyMin)); }
  const S = loadSettings();
  const saveSettings = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
  // Einstellungen, die in einem anderen Tab geändert wurden, gelten hier sofort mit
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE_KEY) return;
    const n = loadSettings();
    S.everyMin = n.everyMin; S.vehicles = n.vehicles; S.theme = n.theme;
  });
  const VEH_EVERY = 60 * 60e3;
  const BACK_DAYS = 7;   // so weit zeigt das Spiel die Tagesübersicht rückwirkend

  const TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};
  const typeName = (t) => TYPES[t] || 'Fahrzeugtyp ' + t;

  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ---------- Datum (Tage als 'JJJJ-MM-TT') ---------- */
  const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayKey = () => berlin.format(new Date());
  const utcKey = () => new Date().toISOString().slice(0, 10);
  const addDays = (k, n) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const isDay = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && !isNaN(Date.parse(k));
  const fmtDay = (k) => k.slice(8, 10) + '.' + k.slice(5, 7) + '.' + k.slice(0, 4);
  function rangeDays(a, b) { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; }

  /* ---------- Speicher: IndexedDB (Cookies und localStorage wären zu klein) ----------
   * days  { d, at, final, rows: [[Beschreibung, Credits gesamt, Anzahl]] }   Tagesübersicht
   * veh   { d, n: { Typ: Anzahl }, km: { FahrzeugID: km }, al: { FahrzeugID: Alarmierungen }, est }
   * snaps { t, cur, total, rank }                                             Kontostand
   * meta  einzelne Werte unter festem Namen
   */
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, fail) => {
        const r = indexedDB.open('lssStatistik', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('days', { keyPath: 'd' });
          r.result.createObjectStore('veh', { keyPath: 'd' });
          r.result.createObjectStore('snaps', { keyPath: 't' });
          r.result.createObjectStore('meta');
        };
        r.onsuccess = () => {
          // Löscht der Browser die Daten bei offenem Spiel, beim nächsten Zugriff neu öffnen
          r.result.onclose = () => { dbp = null; };
          r.result.onversionchange = () => { r.result.close(); dbp = null; };
          ok(r.result);
        };
        r.onerror = () => fail(r.error || new Error('Speicher nicht verfügbar'));
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  // fn(tx) läuft in einer Transaktion. Was fn zurückgibt (Anfrage oder Wert), ist das Ergebnis.
  async function tx(stores, mode, fn) {
    const d = await db();
    return new Promise((ok, fail) => {
      const t = d.transaction(stores, mode);
      const r = fn(t);
      t.oncomplete = () => ok(r instanceof IDBRequest ? r.result : r);
      t.onerror = t.onabort = () => fail(t.error || new Error('Speichern fehlgeschlagen'));
    });
  }
  const getOne = (s, k) => tx([s], 'readonly', (t) => t.objectStore(s).get(k));
  const getAll = (s, a, b) => tx([s], 'readonly', (t) => t.objectStore(s).getAll(a == null ? null : IDBKeyRange.bound(a, b)));
  const getMeta = (k) => getOne('meta', k);
  const putMeta = (k, v) => tx(['meta'], 'readwrite', (t) => { t.objectStore('meta').put(v, k); });
  // Datensatz lesen, ändern und schreiben in einem Zug, damit sich zwei Tabs nicht überschreiben
  function change(store, key, fn) {
    const r = store.get(key);
    r.onsuccess = () => { const v = fn(r.result); if (v) store.put(v); };
  }
  const newVeh = (d) => ({ d, n: {}, km: {}, al: {} });

  /* ---------- Credits: Tagesübersicht lesen ---------- */
  function parseNum(t) {
    const m = String(t || '').replace(/[\u2212\u2013]/g, '-').match(/-?\s*\d[\d.,\s\u00a0]*/);
    return m ? parseInt(m[0].replace(/[^\d-]/g, ''), 10) || 0 : 0;
  }
  // Steht das Datum in der Überschrift, gilt das. near: erwarteter Tag, nur ±1 wird geglaubt.
  function headDate(doc, near) {
    for (const el of doc.querySelectorAll('.page-header, h1, h2, h3')) {
      const t = el.textContent;
      const a = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/), b = t.match(/(\d{4})-(\d\d)-(\d\d)/);
      const k = a ? a[3] + '-' + a[2].padStart(2, '0') + '-' + a[1].padStart(2, '0') : b ? b[0] : '';
      if (isDay(k) && Math.abs(dayDiff(k, near)) <= 1) return k;
    }
    return null;
  }
  function parseDaily(html, near) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('#daily_table');
    if (!table) throw new Error('Tagesübersicht nicht gefunden (nicht eingeloggt oder Seite geändert)');
    const sum = new Map();
    for (const tr of table.querySelectorAll('tbody tr')) {
      const c = tr.children;
      if (c.length < 4) continue;
      const desc = c[3].textContent.replace(/\s+/g, ' ').trim();
      if (!desc) continue;
      const e = sum.get(desc) || [desc, 0, 0];
      e[1] += parseNum(c[0].textContent);
      e[2] += parseNum(c[2].textContent);
      sum.set(desc, e);
    }
    return { date: headDate(doc, near), rows: [...sum.values()] };
  }
  const countOf = (rows) => rows.reduce((s, r) => s + r[2], 0);

  async function fetchDaily(page) {
    const today = todayKey(), utc = utcKey();
    const r = await fetch('/credits/daily?page=' + page, { credentials: 'include' });
    if (!r.ok) throw new Error('Tagesübersicht: HTTP ' + r.status);
    const html = await r.text();
    if (todayKey() !== today || utcKey() !== utc) return null;   // Tageswechsel während der Abfrage
    const p = parseDaily(html, addDays(today, page));
    // Ohne Datum auf der Seite ist kurz nach Mitternacht unklar, welcher Tag gemeint ist
    if (!p.date && today !== utc) return null;
    const d = p.date || addDays(today, page);
    return { d, at: Date.now(), final: d < (utc < today ? utc : today), rows: p.rows };
  }
  // Die Zahlen eines Tages wachsen nur. Ein kleinerer Stand gehört nicht zu diesem Tag.
  function mergeDay(old, neu) {
    if (!old) return neu;
    const a = countOf(old.rows), b = countOf(neu.rows);
    if (b < a) return old;
    if (b === a && old.final && !neu.final) return old;
    return neu;
  }
  const putDay = (rec) => tx(['days'], 'readwrite', (t) => change(t.objectStore('days'), rec.d, (old) => mergeDay(old, rec)));

  async function syncCredits() {
    const cur = await fetchDaily(0);
    if (!cur) return;
    await putDay(cur);
    const curRows = JSON.stringify(cur.rows);
    // Tage, die noch nicht abgeschlossen gespeichert sind, nachholen
    for (let p = -1; p >= -BACK_DAYS; p--) {
      const old = await getOne('days', addDays(cur.d, p));
      if (old && old.final) continue;
      await sleep(400);
      const rec = await fetchDaily(p);
      if (!rec || rec.d === cur.d) continue;
      if (rec.rows.length && JSON.stringify(rec.rows) === curRows) continue;   // Spiel zeigt statt des alten Tages wieder heute
      await putDay(rec);
    }
  }

  async function syncAccount() {
    const load = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    const u = await load('/api/userinfo').catch(() => load('/api/credits'));
    if (typeof u.credits_user_current !== 'number') throw new Error('Kontostand nicht lesbar');
    const now = Date.now();
    await tx(['snaps'], 'readwrite', (t) => { t.objectStore('snaps').put({ t: now, cur: u.credits_user_current, total: u.credits_user_total, rank: u.user_toplist_position }); });
    // Älter als 30 Tage: nur den letzten Stand je Tag behalten
    if (await getMeta('thinned') !== todayKey()) {
      const old = await getAll('snaps', 0, now - 30 * 864e5);
      const last = {};
      for (const s of old) last[berlin.format(new Date(s.t))] = s.t;
      const keep = new Set(Object.values(last));
      await tx(['snaps', 'meta'], 'readwrite', (t) => {
        for (const s of old) if (!keep.has(s.t)) t.objectStore('snaps').delete(s.t);
        t.objectStore('meta').put(todayKey(), 'thinned');
      });
    }
  }

  // Namen aller Einsätze, um eigene Einsätze in der Tagesübersicht zu erkennen
  let missionNames = new Set();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  async function syncMissions() {
    let m = await getMeta('missions');
    if (!m || Date.now() - m.at > 7 * 864e5) {
      const r = await fetch('/einsaetze.json', { credentials: 'include' });
      if (r.ok) {
        const names = [...new Set((await r.json()).map((x) => norm(String(x.name || ''))).filter(Boolean))];
        if (names.length) { m = { at: Date.now(), names }; await putMeta('missions', m); }
      }
    }
    if (m) missionNames = new Set(m.names);
  }

  /* ---------- Fahrzeuge ---------- */
  async function syncVehicles() {
    const last = (await getMeta('vehAt')) || 0;
    if (Date.now() - last < VEH_EVERY - 60e3) return;
    await putMeta('vehAt', Date.now());
    const list = await lssJson('/api/vehicles', { maxAge: VEH_EVERY });
    const n = {}, seen = {};
    for (const v of list) {
      n[v.vehicle_type] = (n[v.vehicle_type] || 0) + 1;
      seen[v.id] = [v.vehicle_type, v.caption];
    }
    const today = todayKey();
    await tx(['veh', 'meta'], 'readwrite', (t) => {
      change(t.objectStore('veh'), today, (o) => Object.assign(o || newVeh(today), { n }));
      // verkaufte Fahrzeuge bleiben bekannt, damit ihre alten Zahlen einen Namen haben
      const m = t.objectStore('meta'), r = m.get('vmap');
      r.onsuccess = () => m.put(Object.assign(r.result || {}, seen), 'vmap');
      m.put(list.length, 'fleet');
    });
    const res = await fetch('/api/v1/vehicle_distances.json', { credentials: 'include' });
    if (!res.ok) throw new Error('Kilometer: HTTP ' + res.status);
    const dist = await res.json();
    await addDistances(Array.isArray(dist) ? dist : dist.result || [], today);
  }
  // Das Spiel liefert Kilometer als Gesamtstand. Gespeichert wird der Zuwachs seit dem letzten Stand.
  function addDistances(list, today) {
    const km = {};
    for (const x of list) if (x && x.vehicle_id != null) km[x.vehicle_id] = [+x.distance_km || 0, +x.distance_km_30d || 0];
    if (!Object.keys(km).length) return Promise.resolve();
    return tx(['veh', 'meta'], 'readwrite', (t) => {
      const m = t.objectStore('meta'), r = m.get('dist');
      r.onsuccess = () => {
        const old = r.result;
        m.put({ at: Date.now(), d: today, km }, 'dist');
        if (!old) return;
        const plus = {};
        for (const id in km) { const x = km[id][0] - (old.km[id] ? old.km[id][0] : 0); if (x > 0.005) plus[id] = x; }
        // War das Spiel mehrere Tage zu, wird der Zuwachs gleichmäßig auf diese Tage verteilt
        const gap = dayDiff(old.d, today);
        const days = gap > 1 ? rangeDays(addDays(old.d, 1), today) : [today];
        for (const d of days) {
          change(t.objectStore('veh'), d, (o) => {
            o = o || newVeh(d);
            for (const id in plus) o.km[id] = Math.round(((o.km[id] || 0) + plus[id] / days.length) * 1000) / 1000;
            if (days.length > 1) o.est = true;
            return o;
          });
        }
      };
    });
  }

  // Alarmierungen: Jeder Wechsel in Status 3 (auf Anfahrt) zählt einmal
  const fms = {};
  let alarms = {};   // Tag -> { FahrzeugID: Anzahl }, noch nicht gespeichert
  let leader = false;
  function onRadio(m) {
    if (!leader || !m || m.type !== 'vehicle_fms' || String(m.user_id) !== String(window.user_id)) return;
    const st = +m.fms_real;
    if (st === 3 && fms[m.id] !== 3) {
      const d = todayKey();
      const a = alarms[d] || (alarms[d] = {});
      a[m.id] = (a[m.id] || 0) + 1;
    }
    fms[m.id] = st;
  }
  function hookRadio(tries) {
    const orig = window.radioMessage;
    if (typeof orig !== 'function') { if (tries < 30) setTimeout(() => hookRadio(tries + 1), 1000); return; }
    window.radioMessage = function (m) {
      try { onRadio(m); } catch (e) { console.warn('[Statistik] Funkmeldung:', e); }
      return orig.apply(this, arguments);
    };
  }
  async function flushAlarms() {
    const a = alarms;
    if (!Object.keys(a).length) return;
    alarms = {};
    try {
      await tx(['veh', 'meta'], 'readwrite', (t) => {
        for (const d in a) {
          change(t.objectStore('veh'), d, (o) => {
            o = o || newVeh(d);
            for (const id in a[d]) o.al[id] = (o.al[id] || 0) + a[d][id];
            return o;
          });
        }
        const m = t.objectStore('meta'), r = m.get('alarmSince');
        r.onsuccess = () => { if (!r.result) m.put(Object.keys(a).sort()[0], 'alarmSince'); };
      });
    } catch (e) {
      for (const d in a) { const b = alarms[d] || (alarms[d] = {}); for (const id in a[d]) b[id] = (b[id] || 0) + a[d][id]; }
      console.warn('[Statistik] Alarmierungen speichern:', e);
    }
  }

  /* ---------- Automatische Sicherung ----------
   * Das kleine Zusatzskript „LSS Sicherung“ bewahrt eine Kopie im Speicher von Tampermonkey
   * auf. Der übersteht das Löschen von Cookies und Websitedaten. Ohne das Zusatzskript passiert hier nichts.
   * Gesichert wird je Monat ein Paket. Vor jedem Schreiben wird die Sicherung mit den Daten im Browser
   * zusammengeführt, ein leerer oder älterer Stand kann einen volleren also nie überschreiben.
   */
  const BACKUP_URL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js';
  const BACKUP_EVERY = 30 * 60e3;
  const backup = { on: null, at: 0, error: null };   // on: null = noch nicht geprüft
  let askId = 0;
  function ask(op, key, value, wait) {
    return new Promise((ok, fail) => {
      const id = VERSION + '-' + Date.now() + '-' + (++askId);
      const done = (fn, x) => { clearTimeout(timer); document.removeEventListener('lss-sicherung:antwort', on); fn(x); };
      const on = (e) => {
        let a;
        try { a = JSON.parse(e.detail); } catch (err) { return; }
        if (a.id === id) { if (a.ok) done(ok, a.value); else done(fail, new Error(a.error)); }
      };
      const timer = setTimeout(() => done(fail, new Error('Sicherungs-Skript antwortet nicht')), wait || 10000);
      document.addEventListener('lss-sicherung:antwort', on);
      document.dispatchEvent(new CustomEvent('lss-sicherung:frage', { detail: JSON.stringify({ id, op, key, value }) }));
    });
  }
  const askJson = async (key) => { const t = await ask('get', 'statistik:' + key); return t ? JSON.parse(t) : null; };
  async function monthCounts() {
    const [d, v] = await tx(['days', 'veh'], 'readonly', (t) => {
      const out = [[], []];
      ['days', 'veh'].forEach((s, i) => { const r = t.objectStore(s).getAllKeys(); r.onsuccess = () => { out[i] = r.result; }; });
      return out;
    });
    const m = {};
    [d, v].forEach((list, i) => list.forEach((k) => { const c = m[k.slice(0, 7)] || (m[k.slice(0, 7)] = [0, 0]); c[i]++; }));
    return m;
  }
  async function runBackup() {
    backup.on = await ask('ping', null, null, 1500).then(() => true, () => false);
    if (!backup.on) return;
    try {
      let index = (await askJson('index')) || { at: 0, months: {} };
      // Wer die Statistik absichtlich gelöscht hat, bekommt sie nicht aus der Sicherung zurück
      const wiped = (await getMeta('deletedAt')) || 0;
      if (index.at && wiped > index.at) { await ask('clear', 'statistik:alles'); index = { at: 0, months: {} }; }
      const today = todayKey(), cur = today.slice(0, 7), last = addDays(cur + '-01', -1).slice(0, 7);
      const live = (m) => m === cur || m === last;   // ältere Monate ändern sich nicht mehr
      const old = {};
      let have = await monthCounts(), restored = false;
      const rest = index.at ? await askJson('rest') : null;
      for (const m of Object.keys(index.months)) {
        const h0 = have[m] || [0, 0], b = index.months[m];
        if (!live(m) && h0[0] >= b[0] && h0[1] >= b[1]) continue;
        const text = await ask('get', 'statistik:monat:' + m);
        if (!text) continue;
        old[m] = text;
        if (h0[0] < b[0] || h0[1] < b[1]) restored = true;
        await importData(JSON.parse(text));
      }
      if (rest) {
        await importData({ days: [], vmap: rest.vmap, alarmSince: rest.alarmSince });
        const d = rest.dist;
        if (isObj(d) && isDay(d.d) && isObj(d.km)) await tx(['meta'], 'readwrite', (t) => { const s = t.objectStore('meta'), r = s.get('dist'); r.onsuccess = () => { if (!r.result) s.put(d, 'dist'); }; });
      }
      // Ab hier enthält der Browser alles, was in der Sicherung stand
      have = await monthCounts();
      for (const m of Object.keys(have)) {
        const b = index.months[m];
        if (!live(m) && b && b[0] === have[m][0] && b[1] === have[m][1]) continue;
        const from = m + '-01', to = m + '-31', next = addDays(addDays(from, 31).slice(0, 7) + '-01', 0);
        const [days, veh, snaps] = await Promise.all([getAll('days', from, to), getAll('veh', from, to), getAll('snaps', Date.parse(from + 'T00:00:00'), Date.parse(next + 'T00:00:00') - 1)]);
        const text = JSON.stringify({ days, veh, snaps });
        if (text !== old[m]) await ask('set', 'statistik:monat:' + m, text);
      }
      if (Object.keys(have).length) {
        const [vmap, alarmSince, dist] = await Promise.all(['vmap', 'alarmSince', 'dist'].map(getMeta));
        await ask('set', 'statistik:rest', JSON.stringify({ vmap, alarmSince, dist }));
        await ask('set', 'statistik:index', JSON.stringify({ at: Date.now(), months: have }));
        backup.at = Date.now();
      }
      backup.error = null;
      if (restored) { backup.restored = true; if (isOpen()) render(true); }
    } catch (e) { backup.error = e.message || String(e); console.warn('[Statistik] Sicherung:', e); }
  }

  /* ---------- Ablauf ---------- */
  const locked = (name, fn) => (navigator.locks ? navigator.locks.request(name, fn) : fn());
  let busy = null, ran = false;
  function sync(manual) {
    if (busy) return busy;
    busy = locked('lssStatistik.sync', async () => {
      if (backup.on == null) await runBackup();   // erst wiederherstellen, dann Neues sammeln
      const at = (await getMeta('syncAt')) || 0;
      if (!manual && Date.now() - at < S.everyMin * 60e3 - 5e3) return;
      ran = true;
      await putMeta('syncAt', Date.now());
      const errors = [];
      const steps = [['Einsatzliste', syncMissions], ['Credits', syncCredits], ['Kontostand', syncAccount]];
      if (S.vehicles) steps.push(['Fahrzeuge', syncVehicles]);
      for (const [name, fn] of steps) {
        try { await fn(); } catch (e) { errors.push(name + ': ' + (e.message || e)); console.warn('[Statistik] ' + name + ':', e); }
      }
      await putMeta('lastErrors', errors);
      await putMeta('doneAt', Date.now());
      if (manual || Date.now() - backup.at > BACKUP_EVERY) { await flushAlarms(); await runBackup(); }
    }).catch((e) => console.warn('[Statistik]', e)).finally(() => { busy = null; if (isOpen()) { if (ran) render(true); else renderStatus(); } ran = false; });
    if (isOpen()) renderStatus();
    return busy;
  }
  // Bei mehreren offenen Tabs sammelt nur einer. Schließt man ihn, übernimmt der nächste.
  function lead() {
    leader = true;
    setTimeout(() => sync(), 6000);
    setInterval(flushAlarms, 20e3);
    window.addEventListener('pagehide', flushAlarms);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushAlarms(); });
  }
  // Jede Minute: fällige Abfrage starten oder zeigen, was ein anderer Tab inzwischen geholt hat.
  // Der Statistik-Tab fragt auch ab, wenn das Spiel zu ist. Ob etwas fällig ist, steht im gemeinsamen
  // Speicher, zwei Tabs fragen also nie doppelt. Alarmierungen zählt nur ein Tab mit dem Spiel.
  async function tick() {
    if (leader || TAB) await sync();
    if (isOpen() && view && !busy && (await getMeta('doneAt')) !== view.meta.doneAt) render(true);
  }
  setTimeout(() => locked('lssStatistik.sync', () => (backup.on == null ? runBackup() : null)).catch((e) => console.warn('[Statistik] Sicherung:', e)), 300);
  setInterval(() => tick().catch(() => {}), 60e3);
  if (!TAB) hookRadio(0);
  if (TAB) setTimeout(() => sync(), 1000);   // hier kommen keine Funkmeldungen an: nicht als Sammler anmelden
  else if (navigator.locks) navigator.locks.request('lssStatistik.sammeln', () => { lead(); return new Promise(() => {}); });
  else lead();

  /* ---------- Einordnung der Buchungen ---------- */
  // Reihenfolge zählt: die erste passende Regel gilt.
  const CATS = [
    ['alliance', 'Verbandseinsätze', /^\[Verband\]/],
    ['event', 'Verbands-Events', /Verbands-Event/],
    ['cancelled', 'Abgebrochene Einsätze', / - abgebrochen$/i],
    ['false', 'Fehlalarme', /Fehlalarm/i],
    ['mission', 'Eigene Einsätze', (d) => { const b = baseName(d); return b === TRANSFER || missionNames.has(b); }],
    ['patients', 'Patienten', /^Patient(en)?\b|Patienten? Behandlung/i],
    ['patientsAlliance', 'Krankenhaus: Verbandseinlieferung', /^Krankenhaus - Verband/],
    ['prisonersAlliance', 'Polizei: Verbandseinlieferung', /^Polizei - Verband/],
    ['prisoners', 'Gefangene', /Gefangenen? transportiert/],
    ['guard', 'Sicherheitswachen', /Sicherheitswache/],
    ['task', 'Aufgaben', /Erfüllte Aufgabe/],
    ['login', 'Login-Bonus', /Login-Bonus/],
    ['vehicle', 'Fahrzeuge gekauft', /Fahrzeug gekauft/],
    ['equipment', 'Ausrüstung und Umrüstung', /Ausrüstung gekauft|Fahrzeug umgerüstet/],
    ['school', 'Lehrgänge', /Ausbildung|Lehrgang/],
    ['extend', 'Gebäude ausgebaut', /Wache (erweitert|ausgebaut)|^Abbrechen:|Gebäudeausbau|Spezialisierung|Gebäudekomplex/],
    ['building', 'Gebäude gebaut oder abgerissen', /Gebäude (gebaut|abgerissen)|Rückerstattung Gebäude/],
  ];
  const CAT_NAME = Object.fromEntries(CATS.map((c) => [c[0], c[1]]).concat([['other', 'Sonstiges']]));
  const MISSION_CATS = ['mission', 'alliance', 'false'];
  // Das Spiel bucht Intensivverlegungen je Fahrzeug: „Intensivverlegung (Fahrzeugname)“. Hier zählen alle als ein Einsatztyp.
  const TRANSFER = 'Intensivverlegung';
  function baseName(d) {
    const b = norm(d.replace(/^\[Verband\]\s*/, '').replace(/ - (Fehlalarm|abgebrochen)$/i, '').replace(/ \(Brandmeldeanlage\)$/, ''));
    return b.startsWith(TRANSFER + ' (') ? TRANSFER : b;
  }
  let catCache = new Map();
  function catOf(d) {
    let c = catCache.get(d);
    if (!c) {
      const hit = CATS.find((x) => (typeof x[2] === 'function' ? x[2](d) : x[2].test(d)));
      c = hit ? hit[0] : 'other';
      catCache.set(d, c);
    }
    return c;
  }

  /* ---------- Auswertung ---------- */
  function period() {
    const t = todayKey(), y = +t.slice(0, 4), m = +t.slice(5, 7);
    if (tab === 'best') {
      if (S.best === 'all') return [null, t];
      const last = new Date(Date.UTC(y, m - +S.best, 0)).toISOString().slice(0, 10);   // letzter Tag des Monats vor X Monaten
      const same = last.slice(0, 8) + t.slice(8);
      return [addDays(same < last ? same : last, 1), t];
    }
    const p = S.period;
    const dow = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7;   // 0 = Montag
    if (p === 'today') return [t, t];
    if (p === 'yesterday') return [addDays(t, -1), addDays(t, -1)];
    if (p === 'lastweek') return [addDays(t, -dow - 7), addDays(t, -dow - 1)];
    if (p === 'month') return [t.slice(0, 8) + '01', t];
    if (p === 'lastmonth') { const e = addDays(t.slice(0, 8) + '01', -1); return [e.slice(0, 8) + '01', e]; }
    if (p === 'year') return [y + '-01-01', t];
    if (p === 'all') return [null, t];
    if (p === 'custom' && isDay(S.from) && isDay(S.to)) return S.from <= S.to ? [S.from, S.to > t ? t : S.to] : [S.to, S.from > t ? t : S.from];
    return [addDays(t, 1 - (+p || 7)), t];
  }
  const PERIODS = [['today', 'Heute'], ['yesterday', 'Gestern'], ['7', 'Letzte 7 Tage'], ['lastweek', 'Letzte Woche'], ['30', 'Letzte 30 Tage'], ['month', 'Dieser Monat'],
    ['lastmonth', 'Letzter Monat'], ['90', 'Letzte 90 Tage'], ['year', 'Dieses Jahr'], ['all', 'Alles'], ['custom', 'Eigener Zeitraum']];

  function sumDay(rec) {
    const o = { plus: 0, minus: 0, net: 0, missions: 0, missionCr: 0, patients: 0, patientCr: 0 };
    for (const [desc, total, n] of rec.rows) {
      if (total > 0) o.plus += total; else o.minus -= total;
      o.net += total;
      if (MISSION_CATS.includes(catOf(desc))) { o.missions += n; o.missionCr += total; }
      else if (catOf(desc) === 'patients') { o.patients += n; o.patientCr += total; }
    }
    return o;
  }
  const addSums = (list) => list.reduce((a, b) => { for (const k in a) a[k] += b[k]; return a; }, { plus: 0, minus: 0, net: 0, missions: 0, missionCr: 0, patients: 0, patientCr: 0 });

  async function loadView() {
    let [a, b] = period();
    const [first, meta] = await Promise.all([
      tx(['days', 'veh'], 'readonly', (t) => {
        const out = {};
        for (const s of ['days', 'veh']) { const r = t.objectStore(s).openKeyCursor(); r.onsuccess = () => { out[s] = r.result && r.result.key; }; }
        return out;
      }),
      tx(['meta'], 'readonly', (t) => {
        const out = {};
        for (const k of ['missions', 'vmap', 'dist', 'fleet', 'alarmSince', 'syncAt', 'vehAt', 'lastErrors', 'doneAt']) { const r = t.objectStore('meta').get(k); r.onsuccess = () => { out[k] = r.result; }; }
        return out;
      })]);
    if (meta.missions && meta.missions.names.length !== missionNames.size) missionNames = new Set(meta.missions.names);
    catCache = new Map();
    const t = todayKey();
    const begin = [first.days, first.veh].filter(Boolean).sort()[0] || t;
    if (!a) a = begin;
    const len = dayDiff(a, b) + 1;
    const pa = addDays(a, -len), pb = addDays(a, -1);
    const [days, veh, prev] = await Promise.all([getAll('days', a, b), getAll('veh', a, b), b < t ? getAll('days', pa, pb) : []]);
    const byDay = Object.fromEntries(days.map((x) => [x.d, x]));
    // Fehlende und unvollständige Tage seit Beginn der Aufzeichnung
    const from = first.days && first.days > a ? first.days : a;
    const missing = first.days ? rangeDays(from, b).filter((d) => !byDay[d] || (!byDay[d].final && d < t)) : [];
    return { a, b, len, days, byDay, veh, meta, first, missing, today: t,
      prev: prev.length === len && prev.every((x) => x.final) ? addSums(prev.map(sumDay)) : null };
  }

  function byDesc(days) {
    const m = new Map();
    for (const d of days) for (const [desc, total, n] of d.rows) {
      const e = m.get(desc) || { desc, cat: catOf(desc), total: 0, n: 0 };
      e.total += total; e.n += n;
      m.set(desc, e);
    }
    return [...m.values()];
  }
  function byCat(list) {
    const m = {};
    for (const e of list) {
      const c = m[e.cat] || (m[e.cat] = { cat: e.cat, name: CAT_NAME[e.cat], total: 0, n: 0, items: [] });
      c.total += e.total; c.n += e.n; c.items.push(e);
    }
    return Object.values(m);
  }
  function byMission(list) {
    const m = new Map();
    for (const e of list) {
      if (!MISSION_CATS.includes(e.cat)) continue;
      const name = baseName(e.desc) || e.desc;
      const o = m.get(name) || { name, own: 0, alliance: 0, fa: 0, n: 0, total: 0 };
      o[e.cat === 'mission' ? 'own' : e.cat === 'alliance' ? 'alliance' : 'fa'] += e.n;
      o.n += e.n; o.total += e.total;
      m.set(name, o);
    }
    return [...m.values()].map((o) => Object.assign(o, { avg: o.n ? o.total / o.n : 0 }));
  }

  /* ---------- Oberfläche: Helfer ---------- */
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
  function sv(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  }
  const num = (n) => Math.round(n).toLocaleString('de-DE');
  const dec = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct = (x) => (x * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
  function short(n) {
    const a = Math.abs(n), f = (x, u) => x.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + u;
    return a >= 1e9 ? f(n / 1e9, ' Mrd.') : a >= 1e6 ? f(n / 1e6, ' Mio.') : a >= 1e4 ? f(n / 1e3, ' Tsd.') : num(n);
  }
  const fmtTime = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--c1:#338ced;--c2:#e76624;color-scheme:dark';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--c1:#257de0;--c2:#f47230;color-scheme:light';
  const CSS = `
  .lst-theme{${VARS}}
  .lst-theme.light{${VARS_LIGHT}}
  #lst-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lst-box{background:var(--bg);color:var(--fg);width:min(1200px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lst-box *{box-sizing:border-box}
  #lst-box,#lst-box p,#lst-box label,#lst-box span,#lst-box h3,#lst-box h4,#lst-box legend,#lst-box td,#lst-box th,#lst-box summary{color:var(--fg)}
  #lst-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lst-box header h3{margin:0;font-size:16px;flex:1}
  #lst-box h4{font-size:14px;font-weight:600;margin:20px 0 8px}
  #lst-box .muted{color:var(--fg2) !important}
  #lst-box .ok{color:var(--ok) !important}
  #lst-box .warn{color:var(--warn) !important}
  #lst-box .err{color:var(--err) !important}
  #lst-box a{color:var(--link)}
  #lst-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2);overflow-x:auto;flex:none}
  #lst-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2);white-space:nowrap}
  #lst-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lst-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lst-bar .lst-sp{flex:1}
  #lst-body{flex:1;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}
  .lst-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lst-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .lst-btn.danger{border-color:var(--err);color:var(--err)}
  #lst-box a.lst-btn{color:var(--fg);text-decoration:none}
  #lst-overlay.page{background:var(--bg)}
  #lst-overlay.page #lst-box{width:100%;height:100%;border-radius:0;box-shadow:none}
  .lst-btn:disabled{opacity:.5;cursor:default}
  .lst-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lst-box input[type=text],#lst-box input[type=search],#lst-box input[type=number],#lst-box input[type=date],#lst-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);height:auto;width:auto;margin:0}
  #lst-box input[type=number]{width:64px}
  #lst-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center}
  #lst-box option{color:var(--in-fg);background:var(--in-bg)}
  .lst-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .lst-tile{background:var(--bg2);border-radius:6px;padding:10px 12px}
  .lst-tile b{display:block;font-size:22px;font-weight:600;line-height:1.3}
  .lst-tile small{color:var(--fg2);font-size:12px}
  .lst-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lst-row h4{flex:1;min-width:180px}
  .lst-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:0 32px}
  .lst-hb{display:grid;grid-template-columns:minmax(110px,38%) 1fr;gap:10px;align-items:center;padding:3px 0}
  .lst-hb>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lst-hb>div{display:flex;align-items:center;gap:8px;min-width:0}
  .lst-hb i{display:block;height:14px;border-radius:0 4px 4px 0;min-width:2px;flex:none}
  .lst-hb em{font-style:normal;white-space:nowrap;color:var(--fg)}
  .lst-chart{position:relative}
  .lst-chart svg{display:block;width:100%;overflow:visible}
  .lst-chart text{fill:var(--fg2);font:11px -apple-system,Segoe UI,Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums}
  .lst-chart .hit{fill:transparent}
  .lst-chart .hit:hover,.lst-chart .hit.on{fill:var(--fg);fill-opacity:.07}
  .lst-tip{position:absolute;pointer-events:none;background:var(--bg3);border:1px solid var(--line);border-radius:5px;padding:5px 9px;white-space:nowrap;font-size:12px;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  .lst-scroll{overflow-x:auto}
  .lst-best{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px}
  .lst-best section{background:var(--bg2);border-radius:6px;padding:12px 14px}
  #lst-box .lst-best h4{margin:0 0 4px}
  .lst-best b.rank{font-size:22px;font-weight:600;line-height:1.3}
  .lst-best p{margin:0 0 2px}
  .lst-best ol{list-style:none;margin:10px 0 0;padding:0}
  .lst-best li{display:grid;grid-template-columns:26px 104px 1fr auto;gap:8px;align-items:center;padding:3px 6px;border-radius:4px;font-variant-numeric:tabular-nums}
  .lst-best li.now{background:var(--bg3);font-weight:600}
  .lst-best li.gap{margin-top:6px}
  .lst-best li i{display:block;height:10px;min-width:2px;border-radius:0 4px 4px 0;background:var(--c1)}
  .lst-tbl{border-collapse:separate;border-spacing:0;font-size:13px;width:100%}
  .lst-tbl th,.lst-tbl td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .lst-tbl th{background:var(--bg2);font-weight:600}
  .lst-tbl th button{all:unset;cursor:pointer;color:var(--fg)}
  .lst-tbl th button:focus-visible{outline:2px solid var(--link)}
  .lst-tbl .l{text-align:left;white-space:normal}
  .lst-tbl tbody tr:hover td{background:var(--bg3)}
  .lst-tbl tr.click{cursor:pointer}
  .lst-tbl tr.sub td{background:var(--bg2)}
  .lst-tbl tr.sub td.l{padding-left:28px}
  .lst-tbl tr.sel td{background:var(--bg3)}
  .lst-link{all:unset;cursor:pointer;color:var(--fg)}
  .lst-link:hover{text-decoration:underline}
  .lst-link:focus-visible{outline:2px solid var(--link)}
  #lst-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px;min-width:0}
  #lst-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lst-box details{margin-top:6px}
  #lst-box summary{cursor:pointer;color:var(--fg2)}
  `;
  document.head.append(h('style', { id: 'lst-style' }, CSS));

  /* ---------- Diagramme ---------- */
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    return [1, 2, 2.5, 4, 5, 8, 10].map((x) => x * p).find((x) => x >= v - 1e-9);
  }
  function chartBase(draw) {
    const box = h('div', { class: 'lst-chart' });
    const paint = () => { if (box.isConnected && box.clientWidth) { box.innerHTML = ''; draw(box, box.clientWidth); } };
    requestAnimationFrame(() => { paint(); let w = box.clientWidth; new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; paint(); } }).observe(box); });
    return box;
  }
  function showTip(box, x, W, lines) {
    hideTip(box);
    const tip = h('div', { class: 'lst-tip' }, lines.map((l, i) => h('div', { class: i ? '' : 'muted' }, l)));
    box.append(tip);
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px';
    tip.style.top = '0';
  }
  function hideTip(box) { box.querySelectorAll('.lst-tip').forEach((t) => t.remove()); }

  // items: [{ label, full, v (null = keine Daten), note }]
  function columns(items, fmt, color, name) {
    return chartBase((box, W) => {
      const H = 220, L = 66, R = 6, T = 22, B = 24;
      const vals = items.map((i) => i.v || 0);
      const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
      const step = niceMax(Math.max(hi, -lo) / 4);
      const top = hi > 0 ? Math.ceil(hi / step - 1e-9) * step : lo < 0 ? 0 : step;
      const bot = lo < 0 ? Math.floor(lo / step + 1e-9) * step : 0;
      const y = (v) => T + (top - v) / (top - bot) * (H - T - B);
      const slot = (W - L - R) / items.length, bw = Math.max(1, Math.min(24, slot - 2));
      const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': name });
      for (let v = bot; v <= top + step / 2; v += step) {
        const zero = Math.abs(v) < step / 2;
        svg.append(sv('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: zero ? 'var(--in-line)' : 'var(--line)' }),
          sv('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(zero ? 0 : v)));
      }
      const every = Math.max(1, Math.ceil(items.length * 52 / (W - L - R)));
      items.forEach((it, i) => {
        const cx = L + slot * (i + 0.5), x = cx - bw / 2;
        if (it.v) {
          const h1 = Math.abs(y(it.v) - y(0)), r = Math.min(4, bw / 2, h1), s = it.v > 0 ? -1 : 1, y0 = y(0), y1 = y0 + s * h1;
          svg.append(sv('path', { fill: color, d: `M${x},${y0}V${y1 - s * r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 - s * r}V${y0}Z` }));
        }
        if (i % every === 0) svg.append(sv('text', { x: cx, y: H - 6, 'text-anchor': 'middle' }, it.label));
        const hit = sv('rect', { class: 'hit', x: L + slot * i, y: T, width: slot, height: H - T - B });
        const on = () => showTip(box, cx, W, [it.full, it.v == null ? 'keine Daten' : fmt(it.v)].concat(it.note || []));
        hit.addEventListener('pointerenter', on);
        hit.addEventListener('pointerleave', () => hideTip(box));
        svg.append(hit);
      });
      box.append(svg);
    });
  }

  // pts: [{ t, v }]
  function line(pts, fmt, name) {
    return chartBase((box, W) => {
      const H = 200, L = 66, R = 12, T = 22, B = 24;
      const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
      let lo = Infinity, hi = -Infinity;
      for (const p of pts) { lo = Math.min(lo, p.v); hi = Math.max(hi, p.v); }
      const step = niceMax((hi - lo || Math.abs(hi) || 1) / 4);
      const bot = Math.floor(lo / step) * step, top = Math.max(bot + step, Math.ceil(hi / step) * step);
      const x = (t) => L + (t - t0) / (t1 - t0 || 1) * (W - L - R), y = (v) => T + (top - v) / (top - bot) * (H - T - B);
      const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': name });
      for (let v = bot; v <= top + step / 2; v += step) svg.append(sv('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: 'var(--line)' }), sv('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)));
      const n = Math.max(2, Math.min(6, Math.floor((W - L) / 110)));
      const o = t1 - t0 > 2 * 864e5 ? { day: '2-digit', month: '2-digit' } : { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
      for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / (n - 1); svg.append(sv('text', { x: x(t), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, new Date(t).toLocaleString('de-DE', o))); }
      svg.append(sv('path', { d: 'M' + pts.map((p) => x(p.t).toFixed(1) + ',' + y(p.v).toFixed(1)).join('L'), fill: 'none', stroke: 'var(--c1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      const cur = sv('g', { visibility: 'hidden' }, sv('line', { y1: T, y2: H - B, stroke: 'var(--fg2)' }), sv('circle', { r: 4, fill: 'var(--c1)', stroke: 'var(--bg)', 'stroke-width': 2 }));
      const hit = sv('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent' });
      hit.addEventListener('pointermove', (e) => {
        const t = t0 + (e.clientX - hit.getBoundingClientRect().left) / (W - L - R) * (t1 - t0);
        const p = pts.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
        cur.setAttribute('visibility', 'visible');
        cur.children[0].setAttribute('x1', x(p.t)); cur.children[0].setAttribute('x2', x(p.t));
        cur.children[1].setAttribute('cx', x(p.t)); cur.children[1].setAttribute('cy', y(p.v));
        showTip(box, x(p.t), W, [fmtTime(p.t), fmt(p.v)]);
      });
      hit.addEventListener('pointerleave', () => { cur.setAttribute('visibility', 'hidden'); hideTip(box); });
      svg.append(cur, hit);
      box.append(svg);
    });
  }

  function hbars(rows, color, max) {
    const shown = rows.slice(0, max || 10);
    const sum = rows.reduce((s, r) => s + r.v, 0), top = Math.max(...rows.map((r) => r.v), 1);
    if (rows.length > shown.length) { const rest = rows.slice(shown.length); shown.push({ name: 'Weitere (' + rest.length + ')', v: rest.reduce((s, r) => s + r.v, 0), n: rest.reduce((s, r) => s + r.n, 0) }); }
    return h('div', null, shown.map((r) => h('div', { class: 'lst-hb', title: r.name + ': ' + num(r.v) + ' Credits, ' + num(r.n) + ' Buchungen, ' + pct(r.v / sum) },
      h('span', null, r.name),
      h('div', null, h('i', { style: { width: 'calc((100% - 90px) * ' + Math.min(1, r.v / top) + ')', background: color } }), h('em', null, short(r.v))))));
  }

  /* ---------- Tabellen ---------- */
  const sorts = {};   // Tabelle -> { k, dir }
  // cols: [{ k, name, l (Text), f (Anzeige), title }]
  function table(id, cols, rows, opts) {
    opts = opts || {};
    const st = sorts[id] || (sorts[id] = { k: opts.sort || cols[1].k, dir: -1 });
    const wrap = h('div', { class: 'lst-scroll' });
    const limit = opts.limit || 300;
    function draw() {
      const c = cols.find((x) => x.k === st.k) || cols[0];
      const list = rows.slice().sort((a, b) => st.dir * (c.l ? String(a[c.k]).localeCompare(String(b[c.k]), 'de', { numeric: true }) : (a[c.k] || 0) - (b[c.k] || 0)));
      wrap.innerHTML = '';
      wrap.append(h('table', { class: 'lst-tbl' },
        h('thead', null, h('tr', null, cols.map((x) => h('th', { class: x.l ? 'l' : '', title: x.title, scope: 'col', 'aria-sort': x === c ? (st.dir < 0 ? 'descending' : 'ascending') : null },
          h('button', { onclick: () => { if (st.k === x.k) st.dir = -st.dir; else { st.k = x.k; st.dir = x.l ? 1 : -1; } draw(); } }, x.name + (x === c ? (st.dir < 0 ? ' ▾' : ' ▴') : '')))))),
        h('tbody', null, list.slice(0, limit).map((r) => [
          h('tr', { class: (opts.click ? 'click' : '') + (opts.sel && opts.sel(r) ? ' sel' : ''), onclick: opts.click && ((e) => { if (!e.target.closest('a')) opts.click(r, draw); }) },
            cols.map((x, i) => {
              const v = x.f ? x.f(r[x.k], r) : r[x.k];
              return h('td', { class: x.l ? 'l' : '' }, opts.click && i === 0 ? h('button', { class: 'lst-link' }, v) : v);
            })),
          opts.sub ? opts.sub(r) : null]))));
      if (!list.length) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Keine Einträge in diesem Zeitraum.'));
      if (list.length > limit) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Die ersten ' + limit + ' von ' + num(list.length) + ' Einträgen. Mit der Suche findest du die übrigen.'));
    }
    draw();
    return wrap;
  }

  /* ---------- Fenster ---------- */
  let tab = 'over', view = null, token = 0;
  const ui = { search: '', kind: 'all', mission: null, patient: null, patientBy: 'n', openCats: new Set(), vehMode: 'type', openTypes: new Set(), vehSearch: '' };
  const isOpen = () => !!document.getElementById('lst-overlay');
  function closeUI() {
    const o = document.getElementById('lst-overlay');
    if (o) o.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) { if (e.key === 'Escape' && !TAB) { e.stopPropagation(); closeUI(); } }
  const TABS = [['over', 'Übersicht'], ['missions', 'Einsätze'], ['patients', 'Patienten'], ['credits', 'Credits'], ['vehicles', 'Fahrzeuge'], ['best', 'Bestenliste'], ['data', 'Daten & Einstellungen']];

  function openUI() {
    closeUI();
    const ov = h('div', { id: 'lst-overlay', class: 'lst-theme' + (S.theme === 'light' ? ' light' : '') + (TAB ? ' page' : ''), onmousedown: (e) => { if (e.target === ov && !TAB) closeUI(); } },
      h('div', { id: 'lst-box', role: 'dialog', 'aria-label': 'Statistik' },
        h('header', null, h('h3', null, 'Statistik'), h('span', { id: 'lst-status', class: 'muted' }),
          h('button', { class: 'lst-btn', id: 'lst-sync', onclick: () => sync(true) }, 'Jetzt aktualisieren'),
          !TAB && h('a', { class: 'lst-btn', href: TAB_URL, target: 'lssStatistik', onclick: () => setTimeout(closeUI, 0) }, 'In neuem Tab öffnen'),
          !TAB && h('button', { class: 'lst-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lst-tabs' }, TABS.map(([k, l]) => h('button', { 'data-k': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lst-bar' }), h('div', { id: 'lst-body' })));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    render();
  }

  function renderStatus() {
    const s = document.getElementById('lst-status'), b = document.getElementById('lst-sync');
    if (!s) return;
    b.disabled = !!busy;
    s.textContent = busy ? 'Aktualisiert …' : view && view.meta.syncAt ? 'Stand: ' + fmtTime(view.meta.syncAt) : '';
  }
  function setS(k, v) { S[k] = v; saveSettings(); render(); }
  const select = (opts, val, on, label) => h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));

  // keep: nach einer Aktualisierung im Hintergrund Scrollposition behalten und Eingaben nicht stören
  async function render(keep) {
    if (keep && tab === 'data' && document.activeElement && document.activeElement.matches('#lst-body input')) { renderStatus(); return; }
    const my = ++token;
    let v;
    try { v = await loadView(); } catch (e) {
      const b = document.getElementById('lst-body');
      if (b && my === token) { b.innerHTML = ''; b.append(h('p', { class: 'err' }, 'Der Speicher des Browsers ist nicht erreichbar: ' + (e.message || e))); }
      return;
    }
    if (my !== token || !isOpen()) return;
    view = v;
    renderStatus();
    document.querySelectorAll('#lst-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === tab));
    renderBar();
    const body = document.getElementById('lst-body'), top = body.scrollTop;
    const searchOn = document.activeElement && document.activeElement.type === 'search' && body.contains(document.activeElement);
    body.innerHTML = '';
    const errs = v.meta.lastErrors || [];
    if (errs.length) body.append(h('p', { class: 'warn' }, 'Beim letzten Abruf fehlgeschlagen: ' + errs.join('; ') + '. Beim nächsten Mal wird es erneut versucht.'));
    if (tab !== 'data' && !v.first.days && !(tab === 'vehicles' && v.first.veh)) {
      body.append(h('p', null, busy ? 'Die ersten Daten werden gerade geladen …' : 'Noch keine Daten. Mit „Jetzt aktualisieren“ holst du die letzten 7 Tage sofort.'));
      return;
    }
    ({ over: renderOver, missions: renderMissions, patients: renderPatients, credits: renderCredits, vehicles: renderVehicles, best: renderBest, data: renderData })[tab](body, v);
    if (keep) body.scrollTop = top;
    if (keep && searchOn) { const i = body.querySelector('input[type=search]'); if (i) i.focus(); }
  }

  function renderBar() {
    const bar = document.getElementById('lst-bar');
    bar.innerHTML = '';
    bar.style.display = tab === 'data' ? 'none' : '';
    if (tab === 'best') bar.append(select(BEST_PERIODS, S.best, (p) => setS('best', p), 'Zeitraum'));
    else bar.append(select(PERIODS, S.period, (p) => {
      if (p === 'custom') { S.from = view.a; S.to = view.b; }
      setS('period', p);
    }, 'Zeitraum'));
    if (tab !== 'best' && S.period === 'custom') {
      const d = (k, l) => h('input', { type: 'date', value: S[k], max: todayKey(), 'aria-label': l, onchange: (e) => { if (isDay(e.target.value)) setS(k, e.target.value); } });
      bar.append(d('from', 'Von'), 'bis', d('to', 'Bis'));
    }
    bar.append(h('span', { class: 'muted' }, view.a === view.b ? fmtDay(view.a) : fmtDay(view.a) + ' bis ' + fmtDay(view.b)));
    const notes = [];
    if (view.first.days && view.first.days > view.a) notes.push('Aufzeichnung ab ' + fmtDay(view.first.days));
    if (view.missing.length) notes.push(view.missing.length + (view.missing.length === 1 ? ' Tag fehlt oder ist unvollständig' : ' Tage fehlen oder sind unvollständig'));
    if (notes.length && tab !== 'vehicles') bar.append(h('span', { class: 'lst-sp' }), h('span', { class: 'warn', title: view.missing.map(fmtDay).join(', ') }, notes.join(', ')));
  }

  function tile(name, value, sub, full) { return h('div', { class: 'lst-tile', title: full }, h('small', null, name), h('b', null, value), sub && h('small', null, sub)); }
  function delta(now, before) {
    if (before == null || !before) return null;
    const x = now / before - 1;
    return (x >= 0 ? '+' : '−') + pct(Math.abs(x)) + ' zum Zeitraum davor';
  }

  /* Werte je Tag zu Wochen oder Monaten zusammenfassen. valueOf(Tagesdatensatz) -> Zahl */
  function buckets(v, valueOf, ratio) {
    let g = S.group;
    if (g === 'auto') g = v.len <= 45 ? 'day' : v.len <= 200 ? 'week' : 'month';
    const m = new Map();
    for (const d of rangeDays(v.a, v.b)) {
      const key = g === 'day' ? d : g === 'week' ? addDays(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7)) : d.slice(0, 7);
      const b = m.get(key) || { key, from: d, to: d, x: 0, y: 0, have: 0, days: 0 };
      b.to = d; b.days++;
      const r = v.byDay[d];
      if (r) { const q = valueOf(r); b.have++; if (ratio) { b.x += q[0]; b.y += q[1]; } else b.x += q; }
      m.set(key, b);
    }
    return [...m.values()].map((b) => {
      const note = [];
      if (b.have && b.have < b.days) note.push(b.have + ' von ' + b.days + ' Tagen erfasst');
      if (b.to === v.today) note.push('heute läuft noch');
      return { label: g === 'month' ? b.key.slice(5, 7) + '/' + b.key.slice(2, 4) : b.from.slice(8, 10) + '.' + b.from.slice(5, 7) + '.', full: b.from === b.to ? fmtDay(b.from) : fmtDay(b.from) + ' bis ' + fmtDay(b.to),
        v: b.have ? (ratio ? (b.y ? b.x / b.y : 0) : b.x) : null, note };
    });
  }
  const groupSel = () => select([['auto', 'Automatisch'], ['day', 'Pro Tag'], ['week', 'Pro Woche'], ['month', 'Pro Monat']], S.group, (x) => setS('group', x), 'Zusammenfassen');
  const asTable = (items, name, fmt) => h('details', null, h('summary', null, 'Als Tabelle'), table('chart', [{ k: 'i', name: 'Zeitraum', f: (_, r) => r.full }, { k: 'v', name, f: (x) => (x == null ? 'keine Daten' : fmt(x)) }], items.map((x, i) => Object.assign({ i }, x)), { sort: 'i', limit: 1000 }));

  const cr = (n) => num(n) + ' Credits';
  const MEASURES = {
    plus: ['Einnahmen', (r) => sumDay(r).plus, cr], minus: ['Ausgaben', (r) => sumDay(r).minus, cr], net: ['Saldo', (r) => sumDay(r).net, cr],
    missions: ['Einsätze', (r) => sumDay(r).missions, (n) => num(n) + ' Einsätze'], patients: ['Patienten', (r) => sumDay(r).patients, (n) => num(n) + ' Patienten'], avg: ['Credits pro Einsatz', (r) => { const s = sumDay(r); return [s.missionCr, s.missions]; }, cr, true],
  };

  function renderOver(body, v) {
    const s = addSums(v.days.map(sumDay)), p = v.prev, n = v.days.length || 1;
    const perDay = (x) => (v.days.length > 1 ? 'Ø ' + short(x / n) + ' pro Tag' : null);
    const avg = s.missions ? s.missionCr / s.missions : 0;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Einnahmen', short(s.plus), delta(s.plus, p && p.plus) || perDay(s.plus), cr(s.plus)),
      tile('Ausgaben', short(s.minus), delta(s.minus, p && p.minus) || perDay(s.minus), cr(s.minus)),
      tile('Saldo', short(s.net), perDay(s.net), cr(s.net)),
      tile('Einsätze', num(s.missions), delta(s.missions, p && p.missions) || perDay(s.missions)),
      tile('Credits pro Einsatz', num(avg), delta(avg, p && p.missions ? p.missionCr / p.missions : null)),
      tile('Patienten', num(s.patients), delta(s.patients, p && p.patients) || perDay(s.patients), cr(s.patientCr))));
    const m = MEASURES[S.measure] || MEASURES.plus;
    const items = buckets(v, m[1], m[3]);
    body.append(h('div', { class: 'lst-row' }, h('h4', null, 'Verlauf'),
      select(Object.entries(MEASURES).map(([k, x]) => [k, x[0]]), S.measure, (x) => setS('measure', x), 'Wert im Diagramm'), groupSel()),
    columns(items, m[2], S.measure === 'minus' ? 'var(--c2)' : 'var(--c1)', m[0]), asTable(items, m[0], m[2]));
    const cats = byCat(byDesc(v.days));
    const list = (sign) => cats.map((c) => ({ name: c.name, v: c.items.reduce((a, e) => a + Math.max(0, sign * e.total), 0), n: c.items.filter((e) => sign * e.total > 0).reduce((a, e) => a + e.n, 0) })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v);
    const inc = list(1), exp = list(-1);
    body.append(h('div', { class: 'lst-cols' },
      h('div', null, h('h4', null, 'Womit du Credits verdient hast'), inc.length ? hbars(inc, 'var(--c1)') : h('p', { class: 'muted' }, 'Keine Einnahmen in diesem Zeitraum.')),
      h('div', null, h('h4', null, 'Wofür du Credits ausgegeben hast'), exp.length ? hbars(exp, 'var(--c2)') : h('p', { class: 'muted' }, 'Keine Ausgaben in diesem Zeitraum.'))));
  }

  // Anteil an allen Einnahmen im Zeitraum, Ausgaben sind nicht abgezogen
  function shareTile(v, part, sub) {
    const plus = addSums(v.days.map(sumDay)).plus, of = (x) => (plus ? pct(x / plus) : '–');
    return tile('Anteil am Gesamtverdienst', of(part), sub ? sub(of) : 'von ' + short(plus) + ' Einnahmen', cr(part) + ' von ' + cr(plus) + ' Einnahmen');
  }

  function renderMissions(body, v) {
    const all = byMission(byDesc(v.days));
    const sum = all.reduce((a, r) => a + r.total, 0);
    all.forEach((r) => { r.share = sum ? r.total / sum : 0; });
    const own = all.reduce((a, r) => a + r.own, 0), al = all.reduce((a, r) => a + r.alliance, 0), fa = all.reduce((a, r) => a + r.fa, 0);
    body.append(h('div', { class: 'lst-tiles' },
      tile('Einsätze', num(own + al + fa), all.length + ' verschiedene Typen'), tile('Eigene', num(own)), tile('Verband', num(al)), tile('Fehlalarme', num(fa)), tile('Credits aus Einsätzen', short(sum), null, cr(sum)), shareTile(v, sum)));
    const chart = h('div'), tbl = h('div');
    const drawChart = () => {
      chart.innerHTML = '';
      const name = ui.mission;
      const items = buckets(v, (r) => r.rows.reduce((a, [d, , n]) => a + (MISSION_CATS.includes(catOf(d)) && (!name || (baseName(d) || d) === name) ? n : 0), 0));
      const f = (n) => num(n) + (n === 1 ? ' Einsatz' : ' Einsätze');
      chart.append(h('div', { class: 'lst-row' }, h('h4', null, name || 'Alle Einsätze'), name && h('button', { class: 'lst-btn', onclick: () => { ui.mission = null; drawChart(); drawTable(); } }, 'Alle anzeigen'), groupSel()),
        columns(items, f, 'var(--c1)', 'Einsätze'), asTable(items, 'Einsätze', f));
    };
    const drawTable = () => {
      const q = ui.search.toLowerCase();
      const rows = all.filter((r) => (!q || r.name.toLowerCase().includes(q)) && (ui.kind === 'all' || r[ui.kind] > 0));
      tbl.innerHTML = '';
      tbl.append(table('missions', [{ k: 'name', name: 'Einsatz', l: true }, { k: 'n', name: 'Anzahl', f: num }, { k: 'own', name: 'Eigene', f: num }, { k: 'alliance', name: 'Verband', f: num }, { k: 'fa', name: 'Fehlalarme', f: num },
        { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }, { k: 'share', name: 'Anteil', f: pct, title: 'Anteil an allen Credits aus Einsätzen im Zeitraum' }],
      rows, { sort: 'n', sel: (r) => r.name === ui.mission, click: (r, redraw) => { ui.mission = ui.mission === r.name ? null : r.name; drawChart(); redraw(); } }));
    };
    if (ui.mission && !all.some((r) => r.name === ui.mission)) ui.mission = null;
    body.append(chart, h('div', { class: 'lst-row' }, h('h4', null, 'Nach Einsatztyp'),
      h('input', { type: 'search', placeholder: 'Einsatz suchen', 'aria-label': 'Einsatz suchen', value: ui.search, oninput: (e) => { ui.search = e.target.value; drawTable(); } }),
      select([['all', 'Alle Arten'], ['own', 'Eigene'], ['alliance', 'Verband'], ['fa', 'Fehlalarme']], ui.kind, (x) => { ui.kind = x; drawTable(); }, 'Art')),
    h('p', { class: 'muted' }, 'Klick auf einen Einsatz zeigt seinen Verlauf im Diagramm.'), tbl);
    drawChart(); drawTable();
  }

  /* Transporte bleiben Einsätze und werden im Reiter „Patienten“ zusätzlich gezeigt.
   * Bei Intensivverlegungen steht der Fahrzeugname in Klammern. Die Fahrzeugart kommt aus der
   * Fahrzeugliste, bei umbenannten oder verkauften Fahrzeugen aus dem Kürzel im alten Namen. */
  const CARRIERS = { 97: 'ITW', 193: 'ITH' };
  function carrierTypes(vmap) {
    const m = new Map();
    for (const [t, cap] of Object.values(vmap || {})) {
      if (!CARRIERS[t]) continue;
      const c = norm(String(cap));
      m.set(c, m.has(c) && m.get(c) !== CARRIERS[t] ? null : CARRIERS[t]);   // gleicher Name bei beiden Arten: unklar
    }
    return m;
  }
  // -> { key, vehicle } oder null, wenn die Buchung kein Transport ist
  function transportOf(desc, types) {
    if (!MISSION_CATS.includes(catOf(desc))) return null;
    const b = baseName(desc);
    if (b === 'Krankentransport') return { key: b, vehicle: null };
    if (b !== TRANSFER) return null;
    const m = desc.match(/Intensivverlegung \((.*)\)/);
    const vehicle = m ? norm(m[1]) : null;
    const word = vehicle && vehicle.match(/(?:^|[^A-Za-zÄÖÜäöüß])(ITW|ITH)(?![A-Za-zÄÖÜäöüß])/);
    const type = (vehicle && types.get(vehicle)) || (word ? word[1] : null);
    return { key: TRANSFER + (type ? ' mit ' + type : ', Fahrzeugart unbekannt'), vehicle };
  }
  function byTransport(list, types) {
    const m = new Map();
    for (const e of list) {
      const t = transportOf(e.desc, types);
      if (!t) continue;
      const o = m.get(t.key) || { key: t.key, n: 0, total: 0, cars: new Map() };
      o.n += e.n; o.total += e.total;
      if (t.vehicle) { const c = o.cars.get(t.vehicle) || { n: 0, total: 0 }; c.n += e.n; c.total += e.total; o.cars.set(t.vehicle, c); }
      m.set(t.key, o);
    }
    return [...m.values()].map((o) => Object.assign(o, { avg: o.n ? o.total / o.n : 0, carN: o.cars.size }));
  }

  // Patienten stehen als eigene Buchungen in der Tagesübersicht, je nach Art der Versorgung
  function renderPatients(body, v) {
    const all = byDesc(v.days), types = carrierTypes(v.meta.vmap), trips = byTransport(all, types);
    const rows = all.filter((e) => e.cat === 'patients' || e.cat === 'patientsAlliance');
    const own = rows.filter((e) => e.cat === 'patients');
    const add = (list, k) => list.reduce((a, e) => a + e[k], 0);
    const n = add(own, 'n'), total = add(own, 'total'), moved = own.filter((e) => /Transport/i.test(e.desc));
    const guests = rows.filter((e) => e.cat === 'patientsAlliance'), sum = add(rows, 'total');
    rows.forEach((e) => { e.avg = e.n ? e.total / e.n : 0; e.share = sum ? e.total / sum : 0; });
    const p = v.prev;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Patienten', num(n), delta(n, p && p.patients) || (v.days.length > 1 ? 'Ø ' + num(n / v.days.length) + ' pro Tag' : null)),
      tile('Davon mit Transport', num(add(moved, 'n')), n ? pct(add(moved, 'n') / n) + ' der Patienten' : null),
      tile('Credits aus Patienten', short(total), n ? 'Ø ' + num(total / n) + ' pro Patient' : null, cr(total)),
      tile('Verbandseinlieferungen', num(add(guests, 'n')), cr(add(guests, 'total'))),
tile('Transporte', num(add(trips, 'n')), num(add(trips.filter((o) => o.key === 'Krankentransport'), 'n')) + ' Kranken-, ' + num(add(trips.filter((o) => o.key !== 'Krankentransport'), 'n')) + ' Intensiv-', cr(add(trips, 'total'))),
      shareTile(v, total, (of) => 'mit Transporten ' + of(total + add(trips, 'total')))));
    const chart = h('div'), tables = h('div');
    const drawChart = () => {
      chart.innerHTML = '';
      const one = ui.patient, trip = trips.some((o) => o.key === one), k = ui.patientBy === 'cr' ? 1 : 2;
      const items = buckets(v, (r) => r.rows.reduce((a, x) => a + ((trip ? (transportOf(x[0], types) || {}).key === one : one ? x[0] === one : catOf(x[0]) === 'patients') ? x[k] : 0), 0));
      const name = k === 1 ? 'Credits' : 'Anzahl', f = k === 1 ? cr : (x) => num(x) + (trip ? (x === 1 ? ' Transport' : ' Transporte') : x === 1 ? ' Patient' : ' Patienten');
      chart.append(h('div', { class: 'lst-row' }, h('h4', null, one || 'Alle Patienten'), one && h('button', { class: 'lst-btn', onclick: () => { ui.patient = null; render(true); } }, 'Alle anzeigen'),
        select([['n', 'Anzahl'], ['cr', 'Credits']], ui.patientBy, (x) => { ui.patientBy = x; drawChart(); }, 'Wert im Diagramm'), groupSel()),
      columns(items, f, 'var(--c1)', name), asTable(items, name, f));
    };
    if (ui.patient && !rows.some((e) => e.desc === ui.patient) && !trips.some((o) => o.key === ui.patient)) ui.patient = null;
    const pick = (key) => { ui.patient = ui.patient === key ? null : key; drawChart(); drawTables(); };
    const drawTables = () => {
      tables.innerHTML = '';
      tables.append(h('h4', null, 'Nach Art der Versorgung'), h('p', { class: 'muted' }, 'Klick auf eine Zeile zeigt ihren Verlauf im Diagramm. Die Anzahl ist die, die das Spiel in der Tagesübersicht nennt.'),
        table('patients', [{ k: 'desc', name: 'Art', l: true }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }, { k: 'share', name: 'Anteil', f: pct, title: 'Anteil an allen Credits in dieser Tabelle' }], rows,
          { sort: 'n', sel: (e) => e.desc === ui.patient, click: (e) => pick(e.desc) }),
        h('h4', null, 'Transporte'), h('p', { class: 'muted' }, 'Klick auf eine Intensivverlegung zeigt auch die einzelnen Fahrzeuge. Transporte zählen weiter als Einsätze und sind deshalb nicht in der Zahl der Patienten enthalten. Beim Krankentransport nennt das Spiel kein Fahrzeug.'),
        table('transports', [{ k: 'key', name: 'Transport', l: true, f: (x, o) => (o.carN ? (x === ui.patient ? '▾ ' : '▸ ') : '') + x }, { k: 'carN', name: 'Fahrzeuge', f: (x) => (x ? num(x) : '–') }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }], trips,
          { sort: 'n', sel: (o) => o.key === ui.patient, click: (o) => pick(o.key),
            sub: (o) => o.key === ui.patient && [...o.cars].sort((x, y) => y[1].n - x[1].n || x[0].localeCompare(y[0], 'de', { numeric: true })).map(([name, c]) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, name), h('td'), h('td', null, num(c.n)), h('td', null, num(c.total)), h('td', null, num(c.n ? c.total / c.n : 0)))) }));
    };
    body.append(chart, tables);
    drawChart(); drawTables();
  }

  function renderCredits(body, v) {
    const acc = h('div');
    body.append(acc);
    // Kontostand kommt aus einem eigenen Speicher und wird nachgeladen
    getAll('snaps', Date.parse(v.a + 'T00:00:00'), Date.parse(addDays(v.b, 1) + 'T00:00:00')).then((sn) => {
      if (!sn.length) return;
      const l = sn[sn.length - 1], f = sn[0];
      acc.append(h('div', { class: 'lst-tiles' },
        tile('Kontostand', short(l.cur), fmtTime(l.t), cr(l.cur)),
        l.total != null && tile('Insgesamt verdient', short(l.total), sn.length > 1 ? '+' + short(l.total - f.total) + ' seit ' + fmtTime(f.t) : null, cr(l.total)),
        l.rank != null && tile('Platz in der Topliste', num(l.rank), sn.length > 1 && f.rank != null && f.rank !== l.rank ? 'vorher ' + num(f.rank) : null)));
      if (sn.length > 1) acc.append(h('h4', null, 'Kontostand im Verlauf'), line(sn.map((x) => ({ t: x.t, v: x.cur })), cr, 'Kontostand'));
    }).catch(() => {});
    const cats = byCat(byDesc(v.days)).map((c) => Object.assign(c, { avg: c.n ? c.total / c.n : 0 }));
    body.append(h('h4', null, 'Alle Buchungen nach Kategorie'), h('p', { class: 'muted' }, 'Klick auf eine Kategorie zeigt die einzelnen Buchungsarten.'),
      table('credits', [{ k: 'name', name: 'Kategorie', l: true, f: (x, r) => (ui.openCats.has(r.cat) ? '▾ ' : '▸ ') + x }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }], cats, {
        sort: 'total',
        click: (r, redraw) => { if (!ui.openCats.delete(r.cat)) ui.openCats.add(r.cat); redraw(); },
        sub: (r) => ui.openCats.has(r.cat) && r.items.slice().sort((a, b) => Math.abs(b.total) - Math.abs(a.total)).map((e) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, e.desc), h('td', null, num(e.n)), h('td', null, num(e.total)), h('td', null, num(e.n ? e.total / e.n : 0)))),
      }));
  }

  function renderVehicles(body, v) {
    const vmap = v.meta.vmap || {}, dist = (v.meta.dist && v.meta.dist.km) || {};
    if (!S.vehicles) body.append(h('p', { class: 'warn' }, 'Die Abfrage von Fahrzeugen und Kilometern ist ausgeschaltet (Daten & Einstellungen).'));
    const al = {}, km = {};
    let est = false;
    for (const d of v.veh) {
      for (const id in d.al) al[id] = (al[id] || 0) + d.al[id];
      for (const id in d.km) km[id] = (km[id] || 0) + d.km[id];
      if (d.est) est = true;
    }
    const lastN = v.veh.map((d) => d.n).filter((n) => Object.keys(n).length).pop() || {};
    const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const buy = byDesc(v.days).filter((e) => e.cat === 'vehicle');
    const bn = buy.reduce((a, e) => a + e.n, 0), bc = -buy.reduce((a, e) => a + e.total, 0);
    const since = v.meta.alarmSince;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Fahrzeuge', num(total(lastN)), 'am Ende des Zeitraums'),
      tile('Alarmierungen', num(total(al)), since ? 'gezählt ab ' + fmtDay(since > v.a ? since : v.a) : 'noch keine gezählt'),
      tile('Gefahrene Kilometer', num(total(km)) + ' km', v.first.veh ? 'erfasst ab ' + fmtDay(v.first.veh > v.a ? v.first.veh : v.a) : null),
      tile('Gekauft', num(bn), bn ? 'für ' + cr(bc) : null)));
    body.append(h('p', { class: 'muted', style: { marginTop: '10px' } }, 'Alarmierungen zählen nur, während das Spiel offen ist: jeder Wechsel in Status 3 einmal. Die Spalten „km 30 Tage“ und „km gesamt“ kommen direkt vom Spiel und hängen nicht vom Zeitraum ab.' + (est ? ' War das Spiel mehrere Tage zu, sind die Kilometer gleichmäßig auf diese Tage verteilt.' : '')));
    const box = h('div');
    const vehLink = (r) => h('a', { href: '/vehicles/' + encodeURIComponent(r.id), target: '_blank', rel: 'noopener' }, r.name);
    // Aufgeklappter Typ: die Fahrzeuge mit den meisten Alarmierungen im Zeitraum
    const topCars = (o) => {
      if (!ui.openTypes.has(o.t)) return null;
      const list = o.cars.sort((a, b) => b.al - a.al || b.km - a.km || a.name.localeCompare(b.name, 'de', { numeric: true }));
      if (!list.length) return h('tr', { class: 'sub' }, h('td', { class: 'l muted', colspan: 8 }, 'Keine Alarmierungen in diesem Zeitraum gezählt.'));
      const td = (x) => h('td', null, x);
      return list.slice(0, S.topN).map((c) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, vehLink(c)), td(), td(num(c.al)), td(), td(num(c.km)), td(), td(num(c.km30)), td(num(c.kmAll))))
        .concat(list.length > S.topN ? h('tr', { class: 'sub' }, h('td', { class: 'l muted', colspan: 8 }, 'Top ' + S.topN + ' von ' + num(list.length) + ' alarmierten Fahrzeugen')) : []);
    };
    const top = h('label', null, 'Je Typ', select(['5', '10', '25', '50'].map((x) => [x, 'Top ' + x]), String(S.topN), (x) => { S.topN = +x; saveSettings(); draw(); }, 'Fahrzeuge je Typ'));
    const draw = () => {
      box.innerHTML = '';
      top.style.display = ui.vehMode === 'type' ? '' : 'none';
      const q = ui.vehSearch.toLowerCase();
      const ids = new Set([...Object.keys(al), ...Object.keys(km), ...Object.keys(dist)]);
      let rows, cols;
      if (ui.vehMode === 'type') {
        const m = {};
        const get = (t) => m[t] || (m[t] = { t: String(t), cars: [], name: typeName(t), n: lastN[t] || 0, al: 0, km: 0, km30: 0, kmAll: 0 });
        Object.keys(lastN).forEach(get);
        for (const id of ids) {
          if (!vmap[id]) continue;
          const o = get(vmap[id][0]), ds = dist[id] || [0, 0];
          o.al += al[id] || 0; o.km += km[id] || 0; o.kmAll += ds[0]; o.km30 += ds[1];
          if (al[id]) o.cars.push({ id, name: vmap[id][1] || 'Fahrzeug ' + id, al: al[id], km: km[id] || 0, km30: ds[1], kmAll: ds[0] });
        }
        rows = Object.values(m).map((o) => Object.assign(o, { alAvg: o.n ? o.al / o.n : 0, kmAvg: o.n ? o.km / o.n : 0 })).filter((o) => !q || o.name.toLowerCase().includes(q));
        cols = [{ k: 'name', name: 'Fahrzeugtyp', l: true, f: (x, o) => (ui.openTypes.has(o.t) ? '▾ ' : '▸ ') + x }, { k: 'n', name: 'Anzahl', f: num }, { k: 'al', name: 'Alarmierungen', f: num }, { k: 'alAvg', name: 'Alarm. je Fzg.', f: dec, title: 'Alarmierungen pro Fahrzeug' }, { k: 'km', name: 'km im Zeitraum', f: num }, { k: 'kmAvg', name: 'km je Fzg.', f: dec, title: 'Kilometer pro Fahrzeug im Zeitraum' }, { k: 'km30', name: 'km 30 Tage', f: num }, { k: 'kmAll', name: 'km gesamt', f: num }];
      } else {
        rows = Object.keys(vmap).map((id) => { const ds = dist[id] || [0, 0]; return { id, name: vmap[id][1] || 'Fahrzeug ' + id, type: typeName(vmap[id][0]), al: al[id] || 0, km: km[id] || 0, km30: ds[1], kmAll: ds[0] }; })
          .filter((o) => !q || (o.name + ' ' + o.type).toLowerCase().includes(q));
        cols = [{ k: 'name', name: 'Fahrzeug', l: true, f: (x, r) => vehLink(r) }, { k: 'type', name: 'Typ', l: true }, { k: 'al', name: 'Alarmierungen', f: num }, { k: 'km', name: 'km im Zeitraum', f: num }, { k: 'km30', name: 'km 30 Tage', f: num }, { k: 'kmAll', name: 'km gesamt', f: num }];
      }
      box.append(table('veh-' + ui.vehMode, cols, rows, ui.vehMode === 'type' ? { sort: 'n', sub: topCars, click: (o, redraw) => { if (!ui.openTypes.delete(o.t)) ui.openTypes.add(o.t); redraw(); } } : { sort: 'al' }));
    };
    body.append(h('div', { class: 'lst-row' }, h('h4', null, 'Fahrzeuge im Vergleich'),
      h('input', { type: 'search', placeholder: 'Fahrzeug oder Typ suchen', 'aria-label': 'Fahrzeug oder Typ suchen', value: ui.vehSearch, oninput: (e) => { ui.vehSearch = e.target.value; draw(); } }),
      select([['type', 'Nach Typ'], ['single', 'Einzelne Fahrzeuge']], ui.vehMode, (x) => { ui.vehMode = x; draw(); }, 'Ansicht'), top),
    h('p', { class: 'muted' }, 'Klick auf einen Typ zeigt die Fahrzeuge mit den meisten Alarmierungen im Zeitraum. Die Rangliste über alle Typen steht unter „Einzelne Fahrzeuge“.'), box);
    draw();
  }

  /* ---------- Sicherung ---------- */
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = h('a', { href: url, download: name, style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function exportJson() {
    await flushAlarms();
    const [days, veh, snaps, vmap, alarmSince] = await Promise.all([getAll('days'), getAll('veh'), getAll('snaps'), getMeta('vmap'), getMeta('alarmSince')]);
    return { format: 'lss-statistik', version: 1, exportedAt: new Date().toISOString(), days, veh, snaps, vmap: vmap || {}, alarmSince };
  }
  async function exportCsv() {
    const days = await getAll('days');
    const q = (x) => '"' + String(x).replace(/"/g, '""') + '"';
    const out = ['Datum;Kategorie;Buchung;Anzahl;Credits'];
    for (const d of days) for (const [desc, total, n] of d.rows) out.push([fmtDay(d.d), q(CAT_NAME[catOf(desc)]), q(desc), n, total].join(';'));
    return '\uFEFF' + out.join('\r\n');
  }
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const numMap = (o) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, x]) => /^\d+$/.test(k) && typeof x === 'number' && isFinite(x)));
  // Zusammenführen statt ersetzen: je Tag gilt der vollständigere Stand, nichts wird doppelt gezählt
  async function importJson(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('Das ist kein gültiges JSON.'); }
    if (!isObj(o) || o.format !== 'lss-statistik' || !Array.isArray(o.days)) throw new Error('Das ist keine Sicherung der Statistik.');
    return importData(o);
  }
  async function importData(o) {
    if (!isObj(o) || !Array.isArray(o.days)) throw new Error('Die Sicherung ist beschädigt.');
    const days = o.days.filter((d) => d && isDay(d.d) && Array.isArray(d.rows)).map((d) => ({ d: d.d, at: +d.at || 0, final: !!d.final, rows: d.rows.filter((r) => Array.isArray(r) && typeof r[0] === 'string' && isFinite(r[1]) && isFinite(r[2])).map((r) => [r[0], +r[1], +r[2]]) }));
    const veh = (Array.isArray(o.veh) ? o.veh : []).filter((d) => d && isDay(d.d));
    const snaps = (Array.isArray(o.snaps) ? o.snaps : []).filter((s) => s && typeof s.t === 'number' && typeof s.cur === 'number');
    const vmap = Object.fromEntries(Object.entries(isObj(o.vmap) ? o.vmap : {}).filter(([k, x]) => /^\d+$/.test(k) && Array.isArray(x)).map(([k, x]) => [k, [+x[0], String(x[1])]]));
    await tx(['days', 'veh', 'snaps', 'meta'], 'readwrite', (t) => {
      for (const d of days) change(t.objectStore('days'), d.d, (old) => mergeDay(old, d));
      for (const d of veh) {
        change(t.objectStore('veh'), d.d, (old) => {
          const r = old || newVeh(d.d), n = numMap(d.n);
          if (!Object.keys(r.n).length) r.n = n;
          for (const f of ['km', 'al']) for (const [id, x] of Object.entries(numMap(d[f]))) r[f][id] = Math.max(r[f][id] || 0, x);
          if (d.est) r.est = true;
          return r;
        });
      }
      for (const s of snaps) t.objectStore('snaps').put({ t: s.t, cur: s.cur, total: s.total, rank: s.rank });
      const m = t.objectStore('meta'), r = m.get('vmap');
      r.onsuccess = () => m.put(Object.assign(vmap, r.result || {}), 'vmap');
      if (isDay(o.alarmSince)) { const a = m.get('alarmSince'); a.onsuccess = () => { if (!a.result || o.alarmSince < a.result) m.put(o.alarmSince, 'alarmSince'); }; }
    });
    return days.length;
  }

  function backupInfo() {
    if (backup.on) {
      return h('p', null, h('span', { class: backup.error ? 'err' : 'ok' }, backup.error ? 'Automatische Sicherung fehlgeschlagen: ' + backup.error : 'Automatische Sicherung ist an.'), ' ',
        h('span', { class: 'muted' }, (backup.at ? 'Zuletzt ' + fmtTime(backup.at) + '. ' : '') + (backup.restored ? 'Fehlende Daten wurden aus ihr wiederhergestellt. ' : '') + 'Sie liegt in Tampermonkey und übersteht das Löschen von Cookies und Websitedaten.'));
    }
    return h('p', null, h('span', { class: 'warn' }, 'Automatische Sicherung ist nicht eingerichtet.'), ' Löschst du Cookies und Websitedaten, ist die Statistik weg. ',
      h('a', { href: BACKUP_URL, target: '_blank', rel: 'noopener' }, 'Sicherungs-Skript installieren'), ', danach das Spiel neu laden.');
  }

  function renderData(body, v) {
    const msg = h('span', { class: 'muted' });
    const run = (fn) => () => Promise.resolve().then(fn).catch((e) => { msg.className = 'err'; msg.textContent = e.message || String(e); });
    const stamp = todayKey();
    const file = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: run(async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      const n = await importJson(await f.text());
      await render();
      const m = document.getElementById('lst-msg');
      if (m) m.textContent = n + ' Tage aus der Sicherung übernommen.';
    }) });
    msg.id = 'lst-msg';
    let armed = null;
    const del = h('button', { class: 'lst-btn danger', onclick: run(async () => {
      if (!armed) { del.textContent = 'Wirklich alles löschen, auch die Sicherung?'; armed = setTimeout(() => { armed = null; del.textContent = 'Alle Statistikdaten löschen'; }, 4000); return; }
      clearTimeout(armed);
      alarms = {};
      await tx(['days', 'veh', 'snaps', 'meta'], 'readwrite', (t) => { for (const s of ['days', 'veh', 'snaps', 'meta']) t.objectStore(s).clear(); t.objectStore('meta').put(Date.now(), 'deletedAt'); });
      if (backup.on) await ask('clear', 'statistik:alles');
      backup.at = 0;
      await render();
    }) }, 'Alle Statistikdaten löschen');
    body.append(
      h('fieldset', null, h('legend', null, 'Abfrage'),
        h('div', { class: 'lst-row', style: { marginBottom: '6px' } }, h('label', null, 'Credits und Einsätze alle',
          h('input', { type: 'number', min: 5, max: 240, value: S.everyMin, onchange: (e) => { S.everyMin = clampMin(e.target.value); e.target.value = S.everyMin; saveSettings(); } }), 'Minuten abfragen'), h('span', { class: 'muted' }, '(5 bis 240)')),
        h('div', { class: 'lst-row' }, h('label', null, h('input', { type: 'checkbox', checked: S.vehicles, onchange: (e) => { S.vehicles = e.target.checked; saveSettings(); } }), 'Fahrzeuge und Kilometer einmal pro Stunde abfragen')),
        h('p', { class: 'muted', style: { margin: '8px 0 0' } }, 'Gesammelt wird nur, während das Spiel oder der Statistik-Tab offen ist. Credits und Einsätze zeigt das Spiel 7 Tage rückwirkend an, diese Tage werden automatisch nachgeholt. Öffnest du das Spiel mindestens einmal pro Woche, bleibt die Statistik also lückenlos. Nur Alarmierungen lassen sich nicht nachholen, sie zählen nur bei geöffnetem Spiel.')),
      h('fieldset', null, h('legend', null, 'Darstellung'),
        h('label', null, 'Farbschema', select([['dark', 'Dunkel'], ['light', 'Hell']], S.theme, (x) => { S.theme = x; saveSettings(); document.getElementById('lst-overlay').classList.toggle('light', x === 'light'); }, 'Farbschema'))),
      h('fieldset', null, h('legend', null, 'Gespeicherte Daten'),
        h('p', null, v.first.days ? 'Aufgezeichnet seit ' + fmtDay(v.first.days) + '.' : 'Noch nichts aufgezeichnet.'),
        backupInfo(),
        h('p', { class: 'muted' }, 'Zusätzlich kannst du die Statistik als Datei sichern. Die XLSX-Datei der Skriptzentrale (Reiter „Sicherung“) enthält sie samt allen anderen Modulen.'),
        h('div', { class: 'lst-row' },
          h('button', { class: 'lst-btn primary', onclick: run(async () => download('lss-statistik-' + stamp + '.json', JSON.stringify(await exportJson()), 'application/json')) }, 'Sicherung speichern'),
          h('button', { class: 'lst-btn', onclick: () => file.click() }, 'Sicherung einlesen'), file,
          h('button', { class: 'lst-btn', onclick: run(async () => download('lss-statistik-' + stamp + '.csv', await exportCsv(), 'text/csv;charset=utf-8')) }, 'Credits als CSV (Excel)'),
          del, msg)));
  }

  /* ---------- Bestenliste: die besten Tage und der Platz von heute ---------- */
  const catCount = (cats, i) => (r) => r.rows.reduce((a, row) => a + (cats.includes(catOf(row[0])) ? row[i] : 0), 0);
  const BEST = [
    ['Patienten', (r) => sumDay(r).patients, (n) => (n === 1 ? 'Patient' : 'Patienten')],
    ['Einsätze gesamt', (r) => sumDay(r).missions, (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Eigene Einsätze', catCount(['mission'], 2), (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Verbandseinsätze', catCount(['alliance'], 2), (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Einnahmen', (r) => sumDay(r).plus, () => 'Credits'],
    ['Credits aus Einsätzen', (r) => sumDay(r).missionCr, () => 'Credits'],
    ['Credits von Patienten', (r) => sumDay(r).patientCr, () => 'Credits'],
  ];
  const TOP = 10;
  // Gleiche Werte teilen sich einen Platz: 1, 2, 2, 4
  const rankOf = (list, x) => 1 + list.filter((e) => e.v > x).length;
  function bestCard(name, days, unit, today, span, note) {
    const list = days.filter((x) => x.v > 0).sort((a, b) => b.v - a.v || (a.d < b.d ? 1 : -1));
    const now = list.find((x) => x.d === today), val = (n) => num(n) + ' ' + unit(n);
    const head = [];
    if (!now) head.push(h('p', { class: 'muted' }, 'Heute noch nichts gezählt.'));
    else {
      const rank = rankOf(list, now.v);
      head.push(h('b', { class: 'rank' }, 'Platz ' + rank), h('p', null, 'Heute bisher ' + val(now.v) + ', ' + span));
      if (rank > 1) {
        // nächster Platz, außerhalb der Top 10 der letzte Platz darin
        const goal = rank > TOP ? list[TOP - 1].v : Math.min(...list.filter((x) => x.v > now.v).map((x) => x.v));
        head.push(h('p', { class: 'muted' }, 'Noch ' + val(goal - now.v) + (rank > TOP ? ' bis in die Top ' + TOP : ' bis Platz ' + rankOf(list, goal))));
      } else head.push(h('p', { class: 'muted' }, list.length > 1 ? 'Heute ist schon der beste Tag.' : 'Noch kein anderer Tag zum Vergleichen.'));
    }
    const top = list.slice(0, TOP);
    if (now && !top.includes(now)) top.push(now);
    const li = (x, i) => h('li', { class: (x === now ? 'now' : '') + (i >= TOP ? ' gap' : ''), title: x.part ? 'Dieser Tag ist nicht vollständig erfasst.' : null },
      h('span', null, rankOf(list, x.v) + '.'), h('span', null, x === now ? 'Heute' : fmtBest(x.d) + (x.part ? ' *' : '')),
      h('i', { style: { width: (100 * x.v / list[0].v) + '%' } }), h('span', null, num(x.v)));
    return h('section', null, h('h4', null, name), head, top.length ? h('ol', null, top.map(li)) : null,
      top.some((x) => x.part) && h('p', { class: 'muted' }, '* nicht vollständig erfasst'), note && h('p', { class: 'muted' }, note));
  }
  const fmtBest = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'UTC' });
  function renderBest(body, v) {
    // Reichen die Daten nicht so weit zurück wie gewählt, steht der tatsächliche Beginn da
    const span = (first) => {
      if (S.best !== 'all' && first && first <= v.a) return S.best === '1' ? 'verglichen mit dem letzten Monat' : 'verglichen mit den letzten ' + S.best + ' Monaten';
      return 'verglichen mit allen Tagen seit ' + fmtDay(first && first > v.a ? first : v.a);
    };
    body.append(h('p', { class: 'muted' }, 'Der heutige Tag läuft noch, sein Platz kann also noch steigen.'
      + (S.best !== 'all' && v.first.days > v.a ? ' Deine Aufzeichnung beginnt am ' + fmtDay(v.first.days) + '. Verglichen werden deshalb erst ' + (dayDiff(v.first.days, v.b) + 1) + ' Tage.' : '')));
    const cards = BEST.map(([name, of, unit]) => bestCard(name, v.days.map((r) => ({ d: r.d, v: of(r), part: !r.final && r.d < v.today })), unit, v.today, span(v.first.days)));
    const since = v.meta.alarmSince;
    if (since) {
      const al = v.veh.filter((r) => r.d >= since).map((r) => ({ d: r.d, v: Object.values(r.al || {}).reduce((a, n) => a + n, 0) }));
      cards.push(bestCard('Alarmierungen', al, (n) => (n === 1 ? 'Alarmierung' : 'Alarmierungen'), v.today, span(since), 'Gezählt nur bei geöffnetem Spiel.'));
    }
    body.append(h('div', { class: 'lst-best' }, cards));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    if (document.getElementById('lst-nav')) return;
    const item = () => h('li', { id: 'lst-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-stats', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }), 'Statistik'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lst-float')) {
      document.body.append(h('button', { id: 'lst-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '58px', zIndex: 9999 }, onclick: () => openUI() }, 'Statistik'));
    }
  }
  if (TAB) {
    document.title = 'Statistik – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Statistik scrollt, nicht die Seite darunter
    openUI();
  } else addProfileEntry(0);

  // Für Tests ohne Spiel
  window.__lssStatistik = { backup, open: openUI, sync, flushAlarms, parseDaily, mergeDay, addDistances, importJson, exportJson, exportCsv, catOf, putDay, getAll, VERSION };
})();
    } }),
    /* ===== Modul: Heatmap 0.2.0 (lss-heatmap/LSS-Heatmap.user.js) ===== */
    Object.assign({"id":"heatmap","name":"Heatmap","version":"0.2.0","description":"Heatmap auf der Spielkarte für alle Gebäudetypen, Erweiterungen und Fahrzeugtypen: zeigt, wie viele davon im Umkreis stehen, und in der Lücken-Ansicht, wo im Gebiet deiner Wachen eine Art fehlt. Auf Wunsch mit Markern an vorgeschlagenen Standorten. Mit Legende in echten Zahlen und Anzeige unter dem Mauszeiger.","storeKeys":["lssHeatmap.v1"],"themeKey":"lssHeatmap.v1","launchIds":["lhm-nav"],"hook":"__lssHeatmap","menuVisible":false,"tabUrl":null,"source":"lss-heatmap/LSS-Heatmap.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.2.0';

  /*
   * Wichtig: Dieses Script liest nur. Es ruft /api/buildings und /api/vehicles ab, auf Wunsch auch
   * /api/alliance_buildings, und zeichnet eine eigene Ebene auf die Karte. Es klickt und ändert nichts im Spiel.
   */
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssHeatmap.v1';
  const DEFAULTS = {
    theme: 'dark',
    on: false,
    mode: 'b',                         // b = Gebäude, e = Erweiterungen, v = Fahrzeuge
    view: 'heat',                      // heat = Anzahl im Umkreis, gap = Lücken
    sel: { b: [], e: [], v: [] },      // gewählte Arten je Modus
    radius: { b: 10, e: 10, v: 10 },   // km
    full: { b: 0, e: 0, v: 0 },        // volle Farbe ab dieser Anzahl, 0 = automatisch
    opacity: 75,                       // Prozent
    alliance: false,                   // Verbandsgebäude mitzählen (Gebäude und Erweiterungen)
    tips: false,                       // vorgeschlagene Standorte als Marker zeigen
    tipMax: 10,                        // höchstens so viele
    pos: 'bottomleft',
  };
  const POSITIONS = [['bottomleft', 'Unten links'], ['bottomright', 'Unten rechts'], ['topleft', 'Oben links'], ['topright', 'Oben rechts']];
  const MODES = [['b', 'Gebäude'], ['e', 'Erweiterungen'], ['v', 'Fahrzeuge']];
  const MODE_KEYS = MODES.map((m) => m[0]);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const clamp = (x, a, b, d) => { const n = Number(x); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };

  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, isObj(s) ? s : {});
    const per = (k, fn) => { const o = isObj(s[k]) ? s[k] : {}; s[k] = Object.fromEntries(MODE_KEYS.map((m) => [m, fn(o[m])])); };
    per('sel', (x) => (Array.isArray(x) ? x.map(String) : []));
    per('radius', (x) => clamp(x == null ? 10 : x, 1, 100, 10));
    per('full', (x) => Math.round(clamp(x || 0, 0, 9999, 0)));
    s.opacity = clamp(s.opacity, 20, 100, DEFAULTS.opacity);
    s.tipMax = Math.round(clamp(s.tipMax, 1, 50, DEFAULTS.tipMax));
    if (!MODE_KEYS.includes(s.mode)) s.mode = 'b';
    if (s.view !== 'gap') s.view = 'heat';
    if (!POSITIONS.some((p) => p[0] === s.pos)) s.pos = DEFAULTS.pos;
    return s;
  }
  let S = loadSettings();
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* Speicher voll: Einstellungen gelten bis zum Neuladen */ } }

  /*
   * Namen (Quelle: LSS-Manager V.4, de_DE, Stand Dezember 2026). Arten, die hier fehlen, erscheinen trotzdem, sobald du sie besitzt.
   * BLD: Gebäudetyp: [Name, [Erweiterungen]]   VEH: Fahrzeugtyp: [Name, [Gebäudetypen]]
   */
  const BLD = {"0":["Feuerwache",["Rettungsdienst","Abrollbehälter-Stellplatz","Wasserrettung","Flughafenfeuerwehr","Großwache","Werkfeuerwehr","Netzersatzanlage 50","Netzersatzanlage 200","Großlüfter","Drohneneinheit","Verpflegungsdienst","Anhänger-Stellplatz","Bahnrettung","Tierrettung","Wald- und Vegetationsbrandbekämpfung"]],"1":["Feuerwehrschule",["Weiterer Klassenraum"]],"2":["Rettungswache",["Großwache"]],"3":["Rettungsschule",["Weiterer Klassenraum"]],"4":["Krankenhaus",["Allgemeine Innere","Allgemeine Chirurgie","Gynäkologie","Urologie","Unfallchirurgie","Neurologie","Neurochirurgie","Kardiologie","Kardiochirurgie","Großkrankenhaus"]],"5":["Rettungshubschrauber-Station",["Windenrettung"]],"6":["Polizeiwache",["Zelle","Diensthundestaffel","Kriminalpolizei","Dienstgruppenleitung","Motorradstaffel","Großwache","Großgewahrsam","Autobahnpolizei"]],"7":["Leitstelle",[]],"8":["Polizeischule",["Weiterer Klassenraum"]],"9":["THW",["1. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung","1. Technischer Zug: Zugtrupp","Fachgruppe Räumen","Fachgruppe Wassergefahren","2. Technischer Zug - Bergungsgruppe","2. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung","2. Technischer Zug: Zugtrupp","Fachgruppe Ortung","Fachgruppe Wasserschaden/Pumpen","Fachgruppe Schwere Bergung","Fachgruppe Elektroversorgung","Ortsverbands-Mannschaftstransportwagen","Trupp Unbemannte Luftfahrtsysteme","Fachzug Führung und Kommunikation","Fachgruppe Logistik-Verpflegung","Fachgruppe Brückenbau"]],"10":["THW Bundesschule",["Weiterer Klassenraum"]],"11":["Bereitschaftspolizei",["2. Zug der 1. Hundertschaft","3. Zug der 1. Hundertschaft","Sonderfahrzeug: Gefangenenkraftwagen","Technischer Zug: Wasserwerfer","SEK: 1. Zug","SEK: 2. Zug","MEK: 1. Zug","MEK: 2. Zug","Diensthundestaffel","Reiterstaffel","Sonderfahrzeug: Lautsprecherkraftwagen"]],"12":["Schnelleinsatzgruppe (SEG)",["Führung","Sanitätsdienst","Wasserrettung","Rettungshundestaffel","SEG Drohne","Betreuungs- und Verpflegungsdienst","Technik und Sicherheit"]],"13":["Polizeihubschrauberstation",["Außenlastbehälter","Windenrettung"]],"14":["Bereitstellungsraum",[]],"15":["Wasserrettung",[]],"16":["Verbandszellen",["Zelle","Großgewahrsam"]],"17":["Polizei-Sondereinheiten",["SEK: 1. Zug","SEK: 2. Zug","MEK: 1. Zug","MEK: 2. Zug","Diensthundestaffel"]],"18":["Feuerwache (Kleinwache)",["Rettungsdienst","Abrollbehälter-Stellplatz","Wasserrettung","Flughafenfeuerwehr","Werkfeuerwehr","Netzersatzanlage 50","Großlüfter","Drohneneinheit","Verpflegungsdienst","Anhänger-Stellplatz","Bahnrettung","Tierrettung","Wald- und Vegetationsbrandbekämpfung"]],"19":["Polizeiwache (Kleinwache)",["Zelle","Diensthundestaffel","Kriminalpolizei","Dienstgruppenleitung","Motorradstaffel","Autobahnpolizei"]],"20":["Rettungswache (Kleinwache)",[]],"21":["Rettungshundestaffel",[]],"22":["Großer Komplex",[]],"23":["Kleiner Komplex",[]],"24":["Reiterstaffel",["Reiterstaffel"]],"25":["Bergrettungswache",["Höhenrettung","Drohneneinheit","Rettungshundestaffel","Rettungsdienst"]],"26":["Seenotrettungswache",[]],"27":["Schule für Seefahrt und Seenotrettung",["Weiterer Klassenraum"]],"28":["Hubschrauberstation (Seenotrettung)",[]],"29":["Autobahnpolizei",["Zelle"]]};
  const VEH = {"0":["LF 20",[0,18]],"1":["LF 10",[0,18]],"2":["DLK 23",[0,18]],"3":["ELW 1",[0,18]],"4":["RW",[0,18]],"5":["GW-A",[0,18]],"6":["LF 8/6",[0,18]],"7":["LF 20/16",[0,18]],"8":["LF 10/6",[0,18]],"9":["LF 16-TS",[0,18]],"10":["GW-Öl",[0,18]],"11":["GW-L2-Wasser",[0,18]],"12":["GW-Messtechnik",[0,18]],"13":["SW 1000",[0,18]],"14":["SW 2000",[0,18]],"15":["SW 2000-Tr",[0,18]],"16":["SW-Kats",[0,18]],"17":["TLF 2000",[0,18]],"18":["TLF 3000",[0,18]],"19":["TLF 8/8",[0,18]],"20":["TLF 8/18",[0,18]],"21":["TLF 16/24-Tr",[0,18]],"22":["TLF 16/25",[0,18]],"23":["TLF 16/45",[0,18]],"24":["TLF 20/40",[0,18]],"25":["TLF 20/40-SL",[0,18]],"26":["TLF 16",[0,18]],"27":["GW-Gefahrgut",[0,18]],"28":["RTW",[0,18,2,12,20,25]],"29":["NEF",[0,18,2,20,25]],"30":["HLF 20",[0,18]],"31":["RTH",[5]],"32":["FuStW",[6,19]],"33":["GW-Höhenrettung",[0,18]],"34":["ELW 2",[0,18]],"35":["leBefKw",[11]],"36":["MTW",[0,18]],"37":["TSF-W",[0,18]],"38":["KTW",[0,2,18,20,25]],"39":["GKW",[9]],"40":["MTW-TZ",[9]],"41":["MzGW (FGr N)",[9]],"42":["LKW K 9",[9]],"43":["BRmG R",[9]],"44":["Anh DLE",[9]],"45":["MLW 5",[9]],"46":["WLF",[0,18]],"47":["AB-Rüst",[0,18]],"48":["AB-Atemschutz",[0,18]],"49":["AB-Öl",[0,18]],"50":["GruKw",[11]],"51":["FüKW (Polizei)",[11,17]],"52":["GefKw",[6,11]],"53":["Dekon-P",[0,18]],"54":["AB-Dekon-P",[0,18]],"55":["KdoW-LNA",[2,20]],"56":["KdoW-OrgL",[2,20]],"57":["FwK",[0,18]],"58":["KTW Typ B",[12]],"59":["ELW 1 (SEG)",[12]],"60":["GW-San",[12]],"61":["Polizeihubschrauber",[13]],"62":["AB-Schlauch",[0,18]],"63":["GW-Taucher",[0,12,15,18]],"64":["GW-Wasserrettung",[0,12,15,18]],"65":["LKW 7 Lkr 19 tm",[9]],"66":["Anh MzB",[9]],"67":["Anh SchlB",[9]],"68":["Anh MzAB",[9]],"69":["Tauchkraftwagen",[9]],"70":["MZB",[0,12,15,18]],"71":["AB-MZB",[0,18]],"72":["WaWe 10",[11]],"73":["GRTW",[0,2,18,20,25]],"74":["NAW",[0,2,18,20,25]],"75":["FLF",[0,18]],"76":["Rettungstreppe",[0,18]],"77":["AB-Gefahrgut",[0,18]],"78":["AB-Einsatzleitung",[0,18]],"79":["SEK - ZF",[11,17]],"80":["SEK - MTF",[11,17]],"81":["MEK - ZF",[11,17]],"82":["MEK - MTF",[11,17]],"83":["GW-Werkfeuerwehr",[0,18]],"84":["ULF mit Löscharm",[0,18]],"85":["TM 50",[0,18]],"86":["Turbolöscher",[0,18]],"87":["TLF 4000",[0,18]],"88":["KLF",[0,18]],"89":["MLF",[0,18]],"90":["HLF 10",[0,18]],"91":["Rettungshundefahrzeug",[12,21]],"92":["Anh Hund",[9]],"93":["MTW-O",[9]],"94":["DHuFüKW",[6,11,17,19]],"95":["Polizeimotorrad",[6,19]],"96":["Außenlastbehälter (allgemein)",[13]],"97":["ITW",[0,2,18,20,25]],"98":["Zivilstreifenwagen",[6,19]],"100":["MLW 4",[9]],"101":["Anh SwPu",[9]],"102":["Anh 7",[9]],"103":["FuStW (DGL)",[6,19]],"104":["GW-L1",[0,18]],"105":["GW-L2",[0,18]],"106":["MTF-L",[0,18]],"107":["LF-L",[0,18]],"108":["AB-L",[0,18]],"109":["MzGW SB",[9]],"110":["NEA50",[9]],"111":["NEA50",[0,18]],"112":["NEA200",[9]],"113":["NEA200",[0]],"114":["GW-Lüfter",[0,18]],"115":["Anh Lüfter",[0,18]],"116":["AB-Lüfter",[0,18]],"117":["AB-Tank",[0,18]],"118":["Kleintankwagen",[0,18]],"119":["AB-Lösch",[0,18]],"120":["Tankwagen",[0,18]],"121":["GTLF",[0,18]],"122":["LKW 7 Lbw (FGr E)",[9]],"123":["LKW 7 Lbw (FGr WP)",[9]],"124":["MTW-OV",[9]],"125":["MTW-Tr UL",[9]],"126":["MTF Drohne",[0,18]],"127":["GW-UAS",[12]],"128":["ELW Drohne",[0,18]],"129":["ELW 2 Drohne",[0,18]],"130":["GW-Bt",[12]],"131":["Bt-Kombi",[12]],"132":["FKH",[12]],"133":["Bt LKW",[12]],"134":["Pferdetransporter klein",[11,24]],"135":["Pferdetransporter groß",[11,24]],"136":["Anh Pferdetransport",[11,24]],"137":["Zugfahrzeug Pferdetransport",[11,24]],"138":["GW-Verpflegung",[0,18]],"139":["GW-Küche",[0,18]],"140":["MTW-Verpflegung",[0,18]],"141":["FKH",[0,18]],"142":["AB-Küche",[0,18]],"143":["Anh Schlauch",[0,18]],"144":["FüKW (THW)",[9]],"145":["FüKomKW",[9]],"146":["Anh FüLa",[9]],"147":["FmKW",[9]],"148":["MTW-FGr K",[9]],"149":["GW-Bergrettung (NEF)",[25]],"150":["GW-Bergrettung",[25]],"151":["ELW Bergrettung",[25]],"152":["ATV",[25]],"153":["Hundestaffel (Bergrettung)",[25]],"154":["Schneefahrzeug",[25]],"155":["Anh Höhenrettung (Bergrettung)",[25]],"156":["Polizeihubschrauber mit verbauter Winde",[13]],"157":["RTH Winde",[5]],"158":["GW-Höhenrettung (Bergrettung)",[25]],"159":["Seenotrettungskreuzer",[26]],"160":["Seenotrettungsboot",[26]],"161":["Hubschrauber (Seenotrettung)",[28]],"162":["RW-Schiene",[0,18]],"163":["HLF Schiene",[0,18]],"164":["AB-Schiene",[0,18]],"165":["LauKw",[11]],"166":["PTLF 4000",[0,18]],"167":["SLF",[0,18]],"168":["Anh Sonderlöschmittel",[0,18]],"169":["AB-Sonderlöschmittel",[0,18]],"170":["AB-Wasser/Schaum",[0,18]],"171":["GW-TeSi",[12]],"172":["LKW Technik (Notstrom)",[12]],"173":["MTW-TeSi",[12]],"174":["Anh TeSi",[12]],"175":["Anh NEA 50",[12]],"176":["LKW 7 Lbw (FGr Log-V)",[9]],"177":["MTW-FGr Log-V",[9]],"178":["Anh 12 Lbw (FGr Log-V)",[9]],"179":["AB-NEA50",[0,18]],"180":["AB-NEA200",[0]],"181":["MzGW (FGr BrB)",[9]],"182":["Mobilkran",[9]],"183":["Anh Plattform (FGr BrB)",[9]],"184":["FuStW (AP)",[6,19,29]],"185":["GW-Tierrettung",[0,18]],"186":["Anh Tierrettung",[0,18]],"187":["TLF 3000 W",[0,18]],"188":["TLF 5000 W",[0,18]],"189":["GTLF 10000 W",[0,18]],"190":["GW-Waldbrand",[0,18]],"191":["Anh Waldbrand",[0,18]],"192":["AB-Waldbrand",[0,18]],"193":["ITH",[5]]};
  // Kleinwachen meldet die API als Typ 0/2/6 mit small_building. Hier zählen sie als 18/20/19.
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const typeOf = (b) => (b.small_building && SMALL_OF[b.building_type] != null ? SMALL_OF[b.building_type] : b.building_type);
  const bldName = (t) => (BLD[t] ? BLD[t][0] : 'Gebäudetyp ' + t);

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
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const num = (n) => Math.round(n).toLocaleString('de-DE');
  const km = (d) => (d < 10 ? d.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : num(d)) + ' km';

  /* ------------------------------------------------------------------ *
   * Daten
   * ------------------------------------------------------------------ */
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const asList = (d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : []));
  let D = null;            // { own, all, vehicles, alliance }
  let loading = null, loadError = '';
  const place = (b) => ({ id: b.id, name: String(b.caption || bldName(typeOf(b))), type: String(typeOf(b)), lat: Number(b.latitude), lng: Number(b.longitude), ext: (Array.isArray(b.extensions) ? b.extensions : []).filter((e) => e && e.available !== false).map((e) => String(e.caption)) });
  const located = (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0);

  function loadData(force) {
    if (loading) return loading;
    if (D && !force && (!S.alliance || D.alliance)) return Promise.resolve();
    loadError = '';
    const o = { force: !!force };
    const withAlliance = S.alliance;
    loading = Promise.all([lssJson('/api/buildings', o), lssJson('/api/vehicles', o), withAlliance ? lssJson('/api/alliance_buildings', o) : null])
      .then(([bl, vl, al]) => {
        const own = asList(bl).map(place).filter(located);
        const ids = new Set(own.map((p) => p.id));
        D = { own, all: own.concat(asList(al).map(place).filter((p) => located(p) && !ids.has(p.id))), vehicles: asList(vl), alliance: withAlliance };
        cache = {};
      })
      .catch((e) => { loadError = 'Daten konnten nicht geladen werden (' + (e.message || e) + ').'; })
      .finally(() => { loading = null; });
    return loading;
  }

  /* ---------- Arten und Standorte ---------- */
  let cache = {};
  const cached = (key, fn) => (key in cache ? cache[key] : (cache[key] = fn()));
  const places = () => (S.alliance && D.alliance ? D.all : D.own);
  const vehKeys = (v) => (v.vehicle_type_caption ? [String(v.vehicle_type), 'c:' + v.vehicle_type_caption] : [String(v.vehicle_type)]);

  function keyName(mode, key) {
    if (mode === 'b') return bldName(key);
    if (mode === 'v') return key.startsWith('c:') ? key.slice(2) + ' (eigene Klasse)' : (VEH[key] ? VEH[key][0] : 'Fahrzeugtyp ' + key);
    const i = key.indexOf(':');
    return bldName(key.slice(0, i)) + ' – ' + key.slice(i + 1);
  }
  // Alle Arten eines Modus mit Anzahl: vorhandene zuerst, dann alphabetisch
  function kinds(mode) {
    return cached('kinds|' + mode + '|' + S.alliance, () => {
      const n = {};
      const add = (k) => { n[k] = (n[k] || 0) + 1; };
      if (mode === 'v') { Object.keys(VEH).forEach((k) => { n[k] = 0; }); D.vehicles.forEach((v) => vehKeys(v).forEach(add)); }
      else if (mode === 'b') { Object.keys(BLD).forEach((k) => { n[k] = 0; }); places().forEach((p) => add(p.type)); }
      else {
        Object.entries(BLD).forEach(([t, b]) => b[1].forEach((x) => { n[t + ':' + x] = 0; }));
        places().forEach((p) => p.ext.forEach((x) => add(p.type + ':' + x)));
      }
      return Object.entries(n).map(([key, count]) => ({ key, count, name: keyName(mode, key) }))
        .sort((a, b) => (b.count > 0) - (a.count > 0) || a.name.localeCompare(b.name, 'de', { numeric: true }));
    });
  }
  // Standorte der gewählten Arten: [{ lat, lng, n, name }]
  function points() {
    const sel = S.sel[S.mode];
    return cached('pts|' + S.mode + '|' + S.alliance + '|' + JSON.stringify(sel), () => {
      const set = new Set(sel), out = [];
      if (!set.size) return out;
      if (S.mode === 'v') {
        const n = new Map();
        D.vehicles.forEach((v) => { if (vehKeys(v).some((k) => set.has(k))) n.set(v.building_id, (n.get(v.building_id) || 0) + 1); });
        D.own.forEach((p) => { if (n.has(p.id)) out.push({ lat: p.lat, lng: p.lng, name: p.name, n: n.get(p.id) }); });
      } else {
        places().forEach((p) => {
          const c = S.mode === 'b' ? (set.has(p.type) ? 1 : 0) : p.ext.filter((x) => set.has(p.type + ':' + x)).length;
          if (c) out.push({ lat: p.lat, lng: p.lng, name: p.name, n: c });
        });
      }
      return out;
    });
  }

  /* ---------- Rechnen ---------- */
  const RAD = Math.PI / 180, KM_DEG = 111.195, EARTH_KM = 40075.017;
  // Entfernung in km, für die hier nötigen Strecken genau genug und schnell
  function dist(a, b) {
    const x = (a.lng - b.lng) * Math.cos((a.lat + b.lat) / 2 * RAD), y = a.lat - b.lat;
    return Math.sqrt(x * x + y * y) * KM_DEG;
  }
  function around(at, pts, radius) {
    let n = 0, best = null, bd = Infinity;
    for (const p of pts) {
      const d = dist(at, p);
      if (d <= radius) n += p.n;
      if (d < bd) { bd = d; best = p; }
    }
    return { n, nearest: best, d: bd };
  }
  const ptsKey = () => S.mode + '|' + S.alliance + '|' + S.radius[S.mode] + '|' + JSON.stringify(S.sel[S.mode]);
  // Automatische Skala: 95 % der Standorte liegen darunter, damit einzelne Ballungen nicht alles andere blass machen
  function autoFull() {
    return cached('full|' + ptsKey(), () => {
      const pts = points();
      if (!pts.length) return 1;
      const step = Math.max(1, Math.floor(pts.length / 1500)), v = [];
      for (let i = 0; i < pts.length; i += step) v.push(around(pts[i], pts, S.radius[S.mode]).n);
      v.sort((a, b) => a - b);
      return Math.max(1, v[Math.floor((v.length - 1) * 0.95)]);
    });
  }
  const fullAt = () => S.full[S.mode] || autoFull();
  // Eigene Standorte ohne die gewählte Art im Umkreis; benachbarte werden zu einer Lücke zusammengefasst
  function gaps() {
    return cached('gaps|' + ptsKey(), () => {
      const pts = points(), r = S.radius[S.mode];
      if (!pts.length) return { missing: D.own.length, list: [] };
      const far = D.own.map((p) => ({ p, a: around(p, pts, r) })).filter((x) => x.a.d > r).sort((a, b) => b.a.d - a.a.d);
      const list = [];
      for (const x of far) {
        if (list.length >= 8) break;
        if (!list.some((y) => dist(x.p, y.p) <= r)) list.push(x);
      }
      return { missing: far.length, list };
    });
  }

  /* ---------- Vorgeschlagene Standorte ---------- */
  // Gebäudetypen, in denen die gewählten Erweiterungen oder Fahrzeuge stehen können
  function hostTypes() {
    const out = new Set(), sel = new Set(S.sel[S.mode]);
    if (S.mode === 'e') sel.forEach((k) => out.add(k.slice(0, k.indexOf(':'))));
    if (S.mode === 'v') {
      const seen = new Set();        // Typen ohne bekannte Gebäude: dort, wo sie heute schon stehen
      const types = new Set([...sel].filter((k) => !k.startsWith('c:')));
      D.vehicles.forEach((v) => { if (vehKeys(v).some((k) => sel.has(k))) { types.add(String(v.vehicle_type)); if (!VEH[v.vehicle_type]) seen.add(v.building_id); } });
      types.forEach((t) => (VEH[t] ? VEH[t][1] : []).forEach((b) => out.add(String(b))));
      D.own.forEach((p) => { if (seen.has(p.id)) out.add(p.type); });
    }
    return out;
  }
  /*
   * Schrittweise den Standort nehmen, der die meisten eigenen Gebäude ohne die gewählte Art abdeckt.
   * Für Erweiterungen und Fahrzeuge zählt ein vorhandenes passendes Gebäude doppelt, damit ein Neubau
   * nur vorgeschlagen wird, wo er deutlich mehr bringt.
   * Ergebnis: { missing, covered, list: [{ lat, lng, n, host: Gebäude | null, near: Gebäude }] }
   */
  function tips() {
    return cached('tips|' + S.tipMax + '|' + ptsKey(), () => {
      const pts = points(), r = S.radius[S.mode], out = { missing: 0, covered: 0, list: [] };
      if (!S.sel[S.mode].length) return out;
      const need = D.own.filter((p) => !pts.some((q) => dist(p, q) <= r)).sort((a, b) => a.lat - b.lat);
      out.missing = need.length;
      const open = new Uint8Array(need.length).fill(1), dLat = r / KM_DEG;
      const covers = (at) => {
        let lo = 0, hi = need.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (need[m].lat < at.lat - dLat) lo = m + 1; else hi = m; }
        const res = [];
        for (let i = lo; i < need.length && need[i].lat <= at.lat + dLat; i++) if (open[i] && dist(at, need[i]) <= r) res.push(i);
        return res;
      };
      const score = (c) => covers(c).length * (c.host ? 2 : 1);
      const pick = (cands) => {
        cands.forEach((c) => { c.n = score(c); });
        while (out.list.length < S.tipMax) {
          // Die Abdeckung wird nur kleiner: Es genügt, den jeweils besten Kandidaten neu zu zählen
          let best = null;
          for (;;) {
            best = cands.reduce((a, c) => (!a || c.n > a.n ? c : a), null);
            if (!best || !best.n) return;
            const n = score(best);
            if (n === best.n) break;
            best.n = n;
          }
          let at = { lat: best.lat, lng: best.lng }, got = covers(at);
          if (!best.host) {
            // Neubau in die Mitte der abgedeckten Gebäude rücken, solange nichts verloren geht
            const mid = { lat: got.reduce((s, i) => s + need[i].lat, 0) / got.length, lng: got.reduce((s, i) => s + need[i].lng, 0) / got.length }, g2 = covers(mid);
            if (g2.length >= got.length) { at = mid; got = g2; }
          }
          got.forEach((i) => { open[i] = 0; });
          best.n = 0;
          out.covered += got.length;
          out.list.push({ lat: at.lat, lng: at.lng, n: got.length, host: best.host || null, near: best.host || around(at, D.own.map((p) => Object.assign({ n: 1 }, p)), r).nearest });
        }
      };
      const hosts = hostTypes();
      const cands = hosts.size ? D.own.filter((p) => hosts.has(p.type)).map((p) => ({ lat: p.lat, lng: p.lng, host: p })) : [];
      // Mögliche Neubauten: je Rasterfeld die Mitte der nicht abgedeckten Gebäude
      const f = {}, step = dLat / 3;
      need.forEach((p) => {
        const k = Math.floor(p.lat / step) + '|' + Math.floor(p.lng * Math.cos(Math.round(p.lat) * RAD) / step), c = f[k] || (f[k] = { lat: 0, lng: 0, c: 0 });
        c.lat += p.lat; c.lng += p.lng; c.c++;
      });
      pick(cands.concat(Object.values(f).map((c) => ({ lat: c.lat / c.c, lng: c.lng / c.c }))));
      return out;
    });
  }

  /* ------------------------------------------------------------------ *
   * Ebene auf der Karte
   * ------------------------------------------------------------------ */
  // Je eine Farbe von hell nach dunkel: Violett = Anzahl, Rot = Lücke. Beide heben sich von der Karte ab.
  const RAMP = {
    heat: [[186, 146, 246], [150, 98, 222], [112, 50, 180], [62, 10, 115]],
    gap: [[250, 180, 160], [235, 110, 85], [195, 40, 35], [110, 5, 15]],
  };
  const ALPHA = [0.5, 1];
  function color(ramp, t) {
    const x = Math.min(1, Math.max(0, t)) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(x)), f = x - i;
    return ramp[i].map((c, k) => Math.round(c + (ramp[i + 1][k] - c) * f));
  }
  const alphaAt = (t) => ALPHA[0] + (ALPHA[1] - ALPHA[0]) * Math.min(1, Math.max(0, t));
  function lut(view) {
    const out = new Uint8ClampedArray(256 * 4);
    for (let i = 0; i < 256; i++) out.set([...color(RAMP[view], i / 255), Math.round(255 * alphaAt(i / 255))], i * 4);
    return out;
  }
  const LUT = { heat: lut('heat'), gap: lut('gap') };
  const GAP_SPAN = 3;     // Lücke: hellste Farbe ab Umkreis, dunkelste ab dem 3-Fachen
  const MIN_PX = 9;       // weit herausgezoomt: Punkte bleiben sichtbar
  const PAD = 0.2;        // Rand um den Kartenausschnitt, damit beim Schieben nichts fehlt

  let map = null, canvas = null, corner = null;
  const isLeaflet = (m) => !!(m && typeof m.getPanes === 'function' && typeof m.latLngToLayerPoint === 'function' && window.L);
  const world = (lat, lng, size) => {
    const s = Math.sin(Math.min(85, Math.max(-85, lat)) * RAD);
    return [(lng + 180) / 360 * size, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size];
  };
  const pxPerKm = (lat, size) => size / (EARTH_KM * Math.cos(lat * RAD));

  function pane(name, z) {
    if (typeof map.createPane !== 'function') return map.getPanes().overlayPane;
    let p = map.getPane(name);
    if (!p) {
      p = map.createPane(name);
      p.style.zIndex = z;
      p.style.pointerEvents = 'none';
    }
    return p;
  }

  /* ---------- Marker der Vorschläge ---------- */
  let tipLayer = null, tipShown = null, tipMarkers = [];
  const tipTitle = (t) => (t.host ? t.host.name : S.mode === 'b' ? 'Neubau' : 'Neue Wache') + (t.host ? '' : ' bei ' + t.near.name);
  function drawTips() {
    const list = S.on && S.tips && D ? tips().list : null;
    if (list === tipShown) return;     // beim Schieben und Zoomen bleibt alles stehen
    tipShown = list;
    if (tipLayer) map.removeLayer(tipLayer);
    tipLayer = null; tipMarkers = [];
    if (!list || !list.length) return;
    const L = window.L, r = S.radius[S.mode], what = selText();
    const own = typeof map.createPane === 'function';
    if (own) pane('lssHeatmapTippPane', 590);     // unter den Symbolen des Spiels (600), damit Einsätze anklickbar bleiben
    tipLayer = L.layerGroup();
    list.forEach((t, i) => {
      const m = L.marker([t.lat, t.lng], Object.assign({
        icon: L.divIcon({ className: 'lhm-tip' + (t.host ? ' host' : ''), html: String(i + 1), iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -13] }),
        title: 'Vorschlag ' + (i + 1) + ': ' + tipTitle(t), keyboard: false,
      }, own ? { pane: 'lssHeatmapTippPane' } : {}));
      const area = L.circle([t.lat, t.lng], Object.assign({ radius: r * 1000, color: '#00695c', weight: 2, fill: false, interactive: false }, own ? { pane: 'lssHeatmapTippPane' } : {}));
      m.bindPopup(h('div', { class: 'lhm-pop' }, h('b', null, 'Vorschlag ' + (i + 1)), h('br'), what, h('br'),
        t.host ? ['Vorhandene Wache: ', h('a', { href: '/buildings/' + t.host.id, class: 'lightbox-open' }, t.host.name)] : tipTitle(t), h('br'),
        'Deckt ' + num(t.n) + (t.n === 1 ? ' weiteres eigenes Gebäude' : ' weitere eigene Gebäude') + ' im Umkreis von ' + km(r) + ' ab.'));
      m.on('popupopen', () => { if (tipLayer) tipLayer.addLayer(area); });
      m.on('popupclose', () => { if (tipLayer) tipLayer.removeLayer(area); });
      tipLayer.addLayer(m);
      tipMarkers.push(m);
    });
    tipLayer.addTo(map);
  }
  // Für jede Zelle im Umkreis (in px) eines Punkts fn(Index, Abstand²) aufrufen
  function splat(g, x, y, r, fn) {
    const c = g.cell, r2 = r * r;
    const x0 = Math.max(0, Math.ceil((x - r) / c - 0.5)), x1 = Math.min(g.w - 1, Math.floor((x + r) / c - 0.5));
    const y0 = Math.max(0, Math.ceil((y - r) / c - 0.5)), y1 = Math.min(g.h - 1, Math.floor((y + r) / c - 0.5));
    for (let j = y0; j <= y1; j++) {
      const dy = (j + 0.5) * c - y;
      for (let i = x0; i <= x1; i++) {
        const dx = (i + 0.5) * c - x, d2 = dx * dx + dy * dy;
        if (d2 <= r2) fn(j * g.w + i, d2);
      }
    }
  }
  function draw() {
    if (!map) return;
    drawTips();
    if (!S.on || !D) { if (canvas) canvas.style.display = 'none'; return; }
    const size = map.getSize();
    if (!size.x || !size.y) return;
    if (!canvas) {
      canvas = h('canvas', { id: 'lhm-canvas', class: 'leaflet-zoom-animated', 'aria-hidden': 'true' });
      pane('lssHeatmapPane', 350).append(canvas)   // über den Kacheln (200), unter Linien (400) und Symbolen (600);
    }
    const zoom = map.getZoom(), ws = 256 * Math.pow(2, zoom);
    const pad = [Math.round(size.x * PAD), Math.round(size.y * PAD)];
    const nw = map.containerPointToLatLng([-pad[0], -pad[1]]);
    const [ox, oy] = world(nw.lat, nw.lng, ws);
    const radius = S.radius[S.mode], ctr = map.getCenter();
    const rPx = radius * pxPerKm(ctr.lat, ws);
    const pts = points();
    // Feine Zellen, solange das Rechnen flüssig bleibt; bei sehr vielen Standorten und großem Umkreis gröbere
    const reach = S.view === 'gap' ? GAP_SPAN * rPx : rPx, areaPx = (size.x + 2 * pad[0]) * (size.y + 2 * pad[1]);
    const work = pts.length * Math.min(areaPx, Math.PI * reach * reach) + (S.view === 'gap' ? D.own.length * Math.min(areaPx, Math.PI * rPx * rPx) : 0);
    const cell = [3, 4, 5, 6, 8].find((c) => work / (c * c) < 5e7) || 10;
    const g = { cell, w: Math.ceil((size.x + 2 * pad[0]) / cell), h: Math.ceil((size.y + 2 * pad[1]) / cell) };
    const cells = g.w * g.h;
    const img = new ImageData(g.w, g.h), px = img.data;
    const put = (i, view, t) => { const k = Math.min(255, Math.max(0, Math.round(t * 255))) * 4, L = LUT[view]; px[i * 4] = L[k]; px[i * 4 + 1] = L[k + 1]; px[i * 4 + 2] = L[k + 2]; px[i * 4 + 3] = L[k + 3]; };
    const each = (list, fn) => { for (const p of list) { const [x, y] = world(p.lat, p.lng, ws); fn(p, x - ox, y - oy, pxPerKm(p.lat, ws)); } };

    if (S.view === 'heat' && pts.length) {
      // Anzahl im Umkreis: innen voll gezählt, am Rand weich auslaufend
      const v = new Float32Array(cells), full = fullAt();
      each(pts, (p, x, y, ppk) => {
        const r = Math.max(MIN_PX, radius * ppk), r2 = r * r;
        splat(g, x, y, r, (i, d2) => { const q = d2 / r2; v[i] += q < 0.5 ? p.n : p.n * (1 - q) * 2; });
      });
      for (let i = 0; i < cells; i++) {
        if (!v[i]) continue;
        put(i, 'heat', full > 1 ? (v[i] - 1) / (full - 1) : 1);
        if (v[i] < 1) px[i * 4 + 3] *= v[i];
      }
    } else if (S.view === 'gap' && S.sel[S.mode].length) {
      // Lücke: ein eigener Standort ist im Umkreis, die gewählte Art aber nicht
      const near = new Float32Array(cells).fill(Infinity), area = new Uint8Array(cells);
      each(D.own, (p, x, y, ppk) => splat(g, x, y, Math.max(MIN_PX, radius * ppk), (i) => { area[i] = 1; }));
      each(pts, (p, x, y, ppk) => {
        const k = 1 / (ppk * ppk);
        // Mindestens so groß wie die Fläche der Standorte, sonst sähe weit herausgezoomt alles nach Lücke aus
        const min = radius * ppk < MIN_PX ? MIN_PX : 0;
        splat(g, x, y, Math.max(min, radius * GAP_SPAN * ppk), (i, d2) => { const d = min && d2 <= min * min ? 0 : d2 * k; if (d < near[i]) near[i] = d; });
      });
      for (let i = 0; i < cells; i++) {
        if (!area[i]) continue;
        const t = (Math.sqrt(near[i]) / radius - 1) / (GAP_SPAN - 1);
        if (t > 0) put(i, 'gap', t);
      }
    }
    canvas.width = g.w; canvas.height = g.h;
    canvas.getContext('2d').putImageData(img, 0, 0);
    Object.assign(canvas.style, { display: '', width: g.w * cell + 'px', height: g.h * cell + 'px', opacity: S.opacity / 100 });
    canvas._nw = nw; canvas._zoom = zoom;
    window.L.DomUtil.setPosition(canvas, map.latLngToLayerPoint(nw));
  }
  // Beim Zoomen mit der Karte mitwachsen, danach wird neu gerechnet
  function onZoomAnim(e) {
    if (!canvas || canvas.style.display === 'none' || !canvas._nw) return;
    if (typeof map._latLngToNewLayerPoint !== 'function' || !window.L.DomUtil.setTransform) { canvas.style.display = 'none'; return; }
    window.L.DomUtil.setTransform(canvas, map._latLngToNewLayerPoint(canvas._nw, e.zoom, e.center), Math.pow(2, e.zoom - canvas._zoom));
  }
  let frame = 0;
  function redraw() { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); }

  /* ------------------------------------------------------------------ *
   * Knopf und Legende auf der Karte
   * ------------------------------------------------------------------ */
  let ui = { q: '', own: false };
  const unit = (n) => (S.mode === 'v' ? (n === 1 ? 'Fahrzeug' : 'Fahrzeuge') : S.mode === 'b' ? 'Gebäude' : n === 1 ? 'Erweiterung' : 'Erweiterungen');
  const selText = () => { const s = S.sel[S.mode].map((k) => keyName(S.mode, k)); return s.length > 2 ? s.slice(0, 2).join(', ') + ' und ' + (s.length - 2) + ' weitere' : s.join(', '); };
  const gradient = (view) => 'linear-gradient(90deg,' + [0, 0.25, 0.5, 0.75, 1].map((t) => 'rgba(' + color(RAMP[view], t).join(',') + ',' + alphaAt(t) + ') ' + t * 100 + '%').join(',') + ')';

  function addControl() {
    if (corner) corner.remove();
    const C = window.L.Control.extend({
      options: { position: S.pos },
      onAdd: () => {
        const el = h('div', { id: 'lhm-ctl', class: 'leaflet-control' });
        window.L.DomEvent.disableClickPropagation(el);
        if (window.L.DomEvent.disableScrollPropagation) window.L.DomEvent.disableScrollPropagation(el);
        return el;
      },
    });
    const c = new C();
    map.addControl(c);
    corner = { remove: () => map.removeControl(c) };
    renderControl();
  }
  function renderControl() {
    const el = document.getElementById('lhm-ctl');
    if (!el) return;
    el.className = 'leaflet-control lhm' + (S.theme === 'light' ? ' light' : '');
    el.innerHTML = '';
    const r = S.radius[S.mode], sel = S.sel[S.mode];
    let body = null;
    if (S.on) {
      if (loadError) body = h('div', { class: 'err' }, loadError);
      else if (!D) body = h('div', { class: 'muted' }, 'Lädt …');
      else if (!sel.length) body = h('div', { class: 'muted' }, 'Noch keine Art gewählt.');
      else {
        const f = fullAt(), gap = S.view === 'gap';
        body = [h('div', { class: 'lhm-title' }, gap ? 'Lücken: ' + selText() : selText()),
          h('div', { class: 'lhm-bar', style: { background: gradient(S.view) + ',#e9ecd9' } }),
          h('div', { class: 'lhm-scale' }, h('span', null, gap ? 'über ' + km(r) : '1'), h('span', null, gap ? 'ab ' + km(r * GAP_SPAN) + ' entfernt' : f > 1 ? 'ab ' + num(f) : '')),
          h('div', { class: 'muted' }, gap ? 'Entfernung zum nächsten Standort' : unit(2) + ' im Umkreis von ' + km(r)),
          h('div', { id: 'lhm-read', 'aria-live': 'off' }, 'Maus über die Karte bewegen')];
      }
    }
    el.append(h('div', { class: 'lhm-btns' },
      h('button', { type: 'button', class: 'lhm-btn', title: 'Heatmap einstellen', onclick: togglePanel }, 'Heatmap'),
      h('button', { type: 'button', class: 'lhm-btn' + (S.on ? ' on' : ''), 'aria-pressed': String(S.on), title: S.on ? 'Heatmap ausblenden' : 'Heatmap einblenden', onclick: () => setOn(!S.on) }, S.on ? 'An' : 'Aus')));
    if (body) el.append(h('div', { class: 'lhm-legend' }, body));
  }
  let readFrame = 0;
  function onMouse(e) {
    if (!S.on || !D || !e.latlng) return;
    cancelAnimationFrame(readFrame);
    readFrame = requestAnimationFrame(() => {
      const el = document.getElementById('lhm-read');
      if (!el || !D) return;
      const pts = points();
      if (!pts.length) { el.textContent = 'Davon gibt es noch keinen Standort.'; return; }
      const a = around(e.latlng, pts, S.radius[S.mode]);
      el.innerHTML = '';
      el.append(h('b', null, num(a.n) + ' ' + unit(a.n)), ' hier im Umkreis', h('br'), 'Nächster Standort: ' + km(a.d) + ', ' + a.nearest.name);
    });
  }

  /* ------------------------------------------------------------------ *
   * Einstellungsfenster (verschiebbar, verdeckt die Karte nicht)
   * ------------------------------------------------------------------ */
  let liveTimer = 0;
  function changed(what) {
    save();
    clearTimeout(liveTimer);
    if (what !== 'live') { redraw(); renderControl(); renderPanel(); return; }
    // Beim Ziehen am Regler erst rechnen, wenn er kurz stillsteht
    liveTimer = setTimeout(() => { redraw(); renderControl(); renderInfo(); }, 80);
  }
  function refresh(force) {
    const p = loadData(force);
    renderControl(); renderPanel();
    return p.then(() => { redraw(); renderControl(); renderPanel(); });
  }
  function setOn(on) {
    S.on = on; save();
    if (on) { refresh(); if (!S.sel[S.mode].length) openPanel(); } else { redraw(); renderControl(); renderPanel(); }
  }
  const panel = () => document.getElementById('lhm-panel');
  function togglePanel() { if (panel()) panel().remove(); else openPanel(); }
  function openPanel() {
    if (panel()) return;
    const box = h('div', { id: 'lhm-panel', class: 'lhm', role: 'dialog', 'aria-label': 'Heatmap' },
      h('header', { onpointerdown: drag }, h('b', null, 'Heatmap'), h('span', { class: 'muted' }, 'v' + VERSION),
        h('button', { type: 'button', class: 'lhm-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: () => box.remove() }, '×')),
      h('div', { id: 'lhm-body' }));
    document.body.append(box);
    const m = map && map.getContainer().getBoundingClientRect();
    const w = box.offsetWidth;
    // Neben der Karte ist oft kein Platz: rechts oben auf die Karte, ganz im Fenster
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, (m ? m.right : innerWidth) - w - 12)) + 'px';
    box.style.top = Math.max(8, Math.min(innerHeight - 420, (m ? m.top : 60) + 12)) + 'px';
    box.style.maxHeight = Math.max(260, innerHeight - parseFloat(box.style.top) - 8) + 'px';
    renderPanel();
    if (map) refresh();
  }
  function drag(e) {
    if (e.target.closest('button')) return;
    const box = panel(), r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    e.preventDefault();
    const move = (ev) => {
      box.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx)) + 'px';
      box.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px';
    };
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  const seg = (list, cur, fn, label) => h('div', { class: 'lhm-seg', role: 'group', 'aria-label': label }, list.map(([k, l]) =>
    h('button', { type: 'button', class: k === cur ? 'on' : '', 'aria-pressed': String(k === cur), onclick: () => fn(k) }, l)));
  // Regler mit Zahlenfeld
  function slider(label, value, min, max, suffix, fn) {
    const a = h('input', { type: 'range', min, max, step: 1, value, 'aria-label': label });
    const b = h('input', { type: 'number', min, max, step: 1, value, 'aria-label': label + ' als Zahl' });
    a.addEventListener('input', () => { b.value = a.value; fn(Number(a.value)); });
    b.addEventListener('change', () => { const x = Math.round(clamp(b.value || min, min, max, min)); a.value = b.value = x; fn(x); });
    return h('div', { class: 'lhm-row' }, h('span', { class: 'lhm-lab' }, label), a, b, h('span', null, suffix));
  }

  function renderPanel() {
    const box = panel();
    if (!box) return;
    box.className = 'lhm' + (S.theme === 'light' ? ' light' : '');
    const body = document.getElementById('lhm-body'), scroll = body.scrollTop;
    const listTop = (document.getElementById('lhm-list') || {}).scrollTop || 0;
    body.innerHTML = '';
    if (!map) {
      body.append(h('p', null, 'Die Heatmap braucht die normale Spielkarte (OpenStreetMap). Auf dieser Seite wurde sie nicht gefunden. Nutzt du die Apple-Karte, stelle sie in den Spieleinstellungen um.'));
      return;
    }
    const mode = S.mode;
    body.append(
      h('div', { class: 'lhm-row' },
        h('label', null, h('input', { type: 'checkbox', checked: S.on, onchange: (e) => setOn(e.target.checked) }), ' Auf der Karte zeigen'),
        h('button', { type: 'button', class: 'lhm-btn', style: { marginLeft: 'auto' }, disabled: !!loading, title: 'Gebäude und Fahrzeuge neu vom Spiel laden', onclick: () => refresh(true) }, loading ? 'Lädt …' : 'Daten neu laden')),
      seg(MODES, mode, (k) => { S.mode = k; ui.q = ''; changed(); }, 'Was zeigen'),
      seg([['heat', 'Anzahl im Umkreis'], ['gap', 'Lücken']], S.view, (k) => { S.view = k; changed(); }, 'Ansicht'));
    if (loadError) body.append(h('p', { class: 'err' }, loadError));
    if (!D) { if (!loadError) body.append(h('p', { class: 'muted' }, 'Gebäude und Fahrzeuge werden geladen …')); return; }

    // Auswahl
    const sel = S.sel[mode];
    const toggle = (k, on) => { S.sel[mode] = on ? [...sel.filter((x) => x !== k), k] : sel.filter((x) => x !== k); if (on && !S.on) S.on = true; changed(); };
    const list = h('div', { id: 'lhm-list' });
    const fill = () => {
      const q = ui.q.trim().toLowerCase();
      const rows = kinds(mode).filter((x) => (!ui.own || x.count || sel.includes(x.key)) && (!q || x.name.toLowerCase().includes(q)));
      list.innerHTML = '';
      list.append(...rows.map((x) => h('label', { class: x.count ? '' : 'muted' },
        h('input', { type: 'checkbox', checked: sel.includes(x.key), onchange: (e) => toggle(x.key, e.target.checked) }), h('span', null, x.name), h('span', { class: 'n' }, num(x.count)))));
      if (!rows.length) list.append(h('p', { class: 'muted' }, 'Nichts gefunden.'));
    };
    fill();
    body.append(
      h('div', { class: 'lhm-row' },
        h('input', { type: 'search', placeholder: 'Suchen …', 'aria-label': 'Art suchen', value: ui.q, oninput: (e) => { ui.q = e.target.value; fill(); } }),
        h('label', null, h('input', { type: 'checkbox', checked: ui.own, onchange: (e) => { ui.own = e.target.checked; fill(); } }), ' nur vorhandene')),
      sel.length ? h('div', { class: 'lhm-chips' }, sel.map((k) => h('button', { type: 'button', title: 'Abwählen', onclick: () => toggle(k, false) }, keyName(mode, k) + ' ×')),
        sel.length > 1 && h('button', { type: 'button', class: 'plain', onclick: () => { S.sel[mode] = []; changed(); } }, 'Alle abwählen')) : '',
      list,
      slider('Umkreis', S.radius[mode], 1, 100, 'km', (x) => { S.radius[mode] = x; changed('live'); }));
    if (mode !== 'v') body.append(h('div', { class: 'lhm-row' }, h('label', null, h('input', { type: 'checkbox', checked: S.alliance, onchange: (e) => { S.alliance = e.target.checked; save(); refresh(); } }), ' Verbandsgebäude mitzählen')));
    body.append(h('div', { class: 'lhm-row' },
      h('label', { title: 'Marker an Stellen, die möglichst viele deiner Gebäude ohne die gewählte Art abdecken' }, h('input', { type: 'checkbox', checked: S.tips, onchange: (e) => { S.tips = e.target.checked; if (S.tips) S.on = true; changed(); } }), ' Vorgeschlagene Standorte'),
      S.tips && h('label', { style: { marginLeft: 'auto' } }, 'höchstens ', h('input', { type: 'number', min: 1, max: 50, value: S.tipMax, onchange: (e) => { S.tipMax = Math.round(clamp(e.target.value || 10, 1, 50, 10)); e.target.value = S.tipMax; changed('live'); } }))));
    body.append(h('div', { id: 'lhm-info' }));
    body.append(h('details', { open: ui.more, ontoggle: (e) => { ui.more = e.target.open; } }, h('summary', null, 'Darstellung'),
      S.view === 'heat' && h('div', { class: 'lhm-row' }, h('span', { class: 'lhm-lab' }, 'Dunkelste Farbe ab'),
        h('input', { type: 'number', min: 1, max: 9999, placeholder: 'auto', value: S.full[mode] || '', 'aria-label': 'Dunkelste Farbe ab dieser Anzahl', onchange: (e) => { S.full[mode] = Math.round(clamp(e.target.value || 0, 0, 9999, 0)); e.target.value = S.full[mode] || ''; changed('live'); } }),
        h('span', { class: 'muted' }, 'leer = automatisch')),
      slider('Deckkraft', S.opacity, 20, 100, '%', (x) => { S.opacity = x; save(); if (canvas) canvas.style.opacity = x / 100; }),
      h('div', { class: 'lhm-row' }, h('span', { class: 'lhm-lab' }, 'Knopf auf der Karte'), h('select', { 'aria-label': 'Position des Knopfs', onchange: (e) => { S.pos = e.target.value; save(); addControl(); } }, POSITIONS.map(([k, l]) => h('option', { value: k, selected: S.pos === k }, l)))),
      h('div', { class: 'lhm-row' }, h('span', { class: 'lhm-lab' }, 'Farbschema'), h('select', { 'aria-label': 'Farbschema', onchange: (e) => { S.theme = e.target.value; changed(); } }, [['dark', 'Dunkel'], ['light', 'Hell']].map(([k, l]) => h('option', { value: k, selected: S.theme === k }, l))))));
    renderInfo();
    body.scrollTop = scroll; list.scrollTop = listTop;
  }
  // Zusammenfassung und die größten Lücken
  function renderInfo() {
    const el = document.getElementById('lhm-info');
    if (!el || !D) return;
    el.innerHTML = '';
    renderStats(el);
    if (S.tips && S.sel[S.mode].length) renderTips(el);
  }
  function renderTips(el) {
    const t = tips();
    if (!t.missing) { if (S.view === 'heat') el.append(h('p', null, 'Keine Vorschläge nötig: Alle deine Gebäude haben das im Umkreis.')); return; }
    el.append(h('p', null, (t.list.length === 1 ? '1 Vorschlag deckt ' : num(t.list.length) + ' Vorschläge decken ') + num(t.covered) + ' von ' + num(t.missing) + ' Gebäuden ohne Abdeckung ab.'),
      S.mode === 'b' ? '' : h('p', { class: 'muted' }, 'Runde Marker: vorhandene Wache. Eckige Marker: Neubau.'),
      h('ol', null, t.list.map((x, i) => h('li', null, h('button', { type: 'button', class: 'plain', title: tipTitle(x), onclick: () => { jump(x); draw(); if (tipMarkers[i]) tipMarkers[i].openPopup(); } }, tipTitle(x)), h('span', { class: 'n' }, '+' + num(x.n))))));
  }
  function renderStats(el) {
    if (!S.sel[S.mode].length) { el.append(h('p', { class: 'muted' }, 'Wähle oben eine oder mehrere Arten. Mehrere werden zusammengezählt.')); return; }
    const pts = points(), r = S.radius[S.mode], total = pts.reduce((s, p) => s + p.n, 0);
    if (!pts.length) { el.append(h('p', null, 'Davon hast du noch nichts.')); return; }
    if (S.view === 'heat') { el.append(h('p', { class: 'muted' }, num(total) + ' ' + unit(total) + ' an ' + num(pts.length) + (pts.length === 1 ? ' Standort.' : ' Standorten.'))); return; }
    const g = gaps();
    el.append(h('p', null, g.missing
      ? num(g.missing) + ' von ' + num(D.own.length) + ' eigenen Gebäuden haben im Umkreis von ' + km(r) + ' nichts davon.'
      : 'Keine Lücke: Alle deine Gebäude haben im Umkreis von ' + km(r) + ' mindestens einen Standort.'));
    if (g.list.length && !S.tips) {      // mit Vorschlägen steht deren Liste hier
      el.append(h('p', { class: 'muted' }, 'Größte Lücken (Klick springt hin):'),
        h('ol', null, g.list.map((x) => h('li', null, h('button', { type: 'button', class: 'plain', title: 'Nächster Standort: ' + x.a.nearest.name, onclick: () => jump(x.p) }, x.p.name), h('span', { class: 'n' }, km(x.a.d))))));
    }
  }
  function jump(p) {
    if (!S.on) setOn(true);
    // Zoomstufe, bei der die Lücke samt Umgebung in die Karte passt
    const size = map.getSize(), want = Math.min(size.x, size.y) / (6 * S.radius[S.mode]);
    map.setView([p.lat, p.lng], Math.round(clamp(Math.log2(want / pxPerKm(p.lat, 256)), 5, 14, 10)));
  }

  /* ---------- Stil ---------- */
  const CSS = `
  .lhm{--bg:#1e2126;--bg2:#262a30;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-line:#4a505a;--btn:#33383f;--accent:#8b5fd0;--err:#ff7b72;background:var(--bg);color:var(--fg);font:12px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;border:1px solid var(--line);border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.35)}
  .lhm.light{--bg:#fff;--bg2:#f6f6f6;--fg:#222;--fg2:#666;--line:#d5d5d5;--in-bg:#fff;--in-line:#c4c4c4;--btn:#f0f0f0;--accent:#7032b4;--err:#c9302c}
  .lhm *{box-sizing:border-box}
  .lhm label,.lhm span,.lhm b,.lhm p,.lhm li,.lhm summary{color:var(--fg);font-size:12px}
  .lhm .muted,.lhm .muted span{color:var(--fg2)}
  .lhm .err{color:var(--err)}
  .lhm p{margin:4px 0}
  .lhm label{margin:0;font-weight:normal;cursor:pointer}
  .lhm input[type=checkbox]{margin:0;vertical-align:-2px}
  .lhm-btn{border:1px solid var(--in-line);background:var(--btn);color:var(--fg);border-radius:4px;padding:3px 9px;cursor:pointer;font:inherit}
  .lhm-btn.on{background:var(--accent);border-color:var(--accent);color:#fff}
  .lhm-btn:disabled{opacity:.6;cursor:default}
  .lhm button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
  #lhm-ctl{padding:4px;max-width:230px}
  .lhm-btns{display:flex;gap:4px}
  .lhm-legend{padding:6px 4px 2px;width:210px}
  .lhm-title{font-weight:600;overflow-wrap:anywhere}
  .lhm-bar{height:10px;border-radius:3px;margin:4px 0 2px;box-shadow:inset 0 0 0 1px var(--line)}
  .lhm-scale{display:flex;justify-content:space-between}
  #lhm-read{margin-top:4px;padding-top:4px;border-top:1px solid var(--line);min-height:54px;overflow-wrap:anywhere}
  #lhm-panel{position:fixed;z-index:9000;width:330px;max-width:calc(100vw - 16px);display:flex;flex-direction:column}
  #lhm-panel header{display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--line);cursor:move;touch-action:none;user-select:none}
  #lhm-panel header b{font-size:14px}
  .lhm-x{margin-left:auto;border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lhm-body{overflow:auto;padding:8px 10px}
  .lhm-row{display:flex;gap:6px;align-items:center;margin:6px 0}
  .lhm-lab{flex:0 0 74px}
  .lhm details .lhm-lab{flex-basis:118px}
  .lhm input[type=range]{flex:1;min-width:0;accent-color:var(--accent);margin:0}
  .lhm input[type=search]{flex:1;min-width:0}
  .lhm input[type=search],.lhm input[type=number],.lhm select{height:26px;border:1px solid var(--in-line);border-radius:3px;padding:2px 6px;background:var(--in-bg);color:var(--fg);font:inherit}
  .lhm input[type=number]{width:58px}
  .lhm-seg{display:flex;margin:6px 0;border:1px solid var(--in-line);border-radius:4px;overflow:hidden}
  .lhm-seg button{flex:1;border:0;background:var(--btn);color:var(--fg);padding:4px 6px;cursor:pointer;font:inherit}
  .lhm-seg button+button{border-left:1px solid var(--in-line)}
  .lhm-seg button.on{background:var(--accent);color:#fff}
  #lhm-list{height:170px;overflow:auto;border:1px solid var(--line);border-radius:4px;background:var(--bg2);padding:2px 0}
  #lhm-list label{display:flex;gap:7px;align-items:flex-start;padding:2px 8px}
  #lhm-list label:hover{background:var(--btn)}
  #lhm-list p{padding:0 8px}
  #lhm-list input{margin-top:2px}
  .lhm .n{margin-left:auto;padding-left:8px;white-space:nowrap;font-variant-numeric:tabular-nums}
  .lhm-chips{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;max-height:80px;overflow:auto}
  .lhm-chips button:not(.plain){border:1px solid var(--accent);background:none;color:var(--fg);border-radius:10px;padding:1px 8px;cursor:pointer;font:inherit}
  .lhm .plain{border:0;background:none;padding:1px 0;color:var(--fg);text-decoration:underline;cursor:pointer;font:inherit;text-align:left}
  .lhm ol{margin:2px 0;padding-left:20px}
  .lhm li{padding:1px 0}
  .lhm li button{max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}
  .lhm li .n{float:right}
  .lhm details{border-top:1px solid var(--line);margin-top:6px;padding-top:6px}
  .lhm summary{cursor:pointer;display:list-item}
  .lhm-tip{background:#00897b;color:#fff;border:2px solid #fff;border-radius:4px;box-shadow:0 1px 5px rgba(0,0,0,.6);font:bold 12px/22px Arial,sans-serif;text-align:center;cursor:pointer;pointer-events:auto}
  .lhm-tip.host{border-radius:50%}
  #lhm-canvas{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;max-width:none}
  `;
  document.head.append(h('style', { id: 'lhm-style' }, CSS));

  /* ---------- Start: warten, bis das Spiel die Karte angelegt hat ---------- */
  function start(tries) {
    // window.map ist vor dem Start der Karte das HTML-Element #map
    if (!isLeaflet(window.map)) { if (tries < 60) setTimeout(() => start(tries + 1), 500); return; }
    map = window.map;
    map.on('moveend', redraw);
    map.on('resize', redraw);
    map.on('zoomanim', onZoomAnim);
    map.on('mousemove', onMouse);
    map.on('click', onMouse);       // Tippen auf dem Handy
    addControl();
    if (S.on) refresh(); else renderPanel();
  }
  start(0);

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    if (document.getElementById('lhm-nav')) return;
    const item = () => h('li', { id: 'lhm-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openPanel(); } },
        h('span', { class: 'glyphicon glyphicon-map-marker', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }), 'Heatmap'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); }
  }
  addProfileEntry(0);

  // Für Tests ohne Spiel
  window.__lssHeatmap = { open: openPanel, draw, points, gaps, tips, kinds, around, dist, autoFull, settings: () => S, refresh, VERSION };
})();
    } }),
    /* ===== Modul: Landkreise 0.2.0 (lss-landkreise/LSS-Landkreise.user.js) ===== */
    Object.assign({"id":"landkreise","name":"Landkreise","version":"0.2.0","description":"Zeigt auf der Spielkarte die Grenzen von Bundesländern, Regierungsbezirken, Landkreisen (mit kreisfreien Städten) und Gemeinden, mit Namen und Anzeige des Gebiets unter der Maus. Per Knopf auf der Karte ein- und ausschaltbar, auf Wunsch nur für ausgewählte Länder, Bezirke und Kreise.","storeKeys":["lssLandkreise.v1"],"themeKey":"lssLandkreise.v1","launchIds":["lkr-nav"],"hook":"__lssLandkreise","menuVisible":false,"tabUrl":null,"source":"lss-landkreise/LSS-Landkreise.user.js"}, { run: function () {
(function () {
  'use strict';
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;
  const VERSION = '0.2.0';
  window.__lssLandkreise = { version: VERSION };

  /*
   * Wichtig: Dieses Script zeichnet nur auf die Karte. Es ruft nichts vom Spiel ab und
   * ändert nichts im Spiel. Die Grenzen werden erst beim ersten Einschalten von GitHub
   * geladen (Ordner lss-landkreise/daten) und danach im Browser gespeichert.
   */

  const DATA_URL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-landkreise/daten/';
  const DATA_VERSION = '2026-01-01';   // bei neuen Grenzdaten ändern, dann wird neu geladen
  const DATA_SOURCE = 'Grenzen: © <a href="https://www.bkg.bund.de" target="_blank" rel="noopener">BKG</a> (2026) <a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener">dl-de/by-2-0</a>, <a href="https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf" target="_blank" rel="noopener">Datenquellen</a>, vereinfacht';

  const STATES = { '01': 'Schleswig-Holstein', '02': 'Hamburg', '03': 'Niedersachsen', '04': 'Bremen', '05': 'Nordrhein-Westfalen', '06': 'Hessen', '07': 'Rheinland-Pfalz', '08': 'Baden-Württemberg', '09': 'Bayern', '10': 'Saarland', '11': 'Berlin', '12': 'Brandenburg', '13': 'Mecklenburg-Vorpommern', '14': 'Sachsen', '15': 'Sachsen-Anhalt', '16': 'Thüringen' };
  // Regierungsbezirke gibt es nur in diesen vier Ländern
  const DISTRICTS = { '051': 'Düsseldorf', '053': 'Köln', '055': 'Münster', '057': 'Detmold', '059': 'Arnsberg', '064': 'Darmstadt', '065': 'Gießen', '066': 'Kassel', '081': 'Stuttgart', '082': 'Karlsruhe', '083': 'Freiburg', '084': 'Tübingen', '091': 'Oberbayern', '092': 'Niederbayern', '093': 'Oberpfalz', '094': 'Oberfranken', '095': 'Mittelfranken', '096': 'Unterfranken', '097': 'Schwaben' };

  /* ---------- Einstellungen ---------- */
  const STORE_KEY = 'lssLandkreise.v1';
  const LEVELS = [
    { id: 'land', name: 'Bundesländer', weight: 4 },
    { id: 'bezirk', name: 'Regierungsbezirke', weight: 3 },
    { id: 'kreis', name: 'Landkreise und kreisfreie Städte', weight: 2.5 },
    { id: 'gemeinde', name: 'Gemeinden', weight: 1.5 },
  ];
  const GEM_ZOOM = 10;         // Gemeindegrenzen erst ab dieser Zoomstufe laden und zeichnen
  const GEM_LABEL_ZOOM = 12;
  const KREIS_LABEL_ZOOM = 8;
  const DEFAULTS = {
    theme: 'dark',
    on: false,
    show: { land: true, bezirk: false, kreis: true, gemeinde: false },
    color: { land: '#e91e63', bezirk: '#ab47bc', kreis: '#ffd600', gemeinde: '#4dd0c0' },
    opacity: 85,
    labels: true,
    info: true,   // Gebiet unter der Maus anzeigen
    areas: null,  // null = alle, sonst Liste von Schlüsseln: '03' (Land), '091' (Bezirk), '09162' (Kreis)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    const out = Object.assign({}, DEFAULTS, s, { show: Object.assign({}, DEFAULTS.show, s.show), color: Object.assign({}, DEFAULTS.color, s.color) });
    for (const l of LEVELS) if (!/^#[0-9a-f]{6}$/i.test(out.color[l.id])) out.color[l.id] = DEFAULTS.color[l.id];
    out.opacity = Math.min(100, Math.max(20, +out.opacity || DEFAULTS.opacity));
    out.areas = Array.isArray(out.areas) ? out.areas.filter((a) => /^\d{2,5}$/.test(a)) : null;
    return out;
  }
  const S = loadSettings();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* Speicher voll: gilt dann nur bis zum Neuladen */ } };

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

  /* ---------- Grenzdaten: einmal laden, dann aus der IndexedDB ---------- */
  let dbp = null;
  function store(mode, fn) {
    if (!dbp) {
      dbp = new Promise((ok) => {
        try {
          const r = indexedDB.open('lssLandkreise', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('daten');
          r.onsuccess = () => ok(r.result);
          r.onerror = r.onblocked = () => ok(null);
        } catch (e) { ok(null); }
      });
    }
    return dbp.then((d) => d && new Promise((ok) => {
      try {
        const tx = d.transaction('daten', mode);
        const req = fn(tx.objectStore('daten'));
        tx.oncomplete = () => ok(req.result);
        tx.onerror = tx.onabort = () => ok(null);
      } catch (e) { ok(null); }
    }));
  }
  const files = {};   // Dateiname -> Promise der aufbereiteten Gebiete
  function getFile(name) {
    if (!files[name]) {
      files[name] = store('readonly', (s) => s.get(name)).then((c) => {
        if (c && c.v === DATA_VERSION) return c.data;
        return fetch(DATA_URL + name + '?v=' + encodeURIComponent(DATA_VERSION), { credentials: 'omit' })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((data) => { store('readwrite', (s) => s.put({ v: DATA_VERSION, data }, name)); return data; });
      }).then(prepare);
      files[name].catch(() => { delete files[name]; });   // beim nächsten Mal neu versuchen
    }
    return files[name];
  }

  /* TopoJSON: jede Grenzlinie („arc“) steht nur einmal in der Datei. Daraus werden hier
   * die Linien als [Breite, Länge] und je Gebiet die Ringe (als Liste von Liniennummern). */
  function prepare(topo) {
    const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
    const arcs = topo.arcs.map((a) => {
      let x = 0, y = 0;
      return a.map((p) => { x += p[0]; y += p[1]; return [y * sy + ty, x * sx + tx]; });
    });
    const users = arcs.map(() => []);   // Liniennummer -> Schlüssel der Gebiete, die sie nutzen
    const areas = Object.values(topo.objects)[0].geometries.filter((g) => g.arcs).map((g) => {
      const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
      const box = [90, 180, -90, -180];
      for (const i of polys.flat(2)) {
        const n = i < 0 ? ~i : i;
        users[n].push(g.properties.id);
        for (const [la, lo] of arcs[n]) {
          if (la < box[0]) box[0] = la;
          if (lo < box[1]) box[1] = lo;
          if (la > box[2]) box[2] = la;
          if (lo > box[3]) box[3] = lo;
        }
      }
      return { id: g.properties.id, name: areaName(g.properties), at: g.properties.p, polys, box };
    });
    return { arcs, users, areas };
  }
  function areaName(p) {
    if (/kreisfreie stadt|stadtkreis/i.test(p.b)) return p.n + ' (Stadt)';
    if (/^(land)?kreis$/i.test(p.b) && !/region|kreis/i.test(p.n)) return (p.b === 'Kreis' ? 'Kreis ' : 'LK ') + p.n;
    return p.n;
  }
  // Punkt im Gebiet? Gerade-ungerade-Regel über alle Ringe, Löcher fallen dadurch heraus.
  function contains(data, a, la, lo) {
    if (la < a.box[0] || la > a.box[2] || lo < a.box[1] || lo > a.box[3]) return false;
    let inside = false;
    for (const i of a.polys.flat(2)) {
      const pts = data.arcs[i < 0 ? ~i : i];
      for (let k = 1; k < pts.length; k++) {
        const [a1, o1] = pts[k - 1], [a2, o2] = pts[k];
        if ((a1 > la) !== (a2 > la) && lo < (o2 - o1) * (la - a1) / (a2 - a1) + o1) inside = !inside;
      }
    }
    return inside;
  }
  const areaAt = (data, ll) => (data ? data.areas.find((a) => contains(data, a, ll.lat, ll.lng)) : null);

  /* ---------- Zeichnen ---------- */
  let map, L, renderer, group, labelGroup, ctl;
  let kreise = null;           // Daten der Kreise, sobald geladen
  const gem = {};              // Landesschlüssel -> Daten der Gemeinden
  const lines = {};            // gezeichnete Linien: Ebene bzw. „gemeinde-03“ -> L.polyline

  function levelOf(ids) {
    const a = ids[0], b = ids.find((x) => x !== a);
    if (!b || a.slice(0, 2) !== b.slice(0, 2)) return 'land';
    if (a.slice(0, 3) !== b.slice(0, 3) && DISTRICTS[a.slice(0, 3)]) return 'bezirk';
    return 'kreis';
  }
  /* ---------- Auswahl der Gebiete ---------- */
  let picked = null;   // Schlüssel der gewählten Kreise, sobald die Daten da sind
  const isPicked = (id) => picked.has(id.slice(0, 5));
  function readPicked() {
    picked = new Set(kreise.areas.filter((a) => !S.areas || S.areas.some((p) => a.id.startsWith(p))).map((a) => a.id));
  }
  // Ganz gewählte Länder und Bezirke werden als ein Eintrag gespeichert. So gehört auch ein Kreis dazu,
  // den es erst mit neueren Grenzdaten gibt.
  function savePicked() {
    if (picked.size === kreise.areas.length) S.areas = null;
    else {
      const out = new Set();
      for (const id of picked) {
        const whole = [id.slice(0, 2), DISTRICTS[id.slice(0, 3)] ? id.slice(0, 3) : null]
          .find((p) => p && kreise.areas.every((a) => !a.id.startsWith(p) || picked.has(a.id)));
        out.add(whole || id);
      }
      S.areas = [...out].sort();
    }
    for (const k of Object.keys(lines)) { group.removeLayer(lines[k]); delete lines[k]; }
    byLevel = null;
    changed();
  }

  function visibleStates() {
    const v = map.getBounds(), out = new Set();
    const s = v.getSouth(), w = v.getWest(), n = v.getNorth(), e = v.getEast();
    for (const a of kreise.areas) if (picked.has(a.id) && a.box[0] <= n && a.box[2] >= s && a.box[1] <= e && a.box[3] >= w) out.add(a.id.slice(0, 2));
    return out;
  }
  const styleOf = (lv) => ({ color: S.color[lv.id], weight: lv.weight, opacity: S.opacity / 100, dashArray: lv.id === 'gemeinde' ? '4 4' : null });
  function setLine(key, lv, pts) {
    if (!lines[key]) lines[key] = L.polyline(pts(), Object.assign({ renderer, pane: 'lkrPane', interactive: false, fill: false }, styleOf(lv)));
    else lines[key].setStyle(styleOf(lv));
    return lines[key];
  }

  // Eine Grenze gehört zur höchsten Ebene, die sie trennt. Ist diese ausgeschaltet,
  // wird sie von der nächsten eingeschalteten Ebene darunter mitgezeichnet.
  let byLevel = null;
  // Am Rand der Auswahl springt notfalls die nächste Ebene darüber ein, damit der Umriss geschlossen bleibt.
  function drawnLevel(level, edge) {
    const from = LEVELS.findIndex((l) => l.id === level);
    return LEVELS.slice(from, 3).find((l) => S.show[l.id]) || (edge ? LEVELS.slice(0, from).reverse().find((l) => S.show[l.id]) : null);
  }

  function draw() {
    if (!map) return;
    if (!S.on || !kreise) { group.clearLayers(); labelGroup.clearLayers(); updateInfo(); return; }
    if (!byLevel) {
      byLevel = {};
      kreise.arcs.forEach((a, i) => {
        const ids = [...new Set(kreise.users[i])], inside = ids.filter(isPicked).length;
        if (!inside) return;
        const key = levelOf(ids) + (inside < ids.length ? '-rand' : '');
        (byLevel[key] = byLevel[key] || []).push(a);
      });
    }
    const want = [];
    if (S.show.gemeinde && map.getZoom() >= GEM_ZOOM) {
      for (const st of visibleStates()) {
        if (gem[st]) want.push(setLine('gemeinde-' + st, LEVELS[3], () => gem[st].arcs.filter((a, i) => gem[st].users[i].some(isPicked))));
        else loadGem(st);
      }
    }
    for (const src of ['kreis', 'bezirk', 'land']) {
      for (const key of [src, src + '-rand']) {
        const lv = byLevel[key] && drawnLevel(src, key !== src);
        if (lv) want.push(setLine(key, lv, () => byLevel[key]));
      }
    }
    group.eachLayer((l) => { if (!want.includes(l)) group.removeLayer(l); });
    for (const l of want) group.addLayer(l);
    // Reihenfolge auf der Zeichenfläche: Gemeinden unten, Bundesländer oben
    for (const l of want) l.bringToFront();
    drawLabels();
    updateInfo();
  }

  function drawLabels() {
    labelGroup.clearLayers();
    if (!S.on || !S.labels || !kreise) return;
    const z = map.getZoom(), view = map.getBounds().pad(0.05);
    const add = (at, text, cls) => {
      if (!at || !view.contains([at[1], at[0]])) return;
      labelGroup.addLayer(L.marker([at[1], at[0]], { pane: 'lkrLabelPane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'lkr-label ' + cls, iconSize: [0, 0], html: h('span', null, text) }) }));
    };
    if (S.show.kreis && z >= KREIS_LABEL_ZOOM) for (const a of kreise.areas) if (picked.has(a.id)) add(a.at, a.name, 'lkr-kreis');
    if (S.show.gemeinde && z >= GEM_LABEL_ZOOM) {
      for (const st of visibleStates()) if (gem[st]) for (const a of gem[st].areas) if (isPicked(a.id)) add(a.at, a.name, 'lkr-gem');
    }
  }

  const loading = new Set();
  const failed = {};   // Landesschlüssel -> Zeitpunkt, damit ein Ausfall nicht bei jedem Verschieben neu anfragt
  function loadGem(st) {
    if (loading.has(st) || Date.now() - (failed[st] || 0) < 60e3) return;
    loading.add(st);
    setStatus('Gemeindegrenzen werden geladen …');
    getFile('gemeinden-' + st + '.json').then((d) => { gem[st] = d; loading.delete(st); if (!loading.size) setStatus(''); draw(); }, (e) => {
      loading.delete(st); failed[st] = Date.now();
      setStatus('Gemeindegrenzen konnten nicht geladen werden (' + e.message + ').', true);
    });
  }
  function start() {
    if (!S.on) { setStatus(''); draw(); return; }
    loadKreise().then(draw, () => {});
  }
  function loadKreise() {
    if (kreise) return Promise.resolve();
    setStatus('Grenzen werden geladen …');
    return getFile('kreise.json').then((d) => { kreise = d; readPicked(); setStatus(''); }, (e) => {
      setStatus('Grenzen konnten nicht geladen werden (' + e.message + '). Zum Wiederholen aus- und einschalten.', true);
      throw e;
    });
  }

  /* ---------- Gebiet unter der Maus ---------- */
  let mouse = null, frame = 0;
  function updateInfo() {
    if (!ctl) return;
    const box = ctl.info;
    if (!S.on || !S.info || !kreise) { box.style.display = 'none'; return; }
    const ll = mouse ? map.containerPointToLatLng(mouse) : map.getCenter();
    const k = areaAt(kreise, ll);
    box.style.display = '';
    box.textContent = '';
    if (!k) { box.append(h('span', { class: 'lkr-muted' }, 'außerhalb Deutschlands')); return; }
    const st = k.id.slice(0, 2);
    const g = S.show.gemeinde ? areaAt(gem[st], ll) : null;
    const rb = DISTRICTS[k.id.slice(0, 3)];
    box.append(h('b', null, k.name), g && g.name !== k.name.replace(' (Stadt)', '') ? h('div', null, g.name) : '',
      h('div', { class: 'lkr-muted' }, STATES[st] + (rb && S.show.bezirk ? ', Bezirk ' + rb : '')));
  }
  function onMouse(e) {
    mouse = e.containerPoint;
    if (!frame && S.on) frame = requestAnimationFrame(() => { frame = 0; updateInfo(); });
  }

  /* ---------- Knopf und Einstellungen auf der Karte ---------- */
  const CSS = `
  .lkr-ctl{--bg:#1e2126;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--btn:#33383f;--err:#ff7b72;--on:#ff9800;font:12px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;display:flex;flex-direction:column;align-items:flex-end;gap:4px}
  .lkr-ctl.light{--bg:#fff;--fg:#222;--fg2:#666;--line:#ccc;--btn:#f0f0f0;--err:#c9302c;--on:#b45f00}
  .lkr-ctl *{box-sizing:border-box}
  .lkr-bar{display:flex;border:1px solid var(--line);border-radius:4px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .lkr-bar button{border:0;margin:0;background:var(--bg);color:var(--fg);height:30px;padding:0 9px;cursor:pointer;font:inherit}
  .lkr-bar button+button{border-left:1px solid var(--line);padding:0 7px}
  .lkr-bar button:hover{background:var(--btn)}
  .lkr-bar button[aria-pressed=true]{color:var(--on);font-weight:600}
  .lkr-bar button:focus-visible{outline:2px solid var(--on);outline-offset:-2px}
  .lkr-panel,.lkr-info,.lkr-status{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:6px 9px;box-shadow:0 1px 4px rgba(0,0,0,.4);max-width:260px}
  .lkr-panel label{display:flex;align-items:center;gap:6px;margin:0 0 5px;font-weight:normal;color:var(--fg);cursor:pointer}
  .lkr-panel label span{flex:1}
  .lkr-panel input[type=checkbox]{margin:0}
  .lkr-panel input[type=color]{width:26px;height:18px;padding:0;border:1px solid var(--line);background:none;cursor:pointer}
  .lkr-panel input[type=range]{width:100px}
  .lkr-panel hr{border:0;border-top:1px solid var(--line);margin:6px 0}
  .lkr-panel{width:270px;max-width:270px;overflow-y:auto;overscroll-behavior:contain}
  .lkr-panel button{font:inherit;color:var(--fg);cursor:pointer}
  .lkr-fold{display:flex;align-items:center;gap:6px;border:0;background:none;padding:2px 0;margin:0}
  .lkr-panel>.lkr-fold{width:100%;text-align:left}
  .lkr-panel>.lkr-fold span:nth-child(2){flex:1}
  .lkr-arrow{display:inline-block;width:14px;text-align:center}
  .lkr-arrow:before{content:"▸"}
  .lkr-fold[aria-expanded=true] .lkr-arrow:before{content:"▾"}
  .lkr-fold:focus-visible,.lkr-tools button:focus-visible{outline:2px solid var(--on)}
  .lkr-gap{width:14px;flex:none}
  .lkr-tools{display:flex;gap:4px;margin:5px 0}
  .lkr-tools input{flex:1;min-width:0;border:1px solid var(--line);border-radius:3px;background:var(--btn);color:var(--fg);padding:2px 6px;font:inherit}
  .lkr-tools button{border:1px solid var(--line);border-radius:3px;background:var(--btn);padding:2px 7px}
  .lkr-row{display:flex;align-items:center;gap:4px}
  .lkr-row label{flex:1;margin:0;padding:2px 0}
  .lkr-row label .lkr-muted{flex:none}
  .lkr-sub{padding-left:16px}
  .lkr-muted{color:var(--fg2);font-size:11px}
  .lkr-info{pointer-events:none;text-align:right}
  .lkr-status.err{color:var(--err)}
  .leaflet-lkr-pane,.leaflet-lkr-pane *{pointer-events:none !important}
  .lkr-label span{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#fff;font:600 12px/1.1 -apple-system,Segoe UI,Roboto,Arial,sans-serif;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000}
  .lkr-label.lkr-gem span{font-size:10.5px;font-weight:500}
  `;
  function setStatus(text, err) {
    if (!ctl) return;
    ctl.status.textContent = text;
    ctl.status.className = 'lkr-status' + (err ? ' err' : '');
    ctl.status.style.display = text ? '' : 'none';
  }
  function changed() { save(); syncAttribution(); renderCtl(); draw(); }
  function toggle(on) { S.on = on; save(); syncAttribution(); renderCtl(); start(); }

  // Quellenangabe (Lizenzpflicht) nur, solange die Grenzen zu sehen sind
  let attributed = false;
  function syncAttribution() {
    if (!map.attributionControl || attributed === S.on) return;
    attributed = S.on;
    map.attributionControl[S.on ? 'addAttribution' : 'removeAttribution'](DATA_SOURCE);
  }

  function renderCtl() {
    ctl.root.classList.toggle('light', S.theme === 'light');
    ctl.main.setAttribute('aria-pressed', String(S.on));
    ctl.main.title = S.on ? 'Grenzen ausblenden' : 'Grenzen von Landkreisen und Bundesländern einblenden';
  }
  function openPanel(open) {
    const p = ctl.panel;
    p.style.display = open ? '' : 'none';
    ctl.more.setAttribute('aria-expanded', String(open));
    if (!open) return;
    p.textContent = '';
    p.style.maxHeight = Math.max(180, map.getSize().y - 130) + 'px';   // passt auch auf kleine Karten
    const check = (text, get, set, extra) => h('label', null,
      h('input', { type: 'checkbox', checked: get(), onchange: (e) => { set(e.target.checked); changed(); } }), h('span', null, text), extra);
    p.append(
      ...LEVELS.map((l) => check(l.name + (l.id === 'gemeinde' ? ' (nur nah herangezoomt)' : ''), () => S.show[l.id], (v) => { S.show[l.id] = v; },
        h('input', { type: 'color', value: S.color[l.id], 'aria-label': 'Farbe ' + l.name, oninput: (e) => { S.color[l.id] = e.target.value; changed(); } }))),
      h('hr'),
      ...areaTree(),
      h('hr'),
      check('Namen auf der Karte', () => S.labels, (v) => { S.labels = v; }),
      check('Gebiet unter der Maus anzeigen', () => S.info, (v) => { S.info = v; }),
      h('label', null, h('span', null, 'Deckkraft'), h('input', { type: 'range', min: 20, max: 100, step: 5, value: S.opacity, oninput: (e) => { S.opacity = +e.target.value; changed(); } })));
  }

  /* ---------- Auswahlmenü: Land > Regierungsbezirk > Kreis ---------- */
  let treeOpen = false;
  function areaTree() {
    const sum = h('span', { class: 'lkr-muted' });
    const box = h('div', { class: 'lkr-tree', style: { display: treeOpen ? '' : 'none' } });
    const btn = h('button', { type: 'button', class: 'lkr-fold', 'aria-expanded': String(treeOpen), onclick: () => {
      treeOpen = !treeOpen;
      btn.setAttribute('aria-expanded', String(treeOpen));
      box.style.display = treeOpen ? '' : 'none';
      if (treeOpen) fill();
    } }, h('span', { class: 'lkr-arrow' }), h('span', null, 'Gebiete auswählen'), sum);
    const summary = () => {
      sum.textContent = !S.areas ? 'alle' : !picked ? 'eigene Auswahl' : picked.size ? picked.size + ' von ' + kreise.areas.length : 'keine';
    };
    summary();

    function fill() {
      if (box.firstChild) return;
      loadKreise().then(() => {
        if (box.firstChild) return;
        const byName = (a, b) => a.name.localeCompare(b.name, 'de');
        const sync = [];
        const set = (ids, on) => { for (const id of ids) picked[on ? 'add' : 'delete'](id); savePicked(); refresh(); };
        const refresh = () => { sync.forEach((f) => f()); summary(); };
        // Eine Zeile mit Häkchen, bei Gruppen mit Pfeil und Unterzeilen
        const row = (name, ids, kids) => {
          const cb = h('input', { type: 'checkbox', onchange: () => set(ids, cb.checked) });
          const count = kids && h('span', { class: 'lkr-muted' });
          const sub = kids && h('div', { class: 'lkr-sub', style: { display: 'none' } }, kids.map((k) => k.el));
          const arrow = kids ? h('button', { type: 'button', class: 'lkr-fold', 'aria-label': name + ' aufklappen', 'aria-expanded': 'false', onclick: () => open(sub.style.display === 'none') }, h('span', { class: 'lkr-arrow' })) : h('span', { class: 'lkr-gap' });
          const open = (on) => { if (kids) { sub.style.display = on ? '' : 'none'; arrow.setAttribute('aria-expanded', String(on)); } };
          sync.push(() => {
            const n = ids.filter((id) => picked.has(id)).length;
            cb.checked = n === ids.length;
            cb.indeterminate = n > 0 && n < ids.length;
            if (count) count.textContent = n + '/' + ids.length;
          });
          const el = h('div', null, h('div', { class: 'lkr-row' }, arrow, h('label', null, cb, h('span', null, name), count)), sub);
          // Suche: Treffer zeigen, Gruppen mit Treffern aufklappen. Passt die Gruppe selbst, bleibt alles darin sichtbar.
          const filter = (q, all) => {
            const own = all || name.toLowerCase().includes(q);
            const inner = kids ? kids.map((k) => k.filter(q, own)).some(Boolean) : false;
            el.style.display = own || inner ? '' : 'none';
            open(!!q && inner && !own);
            return own || inner;
          };
          return { el, filter };
        };
        const kreisRows = (list) => list.slice().sort(byName).map((a) => row(a.name, [a.id]));
        const rows = Object.entries(STATES).map(([st, name]) => ({ st, name })).sort(byName).map(({ st, name }) => {
          const list = kreise.areas.filter((a) => a.id.startsWith(st)), ids = list.map((a) => a.id);
          if (list.length === 1) return row(name, ids);
          const rbs = Object.keys(DISTRICTS).filter((d) => d.startsWith(st)).map((d) => ({ d, name: DISTRICTS[d] })).sort(byName);
          if (!rbs.length) return row(name, ids, kreisRows(list));
          return row(name, ids, rbs.map(({ d, name: n }) => {
            const part = list.filter((a) => a.id.startsWith(d));
            return row('Bezirk ' + n, part.map((a) => a.id), kreisRows(part));
          }));
        });
        const every = kreise.areas.map((a) => a.id);
        box.append(
          h('div', { class: 'lkr-tools' },
            h('input', { type: 'search', placeholder: 'Gebiet suchen …', 'aria-label': 'Gebiet suchen', oninput: (e) => { const q = e.target.value.trim().toLowerCase(); rows.forEach((x) => x.filter(q)); } }),
            h('button', { type: 'button', onclick: () => set(every, true) }, 'Alle'),
            h('button', { type: 'button', onclick: () => set(every, false) }, 'Keine')),
          ...rows.map((x) => x.el));
        refresh();
      }, () => {});
    }
    if (treeOpen) fill();
    return [btn, box];
  }

  function build() {
    map = window.map; L = window.L;
    document.head.append(h('style', { id: 'lkr-style' }, CSS));
    // Eigene Ebene zwischen Overlays (400, z. B. Heatmap) und Markern (600), lässt alle Klicks durch
    map.createPane('lkrPane').classList.add('leaflet-lkr-pane');
    map.getPane('lkrPane').style.zIndex = 410;
    // Namen über den Markern, sonst verschwinden sie in dicht bebauten Gegenden
    map.createPane('lkrLabelPane').classList.add('leaflet-lkr-pane');
    map.getPane('lkrLabelPane').style.zIndex = 610;
    renderer = L.canvas({ pane: 'lkrPane', padding: 0.3 });
    group = L.layerGroup().addTo(map);
    labelGroup = L.layerGroup().addTo(map);

    ctl = {
      main: h('button', { type: 'button', onclick: () => toggle(!S.on) }, 'Grenzen'),
      more: h('button', { type: 'button', title: 'Einstellungen der Grenzen', 'aria-label': 'Einstellungen der Grenzen', 'aria-expanded': 'false', onclick: () => openPanel(ctl.panel.style.display === 'none') }, '▾'),
      panel: h('div', { class: 'lkr-panel', style: { display: 'none' } }),
      info: h('div', { class: 'lkr-info', style: { display: 'none' } }),
      status: h('div', { class: 'lkr-status', role: 'status', style: { display: 'none' } }),
    };
    ctl.root = h('div', { class: 'lkr-ctl leaflet-control' }, h('div', { class: 'lkr-bar' }, ctl.main, ctl.more), ctl.panel, ctl.status, ctl.info);
    L.DomEvent.disableClickPropagation(ctl.root);
    L.DomEvent.disableScrollPropagation(ctl.root);
    const C = L.Control.extend({ options: { position: 'topright' }, onAdd: () => ctl.root });
    new C().addTo(map);

    map.on('moveend', () => { if (S.on) draw(); });
    map.on('mousemove', onMouse);
    map.on('mouseout', () => { mouse = null; if (S.on) updateInfo(); });
    renderCtl();
    syncAttribution();
    start();
    addProfileEntry();
  }

  /* ---------- Eintrag im Profil-Menü (öffnet die Einstellungen an der Karte) ---------- */
  function openFromMenu() {
    ctl.root.scrollIntoView({ block: 'center' });
    openPanel(true);
  }
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lkr-nav')) return;
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') {
      anchor.after(h('li', { id: 'lkr-nav', role: 'presentation' },
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); openFromMenu(); } },
          h('span', { class: 'glyphicon glyphicon-globe', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
          'Landkreise')));
      return;
    }
    if (tries < 20) setTimeout(() => addProfileEntry(tries + 1), 500);
  }

  // Die Karte wird vom Spiel angelegt, manchmal erst nach diesem Script
  (function wait(n) {
    if (window.L && window.map instanceof window.L.Map) { build(); return; }
    if (n < 60) setTimeout(() => wait(n + 1), 500);
    else console.warn('[Landkreise] Karte nicht gefunden, Overlay nicht verfügbar.');
  })(0);
})();
    } }),
    /* ===== Modul: Auslastung 0.2.0 (lss-auslastung/LSS-Auslastung.user.js) ===== */
    Object.assign({"id":"auslastung","name":"Auslastung","version":"0.2.0","description":"Zeigt, welche Fahrzeuge kaum ausrücken und welche ständig unterwegs sind, und schlägt vor, wo sich Umverteilen oder Nachkaufen lohnt. Liest nur, handelt nie selbst.","storeKeys":["lssAuslastung.v1"],"themeKey":"lssAuslastung.v1","launchIds":["lsu-nav","lsu-float"],"hook":"__lssAuslastung","menuVisible":true,"tabUrl":"/credits/daily#lss-auslastung","source":"lss-auslastung/LSS-Auslastung.user.js"}, { run: function () {
(function () {
  'use strict';
  const VERSION = '0.2.0';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur und ändert nichts im Spiel. Drei Quellen:
   *  - Kilometer der letzten 30 Tage: vom Spiel, also vollständig, auch wenn das Spiel zu war.
   *  - Alarmierungen: aus dem Speicher des Moduls Statistik (wird nur gelesen).
   *  - Einsatzzeit: misst dieses Modul selbst aus den Funkmeldungen, solange das Spiel offen ist.
   */
  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Auslastung legt.
  // Er zeigt nur an. Gemessen wird weiter allein im Tab mit dem Spiel.
  const TAB_URL = '/credits/daily#lss-auslastung';
  const TAB = location.pathname + location.hash === TAB_URL;
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssAuslastung.v1';
  const DEFAULTS = {
    theme: 'dark',
    days: 30,      // Zeitraum für Einsatzzeit und Alarmierungen
    hot: 50,       // ab so viel % Einsatzzeit gilt ein Fahrzeug als ständig unterwegs
    idleKm: 5,     // bis zu so vielen km in 30 Tagen gilt es als kaum unterwegs
    idleRel: 25,   // oder unter so viel % des Durchschnitts seines Typs
    full: 10,      // Nachkaufen prüfen, wenn ein Typ in mehr als X % der Zeit fast ganz unterwegs war
  };
  const RANGE = { days: [1, 90], hot: [10, 100], idleKm: [0, 1000], idleRel: [0, 90], full: [1, 100] };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
    for (const k in RANGE) s[k] = clamp(k, s[k]);
    return s;
  }
  function clamp(k, v) {
    const n = v === '' || v == null ? NaN : Math.round(+v);
    return isNaN(n) ? DEFAULTS[k] : Math.min(RANGE[k][1], Math.max(RANGE[k][0], n));
  }
  const S = loadSettings();
  const saveSettings = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
  // Einstellungen, die in einem anderen Tab geändert wurden, gelten hier beim nächsten Laden mit
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) Object.assign(S, loadSettings()); });

  const TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};
  const typeName = (t) => TYPES[t] || 'Fahrzeugtyp ' + t;

  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const asList = (d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : []));

  const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayKey = () => berlin.format(new Date());
  const addDays = (k, n) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const fmtDay = (k) => k.slice(8, 10) + '.' + k.slice(5, 7) + '.' + k.slice(0, 4);

  /* ---------- Eigener Speicher (IndexedDB) ----------
   * use   { d, obs: Minuten beobachtet, busy: { FahrzeugID: Minuten unterwegs }, typ: { Typ: [höchstens gleichzeitig, Minuten fast ausgelastet] } }
   * meta  'seen' { FahrzeugID: Tag, an dem es zuerst da war ('' = schon beim ersten Start) }
   */
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, fail) => {
        const r = indexedDB.open('lssAuslastung', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('use', { keyPath: 'd' }); r.result.createObjectStore('meta'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error || new Error('Speicher nicht verfügbar'));
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  async function tx(d, stores, mode, fn) {
    return new Promise((ok, fail) => {
      const t = d.transaction(stores, mode);
      const r = fn(t);
      t.oncomplete = () => ok(r instanceof IDBRequest ? r.result : r);
      t.onerror = t.onabort = () => fail(t.error || new Error('Speicherzugriff fehlgeschlagen'));
    });
  }

  /*
   * Speicher des Moduls Statistik mitlesen. Die Datenbank darf hier nie angelegt werden, sonst fehlen
   * der Statistik später ihre Tabellen: Gibt es sie noch nicht, wird das Anlegen abgebrochen. Danach
   * sofort schließen, damit die Statistik ihren Speicher jederzeit umbauen kann.
   */
  function readStatistik(from, to) {
    return new Promise((ok) => {
      let r;
      try { r = indexedDB.open('lssStatistik'); } catch (e) { ok(null); return; }
      r.onupgradeneeded = () => r.transaction.abort();
      r.onerror = (e) => { e.preventDefault(); ok(null); };
      r.onsuccess = async () => {
        const d = r.result;
        d.onversionchange = () => d.close();
        try {
          const out = {};
          await tx(d, ['veh', 'meta'], 'readonly', (t) => {
            const q = (k, req) => { req.onsuccess = () => { out[k] = req.result; }; };
            q('veh', t.objectStore('veh').getAll(IDBKeyRange.bound(from, to)));
            q('since', t.objectStore('meta').get('alarmSince'));
            q('dist', t.objectStore('meta').get('dist'));
          });
          ok(out);
        } catch (e) { console.warn('[Auslastung] Statistik lesen:', e); ok(null); } finally { d.close(); }
      };
    });
  }

  /* ---------- Einsatzzeit messen ---------- */
  // Frei sind Status 1 und 2, Status 6 ist außer Dienst. Alles andere heißt: unterwegs.
  const FREE = [1, 2], OFF = 6;
  const isBusy = (s) => s > 0 && s !== OFF && !FREE.includes(s);
  const cars = new Map();    // FahrzeugID -> { t: Typ, s: Status, at: Zeitpunkt }
  const radio = new Map();   // FahrzeugID -> { s, at }, zuletzt gefunkt
  let acc = {};              // Tag -> noch nicht gespeicherte Messung
  let measuring = false, lastTick = 0, lastList = 0;

  // Fahrzeugliste übernehmen. Was danach gefunkt wurde, ist neuer und gilt weiter.
  function takeList(list, at) {
    const old = new Set(cars.keys());
    for (const v of list) {
      const id = String(v.id), r = radio.get(id);
      cars.set(id, { t: v.vehicle_type, s: r && r.at > at ? r.s : +v.fms_real });
      old.delete(id);
    }
    old.forEach((id) => { cars.delete(id); radio.delete(id); });
    lastList = Date.now();
  }
  async function loadList(opts) {
    const list = asList(await lssJson('/api/vehicles', opts));
    const age = window.__lssData && window.__lssData.age ? window.__lssData.age('/api/vehicles') || 0 : 0;
    if (!list.length) return;
    takeList(list, Date.now() - age);
    await remember(list);
  }
  // Merken, seit wann ein Fahrzeug da ist: Neue sollen nicht als „kaum unterwegs“ gelten
  async function remember(list) {
    const today = todayKey();
    await tx(await db(), ['meta'], 'readwrite', (t) => {
      const m = t.objectStore('meta'), r = m.get('seen');
      r.onsuccess = () => {
        const old = r.result, neu = {};
        for (const v of list) neu[v.id] = old ? (old[v.id] != null ? old[v.id] : today) : '';
        m.put(neu, 'seen');
      };
    });
  }
  function onRadio(m) {
    if (!m || m.type !== 'vehicle_fms' || String(m.user_id) !== String(window.user_id)) return;
    const id = String(m.id), s = +m.fms_real;
    radio.set(id, { s, at: Date.now() });
    const c = cars.get(id);
    if (c) c.s = s;
  }
  function hookRadio(tries) {
    const orig = window.radioMessage;
    if (typeof orig !== 'function') { if (tries < 30) setTimeout(() => hookRadio(tries + 1), 1000); return; }
    window.radioMessage = function (m) {
      try { onRadio(m); } catch (e) { console.warn('[Auslastung] Funkmeldung:', e); }
      return orig.apply(this, arguments);
    };
    hooked = true;
  }
  let hooked = false;

  // Eine Messung: min Minuten lang war der jetzige Stand gültig
  function measure(min, day) {
    const a = acc[day] || (acc[day] = { obs: 0, busy: {}, typ: {} });
    const typ = {};
    a.obs += min;
    for (const [id, c] of cars) {
      const o = typ[c.t] || (typ[c.t] = { n: 0, busy: 0 });
      if (c.s !== OFF) o.n++;
      if (isBusy(c.s)) { o.busy++; a.busy[id] = (a.busy[id] || 0) + min; }
    }
    for (const t in typ) {
      const o = typ[t], x = a.typ[t] || (a.typ[t] = [0, 0]);
      x[0] = Math.max(x[0], o.busy);
      if (o.n && o.busy >= 0.9 * o.n) x[1] += min;
    }
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  function mergeUse(o, a) {
    o.obs = r2(o.obs + a.obs);
    for (const id in a.busy) o.busy[id] = r2((o.busy[id] || 0) + a.busy[id]);
    for (const t in a.typ) { const x = o.typ[t] || (o.typ[t] = [0, 0]); x[0] = Math.max(x[0], a.typ[t][0]); x[1] = r2(x[1] + a.typ[t][1]); }
    return o;
  }
  const emptyUse = (d) => ({ d, obs: 0, busy: {}, typ: {} });
  async function flush() {
    const a = acc;
    if (!Object.keys(a).length) return;
    acc = {};
    try {
      await tx(await db(), ['use'], 'readwrite', (t) => {
        const s = t.objectStore('use');
        for (const d in a) { const r = s.get(d); r.onsuccess = () => s.put(mergeUse(r.result || emptyUse(d), a[d])); }
        s.delete(IDBKeyRange.upperBound(addDays(todayKey(), -100)));
      });
    } catch (e) {
      for (const d in a) acc[d] = acc[d] ? mergeUse(acc[d], a[d]) : a[d];
      console.warn('[Auslastung] Speichern:', e);
    }
  }
  let ticking = false;
  async function tick() {
    if (ticking) return;
    ticking = true;
    try {
      const now = Date.now(), min = (now - lastTick) / 60e3;
      // Rechner war im Ruhezustand: Diese Zeit wurde nicht beobachtet, der Stand muss neu geholt werden
      const slept = min > 3;
      if (lastTick && !slept && cars.size && hooked) measure(min, todayKey());
      lastTick = now;
      if (slept || !cars.size) { cars.clear(); await loadList({ force: slept }); lastTick = Date.now(); }
      else if (now - lastList > 30 * 60e3) await loadList({});
      await flush();
    } catch (e) { console.warn('[Auslastung]', e); } finally { ticking = false; }
  }
  // Bei mehreren offenen Tabs misst nur einer. Schließt man ihn, übernimmt der nächste.
  function start() {
    measuring = true;
    lastTick = Date.now();
    setTimeout(tick, 8000);
    setInterval(tick, 60e3);
    window.addEventListener('pagehide', flush);
  }
  if (!TAB) hookRadio(0);
  if (TAB) { /* hier kommen keine Funkmeldungen an: nicht zum Messen anmelden */ }
  else if (navigator.locks) navigator.locks.request('lssAuslastung.messen', () => { start(); return new Promise(() => {}); });
  else start();

  /* ---------- Auswertung ---------- */
  // Kleinwachen zählen wie die normale Wache mit eigenem Gebäudetyp (wie im Ausbau-Planer)
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const normB = (b) => (b.small_building && SMALL_OF[b.building_type] != null ? Object.assign({}, b, { building_type: SMALL_OF[b.building_type] }) : b);
  function distance(a, b) {
    if (a.latitude == null || b.latitude == null) return Infinity;
    const R = 6371, rad = Math.PI / 180;
    const dLa = (b.latitude - a.latitude) * rad, dLo = (b.longitude - a.longitude) * rad;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  // Wie belastbar eine Messreihe ist: 0 = zu wenig, 1 = erste Tendenz, 2 = belastbar
  const gradeUse = (hours, days) => (hours >= 40 && days >= 10 ? 2 : hours >= 8 && days >= 3 ? 1 : 0);
  const gradeAlarm = (days) => (days >= 21 ? 2 : days >= 7 ? 1 : 0);

  /*
   * in: { vehicles, buildings, km: { id: km30 } | null, use: [Tage], stat: { veh, since } | null, seen, today, plan(b) }
   * plan liefert { surplus: { Typ: Anzahl }, miss: { Typ: Anzahl }, has, full } oder null
   */
  function analyse(inp, s) {
    const B = new Map(inp.buildings.map((b) => [String(b.id), normB(b)]));
    const busy = {}, tUse = {}, al = {};
    let obs = 0, obsDays = 0;
    for (const u of inp.use) {
      obs += u.obs;
      if (u.obs >= 10) obsDays++;
      for (const id in u.busy) busy[id] = (busy[id] || 0) + u.busy[id];
      for (const t in u.typ) { const x = tUse[t] || (tUse[t] = [0, 0]); x[0] = Math.max(x[0], u.typ[t][0]); x[1] += u.typ[t][1]; }
    }
    for (const d of (inp.stat && inp.stat.veh) || []) for (const id in d.al || {}) al[id] = (al[id] || 0) + d.al[id];
    const since = inp.stat && inp.stat.since;
    const from = addDays(inp.today, 1 - s.days);
    const alFrom = since ? (since > from ? since : from) : null;
    const alDays = alFrom ? dayDiff(alFrom, inp.today) + 1 : 0;
    const gU = gradeUse(obs / 60, obsDays), gA = gradeAlarm(alDays);

    const T = {}, G = {};
    // Führt das Spiel für einen Typ gar keine Kilometer (z. B. manche Anhänger), sind sie unbekannt und nicht 0
    const kmTypes = new Set();
    if (inp.km) for (const v of inp.vehicles) if (inp.km[v.id] != null) kmTypes.add(v.vehicle_type);
    const list = inp.vehicles.map((v) => {
      const t = v.vehicle_type, bid = String(v.building_id), seen = (inp.seen || {})[v.id];
      const c = { id: String(v.id), name: v.caption || 'Fahrzeug ' + v.id, t, type: typeName(t), bid, station: (B.get(bid) || {}).caption || '–',
        off: +v.fms_real === OFF, isNew: !!seen && dayDiff(seen, inp.today) < 30,
        km: kmTypes.has(t) ? +inp.km[v.id] || 0 : null, al: alDays ? al[v.id] || 0 : null, share: obs > 0 ? Math.min(1, (busy[v.id] || 0) / obs) : null };
      const o = T[t] || (T[t] = { t, name: c.type, cars: [], n: 0, off: 0, idle: 0, hot: 0, over: 0, miss: 0 });
      o.cars.push(c); o.n++; if (c.off) o.off++;
      const g = G[bid + '|' + t] || (G[bid + '|' + t] = { bid, t, cars: [] });
      g.cars.push(c);
      return c;
    });
    const avg = (l, k) => { const x = l.filter((c) => c[k] != null && !c.off); return x.length ? x.reduce((a, c) => a + c[k], 0) / x.length : null; };
    for (const o of Object.values(T)) for (const k of ['km', 'al', 'share']) o[k + 'Avg'] = avg(o.cars, k);

    // Ständig unterwegs: nach gemessener Einsatzzeit. Bis genug gemessen ist, vorläufig nach Kilometern.
    const isHot = (share, km, o) => (gU ? share != null && share * 100 >= s.hot : km != null && o.kmAvg >= 20 && km >= 2.5 * o.kmAvg);
    for (const c of list) {
      const o = T[c.t];
      if (c.off) { c.state = 'off'; continue; }
      if (isHot(c.share, c.km, o)) { c.state = 'hot'; o.hot++; continue; }
      const low = (x, mean) => x == null || mean == null || x <= mean * 0.5;
      // Kaum unterwegs: wenig Kilometer, und die anderen Werte widersprechen dem nicht
      const idle = c.km != null
        ? (c.km <= s.idleKm || c.km < o.kmAvg * s.idleRel / 100) && (!gA || !c.al || low(c.al, o.alAvg)) && (!gU || !c.share || low(c.share, o.shareAvg))
        : gA > 0 && c.al === 0 && (!gU || !c.share);
      if (!idle) { c.state = c.km == null && !gA && !c.share ? 'unknown' : 'ok'; continue; }
      if (c.isNew) { c.state = 'new'; continue; }
      c.state = 'idle'; o.idle++;
    }

    // Soll aus dem Ausbau-Planer
    const plans = {};
    let hasPlan = false;
    if (inp.plan) for (const [bid, b] of B) {
      const p = inp.plan(b);
      if (!p) continue;
      plans[bid] = p;
      if (p.has) hasPlan = true;
      for (const t in p.surplus) if (T[t]) T[t].over += p.surplus[t];
      for (const t in p.miss) if (T[t]) T[t].miss += p.miss[t];
    }

    for (const o of Object.values(T)) {
      const u = tUse[o.t], act = o.n - o.off;
      o.peak = u && obs ? Math.min(u[0], o.n) : null;
      o.peakShare = o.peak != null && act ? Math.min(1, o.peak / act) : null;
      o.full = u && obs ? Math.min(1, u[1] / obs) : null;
      // Bei wenigen Fahrzeugen ist „alle unterwegs“ schnell erreicht, deshalb dort strenger
      const need = (act < 5 ? Math.max(25, s.full) : s.full) / 100;
      o.verdict = gU && o.full != null && o.full >= need ? 'buy'
        : act >= 4 && o.idle >= act / 2 && (!gU || o.peakShare == null || o.peakShare <= 0.6) ? 'much' : '';
    }

    /* Vorschläge: Wachen, deren Fahrzeuge eines Typs ständig unterwegs sind, bekommen eins, das woanders steht */
    const hotG = [], donors = {};
    for (const g of Object.values(G)) {
      const act = g.cars.filter((c) => !c.off), o = T[g.t];
      if (!act.length || !B.has(g.bid)) continue;
      const share = avg(act, 'share'), km = avg(act, 'km');
      if (isHot(share, km, o)) hotG.push({ bid: g.bid, t: g.t, n: act.length, share, km, w: gU ? share : km / o.kmAvg });
      else for (const c of act) if (c.state === 'idle') (donors[g.t] = donors[g.t] || []).push(c);
    }
    hotG.sort((a, b) => b.w - a.w || String(a.bid).localeCompare(b.bid));
    const used = new Set(), taken = {}, moves = [], buys = [];
    for (const g of hotG) {
      const to = B.get(g.bid), pTo = plans[g.bid];
      let best = null;
      for (const c of donors[g.t] || []) {
        const src = B.get(c.bid);
        if (used.has(c.id) || c.bid === g.bid || src.building_type !== to.building_type) continue;
        const p = plans[c.bid], k = c.bid + '|' + c.t;
        const spare = !!p && (p.surplus[c.t] || 0) > (taken[k] || 0);
        const d = distance(src, to);
        // zuerst, was laut Ausbau-Planer ohnehin übrig ist, dann das nächstgelegene
        if (!best || (spare !== best.spare ? spare : d < best.d)) best = { c, spare, d, p, k };
      }
      const row = Object.assign({ to: to.caption, type: typeName(g.t), missing: !!pTo && (pTo.miss[g.t] || 0) > 0, noRoom: !!pTo && pTo.full }, g);
      if (best) {
        used.add(best.c.id); taken[best.k] = (taken[best.k] || 0) + 1;
        moves.push(Object.assign(row, { car: best.c, d: best.d, spare: best.spare, planned: !best.spare && !!best.p && best.p.has }));
      } else buys.push(row);
    }
    return { list, types: Object.values(T), moves, buys, hasPlan, provisional: !gU, days: s.days,
      rel: { obs, obsDays, gU, alDays, alFrom, gA, km: !!inp.km && kmTypes.size > 0, stat: !!inp.stat } };
  }

  // Soll je Wache vom Ausbau-Planer, falls das Modul läuft
  async function planner() {
    const P = window.__lssAusbauPlaner;
    if (!P || !P.planOf || !P.load) return null;
    try { await P.load(); } catch (e) { return null; }
    return (b) => {
      try {
        const p = P.planOf(b);
        const miss = {}, surplus = {};
        for (const [k, n] of Object.entries(p.missVeh)) {
          const ids = P.keyIds ? P.keyIds(k) : k.startsWith('v:') ? [k.slice(2)] : [];
          // Gruppen wie „LF-alle“ lassen sich keinem einzelnen Typ zuordnen
          if (ids.length === 1) miss[ids[0]] = (miss[ids[0]] || 0) + n;
        }
        for (const [t, l] of Object.entries(p.surplus)) surplus[t] = l.length;
        return { miss, surplus, has: Object.keys(p.soll.veh).length > 0, full: p.capNow != null && p.nVeh >= p.capNow };
      } catch (e) { return null; }
    };
  }

  async function loadKm(stat, force) {
    const old = stat && stat.dist;
    const pick = (o) => { const km = {}; for (const id in o) km[id] = o[id][1]; return km; };
    if (old && !force && Date.now() - old.at < 3 * 3600e3) return { km: pick(old.km), at: old.at };
    try {
      const l = asList(await lssJson('/api/v1/vehicle_distances.json', force ? { force: true } : { maxAge: 3600e3 }));
      const km = {};
      for (const x of l) if (x && x.vehicle_id != null) km[x.vehicle_id] = +x.distance_km_30d || 0;
      return { km, at: Date.now() };
    } catch (e) {
      if (old) return { km: pick(old.km), at: old.at };
      return { km: null, at: null, error: 'Kilometer nicht lesbar: ' + (e.message || e) };
    }
  }
  async function loadView(force) {
    const today = todayKey(), from = addDays(today, 1 - S.days);
    if (measuring) await flush();
    const own = {};
    await tx(await db(), ['use', 'meta'], 'readonly', (t) => {
      const a = t.objectStore('use').getAll(IDBKeyRange.bound(from, today)), b = t.objectStore('meta').get('seen');
      a.onsuccess = () => { own.use = a.result; };
      b.onsuccess = () => { own.seen = b.result; };
    });
    const stat = await readStatistik(from, today);
    const [vehicles, buildings, km, plan] = await Promise.all([lssJson('/api/vehicles', { force }).then(asList), lssJson('/api/buildings', { force }).then(asList), loadKm(stat, force), planner()]);
    const v = analyse({ vehicles, buildings, km: km.km, use: own.use, seen: own.seen, stat, today, plan }, S);
    v.kmAt = km.at; v.error = km.error;
    return v;
  }

  /* ---------- Oberfläche: Helfer ---------- */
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
  const num = (n) => (n == null ? '–' : Math.round(n).toLocaleString('de-DE'));
  const dec = (n) => (n == null ? '–' : n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const pct = (x) => (x == null ? '–' : (x * 100).toLocaleString('de-DE', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %');
  const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many);
  const dur = (min) => (min < 90 ? Math.round(min) + ' Minuten' : plural(min / 60, 'Stunde', 'Stunden'));
  const fmtTime = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--c1:#338ced;--c2:#e76624;color-scheme:dark';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--c1:#257de0;--c2:#f47230;color-scheme:light';
  const CSS = `
  .lsu-theme{${VARS}}
  .lsu-theme.light{${VARS_LIGHT}}
  #lsu-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lsu-box{background:var(--bg);color:var(--fg);width:min(1200px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsu-box *{box-sizing:border-box}
  #lsu-box,#lsu-box p,#lsu-box label,#lsu-box span,#lsu-box h3,#lsu-box h4,#lsu-box td,#lsu-box th,#lsu-box small{color:var(--fg)}
  #lsu-box header{flex-wrap:wrap;display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsu-box header h3{margin:0;font-size:16px;flex:1}
  #lsu-box h4{font-size:14px;font-weight:600;margin:20px 0 6px}
  #lsu-box .muted{color:var(--fg2) !important}
  #lsu-box .ok{color:var(--ok) !important}
  #lsu-box .warn{color:var(--warn) !important}
  #lsu-box .err{color:var(--err) !important}
  #lsu-box a{color:var(--link)}
  #lsu-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2);overflow-x:auto;flex:none}
  #lsu-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2);white-space:nowrap}
  #lsu-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lsu-body{flex:1;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}
  .lsu-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  #lsu-box a.lsu-btn{color:var(--fg);text-decoration:none}
  #lsu-overlay.page{background:var(--bg)}
  #lsu-overlay.page #lsu-box{width:100%;height:100%;border-radius:0;box-shadow:none}
  .lsu-btn:disabled{opacity:.5;cursor:default}
  .lsu-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lsu-box input[type=search],#lsu-box input[type=number],#lsu-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);height:auto;width:auto;margin:0}
  #lsu-box input[type=number]{width:70px}
  #lsu-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsu-box label{font-weight:normal;margin:0;display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}
  .lsu-rel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:4px 24px;padding:8px 14px;border-bottom:1px solid var(--line);flex:none}
  .lsu-rel div{min-width:0}
  .lsu-rel small{display:block;font-size:12px}
  .lsu-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .lsu-tile{background:var(--bg2);border:0;border-radius:6px;padding:10px 12px;text-align:left;font:inherit;color:var(--fg);cursor:pointer}
  .lsu-tile:hover{background:var(--bg3)}
  .lsu-tile b{display:block;font-size:22px;font-weight:600;line-height:1.3}
  .lsu-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
  .lsu-scroll{overflow-x:auto}
  .lsu-tbl{border-collapse:separate;border-spacing:0;font-size:13px;width:100%}
  .lsu-tbl th,.lsu-tbl td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;vertical-align:top}
  .lsu-tbl th{background:var(--bg2);font-weight:600}
  .lsu-tbl th button,.lsu-link{all:unset;cursor:pointer;color:var(--fg)}
  .lsu-link:hover{text-decoration:underline}
  .lsu-tbl th button:focus-visible,.lsu-link:focus-visible{outline:2px solid var(--link)}
  .lsu-tbl .l{text-align:left;white-space:normal}
  .lsu-tbl small{display:block;font-size:12px}
  .lsu-tbl tbody tr:hover td{background:var(--bg3)}
  .lsu-set{display:grid;gap:10px;justify-items:start}
  `;
  document.head.append(h('style', { id: 'lsu-style' }, CSS));

  const sorts = {};
  function table(id, cols, rows, opts) {
    opts = opts || {};
    const st = sorts[id] || (sorts[id] = { k: opts.sort || cols[0].k, dir: opts.dir || -1 });
    const wrap = h('div', { class: 'lsu-scroll' }), limit = 300;
    function draw() {
      const c = cols.find((x) => x.k === st.k) || cols[0];
      const val = (r) => (c.s ? c.s(r) : r[c.k]);
      // Unbekannte Werte stehen immer unten
      const list = rows.slice().sort((a, b) => {
        const x = val(a), y = val(b);
        if (x == null || y == null) return (x == null) - (y == null);
        return st.dir * (c.l ? String(x).localeCompare(String(y), 'de', { numeric: true }) : x - y);
      });
      wrap.textContent = '';
      wrap.append(h('table', { class: 'lsu-tbl' },
        h('thead', null, h('tr', null, cols.map((x) => h('th', { class: x.l ? 'l' : '', title: x.title, scope: 'col', 'aria-sort': x === c ? (st.dir < 0 ? 'descending' : 'ascending') : null },
          h('button', { onclick: () => { if (st.k === x.k) st.dir = -st.dir; else { st.k = x.k; st.dir = x.l ? 1 : -1; } draw(); } }, x.name + (x === c ? (st.dir < 0 ? ' ▾' : ' ▴') : '')))))),
        h('tbody', null, list.slice(0, limit).map((r) => h('tr', null, cols.map((x) => h('td', { class: x.l ? 'l' : '' }, x.f ? x.f(r[x.k], r) : r[x.k])))))));
      if (!list.length) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Keine passenden Einträge.'));
      if (list.length > limit) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Die ersten ' + limit + ' von ' + num(list.length) + ' Einträgen. Mit Suche und Filter findest du die übrigen.'));
    }
    draw();
    return wrap;
  }
  const select = (opts, val, on, label) => h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));

  /* ---------- Fenster ---------- */
  let tab = 'tips', view = null, token = 0;
  const ui = { state: 'all', type: '', search: '', typeSearch: '' };
  const TABS = [['tips', 'Vorschläge'], ['types', 'Fahrzeugtypen'], ['cars', 'Fahrzeuge'], ['settings', 'Einstellungen']];
  const STATES = { hot: ['ständig unterwegs', 'warn'], idle: ['kaum unterwegs', 'err'], ok: ['normal', ''], new: ['neu, noch kein Urteil', 'muted'], off: ['außer Dienst (Status 6)', 'muted'], unknown: ['zu wenig Daten', 'muted'] };

  function closeUI() {
    const o = document.getElementById('lsu-overlay');
    if (o) o.remove();
    token++;
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) { if (e.key === 'Escape' && !TAB) { e.stopPropagation(); closeUI(); } }
  function openUI() {
    closeUI();
    const ov = h('div', { id: 'lsu-overlay', class: 'lsu-theme' + (S.theme === 'light' ? ' light' : '') + (TAB ? ' page' : ''), onmousedown: (e) => { if (e.target === ov && !TAB) closeUI(); } },
      h('div', { id: 'lsu-box', role: 'dialog', 'aria-label': 'Auslastung' },
        h('header', null, h('h3', null, 'Auslastung der Fahrzeuge'),
          h('label', null, 'Zeitraum', select([[7, '7 Tage'], [14, '14 Tage'], [30, '30 Tage'], [90, '90 Tage']], S.days, (x) => { S.days = +x; saveSettings(); refresh(); }, 'Zeitraum')),
          h('button', { class: 'lsu-btn', id: 'lsu-reload', onclick: () => refresh(true) }, 'Neu laden'),
          !TAB && h('a', { class: 'lsu-btn', href: TAB_URL, target: 'lssAuslastung', onclick: () => setTimeout(closeUI, 0) }, 'In neuem Tab öffnen'),
          !TAB && h('button', { class: 'lsu-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lsu-rel', class: 'lsu-rel' }),
        h('div', { id: 'lsu-tabs' }, TABS.map(([k, l]) => h('button', { 'data-k': k, onclick: () => go(k) }, l))),
        h('div', { id: 'lsu-body' }, h('p', { class: 'muted' }, 'Lädt …'))));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    refresh();
  }
  function go(k, set) { tab = k; Object.assign(ui, set || {}); if (view) render(); }

  async function refresh(force) {
    const my = ++token, btn = document.getElementById('lsu-reload');
    if (btn) btn.disabled = true;
    let v = null, err = null;
    try { v = await loadView(force); } catch (e) { err = e; console.warn('[Auslastung]', e); }
    if (my !== token || !document.getElementById('lsu-overlay')) return;
    if (btn) btn.disabled = false;
    if (err) {
      const b = document.getElementById('lsu-body');
      b.textContent = '';
      b.append(h('p', { class: 'err' }, 'Die Daten konnten nicht geladen werden: ' + (err.message || err)));
      return;
    }
    view = v;
    render();
  }
  function render() {
    renderRel();
    document.querySelectorAll('#lsu-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === tab));
    const body = document.getElementById('lsu-body');
    body.textContent = '';
    if (view.error) body.append(h('p', { class: 'warn' }, view.error));
    ({ tips: renderTips, types: renderTypes, cars: renderCars, settings: renderSettings })[tab](body, view);
  }

  // Wie belastbar die drei Quellen sind, steht immer oben
  function renderRel() {
    const box = document.getElementById('lsu-rel'), r = view.rel;
    const item = (name, grade, text) => h('div', null, h('span', { class: ['err', 'warn', 'ok'][grade] }, '● '), name + ': ' + ['zu wenig Daten', 'erste Tendenz', 'belastbar'][grade], h('small', { class: 'muted' }, text));
    box.textContent = '';
    box.append(
      item('Kilometer', r.km ? 2 : 0, r.km ? 'Letzte 30 Tage, direkt vom Spiel, Stand ' + fmtTime(view.kmAt) : 'Das Spiel hat keine Kilometer geliefert.'),
      item('Einsatzzeit', r.gU, r.obs ? dur(r.obs) + ' an ' + plural(r.obsDays, 'Tag', 'Tagen') + ' gemessen, nur bei offenem Spiel' : 'Misst ab jetzt mit, solange das Spiel offen ist.'),
      item('Alarmierungen', r.gA, r.alFrom ? 'Seit ' + fmtDay(r.alFrom) + ' (' + plural(r.alDays, 'Tag', 'Tage') + '), nur bei offenem Spiel' : r.stat ? 'Die Statistik hat noch keine gezählt.' : 'Dafür muss das Modul Statistik laufen.'));
  }

  const vehLink = (c) => h('a', { href: '/vehicles/' + encodeURIComponent(c.id), target: '_blank', rel: 'noopener' }, c.name);
  const bLink = (id, name) => h('a', { href: '/buildings/' + encodeURIComponent(id), target: '_blank', rel: 'noopener' }, name);
  const typeLink = (t, name, state) => h('button', { class: 'lsu-link', title: 'Fahrzeuge dieses Typs zeigen', onclick: () => go('cars', { type: String(t), state: state || 'all', search: '' }) }, name);

  function renderTips(body, v) {
    const count = (s) => v.list.filter((c) => c.state === s).length;
    const tile = (state, name, sub) => h('button', { class: 'lsu-tile', onclick: () => go('cars', { state, type: '', search: '' }) }, h('small', { class: 'muted' }, name), h('b', null, num(state === 'all' ? v.list.length : count(state))), h('small', { class: 'muted' }, sub));
    body.append(h('div', { class: 'lsu-tiles' },
      tile('all', 'Fahrzeuge', 'insgesamt'),
      tile('hot', 'Ständig unterwegs', v.provisional ? 'vorläufig, nach Kilometern' : 'ab ' + S.hot + ' % Einsatzzeit'),
      tile('idle', 'Kaum unterwegs', 'nach Kilometern in 30 Tagen'),
      tile('off', 'Außer Dienst', 'Status 6, zählen nicht mit')));
    if (v.provisional) body.append(h('p', { class: 'warn', style: { marginTop: '10px' } }, 'Die Vorschläge sind vorläufig. Bis 8 Stunden an 3 Tagen gemessen sind, gilt als ständig unterwegs, wer mindestens das 2,5-Fache der Kilometer seines Typs fährt. Das trifft auch Wachen mit weiten Wegen.'));

    const load = { k: 'w', name: v.provisional ? 'km 30 Tage (Ø)' : 'Einsatzzeit', title: 'Durchschnitt der Fahrzeuge dieses Typs auf der Zielwache', f: (_, r) => (v.provisional ? num(r.km) : pct(r.share)) };
    const target = { k: 'to', name: 'Ziel', l: true, f: (_, r) => [bLink(r.bid, r.to), r.missing && h('small', { class: 'ok' }, 'fehlt dort auch laut Ausbau-Planer'), r.noRoom && h('small', { class: 'warn' }, 'kein freier Stellplatz')] };
    body.append(h('h4', null, 'Umverteilen (' + num(v.moves.length) + ')'),
      h('p', { class: 'muted' }, 'Ein Fahrzeug, das kaum ausrückt, geht zu einer gleichartigen Wache, deren Fahrzeuge dieses Typs ständig unterwegs sind.' + (v.hasPlan ? ' Was laut Ausbau-Planer überzählig ist, kommt zuerst dran.' : '')),
      table('moves', [{ k: 'type', name: 'Typ', l: true }, { k: 'car', name: 'Fahrzeug', l: true, s: (r) => r.car.name, f: (c) => [vehLink(c), h('small', { class: 'muted' }, c.km == null ? 'keine Kilometer bekannt' : dec(c.km) + ' km in 30 Tagen')] },
        { k: 'from', name: 'Steht auf', l: true, s: (r) => r.car.station, f: (_, r) => [bLink(r.car.bid, r.car.station), r.spare ? h('small', { class: 'ok' }, 'dort überzählig laut Ausbau-Planer') : r.planned && h('small', { class: 'warn' }, 'gehört dort zum Soll')] },
        target, load, { k: 'd', name: 'Entfernung', s: (r) => (isFinite(r.d) ? r.d : null), f: (d) => (isFinite(d) ? num(d) + ' km' : '–') }], v.moves, { sort: 'w' }));

    const types = v.types.filter((o) => o.verdict === 'buy');
    body.append(h('h4', null, 'Nachkaufen (' + num(v.buys.length) + ')'));
    if (types.length) body.append(h('p', null, 'Oft fast vollständig im Einsatz: ', types.sort((a, b) => b.full - a.full).map((o, i) => [i ? ', ' : '', typeLink(o.t, o.name), ' (' + pct(o.full) + ' der Zeit)'])));
    body.append(h('p', { class: 'muted' }, 'Wachen mit ständig genutzten Fahrzeugen, für die kein passendes Fahrzeug woanders herumsteht.'),
      table('buys', [{ k: 'type', name: 'Typ', l: true }, target, { k: 'n', name: 'Vorhanden', f: num }, load], v.buys, { sort: 'w' }));

    const much = v.types.filter((o) => o.verdict === 'much');
    body.append(h('h4', null, 'Mehr als genug (' + num(much.length) + ')'),
      h('p', { class: 'muted' }, 'Bei diesen Typen steht mindestens die Hälfte fast nur herum. Weitere zu kaufen lohnt sich kaum, außer sie fehlen für bestimmte Einsätze.'),
      table('much', [{ k: 'name', name: 'Typ', l: true, f: (x, o) => typeLink(o.t, x, 'idle') }, { k: 'n', name: 'Anzahl', f: num }, { k: 'idle', name: 'Kaum unterwegs', f: num }, { k: 'kmAvg', name: 'km 30 Tage (Ø)', f: num }], much, { sort: 'idle' }));
  }

  function renderTypes(body, v) {
    const box = h('div');
    const cols = [
      { k: 'name', name: 'Fahrzeugtyp', l: true, f: (x, o) => typeLink(o.t, x) }, { k: 'n', name: 'Anzahl', f: num },
      { k: 'shareAvg', name: 'Einsatzzeit', f: pct, title: 'Anteil der beobachteten Zeit, in der ein Fahrzeug im Schnitt unterwegs war' },
      { k: 'peak', name: 'Gleichzeitig', f: (x, o) => (x == null ? '–' : num(x) + ' (' + pct(o.peakShare) + ')'), title: 'So viele waren höchstens gleichzeitig unterwegs' },
      { k: 'full', name: 'Fast alle weg', f: pct, title: 'Anteil der beobachteten Zeit, in der mindestens 90 % unterwegs waren' },
      { k: 'kmAvg', name: 'km 30 Tage (Ø)', f: num }, { k: 'alAvg', name: 'Alarm. (Ø)', f: dec, title: 'Gezählte Alarmierungen je Fahrzeug im Zeitraum' },
      { k: 'hot', name: 'Ständig', f: num }, { k: 'idle', name: 'Kaum', f: num }];
    if (v.hasPlan) cols.push({ k: 'miss', name: 'Fehlt', f: num, title: 'Fehlt laut Soll im Ausbau-Planer (ohne Gruppen wie „LF-alle“)' }, { k: 'over', name: 'Überzählig', f: num, title: 'Überzählig laut Soll im Ausbau-Planer' });
    cols.push({ k: 'verdict', name: 'Einschätzung', l: true, f: (x) => (x === 'buy' ? h('span', { class: 'warn' }, 'Nachkaufen prüfen') : x === 'much' ? h('span', { class: 'muted' }, 'mehr als genug') : '') });
    const draw = () => { box.textContent = ''; const q = ui.typeSearch.toLowerCase(); box.append(table('types', cols, v.types.filter((o) => o.name.toLowerCase().includes(q)), { sort: v.provisional ? 'kmAvg' : 'shareAvg' })); };
    body.append(h('div', { class: 'lsu-row' }, h('input', { type: 'search', placeholder: 'Typ suchen', 'aria-label': 'Typ suchen', value: ui.typeSearch, oninput: (e) => { ui.typeSearch = e.target.value; draw(); } }),
      h('span', { class: 'muted' }, 'Klick auf einen Typ zeigt seine Fahrzeuge.')), box);
    draw();
  }

  function renderCars(body, v) {
    const box = h('div'), info = h('span', { class: 'muted' });
    const cols = [{ k: 'name', name: 'Fahrzeug', l: true, f: (_, c) => vehLink(c) }, { k: 'type', name: 'Typ', l: true }, { k: 'station', name: 'Wache', l: true, f: (x, c) => bLink(c.bid, x) },
      { k: 'share', name: 'Einsatzzeit', f: pct, title: 'Anteil der beobachteten Zeit, in der das Fahrzeug unterwegs war' }, { k: 'km', name: 'km 30 Tage', f: dec }, { k: 'al', name: 'Alarmierungen', f: num },
      { k: 'state', name: 'Einschätzung', l: true, f: (x) => h('span', { class: STATES[x][1] }, STATES[x][0] + (x === 'hot' && v.provisional ? ' (vorläufig)' : '')) }];
    const draw = () => {
      const q = ui.search.toLowerCase();
      const l = v.list.filter((c) => (ui.state === 'all' || c.state === ui.state) && (!ui.type || String(c.t) === ui.type) && (!q || (c.name + ' ' + c.type + ' ' + c.station).toLowerCase().includes(q)));
      info.textContent = plural(l.length, 'Fahrzeug', 'Fahrzeuge');
      box.textContent = '';
      box.append(table('cars', cols, l, { sort: v.rel.km ? 'km' : 'share' }));
    };
    const types = v.types.slice().sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map((o) => [String(o.t), o.name + ' (' + o.n + ')']);
    body.append(h('div', { class: 'lsu-row' },
      select([['all', 'Alle Einschätzungen']].concat(Object.entries(STATES).map(([k, x]) => [k, x[0]])), ui.state, (x) => { ui.state = x; draw(); }, 'Einschätzung'),
      select([['', 'Alle Typen']].concat(types), ui.type, (x) => { ui.type = x; draw(); }, 'Typ'),
      h('input', { type: 'search', placeholder: 'Fahrzeug oder Wache suchen', 'aria-label': 'Fahrzeug oder Wache suchen', value: ui.search, oninput: (e) => { ui.search = e.target.value; draw(); } }), info), box);
    draw();
  }

  function renderSettings(body) {
    const n = (k, before, after) => h('label', null, before, h('input', { type: 'number', min: RANGE[k][0], max: RANGE[k][1], value: S[k], 'aria-label': before, onchange: (e) => { S[k] = clamp(k, e.target.value); e.target.value = S[k]; saveSettings(); refresh(); } }), after);
    body.append(h('div', { class: 'lsu-set' },
      n('hot', 'Ständig unterwegs ab', '% Einsatzzeit'),
      n('idleKm', 'Kaum unterwegs bis', 'km in 30 Tagen'),
      n('idleRel', 'oder unter', '% der Kilometer, die sein Typ im Schnitt fährt'),
      n('full', 'Nachkaufen prüfen, wenn ein Typ mehr als', '% der Zeit fast vollständig unterwegs war (unter 5 Fahrzeugen mindestens 25 %)'),
      h('label', null, 'Farbschema', select([['dark', 'Dunkel'], ['light', 'Hell']], S.theme, (x) => { S.theme = x; saveSettings(); document.getElementById('lsu-overlay').classList.toggle('light', x === 'light'); }, 'Farbschema'))),
    h('h4', null, 'So wird gerechnet'),
    h('p', null, 'Unterwegs ist ein Fahrzeug in jedem Status außer 1, 2 und 6. Gemessen wird einmal pro Minute, solange das Spiel offen ist. Die Zahlen zeigen also deine Spielzeit und nicht den ganzen Tag.'),
    h('p', null, 'Kaum unterwegs richtet sich nach den Kilometern vom Spiel. Sobald genug Alarmierungen und Einsatzzeit da sind, müssen auch sie niedrig sein. Fahrzeuge, die in den letzten 30 Tagen dazugekommen sind, bekommen noch kein Urteil. Das klappt nur für Käufe nach dem ersten Start dieses Moduls.'),
    h('p', null, 'Belastbar ist die Einsatzzeit ab 40 Stunden an 10 Tagen, Alarmierungen ab 21 Tagen. Die gemessene Einsatzzeit bleibt in diesem Browser und ist nicht in der Sicherung der Skriptzentrale.'));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    if (document.getElementById('lsu-nav')) return;
    const item = () => h('li', { id: 'lsu-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-dashboard', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }), 'Auslastung'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lst-nav') || document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsu-float')) {
      document.body.append(h('button', { id: 'lsu-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '84px', zIndex: 9999 }, onclick: () => openUI() }, 'Auslastung'));
    }
  }
  if (TAB) {
    document.title = 'Auslastung – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Auslastung scrollt, nicht die Seite darunter
    openUI();
  } else addProfileEntry(0);

  window.__lssAuslastung = { open: openUI, analyse, measure, tick, flush, readStatistik, defaults: DEFAULTS, VERSION };
})();
    } })
  ];
  const NEWS = [{"datum":"2026-12-31","modul":"alarm-assistent","version":"1.15.0","text":["Neuer Knopf ⚑ im Alarmfenster: Damit markierst du die Auswahl einer Einsatzart als fehlerhaft, zum Beispiel wenn nach dem Alarm Fahrzeuge fehlen. Was das Spiel in dem Moment als fehlend meldet, wird mit gespeichert.","Beim nächsten Einsatz dieser Art ist das Feld orange umrahmt und zeigt den Hinweis mit Datum und dem, was gefehlt hat. Änderst du die Merkung (− + ✕, „+“ oder neu merken), verschwindet die Markierung von selbst, sonst über „Markierung entfernen“ oder einen erneuten Klick auf ⚑.","Unter ⚙ → Gemerkt sind markierte Einsatzarten mit ⚑ gekennzeichnet."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.14.4","text":["„AAO hinzufügen“ ragt nicht mehr links über den Rand. Ursache war die Bootstrap-Klasse „row“ des Spiels mit ihren negativen Außenabständen; das Feld nutzt jetzt eine eigene Klasse.","Das Suchfeld erscheint erst nach einem Klick auf den neuen Knopf „+“ links neben dem Zahnrad. Der Knopf ist nur bei gemerkten Einsatzarten zu sehen, ein zweiter Klick blendet das Feld wieder aus."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.14.3","text":["Der Knopf „RD“ ist jetzt standardmäßig aus. Er erscheint erst, wenn du unter ⚙ → Einstellungen → Knopf „RD“ den Haken „Knopf „RD“ anzeigen“ setzt und speicherst."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.14.2","text":["„AAO hinzufügen …“ ist jetzt ein Suchfeld mit eigener Liste im Feld des Assistenten. Die Liste ragt nicht mehr über den Fensterrand und ist im dunklen Schema lesbar. Eintippen filtert, Enter nimmt den ersten Treffer.","Der Knopf „Rettungsdienst“ heißt jetzt „RD“ und steht links neben „Vorauswählen“."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.14.1","text":["Höchstzahl je Alarm: Was ein einzelner AAO-Klick zusammen anhakt (z. B. ein THW-Zug, „SEG BT“ oder „A10 RTW“), wird nur gemeinsam zurückgestellt und nie auseinandergerissen. Anhänger und ihr Zugfahrzeug bleiben ebenfalls zusammen.","Bleibt dadurch Platz unter der Höchstzahl, kommen kleinere zurückgestellte Einheiten wieder in den ersten Alarm."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.14.0","text":["Höchstzahl je Alarm (Vorgabe 100, einstellbar unter ⚙): Wählt der Assistent mehr Fahrzeuge vor, stellt er anteilig von jedem Fahrzeugtyp die am weitesten entfernten zurück. Einzelne Sonderfahrzeuge bleiben dabei im ersten Alarm. Nach dem Alarmieren erscheint „Rest vorwählen“, auch per Enter.","Neuer Knopf „Rettungsdienst“: Er wählt RTW je Patient vor und zieht RTW, NAW, RTH, ITH und GRTW auf Anfahrt oder vor Ort ab. Weitere Fahrzeuge stellst du unter ⚙ → Knopf „Rettungsdienst“ ein, je Zeile zum Beispiel „NEF: 30 %“, „NEF: Einsatz“ (Wahrscheinlichkeit laut Einsatz), „RTH: 1“, „ELW 1 (SEG): 1 ab 10“ oder „KdoW-OrgL: 1 je 20“.","Was ein Patient ausdrücklich meldet („Wir benötigen: NEF, LNA“), wird immer mindestens vorgewählt. Der Knopf funktioniert auch, wenn „Rettungsdienst nie automatisch vorwählen“ an ist, aber nur auf Klick."]},{"datum":"2026-12-30","modul":"alarm-assistent","version":"1.13.0","text":["Gemerkte Einsatzarten lassen sich jetzt direkt im Alarmfenster ändern: Jede gemerkte Zeile hat die Knöpfe − (einmal weniger), + (einmal mehr) und ✕ (entfernen). Über „AAO hinzufügen …“ kommt ein weiterer Knopf dazu. Alles neu klicken und neu merken ist nicht mehr nötig.","Stammt die Merkung von einer anderen Variante, werden die Änderungen als eigene Merkung für genau diese Variante gespeichert."]},{"datum":"2026-12-29","modul":"alarm-assistent","version":"1.12.2","text":["Behoben: Wenn ein verlangter ELW 2 auch als ELW 1 zählt, wurde er doppelt abgezogen. Bei 4 ELW 1 und 1 ELW 2 kamen nur 2 ELW 1 statt 3. Dasselbe galt für die DGL bei „FuStW oder Krad“.","Nimmt das Spiel den Haken bei einem Fahrzeug nicht an, nimmt der Assistent das nächste freie.","„Betreuungs- und Verpflegungsausstattung“ wird jetzt erkannt und lässt sich unter ⚙ → Zuordnung einer AAO zuweisen (z. B. „SEG BT“)."]},{"datum":"2026-12-29","modul":"sprechwunsch-assistent","version":"0.4.0","text":["Gefangene: Bei einem Sprechwunsch mit Gefangenen markiert der Assistent jetzt die passende Zelle. Erst zählt die Abgabe, dann die Entfernung: Die nächste freie Zelle wird genommen; hat sie Abgabe, wird eine günstigere bis 5 km weiter gewählt.","Anfahren wie gewohnt mit Enter, n wechselt zum nächsten Vorschlag. Die Regeln für Gefangene lassen sich in den Einstellungen getrennt einstellen."]},{"datum":"2026-12-29","modul":"skriptzentrale","version":"1.2.0","text":["Die Skriptzentrale lässt sich in einem eigenen Browser-Tab öffnen: oben auf „In neuem Tab öffnen ↗“. Das Spiel bleibt dabei im alten Tab offen. „Einstellungen“ eines Moduls öffnet sich dann im Tab mit dem Spiel.","Übersichtlicher: Suche nach Modulen, Filter „An“/„Aus“, Gruppen „Übersichten“ und „Helfer im Spiel“, ein Schnellstart für die Übersichten und kürzere Beschreibungen mit „mehr lesen“.","Die Skriptzentrale merkt sich den zuletzt benutzten Reiter. Am Reiter „Neuigkeiten“ steht, wie viele ungelesen sind."]},{"datum":"2026-12-28","modul":"ausbildungs-filter","version":"0.4.1","text":["Behoben: Bei Lehrgängen mit Klammer im Namen, z. B. „Hundeführer (Schutzhund)“, „Hundertschaftsführer (FüKw)“ oder „Zugführer (leBefKw)“, wurde der Lehrgang nicht erkannt. Der Filter wollte dann an fast jeder Wache das ganze Personal ausbilden. Jetzt gilt auch dort der Bedarf aus der Personal-Übersicht."]},{"datum":"2026-12-28","modul":"personal-uebersicht","version":"0.15.2","text":["Sollwerte: Die Liste zeigt jetzt alle Ausbildungen, die zum Wachentyp passen, auch wenn sie an deinen Wachen noch niemand hat, z. B. „Hundertschaftsführer (FüKw)“."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.12.1","text":["Verständlichere Anzeige: statt „schnellstes statt LF“ steht jetzt „5× LF oder gleichwertig ← gemerkt, schnellstes aus 27 Typen“, bei Regeln z. B. „RW/HLF 20/HLF 10/GKW (schnellste)“."]},{"datum":"2026-12-28","modul":"statistik","version":"0.8.0","text":["Neuer Reiter „Bestenliste“: zeigt für Patienten, Einsätze, Credits und Alarmierungen, auf welchem Platz der heutige Tag liegt, wie viel bis zum nächsten Platz fehlt und welche 10 Tage die besten waren. Der Zeitraum ist wählbar, voreingestellt sind 3 Monate."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.12.0","text":["Die Liste „Ersatzfahrzeuge“ wirkt jetzt auch bei Vorschlägen aus den Anforderungen: Statt z. B. den Knopf „DLK“ zu klicken, nimmt der Assistent das schnellste Fahrzeug aus der Liste, also auch den TM 50, wenn er näher ist.","Neu unter ⚙ → Ersatzfahrzeuge: das Feld „Nicht als Ersatz verwenden“. Bisher war diese Liste fest eingebaut und nicht zu sehen. TM 50 steht nicht mehr darin. Deine eigene Ersatzliste bleibt unverändert."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.11.1","text":["Varianten: Ist nur eine andere Variante der Einsatzart gemerkt (z. B. 689+ac statt 689+acd), ergänzt der Assistent, was genau diese Variante zusätzlich braucht (z. B. das LauKw). Was sie weniger braucht, steht als Hinweis im Feld.","Behoben: Fahrzeuge auf Anfahrt wurden beim Nachalarmieren nicht abgezogen, wenn es für sie keine Ersatzregel gab (z. B. LauKw). Dann kam ein zweites. Außerdem hat die Tabelle „Noch benötigt“ jetzt Vorrang vor der Meldung des Spiels.","Die Reihenfolge der Zusatz-Buchstaben spielt beim Merken keine Rolle mehr („+cad“ = „+acd“)."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.11.0","text":["Neu: „AAO durch schnellere AAO ersetzen“ (⚙ → Einstellungen). Mit „RTH: RTHI“ nimmt der Assistent statt „RTH“ den Knopf „RTHI“, wenn dessen Hubschrauber schneller da ist. Das gilt nur in diese Richtung und auch für gemerkte Einsatzarten.","Hubschrauber (RTH, RTH Winde, ITH) dürfen jetzt trotz „Rettungsdienst nie vorwählen“ vorgewählt werden. RTW, NEF usw. bleiben ausgenommen. Abschaltbar unter ⚙ → Verhalten."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.10.1","text":["Behoben: Fehlten z. B. 1 DGL und 2 FuStW, wurde die DGL doppelt angerechnet und der zweite FuStW nicht vorgewählt. Jetzt kommen 1 DGL und 1 FuStW.","Auch bei gemerkten Einsatzarten werden nur so viele DGL vorgewählt, wie der Einsatz verlangt. Bringt ein gemerkter Knopf (z. B. „3xFuStW+DGL“) eine DGL zu viel mit, wird sie abgewählt und durch den schnellsten freien FuStW ersetzt."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.10.0","text":["Neue Fahrzeugtypen des Spiels werden jetzt automatisch erkannt. Der Assistent liest ihre Namen aus dem AAO-Formular des Spiels, also ohne Update des Scripts.","Behoben: Bei gemerkten Einsatzarten fehlte nach „Fahrzeuge nachladen“ manchmal ein Fahrzeug, das erst durch das Nachladen frei wurde."]},{"datum":"2026-12-28","modul":"ausbau-planer","version":"0.12.1","text":["„Personal und Kaufeinheiten“: Zum Ein- und Ausklappen gibt es jetzt einen sichtbaren Knopf neben jeder Überschrift.","Als Kaufeinheiten erscheinen nur noch Züge und Fachgruppen, deren Erweiterung gebaut oder im Bau ist."]},{"datum":"2026-12-28","modul":"namensgenerator","version":"1.11.0","text":["THW-Boote: Endet der Name auf I, II oder III, trägt der Namensgenerator die passende Arbeitszeit ein. Auf der Wache gibt es dafür den Knopf „Bootsschichten setzen“, beim Fahrzeug passiert es mit „Namen generieren“.","Vorgabe wie in deiner Tabelle: I 02–10 Uhr, II 10–18 Uhr, III 18–02 Uhr. Änderbar unter Einstellungen → Schichten der THW-Boote."]},{"datum":"2026-12-28","modul":"ausbau-planer","version":"0.12.0","text":["„Personal und Kaufeinheiten“ lässt sich ein- und ausklappen, als Ganzes und getrennt nach „Ausbildungen“ und „Kaufeinheiten“. Ein Klick auf die Überschrift genügt, der Zustand bleibt gemerkt.","Eingeklappt steht eine Kurzinfo daneben, z. B. „12 von 14 Kaufeinheiten voll besetzt kaufbar“."]},{"datum":"2026-12-28","modul":"alarm-assistent","version":"1.9.0","text":["Gemerkte Einsatzarten: Statt einer gemerkten Einzel-AAO (z. B. „GW-S“) wird jetzt das schnellste gleichwertige Fahrzeug vorgewählt, auch von anderen Organisationen (z. B. Anh SwPu vom THW). Was als gleichwertig gilt, steht in ⚙ → Ersatzfahrzeuge.","Höherwertige Sonderfahrzeuge (z. B. ELW 2 für ELW 1, TM 50 für DLK) und Abrollbehälter werden dabei nicht als Ersatz genommen. Abschaltbar unter ⚙ → Verhalten."]},{"datum":"2026-12-28","modul":"ausbau-planer","version":"0.11.0","text":["„Personal und Kaufeinheiten“ steht jetzt auch direkt auf der Wache im Spiel: auf „Fahrzeug kaufen“ und auf der Wachenseite. Das Personal der Wache wird dafür automatisch frisch gelesen.","Der Hinweis 👥 in der Übersicht wird zwischengespeichert und bremst auch bei vielen Wachen nicht."]},{"datum":"2026-12-28","modul":"personal-uebersicht","version":"0.15.1","text":["Stellt die Ausbildungsdaten auch auf den Wachenseiten bereit (für den Ausbau-Planer). Sonst keine Änderung."]},{"datum":"2026-12-28","modul":"ausbau-planer","version":"0.10.0","text":["Neu in den Wachen-Details: „Personal und Kaufeinheiten“. Zeigt je Ausbildung, wie viele Personen sie haben und wie viele davon frei sind (keinem Fahrzeug zugewiesen).","Fehlende Fahrzeuge werden nach Zug bzw. Fachgruppe gruppiert. Für jede Gruppe steht, ob sie mit dem freien Personal voll besetzt gekauft werden kann oder wie viele Leute fehlen. Jede Person zählt dabei nur einmal.","Kaufbare Gruppen erscheinen in der Übersicht als grüner Hinweis 👥."]},{"datum":"2026-12-28","modul":"personal-uebersicht","version":"0.15.0","text":["Merkt sich beim Laden, welches Personal frei ist (keinem Fahrzeug zugewiesen). Der Ausbau-Planer nutzt das für „Personal und Kaufeinheiten“. Einmal neu laden, damit die Angabe da ist."]},{"datum":"2026-12-28","modul":"namensgenerator","version":"1.10.1","text":["„Namen generieren“ klappt jetzt auch direkt nach dem Kauf eines Fahrzeugs."]},{"datum":"2026-12-28","modul":"skriptzentrale","version":"1.1.0","text":["Nach einem Update zeigt die Skriptzentrale, was sich geändert hat. Alles zum Nachlesen steht im neuen Reiter „Neuigkeiten“.","Neuer Reiter „Einrichtung“: Module auswählen und festlegen, wie Wachen und Fahrzeuge heißen sollen, mit Vorschau."]},{"datum":"2026-12-28","modul":"namensgenerator","version":"1.10.0","text":["Neue Spieler starten ohne festen Ort. Vorhandene Einstellungen bleiben.","Neuer Baustein {wachenname} für Vorlagen."]},{"datum":"2026-12-28","modul":"wachen-namensgenerator","version":"1.2.0","text":["Liest bestehende Wachennamen nach deiner eigenen Vorlage. Dadurch stimmt die nächste freie Nummer."]},{"datum":"2026-12-27","modul":"verbandsschul-lehrgaenge","version":"0.4.1","text":["An der Schule lassen sich nur noch 10 Plätze je gewähltem Raum belegen."]},{"datum":"2026-12-25","modul":"verbandsschul-lehrgaenge","version":"0.4.0","text":["Es werden so viele Räume geöffnet, wie du an der Schule gewählt hast. Die Lehrgänge füllst du danach nacheinander mit je einem Klick."]},{"datum":"2026-12-25","modul":"namensgenerator","version":"1.9.0","text":["RTH und Polizeihubschrauber sind getrennt. Fehlt die Kennung, wird der Anfang des Namens schon eingetragen."]},{"datum":"2026-12-24","modul":"skriptzentrale","version":"1.0.0","text":["Alle Daten als XLSX-Datei speichern und wieder einlesen, mit Erinnerung alle 7 Tage.","Automatische Sicherung in Tampermonkey über ein Zusatzskript, einzurichten im Reiter „Sicherung“."]},{"datum":"2026-12-24","modul":"landkreise","version":"0.2.0","text":["Neues Modul: Der Knopf „Grenzen“ auf der Karte zeigt Bundesländer, Bezirke, Kreise und Gemeinden. Die Gebiete sind einzeln wählbar."]},{"datum":"2026-12-24","modul":"heatmap","version":"0.2.0","text":["Neues Modul: zeigt auf der Karte, wo Gebäude, Erweiterungen und Fahrzeuge stehen und wo Lücken sind. Auf Wunsch schlägt es Standorte vor."]},{"datum":"2026-12-24","modul":"auslastung","version":"0.2.0","text":["Neues Modul: zeigt kaum und ständig genutzte Fahrzeuge und schlägt vor, was du umverteilen oder nachkaufen kannst."]},{"datum":"2026-12-24","modul":"krankenhaus-uebersicht","version":"0.1.0","text":["Neues Modul: freie Betten, Fachabteilungen und Ausbau-Empfehlungen, auch für den Verband."]},{"datum":"2026-12-24","modul":"personal-uebersicht","version":"0.14.3","text":["Neuer Reiter „Lehrgänge“: laufende Lehrgänge, freie Räume und was als Nächstes auszubilden ist, mit Zeitbedarf je Ausbildung."]},{"datum":"2026-12-24","modul":"ausbau-planer","version":"0.9.1","text":["Neuer Reiter „Sparziele“: zeigt, wann deine Credits für geplante Anschaffungen reichen."]},{"datum":"2026-12-24","modul":"alarm-assistent","version":"1.8.2","text":["Gemerkte Einsatzarten gehen nicht mehr verloren."]},{"datum":"2026-12-24","modul":"verbandsschul-lehrgaenge","version":"0.3.2","text":["Nur noch an Verbandsschulen und deren Lehrgängen aktiv. Eigene Schulen bleiben wie im Spiel."]},{"datum":"2026-12-24","modul":"statistik","version":"0.7.1","text":["Neues Modul: wertet Credits, Einsätze, Patienten und Fahrzeuge dauerhaft aus, auch in einem eigenen Tab."]},{"datum":"2026-12-23","modul":"ausbildungs-filter","version":"0.4.0","text":["Die Zahlen kommen sofort aus der Personal-Übersicht, ohne viele Abfragen."]},{"datum":"2026-12-17","modul":"sprechwunsch-assistent","version":"0.3.1","text":["Status 5 ist in der Funkliste dauerhaft kräftig rot statt blinkend."]}];   // neueste zuerst: { datum, modul, version, text: [] }

  /* ---------- Automatische Sicherung ----------
   * Das Zusatzskript „LSS Sicherung“ (sicherung/) bewahrt eine Kopie im Speicher von Tampermonkey auf,
   * die das Löschen von Cookies und Websitedaten übersteht. Gesichert werden alle localStorage-Einträge
   * eigener Module: Schlüssel „lss“ + Großbuchstabe. Neue Module sind damit von selbst dabei.
   * Eine Marke im localStorage zeigt, dass der Stand im Browser gilt. Fehlt sie, obwohl es eine
   * Sicherung gibt, wurden die Websitedaten gelöscht: Dann wird wiederhergestellt statt überschrieben.
   * Die Statistik hat ihre eigene Datenbank und sichert sie selbst über dasselbe Zusatzskript.
   */
  const SAFE = (function () {
    const URL_INSTALL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js';
    const MARK = 'lssSkriptzentrale.sicherung';
    const KEY = 'browser:' + location.host;
    const OWN = /^lss[A-Z]/;
    const SKIP = /^lssVerbandsLehrgaenge\.(auswahl|plan|protokoll)$/;   // laufende Aktionen, veraltet nach dem Wiederherstellen
    const st = { on: false, at: 0, restored: 0, error: null, url: URL_INSTALL };
    let saved = null, n = 0;
    // Das Zusatzskript antwortet, noch während dispatchEvent läuft
    function ask(op, value) {
      const id = 'zentrale-' + (++n);
      let a = null;
      const on = (e) => { try { const x = JSON.parse(e.detail); if (x.id === id) a = x; } catch (err) { /* fremde Meldung */ } };
      document.addEventListener('lss-sicherung:antwort', on);
      document.dispatchEvent(new CustomEvent('lss-sicherung:frage', { detail: JSON.stringify({ id, op, key: KEY, value }) }));
      document.removeEventListener('lss-sicherung:antwort', on);
      if (!a) return undefined;
      if (!a.ok) throw new Error(a.error);
      return a.value == null ? null : a.value;
    }
    function collect() {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      const data = {};
      keys.filter((k) => OWN.test(k) && k !== MARK && !SKIP.test(k)).sort().forEach((k) => { data[k] = localStorage.getItem(k); });
      return data;
    }
    // all: Die Sicherung ersetzt auch vorhandene Einträge. Sonst füllt sie nur Lücken.
    function restore(all) {
      const raw = ask('get');
      if (raw == null) return;
      const b = JSON.parse(raw);
      if (!b || !b.data || typeof b.data !== 'object') throw new Error('Die Sicherung ist beschädigt.');
      for (const [k, v] of Object.entries(b.data)) {
        const cur = localStorage.getItem(k);
        if (!OWN.test(k) || typeof v !== 'string' || cur === v || (cur != null && !all)) continue;
        localStorage.setItem(k, v);
        st.restored++;
      }
    }
    // first: vor dem Start der Module gilt die Sicherung. Später gilt, was die Module schon geschrieben haben.
    function run(first) {
      try {
        st.on = ask('ping') !== undefined;
        if (!st.on) return;
        if (localStorage.getItem(MARK) == null) restore(first);
        const data = collect(), text = JSON.stringify(data);
        if (text !== saved && Object.keys(data).length) {
          ask('set', JSON.stringify({ at: Date.now(), data }));
          saved = text;
        }
        if (saved) localStorage.setItem(MARK, '1');
        st.at = Date.now();
        st.error = null;
      } catch (e) { st.error = String((e && e.message) || e); console.warn('[Skriptzentrale] Sicherung:', e); }
    }
    if (window.top === window) {
      run(true);
      setInterval(() => run(false), 5 * 60 * 1000);
      window.addEventListener('pagehide', () => run(false));
      document.addEventListener('visibilitychange', () => { if (document.hidden) run(false); });
    }
    st.run = () => run(false);
    st.collect = collect;
    st.accepts = (k) => OWN.test(k) && k !== MARK && !SKIP.test(k);
    return st;
  })();

  /* ---------- Neuigkeiten: was wurde schon gezeigt? ----------
   * Gespeichert werden die Kennungen (Modul + Version) der gesehenen Einträge. Das muss vor dem Start der
   * Module stehen: Nur solange noch nichts gespeichert ist, sind neue Spieler zu erkennen. Für sie ist nichts „neu“.
   */
  const NEWS_KEY = 'lssSkriptzentrale.neuigkeiten';
  const newsId = (n) => n.modul + ' ' + n.version;
  function newsSeen() { try { const a = JSON.parse(localStorage.getItem(NEWS_KEY)); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
  function saveNewsSeen(list) { try { localStorage.setItem(NEWS_KEY, JSON.stringify(list.map(newsId))); } catch (e) { /* Speicher voll: dann kommt die Meldung noch einmal */ } }
  if (!newsSeen()) {
    const isNew = !Object.keys(SAFE.collect()).length;
    // Wer die Skriptzentrale schon nutzt, sieht beim ersten Mal nur den neuesten Tag, nicht die ganze Liste
    saveNewsSeen(isNew ? NEWS : NEWS.filter((n) => n.datum < NEWS[0].datum));
  }

  /* ---------- eigene Einstellungen ---------- */
  function loadCfg() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(CFG_KEY)); } catch (e) { c = null; }
    c = Object.assign({ theme: 'dark', enabled: {} }, c || {});
    if (!c.enabled || typeof c.enabled !== 'object') c.enabled = {};
    return c;
  }
  let CFG = loadCfg();
  function saveCfg() { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); }
  const isOn = (m) => CFG.enabled[m.id] !== false;   // neue Module sind an

  /* ---------- Gemeinsame Datenbasis ----------
   * Wachen, Fahrzeuge usw. werden nur einmal vom Spiel geladen und für alle Module
   * zwischengespeichert: im Arbeitsspeicher (auch für Einsatz-/Fahrzeugfenster, die
   * die Hauptseite mitbenutzen) und in der IndexedDB des Browsers (übersteht Neuladen).
   * Module fragen über window.__lssData.get(url) an. Ohne Skriptzentrale holen sie
   * die Daten wie bisher selbst.
   */
  const DATA = (function () {
    // Einsatzfenster liegen in einem iframe derselben Seite: dort die Datenbasis der Hauptseite nutzen
    try { if (window.top !== window && window.top.__lssData && window.top.__lssData.get) return window.top.__lssData; } catch (e) { /* fremde Seite */ }
    const MIN = 60 * 1000;
    // Wie lange Daten als frisch gelten. Alles andere: 2 Minuten, nur im Arbeitsspeicher.
    const SOURCES = {
      '/api/buildings': { name: 'Gebäude', maxAge: 15 * MIN, persist: true },
      '/api/vehicles': { name: 'Fahrzeuge', maxAge: 15 * MIN, persist: true },
      '/api/alliance_buildings': { name: 'Verbandsgebäude', maxAge: 60 * MIN, persist: true },
      '/api/v1/aaos': { name: 'AAO', maxAge: 60 * MIN, persist: true },
    };
    const DEFAULT = { maxAge: 2 * MIN, persist: false };
    const FORCE_MIN_AGE = 30 * 1000;   // „neu laden“ innerhalb von 30 s nach dem letzten Abruf nutzt die eben geholten Daten
    const mem = {};       // url -> { at, data }
    const pending = {};   // url -> Promise (gleichzeitige Anfragen teilen sich einen Abruf)
    const stats = { net: 0, mem: 0, db: 0 };

    let dbp = null;
    function db() {
      if (!dbp) {
        dbp = new Promise((ok) => {
          try {
            const r = indexedDB.open('lssSkriptzentrale.daten', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('cache');
            r.onsuccess = () => ok(r.result);
            r.onerror = () => ok(null);
            r.onblocked = () => ok(null);
          } catch (e) { ok(null); }
        });
      }
      return dbp;
    }
    function dbDo(mode, fn) {
      return db().then((d) => d && new Promise((ok) => {
        try {
          const tx = d.transaction('cache', mode);
          const req = fn(tx.objectStore('cache'));
          tx.oncomplete = () => ok(req && req.result);
          tx.onerror = tx.onabort = () => ok(null);
        } catch (e) { ok(null); }
      })).catch(() => null);
    }
    const dbGet = (url) => dbDo('readonly', (s) => s.get(url));
    const dbPut = (url, entry) => dbDo('readwrite', (s) => s.put(entry, url));
    const dbDel = (url) => dbDo('readwrite', (s) => (url ? s.delete(url) : s.clear()));

    const cfgOf = (url) => SOURCES[url] || DEFAULT;
    const fresh = (e, maxAge) => e && Date.now() - e.at <= maxAge;

    function load(url, cfg) {
      if (pending[url]) return pending[url];
      stats.net++;
      pending[url] = fetch(url, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(url + ': HTTP ' + r.status))))
        .then((data) => {
          const e = { at: Date.now(), data };
          mem[url] = e;
          if (cfg.persist) dbPut(url, e);
          return data;
        })
        .finally(() => { delete pending[url]; });
      return pending[url];
    }

    /* get(url, { maxAge, force }) – JSON von url, aus dem Zwischenspeicher, wenn frisch genug */
    function get(url, opts) {
      opts = opts || {};
      const cfg = cfgOf(url);
      const maxAge = opts.maxAge != null ? opts.maxAge : cfg.maxAge;
      if (opts.force && !fresh(mem[url], FORCE_MIN_AGE)) return load(url, cfg);
      if (fresh(mem[url], maxAge)) { stats.mem++; return Promise.resolve(mem[url].data); }
      if (pending[url]) return pending[url];
      if (!cfg.persist) return load(url, cfg);
      return dbGet(url).then((e) => {
        if (fresh(e, maxAge) && !(mem[url] && mem[url].at > e.at)) { mem[url] = e; stats.db++; return e.data; }
        return load(url, cfg);
      });
    }
    function invalidate(url) {
      if (url) delete mem[url]; else Object.keys(mem).forEach((k) => delete mem[k]);
      return dbDel(url || null);
    }
    // Nach einer eigenen Änderung (z. B. Fahrzeug umbenannt) den gespeicherten Eintrag anpassen,
    // statt alles neu zu laden. fn bekommt das Objekt und darf es ändern.
    function patch(url, id, fn) {
      const e = mem[url];
      if (!e || !Array.isArray(e.data)) return false;
      const o = e.data.find((x) => x && String(x.id) === String(id));
      if (!o) return false;
      fn(o);
      if (cfgOf(url).persist) dbPut(url, e);
      return true;
    }
    function age(url) { const e = mem[url]; return e ? Date.now() - e.at : null; }
    const list = (url) => (opts) => get(url, opts).then((d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : [])));

    const api = {
      version: 1,
      get, invalidate, patch, age, stats,
      sources: () => Object.entries(SOURCES).map(([url, c]) => ({ url, name: c.name, maxAge: c.maxAge, age: age(url), count: mem[url] && Array.isArray(mem[url].data) ? mem[url].data.length : null })),
      buildings: list('/api/buildings'),
      vehicles: list('/api/vehicles'),
      allianceBuildings: list('/api/alliance_buildings'),
      aaos: list('/api/v1/aaos'),
      building: (id, opts) => api.buildings(opts).then((l) => l.find((b) => String(b.id) === String(id)) || null),
      vehiclesOf: (bid, opts) => api.vehicles(opts).then((l) => l.filter((v) => String(v.building_id) === String(bid))),
    };
    return api;
  })();
  window.__lssData = DATA;

  /* ---------- Module starten ---------- */
  const STATUS = {};   // id -> { state: 'running'|'off'|'double'|'error', error }
  for (const m of MODULES) {
    if (!isOn(m)) { STATUS[m.id] = { state: 'off' }; continue; }
    if (m.hook && window[m.hook]) { STATUS[m.id] = { state: 'double' }; continue; }   // läuft schon als Einzelskript
    try {
      m.run();
      STATUS[m.id] = { state: 'running' };
    } catch (e) {
      STATUS[m.id] = { state: 'error', error: String((e && e.message) || e) };
      console.error('[Skriptzentrale] Modul ' + m.name + ' konnte nicht starten:', e);
    }
  }
  const startedWith = {};
  MODULES.forEach((m) => { startedWith[m.id] = isOn(m); });

  window.__lssSkriptzentrale = { version: VERSION, modules: MODULES.map((m) => ({ id: m.id, name: m.name, version: m.version })), status: STATUS, backup: SAFE };

  // Ab hier nur noch die Oberfläche: auf der Hauptseite und im eigenen Tab, nicht in Einsatz-/Fahrzeugfenstern.
  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Skriptzentrale legt.
  // Hinter dem # darf der Reiter stehen, z. B. #lss-skriptzentrale/backup.
  const TAB_PATH = '/credits/daily', TAB_HASH = '#lss-skriptzentrale';
  const TAB = window.top === window && location.pathname === TAB_PATH && /^#lss-skriptzentrale(\/|$)/.test(location.hash);
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  /* ---------- kleine Helfer ---------- */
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
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const readRaw = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function readJson(k) { const r = readRaw(k); if (r == null) return undefined; try { return JSON.parse(r); } catch (e) { return r; } }
  const allKeys = () => [CFG_KEY].concat(...MODULES.map((m) => m.storeKeys));
  const fmtBytes = (n) => n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB';
  function sizeOf(m) { return m.storeKeys.reduce((s, k) => s + ((readRaw(k) || '').length), 0); }

  /* ---------- Stil ---------- */
  const CSS = `
  #lsz-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsz-box,#lsz-ask,#lsz-hello,#lsz-news{--bg:#1e2126;--bg2:#262a30;--bg3:#2b3037;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--sw-off:#4a505a}
  #lsz-box.light,#lsz-ask.light,#lsz-hello.light,#lsz-news.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--sw-off:#c4c4c4}
  #lsz-box{background:var(--bg);color:var(--fg);width:min(860px,96vw);max-height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsz-box *{box-sizing:border-box}
  #lsz-box,#lsz-box p,#lsz-box label,#lsz-box span,#lsz-box h3,#lsz-box h4{color:var(--fg)}
  #lsz-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsz-box header h3{margin:0;font-size:16px;flex:1}
  #lsz-box .muted{color:var(--fg2) !important}
  #lsz-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lsz-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lsz-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lsz-body{flex:1;overflow:auto;padding:12px 14px}
  #lsz-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:20px}
  #lsz-foot:empty{display:none}
  .lsz-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:4px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lsz-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .lsz-btn.danger{border-color:var(--err);color:var(--err)}
  .lsz-btn:disabled{opacity:.5;cursor:default}
  .lsz-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  .lsz-card{border:1px solid var(--line);border-radius:6px;padding:10px 12px;margin-bottom:10px;background:var(--bg2);display:flex;gap:12px;align-items:flex-start}
  .lsz-card.off{opacity:.65}
  .lsz-card .lsz-main{flex:1;min-width:0}
  .lsz-card h4{margin:0 0 2px;font-size:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lsz-card p{margin:2px 0 6px}
  .lsz-card .lsz-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .lsz-chip{font-size:11px;font-weight:normal;border-radius:10px;padding:1px 8px;border:1px solid var(--line);color:var(--fg2)}
  .lsz-chip.running{border-color:var(--ok);color:var(--ok) !important}
  .lsz-chip.pending,.lsz-chip.double{border-color:var(--warn);color:var(--warn) !important}
  .lsz-chip.error{border-color:var(--err);color:var(--err) !important}
  .lsz-sw{position:relative;display:inline-block;width:38px;height:22px;flex:none;margin-top:2px;cursor:pointer}
  .lsz-sw input{opacity:0;width:0;height:0;position:absolute}
  .lsz-sw span{position:absolute;inset:0;background:var(--sw-off);border-radius:11px;transition:.15s}
  .lsz-sw span:before{content:"";position:absolute;width:16px;height:16px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s}
  .lsz-sw input:checked+span{background:var(--ok)}
  .lsz-sw input:checked+span:before{transform:translateX(16px)}
  .lsz-sw input:focus-visible+span{outline:2px solid var(--accent);outline-offset:2px}
  .lsz-banner{border:1px solid var(--warn);border-radius:6px;padding:8px 12px;margin-bottom:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .lsz-banner span{color:var(--warn) !important;flex:1}
  #lsz-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lsz-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px;color:var(--fg)}
  #lsz-ask,#lsz-hello,#lsz-news{position:fixed;right:16px;bottom:16px;z-index:99999;width:min(340px,calc(100vw - 32px));background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.45);font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsz-ask p,#lsz-hello p,#lsz-news p{margin:0 0 10px;color:var(--fg)}
  #lsz-ask .row,#lsz-hello .row,#lsz-news .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #lsz-news ul,#lsz-box .lsz-news ul{margin:2px 0 10px;padding-left:18px;color:var(--fg)}
  #lsz-news .list{max-height:min(320px,50vh);overflow:auto;margin-bottom:10px}
  .lsz-chip.new{border-color:var(--ok);color:var(--ok) !important}
  #lsz-ask .err{color:var(--err)}
  #lsz-box textarea,#lsz-box select,#lsz-box input[type=number],#lsz-box input[type=text]{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lsz-box textarea{width:100%;min-height:120px;font-family:Consolas,Menlo,monospace;font-size:12px}
  #lsz-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsz-box .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lsz-box table{border-collapse:collapse;width:100%}
  #lsz-box td,#lsz-box th{border-bottom:1px solid var(--line);padding:3px 6px;text-align:left;color:var(--fg)}
  #lsz-box code{background:var(--bg3);padding:0 3px;border-radius:3px;color:var(--fg)}
  #lsz-box .ok{color:var(--ok) !important}
  #lsz-box .err{color:var(--err) !important}
  #lsz-box a.lsz-btn{text-decoration:none;display:inline-block}
  #lsz-box header .lsz-sum{font-size:12px;font-weight:normal}
  #lsz-tabs .lsz-count{display:inline-block;min-width:16px;margin-left:5px;padding:0 5px;border-radius:8px;background:var(--accent);color:#fff;font-size:11px;font-weight:600;line-height:16px;text-align:center}
  #lsz-overlay.page{background:var(--bg0,#15171a);align-items:stretch;justify-content:stretch}
  #lsz-overlay.page.light{--bg0:#e9ebee}
  #lsz-overlay.page #lsz-box{width:min(1100px,100%);max-height:none;height:100%;margin:0 auto;border-radius:0;box-shadow:none}
  .lsz-sticky{position:sticky;top:-12px;z-index:2;background:var(--bg);padding-top:2px}
  .lsz-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
  #lsz-box .lsz-tools input[type=search]{flex:1;min-width:180px;border:1px solid var(--in-line);border-radius:4px;padding:5px 8px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  .lsz-seg{display:inline-flex;border:1px solid var(--in-line);border-radius:4px;overflow:hidden}
  .lsz-seg button{border:0;background:var(--btn);color:var(--fg2);padding:4px 10px;cursor:pointer;font:inherit}
  .lsz-seg button+button{border-left:1px solid var(--in-line)}
  .lsz-seg button.on{background:var(--accent);color:#fff}
  .lsz-quick{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg2)}
  .lsz-quick .lsz-pair{display:inline-flex}
  .lsz-quick .lsz-pair .lsz-btn:first-child{border-radius:4px 0 0 4px}
  .lsz-quick .lsz-pair .lsz-btn+.lsz-btn{border-radius:0 4px 4px 0;border-left:0;padding:4px 7px}
  #lsz-box h5.lsz-group{margin:14px 0 8px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--fg2)}
  .lsz-card p.lsz-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .lsz-card p.lsz-desc.open{display:block}
  .lsz-more{border:0;background:none;padding:0;color:var(--fg2);text-decoration:underline;cursor:pointer;font:inherit;font-size:12px;margin:-4px 0 6px}
  .lsz-link{border:0;background:none;padding:2px 4px;color:var(--fg2);cursor:pointer;font:inherit;font-size:12px;text-decoration:underline}
  .lsz-link.armed{color:var(--err) !important}
  .lsz-empty{padding:16px;text-align:center}
  mark.lsz-hit{background:var(--warn);color:#000;border-radius:2px;padding:0 1px}
  `;
  // Die Menüeinträge der Module werden ausgeblendet: geöffnet wird über die Skriptzentrale
  const launchIds = MODULES.filter((m) => STATUS[m.id].state === 'running' && !m.menuVisible).flatMap((m) => m.launchIds);
  const hideCss = launchIds.length ? launchIds.map((id) => '#' + id).join(',') + '{display:none !important}' : '';
  document.head.append(h('style', { id: 'lsz-style' }, CSS + hideCss));

  /* ---------- Einstellungen eines Moduls öffnen ---------- */
  // Die Module legen ihren (versteckten) Menüeintrag selbst an. Der wird hier angeklickt.
  function findLauncher(m) {
    for (const id of m.launchIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const a = el.tagName === 'A' || el.tagName === 'BUTTON' ? el : el.querySelector('a,button');
      if (a) return a;
    }
    return null;
  }
  /* Verbindung zwischen Spiel-Tab und eigenem Tab der Skriptzentrale */
  const CHAN = typeof BroadcastChannel === 'function' ? new BroadcastChannel('lssSkriptzentrale') : null;
  const OPEN_HASH = '#lsz-oeffnen=';
  if (CHAN && !TAB) {
    CHAN.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.op === 'ping') CHAN.postMessage({ op: 'pong', ask: d.ask });
      else if (d.op === 'open') { const m = MODULES.find((x) => x.id === d.id); if (m) { openModule(m, null); flashTitle(); } }
      else if (d.op === 'reload') location.reload();
    });
  }
  // Gibt es einen Spiel-Tab? Antwortet keiner in 400 ms, dann nicht.
  function gameTab() {
    if (!CHAN) return Promise.resolve(false);
    const ask = Math.random().toString(36).slice(2);
    return new Promise((ok) => {
      const on = (e) => { if (e.data && e.data.op === 'pong' && e.data.ask === ask) done(true); };
      const done = (v) => { CHAN.removeEventListener('message', on); clearTimeout(t); ok(v); };
      const t = setTimeout(() => done(false), 400);
      CHAN.addEventListener('message', on);
      CHAN.postMessage({ op: 'ping', ask });
    });
  }
  // Im Spiel-Tab kurz im Tab-Titel zeigen, dass dort etwas geöffnet wurde
  function flashTitle() {
    if (!document.hidden) return;
    const old = document.title;
    document.title = '▶ Skriptzentrale: geöffnet';
    const back = () => { if (!document.hidden) { document.title = old; document.removeEventListener('visibilitychange', back); } };
    document.addEventListener('visibilitychange', back);
  }
  // Im eigenen Tab gibt es die Menüeinträge der Module nicht: im Spiel-Tab öffnen (oder in einem neuen)
  function openInGame(m, btn) {
    if (btn) btn.disabled = true;
    gameTab().then((alive) => {
      if (btn) btn.disabled = false;
      if (alive) {
        CHAN.postMessage({ op: 'open', id: m.id });
        setFoot(h('span', { class: 'ok' }, m.name + ' ist im Tab mit dem Spiel geöffnet. Wechsle dorthin.'));
      } else {
        window.open('/' + OPEN_HASH + encodeURIComponent(m.id), '_blank');
        setFoot(h('span', { class: 'muted' }, 'Kein Tab mit dem Spiel gefunden: Das Spiel öffnet sich in einem neuen Tab mit ' + m.name + '.'));
      }
    });
  }
  function openModule(m, btn) {
    if (TAB) { openInGame(m, btn); return; }
    const a = findLauncher(m);
    if (a) { closeUI(); a.click(); return; }
    // Module warten bis zu 10 s auf das Profil-Menü, bevor sie ihren Eintrag anlegen
    const old = btn && btn.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'lädt …'; }
    let n = 0;
    const iv = setInterval(() => {
      const a2 = findLauncher(m);
      if (a2 || ++n > 35) {
        clearInterval(iv);
        if (btn) { btn.disabled = false; btn.textContent = old; }
        if (a2) { closeUI(); a2.click(); } else setFoot(h('span', { class: 'err' }, m.name + ': Einstellungen nicht gefunden. Seite neu laden und nochmal versuchen.'));
      }
    }, 400);
  }

  /* ---------- Fenster ---------- */
  const TABS = [['modules', 'Module'], ['news', 'Neuigkeiten'], ['backup', 'Sicherung'], ['setup', 'Einrichtung'], ['data', 'Daten'], ['look', 'Darstellung']];
  const tabOk = (k) => TABS.some((t) => t[0] === k);
  // zuletzt benutzter Reiter (die Einrichtung nicht: die öffnet man gezielt)
  let tab = tabOk(CFG.tab) ? CFG.tab : 'modules';
  const TAB_URL = TAB_PATH + TAB_HASH;
  const tabUrl = (k) => TAB_URL + (k && k !== 'modules' ? '/' + k : '');
  function setTab(k) {
    tab = k;
    if (k !== 'setup' && CFG.tab !== k) { CFG = loadCfg(); CFG.tab = k; saveCfg(); }
    if (TAB) history.replaceState(null, '', tabUrl(k));
    render();
  }
  function closeUI() {
    if (TAB) return;   // im eigenen Tab bleibt sie offen
    const ov = document.getElementById('lsz-overlay');
    if (ov) ov.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape' || TAB) return;
    // Esc in der Suche leert erst die Suche
    if (e.target && e.target.id === 'lsz-q' && e.target.value) { e.stopPropagation(); e.target.value = ''; e.target.dispatchEvent(new Event('input')); return; }
    e.stopPropagation(); closeUI();
  }
  const runningCount = () => MODULES.filter((m) => STATUS[m.id].state === 'running').length;
  function setFoot(...kids) { const f = document.getElementById('lsz-foot'); if (f) { f.innerHTML = ''; f.append(...kids); } }

  function openUI(which) {
    closeUI();
    if (which && tabOk(which)) tab = which;
    if (TAB) history.replaceState(null, '', tabUrl(tab));
    const ov = h('div', { id: 'lsz-overlay', class: (TAB ? 'page' : '') + (CFG.theme === 'light' ? ' light' : ''), onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lsz-box', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Skriptzentrale' },
        h('header', null,
          h('h3', null, 'Skriptzentrale ', h('span', { class: 'muted lsz-sum', id: 'lsz-sum' })),
          !TAB && h('a', { class: 'lsz-btn', href: tabUrl(tab), target: 'lssSkriptzentrale', title: 'Die Skriptzentrale in einem eigenen Browser-Tab öffnen. Das Spiel bleibt hier offen.',
            onclick: (e) => { e.currentTarget.href = tabUrl(tab); setTimeout(closeUI, 0); } }, 'In neuem Tab öffnen ↗'),
          !TAB && h('button', { class: 'lsz-x', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lsz-tabs', role: 'tablist' },
          TABS.map(([k, l]) =>
            h('button', { role: 'tab', 'data-k': k, class: tab === k ? 'on' : '', onclick: () => setTab(k) }, l))),
        h('div', { id: 'lsz-body' }),
        h('div', { id: 'lsz-foot' })));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    render();
  }

  function render() {
    const box = document.getElementById('lsz-box');
    if (!box) return;
    box.className = CFG.theme === 'light' ? 'light' : '';
    const ov = document.getElementById('lsz-overlay');
    if (ov) ov.classList.toggle('light', CFG.theme === 'light');
    box.querySelectorAll('#lsz-tabs button').forEach((b) => {
      const k = b.dataset.k, on = k === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      // Zahl der ungelesenen Neuigkeiten am Reiter
      const old = b.querySelector('.lsz-count');
      if (old) old.remove();
      const n = k === 'news' && !on ? unseenNews().length : 0;
      if (n) b.append(h('span', { class: 'lsz-count', title: n + ' ungelesen' }, String(n)));
    });
    const sum = document.getElementById('lsz-sum');
    if (sum) sum.textContent = 'v' + VERSION + ' · ' + runningCount() + ' von ' + MODULES.length + ' Modulen laufen';
    const body = document.getElementById('lsz-body');
    body.innerHTML = '';
    setFoot();
    if (tab === 'modules') renderModules(body);
    else if (tab === 'setup') renderSetup(body);
    else if (tab === 'news') renderNews(body);
    else if (tab === 'data') renderData(body);
    else if (tab === 'backup') renderBackup(body);
    else renderLook(body);
  }

  function pendingReload() { return MODULES.some((m) => isOn(m) !== startedWith[m.id]); }
  function reloadBanner(text) {
    // Im eigenen Tab laufen die Module im Spiel-Tab: den mit neu laden
    const reload = () => { if (TAB && CHAN) CHAN.postMessage({ op: 'reload' }); location.reload(); };
    return h('div', { class: 'lsz-banner' },
      h('span', null, (text || 'Änderungen wirken erst nach dem Neuladen der Seite.') + (TAB ? ' Gilt auch für den Tab mit dem Spiel.' : '')),
      h('button', { class: 'lsz-btn primary', onclick: reload }, TAB ? 'Spiel und Tab neu laden' : 'Jetzt neu laden'));
  }

  function statusChip(m) {
    const st = STATUS[m.id];
    if (isOn(m) !== startedWith[m.id]) return h('span', { class: 'lsz-chip pending' }, isOn(m) ? 'startet nach Neuladen' : 'aus nach Neuladen');
    if (st.state === 'running') return h('span', { class: 'lsz-chip running' }, 'läuft');
    if (st.state === 'double') return h('span', { class: 'lsz-chip double', title: 'Dieses Skript ist zusätzlich einzeln in Tampermonkey installiert. Schalte das Einzelskript dort aus.' }, 'läuft schon als Einzelskript');
    if (st.state === 'error') return h('span', { class: 'lsz-chip error', title: st.error }, 'Fehler beim Start');
    return h('span', { class: 'lsz-chip' }, 'aus');
  }

  // Suche und Filter im Reiter „Module“ (bleiben beim Umschalten der Reiter erhalten)
  let modQ = '', modShow = 'all';
  const norm = (t) => String(t || '').toLowerCase();
  function hl(text) {
    const q = modQ.trim();
    if (!q) return text;
    const i = norm(text).indexOf(norm(q));
    if (i < 0) return text;
    return [text.slice(0, i), h('mark', { class: 'lsz-hit' }, text.slice(i, i + q.length)), text.slice(i + q.length)];
  }
  const isRunningNow = (m) => STATUS[m.id].state === 'running' && isOn(m) === startedWith[m.id];

  // Knopf, der ein Modul öffnet. Im eigenen Tab öffnet er es im Tab mit dem Spiel.
  function openBtn(m, label, primary) {
    const run = isRunningNow(m);
    return h('button', { class: 'lsz-btn' + (primary ? ' primary' : ''), disabled: !run,
      title: !run ? 'Nur verfügbar, wenn das Modul läuft' : TAB ? 'Öffnet im Tab mit dem Spiel' : m.description,
      onclick: (e) => openModule(m, e.currentTarget) }, label);
  }
  // Module mit eigenem Tab (z. B. Statistik) direkt dort öffnen
  const tabLink = (m, label) => m.tabUrl && isRunningNow(m)
    ? h('a', { class: 'lsz-btn', href: m.tabUrl, target: 'lss-' + m.id, title: m.name + ' in einem eigenen Tab öffnen' }, label || '↗')
    : null;

  function moduleCard(m) {
    const on = isOn(m);
    const cb = h('input', { type: 'checkbox', checked: on, 'aria-label': m.name + ' einschalten', onchange: () => {
      CFG = loadCfg(); CFG.enabled[m.id] = cb.checked; saveCfg(); render();
    } });
    const hasData = m.storeKeys.some((k) => readRaw(k) != null);
    let armed = null;
    const reset = hasData && h('button', { class: 'lsz-link', title: 'Alle Einstellungen dieses Moduls löschen', onclick: () => {
      if (!armed) {
        reset.textContent = 'Wirklich alles löschen? Nochmal klicken';
        reset.classList.add('armed');
        armed = setTimeout(() => { armed = null; reset.textContent = 'Zurücksetzen'; reset.classList.remove('armed'); }, 4000);
        return;
      }
      clearTimeout(armed);
      m.storeKeys.forEach((k) => localStorage.removeItem(k));
      render();
      const b = document.getElementById('lsz-body');
      if (b) b.prepend(reloadBanner(m.name + ' ist zurückgesetzt. Seite neu laden, damit das Modul die Grundeinstellungen nutzt.'));
    } }, 'Zurücksetzen');
    // Im eigenen Tab öffnet ein Modul mit eigenem Tab (z. B. Statistik) direkt dort, nicht im Spiel-Tab
    const ownTab = TAB && m.tabUrl && isRunningNow(m);
    const action = ownTab ? tabLink(m, 'Öffnen ↗')
      : m.launchIds.length ? openBtn(m, (m.menuVisible ? 'Öffnen' : 'Einstellungen') + (TAB ? ' ↗' : ''))
        : h('span', { class: 'muted', style: { fontSize: '12px' } }, 'Einstellungen direkt auf der Seite, auf der das Modul arbeitet.');
    const desc = h('p', { class: 'muted lsz-desc' }, hl(m.description));
    const more = h('button', { class: 'lsz-more', style: { display: 'none' }, onclick: () => {
      const open = desc.classList.toggle('open');
      more.textContent = open ? 'weniger' : 'mehr lesen';
    } }, 'mehr lesen');
    // „mehr lesen“ nur, wenn die Beschreibung wirklich abgeschnitten ist
    requestAnimationFrame(() => { if (desc.scrollHeight > desc.clientHeight + 2) more.style.display = ''; });
    if (modQ.trim() && norm(m.description).includes(norm(modQ.trim()))) desc.classList.add('open');
    const size = sizeOf(m);
    return h('div', { class: 'lsz-card' + (on ? '' : ' off'), 'data-id': m.id },
      h('label', { class: 'lsz-sw', title: on ? 'Ausschalten' : 'Einschalten' }, cb, h('span')),
      h('div', { class: 'lsz-main' },
        h('h4', null, hl(m.name), h('span', { class: 'muted', style: { fontWeight: 'normal', fontSize: '12px' } }, 'v' + m.version), statusChip(m)),
        desc, more,
        h('div', { class: 'lsz-actions' }, action, !ownTab && tabLink(m, 'Eigener Tab ↗'),
          h('span', { style: { marginLeft: 'auto' } }),
          size ? h('span', { class: 'muted', style: { fontSize: '11px' } }, fmtBytes(size) + ' gespeichert') : null,
          reset)));
  }

  function renderModules(body) {
    const top = h('div', { class: 'lsz-sticky' });
    if (pendingReload()) top.append(reloadBanner());
    if (MODULES.some((m) => STATUS[m.id].state === 'double')) {
      top.append(h('div', { class: 'lsz-banner' }, h('span', null,
        'Mindestens ein Modul ist zusätzlich als Einzelskript in Tampermonkey aktiv. Schalte die Einzelskripte dort aus, sonst laufen sie doppelt bzw. die Skriptzentrale überspringt sie.')));
    }
    // Schnellstart: die Übersichten mit einem Klick
    const quick = MODULES.filter((m) => m.menuVisible && m.launchIds.length && isRunningNow(m));
    if (quick.length) {
      body.append(h('div', { class: 'lsz-quick' }, h('span', { class: 'muted' }, 'Schnellstart:'),
        quick.map((m) => {
          if (TAB && m.tabUrl) return tabLink(m, m.name + ' ↗');
          const b = openBtn(m, m.name + (TAB ? ' ↗' : ''));
          const t = tabLink(m);
          return t ? h('span', { class: 'lsz-pair' }, b, t) : b;
        })));
    }
    const count = (f) => MODULES.filter(f).length;
    const seg = h('div', { class: 'lsz-seg', role: 'group', 'aria-label': 'Anzeigen' },
      [['all', 'Alle', count(() => true)], ['on', 'An', count(isOn)], ['off', 'Aus', count((m) => !isOn(m))]].map(([k, l, n]) =>
        h('button', { class: modShow === k ? 'on' : '', 'aria-pressed': modShow === k ? 'true' : 'false', onclick: () => {
          modShow = k;
          seg.querySelectorAll('button').forEach((x, i) => { const on = ['all', 'on', 'off'][i] === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          fill();
        } }, l + ' (' + n + ')')));
    const q = h('input', { type: 'search', id: 'lsz-q', value: modQ, placeholder: 'Modul suchen, z. B. „Namen“ oder „Krankenhaus“ …', 'aria-label': 'Modul suchen',
      oninput: () => { modQ = q.value; fill(); } });
    top.append(h('div', { class: 'lsz-tools' }, q, seg));
    const list = h('div');
    function fill() {
      const t = norm(modQ.trim());
      const pick = MODULES.filter((m) => (modShow === 'all' || (modShow === 'on') === isOn(m)) &&
        (!t || norm(m.name).includes(t) || norm(m.description).includes(t)));
      list.replaceChildren();
      if (!pick.length) {
        list.append(h('p', { class: 'muted lsz-empty' }, 'Kein Modul passt' + (t ? ' zu „' + modQ.trim() + '“' : '') + '. ',
          h('button', { class: 'lsz-link', onclick: () => { modQ = ''; modShow = 'all'; render(); } }, 'Alle zeigen')));
        return;
      }
      for (const [title, f] of [['Übersichten', (m) => m.menuVisible], ['Helfer im Spiel', (m) => !m.menuVisible]]) {
        const g = pick.filter(f);
        if (!g.length) continue;
        list.append(h('h5', { class: 'lsz-group' }, title + ' (' + g.length + ')'), ...g.map(moduleCard));
      }
    }
    fill();
    body.prepend(top);
    body.append(list, h('p', { class: 'muted', style: { fontSize: '12px' } },
      'Ausgeschaltete Module werden beim nächsten Laden gar nicht gestartet. Ihre Einstellungen bleiben erhalten.'));
  }

  /* ---------- Sicherung ---------- */
  function buildExport() {
    const data = {};
    for (const k of allKeys()) { const v = readJson(k); if (v !== undefined) data[k] = v; }
    return { format: 'lss-skriptzentrale', version: VERSION, exportedAt: new Date().toISOString(),
      modules: MODULES.map((m) => ({ id: m.id, version: m.version })), data };
  }
  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type: type || 'application/json' }));
    const a = h('a', { href: url, download: name, style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function applyImport(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error('Das ist kein gültiges JSON.'); }
    if (!obj || obj.format !== 'lss-skriptzentrale' || !obj.data || typeof obj.data !== 'object') throw new Error('Das ist keine Sicherung der Skriptzentrale.');
    const known = new Set(allKeys());
    const done = [], skipped = [];
    for (const [k, v] of Object.entries(obj.data)) {
      if (!known.has(k)) { skipped.push(k); continue; }   // nur Schlüssel der eigenen Module
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      done.push(k);
    }
    CFG = loadCfg();
    return { done, skipped };
  }

  /* ---------- XLSX-Datei mit allen Daten ----------
   * Eine XLSX-Datei ist ein ZIP mit XML-Dateien. Die Blätter „Credits je Tag“ und „Buchungen“ sind zum
   * Ansehen. Das Blatt „Sicherung“ enthält alles, was der Import braucht: je Zeile Schlüssel, Teil, Inhalt und Prüfsumme.
   * Der Inhalt ist JSON in reinem ASCII, geteilt in Stücke, weil eine Zelle höchstens 32767 Zeichen fasst.
   * So übersteht er auch Öffnen und Speichern in Excel oder LibreOffice.
   */
  const XLSX = (function () {
    const enc = new TextEncoder(), dec = new TextDecoder();
    const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const pipe = async (b, stream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(stream)).arrayBuffer());

    async function zip(files) {
      const now = new Date();
      const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
      const date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
      const parts = [], dir = [];
      let pos = 0;
      for (const [name, text] of files) {
        const raw = enc.encode(text), fn = enc.encode(name);
        const method = typeof CompressionStream === 'function' ? 8 : 0;
        const body = method ? await pipe(raw, new CompressionStream('deflate-raw')) : raw;
        const common = new DataView(new ArrayBuffer(26));   // gleicher Teil in Dateikopf und Verzeichnis
        [[0, 20], [4, method], [6, time], [8, date], [22, fn.length]].forEach(([o, v]) => common.setUint16(o, v, true));
        [[10, crc32(raw)], [14, body.length], [18, raw.length]].forEach(([o, v]) => common.setUint32(o, v, true));
        const c = new Uint8Array(common.buffer);
        const tail = new DataView(new ArrayBuffer(14));
        tail.setUint32(10, pos, true);
        parts.push(new Uint8Array([80, 75, 3, 4]), c, fn, body);
        dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), c, new Uint8Array(tail.buffer), fn);
        pos += 30 + fn.length + body.length;
      }
      const size = dir.reduce((a, b) => a + b.length, 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
      end.setUint32(12, size, true); end.setUint32(16, pos, true);
      return new Blob(parts.concat(dir, new Uint8Array(end.buffer)), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    function unzip(buf) {
      const v = new DataView(buf), b = new Uint8Array(buf), files = {};
      let e = b.length - 22;
      while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
      if (e < 0) throw new Error('Das ist keine XLSX-Datei.');
      let p = v.getUint32(e + 16, true);
      for (let i = v.getUint16(e + 10, true); i > 0; i--) {
        const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
        files[dec.decode(b.subarray(p + 46, p + 46 + n))] = async () => {
          const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
          const raw = b.subarray(start, start + size);
          return dec.decode(method ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw);
        };
        p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      }
      return files;
    }

    // eslint-disable-next-line no-control-regex
    const esc = (x) => String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    // Zelle: Text, Zahl (mit Tausenderpunkten) oder { day: 'JJJJ-MM-TT' }
    function cell(x, col, row, bold) {
      const at = ' r="' + String.fromCharCode(65 + col) + row + '"';
      if (typeof x === 'number') return '<c' + at + ' s="2"><v>' + x + '</v></c>';
      if (x && x.day) return '<c' + at + ' s="1"><v>' + (Date.parse(x.day) / 864e5 + 25569) + '</v></c>';
      return '<c' + at + (bold ? ' s="3"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + esc(x) + '</t></is></c>';
    }
    // sheets: [{ name, widths, rows }], die erste Zeile ist die Überschrift
    function write(sheets) {
      const sheet = (s) => HEAD + '<worksheet xmlns="' + NS + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        + '<cols>' + s.widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>'
        + s.rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((x, c) => cell(x, c, i + 1, i === 0)).join('') + '</row>').join('') + '</sheetData></worksheet>';
      const CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
      return zip([
        ['[Content_Types].xml', HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/>'
          + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + CT + 'worksheet+xml"/>').join('') + '</Types>'],
        ['_rels/.rels', HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
        ['xl/workbook.xml', HEAD + '<workbook xmlns="' + NS + '" xmlns:r="' + REL + '"><sheets>' + sheets.map((s, i) => '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
        ['xl/_rels/workbook.xml.rels', HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('')
          + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>'],
        ['xl/styles.xml', HEAD + '<styleSheet xmlns="' + NS + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
          + '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'],
      ].concat(sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheet(s)])));
    }

    // liest ein Blatt als Zeilen aus Texten
    async function read(buf, name) {
      const files = unzip(buf);
      const xml = async (f) => {
        if (!files[f]) throw new Error('In der Datei fehlt ' + f + '.');
        return new DOMParser().parseFromString(await files[f](), 'application/xml');
      };
      const all = (n, tag) => Array.from(n.getElementsByTagNameNS('*', tag));
      const text = (n) => all(n, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
      const sh = all(await xml('xl/workbook.xml'), 'sheet').find((x) => x.getAttribute('name') === name);
      if (!sh) return null;
      const id = Array.from(sh.attributes).find((a) => a.localName === 'id' && a.name !== 'id').value;
      const target = all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').find((x) => x.getAttribute('Id') === id).getAttribute('Target');
      const shared = files['xl/sharedStrings.xml'] ? all(await xml('xl/sharedStrings.xml'), 'si').map(text) : [];
      const doc = await xml(target.startsWith('/') ? target.slice(1) : 'xl/' + target);
      return all(doc, 'row').map((row) => {
        const out = [];
        all(row, 'c').forEach((c, i) => {
          const ref = /^([A-Z]+)\d/.exec(c.getAttribute('r') || '');
          const col = ref ? Array.from(ref[1]).reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : i;
          const v = all(c, 'v')[0], t = c.getAttribute('t');
          out[col] = t === 'inlineStr' ? text(c) : t === 's' ? shared[+v.textContent] : v ? v.textContent : '';
        });
        return out;
      });
    }
    return { write, read, sum: (t) => crc32(enc.encode(t)).toString(16) };
  })();

  const SHEET = 'Sicherung', STAT_KEY = '#statistik', CELL_MAX = 30000;
  // „_x“ hat in XLSX eine Sonderbedeutung (_x000D_), deshalb wird auch das x maskiert
  const ascii = (o) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/_x/g, '_\\u0078');

  async function buildXlsx() {
    const local = SAFE.collect();
    const st = window.__lssStatistik ? await window.__lssStatistik.exportJson() : null;
    const save = [['Schlüssel', 'Teil', 'Inhalt', 'Prüfsumme']];
    for (const [k, v] of Object.entries(local).concat(st ? [[STAT_KEY, st]] : [])) {
      const t = ascii(v), n = Math.ceil(t.length / CELL_MAX);
      for (let i = 0; i < n; i++) save.push([k, (i + 1) + ' von ' + n, t.slice(i * CELL_MAX, (i + 1) * CELL_MAX), 'x' + XLSX.sum(t)]);
    }
    const days = st ? st.days.slice().sort((a, b) => (a.d < b.d ? 1 : -1)) : [];
    const sum = (d, sign) => d.rows.reduce((a, r) => a + (r[1] * sign > 0 ? r[1] : 0), 0);
    const info = [['Sicherung der LSS Skriptzentrale', ''],
      ['Erstellt am', new Date().toLocaleString('de-DE')],
      ['Skriptzentrale', 'v' + VERSION],
      ['Statistik', st ? days.length + ' Tage' : 'nicht enthalten, das Modul war ausgeschaltet'],
      ['Wieder einlesen', 'Im Spiel: Skriptzentrale → Sicherung → Datei wählen'],
      ['Wichtig', 'Das Blatt „' + SHEET + '“ nicht verändern, daraus wird eingelesen.']];
    const blob = await XLSX.write([
      { name: 'Info', widths: [34, 70], rows: info },
      { name: 'Credits je Tag', widths: [12, 16, 16, 16], rows: [['Datum', 'Einnahmen', 'Ausgaben', 'Saldo']].concat(days.map((d) => { const a = sum(d, 1), b = sum(d, -1); return [{ day: d.d }, a, b, a + b]; })) },
      { name: 'Buchungen', widths: [12, 60, 10, 16], rows: [['Datum', 'Buchung', 'Anzahl', 'Credits']].concat(days.flatMap((d) => d.rows.map((r) => [{ day: d.d }, r[0], r[2], r[1]]))) },
      { name: SHEET, widths: [36, 12, 60, 12], rows: save }]);
    return { blob, stat: !!st };
  }
  async function readXlsx(buf) {
    const rows = await XLSX.read(buf, SHEET);
    if (!rows || !rows.length || rows[0][0] !== 'Schlüssel') throw new Error('Das ist keine Sicherung der Skriptzentrale: Das Blatt „' + SHEET + '“ fehlt.');
    const parts = {}, sums = {};
    for (const [k, part, text, sum] of rows.slice(1)) {
      const m = /^(\d+) von (\d+)$/.exec(part || '');
      if (!k || !m) continue;
      const p = parts[k] || (parts[k] = new Array(+m[2]).fill(null));
      p[m[1] - 1] = text;
      sums[k] = sum;
    }
    const local = {};
    let stat = null;
    for (const [k, p] of Object.entries(parts)) {
      let v;
      try { if (p.some((x) => x == null) || 'x' + XLSX.sum(p.join('')) !== sums[k]) throw new Error(); v = JSON.parse(p.join('')); } catch (e) { throw new Error('Die Datei ist unvollständig oder verändert: „' + k + '“ lässt sich nicht lesen. Es wurde nichts eingelesen.'); }
      if (k === STAT_KEY) stat = v;
      else if (SAFE.accepts(k) && typeof v === 'string') local[k] = v;
    }
    return { local, stat };
  }
  // Statistik zuerst: Sie wird zusammengeführt. Schlägt das fehl, bleiben die Einstellungen unberührt.
  async function applyXlsx({ local, stat }) {
    if (stat && window.__lssStatistik) await window.__lssStatistik.importJson(JSON.stringify(stat));
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
    CFG = loadCfg();
    SAFE.run();
  }

  /* ---------- Erinnerung: alle X Tage herunterladen ---------- */
  const REMIND_KEY = 'lssSkriptzentrale.export';   // { days: Abstand (0 = aus), at: letzter Export, later: frühestens wieder fragen }
  const DAY = 24 * 60 * 60 * 1000;
  function remind() {
    const r = Object.assign({ days: 7, at: 0, later: 0 }, readJson(REMIND_KEY));
    r.days = Math.min(365, Math.max(0, Math.round(Number(r.days)) || 0));
    return r;
  }
  const setRemind = (o) => localStorage.setItem(REMIND_KEY, JSON.stringify(Object.assign(remind(), o)));
  async function saveXlsx() {
    const x = await buildXlsx();
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const name = 'lss-sicherung-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.xlsx';
    download(name, x.blob, x.blob.type);
    setRemind({ at: Date.now(), later: 0 });
    return { name, stat: x.stat };
  }
  function checkRemind() {
    if (TAB) return;
    const r = remind(), now = Date.now(), old = document.getElementById('lsz-ask');
    const due = r.days > 0 && now >= r.at + r.days * DAY && now >= r.later;
    if (document.getElementById('lsz-hello') || document.getElementById('lsz-news')) return;   // erst Einrichtung und Neuigkeiten
    if (!due) { if (old && !old.dataset.busy) old.remove(); return; }
    if (old) return;
    const age = Math.floor((now - r.at) / DAY);
    const text = h('p', null, h('b', null, 'Daten als XLSX exportieren?'), h('br'),
      (r.at ? 'Deine letzte Datei ist ' + age + (age === 1 ? ' Tag' : ' Tage') + ' alt.' : 'Du hast noch keine Sicherungsdatei.') + ' Damit kannst du alles wiederherstellen oder in einen anderen Browser übertragen.');
    const yes = h('button', { class: 'lsz-btn primary', onclick: () => {
      box.dataset.busy = '1';
      yes.disabled = true;
      saveXlsx().then((x) => {
        box.replaceChildren(h('p', { style: { margin: 0 } }, 'Wird heruntergeladen: ' + x.name));
        setTimeout(() => box.remove(), 5000);
      }, (e) => { delete box.dataset.busy; yes.disabled = false; text.replaceChildren(h('span', { class: 'err' }, 'Der Export ist fehlgeschlagen: ' + ((e && e.message) || e))); });
    } }, 'Ja');
    const box = h('div', { id: 'lsz-ask', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Daten exportieren' }, text,
      h('div', { class: 'row' }, yes,
        h('button', { class: 'lsz-btn', onclick: () => { setRemind({ later: Date.now() + DAY }); box.remove(); } }, 'Morgen erinnern'),
        h('button', { class: 'lsz-btn', onclick: () => { box.remove(); setRemind({ later: Date.now() + DAY }); openUI('backup'); } }, 'Einstellen')));
    document.body.append(box);
  }
  if (!TAB) {
    setTimeout(checkRemind, 5000);
    setInterval(checkRemind, 10 * 60 * 1000);
  }
  window.addEventListener('storage', (e) => { if (e.key === REMIND_KEY) checkRemind(); });   // in einem anderen Tab beantwortet

  function renderBackup(body) {
    const io = h('textarea', { placeholder: 'Hier eine Sicherung einfügen, oder unten eine Datei wählen …', spellcheck: 'false' });
    const msg = h('div', { class: 'row' });
    const doImport = (text) => {
      msg.innerHTML = '';
      try {
        const r = applyImport(text);
        render();
        const b = document.getElementById('lsz-body');
        if (b) b.prepend(reloadBanner(r.done.length + ' Einträge übernommen' + (r.skipped.length ? ', ' + r.skipped.length + ' unbekannte übersprungen' : '') + '. Seite neu laden, damit alle Module sie nutzen.'));
      } catch (e) { msg.append(h('span', { class: 'err' }, e.message)); }
    };
    const fail = (e) => { msg.replaceChildren(h('span', { class: 'err' }, (e && e.message) || String(e))); };
    const askXlsx = (x) => {
      const days = x.stat && Array.isArray(x.stat.days) ? x.stat.days.length : 0;
      const go = h('button', { class: 'lsz-btn primary', onclick: () => {
        go.disabled = true;
        applyXlsx(x).then(() => {
          render();
          const b = document.getElementById('lsz-body');
          if (b) b.prepend(reloadBanner('Alle Daten eingelesen. Seite neu laden, damit alle Module sie nutzen.'));
        }).catch(fail);
      } }, 'Einlesen');
      msg.replaceChildren(h('span', null, Object.keys(x.local).length + ' Einträge' + (days ? ' und ' + days + ' Tage Statistik' : '') + ' gefunden. Die Einstellungen in diesem Browser werden ersetzt. '
        + (!days ? '' : window.__lssStatistik ? 'Die Statistik wird mit der vorhandenen zusammengeführt.' : 'Die Statistik wird ausgelassen, weil das Modul ausgeschaltet ist.')), go);
    };
    const rem = remind();
    const state = h('span', { class: 'muted' }, rem.at ? 'Zuletzt ' + new Date(rem.at).toLocaleString('de-DE') + '.' : '');
    const file = h('input', { type: 'file', accept: '.xlsx,.json,application/json', style: { display: 'none' }, onchange: () => {
      const f = file.files && file.files[0];
      if (!f) return;
      file.value = '';
      if (/\.xlsx$/i.test(f.name)) { f.arrayBuffer().then(readXlsx).then(askXlsx).catch(fail); return; }
      f.text().then((t) => { io.value = t; doImport(t); });
    } });
    const stamp = new Date().toISOString().slice(0, 10);
    SAFE.run();
    body.append(
      h('fieldset', null, h('legend', null, 'Automatische Sicherung'),
        SAFE.on
          ? h('p', null, h('span', { class: SAFE.error ? 'err' : 'ok' }, SAFE.error ? 'Fehlgeschlagen: ' + SAFE.error : 'Ist an.'), ' ',
            h('span', { class: 'muted' }, (SAFE.at ? 'Zuletzt ' + new Date(SAFE.at).toLocaleString('de-DE') + '. ' : '') + (SAFE.restored ? SAFE.restored + ' gelöschte Einträge wurden wiederhergestellt.' : '')))
          : h('p', null, h('span', { class: 'err' }, 'Nicht eingerichtet. '), h('a', { href: SAFE.url, target: '_blank', rel: 'noopener', style: { color: 'inherit', textDecoration: 'underline' } }, 'Sicherungs-Skript installieren'), ' und danach das Spiel neu laden.'),
        h('p', { class: 'muted' }, 'Bewahrt die Daten aller Module samt Statistik in Tampermonkey auf. Löschst du Cookies und Websitedaten, sind sie beim nächsten Laden des Spiels wieder da. Sie schützt nicht, wenn du das Sicherungs-Skript oder Tampermonkey entfernst, und gilt nur für diesen Browser. Dafür gibt es die XLSX-Datei.')),
      h('fieldset', null, h('legend', null, 'Exportieren'),
        h('p', { class: 'muted' }, 'Die XLSX-Datei enthält alle Daten aller Module samt Statistik. Du kannst sie in Excel ansehen, später wieder einlesen oder in einen anderen Browser mitnehmen.'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn primary', onclick: (e) => {
            const b = e.currentTarget; b.disabled = true;
            saveXlsx().then((x) => { state.textContent = x.name + ' wird heruntergeladen.' + (x.stat ? '' : ' Die Statistik fehlt darin, weil das Modul ausgeschaltet ist.'); checkRemind(); }, (err) => { state.textContent = 'Fehlgeschlagen: ' + ((err && err.message) || err); }).then(() => { b.disabled = false; });
          } }, 'Alles als XLSX speichern'), state),
        h('div', { class: 'row' }, h('label', { style: { margin: 0, fontWeight: 'normal' } }, 'Alle ',
          h('input', { type: 'number', min: 0, max: 365, value: rem.days, style: { width: '64px' }, onchange: (e) => { setRemind({ days: e.target.value, later: 0 }); e.target.value = remind().days; checkRemind(); } }),
          ' Tage daran erinnern'), h('span', { class: 'muted' }, '(0 = nie)')),
        h('p', { class: 'muted' }, 'Nur die Einstellungen, ohne Statistik und gesammelte Zahlen:'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: () => download('lss-skriptzentrale-' + stamp + '.json', JSON.stringify(buildExport(), null, 2)) }, 'Als JSON speichern'),
          h('button', { class: 'lsz-btn', onclick: (e) => {
            const t = JSON.stringify(buildExport());
            const btn = e.currentTarget;
            const ok = () => { btn.textContent = 'Kopiert ✓'; setTimeout(() => { btn.textContent = 'In Zwischenablage kopieren'; }, 2000); };
            if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => { io.value = t; io.select(); });
            else { io.value = t; io.select(); }
          } }, 'In Zwischenablage kopieren')),
        h('table', null, h('tbody', null, MODULES.map((m) => h('tr', null,
          h('td', null, m.name), h('td', { class: 'muted' }, m.storeKeys.map((k) => h('code', null, k)).reduce((a, c) => a.concat(a.length ? [' '] : [], c), [])),
          h('td', { class: 'muted' }, fmtBytes(sizeOf(m)))))))),
      h('fieldset', null, h('legend', null, 'Importieren'),
        h('p', { class: 'muted' }, 'Wähle eine XLSX- oder JSON-Datei. Überschrieben werden nur Einstellungen, die in der Sicherung stehen.'),
        io,
        h('div', { class: 'row', style: { marginTop: '6px' } },
          h('button', { class: 'lsz-btn primary', onclick: () => doImport(io.value) }, 'Eingefügten Text importieren'),
          h('button', { class: 'lsz-btn', onclick: () => file.click() }, 'Datei wählen …'), file),
        msg));
  }

  /* ---------- Daten (gemeinsamer Zwischenspeicher) ---------- */
  function renderData(body) {
    const fmtAge = (ms) => ms == null ? 'noch nicht geladen' : ms < 60000 ? 'vor ' + Math.max(1, Math.round(ms / 1000)) + ' s' : 'vor ' + Math.round(ms / 60000) + ' min';
    const rows = DATA.sources().map((s) => h('tr', null,
      h('td', null, s.name), h('td', { class: 'muted' }, h('code', null, s.url)),
      h('td', null, s.count == null ? '–' : s.count.toLocaleString('de-DE')),
      h('td', { class: 'muted' }, fmtAge(s.age)),
      h('td', { class: 'muted' }, 'frisch für ' + Math.round(s.maxAge / 60000) + ' min')));
    const st = DATA.stats;
    body.append(
      h('fieldset', null, h('legend', null, 'Gemeinsame Daten'),
        h('p', { class: 'muted' }, 'Wachen, Fahrzeuge, Verbandsgebäude und AAO werden nur einmal vom Spiel geladen und von allen Modulen gemeinsam genutzt. Der Zwischenspeicher übersteht das Neuladen der Seite. Ist er älter als angegeben, wird beim nächsten Bedarf neu geladen.'),
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Daten'), h('th', null, 'Quelle'), h('th', null, 'Einträge'), h('th', null, 'Stand'), h('th', null, ''))), h('tbody', null, rows)),
        h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Seit dem Laden der Seite: ' + st.net + ' Abrufe vom Spiel, ' + (st.mem + st.db) + ' aus dem Zwischenspeicher.'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: (e) => {
            const b = e.currentTarget; b.disabled = true; b.textContent = 'Lädt …';
            Promise.all(DATA.sources().map((s) => DATA.get(s.url, { force: true }).catch(() => null))).then(render);
          } }, 'Jetzt alles neu laden'),
          h('button', { class: 'lsz-btn danger', onclick: () => DATA.invalidate().then(render) }, 'Zwischenspeicher leeren'))));
  }

  /* ---------- Einrichtung ----------
   * Fragt neue Spieler einmal, ob sie Module und Namensschema einrichten wollen. Gespeichert wird erst mit
   * „Übernehmen“. CFG.setup merkt sich, dass die Frage erledigt ist.
   */
  const NI_NAME = /^\s*NI-(H|DH|HM|HI|HOL|SHG)\s/i;   // Wachen nach der mitgelieferten Vorlage „Niedersachsen“
  const NAMER = () => window.__lssNamensgenerator, WACHEN = () => window.__lssWachenNamen;
  // vorher frisch lesen: ein anderer Tab kann inzwischen etwas geändert haben
  function setupDone(how) { CFG = loadCfg(); CFG.setup = how; saveCfg(); }
  async function checkSetup() {
    if (CFG.setup) return;
    let list;
    try { list = await DATA.buildings(); } catch (e) { return; }   // beim nächsten Laden wieder
    if (!Array.isArray(list)) return;
    const ng = NAMER();
    if (ng && ng.adoptNi) ng.adoptNi(list);
    if (list.some((b) => NI_NAME.test(b.caption || ''))) { setupDone('vorhanden'); return; }
    if (document.getElementById('lsz-hello') || document.getElementById('lsz-overlay')) return;
    const old = document.getElementById('lsz-ask');
    if (old && !old.dataset.busy) old.remove();
    const box = h('div', { id: 'lsz-hello', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Skriptzentrale einrichten' },
      h('p', null, h('b', null, 'Skriptzentrale einrichten?'), h('br'), 'Du wählst, welche Module laufen und wie Wachen und Fahrzeuge heißen sollen. Umbenannt wird dabei nichts.'),
      h('div', { class: 'row' },
        h('button', { class: 'lsz-btn primary', onclick: () => { box.remove(); openUI('setup'); } }, 'Einrichten'),
        h('button', { class: 'lsz-btn', onclick: () => { box.remove(); checkNews(); } }, 'Später'),
        h('button', { class: 'lsz-btn', title: 'Jederzeit möglich: Skriptzentrale → Einrichtung', onclick: () => { setupDone('abgelehnt'); box.remove(); checkNews(); } }, 'Nicht mehr fragen')));
    document.body.append(box);
  }

  async function renderSetup(body) {
    body.append(h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    let list = [];
    try { list = await DATA.buildings(); } catch (e) { /* geht auch ohne */ }
    if (tab !== 'setup' || !body.isConnected) return;
    body.innerHTML = '';
    if (!Array.isArray(list)) list = [];
    const on = {};
    MODULES.forEach((m) => { on[m.id] = isOn(m); });
    body.append(
      h('p', { class: 'muted' }, 'Gespeichert wird erst mit „Übernehmen“. Wachen und Fahrzeuge werden dabei nicht umbenannt.'),
      h('fieldset', null, h('legend', null, '1. Module'), MODULES.map((m) => h('div', { class: 'row', style: { flexWrap: 'nowrap', alignItems: 'flex-start', marginBottom: '4px' } },
        h('label', { style: { flex: '0 0 210px', margin: 0 } }, h('input', { type: 'checkbox', checked: on[m.id], onchange: (e) => { on[m.id] = e.target.checked; } }), ' ' + m.name),
        h('span', { class: 'muted', style: { fontSize: '12px' } }, m.description.replace(/\s*\(z\. B\.[^)]*\)/, '').split(/\.\s/)[0].replace(/\.$/, '') + '.')))));

    /* Wachennamen */
    const W = WACHEN() && WACHEN().detect ? WACHEN() : null;
    let wTpl = '', wDigits = 4;   // '' = unverändert lassen
    const wBox = h('fieldset', null, h('legend', null, '2. Namen der Wachen'));
    body.append(wBox);
    if (!W) wBox.append(h('p', { class: 'muted' }, 'Dafür muss das Modul „Wachen-Namensgenerator“ laufen.'));
    else {
      const caps = list.map((b) => b.caption || '');
      const now = W.settings();
      const found = W.detect(caps);
      const best = found.slice().sort((a, b) => b.score - a.score)[0];
      const words = { region: 'NW-K', art: 'FW', nr: '1', kuerzel: 'EHR', ortsteil: 'Ehrenfeld' };
      const example = (tpl, digits) => tpl.replace(/\{(\w+)\}/g, (all, k) => (k === 'nr' ? '1'.padStart(digits, '0') : words[k] || all));
      const sel = h('select', { 'aria-label': 'Schema der Wachennamen' },
        h('option', { value: 'keep' }, 'Unverändert lassen (' + now.template + ')'),
        found.map((f, i) => h('option', { value: String(i) }, example(f.template, f.digits) + (caps.length ? ' – passt auf ' + f.count + ' von ' + caps.length : ''))),
        h('option', { value: 'own' }, 'Eigene Vorlage …'));
      const own = h('input', { type: 'text', size: 44, value: now.template, 'aria-label': 'Eigene Vorlage' });
      const digits = h('input', { type: 'number', min: 1, max: 6, value: now.digits, style: { width: '60px' } });
      const ownRow = h('div', { class: 'row' }, h('label', null, 'Vorlage: '), own);
      const digRow = h('div', { class: 'row' }, h('label', null, 'Stellen der Nummer: '), digits);
      const out = h('p', { class: 'muted' });
      const show = () => {
        const v = sel.value;
        wTpl = v === 'keep' ? '' : v === 'own' ? own.value.trim() : found[+v].template;
        wDigits = Math.min(6, Math.max(1, Math.round(+digits.value) || 1));
        ownRow.style.display = v === 'own' ? '' : 'none';
        digRow.style.display = v === 'keep' ? 'none' : '';
        const t = wTpl || now.template, hit = caps.filter((c) => W.parseName(c, t));
        out.textContent = (wTpl ? 'Neue Wachen heißen z. B. „' + example(wTpl, wDigits) + '“. ' : '') +
          (caps.length ? hit.length + ' von ' + caps.length + ' deiner Gebäude werden erkannt' + (hit.length ? ', z. B. „' + hit[0] + '“.' : '.') : '') +
          (wTpl && !wTpl.includes('{nr}') ? ' Ohne {nr} gibt es keine freie Nummer.' : '');
      };
      if (best && best.count && best.template !== now.template) { sel.value = String(found.indexOf(best)); digits.value = best.digits; }
      sel.addEventListener('change', () => { if (found[+sel.value]) digits.value = found[+sel.value].digits; show(); });
      own.addEventListener('input', show); digits.addEventListener('input', show);
      wBox.append(h('div', { class: 'row' }, sel), ownRow, digRow, out,
        h('p', { class: 'muted' }, 'Bausteine: {region} {art} {nr} {kuerzel} {ortsteil}'));
      show();
    }

    /* Fahrzeugnamen */
    const N = NAMER() && NAMER().previewScheme ? NAMER() : null;
    const nBox = h('fieldset', null, h('legend', null, '3. Namen der Fahrzeuge'));
    body.append(nBox);
    let scheme = '';
    const msg = h('span', { class: 'err' });
    const opt = { ort: '', rufname: {} };
    if (!N) nBox.append(h('p', { class: 'muted' }, 'Dafür muss das Modul „Namensgenerator“ laufen.'));
    else {
      const cur = N.getSettings();
      const ni = list.some((b) => NI_NAME.test(b.caption || ''));
      // Bisherige Standardwerte aus Niedersachsen passen woanders nicht
      const foreign = !ni && cur.defaultOrt === 'Hannover-Land';
      opt.ort = foreign ? '' : cur.defaultOrt || '';
      const sel = h('select', { 'aria-label': 'Schema der Fahrzeugnamen', onchange: () => { scheme = sel.value; show(); } },
        h('option', { value: '' }, 'Unverändert lassen'), N.schemes.map((s) => h('option', { value: s.id }, s.label)));
      sel.value = scheme = N.isConfigured() && !foreign ? '' : 'funk';
      const ort = h('input', { type: 'text', size: 20, value: opt.ort, placeholder: 'z. B. Köln', 'aria-label': 'Ort', oninput: () => { opt.ort = ort.value; show(); } });
      const ortRow = h('div', { class: 'row' }, h('label', { style: { minWidth: '110px' } }, 'Ort'), ort, h('span', { class: 'muted' }, 'gilt, solange für eine Wache kein anderer Ort hinterlegt ist'));
      const rufRow = h('div', { class: 'row' }, h('label', { style: { minWidth: '110px' } }, 'Rufnamen'),
        [['FW', 'Feuerwehr', 'Florian'], ['RD', 'Rettungsdienst', 'Rettung'], ['POL', 'Polizei', 'Polizei'], ['THW', 'THW', 'Heros']].map(([k, l, std]) => {
          opt.rufname[k] = foreign || !N.isConfigured() ? std : cur.rufname[k] || '';
          return h('label', null, l + ' ', h('input', { type: 'text', size: 9, value: opt.rufname[k], oninput: (e) => { opt.rufname[k] = e.target.value.trim(); show(); } }));
        }));
      const prev = h('tbody');
      // je eine Wache von Feuerwehr, Rettungsdienst und Polizei, sonst ein Beispiel
      const pick = [[[0, 18], 30, 'Feuerwache Musterstadt 1'], [[2, 20], 28, 'Rettungswache Musterstadt 1'], [[6, 19], 32, 'Polizeiwache Musterstadt 1']]
        .map(([types, veh, sample]) => ({ veh, b: list.find((b) => types.includes(b.building_type)) || { id: -1, caption: sample, building_type: types[0] } }));
      const show = () => {
        msg.textContent = '';
        ortRow.style.display = scheme === 'funk' || scheme === 'einfach' ? '' : 'none';
        rufRow.style.display = scheme === 'funk' ? '' : 'none';
        prev.replaceChildren(...pick.map(({ veh, b }) => {
          const r = N.previewScheme(Object.assign({ scheme }, opt), b, veh);
          return h('tr', null, h('td', { class: 'muted' }, b.caption), h('td', null, r.name || h('span', { class: 'err' }, r.note || 'kein Name')));
        }));
      };
      nBox.append(h('div', { class: 'row' }, sel), ortRow, rufRow,
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Wache'), h('th', null, 'Ein Fahrzeug hieße dort'))), prev),
        h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Ein neues Schema ersetzt Vorlagen und Rufnamen im Namensgenerator. Eigene Fahrzeugtypen, Orte und Ausnahmen bleiben. Feinheiten stellst du später dort ein.'));
      show();
    }

    setFoot(h('button', { class: 'lsz-btn primary', onclick: () => {
      try {
        if (scheme && (scheme === 'funk' || scheme === 'einfach') && !opt.ort.trim()) { msg.textContent = 'Trag unter 3. noch den Ort ein oder wähle ein anderes Schema.'; return; }
        if (W && wTpl) W.applySetup({ template: wTpl, digits: wDigits });
        if (N && scheme) N.applyScheme(Object.assign({ scheme }, opt));
        CFG = loadCfg();
        MODULES.forEach((m) => { CFG.enabled[m.id] = on[m.id]; });
        CFG.setup = 'fertig';
        saveCfg();
        const hello = document.getElementById('lsz-hello');
        if (hello) hello.remove();
        body.innerHTML = '';
        setFoot();
        body.append(reloadBanner('Die Einrichtung ist gespeichert. Lade die Seite neu, damit alle Module sie nutzen.'));
      } catch (e) { msg.textContent = 'Speichern fehlgeschlagen: ' + ((e && e.message) || e); }
    } }, 'Übernehmen'), msg);
  }

  /* ---------- Neuigkeiten ----------
   * Die Texte stehen in neuigkeiten.json. Nach einem Update erscheint einmal eine Meldung unten rechts,
   * bis sie bestätigt oder der Reiter „Neuigkeiten“ geöffnet wurde.
   */
  const newsName = (n) => (MODULES.find((m) => m.id === n.modul) || { name: 'Skriptzentrale' }).name;
  const newsList = (n) => h('ul', null, n.text.map((t) => h('li', null, t)));
  function unseenNews() { const seen = newsSeen() || []; return NEWS.filter((n) => !seen.includes(newsId(n))); }
  function closeNews() {
    const box = document.getElementById('lsz-news');
    if (box) { box.remove(); checkRemind(); }
  }
  function checkNews() {
    // Änderungen an ausgeschalteten Modulen stehen nur im Reiter
    const list = unseenNews().filter((n) => { const m = MODULES.find((x) => x.id === n.modul); return !m || isOn(m); });
    if (!list.length || ['lsz-news', 'lsz-hello', 'lsz-overlay'].some((id) => document.getElementById(id))) return;
    const ask = document.getElementById('lsz-ask');
    if (ask && ask.dataset.busy) return;   // Export läuft, dann beim nächsten Laden
    if (ask) ask.remove();
    document.body.append(h('div', { id: 'lsz-news', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Was ist neu' },
      h('p', null, h('b', null, 'Skriptzentrale aktualisiert: Was ist neu?')),
      h('div', { class: 'list' }, list.flatMap((n) => [h('b', null, newsName(n)), newsList(n)])),
      h('div', { class: 'row' },
        h('button', { class: 'lsz-btn primary', onclick: () => { saveNewsSeen(NEWS); closeNews(); } }, 'Verstanden'),
        h('button', { class: 'lsz-btn', onclick: () => openUI('news') }, 'Alle Neuigkeiten'))));
  }
  window.addEventListener('storage', (e) => { if (e.key === NEWS_KEY && !unseenNews().length) closeNews(); });   // in einem anderen Tab bestätigt

  function renderNews(body) {
    const fresh = unseenNews();
    let day = '';
    for (const n of NEWS) {
      if (n.datum !== day) {
        day = n.datum;
        body.append(h('h4', { style: { margin: '14px 0 8px', fontSize: '14px' } }, day.split('-').reverse().join('.')));
      }
      body.append(h('div', { class: 'lsz-news' },
        h('b', null, newsName(n)), ' ', h('span', { class: 'muted' }, 'v' + n.version), ' ', fresh.includes(n) ? h('span', { class: 'lsz-chip new' }, 'neu') : null, newsList(n)));
    }
    saveNewsSeen(NEWS);
    closeNews();
    const nb = document.querySelector('#lsz-tabs button[data-k="news"] .lsz-count');
    if (nb) nb.remove();
  }

  /* ---------- Darstellung ---------- */
  function renderLook(body) {
    const sel = h('select', { onchange: () => { CFG.theme = sel.value; saveCfg(); render(); } },
      [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: CFG.theme === v }, l)));
    const res = h('span', { class: 'muted' });
    body.append(
      h('fieldset', null, h('legend', null, 'Farbschema'),
        h('div', { class: 'row' }, h('label', null, 'Skriptzentrale: '), sel),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: () => {
            let n = 0;
            for (const m of MODULES) {
              if (!m.themeKey) continue;
              let s = readJson(m.themeKey);
              if (!s || typeof s !== 'object') s = {};
              s.theme = CFG.theme;
              localStorage.setItem(m.themeKey, JSON.stringify(s));
              n++;
            }
            res.textContent = '';
            const b = document.getElementById('lsz-body');
            if (b) b.prepend(reloadBanner('Farbschema „' + (CFG.theme === 'light' ? 'Hell' : 'Dunkel') + '“ für ' + n + ' Module gesetzt. Seite neu laden, damit sie es übernehmen.'));
          } }, 'Für alle Module übernehmen'), res),
        h('p', { class: 'muted' }, 'Jedes Modul hat zusätzlich ein eigenes Farbschema in seinen Einstellungen. Der Knopf setzt es bei allen auf einmal.')));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lsz-nav')) return;
    const item = () => h('li', { id: 'lsz-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-th-list', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Skriptzentrale'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const ext = links.find((a) => /Erweiterungs-Manager/i.test(a.textContent));
    if (ext && ext.closest('li')) { ext.closest('li').after(item()); return; }
    if (tries < 6) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsz-float')) {
      document.body.append(h('button', { id: 'lsz-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '8px', zIndex: 9999 }, onclick: () => openUI() }, 'Skriptzentrale'));
    }
  }
  // Einstellungen in einem anderen Tab geändert (z. B. Modul ein-/ausgeschaltet): Anzeige nachziehen
  window.addEventListener('storage', (e) => {
    if (e.key !== CFG_KEY) return;
    CFG = loadCfg();
    const q = document.activeElement;
    if (document.getElementById('lsz-overlay') && !(q && q.id === 'lsz-q')) render();
  });
  if (TAB) {
    document.title = 'Skriptzentrale – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Skriptzentrale scrollt, nicht die Seite darunter
    const want = location.hash.split('/')[1];
    openUI(tabOk(want) ? want : null);
  } else {
    addProfileEntry();
    // Aus dem eigenen Tab angefordert, als kein Spiel-Tab offen war: /#lsz-oeffnen=<modul>
    if (location.hash.startsWith(OPEN_HASH)) {
      const m = MODULES.find((x) => x.id === decodeURIComponent(location.hash.slice(OPEN_HASH.length)));
      history.replaceState(null, '', location.pathname + location.search);
      if (m && STATUS[m.id].state === 'running') setTimeout(() => openModule(m, null), 300);
    }
    // Einrichtung, Neuigkeiten und Erinnerung nur im Spiel-Tab, nicht doppelt im eigenen Tab
    setTimeout(() => checkSetup().then(checkNews), 2500);
  }
  window.__lssSkriptzentrale.open = openUI;
  window.__lssSkriptzentrale.tabUrl = TAB_URL;
  console.log('[Skriptzentrale] v' + VERSION + ': ' + MODULES.map((m) => m.name + ' ' + STATUS[m.id].state).join(', '));
})();
