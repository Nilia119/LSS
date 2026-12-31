// ==UserScript==
// @name         LSS Profil
// @namespace    lss-profil
// @version      0.1.0
// @description  Übersichtliche Spielerprofile: Seitenleiste mit Bild, Dienstgrad, Credits, Verband und Auszeichnungen, Gebäudeliste nach Leitstellen mit Suche und Sprung zur Karte, Auszeichnungen als Liste und ein Fenster zum Bearbeiten von Text und Bild.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssProfil.v1';
  const LSZ_OPTIONS = [
    { "k": "side", "t": "bool", "d": true, "l": "Seitenleiste mit Bild und Angaben" },
    { "k": "list", "t": "bool", "d": true, "l": "Gebäudeliste mit Suche", "h": "Nur bei Profilen, deren Karte das Spiel dir zeigt." },
    { "k": "awards", "t": "bool", "d": true, "l": "Auszeichnungen als Liste" },
    { "k": "edit", "t": "bool", "d": true, "l": "Profiltext und Bild in einem Fenster bearbeiten" }
  ];
  const m = location.pathname.match(/^\/profile\/(\d+)\/?$/);
  if (window.__lssProfil || !m) return;
  window.__lssProfil = { kind: LSZ_KIND };
  const cfg = {};
  LSZ_OPTIONS.forEach((o) => { cfg[o.k] = o.d; });
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const ID = +m[1], own = ID === +window.user_id;
  const info = document.getElementById('userinfo'), tabs = document.getElementById('tabs'), panes = document.querySelector('.tab-content');
  if (!info || !tabs || !panes) return;
  const TYPES = { 0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus', 5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW-Bundesschule', 11: 'Bereitschaftspolizei', 12: 'Schnelleinsatzgruppe (SEG)', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum', 15: 'Wasserrettung', 16: 'Verbandszellen', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)', 20: 'Rettungswache (Kleinwache)', 21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel', 25: 'Bergrettungswache', 26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)', 29: 'Autobahnpolizei' };
  const byName = (a, b) => a.localeCompare(b, 'de', { numeric: true });
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(4).filter((k) => k != null && k !== false));
    return el;
  }
  const line = 'rgba(128,128,128,.35)';
  document.head.append(h('style', { id: 'lpr-style' }, `
  #lpr{display:flex;gap:20px;align-items:flex-start}#lpr-main{flex:1;min-width:0}
  #lpr>#userinfo{flex:0 0 230px;margin:0;padding:0 0 12px;border:0;position:sticky;top:8px;max-height:98vh;overflow:auto}
  #lpr>#userinfo h1{font-size:24px;margin:8px 0;overflow-wrap:anywhere}
  .lpr-pic{display:block;width:100%;max-height:230px;object-fit:contain;border-radius:6px;background:rgba(128,128,128,.12)}
  .lpr-dl{margin:0 0 12px}.lpr-dl dt{font-weight:normal;opacity:.75;font-size:12px}.lpr-dl dd{margin:0 0 8px;font-size:14px}
  .lpr-aw{display:flex;gap:10px}.lpr-aw span{display:flex;align-items:center;gap:4px}
  .lpr-dot{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.4)}
  .lpr-gold{background:#e6b422}.lpr-silver{background:#c0c4c8}.lpr-bronze{background:#b87333}
  .lpr-act{display:flex;flex-direction:column;gap:4px}.lpr-act .btn{float:none!important;width:100%;text-align:center}.lpr-act .btn-group{float:none!important;display:block}
  .lpr-act .btn-group>.dropdown-menu{position:static;float:none;width:100%}
  .lpr-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.lpr-tools .form-control{width:auto;flex:1 1 180px}
  .lpr-group>summary{cursor:pointer;padding:6px 8px;font-weight:bold;border-bottom:1px solid ${line};display:list-item}
  .lpr-b{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:3px 8px 3px 22px;border-bottom:1px solid ${line}}
  .lpr-b small{opacity:.75}
  .lpr-award{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;padding:5px 8px;border-bottom:1px solid ${line}}
  .lpr-award img{width:40px;height:40px;object-fit:contain}.lpr-award small{opacity:.8;display:block}.lpr-award>span{display:flex;gap:6px;align-items:center}
  #lpr-dlg{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center}
  #lpr-dlg>div{width:min(760px,96vw);max-height:94vh;overflow:auto;padding:16px;border-radius:8px;background:#fff;color:#222}
  #lpr-dlg.dark>div{background:#2b2f35;color:#eee}#lpr-dlg h3{margin:0 0 12px;font-size:18px;color:inherit}
  #lpr-dlg textarea{width:100%;height:38vh;background:inherit;color:inherit;border:1px solid ${line};border-radius:4px;padding:8px;font:inherit}
  #lpr-dlg hr{border-color:${line};margin:14px 0}.lpr-new{max-width:200px;max-height:200px;display:block;margin:8px 0}.lpr-new[hidden]{display:none}#lpr-dlg input[type=file]{color:inherit;margin-top:6px}
  @media(max-width:700px){#lpr{display:block}#lpr>#userinfo{position:static;max-height:none}.lpr-pic{max-height:150px}}`));

  const awards = [...document.querySelectorAll('#profile_awards .grid-item')].map((el) => {
    const img = el.querySelector('img'), src = img ? img.getAttribute('src') : '';
    return { name: clean((el.querySelector('.grid-item-header') || {}).textContent), text: clean((el.querySelector('.grid-item-text') || {}).textContent), src, level: (src.match(/_(gold|silver|bronze)_/) || [])[1] || '' };
  });
  const LEVEL = { gold: 'Gold', silver: 'Silber', bronze: 'Bronze' };
  const dot = (l) => h('span', { class: 'lpr-dot lpr-' + l });

  /* ---------- Seitenleiste ---------- */
  function sidebar() {
    const rows = [];
    const head = info.querySelector('h1');
    // Alles hinter der Überschrift sind Zeilen „Name: Wert“, getrennt durch Umbrüche
    let cur = [];
    const flush = () => {
      const t = clean(cur.map((n) => n.textContent).join(' '));
      if (t) {
        const c = t.match(/^([\d.]+) verdiente Credits/), kv = t.match(/^([^:]{2,30}):\s*(.+)$/), a = cur.map((n) => n.nodeType === 1 && (n.matches('a') ? n : n.querySelector('a'))).find(Boolean);
        if (c) rows.push(['Verdiente Credits', c[1]]);
        else if (kv) rows.push([kv[1].replace('Anmelde-Datum', 'Dabei seit'), a || kv[2]]);
        else rows.push(['', t]);
      }
      cur = [];
    };
    const drop = [];
    for (let n = head && head.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType === 1 && n.matches('.btn-group,.btn')) continue;
      drop.push(n);
      if (n.nodeName === 'BR') flush(); else cur.push(n);
    }
    flush();
    if (!rows.length) return;   // Aufbau unbekannt: lieber alles lassen, wie es ist
    drop.forEach((n) => { if (n.nodeType === 1) n.hidden = true; else n.remove(); });
    rows.forEach((x) => { if (x[1].nodeType) x[1].hidden = false; });
    const pic = document.querySelector('#profile_text_photo img[src*="avatar"], #profile_text_photo > img');
    const n = (l) => awards.filter((a) => a.level === l).length;
    const dl = h('dl', { class: 'lpr-dl' }, rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
      awards.length ? [h('dt', {}, 'Auszeichnungen (' + awards.length + ')'), h('dd', { class: 'lpr-aw' }, Object.keys(LEVEL).filter(n).map((l) => h('span', { title: LEVEL[l] }, dot(l), String(n(l)))))] : null);
    const act = h('div', { class: 'lpr-act' });
    [...info.children].filter((e) => e.matches('.btn,.btn-group:not(.hidden)')).forEach((e) => act.append(e));
    if (pic) info.prepend(h('img', { class: 'lpr-pic', src: pic.getAttribute('src'), alt: 'Profilbild' }));
    info.append(dl, act);
    const main = h('div', { id: 'lpr-main' }), wrap = h('div', { id: 'lpr' });
    info.before(wrap);
    wrap.append(info, main);
    main.append(tabs, panes);
    const fit = () => { try { window.xy_map.invalidateSize(); } catch (e) { /* keine Karte */ } };
    setTimeout(fit, 0);
    setTimeout(fit, 800);
  }

  /* ---------- Gebäudeliste ---------- */
  function addTab(id, label, first) {
    const pane = h('div', { id, role: 'tabpanel', class: 'tab-pane' });
    const a = h('a', { href: '#' + id, role: 'tab', 'aria-controls': id, onclick: (e) => { e.preventDefault(); show(a); if (first) { first(pane, a); first = null; } } }, label);
    tabs.append(h('li', { role: 'presentation' }, a));
    panes.append(pane);
    return pane;
  }
  const show = (a) => { if (window.jQuery && window.jQuery.fn.tab) window.jQuery(a).tab('show'); };
  async function loadBuildings() {
    const get = (u) => (window.__lssData ? window.__lssData.get(u) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
    if (own) return (await get('/api/buildings')).map((b) => ({ id: b.id, name: b.caption, type: b.building_type, small: b.small_building, ls: b.leitstelle_building_id, lat: b.latitude, lng: b.longitude }));
    // dieselbe Abfrage, mit der die Profilseite ihre Karte füllt
    const r = await get('/building/buildings_json?load_alliance_buildings=false&user_to_load_id=' + ID);
    return (r.buildings || []).filter((b) => b.user_id === ID).map((b) => ({ id: b.id, name: b.name, type: b.building_type, ls: b.lbid, lat: b.latitude, lng: b.longitude, addr: b.address }));
  }
  let ring = null;
  function jump(b) {
    const a = tabs.querySelector('a[href="#profile_map"]');
    show(a);
    setTimeout(() => {
      try {
        window.xy_map.invalidateSize();
        const map = (profileBuildingMarkers.find((x) => x._map) || {})._map;   // Variable der Profilseite
        map.setView([b.lat, b.lng], 16, { animate: false });
        if (ring) ring.remove();
        ring = window.L.circleMarker([b.lat, b.lng], { radius: 26, color: '#ff2d2d', weight: 4, fill: false, interactive: false }).addTo(map);
        const old = ring;
        setTimeout(() => old.remove(), 6000);
      } catch (e) { console.warn('[Profil]', e); }
      document.getElementById('map').scrollIntoView({ block: 'nearest' });
    }, 200);
  }
  async function drawList(pane, tab) {
    pane.textContent = 'Gebäude werden geladen …';
    let list;
    try { list = await loadBuildings(); } catch (e) { pane.textContent = 'Gebäude konnten nicht geladen werden (' + e.message + ').'; return; }
    tab.textContent = 'Gebäude (' + list.length + ')';
    const label = (b) => (TYPES[b.type] || 'Gebäudeart ' + b.type) + (b.small && !/Klein/.test(TYPES[b.type]) ? ' (Kleinwache)' : '');
    const kinds = [...new Set(list.map(label))].sort(byName);
    const q = h('input', { type: 'search', class: 'form-control', placeholder: 'Name oder Adresse suchen', oninput: () => draw() });
    const t = h('select', { class: 'form-control', 'aria-label': 'Gebäudeart', onchange: () => draw() }, h('option', { value: '' }, 'Alle Gebäudearten'), kinds.map((k) => h('option', { value: k }, k + ' (' + list.filter((b) => label(b) === k).length + ')')));
    const out = h('div', {});
    const names = new Map(list.filter((b) => b.type === 7).map((b) => [b.id, b.name]));
    const row = (b) => h('div', { class: 'lpr-b' }, h('span', {}, h('a', { href: '/buildings/' + b.id }, b.name), b.addr ? [h('br'), h('small', {}, b.addr)] : null), h('small', {}, label(b)), h('button', { type: 'button', class: 'btn btn-default btn-xs', title: 'Auf der Karte zeigen', onclick: () => jump(b) }, h('span', { class: 'glyphicon glyphicon-map-marker' })));
    function draw() {
      const s = q.value.trim().toLowerCase(), hit = list.filter((b) => (!t.value || label(b) === t.value) && (!s || (b.name + ' ' + (b.addr || '')).toLowerCase().includes(s)));
      const groups = new Map();
      hit.forEach((b) => { const k = b.type === 7 ? b.id : names.has(b.ls) ? b.ls : 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b); });
      const order = [...groups].sort((a, b) => (a[0] ? 0 : 1) - (b[0] ? 0 : 1) || byName(names.get(a[0]) || '', names.get(b[0]) || ''));
      out.replaceChildren(...(order.length ? order.map(([k, bs]) => {
        const d = h('details', { class: 'lpr-group' }, h('summary', {}, (k ? names.get(k) : 'Ohne Leitstelle') + ' (' + bs.length + ')'));
        const fill = () => { if (d.children.length === 1) d.append(...bs.sort((a, b) => (b.type === 7) - (a.type === 7) || byName(a.name, b.name)).map(row)); };
        d.addEventListener('toggle', () => { if (d.open) fill(); });
        if (s || t.value || order.length === 1) { fill(); d.open = true; }
        return d;
      }) : [h('p', {}, 'Nichts gefunden.')]));
    }
    pane.replaceChildren(h('div', { class: 'lpr-tools' }, q, t), out);
    draw();
  }

  /* ---------- Auszeichnungen ---------- */
  function awardList() {
    const pane = document.getElementById('profile_awards');
    if (!pane || !awards.length) return;
    const grid = [...pane.children];
    const q = h('input', { type: 'search', class: 'form-control', placeholder: 'Auszeichnung suchen', oninput: () => draw() });
    const l = h('select', { class: 'form-control', 'aria-label': 'Stufe', onchange: () => draw() }, h('option', { value: '' }, 'Alle Stufen'), Object.keys(LEVEL).filter((k) => awards.some((a) => a.level === k)).map((k) => h('option', { value: k }, LEVEL[k] + ' (' + awards.filter((a) => a.level === k).length + ')')));
    const out = h('div', {});
    const rows = awards.slice().sort((a, b) => byName(a.name, b.name)).map((a) => ({ a, el: h('div', { class: 'lpr-award' }, h('img', { src: a.src, alt: '', loading: 'lazy' }), h('div', {}, h('b', {}, a.name), h('small', {}, a.text)), h('span', {}, a.level ? [dot(a.level), LEVEL[a.level]] : '')) }));
    const draw = () => { const s = q.value.trim().toLowerCase(); const hit = rows.filter((r) => (!l.value || r.a.level === l.value) && (!s || (r.a.name + ' ' + r.a.text).toLowerCase().includes(s))); out.replaceChildren(...(hit.length ? hit.map((r) => r.el) : [h('p', {}, 'Nichts gefunden.')])); };
    grid.forEach((e) => { e.hidden = true; e.style.display = 'none'; });
    pane.append(h('div', { class: 'lpr-tools' }, q, l), out);
    draw();
    const tab = tabs.querySelector('a[href="#profile_awards"]');
    if (tab) tab.textContent = 'Auszeichnungen (' + awards.length + ')';
  }

  /* ---------- Bearbeiten ---------- */
  async function form(url, sel) {
    const r = await fetch(url, { credentials: 'include' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const f = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector(sel);
    if (!f) throw new Error('Formular nicht gefunden');
    return f;
  }
  async function send(f, data) {
    const r = await fetch(f.getAttribute('action'), { method: 'POST', credentials: 'include', body: data });
    if (!r.ok) throw new Error('HTTP ' + r.status);
  }
  async function edit() {
    const dark = document.body.classList.contains('dark') || document.documentElement.classList.contains('dark') || /^rgb\((\d+), (\d+), (\d+)/.test(getComputedStyle(document.body).backgroundColor) && +RegExp.$1 + +RegExp.$2 + +RegExp.$3 < 380;
    const box = h('div', { role: 'dialog', 'aria-label': 'Profil bearbeiten' }, h('h3', {}, 'Profil bearbeiten'), 'Wird geladen …');
    const dlg = h('div', { id: 'lpr-dlg', class: dark ? 'dark' : '' }, box);
    const close = () => { dlg.remove(); document.removeEventListener('keydown', key, true); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (!area || area.value === start || confirm('Änderungen am Profiltext verwerfen?')) close(); } };
    let area = null, start = '';
    document.body.append(dlg);
    document.addEventListener('keydown', key, true);
    try {
      const [ft, fp] = await Promise.all([form('/profile/edit', 'form[action="/profile"]'), form('/avatar', 'form[action="/avatar/upload"]')]);
      const src = ft.querySelector('textarea'), badge = ft.querySelector('input[type=checkbox][name="profile[show_premium_badge]"]');
      start = src.value;
      area = h('textarea', { 'aria-label': 'Profiltext', value: start });
      const count = h('small', {}, start.length + ' Zeichen');
      area.addEventListener('input', () => { count.textContent = area.value.length + ' Zeichen'; });
      const prem = badge ? h('input', { type: 'checkbox', checked: badge.checked }) : null;
      const file = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Neues Profilbild' }), prev = h('img', { class: 'lpr-new', alt: 'Vorschau', hidden: true }), msg = h('p', { class: 'text-danger' });
      file.addEventListener('change', () => { const f = file.files[0]; prev.hidden = !f; if (f) prev.src = URL.createObjectURL(f); });
      const save = h('button', { type: 'button', class: 'btn btn-success', onclick: async () => {
        save.disabled = true;
        msg.textContent = '';
        try {
          if (area.value !== start || (prem && prem.checked !== badge.checked)) {
            src.value = area.value;
            if (prem) badge.checked = prem.checked;
            await send(ft, new FormData(ft));
          }
          if (file.files[0]) {
            const d = new FormData(fp);
            d.set(fp.querySelector('input[type=file]').name, file.files[0]);
            await send(fp, d);
          }
          location.reload();
        } catch (e) { msg.textContent = 'Speichern hat nicht geklappt (' + e.message + ').'; save.disabled = false; }
      } }, 'Speichern');
      box.replaceChildren(h('h3', {}, 'Profil bearbeiten'), h('b', {}, 'Profiltext'), area, count,
        prem ? h('div', {}, h('label', { style: 'font-weight:normal' }, prem, ' Premium-Abzeichen im Profil anzeigen')) : '', h('hr'), h('b', {}, 'Neues Profilbild'), file, prev, h('hr'), msg,
        save, ' ', h('button', { type: 'button', class: 'btn btn-default', onclick: close }, 'Abbrechen'));
      area.focus();
    } catch (e) { box.replaceChildren(h('h3', {}, 'Profil bearbeiten'), h('p', {}, 'Konnte nicht geladen werden (' + e.message + ').'), h('button', { type: 'button', class: 'btn btn-default', onclick: close }, 'Schließen')); }
  }

  if (cfg.side) sidebar();
  if (cfg.list && document.getElementById('profile_map')) addTab('lpr-buildings', 'Gebäude', drawList);
  if (cfg.awards) awardList();
  if (cfg.edit && own) {
    // ein Knopf statt zwei
    info.querySelectorAll('a[href="/avatar"]').forEach((a) => { a.style.display = 'none'; });
    info.querySelectorAll('a[href="/profile/edit"]').forEach((a) => a.append(' Profil bearbeiten'));
    document.addEventListener('click', (e) => {
    const a = e.target.closest('#userinfo a[href="/profile/edit"], #userinfo a[href="/avatar"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    edit();
    }, true);
  }
})();
