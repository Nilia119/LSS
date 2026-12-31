// ==UserScript==
// @name         LSS Einsatzhelfer
// @namespace    lss-einsatzhelfer
// @version      0.3.0
// @description  Zeigt im Einsatzfenster kompakt, was der Einsatz insgesamt braucht: Fahrzeuge mit Wahrscheinlichkeit, Patienten, Gefangene, Wasser, Personal, Credits und mögliche weitere Einsätze.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssEinsatzhelfer.v1';
  const LSZ_OPTIONS = [
    { "k": "vehicles", "t": "bool", "d": true, "l": "Benötigte Fahrzeuge", "s": "Anzeigen" },
    { "k": "chance", "t": "bool", "d": true, "l": "Wahrscheinlichkeit dahinter, wenn ein Fahrzeug nicht immer gebraucht wird" },
    { "k": "swapAs", "t": "select", "d": "line", "l": "Erlaubte Ersatzfahrzeuge", "o": [["line", "klein unter dem Fahrzeug, das sie ersetzen"], ["block", "als eigene Liste rechts"], ["off", "nicht anzeigen"]] },
    { "k": "staff", "t": "bool", "d": true, "l": "Personal, Wasser, Sonderlöschmittel und Pumpen" },
    { "k": "patients", "t": "bool", "d": true, "l": "Patienten" },
    { "k": "prisoners", "t": "bool", "d": true, "l": "Gefangene" },
    { "k": "reward", "t": "bool", "d": true, "l": "Credits, Einsatzart und POI" },
    { "k": "source", "t": "bool", "d": true, "l": "Welche Wache den Einsatz erzeugt hat" },
    { "k": "follow", "t": "bool", "d": true, "l": "Ausbreitung, Folge- und Anschlusseinsätze" },
    { "k": "require", "t": "bool", "d": false, "l": "Voraussetzungen (Zahl der Wachen und Erweiterungen)" },
    { "k": "sort", "t": "select", "d": "name", "l": "Fahrzeuge sortieren nach", "o": [["name", "Name"], ["count", "Anzahl, meiste zuerst"], ["chance", "Wahrscheinlichkeit, sichere zuerst"], ["game", "Reihenfolge des Spiels"]], "s": "Darstellung" },
    { "k": "layout", "t": "select", "d": "two", "l": "Aufteilung", "o": [["two", "zwei Spalten: links Fahrzeuge, rechts Personal, Patienten und der Rest"], ["flow", "alle Listen nebeneinander, soweit Platz ist"]] },
    { "k": "pos", "t": "select", "d": "right", "l": "Platz im Einsatzfenster", "o": [["right", "rechts über den Fahrzeugen"], ["top", "über den AAO"]], "h": "Auf schmalen Bildschirmen steht er immer über den AAO." },
    { "k": "color", "t": "color", "d": "#c0392b", "l": "Farbe des Kastens" },
    { "k": "followMax", "t": "num", "d": 30, "l": "Höchstens so viele Ausbreitungen zeigen" },
    { "k": "transport", "t": "bool", "d": true, "l": "Bei Krankentransporten ausblenden" }
  ];
  if (window.__lssEinsatzhelfer || !/^\/missions\/\d+\/?$/.test(location.pathname)) return;
  const link = document.querySelector('#mission_help, #mission-type-helper-mobile');
  const info = document.getElementById('mission_general_info');
  if (!link || !info) return;
  window.__lssEinsatzhelfer = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }
  if (S.swap === false && S.swapAs === 'line') S.swapAs = 'off';   // bis 0.2.0 ein Schalter

  const BG = /^#[0-9a-f]{6}$/i.test(S.color) ? S.color : '#c0392b';
  const INK = [1, 3, 5].reduce((a, i, k) => a + parseInt(BG.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) > 150 ? '#000' : '#fff';
  const style = document.createElement('style');
  style.textContent = `
  #leh{clear:both;margin:0 0 12px;padding:8px 14px 10px;background:${BG};color:${INK};border-radius:5px;box-shadow:0 1px 4px rgba(0,0,0,.4);font-size:14px}
  #leh summary{display:list-item;cursor:pointer;font-size:20px;line-height:1.3}
  #leh summary small{color:inherit;opacity:.85;font-size:13px}
  #leh a{color:inherit;text-decoration:underline}
  #leh .leh-cols{display:flex;flex-wrap:wrap;gap:8px 30px;margin-top:6px}
  #leh .leh-cols>div{max-width:100%}
  #leh .leh-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));align-items:start}
  #leh .leh-side{display:grid;gap:10px}
  #leh .leh-swap{display:block;margin-left:31px;font-size:12px;line-height:1.3;opacity:.85}
  #leh .leh-two li{padding-left:31px;text-indent:-31px}#leh .leh-two .leh-side li{padding-left:0;text-indent:0}#leh .leh-two .leh-swap{margin-left:0;text-indent:0}
  #leh .leh-wide{flex:1 1 260px}
  #leh h5{margin:0 0 2px;font-size:12px;font-weight:700;opacity:.85;text-transform:uppercase;letter-spacing:.03em}
  #leh ul{list-style:none;margin:0;padding:0}
  #leh .leh-many{column-width:210px;column-gap:24px}
  #leh li{break-inside:avoid;line-height:1.55}
  #leh b{font-variant-numeric:tabular-nums}
  #leh .leh-n{display:inline-block;min-width:24px;margin-right:7px;text-align:right}
  #leh .leh-tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:8px}
  #leh .leh-tag,#leh .leh-tags a,#leh .leh-p{padding:1px 9px;border-radius:10px;background:rgba(0,0,0,.35);color:#fff;font-size:12px;font-weight:700;line-height:1.5;text-decoration:none;white-space:nowrap}
  #leh .leh-tags a:hover{background:rgba(0,0,0,.6)}
  #leh .leh-p{padding:0 6px;margin-left:4px;font-size:11px}`;
  document.head.append(style);

  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids.filter((k) => k != null));
    return e;
  }
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const num = (t) => (/^\d+$/.test(t) ? Number(t).toLocaleString('de-DE') : t);

  /* Die Hilfeseite des Einsatzes hat drei Tabellen: Belohnung und Voraussetzungen,
   * Fahrzeuge und Personal, Weitere Informationen. Jede Zeile ist Bezeichnung | Wert. */
  function read(doc) {
    const out = [];
    doc.querySelectorAll('.col-md-4 table').forEach((t) => t.querySelectorAll('tr').forEach((r) => {
      if (r.cells.length !== 2 || r.querySelector('th')) return;
      out.push({ k: clean(r.cells[0].textContent), v: clean(r.cells[1].textContent), cell: r.cells[1] });
    }));
    return out;
  }
  function links(cell, max) {
    const seen = new Set();
    const uniq = [...cell.querySelectorAll('a[href]')].map((x) => [clean(x.textContent), x.getAttribute('href')])
      .filter((x) => /^\/(einsaetze|buildings)\//.test(x[1]) && !seen.has(x[1]) && seen.add(x[1]));
    const res = uniq.slice(0, max).map((x) => el('a', { href: x[1], target: '_blank' }, x[0]));
    if (uniq.length > max) res.push(tag('+' + (uniq.length - max) + ' weitere'));
    return res;
  }
  const tag = (t) => el('span', { className: 'leh-tag' }, t);
  const tags = (...x) => el('div', { className: 'leh-tags' }, ...x);

  function build(rows, title) {
    const used = new Set();
    const take = (re) => rows.filter((r) => !used.has(r) && re.test(r.k) && used.add(r));
    const sec = (head, items, cls) => (items.length ? el('div', { className: cls || '' }, el('h5', {}, head), el('ul', { className: items.length > 5 && cls && S.layout === 'flow' ? 'leh-many' : '' }, ...items.map((i) => el('li', {}, ...[].concat(i))))) : null);
    const val = (r) => [el('b', {}, num(r.v)), ' ' + r.k];

    // Kopfzeile
    const credits = take(/^Credits/)[0], kind = take(/^Einsatzart/)[0], poi = take(/^POI/)[0], noPoi = take(/ohne POI/)[0], src = take(/^Generiert von/)[0];
    const need = take(/Voraussetzung|^(Min|Max)\. /).filter((r) => !/Pumpenleistung/.test(r.k) || (used.delete(r), false));
    const from = S.source && src ? links(src.cell, 1) : [];
    const head = el('summary', {}, title, S.source && src ? el('small', {}, ' von ', ...(from.length ? from : [src.v])) : null);
    const facts = [];
    if (S.reward) {
      if (credits) facts.push(tag('~ ' + num(credits.v) + ' Credits'));
      if (kind) facts.push(tag(kind.v));
      if (poi) facts.push(tag('POI: ' + [...poi.cell.childNodes].map((n) => clean(n.textContent)).filter(Boolean).join(', ') + (noPoi ? ' (auch ohne POI)' : '')));
    }

    // Fahrzeuge: „Benötigte X“ mit „X Anforderungswahrscheinlichkeit“ zusammenlegen
    const chances = new Map(take(/ Anforderungswahrscheinlichkeit$/).map((r) => [r.k.replace(/ Anforderungswahrscheinlichkeit$/, ''), r.v]));
    const staff = take(/^Benötigte Minimum/).concat(take(/bedarf$|Pumpenleistung|abzupumpen|^Pumpeneinsatz|^Dauer/));
    const skilled = take(/^Benötigtes Personal mit Ausbildung/).flatMap((r) => r.v.split(/,\s*(?=\d)/)).map((x) => { const m = x.match(/^(\d+)\s*x\s*(.+)$/); return m ? [el('b', {}, m[1]), ' ' + m[2] + ' (Ausbildung)'] : [x]; });
    let veh = take(/^Benötigte /).map((r) => ({ name: r.k.replace(/^Benötigte /, ''), n: r.v }));
    veh.forEach((v) => {
      // Die Wahrscheinlichkeit nennt lange Namen verkürzt, z. B. „Schlauchwagen“ ohne die Klammer
      const key = chances.has(v.name) ? v.name : [...chances.keys()].find((k) => v.name.startsWith(k + ' ('));
      v.c = chances.get(key);
      chances.delete(key);
    });
    const byName = (a, b) => a.name.localeCompare(b.name, 'de');
    if (S.sort === 'name') veh.sort(byName);
    if (S.sort === 'count') veh.sort((a, b) => (+b.n || 0) - (+a.n || 0) || byName(a, b));
    if (S.sort === 'chance') veh.sort((a, b) => (+(b.c || 100)) - (+(a.c || 100)) || byName(a, b));
    // Ersatz: „A kann B ersetzen“ und „Anzahl an B, welche durch A ersetzt werden können“
    const swap = [];
    take(/ersetz/).forEach((r) => {
      const m = r.k.match(/^Anzahl an (.+), welche durch (.+) ersetzt werden können$/), k = r.k.match(/^(.+) (?:kann|können) (.+) ersetzen$/);
      const of = m ? m[1] : k && k[2], by = m ? 'bis zu ' + num(r.v) + ' ' + m[2] : k && k[1];
      if (S.swapAs === 'off' || (k && r.v !== 'Ja')) return;
      const hit = S.swapAs === 'line' && of && (veh.find((v) => v.name === of) || veh.find((v) => v.name.startsWith(of) && /^(e|n|en|er|s)?$/.test(v.name.slice(of.length))));
      if (hit) (hit.by = hit.by || []).push(by); else swap.push(of ? [el('b', {}, of), ': auch ' + by] : [r.k + ': ' + r.v]);
    });
    veh = veh.map((v) => [el('b', { className: 'leh-n' }, num(v.n)), v.name, S.chance && v.c && v.c !== '100' ? el('span', { className: 'leh-p' }, v.c + ' %') : null,
      v.by ? el('span', { className: 'leh-swap' }, 'auch möglich: ' + v.by.join(', ')) : null]);
    chances.forEach((c, k) => { if (!/^(NEF|RTH|ITH|RTW|KTW|NAW|LNA|OrgL|Tragehilfe)|Winde/.test(k)) { veh.push([el('b', {}, c + ' %'), ' ' + k]); chances.delete(k); } });
    const only = take(/nur (angefordert, )?wenn vorhanden|nur angefordert/);
    const pat = take(/Patient|Patienten/);
    const pris = take(/Gefangen/);
    const two = S.layout !== 'flow', cols = el('div', { className: 'leh-cols' + (two ? ' leh-two' : '') });
    const side = two ? el('div', { className: 'leh-side' }) : cols;
    const add = (x) => { if (x) side.append(x); };
    const left = S.vehicles && sec('Fahrzeuge', veh.concat(only.map((r) => [r.k])), 'leh-wide');
    if (left) cols.append(left);
    if (S.staff) add(sec('Personal und Mittel', staff.map((r) => {
      const k = r.k.replace(/^Benötigte Minimum /, '');
      return k === 'Dauer' || k === 'Pumpeneinsatz' ? [k + ': ', el('b', {}, r.v)] : k === r.k ? [k + ': ', el('b', {}, num(r.v))] : [el('b', {}, r.v), ' ' + k];
    }).concat(skilled)));
    if (S.patients && (pat.length || chances.size)) {
      const now = document.querySelectorAll('.mission_patient').length;
      const items = now ? [[el('b', {}, String(now)), ' aktuell']] : [];
      const get = (re) => { const i = pat.findIndex((r) => re.test(r.k)); return i < 0 ? null : pat.splice(i, 1)[0].v; };
      const max = get(/^Maximale Patienten/), min = get(/^Mindest/), spec = get(/^Fachrichtung/), tr = get(/transportiert/), first = get(/^Erstversorger/);
      if (max || min) items.push([el('b', {}, min && max && min !== max ? min + ' bis ' + max : max || min), ' möglich']);
      if (tr) items.push([el('b', {}, tr + ' %'), ' Transport ins Krankenhaus']);
      chances.forEach((v, k) => items.push([el('b', {}, v + ' %'), ' ' + k]));
      if (first) items.push([el('b', {}, first + ' %'), ' vom Ersthelfer voll behandelbar']);
      if (spec) items.push(['Fachrichtung: ' + spec]);
      pat.forEach((r) => items.push([r.k + ': ' + num(r.v)]));
      add(sec('Patienten', items));
    }
    if (S.prisoners) add(sec('Gefangene', pris.map((r) => [r.k.replace(/ an Gefangene$| Gefangene$/, '') + ': ', el('b', {}, num(r.v))])));
    add(sec('Ersatz', swap));
    const more = take(/^(Ausbreitungs|Folgeeins|Anschlusseins)/);
    if (S.require) add(sec('Voraussetzungen', need.map(val)));
    if (two && side.children.length) cols.append(side);
    const rowsOf = S.follow ? more.map((r) => { const l = links(r.cell, Math.max(1, +S.followMax || 30)); return tags(r.k.replace('Ausbreitungsmöglichkeiten', 'Ausbreitungen') + ':', ...(l.length ? l : [tag(r.v)])); }) : [];
    return el('details', { id: 'leh', open: S.open !== false }, head, cols, facts.length ? tags(...facts) : null, ...rowsOf);
  }

  fetch(link.getAttribute('href'), { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = read(doc);
    const h = doc.querySelector('h1, h3');
    const title = clean(h && h.textContent) || clean(info.getAttribute('data-mission-title'));
    if (!rows.length || (S.transport && /krankentransport/i.test(title + ' ' + (rows.find((r) => r.k === 'Einsatzart') || {}).v))) return;
    const box = build(rows, title);
    box.addEventListener('toggle', () => {
      if (box.open === (S.open !== false)) return;
      S.open = box.open;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
      saved.open = box.open;
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    });
    // Rechts über die freien Fahrzeuge. Stehen die Spalten untereinander, wäre das weit unten: dann über Meldungen und AAO
    const right = document.getElementById('col_right'), wide = window.matchMedia('(min-width:1200px)');
    const put = () => {
      if (S.pos !== 'top' && right && wide.matches) { right.prepend(box); return; }
      const at = document.querySelector('#lef-wrap, #missing_text');
      const aao = document.getElementById('patient_button_form') || document.getElementById('mission-aao-group');
      if (at) at.after(box); else if (aao) aao.before(box); else info.parentElement.after(box);
    };
    put();
    wide.addEventListener('change', put);
  }).catch((e) => console.warn('[Einsatzhelfer]', e));
})();
