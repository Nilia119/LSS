// ==UserScript==
// @name         LSS Landkreise
// @namespace    lss-landkreise
// @version      0.2.0
// @description  Zeigt auf der Spielkarte die Grenzen von Bundesländern, Regierungsbezirken, Landkreisen (mit kreisfreien Städten) und Gemeinden, mit Namen und Anzeige des Gebiets unter der Maus. Per Knopf auf der Karte ein- und ausschaltbar, auf Wunsch nur für ausgewählte Länder, Bezirke und Kreise.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;
  const VERSION = '0.2.0';
  window.__lssLandkreise = { version: VERSION };

  /*
   * Wichtig: Dieses Script zeichnet nur auf die Karte. Es ruft nichts vom Spiel ab und
   * ändert nichts im Spiel. Die Grenzen werden erst beim ersten Einschalten von GitHub
   * geladen (Ordner lss-landkreise/daten) und danach im Browser gespeichert.
   */

  const DATA_URL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-landkreise/daten/';
  const DATA_VERSION = '2026-01-01';   // bei neuen Grenzdaten ändern, dann wird neu geladen
  const DATA_SOURCE = 'Grenzen: © <a href="https://www.bkg.bund.de" target="_blank" rel="noopener">BKG</a> (2026) <a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener">dl-de/by-2-0</a>, <a href="https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf" target="_blank" rel="noopener">Datenquellen</a>, vereinfacht';

  const STATES = { '01': 'Schleswig-Holstein', '02': 'Hamburg', '03': 'Niedersachsen', '04': 'Bremen', '05': 'Nordrhein-Westfalen', '06': 'Hessen', '07': 'Rheinland-Pfalz', '08': 'Baden-Württemberg', '09': 'Bayern', '10': 'Saarland', '11': 'Berlin', '12': 'Brandenburg', '13': 'Mecklenburg-Vorpommern', '14': 'Sachsen', '15': 'Sachsen-Anhalt', '16': 'Thüringen' };
  // Regierungsbezirke gibt es nur in diesen vier Ländern
  const DISTRICTS = { '051': 'Düsseldorf', '053': 'Köln', '055': 'Münster', '057': 'Detmold', '059': 'Arnsberg', '064': 'Darmstadt', '065': 'Gießen', '066': 'Kassel', '081': 'Stuttgart', '082': 'Karlsruhe', '083': 'Freiburg', '084': 'Tübingen', '091': 'Oberbayern', '092': 'Niederbayern', '093': 'Oberpfalz', '094': 'Oberfranken', '095': 'Mittelfranken', '096': 'Unterfranken', '097': 'Schwaben' };

  /* ---------- Einstellungen ---------- */
  const STORE_KEY = 'lssLandkreise.v1';
  const LEVELS = [
    { id: 'land', name: 'Bundesländer', weight: 4 },
    { id: 'bezirk', name: 'Regierungsbezirke', weight: 3 },
    { id: 'kreis', name: 'Landkreise und kreisfreie Städte', weight: 2.5 },
    { id: 'gemeinde', name: 'Gemeinden', weight: 1.5 },
  ];
  const GEM_ZOOM = 10;         // Gemeindegrenzen erst ab dieser Zoomstufe laden und zeichnen
  const GEM_LABEL_ZOOM = 12;
  const KREIS_LABEL_ZOOM = 8;
  const DEFAULTS = {
    theme: 'dark',
    on: false,
    show: { land: true, bezirk: false, kreis: true, gemeinde: false },
    color: { land: '#e91e63', bezirk: '#ab47bc', kreis: '#ffd600', gemeinde: '#4dd0c0' },
    opacity: 85,
    labels: true,
    info: true,   // Gebiet unter der Maus anzeigen
    areas: null,  // null = alle, sonst Liste von Schlüsseln: '03' (Land), '091' (Bezirk), '09162' (Kreis)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    const out = Object.assign({}, DEFAULTS, s, { show: Object.assign({}, DEFAULTS.show, s.show), color: Object.assign({}, DEFAULTS.color, s.color) });
    for (const l of LEVELS) if (!/^#[0-9a-f]{6}$/i.test(out.color[l.id])) out.color[l.id] = DEFAULTS.color[l.id];
    out.opacity = Math.min(100, Math.max(20, +out.opacity || DEFAULTS.opacity));
    out.areas = Array.isArray(out.areas) ? out.areas.filter((a) => /^\d{2,5}$/.test(a)) : null;
    return out;
  }
  const S = loadSettings();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* Speicher voll: gilt dann nur bis zum Neuladen */ } };

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'value') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }

  /* ---------- Grenzdaten: einmal laden, dann aus der IndexedDB ---------- */
  let dbp = null;
  function store(mode, fn) {
    if (!dbp) {
      dbp = new Promise((ok) => {
        try {
          const r = indexedDB.open('lssLandkreise', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('daten');
          r.onsuccess = () => ok(r.result);
          r.onerror = r.onblocked = () => ok(null);
        } catch (e) { ok(null); }
      });
    }
    return dbp.then((d) => d && new Promise((ok) => {
      try {
        const tx = d.transaction('daten', mode);
        const req = fn(tx.objectStore('daten'));
        tx.oncomplete = () => ok(req.result);
        tx.onerror = tx.onabort = () => ok(null);
      } catch (e) { ok(null); }
    }));
  }
  const files = {};   // Dateiname -> Promise der aufbereiteten Gebiete
  function getFile(name) {
    if (!files[name]) {
      files[name] = store('readonly', (s) => s.get(name)).then((c) => {
        if (c && c.v === DATA_VERSION) return c.data;
        return fetch(DATA_URL + name + '?v=' + encodeURIComponent(DATA_VERSION), { credentials: 'omit' })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((data) => { store('readwrite', (s) => s.put({ v: DATA_VERSION, data }, name)); return data; });
      }).then(prepare);
      files[name].catch(() => { delete files[name]; });   // beim nächsten Mal neu versuchen
    }
    return files[name];
  }

  /* TopoJSON: jede Grenzlinie („arc“) steht nur einmal in der Datei. Daraus werden hier
   * die Linien als [Breite, Länge] und je Gebiet die Ringe (als Liste von Liniennummern). */
  function prepare(topo) {
    const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
    const arcs = topo.arcs.map((a) => {
      let x = 0, y = 0;
      return a.map((p) => { x += p[0]; y += p[1]; return [y * sy + ty, x * sx + tx]; });
    });
    const users = arcs.map(() => []);   // Liniennummer -> Schlüssel der Gebiete, die sie nutzen
    const areas = Object.values(topo.objects)[0].geometries.filter((g) => g.arcs).map((g) => {
      const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
      const box = [90, 180, -90, -180];
      for (const i of polys.flat(2)) {
        const n = i < 0 ? ~i : i;
        users[n].push(g.properties.id);
        for (const [la, lo] of arcs[n]) {
          if (la < box[0]) box[0] = la;
          if (lo < box[1]) box[1] = lo;
          if (la > box[2]) box[2] = la;
          if (lo > box[3]) box[3] = lo;
        }
      }
      return { id: g.properties.id, name: areaName(g.properties), at: g.properties.p, polys, box };
    });
    return { arcs, users, areas };
  }
  function areaName(p) {
    if (/kreisfreie stadt|stadtkreis/i.test(p.b)) return p.n + ' (Stadt)';
    if (/^(land)?kreis$/i.test(p.b) && !/region|kreis/i.test(p.n)) return (p.b === 'Kreis' ? 'Kreis ' : 'LK ') + p.n;
    return p.n;
  }
  // Punkt im Gebiet? Gerade-ungerade-Regel über alle Ringe, Löcher fallen dadurch heraus.
  function contains(data, a, la, lo) {
    if (la < a.box[0] || la > a.box[2] || lo < a.box[1] || lo > a.box[3]) return false;
    let inside = false;
    for (const i of a.polys.flat(2)) {
      const pts = data.arcs[i < 0 ? ~i : i];
      for (let k = 1; k < pts.length; k++) {
        const [a1, o1] = pts[k - 1], [a2, o2] = pts[k];
        if ((a1 > la) !== (a2 > la) && lo < (o2 - o1) * (la - a1) / (a2 - a1) + o1) inside = !inside;
      }
    }
    return inside;
  }
  const areaAt = (data, ll) => (data ? data.areas.find((a) => contains(data, a, ll.lat, ll.lng)) : null);

  /* ---------- Zeichnen ---------- */
  let map, L, renderer, group, labelGroup, ctl;
  let kreise = null;           // Daten der Kreise, sobald geladen
  const gem = {};              // Landesschlüssel -> Daten der Gemeinden
  const lines = {};            // gezeichnete Linien: Ebene bzw. „gemeinde-03“ -> L.polyline

  function levelOf(ids) {
    const a = ids[0], b = ids.find((x) => x !== a);
    if (!b || a.slice(0, 2) !== b.slice(0, 2)) return 'land';
    if (a.slice(0, 3) !== b.slice(0, 3) && DISTRICTS[a.slice(0, 3)]) return 'bezirk';
    return 'kreis';
  }
  /* ---------- Auswahl der Gebiete ---------- */
  let picked = null;   // Schlüssel der gewählten Kreise, sobald die Daten da sind
  const isPicked = (id) => picked.has(id.slice(0, 5));
  function readPicked() {
    picked = new Set(kreise.areas.filter((a) => !S.areas || S.areas.some((p) => a.id.startsWith(p))).map((a) => a.id));
  }
  // Ganz gewählte Länder und Bezirke werden als ein Eintrag gespeichert. So gehört auch ein Kreis dazu,
  // den es erst mit neueren Grenzdaten gibt.
  function savePicked() {
    if (picked.size === kreise.areas.length) S.areas = null;
    else {
      const out = new Set();
      for (const id of picked) {
        const whole = [id.slice(0, 2), DISTRICTS[id.slice(0, 3)] ? id.slice(0, 3) : null]
          .find((p) => p && kreise.areas.every((a) => !a.id.startsWith(p) || picked.has(a.id)));
        out.add(whole || id);
      }
      S.areas = [...out].sort();
    }
    for (const k of Object.keys(lines)) { group.removeLayer(lines[k]); delete lines[k]; }
    byLevel = null;
    changed();
  }

  function visibleStates() {
    const v = map.getBounds(), out = new Set();
    const s = v.getSouth(), w = v.getWest(), n = v.getNorth(), e = v.getEast();
    for (const a of kreise.areas) if (picked.has(a.id) && a.box[0] <= n && a.box[2] >= s && a.box[1] <= e && a.box[3] >= w) out.add(a.id.slice(0, 2));
    return out;
  }
  const styleOf = (lv) => ({ color: S.color[lv.id], weight: lv.weight, opacity: S.opacity / 100, dashArray: lv.id === 'gemeinde' ? '4 4' : null });
  function setLine(key, lv, pts) {
    if (!lines[key]) lines[key] = L.polyline(pts(), Object.assign({ renderer, pane: 'lkrPane', interactive: false, fill: false }, styleOf(lv)));
    else lines[key].setStyle(styleOf(lv));
    return lines[key];
  }

  // Eine Grenze gehört zur höchsten Ebene, die sie trennt. Ist diese ausgeschaltet,
  // wird sie von der nächsten eingeschalteten Ebene darunter mitgezeichnet.
  let byLevel = null;
  // Am Rand der Auswahl springt notfalls die nächste Ebene darüber ein, damit der Umriss geschlossen bleibt.
  function drawnLevel(level, edge) {
    const from = LEVELS.findIndex((l) => l.id === level);
    return LEVELS.slice(from, 3).find((l) => S.show[l.id]) || (edge ? LEVELS.slice(0, from).reverse().find((l) => S.show[l.id]) : null);
  }

  function draw() {
    if (!map) return;
    if (!S.on || !kreise) { group.clearLayers(); labelGroup.clearLayers(); updateInfo(); return; }
    if (!byLevel) {
      byLevel = {};
      kreise.arcs.forEach((a, i) => {
        const ids = [...new Set(kreise.users[i])], inside = ids.filter(isPicked).length;
        if (!inside) return;
        const key = levelOf(ids) + (inside < ids.length ? '-rand' : '');
        (byLevel[key] = byLevel[key] || []).push(a);
      });
    }
    const want = [];
    if (S.show.gemeinde && map.getZoom() >= GEM_ZOOM) {
      for (const st of visibleStates()) {
        if (gem[st]) want.push(setLine('gemeinde-' + st, LEVELS[3], () => gem[st].arcs.filter((a, i) => gem[st].users[i].some(isPicked))));
        else loadGem(st);
      }
    }
    for (const src of ['kreis', 'bezirk', 'land']) {
      for (const key of [src, src + '-rand']) {
        const lv = byLevel[key] && drawnLevel(src, key !== src);
        if (lv) want.push(setLine(key, lv, () => byLevel[key]));
      }
    }
    group.eachLayer((l) => { if (!want.includes(l)) group.removeLayer(l); });
    for (const l of want) group.addLayer(l);
    // Reihenfolge auf der Zeichenfläche: Gemeinden unten, Bundesländer oben
    for (const l of want) l.bringToFront();
    drawLabels();
    updateInfo();
  }

  function drawLabels() {
    labelGroup.clearLayers();
    if (!S.on || !S.labels || !kreise) return;
    const z = map.getZoom(), view = map.getBounds().pad(0.05);
    const add = (at, text, cls) => {
      if (!at || !view.contains([at[1], at[0]])) return;
      labelGroup.addLayer(L.marker([at[1], at[0]], { pane: 'lkrLabelPane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'lkr-label ' + cls, iconSize: [0, 0], html: h('span', null, text) }) }));
    };
    if (S.show.kreis && z >= KREIS_LABEL_ZOOM) for (const a of kreise.areas) if (picked.has(a.id)) add(a.at, a.name, 'lkr-kreis');
    if (S.show.gemeinde && z >= GEM_LABEL_ZOOM) {
      for (const st of visibleStates()) if (gem[st]) for (const a of gem[st].areas) if (isPicked(a.id)) add(a.at, a.name, 'lkr-gem');
    }
  }

  const loading = new Set();
  const failed = {};   // Landesschlüssel -> Zeitpunkt, damit ein Ausfall nicht bei jedem Verschieben neu anfragt
  function loadGem(st) {
    if (loading.has(st) || Date.now() - (failed[st] || 0) < 60e3) return;
    loading.add(st);
    setStatus('Gemeindegrenzen werden geladen …');
    getFile('gemeinden-' + st + '.json').then((d) => { gem[st] = d; loading.delete(st); if (!loading.size) setStatus(''); draw(); }, (e) => {
      loading.delete(st); failed[st] = Date.now();
      setStatus('Gemeindegrenzen konnten nicht geladen werden (' + e.message + ').', true);
    });
  }
  function start() {
    if (!S.on) { setStatus(''); draw(); return; }
    loadKreise().then(draw, () => {});
  }
  function loadKreise() {
    if (kreise) return Promise.resolve();
    setStatus('Grenzen werden geladen …');
    return getFile('kreise.json').then((d) => { kreise = d; readPicked(); setStatus(''); }, (e) => {
      setStatus('Grenzen konnten nicht geladen werden (' + e.message + '). Zum Wiederholen aus- und einschalten.', true);
      throw e;
    });
  }

  /* ---------- Gebiet unter der Maus ---------- */
  let mouse = null, frame = 0;
  function updateInfo() {
    if (!ctl) return;
    const box = ctl.info;
    if (!S.on || !S.info || !kreise) { box.style.display = 'none'; return; }
    const ll = mouse ? map.containerPointToLatLng(mouse) : map.getCenter();
    const k = areaAt(kreise, ll);
    box.style.display = '';
    box.textContent = '';
    if (!k) { box.append(h('span', { class: 'lkr-muted' }, 'außerhalb Deutschlands')); return; }
    const st = k.id.slice(0, 2);
    const g = S.show.gemeinde ? areaAt(gem[st], ll) : null;
    const rb = DISTRICTS[k.id.slice(0, 3)];
    box.append(h('b', null, k.name), g && g.name !== k.name.replace(' (Stadt)', '') ? h('div', null, g.name) : '',
      h('div', { class: 'lkr-muted' }, STATES[st] + (rb && S.show.bezirk ? ', Bezirk ' + rb : '')));
  }
  function onMouse(e) {
    mouse = e.containerPoint;
    if (!frame && S.on) frame = requestAnimationFrame(() => { frame = 0; updateInfo(); });
  }

  /* ---------- Knopf und Einstellungen auf der Karte ---------- */
  const CSS = `
  .lkr-ctl{--bg:#1e2126;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--btn:#33383f;--err:#ff7b72;--on:#ff9800;font:12px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;display:flex;flex-direction:column;align-items:flex-end;gap:4px}
  .lkr-ctl.light{--bg:#fff;--fg:#222;--fg2:#666;--line:#ccc;--btn:#f0f0f0;--err:#c9302c;--on:#b45f00}
  .lkr-ctl *{box-sizing:border-box}
  .lkr-bar{display:flex;border:1px solid var(--line);border-radius:4px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .lkr-bar button{border:0;margin:0;background:var(--bg);color:var(--fg);height:30px;padding:0 9px;cursor:pointer;font:inherit}
  .lkr-bar button+button{border-left:1px solid var(--line);padding:0 7px}
  .lkr-bar button:hover{background:var(--btn)}
  .lkr-bar button[aria-pressed=true]{color:var(--on);font-weight:600}
  .lkr-bar button:focus-visible{outline:2px solid var(--on);outline-offset:-2px}
  .lkr-panel,.lkr-info,.lkr-status{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:6px 9px;box-shadow:0 1px 4px rgba(0,0,0,.4);max-width:260px}
  .lkr-panel label{display:flex;align-items:center;gap:6px;margin:0 0 5px;font-weight:normal;color:var(--fg);cursor:pointer}
  .lkr-panel label span{flex:1}
  .lkr-panel input[type=checkbox]{margin:0}
  .lkr-panel input[type=color]{width:26px;height:18px;padding:0;border:1px solid var(--line);background:none;cursor:pointer}
  .lkr-panel input[type=range]{width:100px}
  .lkr-panel hr{border:0;border-top:1px solid var(--line);margin:6px 0}
  .lkr-panel{width:270px;max-width:270px;overflow-y:auto;overscroll-behavior:contain}
  .lkr-panel button{font:inherit;color:var(--fg);cursor:pointer}
  .lkr-fold{display:flex;align-items:center;gap:6px;border:0;background:none;padding:2px 0;margin:0}
  .lkr-panel>.lkr-fold{width:100%;text-align:left}
  .lkr-panel>.lkr-fold span:nth-child(2){flex:1}
  .lkr-arrow{display:inline-block;width:14px;text-align:center}
  .lkr-arrow:before{content:"▸"}
  .lkr-fold[aria-expanded=true] .lkr-arrow:before{content:"▾"}
  .lkr-fold:focus-visible,.lkr-tools button:focus-visible{outline:2px solid var(--on)}
  .lkr-gap{width:14px;flex:none}
  .lkr-tools{display:flex;gap:4px;margin:5px 0}
  .lkr-tools input{flex:1;min-width:0;border:1px solid var(--line);border-radius:3px;background:var(--btn);color:var(--fg);padding:2px 6px;font:inherit}
  .lkr-tools button{border:1px solid var(--line);border-radius:3px;background:var(--btn);padding:2px 7px}
  .lkr-row{display:flex;align-items:center;gap:4px}
  .lkr-row label{flex:1;margin:0;padding:2px 0}
  .lkr-row label .lkr-muted{flex:none}
  .lkr-sub{padding-left:16px}
  .lkr-muted{color:var(--fg2);font-size:11px}
  .lkr-info{pointer-events:none;text-align:right}
  .lkr-status.err{color:var(--err)}
  .leaflet-lkr-pane,.leaflet-lkr-pane *{pointer-events:none !important}
  .lkr-label span{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#fff;font:600 12px/1.1 -apple-system,Segoe UI,Roboto,Arial,sans-serif;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000}
  .lkr-label.lkr-gem span{font-size:10.5px;font-weight:500}
  `;
  function setStatus(text, err) {
    if (!ctl) return;
    ctl.status.textContent = text;
    ctl.status.className = 'lkr-status' + (err ? ' err' : '');
    ctl.status.style.display = text ? '' : 'none';
  }
  function changed() { save(); syncAttribution(); renderCtl(); draw(); }
  function toggle(on) { S.on = on; save(); syncAttribution(); renderCtl(); start(); }

  // Quellenangabe (Lizenzpflicht) nur, solange die Grenzen zu sehen sind
  let attributed = false;
  function syncAttribution() {
    if (!map.attributionControl || attributed === S.on) return;
    attributed = S.on;
    map.attributionControl[S.on ? 'addAttribution' : 'removeAttribution'](DATA_SOURCE);
  }

  function renderCtl() {
    ctl.root.classList.toggle('light', S.theme === 'light');
    ctl.main.setAttribute('aria-pressed', String(S.on));
    ctl.main.title = S.on ? 'Grenzen ausblenden' : 'Grenzen von Landkreisen und Bundesländern einblenden';
  }
  function openPanel(open) {
    const p = ctl.panel;
    p.style.display = open ? '' : 'none';
    ctl.more.setAttribute('aria-expanded', String(open));
    if (!open) return;
    p.textContent = '';
    p.style.maxHeight = Math.max(180, map.getSize().y - 130) + 'px';   // passt auch auf kleine Karten
    const check = (text, get, set, extra) => h('label', null,
      h('input', { type: 'checkbox', checked: get(), onchange: (e) => { set(e.target.checked); changed(); } }), h('span', null, text), extra);
    p.append(
      ...LEVELS.map((l) => check(l.name + (l.id === 'gemeinde' ? ' (nur nah herangezoomt)' : ''), () => S.show[l.id], (v) => { S.show[l.id] = v; },
        h('input', { type: 'color', value: S.color[l.id], 'aria-label': 'Farbe ' + l.name, oninput: (e) => { S.color[l.id] = e.target.value; changed(); } }))),
      h('hr'),
      ...areaTree(),
      h('hr'),
      check('Namen auf der Karte', () => S.labels, (v) => { S.labels = v; }),
      check('Gebiet unter der Maus anzeigen', () => S.info, (v) => { S.info = v; }),
      h('label', null, h('span', null, 'Deckkraft'), h('input', { type: 'range', min: 20, max: 100, step: 5, value: S.opacity, oninput: (e) => { S.opacity = +e.target.value; changed(); } })));
  }

  /* ---------- Auswahlmenü: Land > Regierungsbezirk > Kreis ---------- */
  let treeOpen = false;
  function areaTree() {
    const sum = h('span', { class: 'lkr-muted' });
    const box = h('div', { class: 'lkr-tree', style: { display: treeOpen ? '' : 'none' } });
    const btn = h('button', { type: 'button', class: 'lkr-fold', 'aria-expanded': String(treeOpen), onclick: () => {
      treeOpen = !treeOpen;
      btn.setAttribute('aria-expanded', String(treeOpen));
      box.style.display = treeOpen ? '' : 'none';
      if (treeOpen) fill();
    } }, h('span', { class: 'lkr-arrow' }), h('span', null, 'Gebiete auswählen'), sum);
    const summary = () => {
      sum.textContent = !S.areas ? 'alle' : !picked ? 'eigene Auswahl' : picked.size ? picked.size + ' von ' + kreise.areas.length : 'keine';
    };
    summary();

    function fill() {
      if (box.firstChild) return;
      loadKreise().then(() => {
        if (box.firstChild) return;
        const byName = (a, b) => a.name.localeCompare(b.name, 'de');
        const sync = [];
        const set = (ids, on) => { for (const id of ids) picked[on ? 'add' : 'delete'](id); savePicked(); refresh(); };
        const refresh = () => { sync.forEach((f) => f()); summary(); };
        // Eine Zeile mit Häkchen, bei Gruppen mit Pfeil und Unterzeilen
        const row = (name, ids, kids) => {
          const cb = h('input', { type: 'checkbox', onchange: () => set(ids, cb.checked) });
          const count = kids && h('span', { class: 'lkr-muted' });
          const sub = kids && h('div', { class: 'lkr-sub', style: { display: 'none' } }, kids.map((k) => k.el));
          const arrow = kids ? h('button', { type: 'button', class: 'lkr-fold', 'aria-label': name + ' aufklappen', 'aria-expanded': 'false', onclick: () => open(sub.style.display === 'none') }, h('span', { class: 'lkr-arrow' })) : h('span', { class: 'lkr-gap' });
          const open = (on) => { if (kids) { sub.style.display = on ? '' : 'none'; arrow.setAttribute('aria-expanded', String(on)); } };
          sync.push(() => {
            const n = ids.filter((id) => picked.has(id)).length;
            cb.checked = n === ids.length;
            cb.indeterminate = n > 0 && n < ids.length;
            if (count) count.textContent = n + '/' + ids.length;
          });
          const el = h('div', null, h('div', { class: 'lkr-row' }, arrow, h('label', null, cb, h('span', null, name), count)), sub);
          // Suche: Treffer zeigen, Gruppen mit Treffern aufklappen. Passt die Gruppe selbst, bleibt alles darin sichtbar.
          const filter = (q, all) => {
            const own = all || name.toLowerCase().includes(q);
            const inner = kids ? kids.map((k) => k.filter(q, own)).some(Boolean) : false;
            el.style.display = own || inner ? '' : 'none';
            open(!!q && inner && !own);
            return own || inner;
          };
          return { el, filter };
        };
        const kreisRows = (list) => list.slice().sort(byName).map((a) => row(a.name, [a.id]));
        const rows = Object.entries(STATES).map(([st, name]) => ({ st, name })).sort(byName).map(({ st, name }) => {
          const list = kreise.areas.filter((a) => a.id.startsWith(st)), ids = list.map((a) => a.id);
          if (list.length === 1) return row(name, ids);
          const rbs = Object.keys(DISTRICTS).filter((d) => d.startsWith(st)).map((d) => ({ d, name: DISTRICTS[d] })).sort(byName);
          if (!rbs.length) return row(name, ids, kreisRows(list));
          return row(name, ids, rbs.map(({ d, name: n }) => {
            const part = list.filter((a) => a.id.startsWith(d));
            return row('Bezirk ' + n, part.map((a) => a.id), kreisRows(part));
          }));
        });
        const every = kreise.areas.map((a) => a.id);
        box.append(
          h('div', { class: 'lkr-tools' },
            h('input', { type: 'search', placeholder: 'Gebiet suchen …', 'aria-label': 'Gebiet suchen', oninput: (e) => { const q = e.target.value.trim().toLowerCase(); rows.forEach((x) => x.filter(q)); } }),
            h('button', { type: 'button', onclick: () => set(every, true) }, 'Alle'),
            h('button', { type: 'button', onclick: () => set(every, false) }, 'Keine')),
          ...rows.map((x) => x.el));
        refresh();
      }, () => {});
    }
    if (treeOpen) fill();
    return [btn, box];
  }

  function build() {
    map = window.map; L = window.L;
    document.head.append(h('style', { id: 'lkr-style' }, CSS));
    // Eigene Ebene zwischen Overlays (400, z. B. Heatmap) und Markern (600), lässt alle Klicks durch
    map.createPane('lkrPane').classList.add('leaflet-lkr-pane');
    map.getPane('lkrPane').style.zIndex = 410;
    // Namen über den Markern, sonst verschwinden sie in dicht bebauten Gegenden
    map.createPane('lkrLabelPane').classList.add('leaflet-lkr-pane');
    map.getPane('lkrLabelPane').style.zIndex = 610;
    renderer = L.canvas({ pane: 'lkrPane', padding: 0.3 });
    group = L.layerGroup().addTo(map);
    labelGroup = L.layerGroup().addTo(map);

    ctl = {
      main: h('button', { type: 'button', onclick: () => toggle(!S.on) }, 'Grenzen'),
      more: h('button', { type: 'button', title: 'Einstellungen der Grenzen', 'aria-label': 'Einstellungen der Grenzen', 'aria-expanded': 'false', onclick: () => openPanel(ctl.panel.style.display === 'none') }, '▾'),
      panel: h('div', { class: 'lkr-panel', style: { display: 'none' } }),
      info: h('div', { class: 'lkr-info', style: { display: 'none' } }),
      status: h('div', { class: 'lkr-status', role: 'status', style: { display: 'none' } }),
    };
    ctl.root = h('div', { class: 'lkr-ctl leaflet-control' }, h('div', { class: 'lkr-bar' }, ctl.main, ctl.more), ctl.panel, ctl.status, ctl.info);
    L.DomEvent.disableClickPropagation(ctl.root);
    L.DomEvent.disableScrollPropagation(ctl.root);
    const C = L.Control.extend({ options: { position: 'topright' }, onAdd: () => ctl.root });
    new C().addTo(map);

    map.on('moveend', () => { if (S.on) draw(); });
    map.on('mousemove', onMouse);
    map.on('mouseout', () => { mouse = null; if (S.on) updateInfo(); });
    renderCtl();
    syncAttribution();
    start();
    addProfileEntry();
  }

  /* ---------- Eintrag im Profil-Menü (öffnet die Einstellungen an der Karte) ---------- */
  function openFromMenu() {
    ctl.root.scrollIntoView({ block: 'center' });
    openPanel(true);
  }
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lkr-nav')) return;
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') {
      anchor.after(h('li', { id: 'lkr-nav', role: 'presentation' },
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); openFromMenu(); } },
          h('span', { class: 'glyphicon glyphicon-globe', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
          'Landkreise')));
      return;
    }
    if (tries < 20) setTimeout(() => addProfileEntry(tries + 1), 500);
  }

  // Die Karte wird vom Spiel angelegt, manchmal erst nach diesem Script
  (function wait(n) {
    if (window.L && window.map instanceof window.L.Map) { build(); return; }
    if (n < 60) setTimeout(() => wait(n + 1), 500);
    else console.warn('[Landkreise] Karte nicht gefunden, Overlay nicht verfügbar.');
  })(0);
})();
