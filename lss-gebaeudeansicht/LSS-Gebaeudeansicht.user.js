// ==UserScript==
// @name         LSS Gebäudeansicht
// @namespace    lss-gebaeudeansicht
// @version      0.2.2
// @description  Ergänzt die Seiten der Wachen: Fahrzeugtyp, zugewiesenes Personal, Status 2 und 6 per Klick, Ausbildungen auf einen Blick, Filter bei der Personalzuweisung und in Schulen.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssGebaeudeansicht.v1';
  const LSZ_OPTIONS = [
    { "k": "type", "t": "bool", "d": true, "l": "Spalte mit dem Fahrzeugtyp", "s": "Fahrzeugliste" },
    { "k": "fms", "t": "bool", "d": true, "l": "Status 2 und 6 mit Klick auf den Status wechseln (Wache und Leitstelle)" },
    { "k": "crew", "t": "bool", "d": true, "l": "Zugewiesenes Personal anzeigen (grün = voll besetzt)" },
    { "k": "assign", "t": "bool", "d": true, "l": "Knopf zur Personalzuweisung" },
    { "k": "need", "t": "bool", "d": true, "l": "Personalbedarf aller Fahrzeuge der Wache", "s": "Wache" },
    { "k": "dispatch", "t": "bool", "d": true, "l": "Leitstelle direkt umstellen" },
    { "k": "confirm", "t": "bool", "d": true, "l": "Vor dem Ausbau nachfragen" },
    { "k": "confirmExt", "t": "bool", "d": false, "l": "Auch vor dem Bau von Erweiterungen nachfragen" },
    { "k": "schooling", "t": "bool", "d": true, "l": "Ausbildungen in der Personalliste zusammenfassen", "s": "Personal" },
    { "k": "fit", "t": "bool", "d": true, "l": "Personalzuweisung: nur passende freie Leute zeigen und zuweisen" },
    { "k": "school", "t": "bool", "d": true, "l": "Schulen: Wachen nach Leitstelle und Art filtern" }
  ];
  if (window.__lssGebaeudeansicht) return;
  const path = location.pathname.replace(/\/$/, '');
  const at = (re) => (path.match(re) || [])[1];
  const bid = at(/^\/buildings\/(\d+)(?:\/(?:personals|expand))?$/), vid = at(/^\/vehicles\/(\d+)\/zuweisung$/);
  if (!bid && !vid) return;
  window.__lssGebaeudeansicht = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const getJson = (u) => (window.__lssData ? window.__lssData.get(u) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
  const typeName = (id) => (window.__lssData && window.__lssData.typeName ? window.__lssData.typeName(id) : 'Typ ' + id);
  const patch = (id, fn) => { if (window.__lssData && window.__lssData.patch) window.__lssData.patch('/api/vehicles', id, fn); };
  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids.filter((k) => k != null));
    return e;
  }
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const de = new Intl.NumberFormat('de-DE');
  const style = document.createElement('style');
  style.textContent = `.lga-hide{display:none!important}
  .lga-type{display:inline-block;margin:0 2px 2px 0;padding:1px 5px;border-radius:3px;background:linear-gradient(#444,#222);color:#bbb;font-size:12px;font-weight:bold;line-height:1.5;white-space:nowrap}
  .lga-crew{font-variant-numeric:tabular-nums;margin-left:6px}
  .lga-acts{white-space:nowrap;text-align:right}.lga-acts a[href$="/refit"]{margin-right:12px}.lga-acts .btn-group{display:inline-block;float:none}.lga-acts .btn-group>.btn{float:none}
  .lga-acts svg{width:15px;height:12px;vertical-align:-2px;fill:currentColor}
  #lga-bar{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:8px 0}
  #lga-bar select,#lga-ls{width:auto;display:inline-block;height:auto;padding:2px 6px}
  #lga-ls{float:right;margin-right:6px}
  #lga-sum{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:4px 6px;margin:6px 0 10px;font-variant-numeric:tabular-nums}
  .lga-t{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;padding:3px 8px;border-radius:4px;border-left:4px solid #5b9bd5;background:rgba(91,155,213,.16);line-height:1.35}
  .lga-t.lga-ok{border-color:#3fae4a;background:rgba(63,174,74,.18)}.lga-t.lga-gap{border-color:#ff4d42;background:rgba(255,77,66,.26)}
  .lga-t>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lga-t small{opacity:.8}.lga-t b,.lga-t small:last-child{text-align:right}
  .lga-key{margin-left:12px;font-size:12px;white-space:nowrap}.lga-key::before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;background:#5b9bd5}
  .lga-key.lga-ok::before{background:#3fae4a}.lga-key.lga-gap::before{background:#ff4d42}`;
  document.head.append(style);

  /* ---------- Fahrzeugliste ---------- */
  async function vehicleTable() {
    const table = document.getElementById('vehicle_table');
    if (!table) return;
    const rows = [...table.querySelectorAll('tbody tr')].map((tr) => {
      const a = tr.querySelector('td a[href^="/vehicles/"]');
      const img = tr.querySelector('img[vehicle_type_id]');
      return a && { tr, a, id: a.getAttribute('href').split('/')[2], type: img && img.getAttribute('vehicle_type_id'), last: tr.cells[tr.cells.length - 1], edit: tr.querySelector('a.btn[href$="/edit"]') };
    }).filter(Boolean);
    let crewSum = 0;
    rows.forEach((r) => {
      r.max = parseInt(clean(r.last.textContent), 10) || 0;
      crewSum += r.max;
      if (S.assign && r.max) buttons(r);
    });
    if (S.need && crewSum) {
      const dt = [...document.querySelectorAll('dl dt')].find((x) => /^Personal:/.test(clean(x.textContent)));
      const dd = dt && dt.nextElementSibling;
      if (dd) {
        const have = parseInt(clean(dd.textContent).replace(/\./g, ''), 10) || 0;
        dd.append(el('span', { className: 'label label-' + (have >= crewSum ? 'success' : 'warning'), title: 'So viele Leute brauchen alle Fahrzeuge dieser Wache bei voller Besatzung', style: 'margin-left:6px' }, 'Fahrzeuge brauchen ' + de.format(crewSum)));
      }
    }
    if (S.type && rows.length) {
      const th = table.querySelector('thead tr');
      if (th && th.cells[0]) th.cells[0].after(el('th', {}, 'Fahrzeugtyp'));
      rows.forEach((r) => {
        r.types = el('td', {}, r.type ? el('span', { className: 'lga-type' }, typeName(r.type)) : null);
        r.tr.cells[0].after(r.types);
      });
    }
    if (!(S.crew || S.type) || !rows.length) return;
    const byId = new Map((await getJson('/api/vehicles')).map((v) => [String(v.id), v]));
    rows.forEach((r) => {
      const v = r.v = byId.get(r.id);
      if (v && r.types && v.vehicle_type_caption) r.types.append(el('span', { className: 'lga-type', title: 'Eigene Fahrzeugklasse' }, v.vehicle_type_caption));
    });
    if (S.crew) rows.filter((r) => r.v && r.max).forEach((r) => {
      const n = r.v.assigned_personnel_count || 0;
      r.last.append(el('span', { className: 'lga-crew label label-' + (n >= r.max ? 'success' : n ? 'warning' : 'danger'), title: 'Fest zugewiesenes Personal' }, n + ' zugewiesen'));
    });
  }
  // Umrüsten, Bearbeiten und Personal zuweisen nebeneinander
  function buttons(r) {
    const b = el('a', { className: 'btn btn-default btn-xs', href: '/vehicles/' + r.id + '/zuweisung', title: 'Personal zuweisen' });
    b.innerHTML = '<svg viewBox="0 0 30 24" aria-hidden="true"><circle cx="15" cy="7" r="5"/><path d="M6 23c0-6 4-9 9-9s9 3 9 9z"/><circle cx="5" cy="6" r="3.5"/><circle cx="25" cy="6" r="3.5"/><path d="M0 18c0-5 3-7 7-7-2 2-4 4-4 7zM30 18c0-5-3-7-7-7 2 2 4 4 4 7z"/></svg>';
    if (!r.edit) { r.last.append(' ', b); return; }
    const cell = r.edit.parentElement, refit = cell.querySelector('a[href$="/refit"]'), group = el('span', { className: 'btn-group' });
    cell.classList.add('lga-acts');
    r.edit.before(group);
    group.append(r.edit, b);
    if (refit) group.before(refit, ' ');
  }
  /* Status 2 und 6 per Klick wechseln, in beide Richtungen. Der Klick wird am Dokument abgefangen, denn in der Leitstelle
   * lädt das Spiel die Fahrzeugliste erst beim Öffnen des Reiters und beim Blättern nach. */
  function fmsSwitch() {
    const SEL = '#vehicle_table .building_list_fms_2,#vehicle_table .building_list_fms_6';
    style.textContent += `\n  ${SEL}{cursor:pointer;outline-offset:1px}#vehicle_table .building_list_fms_2:hover,#vehicle_table .building_list_fms_6:hover{outline:2px solid currentColor}`;
    const hit = (ev) => (ev.target.closest ? ev.target.closest(SEL) : null);
    const state = (b) => (b.classList.contains('building_list_fms_2') ? '2' : '6');
    const say = (b) => { b.title = state(b) === '2' ? 'Außer Dienst nehmen (Status 6)' : 'Wieder in Dienst nehmen (Status 2)'; };
    const busy = new Set();
    document.addEventListener('mouseover', (ev) => { const b = hit(ev); if (b && !b.title) say(b); });
    document.addEventListener('click', async (ev) => {
      const b = hit(ev), tr = b && b.closest('tr'), a = tr && tr.querySelector('td a[href^="/vehicles/"]');
      if (!a || busy.has(b)) return;
      const id = a.getAttribute('href').split('/')[2], from = state(b), to = from === '2' ? '6' : '2';
      busy.add(b);
      b.style.opacity = '.4';
      try {
        const res = await fetch('/vehicles/' + id + '/set_fms/' + to, { credentials: 'include' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        b.textContent = to;
        b.classList.replace('building_list_fms_' + from, 'building_list_fms_' + to);
        patch(id, (v) => { v.fms_real = v.fms_show = +to; });
        say(b);
      } catch (e) { b.title = 'Hat nicht geklappt: ' + e.message; }
      b.style.opacity = '';
      busy.delete(b);
    });
  }

  /* ---------- Leitstelle umstellen ----------
   * Schickt das normale Formular „Bearbeiten“ der Wache ab, nur mit anderer Leitstelle. */
  async function dispatchChooser() {
    const nav = document.getElementById('building-navigation-container');
    if (!nav) return;
    const all = await getJson('/api/buildings');
    const me = all.find((b) => String(b.id) === bid);
    const centers = all.filter((b) => b.building_type === 7).sort((a, b) => a.caption.localeCompare(b.caption, 'de', { numeric: true }));
    if (!me || me.building_type === 7 || centers.length < 2) return;
    const sel = el('select', { id: 'lga-ls', className: 'form-control input-sm', title: 'Leitstelle dieser Wache' }, ...centers.map((c) => el('option', { value: c.id }, c.caption)));
    sel.value = String(me.leitstelle_building_id);
    nav.after(sel);
    sel.addEventListener('change', async () => {
      sel.disabled = true;
      try {
        const html = await fetch('/buildings/' + bid + '/edit', { credentials: 'include' }).then((r) => r.text());
        const form = new DOMParser().parseFromString(html, 'text/html').querySelector('form[id^="edit_building"]');
        const field = form && form.querySelector('select[name="building[leitstelle_building_id]"]');
        if (!field || ![...field.options].some((o) => o.value === sel.value)) throw new Error('Formular der Wache nicht gefunden');
        field.value = sel.value;
        const data = new FormData(form);
        [...form.querySelectorAll('input[type=file]')].forEach((f) => data.delete(f.name));
        const res = await fetch(form.getAttribute('action'), { method: 'POST', body: data, credentials: 'include' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (window.__lssData && window.__lssData.patch) window.__lssData.patch('/api/buildings', bid, (b) => { b.leitstelle_building_id = +sel.value; });
        location.reload();
      } catch (e) {
        sel.value = String(me.leitstelle_building_id);
        sel.disabled = false;
        sel.title = 'Umstellen hat nicht geklappt: ' + e.message;
        sel.style.outline = '2px solid #d9534f';
      }
    });
  }

  /* ---------- Nachfragen vor dem Ausbau ---------- */
  function confirmLinks() {
    const mark = (q, text) => document.querySelectorAll(q).forEach((a) => {
      if (!a.dataset.confirm) a.setAttribute('data-confirm', text + ' (' + clean(a.textContent) + ')');
    });
    if (S.confirm) mark('a[href*="/expand_do/"],a[href*="/small_expand"]', 'Wirklich ausbauen?');
    if (S.confirmExt) mark('a[data-method="post"][href*="/extension/"],a[data-method="post"][href*="/storage_upgrade/"]', 'Wirklich bauen?');
  }

  /* ---------- Personal ---------- */
  const PU = () => { try { return window.__lssPersonalUebersicht || window.top.__lssPersonalUebersicht; } catch (e) { return null; } };
  const canon = (n) => { const p = PU(); return p && p.canon ? p.canon(n) : n; };
  const trainings = (cell) => clean(cell && cell.textContent).split(/\s*,\s*/).filter(Boolean).map(canon);

  function schooling() {
    const table = document.getElementById('personal_table');
    if (!table) return;
    const heads = [...table.querySelectorAll('thead th')].map((x) => clean(x.textContent));
    const cE = heads.indexOf('Ausbildung'), cB = heads.findIndex((x) => /^Gebunden/.test(x)), cS = heads.indexOf('Status');
    if (cE < 0) return;
    const sum = {};
    const none = { n: 0, free: 0 };
    let total = 0, school = 0;
    table.querySelectorAll('tbody tr').forEach((tr) => {
      if (tr.cells.length <= cE) return;
      total++;
      const free = cB < 0 || !clean(tr.cells[cB].textContent);
      if (cS >= 0 && /Unterricht/i.test(tr.cells[cS].textContent)) school++;
      const list = trainings(tr.cells[cE]);
      (list.length ? list : [null]).forEach((t) => {
        const x = t ? (sum[t] = sum[t] || { n: 0, free: 0 }) : none;
        x.n++;
        if (free) x.free++;
      });
    });
    if (!total) return;
    // Bedarf rechnet die Personal-Übersicht aus, wenn sie eingeschaltet ist
    let need = {};
    try { need = (JSON.parse(localStorage.getItem('lssPersonalUebersicht.bedarf.v1')) || {}).st[bid] || {}; } catch (e) { need = {}; }
    Object.keys(need).forEach((t) => { sum[t] = sum[t] || { n: 0, free: 0 }; });
    const hasNeed = Object.keys(need).length > 0;
    const state = (t) => (!need[t] ? '' : need[t] > sum[t].n ? 'lga-gap' : 'lga-ok');
    const rank = { 'lga-gap': 0, 'lga-ok': 1, '': 2 };
    // Fehlendes zuerst, dann was die Fahrzeuge brauchen, dann der Rest
    const names = Object.keys(sum).sort((a, b) => rank[state(a)] - rank[state(b)] || a.localeCompare(b, 'de'));
    const tile = (t) => {
      const x = sum[t], w = need[t], st = state(t);
      return el('div', { className: 'lga-t ' + st, title: `${t}: ${x.n} vorhanden, davon ${x.free} keinem Fahrzeug zugewiesen${w ? ', Bedarf ' + w : ''}` },
        el('span', {}, t), el('b', {}, String(x.n)), el('small', {}, x.free + ' ohne Fahrzeug'), el('small', {}, st === 'lga-gap' ? (w - x.n) + ' fehlen' : w ? 'Bedarf ' + w : ''));
    };
    const key = (c, l) => (hasNeed && names.some((t) => state(t) === c) ? el('span', { className: 'lga-key ' + c }, l) : null);
    table.before(el('details', { open: true }, el('summary', {}, total + ' Angestellte, ' + none.n + ' ohne Ausbildung' + (school ? ', ' + school + ' im Unterricht' : ''),
      key('lga-gap', 'zu wenig'), key('lga-ok', 'Bedarf gedeckt'), key('', 'kein Bedarf')),
      names.length ? el('div', { id: 'lga-sum' }, ...names.map(tile)) : null));
  }

  async function fitting() {
    const table = document.getElementById('personal_table'), count = document.getElementById('count_personal');
    if (!table || !count) return;
    const maxEl = [...count.parentElement.querySelectorAll('.label')].find((x) => x !== count);
    const max = parseInt(clean(maxEl && maxEl.textContent), 10) || 0;
    const all = await getJson('/api/vehicles');
    const me = all.find((v) => String(v.id) === vid);
    if (!me) return;
    new MutationObserver(() => patch(vid, (v) => { v.assigned_personnel_count = parseInt(count.textContent, 10) || 0; })).observe(count, { childList: true });
    // Ausbildungen des Fahrzeugs und der Anhänger, die es fest zieht
    const reqs = (PU() || {}).VREQ;
    const types = [me].concat(all.filter((v) => String(v.tractive_vehicle_id) === vid)).map((v) => v.vehicle_type);
    const need = new Set();
    if (reqs) types.forEach((t) => ((reqs[t] || [])[2] || []).forEach((x) => need.add(canon(x[0]))));
    // Ohne Personal-Übersicht: was das Spiel selbst als fehlend nennt, z. B. „(0/1) Notarzt“
    const box = document.getElementById('required-personnel-container');
    if (!reqs && box) for (const m of clean(box.textContent).matchAll(/\(\d+\/\d+\)\s*([^(,]+)/g)) need.add(canon(clean(m[1])));
    const wanted = [...need];
    const bar = el('div', { id: 'lga-bar' });
    const info = el('span', {}, el('b', {}, typeName(me.vehicle_type)), ' · ', wanted.length ? 'braucht: ' + wanted.join(', ') : 'braucht keine Ausbildung');
    const chk = el('input', { type: 'checkbox' });
    const btn = el('button', { type: 'button', className: 'btn btn-success btn-sm' });
    bar.append(info, el('label', { style: 'margin:0;font-weight:normal' }, chk, ' nur passende freie Leute'), btn);
    table.before(bar);
    const assigned = (tr) => !!tr.querySelector('.btn-assigned');
    const free = (tr) => { const c = tr.cells; return c.length >= 4 && /Verfügbar/i.test(c[2].textContent) && !tr.querySelector('.btn-assigned') && !!tr.querySelector('a[personal_id].btn-success'); };
    const ok = (tr) => { const t = trainings(tr.cells[1]); return wanted.length ? wanted.every((x) => t.includes(x)) : t.length === 0; };
    const rows = () => [...table.querySelectorAll('tbody tr')];
    const open = () => Math.max(0, max - rows().filter(assigned).length);
    let busy = false;
    function draw() {
      const list = rows().filter((tr) => free(tr) && ok(tr));
      rows().forEach((tr) => tr.classList.toggle('lga-hide', chk.checked && !assigned(tr) && !list.includes(tr) && tr.cells.length >= 4));
      const n = Math.min(open(), list.length);
      btn.textContent = open() ? n + ' passende zuweisen' : 'voll besetzt';
      btn.title = list.length + ' passende freie Leute, ' + open() + ' Plätze offen';
      btn.disabled = busy || !n;
      return list;
    }
    chk.addEventListener('change', draw);
    btn.addEventListener('click', async () => {
      busy = true;
      const todo = draw().slice(0, open()).map((tr) => tr.id);
      for (const id of todo) {
        const a = document.querySelector('#' + id + ' a[personal_id]');
        if (!a) continue;
        a.click();   // derselbe Knopf wie von Hand, das Spiel weist zu und lädt die Zeile neu
        for (let i = 0; i < 50 && !document.querySelector('#' + id + ' .btn-assigned'); i++) await new Promise((r) => setTimeout(r, 100));
        if (!document.querySelector('#' + id + ' .btn-assigned')) break;
      }
      busy = false;
      draw();
    });
    new MutationObserver(() => draw()).observe(count, { childList: true });
    draw();
  }

  /* ---------- Schulen ---------- */
  async function schoolFilter() {
    const panels = [...document.querySelectorAll('.building_list.buildings_searchable[dispatch_id]')];
    if (panels.length < 2) return;
    const all = await getJson('/api/buildings');
    const name = new Map(all.map((b) => [String(b.id), b.caption]));
    const T = { 0: 'Feuerwache', 2: 'Rettungswache', 5: 'Rettungshubschrauber', 6: 'Polizeiwache', 9: 'THW', 11: 'Bereitschaftspolizei', 12: 'SEG', 13: 'Polizeihubschrauber', 15: 'Wasserrettung', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache', 19: 'Polizeiwache', 20: 'Rettungswache', 21: 'Rettungshundestaffel', 24: 'Reiterstaffel', 25: 'Bergrettung', 26: 'Seenotrettung', 28: 'Hubschrauber (Seenotrettung)', 29: 'Autobahnpolizei' };
    const make = (attr, label, text) => {
      const vals = [...new Set(panels.map((p) => p.getAttribute(attr)))].map((v) => [v, text(v)]).sort((a, b) => a[1].localeCompare(b[1], 'de', { numeric: true }));
      if (vals.length < 2) return null;
      const s = el('select', { className: 'form-control input-sm', title: label }, el('option', { value: '' }, label), ...vals.map(([v, t]) => el('option', { value: v }, t)));
      s.addEventListener('change', run);
      return [attr, s];
    };
    const sels = [make('dispatch_id', 'Alle Leitstellen', (v) => name.get(v) || 'Ohne Leitstelle'), make('building_type_id', 'Alle Arten', (v) => T[v] || 'Art ' + v)].filter(Boolean);
    if (!sels.length) return;
    function run() { panels.forEach((p) => p.classList.toggle('lga-hide', sels.some(([a, s]) => s.value && p.getAttribute(a) !== s.value))); }
    panels[0].before(el('div', { id: 'lga-bar' }, ...sels.map((x) => x[1])));
  }

  const go = (fn) => Promise.resolve().then(fn).catch((e) => console.warn('[Gebäudeansicht]', e));
  if (vid) { if (S.fit) go(fitting); return; }
  if (S.confirm || S.confirmExt) go(confirmLinks);
  if (/\/personals$/.test(path)) { if (S.schooling) go(schooling); return; }
  if (/\/expand$/.test(path)) return;
  if (S.fms) go(fmsSwitch);
  go(vehicleTable);
  if (S.dispatch) go(dispatchChooser);
  if (S.school) go(schoolFilter);
})();
