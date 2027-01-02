/*
 * Kern der Skriptzentrale. build.js setzt diesen Code zusammen mit allen
 * Einzelskripten zu LSS-Skriptzentrale.user.js zusammen.
 * Platzhalter: __MANAGER_VERSION__, __NEWS_LIST__ (aus neuigkeiten.json) und __MODULE_LIST__ (wird vom Build ersetzt).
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
  const NEWS = __NEWS_LIST__;   // neueste zuerst: { datum, modul, version, text: [] }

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
    st.collect = collect;
    st.accepts = (k) => OWN.test(k) && k !== MARK && !SKIP.test(k);
    return st;
  })();

  /* ---------- Neuigkeiten: was wurde schon gezeigt? ----------
   * Gespeichert werden die Kennungen (Modul + Version) der gesehenen Einträge. Das muss vor dem Start der
   * Module stehen: Nur solange noch nichts gespeichert ist, sind neue Spieler zu erkennen. Für sie ist nichts „neu“.
   */
  const NEWS_KEY = 'lssSkriptzentrale.neuigkeiten';
  const newsId = (n) => n.modul + ' ' + n.version;
  function newsSeen() { try { const a = JSON.parse(localStorage.getItem(NEWS_KEY)); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
  // Nur ergänzen, nie ersetzen: Ein zweiter Tab mit älterer Version kennt die neuesten Einträge nicht und würde sie sonst wieder als ungelesen hinterlassen
  function saveNewsSeen(list) { try { localStorage.setItem(NEWS_KEY, JSON.stringify([...new Set((newsSeen() || []).concat(list.map(newsId)))])); } catch (e) { /* Speicher voll: dann kommt die Meldung noch einmal */ } }
  if (!newsSeen()) {
    const isNew = !Object.keys(SAFE.collect()).length;
    // Wer die Skriptzentrale schon nutzt, sieht beim ersten Mal nur den neuesten Tag, nicht die ganze Liste
    saveNewsSeen(isNew ? NEWS : NEWS.filter((n) => n.datum < NEWS[0].datum));
  }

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
  // Neue Module sind an. Erweiterungen (`const LSZ_KIND = 'erweiterung'`) ändern Spielseiten und sind aus, bis man sie einschaltet.
  const isOn = (m) => (m.ext ? CFG.enabled[m.id] === true : CFG.enabled[m.id] !== false);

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

    function load(url, cfg, force) {
      if (pending[url]) return pending[url];
      stats.net++;
      pending[url] = fetch(url, { credentials: 'include', cache: force ? 'no-cache' : 'default' })   // no-cache: beim Spiel nachfragen, ob sich etwas geändert hat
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
      if (opts.force && !fresh(mem[url], FORCE_MIN_AGE)) return load(url, cfg, true);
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
      if (cfgOf(url).persist) putSoon(url);
      return true;
    }
    // Viele Änderungen hintereinander (z. B. Personal zuweisen) nur einmal speichern, spätestens beim Verlassen der Seite
    const dirty = new Set();
    let putTimer = null;
    function putDirty() { clearTimeout(putTimer); putTimer = null; dirty.forEach((u) => { if (mem[u]) dbPut(u, mem[u]); }); dirty.clear(); }
    function putSoon(url) { dirty.add(url); if (!putTimer) putTimer = setTimeout(putDirty, 1000); }
    window.addEventListener('pagehide', putDirty);
    function age(url) { const e = mem[url]; return e ? Date.now() - e.at : null; }
    const list = (url) => (opts) => get(url, opts).then((d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : [])));

    const TYPES = __VEHICLE_TYPES__;   // Fahrzeugtypen: Nummer -> [Name, Besatzung], gepflegt in src/fahrzeuge.json
    const api = {
      version: 1,
      types: TYPES,
      typeName: (id) => (TYPES[id] || ['Typ ' + id])[0],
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

  // Ab hier nur noch die Oberfläche: auf der Hauptseite und im eigenen Tab, nicht in Einsatz-/Fahrzeugfenstern.
  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Skriptzentrale legt.
  // Hinter dem # darf der Reiter stehen, z. B. #lss-skriptzentrale/backup.
  const TAB_PATH = '/credits/daily', TAB_HASH = '#lss-skriptzentrale';
  const TAB = window.top === window && location.pathname === TAB_PATH && /^#lss-skriptzentrale(\/|$)/.test(location.hash);
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  // Symbol je Modul (Glyphicons lädt das Spiel ohnehin)
  const ICONS = { 'alarm-assistent': 'bell', 'ausbau-planer': 'calendar', 'ausbildungs-filter': 'filter', auslastung: 'dashboard', dashboard: 'th-large', einsatzfenster: 'modal-window', einsatzhelfer: 'info-sign', einsatzliste: 'list', 'erweiterungs-manager': 'wrench', gebaeudeansicht: 'list-alt', heatmap: 'map-marker', 'kleine-helfer': 'star', 'krankenhaus-uebersicht': 'plus-sign', landkreise: 'globe', namensgenerator: 'tags', 'personal-uebersicht': 'education', profil: 'user', schnellknoepfe: 'flash', sicherung: 'floppy-disk', sprechwuensche: 'earphone', 'sprechwunsch-assistent': 'phone-alt', statistik: 'stats', statuszaehler: 'signal', tagescredits: 'euro', uhr: 'time', 'verbandsschul-lehrgaenge': 'book', 'wachen-namensgenerator': 'home' };
  const icon = (m, css) => h('span', { class: 'glyphicon glyphicon-' + (ICONS[m.id] || 'cog'), 'aria-hidden': 'true', style: css || { width: '20px', marginRight: '6px', textAlign: 'center' } });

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
  #lsz-box,#lsz-ask,#lsz-hello,#lsz-news{--bg:#1e2126;--bg2:#262a30;--bg3:#2b3037;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--sw-off:#4a505a}
  #lsz-box.light,#lsz-ask.light,#lsz-hello.light,#lsz-news.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--sw-off:#c4c4c4}
  #lsz-box{background:var(--bg);color:var(--fg);width:min(860px,96vw);max-height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsz-box *{box-sizing:border-box}
  #lsz-box,#lsz-box p,#lsz-box label,#lsz-box span,#lsz-box h3,#lsz-box h4{color:var(--fg)}
  #lsz-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsz-box header h3{margin:0;font-size:16px;flex:1}
  #lsz-box .muted{color:var(--fg2) !important}
  #lsz-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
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
  #lsz-ask,#lsz-hello,#lsz-news{position:fixed;right:16px;bottom:16px;z-index:99999;width:min(340px,calc(100vw - 32px));background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.45);font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsz-ask p,#lsz-hello p,#lsz-news p{margin:0 0 10px;color:var(--fg)}
  #lsz-ask .row,#lsz-hello .row,#lsz-news .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #lsz-news ul,#lsz-box .lsz-news ul{margin:2px 0 10px;padding-left:18px;color:var(--fg)}
  #lsz-box .lsz-day{border-top:1px solid var(--line);padding:8px 0}
  #lsz-box .lsz-day summary{display:list-item;cursor:pointer;font-weight:600;font-size:14px;margin-bottom:6px}
  #lsz-news .list{max-height:min(320px,50vh);overflow:auto;margin-bottom:10px}
  .lsz-chip.new{border-color:var(--ok);color:var(--ok) !important}
  #lsz-ask .err{color:var(--err)}
  #lsz-box textarea,#lsz-box select,#lsz-box input[type=number],#lsz-box input[type=text]{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lsz-box textarea{width:100%;min-height:120px;font-family:Consolas,Menlo,monospace;font-size:12px}
  #lsz-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsz-box .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lsz-box table{border-collapse:collapse;width:100%}
  #lsz-box td,#lsz-box th{border-bottom:1px solid var(--line);padding:3px 6px;text-align:left;color:var(--fg)}
  #lsz-box code{background:var(--bg3);padding:0 3px;border-radius:3px;color:var(--fg)}
  #lsz-box .ok{color:var(--ok) !important}
  #lsz-box .err{color:var(--err) !important}
  #lsz-box a.lsz-btn{text-decoration:none;display:inline-block}
  #lsz-box header .lsz-sum{font-size:12px;font-weight:normal}
  #lsz-tabs .lsz-count{display:inline-block;min-width:16px;margin-left:5px;padding:0 5px;border-radius:8px;background:var(--accent);color:#fff;font-size:11px;font-weight:600;line-height:16px;text-align:center}
  #lsz-overlay.page{background:var(--bg0,#15171a);align-items:stretch;justify-content:stretch}
  #lsz-overlay.page.light{--bg0:#e9ebee}
  #lsz-overlay.page #lsz-box{width:min(1100px,100%);max-height:none;height:100%;margin:0 auto;border-radius:0;box-shadow:none}
  .lsz-sticky{position:sticky;top:-12px;z-index:2;background:var(--bg);padding-top:2px}
  .lsz-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
  #lsz-box .lsz-tools input[type=search]{flex:1;min-width:180px;border:1px solid var(--in-line);border-radius:4px;padding:5px 8px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  .lsz-seg{display:inline-flex;border:1px solid var(--in-line);border-radius:4px;overflow:hidden}
  .lsz-seg button{border:0;background:var(--btn);color:var(--fg2);padding:4px 10px;cursor:pointer;font:inherit}
  .lsz-seg button+button{border-left:1px solid var(--in-line)}
  .lsz-seg button.on{background:var(--accent);color:#fff}
  .lsz-quick{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg2)}
  .lsz-quick .lsz-pair{display:inline-flex}
  .lsz-quick .lsz-pair .lsz-btn:first-child{border-radius:4px 0 0 4px}
  .lsz-quick .lsz-pair .lsz-btn+.lsz-btn{border-radius:0 4px 4px 0;border-left:0;padding:4px 7px}
  #lsz-box h5.lsz-group{margin:14px 0 8px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--fg2)}
  .lsz-card p.lsz-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .lsz-card p.lsz-desc.open{display:block}
  .lsz-more{border:0;background:none;padding:0;color:var(--fg2);text-decoration:underline;cursor:pointer;font:inherit;font-size:12px;margin:-4px 0 6px}
  .lsz-link{border:0;background:none;padding:2px 4px;color:var(--fg2);cursor:pointer;font:inherit;font-size:12px;text-decoration:underline}
  .lsz-link.armed{color:var(--err) !important}
  .lsz-empty{padding:16px;text-align:center}
  .lsz-opts{margin-top:8px;padding-top:4px;border-top:1px solid var(--line)}
  #lsz-box .lsz-opt{margin:0 0 6px}
  #lsz-box .lsz-opt input[type=checkbox]{margin:0}
  #lsz-box .lsz-pair>label{min-width:270px}
  #lsz-box .lsz-with{display:inline-flex;align-items:center;gap:6px}
  mark.lsz-hit{background:var(--warn);color:#000;border-radius:2px;padding:0 1px}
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
  /* Verbindung zwischen Spiel-Tab und eigenem Tab der Skriptzentrale */
  const CHAN = typeof BroadcastChannel === 'function' ? new BroadcastChannel('lssSkriptzentrale') : null;
  const OPEN_HASH = '#lsz-oeffnen=';
  if (CHAN && !TAB) {
    CHAN.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.op === 'ping') CHAN.postMessage({ op: 'pong', ask: d.ask });
      else if (d.op === 'open') { const m = MODULES.find((x) => x.id === d.id); if (m) { openModule(m, null); flashTitle(); } }
      else if (d.op === 'reload') location.reload();
    });
  }
  // Gibt es einen Spiel-Tab? Antwortet keiner in 400 ms, dann nicht.
  function gameTab() {
    if (!CHAN) return Promise.resolve(false);
    const ask = Math.random().toString(36).slice(2);
    return new Promise((ok) => {
      const on = (e) => { if (e.data && e.data.op === 'pong' && e.data.ask === ask) done(true); };
      const done = (v) => { CHAN.removeEventListener('message', on); clearTimeout(t); ok(v); };
      const t = setTimeout(() => done(false), 400);
      CHAN.addEventListener('message', on);
      CHAN.postMessage({ op: 'ping', ask });
    });
  }
  // Im Spiel-Tab kurz im Tab-Titel zeigen, dass dort etwas geöffnet wurde
  function flashTitle() {
    if (!document.hidden) return;
    const old = document.title;
    document.title = '▶ Skriptzentrale: geöffnet';
    const back = () => { if (!document.hidden) { document.title = old; document.removeEventListener('visibilitychange', back); } };
    document.addEventListener('visibilitychange', back);
  }
  // Im eigenen Tab gibt es die Menüeinträge der Module nicht: im Spiel-Tab öffnen (oder in einem neuen)
  function openInGame(m, btn) {
    if (btn) btn.disabled = true;
    gameTab().then((alive) => {
      if (btn) btn.disabled = false;
      if (alive) {
        CHAN.postMessage({ op: 'open', id: m.id });
        setFoot(h('span', { class: 'ok' }, m.name + ' ist im Tab mit dem Spiel geöffnet. Wechsle dorthin.'));
      } else {
        window.open('/' + OPEN_HASH + encodeURIComponent(m.id), '_blank');
        setFoot(h('span', { class: 'muted' }, 'Kein Tab mit dem Spiel gefunden: Das Spiel öffnet sich in einem neuen Tab mit ' + m.name + '.'));
      }
    });
  }
  function openModule(m, btn) {
    if (TAB) { openInGame(m, btn); return; }
    const a = findLauncher(m);
    if (a) { closeUI(); a.click(); return; }
    // Module warten bis zu 10 s auf das Profil-Menü, bevor sie ihren Eintrag anlegen
    const old = btn && btn.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'lädt …'; }
    let n = 0;
    const iv = setInterval(() => {
      const a2 = findLauncher(m);
      if (a2 || ++n > 35) {
        clearInterval(iv);
        if (btn) { btn.disabled = false; btn.textContent = old; }
        if (a2) { closeUI(); a2.click(); } else setFoot(h('span', { class: 'err' }, m.name + ': Einstellungen nicht gefunden. Seite neu laden und nochmal versuchen.'));
      }
    }, 400);
  }

  /* ---------- Fenster ---------- */
  const TABS = [['modules', 'Module'], ['ext', 'Erweiterungen'], ['news', 'Neuigkeiten'], ['backup', 'Sicherung'], ['setup', 'Einrichtung'], ['data', 'Daten'], ['look', 'Darstellung']];
  const tabOk = (k) => TABS.some((t) => t[0] === k);
  // zuletzt benutzter Reiter (die Einrichtung nicht: die öffnet man gezielt)
  let tab = tabOk(CFG.tab) ? CFG.tab : 'modules';
  const TAB_URL = TAB_PATH + TAB_HASH;
  const tabUrl = (k) => TAB_URL + (k && k !== 'modules' ? '/' + k : '');
  function setTab(k) {
    tab = k;
    if (k !== 'setup' && CFG.tab !== k) { CFG = loadCfg(); CFG.tab = k; saveCfg(); }
    if (TAB) history.replaceState(null, '', tabUrl(k));
    render();
  }
  function closeUI() {
    if (TAB) return;   // im eigenen Tab bleibt sie offen
    const ov = document.getElementById('lsz-overlay');
    if (ov) ov.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape' || TAB) return;
    // Esc in der Suche leert erst die Suche
    if (e.target && e.target.id === 'lsz-q' && e.target.value) { e.stopPropagation(); e.target.value = ''; e.target.dispatchEvent(new Event('input')); return; }
    e.stopPropagation(); closeUI();
  }
  const runningCount = () => MODULES.filter((m) => STATUS[m.id].state === 'running').length;
  function setFoot(...kids) { const f = document.getElementById('lsz-foot'); if (f) { f.innerHTML = ''; f.append(...kids); } }

  function openUI(which) {
    closeUI();
    if (which && tabOk(which)) tab = which;
    if (TAB) history.replaceState(null, '', tabUrl(tab));
    const ov = h('div', { id: 'lsz-overlay', class: (TAB ? 'page' : '') + (CFG.theme === 'light' ? ' light' : ''), onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lsz-box', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Skriptzentrale' },
        h('header', null,
          h('h3', null, 'Skriptzentrale ', h('span', { class: 'muted lsz-sum', id: 'lsz-sum' })),
          !TAB && h('a', { class: 'lsz-btn', href: tabUrl(tab), target: 'lssSkriptzentrale', title: 'Die Skriptzentrale in einem eigenen Browser-Tab öffnen. Das Spiel bleibt hier offen.',
            onclick: (e) => { e.currentTarget.href = tabUrl(tab); setTimeout(closeUI, 0); } }, 'In neuem Tab öffnen ↗'),
          !TAB && h('button', { class: 'lsz-x', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lsz-tabs', role: 'tablist' },
          TABS.map(([k, l]) =>
            h('button', { role: 'tab', 'data-k': k, class: tab === k ? 'on' : '', onclick: () => setTab(k) }, l))),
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
    const ov = document.getElementById('lsz-overlay');
    if (ov) ov.classList.toggle('light', CFG.theme === 'light');
    box.querySelectorAll('#lsz-tabs button').forEach((b) => {
      const k = b.dataset.k, on = k === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      // Zahl der ungelesenen Neuigkeiten am Reiter
      const old = b.querySelector('.lsz-count');
      if (old) old.remove();
      const n = k === 'news' && !on ? unseenNews().length : 0;
      if (n) b.append(h('span', { class: 'lsz-count', title: n + ' ungelesen' }, String(n)));
    });
    const sum = document.getElementById('lsz-sum');
    if (sum) sum.textContent = 'v' + VERSION + ' · ' + runningCount() + ' von ' + MODULES.length + ' Modulen laufen';
    const body = document.getElementById('lsz-body');
    body.innerHTML = '';
    setFoot();
    if (tab === 'modules') renderModules(body);
    else if (tab === 'ext') renderExt(body);
    else if (tab === 'setup') renderSetup(body);
    else if (tab === 'news') renderNews(body);
    else if (tab === 'data') renderData(body);
    else if (tab === 'backup') renderBackup(body);
    else renderLook(body);
  }

  function pendingReload() { return MODULES.some((m) => isOn(m) !== startedWith[m.id]); }
  function reloadBanner(text) {
    // Im eigenen Tab laufen die Module im Spiel-Tab: den mit neu laden
    const reload = () => { if (TAB && CHAN) CHAN.postMessage({ op: 'reload' }); location.reload(); };
    return h('div', { class: 'lsz-banner' },
      h('span', null, (text || 'Änderungen wirken erst nach dem Neuladen der Seite.') + (TAB ? ' Gilt auch für den Tab mit dem Spiel.' : '')),
      h('button', { class: 'lsz-btn primary', onclick: reload }, TAB ? 'Spiel und Tab neu laden' : 'Jetzt neu laden'));
  }

  function statusChip(m) {
    const st = STATUS[m.id];
    if (isOn(m) !== startedWith[m.id]) return h('span', { class: 'lsz-chip pending' }, isOn(m) ? 'startet nach Neuladen' : 'aus nach Neuladen');
    if (st.state === 'running') return h('span', { class: 'lsz-chip running' }, 'läuft');
    if (st.state === 'double') return h('span', { class: 'lsz-chip double', title: 'Dieses Skript ist zusätzlich einzeln in Tampermonkey installiert. Schalte das Einzelskript dort aus.' }, 'läuft schon als Einzelskript');
    if (st.state === 'error') return h('span', { class: 'lsz-chip error', title: st.error }, 'Fehler beim Start');
    return h('span', { class: 'lsz-chip' }, 'aus');
  }

  // Suche und Filter im Reiter „Module“ (bleiben beim Umschalten der Reiter erhalten)
  let modQ = '', modShow = 'all';
  const norm = (t) => String(t || '').toLowerCase();
  function hl(text) {
    const q = modQ.trim();
    if (!q) return text;
    const i = norm(text).indexOf(norm(q));
    if (i < 0) return text;
    return [text.slice(0, i), h('mark', { class: 'lsz-hit' }, text.slice(i, i + q.length)), text.slice(i + q.length)];
  }
  const isRunningNow = (m) => STATUS[m.id].state === 'running' && isOn(m) === startedWith[m.id];

  // Knopf, der ein Modul öffnet. Im eigenen Tab öffnet er es im Tab mit dem Spiel.
  function openBtn(m, label, primary) {
    const run = isRunningNow(m);
    return h('button', { class: 'lsz-btn' + (primary ? ' primary' : ''), disabled: !run,
      title: !run ? 'Nur verfügbar, wenn das Modul läuft' : TAB ? 'Öffnet im Tab mit dem Spiel' : m.description,
      onclick: (e) => openModule(m, e.currentTarget) }, label);
  }
  // Module mit eigenem Tab (z. B. Statistik) direkt dort öffnen
  const tabLink = (m, label) => m.tabUrl && isRunningNow(m)
    ? h('a', { class: 'lsz-btn', href: m.tabUrl, target: 'lss-' + m.id, title: m.name + ' in einem eigenen Tab öffnen' }, label || '↗')
    : null;

  function moduleCard(m) {
    const on = isOn(m);
    const cb = h('input', { type: 'checkbox', checked: on, 'aria-label': m.name + ' einschalten', onchange: () => {
      CFG = loadCfg(); CFG.enabled[m.id] = cb.checked; saveCfg(); render();
    } });
    const hasData = m.storeKeys.some((k) => readRaw(k) != null);
    let armed = null;
    const reset = hasData && h('button', { class: 'lsz-link', title: 'Alle Einstellungen dieses Moduls löschen', onclick: () => {
      if (!armed) {
        reset.textContent = 'Wirklich alles löschen? Nochmal klicken';
        reset.classList.add('armed');
        armed = setTimeout(() => { armed = null; reset.textContent = 'Zurücksetzen'; reset.classList.remove('armed'); }, 4000);
        return;
      }
      clearTimeout(armed);
      m.storeKeys.forEach((k) => localStorage.removeItem(k));
      render();
      const b = document.getElementById('lsz-body');
      if (b) b.prepend(reloadBanner(m.name + ' ist zurückgesetzt. Seite neu laden, damit das Modul die Grundeinstellungen nutzt.'));
    } }, 'Zurücksetzen');
    // Im eigenen Tab öffnet ein Modul mit eigenem Tab (z. B. Statistik) direkt dort, nicht im Spiel-Tab
    const ownTab = TAB && m.tabUrl && isRunningNow(m);
    const action = ownTab ? tabLink(m, 'Öffnen ↗')
      : m.ext && !m.launchIds.length ? null
      : m.launchIds.length ? openBtn(m, (m.menuVisible ? 'Öffnen' : 'Einstellungen') + (TAB ? ' ↗' : ''))
        : h('span', { class: 'muted', style: { fontSize: '12px' } }, 'Einstellungen direkt auf der Seite, auf der das Modul arbeitet.');
    const desc = h('p', { class: 'muted lsz-desc' }, hl(m.description));
    const more = h('button', { class: 'lsz-more', style: { display: 'none' }, onclick: () => {
      const open = desc.classList.toggle('open');
      more.textContent = open ? 'weniger' : 'mehr lesen';
    } }, 'mehr lesen');
    // „mehr lesen“ nur, wenn die Beschreibung wirklich abgeschnitten ist
    requestAnimationFrame(() => { if (desc.scrollHeight > desc.clientHeight + 2) more.style.display = ''; });
    if (modQ.trim() && norm(m.description).includes(norm(modQ.trim()))) desc.classList.add('open');
    const size = sizeOf(m);
    return h('div', { class: 'lsz-card' + (on ? '' : ' off'), 'data-id': m.id },
      h('label', { class: 'lsz-sw', title: on ? 'Ausschalten' : 'Einschalten' }, cb, h('span')),
      h('div', { class: 'lsz-main' },
        h('h4', null, icon(m, { flex: '0 0 auto', width: '18px', textAlign: 'center' }), hl(m.name), h('span', { class: 'muted', style: { fontWeight: 'normal', fontSize: '12px' } }, 'v' + m.version), statusChip(m)),
        desc, more,
        h('div', { class: 'lsz-actions' }, action, !ownTab && tabLink(m, 'Eigener Tab ↗'),
          h('span', { style: { marginLeft: 'auto' } }),
          size ? h('span', { class: 'muted', style: { fontSize: '11px' } }, fmtBytes(size) + ' gespeichert') : null,
          reset)));
  }

  /* ---------- Erweiterungen ----------
   * Kleine Ergänzungen der Spielseiten. Ein Modul gehört dazu, wenn es `const LSZ_KIND = 'erweiterung'` enthält.
   * Seine Einstellungen beschreibt es als JSON in `const LSZ_OPTIONS = […];`, die Oberfläche dafür entsteht hier:
   * { "k": Schlüssel, "t": bool | num | color | text | select, "d": Vorgabe, "l": Beschriftung, "h": Hinweis, "o": [[Wert, Text]], "s": Überschrift davor,
   *   "m": Höchstwert bei num (dann nur ganze Zahlen), "if": Wert } – mit "if" steht das Feld in der Zeile der Auswahl davor und nur, solange dort dieser Wert gewählt ist
   */
  let extOpen = null, extDirty = false;
  function extValues(m) {
    const v = {};
    m.options.forEach((o) => { v[o.k] = o.d; });
    const saved = m.storeKeys.length ? readJson(m.storeKeys[0]) : null;
    return Object.assign(v, saved && typeof saved === 'object' ? saved : {});
  }
  function extSet(m, k, val) {
    const saved = readJson(m.storeKeys[0]);
    localStorage.setItem(m.storeKeys[0], JSON.stringify(Object.assign({}, saved && typeof saved === 'object' ? saved : {}, { [k]: val })));
    if (!extDirty) { extDirty = true; render(); }
  }
  function extField(m, o, val) {
    const id = 'lsz-o-' + m.id + '-' + o.k;
    let inp;
    if (o.t === 'bool') inp = h('input', { type: 'checkbox', id, checked: !!val, onchange: () => extSet(m, o.k, inp.checked) });
    else if (o.t === 'select') inp = h('select', { id, onchange: () => extSet(m, o.k, inp.value) }, o.o.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));
    else inp = h('input', { type: { num: 'number', color: 'color' }[o.t] || 'text', id, value: val, min: o.t === 'num' ? '0' : null, max: o.m != null ? String(o.m) : null, style: o.t === 'num' ? { width: o.m != null ? '60px' : '90px' } : null,
      onchange: () => { if (o.m != null && inp.value !== '' && +inp.value >= 0) inp.value = Math.min(o.m, Math.round(+inp.value)); if (o.t !== 'num') extSet(m, o.k, inp.value); else if (inp.value !== '' && +inp.value >= 0) extSet(m, o.k, +inp.value); else inp.value = extValues(m)[o.k]; } });
    const lab = h('label', { for: id, style: { margin: 0, fontWeight: 'normal' } }, o.l);
    if (o.if != null) return h('span', { class: 'lsz-with' }, inp, lab);
    return [o.s ? h('h5', { class: 'lsz-group' }, o.s) : null,
      h('div', { class: 'row lsz-opt' }, o.t === 'bool' ? [inp, lab] : [lab, inp], o.h ? h('span', { class: 'muted', style: { fontSize: '12px' } }, o.h) : null)];
  }
  const EXT_GROUPS = [
    ['Einsätze', ['einsatzliste', 'einsatzfenster', 'einsatzhelfer']],
    ['Funk und Fahrzeuge', ['statuszaehler', 'sprechwuensche']],
    ['Gebäude', ['gebaeudeansicht', 'erweiterungs-manager', 'schnellknoepfe']],
    ['Übersichten', ['dashboard', 'tagescredits', 'profil']],
    ['Allgemein', []]];   // auch alles, was oben nicht genannt ist
  function extGroups(list) {
    const known = EXT_GROUPS.flatMap((g) => g[1]);
    return EXT_GROUPS.map(([title, ids], i) => [title, i === EXT_GROUPS.length - 1
      ? list.filter((m) => !known.includes(m.id)) : ids.map((id) => list.find((m) => m.id === id)).filter(Boolean)]).filter((g) => g[1].length);
  }
  function renderExt(body) {
    const list = MODULES.filter((m) => m.ext);
    if (list.some((m) => isOn(m) !== startedWith[m.id]) || extDirty) body.append(reloadBanner());
    body.append(h('p', { class: 'muted' }, 'Jede Erweiterung lässt sich einzeln einschalten. Neue Erweiterungen sind erst einmal aus.'));
    for (const [title, group] of extGroups(list)) {
      body.append(h('h5', { class: 'lsz-group' }, title + ' (' + group.length + ')'));
      group.forEach(extCard);
    }
    function extCard(m) {
      const card = moduleCard(m);
      if (m.options.length) {
        const box = h('div', { class: 'lsz-opts' });
        const btn = h('button', { class: 'lsz-btn', 'aria-expanded': 'false', onclick: () => { extOpen = extOpen === m.id ? null : m.id; render(); } }, 'Einstellungen');
        card.querySelector('.lsz-actions').prepend(btn);
        if (extOpen === m.id) {
          btn.setAttribute('aria-expanded', 'true');
          const v = extValues(m);
          m.options.forEach((o) => {
            const el = extField(m, o, v[o.k]);
            if (o.if == null) { box.append(...el.filter(Boolean)); return; }
            const row = box.lastElementChild, sel = row.querySelector('select');
            const show = () => { el.style.display = sel.value === o.if ? '' : 'none'; };
            row.classList.add('lsz-pair'); row.append(el);
            sel.addEventListener('change', show); show();
          });
          card.querySelector('.lsz-main').append(box);
        }
      }
      body.append(card);
    }
  }

  function renderModules(body) {
    const top = h('div', { class: 'lsz-sticky' });
    if (pendingReload()) top.append(reloadBanner());
    if (MODULES.some((m) => STATUS[m.id].state === 'double')) {
      top.append(h('div', { class: 'lsz-banner' }, h('span', null,
        'Mindestens ein Modul ist zusätzlich als Einzelskript in Tampermonkey aktiv. Schalte die Einzelskripte dort aus, sonst laufen sie doppelt bzw. die Skriptzentrale überspringt sie.')));
    }
    // Schnellstart: die Übersichten mit einem Klick
    const quick = MODULES.filter((m) => !m.ext && m.menuVisible && m.launchIds.length && isRunningNow(m));
    if (quick.length) {
      body.append(h('div', { class: 'lsz-quick' }, h('span', { class: 'muted' }, 'Schnellstart:'),
        quick.map((m) => {
          if (TAB && m.tabUrl) return tabLink(m, m.name + ' ↗');
          const b = openBtn(m, m.name + (TAB ? ' ↗' : ''));
          const t = tabLink(m);
          return t ? h('span', { class: 'lsz-pair' }, b, t) : b;
        })));
    }
    const count = (f) => MODULES.filter((m) => !m.ext).filter(f).length;
    const seg = h('div', { class: 'lsz-seg', role: 'group', 'aria-label': 'Anzeigen' },
      [['all', 'Alle', count(() => true)], ['on', 'An', count(isOn)], ['off', 'Aus', count((m) => !isOn(m))]].map(([k, l, n]) =>
        h('button', { class: modShow === k ? 'on' : '', 'aria-pressed': modShow === k ? 'true' : 'false', onclick: () => {
          modShow = k;
          seg.querySelectorAll('button').forEach((x, i) => { const on = ['all', 'on', 'off'][i] === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          fill();
        } }, l + ' (' + n + ')')));
    const q = h('input', { type: 'search', id: 'lsz-q', value: modQ, placeholder: 'Modul suchen, z. B. „Namen“ oder „Krankenhaus“ …', 'aria-label': 'Modul suchen',
      oninput: () => { modQ = q.value; fill(); } });
    top.append(h('div', { class: 'lsz-tools' }, q, seg));
    const list = h('div');
    function fill() {
      const t = norm(modQ.trim());
      const pick = MODULES.filter((m) => !m.ext && (modShow === 'all' || (modShow === 'on') === isOn(m)) &&
        (!t || norm(m.name).includes(t) || norm(m.description).includes(t)));
      list.replaceChildren();
      if (!pick.length) {
        list.append(h('p', { class: 'muted lsz-empty' }, 'Kein Modul passt' + (t ? ' zu „' + modQ.trim() + '“' : '') + '. ',
          h('button', { class: 'lsz-link', onclick: () => { modQ = ''; modShow = 'all'; render(); } }, 'Alle zeigen')));
        return;
      }
      for (const [title, f] of [['Übersichten', (m) => m.menuVisible], ['Helfer im Spiel', (m) => !m.menuVisible]]) {
        const g = pick.filter(f);
        if (!g.length) continue;
        list.append(h('h5', { class: 'lsz-group' }, title + ' (' + g.length + ')'), ...g.map(moduleCard));
      }
    }
    fill();
    body.prepend(top);
    body.append(list, h('p', { class: 'muted', style: { fontSize: '12px' } },
      'Ausgeschaltete Module werden beim nächsten Laden gar nicht gestartet. Ihre Einstellungen bleiben erhalten.'));
  }

  /* ---------- Sicherung ---------- */
  function buildExport() {
    const data = {};
    for (const k of allKeys()) { const v = readJson(k); if (v !== undefined) data[k] = v; }
    return { format: 'lss-skriptzentrale', version: VERSION, exportedAt: new Date().toISOString(),
      modules: MODULES.map((m) => ({ id: m.id, version: m.version })), data };
  }
  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type: type || 'application/json' }));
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

  /* ---------- XLSX-Datei mit allen Daten ----------
   * Eine XLSX-Datei ist ein ZIP mit XML-Dateien. Die Blätter „Credits je Tag“ und „Buchungen“ sind zum
   * Ansehen. Das Blatt „Sicherung“ enthält alles, was der Import braucht: je Zeile Schlüssel, Teil, Inhalt und Prüfsumme.
   * Der Inhalt ist JSON in reinem ASCII, geteilt in Stücke, weil eine Zelle höchstens 32767 Zeichen fasst.
   * So übersteht er auch Öffnen und Speichern in Excel oder LibreOffice.
   */
  const XLSX = (function () {
    const enc = new TextEncoder(), dec = new TextDecoder();
    const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const pipe = async (b, stream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(stream)).arrayBuffer());

    async function zip(files) {
      const now = new Date();
      const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
      const date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
      const parts = [], dir = [];
      let pos = 0;
      for (const [name, text] of files) {
        const raw = enc.encode(text), fn = enc.encode(name);
        const method = typeof CompressionStream === 'function' ? 8 : 0;
        const body = method ? await pipe(raw, new CompressionStream('deflate-raw')) : raw;
        const common = new DataView(new ArrayBuffer(26));   // gleicher Teil in Dateikopf und Verzeichnis
        [[0, 20], [4, method], [6, time], [8, date], [22, fn.length]].forEach(([o, v]) => common.setUint16(o, v, true));
        [[10, crc32(raw)], [14, body.length], [18, raw.length]].forEach(([o, v]) => common.setUint32(o, v, true));
        const c = new Uint8Array(common.buffer);
        const tail = new DataView(new ArrayBuffer(14));
        tail.setUint32(10, pos, true);
        parts.push(new Uint8Array([80, 75, 3, 4]), c, fn, body);
        dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), c, new Uint8Array(tail.buffer), fn);
        pos += 30 + fn.length + body.length;
      }
      const size = dir.reduce((a, b) => a + b.length, 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
      end.setUint32(12, size, true); end.setUint32(16, pos, true);
      return new Blob(parts.concat(dir, new Uint8Array(end.buffer)), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    function unzip(buf) {
      const v = new DataView(buf), b = new Uint8Array(buf), files = {};
      let e = b.length - 22;
      while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
      if (e < 0) throw new Error('Das ist keine XLSX-Datei.');
      let p = v.getUint32(e + 16, true);
      for (let i = v.getUint16(e + 10, true); i > 0; i--) {
        const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
        files[dec.decode(b.subarray(p + 46, p + 46 + n))] = async () => {
          const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
          const raw = b.subarray(start, start + size);
          return dec.decode(method ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw);
        };
        p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      }
      return files;
    }

    // eslint-disable-next-line no-control-regex
    const esc = (x) => String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    // Zelle: Text, Zahl (mit Tausenderpunkten) oder { day: 'JJJJ-MM-TT' }
    function cell(x, col, row, bold) {
      const at = ' r="' + String.fromCharCode(65 + col) + row + '"';
      if (typeof x === 'number') return '<c' + at + ' s="2"><v>' + x + '</v></c>';
      if (x && x.day) return '<c' + at + ' s="1"><v>' + (Date.parse(x.day) / 864e5 + 25569) + '</v></c>';
      return '<c' + at + (bold ? ' s="3"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + esc(x) + '</t></is></c>';
    }
    // sheets: [{ name, widths, rows }], die erste Zeile ist die Überschrift
    function write(sheets) {
      const sheet = (s) => HEAD + '<worksheet xmlns="' + NS + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        + '<cols>' + s.widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>'
        + s.rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((x, c) => cell(x, c, i + 1, i === 0)).join('') + '</row>').join('') + '</sheetData></worksheet>';
      const CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
      return zip([
        ['[Content_Types].xml', HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/>'
          + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + CT + 'worksheet+xml"/>').join('') + '</Types>'],
        ['_rels/.rels', HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
        ['xl/workbook.xml', HEAD + '<workbook xmlns="' + NS + '" xmlns:r="' + REL + '"><sheets>' + sheets.map((s, i) => '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
        ['xl/_rels/workbook.xml.rels', HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('')
          + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>'],
        ['xl/styles.xml', HEAD + '<styleSheet xmlns="' + NS + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
          + '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'],
      ].concat(sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheet(s)])));
    }

    // liest ein Blatt als Zeilen aus Texten
    async function read(buf, name) {
      const files = unzip(buf);
      const xml = async (f) => {
        if (!files[f]) throw new Error('In der Datei fehlt ' + f + '.');
        return new DOMParser().parseFromString(await files[f](), 'application/xml');
      };
      const all = (n, tag) => Array.from(n.getElementsByTagNameNS('*', tag));
      const text = (n) => all(n, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
      const sh = all(await xml('xl/workbook.xml'), 'sheet').find((x) => x.getAttribute('name') === name);
      if (!sh) return null;
      const id = Array.from(sh.attributes).find((a) => a.localName === 'id' && a.name !== 'id').value;
      const target = all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').find((x) => x.getAttribute('Id') === id).getAttribute('Target');
      const shared = files['xl/sharedStrings.xml'] ? all(await xml('xl/sharedStrings.xml'), 'si').map(text) : [];
      const doc = await xml(target.startsWith('/') ? target.slice(1) : 'xl/' + target);
      return all(doc, 'row').map((row) => {
        const out = [];
        all(row, 'c').forEach((c, i) => {
          const ref = /^([A-Z]+)\d/.exec(c.getAttribute('r') || '');
          const col = ref ? Array.from(ref[1]).reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : i;
          const v = all(c, 'v')[0], t = c.getAttribute('t');
          out[col] = t === 'inlineStr' ? text(c) : t === 's' ? shared[+v.textContent] : v ? v.textContent : '';
        });
        return out;
      });
    }
    return { write, read, sum: (t) => crc32(enc.encode(t)).toString(16) };
  })();

  const SHEET = 'Sicherung', STAT_KEY = '#statistik', USE_KEY = '#auslastung', CELL_MAX = 30000;
  // „_x“ hat in XLSX eine Sonderbedeutung (_x000D_), deshalb wird auch das x maskiert
  const ascii = (o) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/_x/g, '_\\u0078');

  async function buildXlsx() {
    const local = SAFE.collect();
    const st = window.__lssStatistik ? await window.__lssStatistik.exportJson() : null;
    const use = window.__lssAuslastung ? await window.__lssAuslastung.exportData() : null;
    const save = [['Schlüssel', 'Teil', 'Inhalt', 'Prüfsumme']];
    for (const [k, v] of Object.entries(local).concat(st ? [[STAT_KEY, st]] : [], use ? [[USE_KEY, use]] : [])) {
      const t = ascii(v), n = Math.ceil(t.length / CELL_MAX);
      for (let i = 0; i < n; i++) save.push([k, (i + 1) + ' von ' + n, t.slice(i * CELL_MAX, (i + 1) * CELL_MAX), 'x' + XLSX.sum(t)]);
    }
    const days = st ? st.days.slice().sort((a, b) => (a.d < b.d ? 1 : -1)) : [];
    const sum = (d, sign) => d.rows.reduce((a, r) => a + (r[1] * sign > 0 ? r[1] : 0), 0);
    const info = [['Sicherung der LSS Skriptzentrale', ''],
      ['Erstellt am', new Date().toLocaleString('de-DE')],
      ['Skriptzentrale', 'v' + VERSION],
      ['Statistik', st ? days.length + ' Tage' : 'nicht enthalten, das Modul war ausgeschaltet'],
      ['Auslastung', use ? use.use.length + ' Tage' : 'nicht enthalten, das Modul war ausgeschaltet'],
      ['Wieder einlesen', 'Im Spiel: Skriptzentrale → Sicherung → Datei wählen'],
      ['Wichtig', 'Das Blatt „' + SHEET + '“ nicht verändern, daraus wird eingelesen.']];
    const blob = await XLSX.write([
      { name: 'Info', widths: [34, 70], rows: info },
      { name: 'Credits je Tag', widths: [12, 16, 16, 16], rows: [['Datum', 'Einnahmen', 'Ausgaben', 'Saldo']].concat(days.map((d) => { const a = sum(d, 1), b = sum(d, -1); return [{ day: d.d }, a, b, a + b]; })) },
      { name: 'Buchungen', widths: [12, 60, 10, 16], rows: [['Datum', 'Buchung', 'Anzahl', 'Credits']].concat(days.flatMap((d) => d.rows.map((r) => [{ day: d.d }, r[0], r[2], r[1]]))) },
      { name: SHEET, widths: [36, 12, 60, 12], rows: save }]);
    return { blob, stat: !!st };
  }
  async function readXlsx(buf) {
    const rows = await XLSX.read(buf, SHEET);
    if (!rows || !rows.length || rows[0][0] !== 'Schlüssel') throw new Error('Das ist keine Sicherung der Skriptzentrale: Das Blatt „' + SHEET + '“ fehlt.');
    const parts = {}, sums = {};
    for (const [k, part, text, sum] of rows.slice(1)) {
      const m = /^(\d+) von (\d+)$/.exec(part || '');
      if (!k || !m) continue;
      const p = parts[k] || (parts[k] = new Array(+m[2]).fill(null));
      p[m[1] - 1] = text;
      sums[k] = sum;
    }
    const local = {};
    let stat = null, use = null;
    for (const [k, p] of Object.entries(parts)) {
      let v;
      try { if (p.some((x) => x == null) || 'x' + XLSX.sum(p.join('')) !== sums[k]) throw new Error(); v = JSON.parse(p.join('')); } catch (e) { throw new Error('Die Datei ist unvollständig oder verändert: „' + k + '“ lässt sich nicht lesen. Es wurde nichts eingelesen.'); }
      if (k === STAT_KEY) stat = v;
      else if (k === USE_KEY) use = v;
      else if (SAFE.accepts(k) && typeof v === 'string') local[k] = v;
    }
    return { local, stat, use };
  }
  // Statistik zuerst: Sie wird zusammengeführt. Schlägt das fehl, bleiben die Einstellungen unberührt.
  async function applyXlsx({ local, stat, use }) {
    if (stat && window.__lssStatistik) await window.__lssStatistik.importJson(JSON.stringify(stat));
    if (use && window.__lssAuslastung) await window.__lssAuslastung.importData(use);
    for (const [k, v] of Object.entries(local)) if (k !== NEWS_KEY) localStorage.setItem(k, v);   // gezeigte Neuigkeiten nicht auf den alten Stand zurücksetzen
    CFG = loadCfg();
    SAFE.run();
  }

  /* ---------- Erinnerung: alle X Tage herunterladen ---------- */
  const REMIND_KEY = 'lssSkriptzentrale.export';   // { days: Abstand (0 = aus), at: letzter Export, later: frühestens wieder fragen }
  const DAY = 24 * 60 * 60 * 1000;
  function remind() {
    const r = Object.assign({ days: 7, at: 0, later: 0 }, readJson(REMIND_KEY));
    r.days = Math.min(365, Math.max(0, Math.round(Number(r.days)) || 0));
    return r;
  }
  const setRemind = (o) => localStorage.setItem(REMIND_KEY, JSON.stringify(Object.assign(remind(), o)));
  async function saveXlsx() {
    const x = await buildXlsx();
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const name = 'lss-sicherung-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.xlsx';
    download(name, x.blob, x.blob.type);
    setRemind({ at: Date.now(), later: 0 });
    return { name, stat: x.stat };
  }
  function checkRemind() {
    if (TAB) return;
    const r = remind(), now = Date.now(), old = document.getElementById('lsz-ask');
    const due = r.days > 0 && now >= r.at + r.days * DAY && now >= r.later;
    if (document.getElementById('lsz-hello') || document.getElementById('lsz-news')) return;   // erst Einrichtung und Neuigkeiten
    if (!due) { if (old && !old.dataset.busy) old.remove(); return; }
    if (old) return;
    const age = Math.floor((now - r.at) / DAY);
    const text = h('p', null, h('b', null, 'Daten als XLSX exportieren?'), h('br'),
      (r.at ? 'Deine letzte Datei ist ' + age + (age === 1 ? ' Tag' : ' Tage') + ' alt.' : 'Du hast noch keine Sicherungsdatei.') + ' Damit kannst du alles wiederherstellen oder in einen anderen Browser übertragen.');
    const yes = h('button', { class: 'lsz-btn primary', onclick: () => {
      box.dataset.busy = '1';
      yes.disabled = true;
      saveXlsx().then((x) => {
        box.replaceChildren(h('p', { style: { margin: 0 } }, 'Wird heruntergeladen: ' + x.name));
        setTimeout(() => box.remove(), 5000);
      }, (e) => { delete box.dataset.busy; yes.disabled = false; text.replaceChildren(h('span', { class: 'err' }, 'Der Export ist fehlgeschlagen: ' + ((e && e.message) || e))); });
    } }, 'Ja');
    const box = h('div', { id: 'lsz-ask', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Daten exportieren' }, text,
      h('div', { class: 'row' }, yes,
        h('button', { class: 'lsz-btn', onclick: () => { setRemind({ later: Date.now() + DAY }); box.remove(); } }, 'Morgen erinnern'),
        h('button', { class: 'lsz-btn', onclick: () => { box.remove(); setRemind({ later: Date.now() + DAY }); openUI('backup'); } }, 'Einstellen')));
    document.body.append(box);
  }
  if (!TAB) {
    setTimeout(checkRemind, 5000);
    setInterval(checkRemind, 10 * 60 * 1000);
  }
  window.addEventListener('storage', (e) => { if (e.key === REMIND_KEY) checkRemind(); });   // in einem anderen Tab beantwortet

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
    const fail = (e) => { msg.replaceChildren(h('span', { class: 'err' }, (e && e.message) || String(e))); };
    const askXlsx = (x) => {
      const days = x.stat && Array.isArray(x.stat.days) ? x.stat.days.length : 0;
      const go = h('button', { class: 'lsz-btn primary', onclick: () => {
        go.disabled = true;
        applyXlsx(x).then(() => {
          render();
          const b = document.getElementById('lsz-body');
          if (b) b.prepend(reloadBanner('Alle Daten eingelesen. Seite neu laden, damit alle Module sie nutzen.'));
        }).catch(fail);
      } }, 'Einlesen');
      msg.replaceChildren(h('span', null, Object.keys(x.local).length + ' Einträge' + (days ? ' und ' + days + ' Tage Statistik' : '') + ' gefunden. Die Einstellungen in diesem Browser werden ersetzt. '
        + (!days ? '' : window.__lssStatistik ? 'Die Statistik wird mit der vorhandenen zusammengeführt.' : 'Achtung: Die Statistik wird ausgelassen, weil das Modul ausgeschaltet ist. Schalte es zuerst ein und lade die Seite neu.')), go);
    };
    const rem = remind();
    const state = h('span', { class: 'muted' }, rem.at ? 'Zuletzt ' + new Date(rem.at).toLocaleString('de-DE') + '.' : '');
    const file = h('input', { type: 'file', accept: '.xlsx,.json,application/json', style: { display: 'none' }, onchange: () => {
      const f = file.files && file.files[0];
      if (!f) return;
      file.value = '';
      if (/\.xlsx$/i.test(f.name)) { f.arrayBuffer().then(readXlsx).then(askXlsx).catch(fail); return; }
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
        h('p', { class: 'muted' }, 'Bewahrt die Daten aller Module samt Statistik in Tampermonkey auf. Löschst du Cookies und Websitedaten, sind sie beim nächsten Laden des Spiels wieder da. Sie schützt nicht, wenn du das Sicherungs-Skript oder Tampermonkey entfernst, und gilt nur für diesen Browser. Dafür gibt es die XLSX-Datei.')),
      h('fieldset', null, h('legend', null, 'Exportieren'),
        h('p', { class: 'muted' }, 'Die XLSX-Datei enthält alle Daten aller Module samt Statistik. Du kannst sie in Excel ansehen, später wieder einlesen oder in einen anderen Browser mitnehmen.'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn primary', onclick: (e) => {
            const b = e.currentTarget; b.disabled = true;
            saveXlsx().then((x) => { state.textContent = x.name + ' wird heruntergeladen.' + (x.stat ? '' : ' Die Statistik fehlt darin, weil das Modul ausgeschaltet ist.'); checkRemind(); }, (err) => { state.textContent = 'Fehlgeschlagen: ' + ((err && err.message) || err); }).then(() => { b.disabled = false; });
          } }, 'Alles als XLSX speichern'), state),
        h('div', { class: 'row' }, h('label', { style: { margin: 0, fontWeight: 'normal' } }, 'Alle ',
          h('input', { type: 'number', min: 0, max: 365, value: rem.days, style: { width: '64px' }, onchange: (e) => { setRemind({ days: e.target.value, later: 0 }); e.target.value = remind().days; checkRemind(); } }),
          ' Tage daran erinnern'), h('span', { class: 'muted' }, '(0 = nie)')),
        h('p', { class: 'muted' }, 'Nur die Einstellungen, ohne Statistik und gesammelte Zahlen:'),
        h('div', { class: 'row' },
          h('button', { class: 'lsz-btn', onclick: () => download('lss-skriptzentrale-' + stamp + '.json', JSON.stringify(buildExport(), null, 2)) }, 'Als JSON speichern'),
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
        h('p', { class: 'muted' }, 'Wähle eine XLSX- oder JSON-Datei. Überschrieben werden nur Einstellungen, die in der Sicherung stehen.'),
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

  /* ---------- Einrichtung ----------
   * Fragt neue Spieler einmal, ob sie Module und Namensschema einrichten wollen. Gespeichert wird erst mit
   * „Übernehmen“. CFG.setup merkt sich, dass die Frage erledigt ist.
   */
  const NI_NAME = /^\s*NI-(H|DH|HM|HI|HOL|SHG)\s/i;   // Wachen nach der mitgelieferten Vorlage „Niedersachsen“
  const NAMER = () => window.__lssNamensgenerator, WACHEN = () => window.__lssWachenNamen;
  // vorher frisch lesen: ein anderer Tab kann inzwischen etwas geändert haben
  function setupDone(how) { CFG = loadCfg(); CFG.setup = how; saveCfg(); }
  async function checkSetup() {
    if (CFG.setup) return;
    let list;
    try { list = await DATA.buildings(); } catch (e) { return; }   // beim nächsten Laden wieder
    if (!Array.isArray(list)) return;
    const ng = NAMER();
    if (ng && ng.adoptNi) ng.adoptNi(list);
    if (list.some((b) => NI_NAME.test(b.caption || ''))) { setupDone('vorhanden'); return; }
    if (document.getElementById('lsz-hello') || document.getElementById('lsz-overlay')) return;
    const old = document.getElementById('lsz-ask');
    if (old && !old.dataset.busy) old.remove();
    const box = h('div', { id: 'lsz-hello', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Skriptzentrale einrichten' },
      h('p', null, h('b', null, 'Skriptzentrale einrichten?'), h('br'), 'Du wählst, welche Module laufen und wie Wachen und Fahrzeuge heißen sollen. Umbenannt wird dabei nichts.'),
      h('div', { class: 'row' },
        h('button', { class: 'lsz-btn primary', onclick: () => { box.remove(); openUI('setup'); } }, 'Einrichten'),
        h('button', { class: 'lsz-btn', onclick: () => { box.remove(); checkNews(); } }, 'Später'),
        h('button', { class: 'lsz-btn', title: 'Jederzeit möglich: Skriptzentrale → Einrichtung', onclick: () => { setupDone('abgelehnt'); box.remove(); checkNews(); } }, 'Nicht mehr fragen')));
    document.body.append(box);
  }

  async function renderSetup(body) {
    body.append(h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    let list = [];
    try { list = await DATA.buildings(); } catch (e) { /* geht auch ohne */ }
    if (tab !== 'setup' || !body.isConnected) return;
    body.innerHTML = '';
    if (!Array.isArray(list)) list = [];
    const on = {};
    MODULES.forEach((m) => { on[m.id] = isOn(m); });
    body.append(
      h('p', { class: 'muted' }, 'Gespeichert wird erst mit „Übernehmen“. Wachen und Fahrzeuge werden dabei nicht umbenannt.'),
      h('fieldset', null, h('legend', null, '1. Module'), MODULES.filter((m) => !m.ext).map((m) => h('div', { class: 'row', style: { flexWrap: 'nowrap', alignItems: 'flex-start', marginBottom: '4px' } },
        h('label', { style: { flex: '0 0 210px', margin: 0 } }, h('input', { type: 'checkbox', checked: on[m.id], onchange: (e) => { on[m.id] = e.target.checked; } }), ' ' + m.name),
        h('span', { class: 'muted', style: { fontSize: '12px' } }, m.description.replace(/\s*\(z\. B\.[^)]*\)/, '').split(/\.\s/)[0].replace(/\.$/, '') + '.')))));

    /* Wachennamen */
    const W = WACHEN() && WACHEN().detect ? WACHEN() : null;
    let wTpl = '', wDigits = 4;   // '' = unverändert lassen
    const wBox = h('fieldset', null, h('legend', null, '2. Namen der Wachen'));
    body.append(wBox);
    if (!W) wBox.append(h('p', { class: 'muted' }, 'Dafür muss das Modul „Wachen-Namensgenerator“ laufen.'));
    else {
      const caps = list.map((b) => b.caption || '');
      const now = W.settings();
      const found = W.detect(caps);
      const best = found.slice().sort((a, b) => b.score - a.score)[0];
      const words = { region: 'NW-K', art: 'FW', nr: '1', kuerzel: 'EHR', ortsteil: 'Ehrenfeld' };
      const example = (tpl, digits) => tpl.replace(/\{(\w+)\}/g, (all, k) => (k === 'nr' ? '1'.padStart(digits, '0') : words[k] || all));
      const sel = h('select', { 'aria-label': 'Schema der Wachennamen' },
        h('option', { value: 'keep' }, 'Unverändert lassen (' + now.template + ')'),
        found.map((f, i) => h('option', { value: String(i) }, example(f.template, f.digits) + (caps.length ? ' – passt auf ' + f.count + ' von ' + caps.length : ''))),
        h('option', { value: 'own' }, 'Eigene Vorlage …'));
      const own = h('input', { type: 'text', size: 44, value: now.template, 'aria-label': 'Eigene Vorlage' });
      const digits = h('input', { type: 'number', min: 1, max: 6, value: now.digits, style: { width: '60px' } });
      const ownRow = h('div', { class: 'row' }, h('label', null, 'Vorlage: '), own);
      const digRow = h('div', { class: 'row' }, h('label', null, 'Stellen der Nummer: '), digits);
      const out = h('p', { class: 'muted' });
      const show = () => {
        const v = sel.value;
        wTpl = v === 'keep' ? '' : v === 'own' ? own.value.trim() : found[+v].template;
        wDigits = Math.min(6, Math.max(1, Math.round(+digits.value) || 1));
        ownRow.style.display = v === 'own' ? '' : 'none';
        digRow.style.display = v === 'keep' ? 'none' : '';
        const t = wTpl || now.template, hit = caps.filter((c) => W.parseName(c, t));
        out.textContent = (wTpl ? 'Neue Wachen heißen z. B. „' + example(wTpl, wDigits) + '“. ' : '') +
          (caps.length ? hit.length + ' von ' + caps.length + ' deiner Gebäude werden erkannt' + (hit.length ? ', z. B. „' + hit[0] + '“.' : '.') : '') +
          (wTpl && !wTpl.includes('{nr}') ? ' Ohne {nr} gibt es keine freie Nummer.' : '');
      };
      if (best && best.count && best.template !== now.template) { sel.value = String(found.indexOf(best)); digits.value = best.digits; }
      sel.addEventListener('change', () => { if (found[+sel.value]) digits.value = found[+sel.value].digits; show(); });
      own.addEventListener('input', show); digits.addEventListener('input', show);
      wBox.append(h('div', { class: 'row' }, sel), ownRow, digRow, out,
        h('p', { class: 'muted' }, 'Bausteine: {region} {art} {nr} {kuerzel} {ortsteil}'));
      show();
    }

    /* Fahrzeugnamen */
    const N = NAMER() && NAMER().previewScheme ? NAMER() : null;
    const nBox = h('fieldset', null, h('legend', null, '3. Namen der Fahrzeuge'));
    body.append(nBox);
    let scheme = '';
    const msg = h('span', { class: 'err' });
    const opt = { ort: '', rufname: {} };
    if (!N) nBox.append(h('p', { class: 'muted' }, 'Dafür muss das Modul „Namensgenerator“ laufen.'));
    else {
      const cur = N.getSettings();
      const ni = list.some((b) => NI_NAME.test(b.caption || ''));
      // Bisherige Standardwerte aus Niedersachsen passen woanders nicht
      const foreign = !ni && cur.defaultOrt === 'Hannover-Land';
      opt.ort = foreign ? '' : cur.defaultOrt || '';
      const sel = h('select', { 'aria-label': 'Schema der Fahrzeugnamen', onchange: () => { scheme = sel.value; show(); } },
        h('option', { value: '' }, 'Unverändert lassen'), N.schemes.map((s) => h('option', { value: s.id }, s.label)));
      sel.value = scheme = N.isConfigured() && !foreign ? '' : 'funk';
      const ort = h('input', { type: 'text', size: 20, value: opt.ort, placeholder: 'z. B. Köln', 'aria-label': 'Ort', oninput: () => { opt.ort = ort.value; show(); } });
      const ortRow = h('div', { class: 'row' }, h('label', { style: { minWidth: '110px' } }, 'Ort'), ort, h('span', { class: 'muted' }, 'gilt, solange für eine Wache kein anderer Ort hinterlegt ist'));
      const rufRow = h('div', { class: 'row' }, h('label', { style: { minWidth: '110px' } }, 'Rufnamen'),
        [['FW', 'Feuerwehr', 'Florian'], ['RD', 'Rettungsdienst', 'Rettung'], ['POL', 'Polizei', 'Polizei'], ['THW', 'THW', 'Heros']].map(([k, l, std]) => {
          opt.rufname[k] = foreign || !N.isConfigured() ? std : cur.rufname[k] || '';
          return h('label', null, l + ' ', h('input', { type: 'text', size: 9, value: opt.rufname[k], oninput: (e) => { opt.rufname[k] = e.target.value.trim(); show(); } }));
        }));
      const prev = h('tbody');
      // je eine Wache von Feuerwehr, Rettungsdienst und Polizei, sonst ein Beispiel
      const pick = [[[0, 18], 30, 'Feuerwache Musterstadt 1'], [[2, 20], 28, 'Rettungswache Musterstadt 1'], [[6, 19], 32, 'Polizeiwache Musterstadt 1']]
        .map(([types, veh, sample]) => ({ veh, b: list.find((b) => types.includes(b.building_type)) || { id: -1, caption: sample, building_type: types[0] } }));
      const show = () => {
        msg.textContent = '';
        ortRow.style.display = scheme === 'funk' || scheme === 'einfach' ? '' : 'none';
        rufRow.style.display = scheme === 'funk' ? '' : 'none';
        prev.replaceChildren(...pick.map(({ veh, b }) => {
          const r = N.previewScheme(Object.assign({ scheme }, opt), b, veh);
          return h('tr', null, h('td', { class: 'muted' }, b.caption), h('td', null, r.name || h('span', { class: 'err' }, r.note || 'kein Name')));
        }));
      };
      nBox.append(h('div', { class: 'row' }, sel), ortRow, rufRow,
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Wache'), h('th', null, 'Ein Fahrzeug hieße dort'))), prev),
        h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Ein neues Schema ersetzt Vorlagen und Rufnamen im Namensgenerator. Eigene Fahrzeugtypen, Orte und Ausnahmen bleiben. Feinheiten stellst du später dort ein.'));
      show();
    }

    setFoot(h('button', { class: 'lsz-btn primary', onclick: () => {
      try {
        if (scheme && (scheme === 'funk' || scheme === 'einfach') && !opt.ort.trim()) { msg.textContent = 'Trag unter 3. noch den Ort ein oder wähle ein anderes Schema.'; return; }
        if (W && wTpl) W.applySetup({ template: wTpl, digits: wDigits });
        if (N && scheme) N.applyScheme(Object.assign({ scheme }, opt));
        CFG = loadCfg();
        MODULES.filter((m) => !m.ext).forEach((m) => { CFG.enabled[m.id] = on[m.id]; });
        CFG.setup = 'fertig';
        saveCfg();
        const hello = document.getElementById('lsz-hello');
        if (hello) hello.remove();
        body.innerHTML = '';
        setFoot();
        body.append(reloadBanner('Die Einrichtung ist gespeichert. Lade die Seite neu, damit alle Module sie nutzen.'));
      } catch (e) { msg.textContent = 'Speichern fehlgeschlagen: ' + ((e && e.message) || e); }
    } }, 'Übernehmen'), msg);
  }

  /* ---------- Neuigkeiten ----------
   * Die Texte stehen in neuigkeiten.json. Nach einem Update erscheint einmal eine Meldung unten rechts,
   * bis sie bestätigt oder der Reiter „Neuigkeiten“ geöffnet wurde. War sie 10 Sekunden zu sehen, gelten ihre
   * Einträge auch ohne Klick als gezeigt und kommen nach dem nächsten Laden oder Update nicht noch einmal.
   */
  let newsShown = [];   // Einträge der Meldung auf dieser Seite, damit der Reiter sie weiter als „neu“ markiert
  function countShown(list) {
    let sec = 0;
    const iv = setInterval(() => {
      if (!document.getElementById('lsz-news')) { clearInterval(iv); return; }
      if (document.hidden || ++sec < 10) return;
      clearInterval(iv);
      saveNewsSeen(list);
    }, 1000);
  }
  const newsName = (n) => (MODULES.find((m) => m.id === n.modul) || { name: 'Skriptzentrale' }).name;
  const newsList = (n) => h('ul', null, n.text.map((t) => h('li', null, t)));
  function unseenNews() { const seen = newsSeen() || []; return NEWS.filter((n) => !seen.includes(newsId(n))); }
  function closeNews() {
    const box = document.getElementById('lsz-news');
    if (box) { box.remove(); checkRemind(); }
  }
  // Nach einem Klick in die Meldungen unten rechts gehen Tasten wieder an das offene Spielfenster, sonst reagieren S, D und X dort nicht
  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('#lsz-news, #lsz-ask')) return;
    setTimeout(() => {
      if (document.getElementById('lsz-overlay')) return;
      const f = [...document.querySelectorAll('#lightbox_box iframe')].filter((x) => x.offsetHeight).pop();
      if (f) f.focus();
    }, 0);
  }, true);
  function checkNews() {
    // Änderungen an ausgeschalteten Modulen stehen nur im Reiter. Ausnahme: Eine neue Erweiterung ist zuerst immer
    // aus, deshalb wird ihr erster Eintrag trotzdem gemeldet.
    const isIntro = (n, m) => !!(m && m.ext && !isOn(m) && n.erste);
    const list = unseenNews().filter((n) => { const m = MODULES.find((x) => x.id === n.modul); return !m || isOn(m) || isIntro(n, m); });
    const off = list.filter((n) => isIntro(n, MODULES.find((x) => x.id === n.modul)));
    if (!list.length || ['lsz-news', 'lsz-hello', 'lsz-overlay'].some((id) => document.getElementById(id))) return;
    const ask = document.getElementById('lsz-ask');
    if (ask && ask.dataset.busy) return;   // Export läuft, dann beim nächsten Laden
    if (ask) ask.remove();
    document.body.append(h('div', { id: 'lsz-news', class: CFG.theme === 'light' ? 'light' : '', role: 'dialog', 'aria-label': 'Was ist neu' },
      h('p', null, h('b', null, 'Skriptzentrale aktualisiert: Was ist neu?')),
      h('div', { class: 'list' }, list.flatMap((n) => [h('b', null, newsName(n)), off.includes(n) ? h('span', { class: 'muted' }, ' (noch ausgeschaltet)') : null, newsList(n)])),
      h('div', { class: 'row' },
        h('button', { class: 'lsz-btn primary', onclick: () => { saveNewsSeen(NEWS); closeNews(); } }, 'Verstanden'),
        h('button', { class: 'lsz-btn', onclick: () => openUI('news') }, 'Alle Neuigkeiten'),
        off.length ? h('button', { class: 'lsz-btn', onclick: () => { saveNewsSeen(NEWS); closeNews(); openUI('ext'); } }, 'Erweiterungen einschalten') : null)));
    newsShown = list;
    countShown(list);
  }
  window.addEventListener('storage', (e) => { if (e.key === NEWS_KEY && !unseenNews().length) closeNews(); });   // in einem anderen Tab bestätigt

  function renderNews(body) {
    const fresh = unseenNews().concat(newsShown);
    newsShown = [];
    const LATEST = 3;
    const chip = (list) => (list.some((n) => fresh.includes(n)) ? h('span', { class: 'lsz-chip new' }, 'neu') : null);
    const entry = (list) => h('div', { class: 'lsz-news' }, h('b', null, newsName(list[0])), ' ',
      h('span', { class: 'muted' }, (list.length > 1 ? 'v' + list[list.length - 1].version + ' bis ' : '') + 'v' + list[0].version), ' ', chip(list),
      h('ul', null, list.flatMap((n) => n.text).map((t) => h('li', null, t))));
    body.append(h('h5', { class: 'lsz-group' }, 'Neueste Updates'), ...NEWS.slice(0, LATEST).map((n) => entry([n])));
    // Alles andere nach Tag und darin nach Modul
    const days = new Map();
    for (const n of NEWS.slice(LATEST)) {
      if (!days.has(n.datum)) days.set(n.datum, new Map());
      const mods = days.get(n.datum);
      mods.set(n.modul, (mods.get(n.modul) || []).concat(n));
    }
    let first = true;
    for (const [day, mods] of days) {
      const lists = [...mods.values()];
      body.append(h('details', { class: 'lsz-day', open: first || lists.some((l) => l.some((n) => fresh.includes(n))) },
        h('summary', null, day.split('-').reverse().join('.') + ' ', h('span', { class: 'muted' }, lists.length + (lists.length === 1 ? ' Modul' : ' Module'))),
        ...lists.map(entry)));
      first = false;
    }
    saveNewsSeen(NEWS);
    closeNews();
    const nb = document.querySelector('#lsz-tabs button[data-k="news"] .lsz-count');
    if (nb) nb.remove();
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
  /* ---------- Menü „Erweiterungen“ in der Leiste oben ---------- */
  function addExtMenu() {
    const list = MODULES.filter((m) => m.ext);
    const bar = document.querySelector('#navbar-main-collapse .navbar-nav, .navbar .navbar-nav');
    if (!list.length || !bar || document.getElementById('lsz-ext')) return;
    const go = (label, fn, m) => h('li', { role: 'presentation' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); fn(); } }, m ? icon(m) : icon({}), label));
    const show = (m) => { extOpen = m.options.length ? m.id : null; openUI('ext'); };
    const open = list.filter((m) => m.launchIds.length && STATUS[m.id].state === 'running');
    const on = list.filter((m) => isOn(m) && !open.includes(m));
    bar.append(h('li', { id: 'lsz-ext', class: 'dropdown' },
      h('a', { href: '#', role: 'button', class: 'dropdown-toggle', 'data-toggle': 'dropdown' }, 'Erweiterungen ', h('b', { class: 'caret' })),
      h('ul', { class: 'dropdown-menu', role: 'menu' },
        open.map((m) => go(m.name, () => openModule(m, null), m)), open.length ? h('li', { class: 'divider' }) : null,
        on.map((m) => go(m.name, () => show(m), m)), on.length ? h('li', { class: 'divider' }) : null,
        go('Ein- und ausschalten', () => { extOpen = null; openUI('ext'); }))));
  }
  // Einstellungen in einem anderen Tab geändert (z. B. Modul ein-/ausgeschaltet): Anzeige nachziehen
  window.addEventListener('storage', (e) => {
    if (e.key !== CFG_KEY) return;
    CFG = loadCfg();
    const q = document.activeElement;
    if (document.getElementById('lsz-overlay') && !(q && q.id === 'lsz-q')) render();
  });
  if (TAB) {
    document.title = 'Skriptzentrale – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Skriptzentrale scrollt, nicht die Seite darunter
    const want = location.hash.split('/')[1];
    openUI(tabOk(want) ? want : null);
  } else {
    addProfileEntry();
    addExtMenu();
    // Aus dem eigenen Tab angefordert, als kein Spiel-Tab offen war: /#lsz-oeffnen=<modul>
    if (location.hash.startsWith(OPEN_HASH)) {
      const m = MODULES.find((x) => x.id === decodeURIComponent(location.hash.slice(OPEN_HASH.length)));
      history.replaceState(null, '', location.pathname + location.search);
      if (m && STATUS[m.id].state === 'running') setTimeout(() => openModule(m, null), 300);
    }
    // Einrichtung, Neuigkeiten und Erinnerung nur im Spiel-Tab, nicht doppelt im eigenen Tab
    setTimeout(() => checkSetup().then(checkNews), 2500);
  }
  window.__lssSkriptzentrale.open = openUI;
  window.__lssSkriptzentrale.tabUrl = TAB_URL;
  console.log('[Skriptzentrale] v' + VERSION + ': ' + MODULES.map((m) => m.name + ' ' + STATUS[m.id].state).join(', '));
})();
