// ==UserScript==
// @name         LSS Statuszähler
// @namespace    lss-statuszaehler
// @version      0.2.2
// @description  Zeigt über dem Funk, wie viele deiner Fahrzeuge in welchem Status sind. Ein Klick blendet die Funksprüche dieses Status aus oder ein.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssStatuszaehler.v1';
  const LSZ_OPTIONS = [
    { "k": "f1", "t": "select", "d": "p", "l": "Status 1 (frei auf Funk)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]], "s": "Anzeige pro Status" },
    { "k": "d1", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f2", "t": "select", "d": "p", "l": "Status 2 (auf Wache)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d2", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f3", "t": "select", "d": "p", "l": "Status 3 (auf Anfahrt)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d3", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f4", "t": "select", "d": "p", "l": "Status 4 (am Einsatzort)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d4", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f5", "t": "select", "d": "aus", "l": "Status 5 (Sprechwunsch)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d5", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f6", "t": "select", "d": "p", "l": "Status 6 (nicht einsatzbereit)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d6", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f7", "t": "select", "d": "p", "l": "Status 7 (Patient oder Gefangener an Bord)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d7", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "f9", "t": "select", "d": "p", "l": "Status 9 (wartet auf Zuweisung)", "o": [["aus", "nicht anzeigen"], ["n", "nur Anzahl"], ["p", "Anzahl und %"]] },
    { "k": "d9", "t": "num", "d": 1, "m": 10, "if": "p", "l": "Nachkommastellen" },
    { "k": "hideZero", "t": "bool", "d": true, "l": "Status ohne Fahrzeuge ausblenden", "s": "Allgemein" }
  ];
  if (window.__lssStatuszaehler || window.top !== window || location.pathname !== '/') return;
  window.__lssStatuszaehler = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    // Bis 0.1.4 galten Prozent und Nachkommastellen für alle Status gemeinsam: einmalig übernehmen
    if (['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's9', 'percent', 'digits'].some((k) => k in saved)) {
      const fmt = saved.percent === false ? 'n' : String('digits' in saved ? Math.min(2, Math.max(0, Math.round(+saved.digits) || 0)) : 1);
      for (const n of [1, 2, 3, 4, 5, 6, 7, 9]) {
        const on = 's' + n in saved ? saved['s' + n] : n !== 5;
        if (!('f' + n in saved)) saved['f' + n] = on ? fmt : 'aus';
        delete saved['s' + n];
      }
      delete saved.percent; delete saved.digits;
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    }
    // In 0.2.0 standen die Nachkommastellen (0 bis 2) mit in der Auswahl
    const old = [1, 2, 3, 4, 5, 6, 7, 9].filter((n) => /^\d$/.test(saved['f' + n]));
    if (old.length) {
      for (const n of old) { saved['d' + n] = +saved['f' + n]; saved['f' + n] = 'p'; }
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    }
    Object.assign(S, saved);
  } catch (e) { /* Vorgaben gelten */ }

  const panel = document.getElementById('radio_panel_heading');
  if (!panel) return;
  const NAMES = { 1: 'Status 1, frei auf Funk', 2: 'Status 2, auf Wache', 3: 'Status 3, auf Anfahrt', 4: 'Status 4, am Einsatzort', 5: 'Status 5, Sprechwunsch', 6: 'Status 6, nicht einsatzbereit', 7: 'Status 7, Patient oder Gefangener an Bord', 9: 'Status 9, wartet auf Zuweisung' };
  const STATES = [1, 2, 3, 4, 5, 6, 7, 9].filter((n) => S['f' + n] !== 'aus');
  let hidden = Array.isArray(S.hidden) ? S.hidden.filter((n) => STATES.includes(n)) : [];
  const num = new Intl.NumberFormat('de-DE');
  const pct = {};   // Zahlenformat je Status, nur wo Prozent gewünscht ist
  for (const n of STATES) {
    const d = Math.min(10, Math.max(0, Math.round(+S['d' + n]) || 0));
    if (S['f' + n] === 'p') pct[n] = new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  const style = document.createElement('style');
  const rules = document.createElement('style');
  style.textContent = '#lss-sz{display:flex;flex-wrap:wrap;gap:5px 6px;margin-top:6px;font-size:12px}' +
    '#lss-sz button{width:auto;min-width:0;height:auto;border:0;padding:2px 7px;line-height:1.35;font-size:12px;font-weight:bold;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '#lss-sz button[hidden]{display:none}' +
    '#lss-sz button[aria-pressed=false]{opacity:.45;text-decoration:line-through}' +
    // Status 5 ruhig und kräftig rot, genau wie in der Funkliste mit dem Sprechwunsch-Assistenten
    '#lss-sz .building_list_fms_5{animation:none!important;background:#f00 none!important;color:#fff!important;font-weight:bold;border:1px solid #fff;box-shadow:0 0 6px 2px rgba(255,0,0,.9)}';
  document.head.append(style, rules);

  const bar = document.createElement('div');
  bar.id = 'lss-sz';
  const cells = {};
  for (const n of STATES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'building_list_fms building_list_fms_' + n;
    b.textContent = '–';
    b.addEventListener('click', () => {
      hidden = hidden.includes(n) ? hidden.filter((x) => x !== n) : hidden.concat(n);
      S.hidden = hidden;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
      saved.hidden = hidden;
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
      showFilter();
    });
    cells[n] = { b };
    bar.append(b);
  }
  panel.append(bar);

  function showFilter() {
    rules.textContent = hidden.map((n) => '#radio_messages li:has(.building_list_fms_' + n + '),#radio_messages_important li:has(.building_list_fms_' + n + ')').join(',') + (hidden.length ? '{display:none}' : '');
    for (const n of STATES) {
      const on = !hidden.includes(n);
      cells[n].b.setAttribute('aria-pressed', on ? 'true' : 'false');
      cells[n].b.title = NAMES[n] + '. Klick: Funksprüche mit Status ' + n + (on ? ' ausblenden' : ' wieder anzeigen');
    }
  }
  showFilter();

  // Das Spiel zählt selbst. Nach Funksprüchen wird sofort neu gefragt, höchstens alle 3 Sekunden, sonst alle 5 Minuten.
  // Ohne `no-store` liefert der Browser bis zu 60 Sekunden lang den alten Stand.
  // Dabei übersieht es die Dienstzeiten: Fahrzeuge, die gerade nicht im Dienst sind, zählt es als Status 2 statt 6.
  // Welche das sind, steht in der Fahrzeugliste (höchstens 5 Minuten alt).
  let own = null, ownAt = 0;
  function vehicles() {
    if (window.__lssData) return window.__lssData.vehicles({ maxAge: 5 * 60 * 1000 });
    if (!own || Date.now() - ownAt > 5 * 60 * 1000) {
      ownAt = Date.now();
      own = fetch('/api/vehicles', { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
      own.catch(() => { own = null; });
    }
    return own;
  }
  function offDuty(v, h) {
    const a = +v.working_hour_start || 0, b = +v.working_hour_end || 0;
    if (a === b || (v.fms_real !== 2 && v.fms_real !== 6)) return false;   // ohne Dienstzeit oder noch unterwegs
    return a < b ? h < a || h >= b : h >= b && h < a;                       // zweite Form: Dienst über Mitternacht
  }
  let last = 0, timer = null;
  function load() {
    timer = null;
    last = Date.now();
    Promise.all([
      fetch('/api/vehicle_states', { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))),
      vehicles().catch(() => [])
    ]).then(([d, list]) => {
      const h = new Date().getHours();
      const off = Math.min(d[2] || 0, list.filter((v) => offDuty(v, h)).length);
      d[2] = (d[2] || 0) - off;
      d[6] = (d[6] || 0) + off;
      const all = Object.values(d).reduce((a, b) => a + b, 0);
      for (const n of STATES) {
        const c = d[n] || 0;
        cells[n].b.textContent = num.format(c) + (pct[n] && all ? ' ' + pct[n].format(c / all * 100) + ' %' : '');
        cells[n].b.hidden = !!S.hideZero && !c && !hidden.includes(n);   // ein ausgeblendeter Status bleibt anklickbar
      }
    }).catch((e) => console.warn('[Statuszähler]', e));
  }
  // Liegt das Spiel im Hintergrund, ruht der Zähler und holt den Stand beim Zurückkommen nach
  let missed = false;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && missed) { missed = false; soon(); } });
  function soon() { if (document.hidden) { missed = true; return; } if (!timer) timer = setTimeout(load, Math.max(300, last + 3000 - Date.now())); }
  load();
  setInterval(soon, 5 * 60 * 1000);
  const lists = ['radio_messages', 'radio_messages_important'].map((id) => document.getElementById(id)).filter(Boolean);
  lists.forEach((l) => new MutationObserver(soon).observe(l, { childList: true }));
})();
