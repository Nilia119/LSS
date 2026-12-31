// ==UserScript==
// @name         LSS Einsatzhelfer
// @namespace    lss-einsatzhelfer
// @version      0.7.0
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
    { "k": "type", "t": "select", "d": "box", "l": "Typnummer der Einsatzart", "o": [["box", "im Kasten hinter dem Namen"], ["title", "oben hinter dem Einsatznamen des Spiels"], ["off", "nicht anzeigen"]] },
    { "k": "follow", "t": "bool", "d": true, "l": "Ausbreitung, Folge- und Anschlusseinsätze" },
    { "k": "require", "t": "bool", "d": false, "l": "Voraussetzungen (Zahl der Wachen und Erweiterungen)" },
    { "k": "sort", "t": "select", "d": "name", "l": "Fahrzeuge sortieren nach", "o": [["name", "Name"], ["org", "Organisation, darin nach Name"], ["count", "Anzahl, meiste zuerst"], ["chance", "Wahrscheinlichkeit, sichere zuerst"], ["game", "Reihenfolge des Spiels"]], "s": "Darstellung" },
    { "k": "layout", "t": "select", "d": "two", "l": "Aufteilung", "o": [["two", "zwei Spalten: links Fahrzeuge, rechts Personal, Patienten und der Rest"], ["flow", "alle Listen nebeneinander, soweit Platz ist"]] },
    { "k": "right", "t": "select", "d": "need", "l": "Bei zwei Spalten steht rechts", "o": [["need", "Personal, Patienten und Mittel (Credits und Ausbreitungen unten)"], ["facts", "Credits, Ausbreitungen und Folgeeinsätze (Personal und Patienten unten)"]] },
    { "k": "pos", "t": "select", "d": "right", "l": "Platz im Einsatzfenster", "o": [["right", "rechts über den Fahrzeugen"], ["top", "über den AAO"]], "h": "Auf schmalen Bildschirmen steht er immer über den AAO." },
    { "k": "color", "t": "color", "d": "#c0392b", "l": "Farbe des Kastens" },
    { "k": "followMax", "t": "num", "d": 30, "l": "Höchstens so viele Ausbreitungen zeigen" },
    { "k": "transport", "t": "bool", "d": true, "l": "Bei Krankentransporten ausblenden" },
    { "k": "days", "t": "num", "d": 1, "l": "Angaben je Einsatzart merken, so viele Tage", "s": "Laden", "h": "Danach steht der gemerkte Stand sofort da und wird im Hintergrund geprüft. 0 = jedes Mal neu laden." },
    { "k": "state", "t": "bool", "d": true, "l": "Symbol, ob die Angaben gemerkt oder frisch geladen sind (Klick lädt neu)" }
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
  #leh .leh-st{float:right;margin:2px 0 0 8px;padding:3px 9px;border:0;border-radius:10px;background:rgba(0,0,0,.6);font-size:13px;line-height:1}
  #leh .leh-st .glyphicon{top:1px;color:#5fe07a}#leh .leh-st.pruef .glyphicon{color:#ffd23f}#leh .leh-st.neu .glyphicon{color:#6cc4ff}#leh .leh-st.fehler .glyphicon{color:#ff9a8f}
  #leh summary small{color:inherit;opacity:.85;font-size:13px}
  #leh a{color:inherit;text-decoration:underline}
  #leh-type{margin-left:8px;color:inherit;opacity:.75;font-size:16px;font-weight:400;white-space:nowrap}
  #leh-type::after{content:attr(data-t)}
  #leh #leh-type{margin-left:4px;font-size:13px}
  #leh .leh-cols{display:flex;flex-wrap:wrap;gap:8px 30px;margin-top:6px}
  #leh .leh-cols>div{max-width:100%}
  #leh .leh-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));align-items:start}
  #leh .leh-two .leh-tags:first-child{margin-top:0}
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
  #leh li.leh-org{margin-top:5px;padding-left:0!important;text-indent:0!important;font-size:12px;font-weight:700;opacity:.85;border-bottom:1px solid;break-after:avoid}#leh li.leh-org:first-child{margin-top:0}
  #leh .leh-long{display:inline;text-indent:0}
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
    doc.querySelectorAll('.col-md-4 table').forEach((t) => {
      // 0 Voraussetzungen, 1 Fahrzeuge und Personal, 2 Weiteres. Nach der Überschrift, weil Tabellen fehlen können
      const title = clean((t.querySelector('th') || {}).textContent), kind = /^Belohnung/.test(title) ? 0 : /^Benötigte Fahrzeuge/.test(title) ? 1 : 2;
      t.querySelectorAll('tr').forEach((r) => {
        if (r.cells.length !== 2 || r.querySelector('th')) return;
        const cell = r.cells[1], row = { k: clean(r.cells[0].textContent), v: clean(cell.textContent), t: kind };
        const a = [...cell.querySelectorAll('a[href]')].map((x) => [clean(x.textContent), x.getAttribute('href')]).filter((x) => /^\/(einsaetze|buildings)\//.test(x[1]));
        if (a.length) row.a = a;
        if (/^POI/.test(row.k)) row.v = [...cell.childNodes].map((n) => clean(n.textContent)).filter(Boolean).join(', ');
        out.push(row);
      });
    });
    return out;
  }
  function links(row, max) {
    const seen = new Set();
    const uniq = (row.a || []).filter((x) => !seen.has(x[1]) && seen.add(x[1]));
    const res = uniq.slice(0, max).map((x) => el('a', { href: x[1], target: '_blank' }, x[0]));
    if (uniq.length > max) res.push(tag('+' + (uniq.length - max) + ' weitere'));
    return res;
  }
  // Organisation nach der Bezeichnung auf der Hilfeseite. Was nirgends passt, gehört zur Feuerwehr.
  const ORGS = [
    ['Feuerwehr', null],
    ['Rettungsdienst und SEG', /^(RTW|KTW|NAW|NEF|RTH|ITH|LNA|OrgL|KdoW|GW-San|GW-Bt|Bt-|Tragehilfe|Rettungshunde|Hubschrauber mit Winde)|TeSi|\(SEG\)/],
    ['Polizei', /polizei|streifenwagen|FuStW|diensthund|Außenlast|^(DHuFüKW|FüKW|GefKw|GruKw|leBefKw|LauKw|MEK|SEK|Reiterstaffel|Wasserwerfer)/i],
    ['THW', /THW|FGr|^(GKW|MTW-TZ|MTW-OV|MzGW|BRmG|LKW|MLW|FüKomKW|FmKW|Anh FüLa|Anh DLE|Anhänger Drucklufterzeugung|Schmutzwasserpumpe|NEA|Mobilkr[aä]n)/],
    ['Berg-, Wasser- und Seenotrettung', /Bergrettung|Seenot|Wasserrettung|^(ATV|Boot|MZB|GW-Taucher|Schneefahrzeug)/]
  ];
  // von hinten, weil dort die genaueren Muster stehen: „FüKW (THW)“ ist THW und nicht Polizei
  const orgOf = (name) => { for (let i = ORGS.length - 1; i > 0; i--) if (ORGS[i][1].test(name)) return i; return 0; };
  const tag = (t) => el('span', { className: 'leh-tag' }, t);
  const tags = (...x) => el('div', { className: 'leh-tags' }, ...x);

  function build(rows, title) {
    const used = new Set();
    const take = (re) => rows.filter((r) => !used.has(r) && re.test(r.k) && used.add(r));
    const sec = (head, items, cls) => (items.length ? el('div', { className: cls || '' }, el('h5', {}, head), el('ul', { className: items.length > 5 && cls && S.layout === 'flow' ? 'leh-many' : '' }, ...items.map((i) => (i.org ? el('li', { className: 'leh-org' }, i.org) : el('li', {}, ...[].concat(i)))))) : null);
    const val = (r) => [el('b', {}, num(r.v)), ' ' + r.k];

    // Kopfzeile
    const credits = take(/^Credits/)[0], kind = take(/^Einsatzart/)[0], poi = take(/^POI/)[0], noPoi = take(/ohne POI/)[0], src = take(/^Generiert von/)[0];
    // In der ersten Tabelle meint „Benötigte X“ Wachen und Erweiterungen, keine Fahrzeuge
    const need = rows.filter((r) => r.t === 0 && !used.has(r) && used.add(r)).concat(take(/Voraussetzung|^(Min|Max)\. /)).filter((r) => !/Pumpenleistung/.test(r.k) || (used.delete(r), false));
    const from = S.source && src ? links(src, 1) : [];
    const head = el('summary', {}, title, S.source && src ? el('small', {}, ' von ', ...(from.length ? from : [src.v])) : null);
    const facts = [];
    if (S.reward) {
      if (credits) facts.push(tag('~ ' + num(credits.v) + ' Credits'));
      if (kind) facts.push(tag(kind.v));
      if (poi) facts.push(tag('POI: ' + poi.v + (noPoi ? ' (auch ohne POI)' : '')));
    }

    // Fahrzeuge: „Benötigte X“ mit „X Anforderungswahrscheinlichkeit“ zusammenlegen
    const chances = new Map(take(/ Anforderungswahrscheinlichkeit$/).map((r) => [r.k.replace(/ Anforderungswahrscheinlichkeit$/, ''), r.v]));
    const staff = take(/^Benötigte Minimum/).concat(take(/bedarf$|Pumpenleistung|abzupumpen|^Pumpeneinsatz|^Dauer|^Betroffene$|personal für |Personalanzahl/));
    const skilled = take(/^Benötigtes Personal mit Ausbildung/).flatMap((r) => r.v.split(/,\s*(?=\d)/)).map((x) => { const m = x.match(/^(\d+)\s*x\s*(.+)$/); return m ? [el('b', {}, m[1]), ' ' + m[2] + ' (Ausbildung)'] : [x]; });
    const only = take(/nur (angefordert, )?wenn vorhanden|nur angefordert/);
    // Einige Fahrzeuge stehen ohne „Benötigte“ da, z. B. „Anhänger Drucklufterzeugung“
    let veh = take(/^Benötigte /).concat(rows.filter((r) => r.t === 1 && !used.has(r) && !/ersetz/.test(r.k) && used.add(r))).map((r) => ({ name: r.k.replace(/^Benötigte /, ''), n: r.v }));
    // „1 pro 250 Betroffene und Einsatzkräfte“ ist keine Stückzahl und gehört zu den Mitteln
    const gear = S.staff ? veh.filter((v) => !/^[\d.]+$/.test(v.n)) : [];
    veh = veh.filter((v) => !gear.includes(v));
    // Wahrscheinlichkeit und Ersatz nennen Fahrzeuge kürzer: „Dekon P“, „Drehleiter“, „LF“, „Schlauchwagen“ ohne die Klammer
    const plain = (t) => t.toLowerCase().replace(/^lf$/, 'löschfahrzeuge').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' ');
    const means = (name, short) => { const a = plain(name), b = plain(short); return a.startsWith(b) && /^(e|n|en|er|s)?( \((?!dienst).*| mit .*)?$/.test(a.slice(b.length)); };
    const find = (short) => veh.find((v) => v.name === short) || veh.find((v) => means(v.name, short));
    [...chances].forEach(([k, c]) => { const v = find(k); if (v) { v.c = c; chances.delete(k); } });
    const byName = (a, b) => a.name.localeCompare(b.name, 'de');
    if (S.sort === 'name' || S.sort === 'org') veh.sort(byName);
    if (S.sort === 'count') veh.sort((a, b) => (+b.n || 0) - (+a.n || 0) || byName(a, b));
    if (S.sort === 'chance') veh.sort((a, b) => (+(b.c || 100)) - (+(a.c || 100)) || byName(a, b));
    // Ersatz: „A kann B ersetzen“ und „Anzahl an B, welche durch A ersetzt werden können“
    const swap = [];
    take(/ersetz/).forEach((r) => {
      const m = r.k.match(/^Anzahl an (.+), welche durch (.+) ersetzt werden können$/), k = r.k.match(/^(.+) (?:kann|können) (.+) ersetzen$/);
      const of = m ? m[1] : k && k[2], by = m ? 'bis zu ' + num(r.v) + ' ' + m[2] : k && k[1];
      if (S.swapAs === 'off' || (k && r.v !== 'Ja')) return;
      const hit = S.swapAs === 'line' && of && (find(of));
      if (hit) (hit.by = hit.by || []).push(by); else swap.push(of ? [el('b', {}, of), ': auch ' + by] : [r.k + ': ' + r.v]);
    });
    const names = new Map();   // fertige Zeile -> Bezeichnung
    const line = (name, x) => { names.set(x, name); return x; };
    veh = veh.map((v) => line(v.name, [el('b', { className: 'leh-n' + (/^[\d.]+$/.test(v.n) ? '' : ' leh-long') }, num(v.n)), v.name, S.chance && v.c && v.c !== '100' ? el('span', { className: 'leh-p' }, v.c + ' %') : null,
      v.by ? el('span', { className: 'leh-swap' }, 'auch möglich: ' + v.by.join(', ')) : null]));
    chances.forEach((c, k) => { if (!/^(NEF|RTH|ITH|RTW|KTW|NAW|LNA|OrgL|Tragehilfe)|Winde/.test(k)) { veh.push(line(k, [el('b', {}, c + ' %'), ' ' + k])); chances.delete(k); } });
    const pat = take(/Patient|Patienten/);
    const pris = take(/Gefangen/);
    const grouped = (l) => (S.sort !== 'org' ? l : ORGS.flatMap(([org], i) => { const x = l.filter((v) => orgOf(names.get(v)) === i); return x.length ? [{ org }, ...x] : []; }));
    const two = S.layout !== 'flow', cols = el('div', { className: 'leh-cols' + (two ? ' leh-two' : '') });
    const side = two ? el('div', { className: 'leh-side' }) : cols;
    const add = (x) => { if (x) side.append(x); };
    const left = S.vehicles && sec('Fahrzeuge', grouped(veh.concat(only.map((r) => line(r.k, [r.k])))), 'leh-wide');
    if (left) cols.append(left);
    if (S.staff) add(sec('Personal und Mittel', staff.map((r) => {
      const k = r.k.replace(/^Benötigte Minimum /, '');
      return k === 'Dauer' || k === 'Pumpeneinsatz' ? [k + ': ', el('b', {}, r.v)] : k === r.k ? [k + ': ', el('b', {}, num(r.v))] : [el('b', {}, r.v), ' ' + k];
    }).concat(skilled, gear.map((v) => [v.name + ': ', el('b', {}, v.n)]))));
    if (S.patients && (pat.length || chances.size)) {
      const items = [];
      const get = (re) => { const i = pat.findIndex((r) => re.test(r.k)); return i < 0 ? null : pat.splice(i, 1)[0].v; };
      const max = get(/^Maximale Patienten/), min = get(/^Mindest/), spec = get(/^Fachrichtung/), tr = get(/transportiert/), first = get(/^Erstversorger/);
      if (max || min) items.push([el('b', {}, min && max && min !== max ? min + ' bis ' + max : max || min), ' möglich']);
      if (tr) items.push([el('b', {}, tr + ' %'), ' Transport ins Krankenhaus']);
      // Die Angaben bauen aufeinander auf: NEF nur bei Transport, RTH/ITH nur bei NEF. Dahinter steht, was wirklich herauskommt.
      const base = tr ? +tr : 100, nef = chances.has('NEF') ? +chances.get('NEF') : 100;
      const real = (v, k) => (k === 'NEF' ? v * base / 100 : /^(RTH|ITH)/.test(k) ? v * nef * base / 1e4 : +v);
      const pct = (x) => (x > 0 && x < 0.1 ? 'unter 0,1' : (Number.isInteger(x) ? '' : '~') + (Math.round(x * 10 + 1e-9) / 10).toLocaleString('de-DE')) + ' %';
      chances.forEach((v, k) => { const x = Math.round(real(+v, k) * 1e4) / 1e4; items.push([el('b', {}, v + ' %'), ' ' + k, x !== +v ? el('span', { className: 'leh-p', title: 'Tatsächliche Wahrscheinlichkeit je Patient' }, pct(x)) : null].filter(Boolean)); });
      // Summe über alle Patienten: vorhandene, sonst die Höchstzahl
      const now = document.querySelectorAll('.mission_patient').length, count = now || +max || +min || 0;
      const sum = [...(tr ? [['Transport', base]] : []), ...[...chances].filter(([k]) => /^(NEF|RTH|ITH)/.test(k)).sort((a, b) => /^NEF/.test(b[0]) - /^NEF/.test(a[0])).map(([k, v]) => [k, real(+v, k)])];
      if (count > 1 && sum.length) items.push(['Summe: ', el('b', {}, sum.map((x) => Math.round(count * x[1] / 100 + 1e-9).toLocaleString('de-DE')).join(' / ')), el('small', {}, ' ' + sum.map((x) => x[0]).join(' / ') + ' bei ' + count.toLocaleString('de-DE') + (now ? '' : ' möglichen') + ' Patienten')]);
      if (first) items.push([el('b', {}, first + ' %'), ' vom Ersthelfer voll behandelbar']);
      if (spec) items.push(['Fachrichtung: ' + spec]);
      pat.forEach((r) => items.push([r.k + ': ' + num(r.v)]));
      add(sec('Patienten', items));
    }
    if (S.prisoners) add(sec('Gefangene', pris.map((r) => [r.k.replace(/ an Gefangene$| Gefangene$/, '') + ': ', el('b', {}, num(r.v))])));
    add(sec('Ersatz', swap));
    const more = take(/^(Ausbreitungs|Folgeeins|Anschlusseins)/);
    if (S.require) add(sec('Voraussetzungen', need.map(val)));
    const rest = S.reward ? rows.filter((r) => !used.has(r) && !/^Einsatzvarianten/.test(r.k)).map((r) => tag(r.k + (r.v === 'Ja' ? '' : ': ' + r.v))) : [];
    const rowsOf = S.follow ? more.map((r) => { const l = links(r, Math.max(1, +S.followMax || 30)); return tags(r.k.replace('Ausbreitungsmöglichkeiten', 'Ausbreitungen') + ':', ...(l.length ? l : [tag(r.v)])); }) : [];
    const foot = [facts.length || rest.length ? tags(...facts, ...rest) : null, ...rowsOf].filter(Boolean);
    let below = foot;
    if (two && S.right === 'facts') {
      if (foot.length) cols.append(el('div', {}, ...foot));
      side.className = 'leh-cols leh-below';
      below = side.children.length ? [side] : [];
    } else if (two && side.children.length) cols.append(side);
    return el('details', { id: 'leh', open: S.open !== false }, head, cols, ...below);
  }

  /* ---------- Laden und Merken ----------
   * Gemerkt wird je Einsatzart. Zum einzelnen Einsatz gehören nur die erzeugende Wache und die genaue Personalzahl,
   * die kommen bei bekannten Einsatzarten von der Seite selbst bzw. werden im Hintergrund nachgeladen. */
  const url = new URL(link.getAttribute('href'), location.origin), ownRow = /^(Generiert von|Benötigte Minimum )/;
  const key = new URL(url);
  key.searchParams.delete('mission_id');
  const DAYS = Math.max(0, +S.days || 0), CACHE = 'lssEinsatzhelfer.v1';
  const store = () => (DAYS && window.caches ? caches.open(CACHE).catch(() => null) : Promise.resolve(null));
  const recall = () => store().then((c) => c && c.match(key.href)).then((x) => x && x.json()).then((x) => (x && Array.isArray(x.rows) && x.rows.some((r) => r.t != null) ? x : null)).catch(() => null);
  const remember = (d) => store().then((c) => c && c.put(key.href, new Response(JSON.stringify(d)))).catch(() => {});
  const load = () => fetch(url, { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html'), h = doc.querySelector('h1, h3'), rows = read(doc);
    if (!rows.length) throw new Error('Hilfeseite ohne Angaben');
    return { at: Date.now(), title: clean(h && h.textContent) || clean(info.getAttribute('data-mission-title')), rows };
  });
  const same = (a, b) => { const f = (d) => JSON.stringify([d.title, d.rows.filter((r) => !ownRow.test(r.k))]); return f(a) === f(b); };
  // Gemerkte Angaben auf diesen Einsatz umschreiben. full = nichts mehr nachzuladen
  async function adapt(d) {
    const id = info.getAttribute('data-generating-building-id');
    let b = null, full = true;
    if (id && S.source) {
      b = window.__lssData && window.__lssData.building ? await window.__lssData.building(id).catch(() => null) : null;
      if (!b) full = false;
    }
    const rows = d.rows.filter((r) => !/^Generiert von/.test(r.k)).map((r) => (/^Benötigte Minimum /.test(r.k) ? (S.staff && (full = false), { k: r.k, v: '…' }) : r));
    if (b) rows.push({ k: 'Generiert von', v: b.caption, a: [[b.caption, '/buildings/' + id]] });
    return { d: { at: d.at, title: d.title, rows }, full };
  }

  // „326“, mit Variante wie in den Spieldaten: „689/abd“ oder „695-0“
  const M = info.dataset, TYPE = (M.missionType || '') + (M.overlayIndex ? '-' + M.overlayIndex : '') + (M.additiveOverlays ? '/' + M.additiveOverlays : '');
  // Der Text kommt aus dem CSS, damit er beim Auslesen des Einsatznamens nicht mitgelesen wird
  const typeTag = () => {
    const t = el('small', { id: 'leh-type', title: 'Nummer der Einsatzart' + (TYPE !== M.missionType ? ' mit Variante' : '') });
    t.dataset.t = 'Typ ' + TYPE;
    return t;
  };
  const h1 = document.getElementById('missionH1');
  if (S.type === 'title' && M.missionType && h1) {
    const name = [...h1.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).pop();
    if (name) name.after(typeTag()); else h1.append(typeTag());
  }

  const STATE = { ok: ['ok-circle', 'Gemerkte Angaben, zuletzt geprüft '], pruef: ['refresh', 'Gemerkte Angaben, werden gerade geprüft. Zuletzt geprüft '], neu: ['cloud-download', 'Neu aus dem Spiel geladen '], fehler: ['alert', 'Prüfen fehlgeschlagen, gemerkte Angaben von '] };
  const right = document.getElementById('col_right'), wide = window.matchMedia('(min-width:1200px)');
  let box = null;
  // Rechts über die freien Fahrzeuge. Stehen die Spalten untereinander, wäre das weit unten: dann über Meldungen und AAO
  function put() {
    if (!box) return;
    if (S.pos !== 'top' && right && wide.matches) { right.prepend(box); return; }
    const at = document.querySelector('#lef-wrap, #missing_text');
    const aao = document.getElementById('patient_button_form') || document.getElementById('mission-aao-group');
    if (at) at.after(box); else if (aao) aao.before(box); else info.parentElement.after(box);
  }
  function mark(st, at) {
    const head = box && box.querySelector('summary');
    if (!head || !S.state) return;
    const old = head.querySelector('.leh-st'), when = new Date(at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const text = STATE[st][1] + 'am ' + when.replace(', ', ' um ') + ' Uhr. Klick lädt neu.';
    const b = el('button', { type: 'button', className: 'leh-st ' + st, title: text.replace('von am', 'vom') }, el('span', { className: 'glyphicon glyphicon-' + STATE[st][0] }));
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', (e) => { e.preventDefault(); if (st !== 'pruef') update(cur, true); });
    if (old) old.replaceWith(b); else head.prepend(b);   // vor dem Text, sonst rutscht es bei langen Namen in die nächste Zeile
  }
  let cur = null;   // was gerade gezeigt wird
  function show(d, st) {
    cur = d;
    if (S.transport && /krankentransport/i.test(d.title + ' ' + (d.rows.find((r) => r.k === 'Einsatzart') || {}).v)) { if (box) box.remove(); box = null; return; }
    const next = build(d.rows, d.title);
    next.addEventListener('toggle', () => {
      if (next.open === (S.open !== false)) return;
      S.open = next.open;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
      saved.open = next.open;
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    });
    if (box) { box.replaceWith(next); box = next; } else { box = next; put(); }
    if (S.type === 'box' && M.missionType) box.querySelector('summary').firstChild.after(' ', typeTag());
    mark(st, d.at);
  }
  // Frisch laden. old = gemerkter Stand, der bis dahin stehen bleibt
  function update(old, click) {
    if (old) mark('pruef', old.at);
    return load().then((d) => { remember(d); show(d, old && !click && same(old, d) ? 'ok' : 'neu'); })
      .catch((e) => { if (!old) throw e; mark('fehler', old.at); });
  }
  recall().then(async (d) => {
    wide.addEventListener('change', put);
    if (!d) return update(null);
    const a = await adapt(d);
    show(a.d, 'ok');
    return a.full && Date.now() - d.at < DAYS * 864e5 ? null : update(a.d);
  }).catch((e) => console.warn('[Einsatzhelfer]', e));
})();
