// ==UserScript==
// @name         LSS Krankenhaus-Übersicht
// @namespace    lss-krankenhaus-uebersicht
// @version      0.1.0
// @description  Alle eigenen Krankenhäuser und die des Verbands auf einen Blick: freie Betten, Auslastung, fehlende Fachabteilungen und welcher Ausbau sich am ehesten lohnt (mit Kosten). Liest nur, baut nie selbst aus.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.1.0';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Es ruft /api/buildings und /api/alliance_buildings ab und auf
   * Knopfdruck („Patienten zählen“) die Seiten der belegten Krankenhäuser. Es baut nichts aus.
   *
   * Nicht im Spiel abrufbar: Krankenhäuser, die einzelne Mitglieder für den Verband freigegeben haben.
   * /api/alliance_buildings enthält nur die Krankenhäuser, die dem Verband selbst gehören.
   */
  if (window.top !== window || !(location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssKrankenhaus.v1';
  const HIST_KEY = 'lssKrankenhaus.verlauf.v1';
  const HIST_DAYS = 14;
  const DEFAULTS = {
    theme: 'dark',
    scope: 'all',        // 'all' | 'own' | 'ally'
    onlyFree: false,
    onlyGaps: false,
    sort: 'fill',
    warnFill: 75,        // ab dieser Auslastung (Höchststand in %) werden mehr Betten empfohlen
    sample: true,        // Auslastung im Hintergrund mitschreiben
    count: null,         // zuletzt gezählte Patienten: { at, n: { type_id: Anzahl } }
  };
  function readJson(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  let S = Object.assign({}, DEFAULTS, readJson(STORE_KEY) || {});
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

  /*
   * Spieldaten (geprüft im Spiel am 24.12.2026)
   * Betten = 10 + Stufe (höchstens 20) + 10 mit Großkrankenhaus.
   * bonus: Credit-Zuschlag der Abteilung in %. share: Anteil der Einsätze (einsaetze.json), deren Patienten
   * diese Fachrichtung brauchen, in %. need: Abteilung, die vorher gebaut sein muss.
   */
  const TYPE_HOSPITAL = 4, MAX_LEVEL = 20, BASE_BEDS = 10, LEVEL_COST = 19000;
  const BIG = 9, BIG_COST = 200000, BIG_BEDS = 10, BIG_PER = 5;
  const DEPT = {
    0: { name: 'Allgemeine Innere', short: 'Inn', cost: 10000, bonus: 15, share: 53.4 },
    1: { name: 'Allgemeine Chirurgie', short: 'Chir', cost: 10000, bonus: 15, share: 9.2 },
    4: { name: 'Unfallchirurgie', short: 'Unf', cost: 70000, bonus: 15, share: 36, need: 1 },
    7: { name: 'Kardiologie', short: 'Kard', cost: 70000, bonus: 50, share: 0.7, need: 0 },
    5: { name: 'Neurologie', short: 'Neur', cost: 70000, bonus: 50, share: 0.4, need: 0 },
    6: { name: 'Neurochirurgie', short: 'NCh', cost: 70000, bonus: 50, share: 0.14, need: 1 },
    2: { name: 'Gynäkologie', short: 'Gyn', cost: 70000, bonus: 50, share: 0.12, need: 1 },
    3: { name: 'Urologie', short: 'Uro', cost: 70000, bonus: 50, share: 0.09, need: 1 },
    8: { name: 'Kardiochirurgie', short: 'KCh', cost: 70000, bonus: 50, share: 0.04, need: 1 },
  };
  const DEPT_IDS = [0, 1, 4, 7, 5, 6, 2, 3, 8];   // Reihenfolge der Anzeige: häufig gebraucht zuerst

  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const fmtCr = (n) => fmt(n) + ' Cr';
  const fmtPct = (n) => (n > 0 && n < 0.1 ? 'unter 0,1 %' : n.toLocaleString('de-DE', { maximumFractionDigits: n < 10 ? 1 : 0 }) + ' %');
  const fmtWhen = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };

  /* ------------------------------------------------------------------ *
   * Daten abrufen (nur lesen)
   * ------------------------------------------------------------------ */
  let HOSP = null, loading = null, loadedAt = null, allyError = '', ownError = '';
  // Gemeinsame Datenbasis der Skriptzentrale nutzen, sonst selbst laden
  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))));
  const listOf = (d) => (Array.isArray(d) ? d : d && Array.isArray(d.result) ? d.result : []);

  function toHosp(b, own) {
    const have = {}, bau = {};
    (Array.isArray(b.extensions) ? b.extensions : []).forEach((e) => { if (e.available) have[e.type_id] = true; else bau[e.type_id] = e.available_at || true; });
    const level = Number(b.level) || 0;
    const beds = BASE_BEDS + level + (have[BIG] ? BIG_BEDS : 0);
    const patients = Number(b.patient_count) || 0;
    return {
      id: b.id, own, name: String(b.caption || 'Krankenhaus ' + b.id), lat: b.latitude, lng: b.longitude,
      level, beds, patients, free: Math.max(0, beds - patients), fill: patients / beds,
      have, bau, missing: DEPT_IDS.filter((d) => !have[d] && !bau[d]),
      shared: !!b.is_alliance_shared, pct: b.alliance_share_credits_percentage,
    };
  }
  // maxAge: Betten ändern sich schnell, daher nur kurz zwischengespeicherte Daten nutzen
  function loadData(maxAge) {
    if (loading) return loading;
    const o = maxAge ? { maxAge } : { force: true };
    ownError = ''; allyError = '';
    loading = Promise.all([
      lssJson('/api/buildings', o).catch((e) => { ownError = e.message; return null; }),
      lssJson('/api/alliance_buildings', o).catch((e) => { allyError = e.message; return null; }),
    ]).then(([a, b]) => {
      const pick = (d, own) => listOf(d).filter((x) => x.building_type === TYPE_HOSPITAL).map((x) => toHosp(x, own));
      if (!a && !b) return;
      // Schlägt eine Abfrage fehl, bleiben deren letzte Daten stehen
      const old = HOSP || [];
      const own = a ? pick(a, true) : old.filter((x) => x.own);
      const ids = new Set(own.map((x) => x.id));
      HOSP = own.concat((b ? pick(b, false) : old.filter((x) => !x.own)).filter((x) => !ids.has(x.id)));
      loadedAt = new Date();
      record();
    }).finally(() => { loading = null; });
    return loading;
  }

  /* ---------- Verlauf: Höchststand je Tag, 14 Tage ---------- */
  // { at: Zeit der letzten Messung, d: { id: { 'JJJJ-MM-TT': höchste Patientenzahl } } }
  function loadHist() {
    const x = readJson(HIST_KEY);
    return x && x.d && typeof x.d === 'object' ? x : { at: 0, d: {} };
  }
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function record() {
    const x = loadHist(), today = dayKey(Date.now()), oldest = dayKey(Date.now() - (HIST_DAYS - 1) * 864e5);
    for (const b of HOSP) { const r = x.d[b.id] = x.d[b.id] || {}; r[today] = Math.max(r[today] || 0, b.patients); }
    for (const [id, r] of Object.entries(x.d)) {
      for (const k of Object.keys(r)) if (k < oldest) delete r[k];
      if (!Object.keys(r).length) delete x.d[id];
    }
    x.at = Date.now();
    try { localStorage.setItem(HIST_KEY, JSON.stringify(x)); } catch (e) { /* Speicher voll: Verlauf ist verzichtbar */ }
    for (const b of HOSP) {
      const vals = Object.values(x.d[b.id] || {});
      b.peak = Math.max(b.patients, ...vals); b.days = vals.length;
    }
  }
  const SAMPLE_MS = 30 * 60 * 1000;
  setInterval(() => {
    if (S.sample && !loading && Date.now() - loadHist().at > SAMPLE_MS) loadData(10 * 60 * 1000).catch(() => null);
  }, 5 * 60 * 1000);

  /* ------------------------------------------------------------------ *
   * Auswertung
   * ------------------------------------------------------------------ */
  function dist(a, b) {
    if (a.lat == null || b.lat == null) return Infinity;
    const R = 6371, rad = Math.PI / 180;
    const dLa = (b.lat - a.lat) * rad, dLo = (b.lng - a.lng) * rad;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  // Anteil je Fachrichtung: Einsatzliste als Grundwert (zählt wie 100 Patienten), dazu die gezählten Patienten
  function shares() {
    const n = (S.count && S.count.n) || {}, out = {};
    const base = DEPT_IDS.reduce((s, d) => s + DEPT[d].share, 0);
    const total = DEPT_IDS.reduce((s, d) => s + (n[d] || 0), 0);
    DEPT_IDS.forEach((d) => { out[d] = 100 * ((n[d] || 0) + 100 * DEPT[d].share / base) / (total + 100); });
    return out;
  }
  // Wie viele Großkrankenhäuser noch erlaubt sind (1 je 5 Krankenhäuser, eigene und Verband getrennt)
  function bigLeft(own) {
    const l = HOSP.filter((b) => b.own === own);
    return Math.floor(l.length / BIG_PER) - l.filter((b) => b.have[BIG] || b.bau[BIG]).length;
  }

  /*
   * Empfehlungen. Stufe 3 = hoch, 2 = mittel, 1 = niedrig, innerhalb der Stufe nach Nutzen je Credit.
   * Betten: nach Höchststand der letzten 14 Tage. Abteilungen: Bedarf x Zuschlag x Patienten,
   * weniger wert, wenn ein anderes Krankenhaus in der Nähe die Abteilung schon hat.
   */
  function recommend() {
    const sh = shares(), warn = S.warnFill / 100, out = [];
    const left = { true: bigLeft(true), false: bigLeft(false) };
    for (const b of HOSP) {
      const f = b.peak / b.beds;
      if (f >= warn) {
        const why = 'Höchststand ' + b.peak + ' von ' + b.beds + ' Betten (' + fmtPct(100 * f) + ')';
        const pr = f >= 0.9 ? 3 : 2;
        const add = (what, cost, extra) => out.push({ b, pr, kind: 'beds', what, cost, value: f, why: why + (extra ? '. ' + extra : '') });
        if (b.level < MAX_LEVEL) {
          // Ziel: Höchststand füllt höchstens 70 %. Ist es ganz voll, ist der echte Bedarf größer: dann 50 %.
          const goal = Math.ceil(b.peak / (f >= 1 ? 0.5 : 0.7));
          const n = Math.min(MAX_LEVEL - b.level, Math.max(1, goal - b.beds));
          add('Auf Stufe ' + (b.level + n) + ' ausbauen (+' + n + (n === 1 ? ' Bett)' : ' Betten)'), n * LEVEL_COST);
        } else if (b.bau[BIG]) {
          // Erweiterung läuft schon
        } else if (!b.have[BIG] && left[b.own] > 0) {
          add('Großkrankenhaus bauen (+10 Betten)', BIG_COST, 'Noch ' + left[b.own] + ' möglich');
        } else {
          const near = HOSP.filter((x) => x !== b && x.level < MAX_LEVEL).map((x) => ({ x, km: dist(b, x) })).sort((p, q) => p.km - q.km)[0];
          if (near && near.km <= 20) add('Entlasten: ' + near.x.name + ' ausbauen (' + fmt(near.km) + ' km entfernt, Stufe ' + near.x.level + ')', null, 'Selbst schon voll ausgebaut');
          else add('Weiteres Krankenhaus in der Nähe bauen', null, 'Selbst schon voll ausgebaut');
        }
      }
      for (const d of b.missing) {
        const D = DEPT[d];
        const others = HOSP.filter((x) => x !== b && x.have[d]).map((x) => dist(b, x));
        const km = others.length ? Math.min(...others) : Infinity;
        const needs = D.need != null && !b.have[D.need] && !b.bau[D.need] ? D.need : null;
        const gain = sh[d] * D.bonus / 100;                       // zusätzliche Credits im Schnitt je Patient, in %
        const value = gain * (b.peak + 1) * (0.5 + 0.5 * Math.min(1, km / 30)) / (D.cost / 10000);
        const basic = d === 0 || d === 1;
        out.push({
          b, kind: 'dept', dept: d, cost: D.cost, value,
          pr: basic ? 3 : b.peak > 0 && gain >= 0.5 ? 2 : 1,
          what: D.name + ' bauen',
          why: '+' + D.bonus + ' % Credits für ' + fmtPct(sh[d]) + ' der Patienten. '
            + (km === Infinity ? 'Gibt es noch in keinem Krankenhaus der Liste' : 'Nächste ' + D.name + ' ' + (km < 1 ? 'unter 1' : fmt(km)) + ' km entfernt')
            + (needs != null ? '. Braucht vorher ' + DEPT[needs].name : ''),
        });
      }
    }
    return out.sort((p, q) => q.pr - p.pr || (p.kind === q.kind ? 0 : p.kind === 'beds' ? -1 : 1) || q.value - p.value || p.b.name.localeCompare(q.b.name, 'de'));
  }

  /* ---------- Patienten nach Fachrichtung zählen (nur auf Knopfdruck) ---------- */
  let counting = '';
  async function countPatients() {
    if (counting) return;
    const list = HOSP.filter((b) => b.patients > 0), n = {};
    const byName = {};
    DEPT_IDS.forEach((d) => { byName[DEPT[d].name] = d; });
    let bad = 0, i = 0;
    for (const b of list) {
      counting = 'Zähle ' + (++i) + ' von ' + list.length + ' …';
      render(true);
      try {
        const r = await fetch('/buildings/' + b.id, { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        doc.querySelectorAll('tbody.patients tr').forEach((tr) => {
          const d = tr.cells[1] && byName[tr.cells[1].textContent.trim()];
          if (d != null) n[d] = (n[d] || 0) + 1;
        });
      } catch (e) { bad++; }
      await new Promise((ok) => setTimeout(ok, 150));   // Seiten nacheinander und mit Pause laden
    }
    counting = '';
    if (Object.keys(n).length) { S.count = { at: Date.now(), n, bad }; save(); }
    render(true);
  }

  /* ------------------------------------------------------------------ *
   * Oberfläche
   * ------------------------------------------------------------------ */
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
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--info:#79c0ff;--btn:#33383f;--chip:#2f343b';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--info:#1a5fb4;--btn:#f0f0f0;--chip:#eceff3';
  const CSS = `
  .lkh-theme{${VARS}}
  .lkh-theme.light{${VARS_LIGHT}}
  #lkh-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lkh-box{background:var(--bg);color:var(--fg);width:min(1400px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lkh-box *{box-sizing:border-box}
  #lkh-box,#lkh-box p,#lkh-box label,#lkh-box span,#lkh-box h3,#lkh-box h4,#lkh-box legend,#lkh-box td,#lkh-box th,#lkh-box li{color:var(--fg)}
  #lkh-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lkh-box header h3{margin:0;font-size:16px;flex:1}
  #lkh-box .muted{color:var(--fg2) !important}
  #lkh-box .ok{color:var(--ok) !important}
  #lkh-box .warn{color:var(--warn) !important}
  #lkh-box .err{color:var(--err) !important}
  #lkh-box .info{color:var(--info) !important}
  #lkh-box a{color:var(--link)}
  #lkh-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2)}
  #lkh-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2)}
  #lkh-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lkh-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lkh-bar:empty{display:none}
  #lkh-body{flex:1;overflow:auto;padding:0 14px 12px;overscroll-behavior:contain}
  .lkh-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lkh-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff !important}
  .lkh-btn:disabled{opacity:.5;cursor:default}
  .lkh-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lkh-box input[type=text],#lkh-box input[type=number],#lkh-box select,#lkh-box textarea{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg)}
  #lkh-box input[type=number]{width:64px}
  #lkh-box option{color:var(--in-fg);background:var(--in-bg)}
  #lkh-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center;cursor:pointer}
  .lkh-tbl{border-collapse:separate;border-spacing:0;font-size:12px;width:100%;margin-top:6px}
  .lkh-tbl th,.lkh-tbl td{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}
  .lkh-tbl th{position:sticky;top:0;background:var(--bg2);z-index:2;user-select:none;white-space:nowrap}
  .lkh-tbl th.s{cursor:pointer}
  .lkh-tbl th.sorted{color:var(--accent) !important}
  .lkh-tbl td.r,.lkh-tbl th.r{text-align:right;white-space:nowrap}
  .lkh-tbl tfoot td{background:var(--bg2);font-weight:600;border-top:2px solid var(--line);position:sticky;bottom:0}
  .lkh-chip{display:inline-block;border-radius:10px;padding:0 7px;margin:1px 3px 1px 0;background:var(--chip);font-size:11.5px;line-height:18px;white-space:nowrap;border:1px solid transparent}
  .lkh-chip.miss{border-color:var(--err);color:var(--err) !important}
  .lkh-chip.ext{border-color:var(--warn);color:var(--warn) !important}
  .lkh-chip.bau{border-color:var(--fg2);color:var(--fg2) !important;border-style:dashed}
  .lkh-chip.over{border-color:var(--info);color:var(--info) !important}
  #lkh-box fieldset{border:1px solid var(--line);border-radius:6px;margin:12px 0;padding:8px 12px}
  #lkh-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  .lkh-help{font-size:12px;margin:6px 0}
  .lkh-chip.have{border-color:var(--ok);color:var(--ok) !important}
  .lkh-bar{display:inline-block;width:90px;height:8px;border-radius:4px;background:var(--bg3);border:1px solid var(--line);overflow:hidden;vertical-align:middle;margin-right:6px}
  .lkh-bar i{display:block;height:100%;background:var(--ok)}
  .lkh-bar i.warn{background:var(--warn)}
  .lkh-bar i.err{background:var(--err)}
  .lkh-sum{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 4px}
  .lkh-sum div{border:1px solid var(--line);background:var(--bg2);border-radius:6px;padding:6px 12px}
  .lkh-sum b{font-size:17px;color:var(--fg)}
  #lkh-box footer{padding:6px 14px;border-top:1px solid var(--line);font-size:12px}
  `;

  let tab = 'list', search = '', sortDir = -1, scrollLock = null;
  function closeUI() {
    const ov = document.getElementById('lkh-overlay');
    if (ov) ov.remove();
    if (scrollLock) { document.documentElement.style.overflow = scrollLock.html; document.body.style.overflow = scrollLock.body; scrollLock = null; }
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (e.target && /INPUT|SELECT/.test(e.target.tagName)) { e.target.blur(); return; }
    closeUI();
  }
  const TABS = [['list', 'Krankenhäuser'], ['rec', 'Empfehlungen'], ['dept', 'Fachabteilungen'], ['settings', 'Einstellungen']];
  function openUI() {
    closeUI();
    if (!document.getElementById('lkh-style')) document.head.append(h('style', { id: 'lkh-style' }, CSS));
    const ov = h('div', { id: 'lkh-overlay', onmousedown: (e) => { if (e.target === ov) closeUI(); } },
      h('div', { id: 'lkh-box', role: 'dialog', 'aria-label': 'Krankenhaus-Übersicht' },
        h('header', null,
          h('h3', null, 'Krankenhaus-Übersicht ', h('span', { class: 'muted', style: { fontSize: '12px', fontWeight: 'normal' } }, 'v' + VERSION)),
          h('span', { id: 'lkh-status', class: 'muted' }),
          h('button', { class: 'lkh-btn', title: 'Belegung neu vom Spiel holen', onclick: () => reload(0) }, 'Neu laden'),
          h('button', { class: 'lkh-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lkh-tabs' }, TABS.map(([k, l]) => h('button', { 'data-tab': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lkh-bar' }),
        h('div', { id: 'lkh-body' }),
        h('footer', { class: 'muted' }, 'Verband = Krankenhäuser, die dem Verband selbst gehören. Von einzelnen Mitgliedern freigegebene Krankenhäuser liefert das Spiel hier nicht.')));
    document.body.append(ov);
    scrollLock = { html: document.documentElement.style.overflow, body: document.body.style.overflow };
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onEsc, true);
    render();
    reload(60 * 1000);
  }
  function reload(maxAge) {
    const p = loadData(maxAge);
    renderStatus();
    p.then(() => render(true));
  }
  function renderStatus() {
    const st = document.getElementById('lkh-status');
    if (!st) return;
    const err = [ownError && 'Eigene: ' + ownError, allyError && 'Verband: ' + allyError].filter(Boolean).join(' · ');
    st.className = err ? 'err' : 'muted';
    st.textContent = loading ? 'lädt …' : err ? 'Fehler: ' + err : loadedAt ? 'Stand ' + loadedAt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  function render(keep) {
    const box = document.getElementById('lkh-box');
    if (!box) return;
    box.className = 'lkh-theme' + (S.theme === 'light' ? ' light' : '');
    box.querySelectorAll('#lkh-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const body = document.getElementById('lkh-body'), bar = document.getElementById('lkh-bar');
    const top = body.scrollTop;
    const typing = document.activeElement && document.activeElement.id === 'lkh-search' ? document.activeElement.selectionStart : null;
    renderStatus();
    body.innerHTML = ''; bar.innerHTML = '';
    if (tab === 'settings') renderSettings(body);
    else if (!HOSP) body.append(h('p', { class: 'muted', style: { marginTop: '12px' } }, loading ? 'Lade Krankenhäuser …' : 'Daten konnten nicht geladen werden.'));
    else if (tab === 'list') renderList(body, bar);
    else if (tab === 'rec') renderRec(body, bar);
    else renderDept(body, bar);
    if (keep) body.scrollTop = top;
    const s = document.getElementById('lkh-search');
    if (typing != null && s) { s.focus(); s.setSelectionRange(typing, typing); }
  }

  const link = (b) => h('a', { href: '/buildings/' + b.id, target: '_blank', rel: 'noopener' }, b.name);
  const ownerText = (b) => (b.own ? 'Eigenes' : 'Verband');
  function scopeSelect() {
    const s = h('select', { 'aria-label': 'Eigentümer', onchange: () => { S.scope = s.value; save(); render(); } },
      [['all', 'Eigene und Verband'], ['own', 'Nur eigene'], ['ally', 'Nur Verband']].map(([v, l]) => h('option', { value: v, selected: S.scope === v }, l)));
    return s;
  }
  function searchBox() {
    const i = h('input', { id: 'lkh-search', type: 'text', placeholder: 'Name suchen …', value: search, oninput: () => { search = i.value; render(true); } });
    return i;
  }
  function check(key, label) {
    const c = h('input', { type: 'checkbox', checked: S[key], onchange: () => { S[key] = c.checked; save(); render(); } });
    return h('label', null, c, label);
  }
  const inScope = (b) => (S.scope === 'all' || (S.scope === 'own') === b.own) && b.name.toLowerCase().includes(search.trim().toLowerCase());
  const level = (f) => (f >= 0.9 ? 'err' : f >= S.warnFill / 100 ? 'warn' : '');
  const fillBar = (f) => h('span', { class: 'lkh-bar' }, h('i', { class: level(f), style: { width: Math.min(100, Math.round(100 * f)) + '%' } }));

  function deptChips(b) {
    return DEPT_IDS.map((d) => {
      const D = DEPT[d];
      if (b.have[d]) return h('span', { class: 'lkh-chip have', title: D.name + ': vorhanden' }, D.short);
      if (b.bau[d]) return h('span', { class: 'lkh-chip bau', title: D.name + ': im Bau' + (b.bau[d] !== true ? ', fertig ' + fmtWhen(b.bau[d]) : '') }, D.short + ' …');
      return h('span', { class: 'lkh-chip miss', title: D.name + ': fehlt (' + fmtCr(D.cost) + ')' }, D.short);
    });
  }

  const SORT = {
    name: (b) => b.name.toLowerCase(), own: (b) => (b.own ? 0 : 1), free: (b) => b.free, fill: (b) => b.fill, peak: (b) => b.peak / b.beds,
    beds: (b) => b.beds, miss: (b) => b.missing.length,
  };
  function renderList(body, bar) {
    bar.append(scopeSelect(), searchBox(), check('onlyFree', 'nur mit freien Betten'), check('onlyGaps', 'nur mit fehlenden Abteilungen'));
    const list = HOSP.filter((b) => inScope(b) && (!S.onlyFree || b.free > 0) && (!S.onlyGaps || b.missing.length));
    const key = SORT[S.sort] || SORT.fill;
    list.sort((p, q) => { const x = key(p), y = key(q); return (x < y ? -1 : x > y ? 1 : 0) * sortDir || p.name.localeCompare(q.name, 'de'); });
    const sum = (l, f) => l.reduce((s, b) => s + f(b), 0);
    const card = (label, l) => h('div', null, h('span', { class: 'muted' }, label + ' (' + l.length + ')'), h('br'), h('b', null, fmt(sum(l, (b) => b.free))), ' von ' + fmt(sum(l, (b) => b.beds)) + ' Betten frei');
    const own = HOSP.filter((b) => b.own), ally = HOSP.filter((b) => !b.own);
    body.append(h('div', { class: 'lkh-sum' }, card('Eigene', own), card('Verband', ally)));
    const th = (k, l, cls, title) => h('th', { class: 's ' + (cls || '') + (S.sort === k ? ' sorted' : ''), title, onclick: () => {
      if (S.sort === k) sortDir = -sortDir; else { S.sort = k; sortDir = k === 'name' || k === 'own' ? 1 : -1; save(); }
      render(true);
    } }, l + (S.sort === k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''));
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, th('name', 'Krankenhaus'), th('own', 'Gehört'), th('free', 'Frei', 'r'), th('fill', 'Belegt'), th('peak', 'Höchststand', '', 'Höchste gemessene Belegung der letzten ' + HIST_DAYS + ' Tage'),
        th('beds', 'Stufe', 'r'), th('miss', 'Fachabteilungen'))),
      h('tbody', null, list.map((b) => h('tr', { class: 'row' },
        h('td', null, link(b), b.have[BIG] && h('span', { class: 'lkh-chip', style: { marginLeft: '6px' }, title: '10 Betten mehr' }, 'Groß')),
        h('td', null, ownerText(b), b.own && h('span', { class: 'muted' }, b.shared ? ', für Verband frei (' + (b.pct || 0) + ' %)' : ', nicht freigegeben')),
        h('td', { class: 'r' }, h('b', { class: b.free ? 'ok' : 'err' }, b.free)),
        h('td', { style: { whiteSpace: 'nowrap' } }, fillBar(b.fill), b.patients + ' / ' + b.beds),
        h('td', { class: level(b.peak / b.beds), style: { whiteSpace: 'nowrap' } }, b.peak + ' (' + fmtPct(100 * b.peak / b.beds) + ')'),
        h('td', { class: 'r' }, b.level + ' / ' + MAX_LEVEL),
        h('td', null, deptChips(b)))))));
    if (!list.length) body.append(h('p', { class: 'muted' }, 'Kein Krankenhaus passt zu diesen Filtern.'));
    body.append(h('p', { class: 'muted lkh-help' }, '„Belegt“ zählt wie im Spiel auch Patienten, die noch unterwegs sind. Grün = vorhanden, rot = fehlt, gestrichelt = im Bau.'));
  }

  const PRIO = { 3: ['hoch', 'err'], 2: ['mittel', 'warn'], 1: ['niedrig', 'muted'] };
  function renderRec(body, bar) {
    bar.append(scopeSelect(), searchBox());
    const list = recommend().filter((r) => inScope(r.b));
    const cost = list.reduce((s, r) => s + (r.cost || 0), 0);
    const days = Math.max(0, ...HOSP.map((b) => b.days || 0));
    body.append(h('p', { class: 'muted lkh-help' },
      'Zuerst Krankenhäuser, die voll laufen, dann Abteilungen, die für ihren Preis am meisten bringen. Grundlage ist der Höchststand aus ' + days + (days === 1 ? ' Tag' : ' Tagen') + ' Messung, das wird mit der Zeit genauer. Ausbauten beim Verband zahlt die Verbandskasse und du brauchst dort die Rechte dafür.'));
    if (!list.length) { body.append(h('p', { class: 'ok' }, 'Hier fehlt nichts.')); return; }
    const SHOW = 60;
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, h('th', null, 'Priorität'), h('th', null, 'Krankenhaus'), h('th', null, 'Gehört'), h('th', null, 'Ausbau'), h('th', { class: 'r' }, 'Kosten'), h('th', null, 'Warum'))),
      h('tbody', null, list.slice(0, SHOW).map((r) => h('tr', { class: 'row' },
        h('td', { class: PRIO[r.pr][1] }, PRIO[r.pr][0]), h('td', null, link(r.b)), h('td', null, ownerText(r.b)),
        h('td', null, h('b', null, r.what)), h('td', { class: 'r' }, r.cost == null ? '–' : fmtCr(r.cost)), h('td', { class: 'muted' }, r.why)))),
      h('tfoot', null, h('tr', null, h('td', { colspan: 4 }, 'Alle ' + list.length + ' Empfehlungen zusammen'), h('td', { class: 'r' }, fmtCr(cost)), h('td')))));
    if (list.length > SHOW) body.append(h('p', { class: 'muted' }, 'Gezeigt werden die ersten ' + SHOW + '. Mit den Filtern oben eingrenzen.'));
  }

  function renderDept(body, bar) {
    const sh = shares(), own = HOSP.filter((b) => b.own), ally = HOSP.filter((b) => !b.own);
    bar.append(h('button', { class: 'lkh-btn', disabled: !!counting, title: 'Öffnet im Hintergrund nacheinander die Seiten der belegten Krankenhäuser', onclick: countPatients }, counting || 'Patienten zählen'),
      h('span', { class: 'muted' }, S.count
        ? fmt(Object.values(S.count.n).reduce((s, x) => s + x, 0)) + ' Patienten gezählt, ' + fmtWhen(S.count.at) + (S.count.bad ? ' (' + S.count.bad + ' Seiten nicht lesbar)' : '')
        : 'Der Bedarf kommt bisher nur aus der Einsatzliste. Zählen macht ihn genauer.'));
    const cell = (l, d) => {
      const n = l.filter((b) => b.have[d]).length, bau = l.filter((b) => !b.have[d] && b.bau[d]).length;
      return h('td', { class: n === l.length ? 'ok' : '' }, n + ' von ' + l.length + (bau ? ' (+' + bau + ' im Bau)' : ''));
    };
    const miss = (l, d) => l.filter((b) => b.missing.includes(d)).length;
    const costTd = (l, d) => { const n = miss(l, d); return h('td', { class: 'r' }, n ? fmtCr(n * DEPT[d].cost) : '–'); };
    const total = (l) => DEPT_IDS.reduce((s, d) => s + miss(l, d) * DEPT[d].cost, 0);
    body.append(h('table', { class: 'lkh-tbl' },
      h('thead', null, h('tr', null, h('th', null, 'Abteilung'), h('th', { class: 'r' }, 'Bedarf'), h('th', { class: 'r' }, 'Zuschlag'), h('th', null, 'Eigene'), h('th', { class: 'r' }, 'Rest kostet'), h('th', null, 'Verband'), h('th', { class: 'r' }, 'Rest kostet'))),
      h('tbody', null, DEPT_IDS.map((d) => h('tr', { class: 'row' },
        h('td', null, DEPT[d].name, h('span', { class: 'muted' }, ' (' + DEPT[d].short + ')')), h('td', { class: 'r' }, fmtPct(sh[d])), h('td', { class: 'r' }, '+' + DEPT[d].bonus + ' %'),
        cell(own, d), costTd(own, d), cell(ally, d), costTd(ally, d)))),
      h('tfoot', null, h('tr', null, h('td', { colspan: 4 }, 'Alles vervollständigen'), h('td', { class: 'r' }, fmtCr(total(own))), h('td'), h('td', { class: 'r' }, fmtCr(total(ally)))))));
    const big = (l, isOwn) => l.filter((b) => b.have[BIG] || b.bau[BIG]).length + ' von ' + Math.floor(l.length / BIG_PER) + ' möglichen' + (bigLeft(isOwn) > 0 ? '' : ' (Grenze erreicht)');
    body.append(h('p', { class: 'lkh-help' }, 'Großkrankenhäuser: eigene ' + big(own, true) + ', Verband ' + big(ally, false) + '. Je 5 Krankenhäuser ist eines erlaubt, es bringt 10 Betten für ' + fmtCr(BIG_COST) + '.'),
      h('p', { class: 'muted lkh-help' }, 'Bedarf = geschätzter Anteil der Patienten, die diese Fachrichtung brauchen. Eine passende Abteilung bringt den Zuschlag und verkürzt die Behandlung um 25 %.'));
  }

  function renderSettings(body) {
    const theme = h('select', { onchange: () => { S.theme = theme.value; save(); render(); } }, [['dark', 'Dunkel'], ['light', 'Hell']].map(([v, l]) => h('option', { value: v, selected: S.theme === v }, l)));
    const warn = h('input', { type: 'number', min: 30, max: 100, value: S.warnFill, onchange: () => { S.warnFill = Math.min(100, Math.max(30, Number(warn.value) || DEFAULTS.warnFill)); warn.value = S.warnFill; save(); } });
    body.append(h('fieldset', null, h('legend', null, 'Empfehlungen'), h('label', null, 'Mehr Betten empfehlen ab ', warn, ' % Belegung im Höchststand')),
      h('fieldset', null, h('legend', null, 'Verlauf'), check('sample', 'Belegung alle 30 Minuten mitschreiben, solange das Spiel offen ist'),
        h('p', { class: 'muted lkh-help' }, 'Das sind zwei Abfragen je Messung. Ohne Mitschreiben zählt nur die Belegung beim Öffnen dieses Fensters. Gespeichert wird der Höchststand je Tag für ' + HIST_DAYS + ' Tage.')),
      h('fieldset', null, h('legend', null, 'Farbschema'), theme));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    tries = tries || 0;
    if (document.getElementById('lkh-nav')) return;
    const item = () => h('li', { id: 'lkh-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-plus-sign', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }),
        'Krankenhaus-Übersicht'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lap-nav') || document.getElementById('lpu-nav') || document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lkh-float')) {
      document.body.append(h('button', { id: 'lkh-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '108px', zIndex: 9999 }, onclick: () => openUI() }, 'Krankenhäuser'));
    }
  }
  addProfileEntry();

  window.__lssKrankenhaus = { open: openUI, VERSION, load: loadData, hospitals: () => HOSP, recommend: () => (HOSP ? recommend() : []) };
})();
