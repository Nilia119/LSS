// ==UserScript==
// @name         LSS Sprechwunsch-Assistent
// @namespace    lss-sprechwunsch-assistent
// @version      0.5.2
// @description  Markiert im Sprechwunsch-Fenster das passende Krankenhaus bzw. bei Gefangenen die passende Zelle nach deinen Regeln: Fachabteilung, dann Abgabe, dann Entfernung. Angefahren wird nur, wenn du selbst klickst oder den Hotkey drückst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.5.2';

  /*
   * Wichtig: Dieses Script arbeitet nur im gerade geöffneten Fahrzeugfenster.
   * Es sucht keine Fahrzeuge mit Sprechwunsch heraus und fährt nie von selbst an.
   * Der „Anfahren“-Knopf wird nur gedrückt, wenn du den Hotkey drückst.
   */

  const STORE_KEY = 'lssSprechwunschAssistent.v1';

  /* ------------------------------------------------------------------ *
   * Einstellungen
   * ------------------------------------------------------------------ */
  const DEFAULTS = {
    theme: 'dark',
    deptExtraKm: 30,       // so viele km Umweg sind für die passende Fachabteilung erlaubt
    taxRadiusKm: 5,        // hat der erste Treffer Abgabe: Alternativen bis X km weiter als dieser prüfen
    taxMinPercent: 1,      // ab so viel % zählt ein Krankenhaus als „mit Abgabe“
    maxTaxPercent: 50,     // Verbands-Krankenhäuser mit mehr Abgabe nie wählen
    useAlliance: true,     // Verbands-Krankenhäuser berücksichtigen
    deptRequired: false,   // Fachabteilung Pflicht: nie ohne, egal wie weit
    // Sonderregeln je Fahrzeug (überschreiben die Regeln oben, wenn „on“)
    profiles: {
      itw: { on: true, deptExtraKm: 60, deptRequired: true, taxRadiusKm: 10, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
      air: { on: true, deptExtraKm: 150, deptRequired: true, taxRadiusKm: 25, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
      prison: { on: true, deptExtraKm: 0, deptRequired: false, taxRadiusKm: 5, taxMinPercent: 1, maxTaxPercent: 50, useAlliance: true },
    },
    hotkey: 'Enter',       // Taste: Vorschlag anfahren (leer = aus)
    hotkeyNext: 'n',       // Taste: zum nächsten Vorschlag wechseln
    showList: true,        // Rangliste im Panel zeigen
    autoClose: true,       // nach dem letzten Sprechwunsch das Fenster schließen
    autoNext: true,        // nach dem Anfahren das nächste Fahrzeug mit Sprechwunsch öffnen
    fms5Steady: true,      // Status 5 nirgends blinken lassen, dauerhaft rot
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    const out = Object.assign(clone(DEFAULTS), s || {});
    out.profiles = Object.assign({}, clone(DEFAULTS.profiles), out.profiles || {});
    Object.keys(DEFAULTS.profiles).forEach((k) => { out.profiles[k] = Object.assign(clone(DEFAULTS.profiles[k]), out.profiles[k] || {}); });
    return out;
  }
  const RULE_KEYS = ['deptExtraKm', 'deptRequired', 'taxRadiusKm', 'taxMinPercent', 'maxTaxPercent', 'useAlliance'];
  // Fahrzeugtypen: ITW = 97; RTH = 31, RTH Winde = 157, ITH = 193
  const PROFILE_TYPES = { itw: [97], air: [31, 157, 193] };
  const PROFILE_NAMES = { std: 'RTW / Standard', itw: 'ITW', air: 'RTH / ITH', prison: 'Gefangene' };
  let S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  const num = (s) => { const m = String(s || '').replace(/\s/g, '').match(/-?\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : NaN; };
  const fmtKm = (n) => (isFinite(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' km' : '? km');

  /* ------------------------------------------------------------------ *
   * Krankenhäuser aus dem Fahrzeugfenster lesen
   * ------------------------------------------------------------------ */
  const LINK = 'a[href*="/patient/"]';

  function columns(table) {
    const heads = Array.from(table.querySelectorAll('thead th, thead td')).map((th) => th.textContent.replace(/\s+/g, ' ').trim().toLowerCase());
    const find = (re) => heads.findIndex((x) => re.test(x));
    return { dist: find(/entfernung/), free: find(/frei/), dept: find(/fachabteilung|abteilung/), tax: find(/abgabe/) };
  }
  const cellText = (row, i) => (i >= 0 && row.cells[i] ? row.cells[i].textContent.replace(/\s+/g, ' ').trim() : '');

  function readHospitals(root) {
    root = root || document;
    const list = [];
    Array.from(root.querySelectorAll('table')).forEach((table) => {
      if (!table.querySelector(LINK)) return;
      if (/intermediate|station/i.test(table.id) && !/hospital/i.test(table.id)) return; // keine Zwischenstationen
      const col = columns(table);
      const alliance = /alliance/i.test(table.id) || (!/own/i.test(table.id) && col.tax >= 0);
      Array.from(table.querySelectorAll('tbody tr')).forEach((row) => {
        const link = row.querySelector(LINK);
        if (!link || link.classList.contains('disabled') || link.hasAttribute('disabled')) return;
        const deptCell = col.dept >= 0 ? row.cells[col.dept] : null;
        let dept = null; // null = Spalte fehlt (Patient braucht keine Fachabteilung)
        if (deptCell) dept = !!deptCell.querySelector('.label-success') || (/\bja\b/i.test(deptCell.textContent) && !/\bnein\b/i.test(deptCell.textContent));
        const freeTxt = cellText(row, col.free);
        const free = freeTxt ? num(freeTxt) : NaN;
        const name = row.cells[0] ? (row.cells[0].querySelector('a:not(.btn)') || row.cells[0]).textContent.replace(/\s+/g, ' ').trim() : link.textContent.trim();
        list.push({
          row, link, alliance, dept, name,
          dist: num(cellText(row, col.dist)),
          free: isNaN(free) ? null : free,
          tax: alliance ? (num(cellText(row, col.tax)) || 0) : 0,
        });
      });
    });
    return list;
  }

  /* ------------------------------------------------------------------ *
   * Zellen für Gefangene: Knöpfe wie
   * „POL 0014 | Wache(Freie Zellen: 2, Entfernung: 1,2 km)“ bzw. mit „, Abgabe an Besitzer: 10%“
   * ------------------------------------------------------------------ */
  const CELL_TEXT = /^(.*?)\s*\(\s*Freie Zellen:\s*(\d+)\s*,\s*Entfernung:\s*([\d.,]+)\s*km(?:\s*,\s*Abgabe an Besitzer:\s*(\d+(?:[.,]\d+)?)\s*%)?\s*\)/i;
  function isHidden(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.hidden || /\bhidden\b/.test(e.className || '') || /display\s*:\s*none/i.test(e.getAttribute('style') || '')) return true;
    }
    return false;
  }
  function cellButtons(root) {
    return Array.from((root || document).querySelectorAll('a, button')).filter((b) => !b.closest('#lsa-panel') && CELL_TEXT.test(b.textContent.replace(/\s+/g, ' ').trim()));
  }
  function readCells(root) {
    const list = [];
    cellButtons(root).forEach((b) => {
      const m = b.textContent.replace(/\s+/g, ' ').trim().match(CELL_TEXT);
      if (b.classList.contains('disabled') || b.hasAttribute('disabled') || b.classList.contains('btn-danger') || isHidden(b)) return;
      const free = Number(m[2]);
      if (!(free > 0)) return;
      // Verband: Abgabe angegeben oder unter einer Überschrift „Verband…“
      let alliance = m[4] != null;
      if (!alliance) {
        for (let e = b.previousElementSibling || b.parentElement; e && !alliance; e = e.previousElementSibling || null) {
          if (/^H[1-6]$/.test(e.tagName) && /verband/i.test(e.textContent)) alliance = true;
          if (/^H[1-6]$/.test(e.tagName)) break;
        }
      }
      list.push({ row: b, link: b, alliance, dept: null, name: m[1].trim(), dist: num(m[3]), free, tax: alliance && m[4] != null ? num(m[4]) : 0, cell: true });
    });
    return list;
  }

  /* ------------------------------------------------------------------ *
   * Regeln: Fachabteilung > Abgabe (Verband) > Entfernung
   * ------------------------------------------------------------------ */
  function choose(all, s) {
    s = s || S;
    const why = [];
    const dist = (h) => (isFinite(h.dist) ? h.dist : 1e9);
    const byDist = (a, b) => dist(a) - dist(b) || (a.alliance - b.alliance);
    let pool = all.filter((h) => (h.free == null || h.free > 0) && (s.useAlliance || !h.alliance) && !(h.alliance && h.tax > s.maxTaxPercent));
    if (!pool.length) return { pick: null, ranked: [], why: [s.cells ? 'Keine freie Zelle (unter deinen Grenzen) gefunden.' : 'Kein Krankenhaus mit freien Betten (unter deinen Grenzen) gefunden.'] };
    pool.sort(byDist);
    const nearest = pool[0];

    // 1) Fachabteilung
    let group = pool;
    const needsDept = pool.some((h) => h.dept !== null);
    if (needsDept) {
      const withDept = pool.filter((h) => h.dept);
      if (!withDept.length) why.push('Kein freies Krankenhaus mit passender Fachabteilung: nimm das nächstgelegene.');
      else if (!s.deptRequired && dist(withDept[0]) - dist(nearest) > s.deptExtraKm) {
        why.push('Passende Fachabteilung erst in ' + fmtKm(withDept[0].dist) + ' (mehr als ' + s.deptExtraKm + ' km Umweg): nimm das nächstgelegene.');
      } else {
        group = withDept;
        why.push('Fachabteilung passt' + (withDept[0] !== nearest ? ' (' + fmtKm(dist(withDept[0]) - dist(nearest)) + ' Umweg ' + (s.deptRequired && dist(withDept[0]) - dist(nearest) > s.deptExtraKm ? 'in Kauf genommen, Fachabteilung ist Pflicht' : 'erlaubt') + ')' : '') + '.');
      }
    }

    // 2) Abgabe: hat der erste Treffer Abgabe, Alternativen im Umkreis prüfen
    const first = group[0];
    let pick = first;
    const taxed = (h) => h.alliance && h.tax >= s.taxMinPercent;
    if (taxed(first)) {
      const near = group.filter((h) => dist(h) - dist(first) <= s.taxRadiusKm);
      const better = near.slice().sort((a, b) => (a.tax - b.tax) || byDist(a, b))[0];
      if (better && better !== first && better.tax < first.tax) {
        pick = better;
        why.push('Erster Treffer hat ' + first.tax + ' % Abgabe, ' + (better.tax ? better.tax + ' % ' : 'ohne Abgabe ') + 'nur ' + fmtKm(dist(better) - dist(first)) + ' weiter.');
      } else why.push('Erster Treffer hat ' + first.tax + ' % Abgabe, aber innerhalb von ' + s.taxRadiusKm + ' km gibt es nichts Günstigeres.');
    } else why.push(s.cells ? 'Nächstgelegene freie Zelle.' : 'Nächstgelegenes passendes Krankenhaus.');

    const rest = group.filter((h) => h !== pick);
    const others = pool.filter((h) => group.indexOf(h) < 0);
    return { pick, ranked: [pick].concat(rest, others), why };
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--hover:#3a3322;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#f3f5f8;--hover:#fff4d6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0';
  const CSS = `
  .lsa-theme{${VARS}}
  .lsa-theme.light{${VARS_LIGHT}}
  #lsa-panel{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:6px;padding:6px 10px;margin:6px 0;font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsa-panel *{box-sizing:border-box}
  #lsa-panel .lsa-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  #lsa-panel .lsa-title{font-weight:600;margin-right:auto}
  #lsa-panel .muted{color:var(--fg2)}
  #lsa-panel .warn{color:var(--warn)}
  #lsa-panel .ok{color:var(--ok)}
  #lsa-panel b{color:var(--fg)}
  #lsa-panel ol{margin:4px 0 2px 18px;padding:0}
  #lsa-panel li{margin:0;cursor:pointer}
  #lsa-panel li.on{color:var(--ok);font-weight:600}
  .lsa-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:2px 8px;cursor:pointer;color:var(--fg);font:inherit}
  .lsa-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  tr.lsa-best td{box-shadow:inset 0 2px 0 #2ea043,inset 0 -2px 0 #2ea043;background:rgba(46,160,67,.15) !important}
  tr.lsa-best td:first-child{box-shadow:inset 3px 2px 0 #2ea043,inset 0 -2px 0 #2ea043}
  tr.lsa-best a.btn[href*="/patient/"]{outline:2px solid #2ea043;outline-offset:1px}
  a.lsa-best,button.lsa-best{outline:3px solid #ffd33d !important;outline-offset:2px;box-shadow:0 0 10px #ffd33d !important;font-weight:700}
  #lsa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lsa-box{background:var(--bg);color:var(--fg);width:min(640px,96vw);max-height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsa-box *{box-sizing:border-box}
  #lsa-box,#lsa-box p,#lsa-box label,#lsa-box span,#lsa-box legend,#lsa-box h3{color:var(--fg)}
  #lsa-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsa-box header h3{margin:0;font-size:16px;flex:1}
  #lsa-body{flex:1;overflow:auto;padding:12px 14px}
  #lsa-foot{padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #lsa-box input[type=text],#lsa-box input[type=number],#lsa-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);width:90px}
  #lsa-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsa-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
  #lsa-box .row > span:first-child{flex:1;min-width:260px}
  #lsa-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px}
  #lsa-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lsa-box .muted{color:var(--fg2)}
  `;
  function ensureStyle() { if (!document.getElementById('lsa-style')) document.head.append(h('style', { id: 'lsa-style' }, CSS)); }
  /* ---------- Status 5: nicht blinken, dauerhaft rot ----------
   * Das Blinken ist im Spiel ein animiertes Hintergrundbild. Es sitzt überall, wo der Status steht: in der Gebäudeleiste,
   * in Wachen und Einsätzen. In der Funkliste wird der Status zusätzlich hervorgehoben. */
  const FMS5_CSS = [
    '.building_list_fms_5 { animation: none !important; background: #ff0000 none !important; color: #fff !important; }',
    '#radio_messages_important .building_list_fms_5,',
    '#radio_messages_important [class*="fms_5"],',
    '#radio_messages_important [class*="fms5"],',
    '#radio_messages_important .blink,',
    '#radio_messages .building_list_fms_5 {',
    '  animation: none !important; -webkit-animation: none !important; transition: none !important;',
    '  opacity: 1 !important; visibility: visible !important;',
    '  background: #ff0000 !important; background-color: #ff0000 !important; background-image: none !important; color: #fff !important; font-weight: bold !important;',
    '  border: 1px solid #ffffff !important; box-shadow: 0 0 6px 2px rgba(255, 0, 0, 0.9) !important;',
    '}'].join('\n');
  function applyFms5Style() {
    const old = document.getElementById('lsa-fms5-style');
    if (!S.fms5Steady) { if (old) old.remove(); return; }
    if (!old) (document.head || document.documentElement).append(h('style', { id: 'lsa-fms5-style' }, FMS5_CSS));
  }
  function themeClass() { return 'lsa-theme' + (S.theme === 'light' ? ' light' : ''); }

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
    kids.flat().forEach((c) => { if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* ---------- Fahrzeugfenster ---------- */
  let state = { ranked: [], idx: 0, why: [] };
  function keyName(k) { return k === ' ' ? 'Leertaste' : k; }

  function describe(hh) {
    return hh.name + ' · ' + fmtKm(hh.dist) + (hh.free != null ? ' · ' + hh.free + (hh.cell ? ' Zellen frei' : ' frei') : '') +
      (hh.dept === true ? ' · Fachabt. ✓' : hh.dept === false ? ' · ohne Fachabt.' : '') +
      (hh.alliance ? ' · Verband ' + hh.tax + ' %' : ' · eigen');
  }

  function mark() {
    document.querySelectorAll('tr.lsa-best').forEach((r) => r.classList.remove('lsa-best'));
    const cur = state.ranked[state.idx];
    if (cur) {
      cur.row.classList.add('lsa-best');
      try { cur.row.scrollIntoView({ block: 'nearest' }); } catch (e) { /* egal */ }
    }
    render();
  }

  function render() {
    const panel = document.getElementById('lsa-panel');
    if (!panel) return;
    const cur = state.ranked[state.idx];
    panel.className = themeClass();
    panel.replaceChildren(...[
      h('div', { class: 'lsa-head' },
        h('span', { class: 'lsa-title' }, 'Sprechwunsch-Assistent'),
        cur ? h('button', { type: 'button', class: 'lsa-btn primary', title: 'Fährt das markierte Krankenhaus an', onclick: go }, 'Anfahren' + (S.hotkey ? ' (' + keyName(S.hotkey) + ')' : '')) : null,
        state.ranked.length > 1 ? h('button', { type: 'button', class: 'lsa-btn', onclick: next }, 'Nächster Vorschlag' + (S.hotkeyNext ? ' (' + keyName(S.hotkeyNext) + ')' : '')) : null,
        h('button', { type: 'button', class: 'lsa-btn', title: 'Einstellungen', onclick: openUI }, '⚙')),
      cur ? h('div', null, state.idx === 0 ? 'Vorschlag: ' : 'Alternative ' + (state.idx + 1) + ': ', h('b', null, cur.name), h('span', { class: 'muted' }, ' · ' + describe(cur).split(' · ').slice(1).join(' · '))) : null,
      h('div', { class: cur ? 'muted' : 'warn' }, state.idx === 0 ? state.why.join(' ') : 'Von dir gewählte Alternative.'),
      S.showList && state.ranked.length > 1 ? h('ol', null, state.ranked.slice(0, 5).map((x, i) =>
        h('li', { class: i === state.idx ? 'on' : '', title: 'Klicken zum Markieren', onclick: () => { state.idx = i; mark(); } }, describe(x)))) : null].filter(Boolean));
  }

  function go() {
    const cur = state.ranked[state.idx];
    if (cur && cur.link) cur.link.click();
  }
  function next() {
    if (!state.ranked.length) return;
    state.idx = (state.idx + 1) % Math.min(state.ranked.length, 5);
    mark();
  }

  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.getElementById('lsa-overlay')) return;
    const k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const want = (x) => x && (x.length === 1 ? x.toLowerCase() : x) === k;
    if (want(S.hotkey) && state.ranked[state.idx]) { e.preventDefault(); e.stopPropagation(); go(); }
    else if (want(S.hotkeyNext) && state.ranked.length > 1) { e.preventDefault(); e.stopPropagation(); next(); }
  }

  let profile = 'std';
  const TYPE_MEMO = 'lssSprechwunschAssistent.typen';   // Fahrzeug-ID -> Fahrzeugtyp (nicht Teil der Sicherung)
  async function detectProfile() {
    const id = (location.pathname.match(/^\/vehicles\/(\d+)/) || [])[1];
    let type = null;
    // Der Fahrzeugtyp ändert sich nie: einmal gemerkt, nie wieder abfragen
    let memo = {};
    try { memo = JSON.parse(localStorage.getItem(TYPE_MEMO)) || {}; } catch (e) { memo = {}; }
    if (memo[id] != null) type = Number(memo[id]);
    // sonst aus der gemeinsamen Datenbasis der Skriptzentrale (keine eigene Abfrage)
    if (type == null && window.__lssData) {
      try { const v = (await window.__lssData.vehicles()).find((x) => String(x.id) === String(id)); if (v) type = Number(v.vehicle_type); } catch (e) { type = null; }
    }
    if (type == null) {
      try {
        const r = await fetch('/api/vehicles/' + id, { credentials: 'same-origin' });
        if (r.ok && /json/.test(r.headers.get('content-type') || '')) type = Number((await r.json()).vehicle_type);
      } catch (e) { type = null; }
    }
    if (type != null && !isNaN(type) && memo[id] == null) {
      const ids = Object.keys(memo);
      if (ids.length > 5000) ids.slice(0, 1000).forEach((k) => delete memo[k]);
      memo[id] = type;
      try { localStorage.setItem(TYPE_MEMO, JSON.stringify(memo)); } catch (e) { /* voll */ }
    }
    if (type != null && !isNaN(type)) return Object.keys(PROFILE_TYPES).find((k) => PROFILE_TYPES[k].indexOf(type) >= 0) || 'std';
    // Ersatz: Fahrzeugtyp aus dem Fenster lesen
    const txt = Array.from(document.querySelectorAll('h1, a[href^="/fahrzeugfarbe/"], a[href*="vehicle_type"]')).map((e) => e.textContent).join(' ');
    if (/\bITW\b/.test(txt)) return 'itw';
    if (/\b(RTH|ITH)\b/.test(txt)) return 'air';
    return 'std';
  }
  function rules() {
    const p = S.profiles[profile];
    if (!p || !p.on) return S;
    const r = Object.assign({}, S);
    RULE_KEYS.forEach((k) => { r[k] = p[k]; });
    return r;
  }

  let mode = 'hospital';
  function evaluate() {
    const list = mode === 'cells' ? readCells(document) : readHospitals(document);
    const r = rules(); r.cells = mode === 'cells';
    const res = choose(list, r);
    const tag = profile !== 'std' && S.profiles[profile] && S.profiles[profile].on ? 'Sonderregel ' + PROFILE_NAMES[profile] + ':' : '';
    state = { ranked: res.ranked.slice(0, 8), idx: 0, why: tag ? [tag].concat(res.why) : res.why };
    mark();
  }

  async function initVehicle() {
    const root = document.documentElement;
    if (root.hasAttribute('data-lsa-init')) return;
    // Krankenhaus-Tabellen erscheinen nur bei Sprechwunsch eines Patienten
    // … und die Zellen-Knöpfe nur bei Gefangenen
    let tables = []; let cells = [];
    for (let i = 0; i < 15; i++) {
      tables = Array.from(document.querySelectorAll('table')).filter((t) => t.querySelector(LINK));
      if (!tables.length) cells = cellButtons(document);
      if (tables.length || cells.length) break;
      await new Promise((ok) => setTimeout(ok, 200));
    }
    if (!tables.length && !cells.length) {
      // Spiel zeigt nach dem Anfahren evtl. das Fahrzeugfenster mit „Verstanden! …“
      afterTransport();
      return;
    }
    root.setAttribute('data-lsa-init', '1');
    ensureStyle();
    mode = tables.length ? 'hospital' : 'cells';
    profile = mode === 'cells' ? 'prison' : await detectProfile();
    const panel = h('div', { id: 'lsa-panel', class: themeClass() });
    if (mode === 'cells') {
      // Panel direkt über den Zellen-Knöpfen (unter „Zelle wählen“)
      cells[0].before(panel);
      tables = [cells[0].parentElement];
    } else {
      const firstTable = tables[0];
      const anchor = (firstTable.closest('.table-responsive') || firstTable);
      // Panel über der ersten Überschrift vor den Tabellen, sonst direkt über der Tabelle
      const prev = anchor.previousElementSibling;
      (prev && /^H[1-6]$/.test(prev.tagName) ? prev : anchor).before(panel);
    }
    evaluate();
    document.addEventListener('keydown', onKey, true);
    // Freie Betten werden vom Spiel nachgeladen: bei Änderungen neu bewerten (Auswahl bleibt, solange möglich)
    let tm = null;
    const obs = new MutationObserver((muts) => {
      if (muts.every((m) => panel.contains(m.target))) return;
      clearTimeout(tm);
      tm = setTimeout(() => { if (state.idx === 0) evaluate(); }, 300);
    });
    tables.forEach((t) => obs.observe(t, { childList: true, subtree: true, characterData: true }));
  }

  /* ---------- Einstellungen ---------- */
  function openUI() {
    if (document.getElementById('lsa-overlay')) return;
    ensureStyle();
    const t = clone(S);
    const numIn = (k, min, max, o) => { o = o || t; return h('input', { type: 'number', min, max, step: 1, value: o[k], oninput: (e) => { o[k] = Number(e.target.value) || 0; } }); };
    const keyIn = (k) => h('input', { type: 'text', value: t[k], placeholder: 'aus', title: 'Feld anklicken und Taste drücken. Entf/Rücktaste = aus.',
      onkeydown: (e) => { e.preventDefault(); e.stopPropagation(); t[k] = /^(Backspace|Delete)$/.test(e.key) ? '' : e.key; e.target.value = t[k]; } });
    const check = (k, o) => { o = o || t; return h('input', { type: 'checkbox', checked: o[k], onchange: (e) => { o[k] = e.target.checked; } }); };
    const ruleRows = (o) => [
      row('Umweg für passende Fachabteilung (km)', numIn('deptExtraKm', 0, 500, o), o === t ? 'Ist das nächste Krankenhaus mit Fachabteilung mehr als so viele km weiter als das nächste überhaupt, wird das nächste genommen.' : null),
      row('Fachabteilung ist Pflicht (Umweg egal)', check('deptRequired', o), o === t ? 'Nur wenn gar kein freies Krankenhaus mit Fachabteilung da ist, wird das nächste genommen.' : null),
      row('Umkreis bei Abgabe (km)', numIn('taxRadiusKm', 0, 300, o), o === t ? 'Hat der erste Treffer Abgabe, wird ein günstigeres Krankenhaus gewählt, wenn es höchstens so viel weiter ist.' : null),
      row('Zählt als Abgabe ab (%)', numIn('taxMinPercent', 0, 100, o)),
      row('Verbands-Krankenhäuser mit mehr Abgabe nie wählen (%)', numIn('maxTaxPercent', 0, 100, o)),
      row('Verbands-Krankenhäuser berücksichtigen', check('useAlliance', o))];
    const profileSet = (k) => h('fieldset', null, h('legend', null, 'Sonderregeln ' + PROFILE_NAMES[k]),
      row('Eigene Regeln für ' + PROFILE_NAMES[k] + ' verwenden', check('on', t.profiles[k]), 'Aus = es gelten die Standard-Regeln.'),
      ruleRows(t.profiles[k]));
    const row = (label, ctrl, hint) => h('div', { class: 'row' }, h('span', null, label, hint ? h('div', { class: 'muted' }, hint) : null), ctrl);
    const foot = h('div', { id: 'lsa-foot' });
    const close = () => ov.remove();
    const ov = h('div', { id: 'lsa-overlay', onclick: (e) => { if (e.target === ov) close(); } },
      h('div', { id: 'lsa-box', class: themeClass() },
        h('header', null, h('h3', null, 'Sprechwunsch-Assistent ' + VERSION), h('button', { class: 'lsa-btn', onclick: close }, 'Schließen')),
        h('div', { id: 'lsa-body' },
          h('fieldset', null, h('legend', null, 'Standard-Regeln (RTW u. a.; Reihenfolge: Fachabteilung > Abgabe > Entfernung)'),
            ruleRows(t)),
          profileSet('itw'),
          profileSet('air'),
          h('fieldset', null, h('legend', null, 'Gefangene (Reihenfolge: Abgabe > Entfernung)'),
            row('Eigene Regeln für Gefangene verwenden', check('on', t.profiles.prison), 'Aus = es gelten die Standard-Regeln (ohne Fachabteilung).'),
            ruleRows(t.profiles.prison).slice(2)),
          h('fieldset', null, h('legend', null, 'Bedienung'),
            row('Hotkey: markiertes Krankenhaus anfahren', keyIn('hotkey'), 'Wirkt nur im geöffneten Fahrzeugfenster und nur, wenn du die Taste drückst.'),
            row('Hotkey: nächster Vorschlag', keyIn('hotkeyNext')),
            row('Rangliste (Top 5) im Panel zeigen', check('showList')),
            row('Nach dem Anfahren den nächsten Sprechwunsch öffnen', check('autoNext'), 'Folgt nach „Verstanden! …“ dem Link des Spiels „Zum nächsten Fahrzeug im Status 5“. Angefahren wird dort erst, wenn du es bestätigst.'),
            row('Fenster nach dem letzten Sprechwunsch schließen', check('autoClose'), 'Nach „Verstanden! …“ geht das Fenster zu, wenn das Spiel keinen weiteren Sprechwunsch anbietet.'),
            row('Status 5 nicht blinken lassen (dauerhaft rot)', check('fms5Steady'), 'Gilt für Funk, Gebäudeleiste, Wachen und Einsätze. Auf der Hauptseite sofort nach dem Speichern, sonst beim nächsten Öffnen.'),
            row('Darstellung', h('select', { onchange: (e) => { t.theme = e.target.value; } },
              h('option', { value: 'dark', selected: t.theme !== 'light' }, 'Dunkel'), h('option', { value: 'light', selected: t.theme === 'light' }, 'Hell')))),
          h('p', { class: 'muted' }, 'Das Script fährt nie selbst an und sucht keine Sprechwünsche heraus. Es markiert nur im offenen Fenster.')),
        foot));
    foot.append(
      h('button', { class: 'lsa-btn primary', onclick: () => {
        S = Object.assign(S, t); saveSettings(); applyFms5Style();
        ov.querySelector('#lsa-box').className = themeClass();
        if (document.getElementById('lsa-panel')) evaluate();
        foot.lastChild.textContent = 'Gespeichert.';
      } }, 'Speichern'),
      h('button', { class: 'lsa-btn', onclick: () => {
        if (!window.confirm('Einstellungen auf Standard zurücksetzen?')) return;
        localStorage.removeItem(STORE_KEY); S = loadSettings(); close(); openUI();
      } }, 'Zurücksetzen'),
      h('span', { class: 'muted' }, ''));
    document.body.append(ov);
  }

  /* ---------- Menüeintrag auf der Hauptseite ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lsa-nav')) return;
    const item = () => h('li', { id: 'lsa-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-plus-sign', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Sprechwunsch-Assistent (Einstellungen)'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('laa-nav') || document.getElementById('lng-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsa-float')) {
      ensureStyle();
      document.body.append(h('button', { id: 'lsa-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '58px', zIndex: 9999 }, onclick: () => openUI() }, 'Sprechwunsch-Assistent'));
    }
  }

  applyFms5Style();
  /* ---------- Nach dem Anfahren: nächsten Sprechwunsch öffnen oder Fenster schließen ---------- */
  // Das Spiel bietet nach dem Anfahren „Zum nächsten Fahrzeug im Status 5“ an, wenn noch einer offen ist.
  // Fehlt der Link, war es der letzte Sprechwunsch.
  function closeGameWindow() {
    const wins = [];
    try { if (window.parent !== window) wins.push(window.parent); } catch (e) { /* fremde Seite */ }
    try { if (window.top !== window && wins.indexOf(window.top) < 0) wins.push(window.top); } catch (e) { /* fremde Seite */ }
    for (const w of wins) {
      try { if (typeof w.lightboxClose === 'function') { w.lightboxClose(); return true; } } catch (e) { /* weiter */ }
      try {
        const x = w.document.querySelector('#lightbox_close, .lightbox_close, #lightbox_box [class*="close"]');
        if (x) { x.click(); return true; }
      } catch (e) { /* weiter */ }
    }
    return false;
  }
  function afterNote(text) {
    ensureStyle();
    const old = document.getElementById('lsa-after'); if (old) old.remove();
    const box = document.querySelector('.alert-success') || document.querySelector('h1');
    const el = h('div', { id: 'lsa-after', class: themeClass(), style: { font: '12px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif', color: 'var(--fg2)', margin: '6px 0' } }, 'Sprechwunsch-Assistent: ' + text);
    if (box) box.after(el); else document.body.prepend(el);
  }
  async function afterTransport() {
    if (!S.autoClose && !S.autoNext) return;
    let framed = false;
    try { framed = window.parent !== window; } catch (e) { framed = true; }
    if (!framed) return; // eigener Browser-Tab: nichts schließen
    // nur nach „Verstanden! …“, nicht bei Fehlern
    const ok = Array.from(document.querySelectorAll('.alert')).some((x) => /Verstanden/i.test(x.textContent) && !/alert-danger/.test(x.className));
    if (!ok || document.querySelector('.alert-danger')) return;
    const next = Array.from(document.querySelectorAll('a[href]')).find((x) => /nächste[nm]? Fahrzeug.*Status\s*5/i.test(x.textContent.replace(/\s+/g, ' ')));
    if (next) {
      if (!S.autoNext) return;
      const to = new URL(next.href, location.href);
      if (to.origin === location.origin && to.pathname !== location.pathname) { afterNote('öffne den nächsten Sprechwunsch …'); location.replace(to.href); }
      return;
    }
    if (!S.autoClose) return;
    if (!closeGameWindow()) afterNote('Fenster konnte nicht geschlossen werden (kein Spielfenster gefunden).');
  }

  const afterMatch = location.pathname.match(/^\/vehicles\/(\d+)\/(patient|gefangener|prisoner)\/\d+/);
  if (afterMatch) afterTransport();
  else if (/^\/vehicles\/\d+\/?$/.test(location.pathname)) initVehicle();
  else if (window.top === window && (location.pathname === '/' || location.pathname === '')) addProfileEntry();

  // Für Tests ohne Spiel
  window.__lssSprechwunschAssistent = { readHospitals, readCells, choose, loadSettings };
})();
