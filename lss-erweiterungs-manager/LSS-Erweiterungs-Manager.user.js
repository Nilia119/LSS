// ==UserScript==
// @name         LSS Erweiterungs-Manager
// @namespace    lss-erweiterungs-manager
// @version      0.1.0
// @description  Erweiterungen, Lagerräume, Ausbaustufen und Spezialisierungen für viele Gebäude auf einmal bauen, nur mit Credits und nie ohne Nachfrage. Dazu alles, was gerade im Bau ist, und Erweiterungen gesammelt ein- oder ausschalten.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssErweiterungsManager.v1';
  const PRICE_KEY = 'lssErweiterungsManager.preise';
  if (window.__lssErweiterungsManager || window.top !== window || location.pathname !== '/') return;

  /*
   * Was es zu bauen gibt und was es kostet, liest das Script von den Gebäudeseiten des Spiels.
   * Es gibt keine eigene Preisliste. Vor jedem Bau wird die Seite des Gebäudes noch einmal geöffnet:
   * Gebaut wird nur, wenn dort der Knopf mit genau dem bestätigten Preis steht. Coins kommen nie vor.
   */
  const DEFAULTS = { theme: 'dark', pause: 250 };
  let S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const TYPES = { 0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule', 4: 'Krankenhaus', 5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache', 7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW-Bundesschule', 11: 'Bereitschaftspolizei', 12: 'Schnelleinsatzgruppe (SEG)', 13: 'Polizeihubschrauberstation', 14: 'Bereitstellungsraum', 15: 'Wasserrettung', 16: 'Verbandszellen', 17: 'Polizei-Sondereinheiten', 18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)', 20: 'Rettungswache (Kleinwache)', 21: 'Rettungshundestaffel', 22: 'Großer Komplex', 23: 'Kleiner Komplex', 24: 'Reiterstaffel', 25: 'Bergrettungswache', 26: 'Seenotrettungswache', 27: 'Schule für Seefahrt und Seenotrettung', 28: 'Hubschrauberstation (Seenotrettung)', 29: 'Autobahnpolizei' };
  const num = new Intl.NumberFormat('de-DE');
  const cr = (n) => num.format(n) + ' Credits';
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const price = (t) => { const m = clean(t).match(/([\d.]+)\s*Credits/); return m ? +m[1].replace(/\./g, '') : null; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const getJson = (u, force) => (window.__lssData ? window.__lssData.get(u, { force: !!force }) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
  const getDoc = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((t) => new DOMParser().parseFromString(t, 'text/html'));
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'checked' || k === 'disabled' || k === 'value' || k === 'selected') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter((k) => k != null && k !== false));
    return el;
  }

  /* ---------- Seiten lesen ---------- */
  // Alle Bauknöpfe für Credits einer Gebäudeseite: { 'ext:5': { kind, id, name, price, time, href, off, need } }
  function readBuilding(doc) {
    const out = {};
    const add = (kind, id, a) => {
      const tr = a.closest('tr');
      if (!tr) return;
      const b = tr.cells[0].querySelector('b');
      const name = clean(b ? b.textContent : [...tr.cells[0].childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '));
      out[kind + ':' + id] = { kind, id, name: name || id, price: price(a.textContent), time: clean(tr.cells[1] && tr.cells[1].textContent), href: a.getAttribute('href'), off: a.classList.contains('disabled'), need: tr.cells[2] && !tr.cells[2].contains(a) ? clean(tr.cells[2].textContent) : '' };
    };
    doc.querySelectorAll('a[data-method="post"]').forEach((a) => {
      const u = a.getAttribute('href') || '';
      let m;
      if ((m = u.match(/\/extension\/credits\/(\d+)/))) add('ext', m[1], a);
      else if ((m = u.match(/\/storage_upgrade\/credits\/([a-z0-9_]+)/))) add('lager', m[1], a);
      else if (/^\/building_specializations\?/.test(u) && /pay_with=credits/.test(u) && (m = u.match(/[?&]type=([a-z0-9_]+)/))) add('spez', m[1], a);
    });
    return out;
  }
  // Preis bis zur Stufe n, von der aktuellen Stufe aus: { 5: { price, href } }
  function readLevels(doc) {
    const out = {};
    doc.querySelectorAll('a[href*="/expand_do/credits"]').forEach((a) => {
      const m = a.getAttribute('href').match(/level=(\d+)/);
      if (m) out[+m[1] + 1] = { price: price(a.textContent), href: a.getAttribute('href'), method: a.getAttribute('data-method') };
    });
    return out;
  }

  /* ---------- Daten ---------- */
  let OWN = [], ALL = [], CREDITS = null;
  const isAlly = () => view.side === 'ally';
  const src = () => (isAlly() ? ALL : OWN);
  const keyOf = (b) => b.building_type + (b.small_building ? 'k' : '');
  const typeLabel = (k) => { const t = parseInt(k, 10); return (TYPES[t] || 'Gebäudeart ' + t) + (/k$/.test(k) && !/Klein/.test(TYPES[t]) ? ' (Kleinwache)' : ''); };
  const exts = (b) => b.extensions || [];
  const stores = (b) => b.storage_upgrades || [];
  const has = (b, it) => (it.kind === 'ext' ? exts(b).some((e) => String(e.type_id) === it.id) : it.kind === 'lager' ? stores(b).some((e) => String(e.type_id) === it.id) : false);
  async function load(force) {
    [OWN, ALL] = await Promise.all([getJson('/api/buildings', force), getJson('/api/alliance_buildings', force).catch(() => [])]);
    if (!Array.isArray(ALL)) ALL = [];
    await loadCredits();
  }
  async function loadCredits() {
    try { CREDITS = (await fetch('/api/userinfo', { credentials: 'include' }).then((r) => r.json())).credits_user_current; } catch (e) { CREDITS = null; }
  }

  // Preise je Gebäudeart, 7 Tage gemerkt: { 'own:0k': { at, items: {...}, from: Stufe, levels: {...} } }
  let PRICES = {};
  try { PRICES = JSON.parse(localStorage.getItem(PRICE_KEY)) || {}; } catch (e) { PRICES = {}; }
  async function catalog(key, force) {
    const ck = view.side + ':' + key, old = PRICES[ck];
    if (old && !force && Date.now() - old.at < 7 * 864e5) return old;
    const list = src().filter((b) => keyOf(b) === key);
    const items = {};
    const known = {};
    list.forEach((b) => { exts(b).forEach((e) => { known['ext:' + e.type_id] = e.caption; }); stores(b).forEach((e) => { known['lager:' + e.type_id] = e.upgrade_type; }); });
    const read = async (b) => Object.entries(readBuilding(await getDoc('/buildings/' + b.id))).forEach(([k, v]) => { if (!items[k] || items[k].off) items[k] = { kind: v.kind, id: v.id, name: v.name, price: v.price, time: v.time, need: v.need, off: v.off }; });
    const least = list.slice().sort((a, b) => exts(a).length + stores(a).length - exts(b).length - stores(b).length);
    if (least[0]) await read(least[0]);
    // Was dort schon gebaut war, steht nur bei einem Gebäude, dem es noch fehlt
    for (let i = 0; i < 8; i++) {
      const miss = Object.keys(known).filter((k) => !items[k]);
      const next = least.find((b) => !b._gelesen && miss.some((k) => { const [kind, id] = k.split(':'); return !has(b, { kind, id }); }));
      if (!next) break;
      next._gelesen = true;
      await read(next);
      await sleep(S.pause);
    }
    list.forEach((b) => { delete b._gelesen; });
    const res = { at: Date.now(), items, levels: {}, from: 0 };
    const low = list.filter((b) => b.level != null).sort((a, b) => a.level - b.level)[0];
    if (low) { try { const l = readLevels(await getDoc('/buildings/' + low.id + '/expand')); res.from = low.level; Object.entries(l).forEach(([n, x]) => { res.levels[n] = x.price; }); } catch (e) { /* nicht ausbaubar */ } }
    PRICES[ck] = res;
    try { localStorage.setItem(PRICE_KEY, JSON.stringify(PRICES)); } catch (e) { /* dann nur bis zum Neuladen */ }
    return res;
  }
  const levelPrice = (cat, from, to) => (cat.levels[to] == null || from < cat.from ? null : cat.levels[to] - (from > cat.from ? cat.levels[from] : 0));

  /* ---------- Bauen ---------- */
  async function post(href, method) {
    const token = (document.querySelector('meta[name="csrf-token"]') || {}).content;
    const opt = { credentials: 'include' };
    if (method !== 'get') {
      if (!token) throw new Error('Sicherheitsschlüssel der Seite fehlt');
      Object.assign(opt, { method: 'POST', headers: { 'X-CSRF-Token': token }, body: new URLSearchParams({ authenticity_token: token }) });
    }
    const r = await fetch(href, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
  }
  // job: { b, label, price, kind, id | to }
  async function buildOne(j) {
    let link;
    if (j.kind === 'stufe') {
      link = readLevels(await getDoc('/buildings/' + j.b.id + '/expand'))[j.to];
      if (!link) throw new Error('Stufe wird nicht angeboten');
    } else {
      link = readBuilding(await getDoc('/buildings/' + j.b.id))[j.kind + ':' + j.id];
      if (!link) throw new Error('wird hier nicht angeboten');
      if (link.off) throw new Error(link.need ? 'Voraussetzung fehlt: ' + link.need : 'gerade nicht möglich');
      link.method = 'post';
    }
    if (/coins/i.test(link.href)) throw new Error('nur Credits erlaubt');
    if (link.price !== j.price) throw new Error('Preis ist ' + (link.price == null ? 'unklar' : cr(link.price)) + ' statt ' + cr(j.price));
    await post(link.href, link.method || 'get');
    if (j.kind === 'ext') exts(j.b).push({ caption: j.label, available: false, enabled: true, type_id: +j.id });
    if (j.kind === 'spez') j.b.specialization = { type: j.id };
    if (j.kind === 'lager') stores(j.b).push({ upgrade_type: j.label, available: false, type_id: j.id });
    if (j.kind === 'stufe') j.b.level = j.to;
  }
  let running = null;   // { stop }
  async function run(jobs, doOne, verb) {
    running = { stop: false };
    const log = [];
    let done = 0;
    render();
    const box = document.getElementById('lem-run');
    const show = () => {
      if (!box) return;
      box.replaceChildren(h('b', {}, done + ' von ' + jobs.length + ' ' + verb), ' ', running && !running.stop ? h('button', { class: 'lem-btn', onclick: () => { running.stop = true; } }, 'Anhalten') : '',
        h('ul', {}, log.slice(-12).map((x) => h('li', { class: 'err' }, x))));
    };
    show();
    let fails = 0;
    for (const j of jobs) {
      if (running.stop) { log.push('Angehalten, ' + (jobs.length - done - fails) + ' nicht mehr ausgeführt.'); break; }
      try { await doOne(j); done++; } catch (e) {
        fails++;
        log.push(j.b.caption + ': ' + e.message);
        if (/HTTP|fetch/i.test(e.message) && fails >= 3) { log.push('Nach mehreren Fehlern abgebrochen.'); break; }
      }
      show();
      await sleep(S.pause);
    }
    running = null;
    view.sel.clear();
    if (window.__lssData && window.__lssData.invalidate) { window.__lssData.invalidate('/api/buildings'); window.__lssData.invalidate('/api/alliance_buildings'); }
    await load(true).catch(() => {});
    view.note = [done + ' von ' + jobs.length + ' ' + verb + '.'].concat(log);
    render();
  }

  /* ---------- Oberfläche ---------- */
  const view = { tab: 'bauen', side: 'own', type: null, ls: '', q: '', item: null, to: 0, sel: new Set(), note: null };
  const CSS = `
  .lem{--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in:#14161a;--acc:#d9534f;--ok:#6fcf73;--err:#ff7b72;--btn:#33383f}
  .lem.light{--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#ddd;--in:#fff;--acc:#c9302c;--ok:#2a7d2a;--err:#c9302c;--btn:#f0f0f0}
  #lem-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lem-box{background:var(--bg);color:var(--fg);width:min(1200px,98vw);height:92vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lem-box *{box-sizing:border-box}
  #lem-box header{display:flex;gap:12px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lem-box h3{margin:0;font-size:16px;flex:1;color:var(--fg)}
  #lem-box .muted{color:var(--fg2)}#lem-box .err{color:var(--err)}#lem-box .ok{color:var(--ok)}
  #lem-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 14px;background:var(--bg2);border-bottom:1px solid var(--line)}
  #lem-tabs button{border:0;background:none;color:var(--fg2);padding:8px 12px;border-bottom:2px solid transparent}
  #lem-tabs button[aria-selected=true]{color:var(--fg);font-weight:600;border-bottom-color:var(--acc)}
  #lem-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lem-main{flex:1;display:flex;min-height:0}
  #lem-items{width:360px;max-width:42%;overflow:auto;border-right:1px solid var(--line)}
  #lem-list{flex:1;overflow:auto;padding:8px 14px;min-width:0}
  #lem-items button{display:grid;grid-template-columns:1fr auto;gap:0 8px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;color:var(--fg);padding:7px 14px}
  #lem-items button:hover{background:var(--bg3)}#lem-items button[aria-pressed=true]{background:var(--bg3);box-shadow:inset 3px 0 var(--acc)}
  #lem-items button span:nth-child(even){text-align:right;font-variant-numeric:tabular-nums}
  #lem-box table{width:100%;border-collapse:collapse}
  #lem-box td,#lem-box th{padding:4px 8px;border-bottom:1px solid var(--line);text-align:left;color:var(--fg);background:none}
  #lem-box td.r,#lem-box th.r{text-align:right;font-variant-numeric:tabular-nums}
  #lem-box label{margin:0;font-weight:normal;color:var(--fg)}
  #lem-box select,#lem-box input[type=text],#lem-box input[type=search]{background:var(--in);color:var(--fg);border:1px solid var(--line);border-radius:3px;padding:4px 6px;font:inherit}
  .lem-btn{border:1px solid var(--line);background:var(--btn);color:var(--fg);border-radius:4px;padding:4px 12px}
  .lem-btn.go{background:var(--acc);border-color:var(--acc);color:#fff}.lem-btn:disabled{opacity:.5}
  #lem-foot{border-top:1px solid var(--line);padding:8px 14px;background:var(--bg2);border-radius:0 0 8px 8px;max-height:40%;overflow:auto}
  #lem-foot ul{margin:4px 0 0;padding-left:18px}
  @media(max-width:700px){#lem-main{flex-direction:column}#lem-items{width:100%;max-width:none;max-height:40%;border-right:0;border-bottom:1px solid var(--line)}}`;
  function close() { if (running) return; const o = document.getElementById('lem-overlay'); if (o) o.remove(); document.removeEventListener('keydown', esc, true); }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function open() {
    close();
    if (!document.getElementById('lem-style')) document.head.append(h('style', { id: 'lem-style' }, CSS));
    document.body.append(h('div', { id: 'lem-overlay', class: 'lem' + (S.theme === 'light' ? ' light' : ''), onmousedown: (e) => { if (e.target.id === 'lem-overlay') close(); } },
      h('div', { id: 'lem-box', role: 'dialog', 'aria-label': 'Erweiterungs-Manager' }, h('div', { id: 'lem-list' }, 'Gebäude werden geladen …'))));
    document.addEventListener('keydown', esc, true);
    load(true).then(render).catch((e) => { const l = document.getElementById('lem-list'); if (l) l.textContent = 'Gebäude konnten nicht geladen werden (' + e.message + ').'; });
  }
  const TABS = [['bauen', 'Erweiterungen und Lager'], ['stufe', 'Ausbaustufen'], ['spez', 'Spezialisierung'], ['bau', 'Im Bau'], ['schalten', 'Ein- und ausschalten']];
  let gen = 0;
  function render() {
    const box = document.getElementById('lem-box');
    if (!box) return;
    const my = ++gen;
    const busy = !!running;
    const list = src();
    const keys = [...new Set(list.map(keyOf))].sort((a, b) => typeLabel(a).localeCompare(typeLabel(b), 'de'));
    if (view.tab !== 'bau' && (!view.type || !keys.includes(view.type))) view.type = keys.includes('0') ? '0' : keys[0];
    const setv = (o) => { Object.assign(view, o); view.note = null; render(); };
    const centers = list.filter((b) => b.building_type === 7).sort((a, b) => a.caption.localeCompare(b.caption, 'de', { numeric: true }));
    const search = h('input', { type: 'search', placeholder: 'Gebäude suchen', value: view.q, disabled: busy, oninput: (e) => { view.q = e.target.value; clearTimeout(search.t); search.t = setTimeout(() => { render(); const s = document.querySelector('#lem-bar input[type=search]'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 250); } });
    box.replaceChildren(
      h('header', {}, h('h3', {}, 'Erweiterungs-Manager'), CREDITS != null ? h('span', {}, 'Kontostand: ' + cr(CREDITS)) : null,
        h('button', { class: 'lem-btn', disabled: busy, title: 'Gebäude und Preise neu vom Spiel holen', onclick: () => { PRICES = {}; load(true).then(render); } }, 'Neu laden'),
        h('button', { class: 'lem-btn', disabled: busy, 'aria-label': 'Schließen', onclick: close }, '×')),
      h('div', { id: 'lem-tabs', role: 'tablist' }, TABS.map(([k, l]) => h('button', { role: 'tab', 'aria-selected': String(view.tab === k), disabled: busy, onclick: () => { view.sel.clear(); setv({ tab: k, item: null }); } }, l))),
      h('div', { id: 'lem-bar' },
        h('select', { disabled: busy, title: 'Eigene Gebäude oder Verband', onchange: (e) => { view.sel.clear(); setv({ side: e.target.value, item: null, type: null, ls: '' }); } }, [['own', 'Eigene Gebäude'], ['ally', 'Verbandsgebäude']].map(([v, l]) => h('option', { value: v, selected: view.side === v }, l))),
        view.tab === 'bau' ? null : h('select', { disabled: busy, title: 'Gebäudeart', onchange: (e) => { view.sel.clear(); setv({ type: e.target.value, item: null }); } }, keys.map((k) => h('option', { value: k, selected: view.type === k }, typeLabel(k) + ' (' + list.filter((b) => keyOf(b) === k).length + ')'))),
        centers.length > 1 ? h('select', { disabled: busy, title: 'Leitstelle', onchange: (e) => { view.sel.clear(); setv({ ls: e.target.value }); } }, h('option', { value: '' }, 'Alle Leitstellen'), centers.map((c) => h('option', { value: String(c.id), selected: view.ls === String(c.id) }, c.caption))) : null,
        search),
      h('div', { id: 'lem-main' }, h('div', { id: 'lem-items' }, 'Preise werden gelesen …'), h('div', { id: 'lem-list' })),
      h('div', { id: 'lem-foot' }, h('div', { id: 'lem-run' }, view.note ? h('ul', {}, view.note.map((x, i) => h('li', { class: i ? 'err' : 'ok' }, x))) : h('span', { class: 'muted' }, isAlly() ? 'Bei Verbandsgebäuden bezahlst du so, wie es das Spiel auf der Gebäudeseite vorsieht.' : 'Gebaut wird nur mit Credits und erst nach deiner Bestätigung.')), h('div', { id: 'lem-act' })));
    const el = { items: box.querySelector('#lem-items'), list: box.querySelector('#lem-list'), act: box.querySelector('#lem-act') };
    if (busy) { el.items.remove(); el.list.textContent = 'Bitte offen lassen, bis alles erledigt ist.'; return; }
    const inView = (b) => (view.tab === 'bau' || keyOf(b) === view.type) && (!view.ls || String(b.leitstelle_building_id) === view.ls) && (!view.q || b.caption.toLowerCase().includes(view.q.toLowerCase()));
    const shown = list.filter(inView).sort((a, b) => a.caption.localeCompare(b.caption, 'de', { numeric: true }));
    if (view.tab === 'bau') { el.items.remove(); drawBuilding(el, shown); return; }
    if (view.tab === 'schalten') { drawSwitch(el, shown); return; }
    catalog(view.type).then((cat) => {
      if (my !== gen || !document.getElementById('lem-box')) return;
      if (view.tab === 'stufe') drawLevels(el, shown, cat); else drawBuild(el, shown, cat);
    }).catch((e) => { if (my === gen) el.items.textContent = 'Preise konnten nicht gelesen werden (' + e.message + ').'; });
  }

  // Liste mit Haken. cols(b) liefert weitere Zellen, jobs(b) den Auftrag.
  function pickList(el, list, heads, cols, job, go) {
    const ids = new Set(list.map((b) => b.id));
    [...view.sel].forEach((id) => { if (!ids.has(id)) view.sel.delete(id); });
    const update = () => {
      const jobs = list.filter((b) => view.sel.has(b.id)).map(job).filter(Boolean);
      const sum = jobs.reduce((a, j) => a + (j.price || 0), 0);
      el.act.replaceChildren(h('button', { class: 'lem-btn go', disabled: !jobs.length, onclick: () => ask(el, jobs, sum, go) }, go.label(jobs, sum)));
      all.checked = list.length > 0 && view.sel.size === list.length;
      all.indeterminate = view.sel.size > 0 && !all.checked;
    };
    const boxes = [];
    const all = h('input', { type: 'checkbox', 'aria-label': 'Alle auswählen', onchange: () => { list.forEach((b) => (all.checked ? view.sel.add(b.id) : view.sel.delete(b.id))); boxes.forEach((c) => { c.checked = all.checked; }); update(); } });
    el.list.replaceChildren(list.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, all), h('th', {}, 'Gebäude (' + list.length + ')'), heads.map((x) => h('th', { class: 'r' }, x)))),
      h('tbody', {}, list.map((b) => {
        const c = h('input', { type: 'checkbox', id: 'lem-b' + b.id, checked: view.sel.has(b.id), onchange: () => { if (c.checked) view.sel.add(b.id); else view.sel.delete(b.id); update(); } });
        boxes.push(c);
        return h('tr', {}, h('td', {}, c), h('td', {}, h('label', { for: 'lem-b' + b.id }, b.caption), ' ', h('a', { href: '/buildings/' + b.id, target: '_blank', title: 'Im Spiel öffnen' }, '↗')), cols(b).map((x) => h('td', { class: 'r' }, x)));
      }))) : h('p', { class: 'muted' }, 'Hier ist nichts zu tun.'));
    update();
  }
  function ask(el, jobs, sum, go) {
    const low = !isAlly() && CREDITS != null && sum > CREDITS;
    el.act.replaceChildren(h('b', {}, go.question(jobs, sum)), h('span', { class: 'err' }, low ? ' Dafür reichen deine Credits nicht.' : ''), ' ',
      h('button', { class: 'lem-btn go', disabled: low, onclick: () => run(jobs, go.one, go.verb) }, go.yes), ' ', h('button', { class: 'lem-btn', onclick: render }, 'Abbrechen'));
  }
  const itemBtn = (it, on, count, sub, right) => h('button', { 'aria-pressed': String(on), onclick: () => { view.sel.clear(); view.item = it; view.note = null; render(); } }, h('span', {}, count.name), h('span', {}, count.n), h('span', { class: 'muted' }, sub), h('span', { class: 'muted' }, right));

  function drawBuild(el, list, cat) {
    const spez = view.tab === 'spez';
    const items = Object.entries(cat.items).filter(([, it]) => (it.kind === 'spez') === spez).map(([k, it]) => ({ k, it, miss: list.filter((b) => !has(b, it)) }));
    items.sort((a, b) => a.it.kind.localeCompare(b.it.kind) || a.it.name.localeCompare(b.it.name, 'de') || a.it.id.localeCompare(b.it.id, 'de', { numeric: true }));
    const dup = {};
    items.forEach((x) => { const n = x.it.kind + x.it.name; dup[n] = (dup[n] || 0) + 1; x.nr = dup[n]; });
    const label = (x) => x.it.name + (dup[x.it.kind + x.it.name] > 1 ? ' ' + x.nr : '');
    if (!view.item || !cat.items[view.item]) view.item = (items.find((x) => x.miss.length) || {}).k || null;
    el.items.replaceChildren(...(items.length ? items.map((x) => itemBtn(x.k, x.k === view.item, { name: label(x), n: spez ? '' : x.miss.length ? 'fehlt ' + x.miss.length + ' ×' : '✓' }, x.it.time, x.it.price != null ? cr(x.it.price) : '')) : [h('p', { class: 'muted', style: 'padding:10px 14px' }, 'Für diese Gebäudeart gibt es hier nichts zu bauen.')]));
    const cur = items.find((x) => x.k === view.item);
    if (!cur) { el.list.replaceChildren(); return; }
    const name = label(cur);
    let miss = cur.miss;
    // Spezialisierungen brauchen die passende Erweiterung, und es geht immer nur eine zur gleichen Zeit
    if (spez) miss = miss.filter((b) => !b.specialization);
    if (spez && cur.it.need) miss = miss.filter((b) => exts(b).some((e) => e.available && e.caption === cur.it.need));
    pickList(el, miss, ['Preis'], () => [cur.it.price != null ? cr(cur.it.price) : '?'], (b) => (cur.it.price != null ? { b, kind: cur.it.kind, id: cur.it.id, label: cur.it.name, price: cur.it.price } : null), {
      label: (j, s) => (j.length ? j.length + ' × bauen für ' + cr(s) : 'Gebäude auswählen'),
      question: (j, s) => j.length + ' × ' + name + ' für zusammen ' + cr(s) + ' bauen?',
      yes: 'Ja, bauen', verb: 'gebaut', one: buildOne
    });
    if (spez && !miss.length) el.list.replaceChildren(h('p', { class: 'muted' }, cur.it.need ? 'Kein Gebäude ohne Spezialisierung hat die nötige Erweiterung „' + cur.it.need + '“.' : 'Hier ist nichts zu tun.'));
  }

  function drawLevels(el, list, cat) {
    const targets = Object.keys(cat.levels).map(Number).sort((a, b) => a - b);
    if (!targets.includes(+view.item)) view.item = targets[targets.length - 1] || null;
    el.items.replaceChildren(...(targets.length ? targets.map((t) => { const n = list.filter((b) => b.level < t).length; return itemBtn(t, t === +view.item, { name: 'Bis Stufe ' + t, n: n ? n + ' Gebäude' : '✓' }, '', ''); }) : [h('p', { class: 'muted', style: 'padding:10px 14px' }, 'Hier lässt sich nichts ausbauen.')]));
    if (!view.item) { el.list.replaceChildren(); return; }
    const to = +view.item;
    pickList(el, list.filter((b) => b.level < to), ['Stufe jetzt', 'Preis'], (b) => { const p = levelPrice(cat, b.level, to); return [String(b.level), p != null ? cr(p) : '?']; },
      (b) => { const p = levelPrice(cat, b.level, to); return p != null ? { b, kind: 'stufe', to, price: p } : null; }, {
        label: (j, s) => (j.length ? j.length + ' × ausbauen für ' + cr(s) : 'Gebäude auswählen'),
        question: (j, s) => j.length + ' Gebäude für zusammen ' + cr(s) + ' auf Stufe ' + to + ' ausbauen?',
        yes: 'Ja, ausbauen', verb: 'ausgebaut', one: buildOne
      });
  }

  function drawBuilding(el, list) {
    const rows = [];
    list.forEach((b) => exts(b).map((e) => [e.caption, e]).concat(stores(b).map((e) => [e.upgrade_type, e])).forEach(([name, e]) => { if (e.available === false) rows.push({ b, name, at: e.available_at ? new Date(e.available_at) : null }); }));
    rows.sort((a, b) => (a.at || Infinity) - (b.at || Infinity));
    const fmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const left = (d) => { const m = Math.max(0, Math.round((d - Date.now()) / 60000)); return m >= 1440 ? Math.floor(m / 1440) + ' T. ' + Math.floor(m % 1440 / 60) + ' Std.' : m >= 60 ? Math.floor(m / 60) + ' Std. ' + m % 60 + ' Min.' : m + ' Min.'; };
    el.list.replaceChildren(rows.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Fertig', 'Noch', 'Erweiterung', 'Gebäude'].map((x) => h('th', {}, x)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.at ? fmt.format(r.at) : '?'), h('td', {}, r.at ? left(r.at) : ''), h('td', {}, r.name), h('td', {}, h('a', { href: '/buildings/' + r.b.id, target: '_blank' }, r.b.caption)))))) : h('p', { class: 'muted' }, 'Gerade ist nichts im Bau.'));
  }

  // Umschalten: das Spiel kennt nur „wechseln“, deshalb wird der Stand vorher auf der Gebäudeseite geprüft
  async function switchOne(j) {
    const a = [...(await getDoc('/buildings/' + j.b.id)).querySelectorAll('a[href*="/extension_ready/' + j.id + '/"]')][0];
    if (!a) throw new Error('lässt sich nicht umschalten');
    const nowOn = /nicht einsatzbereit/i.test(a.textContent);   // der Knopf nennt, was er tut
    if (nowOn === j.on) return;
    await post(a.getAttribute('href'), 'post');
  }
  function drawSwitch(el, list) {
    const items = {};
    list.forEach((b) => exts(b).forEach((e) => { if (!e.available) return; const it = items[e.type_id] = items[e.type_id] || { name: e.caption, on: 0, off: 0 }; if (e.enabled) it.on++; else it.off++; }));
    const keys = Object.keys(items).sort((a, b) => items[a].name.localeCompare(items[b].name, 'de') || a - b);
    const seen = {};
    keys.forEach((k) => { const it = items[k]; seen[it.name] = (seen[it.name] || 0) + 1; it.label = keys.filter((x) => items[x].name === it.name).length > 1 ? it.name + ' ' + seen[it.name] : it.name; });
    if (!items[view.item]) view.item = keys.find((k) => items[k].off) || keys[0] || null;
    el.items.replaceChildren(...(keys.length ? keys.map((k) => itemBtn(k, k === String(view.item), { name: items[k].label, n: items[k].off ? items[k].off + ' aus' : '' }, '', items[k].on + ' an')) : [h('p', { class: 'muted', style: 'padding:10px 14px' }, 'Keine Erweiterungen vorhanden.')]));
    if (!view.item) { el.list.replaceChildren(); return; }
    const id = String(view.item), state = (b) => (exts(b).find((e) => String(e.type_id) === id && e.available) || {}).enabled;
    const mine = list.filter((b) => state(b) !== undefined);
    const name = items[id].label;
    const pick = (on) => ({ label: () => '', question: (j) => j.length + ' × ' + name + (on ? ' einschalten?' : ' ausschalten?'), yes: 'Ja', verb: 'umgeschaltet', one: switchOne });
    const update = () => {
      const jobs = (on) => mine.filter((b) => view.sel.has(b.id) && state(b) !== on).map((b) => ({ b, id, on, price: 0 }));
      const btn = (on, l) => { const j = jobs(on); return h('button', { class: 'lem-btn', disabled: !j.length, onclick: () => ask(el, j, 0, pick(on)) }, j.length + ' ' + l); };
      el.act.replaceChildren(btn(true, 'einschalten'), ' ', btn(false, 'ausschalten'));
    };
    pickList(el, mine, ['Zustand'], (b) => [state(b) ? 'an' : h('span', { class: 'err' }, 'aus')], (b) => ({ b }), { label: () => '' });
    update();
    el.list.addEventListener('change', () => setTimeout(update));
  }

  /* ---------- Menü ---------- */
  function addEntry(tries) {
    if (document.getElementById('lem-nav')) return;
    const menu = document.querySelector('.dropdown-menu');
    if (!menu) { if (tries < 20) setTimeout(() => addEntry(tries + 1), 500); return; }
    menu.append(h('li', { id: 'lem-nav', role: 'presentation' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); open(); } }, 'Erweiterungs-Manager')));
  }
  addEntry(0);
  window.__lssErweiterungsManager = { kind: LSZ_KIND, open, readBuilding, readLevels };
})();
