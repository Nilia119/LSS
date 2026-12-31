// ==UserScript==
// @name         LSS Statuszähler
// @namespace    lss-statuszaehler
// @version      0.1.0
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
    { "k": "s1", "t": "bool", "d": true, "l": "Status 1 (frei auf Funk)", "s": "Anzeigen" },
    { "k": "s2", "t": "bool", "d": true, "l": "Status 2 (auf Wache)" },
    { "k": "s3", "t": "bool", "d": true, "l": "Status 3 (auf Anfahrt)" },
    { "k": "s4", "t": "bool", "d": true, "l": "Status 4 (am Einsatzort)" },
    { "k": "s5", "t": "bool", "d": false, "l": "Status 5 (Sprechwunsch)" },
    { "k": "s6", "t": "bool", "d": true, "l": "Status 6 (nicht einsatzbereit)" },
    { "k": "s7", "t": "bool", "d": true, "l": "Status 7 (Patient oder Gefangener an Bord)" },
    { "k": "s9", "t": "bool", "d": true, "l": "Status 9 (wartet auf Zuweisung)" },
    { "k": "percent", "t": "bool", "d": true, "l": "Anteil in Prozent anzeigen", "s": "Darstellung" },
    { "k": "digits", "t": "num", "d": 0, "l": "Nachkommastellen" },
    { "k": "blink", "t": "bool", "d": true, "l": "Status 5 hervorheben, solange ein Sprechwunsch offen ist" }
  ];
  if (window.__lssStatuszaehler || window.top !== window || location.pathname !== '/') return;
  window.__lssStatuszaehler = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const panel = document.getElementById('radio_panel_heading');
  if (!panel) return;
  const STATES = [1, 2, 3, 4, 5, 6, 7, 9].filter((n) => S['s' + n]);
  let hidden = Array.isArray(S.hidden) ? S.hidden.filter((n) => STATES.includes(n)) : [];
  const digits = Math.min(2, Math.max(0, Math.round(+S.digits) || 0));
  const num = new Intl.NumberFormat('de-DE');
  const pct = new Intl.NumberFormat('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const style = document.createElement('style');
  const rules = document.createElement('style');
  style.textContent = '#lss-sz{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:6px;font-size:12px;font-weight:normal}' +
    '#lss-sz button{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:0;color:inherit;font-variant-numeric:tabular-nums}' +
    '#lss-sz button[aria-pressed=false]{opacity:.45;text-decoration:line-through}' +
    '#lss-sz .building_list_fms{background-image:none!important;animation:none!important}' +   // das Spiel lässt die 5 blinken
    '#lss-sz .alarm{outline:2px solid #f0b44c;outline-offset:2px;border-radius:3px}';
  document.head.append(style, rules);

  const bar = document.createElement('div');
  bar.id = 'lss-sz';
  const cells = {};
  for (const n of STATES) {
    const b = document.createElement('button');
    b.type = 'button';
    const badge = document.createElement('span');
    badge.className = 'building_list_fms building_list_fms_' + n;
    badge.textContent = n;
    const text = document.createElement('span');
    text.textContent = '–';
    b.append(badge, text);
    b.addEventListener('click', () => {
      hidden = hidden.includes(n) ? hidden.filter((x) => x !== n) : hidden.concat(n);
      S.hidden = hidden;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
      saved.hidden = hidden;
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
      showFilter();
    });
    cells[n] = { b, text };
    bar.append(b);
  }
  panel.append(bar);

  function showFilter() {
    rules.textContent = hidden.map((n) => '#radio_messages li:has(.building_list_fms_' + n + '),#radio_messages_important li:has(.building_list_fms_' + n + ')').join(',') + (hidden.length ? '{display:none}' : '');
    for (const n of STATES) {
      const on = !hidden.includes(n);
      cells[n].b.setAttribute('aria-pressed', on ? 'true' : 'false');
      cells[n].b.title = 'Funksprüche mit Status ' + n + (on ? ' ausblenden' : ' wieder anzeigen');
    }
  }
  showFilter();

  // Das Spiel zählt selbst. Nach Funksprüchen wird höchstens alle 10 Sekunden neu gefragt, sonst alle 5 Minuten.
  let last = 0, timer = null;
  function load() {
    timer = null;
    last = Date.now();
    fetch('/api/vehicle_states', { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))).then((d) => {
      const all = Object.values(d).reduce((a, b) => a + b, 0);
      for (const n of STATES) {
        const c = d[n] || 0;
        cells[n].text.textContent = num.format(c) + (S.percent && all ? ' (' + pct.format(c / all * 100) + ' %)' : '');
      }
      if (cells[5]) cells[5].b.classList.toggle('alarm', !!S.blink && d[5] > 0);
    }).catch((e) => console.warn('[Statuszähler]', e));
  }
  function soon() { if (!timer) timer = setTimeout(load, Math.max(1500, last + 10000 - Date.now())); }
  load();
  setInterval(soon, 5 * 60 * 1000);
  const lists = ['radio_messages', 'radio_messages_important'].map((id) => document.getElementById(id)).filter(Boolean);
  lists.forEach((l) => new MutationObserver(soon).observe(l, { childList: true }));
})();
