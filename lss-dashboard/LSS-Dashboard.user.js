// ==UserScript==
// @name         LSS Dashboard
// @namespace    lss-dashboard
// @version      0.1.1
// @description  Überblick über alles, was dir gehört: Zahl der Gebäude und Fahrzeuge, Personal, Wasser und Schaummittel, Fahrzeuge nach Typ und Status und der Ausbau aller Gebäude. Mit Listen zum Anklicken.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const LSZ_MENU_VISIBLE = true;
  const STORE_KEY = 'lssDashboard.v1';
  if (window.__lssDashboard || window.top !== window || location.pathname !== '/') return;
  const DEFAULTS = { theme: 'dark' };
  const S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const TYPES = { 0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus', 5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW-Bundesschule', 11: 'Bereitschaftspolizei', 12: 'Schnelleinsatzgruppe (SEG)', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum', 15: 'Wasserrettung', 16: 'Verbandszellen', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)', 20: 'Rettungswache (Kleinwache)', 21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel', 25: 'Bergrettungswache', 26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)', 29: 'Autobahnpolizei' };
  // Wasser und Sonderlöschmittel in Litern ab Werk, nach Fahrzeugtyp. Bei umgerüsteten Fahrzeugen nennt das Spiel die eigene Menge.
  const TANKS = { 0: [2000, 150], 1: [1200, 150], 6: [600, 150], 7: [1600, 150], 8: [600, 150], 9: [0, 150], 17: [2000, 150], 18: [3000, 150], 19: [800, 150], 20: [1800, 150], 21: [2400, 150], 22: [2400, 750], 23: [4500, 750], 24: [4000, 150], 25: [4000, 750], 26: [1800, 150], 30: [1600, 150], 37: [500, 150], 75: [12000, 1500], 84: [5000, 3000], 87: [4000, 500], 88: [500, 150], 89: [1000, 150], 90: [1000, 150], 96: [1000, 0], 107: [2000, 150], 117: [10000, 0], 118: [10000, 0], 119: [8000, 0], 120: [20000, 0], 121: [10000, 1500], 163: [1460, 150], 166: [4000, 1000], 167: [3500, 5000], 168: [0, 250], 169: [0, 10000], 170: [3000, 5000], 187: [3000, 150], 188: [5000, 500], 189: [10000, 1000], 190: [500, 50], 191: [500, 50] };
  const tank = (v, i) => (i ? v.custom_foam_amount : v.custom_water_amount) || (TANKS[v.vehicle_type] || [0, 0])[i];
  const FMS = { 1: 'Frei auf Funk', 2: 'Frei auf Wache', 3: 'Einsatz übernommen', 4: 'Am Einsatzort', 5: 'Sprechwunsch', 6: 'Außer Dienst', 7: 'Patient oder Gefangener an Bord', 8: 'Am Zielort', 9: 'Wartet auf Abholung' };
  const num = new Intl.NumberFormat('de-DE');
  const byName = (a, b) => a.localeCompare(b, 'de', { numeric: true });
  const D = window.__lssData;
  const getJson = (u, force) => (D ? D.get(u, { force: !!force }) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
  const vName = (id) => (D && D.typeName ? D.typeName(id) : 'Typ ' + id);
  const bName = (k) => { const t = parseInt(k, 10); return (TYPES[t] || 'Gebäudeart ' + t) + (/k$/.test(k) && !/Klein/.test(TYPES[t]) ? ' (Kleinwache)' : ''); };
  const bKey = (b) => b.building_type + (b.small_building ? 'k' : '');
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value' || k === 'selected') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter((k) => k != null && k !== false));
    return el;
  }

  let B = [], V = [], byId = {};
  const view = { tab: 'summe', ls: '', q: '', vt: null, vs: null, bt: null, ext: null, how: null, all: {} };
  async function load(force) {
    [B, V] = await Promise.all([getJson('/api/buildings', force), getJson('/api/vehicles', force)]);
    byId = {};
    B.forEach((b) => { byId[b.id] = b; });
  }
  const inLs = (b) => !view.ls || (b && (String(b.leitstelle_building_id) === view.ls || String(b.id) === view.ls));
  const count = (list, key) => { const m = new Map(); list.forEach((x) => { const k = key(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };

  const CSS = `
  .ldb{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in:#14161a;--acc:#d9534f;--bar:#338ced;--ok:#6fcf73;--warn:#e0b040;--btn:#33383f;--link:#7ab8ff}
  .ldb.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#ddd;--in:#fff;--acc:#c9302c;--bar:#257de0;--ok:#2a7d2a;--warn:#8a6100;--btn:#f0f0f0;--link:#1f5fa8}
  #ldb-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #ldb-box{background:var(--bg);color:var(--fg);width:min(1280px,98vw);height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #ldb-box *{box-sizing:border-box}
  #ldb-box header{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line)}
  #ldb-box h3{margin:0;font-size:16px;flex:1;color:var(--fg)}#ldb-box h4{margin:0 0 8px;font-size:14px;color:var(--fg)}
  #ldb-box .muted{color:var(--fg2)}#ldb-box a{color:var(--link)}
  #ldb-box select,#ldb-box input{background:var(--in);color:var(--fg);border:1px solid var(--line);border-radius:3px;padding:4px 6px;font:inherit;max-width:240px}
  .ldb-btn{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:4px;padding:4px 12px}
  #ldb-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 14px;background:var(--bg2);border-bottom:1px solid var(--line)}
  #ldb-tabs button{border:0;background:none;color:var(--fg2);padding:8px 12px;border-bottom:2px solid transparent}
  #ldb-tabs button[aria-selected=true]{color:var(--fg);font-weight:600;border-bottom-color:var(--acc)}
  #ldb-main{flex:1;min-height:0;display:flex}
  .ldb-pane{flex:1;overflow:auto;padding:12px 14px;min-width:0}.ldb-pane+.ldb-pane{border-left:1px solid var(--line)}
  .ldb-side{flex:0 0 34%}
  .ldb-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px}
  .ldb-tile{background:var(--bg2);border:1px solid var(--line);border-radius:6px;padding:10px 12px}
  .ldb-tile b{display:block;font-size:24px;line-height:1.2;font-weight:600}
  .ldb-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:24px}
  .ldb-row{display:grid;grid-template-columns:190px 1fr;gap:10px;align-items:center;width:100%;border:0;background:none;color:var(--fg);padding:3px 4px;text-align:left;border-radius:3px}
  .ldb-row:hover,.ldb-row:focus-visible{background:var(--bg3)}
  .ldb-row>span:first-child{overflow-wrap:anywhere;line-height:1.2}
  .ldb-bar{display:flex;align-items:center;gap:6px;padding-right:48px}
  .ldb-bar i{display:block;height:14px;min-width:2px;background:var(--bar);border-radius:0 4px 4px 0;flex:none}
  .ldb-bar span{font-variant-numeric:tabular-nums;margin-right:-48px}
  #ldb-box table{width:100%;border-collapse:collapse}
  #ldb-box th{position:sticky;top:-12px;background:var(--bg2);z-index:1}
  #ldb-box td{background:none}
  #ldb-box td,#ldb-box th{padding:4px 8px;border-bottom:1px solid var(--line);text-align:left;color:var(--fg);vertical-align:middle}
  #ldb-box .r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}#ldb-box .c{text-align:center}
  .ldb-n{border:1px solid transparent;background:none;color:var(--link);border-radius:4px;padding:1px 8px;font-variant-numeric:tabular-nums}
  .ldb-n:hover{border-color:var(--line);background:var(--bg3)}.ldb-n[aria-pressed=true]{background:var(--acc);color:#fff}
  .ldb-type{display:flex;justify-content:space-between;gap:8px;width:100%;border:0;border-bottom:1px solid var(--line);background:none;color:var(--fg);padding:6px 8px;text-align:left}
  .ldb-type:hover,.ldb-type[aria-pressed=true]{background:var(--bg3)}.ldb-type[aria-pressed=true]{box-shadow:inset 3px 0 var(--acc)}
  #ldb-box .building_list_fms_5{animation:none!important;background:#f00 none!important;color:#fff!important}
  @media(max-width:760px){#ldb-main{flex-direction:column}.ldb-side{flex:1}.ldb-pane+.ldb-pane{border-left:0;border-top:1px solid var(--line)}.ldb-row{grid-template-columns:130px 1fr}}`;

  function close() { const o = document.getElementById('ldb-overlay'); if (o) o.remove(); document.removeEventListener('keydown', esc, true); }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function open() {
    close();
    if (!document.getElementById('ldb-style')) document.head.append(h('style', { id: 'ldb-style' }, CSS));
    document.body.append(h('div', { id: 'ldb-overlay', class: 'ldb' + (S.theme === 'light' ? ' light' : ''), onmousedown: (e) => { if (e.target.id === 'ldb-overlay') close(); } },
      h('div', { id: 'ldb-box', role: 'dialog', 'aria-label': 'Dashboard' }, h('div', { class: 'ldb-pane' }, 'Gebäude und Fahrzeuge werden geladen …'))));
    document.addEventListener('keydown', esc, true);
    load(true).then(render).catch((e) => { const p = document.querySelector('#ldb-box .ldb-pane'); if (p) p.textContent = 'Daten konnten nicht geladen werden (' + e.message + ').'; });
  }
  const TABS = [['summe', 'Zusammenfassung'], ['status', 'Fahrzeuge nach Status'], ['bau', 'Gebäude und Erweiterungen']];
  function render() {
    const box = document.getElementById('ldb-box');
    if (!box) return;
    const old = [...box.querySelectorAll('.ldb-pane')].map((p) => p.scrollTop), same = box.dataset.tab === view.tab;
    const set = (o) => { Object.assign(view, o); render(); };
    const centers = B.filter((b) => b.building_type === 7).sort((a, b) => byName(a.caption, b.caption));
    const q = view.tab === 'summe' ? null : h('input', { type: 'search', placeholder: view.tab === 'status' ? 'Fahrzeugtyp suchen' : 'Gebäudeart suchen', value: view.q, oninput: (e) => { view.q = e.target.value; drawMain(); } });
    const main = h('div', { id: 'ldb-main' });
    function drawMain() { main.replaceChildren(...(view.tab === 'summe' ? drawSum() : view.tab === 'status' ? drawStatus() : drawBuildings())); }
    drawMain();
    box.dataset.tab = view.tab;
    box.replaceChildren(
      h('header', {}, h('h3', {}, 'Dashboard'), q || '', centers.length > 1 ? h('select', { title: 'Leitstelle', onchange: (e) => set({ ls: e.target.value }) }, h('option', { value: '' }, 'Alle Leitstellen'), centers.map((c) => h('option', { value: String(c.id), selected: view.ls === String(c.id) }, c.caption))) : '',
        h('button', { class: 'ldb-btn', onclick: () => load(true).then(render) }, 'Neu laden'), h('button', { class: 'ldb-btn', 'aria-label': 'Schließen', onclick: close }, '×')),
      h('div', { id: 'ldb-tabs', role: 'tablist' }, TABS.map(([k, l]) => h('button', { role: 'tab', 'aria-selected': String(view.tab === k), onclick: () => set({ tab: k, q: '' }) }, l))),
      main);
    if (same) box.querySelectorAll('.ldb-pane').forEach((p, i) => { p.scrollTop = old[i] || 0; });
  }

  /* ---------- Zusammenfassung ---------- */
  function chart(id, title, map, name, click) {
    const rows = [...map].map(([k, n]) => [k, n, name(k)]).sort((a, b) => b[1] - a[1] || byName(a[2], b[2]));
    const max = rows.length ? rows[0][1] : 1, sum = rows.reduce((a, r) => a + r[1], 0);
    const show = view.all[id] ? rows : rows.slice(0, 15), rest = rows.length - show.length;
    return h('section', {}, h('h4', {}, title),
      show.map(([k, n, l]) => h('button', { class: 'ldb-row', title: l + ': ' + num.format(n) + ' (' + (n / sum * 100).toFixed(1).replace('.', ',') + ' %)', onclick: () => click(k) }, h('span', {}, l), h('span', { class: 'ldb-bar' }, h('i', { style: 'width:' + (n / max * 100) + '%' }), h('span', {}, num.format(n))))),
      rest || view.all[id] ? h('button', { class: 'ldb-btn', style: 'margin-top:8px', onclick: () => { view.all[id] = !view.all[id]; render(); } }, rest ? 'Weitere ' + rest + ' anzeigen' : 'Weniger anzeigen') : null);
  }
  function drawSum() {
    const bs = B.filter(inLs), vs = V.filter((v) => inLs(byId[v.building_id]));
    const sum = (l, k) => l.reduce((a, x) => a + (x[k] || 0), 0);
    const work = bs.reduce((a, b) => a + (b.extensions || []).filter((e) => e.available === false).length, 0);
    const tile = (l, v, sub) => h('div', { class: 'ldb-tile' }, h('span', { class: 'muted' }, l), h('b', {}, v), h('span', { class: 'muted' }, sub || ''));
    return [h('div', { class: 'ldb-pane' },
      h('div', { class: 'ldb-tiles' }, tile('Gebäude', num.format(bs.length), work ? work + ' Erweiterungen im Bau' : ''), tile('Fahrzeuge', num.format(vs.length), num.format(vs.filter((v) => v.fms_real === 6).length) + ' außer Dienst'),
        tile('Personal', num.format(sum(bs, 'personal_count')), num.format(sum(vs, 'assigned_personnel_count')) + ' fest zugewiesen'), tile('Wasser', num.format(vs.reduce((a, v) => a + tank(v, 0), 0)) + ' l'), tile('Schaummittel', num.format(vs.reduce((a, v) => a + tank(v, 1), 0)) + ' l')),
      h('div', { class: 'ldb-charts' },
        chart('b', 'Gebäude nach Art', count(bs, bKey), bName, (k) => { Object.assign(view, { tab: 'bau', bt: k, ext: null, q: '' }); render(); }),
        chart('v', 'Fahrzeuge nach Typ', count(vs, (v) => v.vehicle_type), vName, (k) => { Object.assign(view, { tab: 'status', vt: k, vs: null, q: '' }); render(); })))];
  }

  /* ---------- Fahrzeuge nach Status ---------- */
  const badge = (n) => h('span', { class: 'building_list_fms building_list_fms_' + n, title: FMS[n] || 'Status ' + n }, String(n));
  function drawStatus() {
    const vs = V.filter((v) => inLs(byId[v.building_id])), st = [...count(vs, (v) => v.fms_real).keys()].sort((a, b) => a - b);
    const by = {};
    vs.forEach((v) => { const r = by[v.vehicle_type] = by[v.vehicle_type] || { id: v.vehicle_type, name: vName(v.vehicle_type), n: 0, s: {} }; r.n++; r.s[v.fms_real] = (r.s[v.fms_real] || 0) + 1; });
    const rows = Object.values(by).filter((r) => r.name.toLowerCase().includes(view.q.toLowerCase())).sort((a, b) => byName(a.name, b.name));
    const cell = (n, t, s) => (n ? h('button', { class: 'ldb-n', 'aria-pressed': String(view.vt === t && view.vs === s), onclick: () => { Object.assign(view, { vt: t, vs: s }); render(); } }, num.format(n)) : '');
    const total = { id: '*', name: 'Alle Fahrzeuge', n: vs.length, s: Object.fromEntries(count(vs, (v) => v.fms_real)) };
    const tr = (r, b) => h('tr', b ? { style: 'font-weight:600' } : {}, h('td', {}, r.name), h('td', { class: 'r' }, cell(r.n, r.id, null)), st.map((s) => h('td', { class: 'c' }, cell(r.s[s], r.id, s))));
    const table = h('div', { class: 'ldb-pane' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Fahrzeugtyp'), h('th', { class: 'r' }, 'Gesamt'), st.map((s) => h('th', { class: 'c' }, badge(s))))), h('tbody', {}, view.q ? null : tr(total, true), rows.map((r) => tr(r)))));
    if (view.vt == null) return [table, h('div', { class: 'ldb-pane ldb-side muted' }, 'Klick auf eine Zahl zeigt hier die Fahrzeuge dazu.')];
    const list = vs.filter((v) => (view.vt === '*' || v.vehicle_type === view.vt) && (view.vs == null || v.fms_real === view.vs)).sort((a, b) => byName(a.caption, b.caption));
    return [table, more('veh', (view.vt === '*' ? 'Alle Fahrzeuge' : vName(view.vt)) + (view.vs == null ? '' : ', Status ' + view.vs), list, (v) => h('tr', {}, h('td', {}, badge(v.fms_real)), h('td', {}, h('a', { href: '/vehicles/' + v.id, target: '_blank' }, v.caption), v.vehicle_type_caption ? h('span', { class: 'muted' }, ' ' + v.vehicle_type_caption) : null, h('br'), h('a', { class: 'muted', href: '/buildings/' + v.building_id, target: '_blank' }, (byId[v.building_id] || { caption: '?' }).caption))))];
  }
  // Rechte Liste; lange Listen in Stücken, damit das Fenster flott bleibt
  function more(id, title, list, row) {
    const body = h('tbody', {});
    let at = 0;
    const btn = h('button', { class: 'ldb-btn', style: 'margin-top:8px', onclick: () => add() });
    const add = () => { body.append(...list.slice(at, at + 200).map(row)); at += 200; btn.hidden = at >= list.length; btn.textContent = 'Weitere anzeigen (' + (list.length - at) + ')'; };
    add();
    return h('div', { class: 'ldb-pane ldb-side' }, h('h4', {}, title + ' (' + num.format(list.length) + ')'), h('table', {}, body), btn);
  }

  /* ---------- Gebäude und Erweiterungen ---------- */
  function drawBuildings() {
    const bs = B.filter(inLs), kinds = [...count(bs, bKey)].map(([k, n]) => [k, n, bName(k)]).filter((x) => x[2].toLowerCase().includes(view.q.toLowerCase())).sort((a, b) => byName(a[2], b[2]));
    if (!kinds.some((k) => k[0] === view.bt)) { view.bt = (kinds[0] || [null])[0]; view.ext = null; }
    const left = h('div', { class: 'ldb-pane', style: 'flex:0 0 25%;padding:0' }, kinds.map(([k, n, l]) => h('button', { class: 'ldb-type', 'aria-pressed': String(k === view.bt), onclick: () => { Object.assign(view, { bt: k, ext: null }); render(); } }, h('span', {}, l), h('b', {}, num.format(n)))));
    const mine = bs.filter((b) => bKey(b) === view.bt).sort((a, b) => byName(a.caption, b.caption));
    const items = {};
    mine.forEach((b) => (b.extensions || []).forEach((e) => { const it = items[e.type_id] = items[e.type_id] || { id: String(e.type_id), name: e.caption, da: new Set(), bau: new Map() }; if (e.available) it.da.add(b.id); else it.bau.set(b.id, e.available_at); }));
    const rows = Object.values(items).sort((a, b) => byName(a.name, b.name) || a.id - b.id), seen = {};
    rows.forEach((r) => { r.label = rows.filter((x) => x.name === r.name).length > 1 ? r.name + ' ' + (seen[r.name] = (seen[r.name] || 0) + 1) : r.name; });
    const pick = (it, how) => mine.filter((b) => (how === 'da' ? it.da.has(b.id) : how === 'bau' ? it.bau.has(b.id) : !it.da.has(b.id) && !it.bau.has(b.id)));
    const cell = (it, how) => { const n = pick(it, how).length; return h('td', { class: 'c' }, n ? h('button', { class: 'ldb-n', 'aria-pressed': String(view.ext === it.id && view.how === how), onclick: () => { Object.assign(view, { ext: it.id, how }); render(); } }, num.format(n)) : ''); };
    const mid = h('div', { class: 'ldb-pane' }, rows.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Erweiterung'), h('th', { class: 'c' }, 'Vorhanden'), h('th', { class: 'c' }, 'Im Bau'), h('th', { class: 'c' }, 'Fehlt'))), h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.label), cell(r, 'da'), cell(r, 'bau'), cell(r, 'fehlt'))))) : h('p', { class: 'muted' }, 'Hier gibt es keine Erweiterungen.'));
    const it = view.ext && items[view.ext], list = it ? pick(it, view.how) : mine;
    const at = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const title = it ? it.label + ' ' + { da: 'vorhanden', bau: 'im Bau', fehlt: 'fehlt' }[view.how] : view.bt ? bName(view.bt) : '';
    return [left, mid, more('geb', title, list, (b) => h('tr', {}, h('td', {}, h('a', { href: '/buildings/' + b.id, target: '_blank' }, b.caption)), h('td', { class: 'r muted' }, it && view.how === 'bau' && it.bau.get(b.id) ? 'fertig ' + at.format(new Date(it.bau.get(b.id))) : b.level != null ? 'Stufe ' + b.level : '')))];
  }

  function addEntry(tries) {
    if (document.getElementById('ldb-nav')) return;
    const out = document.querySelector('.dropdown-menu a[href*="sign_out"]'), menu = out && out.closest('.dropdown-menu');
    if (!menu) { if (tries < 20) setTimeout(() => addEntry(tries + 1), 500); return; }
    const item = h('li', { id: 'ldb-nav', role: 'presentation' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); open(); } },
      h('span', { class: 'glyphicon glyphicon-th-large', 'aria-hidden': 'true', style: 'width:24px;margin-right:6px;text-align:center' }), 'Dashboard'));
    const div = menu.querySelector(':scope > li.divider');
    if (div) div.before(item); else menu.prepend(item);
  }
  addEntry(0);
  window.__lssDashboard = { kind: LSZ_KIND, open };
})();
