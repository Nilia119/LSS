// ==UserScript==
// @name         LSS Wachen-Namensgenerator
// @namespace    lss-wachen-namensgenerator
// @version      1.2.1
// @description  Schlägt beim Bauen und Umbenennen einer Wache den Namen nach deinem Schema vor (z. B. „NI-H FW 0013 | LGH Krähenwinkel“) mit nächster freier Nummer und Kürzel aus der Regionsliste. Eingetragen wird nur per Klick. Hebt eine 40-Zeichen-Grenze anderer Skripte für Gebäudenamen auf 150 an.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  /*
   * Was dieses Script tut:
   * - Neben jedem Namensfeld für Gebäude (Bauen und Umbenennen) steht ein Knopf „Name nach Schema“.
   *   Er öffnet eine kleine Leiste mit Region, Art, Nr., Kürzel und Ortsteil. Erst „Ins Namensfeld
   *   übernehmen“ schreibt den Namen ins Feld. Gebaut oder gespeichert wird weiterhin nur über die
   *   Knöpfe des Spiels.
   * - Manche Skripte setzen bei jeder Eingabe maxlength=40 auf das Gebäudenamen-Feld.
   *   Das Spiel erlaubt inzwischen 150 Zeichen. Dieses Script setzt die Grenze danach wieder auf 150
   *   und korrigiert den Zähler „(n/40)“.
   * - Gelesen wird nur /api/buildings, über die gemeinsame Datenbasis der Skriptzentrale, wenn sie
   *   läuft (sonst selbst, 2 Minuten zwischengespeichert).
   */

  const STORE_KEY = 'lssWachenNamen.v1';
  const NG_STORE = 'lssNamensgenerator.v1';     // Regions-/Kürzelliste des Fahrzeug-Namensgenerators
  const MAX_LEN = 150;
  const SHORT_LEN = 40;
  const NAME_SEL = 'input[name="building[name]"], input[name="building[caption]"]';

  const BUILDING_TYPES = { 0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus',
    5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW Bundesschule',
    11: 'Bereitschaftspolizei', 12: 'Schnelleinsatzgruppe (SEG)', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum',
    15: 'Wasserrettung', 16: 'Verbandszellen', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)',
    20: 'Rettungswache (Kleinwache)', 21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel',
    25: 'Bergrettungswache', 26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)',
    29: 'Autobahnpolizei' };
  // Voreinstellung „Art“ pro Gebäudetyp. Vorrang haben: eigene Einstellung > was in deinen Wachennamen am häufigsten vorkommt > diese Liste.
  const DEFAULT_ART = { 0: 'FW', 18: 'FW', 1: 'FWS', 2: 'RW', 20: 'RW', 3: 'RDS', 4: 'KH', 5: 'RTH', 6: 'POL', 19: 'POL', 7: 'LST', 8: 'POLS',
    9: 'THW', 10: 'THWS', 11: 'BEPOL', 12: 'SEG', 13: 'POLH', 14: 'BR', 15: 'WR', 16: 'ZELL', 17: 'SEK', 21: 'RHS', 22: 'KOMPL', 23: 'KOMPL',
    24: 'REIT', 25: 'BW', 26: 'SRW', 27: 'SEES', 28: 'SAR', 29: 'AP' };

  const DEFAULT_SETTINGS = {
    theme: 'dark',
    template: '{region} {art} {nr} | {kuerzel} {ortsteil}',
    digits: 4,
    scope: 'art',          // Nummernkreis: 'art' = Region + Art, 'region' = ganze Region, 'all' = alle Wachen
    mode: 'luecke',        // 'luecke' = erste freie Nr. ab 1, 'max' = höchste vergebene + 1
    fixMaxLen: true,
    art: {},               // Gebäudetyp -> eigene Art
    lastRegion: '',
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    const d = clone(DEFAULT_SETTINGS);
    if (!s || typeof s !== 'object') return d;
    return Object.assign(d, s, { art: Object.assign({}, s.art || {}) });
  }
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  let S = loadSettings();

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => {
      if (v == null) return;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v);
    });
    kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* ------------------------------------------------------------------ *
   * 1) 40-Zeichen-Grenze anderer Skripte wieder auf 150 setzen
   * ------------------------------------------------------------------ */
  function fixLen(inp) {
    if (!S.fixMaxLen || !inp || !inp.matches || !inp.matches(NAME_SEL)) return;
    const ml = inp.getAttribute('maxlength');
    if (ml !== null && Number(ml) < MAX_LEN) inp.setAttribute('maxlength', String(MAX_LEN));
    ['placeholder', 'title'].forEach((a) => {
      const v = inp.getAttribute(a);
      if (v && new RegExp('\\b' + SHORT_LEN + '\\b[^\\[\\]]*\\]$').test(v)) inp.setAttribute(a, v.replace(new RegExp('\\b' + SHORT_LEN + '\\b(?=[^\\[\\]]*\\]$)'), String(MAX_LEN)));
    });
    // Zähler „(n/40)“, den manche Skripte hinter das Label schreiben
    const labels = inp.id ? document.querySelectorAll('label[for="' + inp.id.replace(/"/g, '\\"') + '"] small') : [];
    labels.forEach((sm) => {
      const m = sm.textContent.match(new RegExp('^\\((\\d+)/' + SHORT_LEN + '\\)$'));
      if (!m) return;
      const n = Number(m[1]);
      sm.textContent = '(' + n + '/' + MAX_LEN + ')';
      sm.classList.toggle('text-success', n >= 2 && n <= MAX_LEN);
      sm.classList.toggle('text-danger', !(n >= 2 && n <= MAX_LEN));
    });
  }
  // Läuft nach dem input-Handler solcher Skripte (der hängt am document, dieser am window)
  window.addEventListener('input', (e) => fixLen(e.target));
  window.addEventListener('focusin', (e) => fixLen(e.target));

  /* ------------------------------------------------------------------ *
   * 2) Daten: Wachenliste, Regionen/Kürzel, Schema lesen
   * ------------------------------------------------------------------ */
  // „NI-H FW 0013 | LGH Krähenwinkel“ -> { region, art, nr, kuerzel, ortsteil }
  // Ohne „|“ („NI-H FW 0124 SEH Bilm“) = Wache noch im Aufbau: gehört trotzdem zum Schema (aufbau: true).
  const SCHEMA_RE = /^\s*([A-Za-z]{2}-[A-Za-zÄÖÜäöü0-9]{1,6})\s+([A-Za-zÄÖÜäöü0-9-]{1,10})\s+(\d{1,6})(?:\s*(\|)\s*|\s+)([A-Za-zÄÖÜäöü]{1,6})(?:\s+(.*?))?\s*$/;
  const FIELD_RE = { region: '[A-Za-zÄÖÜäöü0-9]{1,4}(?:-[A-Za-zÄÖÜäöü0-9]{1,6})?', art: '[A-Za-zÄÖÜäöüß0-9.-]{1,24}', nr: '\\d{1,6}', kuerzel: '[A-Za-zÄÖÜäöü]{1,6}', ortsteil: '[^|]+?' };
  const uses = (k, tpl) => String(tpl == null ? S.template : tpl).includes('{' + k + '}');
  // Vorlage mit Region, Art, Nr. und Kürzel in dieser Reihenfolge = das ursprüngliche Schema
  const isClassic = (tpl) => /\{region\}.*\{art\}.*\{nr\}.*\{kuerzel\}/.test(tpl);
  // Eigene Vorlage -> Muster zum Lesen bestehender Namen, z. B. „{art} {nr} {ortsteil}“ für „FW 0001 Köln“.
  // Der Ortsteil darf fehlen; ein „|“ darf fehlen (Wache im Aufbau).
  const RE_CACHE = {};
  function templateRe(tpl) {
    if (tpl in RE_CACHE) return RE_CACHE[tpl];
    const names = [];
    let src = '';
    String(tpl).trim().split(/(\{\w+\}|\s*\|\s*|\s+)/).filter(Boolean).forEach((p) => {
      const f = p.match(/^\{(\w+)\}$/);
      if (f && FIELD_RE[f[1]] && !names.includes(f[1])) {
        names.push(f[1]);
        const g = '(' + FIELD_RE[f[1]] + ')';
        // Trenner davor gehört zum Ortsteil: fehlt er, fehlt auch der Trenner
        if (f[1] === 'ortsteil' && /@SEP@$/.test(src)) src = src.replace(/@SEP@$/, '') + '(?:\\s+' + g + ')?';
        else if (f[1] === 'ortsteil' && /@BAR@$/.test(src)) src = src.replace(/@BAR@$/, '') + '(?:(?:\\s*(\\|)\\s*|\\s+)' + g + ')?';
        else { src += g; }
      } else if (/^\s*\|\s*$/.test(p)) src += '@BAR@';
      else if (/^\s+$/.test(p)) src += '@SEP@';
      else src += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    // Reihenfolge der Klammern merken: „|“ hat eine eigene Klammer
    src = src.replace(/@BAR@/g, '(?:\\s*(\\|)\\s*|\\s+)').replace(/@SEP@/g, '\\s+');
    const order = [];
    let rest = String(tpl);
    rest.replace(/\{(\w+)\}|\|/g, (all, k) => { if (all === '|') order.push('|'); else if (FIELD_RE[k] && !order.includes(k)) order.push(k); return all; });
    let re = null;
    try { re = names.length ? new RegExp('^\\s*' + src + '\\s*$', 'i') : null; } catch (e) { re = null; }
    return (RE_CACHE[tpl] = re && { re, order });
  }
  function parseBy(tpl, caption) {
    const t = templateRe(tpl);
    const m = t && String(caption || '').replace(/\u00a0/g, ' ').match(t.re);
    if (!m) return null;
    const v = {}; let bar = 0, bars = 0;
    t.order.forEach((k, i) => { if (k === '|') { bars++; if (m[i + 1]) bar++; } else v[k] = (m[i + 1] || '').trim(); });
    return { region: (v.region || '').toUpperCase(), art: v.art || '', nr: v.nr ? parseInt(v.nr, 10) : null, nrText: v.nr || '', kuerzel: (v.kuerzel || '').toUpperCase(), ortsteil: v.ortsteil || '', aufbau: bars > bar };
  }
  function parseName(caption, tpl) {
    tpl = tpl == null ? S.template : tpl;
    if (!isClassic(tpl)) return parseBy(tpl, caption);
    const m = String(caption || '').replace(/\u00a0/g, ' ').match(SCHEMA_RE);
    if (!m) return tpl.trim() === DEFAULT_SETTINGS.template ? null : parseBy(tpl, caption);
    return { region: m[1].toUpperCase(), art: m[2].toUpperCase(), nr: parseInt(m[3], 10), nrText: m[3], kuerzel: m[5].toUpperCase(), ortsteil: (m[6] || '').trim(), aufbau: !m[4] };
  }

  // Gängige Schemata; die Einrichtung schlägt das vor, das am besten zu den vorhandenen Namen passt
  const TEMPLATES = [DEFAULT_SETTINGS.template, '{art} {nr} | {ortsteil}', '{art} {nr} {ortsteil}', '{art} {ortsteil} {nr}', '{ortsteil} {art} {nr}'];
  function detect(captions) {
    return TEMPLATES.map((template) => {
      const hits = captions.map((c) => parseName(c, template)).filter(Boolean);
      const padded = hits.map((p) => p.nrText).filter((x) => /^0/.test(x)).map((x) => x.length);
      return { template, count: hits.length, score: hits.reduce((n, p) => n + (p.aufbau ? 0.5 : 1), 0), digits: padded.length ? Math.max(...padded) : hits.length ? 1 : 4 };
    });
  }
  // Schreibweise der Art: im ursprünglichen Schema immer groß („FW“), sonst wie eingetippt („Feuerwache“)
  const artText = (x) => { const s = String(x || '').trim(); return isClassic(S.template) ? s.toUpperCase() : s; };
  const sameArt = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase();

  let CACHE = null;   // { at, buildings } – nur ohne Skriptzentrale
  async function loadBuildings(force) {
    let list;
    if (window.__lssData) list = await window.__lssData.get('/api/buildings', { force: !!force });
    else {
      if (!force && CACHE && Date.now() - CACHE.at < 120000) return CACHE.buildings;
      const res = await fetch('/api/buildings', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('/api/buildings -> HTTP ' + res.status);
      list = await res.json();
    }
    // Kopien (die Objekte der Datenbasis werden geteilt)
    const buildings = (Array.isArray(list) ? list : []).map((b) => Object.assign({}, b, { p: parseName(b.caption) }));
    CACHE = { at: Date.now(), buildings };
    return buildings;
  }

  // Regionsliste aus dem Fahrzeug-Namensgenerator (Einstellungen → Region / Kürzel → Ort). Kommentar hinter # = Gemeinde.
  function orteText() {
    try {
      const ng = window.__lssNamensgenerator;
      if (ng && typeof ng.getSettings === 'function') return ng.getSettings().orte || '';
    } catch (e) { /* weiter */ }
    try { const s = JSON.parse(localStorage.getItem(NG_STORE)); if (s && typeof s.orte === 'string') return s.orte; } catch (e) { /* weiter */ }
    return '';
  }
  // -> { 'NI-H': { label: 'Region Hannover', list: [{ k:'LGH', ort:'Hannover-Land', gemeinde:'Langenhagen' }] } }
  function parseRegions(text) {
    const out = {};
    let region = '';
    String(text || '').split(/\r?\n/).forEach((line) => {
      const comment = (line.match(/#\s*(.*)$/) || [])[1] || '';
      const t = line.replace(/#.*$/, '').trim();
      if (!t) return;
      const sec = t.match(/^\[\s*([^\]]*)\s*\]$/);
      if (sec) { region = sec[1].trim().toUpperCase(); out[region] = out[region] || { label: comment.trim(), list: [] }; return; }
      const m = t.match(/^([^=]+)=(.+)$/);
      if (!m) return;
      let key = m[1].trim().toUpperCase();
      let reg = region;
      const pre = key.match(/^([^:]+):(.+)$/);
      if (pre) { reg = pre[1].trim(); key = pre[2].trim(); }
      if (!reg || key === '*') return;
      out[reg] = out[reg] || { label: '', list: [] };
      if (!out[reg].list.some((x) => x.k === key)) out[reg].list.push({ k: key, ort: m[2].trim(), gemeinde: comment.trim() });
    });
    return out;
  }
  // Regionen aus der Liste plus alles, was in deinen Wachennamen vorkommt
  function regionsWith(buildings) {
    const R = parseRegions(orteText());
    buildings.forEach((b) => {
      if (!b.p || !b.p.region) return;
      const r = R[b.p.region] = R[b.p.region] || { label: '', list: [], learned: true };
      if (b.p.kuerzel && !r.list.some((x) => x.k === b.p.kuerzel)) r.list.push({ k: b.p.kuerzel, ort: '', gemeinde: '', learned: true });
    });
    Object.values(R).forEach((r) => r.list.sort((a, c) => a.k.localeCompare(c.k, 'de')));
    return R;
  }

  // Art pro Gebäudetyp: eigene Einstellung > häufigste in deinen Namen > Voreinstellung
  function learnedArt(buildings) {
    const cnt = {};
    buildings.forEach((b) => {
      if (!b.p || !b.p.art) return;
      const c = cnt[b.building_type] = cnt[b.building_type] || {};
      c[b.p.art] = (c[b.p.art] || 0) + 1;
    });
    const out = {};
    Object.keys(cnt).forEach((t) => { out[t] = Object.entries(cnt[t]).sort((a, c) => c[1] - a[1])[0][0]; });
    return out;
  }
  function artFor(type, buildings) {
    if (type == null || type === '') return '';
    const own = (S.art[type] || '').trim();
    if (own) return artText(own);
    const l = learnedArt(buildings)[type];
    return l || DEFAULT_ART[type] || '';
  }

  // Belegte Nummern im gewählten Nummernkreis (ohne die Wache selbst)
  function taken(buildings, region, art, excludeId) {
    const map = new Map();
    buildings.forEach((b) => {
      if (!b.p || b.p.nr == null || b.id === excludeId) return;
      if (S.scope !== 'all' && b.p.region !== region) return;
      if (S.scope === 'art' && !sameArt(b.p.art, art)) return;
      if (!map.has(b.p.nr)) map.set(b.p.nr, []);
      map.get(b.p.nr).push(b);
    });
    return map;
  }
  function nextFree(map) {
    if (S.mode === 'max') return (map.size ? Math.max(...map.keys()) : 0) + 1;
    let n = 1;
    while (map.has(n)) n++;
    return n;
  }
  const padNr = (n) => { const x = parseInt(n, 10); return isNaN(x) ? String(n || '') : String(x).padStart(Math.max(1, Number(S.digits) || 4), '0'); };
  function makeName(v) {
    return S.template.replace(/\{(\w+)\}/g, (all, k) => (k === 'nr' ? padNr(v.nr) : v[k] != null ? String(v[k]) : all))
      .replace(/\s+/g, ' ').replace(/\s*\|\s*$/, '').trim();
  }

  // nächstgelegene eigene Wache mit Schema-Namen (für neue Wachen: Region und Kürzel vorschlagen)
  function nearest(buildings, lat, lng, excludeId) {
    lat = parseFloat(lat); lng = parseFloat(lng);
    if (isNaN(lat) || isNaN(lng)) return null;
    let best = null;
    const k = Math.cos(lat * Math.PI / 180);
    buildings.forEach((b) => {
      if (!b.p || b.id === excludeId || b.latitude == null) return;
      const dy = (b.latitude - lat) * 111.2, dx = (b.longitude - lng) * 111.2 * k;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (!best || d < best.d) best = { b, d };
    });
    return best;
  }

  /* ------------------------------------------------------------------ *
   * 3) Leiste am Namensfeld
   * ------------------------------------------------------------------ */
  const CSS = `
  .lwn-bar{margin:6px 0 8px;padding:8px 10px;border:1px solid #888;border-radius:6px;font-size:12px;line-height:1.5}
  .lwn-bar .lwn-row{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-bottom:6px}
  .lwn-bar label{font-weight:normal;margin:0;display:inline-flex;gap:4px;align-items:center}
  .lwn-bar input,.lwn-bar select{height:24px;padding:1px 4px;font-size:12px;color:#222;background:#fff;border:1px solid #aaa;border-radius:3px}
  .lwn-bar .lwn-prev{font-family:Consolas,Menlo,monospace;font-size:13px;font-weight:600}
  .lwn-bar .lwn-muted{opacity:.75}
  .lwn-bar .lwn-warn{color:#d9822b}
  .lwn-bar .lwn-err{color:#d9534f}
  .lwn-bar .lwn-ok{color:#3c9a3c}
  #lwn-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lwn-box{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--warn:#f0b44c;--btn:#33383f}
  #lwn-box.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--warn:#a86200;--btn:#f0f0f0}
  #lwn-box{background:var(--bg);color:var(--fg);width:min(1000px,96vw);height:min(860px,92vh);border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lwn-box *{box-sizing:border-box}
  #lwn-box p,#lwn-box label,#lwn-box span,#lwn-box legend,#lwn-box h3,#lwn-box td,#lwn-box th{color:var(--fg)}
  #lwn-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lwn-box header h3{margin:0;font-size:16px;flex:1}
  #lwn-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lwn-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lwn-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lwn-body{flex:1;overflow:auto;padding:12px 14px}
  #lwn-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center}
  .lwn-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:4px 10px;cursor:pointer;color:var(--fg)}
  .lwn-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  #lwn-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lwn-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lwn-box .muted{color:var(--fg2) !important}
  #lwn-box .warn{color:var(--warn) !important}
  #lwn-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lwn-box input[type=text],#lwn-box input[type=number],#lwn-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lwn-box table{border-collapse:collapse;width:100%}
  #lwn-box th,#lwn-box td{border-bottom:1px solid var(--line);padding:3px 6px;text-align:left;background:transparent}
  #lwn-box th{background:var(--bg2);position:sticky;top:-12px}
  #lwn-box a{color:var(--link)}
  #lwn-box code{background:var(--bg3);padding:0 3px;border-radius:3px}
  `;
  function ensureCss() { if (!document.getElementById('lwn-style')) (document.head || document.documentElement).append(h('style', { id: 'lwn-style' }, CSS)); }

  function ctxOf(inp) {
    const form = inp.form || inp.closest('form');
    const q = (n) => (form || document).querySelector('[name="building[' + n + ']"]');
    const act = form ? form.getAttribute('action') || '' : '';
    const m = act.match(/\/buildings\/(\d+)/) || location.pathname.match(/^\/buildings\/(\d+)/);
    return { form, typeSel: q('building_type'), lat: q('latitude'), lng: q('longitude'), bid: m ? Number(m[1]) : null };
  }

  function attach(inp) {
    if (inp.dataset.lwn) return;
    inp.dataset.lwn = '1';
    // Nach Bauen/Umbenennen ist die Gebäudeliste veraltet
    const form = inp.form || inp.closest('form');
    if (form) form.addEventListener('submit', () => {
      CACHE = null;
      try { if (window.__lssData && window.__lssData.invalidate) window.__lssData.invalidate('/api/buildings'); } catch (e) { /* egal */ }
    });
    fixLen(inp);
    ensureCss();
    const holder = h('div', { class: 'lwn-holder' });
    const btn = h('button', { type: 'button', class: 'btn btn-default btn-xs', style: { margin: '4px 0' }, title: 'Namen nach deinem Wachen-Schema vorschlagen' }, 'Name nach Schema');
    btn.addEventListener('click', () => {
      if (holder.firstChild) { holder.innerHTML = ''; return; }
      openBar(inp, holder);
    });
    inp.after(h('div', null, btn, holder));
  }

  async function openBar(inp, holder, force) {
    const bar = h('div', { class: 'lwn-bar' }, h('span', { class: 'lwn-muted' }, 'Lade deine Wachen …'));
    holder.append(bar);
    let buildings;
    try { buildings = await loadBuildings(!!force); } catch (e) { bar.textContent = 'Wachen konnten nicht geladen werden: ' + e.message; return; }
    const ctx = ctxOf(inp);
    const self = ctx.bid ? buildings.find((b) => b.id === ctx.bid) : null;
    const typeNow = () => (ctx.typeSel && ctx.typeSel.value !== '' ? Number(ctx.typeSel.value) : self ? self.building_type : null);
    const R = regionsWith(buildings);
    const cur = parseName(inp.value) || (self && self.p) || null;
    const near = !self ? nearest(buildings, ctx.lat && ctx.lat.value, ctx.lng && ctx.lng.value, null)
      : nearest(buildings, self.latitude, self.longitude, self.id);
    // Region: aktueller Name > nächste Wache > zuletzt benutzt > häufigste
    const freq = {};
    buildings.forEach((b) => { if (b.p) freq[b.p.region] = (freq[b.p.region] || 0) + 1; });
    const topRegion = Object.entries(freq).sort((a, c) => c[1] - a[1]).map((x) => x[0])[0] || '';
    const v = {
      region: !uses('region') ? '' : (cur && cur.region) || (near && near.b.p.region) || S.lastRegion || topRegion,
      art: '', nr: '', kuerzel: (cur && cur.kuerzel) || (near && near.b.p.kuerzel) || '', ortsteil: (cur && cur.ortsteil) || '',
    };
    const touched = { art: false, nr: false, ortsteil: !!v.ortsteil };
    const gemeinde = (reg, k) => { const e = R[reg] && R[reg].list.find((x) => x.k === k); return e ? e.gemeinde || '' : ''; };
    if (!v.ortsteil) v.ortsteil = gemeinde(v.region, v.kuerzel);

    bar.innerHTML = '';
    // Noch keine Region bekannt: frei eintippen statt auswählen
    const freeRegion = !v.region && !Object.keys(R).length;
    const regSel = freeRegion ? h('input', { type: 'text', size: 7, placeholder: 'z. B. NW-K' }) : h('select', null, Object.keys(R).sort().map((k) => h('option', { value: k, selected: k === v.region }, k + (R[k].label ? ' – ' + R[k].label : ''))));
    if (!freeRegion && !R[v.region] && v.region) regSel.prepend(h('option', { value: v.region, selected: true }, v.region));
    const artIn = h('input', { type: 'text', size: 6 });
    const nrIn = h('input', { type: 'text', size: 6 });
    const dlId = 'lwn-k-' + Math.random().toString(36).slice(2, 8);
    const dl = h('datalist', { id: dlId });
    const kIn = h('input', { type: 'text', size: 6, list: dlId, value: v.kuerzel, placeholder: 'LGH' });
    const otIn = h('input', { type: 'text', size: 22, value: v.ortsteil, placeholder: 'Ortsteil' });
    const nrHint = h('span', { class: 'lwn-muted' });
    const prev = h('span', { class: 'lwn-prev' });
    const lenOut = h('span');
    const msg = h('div', { class: 'lwn-muted' });
    const applyBtn = h('button', { type: 'button', class: 'btn btn-success btn-xs' }, 'Ins Namensfeld übernehmen');
    const aufbauCb = h('input', { type: 'checkbox', checked: !!(cur && cur.aufbau) });
    aufbauCb.addEventListener('change', () => update());

    function fillKuerzel() {
      dl.innerHTML = '';
      (R[v.region] ? R[v.region].list : []).forEach((x) => dl.append(h('option', { value: x.k }, x.k + (x.gemeinde ? ' – ' + x.gemeinde : '') + (x.learned ? ' (aus deinen Wachen)' : ''))));
    }
    function update() {
      v.region = uses('region') ? regSel.value.trim().toUpperCase() : '';
      if (!touched.art) { v.art = (cur && self && cur.art && !ctx.typeSel) ? cur.art : artFor(typeNow(), buildings); artIn.value = v.art; } else v.art = artText(artIn.value);
      const map = taken(buildings, v.region, v.art, ctx.bid);
      const free = nextFree(map);
      const keepOwn = cur && self && self.p && cur.nr != null && cur.region === v.region && sameArt(cur.art, v.art) && !map.has(cur.nr);
      if (!touched.nr) { v.nr = keepOwn ? cur.nr : free; nrIn.value = padNr(v.nr); } else v.nr = parseInt(nrIn.value, 10);
      nrHint.textContent = '';
      nrHint.append(keepOwn ? 'bisherige Nr. behalten, ' : '', 'nächste freie: ',
        h('a', { href: '#', onclick: (e) => { e.preventDefault(); touched.nr = true; nrIn.value = padNr(free); update(); } }, padNr(free)));
      v.kuerzel = kIn.value.trim().toUpperCase();
      v.ortsteil = otIn.value.trim();
      // Wache im Aufbau (Name ohne „|“): so lassen, bis du das Häkchen herausnimmst
      const name = aufbauCb.checked ? makeName(v).replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim() : makeName(v);
      prev.textContent = name;
      const n = name.length;
      lenOut.className = n > MAX_LEN ? 'lwn-err' : '';
      lenOut.textContent = n + '/' + MAX_LEN + ' Zeichen' + (n > SHORT_LEN && !S.fixMaxLen ? ' (ein anderes Skript begrenzt auf 40, Fix in den Einstellungen ist aus)' : '');
      msg.innerHTML = '';
      const notes = [];
      const clash = uses('nr') && !isNaN(v.nr) && map.get(v.nr);
      if (clash) notes.push(h('span', { class: 'lwn-warn' }, 'Nr. ' + padNr(v.nr) + ' ist schon vergeben: ', clash.map((b, i) => [i ? ', ' : '', h('a', { href: '/buildings/' + b.id, target: '_blank' }, b.caption)])));
      if (uses('art') && !v.art) notes.push(h('span', { class: 'lwn-warn' }, 'Keine Art für diesen Gebäudetyp hinterlegt (Einstellungen).'));
      if (uses('region') && !v.region) notes.push(h('span', { class: 'lwn-warn' }, 'Region fehlt.'));
      if (uses('kuerzel') && v.kuerzel && R[v.region] && !R[v.region].list.some((x) => x.k === v.kuerzel)) notes.push(h('span', { class: 'lwn-warn' }, 'Kürzel ' + v.kuerzel + ' steht nicht in der Regionsliste ' + v.region + '.'));
      if (uses('kuerzel') && !v.kuerzel) notes.push(h('span', { class: 'lwn-warn' }, 'Kürzel fehlt.'));
      if (uses('region') && near && !self && !cur) notes.push(h('span', null, 'Region und Kürzel von der nächsten eigenen Wache (' + near.d.toFixed(1).replace('.', ',') + ' km): ' + near.b.caption + '.'));
      if (uses('kuerzel') && !Object.keys(parseRegions(orteText())).length) notes.push(h('span', null, 'Keine Regionsliste gefunden. Sie kommt aus dem Fahrzeug-Namensgenerator (Einstellungen → Region / Kürzel → Ort); bis dahin werden nur Kürzel aus deinen Wachennamen angeboten.'));
      notes.forEach((x, i) => { if (i) msg.append(h('br')); msg.append(x); });
      applyBtn.disabled = !name || n > MAX_LEN;
    }
    if (freeRegion) regSel.addEventListener('input', () => update());
    regSel.addEventListener('change', () => { S.lastRegion = regSel.value.trim().toUpperCase(); saveSettings(); fillKuerzel(); if (!touched.nr) touched.nr = false; update(); });
    artIn.addEventListener('input', () => { touched.art = true; update(); });
    nrIn.addEventListener('input', () => { touched.nr = true; update(); });
    kIn.addEventListener('input', () => {
      const old = gemeinde(v.region, v.kuerzel);
      if (!touched.ortsteil || otIn.value.trim() === old) { otIn.value = gemeinde(v.region, kIn.value.trim().toUpperCase()); }
      update();
    });
    otIn.addEventListener('input', () => { touched.ortsteil = true; update(); });
    if (ctx.typeSel) ctx.typeSel.addEventListener('change', () => { if (!touched.art) update(); });
    applyBtn.addEventListener('click', () => {
      update();
      const name = prev.textContent;
      if (!name) return;
      fixLen(inp);
      inp.value = name;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      fixLen(inp);
      S.lastRegion = v.region; saveSettings();
      msg.innerHTML = '';
      msg.append(h('span', { class: 'lwn-ok' }, 'Eingetragen. Gebaut bzw. gespeichert wird erst mit dem Knopf des Spiels.'));
    });

    fillKuerzel();
    bar.append(
      h('div', { class: 'lwn-row' },
        // nur die Felder, die in der Vorlage vorkommen
        uses('region') && h('label', null, 'Region', regSel), uses('art') && h('label', null, 'Art', artIn), uses('nr') && [h('label', null, 'Nr.', nrIn), nrHint],
        uses('kuerzel') && h('label', null, 'Kürzel', kIn, dl), uses('ortsteil') && h('label', null, 'Ortsteil', otIn),
        h('button', { type: 'button', class: 'btn btn-default btn-xs', title: 'Wachenliste neu laden (z. B. nach dem Bauen einer Wache)',
          onclick: async () => { holder.innerHTML = ''; CACHE = null; openBar(inp, holder, true); } }, '↻')),
      h('div', { class: 'lwn-row' }, prev, lenOut, applyBtn,
        S.template.includes('|') && h('label', { title: 'Name ohne „|“ = Wache noch nicht fertig ausgebaut (z. B. „NI-H FW 0124 SEH Bilm“)', style: { fontWeight: 'normal', marginLeft: '8px' } }, aufbauCb, ' im Aufbau (ohne „|“)')),
      msg);
    update();
  }

  /* ------------------------------------------------------------------ *
   * 4) Einstellungen und Übersicht (Profil-Menü)
   * ------------------------------------------------------------------ */
  let TAB = 'settings';
  function openUI() {
    if (document.getElementById('lwn-overlay')) return;
    ensureCss();
    const ov = h('div', { id: 'lwn-overlay', onmousedown: (e) => { if (e.target === ov) ov.remove(); } },
      h('div', { id: 'lwn-box', class: S.theme === 'light' ? 'light' : '' },
        h('header', null, h('h3', null, 'Wachen-Namensgenerator'), h('button', { class: 'lwn-btn', onclick: () => ov.remove() }, 'Schließen')),
        h('div', { id: 'lwn-tabs' }), h('div', { id: 'lwn-body' }), h('div', { id: 'lwn-foot' })));
    document.body.append(ov);
    render();
  }
  function setFoot(...kids) { const f = document.getElementById('lwn-foot'); if (f) { f.innerHTML = ''; f.append(...kids.flat().filter((x) => x != null)); } }
  function render() {
    const tabs = document.getElementById('lwn-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    [['settings', 'Einstellungen'], ['check', 'Wachen prüfen']].forEach(([id, l]) => tabs.append(h('button', { class: TAB === id ? 'on' : '', onclick: () => { TAB = id; render(); } }, l)));
    const body = document.getElementById('lwn-body');
    body.innerHTML = '';
    setFoot();
    Promise.resolve((TAB === 'check' ? renderCheck : renderSettings)(body)).catch((e) => body.append(h('p', { class: 'warn' }, 'Fehler: ' + e.message)));
  }

  async function renderSettings(body) {
    const t = clone(S);
    const field = (label, ...input) => h('div', { class: 'row' }, h('label', { style: { minWidth: '190px' } }, label), ...input);
    body.append(h('fieldset', null, h('legend', null, 'Schema'),
      field('Vorlage', h('input', { type: 'text', size: 50, value: t.template, oninput: (e) => { t.template = e.target.value; } })),
      h('p', { class: 'muted' }, 'Platzhalter: {region} {art} {nr} {kuerzel} {ortsteil}. Bestehende Wachennamen werden nach dieser Vorlage gelesen, z. B. „{art} {nr} {ortsteil}“ für „FW 0001 Köln“. Nach dem Speichern zeigt „Wachen prüfen“, wie viele passen.'),
      field('Stellen der Nr.', h('input', { type: 'number', min: 1, max: 6, value: t.digits, oninput: (e) => { t.digits = Number(e.target.value) || 4; } })),
      field('Nummernkreis', h('select', { onchange: (e) => { t.scope = e.target.value; } },
        [['art', 'pro Region und Art (FW und RW zählen getrennt)'], ['region', 'pro Region (alle Arten zusammen)'], ['all', 'über alle Wachen']].map(([v, l]) => h('option', { value: v, selected: t.scope === v }, l)))),
      field('Nächste freie Nr.', h('select', { onchange: (e) => { t.mode = e.target.value; } },
        [['luecke', 'erste Lücke ab 1'], ['max', 'höchste vergebene + 1']].map(([v, l]) => h('option', { value: v, selected: t.mode === v }, l)))),
      field('Zeichengrenze', h('label', null, h('input', { type: 'checkbox', checked: t.fixMaxLen, onchange: (e) => { t.fixMaxLen = e.target.checked; } }),
        ' Eine 40-Zeichen-Grenze anderer Skripte für Gebäudenamen auf 150 anheben')),
      field('Darstellung', h('select', { onchange: (e) => { t.theme = e.target.value; } }, [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: t.theme === v }, l))))));

    const artBox = h('fieldset', null, h('legend', null, 'Art pro Gebäudetyp'), h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    body.append(artBox);
    const R = parseRegions(orteText());
    body.append(h('fieldset', null, h('legend', null, 'Regionen und Kürzel'),
      h('p', null, Object.keys(R).length
        ? Object.keys(R).length + ' Regionen aus dem Fahrzeug-Namensgenerator: ' + Object.keys(R).map((k) => k + ' (' + R[k].list.length + ' Kürzel)').join(', ') + '.'
        : 'Keine Regionsliste gefunden.'),
      h('p', { class: 'muted' }, 'Die Liste pflegst du im Fahrzeug-Namensgenerator unter Einstellungen → Region / Kürzel → Ort. Der Text hinter # (z. B. „# Langenhagen“) wird hier als Gemeinde angezeigt und als Ortsteil vorgeschlagen.')));
    setFoot(h('button', { class: 'lwn-btn primary', onclick: () => {
      Object.keys(t.art).forEach((k) => { t.art[k] = isClassic(t.template) ? String(t.art[k] || '').trim().toUpperCase() : String(t.art[k] || '').trim(); if (!t.art[k]) delete t.art[k]; });
      if (!String(t.template || '').trim()) t.template = DEFAULT_SETTINGS.template;
      S = Object.assign(S, t); CACHE = null; saveSettings();
      const box = document.getElementById('lwn-box'); if (box) box.classList.toggle('light', S.theme === 'light');
      setFoot(h('span', null, 'Gespeichert.'));
    } }, 'Speichern'));

    let buildings = [];
    try { buildings = await loadBuildings(false); } catch (e) { /* ohne Wachen geht es auch */ }
    const learned = learnedArt(buildings);
    const tb = h('tbody');
    Object.keys(BUILDING_TYPES).forEach((id) => {
      tb.append(h('tr', null, h('td', null, BUILDING_TYPES[id] + ' (' + id + ')'), h('td', { class: 'muted' }, DEFAULT_ART[id] || '–'),
        h('td', { class: 'muted' }, learned[id] || '–'),
        h('td', null, h('input', { type: 'text', size: 8, value: t.art[id] || '', placeholder: learned[id] || DEFAULT_ART[id] || '', oninput: (e) => { t.art[id] = e.target.value; } }))));
    });
    artBox.innerHTML = '';
    artBox.append(h('legend', null, 'Art pro Gebäudetyp'),
      h('p', { class: 'muted' }, 'Leer = automatisch: was in deinen Wachennamen dieses Typs am häufigsten steht, sonst die Voreinstellung.'),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Gebäudetyp'), h('th', null, 'Voreinstellung'), h('th', null, 'aus deinen Namen'), h('th', null, 'Eigene'))), tb));
  }

  async function renderCheck(body) {
    body.append(h('p', { class: 'muted' }, 'Lade deine Wachen …'));
    const buildings = await loadBuildings(true);
    body.innerHTML = '';
    const off = buildings.filter((b) => !b.p).sort((a, c) => a.building_type - c.building_type || String(a.caption).localeCompare(String(c.caption), 'de'));
    const groups = {};
    buildings.forEach((b) => {
      if (!b.p || b.p.nr == null) return;
      const key = (S.scope === 'all' ? '' : b.p.region) + '|' + (S.scope === 'art' ? b.p.art.toUpperCase() : '') + '|' + b.p.nr;
      (groups[key] = groups[key] || []).push(b);
    });
    const dups = Object.values(groups).filter((l) => l.length > 1);
    const link = (b) => h('a', { href: '/buildings/' + b.id, target: '_blank' }, b.caption);
    body.append(h('p', null, buildings.length + ' Gebäude, ' + (buildings.length - off.length) + ' nach Schema benannt (davon ' + buildings.filter((b) => b.p && b.p.aufbau).length + ' im Aufbau, ohne „|“), ' + off.length + ' nicht, ' + dups.length + ' doppelte Nummern.'),
      h('p', { class: 'muted' }, 'Nur Anzeige. Zum Umbenennen die Wache öffnen und am Namensfeld „Name nach Schema“ benutzen.'));
    body.append(h('fieldset', null, h('legend', null, 'Doppelte Nummern im selben Nummernkreis (' + dups.length + ')'),
      dups.length ? h('table', null, h('tbody', null, dups.map((l) => h('tr', null, h('td', null, l.map((b, i) => [i ? ' · ' : '', link(b)])))))) : h('p', { class: 'muted' }, 'Keine.')));
    const tb = h('tbody');
    off.forEach((b) => tb.append(h('tr', null, h('td', { class: 'muted' }, BUILDING_TYPES[b.building_type] || ('Typ ' + b.building_type)), h('td', null, link(b)))));
    body.append(h('fieldset', null, h('legend', null, 'Nicht nach Schema benannt (' + off.length + ')'),
      off.length ? h('table', null, h('thead', null, h('tr', null, h('th', null, 'Gebäudetyp'), h('th', null, 'Name'))), tb) : h('p', { class: 'muted' }, 'Keine.')));
  }

  // Eintrag im Profil-Menü direkt unter „Erweiterungs-Manager“
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lwn-nav')) return;
    const item = () => h('li', { id: 'lwn-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-home', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Wachen-Namensgenerator (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const ext = links.find((a) => /Erweiterungs-Manager/i.test(a.textContent));
    if (ext && ext.closest('li')) { ext.closest('li').after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    // Schwebender Ersatzknopf nur auf der Hauptseite, nie über Spielseiten (z. B. Ausbilden)
    if (!document.getElementById('lwn-float') && window.top === window && (location.pathname === '/' || location.pathname === '')) {
      document.body.append(h('button', { id: 'lwn-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '34px', zIndex: 9999 }, onclick: () => openUI() }, 'Wachen-Namen'));
    }
  }

  /* ------------------------------------------------------------------ *
   * Start: Namensfelder finden (Bauen-Formular wird nachgeladen) und Zeichengrenze beobachten
   * ------------------------------------------------------------------ */
  function scan() { document.querySelectorAll(NAME_SEL).forEach(attach); }
  let scanTimer = null;
  const obs = new MutationObserver((records) => {
    let added = false;
    for (const r of records) {
      if (r.type === 'attributes') fixLen(r.target);
      else if (r.addedNodes.length) added = true;
    }
    if (added && !scanTimer) scanTimer = setTimeout(() => { scanTimer = null; scan(); }, 250);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['maxlength', 'placeholder', 'title'] });
  scan();
  if (window.top === window) addProfileEntry();

  // Für Tests ohne Spiel
  window.__lssWachenNamen = { parseName, parseRegions, makeName, taken, nextFree, artFor, learnedArt, setSettings: (s) => { S = s; },
    // für die Einrichtung in der Skriptzentrale
    detect, settings: () => clone(S), applySetup: (o) => { S = Object.assign(S, o); CACHE = null; saveSettings(); } };
})();
