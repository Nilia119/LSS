// ==UserScript==
// @name         LSS Heatmap
// @namespace    lss-heatmap
// @version      0.3.0
// @description  Heatmap auf der Spielkarte für alle Gebäudetypen, Erweiterungen und Fahrzeugtypen: zeigt, wie viele davon im Umkreis stehen, und in der Lücken-Ansicht, wo im Gebiet deiner Wachen eine Art fehlt. Auf Wunsch mit Markern an vorgeschlagenen Standorten. Mit Legende in echten Zahlen und Anzeige unter dem Mauszeiger.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.3.0';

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
    alliance: false,                   // Verbandsgebäude als eigene Arten zeigen (Gebäude und Erweiterungen)
    allySplit: false,                  // alte Auswahl schon um die Arten des Verbands ergänzt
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
   * Namen aus dem Spiel (Dezember 2026), gepflegt in lss-skriptzentrale/src/fahrzeuge.json und gebaeude.json. Arten, die hier fehlen, erscheinen trotzdem, sobald du sie besitzt.
   * BLD: Gebäudetyp: [Name, [Erweiterungen]]   VEH: Fahrzeugtyp: [Name, [Gebäudetypen]]
   */
  const BLD = {"0":["Feuerwache",["Abrollbehälter-Stellplatz","Anhänger-Stellplatz","Bahnrettung","Drohneneinheit","Flughafenfeuerwehr","Großlüfter","Großwache","Netzersatzanlage 200","Netzersatzanlage 50","Rettungsdienst","Tierrettung","Verpflegungsdienst","Wald- und Vegetationsbrandbekämpfung","Wasserrettung","Werkfeuerwehr"]],"1":["Feuerwehrschule",["Weiterer Klassenraum"]],"2":["Rettungswache",["Großwache"]],"3":["Rettungsschule",["Weiterer Klassenraum"]],"4":["Krankenhaus",["Allgemeine Chirurgie","Allgemeine Innere","Großkrankenhaus","Gynäkologie","Kardiochirurgie","Kardiologie","Neurochirurgie","Neurologie","Unfallchirurgie","Urologie"]],"5":["Rettungshubschrauber-Station",["Windenrettung"]],"6":["Polizeiwache",["Autobahnpolizei","Dienstgruppenleitung","Diensthundestaffel","Großgewahrsam","Großwache","Kriminalpolizei","Motorradstaffel","Zelle"]],"7":["Leitstelle",[]],"8":["Polizeischule",["Weiterer Klassenraum"]],"9":["THW",["1. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung","1. Technischer Zug: Zugtrupp","2. Technischer Zug - Bergungsgruppe","2. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung","2. Technischer Zug: Zugtrupp","Fachgruppe Brückenbau","Fachgruppe Elektroversorgung","Fachgruppe Logistik-Verpflegung","Fachgruppe Ortung","Fachgruppe Räumen","Fachgruppe Schwere Bergung","Fachgruppe Wassergefahren","Fachgruppe Wasserschaden/Pumpen","Fachzug Führung und Kommunikation","Ortsverbands-Mannschaftstransportwagen","Trupp Unbemannte Luftfahrtsysteme"]],"10":["THW Bundesschule",["Weiterer Klassenraum"]],"11":["Bereitschaftspolizei",["2. Zug der 1. Hundertschaft","3. Zug der 1. Hundertschaft","Diensthundestaffel","MEK: 1. Zug","MEK: 2. Zug","Reiterstaffel","SEK: 1. Zug","SEK: 2. Zug","Sonderfahrzeug: Gefangenenkraftwagen","Sonderfahrzeug: Lautsprecherkraftwagen","Technischer Zug: Wasserwerfer"]],"12":["Schnelleinsatzgruppe (SEG)",["Betreuungs- und Verpflegungsdienst","Führung","Rettungshundestaffel","Sanitätsdienst","SEG Drohne","Technik und Sicherheit","Wasserrettung"]],"13":["Polizeihubschrauberstation",["Außenlastbehälter","Windenrettung"]],"14":["Bereitstellungsraum",[]],"15":["Wasserrettung",[]],"16":["Verbandszellen",["Großgewahrsam","Zelle"]],"17":["Polizei-Sondereinheiten",["Diensthundestaffel","MEK: 1. Zug","MEK: 2. Zug","SEK: 1. Zug","SEK: 2. Zug"]],"18":["Feuerwache (Kleinwache)",["Abrollbehälter-Stellplatz","Anhänger-Stellplatz","Bahnrettung","Drohneneinheit","Flughafenfeuerwehr","Großlüfter","Netzersatzanlage 50","Rettungsdienst","Tierrettung","Verpflegungsdienst","Wald- und Vegetationsbrandbekämpfung","Wasserrettung","Werkfeuerwehr"]],"19":["Polizeiwache (Kleinwache)",["Autobahnpolizei","Dienstgruppenleitung","Diensthundestaffel","Kriminalpolizei","Motorradstaffel","Zelle"]],"20":["Rettungswache (Kleinwache)",[]],"21":["Rettungshundestaffel",[]],"22":["Großer Komplex",[]],"23":["Kleiner Komplex",[]],"24":["Reiterstaffel",["Reiterstaffel"]],"25":["Bergrettungswache",["Drohneneinheit","Höhenrettung","Rettungsdienst","Rettungshundestaffel"]],"26":["Seenotrettungswache",[]],"27":["Schule für Seefahrt und Seenotrettung",["Weiterer Klassenraum"]],"28":["Hubschrauberstation (Seenotrettung)",[]],"29":["Autobahnpolizei",["Zelle"]]};   // aus src/
  const VEH = {"0":["LF 20",[0,18]],"1":["LF 10",[0,18]],"2":["DLK 23",[0,18]],"3":["ELW 1",[0,18]],"4":["RW",[0,18]],"5":["GW-A",[0,18]],"6":["LF 8/6",[0,18]],"7":["LF 20/16",[0,18]],"8":["LF 10/6",[0,18]],"9":["LF 16-TS",[0,18]],"10":["GW-Öl",[0,18]],"11":["GW-L2-Wasser",[0,18]],"12":["GW-Messtechnik",[0,18]],"13":["SW 1000",[0,18]],"14":["SW 2000",[0,18]],"15":["SW 2000-Tr",[0,18]],"16":["SW-KatS",[0,18]],"17":["TLF 2000",[0,18]],"18":["TLF 3000",[0,18]],"19":["TLF 8/8",[0,18]],"20":["TLF 8/18",[0,18]],"21":["TLF 16/24-Tr",[0,18]],"22":["TLF 16/25",[0,18]],"23":["TLF 16/45",[0,18]],"24":["TLF 20/40",[0,18]],"25":["TLF 20/40-SL",[0,18]],"26":["TLF 16",[0,18]],"27":["GW-Gefahrgut",[0,18]],"28":["RTW",[0,2,12,18,20,25]],"29":["NEF",[0,2,18,20,25]],"30":["HLF 20",[0,18]],"31":["RTH",[5]],"32":["FuStW",[6,19]],"33":["GW-Höhenrettung",[0,18]],"34":["ELW 2",[0,18]],"35":["leBefKw",[11]],"36":["MTW",[0,18]],"37":["TSF-W",[0,18]],"38":["KTW",[0,2,18,20,25]],"39":["GKW",[9]],"40":["MTW-TZ",[9]],"41":["MzGW (FGr N)",[9]],"42":["LKW K 9",[9]],"43":["BRmG R",[9]],"44":["Anh DLE",[9]],"45":["MLW 5",[9]],"46":["WLF",[0,18]],"47":["AB-Rüst",[0,18]],"48":["AB-Atemschutz",[0,18]],"49":["AB-Öl",[0,18]],"50":["GruKw",[11]],"51":["FüKW (Polizei)",[11,17]],"52":["GefKw",[6,11,19]],"53":["Dekon-P",[0,18]],"54":["AB-Dekon-P",[0,18]],"55":["KdoW-LNA",[2,20]],"56":["KdoW-OrgL",[2,20]],"57":["FwK",[0,18]],"58":["KTW Typ B",[12]],"59":["ELW 1 (SEG)",[12]],"60":["GW-San",[12]],"61":["Polizeihubschrauber",[13]],"62":["AB-Schlauch",[0,18]],"63":["GW-Taucher",[0,12,15,18]],"64":["GW-Wasserrettung",[0,12,15,18]],"65":["LKW 7 Lkr 19 tm",[9]],"66":["Anh MzB",[9]],"67":["Anh SchlB",[9]],"68":["Anh MzAB",[9]],"69":["Tauchkraftwagen",[9]],"70":["MZB",[0,12,15,18]],"71":["AB-MZB",[0,18]],"72":["WaWe 10",[11]],"73":["GRTW",[0,2,18,20,25]],"74":["NAW",[0,2,18,20,25]],"75":["FLF",[0,18]],"76":["Rettungstreppe",[0,18]],"77":["AB-Gefahrgut",[0,18]],"78":["AB-Einsatzleitung",[0,18]],"79":["SEK - ZF",[11,17]],"80":["SEK - MTF",[11,17]],"81":["MEK - ZF",[11,17]],"82":["MEK - MTF",[11,17]],"83":["GW-Werkfeuerwehr",[0,18]],"84":["ULF mit Löscharm",[0,18]],"85":["TM 50",[0,18]],"86":["Turbolöscher",[0,18]],"87":["TLF 4000",[0,18]],"88":["KLF",[0,18]],"89":["MLF",[0,18]],"90":["HLF 10",[0,18]],"91":["Rettungshundefahrzeug",[12,21]],"92":["Anh Hund",[9]],"93":["MTW-O",[9]],"94":["DHuFüKW",[6,11,17,19]],"95":["Polizeimotorrad",[6,19]],"96":["Außenlastbehälter (allgemein)",[13]],"97":["ITW",[0,2,18,20,25]],"98":["Zivilstreifenwagen",[6,19]],"100":["MLW 4",[9]],"101":["Anh SwPu",[9]],"102":["Anh 7",[9]],"103":["FuStW (DGL)",[6,19]],"104":["GW-L1",[0,18]],"105":["GW-L2",[0,18]],"106":["MTF-L",[0,18]],"107":["LF-L",[0,18]],"108":["AB-L",[0,18]],"109":["MzGW SB",[9]],"110":["NEA50",[9]],"111":["NEA50",[0,18]],"112":["NEA200",[9]],"113":["NEA200",[0,18]],"114":["GW-Lüfter",[0,18]],"115":["Anh Lüfter",[0,18]],"116":["AB-Lüfter",[0,18]],"117":["AB-Tank",[0,18]],"118":["Kleintankwagen",[0,18]],"119":["AB-Lösch",[0,18]],"120":["Tankwagen",[0,18]],"121":["GTLF",[0,18]],"122":["LKW 7 Lbw (FGr E)",[9]],"123":["LKW 7 Lbw (FGr WP)",[9]],"124":["MTW-OV",[9]],"125":["MTW-Tr UL",[9]],"126":["MTF Drohne",[0,18]],"127":["GW-UAS",[12]],"128":["ELW Drohne",[0,18]],"129":["ELW 2 Drohne",[0,18]],"130":["GW-Bt",[12]],"131":["Bt-Kombi",[12]],"132":["FKH",[12]],"133":["Bt LKW",[12]],"134":["Pferdetransporter klein",[11,24]],"135":["Pferdetransporter groß",[11,24]],"136":["Anh Pferdetransport",[11,24]],"137":["Zugfahrzeug Pferdetransport",[11,24]],"138":["GW-Verpflegung",[0,18]],"139":["GW-Küche",[0,18]],"140":["MTW-Verpflegung",[0,18]],"141":["FKH",[0,18]],"142":["AB-Küche",[0,18]],"143":["Anh Schlauch",[0,18]],"144":["FüKW (THW)",[9]],"145":["FüKomKW",[9]],"146":["Anh FüLa",[9]],"147":["FmKW",[9]],"148":["MTW-FGr K",[9]],"149":["GW-Bergrettung (NEF)",[25]],"150":["GW-Bergrettung",[25]],"151":["ELW Bergrettung",[25]],"152":["ATV",[25]],"153":["Hundestaffel (Bergrettung)",[25]],"154":["Schneefahrzeug",[25]],"155":["Anh Höhenrettung (Bergrettung)",[25]],"156":["Polizeihubschrauber mit verbauter Winde",[13]],"157":["RTH Winde",[5]],"158":["GW-Höhenrettung (Bergrettung)",[25]],"159":["Seenotrettungskreuzer",[26]],"160":["Seenotrettungsboot",[26]],"161":["Hubschrauber (Seenotrettung)",[28]],"162":["RW-Schiene",[0,18]],"163":["HLF Schiene",[0,18]],"164":["AB-Schiene",[0,18]],"165":["LauKw",[11]],"166":["PTLF 4000",[0,18]],"167":["SLF",[0,18]],"168":["Anh Sonderlöschmittel",[0,18]],"169":["AB-Sonderlöschmittel",[0,18]],"170":["AB-Wasser/Schaum",[0,18]],"171":["GW-TeSi",[12]],"172":["LKW Technik (Notstrom)",[12]],"173":["MTW-TeSi",[12]],"174":["Anh TeSi",[12]],"175":["Anh NEA 50",[12]],"176":["LKW 7 Lbw (FGr Log-V)",[9]],"177":["MTW-FGr Log-V",[9]],"178":["Anh 12 Lbw (FGr Log-V)",[9]],"179":["AB-NEA50",[0,18]],"180":["AB-NEA200",[0,18]],"181":["MzGW (FGr BrB)",[9]],"182":["Mobilkran",[9]],"183":["Anh Plattform (FGr BrB)",[9]],"184":["FuStW (AP)",[6,19,29]],"185":["GW-Tierrettung",[0,18]],"186":["Anh Tierrettung",[0,18]],"187":["TLF 3000 W",[0,18]],"188":["TLF 5000 W",[0,18]],"189":["GTLF 10000 W",[0,18]],"190":["GW-Waldbrand",[0,18]],"191":["Anh Waldbrand",[0,18]],"192":["AB-Waldbrand",[0,18]],"193":["ITH",[5]]};   // aus src/
  // Kleinwachen meldet die API als Typ 0/2/6 mit small_building. Hier zählen sie als 18/20/19.
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const typeOf = (b) => (b.small_building && SMALL_OF[b.building_type] != null ? SMALL_OF[b.building_type] : b.building_type);
  // Verbandsgebäude sind eigene Arten: 'a4' = Krankenhaus des Verbands, '4' = eigenes Krankenhaus
  const isAlly = (k) => /^a\d/.test(k);
  const bldName = (t) => { const n = String(t).replace(/^a/, ''); return (BLD[n] ? BLD[n][0] : 'Gebäudetyp ' + n) + (isAlly(t) ? ' (Verband)' : ''); };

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
        D = { own, all: own.concat(asList(al).map(place).filter((p) => located(p) && !ids.has(p.id)).map((p) => Object.assign(p, { type: 'a' + p.type }))), vehicles: asList(vl), alliance: withAlliance };
        cache = {};
        if (withAlliance && !S.allySplit) withAlly();
      })
      .catch((e) => { loadError = 'Daten konnten nicht geladen werden (' + (e.message || e) + ').'; })
      .finally(() => { loading = null; });
    return loading;
  }

  /* ---------- Arten und Standorte ---------- */
  let cache = {};
  const cached = (key, fn) => (key in cache ? cache[key] : (cache[key] = fn()));
  const places = () => (S.alliance && D.alliance ? D.all : D.own);
  // Zu jeder gewählten eigenen Art die des Verbands dazuwählen, sofern es sie gibt
  function withAlly() {
    ['b', 'e'].forEach((m) => {
      const known = new Set(kinds(m).filter((x) => x.count).map((x) => x.key));
      S.sel[m] = [...new Set([...S.sel[m], ...S.sel[m].map((k) => 'a' + k).filter((k) => known.has(k))])];
    });
    S.allySplit = true;
    save();
  }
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
          if (c) out.push({ lat: p.lat, lng: p.lng, name: p.name, n: c, ally: isAlly(p.type) });
        });
      }
      return out;
    });
  }

  // „ (5 eigene, 40 vom Verband)“, wenn beides dabei ist
  function split(pts) {
    let own = 0, ally = 0;
    pts.forEach((p) => { if (p.ally) ally += p.n; else own += p.n; });
    return own && ally ? ' (' + num(own) + (own === 1 ? ' eigenes' : ' eigene') + ', ' + num(ally) + ' vom Verband)' : '';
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
    if (S.mode === 'e') sel.forEach((k) => out.add(k.slice(0, k.indexOf(':')).replace(/^a/, '')));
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
      el.append(h('b', null, num(a.n) + ' ' + unit(a.n)), ' hier im Umkreis' + split(pts.filter((p) => dist(e.latlng, p) <= S.radius[S.mode])), h('br'), 'Nächster Standort: ' + km(a.d) + ', ' + a.nearest.name);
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
    if (mode !== 'v') body.append(h('div', { class: 'lhm-row' }, h('label', null, h('input', { type: 'checkbox', checked: S.alliance, onchange: (e) => {
      S.alliance = e.target.checked;
      if (S.alliance) S.allySplit = false; else ['b', 'e'].forEach((m) => { S.sel[m] = S.sel[m].filter((k) => !isAlly(k)); });
      save(); refresh().then(() => { if (S.alliance && !S.allySplit) { withAlly(); changed(); } });
    } }), ' Verbandsgebäude zeigen, in der Liste als „(Verband)“')));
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
    if (S.view === 'heat') { el.append(h('p', { class: 'muted' }, num(total) + ' ' + unit(total) + ' an ' + num(pts.length) + (pts.length === 1 ? ' Standort' : ' Standorten') + split(pts) + '.')); return; }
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
