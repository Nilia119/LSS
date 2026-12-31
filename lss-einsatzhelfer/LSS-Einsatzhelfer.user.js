// ==UserScript==
// @name         LSS Einsatzhelfer
// @namespace    lss-einsatzhelfer
// @version      0.1.0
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
    { "k": "swap", "t": "bool", "d": true, "l": "Erlaubte Ersatzfahrzeuge" },
    { "k": "staff", "t": "bool", "d": true, "l": "Personal, Wasser, Sonderlöschmittel und Pumpen" },
    { "k": "patients", "t": "bool", "d": true, "l": "Patienten" },
    { "k": "prisoners", "t": "bool", "d": true, "l": "Gefangene" },
    { "k": "reward", "t": "bool", "d": true, "l": "Credits, Einsatzart und POI" },
    { "k": "source", "t": "bool", "d": true, "l": "Welche Wache den Einsatz erzeugt hat" },
    { "k": "follow", "t": "bool", "d": true, "l": "Ausbreitung, Folge- und Anschlusseinsätze" },
    { "k": "require", "t": "bool", "d": false, "l": "Voraussetzungen (Zahl der Wachen und Erweiterungen)" },
    { "k": "sort", "t": "select", "d": "name", "l": "Fahrzeuge sortieren nach", "o": [["name", "Name"], ["count", "Anzahl"], ["game", "Reihenfolge des Spiels"]], "s": "Darstellung" },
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

  const style = document.createElement('style');
  style.textContent = `
  #leh{clear:both;margin:8px 0;padding:6px 10px;background:rgba(0,0,0,.25);border-radius:4px;font-size:13px}
  #leh summary{display:list-item;cursor:pointer}
  #leh .leh-cols{display:flex;flex-wrap:wrap;gap:6px 28px;margin-top:6px}
  #leh .leh-cols>div{max-width:100%}
  #leh .leh-wide{flex:1 1 320px}
  #leh h5{margin:0 0 3px;font-weight:700}
  #leh ul{list-style:none;margin:0;padding:0}
  #leh .leh-many{column-width:200px;column-gap:24px}
  #leh li{break-inside:avoid;line-height:1.5}
  #leh b{font-variant-numeric:tabular-nums}
  #leh .leh-p{opacity:.75}`;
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
    const a = [...cell.querySelectorAll('a[href]')].map((x) => [clean(x.textContent), x.getAttribute('href')]).filter((x) => /^\/(einsaetze|buildings)\//.test(x[1]));
    const seen = new Set(), res = el('span');
    const uniq = a.filter((x) => !seen.has(x[1]) && seen.add(x[1]));
    uniq.slice(0, max).forEach((x, i) => res.append(i ? ', ' : '', el('a', { href: x[1], target: '_blank' }, x[0])));
    if (uniq.length > max) res.append(' und ' + (uniq.length - max) + ' weitere');
    return uniq.length ? res : null;
  }

  function build(rows, title) {
    const used = new Set();
    const take = (re) => rows.filter((r) => !used.has(r) && re.test(r.k) && used.add(r));
    const sec = (head, items, cls) => (items.length ? el('div', { className: cls || '' }, el('h5', {}, head), el('ul', { className: items.length > 5 && cls ? 'leh-many' : '' }, ...items.map((i) => el('li', {}, ...[].concat(i))))) : null);
    const val = (r) => [el('b', {}, num(r.v)), ' ' + r.k];

    // Kopfzeile
    const credits = take(/^Credits/)[0], kind = take(/^Einsatzart/)[0], poi = take(/^POI/)[0], noPoi = take(/ohne POI/)[0], src = take(/^Generiert von/)[0];
    const need = take(/Voraussetzung|^(Min|Max)\. /).filter((r) => !/Pumpenleistung/.test(r.k) || (used.delete(r), false));
    const head = el('summary', {}, el('b', {}, title));
    const say = (...x) => head.append(' · ', ...x);
    if (S.reward) {
      if (kind) say(kind.v);
      if (poi) say('POI: ' + [...poi.cell.childNodes].map((n) => clean(n.textContent)).filter(Boolean).join(', ') + (noPoi ? ' (auch ohne POI)' : ''));
      if (credits) say('~ ' + num(credits.v) + ' Credits');
    }
    if (S.source && src) say('von ', links(src.cell, 1) || src.v);

    // Fahrzeuge: „Benötigte X“ mit „X Anforderungswahrscheinlichkeit“ zusammenlegen
    const chances = new Map(take(/ Anforderungswahrscheinlichkeit$/).map((r) => [r.k.replace(/ Anforderungswahrscheinlichkeit$/, ''), r.v]));
    const staff = take(/^Benötigte Minimum/).concat(take(/bedarf$|Pumpenleistung|abzupumpen|^Pumpeneinsatz|^Dauer/));
    let veh = take(/^Benötigte /).map((r) => ({ name: r.k.replace(/^Benötigte /, ''), n: r.v }));
    if (S.sort === 'name') veh.sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (S.sort === 'count') veh.sort((a, b) => (+b.n || 0) - (+a.n || 0) || a.name.localeCompare(b.name, 'de'));
    veh = veh.map((v) => {
      // Die Wahrscheinlichkeit nennt lange Namen verkürzt, z. B. „Schlauchwagen“ ohne die Klammer
      const key = chances.has(v.name) ? v.name : [...chances.keys()].find((k) => v.name.startsWith(k + ' ('));
      const c = chances.get(key);
      chances.delete(key);
      return [el('b', {}, num(v.n) + ' ×'), ' ' + v.name, S.chance && c && c !== '100' ? el('span', { className: 'leh-p' }, ' (' + c + ' %)') : null];
    });
    chances.forEach((c, k) => { if (!/^(NEF|RTH|ITH|RTW|KTW|NAW|LNA|OrgL|Tragehilfe)|Winde/.test(k)) { veh.push([el('b', {}, c + ' %'), ' ' + k]); chances.delete(k); } });
    const only = take(/nur (angefordert, )?wenn vorhanden|nur angefordert/);
    const swap = take(/ersetz/);
    const pat = take(/Patient|Patienten/);
    const pris = take(/Gefangen/);
    const cols = el('div', { className: 'leh-cols' });
    const add = (x) => { if (x) cols.append(x); };
    if (S.vehicles) add(sec('Fahrzeuge', veh.concat(only.map((r) => [r.k])), 'leh-wide'));
    if (S.staff) add(sec('Personal und Mittel', staff.map((r) => {
      const k = r.k.replace(/^Benötigte Minimum /, '');
      return k === 'Dauer' || k === 'Pumpeneinsatz' ? [k + ': ', el('b', {}, r.v)] : k === r.k ? [k + ': ', el('b', {}, num(r.v))] : [el('b', {}, r.v), ' ' + k];
    })));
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
    if (S.swap) add(sec('Ersatz', swap.map((r) => (r.v === 'Ja' ? [r.k] : [r.k.replace(/^Anzahl an (.+), welche durch (.+) ersetzt werden können$/, 'Bis zu ' + r.v + ' $1 durch $2')]))));
    const more = take(/^(Ausbreitungs|Folgeeins|Anschlusseins)/);
    if (S.follow) add(sec('Weitere Einsätze', more.map((r) => [r.k + ': ', links(r.cell, 6) || r.v])));
    if (S.require) add(sec('Voraussetzungen', need.map(val)));
    return el('details', { id: 'leh', open: S.open !== false }, head, cols);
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
    // Unter die Kopfzeile, über Meldungen und AAO
    const at = document.querySelector('#lef-wrap, #missing_text');
    const aao = document.getElementById('patient_button_form') || document.getElementById('mission-aao-group');
    if (at) at.after(box); else if (aao) aao.before(box); else info.parentElement.after(box);
  }).catch((e) => console.warn('[Einsatzhelfer]', e));
})();
