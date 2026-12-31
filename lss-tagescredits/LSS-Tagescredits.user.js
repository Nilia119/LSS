// ==UserScript==
// @name         LSS Tagescredits
// @namespace    lss-tagescredits
// @version      0.1.0
// @description  Fasst die Tageszusammenfassung der Credits zusammen: Einnahmen, Ausgaben und Gruppen wie Einsätze, Patienten, Aufgaben oder Fahrzeugkäufe, mit Filter per Klick.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssTagescredits.v1';
  const LSZ_OPTIONS = [
    { "k": "search", "t": "bool", "d": true, "l": "Suchfeld über der Tabelle" },
    { "k": "hideZero", "t": "bool", "d": false, "l": "Zeilen ohne Credits ausblenden (z. B. abgebrochene Einsätze)" }
  ];
  if (window.__lssTagescredits || !/^\/credits\/daily\/?$/.test(location.pathname)) return;
  const table = document.getElementById('daily_table');
  if (!table) return;
  window.__lssTagescredits = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  // [Gruppe, Muster]. Die erste passende Zeile gilt. Alles andere mit Einnahmen ist ein Einsatz.
  const IN = [
    ['Abgebrochene Einsätze', / - Abgebrochen$/],
    ['Patienten', /^Patienten Behandlung/],
    ['Intensivverlegungen', /^Intensivverlegung/],
    ['Gefangene', /^Gefangenen? transportiert/],
    ['Aufgaben und Events', /^Erfüllte Aufgabe/],
    ['Ausbildungen', /^Ausbildung/],
    ['Login-Bonus', /Login-Bonus/]
  ];
  const OUT = [
    ['Fahrzeuge', /^Fahrzeug/],
    ['Gebäude und Ausbau', /Gebäude gebaut|ausgebaut|erweitert|umgebaut|Lager/],
    ['Ausrüstung', /^Ausrüstung/],
    ['Ausbildungen', /^Ausbildung/]
  ];
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const val = (td) => { const v = parseInt(td.getAttribute('sortvalue'), 10); return isNaN(v) ? parseInt(clean(td.textContent).replace(/[^\d-]/g, ''), 10) || 0 : v; };
  const rows = [...table.querySelectorAll('tbody tr')].filter((r) => r.cells.length >= 4).map((tr) => {
    const sum = val(tr.cells[0]), text = clean(tr.cells[3].textContent);
    const hit = (sum < 0 ? OUT : IN).find((g) => g[1].test(text));
    return { tr, sum, n: val(tr.cells[2]), text, out: sum < 0, group: hit ? hit[0] : sum < 0 ? 'Sonstiges' : 'Einsätze' };
  });
  if (!rows.length) return;

  const num = new Intl.NumberFormat('de-DE');
  const style = document.createElement('style');
  style.textContent = `
  #ltc{margin:0 0 14px}
  #ltc .ltc-top{display:flex;flex-wrap:wrap;gap:6px 28px;margin-bottom:8px;font-size:16px}
  #ltc .ltc-top b,#ltc td{font-variant-numeric:tabular-nums}
  #ltc .ltc-cols{display:flex;flex-wrap:wrap;gap:12px 40px;align-items:flex-start}
  #ltc table{border-collapse:collapse}
  #ltc th,#ltc td{padding:3px 12px;text-align:right}
  #ltc th:first-child,#ltc td:first-child{text-align:left;padding-left:4px}
  #ltc tbody tr{cursor:pointer}
  #ltc tbody tr:hover,#ltc tbody tr:focus{background:rgba(128,128,128,.25)}
  #ltc tbody tr.ltc-on{background:rgba(66,139,202,.45)}
  #ltc input{max-width:320px;margin-top:10px}`;
  document.head.append(style);
  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids.filter((k) => k != null));
    return e;
  }

  let active = null, query = '';
  function apply() {
    rows.forEach((r) => {
      const show = (!active || (r.out === active.out && r.group === active.group)) && (!query || r.text.toLowerCase().includes(query)) && !(S.hideZero && !r.sum);
      r.tr.style.display = show ? '' : 'none';
    });
    box.querySelectorAll('tbody tr').forEach((tr) => {
      const on = !!active && tr.ltc.group === active.group && tr.ltc.out === active.out;
      tr.classList.toggle('ltc-on', on);
      tr.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function side(out, title) {
    const list = rows.filter((r) => r.out === out);
    if (!list.length) return null;
    const total = list.reduce((a, r) => a + r.sum, 0);
    const by = {};
    list.forEach((r) => { const g = by[r.group] = by[r.group] || { sum: 0, n: 0 }; g.sum += r.sum; g.n += r.n; });
    const body = el('tbody');
    Object.keys(by).sort((a, b) => Math.abs(by[b].sum) - Math.abs(by[a].sum)).forEach((g) => {
      const tr = el('tr', { tabIndex: 0, title: 'Nur diese Gruppe in der Tabelle unten zeigen' },
        el('td', {}, g), el('td', {}, num.format(by[g].n)), el('td', {}, num.format(by[g].sum)), el('td', {}, total ? Math.round(by[g].sum / total * 100) + ' %' : '–'));
      tr.setAttribute('role', 'button');
      tr.ltc = { group: g, out };
      const pick = () => { active = active && active.group === g && active.out === out ? null : tr.ltc; apply(); };
      tr.addEventListener('click', pick);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      body.append(tr);
    });
    return el('table', {}, el('thead', {}, el('tr', {}, ...[title, 'Anzahl', 'Credits', 'Anteil'].map((x) => el('th', {}, x)))), body);
  }
  const inc = rows.reduce((a, r) => a + Math.max(0, r.sum), 0), exp = rows.reduce((a, r) => a + Math.min(0, r.sum), 0);
  const item = (l, v) => el('span', {}, l + ' ', el('b', {}, num.format(v)));
  const box = el('div', { id: 'ltc' },
    el('div', { className: 'ltc-top' }, item('Einnahmen', inc), item('Ausgaben', exp), item('Ergebnis', inc + exp)),
    el('div', { className: 'ltc-cols' }, ...[side(false, 'Einnahmen'), side(true, 'Ausgaben')].filter(Boolean)));
  if (S.search) {
    const inp = el('input', { type: 'search', className: 'form-control input-sm', placeholder: 'In der Tabelle suchen' });
    inp.addEventListener('input', () => { query = inp.value.trim().toLowerCase(); apply(); });
    box.append(inp);
  }
  table.before(box);
  apply();
})();
