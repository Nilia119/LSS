// ==UserScript==
// @name         LSS Namensgenerator
// @namespace    lss-namensgenerator
// @version      1.11.2
// @description  Erzeugt Fahrzeugnamen nach eigenem Schema (FW, RD, Polizei, THW). Vorschau zuerst, umbenannt wird nur per Knopfdruck. Prüfmodus findet abweichende und doppelte Funkrufnamen.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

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
    // fresh: am Browser-Zwischenspeicher vorbei. Der hebt Antworten des Spiels eine Minute auf, frisch gekaufte Fahrzeuge fehlen darin.
    const res = await fetch(fresh ? url + (url.includes('?') ? '&' : '?') + '_=' + Date.now() : url, { credentials: 'same-origin', cache: fresh ? 'no-store' : 'default' });
    if (!res.ok) throw new Error(url + ' -> HTTP ' + res.status);
    return res.json();
  }
  // Lädt genau eine Wache und ihre Fahrzeuge (immer frisch vom Spiel)
  async function loadStation(bid) {
    bid = Number(bid);
    let b = null;
    let vehicles = null;
    try { b = await getJson('/api/buildings/' + bid, true); } catch (e) { b = null; }
    try {
      const j = await getJson('/api/buildings/' + bid + '/vehicles', true);
      vehicles = Array.isArray(j) ? j : (j && Array.isArray(j.result) ? j.result : null);
    } catch (e) { vehicles = null; }
    if (!b || !vehicles) {
      // Ersatz: Wachenseite selbst auslesen
      const html = await (await fetch('/buildings/' + bid, { credentials: 'same-origin', cache: 'no-store' })).text();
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
      h('button', { class: 'lng-btn', onclick: async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = 'Lädt …';
        try { STATE.station = await loadStation(STATE.buildingId); drawVorschlag(); recompute(); btn.textContent = 'Neu laden'; } catch (err) { btn.textContent = 'Fehler, noch einmal versuchen'; }
        btn.disabled = false;
      } }, 'Neu laden')));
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
      // Der Ausbau-Planer braucht auf dieser Seite dieselben Daten und nimmt sie von hier
      const data = loadStation(bid);
      window.__lssStation = { id: bid, data };
      const st = await data;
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
        const st = await loadStation(vi.buildingId);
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
