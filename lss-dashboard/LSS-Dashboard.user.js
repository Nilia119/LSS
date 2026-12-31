// ==UserScript==
// @name         LSS Dashboard
// @namespace    lss-dashboard
// @version      0.2.1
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
  const TAB_URL = '/credits/daily#lss-dashboard';
  const TAB = location.pathname + location.hash === TAB_URL;
  if (window.__lssDashboard || window.top !== window || !(TAB || location.pathname === '/')) return;
  const DEFAULTS = { theme: 'dark', plain: false };
  const S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* gilt dann nur bis zum Neuladen */ } };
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
      else if (k === 'value' || k === 'selected' || k === 'checked') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
    return el;
  }

  let B = [], V = [], byId = {};
  const view = { tab: 'summe', ls: '', q: '', vt: null, vs: null, bt: null, ext: null, how: null };
  async function load(force) {
    [B, V] = await Promise.all([getJson('/api/buildings', force), getJson('/api/vehicles', force), LIMITS || loadLimits()]);
    byId = {};
    B.forEach((b) => { byId[b.id] = b; });
  }
  const inLs = (b) => !view.ls || (b && (String(b.leitstelle_building_id) === view.ls || String(b.id) === view.ls));
  const count = (list, key) => { const m = new Map(); list.forEach((x) => { const k = key(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };

  const CSS = `
  .ldb{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in:#14161a;--acc:#d9534f;--bar:#338ced;--ok:#6fcf73;--warn:#e0b040;--btn:#33383f;--link:#7ab8ff}
  .ldb.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#ddd;--in:#fff;--acc:#c9302c;--bar:#257de0;--ok:#2a7d2a;--warn:#8a6100;--btn:#f0f0f0;--link:#1f5fa8}
  #ldb-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #ldb-box{background:var(--bg);color:var(--fg);width:min(1840px,98vw);height:95vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #ldb-box *{box-sizing:border-box}
  #ldb-box header{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line)}
  #ldb-box h3{margin:0;font-size:16px;flex:1;color:var(--fg)}#ldb-box h4{margin:0 0 8px;font-size:14px;color:var(--fg)}
  #ldb-box .muted{color:var(--fg2)}#ldb-box a{color:var(--link)}
  #ldb-box a.ldb-btn{color:var(--fg);text-decoration:none}
  #ldb-box select,#ldb-box input:not([type=checkbox]){background:var(--in);color:var(--fg);border:1px solid var(--line);border-radius:3px;padding:4px 6px;font:inherit;max-width:240px}
  .ldb-btn{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:4px;padding:4px 12px}
  #ldb-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 14px;background:var(--bg2);border-bottom:1px solid var(--line)}
  #ldb-tabs button{border:0;background:none;color:var(--fg2);padding:8px 12px;border-bottom:2px solid transparent}
  #ldb-tabs button[aria-selected=true]{color:var(--fg);font-weight:600;border-bottom-color:var(--acc)}
  #ldb-main{flex:1;min-height:0;display:flex}
  .ldb-pane{flex:1;overflow:auto;padding:12px 14px;min-width:0}.ldb-pane+.ldb-pane{border-left:1px solid var(--line)}
  .ldb-side{flex:0 0 34%}
  #ldb-overlay.page{background:var(--bg)}#ldb-overlay.page #ldb-box{width:100vw;height:100vh;border-radius:0;box-shadow:none}
  .ldb-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
  .ldb-tile{background:var(--bg2);border:1px solid var(--line);border-radius:6px;padding:10px 12px}
  .ldb-tile b{display:block;font-size:24px;line-height:1.2;font-weight:600}
  .ldb-card{background:var(--bg2);border:1px solid var(--line);border-radius:6px;margin-bottom:14px;padding:0 12px 12px;overflow:hidden}
  .ldb-head{display:flex;flex-wrap:wrap;gap:4px 22px;align-items:center;margin:0 -12px 10px;padding:9px 14px;background:var(--bg3);font-size:14px}
  .ldb-head label{margin:0 0 0 auto;font-weight:400;color:var(--fg)}
  .ldb-card svg{display:block;max-width:100%;height:auto}
  .ldb-rings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr));gap:18px;margin-bottom:10px}
  .ldb-ring{max-width:520px;width:100%;margin:0 auto}
  .ldb-ring h4{display:flex;justify-content:center;align-items:center;gap:8px}
  .ldb-save{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:4px;padding:0 7px;line-height:20px}
  .ldb-card path:hover{filter:brightness(1.2)}
  #ldb-tip{position:fixed;z-index:1;pointer-events:none;background:var(--in);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:5px 9px;box-shadow:0 3px 12px rgba(0,0,0,.4);max-width:280px}#ldb-tip[hidden]{display:none}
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
  @media(max-width:760px){#ldb-main{flex-direction:column}.ldb-side{flex:1}.ldb-pane+.ldb-pane{border-left:0;border-top:1px solid var(--line)}}`;

  function close() { if (TAB) return; const o = document.getElementById('ldb-overlay'); if (o) o.remove(); document.removeEventListener('keydown', esc, true); }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function open() {
    close();
    if (document.getElementById('ldb-overlay')) return;
    if (!document.getElementById('ldb-style')) document.head.append(h('style', { id: 'ldb-style' }, CSS));
    document.body.append(h('div', { id: 'ldb-overlay', class: 'ldb' + (S.theme === 'light' ? ' light' : '') + (TAB ? ' page' : ''), onmousedown: (e) => { if (e.target.id === 'ldb-overlay') close(); } },
      h('div', { id: 'ldb-box', role: 'dialog', 'aria-label': 'Dashboard' }, h('div', { class: 'ldb-pane' }, 'Gebäude und Fahrzeuge werden geladen …')), h('div', { id: 'ldb-tip', hidden: true })));
    document.addEventListener('keydown', esc, true);
    load(true).then(render).catch((e) => { const p = document.querySelector('#ldb-box .ldb-pane'); if (p) p.textContent = 'Daten konnten nicht geladen werden (' + e.message + ').'; });
  }
  const TABS = [['summe', 'Zusammenfassung'], ['status', 'Fahrzeuge nach Status'], ['bau', 'Gebäude und Erweiterungen'], ['ls', 'Leitstellen']];
  function render() {
    const box = document.getElementById('ldb-box');
    if (!box) return;
    const old = [...box.querySelectorAll('.ldb-pane')].map((p) => p.scrollTop), same = box.dataset.tab === view.tab;
    const set = (o) => { Object.assign(view, o); render(); };
    const centers = B.filter((b) => b.building_type === 7).sort((a, b) => byName(a.caption, b.caption));
    const q = view.tab === 'summe' ? null : h('input', { type: 'search', placeholder: { status: 'Fahrzeugtyp suchen', bau: 'Gebäudeart suchen', ls: 'Leitstelle suchen' }[view.tab], value: view.q, oninput: (e) => { view.q = e.target.value; drawMain(); } });
    const main = h('div', { id: 'ldb-main' });
    function drawMain() { main.replaceChildren(...(view.tab === 'summe' ? drawSum() : view.tab === 'status' ? drawStatus() : view.tab === 'ls' ? drawCenters() : drawBuildings())); }
    drawMain();
    box.dataset.tab = view.tab;
    box.replaceChildren(
      h('header', {}, h('h3', {}, 'Dashboard'), q || '', centers.length > 1 && view.tab !== 'ls' ? h('select', { title: 'Leitstelle', onchange: (e) => set({ ls: e.target.value }) }, h('option', { value: '' }, 'Alle Leitstellen'), centers.map((c) => h('option', { value: String(c.id), selected: view.ls === String(c.id) }, c.caption))) : '',
        h('button', { class: 'ldb-btn', onclick: () => load(true).then(render) }, 'Neu laden'), TAB ? null : [h('a', { class: 'ldb-btn', href: TAB_URL, target: 'lss-dashboard', onclick: () => setTimeout(close, 0) }, 'In neuem Tab öffnen'), h('button', { class: 'ldb-btn', 'aria-label': 'Schließen', onclick: close }, '×')]),
      h('div', { id: 'ldb-tabs', role: 'tablist' }, TABS.map(([k, l]) => h('button', { role: 'tab', 'aria-selected': String(view.tab === k), onclick: () => set({ tab: k, q: '' }) }, l))),
      main);
    if (same) box.querySelectorAll('.ldb-pane').forEach((p, i) => { p.scrollTop = old[i] || 0; });
  }

  /* ---------- Organisationen ---------- */
  const COLOR = { Feuerwehr: [2, 72], Rettungsdienst: [32, 88], Polizei: [138, 62], THW: [222, 74], Wasserrettung: [196, 66], Seenotrettung: [24, 60], Sonstiges: [172, 55] };
  const hsl = (org, l, dh) => { const c = COLOR[org]; return 'hsl(' + (c[0] + (dh || 0)) + ',' + c[1] + '%,' + l + '%)'; };
  // Gebäudearten je Organisation, k = Kleinwache
  const BORG = [['Feuerwehr', ['0', '1', '0k']], ['Rettungsdienst', ['2', '3', '5', '12', '15', '2k', '21', '25']], ['Polizei', ['6', '8', '11', '13', '17', '6k', '24', '29']], ['THW', ['9', '10']], ['Seenotrettung', ['26', '27', '28']], ['Sonstiges', ['4', '7', '14', '16', '22', '23']]];
  const KEYFIX = { 18: '0k', 19: '6k', 20: '2k' };
  const orgKey = (b) => KEYFIX[b.building_type] || bKey(b);
  // Fahrzeugtypen je Organisation und Gruppe. Neue Typen landen unter „Weitere“ bei der Organisation ihrer Wache.
  const VORG = {
    Feuerwehr: { Löschfahrzeuge: [0, 1, 6, 7, 8, 9, 30, 37, 88, 89, 90, 107, 163], Tanklöschfahrzeuge: [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 87, 118, 120, 121, 166, 187, 188, 189], Sonderfahrzeuge: [2, 3, 4, 5, 10, 12, 27, 33, 34, 36, 53, 57, 85, 162, 168], 'WLF und Abrollbehälter': [46, 47, 48, 49, 54, 62, 71, 77, 78, 108, 116, 117, 119, 142, 164, 169, 170, 179, 180, 192], 'Flughafen und Werk': [75, 76, 83, 84, 86, 167], Schlauchwagen: [11, 13, 14, 15, 16, 143], Logistik: [104, 105, 106], Lüfter: [114, 115], Drohnen: [126, 128, 129], Netzersatz: [111, 113], Verpflegung: [138, 139, 140, 141], Waldbrand: [190, 191], Tierrettung: [185, 186] },
    Rettungsdienst: { Rettungsfahrzeuge: [28, 29, 38, 55, 56, 73, 74, 97], 'SEG-Fahrzeuge': [58, 59, 60, 127], Betreuung: [130, 131, 132, 133], 'Technik und Sicherheit': [171, 172, 173, 174, 175], Luftrettung: [31, 157, 193], Bergrettung: [149, 150, 151, 152, 153, 154, 155, 158], Rettungshunde: [91] },
    Polizei: { Streifenwagen: [32, 95, 98, 103, 184], Bereitschaftspolizei: [35, 50, 51, 52, 72, 165], SEK: [79, 80], MEK: [81, 82], Diensthunde: [94], Reiterstaffel: [134, 135, 136, 137], Hubschrauber: [61, 96, 156] },
    THW: { 'Technischer Zug': [39, 40, 45, 100, 124], Notinstandsetzung: [41, 44, 109], Räumen: [42, 43, 102], Elektroversorgung: [110, 112, 122], 'Wasserschaden und Pumpen': [101, 123], Ortung: [92, 93], Drohnen: [125], 'Führung und Kommunikation': [144, 145, 146, 147, 148], 'Logistik und Verpflegung': [176, 177, 178], Brückenbau: [181, 182, 183] },
    Wasserrettung: { Rettungsdienst: [63, 64, 70], THW: [65, 66, 67, 68, 69] },
    Seenotrettung: { Boote: [159, 160], Hubschrauber: [161] }
  };
  const KNOWN = new Set(Object.values(VORG).flatMap((g) => Object.values(g).flat()));
  const orgOfB = (b) => (b && (BORG.find((o) => o[1].includes(orgKey(b))) || [])[0]) || 'Sonstiges';
  // [{ org, n, groups: [{ name, n, types: [[Typ, Anzahl]] }] }]
  function fleet(vs) {
    const c = count(vs, (v) => v.vehicle_type), extra = {};
    vs.forEach((v) => { if (KNOWN.has(v.vehicle_type)) return; const o = orgOfB(byId[v.building_id]); const x = extra[o] = extra[o] || new Map(); x.set(v.vehicle_type, (x.get(v.vehicle_type) || 0) + 1); });
    return [...Object.keys(VORG), 'Sonstiges'].map((org) => {
      const groups = Object.entries(VORG[org] || {}).map(([name, l]) => ({ name, types: l.filter((t) => c.get(t)).map((t) => [t, c.get(t)]) }));
      if (extra[org]) groups.push({ name: 'Weitere', types: [...extra[org]] });
      groups.forEach((g) => { g.types.sort((a, b) => b[1] - a[1]); g.n = g.types.reduce((a, t) => a + t[1], 0); });
      const l = groups.filter((g) => g.n).sort((a, b) => b.n - a.n);
      return { org, groups: l, n: l.reduce((a, g) => a + g.n, 0) };
    }).filter((o) => o.n);
  }

  /* ---------- Diagramme ---------- */
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v); }
    el.append(...kids.flat().filter((k) => k != null));
    return el;
  }
  const ink = (n) => getComputedStyle(document.getElementById('ldb-overlay')).getPropertyValue(n).trim();
  const FONT = '-apple-system,Segoe UI,Roboto,Arial,sans-serif';
  const pct = (n, all) => (n / all * 100).toFixed(1).replace('.', ',') + ' %';
  // Hinweis an der Maus
  function tip(el, head, text) {
    const box = () => document.getElementById('ldb-tip');
    el.addEventListener('mousemove', (e) => {
      const t = box();
      if (!t) return;
      t.replaceChildren(h('b', {}, head), h('br'), text);
      t.hidden = false;
      t.style.left = Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 8) + 'px';
      t.style.top = Math.min(e.clientY + 14, innerHeight - t.offsetHeight - 8) + 'px';
    });
    el.addEventListener('mouseleave', () => { const t = box(); if (t) t.hidden = true; });
    return el;
  }
  function savePng(svg, name) {
    const [, , w, hh] = svg.getAttribute('viewBox').split(' ').map(Number), c = document.createElement('canvas'), img = new Image(), k = 2, copy = svg.cloneNode(true);
    copy.setAttribute('width', w); copy.setAttribute('height', hh);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
    img.onload = () => {
      c.width = w * k; c.height = hh * k;
      const g = c.getContext('2d');
      g.fillStyle = ink('--bg2'); g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => { const a = h('a', { href: URL.createObjectURL(b), download: name + '.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
    };
    img.src = url;
  }
  const saveBtn = (get, name) => h('button', { class: 'ldb-save', title: 'Als Bild speichern', 'aria-label': name + ' als Bild speichern', onclick: () => savePng(get(), name) }, '⤓');

  // Gebäude: jede Art baut auf der vorigen auf, am Ende steht die Summe der Organisation. Oder einfache Balken ab null.
  function buildingChart(bs) {
    const c = count(bs, orgKey), plain = !!S.plain, cols = [];
    const rest = [...c.keys()].filter((k) => !BORG.some((o) => o[1].includes(k)));
    BORG.forEach(([org, keys]) => {
      const l = org === 'Sonstiges' ? keys.concat(rest) : keys;
      let at = 0;
      l.forEach((k, i) => { const n = c.get(k) || 0; cols.push({ org, k, label: bName(k), n, from: plain ? 0 : at, l: 34 + (i % 4) * 7, dh: i % 2 ? 6 : 0 }); at += n; });
      cols.push({ org, sum: true, label: org, n: at, from: 0, l: 48 });
      cols.push(null);
    });
    cols.pop();
    const W = Math.max(960, Math.min(1760, innerWidth * 0.98 - 60)), H = 430, L = 46, T = 16, B0 = 280, step = (W - L - 10) / cols.length, max = Math.max(1, ...cols.map((x) => (x ? x.from + x.n : 0)));
    const unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((u) => max / u <= 5) || 10000, top = Math.ceil(max / unit) * unit, y = (v) => B0 - v / top * (B0 - T);
    const fg = ink('--fg'), fg2 = ink('--fg2'), line = ink('--line'), out = [];
    for (let v = 0; v <= top; v += unit) out.push(s('line', { x1: L, x2: W - 6, y1: y(v), y2: y(v), stroke: line }), s('text', { x: L - 8, y: y(v) + 4, fill: fg2, 'text-anchor': 'end', 'font-size': 11 }, num.format(v)));
    const bw = Math.min(20, step * 0.55);
    cols.forEach((x, i) => {
      if (!x) return;
      const cx = L + step * (i + 0.5), y1 = y(x.from + x.n), hh = Math.max(x.n ? 2 : 1, y(x.from) - y1), next = cols[i + 1];
      if (!plain && !x.sum && next) out.push(s('line', { x1: cx + bw / 2, x2: cx + step - bw / 2, y1, y2: y1, stroke: fg2, 'stroke-dasharray': '2 2' }));
      const g = s('g', { style: x.sum ? null : 'cursor:pointer', onclick: x.sum ? null : () => { Object.assign(view, { tab: 'bau', bt: x.k, ext: null, q: '' }); render(); } },
        s('rect', { x: cx - step / 2, y: T, width: step, height: B0 - T + 30, fill: 'transparent' }),
        s('rect', { x: cx - bw / 2, y: y1, width: bw, height: hh, rx: x.n ? Math.min(3, hh / 2) : 0, fill: x.n ? hsl(x.org, x.l, x.dh) : fg2 }),
        x.n ? s('text', { x: cx, y: y1 - 5, fill: fg, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': x.sum ? 700 : 400 }, num.format(x.n)) : null,
        s('text', { transform: 'translate(' + (cx + 4) + ' ' + (B0 + 14) + ') rotate(-45)', fill: x.sum ? fg : fg2, 'text-anchor': 'end', 'font-size': 11, 'font-weight': x.sum ? 700 : 400, 'text-decoration': x.sum ? 'underline' : null }, x.label.length > 30 ? x.label.slice(0, 29) + '…' : x.label));
      out.push(tip(g, x.label, num.format(x.n) + ' von ' + num.format(bs.length) + ' Gebäuden (' + pct(x.n, bs.length || 1) + ')'));
    });
    return s('svg', { viewBox: '0 0 ' + Math.round(W) + ' ' + H, width: '100%', role: 'img', 'aria-label': 'Gebäude nach Organisation und Art', 'font-family': FONT }, out);
  }

  // Fahrzeuge einer Organisation: innen die Gruppen, außen die Typen. Klick auf eine Gruppe zeigt nur diese.
  function ring(o) {
    const box = h('div', { class: 'ldb-ring' });
    const C = 170, R = [42, 106, 168], edge = ink('--bg2');
    const pt = (r, a) => (C + r * Math.sin(a)).toFixed(2) + ' ' + (C - r * Math.cos(a)).toFixed(2);
    const seg = (r0, r1, a0, a1) => { const e = Math.min(a1, a0 + Math.PI * 2 - 0.0005), big = e - a0 > Math.PI ? 1 : 0; return 'M' + pt(r1, a0) + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + pt(r1, e) + 'L' + pt(r0, e) + 'A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + pt(r0, a0) + 'Z'; };
    // Beschriftung quer zum Radius, wenn der Name hineinpasst, sonst entlang des Radius und notfalls gekürzt
    function label(text, r0, r1, a0, a1) {
      const a = (a0 + a1) / 2, r = (r0 + r1) / 2, arc = Math.min(a1 - a0, 2) * r, deg = a * 180 / Math.PI, w = text.length * 4.7;
      let rot;
      if (arc > w + 8) rot = deg > 90 && deg < 270 ? deg + 180 : deg;
      else if (arc > 8.5) { const fit = Math.floor((r1 - r0 - 6) / 4.7); if (text.length > fit) text = text.slice(0, fit - 1) + '…'; rot = deg < 180 ? deg - 90 : deg + 90; } else return null;
      const p = pt(r, a).split(' ');
      return s('text', { transform: 'translate(' + p.join(' ') + ') rotate(' + rot.toFixed(1) + ')', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 8.6, 'font-weight': 600, fill: '#fff', stroke: 'rgba(0,0,0,.65)', 'stroke-width': 1.8, 'paint-order': 'stroke', 'pointer-events': 'none' }, text);
    }
    const shade = (i, j) => hsl(o.org, 30 + ((i * 2 + j) % 5) * 6, ((i * 5) % 4 - 1.5) * 8);
    function draw(only) {
      const list = only ? [only] : o.groups, all = only ? only.n : o.n, out = [], names = [];
      let a = 0;
      const typeSeg = (t, i, j, a0, r0) => {
        const a1 = a0 + t[1] / all * Math.PI * 2, name = vName(t[0]);
        const p = s('path', { d: seg(r0, R[2], a0, a1), fill: shade(i, j), stroke: edge, 'stroke-width': 1.5, style: 'cursor:pointer', onclick: () => { Object.assign(view, { tab: 'status', vt: t[0], vs: null, q: '' }); render(); } });
        out.push(tip(p, name, num.format(t[1]) + ' von ' + num.format(all) + ' (' + pct(t[1], all) + ')'));
        names.push(label(name, r0, R[2], a0, a1));
        return a1;
      };
      list.forEach((g) => {
        const i = o.groups.indexOf(g), a0 = a;
        g.types.forEach((t, j) => { a = typeSeg(t, i, j, a, only ? R[0] : R[1]); });
        if (only) return;
        const p = s('path', { d: seg(R[0], R[1], a0, a), fill: hsl(o.org, 38 + (i % 3) * 5, ((i * 5) % 4 - 1.5) * 8), stroke: edge, 'stroke-width': 1.5, style: 'cursor:zoom-in', onclick: () => draw(g) });
        out.push(tip(p, g.name, num.format(g.n) + ' von ' + num.format(all) + ' (' + pct(g.n, all) + '), Klick vergrößert'));
        names.push(label(g.name, R[0], R[1], a0, a));
      });
      const mid = only ? only.name : o.org, words = mid.length > 13 ? mid.split(' ') : [mid];
      const center = s('g', { style: only ? 'cursor:zoom-out' : null, onclick: only ? () => draw(null) : null }, s('circle', { cx: C, cy: C, r: R[0] - 2, fill: edge }),
        words.map((w, i) => s('text', { x: C, y: C + (i - (words.length - 1) / 2) * 12 - (only ? 5 : 0), 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 9.5, 'font-weight': 600, fill: ink('--fg') }, w)),
        only ? s('text', { x: C, y: C + words.length * 6 + 6, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 10, fill: ink('--fg2') }, '↩ zurück') : null);
      const t = document.getElementById('ldb-tip');
      if (t) t.hidden = true;
      box.replaceChildren(h('h4', {}, (only ? only.name : o.org) + ': ' + num.format(all), saveBtn(() => box.querySelector('svg'), 'Fahrzeuge ' + mid)),
        s('svg', { viewBox: '0 0 340 340', width: '100%', role: 'img', 'aria-label': 'Fahrzeuge ' + mid + ' nach Gruppe und Typ', 'font-family': FONT }, out, names, center));
    }
    draw(null);
    return box;
  }

  /* ---------- Zusammenfassung ---------- */
  // Höchstzahl der Einsätze und Sicherheitswachen nennt nur die Hauptseite des Spiels
  let LIMITS = null;
  async function loadLimits() {
    try {
      const t = typeof window.mission_count_max === 'number' ? null : await fetch('/', { credentials: 'include' }).then((r) => r.text());
      const get = (k) => (t == null ? window[k] : +(t.match(new RegExp('\\b' + k + '\\s*=\\s*(\\d+)')) || [])[1]);
      LIMITS = [get('mission_count_max'), get('timed_mission_count_max')];
    } catch (e) { LIMITS = null; }
  }
  // Zuschlag auf das Wasser, den ein Fahrzeug am Einsatzort bringt, in Prozent
  const BONUS = { 11: 25, 13: 25, 14: 25, 15: 25, 16: 25, 62: 25, 101: 25, 102: 25, 143: 10 };
  // Hubschrauber: 4 je Organisation, ab 100 Gebäuden einer je 25 Gebäude. Es zählen immer alle Gebäude, auch wenn nur eine Leitstelle gewählt ist.
  const HELI = [['Rettungsdienst', 'RD', [31, 157, 193]], ['Polizei', 'Pol', [61, 156]], ['Seenotrettung', 'SAR', [161]]];
  const heliMax = (n) => Math.max(4, Math.floor(n / 25));
  function drawSum() {
    const bs = B.filter(inLs), vs = V.filter((v) => inLs(byId[v.building_id])), sum = (l, k) => l.reduce((a, x) => a + (x[k] || 0), 0);
    const work = bs.reduce((a, b) => a + (b.extensions || []).filter((e) => e.available === false).length, 0);
    const water = vs.reduce((a, v) => a + tank(v, 0), 0), foam = vs.reduce((a, v) => a + tank(v, 1), 0), bonus = vs.reduce((a, v) => a + (BONUS[v.vehicle_type] || 0), 0);
    const tile = (l, v, sub, title) => h('div', { class: 'ldb-tile', title }, h('span', { class: 'muted' }, l), h('b', {}, v), h('span', { class: 'muted' }, sub || ''));
    const chartB = buildingChart(bs), max = view.ls ? [] : LIMITS || [];
    return [h('div', { class: 'ldb-pane' },
      h('div', { class: 'ldb-tiles' }, tile('Gebäude', num.format(bs.length), work ? work + ' Erweiterungen im Bau' : ''), tile('Fahrzeuge', num.format(vs.length), num.format(vs.filter((v) => v.fms_real === 6).length) + ' außer Dienst'),
        tile('Personal', num.format(sum(bs, 'personal_count')), num.format(sum(vs, 'assigned_personnel_count')) + ' fest zugewiesen'),
        tile('Wasser', num.format(water) + ' l', bonus ? 'mit Bonus ' + num.format(Math.round(water * (1 + bonus / 100))) + ' l' : '', bonus ? 'Bonus von Schlauchwagen und Pumpen zusammen: ' + num.format(bonus) + ' %. Er gilt nur, wenn alle am selben Einsatz sind.' : null), tile('Schaummittel', num.format(foam) + ' l'),
        max[0] ? tile('Maximale Einsätze', num.format(max[0]), max[1] ? 'und ' + num.format(max[1]) + ' Sicherheitswachen' : '') : null,
        tile('Hubschrauber je Organisation', num.format(heliMax(B.length)), HELI.map(([, l, t]) => l + ' ' + num.format(V.filter((v) => t.includes(v.vehicle_type)).length)).join(' · ') + ' vorhanden',
          'So viele Hubschrauber sind jeweils bei Rettungsdienst, Polizei und Seenotrettung möglich. Der nächste kommt mit ' + num.format((heliMax(B.length) + 1) * 25) + ' Gebäuden dazu.')),
      h('section', { class: 'ldb-card' }, h('div', { class: 'ldb-head' }, h('b', {}, 'Gebäude nach Organisation'),
        h('label', {}, h('input', { type: 'checkbox', checked: !!S.plain, onchange: (e) => { S.plain = e.target.checked; save(); render(); } }), ' Einfache Balken'), saveBtn(() => chartB, 'Gebäude')), chartB),
      h('section', { class: 'ldb-card' }, h('div', { class: 'ldb-head' }, h('b', {}, 'Fahrzeuge nach Organisation')),
      h('div', { class: 'ldb-rings' }, fleet(vs).map(ring)),
      h('p', { class: 'muted', style: 'margin:0' }, 'Innen die Gruppen, außen die Fahrzeugtypen. Klick auf eine Gruppe vergrößert sie, Klick auf einen Typ zeigt die Fahrzeuge. Die Fahrzeuge der THW-Fachgruppe Wassergefahren zählen bei der Wasserrettung.')))];
  }

  /* ---------- Leitstellen ---------- */
  function drawCenters() {
    const cs = B.filter((b) => b.building_type === 7), known = new Set(cs.map((c) => c.id)), of = (b) => (b && known.has(b.leitstelle_building_id) ? b.leitstelle_building_id : b && known.has(b.id) ? b.id : 0);
    const bl = new Map(), vl = new Map(), push = (m, k, x) => { if (!m.has(k)) m.set(k, []); m.get(k).push(x); };
    B.forEach((b) => push(bl, of(b), b));
    V.forEach((v) => push(vl, of(byId[v.building_id]), v));
    const orgs = BORG.map((o) => o[0]);
    const row = (name, id, bs, vs, bold) => {
      const bo = count(bs, orgOfB), out = vs.filter((v) => v.fms_real === 6).length;
      return h('tr', bold ? { style: 'font-weight:600' } : {}, h('td', {}, id ? h('button', { class: 'ldb-n', style: 'text-align:left', title: 'Zusammenfassung dieser Leitstelle', onclick: () => { Object.assign(view, { tab: 'summe', ls: String(id) }); render(); } }, name) : name),
        [bs.length].concat(orgs.map((o) => bo.get(o) || 0), bs.reduce((a, b) => a + (b.personal_count || 0), 0), vs.length, out).map((n) => h('td', { class: 'r' }, n ? num.format(n) : '')));
    };
    const rows = cs.filter((c) => c.caption.toLowerCase().includes(view.q.toLowerCase())).sort((a, b) => byName(a.caption, b.caption)).map((c) => row(c.caption, c.id, bl.get(c.id) || [], vl.get(c.id) || []));
    return [h('div', { class: 'ldb-pane' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Leitstelle'), ['Gebäude'].concat(orgs, 'Personal', 'Fahrzeuge', 'Außer Dienst').map((x) => h('th', { class: 'r' }, x)))),
      h('tbody', {}, view.q ? null : row('Alle Leitstellen', 0, B, V, true), rows, bl.has(0) && !view.q ? row('Ohne Leitstelle', 0, bl.get(0), vl.get(0) || []) : null)))];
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
  if (TAB) {
    document.title = 'Dashboard – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';
    open();
  } else addEntry(0);
  window.__lssDashboard = { kind: LSZ_KIND, open };
})();
