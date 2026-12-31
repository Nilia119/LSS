// ==UserScript==
// @name         LSS Einsatzliste
// @namespace    lss-einsatzliste
// @version      0.5.6
// @description  Ergänzt die Einsatzliste: Restzeiten für Einsätze, Patienten und Pumparbeiten, Credits, Zahl der Patienten, Einsätze anheften, einklappen und mit einem Klick im Verband freigeben.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssEinsatzliste.v1';
  const LSZ_OPTIONS = [
    { "k": "time", "t": "bool", "d": true, "l": "Restzeit des Einsatzes", "s": "Restzeiten" },
    { "k": "patTime", "t": "bool", "d": true, "l": "Restzeit je Patient" },
    { "k": "pumpTime", "t": "bool", "d": true, "l": "Restzeit beim Abpumpen" },
    { "k": "compact", "t": "bool", "d": true, "l": "Patienten platzsparend anzeigen", "s": "Patienten" },
    { "k": "patMax", "t": "num", "d": 20, "m": 20, "l": "Einzeln anzeigen bis zu so vielen Patienten, darüber zusammengefasst", "h": "Höchstens 20. Bei größeren Einsätzen werden die Patienten nachgeladen, sobald der Einsatz zu sehen ist." },
    { "k": "needSum", "t": "bool", "d": true, "l": "Bedarf aller Patienten als Summe darunter anzeigen (z. B. 9x LNA, 1x RTW)" },
    { "k": "credits", "t": "bool", "d": true, "l": "Credits im Durchschnitt", "s": "Angaben" },
    { "k": "patients", "t": "bool", "d": true, "l": "Zahl der Patienten" },
    { "k": "prisoners", "t": "bool", "d": false, "l": "Zahl der Gefangenen" },
    { "k": "event", "t": "bool", "d": true, "l": "Zeitlich begrenzte Einsätze mit einem Symbol kennzeichnen" },
    { "k": "alarm", "t": "bool", "d": true, "l": "Alarm-Knopf breit und grün", "s": "Knöpfe" },
    { "k": "pin", "t": "bool", "d": true, "l": "Einsätze anheften (stehen dann oben in ihrer Liste)" },
    { "k": "fold", "t": "bool", "d": true, "l": "Einsätze einklappen" },
    { "k": "share", "t": "bool", "d": true, "l": "Eigene Einsätze im Verband freigeben" },
    { "k": "shareGuard", "t": "bool", "d": true, "l": "Freigabe auch bei Sicherheitswachen" },
    { "k": "shareMin", "t": "num", "d": 10000, "l": "Freigabe erst ab so vielen Credits" }
  ];
  if (window.__lssEinsatzliste || window.top !== window || location.pathname !== '/') return;
  const outer = document.getElementById('missions_outer');
  if (!outer) return;
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const $ = window.jQuery;
  const num = new Intl.NumberFormat('de-DE');
  // Welche Einsätze angeheftet und eingeklappt sind, gehört nicht zu den Einstellungen
  const MARKS_KEY = 'lssEinsatzliste.marken';
  let marks = { pin: [], fold: [] };
  try { const m = JSON.parse(localStorage.getItem(MARKS_KEY)); if (m && Array.isArray(m.pin) && Array.isArray(m.fold)) marks = m; } catch (e) { /* leer starten */ }
  const saveMarks = () => { try { localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); } catch (e) { /* gilt dann bis zum Neuladen */ } };

  const style = document.createElement('style');
  style.textContent = `
  [id^=mission_list]:has(>.lel-pin){display:flex;flex-direction:column}
  [id^=mission_list]>.lel-pin{order:-1}
  .lel-btns{display:inline-flex;gap:2px}
  .lel-info>span:empty{display:none}
  .lel-pin .lel-b-pin{color:#e0a100}
  .lel-fold .panel-body{display:none}
  .missionSideBarEntry .panel-heading{display:flow-root}
  .lel-info{float:right;margin-left:8px;font-size:12px;opacity:.9;display:inline-flex;gap:8px;font-variant-numeric:tabular-nums;align-items:center}
  /* Credits zwischen Symbol und Balken: feste Breite, damit alle Balken gleich beginnen */
  .missionSideBarEntry .row:has(>.lel-col){display:flex}
  .missionSideBarEntry .row:has(>.lel-col)::before,.missionSideBarEntry .row:has(>.lel-col)::after{display:none}
  .missionSideBarEntry .lel-col{flex:none;width:auto;display:flex;align-items:flex-start;gap:4px;padding-right:0}
  .missionSideBarEntry .lel-col+.col-xs-11{flex:1;min-width:0;width:auto;padding-left:8px}
  .lel-cr{min-width:50px;font-size:12px;line-height:20px;font-weight:700;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
  .lel-pat{background:#c9302c;color:#fff;border-radius:9px;padding:1px 8px;font-weight:700;line-height:16px;opacity:1}
  .lel-pat .glyphicon{margin-right:5px;top:2px}
  .lel-pat[hidden]{display:none}
  /* Restzeit links im Balken, dunkel hinterlegt: lesbar auf Rot, Gelb und dem leeren Teil */
  .mission_progress:has(>.lel-time){position:relative}
  .lel-time{position:absolute;left:3px;top:50%;transform:translateY(-50%);z-index:2;background:rgba(0,0,0,.78);color:#ffd84d;border-radius:3px;padding:0 6px;font-size:12px;line-height:16px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
  .lel-box{display:inline-block;background:rgba(0,0,0,.78);color:#ffd84d;border-radius:3px;padding:0 6px;margin:0 0 2px 4px;font-size:12px;line-height:16px;font-weight:700;font-variant-numeric:tabular-nums}
  .lel-time:empty{display:none}
  .lel-sum>[id^=patient_]{display:none!important}
  .lel-compact [id^=mission_patients_]{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:0 12px;margin:0}
  .lel-compact [id^=mission_patients_]::before,.lel-compact [id^=mission_patients_]::after{display:none}
  .lel-compact [id^=mission_patients_]>div{width:auto;max-width:none!important;padding:0;display:flex;flex-wrap:wrap;align-items:center;column-gap:5px;line-height:16px}
  .lel-compact [id^=mission_patients_]>.col-md-12{grid-column:1/-1;font-size:14px;line-height:22px}
  /* Einzelner Patient: Name, Bedarf (gekürzt, wenn es eng wird) und Restzeit in einer Zeile, darunter der Balken */
  .lel-compact [id^=mission_patients_]>[id^=patient_]{display:grid;grid-template-columns:auto minmax(0,1fr) auto;white-space:nowrap}
  .lel-compact .patient_progress{grid-area:2/1/3/-1;margin:0 0 3px}
  .lel-compact .lel-ptime{grid-area:1/3;float:none}
  .lel-compact [id^=patients_missing_]{grid-area:1/2;justify-self:start;max-width:100%;overflow:hidden;text-overflow:ellipsis}
  .lel-compact [id^=mission_patients_] .alert{margin:1px 0;padding:0 5px;font-size:11px;line-height:14px;font-weight:700;border-radius:3px}
  .lel-compact [id^=mission_patients_]>.col-md-12 .alert{flex:0 0 100%;margin:0 0 3px;padding:3px 8px;font-size:15px;line-height:20px}
  .lel-ptime{float:right;font-variant-numeric:tabular-nums;opacity:.85}` + (S.alarm ? `
  #missions_outer .mission-alarm-button{background:#2e9e3f linear-gradient(#45b858,#17641f);border-color:#252525;color:#fff;font-size:12px;font-weight:700;line-height:1.5;padding:1px 17px;vertical-align:middle;text-shadow:none}
  #missions_outer .mission-alarm-button:hover,#missions_outer .mission-alarm-button:focus{background:#37b54a linear-gradient(#52cc66,#1d7a28);color:#fff}` : '');
  document.head.append(style);

  function el(tag, cls, text, title) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (title) e.title = title;
    return e;
  }
  const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function left(ms) {
    let s = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    const p = (n) => String(n).padStart(2, '0');
    return h ? h + ':' + p(m) + ':' + p(s) : m + ':' + p(s);
  }

  /* ---------- Endzeiten ----------
   * Das Spiel übergibt sie beim Anlegen und Aktualisieren an missionMarkerAdd bzw. patientMarkerAdd.
   * Was schon vor diesem Skript auf der Seite stand, kommt aus dem Startskript der Seite.
   */
  const ends = {}, pumps = {}, pats = {};
  /* Fehlen Fahrzeuge, läuft der Balken nur bis zu einem Zwischenstand (tv, meist 60 %) und bleibt dort stehen. date_end ist
   * dann nur die Zeit bis zum Stopp. Das Tempo in Sekunden je Prozent wird deshalb gemessen, solange der Balken läuft,
   * und je Einsatzart gemerkt. Daraus ergibt sich die gesamte Restzeit. */
  const TEMPO_KEY = 'lssEinsatzliste.tempo';
  const runs = {}, ownTempo = {};
  let tempo = {};
  try { tempo = JSON.parse(localStorage.getItem(TEMPO_KEY)) || {}; } catch (e) { /* leer starten */ }
  function readRun(e) {
    const live = +e.live_current_value, tv = +e.tv || 0, sec = e.date_end - e.date_now;
    runs[e.id] = { live, tv, type: e.mtid, miss: !!e.missing_text };
    if (!(e.date_now && sec > 0 && live - tv >= 10)) return;   // auf kurzer Strecke wäre die Messung zu ungenau
    const v = Math.round(sec / (live - tv) * 100) / 100;
    ownTempo[e.id] = v;
    if (Math.abs((tempo[e.mtid] || 0) - v) > v * 0.02) {
      tempo[e.mtid] = v;
      try { localStorage.setItem(TEMPO_KEY, JSON.stringify(tempo)); } catch (err) { /* gilt dann bis zum Neuladen */ }
    }
  }
  function missionTime(id, t) {
    const m = runs[id], end = ends[id], runsNow = end > t;
    if (!m || !m.tv) return runsNow ? left(end - t) : '';
    const v = ownTempo[id] || tempo[m.type];
    if (runsNow) return v ? '~' + left(end - t + m.tv * v * 1000) : left(end - t);
    if (!m.miss) return '';
    return '⏸' + (v ? ' ~' + left((end ? m.tv : m.live) * v * 1000) : ' wartet');
  }
  const shift = (e) => (e.date_now ? Date.now() / 1000 - e.date_now : 0);   // Uhr des Browsers geht evtl. anders
  function readMission(e, diff) {
    if (!e || !e.id) return;
    const d = diff == null ? shift(e) : diff;
    readRun(e);
    if (e.date_end > 0) ends[e.id] = (e.date_end + d) * 1000; else delete ends[e.id];
    if (e.pumping_date_end > 0) pumps[e.id] = (e.pumping_date_end + d) * 1000; else delete pumps[e.id];
  }
  function readPatient(p) {
    if (!p || !p.id) return;
    const run = p.miliseconds_by_percent > 0 && p.live_current_value > p.target_percent;
    if (run) pats[p.id] = Date.now() + (p.live_current_value - p.target_percent) * p.miliseconds_by_percent;
    else delete pats[p.id];
  }
  // Objekt ab Position i ausschneiden (Klammern zählen, Zeichenketten überspringen)
  function objectAt(t, i) {
    let depth = 0, str = false;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
      if (c === '"') str = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return t.slice(i, j + 1);
    }
    return null;
  }
  function readPage() {
    const age = performance.now();   // so lange ist die Seite schon offen
    for (const s of document.scripts) {
      if (s.src) continue;
      const t = s.textContent;
      if (!t.includes('missionMarkerAddSingle(')) continue;
      for (const m of t.matchAll(/missionMarkerAddSingle\(\s*(?=\{)/g)) {
        try {
          const e = JSON.parse(objectAt(t, m.index + m[0].length));
          readMission(e, e.date_now ? (Date.now() - age) / 1000 - e.date_now : 0);
        } catch (err) { /* anderes Format: dann ohne Restzeit bis zur nächsten Aktualisierung */ }
      }
    }
    /* global patient_timers */
    try { patient_timers.forEach((x) => readPatient(x.params)); } catch (e) { /* gibt es nicht */ }
  }
  function wrap(name, fn, before) {
    const old = window[name];
    if (typeof old !== 'function') return;
    window[name] = function (e) {
      if (before) try { before(e); } catch (err) { console.warn('[Einsatzliste]', err); }
      const r = old.apply(this, arguments);
      try { fn(e); } catch (err) { console.warn('[Einsatzliste]', err); }
      return r;
    };
  }

  /* ---------- Einträge ergänzen ---------- */
  let seasonal = {};
  function symbol(iso) {   // Jahreszeit am Startdatum erkennen
    const d = new Date(iso), m = d.getMonth() + 1;
    if (m === 12) return d.getDate() >= 26 ? '🎆' : '🎄';
    return { 1: '❄️', 2: '💐', 3: '🐣', 4: '🐣', 5: '🌷', 6: '☀️', 7: '☀️', 8: '☀️', 9: '🍁', 10: '🎃', 11: '🍁' }[m];
  }
  const sortable = (e) => {
    let d = $ ? $(e).data('sortable-by') : null;   // das Spiel aktualisiert nur diesen Wert, nicht das Attribut
    if (typeof d === 'string' || !d) { try { d = JSON.parse(d || e.getAttribute('data-sortable-by')); } catch (err) { d = {}; } }
    return d || {};
  };
  const now0 = (v) => (Array.isArray(v) ? v : [v || 0, v || 0]).map((n) => +n || 0);

  function toggle(kind, id, on) {
    marks[kind] = marks[kind].filter((x) => x !== id);
    if (on) marks[kind].push(id);
    saveMarks();
  }
  function share(id, btn) {
    btn.disabled = true;
    fetch('/missions/' + id + '/alliance', { credentials: 'include' }).then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      btn.remove();
      const p = document.getElementById('mission_panel_' + id);
      if (p) p.classList.add('panel-success');
    }).catch((e) => { btn.disabled = false; btn.title = 'Freigeben hat nicht geklappt (' + e.message + '). Nochmal klicken.'; btn.classList.add('btn-danger'); });
  }
  function canShare(e, d) {
    if (!S.share || !window.alliance_id) return false;
    const list = e.parentElement && e.parentElement.id;
    if (list !== 'mission_list' && !(S.shareGuard && list === 'mission_list_sicherheitswache')) return false;
    const p = document.getElementById('mission_panel_' + e.getAttribute('mission_id'));
    return !!p && !p.classList.contains('panel-success') && (d.average_credits || 0) >= (+S.shareMin || 0);
  }

  /* ---------- Größere Einsätze bis 20 Patienten ----------
   * Dafür schickt das Spiel der Liste nur Summen. Die einzelnen Patienten stehen im Einsatz selbst: Er wird geladen,
   * sobald er in der Liste zu sehen ist und sich etwas geändert hat, immer nur einer und jeder höchstens alle 15 Sekunden.
   * Gezeichnet wird mit patientMarkerAdd, so laufen die Balken wie bei kleinen Einsätzen.
   */
  const patMax = Math.min(20, +S.patMax >= 0 ? +S.patMax : 20);
  const lists = {}, want = new Set(), loadedAt = {};
  let mine = false, busy = false;
  const seen = new WeakSet();
  const eye = new IntersectionObserver((es) => es.forEach((x) => (x.isIntersecting ? seen.add(x.target) : seen.delete(x.target))));
  function clearOwn(box) {
    [...box.children].forEach((x) => { const m = /^patient_(\d+)$/.exec(x.id); if (m) { window.patientTimerDelete(+m[1]); delete pats[m[1]]; x.remove(); } });
    box.lelOwn = false;
  }
  function many(id, box) {
    const sum = document.getElementById('mission_patient_summary_' + id);
    if (!sum) return;   // das Spiel zeigt sie schon einzeln, oder es gibt keine
    const n = parseInt(sum.querySelector('strong').textContent.replace(/\D/g, ''), 10) || 0;
    if (!n || n > patMax) { if (box.lelOwn) clearOwn(box); delete lists[id]; want.delete(id); return; }
    if (!lists[id]) { want.add(id); return; }
    if (window.missionMarkerBulkAdd) { setTimeout(redo, 500); return; }
    clearOwn(box);
    mine = true;
    try { lists[id].forEach((p) => window.patientMarkerAdd(p)); } finally { mine = false; }
    box.lelOwn = true;
  }
  function loadNext() {
    if (busy || !want.size) return;
    const t = Date.now();
    const id = [...want].find((x) => {
      const e = document.getElementById('mission_' + x);
      if (!e) { want.delete(x); delete lists[x]; return false; }
      return seen.has(e) && !e.classList.contains('lel-fold') && t - (loadedAt[x] || 0) >= 15000;
    });
    if (!id) return;
    busy = true;
    want.delete(id);
    loadedAt[id] = t;
    fetch('/missions/' + id, { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((html) => {
      const list = [...html.matchAll(/patientBarColor\((\{.*?\})\);/g)].map((m) => JSON.parse(m[1]));
      const box = document.getElementById('mission_patients_' + id);
      const sum = document.getElementById('mission_patient_summary_' + id);
      if (!list.length || !box || (!sum && !box.lelOwn)) return;   // inzwischen erledigt oder vom Spiel einzeln angezeigt
      lists[id] = list;
      if (!sum) { const x = el('div'); x.id = 'mission_patient_summary_' + id; x.append(el('strong', '', String(list.length))); box.append(x); }
      patients(id);
    }).catch((e) => { want.add(id); loadedAt[id] = Date.now() + 45000; console.warn('[Einsatzliste]', e); }).finally(() => { busy = false; });
  }

  /* Patienten: ab einer einstellbaren Zahl zusammenfassen, Hinweise wie „Wir benötigen: NEF“ kürzen.
   * Das Spiel schreibt Texte bei jeder Änderung neu, danach läuft das hier wieder. */
  // Bedarf aller Patienten nach Fahrzeug: „30x OrgL, RTW“ zählt für beide. Fehlt, wenn die Zeile nichts Neues sagen würde.
  function needSum(id, box, single, group) {
    const all = {};
    let mixed = false;
    const add = (text, times) => {
      const parts = short(text).split(',').map((x) => x.trim()).filter(Boolean);
      if (parts.length > 1) mixed = true;
      parts.forEach((x) => { const m = /^(\d+)x?\s+(.+)$/.exec(x); const k = m ? m[2] : x; all[k] = (all[k] || 0) + times * (m ? +m[1] : 1); });
    };
    const sum = document.getElementById('mission_patient_summary_' + id);
    if (single.length) single.forEach((x) => { const a = x.querySelector('.alert'); if (a) add(a.textContent, 1); });
    else if (sum) sum.querySelectorAll('.alert').forEach((a) => { const m = /^\s*([\d.]+)x\s*(.*)$/s.exec(a.textContent); if (m) add(m[2], +m[1].replace(/\./g, '')); });
    const show = single.length && !group ? single.length > 1 : mixed;   // bei nur einem Patienten steht der Bedarf schon neben dem Namen
    const text = show ? Object.entries(all).sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1]).map(([k, n]) => num.format(n) + 'x\u00a0' + k).join(', ') : '';
    let x = box.querySelector(':scope>.lel-need');
    if (!text) { if (x) x.remove(); return; }
    if (!x) {
      x = el('div', 'col-md-12 lel-need');
      const a = el('div', 'alert alert-danger');
      a.append(el('span', '', 'Es fehlt: '), el('b'));
      x.append(a);
    }
    setText(x.querySelector('b'), text);
    if (box.lastElementChild !== x) box.append(x);
  }
  // Bedarf immer in dieser Reihenfolge, alles andere dahinter
  const ORDER = ['RTH', 'OrgL', 'LNA', 'NEF', 'RTW'];
  const rank = (x) => { const i = ORDER.indexOf(x.replace(/^\d+x?\s+/, '')); return i < 0 ? ORDER.length : i; };
  const short = (t) => t.replace(/Wir benötigen:\s*(.*)$/s, (m, list) => list.split(',').map((x) => x.trim()).filter(Boolean).sort((a, b) => rank(a) - rank(b)).join(', '));
  function patients(id) {
    const box = document.getElementById('mission_patients_' + id);
    if (!box) return;
    many(id, box);
    const single = [...box.children].filter((x) => /^patient_\d+$/.test(x.id));
    const group = single.length > patMax;
    let sum = box.querySelector(':scope>.lel-psum');
    box.classList.toggle('lel-sum', group);
    if (!group && sum) { sum.remove(); sum = null; }
    if (group) {
      const need = {};
      single.forEach((x) => { const m = x.querySelector('.alert'); const t = m && m.textContent.trim(); if (t) need[t] = (need[t] || 0) + 1; });
      const key = JSON.stringify([single.length, need]);
      if (!sum) { sum = el('div', 'col-md-12 lel-psum'); box.append(sum); }
      if (sum.lelKey !== key) {
        sum.lelKey = key;
        sum.replaceChildren(el('strong', '', single.length + (single.length === 1 ? ' Patient' : ' Patienten')), ...Object.entries(need).map(([t, n]) => el('div', 'alert alert-danger', n + 'x ' + t)));
      }
    }
    if (S.needSum) needSum(id, box, single, group);
    if (S.compact) box.querySelectorAll('.alert').forEach((a) => {
      const n = a.lastChild;
      if (n && n.nodeType === 3 && n.data.includes('Wir benötigen:')) { a.title = a.textContent; n.data = short(n.data); }
    });
  }

  function decorate(e) {
    const id = e.getAttribute('mission_id');
    const head = document.getElementById('mission_panel_heading_' + id);
    if (!id || !head) return;
    const d = sortable(e);
    if (!e.lel) {
      if (patMax > 5) eye.observe(e);
      const L = e.lel = {};
      const btns = el('span', 'lel-btns');
      if (S.pin) {
        L.pin = el('button', 'btn btn-default btn-xs lel-b-pin');
        L.pin.append(el('span', 'glyphicon glyphicon-pushpin'));
        L.pin.addEventListener('click', () => { toggle('pin', id, !marks.pin.includes(id)); decorate(e); });
        btns.append(L.pin);
      }
      if (S.fold) {
        L.fold = el('button', 'btn btn-default btn-xs');
        L.fold.append(el('span', 'glyphicon'));
        L.fold.addEventListener('click', () => { toggle('fold', id, !marks.fold.includes(id)); decorate(e); });
        btns.append(L.fold);
      }
      L.btns = btns;
      btns.querySelectorAll('button').forEach((b) => { b.type = 'button'; });
      L.info = el('span', 'lel-info');
      L.time = el('span', 'lel-time', '');
      L.pat = el('span', 'lel-pat', null, 'Patienten');
      L.patN = el('span');
      L.pat.append(el('span', 'glyphicon glyphicon-bed'), L.patN);
      L.pris = el('span', '', '', 'Gefangene');
      L.ev = el('span', '', '', 'Zeitlich begrenzter Einsatz');
      L.info.append(L.ev, L.pat, L.pris, btns);
      const bar = document.getElementById('mission_bar_outer_' + id);
      (bar || L.info).append(L.time);
      head.prepend(L.info);   // steht rechts oben, die Beschriftung bricht daneben um
      const col = e.querySelector('.panel-body .col-xs-1');
      if (S.credits && col) { L.cr = el('div', 'lel-cr', '', 'Credits im Durchschnitt'); col.classList.add('lel-col'); col.append(L.cr); }
    }
    const L = e.lel;
    if (L.pin) {
      const on = marks.pin.includes(id);
      e.classList.toggle('lel-pin', on);
      L.pin.title = on ? 'Nicht mehr anheften' : 'Oben anheften';
    }
    if (L.fold) {
      const on = marks.fold.includes(id);
      e.classList.toggle('lel-fold', on);
      L.fold.firstChild.className = 'glyphicon glyphicon-chevron-' + (on ? 'down' : 'up');
      L.fold.title = on ? 'Ausklappen' : 'Einklappen';
    }
    const may = canShare(e, d);
    if (may && !L.share) {
      const b = L.share = el('button', 'btn btn-primary btn-xs', null, 'Im Verband freigeben');
      b.type = 'button';
      b.append(el('span', 'glyphicon glyphicon-share-alt'));
      b.addEventListener('click', () => share(id, b));
      L.btns.prepend(b);   // vorn, damit Anheften und Einklappen immer an derselben Stelle stehen
    } else if (!may && L.share) { L.share.remove(); L.share = null; }
    if (L.cr) setText(L.cr, d.average_credits ? '~ ' + num.format(d.average_credits) : '');
    patients(id);
    const pat = now0(d.patients_count)[0], pris = now0(d.prisoners_count)[0];
    setText(L.patN, num.format(pat));
    L.pat.hidden = !(S.patients && pat);
    setText(L.pris, S.prisoners && pris ? '⛓ ' + num.format(pris) : '');
    setText(L.ev, S.event && seasonal[e.getAttribute('mission_type_id')] || '');
  }

  const entries = () => outer.querySelectorAll('.missionSideBarEntry');
  let queued = false;
  function redo() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; entries().forEach(decorate); });
  }

  /* ---------- Restzeiten jede Sekunde ---------- */
  function tick() {
    if (document.hidden) return;
    loadNext();
    const t = Date.now();
    if (S.time) entries().forEach((e) => {
      if (!e.lel) return;
      const id = e.getAttribute('mission_id'), text = missionTime(id, t);
      setText(e.lel.time, text);
      const m = runs[id];
      const tip = !text || !m || !m.tv ? 'Restzeit' : text[0] === '⏸' ? (text.includes('~') ? 'Steht, bis die fehlenden Fahrzeuge da sind. Danach noch so lange (geschätzt).' : 'Steht, bis die fehlenden Fahrzeuge da sind. Wie lange er dann noch dauert, ist bekannt, sobald ein Einsatz dieser Art einmal gelaufen ist.') : ends[id] > t ? 'Restzeit (geschätzt). Fehlen weiter Fahrzeuge, bleibt der Einsatz in ' + left(ends[id] - t) + ' stehen.' : '';
      if (e.lel.time.title !== tip) e.lel.time.title = tip;
    });
    if (S.patTime) for (const id of Object.keys(pats)) {
      const bar = document.getElementById('patient_bar_outer_' + id);
      if (!bar || pats[id] <= t) {
        delete pats[id];
        const old = document.getElementById('lel-p-' + id);
        if (old) old.remove();
        continue;
      }
      let x = document.getElementById('lel-p-' + id);
      if (!x) { x = el('span', 'lel-ptime', '', 'Restzeit des Patienten'); x.id = 'lel-p-' + id; bar.before(x); }
      setText(x, left(pats[id] - t));
    }
    if (S.pumpTime) for (const id of Object.keys(pumps)) {
      const box = document.getElementById('pumping_' + id);
      if (pumps[id] <= t) { delete pumps[id]; const old = document.getElementById('lel-w-' + id); if (old) old.remove(); continue; }
      if (!box) continue;
      let x = document.getElementById('lel-w-' + id);
      if (!x) { x = el('span', 'lel-box', '', 'Restzeit beim Abpumpen'); x.id = 'lel-w-' + id; const bar = document.getElementById('pumping_bar_outer_' + id); if (bar) bar.before(x); else box.append(x); }
      setText(x, left(pumps[id] - t));
    }
  }

  readPage();
  wrap('missionMarkerAdd', (e) => { readMission(e); redo(); });
  wrap('patientMarkerAdd', (p) => {
    readPatient(p);
    if (!pats[p.id]) { const old = document.getElementById('lel-p-' + p.id); if (old) old.remove(); }
    redo();
  }, (p) => {   // meldet das Spiel wieder einzelne Patienten, gelten nur noch die
    const box = !mine && document.getElementById('mission_patients_' + p.mission_id);
    if (box && box.lelOwn) { clearOwn(box); delete lists[p.mission_id]; want.delete(String(p.mission_id)); }
  });
  wrap('patientMarkerAddCombined', (e) => { if (lists[e.mission_id]) want.add(String(e.mission_id)); if (!window.missionMarkerBulkAdd) patients(String(e.mission_id)); redo(); });
  wrap('patientDelete', redo, (id) => { for (const k in lists) lists[k] = lists[k].filter((p) => +p.id !== +id); });
  if (S.compact) outer.classList.add('lel-compact');
  outer.querySelectorAll('[id^=mission_list]').forEach((l) => new MutationObserver(redo).observe(l, { childList: true }));
  redo();
  setInterval(tick, 1000);
  tick();

  // Marken erledigter Einsätze nach einer Weile vergessen
  setTimeout(() => {
    const ids = new Set([...entries()].map((e) => e.getAttribute('mission_id')));
    if (!ids.size) return;
    const keep = { pin: marks.pin.filter((x) => ids.has(x)), fold: marks.fold.filter((x) => ids.has(x)) };
    if (keep.pin.length !== marks.pin.length || keep.fold.length !== marks.fold.length) { marks = keep; saveMarks(); }
  }, 60 * 1000);

  // Zeitlich begrenzte Einsätze stehen in der Einsatzliste des Spiels mit Start- und Enddatum
  if (S.event) {
    // Diese Liste kostet den Server 5 bis 9 Sekunden: nur einmal am Tag holen, erst nach dem Start des Spiels, und nur die Daten merken
    const EVENT_KEY = 'lssEinsatzliste.event';
    let known = null;
    try { known = JSON.parse(localStorage.getItem(EVENT_KEY)); } catch (e) { known = null; }
    const use = (l) => { seasonal = {}; l.forEach(([id, from]) => { seasonal[id] = symbol(from); }); redo(); };
    const ok = known && Array.isArray(known.list) && known.list.every(Array.isArray);
    if (ok) use(known.list);
    if (!ok || !(Date.now() - known.at < 24 * 3600e3)) setTimeout(() => {
      const get = window.__lssData ? window.__lssData.get('/einsaetze.json', { maxAge: 60 * 60 * 1000 }) : fetch('/einsaetze.json').then((r) => r.json());
      get.then((list) => {
        const l = list.filter((m) => m.additional && m.additional.date_start && m.additional.date_end).map((m) => [m.base_mission_id, m.additional.date_start]);
        try { localStorage.setItem(EVENT_KEY, JSON.stringify({ at: Date.now(), list: l })); } catch (e) { /* dann beim nächsten Mal neu */ }
        use(l);
      }).catch(() => { /* dann ohne Symbole oder mit den gemerkten */ });
    }, ok ? 15000 : 3000);
  }
  window.__lssEinsatzliste = { kind: LSZ_KIND, ends, pats, pumps, runs, tempo };
})();
