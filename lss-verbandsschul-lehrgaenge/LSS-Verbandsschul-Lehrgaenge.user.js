// ==UserScript==
// @name         LSS Verbandsschul-Lehrgänge
// @namespace    lss-verbandsschul-lehrgaenge
// @version      0.4.0
// @description  Verbandsschulen fast wie eigene Schulen: Wachen und Personal schon beim Starten auswählen, nach dem Start öffnet sich der erste Lehrgang mit deiner Auswahl. Jeder Lehrgang wird weiter mit deinem eigenen Klick auf „Ausbilden“ belegt, der nächste öffnet sich mit den restlichen Leuten schon angehakt.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.4.0';

  /*
   * Ablauf im Spiel (Stand Dezember 2026):
   * - Verbandsschule (/buildings/ID): Formular mit Räumen, Lehrgang und Verbandsfreigabe, aber ohne Personal-Auswahl.
   *   Nach „Ausbilden“ legt das Spiel je Raum einen eigenen Verbandslehrgang an und springt zurück zur Schule.
   * - Jeder Lehrgang (/schoolings/ID) hat eine eigene Personal-Auswahl mit 10 Plätzen und ein eigenes Formular.
   *
   * Dieses Script:
   * 1. merkt sich beim Start an einer Verbandsschule den Lehrgang und öffnet danach den ersten neuen Lehrgang;
   * 2. erlaubt dort, Personal für alle zusammen gestarteten Lehrgänge auf einmal anzuhaken (Plätze werden addiert);
   * 3. beim Klick auf „Ausbilden“ schickt das Spiel wie immer genau diesen einen Lehrgang ab (nur so viele Leute,
   *    wie dort Platz haben). Danach öffnet das Script den nächsten Lehrgang und hakt die restlichen Leute wieder an;
   *    abschicken musst du jeden Lehrgang selbst.
   *
   * Regel des LSS-Teams (Forum, „Skript vs. Bot“): Scripts dürfen keine Massenaktionen mit vielen Serveranfragen
   * auslösen. Darum schickt dieses Script selbst nichts ab und lädt nur, was du sonst auch von Hand öffnen würdest:
   * die Lehrgangsliste (1 Abfrage) und die Personal-Listen der Wachen, deren Leute du angehakt hast.
   */

  if (window.__lssVerbandsLehrgaenge) return;
  window.__lssVerbandsLehrgaenge = VERSION;

  const STORE_KEY = 'lssVerbandsLehrgaenge.v1';
  const PENDING_SS = 'lssVerbandsLehrgaenge.start';   // gerade an einer Verbandsschule gestartet
  const QUEUE_SS = 'lssVerbandsLehrgaenge.queue';     // restliche Leute und Lehrgänge
  const PICK_LS = 'lssVerbandsLehrgaenge.auswahl';     // an der Verbandsschule angehakte Leute (localStorage)
  const PICK_MAX_AGE = 30 * 60 * 1000;
  const getPick = () => { try { const v = JSON.parse(localStorage.getItem(PICK_LS)); return v && Date.now() - v.at < PICK_MAX_AGE ? v : null; } catch (e) { return null; } };
  // Schrittweise: Plan für die noch offenen Leute (localStorage, übersteht Tabs und Neuladen)
  const PLAN_LS = 'lssVerbandsLehrgaenge.plan';
  const PLAN_MAX_AGE = 30 * 60 * 1000;
  const getPlan = () => { try { const v = JSON.parse(localStorage.getItem(PLAN_LS)); return v && Date.now() - v.at < PLAN_MAX_AGE ? v : null; } catch (e) { return null; } };
  const setPlan = (v) => { if (v == null) localStorage.removeItem(PLAN_LS); else localStorage.setItem(PLAN_LS, JSON.stringify(v)); };
  const setPick = (v) => { if (v == null) localStorage.removeItem(PICK_LS); else localStorage.setItem(PICK_LS, JSON.stringify(v)); };
  const DEFAULTS = {
    theme: 'dark',
    autoJump: true,      // nach dem Start an einer Verbandsschule direkt zur Personal-Auswahl
    autoNext: true,      // nach „Ausbilden“ den nächsten Lehrgang mit den restlichen Leuten öffnen
    sameStartOnly: true, // nur Lehrgänge vorauswählen, die zusammen mit diesem gestartet wurden
    oneByOne: true,      // Lehrgänge einzeln nacheinander öffnen und sofort füllen (Verband kann kaum dazwischen)
  };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    return Object.assign({}, DEFAULTS, s || {});
  }
  const S = loadSettings();
  function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  // Protokoll der letzten Schritte (zur Fehlersuche): localStorage['lssVerbandsLehrgaenge.protokoll']
  const LOG = (...a) => {
    console.log('[Verbandsschul-Lehrgänge]', ...a);
    try {
      const k = 'lssVerbandsLehrgaenge.protokoll';
      const list = JSON.parse(localStorage.getItem(k) || '[]');
      list.push(new Date().toLocaleTimeString('de-DE') + ' ' + location.pathname + (window.top !== window ? ' (Fenster)' : '') + ': ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
      localStorage.setItem(k, JSON.stringify(list.slice(-40)));
    } catch (e) { /* egal */ }
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Gemeinsame Datenbasis der Skriptzentrale nutzen, sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const getSession = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  const setSession = (k, v) => { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); };
  const fmtTime = (ms) => new Date(ms).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const SAME_START_MS = 5 * 60 * 1000;  // so dicht beieinander liegendes Ende gilt als „zusammen gestartet“
  const QUEUE_MAX_AGE = 10 * 60 * 1000; // so lange gilt eine angefangene Verteilung
  const freeOnPage = (root) => { const m = ((root || document.body).textContent || '').match(/noch\s+(\d+)\s+Pl(?:ä|a)tze?\s+frei/i); return m ? parseInt(m[1], 10) : NaN; };

  /* ------------------------------------------------------------------ *
   * Offene Verbandslehrgänge (eine Abfrage der Seite Verband → Lehrgänge)
   * ------------------------------------------------------------------ */
  async function openCourses() {
    const r = await fetch('/schoolings', { credentials: 'include' });
    if (!r.ok) throw new Error('/schoolings: HTTP ' + r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html');
    return Array.from(d.querySelectorAll('#schooling_opened_table tbody tr')).map((tr) => {
      const a = tr.querySelector('a[href^="/schoolings/"]');
      const tds = tr.querySelectorAll('td');
      const timer = tr.querySelector('[data-end-time]');
      const num = (td) => (td ? parseInt(td.getAttribute('sortvalue') || td.textContent, 10) : NaN);
      return {
        id: a ? (a.getAttribute('href').match(/\d+/) || [])[0] : null,
        title: a ? a.textContent.trim() : '',
        key: tr.getAttribute('data-education-key') || '',
        free: num(tds[1]),
        cost: num(tds[2]),
        end: timer ? parseInt(timer.getAttribute('data-end-time'), 10) : NaN,
        by: tds[4] ? tds[4].textContent.replace(/\s+/g, ' ').trim() : '',
      };
    }).filter((c) => c.id);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche (Farben wie die anderen Module)
   * ------------------------------------------------------------------ */
  const VARS = '--bg:#1e2126;--bg2:#262a30;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--ok:#6fcf73;--warn:#f0b44c;--err:#ff6b6b;--btn:#33383f';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--fg:#222;--fg2:#666;--line:#e1e1e1;--ok:#2a7d2a;--warn:#a86200;--err:#c0392b;--btn:#f0f0f0';
  const css = `
  .lvl-theme{${VARS}}
  .lvl-theme.light{${VARS_LIGHT}}
  .lvl-box{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin:10px 0;font-size:13px}
  .lvl-box .lvl-head{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}
  .lvl-box .lvl-title{font-weight:bold}
  .lvl-box .lvl-ver{color:var(--fg2);font-size:11px;margin-left:auto}
  .lvl-box label{font-weight:normal;margin:0;display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--fg)}
  .lvl-box select{background:var(--bg2);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 4px}
  .lvl-box .lvl-list{margin:6px 0 0;display:flex;flex-direction:column;gap:3px}
  .lvl-box .muted{color:var(--fg2)}
  .lvl-box .lvl-status{margin-top:6px;color:var(--fg2)}
  .lvl-box .lvl-status b{color:var(--fg)}
  .lvl-box .ok{color:var(--ok)} .lvl-box .warn{color:var(--warn)} .lvl-box .err{color:var(--err)}
  .lvl-box button{background:var(--btn);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:1px 8px;font-size:12px}
  .lvl-box .lvl-settings{margin-top:6px;padding-top:6px;border-top:1px solid var(--line)}
  `;
  function addStyle() {
    if (document.getElementById('lvl-style')) return;
    const st = document.createElement('style');
    st.id = 'lvl-style';
    st.textContent = css;
    document.head.append(st);
  }
  const themeClass = () => 'lvl-box lvl-theme' + (S.theme === 'light' ? ' light' : '');
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    (kids || []).forEach((k) => e.append(k));
    return e;
  }
  function settingsRow(onChange) {
    const chk = (k, label, title) => {
      const i = el('input', { type: 'checkbox' });
      i.checked = !!S[k];
      i.addEventListener('change', () => { S[k] = i.checked; saveSettings(); if (onChange) onChange(k); });
      return el('label', { title: title || '' }, [i, label]);
    };
    const theme = el('select', {}, [el('option', { value: 'dark', text: 'Dunkel' }), el('option', { value: 'light', text: 'Hell' })]);
    theme.value = S.theme;
    theme.addEventListener('change', () => { S.theme = theme.value; saveSettings(); document.querySelectorAll('.lvl-box').forEach((b) => { b.className = themeClass(); }); });
    return el('div', { class: 'lvl-head lvl-settings' }, [
      chk('oneByOne', 'Übrige Leute danach an der Schule weiter', 'Mehr Leute anhaken, als die gewählten Räume fassen: nach dem Füllen geht es zur Schule zurück, Lehrgang und übrige Leute sind dort wieder eingestellt'),
      chk('autoJump', 'Nach dem Start direkt zur Personal-Auswahl', 'Nach „Ausbilden“ an einer Verbandsschule wird der erste neue Lehrgang geöffnet'),
      chk('autoNext', 'Danach nächsten Lehrgang öffnen', 'Nach „Ausbilden“ den nächsten Lehrgang öffnen und die restlichen Leute dort anhaken'),
      chk('sameStartOnly', 'Nur zusammen gestartete Lehrgänge vorauswählen', 'Sonst werden alle offenen Verbandslehrgänge mit derselben Ausbildung vorausgewählt'),
      el('label', {}, ['Darstellung ', theme]),
    ]);
  }
  function banner(anchor, kids) {
    addStyle();
    const box = el('div', { class: themeClass() }, kids);
    if (anchor) anchor.before(box); else document.body.prepend(box);
    return box;
  }

  /* ------------------------------------------------------------------ *
   * 1) Verbandsschule: Start merken, danach zum ersten neuen Lehrgang
   * ------------------------------------------------------------------ */
  function initSchoolPage(schoolId) {
    const form = document.querySelector('form[action="/buildings/' + schoolId + '/education"]');
    // Eigene Schulen haben die Personal-Auswahl schon im Formular: dort nichts tun
    if (form && form.querySelector('.personal-select-heading')) return;

    const pending = getSession(PENDING_SS);
    if (pending && pending.school === schoolId) {
      setSession(PENDING_SS, null);
      if (Date.now() - pending.at < 3 * 60 * 1000 && !document.querySelector('.alert-danger')) { jumpToNewCourse(pending, form); return; }
    }
    let plan = getPlan();
    if (plan && (plan.school !== schoolId || plan.phase !== 'next' || !plan.people.length)) plan = null;
    if (!form || !form.querySelector('#education_select')) {
      if (plan) {
        banner(document.querySelector('h1'), [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'warn', text: 'Hier ist kein Raum mehr frei. ' + plan.people.length + ' Leute aus deiner Auswahl sind noch nicht zugewiesen.' })]);
        setPlan(null);
      }
      return;
    }

    const rooms = form.querySelector('#building_rooms_use');
    const anchor = rooms ? (rooms.labels && rooms.labels[0]) || rooms : Array.from(form.querySelectorAll('h3')).find((h) => /Lehrgang ausw/i.test(h.textContent));
    banner(anchor, [
      el('div', { class: 'lvl-head' }, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge' }), el('span', { class: 'lvl-ver', text: 'v' + VERSION })]),
      el('div', { class: 'lvl-status' + (plan ? ' ok' : ''), text: plan
        ? 'Noch ' + plan.people.length + ' Leute übrig. „Ausbilden“ öffnet die gewählten Räume, danach füllst du sie mit „Ausbilden“.'
        : !S.autoJump ? 'Unter Verband → Lehrgänge kannst du in einem der neuen Lehrgänge Personal für alle gleichen Lehrgänge auf einmal anhaken.'
          : S.oneByOne ? 'Personal unten wie bei eigenen Schulen anhaken. „Ausbilden“ öffnet so viele Räume, wie oben gewählt; die füllst du nacheinander mit „Ausbilden“. Hakst du mehr Leute an, als die Räume fassen, kommst du danach mit dem Rest hierher zurück.'
            : 'Personal unten wie bei eigenen Schulen anhaken. Nach „Ausbilden“ öffnet sich der erste neue Lehrgang mit deiner Auswahl; jeden Lehrgang schickst du dort mit „Ausbilden“ ab.' }),
      settingsRow(),
    ]);
    const preview = S.autoJump ? buildPreview(schoolId, form, rooms, plan) : null;

    const remember = (e) => {
      const sel = form.querySelector('#education_select');
      const v = sel ? String(sel.value || '') : '';
      if (!v.includes(':') || !S.autoJump) return;
      if (preview && !preview.ready()) {
        // noch nicht alle Leute wieder angehakt: diesen Klick nicht abschicken
        if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
        preview.say('Moment, deine Auswahl wird noch geladen. Gleich noch einmal auf „Ausbilden“ klicken.', 'warn');
        return;
      }
      const people = preview ? preview.people() : [];
      const step = S.oneByOne && people.length > 0;
      const pend = { school: schoolId, key: v.split(':')[0], edu: v, rooms: rooms ? parseInt(rooms.value, 10) || 1 : 1, at: Date.now(), people };
      setSession(PENDING_SS, pend);
      if (step) {
        const before = plan ? plan.step : 0;
        setPlan({ school: schoolId, key: pend.key, edu: v, people, rooms: pend.rooms, phase: 'started', at: Date.now(), step: before, total: before + Math.ceil(people.length / 10) });
      } else if (people.length) setPick(pend);
      LOG('Start gemerkt:', pend.key, pend.rooms + ' Räume,', people.length + ' Leute' + (step ? ' (schrittweise)' : ''));
    };
    // auch beim Klick auf „Ausbilden“, falls das Spiel das Formular ohne submit-Ereignis abschickt
    let lastRemember = 0;
    const once = (e) => { if (Date.now() - lastRemember < 300 && !(preview && !preview.ready())) return; lastRemember = Date.now(); remember(e); };
    form.addEventListener('submit', once, true);
    form.querySelectorAll('input[type=submit], button[type=submit]').forEach((b) => b.addEventListener('click', once, true));
  }

  /* ---------- Vorschau: Wachen und Personal schon an der Verbandsschule ---------- */
  // Welche eigenen Wachen zu welcher Schule passen (Komplexe immer)
  const WACHEN_FUER_SCHULE = { 1: [0, 18], 3: [2, 20, 5, 12, 15, 21, 25], 8: [6, 19, 11, 13, 17, 24, 29], 10: [9], 27: [26, 28, 15] };
  const KOMPLEXE = [22, 23];

  function buildPreview(schoolId, form, rooms, plan) {
    const eduSel = form.querySelector('#education_select');
    const freeEl = document.getElementById('schooling_free');
    const eduKey = () => { const v = String((eduSel && eduSel.value) || ''); return v.includes(':') ? v.split(':')[0] : null; };
    const maxRooms = rooms ? Math.max(1, ...Array.from(rooms.options).map((o) => parseInt(o.value, 10) || 1)) : 1;
    // schrittweise dürfen so viele Leute angehakt werden, wie Räume frei sind; sonst so viele, wie gerade gestartet werden
    const capacity = () => 10 * (S.oneByOne ? Math.max(maxRooms, plan ? Math.ceil(plan.people.length / 10) : 1) : (rooms ? parseInt(rooms.value, 10) || 1 : 1));
    let ready = !plan;
    const sayEl = el('div', { class: 'lvl-status' });
    // Die Auswahl liegt bewusst außerhalb des Formulars: das Spiel bekommt beim Starten nur Räume und Lehrgang
    const wrap = el('div', { id: 'lvl-preview' });
    const acc = el('div', { id: 'accordion' });
    const search = el('input', { type: 'search', class: 'form-control', placeholder: 'Wache suchen …', style: 'max-width:320px;margin-bottom:8px' });
    wrap.append(el('h3', { text: 'Personal auswählen' }), sayEl, search, acc);
    form.after(wrap);

    const all = () => Array.from(acc.querySelectorAll('input.schooling_checkbox'));
    const checked = () => all().filter((c) => c.checked);
    function sync() {
      if (freeEl) { const want = String(capacity() - checked().length); if (freeEl.textContent.trim() !== want) freeEl.textContent = want; }
      const k = eduKey();
      if (k && checked().length && !S.oneByOne) setPick({ school: schoolId, key: k, rooms: rooms ? parseInt(rooms.value, 10) || 1 : 1, at: Date.now(), people: checked().map((c) => ({ id: c.value, b: c.getAttribute('building_id') })) });
    }
    function disableTrained() {
      const k = eduKey();
      all().forEach((c) => {
        const has = !!k && c.getAttribute(k) === 'true';
        if (has) c.checked = false;
        c.disabled = has || c.hasAttribute('data-lvl-off');
      });
      sync();
    }
    if (freeEl) new MutationObserver(sync).observe(freeEl, { childList: true, characterData: true, subtree: true });
    if (rooms) rooms.addEventListener('change', () => { while (checked().length > capacity()) checked().pop().checked = false; sync(); });
    if (eduSel) eduSel.addEventListener('change', disableTrained);
    search.addEventListener('input', () => {
      const q = search.value.toLowerCase();
      acc.querySelectorAll(':scope > .panel').forEach((p) => p.classList.toggle('building-filtered-by-search', !!q && !(p.getAttribute('search_attribute') || '').toLowerCase().includes(q)));
    });

    acc.addEventListener('click', (e) => {
      const t = e.target;
      const head = t.closest && t.closest('.personal-select-heading');
      if (head && acc.contains(head) && !t.closest('.pull-right .btn')) { toggle(head); return; }
      if (t.classList && t.classList.contains('schooling_checkbox')) {
        if (t.checked && checked().length > capacity()) t.checked = false;
        setTimeout(sync, 0);
        return;
      }
      const sel = t.closest && t.closest('.schooling_select_available, .schooling_select_available_without_education');
      if (sel && acc.contains(sel)) {
        e.preventDefault();
        e.stopPropagation();
        const without = sel.classList.contains('schooling_select_available_without_education');
        const b = sel.getAttribute('building_id');
        acc.querySelectorAll('input.schooling_checkbox[building_id="' + b + '"]').forEach((c) => {
          if (c.checked || c.disabled || checked().length >= capacity()) return;
          if (without) { const ed = document.getElementById('school_personal_education_' + c.value); if (ed && ed.textContent.trim() !== '') return; }
          c.checked = true;
        });
        sync();
      }
    }, true);

    async function toggle(head, forceOpen) {
      const b = head.getAttribute('building_id');
      const body = acc.querySelector('.panel-body[building_id="' + b + '"]');
      if (!body) return;
      const show = forceOpen || body.classList.contains('hidden');
      body.classList.toggle('hidden', !show);
      if (!show || body.dataset.loaded) return;
      body.dataset.loaded = '1';
      try {
        const r = await fetch(head.getAttribute('href'), { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        body.innerHTML = await r.text();
        // Verbandsschule: Spiel-Buttons (Dropdown) bekommen keine Bootstrap-Handler, also das Menü sichtbar machen
        body.querySelectorAll('.dropdown-menu').forEach((m) => { m.style.position = 'static'; m.style.display = 'inline-block'; m.style.border = '0'; m.style.boxShadow = 'none'; m.style.background = 'transparent'; m.style.minWidth = '0'; });
        body.querySelectorAll('.dropdown-toggle').forEach((x) => x.remove());
        // „mit Ausbildung X auswählen“ braucht Spiel-Funktionen, die es hier nicht gibt
        body.querySelectorAll('.schooling_select_available_with_education').forEach((x) => (x.closest('li') || x).remove());
        body.querySelectorAll('input.schooling_checkbox').forEach((c) => { if (c.disabled) c.setAttribute('data-lvl-off', ''); c.removeAttribute('name'); });
        disableTrained();
      } catch (e) {
        body.dataset.loaded = '';
        body.textContent = 'Personal konnte nicht geladen werden: ' + e.message;
      }
    }

    (async () => {
      acc.append(el('p', { class: 'muted', text: 'Lade deine Wachen …' }));
      try {
        let type = parseInt((document.querySelector('h1[building_type]') || { getAttribute: () => '' }).getAttribute('building_type'), 10);
        if (isNaN(type)) {
          const ally = await lssJson('/api/alliance_buildings');
          const me = (Array.isArray(ally) ? ally : []).find((x) => String(x.id) === String(schoolId));
          type = me ? me.building_type : NaN;
        }
        const types = (WACHEN_FUER_SCHULE[type] || []).concat(KOMPLEXE);
        const list = (await lssJson('/api/buildings')).filter((x) => types.includes(x.building_type) && (x.personal_count || 0) > 0)
          .sort((a, b) => String(a.caption).localeCompare(String(b.caption), 'de', { numeric: true }));
        acc.innerHTML = '';
        if (!list.length) { acc.append(el('p', { class: 'muted', text: 'Keine passenden Wachen mit Personal gefunden.' })); return; }
        list.forEach((x) => {
          const panel = el('div', { class: 'building_list buildings_searchable panel panel-default', search_attribute: x.caption, building_type_id: String(x.building_type), building_id: String(x.id) }, [
            el('div', { class: 'panel-heading personal-select-heading', building_id: String(x.id), href: '/buildings/' + x.id + '/schooling_personal_select', style: 'cursor:pointer' }, [
              x.caption + ' ',
              el('div', { class: 'pull-right' }, [
                el('span', { id: 'personal-select-heading-building-' + x.id, class: 'personal-select-heading-building', building_id: String(x.id) }),
                ' ', el('span', { class: 'label label-default', text: x.personal_count + ' Angestellte' }),
              ]),
            ]),
            el('div', { class: 'panel-body hidden', building_id: String(x.id) }, [el('img', { src: '/images/ajax-loader.gif', class: 'ajaxLoader' })]),
          ]);
          acc.append(panel);
        });
        if (!document.getElementById('lvl-preview-style')) {
          const st = document.createElement('style');
          st.id = 'lvl-preview-style';
          st.textContent = '#lvl-preview .building-filtered-by-search{display:none !important}#lvl-preview{margin-bottom:80px}';
          document.head.append(st);
        }
        sync();
        if (plan) await recheck(plan);
      } catch (e) {
        acc.innerHTML = '';
        acc.append(el('p', { class: 'err', text: 'Wachen konnten nicht geladen werden: ' + e.message }));
        ready = true;
      }
    })();

    // schrittweise: Lehrgang und restliche Leute aus dem vorigen Schritt wieder einstellen
    async function recheck(pl) {
      if (eduSel && pl.edu && Array.from(eduSel.options).some((o) => o.value === pl.edu)) {
        eduSel.value = pl.edu;
        eduSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (rooms) {
        const need = Math.max(1, Math.min(maxRooms, Math.ceil(pl.people.length / 10)));
        rooms.value = String(need);
        rooms.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const byB = {};
      pl.people.forEach((x) => { (byB[x.b] = byB[x.b] || []).push(String(x.id)); });
      let ok = 0, gone = 0;
      for (const [b, ids] of Object.entries(byB)) {
        const head = acc.querySelector('.personal-select-heading[building_id="' + b + '"]');
        if (!head) { gone += ids.length; continue; }
        await toggle(head, true);
        const body = acc.querySelector('.panel-body[building_id="' + b + '"]');
        ids.forEach((id) => {
          const c = body && body.querySelector('input.schooling_checkbox[value="' + id + '"]');
          if (c && !c.disabled) { c.checked = true; ok++; } else gone++;
        });
      }
      disableTrained();
      ready = true;
      say(ok + ' Leute wieder angehakt' + (gone ? ', ' + gone + ' nicht mehr verfügbar' : '') + '. Räume sind passend vorgewählt, „Ausbilden“ öffnet sie.', gone ? 'warn' : 'ok');
    }
    function say(t, cls) { sayEl.textContent = t; sayEl.className = 'lvl-status ' + (cls || ''); }

    return { people: () => checked().map((c) => ({ id: c.value, b: c.getAttribute('building_id') })), ready: () => ready, say };
  }

  async function jumpToNewCourse(pending, form) {
    const msg = el('span', { text: 'suche die neuen Lehrgänge …' });
    banner(form || document.querySelector('h1'), [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), msg]);
    try {
      // neu gestartet = Ausbildung passt, alle Plätze frei, Ende frühestens ab dem Startzeitpunkt; neuester zuerst
      const list = (await openCourses()).filter((c) => c.key === pending.key && c.free >= 10 && !(c.end < pending.at)).sort((a, b) => b.end - a.end);
      if (list.length) {
        msg.textContent = 'öffne den ersten neuen Lehrgang …';
        msg.className = 'ok';
        const pl = getPlan();
        if (pl && pl.phase === 'started' && pl.school === pending.school) {
          setPlan(Object.assign(pl, { phase: 'fill', course: list[0].id, at: Date.now() }));
        } else if (pending.people && pending.people.length) {
          setSession(QUEUE_SS, { at: Date.now(), fresh: true, key: pending.key, next: list[0].id, courses: [], people: pending.people, step: 0, total: Math.max(1, pending.rooms || 1) });
        }
        LOG('Sprung zum neuen Lehrgang', list[0].id);
        location.href = '/schoolings/' + list[0].id;
        return;
      }
      LOG('kein neuer Lehrgang gefunden', pending.key);
      msg.textContent = 'Keinen neuen offenen Lehrgang gefunden. Schau unter Verband → Lehrgänge nach.';
      msg.className = 'warn';
    } catch (e) {
      msg.textContent = 'Fehler beim Laden der Lehrgänge: ' + e.message;
      msg.className = 'err';
    }
  }

  /* ------------------------------------------------------------------ *
   * 2) Lehrgang: Personal für mehrere gleiche Lehrgänge in einer Ansicht
   * ------------------------------------------------------------------ */
  function initCoursePage(courseId) {
    const form = document.querySelector('form[action="/schoolings/' + courseId + '/education"]');
    if (!form || !form.querySelector('.personal-select-heading')) return false;
    const eduKey = typeof window.globalEducationKey !== 'undefined' ? String(window.globalEducationKey) : null;
    const freeEl = document.getElementById('schooling_free');
    if (!eduKey || !freeEl) return false;

    let queue = getSession(QUEUE_SS);
    if (queue && (Date.now() - queue.at > QUEUE_MAX_AGE || (queue.next !== courseId && !(queue.fresh && queue.key === eduKey)))) queue = null;
    if (!queue) {
      // Auswahl von der Verbandsschule, auch wenn der Lehrgang von Hand (oder in einem neuen Tab) geöffnet wurde
      const pick = getPick();
      if (pick && pick.key === eduKey && pick.people && pick.people.length) {
        queue = { at: Date.now(), fresh: true, key: eduKey, next: courseId, courses: [], people: pick.people, step: 0, total: Math.max(1, pick.rooms || 1) };
      }
    }
    // schrittweise: Plan hat Vorrang (nur dieser eine Lehrgang wird gefüllt)
    let plan = getPlan();
    if (plan && !(plan.key === eduKey && plan.people.length && (plan.phase === 'fill' || plan.phase === 'started'))) plan = null;
    if (plan) queue = { at: Date.now(), fresh: true, key: eduKey, next: courseId, courses: [], people: plan.people, step: plan.step, total: plan.total };
    LOG('Lehrgang ' + courseId + ' (' + eduKey + '):', plan ? plan.people.length + ' Leute (schrittweise)' : queue ? queue.people.length + ' Leute zum Anhaken' : 'keine gemerkte Auswahl');
    let ready = !queue;     // erst abschicken lassen, wenn alles geladen und angehakt ist
    let notReached = [];    // schrittweise: Leute, die hier keinen Platz mehr hatten

    const listEl = el('div', { class: 'lvl-list' }, [el('span', { class: 'muted', text: 'Lade die offenen Verbandslehrgänge …' })]);
    const statusEl = el('div', { class: 'lvl-status' });
    const noteEl = el('div', { class: 'lvl-status' });   // Hinweise, die stehen bleiben sollen
    const note = (t, cls) => { noteEl.textContent = t; noteEl.className = 'lvl-status ' + (cls || ''); };
    const h3 = Array.from(form.querySelectorAll('h3')).find((h) => /Personal ausw/i.test(h.textContent));
    banner(h3 || form.firstElementChild, [
      el('div', { class: 'lvl-head' }, [el('span', { class: 'lvl-title', text: queue ? 'Verbandsschul-Lehrgänge: Lehrgang ' + (queue.step + 1) + ' von ' + queue.total : 'Verbandsschul-Lehrgänge: Personal für mehrere Lehrgänge auswählen' }), el('span', { class: 'lvl-ver', text: 'v' + VERSION })]),
      listEl, noteEl, statusEl,
      settingsRow((k) => { if (k === 'sameStartOnly' && !queue) applyDefaultChoice(); }),
    ]);

    const own = { id: courseId, free: isNaN(freeOnPage()) ? (parseInt(freeEl.textContent, 10) || 10) : freeOnPage(), self: true, end: NaN, cost: NaN };
    let targets = [own];
    const chosen = new Set([courseId]);
    let loaded = false;

    const checked = () => Array.from(form.querySelectorAll('input.schooling_checkbox:checked'));
    const ordered = () => [own].concat(targets.filter((t) => !t.self && chosen.has(t.id)));
    const capacity = () => ordered().reduce((s, t) => s + Math.max(0, t.free || 0), 0);

    // Das Spiel setzt „Freie Plätze“ selbst auf 10 minus angehakt; hier auf die Summe der gewählten Lehrgänge setzen
    let syncing = false;
    function syncFree() {
      if (syncing) return;
      syncing = true;
      const want = String(capacity() - checked().length);
      if (freeEl.textContent.trim() !== want) freeEl.textContent = want;
      syncing = false;
      renderStatus();
    }
    new MutationObserver(syncFree).observe(freeEl, { childList: true, characterData: true, subtree: true });
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.classList) return;
      if (t.classList.contains('schooling_checkbox')) {
        if (t.checked && checked().length > capacity()) t.checked = false; // nicht mehr Leute als Plätze
        setTimeout(syncFree, 0);
      } else if (t.classList.contains('schooling_select_available') || t.classList.contains('schooling_select_available_without_education')) {
        setTimeout(syncFree, 0);
      }
    });

    function renderStatus() {
      const n = checked().length, cap = capacity();
      const courses = ordered();
      statusEl.innerHTML = '';
      statusEl.append('Angehakt: ', el('b', { text: String(n) }), ' von ', el('b', { text: String(cap) }), ' Plätzen in ', el('b', { text: String(courses.length) }), courses.length === 1 ? ' Lehrgang.' : ' Lehrgängen.');
      if (courses.length > 1 && n > own.free) {
        statusEl.append(' „Ausbilden“ belegt jetzt diesen Lehrgang mit ', el('b', { text: String(own.free) }), ' Leuten' +
          (S.autoNext ? ', danach öffnet sich der nächste mit den restlichen ' + (n - own.free) + ' angehakt.' : '. Die restlichen ' + (n - own.free) + ' bleiben für den nächsten Lehrgang gemerkt.'));
      }
    }

    function sameStart(t) { return !isNaN(own.end) && Math.abs(t.end - own.end) <= SAME_START_MS; }
    function applyDefaultChoice() {
      targets.forEach((t) => { if (!t.self) { if (!S.sameStartOnly || sameStart(t)) chosen.add(t.id); else chosen.delete(t.id); } });
      renderList();
    }
    function renderList() {
      listEl.innerHTML = '';
      targets.forEach((t, i) => {
        const box = el('input', { type: 'checkbox' });
        box.checked = chosen.has(t.id);
        box.disabled = !!t.self || !(t.free > 0);
        box.addEventListener('change', () => { if (box.checked) chosen.add(t.id); else chosen.delete(t.id); syncFree(); });
        const parts = [t.free + ' frei'];
        if (!isNaN(t.cost)) parts.push(t.cost + ' Credits/Tag');
        if (!isNaN(t.end)) parts.push('fertig ' + fmtTime(t.end));
        if (t.by) parts.push(t.by);
        listEl.append(el('label', {}, [box, t.self ? 'Dieser Lehrgang: ' : el('a', { href: '/schoolings/' + t.id, text: 'Lehrgang ' + (i + 1) }), t.self ? '' : ': ', el('span', { class: 'muted', text: parts.join(' · ') })]));
      });
      if (loaded && targets.length === 1) listEl.append(el('span', { class: 'muted', text: 'Keine weiteren offenen Verbandslehrgänge mit dieser Ausbildung.' }));
      syncFree();
    }

    (async () => {
      try {
        const list = await openCourses();
        const me = list.find((c) => c.id === courseId);
        if (me) Object.assign(own, { end: me.end, cost: me.cost, by: me.by });
        const others = list.filter((c) => c.id !== courseId && c.key === eduKey && c.free > 0)
          .sort((a, b) => (sameStart(b) - sameStart(a)) || (a.end - b.end));
        targets = [own].concat(others);
        loaded = true;
        if (plan) {
          // die in diesem Schritt zusammen gestarteten Räume (gleiches Ende) mitbelegen, Rest später
          applyDefaultChoice();
          await preselect(queue.people);
        } else if (queue && queue.fresh) {
          // direkt nach dem Start: Leute aus der Vorschau der Schule, Lehrgänge wie sonst vorauswählen
          applyDefaultChoice();
          await preselect(queue.people);
        } else if (queue) {
          // Reihenfolge und Auswahl aus dem vorigen Lehrgang übernehmen
          const rest = queue.courses.filter((id) => others.some((o) => o.id === id));
          rest.forEach((id) => chosen.add(id));
          targets = [own].concat(rest.map((id) => others.find((o) => o.id === id)), others.filter((o) => !rest.includes(o.id)));
          renderList();
          await preselect(queue.people);
        } else {
          applyDefaultChoice();
        }
        ready = true;
      } catch (e) {
        ready = true;
        listEl.innerHTML = '';
        listEl.append(el('span', { class: 'err', text: 'Offene Lehrgänge konnten nicht geladen werden: ' + e.message }));
      }
    })();

    // Leute aus dem vorigen Lehrgang wieder anhaken: dazu die Wachen aufklappen (lädt deren Personal-Liste wie ein Klick)
    async function preselect(people) {
      const byBuilding = {};
      people.forEach((p) => { (byBuilding[p.b] = byBuilding[p.b] || []).push(String(p.id)); });
      let done = 0, missing = 0;
      notReached = [];
      for (const [b, ids] of Object.entries(byBuilding)) {
        const head = form.querySelector('.personal-select-heading[building_id="' + b + '"]');
        const body = form.querySelector('.panel-body[building_id="' + b + '"]');
        if (!head || !body) { missing += ids.length; continue; }
        if (!body.querySelector('.schooling_checkbox')) {
          if (body.classList.contains('hidden')) head.click();
          for (let i = 0; i < 50 && !body.querySelector('.schooling_checkbox'); i++) await sleep(200);
        } else if (body.classList.contains('hidden')) head.click();
        for (const id of ids) {
          const c = body.querySelector('input.schooling_checkbox[value="' + id + '"]');
          if (c && !c.disabled && checked().length < capacity()) { c.checked = true; done++; }
          else if (c && !c.disabled) notReached.push({ id, b });
          else missing++;
        }
        syncFree();
      }
      if (typeof window.update_costs === 'function') { try { window.update_costs(); } catch (e) { /* nur Anzeige */ } }
      syncFree();
      note((done + ' Personen aus ' + (queue && queue.fresh ? 'deiner Auswahl an der Schule' : 'dem vorigen Lehrgang') + ' angehakt' + (missing ? ', ' + missing + ' nicht mehr verfügbar.' : '.') +
        (plan && notReached.length ? ' Nach „Ausbilden“ geht es mit den restlichen ' + notReached.length + ' zurück zur Schule für den nächsten Lehrgang.' : ' Prüfen und auf „Ausbilden“ klicken.')), missing ? 'warn' : 'ok');
      const first = form.querySelector('input.schooling_checkbox:checked');
      if (first) first.closest('.panel').scrollIntoView({ block: 'center' });
    }

    // „Ausbilden“: nur diesen Lehrgang abschicken, den Rest für den nächsten merken
    form.addEventListener('submit', (e) => {
      if (!ready) {
        LOG('Ausbilden zu früh, abgefangen');
        // zu schnell geklickt: erst laden lassen, sonst ginge der Rest verloren
        e.preventDefault();
        e.stopImmediatePropagation();
        note('Moment, die Auswahl wird noch geladen. Gleich noch einmal auf „Ausbilden“ klicken.', 'warn');
        return;
      }
      if (plan) {
        const steps = ordered().length;
        if (notReached.length) setPlan(Object.assign(plan, { phase: 'next', people: notReached, step: plan.step + steps, at: Date.now() }));
        else setPlan(null);
        LOG('Ausbilden im Lehrgang', checked().length + ' angehakt für ' + steps + ' Lehrgänge, ' + notReached.length + ' für danach');
        // weiter unten: was nicht in diesen Lehrgang passt, geht in die übrigen gerade gestarteten
      }
      const all = checked();
      const courses = ordered();
      setPick(null); // die Auswahl von der Schule ist jetzt verbraucht, der Rest steht in der Warteschlange
      if (all.length <= own.free || courses.length < 2) { setSession(QUEUE_SS, null); return; }
      const rest = all.slice(own.free);
      rest.forEach((c) => { c.checked = false; }); // das Spiel schickt nur die angehakten Leute
      const nextCourses = courses.slice(1).map((t) => t.id);
      setSession(QUEUE_SS, {
        at: Date.now(),
        from: courseId,
        next: nextCourses[0],
        courses: nextCourses.slice(1),
        people: rest.map((c) => ({ id: c.value, b: c.getAttribute('building_id') })),
        step: (queue ? queue.step : 0) + 1,
        total: (queue ? queue.step : 0) + courses.length,
      });
    }, true);
    return true;
  }

  // Nach „Ausbilden“ (Spiel leitet weiter): zum nächsten Lehrgang, wenn noch Leute übrig sind
  function continueQueue() {
    const q0 = getSession(QUEUE_SS);
    if (q0 && q0.next && Date.now() - q0.at < 2 * 60 * 1000 && /^\/(schoolings|buildings)(\/|$)/.test(location.pathname)) return continueCourses();
    return continuePlan();
  }
  function continuePlan() {
    const pl = getPlan();
    if (pl && pl.phase === 'next' && /^\/(schoolings|buildings)(\/|$)/.test(location.pathname) && Date.now() - pl.at < 2 * 60 * 1000 &&
        !new RegExp('^/buildings/' + pl.school + '(/education)?/?$').test(location.pathname)) {
      const anchor = document.querySelector('h1') || document.querySelector('.container');
      if (document.querySelector('.alert-danger')) {
        setPlan(null);
        banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'err', text: 'Das Spiel hat eine Fehlermeldung gezeigt, darum geht es nicht weiter. ' + pl.people.length + ' Leute waren noch nicht zugewiesen.' })]);
        return true;
      }
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'ok', text: 'zurück zur Schule für den nächsten Lehrgang …' })]);
      LOG('zurück zur Schule', pl.school);
      location.href = '/buildings/' + pl.school;
      return true;
    }
    return false;
  }
  function continueCourses() {
    const q = getSession(QUEUE_SS);
    if (!q || !q.next) return false;
    if (Date.now() - q.at > QUEUE_MAX_AGE) { setSession(QUEUE_SS, null); return false; }
    // nur direkt nach dem Abschicken und nur auf Schul-/Lehrgangsseiten (nicht auf der Hauptseite)
    if (!/^\/(schoolings|buildings)(\/|$)/.test(location.pathname) || Date.now() - q.at > 2 * 60 * 1000) return false;
    if (location.pathname === '/schoolings/' + q.next) return false; // dort übernimmt initCoursePage
    const error = document.querySelector('.alert-danger');
    const anchor = document.querySelector('h1') || document.querySelector('.container');
    if (error) {
      setSession(QUEUE_SS, null);
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'err', text: 'Das Spiel hat eine Fehlermeldung gezeigt, darum öffne ich den nächsten Lehrgang nicht. ' + q.people.length + ' Leute waren noch nicht zugewiesen.' })]);
      return true;
    }
    if (!S.autoNext) {
      banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), q.people.length + ' Leute sind noch übrig. ', el('a', { href: '/schoolings/' + q.next, text: 'Nächsten Lehrgang öffnen' })]);
      return true;
    }
    banner(anchor, [el('span', { class: 'lvl-title', text: 'Verbandsschul-Lehrgänge: ' }), el('span', { class: 'ok', text: 'öffne den nächsten Lehrgang …' })]);
    location.href = '/schoolings/' + q.next;
    return true;
  }

  /* ------------------------------------------------------------------ *
   * Start
   * ------------------------------------------------------------------ */
  const mB = location.pathname.match(/^\/buildings\/(\d+)(?:\/education)?\/?$/);
  const mS = location.pathname.match(/^\/schoolings\/(\d+)\/?$/);
  if (/^\/(schoolings|buildings)(\/|$)/.test(location.pathname)) { const pl = getPlan(); LOG('Seite geladen', pl ? 'Plan: ' + pl.phase + ', ' + pl.people.length + ' Leute, Schule ' + pl.school : 'kein Plan'); }
  if (continueQueue()) return;
  if (mB && (document.querySelector('form[action$="/education"]') || getSession(PENDING_SS) || getPlan())) {
    const own = !document.querySelector('dl dd a[href^="/alliances/"]');
    if (!own) initSchoolPage(mB[1]);
    else lssJson('/api/buildings').then((list) => {
      if (!(Array.isArray(list) ? list : []).some((b) => String(b.id) === mB[1])) initSchoolPage(mB[1]);
    }).catch(() => { /* ohne Gebäudeliste lieber nichts tun */ });
  }
  else if (mS) {
    // Nur Lehrgänge an Verbandsschulen: Lehrgänge eigener Schulen bleiben genau wie im Spiel
    const sid = ((Array.from(document.scripts).map((x) => x.textContent).join('\n').match(/\/buildings\/(\d+)\/schoolingEducationCheck/)) || [])[1];
    if (sid) {
      lssJson('/api/buildings').then((own) => {
        if ((Array.isArray(own) ? own : []).some((b) => String(b.id) === String(sid))) { LOG('Lehrgang einer eigenen Schule, nichts zu tun'); return; }
        initCoursePage(mS[1]);
      }).catch(() => initCoursePage(mS[1]));
    }
  }
  if (mB || mS) LOG('v' + VERSION + ' aktiv');
})();
