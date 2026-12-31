// ==UserScript==
// @name         LSS Einsatzfenster
// @namespace    lss-einsatzfenster
// @version      0.3.11
// @description  Ergänzt das Einsatzfenster: fehlende Fahrzeuge als Tabelle mit Anfahrt und Auswahl, Anfahrtszeit der Auswahl, Zähler an den AAO, Zusammenfassung der Patienten und Alter des Einsatzes.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssEinsatzfenster.v1';
  const LSZ_OPTIONS = [
    { "k": "missing", "t": "bool", "d": true, "l": "Fehlende Fahrzeuge, Personal, Wasser und Sonderlöschmittel als Tabelle mit Anfahrt und Auswahl (rot = es fehlt noch etwas, grün = alles unterwegs oder ausgewählt)", "s": "Kopf des Einsatzes" },
    { "k": "age", "t": "bool", "d": true, "l": "Eingang und Alter des Einsatzes" },
    { "k": "ageMark", "t": "bool", "d": true, "l": "Farbiger Rahmen um die Zeit (gelb = von gestern, rot = wird in der kommenden Nacht ab 3 Uhr gelöscht, ab 20 Uhr am Vorabend)" },
    { "k": "loadMore", "t": "bool", "d": true, "l": "Knopf „Mehr Fahrzeuge laden“ auch oben" },
    { "k": "patients", "t": "bool", "d": true, "l": "Zusammenfassung, was die Patienten brauchen", "s": "Patienten" },
    { "k": "patTime", "t": "bool", "d": true, "l": "Restzeit je Patient" },
    { "k": "patFold", "t": "num", "d": 12, "l": "Patienten einklappen ab dieser Zahl (0 = nie)" },
    { "k": "aaoCount", "t": "bool", "d": true, "l": "Vor den Namen schreiben, wie oft eine AAO angeklickt wurde (2x FuStW)", "s": "AAO und Auswahl" },
    { "k": "aaoMark", "t": "bool", "d": true, "l": "Angeklickte AAO umranden" },
    { "k": "aaoColor", "t": "color", "d": "#7d026b", "l": "Farbe der Umrandung" },
    { "k": "aaoWidth", "t": "num", "d": 2, "l": "Breite der Umrandung in Pixel" },
    { "k": "time", "t": "bool", "d": true, "l": "Längste Anfahrtszeit der Auswahl im Knopf „Alarmieren“" },
    { "k": "staging", "t": "bool", "d": true, "l": "Ausgewählte Fahrzeuge aus dem Bereitstellungsraum zählen" }
  ];
  if (window.__lssEinsatzfenster || !/^\/missions\/\d+\/?$/.test(location.pathname)) return;
  const info = document.getElementById('mission_general_info');
  if (!info) return;
  window.__lssEinsatzfenster = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  /* ---------- Welche Fahrzeugtypen zählen für welche Anforderung ----------
   * [Wortlaut der Anforderung, Typnummern]. Die erste passende Zeile gilt.
   * Die Nummer steht in der Adresse des Fahrzeugs im Fahrzeugmarkt. Neue Fahrzeuge hier von Hand eintragen.
   */
  const LF = [0, 1, 6, 7, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 30, 37, 87, 88, 89, 90, 107, 119, 121, 163, 166, 167, 187, 188, 189];
  const RW = [4, 47, 162], OEL = [10, 49], FUSTW = [32, 103, 184];
  const DATA = window.__lssData, TYPES = (DATA && DATA.types) || {};
  // Anforderungen mit „oder“, für die mehr oder weniger gilt als für die einzelnen Teile. Alle anderen setzt typesFor() aus den Teilen zusammen.
  const EITHER = [
    [/Löschfahrzeug.*Rüstwagen.*Öl/i, [...LF, ...RW, ...OEL]],
    [/Löschfahrzeug.*Rüstwagen/i, [...LF, ...RW]]
  ];
  const NEEDS = [
    [/^Feuerlöschpumpe/i, [...LF, 101, 102]],
    [/^Löschfahrzeug|^LF$/i, LF],
    [/Schmutzwasserpumpe/i, [101, 102]],
    [/^ELW ?2/i, [34, 78, 129]],
    [/^ELW ?1 \(SEG\)/i, [59]],
    [/^ELW Bergrettung/i, [151]],
    [/^ELW ?1/i, [3, 34, 78, 128, 129]],
    [/Teleskopmast|^TM/i, [85]],
    [/Drehleiter|^DLK/i, [2, 85]],
    [/RW.?Schiene|Bahnrettung/i, [162, 163, 164]],
    [/^Rüstwagen|^RW$/i, [...RW, 30, 90, 39, 163]],
    [/^GW-?A\b|Atemschutz/i, [5, 48]],
    [/^GW-?Öl|Gerätewagen Öl/i, OEL],
    [/^GW-?Mess/i, [12]],
    [/^GW-?Gefahrgut/i, [27, 77]],
    [/^Dekon/i, [53, 54]],
    [/Schlauchwagen/i, [11, 13, 14, 15, 16, 62, 101, 102, 143, 190, 191, 192]],
    [/Höhenrettung \(Berg/i, [155, 158]],
    [/Höhenrettung/i, [33, 155, 158]],
    [/Feuerwehrkr[aä]n|FwK|Mobilkr[aä]n/i, [57, 182]],
    [/Lüfter/i, [114, 115, 116]],
    [/Turbolöscher/i, [86]],
    [/^ULF/i, [84]],
    [/Werkfeuerwehr/i, [83]],
    [/Flugfeld|^FLF/i, [75]],
    [/Rettungstreppe/i, [76]],
    [/Taucher/i, [63, 69]],
    [/Seenotrettungsboot/i, [159, 160]],
    [/Seenotrettungskreuzer/i, [159]],
    [/Hubschrauber \(Seenot/i, [161]],
    [/^Boot/i, [66, 67, 68, 70, 71]],
    [/GW-?Waldbrand/i, [190, 191, 192]],
    [/^TLF-?W/i, [187, 188, 189]],
    [/Drohne/i, [125, 126, 127, 128, 129]],
    [/Tierrettung/i, [185, 186]],
    [/^NEA ?200/i, [112, 113, 180]],
    [/^NEA ?50/i, [110, 111, 112, 113, 175, 179]],
    [/Rettungshund/i, [91, 92]],
    [/Funkstreifenwagen \(Dienst|\(DGL\)/i, [103]],
    [/\(AP\)/i, [184]],
    [/Funkstreifenwagen|^FuStW/i, FUSTW],
    [/Zivilstreife/i, [98]],
    [/Polizeimotorr/i, [95]],
    [/Polizeihubschrauber/i, [61, 156]],
    [/DHuFüKW/i, [94]],
    [/GruKw/i, [50]],
    [/leBefKw/i, [35]],
    [/GefKw/i, [52]],
    [/LauKw/i, [165]],
    [/Wasserwerfer|WaWe/i, [72]],
    [/Polizeipferd/i, [134, 135, 136, 137]],
    [/^SEK/i, [79, 80]],
    [/^MEK/i, [81, 82]],
    [/^FüKW \(THW/i, [144]],
    [/^FüKW/i, [51]],
    [/^GKW/i, [39]],
    [/^MTW-?TZ/i, [40]],
    [/BrB\)/i, null],
    [/^MzGW ?SB/i, [109]],
    [/^MzGW/i, [41]],
    [/LKW K ?9/i, [42]],
    [/BRmG/i, [43]],
    [/Drucklufterzeugung|Anh DLE/i, [44]],
    [/FüKomKW/i, [145]],
    [/Anh FüLa/i, [146]],
    [/FmKW/i, [147]],
    [/FGr K$/i, [148]],
    [/^GW-?TeSi/i, [171]],
    [/^LKW Technik/i, [172]],
    [/^MTW-?TeSi/i, [173]],
    [/^Anh ?TeSi/i, [174]],
    [/GW-?Bergrettung/i, [149, 150]],
    [/Bergrettungsfahrzeug/i, [149, 150, 151, 152, 157, 158]],
    [/Schneefahrzeug/i, [154]],
    [/^ATV/i, [152]],
    [/mit Winde/i, [156, 157]],
    [/Außenlast/i, [96]],
    [/^Betreuungs-? ?und Verpflegungsausstattung/i, [130, 132, 139, 141, 142, 178]],   // alles mit Feldküche, Zugfahrzeuge zählen nicht
    [/^GW-?San/i, [60]],
    [/^LNA|KdoW-?LNA/i, [55]],
    [/^OrgL|KdoW-?OrgL/i, [56]],
    [/^GRTW/i, [73]],
    [/^RTW|^Rettungswagen/i, [28, 73, 74]],
    [/^KTW[- ]*(Typ[- ]*)?B/i, [58]],
    [/^KTW|^Krankentransport/i, [38]],
    [/^NAW/i, [74, 97]],
    [/^ITW/i, [97]],
    [/^ITH/i, [193]],
    [/^RTH/i, [31, 157, 193]],
    [/^NEF|^Notarzt/i, [29, 31, 74, 149, 157, 193]]
  ];
  const BRB = [[/^MzGW/i, [181]], [/Plattform/i, [183]]];
  const key = (t) => t.toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
  // Eine einzelne Anforderung. Das Spiel schreibt die Abkürzung oft in Klammern: „THW-Einsatzleitung (MTW-TZ)“.
  function single(name) {
    const list = /BrB\)/i.test(name) ? BRB : NEEDS;
    const short = (name.match(/\(([^)]+)\)/) || [])[1], bare = name.replace(/\s*\([^)]*\)/g, '');
    const forms = [name, short, bare, bare.replace(/^Gerätewagen[- ]*/i, 'GW-').replace(/^Einsatzleitwagen/i, 'ELW')].filter(Boolean);
    for (const f of forms) { const hit = list.find((r) => r[0].test(f)); if (hit) return hit[1]; }
    // Sonst zählt der Fahrzeugtyp, der genau so heißt
    const same = Object.keys(TYPES).filter((t) => forms.some((f) => key(f) === key(TYPES[t][0])));
    return same.length ? same.map(Number) : null;
  }
  function typesFor(name) {
    const either = EITHER.find((r) => r[0].test(name));
    if (either) return either[1];
    if (/\soder\s/i.test(name.replace(/\([^)]*\)/g, ''))) {
      const l = name.split(/\s+oder\s+|,\s*/i).map(single);
      if (l.every(Boolean)) return [...new Set(l.flat())];
    }
    return single(name);
  }

  const $ = window.jQuery;
  const style = document.createElement('style');
  style.textContent = `
  #lef-wrap{clear:both;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,max(480px,calc(50% - 12px))),1fr));gap:8px 24px;align-items:start;margin:0 0 10px;padding:12px 14px;border-radius:5px;background:#c0392b;overflow-x:auto}
  #lef-wrap.lef-done{background:#16895f}
  #lef-wrap table{width:100%;margin:0;background:#2b2b2b;color:#fff;border-collapse:collapse}
  #lef-wrap th,#lef-wrap td{padding:5px 10px;text-align:right;font-variant-numeric:tabular-nums;border:0;border-top:1px solid #666}
  #lef-wrap th{border-top:0;background:#1f1f1f;white-space:nowrap}
  #lef-wrap th:first-child,#lef-wrap td:first-child{text-align:left}
  #lef-wrap tbody tr{color:#fff;font-weight:700}
  #lef-wrap tbody tr.lef-ok{color:#35e36b}
  .lef-hide{display:none!important}
  [data-lef-n]::before{content:attr(data-lef-n) 'x ';font-weight:700}
  .lef-age{display:inline-block;margin-left:8px;padding:0 5px;border:2px solid transparent;border-radius:3px;white-space:nowrap}.lef-age.lef-day1{border-color:#ff0}.lef-age.lef-day2{border-color:#f00}
  .lef-aao{outline:${Math.min(8, Math.max(1, +S.aaoWidth || 2))}px solid ${/^#[0-9a-f]{6}$/i.test(S.aaoColor) ? S.aaoColor : '#7d026b'}}
  #lef-time{margin-left:5px;font-variant-numeric:tabular-nums}#lef-time:empty{display:none}
  #lef-sel{color:#fff;margin:0 6px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .lef-pt{float:right;font-variant-numeric:tabular-nums}`;
  document.head.append(style);

  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids);
    return e;
  }
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const p2 = (n) => String(n).padStart(2, '0');
  function dur(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
    return (h ? h + ':' + p2(m) : m) + ':' + p2(sec % 60);
  }

  /* ---------- Auswahl und Anfahrt ---------- */
  function selected() {
    const m = new Map();   // ein Fahrzeug steht in mehreren Reitern, zählt aber nur einmal
    document.querySelectorAll('.vehicle_checkbox:checked').forEach((c) => m.set(c.value, c));
    return [...m.values()];
  }
  /* Rollcontainer und andere Ausrüstung: Das Fahrzeug zählt damit auch für die Anforderung, die das Modul abdeckt. */
  const MODULES = {
    breathing_protection: /^GW-?A\b|Atemschutz/i, decon: /Dekon/i, hazmat: /Gefahrgut/i, hight_rescue: /Höhenrettung(?! \(Berg)/i,
    hose_water: /Schlauchwagen|GW-?L2.?Wasser/i, oil: /GW-?Öl|Gerätewagen Öl/i, animal_rescue: /Tierrettung/i, railway_fire: /Schiene|Bahnrettung/i,
    wildfire: /Waldbrand/i, rescue_lift: /Winde/i, police_lift: /Winde/i, mountain_drone: /Drohne/i
  };
  const MOD_KEY = 'lssEinsatzfenster.module';   // Ladung zuletzt ausgewählter Fahrzeuge, falls sie in der Liste „Anfahrt“ nicht dabeisteht
  const loaded = (() => { try { return JSON.parse(sessionStorage.getItem(MOD_KEY)) || {}; } catch (e) { return {}; } })();
  function remember(id, mods) {
    if (String(loaded[id] || '') === String(mods)) return;
    if (mods.length) loaded[id] = mods; else delete loaded[id];
    try { sessionStorage.setItem(MOD_KEY, JSON.stringify(loaded)); } catch (e) { /* dann eben ohne */ }
  }
  // Fahrzeuge als { id, type, mods }: unterwegs und ausgewählt
  const driving = () => [...document.querySelectorAll('#mission_vehicle_driving tbody a[vehicle_type_id]')].map((a) => {
    const id = ((a.getAttribute('href') || '').match(/vehicles\/(\d+)/) || [])[1], shown = [...a.closest('tr').querySelectorAll('[data-equipment-type]')].map((x) => x.getAttribute('data-equipment-type'));
    return { id, type: +a.getAttribute('vehicle_type_id'), mods: shown.length ? shown : loaded[id] || [] };
  });
  const chosen = () => selected().map((c) => {
    const mods = (c.getAttribute('data-equipment-types') || '').split(',').filter(Boolean);
    remember(c.value, mods);
    return { id: c.value, type: +c.getAttribute('vehicle_type_id'), mods };
  });

  /* ---------- Fehlende Fahrzeuge ---------- */
  let wrap = null, needs = [], more = false;   // more = das Spiel meldet etwas, das sich nicht zerlegen lässt

  /* Personal: gezählt wird die Besatzung der Fahrzeuge, die zur jeweiligen Organisation gehören. */
  const has = (t, list) => !!TYPES[t] && (TYPES[t][3] || []).some((x) => list.includes(x));
  const medic = (t) => has(t, [2, 5, 20, 25]) || (has(t, [12]) && !has(t, [0]));
  const STAFF = [
    [/^Feuerwehr(leute|m[aä]nn|frau|kr[aä]ft)/i, (t) => has(t, [0]) && !medic(t)],
    [/^Polizist|^Polizeibeamt/i, (t) => has(t, [6, 11, 13, 17, 19, 24, 29])],
    [/^THW-?(ler|Helfer|Kr[aä]ft)/i, (t) => has(t, [9])],
    [/^Rettungsdienst(ler|mitarbeiter|personal)|^Sanitäter/i, medic]
  ];
  // Ausbildungen bleiben weg: Wer sie hat, steht erst fest, wenn die Fahrzeuge alarmiert sind
  const SKILL = /^Einsatzleiter|helfer$|Reiterstaffel|^Personen? |Lehrgang|Ausbildung/i;
  const isSkill = (name, kind) => kind !== 'vehicles' && !STAFF.some((x) => x[0].test(name)) && (kind === 'personnel' || SKILL.test(name));
  let crews = null;   // Fahrzeug -> selbst eingestellte Höchstbesatzung
  function loadCrews() {
    if (crews || !DATA || !DATA.vehicles) return;
    crews = {};
    DATA.vehicles().then((l) => { l.forEach((v) => { if (v.max_personnel_override != null) crews[v.id] = v.max_personnel_override; }); later(); }).catch(() => {});
  }
  const crewOf = (v) => (crews && crews[v.id] != null ? crews[v.id] : (TYPES[v.type] || [])[1] || 0);

  /* Wasser, Sonderlöschmittel und Pumpleistung rechnet das Spiel in seinen Balken selbst aus, mit allen Zuschlägen. */
  const BARS = [['water', /wasser/i, 'Wasser'], ['foam', /sonderl|schaum/i, 'Sonderlöschmittel'], ['pump', /pump/i, 'Pumpleistung']];
  const barBox = (k) => document.querySelector('[id^="mission_' + k + '_holder_"]');
  function barState(k) {
    const h = barBox(k), any = h && h.querySelector('[data-need_water]');
    if (!any) return null;
    const num = (c) => { const x = h.querySelector('[class*="mission_water_bar_' + c + '_"]'), m = x && x.textContent.match(/:\s*(-?[\d.]+)/); return m ? Math.max(0, +m[1].replace(/\./g, '')) : 0; };
    return { n: Math.max(0, +any.getAttribute('data-need_water') - num('at_mission')), d: num('driving'), s: num('selected') };
  }

  // „Fehlende Fahrzeuge: 2 A, 1 B. Es fehlen: 3 C.“ -> [[2, 'A'], [1, 'B'], [3, 'C']], sonst null
  function parts(text) {
    const t = clean(text).replace(/^[^:]*:\s*/, '').replace(/\.\s+[^:,\d]*:\s*(?=\d)/g, ', ');
    const l = t.split(/[,;]\s*(?=\d)/).filter(Boolean).map((x) => x.match(/^([\d.]+)\s*x?\s*(.+?)[.,;]?$/));
    return l.length && l.every(Boolean) ? l.map((m) => [+m[1].replace(/\./g, ''), m[2]]) : null;
  }
  function toNeed(n, name, kind) {
    const staff = STAFF.find((x) => x[0].test(name));
    if (staff) { loadCrews(); return { n, name, fits: DATA ? staff[1] : null, crew: true }; }
    const bar = kind !== 'vehicles' && BARS.find((x) => x[1].test(name));
    if (bar) return { n, name: name.replace(/^l(iter)?\.?\s+/i, ''), bar: bar[0] };
    const types = kind === 'personnel' ? null : typesFor(name);
    return { n, name, fits: types ? (t) => types.includes(t) : null };
  }
  function readNeeds() {
    const box = document.getElementById('missing_text');
    needs = []; more = false;
    let foreign = false;
    const skills = [];
    if (box) {
      [...box.children].forEach((c) => {
        const text = clean(c.textContent), kind = c.getAttribute('data-requirement-type');
        if (!text) return;
        if (!kind && c.querySelector('table')) { foreign = true; return; }   // Tabelle eines anderen Skripts
        const l = kind || /fehl/i.test(text) ? parts(text) : null;
        c.classList.toggle('lef-hide', !!l);
        if (!l) { more = true; return; }
        const count = l.filter(([, name]) => !isSkill(name, kind));
        if (!count.length) skills.push(c);
        count.forEach(([n, name]) => needs.push(toNeed(n, name, kind)));
      });
      if (needs.length) BARS.forEach(([k, , name]) => { const b = barState(k); if (b && b.n && !needs.some((x) => x.bar === k)) needs.push({ n: b.n, name, bar: k }); });
    }
    // Fehlen nur noch Ausbildungen, bleibt die Meldung des Spiels stehen
    if (!needs.length) skills.forEach((c) => c.classList.remove('lef-hide'));
    if (!wrap && needs.length) { wrap = el('div', { id: 'lef-wrap' }); box.before(wrap); }
    if (wrap) wrap.classList.toggle('lef-hide', !needs.length);
    if (box) box.classList.toggle('lef-hide', !!needs.length && !more && !foreign);
    drawNeeds();
  }
  function drawNeeds() {
    if (!wrap || !needs.length) return;
    const drv = driving(), sel = chosen();
    const count = (list, r) => list.reduce((a, v) => a + (r.fits(v.type) ? (r.crew ? crewOf(v) : 1) : r.crew ? 0 : v.mods.filter((m) => MODULES[m] && MODULES[m].test(r.name)).length), 0);
    const show = (v) => (v == null ? '?' : v.toLocaleString('de-DE'));
    let open = 0;
    const rows = needs.map((r) => {
      const x = r.bar ? barState(r.bar) : r.fits ? { n: r.n, d: count(drv, r), s: count(sel, r) } : null;
      const n = x ? x.n : r.n, rest = x ? Math.max(0, n - x.d - x.s) : n;
      open += rest;
      return el('tr', { className: rest ? '' : 'lef-ok', title: !x ? 'Diese Anforderung ist hier nicht hinterlegt, Anfahrt und Auswahl zählen nicht mit.' : r.crew ? 'Gezählt wird die volle Besatzung der Fahrzeuge.' : '' },
        el('td', {}, r.name), el('td', {}, show(x && x.d)), el('td', {}, show(n)), el('td', {}, rest ? show(rest) : '✓'), el('td', {}, show(x && x.s)));
    });
    // Immer zweispaltig (bei einer Anforderung bleibt rechts frei), auf schmalen Bildschirmen untereinander.
    // „Noch offen“ und nicht „Noch benötigt“: Daran erkennt der Alarm-Assistent fremde Tabellen, er soll hier die Meldung des Spiels lesen.
    const half = rows.length > 1 ? Math.ceil(rows.length / 2) : 1;
    const table = (part) => el('table', {}, el('thead', {}, el('tr', {}, ...['Anforderung', 'Anfahrt', 'Fehlend', 'Noch offen', 'Ausgewählt'].map((x) => el('th', {}, x)))), el('tbody', {}, ...part));
    wrap.classList.toggle('lef-done', !open && !more);
    wrap.replaceChildren(...[rows.slice(0, half), rows.slice(half)].filter((x) => x.length).map(table));
  }

  /* ---------- Fußleiste ---------- */
  let out = null, clock = null;
  // wie in der Fahrzeugliste des Spiels: 02 Min. 44 Sek.
  const long = (s) => { const p = (n) => String(n).padStart(2, '0'), h = Math.floor(s / 3600); return (h ? h + ' Std. ' : '') + p(Math.floor(s % 3600 / 60)) + ' Min. ' + p(Math.floor(s % 60)) + ' Sek.'; };
  function drawSelection() {
    if (S.missing) drawNeeds();
    if (!S.time && !S.staging) return;
    const btn = document.getElementById('mission_alarm_btn');
    const holder = btn && btn.parentElement;
    if (!holder) return;
    if (!out) { out = el('span', { id: 'lef-sel' }); holder.after(out); }
    const sel = selected(), parts = [];
    if (S.time) {
      if (!clock) { clock = el('span', { id: 'lef-time', title: 'Längste Anfahrtszeit der ausgewählten Fahrzeuge' }); btn.append(clock); }
      const times = sel.map((c) => { const x = document.getElementById('vehicle_sort_' + c.value); return x ? parseInt(x.getAttribute('timevalue'), 10) : NaN; }).filter((x) => x >= 0);
      clock.textContent = times.length ? long(Math.max(...times)) : '';
    }
    if (S.staging) {
      const n = sel.filter((c) => c.getAttribute('at_staging_area') === 'true').length;
      if (n) parts.push(n + ' aus dem Bereitstellungsraum');
    }
    out.textContent = parts.join(' · ');
  }
  let queued = false;
  function later() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; drawSelection(); }); }

  /* ---------- Alter ----------
   * Das Spiel löscht einen Einsatz am übernächsten Tag ab 3 Uhr. Es zählen deshalb Kalendertage, nicht Stunden:
   * von heute = kein Rahmen, von gestern = gelb, aber ab 20 Uhr am Vorabend der Löschung schon rot, von vorgestern oder älter = rot. */
  const RED_FROM = 20;
  const dayDiff = (from, to) => Math.round((new Date(to.getFullYear(), to.getMonth(), to.getDate()) - new Date(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000);
  function drawAge() {
    const gen = new Date(info.getAttribute('data-generation-time'));
    if (isNaN(gen)) return;
    const day = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' }), time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
    const line = el('small', { className: 'lef-age', title: 'Eingang des Einsatzes am ' + day.format(gen) + ' um ' + time.format(gen) + ' Uhr. Das Spiel löscht ihn am ' + day.format(new Date(gen.getFullYear(), gen.getMonth(), gen.getDate() + 2)) + ' ab 3 Uhr.' });
    const addr = [...info.children].filter((x) => x.tagName === 'SMALL').pop();
    if (addr) addr.after(line); else info.append(line);
    const upd = () => {
      const h = (Date.now() - gen) / 3600000, now = new Date(), d = dayDiff(gen, now), red = d >= 2 || (d === 1 && now.getHours() >= RED_FROM);
      const ago = h < 1 ? Math.max(0, Math.floor(h * 60)) + ' Min.' : h < 48 ? Math.floor(h) + ' Std.' : Math.floor(h / 24) + ' Tagen';
      line.textContent = '🕒 ' + (['heute', 'gestern', 'vorgestern'][d] || day.format(gen)) + ' ' + time.format(gen) + ' Uhr, vor ' + ago;
      line.classList.toggle('lef-day1', S.ageMark && d === 1 && !red);
      line.classList.toggle('lef-day2', S.ageMark && red);
    };
    upd();
    setInterval(upd, 60000);
  }

  /* ---------- Patienten ---------- */
  function patients() {
    const full = document.getElementById('patient_full_view');
    const all = [...document.querySelectorAll('.mission_patient')];
    if (!all.length) return;
    const list = full || all[0].parentElement;
    if (S.patients) {
      const need = {};
      all.forEach((p) => {
        const a = p.querySelector('.alert');
        const m = a && clean(a.textContent).match(/ben(?:ö|oe)tigen:\s*(.+)/i);
        if (m) new Set(m[1].split(',').map((x) => x.trim()).filter(Boolean)).forEach((x) => { need[x] = (need[x] || 0) + 1; });
      });
      const keys = Object.keys(need).sort((a, b) => need[b] - need[a]);
      if (keys.length) list.before(el('div', { className: 'alert alert-danger', title: 'So viele Patienten warten auf dieses Rettungsmittel' }, el('b', {}, 'Patienten brauchen: '), keys.map((k) => need[k] + ' × ' + k).join(', ')));
    }
    if (+S.patFold > 0 && all.length >= +S.patFold && list.style.display !== 'none') {
      const btn = el('button', { type: 'button', className: 'btn btn-default btn-xs' });
      const set = (hide) => { list.classList.toggle('lef-hide', hide); btn.textContent = hide ? all.length + ' Patienten zeigen' : 'Patienten einklappen'; };
      btn.addEventListener('click', () => set(!list.classList.contains('lef-hide')));
      const bar = document.getElementById('patient_button_form');
      if (bar) bar.append(' ', btn); else list.before(btn);
      set(true);
    }
    if (S.patTime) {
      const ends = [];
      all.forEach((p) => {
        const s = p.querySelector('script');
        const m = s && s.textContent.match(/patientBarColor\((\{[\s\S]*?\})\)/);
        if (!m) return;
        try {
          const d = JSON.parse(m[1]);
          if (!(d.miliseconds_by_percent > 0) || !(d.live_current_value > d.target_percent)) return;
          const x = el('span', { className: 'lef-pt', title: 'Restzeit des Patienten' });
          p.prepend(x);
          ends.push([x, performance.timing.responseStart + (d.live_current_value - d.target_percent) * d.miliseconds_by_percent]);
        } catch (e) { /* anderes Format */ }
      });
      const tick = () => ends.forEach(([x, t]) => { const s = (t - Date.now()) / 1000; x.textContent = s > 0 ? '⏱ ' + dur(s) : ''; });
      if (ends.length) { tick(); setInterval(tick, 1000); }
    }
  }

  /* ---------- AAO ---------- */
  function aaoClicks() {
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('a.aao, a.vehicle_group');
      if (!b || b.hasAttribute('disabled')) return;
      if (b.getAttribute('reset') === 'true') {
        document.querySelectorAll('[data-lef-n]').forEach((x) => x.removeAttribute('data-lef-n'));
        document.querySelectorAll('.lef-aao').forEach((x) => x.classList.remove('lef-aao'));
      }
      if (S.aaoMark) b.classList.add('lef-aao');
      // Der Zähler kommt aus dem CSS: So bleibt der Name der AAO für andere Module unverändert
      if (S.aaoCount && b.getAttribute('reset') !== 'true') {
        const name = [...b.children].find((x) => x.tagName === 'SPAN' && !x.id && !x.className) || b;
        name.dataset.lefN = String((+name.dataset.lefN || 0) + 1);
      }
    }, true);
  }

  /* ---------- Mehr Fahrzeuge laden ---------- */
  function loadMore() {
    const orig = () => document.querySelector('.missing_vehicles_load:not(.lef-load)');
    const at = document.getElementById('mission_progress_info');
    if (!orig() || !at) return;
    const b = el('button', { type: 'button', className: 'btn btn-xs btn-warning btn-block lef-load' }, 'Mehr Fahrzeuge laden');
    b.addEventListener('click', () => { const o = orig(); if (o) { b.disabled = true; o.click(); } });
    at.append(b);
    const step = document.getElementById('vehicle_list_step');
    if (step) new MutationObserver(() => { const o = orig(); b.disabled = false; b.classList.toggle('lef-hide', !o); later(); }).observe(step, { childList: true });
  }

  /* ---------- Tastenkürzel des Spiels ----------
   * Das Spiel merkt sich gedrückte Tasten in pressedKeys und reagiert nur, wenn genau eine gedrückt ist. Wer mit Alt+Tab
   * oder Win+Umschalt+S das Fenster verlässt, lässt die Taste woanders los: Sie gilt dann weiter als gedrückt, und S, D, X …
   * tun nichts mehr. Deshalb beim Verlassen alles vergessen und hängende Sondertasten vor jeder Taste lösen. */
  const forget = () => { const k = window.pressedKeys; if (k && typeof k === 'object') Object.keys(k).forEach((c) => { k[c] = false; }); };
  window.addEventListener('blur', forget);
  window.addEventListener('focus', forget);
  window.addEventListener('keydown', (e) => {
    const k = window.pressedKeys;
    if (!k || typeof k !== 'object') return;
    [[16, e.shiftKey], [17, e.ctrlKey], [18, e.altKey], [91, e.metaKey], [92, e.metaKey]].forEach(([c, down]) => { if (!down && k[c]) k[c] = false; });
  }, true);

  if (S.age) drawAge();
  if (S.loadMore) loadMore();
  patients();
  if (S.aaoCount || S.aaoMark) aaoClicks();
  if (S.missing) {
    readNeeds();
    const box = document.getElementById('missing_text');
    if (box) new MutationObserver(readNeeds).observe(box, { childList: true });
    const drv = document.querySelector('#mission_vehicle_driving tbody');
    if (drv) new MutationObserver(later).observe(drv, { childList: true });
    BARS.forEach(([k]) => { const h = barBox(k); if (h) new MutationObserver(later).observe(h, { childList: true, subtree: true }); });
  }
  // Das Spiel schreibt nach jeder Änderung der Auswahl die Zahl am Knopf „Alarmieren“ neu
  document.querySelectorAll('.vehicle_amount_selected').forEach((x) => new MutationObserver(later).observe(x, { childList: true, characterData: true, subtree: true }));
  if ($) $(document).on('change', '.vehicle_checkbox', later);
  // Lädt man ein Modul auf oder ab, trägt das Spiel es kurz danach am Fahrzeug ein
  const list = document.getElementById('vehicle_show_table_all') || document.getElementById('mission-form');
  if (list && S.missing) new MutationObserver(later).observe(list, { attributes: true, attributeFilter: ['data-equipment-types'], subtree: true });
  later();
})();
