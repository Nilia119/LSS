// ==UserScript==
// @name         LSS Erweiterungs-Manager
// @namespace    lss-erweiterungs-manager
// @version      0.2.2
// @description  Erweiterungen, Lagerräume, Ausbaustufen und Spezialisierungen für viele Gebäude auf einmal bauen, nur mit Credits und nie ohne Nachfrage. Dazu alles, was gerade im Bau ist, und Erweiterungen gesammelt ein- oder ausschalten.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const LSZ_MENU_VISIBLE = true;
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
    el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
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
  let state = null;     // Fortschritt oder letztes Ergebnis: { n, done, fails, verb, sum, now, from, log, end }
  // Kasten über der Liste: Balken (grün = erledigt, rot = Fehler), was gerade dran ist, am Ende das Ergebnis
  function status() {
    const box = document.getElementById('lem-status');
    if (!box) return;
    box.hidden = !state;
    if (!state) return;
    const x = state, at = x.done + x.fails, part = (n) => (n / x.n * 100).toFixed(2) + '%', left = at ? Math.ceil((Date.now() - x.from) / at * (x.n - at) / 1000) : 0;
    const cls = !x.end ? '' : x.done === x.n ? 'ok' : x.done ? 'warn' : 'err';
    const head = x.end ? (cls === 'ok' ? '✓ Fertig: ' : cls === 'warn' ? '⚠ ' : '✗ ') + x.done + ' von ' + x.n + ' ' + x.verb : at < x.n && !running.stop ? 'Wird ' + x.verb + ': ' + (at + 1) + ' von ' + x.n : running.stop ? 'Wird angehalten …' : 'Gebäude werden neu geladen …';
    box.className = cls;
    box.replaceChildren(
      h('div', { class: 'lem-st' }, h('b', { role: 'status' }, head), h('span', {}, x.sum ? cr(x.sum) + ' ausgegeben' : ''), h('span', { class: 'fill' }), x.end ? '' : h('b', {}, Math.floor(at / x.n * 100) + ' %'),
        x.end ? h('button', { class: 'lem-btn', 'aria-label': 'Ergebnis ausblenden', onclick: () => { state = null; status(); } }, '×') : h('button', { class: 'lem-btn all', disabled: running.stop || at >= x.n, onclick: () => { running.stop = true; status(); } }, 'Anhalten')),
      h('div', { class: 'lem-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': x.n, 'aria-valuenow': at }, h('i', { style: 'width:' + part(x.done) }), h('i', { class: 'bad', style: 'width:' + part(x.fails) })),
      x.end || at >= x.n || running.stop ? '' : h('div', { class: 'muted' }, 'Zurzeit: ' + x.now + (left > 1 ? ' · noch etwa ' + (left < 60 ? left + ' Sek.' : Math.ceil(left / 60) + ' Min.') : '')),
      x.log.length ? h('ul', {}, (x.end ? x.log : x.log.slice(-5)).map((t) => h('li', {}, t))) : '');
  }
  async function run(jobs, doOne, verb) {
    running = { stop: false };
    state = { n: jobs.length, done: 0, fails: 0, verb, sum: 0, now: '', from: Date.now(), log: [], end: false };
    const x = state;
    render();
    for (const j of jobs) {
      if (running.stop) { x.log.push('Angehalten, ' + (x.n - x.done - x.fails) + ' nicht mehr ausgeführt.'); break; }
      x.now = j.b.caption + ', ' + j.label;
      status();
      try { await doOne(j); x.done++; x.sum += j.price || 0; } catch (e) {
        x.fails++;
        x.log.push(j.b.caption + ', ' + j.label + ': ' + e.message);
        if (/HTTP|fetch/i.test(e.message) && x.fails >= 3) { x.log.push('Nach mehreren Fehlern abgebrochen.'); break; }
      }
      const next = jobs[x.done + x.fails];
      if (next) x.now = next.b.caption + ', ' + next.label;
      status();
      await sleep(S.pause);
    }
    view.pick.clear();
    view.ask = null;
    if (window.__lssData && window.__lssData.invalidate) { window.__lssData.invalidate('/api/buildings'); window.__lssData.invalidate('/api/alliance_buildings'); }
    await load(true).catch(() => {});
    running = null;
    x.end = true;
    render();
  }

  /* ---------- Oberfläche ----------
   * Eine Seite: alle Gebäudearten untereinander, je Art ein Knopf für Erweiterungen, Lager, Stufen und Spezialisierung.
   * Ein Klick klappt die Gebäude darunter auf, was fehlt, lässt sich direkt anklicken. Unten steht die Summe. */
  const view = { mode: 'bauen', side: 'own', ls: '', q: '', open: {}, limit: {}, pick: new Map(), ask: null };
  const KINDS = { ext: 'Erweiterungen', lager: 'Lagerräume', stufe: 'Ausbaustufen', spez: 'Spezialisierung' };
  const CSS = `
  .lem{--bg:#2b2b2b;--bg2:#222;--bg3:#383838;--fg:#f0f0f0;--fg2:#b5b5b5;--line:#454545;--in:#1c1c1c;--ok:#6fcf73;--err:#ff7b72;--btn:#4a4a4a}
  .lem.light{--bg:#fff;--bg2:#f4f4f4;--bg3:#e9ecef;--fg:#222;--fg2:#666;--line:#d5d5d5;--in:#fff;--ok:#2a7d2a;--err:#c9302c;--btn:#dcdfe3}
  #lem-overlay{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:14px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
  #lem-box{background:var(--bg);color:var(--fg);width:min(1500px,98vw);height:95vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5);overflow:hidden}
  #lem-box *{box-sizing:border-box}
  #lem-box header,#lem-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;background:var(--bg2)}
  #lem-box header{border-bottom:1px solid var(--line)}#lem-foot{border-top:1px solid var(--line);max-height:35vh;overflow:auto}
  #lem-box h3{margin:0;font-size:18px;color:var(--fg)}
  #lem-box h4{margin:18px 0 6px;font-size:17px;text-align:center;color:var(--fg)}#lem-box h4 small{color:var(--fg2)}
  #lem-box .muted{color:var(--fg2)}#lem-box .err{color:var(--err)}#lem-box .ok{color:var(--ok)}
  #lem-box .fill{flex:1}
  #lem-page{flex:1;overflow:auto;padding:0 14px 20px}
  .lem-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
  .lem-btn{border:0;border-radius:4px;padding:6px 12px;background:var(--btn);color:var(--fg);font-weight:500}
  .lem-btn:hover:not(:disabled){filter:brightness(1.15)}.lem-btn:disabled{opacity:.4}
  .lem-btn[aria-expanded=true]{outline:2px solid var(--fg);outline-offset:1px}
  .lem-btn.ext,.lem-btn.go{background:#1e8a50;color:#fff}.lem-btn.lager{background:#d98500;color:#fff}.lem-btn.stufe{background:#c9601a;color:#fff}.lem-btn.spez{background:#3c8080;color:#fff}.lem-btn.all{background:#d03545;color:#fff}.lem-btn.bau{background:#1c93a8;color:#fff}.lem-btn.sw{background:#6d46bf;color:#fff}.lem-btn.ally{background:#d01884;color:#fff}
  #lem-box table{width:100%;border-collapse:collapse;margin:10px 0 4px}
  #lem-box td,#lem-box th{padding:6px 10px;border:1px solid var(--line);text-align:center;vertical-align:middle;color:var(--fg);background:none}
  #lem-box thead th{border-width:0 0 2px;font-weight:700}#lem-box thead tr+tr th{background:var(--bg2);font-weight:400;border-width:0 0 1px}
  #lem-box td a{color:inherit}
  .lem-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
  .lem-chip{border:1px solid transparent;border-radius:11px;padding:1px 9px;background:var(--btn);color:var(--fg);font-size:13px;line-height:1.5}
  .lem-chip:hover:not(:disabled){border-color:var(--fg2)}.lem-chip:disabled{opacity:.45}
  .lem-chip.on{border-color:#3fae4a}.lem-chip.aus{border-color:#e05a50}
  .lem-chip[aria-pressed=true]{background:#1e8a50;border-color:#1e8a50;color:#fff;font-weight:600}
  .lem-chip small{opacity:.8}
  .lem-cfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:4px 16px;margin:10px 0;padding:10px 14px;background:var(--bg2);border-radius:6px}
  .lem-cfg p{grid-column:1/-1;margin:0}
  #lem-box label{margin:0;font-weight:400;color:var(--fg)}
  #lem-box select,#lem-box input[type=search]{background:var(--in);color:var(--fg);border:1px solid var(--line);border-radius:3px;padding:5px 7px;font:inherit;max-width:230px}
  #lem-status{padding:10px 14px 12px;background:var(--bg3);border-bottom:1px solid var(--line);border-left:6px solid #2f7fd0}#lem-status[hidden]{display:none}
  #lem-status.ok{border-left-color:#2fa84f}#lem-status.warn{border-left-color:#d98500}#lem-status.err{border-left-color:#d9433b;color:var(--fg)}
  .lem-st{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font-size:17px}.lem-st span{font-size:14px}#lem-status.ok .lem-st b{color:var(--ok)}
  .lem-bar{display:flex;height:16px;margin:8px 0 4px;border-radius:8px;overflow:hidden;background:var(--in)}.lem-bar i{background:#2fa84f;transition:width .3s}.lem-bar i.bad{background:#d9433b}
  #lem-status ul{margin:6px 0 0;padding-left:18px;max-height:22vh;overflow:auto;color:var(--err)}
  #lem-run{flex:1 1 300px}#lem-act{display:flex;flex-wrap:wrap;gap:8px;align-items:center}`;

  function close() { if (running) return; const o = document.getElementById('lem-overlay'); if (o) o.remove(); document.removeEventListener('keydown', esc, true); }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function open() {
    close();
    if (!document.getElementById('lem-style')) document.head.append(h('style', { id: 'lem-style' }, CSS));
    document.body.append(h('div', { id: 'lem-overlay', class: 'lem' + (S.theme === 'light' ? ' light' : ''), onmousedown: (e) => { if (e.target.id === 'lem-overlay') close(); } },
      h('div', { id: 'lem-box', role: 'dialog', 'aria-label': 'Erweiterungs-Manager' }, h('div', { id: 'lem-page' }, 'Gebäude werden geladen …'))));
    document.addEventListener('keydown', esc, true);
    load(true).then(render).catch((e) => { const l = document.getElementById('lem-page'); if (l) l.textContent = 'Gebäude konnten nicht geladen werden (' + e.message + ').'; });
  }

  /* ---------- Was fehlt ---------- */
  const byName = (a, b) => a.caption.localeCompare(b.caption, 'de', { numeric: true });
  const cat = (key) => PRICES[view.side + ':' + key];
  const shown = (key) => { const q = view.q.toLowerCase(); return src().filter((b) => (!key || keyOf(b) === key) && (!view.ls || String(b.leitstelle_building_id) === view.ls) && (!q || b.caption.toLowerCase().includes(q))).sort(byName); };
  // Mehrere Erweiterungen heißen im Spiel gleich, sie bekommen eine Nummer: [['ext:5', 'Name 2'], …]
  function numbered(list) {
    const n = {}, i = {};
    list.sort((a, b) => a[1].localeCompare(b[1], 'de') || a[0].localeCompare(b[0], 'de', { numeric: true }));
    list.forEach((x) => { n[x[1]] = (n[x[1]] || 0) + 1; });
    return list.map(([k, name]) => { i[name] = (i[name] || 0) + 1; return [k, n[name] > 1 ? name + ' ' + i[name] : name]; });
  }
  const itemsOf = (key, kind) => numbered(Object.entries((cat(key) || { items: {} }).items).filter(([, it]) => it.kind === kind).map(([k, it]) => [k, it.name]));
  const hidden = (key) => ((S.hide || {})[view.side + ':' + key] || []);
  // Zeilen einer Tabelle: [{ b, opts: [{ k, label, job, tip }] }]
  function rowsOf(key, kind) {
    const list = shown(key), c = cat(key);
    if (kind === 'schalten') {
      const names = switchNames(key);
      return list.map((b) => ({ b, opts: names.map(([id, label]) => { const e = exts(b).find((x) => String(x.type_id) === id && x.available); return e && { k: 'sw:' + id, label, state: e.enabled, job: { b, kind: 'sw', id, label, on: !e.enabled, price: 0 } }; }).filter(Boolean) })).filter((r) => r.opts.length);
    }
    if (!c) return [];
    if (kind === 'stufe') {
      const to = Object.keys(c.levels).map(Number).sort((a, b) => a - b);
      return list.filter((b) => b.level != null).map((b) => ({ b, opts: to.filter((n) => n > b.level).map((n) => ({ k: 'stufe', to: n, label: String(n), job: { b, kind: 'stufe', to: n, label: 'Stufe ' + n, price: levelPrice(c, b.level, n) } })) })).filter((r) => r.opts.length);
    }
    const hide = hidden(key), items = itemsOf(key, kind).filter(([k]) => !hide.includes(k));
    return list.map((b) => ({ b, opts: items.filter(([k]) => {
      const it = c.items[k];
      if (kind !== 'spez') return !has(b, it);
      // Spezialisierungen brauchen die passende Erweiterung, und es geht immer nur eine
      return !b.specialization && (!it.need || exts(b).some((e) => e.available && e.caption === it.need));
    }).map(([k, label]) => { const it = c.items[k]; return { k: kind === 'spez' ? 'spez' : k, id: it.id, label, tip: [it.price != null ? cr(it.price) : 'Preis unbekannt', it.time].filter(Boolean).join(', '), job: { b, kind, id: it.id, label, price: it.price } }; }) })).filter((r) => r.opts.length);
  }
  const switchNames = (key) => { const m = {}; src().filter((b) => keyOf(b) === key).forEach((b) => exts(b).forEach((e) => { if (e.available) m[e.type_id] = e.caption; })); return numbered(Object.entries(m)); };
  const pk = (r, o) => r.b.id + '|' + o.k;
  const picked = (r, o) => { const j = view.pick.get(pk(r, o)); return !!j && (o.to ? j.to >= o.to : o.k === 'spez' ? j.id === o.id : true); };
  const exact = (r, o) => { const j = view.pick.get(pk(r, o)); return !!j && (o.to ? j.to === o.to : o.k === 'spez' ? j.id === o.id : true); };
  const buyable = (o) => o.job.price != null;
  const sumOf = (jobs) => jobs.reduce((a, j) => a + (j.price || 0), 0);
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* dann nur bis zum Neuladen */ } };

  /* ---------- Seite ---------- */
  function setv(o) { Object.assign(view, { ask: null, note: null }, o); render(); }
  function render() {
    const box = document.getElementById('lem-box');
    if (!box) return;
    const busy = !!running, list = src(), old = document.getElementById('lem-page'), top = old ? old.scrollTop : 0;
    const centers = list.filter((b) => b.building_type === 7).sort(byName);
    const search = h('input', { type: 'search', placeholder: 'Wache suchen', 'aria-label': 'Wache suchen', value: view.q, disabled: busy, oninput: () => { clearTimeout(search.t); search.t = setTimeout(() => { view.q = search.value.trim(); page(); }, 250); } });
    const mode = (m, label, cls) => h('button', { class: 'lem-btn ' + cls, disabled: busy, 'aria-expanded': String(view.mode === m), onclick: () => { view.pick.clear(); setv({ mode: view.mode === m ? 'bauen' : m, open: {} }); } }, label);
    box.replaceChildren(
      h('header', {}, h('h3', {}, 'Erweiterungs-Manager'), CREDITS != null ? h('span', { class: 'ok' }, cr(CREDITS)) : null, h('span', { class: 'fill' }), search,
        centers.length > 1 ? h('select', { disabled: busy, 'aria-label': 'Leitstelle', onchange: (e) => { view.ls = e.target.value; page(); } }, h('option', { value: '' }, 'Alle Leitstellen'), centers.map((c) => h('option', { value: String(c.id), selected: view.ls === String(c.id) }, c.caption))) : null,
        mode('schalten', 'Ein- und ausschalten', 'sw'), mode('bau', 'Im Bau', 'bau'), mode('cfg', 'Einstellungen', ''),
        h('button', { class: 'lem-btn ally', disabled: busy, 'aria-expanded': String(isAlly()), onclick: () => { view.pick.clear(); setv({ side: isAlly() ? 'own' : 'ally', ls: '', open: {} }); } }, 'Verbandsgebäude'),
        h('button', { class: 'lem-btn', disabled: busy, title: 'Gebäude und Preise neu vom Spiel holen', onclick: () => { PRICES = {}; load(true).then(render); } }, 'Neu laden'),
        h('button', { class: 'lem-btn all', disabled: busy, onclick: close }, 'Schließen')),
      h('div', { id: 'lem-status', hidden: true }), h('div', { id: 'lem-page' }), h('div', { id: 'lem-foot' }, h('div', { id: 'lem-run' }), h('div', { id: 'lem-act' })));
    page();
    document.getElementById('lem-page').scrollTop = top;
    status();
  }
  const allKeys = () => [...new Set(src().map(keyOf))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.length - b.length);
  function page() {
    const p = document.getElementById('lem-page');
    if (!p) return;
    if (running) p.replaceChildren(h('p', { style: 'margin:20px 0;text-align:center' }, 'Bitte offen lassen, bis alles erledigt ist.'));
    else if (view.mode === 'bau') p.replaceChildren(inWork());
    else {
      p.replaceChildren(...allKeys().filter((k) => view.mode !== 'schalten' || switchNames(k).length).map((k) => h('section', { 'data-key': k }, section(k))));
      if (view.mode === 'cfg') p.prepend(general());
      if (view.mode !== 'schalten') fetchPrices();
    }
    foot();
  }
  function redraw(key) {
    const s = document.querySelector('#lem-page section[data-key="' + key + '"]'), f = s && s.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    if (s) s.replaceChildren(...section(key).flat().filter(Boolean));
    if (f) { const again = [...s.querySelectorAll('[data-f]')].find((x) => x.dataset.f === f); if (again) again.focus({ preventScroll: true }); }
    foot();
  }
  // Preise aller Gebäudearten nacheinander lesen, danach sind sie 7 Tage gemerkt
  let loading = 0;
  const failed = {};
  async function fetchPrices() {
    const my = ++loading, side = view.side;
    for (const k of allKeys()) {
      const c = cat(k), alive = () => my === loading && document.getElementById('lem-page') && view.side === side && view.mode !== 'schalten' && view.mode !== 'bau' && !running;
      if (!alive()) return;
      if (c && Date.now() - c.at < 7 * 864e5) continue;
      try { await catalog(k); delete failed[k]; } catch (e) { failed[k] = e.message; }
      if (!alive()) return;
      redraw(k);
      await sleep(S.pause);
    }
  }

  function section(key) {
    const head = h('h4', {}, typeLabel(key), ' ', h('small', {}, '(' + shown(key).length + ')'));
    const cur = view.open[key];
    const toggle = (kind, label, n) => h('button', { class: 'lem-btn ' + (kind === 'schalten' ? 'sw' : kind), disabled: !n && cur !== kind, 'aria-expanded': String(cur === kind), 'data-f': kind, onclick: () => { view.open[key] = cur === kind ? null : kind; view.limit[key] = 60; redraw(key); } }, label + (n ? ' (' + num.format(n) + ')' : ''));
    if (view.mode === 'schalten') { const n = rowsOf(key, 'schalten').length; return [head, h('div', { class: 'lem-row' }, toggle('schalten', 'Erweiterungen', n)), cur ? panel(key, cur) : null]; }
    const c = cat(key);
    if (!c) return [head, h('p', { class: failed[key] ? 'err' : 'muted', style: 'text-align:center;margin:0' }, failed[key] ? 'Preise konnten nicht gelesen werden (' + failed[key] + ').' : 'Preise werden gelesen …')];
    const kinds = Object.keys(KINDS).filter((k) => (k === 'stufe' ? Object.keys(c.levels).length : itemsOf(key, k).length));
    if (!kinds.length) return [];   // z. B. Schulen und Leitstellen: nichts zu bauen, nichts zeigen
    if (view.mode === 'cfg') return kinds.some((k) => k !== 'stufe') ? [head, config(key)] : [];
    const buy = ['ext', 'lager'].filter((k) => kinds.includes(k)), miss = buy.flatMap((k) => rowsOf(key, k)).flatMap((r) => r.opts.filter(buyable).map((o) => [pk(r, o), o.job]));
    return [head, h('div', { class: 'lem-row' }, kinds.map((k) => toggle(k, KINDS[k], rowsOf(key, k).reduce((a, r) => a + (k === 'stufe' || k === 'spez' ? 1 : r.opts.length), 0))),
      buy.length ? h('button', { class: 'lem-btn all', disabled: !miss.length, title: 'Fragt vorher mit der Gesamtsumme nach', onclick: () => { view.pick = new Map(miss); view.ask = [...view.pick.values()]; page(); } }, 'Alles Fehlende bauen') : null,
      kinds.some((k) => k !== 'stufe') ? h('button', { class: 'lem-btn', 'aria-expanded': String(cur === 'cfg'), 'data-f': 'cfg', title: 'Festlegen, was bei dieser Gebäudeart angezeigt und gebaut wird', onclick: () => { view.open[key] = cur === 'cfg' ? null : 'cfg'; redraw(key); } }, 'Einstellungen') : null),
      cur === 'cfg' ? config(key) : cur ? panel(key, cur) : null];
  }
  // Alle Einstellungen auf einer Seite: Allgemeines, darunter jede Gebäudeart
  function general() {
    return h('section', {}, h('h4', {}, 'Allgemein'), h('div', { class: 'lem-cfg' },
      h('label', {}, 'Farben ', h('select', { onchange: (e) => { S.theme = e.target.value; save(); document.getElementById('lem-overlay').classList.toggle('light', S.theme === 'light'); } }, h('option', { value: 'dark', selected: S.theme !== 'light' }, 'dunkel'), h('option', { value: 'light', selected: S.theme === 'light' }, 'hell'))),
      h('label', {}, 'Pause zwischen zwei Bauten ', h('select', { onchange: (e) => { S.pause = +e.target.value; save(); } }, [...new Set([100, 250, 500, 1000, 2000, +S.pause || 250])].sort((a, b) => a - b).map((n) => h('option', { value: String(n), selected: n === +S.pause }, (n / 1000).toLocaleString('de-DE') + ' Sek.')))),
      h('p', { class: 'muted' }, 'Alles gilt sofort. Darunter legst du je Gebäudeart fest, was angezeigt und mit „Alles Fehlende bauen“ gebaut wird.')));
  }
  function config(key) {
    const id = view.side + ':' + key, hide = hidden(key);
    return h('div', { class: 'lem-cfg' }, view.mode === 'cfg' ? null : h('p', { class: 'muted' }, 'Nur was hier angehakt ist, wird bei dieser Gebäudeart angezeigt und mit „Alles Fehlende bauen“ gebaut.'),
      ['ext', 'lager', 'spez'].flatMap((k) => itemsOf(key, k)).map(([k, label]) => h('label', {}, h('input', { type: 'checkbox', 'data-f': 'c' + k, checked: !hide.includes(k), onchange: (e) => {
        S.hide = Object.assign({}, S.hide, { [id]: e.target.checked ? hidden(key).filter((x) => x !== k) : hidden(key).concat(k) });
        save();
        [...view.pick].forEach(([p, j]) => { if (keyOf(j.b) === key && j.kind + ':' + j.id === k) view.pick.delete(p); });
        redraw(key);
      } }), ' ' + label)));
  }
  function panel(key, kind) {
    const rows = rowsOf(key, kind), sw = kind === 'schalten', lv = kind === 'stufe';
    if (!rows.length) return h('p', { class: 'muted', style: 'text-align:center;margin:10px 0' }, 'Hier ist nichts zu tun.');
    const ls = new Map(src().filter((b) => b.building_type === 7).map((b) => [b.id, b.caption]));
    const change = (fn) => { view.ask = null; fn(); redraw(key); };
    const put = (r, o, on) => { if (on) view.pick.set(pk(r, o), o.job); else view.pick.delete(pk(r, o)); };
    // Kopfzeile: dasselbe bei allen Wachen auf einmal an- oder abwählen
    const groups = new Map();
    rows.forEach((r) => r.opts.filter(buyable).forEach((o) => { const g = o.to || o.id || o.k; if (!groups.has(g)) groups.set(g, { label: o.label, tip: o.tip, l: [] }); groups.get(g).l.push([r, o]); }));
    const order = lv ? [...groups].sort((a, b) => a[0] - b[0]) : [...groups].sort((a, b) => a[1].label.localeCompare(b[1].label, 'de', { numeric: true }));
    const global = order.flatMap(([g, x]) => {
      const chip = (l, label, title) => { const on = l.length > 0 && l.every(([r, o]) => exact(r, o)); return h('button', { class: 'lem-chip', 'data-f': 'g' + g + label, 'aria-pressed': String(on), disabled: !l.length, title, onclick: () => change(() => l.forEach(([r, o]) => put(r, o, !on))) }, label, ' ', h('small', {}, '× ' + l.length)); };
      return sw ? [chip(x.l.filter(([, o]) => !o.state), x.label + ' an', 'Bei allen einschalten'), chip(x.l.filter(([, o]) => o.state), x.label + ' aus', 'Bei allen ausschalten')].filter((c) => !c.disabled) : [chip(x.l, x.label, x.tip || 'Bei allen auf Stufe ' + x.label)];
    });
    const max = view.limit[key] || 60;
    const body = rows.slice(0, max).map((r) => {
      const mine = [...new Set(r.opts.map((o) => pk(r, o)))].map((k) => view.pick.get(k)).filter((j) => j && (!lv || j.kind === 'stufe'));
      return h('tr', {}, h('td', {}, ls.get(r.b.leitstelle_building_id) || ''), h('td', {}, h('a', { href: '/buildings/' + r.b.id, target: '_blank', title: 'Im Spiel öffnen' }, r.b.caption)), lv ? h('td', {}, String(r.b.level)) : null,
        h('td', {}, h('div', { class: 'lem-chips' }, r.opts.map((o) => h('button', { class: 'lem-chip' + (sw ? (o.state ? ' on' : ' aus') : ''), 'data-f': pk(r, o) + (o.to || o.id || ''), 'aria-pressed': String(picked(r, o)), disabled: !buyable(o), title: sw ? (o.state ? 'Ist an, Klick merkt Ausschalten vor' : 'Ist aus, Klick merkt Einschalten vor') : lv ? (buyable(o) ? cr(o.job.price) : 'Preis unbekannt') : o.tip, onclick: () => change(() => put(r, o, !exact(r, o))) }, o.label)))),
        h('td', {}, h('button', { class: 'lem-btn go', 'data-f': 'r' + r.b.id, disabled: !mine.length, onclick: () => { view.ask = mine; foot(); } }, sw ? mine.length + ' umschalten' : cr(sumOf(mine)))));
    });
    return [h('table', {}, h('thead', {}, h('tr', {}, ['Leitstelle', 'Wache'].concat(lv ? ['Stufe', 'Ausbaustufe wählen'] : [sw ? 'Erweiterungen (grün = an, rot = aus)' : kind === 'spez' ? 'Mögliche Spezialisierung' : 'Es fehlt'], sw ? 'Umschalten' : 'Bauen mit Credits').map((x) => h('th', {}, x))),
      h('tr', {}, h('th', { colspan: lv ? 3 : 2 }, 'Bei allen ' + rows.length + ' Wachen:'), h('th', { colspan: 2 }, h('div', { class: 'lem-chips' }, global)))), h('tbody', {}, body)),
    rows.length > max ? h('div', { class: 'lem-row' }, h('button', { class: 'lem-btn', 'data-f': 'mehr', onclick: () => { view.limit[key] = max + 200; redraw(key); } }, 'Weitere Wachen zeigen (' + (rows.length - max) + ')')) : null];
  }

  /* ---------- Fußleiste: Summe, Nachfrage, Ergebnis ---------- */
  function foot() {
    const run1 = document.getElementById('lem-run'), act = document.getElementById('lem-act');
    if (!act || running) return;
    const jobs = view.ask || [...view.pick.values()], sum = sumOf(jobs), sw = view.mode === 'schalten', low = !isAlly() && CREDITS != null && sum > CREDITS;
    const kinds = {};
    jobs.forEach((j) => { const l = j.label + (sw ? (j.on ? ' an' : ' aus') : ''); kinds[l] = (kinds[l] || 0) + 1; });
    const what = Object.entries(kinds).map(([l, n]) => n + ' × ' + l).join(', ');
    run1.replaceChildren(jobs.length ? h('span', {}, what) : h('span', { class: 'muted' }, isAlly() ? 'Bei Verbandsgebäuden bezahlst du so, wie es das Spiel auf der Gebäudeseite vorsieht.' : 'Klick an, was gebaut werden soll. Gebaut wird nur mit Credits und erst nach deiner Bestätigung.'));
    if (!jobs.length) { act.replaceChildren(); return; }
    const text = sw ? jobs.length + ' × umschalten' : jobs.length + ' × bauen für ' + cr(sum);
    if (!view.ask) {
      act.replaceChildren(h('button', { class: 'lem-btn', onclick: () => { view.pick.clear(); page(); } }, 'Auswahl löschen'), h('button', { class: 'lem-btn go', onclick: () => { view.ask = jobs; foot(); } }, text));
      return;
    }
    act.replaceChildren(h('b', {}, (sw ? jobs.length + ' × umschalten' : jobs.length + ' × für zusammen ' + cr(sum) + ' bauen') + '?'), low ? h('span', { class: 'err' }, 'Dafür reichen deine Credits nicht.') : '',
      h('button', { class: 'lem-btn go', disabled: low, onclick: () => run(jobs, sw ? switchOne : buildOne, sw ? 'umgeschaltet' : 'gebaut') }, sw ? 'Ja' : 'Ja, bauen'), h('button', { class: 'lem-btn', onclick: () => { view.ask = null; foot(); } }, 'Abbrechen'));
  }

  function inWork() {
    const rows = [];
    shown().forEach((b) => exts(b).map((e) => [e.caption, e]).concat(stores(b).map((e) => [e.upgrade_type, e])).forEach(([name, e]) => { if (e.available === false) rows.push({ b, name, at: e.available_at ? new Date(e.available_at) : null }); }));
    rows.sort((a, b) => (a.at || Infinity) - (b.at || Infinity));
    const fmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const left = (d) => { const m = Math.max(0, Math.round((d - Date.now()) / 60000)); return m >= 1440 ? Math.floor(m / 1440) + ' T. ' + Math.floor(m % 1440 / 60) + ' Std.' : m >= 60 ? Math.floor(m / 60) + ' Std. ' + m % 60 + ' Min.' : m + ' Min.'; };
    return rows.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Fertig', 'Noch', 'Erweiterung', 'Gebäude'].map((x) => h('th', {}, x)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.at ? fmt.format(r.at) : '?'), h('td', {}, r.at ? left(r.at) : ''), h('td', {}, r.name), h('td', {}, h('a', { href: '/buildings/' + r.b.id, target: '_blank' }, r.b.caption)))))) : h('p', { class: 'muted', style: 'margin:20px 0;text-align:center' }, 'Gerade ist nichts im Bau.');
  }

  // Umschalten: das Spiel kennt nur „wechseln“, deshalb wird der Stand vorher auf der Gebäudeseite geprüft
  async function switchOne(j) {
    const a = [...(await getDoc('/buildings/' + j.b.id)).querySelectorAll('a[href*="/extension_ready/' + j.id + '/"]')][0];
    if (!a) throw new Error('lässt sich nicht umschalten');
    const nowOn = /nicht einsatzbereit/i.test(a.textContent);   // der Knopf nennt, was er tut
    if (nowOn === j.on) return;
    await post(a.getAttribute('href'), 'post');
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addEntry(tries) {
    if (document.getElementById('lem-nav')) return;
    const out = document.querySelector('.dropdown-menu a[href*="sign_out"]'), menu = out && out.closest('.dropdown-menu');
    if (!menu) { if (tries < 20) setTimeout(() => addEntry(tries + 1), 500); return; }
    const item = h('li', { id: 'lem-nav', role: 'presentation' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); open(); } },
      h('span', { class: 'glyphicon glyphicon-wrench', 'aria-hidden': 'true', style: 'width:24px;margin-right:6px;text-align:center' }), 'Erweiterungs-Manager'));
    const div = menu.querySelector(':scope > li.divider');
    if (div) div.before(item); else menu.prepend(item);
  }
  addEntry(0);
  window.__lssErweiterungsManager = { kind: LSZ_KIND, open, readBuilding, readLevels };
})();
