// ==UserScript==
// @name         LSS Ausbildungs-Filter
// @namespace    lss-ausbildungs-filter
// @version      0.4.1
// @description  Blendet beim Ausbilden alle Wachen aus, deren Personal die gewählte Ausbildung schon komplett hat (oder gerade macht), und zeigt bei den übrigen an, wie viele noch offen sind. Nutzt auf Wunsch den Bedarf aus der Personal-Übersicht.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.4.1';

  /*
   * Wichtig: Dieses Script filtert nur die Anzeige auf der Ausbildungsseite einer Schule.
   * Es wählt kein Personal aus und startet keine Ausbildung. Die Zahlen je Wache kommen zuerst
   * aus den schon abgerufenen Daten der Personal-Übersicht (keine Serveranfrage), dann aus dem,
   * was das Spiel selbst anzeigt. Fehlt beides, fragt es nur die gerade sichtbaren Wachen ab,
   * eine nach der anderen mit Pause (wie das Spiel beim Scrollen). Keine Massenabfragen
   * (Forenregel zu Skripten: keine Massenaktionen mit vielen Serveranfragen).
   */

  if (!/^\/(buildings|schoolings)\/\d+\/?$/.test(location.pathname)) return;

  const STORE_KEY = 'lssAusbildungsFilter.v1';
  const DEFAULTS = {
    theme: 'dark',
    enabled: true,        // fertige Wachen ausblenden
    countInEdu: true,     // „in Ausbildung“ zählt als fertig
    minOpen: 1,           // ausblenden, wenn weniger als X Personen offen sind
    hideEmpty: true,      // Wachen ohne Personal ausblenden
    fetchVisible: true,   // fehlende Zahlen für sichtbare Wachen nachladen (eine Anfrage nach der anderen)
    usePU: true,          // abgerufene Zahlen der Personal-Übersicht nutzen (ohne Serveranfrage)
    showHidden: false,    // ausgeblendete nur abdunkeln statt verstecken
    useNeed: true,        // Bedarf aus der Personal-Übersicht nutzen (nur so viele ausbilden wie benötigt)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    return Object.assign({}, DEFAULTS, s || {});
  }
  let S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  /* ---------- Bedarf aus der Personal-Übersicht (nur lesen) ---------- */
  const NEED_STORE = 'lssPersonalUebersicht.bedarf.v1';
  let NEED = null;
  try { NEED = JSON.parse(localStorage.getItem(NEED_STORE)); } catch (e) { NEED = null; }
  const normName = (n) => String(n || '').toLowerCase().replace(/[\s\-–_.]+/g, '').replace(/ß/g, 'ss');
  // Lehrgang (z. B. „GW-Gefahrgut Lehrgang“) -> Ausbildung in der Personal-Liste („GW-Gefahrgut“)
  function trainingFor(edu) {
    if (!NEED || !edu) return null;
    const courses = NEED.courses || {};
    const trs = Object.values(courses);
    for (const name of [edu.name, edu.full]) {
      if (!name) continue;
      const n = normName(name);
      if (courses[n]) return courses[n];
      const stripped = normName(name.replace(/\s*(Lehrgang|-?Ausbildung|Fortbildung|Schulung)\s*$/i, ''));
      for (const tr of trs) if (normName(tr) === stripped) return tr;
    }
    // Name mit Zusätzen (z. B. Kosten, Dauer, „Verband“): längsten enthaltenen Lehrgangsnamen nehmen
    const n = normName(edu.full || edu.name || '');
    if (n) {
      let best = null, bestLen = 0;
      for (const [c, tr] of Object.entries(courses)) if (c.length > bestLen && n.includes(c)) { best = tr; bestLen = c.length; }
      if (best) return best;
    }
    // Schlüssel des Spiels (z. B. „gw_gefahrgut“) mit dem Namen der Ausbildung vergleichen
    if (edu.key) { const k = normName(edu.key); for (const tr of trs) if (normName(tr) === k) return tr; }
    return null;
  }
  // Abgerufene Zahlen der Personal-Übersicht: PU[buildingId] = { t, n, u, e: { Ausbildung: Anzahl } }
  const PU_STORE = 'lssPersonalUebersicht.daten.v1';
  let PU = null;
  function loadPU() { try { PU = JSON.parse(localStorage.getItem(PU_STORE)) || null; } catch (e) { PU = null; } }
  loadPU();
  window.addEventListener('storage', (e) => { if (e.key === PU_STORE) { loadPU(); scheduleRefresh(); } });
  function fromPU(id, tr) {
    if (!S.usePU || !PU || !tr) return null;
    const d = PU[id];
    if (!d || !d.e) return null;
    return { done: d.e[tr] || 0, inEdu: 0, pu: true, t: d.t || 0, n: d.n };
  }
  function needFor(id, tr) { return NEED && NEED.st && NEED.st[id] ? (NEED.st[id][tr] || 0) : 0; }
  const needActive = (edu) => !!(S.useNeed && trainingFor(edu));

  const num = (s) => { const m = String(s || '').replace(/\./g, '').match(/\d+/); return m ? parseInt(m[0], 10) : NaN; };

  /* ------------------------------------------------------------------ *
   * Seite erkennen
   * ------------------------------------------------------------------ */
  const form = document.querySelector('form[action$="/education"]');

  function eduField() {
    return document.querySelector('select#education_select, select[name="education_select"]') ||
      document.querySelector('input[name="education_select"]:checked');
  }
  // Wert ist im Spiel „schlüssel:nummer“ (z. B. „gw_gefahrgut:1“)
  function currentEdu() {
    const f = eduField();
    if (f && f.value) {
      const parts = String(f.value).split(':');
      const id = parts.length > 1 ? parts[1] : parts[0];
      let name = '';
      if (f.tagName === 'SELECT') name = (f.selectedOptions[0] || {}).textContent || '';
      else name = ((f.closest('label') || f.parentElement || {}).textContent || '');
      // Nur die letzte Klammer (Dauer o. Ä.) abschneiden: „Hundeführer (Schutzhund) (7 Tage)“ -> „Hundeführer (Schutzhund)“.
      // Die volle Beschriftung bleibt für den Abgleich erhalten, falls die Klammer zum Namen gehört (z. B. ohne Dauer).
      const full = name.replace(/\s+/g, ' ').trim();
      return { key: parts[0], id: /^\d+$/.test(id) ? id : null, name: full.replace(/\s*\([^()]*\)\s*$/, '').trim() || full, full, raw: f.value };
    }
    // Seite eines laufenden Lehrgangs (z. B. Verbands-Lehrgang beitreten): keine Auswahl, Lehrgang steht fest
    if (document.querySelector('[name="education_select"]')) return null;
    const key = pageEduKey();
    const name = pageCourseName();
    if (key || name) {
      return { key: key || '', id: pageEduId, name: name || '', raw: 'g:' + (key || name), fixed: true };
    }
    return null;
  }

  // globalEducationKey ist im Spiel ggf. mit let/const angelegt und hängt dann nicht an window
  let scriptKey;
  function pageEduKey() {
    try { if (typeof globalEducationKey !== 'undefined' && globalEducationKey) return String(globalEducationKey); } catch (e) { /* nicht vorhanden */ }
    if (window.globalEducationKey) return String(window.globalEducationKey);
    if (scriptKey === undefined) {
      scriptKey = null;
      for (const sc of document.querySelectorAll('script:not([src])')) {
        const m = sc.textContent.match(/globalEducationKey\s*=\s*["']([^"']+)["']/) || sc.textContent.match(/schooling_disable\(\s*["']([^"']+)["']/);
        if (m) { scriptKey = m[1]; break; }
      }
    }
    return scriptKey;
  }
  // Lehrgangsname aus Überschriften/Titel der Seite, abgeglichen mit den bekannten Lehrgängen
  let courseNameCache;
  function pageCourseName() {
    if (courseNameCache !== undefined) return courseNameCache;
    courseNameCache = null;
    const texts = Array.from(document.querySelectorAll('h1, h2, h3, h4, .breadcrumb, dl, title')).map((e) => e.textContent).join(' | ');
    const n = normName(texts);
    let best = null, bestLen = 0;
    if (NEED && NEED.courses) for (const c of Object.keys(NEED.courses)) if (c.length > bestLen && n.includes(c)) { best = c; bestLen = c.length; }
    if (best) {
      // Originalschreibweise ist nicht nötig, der normierte Name reicht für trainingFor
      courseNameCache = best;
    } else {
      const h = document.querySelector('h1');
      if (h && h.textContent.trim()) courseNameCache = h.textContent.replace(/\s+/g, ' ').trim();
    }
    return courseNameCache;
  }

  /* Auf Lehrgangs-Seiten (/schoolings/…) fehlt die Nummer der Ausbildung. Sie steht in der Auswahl der
     zugehörigen Schule: diese Seite wird einmal gelesen, damit die Zahlen für alle Wachen geladen werden können. */
  let pageEduId = null, fetchSchoolId = schoolIdFromPath(), schoolLookup = null;
  function schoolIdFromPath() { return /^\/buildings\/(\d+)/.test(location.pathname) ? location.pathname.split('/')[2] : null; }
  function lookupSchoolForCourse() {
    if (fetchSchoolId || schoolLookup) return;
    const key = pageEduKey();
    const name = pageCourseName();
    if (!key && !name) return;
    const ids = [...new Set(Array.from(document.querySelectorAll('a[href^="/buildings/"]'))
      .filter((a) => !a.closest('.panel') && /^\/buildings\/\d+\/?$/.test(a.getAttribute('href')))
      .map((a) => a.getAttribute('href').match(/\d+/)[0]))].slice(0, 3);
    if (!ids.length) return;
    schoolLookup = (async () => {
      for (const id of ids) {
        try {
          const r = await fetch('/buildings/' + id, { credentials: 'include' });
          if (!r.ok) continue;
          const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
          const opts = Array.from(doc.querySelectorAll('select[name="education_select"] option, input[name="education_select"]'));
          for (const o of opts) {
            const parts = String(o.value || '').split(':');
            if (parts.length < 2 || !/^\d+$/.test(parts[1])) continue;
            const label = o.tagName === 'OPTION' ? o.textContent : ((o.closest('label') || o.parentElement || {}).textContent || '');
            if ((key && parts[0] === key) || (!key && name && normName(label).includes(normName(name)))) {
              pageEduId = parts[1]; fetchSchoolId = id;
              lastEdu = null; checkEduChange();
              return;
            }
          }
        } catch (e) { console.warn('[Ausbildungs-Filter] Schule ' + id + ':', e.message); }
      }
    })();
  }

  function headings() { return Array.from(document.querySelectorAll('.personal-select-heading[building_id]')); }

  /* ------------------------------------------------------------------ *
   * Zahlen je Wache
   * ------------------------------------------------------------------ */
  // cache[edu.raw][buildingId] = { done, inEdu }
  const cache = {};
  let apiStaff = null;        // building_id -> personal_count aus /api/buildings
  let apiStaffLoading = null;

  function parseCounts(text) {
    const t = String(text || '');
    const d = t.match(/(\d+)\s*ausgebildete?\s*Person/i);
    const i = t.match(/(\d+)\s*in\s*Ausbildung/i);
    let done = d ? parseInt(d[1], 10) : null;
    let inEdu = i ? parseInt(i[1], 10) : null;
    // Ersatz: nur Zahlen in grünen/blauen Labels
    if (done === null) { const m = t.match(/label-success[^>]*>\s*(\d+)/); if (m) done = parseInt(m[1], 10); }
    if (inEdu === null) { const m = t.match(/label-info[^>]*>\s*(\d+)/); if (m) inEdu = parseInt(m[1], 10); }
    return { done, inEdu };
  }

  function staffOf(h) {
    const right = h.querySelector('.pull-right') || h;
    const m = (right.textContent || '').match(/([\d.]+)\s*Angestellte/);
    if (m) return num(m[1]);
    const id = h.getAttribute('building_id');
    if (apiStaff && apiStaff[id] !== undefined) return apiStaff[id];
    return NaN;
  }

  // Gemeinsame Datenbasis der Skriptzentrale nutzen (lädt Wachen/Fahrzeuge nur einmal für alle Module), sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  function ensureApiStaff() {
    if (apiStaff || apiStaffLoading) return;
    apiStaffLoading = lssJson('/api/buildings')
      .then((list) => {
        apiStaff = {};
        (Array.isArray(list) ? list : []).forEach((b) => { apiStaff[String(b.id)] = b.personal_count; });
        refresh();
      })
      .catch((e) => console.warn('[Ausbildungs-Filter] /api/buildings:', e));
  }

  // Zahlen, die das Spiel selbst schon in den Wachen-Kopf geschrieben hat
  function readGameCounts(h, edu) {
    const id = h.getAttribute('building_id');
    const span = h.querySelector('.personal-select-heading-building') || document.getElementById('personal-select-heading-building-' + id);
    if (!span) return;
    const t = span.textContent || '';
    if (!t.trim() || /Lade/i.test(t)) return;
    const c = parseCounts(span.innerHTML + ' ' + t);
    if (c.done === null && c.inEdu === null) return;
    (cache[edu.raw] = cache[edu.raw] || {})[id] = { done: c.done || 0, inEdu: c.inEdu || 0 };
  }

  /* ---------- fehlende Zahlen nur für sichtbare Wachen nachladen (nur lesen) ---------- */
  // Eine Anfrage nach der anderen, mit Pause, nur für Wachen, die gerade im Bild sind und für die es
  // weder Zahlen vom Spiel noch aus der Personal-Übersicht gibt. So wie das Spiel selbst beim Scrollen lädt.
  const PAUSE_MS = 400;
  let gen = 0;
  const queue = [];
  let running = false;
  const failed = {};
  const inflight = new Set();

  function knownFor(edu, id) {
    return !!((cache[edu.raw] && cache[edu.raw][id]) || fromPU(id, trainingFor(edu)));
  }
  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
  }
  function startFetchAll(edu) {
    gen++;
    queue.length = 0;
    if (!S.fetchVisible || !fetchSchoolId || !edu || !edu.id) return;
    const myGen = gen;
    headings().forEach((h) => {
      const id = h.getAttribute('building_id');
      if (knownFor(edu, id) || failed[id] || inflight.has(id) || !inView(h)) return;
      queue.push({ id, edu, gen: myGen });
    });
    pump();
  }

  function pump() {
    if (running) return;
    let job;
    while ((job = queue.shift()) && (job.gen !== gen || knownFor(job.edu, job.id))) { /* überspringen */ }
    if (!job) return;
    running = true;
    inflight.add(job.id);
    fetch('/buildings/' + fetchSchoolId + '/schoolingEducationCheck?education=' + encodeURIComponent(job.edu.id) + '&only_building_id=' + encodeURIComponent(job.id), { credentials: 'include' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((text) => {
        const c = parseCounts(text);
        (cache[job.edu.raw] = cache[job.edu.raw] || {})[job.id] = { done: c.done || 0, inEdu: c.inEdu || 0, unsure: c.done === null && c.inEdu === null };
      })
      .catch((e) => { failed[job.id] = true; console.warn('[Ausbildungs-Filter] Wache ' + job.id + ':', e.message); })
      .finally(() => { inflight.delete(job.id); scheduleRefresh(); setTimeout(() => { running = false; if (queue.length) pump(); else onScroll(); }, PAUSE_MS); });
  }

  let scrollTimer = null;
  function onScroll() {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrollTimer = null; startFetchAll(currentEdu()); }, 300);
  }

  /* ------------------------------------------------------------------ *
   * Anzeigen / Ausblenden
   * ------------------------------------------------------------------ */
  let stats = { total: 0, hidden: 0, known: 0, open: 0 };

  function badgeFor(h) {
    let b = h.querySelector('.lwf-badge');
    if (!b) {
      b = document.createElement('span');
      b.className = 'lwf-badge label';
      const right = h.querySelector('.pull-right');
      if (right) right.prepend(b, ' '); else h.append(' ', b);
    }
    return b;
  }

  function refresh() {
    const edu = currentEdu();
    const list = headings();
    stats = { total: list.length, hidden: 0, known: 0, open: 0, pu: 0, puT: 0 };
    let needApi = false;
    list.forEach((h) => {
      const panel = h.closest('.panel') || h.parentElement;
      const id = h.getAttribute('building_id');
      if (!edu) { setHidden(panel, false); const b = h.querySelector('.lwf-badge'); if (b) b.remove(); return; }
      readGameCounts(h, edu);
      const c = (cache[edu.raw] && cache[edu.raw][id]) || fromPU(id, trainingFor(edu));
      const staff = staffOf(h);
      if (isNaN(staff)) needApi = true;
      const b = badgeFor(h);
      if (!c || isNaN(staff)) {
        b.className = 'lwf-badge label lwf-wait';
        b.textContent = failed[id] ? 'Zahl fehlt' : '…';
        b.title = 'Ausbildungs-Filter: noch keine Zahlen. Sie kommen, sobald die Wache im Bild ist, oder nach einem Abruf in der Personal-Übersicht.';
        setHidden(panel, false);
        return;
      }
      stats.known++;
      if (c.pu) { stats.pu++; if (!stats.puT || c.t < stats.puT) stats.puT = c.t; }
      const trained = c.done + (S.countInEdu ? c.inEdu : 0);
      const tr = needActive(edu) ? trainingFor(edu) : null;
      const want = tr ? Math.min(staff, needFor(id, tr)) : staff;
      const picked = panel ? panel.querySelectorAll('.schooling_checkbox:checked').length : 0;
      const open = Math.max(0, want - trained);
      stats.open += Math.max(0, open - picked);
      if (tr) {
        b.textContent = want === 0 ? 'nicht benötigt' : open > 0 ? 'noch ' + open + ' benötigt' + (picked ? ' (' + picked + ' gewählt)' : '') : 'Bedarf gedeckt';
      } else {
        b.textContent = open > 0 ? 'noch ' + open + ' offen' + (picked ? ' (' + picked + ' gewählt)' : '') : (staff === 0 ? 'kein Personal' : 'alle ausgebildet');
      }
      if (picked && picked >= open && open > 0) b.textContent = open + ' benötigt, ' + picked + ' gewählt ✓';
      b.title = 'Ausbildungs-Filter: ' + staff + ' Angestellte, ' + c.done + ' ausgebildet, ' + c.inEdu + ' in Ausbildung' +
        (tr ? ', Bedarf laut Personal-Übersicht: ' + needFor(id, tr) : '') + (c.unsure ? ' (Antwort des Spiels nicht erkannt, als 0 gezählt)' : '') +
        (c.pu ? '. Zahlen aus der Personal-Übersicht, Stand ' + (c.t ? new Date(c.t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'unbekannt') + ' (laufende Lehrgänge darin nicht mitgezählt)' : '');
      b.className = 'lwf-badge label ' + (open > 0 ? (open < 10 ? 'lwf-few' : 'lwf-many') : 'lwf-none');
      let hide = S.enabled && (staff === 0 ? S.hideEmpty : open < (tr ? 1 : Math.max(1, S.minOpen)));
      // nie ausblenden, wenn dort schon jemand angehakt ist
      if (hide && panel && panel.querySelector('.schooling_checkbox:checked')) hide = false;
      if (hide) stats.hidden++;
      setHidden(panel, hide);
    });
    if (needApi) ensureApiStaff();
    renderStatus(edu);
    // durch Ausblenden rücken neue Wachen ins Bild: deren Zahlen ebenfalls holen
    if (edu && S.fetchVisible && !running && stats.known < stats.total) onScroll();
  }

  function setHidden(panel, hide) {
    if (!panel) return;
    panel.classList.toggle('lwf-hidden', !!hide && !S.showHidden);
    panel.classList.toggle('lwf-dim', !!hide && S.showHidden);
  }

  let refreshTimer = null;
  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => { refreshTimer = null; refresh(); }, 150);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--ok:#6fcf73;--warn:#f0b44c;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--ok:#2a7d2a;--warn:#a86200;--btn:#f0f0f0';
  const css = `
  .lwf-theme{${VARS}}
  .lwf-theme.light{${VARS_LIGHT}}
  #lwf-panel{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin:10px 0;font-size:13px}
  #lwf-panel .lwf-row{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}
  #lwf-panel label{font-weight:normal;margin:0;display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--fg)}
  #lwf-panel input[type=number],#lwf-panel select{background:var(--in-bg);color:var(--in-fg);border:1px solid var(--in-line);border-radius:4px;padding:1px 4px}
  #lwf-panel input[type=number]{width:52px}
  #lwf-panel .lwf-title{font-weight:bold}
  #lwf-panel .lwf-status{color:var(--fg2);margin-top:6px}
  #lwf-panel .lwf-status b{color:var(--fg)}
  #lwf-panel button{background:var(--btn);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 8px;font-size:12px}
  #lwf-panel .lwf-ver{color:var(--fg2);font-size:11px;margin-left:auto}
  .panel.lwf-hidden{display:none !important}
  .panel.lwf-dim{opacity:.35}
  .lwf-badge{margin-right:4px}
  .lwf-badge.lwf-wait{background:#6c757d}
  .lwf-badge.lwf-few{background:#d58512}
  .lwf-badge.lwf-many{background:#2f7ab8}
  .lwf-badge.lwf-none{background:#3d8b3d}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  function themeClass() { return 'lwf-theme' + (S.theme === 'light' ? ' light' : ''); }

  let panelEl = null;
  function buildPanel() {
    if (panelEl && document.contains(panelEl)) return;
    const anchor = document.getElementById('accordion');
    if (!anchor) return;
    panelEl = document.createElement('div');
    panelEl.id = 'lwf-panel';
    panelEl.className = themeClass();
    panelEl.innerHTML = `
      <div class="lwf-row">
        <span class="lwf-title">Ausbildungs-Filter</span>
        <label><input type="checkbox" data-k="enabled"> Fertige Wachen ausblenden</label>
        <label><input type="checkbox" data-k="countInEdu"> „in Ausbildung“ zählt als fertig</label>
        <label>Ausblenden unter <input type="number" min="1" max="999" data-k="minOpen"> offenen</label>
        <label><input type="checkbox" data-k="hideEmpty"> Wachen ohne Personal ausblenden</label>
        <label title="Nutzt die in der Personal-Übersicht abgerufenen Ausbildungen je Wache, ohne neue Anfragen"><input type="checkbox" data-k="usePU"> Zahlen aus Personal-Übersicht</label>
        <label title="Für sichtbare Wachen ohne Zahlen einzeln beim Spiel nachfragen, wie das Spiel beim Scrollen"><input type="checkbox" data-k="fetchVisible"> Sichtbare Wachen nachladen</label>
        <label><input type="checkbox" data-k="showHidden"> Ausgeblendete nur abdunkeln</label>
        <label title="Nur so viele Leute je Wache ausbilden, wie Fahrzeuge und Sollwerte der Personal-Übersicht brauchen"><input type="checkbox" data-k="useNeed"> Bedarf aus Personal-Übersicht</label>
        <label>Darstellung <select data-k="theme"><option value="dark">Dunkel</option><option value="light">Hell</option></select></label>
        <span class="lwf-ver">v${VERSION}</span>
      </div>
      <div class="lwf-status"></div>`;
    panelEl.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k];
      el.addEventListener('change', () => {
        if (el.type === 'checkbox') S[k] = el.checked;
        else if (el.type === 'number') S[k] = Math.max(1, parseInt(el.value, 10) || 1);
        else S[k] = el.value;
        saveSettings();
        panelEl.className = themeClass();
        if (k === 'fetchVisible' || k === 'usePU') startFetchAll(currentEdu());
        refresh();
      });
    });
    const h3 = anchor.previousElementSibling && anchor.previousElementSibling.tagName === 'H3' ? anchor.previousElementSibling : null;
    (h3 || anchor).before(panelEl);
  }

  function renderStatus(edu) {
    if (!panelEl) return;
    const st = panelEl.querySelector('.lwf-status');
    if (!edu) { st.textContent = form ? 'Wähle oben eine Ausbildung, dann werden die fertigen Wachen ausgeblendet.' : 'Der Lehrgang dieser Seite wurde nicht erkannt. Bitte die Export-Konsole ausführen und mir die Datei schicken.'; return; }
    const loading = stats.known < stats.total;
    st.innerHTML = '';
    const add = (t, bold) => { const e = document.createElement(bold ? 'b' : 'span'); e.textContent = t; st.append(e); };
    const tr0 = trainingFor(edu);
    if (edu.name || tr0) { add(tr0 && edu.fixed ? tr0 : edu.name, true); add(': '); }
    if (S.useNeed) {
      const tr = trainingFor(edu);
      if (tr) add('[Bedarf „' + tr + '“ aus der Personal-Übersicht, Stand ' + new Date(NEED.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + '] ');
      else add(NEED ? '[kein Bedarf zu diesem Lehrgang bekannt, es zählt das ganze Personal] ' : '[Personal-Übersicht noch nicht geöffnet, es zählt das ganze Personal] ');
    }
    add(String(stats.hidden), true); add(' von ' + stats.total + ' Wachen ausgeblendet, zusammen '); add(String(stats.open), true); add(needActive(edu) ? ' Personen noch benötigt' : ' Personen noch offen');
    if (loading) {
      add(' (' + stats.known + ' von ' + stats.total + ' Wachen bekannt, der Rest lädt, wenn du hinscrollst)');
    }
    if (stats.pu) add('. ' + stats.pu + ' Wachen nach Daten der Personal-Übersicht' + (stats.puT ? ' (ältester Stand ' + new Date(stats.puT).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ')' : ''));
    else if (S.usePU && !PU && loading) add('. Tipp: Ruf in der Personal-Übersicht einmal alle Wachen ab, dann sind die Zahlen hier sofort da');
    add('. ');
    if (Object.keys(failed).length) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Fehlende erneut laden';
      btn.addEventListener('click', () => { Object.keys(failed).forEach((k) => delete failed[k]); startFetchAll(currentEdu()); refresh(); });
      st.append(btn);
    }
  }

  /* ------------------------------------------------------------------ *
   * Start und Beobachtung
   * ------------------------------------------------------------------ */
  let lastEdu = null;
  function checkEduChange() {
    const edu = currentEdu();
    const raw = edu ? edu.raw : null;
    if (raw === lastEdu) return false;
    lastEdu = raw;
    Object.keys(failed).forEach((k) => delete failed[k]);
    startFetchAll(edu);
    refresh();
    return true;
  }

  let knownCount = 0;
  function onDomChange() {
    if (!document.getElementById('accordion') && !headings().length) return;
    buildPanel();
    const n = headings().length;
    if (n !== knownCount) { knownCount = n; startFetchAll(currentEdu()); }
    scheduleRefresh();
  }

  if (!form && !document.querySelector('.personal-select-heading')) {
    // Seite ist keine Ausbildungsseite (z. B. normale Wache). Später nachgeladene Inhalte trotzdem beachten.
    const mo0 = new MutationObserver(() => {
      if (document.querySelector('.personal-select-heading')) { mo0.disconnect(); init(); }
    });
    mo0.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => mo0.disconnect(), 30000);
    return;
  }
  init();

  function init() {
    buildPanel();
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t && t.name === 'education_select') setTimeout(checkEduChange, 50);
      if (t && t.classList && t.classList.contains('schooling_checkbox')) scheduleRefresh();
    }, true);
    document.addEventListener('ausbildungs-mausschoner:buildings-appended', onDomChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    // Zahlen, die das Spiel nachlädt, und neue Wachen-Panels beobachten
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        const n = m.target;
        if (n && n.closest && (n.closest('#lwf-panel') || n.closest('.lwf-badge'))) continue;
        onDomChange();
        return;
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    // falls ein anderes Script die Ausbildung ohne change-Ereignis setzt
    setInterval(checkEduChange, 1000);
    checkEduChange();
    lookupSchoolForCourse();
    refresh();
    console.log('[Ausbildungs-Filter] v' + VERSION + ' aktiv (Schule ' + (fetchSchoolId || '?') + ', Lehrgang ' + JSON.stringify(currentEdu()) + ')');
  }
})();
