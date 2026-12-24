/*
 * Kern der Skriptzentrale. build.js setzt diesen Code zusammen mit allen
 * Einzelskripten zu LSS-Skriptzentrale.user.js zusammen.
 * Platzhalter: __MANAGER_VERSION__ und __MODULE_LIST__ (wird vom Build ersetzt).
 */
(function () {
  'use strict';
  const VERSION = '__MANAGER_VERSION__';
  const CFG_KEY = 'lssSkriptzentrale.v1';

  /*
   * Wichtig: Die Skriptzentrale selbst macht im Spiel nichts. Sie startet nur die
   * eingeschalteten Module, zeigt ein Menü zum Ein-/Ausschalten und sichert
   * Einstellungen. Alles, was ein Modul im Spiel tut, bleibt wie im Einzelskript.
   */

  const MODULES = __MODULE_LIST__;

  /* ---------- Automatische Sicherung ----------
   * Das Zusatzskript „LSS Sicherung“ (sicherung/) bewahrt eine Kopie im Speicher von Tampermonkey auf,
   * die das Löschen von Cookies und Websitedaten übersteht. Gesichert werden alle localStorage-Einträge
   * eigener Module: Schlüssel „lss“ + Großbuchstabe. Neue Module sind damit von selbst dabei.
   * Eine Marke im localStorage zeigt, dass der Stand im Browser gilt. Fehlt sie, obwohl es eine
   * Sicherung gibt, wurden die Websitedaten gelöscht: Dann wird wiederhergestellt statt überschrieben.
   * Die Statistik hat ihre eigene Datenbank und sichert sie selbst über dasselbe Zusatzskript.
   */
  const SAFE = (function () {
    const URL_INSTALL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js';
    const MARK = 'lssSkriptzentrale.sicherung';
    const KEY = 'browser:' + location.host;
    const OWN = /^lss[A-Z]/;
    const SKIP = /^lssVerbandsLehrgaenge\.(auswahl|plan|protokoll)$/;   // laufende Aktionen, veraltet nach dem Wiederherstellen
    const st = { on: false, at: 0, restored: 0, error: null, url: URL_INSTALL };
    let saved = null, n = 0;
    // Das Zusatzskript antwortet, noch während dispatchEvent läuft
    function ask(op, value) {
      const id = 'zentrale-' + (++n);
      let a = null;
      const on = (e) => { try { const x = JSON.parse(e.detail); if (x.id === id) a = x; } catch (err) { /* fremde Meldung */ } };
      document.addEventListener('lss-sicherung:antwort', on);
      document.dispatchEvent(new CustomEvent('lss-sicherung:frage', { detail: JSON.stringify({ id, op, key: KEY, value }) }));
      document.removeEventListener('lss-sicherung:antwort', on);
      if (!a) return undefined;
      if (!a.ok) throw new Error(a.error);
      return a.value == null ? null : a.value;
    }
    function collect() {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      const data = {};
      keys.filter((k) => OWN.test(k) && k !== MARK && !SKIP.test(k)).sort().forEach((k) => { data[k] = localStorage.getItem(k); });
      return data;
    }
    // all: Die Sicherung ersetzt auch vorhandene Einträge. Sonst füllt sie nur Lücken.
    function restore(all) {
      const raw = ask('get');
      if (raw == null) return;
      const b = JSON.parse(raw);
      if (!b || !b.data || typeof b.data !== 'object') throw new Error('Die Sicherung ist beschädigt.');
      for (const [k, v] of Object.entries(b.data)) {
        const cur = localStorage.getItem(k);
        if (!OWN.test(k) || typeof v !== 'string' || cur === v || (cur != null && !all)) continue;
        localStorage.setItem(k, v);
        st.restored++;
      }
    }
    // first: vor dem Start der Module gilt die Sicherung. Später gilt, was die Module schon geschrieben haben.
    function run(first) {
      try {
        st.on = ask('ping') !== undefined;
        if (!st.on) return;
        if (localStorage.getItem(MARK) == null) restore(first);
        const data = collect(), text = JSON.stringify(data);
        if (text !== saved && Object.keys(data).length) {
          ask('set', JSON.stringify({ at: Date.now(), data }));
          saved = text;
        }
        if (saved) localStorage.setItem(MARK, '1');
        st.at = Date.now();
        st.error = null;
      } catch (e) { st.error = String((e && e.message) || e); console.warn('[Skriptzentrale] Sicherung:', e); }
    }
    if (window.top === window) {
      run(true);
      setInterval(() => run(false), 5 * 60 * 1000);
      window.addEventListener('pagehide', () => run(false));
      document.addEventListener('visibilitychange', () => { if (document.hidden) run(false); });
    }
    st.run = () => run(false);
    return st;
  })();

  /* ---------- eigene Einstellungen ---------- */
  function loadCfg() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem(CFG_KEY)); } catch (e) { c = null; }
    c = Object.assign({ theme: 'dark', enabled: {} }, c || {});
    if (!c.enabled || typeof c.enabled !== 'object') c.enabled = {};
    return c;
  }
  let CFG = loadCfg();
  function saveCfg() { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); }
  const isOn = (m) => CFG.enabled[m.id] !== false;   // neue Module sind an

  /* ---------- Gemeinsame Datenbasis ----------
   * Wachen, Fahrzeuge usw. werden nur einmal vom Spiel geladen und für alle Module
   * zwischengespeichert: im Arbeitsspeicher (auch für Einsatz-/Fahrzeugfenster, die
   * die Hauptseite mitbenutzen) und in der IndexedDB des Browsers (übersteht Neuladen).
   * Module fragen über window.__lssData.get(url) an. Ohne Skriptzentrale holen sie
   * die Daten wie bisher selbst.
   */
  const DATA = (function () {
    // Einsatzfenster liegen in einem iframe derselben Seite: dort die Datenbasis der Hauptseite nutzen
    try { if (window.top !== window && window.top.__lssData && window.top.__lssData.get) return window.top.__lssData; } catch (e) { /* fremde Seite */ }
    const MIN = 60 * 1000;
    // Wie lange Daten als frisch gelten. Alles andere: 2 Minuten, nur im Arbeitsspeicher.
    const SOURCES = {
      '/api/buildings': { name: 'Gebäude', maxAge: 15 * MIN, persist: true },
      '/api/vehicles': { name: 'Fahrzeuge', maxAge: 15 * MIN, persist: true },
      '/api/alliance_buildings': { name: 'Verbandsgebäude', maxAge: 60 * MIN, persist: true },
      '/api/v1/aaos': { name: 'AAO', maxAge: 60 * MIN, persist: true },
    };
    const DEFAULT = { maxAge: 2 * MIN, persist: false };
    const FORCE_MIN_AGE = 30 * 1000;   // „neu laden“ innerhalb von 30 s nach dem letzten Abruf nutzt die eben geholten Daten
    const mem = {};       // url -> { at, data }
    const pending = {};   // url -> Promise (gleichzeitige Anfragen teilen sich einen Abruf)
    const stats = { net: 0, mem: 0, db: 0 };

    let dbp = null;
    function db() {
      if (!dbp) {
        dbp = new Promise((ok) => {
          try {
            const r = indexedDB.open('lssSkriptzentrale.daten', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('cache');
            r.onsuccess = () => ok(r.result);
            r.onerror = () => ok(null);
            r.onblocked = () => ok(null);
          } catch (e) { ok(null); }
        });
      }
      return dbp;
    }
    function dbDo(mode, fn) {
      return db().then((d) => d && new Promise((ok) => {
        try {
          const tx = d.transaction('cache', mode);
          const req = fn(tx.objectStore('cache'));
          tx.oncomplete = () => ok(req && req.result);
          tx.onerror = tx.onabort = () => ok(null);
        } catch (e) { ok(null); }
      })).catch(() => null);
    }
    const dbGet = (url) => dbDo('readonly', (s) => s.get(url));
    const dbPut = (url, entry) => dbDo('readwrite', (s) => s.put(entry, url));
    const dbDel = (url) => dbDo('readwrite', (s) => (url ? s.delete(url) : s.clear()));

    const cfgOf = (url) => SOURCES[url] || DEFAULT;
    const fresh = (e, maxAge) => e && Date.now() - e.at <= maxAge;

    function load(url, cfg) {
      if (pending[url]) return pending[url];
      stats.net++;
      pending[url] = fetch(url, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(url + ': HTTP ' + r.status))))
        .then((data) => {
          const e = { at: Date.now(), data };
          mem[url] = e;
          if (cfg.persist) dbPut(url, e);
          return data;
        })
        .finally(() => { delete pending[url]; });
      return pending[url];
    }

    /* get(url, { maxAge, force }) – JSON von url, aus dem Zwischenspeicher, wenn frisch genug */
    function get(url, opts) {
      opts = opts || {};
      const cfg = cfgOf(url);
      const maxAge = opts.maxAge != null ? opts.maxAge : cfg.maxAge;
      if (opts.force && !fresh(mem[url], FORCE_MIN_AGE)) return load(url, cfg);
      if (fresh(mem[url], maxAge)) { stats.mem++; return Promise.resolve(mem[url].data); }
      if (pending[url]) return pending[url];
      if (!cfg.persist) return load(url, cfg);
      return dbGet(url).then((e) => {
        if (fresh(e, maxAge) && !(mem[url] && mem[url].at > e.at)) { mem[url] = e; stats.db++; return e.data; }
        return load(url, cfg);
      });
    }
    function invalidate(url) {
      if (url) delete mem[url]; else Object.keys(mem).forEach((k) => delete mem[k]);
      return dbDel(url || null);
    }
    // Nach einer eigenen Änderung (z. B. Fahrzeug umbenannt) den gespeicherten Eintrag anpassen,
    // statt alles neu zu laden. fn bekommt das Objekt und darf es ändern.
    function patch(url, id, fn) {
      const e = mem[url];
      if (!e || !Array.isArray(e.data)) return false;
      const o = e.data.find((x) => x && String(x.id) === String(id));
      if (!o) return false;
      fn(o);
      if (cfgOf(url).persist) dbPut(url, e);
      return true;
    }
    function age(url) { const e = mem[url]; return e ? Date.now() - e.at : null; }
    const list = (url) => (opts) => get(url, opts).then((d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : [])));

    const api = {
      version: 1,
      get, invalidate, patch, age, stats,
      sources: () => Object.entries(SOURCES).map(([url, c]) => ({ url, name: c.name, maxAge: c.maxAge, age: age(url), count: mem[url] && Array.isArray(mem[url].data) ? mem[url].data.length : null })),
      buildings: list('/api/buildings'),
      vehicles: list('/api/vehicles'),
      allianceBuildings: list('/api/alliance_buildings'),
      aaos: list('/api/v1/aaos'),
      building: (id, opts) => api.buildings(opts).then((l) => l.find((b) => String(b.id) === String(id)) || null),
      vehiclesOf: (bid, opts) => api.vehicles(opts).then((l) => l.filter((v) => String(v.building_id) === String(bid))),
    };
    return api;
  })();
  window.__lssData = DATA;

  /* ---------- Module starten ---------- */
  const STATUS = {};   // id -> { state: 'running'|'off'|'double'|'error', error }
  for (const m of MODULES) {
    if (!isOn(m)) { STATUS[m.id] = { state: 'off' }; continue; }
    if (m.hook && window[m.hook]) { STATUS[m.id] = { state: 'double' }; continue; }   // läuft schon als Einzelskript
    try {
      m.run();
      STATUS[m.id] = { state: 'running' };
    } catch (e) {
      STATUS[m.id] = { state: 'error', error: String((e && e.message) || e) };
      console.error('[Skriptzentrale] Modul ' + m.name + ' konnte nicht starten:', e);
    }
  }
  const startedWith = {};
  MODULES.forEach((m) => { startedWith[m.id] = isOn(m); });

  window.__lssSkriptzentrale = { version: VERSION, modules: MODULES.map((m) => ({ id: m.id, name: m.name, version: m.version })), status: STATUS, backup: SAFE };

  // Ab hier nur noch die Oberfläche: nur auf der Hauptseite, nicht in Einsatz-/Fahrzeugfenstern
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;

  /* ---------- kleine Helfer ---------- */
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
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const readRaw = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  function readJson(k) { const r = readRaw(k); if (r == null) return undefined; try { return JSON.parse(r); } catch (e) { return r; } }
  const allKeys = () => [CFG_KEY].concat(...MODULES.map((m) => m.storeKeys));
  const fmtBytes = (n) => n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB';
  function sizeOf(m) { return m.storeKeys.reduce((s, k) => s + ((readRaw(k) || '').length), 0); }

  /* ---------- Stil ---------- */
  const CSS = `
  #lsz-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsz-box{--bg:#1e2126;--bg2:#262a30;--bg3:#2b3037;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--sw-off:#4a505a}
  #lsz-box.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--sw-off:#c4c4c4}
  #lsz-box{background:var(--bg);color:var(--fg);width:min(860px,96vw);max-height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsz-box *{box-sizing:border-box}
  #lsz-box,#lsz-box p,#lsz-box label,#lsz-box span,#lsz-box h3,#lsz-box h4{color:var(--fg)}
  #lsz-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsz-box header h3{margin:0;font-size:16px;flex:1}
  #lsz-box .muted{color:var(--fg2) !important}
  #lsz-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lsz-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lsz-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lsz-body{flex:1;overflow:auto;padding:12px 14px}
  #lsz-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:20px}
  #lsz-foot:empty{display:none}
  .lsz-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:4px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lsz-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .lsz-btn.danger{border-color:var(--err);color:var(--err)}
  .lsz-btn:disabled{opacity:.5;cursor:default}
  .lsz-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  .lsz-card{border:1px solid var(--line);border-radius:6px;padding:10px 12px;margin-bottom:10px;background:var(--bg2);display:flex;gap:12px;align-items:flex-start}
  .lsz-card.off{opacity:.65}
  .lsz-card .lsz-main{flex:1;min-width:0}
  .lsz-card h4{margin:0 0 2px;font-size:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lsz-card p{margin:2px 0 6px}
  .lsz-card .lsz-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .lsz-chip{font-size:11px;font-weight:normal;border-radius:10px;padding:1px 8px;border:1px solid var(--line);color:var(--fg2)}
  .lsz-chip.running{border-color:var(--ok);color:var(--ok) !important}
  .lsz-chip.pending,.lsz-chip.double{border-color:var(--warn);color:var(--warn) !important}
  .lsz-chip.error{border-color:var(--err);color:var(--err) !important}
  .lsz-sw{position:relative;display:inline-block;width:38px;height:22px;flex:none;margin-top:2px;cursor:pointer}
  .lsz-sw input{opacity:0;width:0;height:0;position:absolute}
  .lsz-sw span{position:absolute;inset:0;background:var(--sw-off);border-radius:11px;transition:.15s}
  .lsz-sw span:before{content:"";position:absolute;width:16px;height:16px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s}
  .lsz-sw input:checked+span{background:var(--ok)}
  .lsz-sw input:checked+span:before{transform:translateX(16px)}
  .lsz-sw input:focus-visible+span{outline:2px solid var(--accent);outline-offset:2px}
  .lsz-banner{border:1px solid var(--warn);border-radius:6px;padding:8px 12px;margin-bottom:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .lsz-banner span{color:var(--warn) !important;flex:1}
  #lsz-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lsz-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px;color:var(--fg)}
  #lsz-box textarea,#lsz-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lsz-box textarea{width:100%;min-height:120px;font-family:Consolas,Menlo,monospace;font-size:12px}
  #lsz-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsz-box .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lsz-box table{border-collapse:collapse;width:100%}
  #lsz-box td,#lsz-box th{border-bottom:1px solid var(--line);padding:3px 6px;text-align:left;color:var(--fg)}
  #lsz-box code{background:var(--bg3);padding:0 3px;border-radius:3px;color:var(--fg)}
  #lsz-box .ok{color:var(--ok) !important}
  #lsz-box .err{color:var(--err) !important}
  `;
  // Die Menüeinträge der Module werden ausgeblendet: geöffnet wird über die Skriptzentrale
  const launchIds = MODULES.filter((m) => STATUS[m.id].state === 'running' && !m.menuVisible).flatMap((m) => m.launchIds);
  const hideCss = launchIds.length ? launchIds.map((id) => '#' + id).join(',') + '{display:none !important}' : '';
  document.head.append(h('style', { id: 'lsz-style' }, CSS + hideCss));

  /* ---------- Einstellungen eines Moduls öffnen ---------- */
  // Die Module legen ihren (versteckten) Menüeintrag selbst an. Der wird hier angeklickt.
  function findLauncher(m) {
    for (const id of m.launchIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const a = el.tagName === 'A' || el.tagName === 'BUTTON' ? el : el.querySelector('a,button');
      if (a) return a;
    }
    return null;
  }
  function openModule(m, btn) {
    const a = findLauncher(m);
    if (a) { closeUI(); a.click(); return; }
    // Module warten bis zu 10 s auf das Profil-Menü, bevor sie ihren Eintrag anlegen
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'lädt …';
    let n = 0;
    const iv = setInterval(() => {
      const a2 = findLauncher(m);
      if (a2 || ++n > 30) {
        clearInterval(iv);
        btn.disabled = false; btn.textContent = old;
        if (a2) { closeUI(); a2.click(); } else setFoot(h('span', { class: 'err' }, m.name + ': Einstellungen nicht gefunden. Seite neu laden und nochmal versuchen.'));
      }
    }, 400);
  }

  /* ---------- Fenster ---------- */
  let tab = 'modules';
  function closeUI() {
    const ov = document.getElementById('lsz-overlay');
    if (ov) ov.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) { if (e.key === 'Escape') { e.stopPropagation(); closeUI(); } }
  function setFoot(...kids) { const f = document.getElementById('lsz-foot'); if (f) { f.innerHTML = ''; f.append(...kids); } }

  function openUI(which) {
    closeUI();
    if (which) tab = which;
    const ov = h('div', { id: 'lsz-overlay', onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lsz-box', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Skriptzentrale' },
        h('header', null,
          h('h3', null, 'Skriptzentrale ', h('span', { class: 'muted', style: { fontSize: '12px', fontWeight: 'normal' } }, 'v' + VERSION)),
          // Übersichten (z. B. Personal-Übersicht) direkt aus der Skriptzentrale öffnen
          MODULES.filter((m) => m.menuVisible && STATUS[m.id].state === 'running' && m.launchIds.length).map((m) =>
            h('button', { class: 'lsz-btn', title: m.description, onclick: (e) => openModule(m, e.currentTarget) }, m.name)),
          h('button', { class: 'lsz-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lsz-tabs' },
          [['modules', 'Module'], ['data', 'Daten'], ['backup', 'Sicherung'], ['look', 'Darstellung']].map(([k, l]) =>
            h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lsz-body' }),
        h('div', { id: 'lsz-foot' })));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    render();
  }

  function render() {
    const box = document.getElementById('lsz-box');
    if (!box) return;
    box.className = CFG.theme === 'light' ? 'light' : '';
    box.querySelectorAll('#lsz-tabs button').forEach((b, i) => b.classList.toggle('on', ['modules', 'data', 'backup', 'look'][i] === tab));
    const body = document.getElementById('lsz-body');
    body.innerHTML = '';
    setFoot();
    if (tab === 'modules') renderModules(body);
    else if (tab === 'data') renderData(body);
    else if (tab === 'backup') renderBackup(body);
    else renderLook(body);
  }

  function pendingReload() { return MODULES.some((m) => isOn(m) !== startedWith[m.id]); }
  function reloadBanner(text) {
    return h('div', { class: 'lsz-banner' },
      h('span', null, text || 'Änderungen wirken erst nach dem Neuladen der Seite.'),
      h('button', { class: 'lsz-btn primary', onclick: () => location.reload() }, 'Jetzt neu laden'));
  }

  function statusChip(m) {
    const st = STATUS[m.id];
    if (isOn(m) !== startedWith[m.id]) return h('span', { class: 'lsz-chip pending' }, isOn(m) ? 'startet nach Neuladen' : 'aus nach Neuladen');
    if (st.state === 'running') return h('span', { class: 'lsz-chip running' }, 'läuft');
    if (st.state === 'double') return h('span', { class: 'lsz-chip double', title: 'Dieses Skript ist zusätzlich einzeln in Tampermonkey installiert. Schalte das Einzelskript dort aus.' }, 'läuft schon als Einzelskript');
    if (st.state === 'error') return h('span', { class: 'lsz-chip error', title: st.error }, 'Fehler beim Start');
    return h('span', { class: 'lsz-chip' }, 'aus');
  }

  function renderModules(body) {
    if (pendingReload()) body.append(reloadBanner());
    if (MODULES.some((m) => STATUS[m.id].state === 'double')) {
      body.append(h('div', { class: 'lsz-banner' }, h('span', null,
        'Mindestens ein Modul ist zusätzlich als Einzelskript in Tampermonkey aktiv. Schalte die Einzelskripte dort aus, sonst laufen sie doppelt bzw. die Skriptzentrale überspringt sie.')));
    }
    for (const m of MODULES) {
      const on = isOn(m);
      const running = STATUS[m.id].state === 'running' && on === startedWith[m.id];
      const cb = h('input', { type: 'checkbox', checked: on, 'aria-label': m.name + ' einschalten', onchange: () => {
        CFG.enabled[m.id] = cb.checked; saveCfg(); render();
      } });
      let resetArmed = null;
      const resetBtn = h('button', { class: 'lsz-btn danger', disabled: !m.storeKeys.some((k) => readRaw(k) != null), onclick: () => {
        if (!resetArmed) {
          resetBtn.textContent = 'Wirklich zurücksetzen?';
          resetArmed = setTimeout(() => { resetArmed = null; resetBtn.textContent = 'Zurücksetzen'; }, 4000);
          return;
        }
        clearTimeout(resetArmed);
        m.storeKeys.forEach((k) => localStorage.removeItem(k));
        render();
        const b = document.getElementById('lsz-body');
        if (b) b.prepend(reloadBanner(m.name + ' ist zurückgesetzt. Seite neu laden, damit das Modul die Grundeinstellungen nutzt.'));
      } }, 'Zurücksetzen');
      const setBtn = m.launchIds.length
        ? h('button', { class: 'lsz-btn', disabled: !running, title: running ? '' : 'Nur verfügbar, wenn das Modul läuft', onclick: (e) => openModule(m, e.currentTarget) }, m.menuVisible ? 'Öffnen' : 'Einstellungen')
        : h('span', { class: 'muted' }, 'Einstellungen direkt auf der Seite, auf der das Modul arbeitet.');
      body.append(h('div', { class: 'lsz-card' + (on ? '' : ' off') },
        h('label', { class: 'lsz-sw', title: on ? 'Ausschalten' : 'Einschalten' }, cb, h('span')),
        h('div', { class: 'lsz-main' },
          h('h4', null, m.name, h('span', { class: 'muted', style: { fontWeight: 'normal', fontSize: '12px' } }, 'v' + m.version), statusChip(m)),
          h('p', { class: 'muted' }, m.description),
          h('div', { class: 'lsz-actions' }, setBtn, resetBtn,
            h('span', { class: 'muted', style: { fontSize: '11px', marginLeft: 'auto' } }, 'Gespeichert: ' + fmtBytes(sizeOf(m)))))));
    }
    body.append(h('p', { class: 'muted', style: { fontSize: '12px' } },
      'Ausgeschaltete Module werden beim nächsten Laden gar nicht gestartet. Ihre Einstellungen bleiben erhalten.'));
  }

  /* ---------- Sicherung ---------- */
  function buildExport() {
    const data = {};
    for (const k of allKeys()) { const v = readJson(k); if (v !== undefined) data[k] = v; }
    return { format: 'lss-skriptzentrale', version: VERSION, exportedAt: new Date().toISOString(),
      modules: MODULES.map((m) => ({ id: m.id, version: m.version })), data };
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = h('a', { href: url, download: name, style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function applyImport(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error('Das ist kein gültiges JSON.'); }
    if (!obj || obj.format !== 'lss-skriptzentrale' || !obj.data || typeof obj.data !== 'object') throw new Error('Das ist keine Sicherung der Skriptzentrale.');
    const known = new Set(allKeys());
    const done = [], skipped = [];
    for (const [k, v] of Object.entries(obj.data)) {
      if (!known.has(k)) { skipped.push(k); continue; }   // nur Schlüssel der eigenen Module
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      done.push(k);
    }
    CFG = loadCfg();
    return { done, skipped };
  }

  function renderBackup(body) {
    const io = h('textarea', { placeholder: 'Hier eine Sicherung einfügen, oder unten eine Datei wählen …', spellcheck: 'false' });
    const msg = h('div', { class: 'row' });
    const doImport = (text) => {
      msg.innerHTML = '';
      try {
        const r = applyImport(text);
        render();
        const b = document.getElementById('lsz-body');
        if (b) b.prepend(reloadBanner(r.done.length + ' Einträge übernommen' + (r.skipped.length ? ', ' + r.skipped.length + ' unbekannte übersprungen' : '') + '. Seite neu laden, damit alle Module sie nutzen.'));
      } catch (e) { msg.append(h('span', { class: 'err' }, e.message)); }
    };
    const file = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: () => {
      const f = file.files && file.files[0];
      if (!f) return;
      f.text().then((t) => { io.value = t; doImport(t); });
    } });
    const stamp = new Date().toISOString().slice(0, 10);
    SAFE.run();
    body.append(
      h('fieldset', null, h('legend', null, 'Automatische Sicherung'),
        SAFE.on
          ? h('p', null, h('span', { class: SAFE.error ? 'err' : 'ok' }, SAFE.error ? 'Fehlgeschlagen: ' + SAFE.error : 'Ist an.'), ' ',
            h('span', { class: 'muted' }, (SAFE.at ? 'Zuletzt ' + new Date(SAFE.at).toLocaleString('de-DE') + '. ' : '') + (SAFE.restored ? SAFE.restored + ' gelöschte Einträge wurden wiederhergestellt.' : '')))
          : h('p', null, h('span', { class: 'err' }, 'Nicht eingerichtet. '), h('a', { href: SAFE.url, target: '_blank', rel: 'noopener', style: { color: 'inherit', textDecoration: 'underline' } }, 'Sicherungs-Skript installieren'), ' und danach das Spiel neu laden.'),
        h('p', { class: 'muted' }, 'Bewahrt die Daten aller Module samt Statistik in Tampermonkey auf. Löschst du Cookies und Websitedaten, sind sie beim nächsten Laden des Spiels wieder da. Sie schützt nicht, wenn du das Sicherungs-Skript oder Tampermonkey entfernst, und gilt nur für diesen Browser. Für andere Geräte gibt es die Datei unten und die eigene Datei der Statistik.')),
      h('fieldset', null, h('legend', null, 'Exportieren'),
        h('p', { class: 'muted' }, 'Sichert die Einstellungen aller Module und der Skriptzentrale (welche Module an sind) in einer Datei. Damit kannst du sie auf einen anderen Rechner oder Browser mitnehmen.'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn primary', onclick: () => download('lss-skriptzentrale-' + stamp + '.json', JSON.stringify(buildExport(), null, 2)) }, 'Als Datei speichern'),
          h('button', { class: 'lsz-btn', onclick: (e) => {
            const t = JSON.stringify(buildExport());
            const btn = e.currentTarget;
            const ok = () => { btn.textContent = 'Kopiert ✓'; setTimeout(() => { btn.textContent = 'In Zwischenablage kopieren'; }, 2000); };
            if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => { io.value = t; io.select(); });
            else { io.value = t; io.select(); }
          } }, 'In Zwischenablage kopieren')),
        h('table', null, h('tbody', null, MODULES.map((m) => h('tr', null,
          h('td', null, m.name), h('td', { class: 'muted' }, m.storeKeys.map((k) => h('code', null, k)).reduce((a, c) => a.concat(a.length ? [' '] : [], c), [])),
          h('td', { class: 'muted' }, fmtBytes(sizeOf(m)))))))),
      h('fieldset', null, h('legend', null, 'Importieren'),
        h('p', { class: 'muted' }, 'Überschreibt die Einstellungen, die in der Sicherung stehen. Andere Daten im Browser werden nicht angefasst.'),
        io,
        h('div', { class: 'row', style: { marginTop: '6px' } },
          h('button', { class: 'lsz-btn primary', onclick: () => doImport(io.value) }, 'Eingefügten Text importieren'),
          h('button', { class: 'lsz-btn', onclick: () => file.click() }, 'Datei wählen …'), file),
        msg));
  }

  /* ---------- Daten (gemeinsamer Zwischenspeicher) ---------- */
  function renderData(body) {
    const fmtAge = (ms) => ms == null ? 'noch nicht geladen' : ms < 60000 ? 'vor ' + Math.max(1, Math.round(ms / 1000)) + ' s' : 'vor ' + Math.round(ms / 60000) + ' min';
    const rows = DATA.sources().map((s) => h('tr', null,
      h('td', null, s.name), h('td', { class: 'muted' }, h('code', null, s.url)),
      h('td', null, s.count == null ? '–' : s.count.toLocaleString('de-DE')),
      h('td', { class: 'muted' }, fmtAge(s.age)),
      h('td', { class: 'muted' }, 'frisch für ' + Math.round(s.maxAge / 60000) + ' min')));
    const st = DATA.stats;
    body.append(
      h('fieldset', null, h('legend', null, 'Gemeinsame Daten'),
        h('p', { class: 'muted' }, 'Wachen, Fahrzeuge, Verbandsgebäude und AAO werden nur einmal vom Spiel geladen und von allen Modulen gemeinsam genutzt. Der Zwischenspeicher übersteht das Neuladen der Seite. Ist er älter als angegeben, wird beim nächsten Bedarf neu geladen.'),
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Daten'), h('th', null, 'Quelle'), h('th', null, 'Einträge'), h('th', null, 'Stand'), h('th', null, ''))), h('tbody', null, rows)),
        h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Seit dem Laden der Seite: ' + st.net + ' Abrufe vom Spiel, ' + (st.mem + st.db) + ' aus dem Zwischenspeicher.'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: (e) => {
            const b = e.currentTarget; b.disabled = true; b.textContent = 'Lädt …';
            Promise.all(DATA.sources().map((s) => DATA.get(s.url, { force: true }).catch(() => null))).then(render);
          } }, 'Jetzt alles neu laden'),
          h('button', { class: 'lsz-btn danger', onclick: () => DATA.invalidate().then(render) }, 'Zwischenspeicher leeren'))));
  }

  /* ---------- Darstellung ---------- */
  function renderLook(body) {
    const sel = h('select', { onchange: () => { CFG.theme = sel.value; saveCfg(); render(); } },
      [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: CFG.theme === v }, l)));
    const res = h('span', { class: 'muted' });
    body.append(
      h('fieldset', null, h('legend', null, 'Farbschema'),
        h('div', { class: 'row' }, h('label', null, 'Skriptzentrale: '), sel),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: () => {
            let n = 0;
            for (const m of MODULES) {
              if (!m.themeKey) continue;
              let s = readJson(m.themeKey);
              if (!s || typeof s !== 'object') s = {};
              s.theme = CFG.theme;
              localStorage.setItem(m.themeKey, JSON.stringify(s));
              n++;
            }
            res.textContent = '';
            const b = document.getElementById('lsz-body');
            if (b) b.prepend(reloadBanner('Farbschema „' + (CFG.theme === 'light' ? 'Hell' : 'Dunkel') + '“ für ' + n + ' Module gesetzt. Seite neu laden, damit sie es übernehmen.'));
          } }, 'Für alle Module übernehmen'), res),
        h('p', { class: 'muted' }, 'Jedes Modul hat zusätzlich ein eigenes Farbschema in seinen Einstellungen. Der Knopf setzt es bei allen auf einmal.')));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lsz-nav')) return;
    const item = () => h('li', { id: 'lsz-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-th-list', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Skriptzentrale'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const ext = links.find((a) => /Erweiterungs-Manager/i.test(a.textContent));
    if (ext && ext.closest('li')) { ext.closest('li').after(item()); return; }
    if (tries < 6) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsz-float')) {
      document.body.append(h('button', { id: 'lsz-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '8px', zIndex: 9999 }, onclick: () => openUI() }, 'Skriptzentrale'));
    }
  }
  addProfileEntry();
  window.__lssSkriptzentrale.open = openUI;
  console.log('[Skriptzentrale] v' + VERSION + ': ' + MODULES.map((m) => m.name + ' ' + STATUS[m.id].state).join(', '));
})();
