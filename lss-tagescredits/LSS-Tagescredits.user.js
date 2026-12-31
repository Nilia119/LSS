// ==UserScript==
// @name         LSS Tagescredits
// @namespace    lss-tagescredits
// @version      0.2.0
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

  // [Gruppe, Muster, Farbe]. Die erste passende Zeile gilt. Alles andere mit Einnahmen ist ein Einsatz.
  const IN = [
    ['Abgebrochene Einsätze', / - Abgebrochen$/, '#6b7280'],
    ['Patienten', /^Patienten Behandlung/, '#facc15'],
    ['Intensivverlegungen', /^Intensivverlegung/, '#fb923c'],
    ['Gefangene', /^Gefangenen? transportiert/, '#15803d'],
    ['Aufgaben und Events', /^Erfüllte Aufgabe/, '#a21caf'],
    ['Ausbildungen', /^Ausbildung/, '#38bdf8'],
    ['Login-Bonus', /Login-Bonus/, '#84cc16'],
    ['Falschalarm', /Falschalarm|Fehlalarm/i, '#9f1239']
  ];
  const OUT = [
    ['Fahrzeuge', /^Fahrzeug/, '#1d4ed8'],
    ['Gebäude und Ausbau', /Gebäude gebaut|ausgebaut|erweitert|umgebaut|Lager/, '#7c3aed'],
    ['Ausrüstung', /^Ausrüstung/, '#0f766e'],
    ['Ausbildungen', /^Ausbildung/, '#38bdf8']
  ];
  const COLOR = { 'Einsätze': '#dc2626', 'Sonstiges': '#d1d5db' };
  [...IN, ...OUT].forEach((g) => { COLOR[g[0]] = g[2]; });
  // Schwarze oder weiße Schrift, je nachdem was auf der Farbe besser lesbar ist
  const ink = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? '#000' : '#fff'; };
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
  #ltc .ltc-top{display:flex;flex-wrap:wrap;gap:6px 28px;margin:12px 0 10px;font-size:16px}
  #ltc .ltc-top b,#ltc .ltc-chip{font-variant-numeric:tabular-nums}
  #ltc .ltc-row{display:flex;flex-wrap:wrap;gap:8px 10px;margin-bottom:8px}
  #ltc .ltc-chip{display:inline-flex;padding:0;border:1px solid #cfcfcf;border-radius:4px;overflow:hidden;background:#2b2b2b;font:inherit;line-height:1.4;cursor:pointer}
  #ltc .ltc-chip span{padding:4px 12px}
  #ltc .ltc-in{color:#4ade80}#ltc .ltc-out{color:#ff8a80}#ltc .ltc-zero{color:#ddd}
  #ltc .ltc-chip:hover{border-color:#fff}
  #ltc .ltc-chip:focus-visible,#ltc .ltc-chip.ltc-on{outline:2px solid #5bc0de;outline-offset:1px}
  #ltc.ltc-filter .ltc-chip:not(.ltc-on){opacity:.5}
  #ltc input{max-width:320px}`;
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
    box.classList.toggle('ltc-filter', !!active);
    box.querySelectorAll('.ltc-chip').forEach((c) => {
      const on = !!active && c.ltc.group === active.group && c.ltc.out === active.out;
      c.classList.toggle('ltc-on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function side(out) {
    const list = rows.filter((r) => r.out === out);
    if (!list.length) return null;
    const total = list.reduce((a, r) => a + r.sum, 0);
    const by = {};
    list.forEach((r) => { const g = by[r.group] = by[r.group] || { sum: 0, n: 0 }; g.sum += r.sum; g.n += r.n; });
    return el('div', { className: 'ltc-row' }, ...Object.keys(by).sort((a, b) => Math.abs(by[b].sum) - Math.abs(by[a].sum)).map((g) => {
      const { sum, n } = by[g], share = total ? Math.round(sum / total * 100) : 0;
      const name = el('span', {}, g);
      name.style.cssText = `background:${COLOR[g]};color:${ink(COLOR[g])}`;
      const chip = el('button', { type: 'button', className: 'ltc-chip', title: `${share} % der ${out ? 'Ausgaben' : 'Einnahmen'}. Klick zeigt nur diese Gruppe in der Tabelle.` }, name,
        el('span', { className: !sum ? 'ltc-zero' : out ? 'ltc-out' : 'ltc-in' }, `${num.format(sum)} (${num.format(n)}x, Ø ${num.format(n ? Math.round(sum / n) : 0)})`));
      chip.ltc = { group: g, out };
      chip.addEventListener('click', () => { active = active && active.group === g && active.out === out ? null : chip.ltc; apply(); });
      return chip;
    }));
  }
  const inc = rows.reduce((a, r) => a + Math.max(0, r.sum), 0), exp = rows.reduce((a, r) => a + Math.min(0, r.sum), 0);
  const item = (l, v) => el('span', {}, l + ' ', el('b', {}, num.format(v)));
  const box = el('div', { id: 'ltc' },
    side(false), side(true),
    el('div', { className: 'ltc-top' }, item('Einnahmen', inc), item('Ausgaben', exp), item('Ergebnis', inc + exp)));
  if (S.search) {
    const inp = el('input', { type: 'search', className: 'form-control input-sm', placeholder: 'In der Tabelle suchen' });
    inp.addEventListener('input', () => { query = inp.value.trim().toLowerCase(); apply(); });
    box.append(inp);
  }
  table.before(box);
  apply();
})();
