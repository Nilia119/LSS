// ==UserScript==
// @name         LSS Statistik
// @namespace    lss-statistik
// @version      0.10.0
// @description  Führt dauerhaft Statistik über Credits, Einsätze je Typ, Patienten und Fahrzeuge (Alarmierungen, Kilometer), auch über die 7 Tage hinaus, die das Spiel speichert. Liest nur, handelt nie selbst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.10.0';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur. Alle paar Minuten ruft es die Tagesübersicht der
   * Credits (/credits/daily) und den Kontostand (/api/userinfo) ab, stündlich dazu
   * Fahrzeuge und Kilometer. Alarmierungen zählt es aus den Funkmeldungen, die das Spiel
   * ohnehin an die Hauptseite schickt. Es klickt und ändert nichts im Spiel.
   */

  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Statistik legt
  const TAB_URL = '/credits/daily#lss-statistik';
  const TAB = location.pathname + location.hash === TAB_URL;
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssStatistik.v1';
  const DEFAULTS = {
    theme: 'dark',
    everyMin: 15,       // Credits alle X Minuten abfragen
    vehicles: true,     // Fahrzeuge und Kilometer stündlich abfragen
    period: '7',
    from: '', to: '',   // eigener Zeitraum
    measure: 'plus',    // Diagramm in der Übersicht
    topN: 10,           // Fahrzeuge je Typ in der aufgeklappten Liste
    group: 'auto',      // Tag / Woche / Monat
    scale: 'full',      // Höhe der Balkendiagramme: full (alles), normal (ohne Ausreißer), last (letzter Balken)
    best: '3',          // Bestenliste: letzte X Monate oder 'all'
  };
  const BEST_PERIODS = [['1', 'Letzter Monat bis heute'], ['3', 'Letzte 3 Monate'], ['6', 'Letzte 6 Monate'], ['12', 'Letzte 12 Monate'], ['all', 'Alles']];
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
    s.everyMin = clampMin(s.everyMin);
    s.topN = [5, 10, 25, 50].includes(+s.topN) ? +s.topN : DEFAULTS.topN;
    if (!['full', 'normal', 'last'].includes(s.scale)) s.scale = DEFAULTS.scale;
    s.best = BEST_PERIODS.some((x) => x[0] === s.best) ? s.best : DEFAULTS.best;
    return s;
  }
  function clampMin(v) { return Math.min(240, Math.max(5, Math.round(+v) || DEFAULTS.everyMin)); }
  const S = loadSettings();
  const saveSettings = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
  // Einstellungen, die in einem anderen Tab geändert wurden, gelten hier sofort mit
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE_KEY) return;
    const n = loadSettings();
    S.everyMin = n.everyMin; S.vehicles = n.vehicles; S.theme = n.theme;
  });
  const VEH_EVERY = 60 * 60e3;
  const BACK_DAYS = 7;   // so weit zeigt das Spiel die Tagesübersicht rückwirkend

  const TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};
  const typeName = (t) => TYPES[t] || 'Fahrzeugtyp ' + t;

  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ---------- Datum (Tage als 'JJJJ-MM-TT') ---------- */
  const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayKey = () => berlin.format(new Date());
  const utcKey = () => new Date().toISOString().slice(0, 10);
  const addDays = (k, n) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const isDay = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && !isNaN(Date.parse(k));
  const fmtDay = (k) => k.slice(8, 10) + '.' + k.slice(5, 7) + '.' + k.slice(0, 4);
  function rangeDays(a, b) { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; }

  /* ---------- Speicher: IndexedDB (Cookies und localStorage wären zu klein) ----------
   * days  { d, at, final, rows: [[Beschreibung, Credits gesamt, Anzahl]] }   Tagesübersicht
   * veh   { d, n: { Typ: Anzahl }, km: { FahrzeugID: km }, al: { FahrzeugID: Alarmierungen }, est }
   * snaps { t, cur, total, rank }                                             Kontostand
   * meta  einzelne Werte unter festem Namen
   */
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, fail) => {
        const r = indexedDB.open('lssStatistik', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('days', { keyPath: 'd' });
          r.result.createObjectStore('veh', { keyPath: 'd' });
          r.result.createObjectStore('snaps', { keyPath: 't' });
          r.result.createObjectStore('meta');
        };
        r.onsuccess = () => {
          // Löscht der Browser die Daten bei offenem Spiel, beim nächsten Zugriff neu öffnen
          r.result.onclose = () => { dbp = null; };
          r.result.onversionchange = () => { r.result.close(); dbp = null; };
          ok(r.result);
        };
        r.onerror = () => fail(r.error || new Error('Speicher nicht verfügbar'));
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  // fn(tx) läuft in einer Transaktion. Was fn zurückgibt (Anfrage oder Wert), ist das Ergebnis.
  async function tx(stores, mode, fn) {
    const d = await db();
    return new Promise((ok, fail) => {
      const t = d.transaction(stores, mode);
      const r = fn(t);
      t.oncomplete = () => ok(r instanceof IDBRequest ? r.result : r);
      t.onerror = t.onabort = () => fail(t.error || new Error('Speichern fehlgeschlagen'));
    });
  }
  const getOne = (s, k) => tx([s], 'readonly', (t) => t.objectStore(s).get(k));
  const getAll = (s, a, b) => tx([s], 'readonly', (t) => t.objectStore(s).getAll(a == null ? null : IDBKeyRange.bound(a, b)));
  const getMeta = (k) => getOne('meta', k);
  const putMeta = (k, v) => tx(['meta'], 'readwrite', (t) => { t.objectStore('meta').put(v, k); });
  // Datensatz lesen, ändern und schreiben in einem Zug, damit sich zwei Tabs nicht überschreiben
  function change(store, key, fn) {
    const r = store.get(key);
    r.onsuccess = () => { const v = fn(r.result); if (v) store.put(v); };
  }
  const newVeh = (d) => ({ d, n: {}, km: {}, al: {} });

  /* ---------- Credits: Tagesübersicht lesen ---------- */
  function parseNum(t) {
    const m = String(t || '').replace(/[\u2212\u2013]/g, '-').match(/-?\s*\d[\d.,\s\u00a0]*/);
    return m ? parseInt(m[0].replace(/[^\d-]/g, ''), 10) || 0 : 0;
  }
  // Steht das Datum in der Überschrift, gilt das. near: erwarteter Tag, nur ±1 wird geglaubt.
  function headDate(doc, near) {
    for (const el of doc.querySelectorAll('.page-header, h1, h2, h3')) {
      const t = el.textContent;
      const a = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/), b = t.match(/(\d{4})-(\d\d)-(\d\d)/);
      const k = a ? a[3] + '-' + a[2].padStart(2, '0') + '-' + a[1].padStart(2, '0') : b ? b[0] : '';
      if (isDay(k) && Math.abs(dayDiff(k, near)) <= 1) return k;
    }
    return null;
  }
  function parseDaily(html, near) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('#daily_table');
    if (!table) throw new Error('Tagesübersicht nicht gefunden (nicht eingeloggt oder Seite geändert)');
    const sum = new Map();
    for (const tr of table.querySelectorAll('tbody tr')) {
      const c = tr.children;
      if (c.length < 4) continue;
      const desc = c[3].textContent.replace(/\s+/g, ' ').trim();
      if (!desc) continue;
      const e = sum.get(desc) || [desc, 0, 0];
      e[1] += parseNum(c[0].textContent);
      e[2] += parseNum(c[2].textContent);
      sum.set(desc, e);
    }
    return { date: headDate(doc, near), rows: [...sum.values()] };
  }
  const countOf = (rows) => rows.reduce((s, r) => s + r[2], 0);

  async function fetchDaily(page) {
    const today = todayKey(), utc = utcKey();
    const r = await fetch('/credits/daily?page=' + page, { credentials: 'include' });
    if (!r.ok) throw new Error('Tagesübersicht: HTTP ' + r.status);
    const html = await r.text();
    if (todayKey() !== today || utcKey() !== utc) return null;   // Tageswechsel während der Abfrage
    const p = parseDaily(html, addDays(today, page));
    // Ohne Datum auf der Seite ist kurz nach Mitternacht unklar, welcher Tag gemeint ist
    if (!p.date && today !== utc) return null;
    const d = p.date || addDays(today, page);
    return { d, at: Date.now(), final: d < (utc < today ? utc : today), rows: p.rows };
  }
  // Die Zahlen eines Tages wachsen nur. Ein kleinerer Stand gehört nicht zu diesem Tag.
  function mergeDay(old, neu) {
    if (!old) return neu;
    const a = countOf(old.rows), b = countOf(neu.rows);
    if (b < a) return old;
    if (b === a && old.final && !neu.final) return old;
    return neu;
  }
  const putDay = (rec) => tx(['days'], 'readwrite', (t) => change(t.objectStore('days'), rec.d, (old) => mergeDay(old, rec)));

  async function syncCredits() {
    const cur = await fetchDaily(0);
    if (!cur) return;
    await putDay(cur);
    const curRows = JSON.stringify(cur.rows);
    // Tage, die noch nicht abgeschlossen gespeichert sind, nachholen
    for (let p = -1; p >= -BACK_DAYS; p--) {
      const old = await getOne('days', addDays(cur.d, p));
      if (old && old.final) continue;
      await sleep(400);
      const rec = await fetchDaily(p);
      if (!rec || rec.d === cur.d) continue;
      if (rec.rows.length && JSON.stringify(rec.rows) === curRows) continue;   // Spiel zeigt statt des alten Tages wieder heute
      await putDay(rec);
    }
  }

  async function syncAccount() {
    const load = (u) => fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status))));
    const u = await load('/api/userinfo').catch(() => load('/api/credits'));
    if (typeof u.credits_user_current !== 'number') throw new Error('Kontostand nicht lesbar');
    const now = Date.now();
    await tx(['snaps'], 'readwrite', (t) => { t.objectStore('snaps').put({ t: now, cur: u.credits_user_current, total: u.credits_user_total, rank: u.user_toplist_position }); });
    // Älter als 30 Tage: nur den letzten Stand je Tag behalten
    if (await getMeta('thinned') !== todayKey()) {
      const old = await getAll('snaps', 0, now - 30 * 864e5);
      const last = {};
      for (const s of old) last[berlin.format(new Date(s.t))] = s.t;
      const keep = new Set(Object.values(last));
      await tx(['snaps', 'meta'], 'readwrite', (t) => {
        for (const s of old) if (!keep.has(s.t)) t.objectStore('snaps').delete(s.t);
        t.objectStore('meta').put(todayKey(), 'thinned');
      });
    }
  }

  // Namen aller Einsätze, um eigene Einsätze in der Tagesübersicht zu erkennen
  let missionNames = new Set();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  async function syncMissions() {
    let m = await getMeta('missions');
    if (!m || Date.now() - m.at > 7 * 864e5) {
      const r = await fetch('/einsaetze.json', { credentials: 'include' });
      if (r.ok) {
        const names = [...new Set((await r.json()).map((x) => norm(String(x.name || ''))).filter(Boolean))];
        if (names.length) { m = { at: Date.now(), names }; await putMeta('missions', m); }
      }
    }
    if (m) missionNames = new Set(m.names);
  }

  /* ---------- Fahrzeuge ---------- */
  async function syncVehicles() {
    const last = (await getMeta('vehAt')) || 0;
    if (Date.now() - last < VEH_EVERY - 60e3) return;
    await putMeta('vehAt', Date.now());
    const list = await lssJson('/api/vehicles', { maxAge: VEH_EVERY });
    const n = {}, seen = {};
    for (const v of list) {
      n[v.vehicle_type] = (n[v.vehicle_type] || 0) + 1;
      seen[v.id] = [v.vehicle_type, v.caption];
    }
    const today = todayKey();
    await tx(['veh', 'meta'], 'readwrite', (t) => {
      change(t.objectStore('veh'), today, (o) => Object.assign(o || newVeh(today), { n }));
      // verkaufte Fahrzeuge bleiben bekannt, damit ihre alten Zahlen einen Namen haben
      const m = t.objectStore('meta'), r = m.get('vmap');
      r.onsuccess = () => m.put(Object.assign(r.result || {}, seen), 'vmap');
      m.put(list.length, 'fleet');
    });
    const res = await fetch('/api/v1/vehicle_distances.json', { credentials: 'include' });
    if (!res.ok) throw new Error('Kilometer: HTTP ' + res.status);
    const dist = await res.json();
    await addDistances(Array.isArray(dist) ? dist : dist.result || [], today);
  }
  // Das Spiel liefert Kilometer als Gesamtstand. Gespeichert wird der Zuwachs seit dem letzten Stand.
  function addDistances(list, today) {
    const km = {};
    for (const x of list) if (x && x.vehicle_id != null) km[x.vehicle_id] = [+x.distance_km || 0, +x.distance_km_30d || 0];
    if (!Object.keys(km).length) return Promise.resolve();
    return tx(['veh', 'meta'], 'readwrite', (t) => {
      const m = t.objectStore('meta'), r = m.get('dist');
      r.onsuccess = () => {
        const old = r.result;
        m.put({ at: Date.now(), d: today, km }, 'dist');
        if (!old) return;
        const plus = {};
        for (const id in km) { const x = km[id][0] - (old.km[id] ? old.km[id][0] : 0); if (x > 0.005) plus[id] = x; }
        // War das Spiel mehrere Tage zu, wird der Zuwachs gleichmäßig auf diese Tage verteilt
        const gap = dayDiff(old.d, today);
        const days = gap > 1 ? rangeDays(addDays(old.d, 1), today) : [today];
        for (const d of days) {
          change(t.objectStore('veh'), d, (o) => {
            o = o || newVeh(d);
            for (const id in plus) o.km[id] = Math.round(((o.km[id] || 0) + plus[id] / days.length) * 1000) / 1000;
            if (days.length > 1) o.est = true;
            return o;
          });
        }
      };
    });
  }

  // Alarmierungen: Jeder Wechsel in Status 3 (auf Anfahrt) zählt einmal
  const fms = {};
  let alarms = {};   // Tag -> { FahrzeugID: Anzahl }, noch nicht gespeichert
  let leader = false;
  function onRadio(m) {
    if (!leader || !m || m.type !== 'vehicle_fms' || String(m.user_id) !== String(window.user_id)) return;
    const st = +m.fms_real;
    if (st === 3 && fms[m.id] !== 3) {
      const d = todayKey();
      const a = alarms[d] || (alarms[d] = {});
      a[m.id] = (a[m.id] || 0) + 1;
    }
    fms[m.id] = st;
  }
  function hookRadio(tries) {
    const orig = window.radioMessage;
    if (typeof orig !== 'function') { if (tries < 30) setTimeout(() => hookRadio(tries + 1), 1000); return; }
    window.radioMessage = function (m) {
      try { onRadio(m); } catch (e) { console.warn('[Statistik] Funkmeldung:', e); }
      return orig.apply(this, arguments);
    };
  }
  async function flushAlarms() {
    const a = alarms;
    if (!Object.keys(a).length) return;
    alarms = {};
    try {
      await tx(['veh', 'meta'], 'readwrite', (t) => {
        for (const d in a) {
          change(t.objectStore('veh'), d, (o) => {
            o = o || newVeh(d);
            for (const id in a[d]) o.al[id] = (o.al[id] || 0) + a[d][id];
            return o;
          });
        }
        const m = t.objectStore('meta'), r = m.get('alarmSince');
        r.onsuccess = () => { if (!r.result) m.put(Object.keys(a).sort()[0], 'alarmSince'); };
      });
    } catch (e) {
      for (const d in a) { const b = alarms[d] || (alarms[d] = {}); for (const id in a[d]) b[id] = (b[id] || 0) + a[d][id]; }
      console.warn('[Statistik] Alarmierungen speichern:', e);
    }
  }

  /* ---------- Automatische Sicherung ----------
   * Das kleine Zusatzskript „LSS Sicherung“ bewahrt eine Kopie im Speicher von Tampermonkey
   * auf. Der übersteht das Löschen von Cookies und Websitedaten. Ohne das Zusatzskript passiert hier nichts.
   * Gesichert wird je Monat ein Paket. Vor jedem Schreiben wird die Sicherung mit den Daten im Browser
   * zusammengeführt, ein leerer oder älterer Stand kann einen volleren also nie überschreiben.
   */
  const BACKUP_URL = 'https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js';
  const BACKUP_EVERY = 30 * 60e3;
  const backup = { on: null, at: 0, error: null };   // on: null = noch nicht geprüft
  let askId = 0;
  function ask(op, key, value, wait) {
    return new Promise((ok, fail) => {
      const id = VERSION + '-' + Date.now() + '-' + (++askId);
      const done = (fn, x) => { clearTimeout(timer); document.removeEventListener('lss-sicherung:antwort', on); fn(x); };
      const on = (e) => {
        let a;
        try { a = JSON.parse(e.detail); } catch (err) { return; }
        if (a.id === id) { if (a.ok) done(ok, a.value); else done(fail, new Error(a.error)); }
      };
      const timer = setTimeout(() => done(fail, new Error('Sicherungs-Skript antwortet nicht')), wait || 10000);
      document.addEventListener('lss-sicherung:antwort', on);
      document.dispatchEvent(new CustomEvent('lss-sicherung:frage', { detail: JSON.stringify({ id, op, key, value }) }));
    });
  }
  const askJson = async (key) => { const t = await ask('get', 'statistik:' + key); return t ? JSON.parse(t) : null; };
  async function monthCounts() {
    const [d, v] = await tx(['days', 'veh'], 'readonly', (t) => {
      const out = [[], []];
      ['days', 'veh'].forEach((s, i) => { const r = t.objectStore(s).getAllKeys(); r.onsuccess = () => { out[i] = r.result; }; });
      return out;
    });
    const m = {};
    [d, v].forEach((list, i) => list.forEach((k) => { const c = m[k.slice(0, 7)] || (m[k.slice(0, 7)] = [0, 0]); c[i]++; }));
    return m;
  }
  async function runBackup() {
    backup.on = await ask('ping', null, null, 1500).then(() => true, () => false);
    if (!backup.on) return;
    try {
      let index = (await askJson('index')) || { at: 0, months: {} };
      // Wer die Statistik absichtlich gelöscht hat, bekommt sie nicht aus der Sicherung zurück
      const wiped = (await getMeta('deletedAt')) || 0;
      if (index.at && wiped > index.at) { await ask('clear', 'statistik:alles'); index = { at: 0, months: {} }; }
      const today = todayKey(), cur = today.slice(0, 7), last = addDays(cur + '-01', -1).slice(0, 7);
      const live = (m) => m === cur || m === last;   // ältere Monate ändern sich nicht mehr
      const old = {};
      let have = await monthCounts(), restored = false;
      const rest = index.at ? await askJson('rest') : null;
      for (const m of Object.keys(index.months)) {
        const h0 = have[m] || [0, 0], b = index.months[m];
        if (!live(m) && h0[0] >= b[0] && h0[1] >= b[1]) continue;
        const text = await ask('get', 'statistik:monat:' + m);
        if (!text) continue;
        old[m] = text;
        if (h0[0] < b[0] || h0[1] < b[1]) restored = true;
        await importData(JSON.parse(text));
      }
      if (rest) {
        await importData({ days: [], vmap: rest.vmap, alarmSince: rest.alarmSince });
        const d = rest.dist;
        if (isObj(d) && isDay(d.d) && isObj(d.km)) await tx(['meta'], 'readwrite', (t) => { const s = t.objectStore('meta'), r = s.get('dist'); r.onsuccess = () => { if (!r.result) s.put(d, 'dist'); }; });
      }
      // Ab hier enthält der Browser alles, was in der Sicherung stand
      have = await monthCounts();
      for (const m of Object.keys(have)) {
        const b = index.months[m];
        if (!live(m) && b && b[0] === have[m][0] && b[1] === have[m][1]) continue;
        const from = m + '-01', to = m + '-31', next = addDays(addDays(from, 31).slice(0, 7) + '-01', 0);
        const [days, veh, snaps] = await Promise.all([getAll('days', from, to), getAll('veh', from, to), getAll('snaps', Date.parse(from + 'T00:00:00'), Date.parse(next + 'T00:00:00') - 1)]);
        const text = JSON.stringify({ days, veh, snaps });
        if (text !== old[m]) await ask('set', 'statistik:monat:' + m, text);
      }
      if (Object.keys(have).length) {
        const [vmap, alarmSince, dist] = await Promise.all(['vmap', 'alarmSince', 'dist'].map(getMeta));
        await ask('set', 'statistik:rest', JSON.stringify({ vmap, alarmSince, dist }));
        await ask('set', 'statistik:index', JSON.stringify({ at: Date.now(), months: have }));
        backup.at = Date.now();
      }
      backup.error = null;
      if (restored) { backup.restored = true; if (isOpen()) render(true); }
    } catch (e) { backup.error = e.message || String(e); console.warn('[Statistik] Sicherung:', e); }
  }

  /* ---------- Ablauf ---------- */
  const locked = (name, fn) => (navigator.locks ? navigator.locks.request(name, fn) : fn());
  let busy = null, ran = false;
  function sync(manual) {
    if (busy) return busy;
    busy = locked('lssStatistik.sync', async () => {
      if (backup.on == null) await runBackup();   // erst wiederherstellen, dann Neues sammeln
      const at = (await getMeta('syncAt')) || 0;
      if (!manual && Date.now() - at < S.everyMin * 60e3 - 5e3) return;
      ran = true;
      await putMeta('syncAt', Date.now());
      const errors = [];
      const steps = [['Einsatzliste', syncMissions], ['Credits', syncCredits], ['Kontostand', syncAccount]];
      if (S.vehicles) steps.push(['Fahrzeuge', syncVehicles]);
      for (const [name, fn] of steps) {
        try { await fn(); } catch (e) { errors.push(name + ': ' + (e.message || e)); console.warn('[Statistik] ' + name + ':', e); }
      }
      await putMeta('lastErrors', errors);
      await putMeta('doneAt', Date.now());
      if (manual || Date.now() - backup.at > BACKUP_EVERY) { await flushAlarms(); await runBackup(); }
    }).catch((e) => console.warn('[Statistik]', e)).finally(() => { busy = null; if (isOpen()) { if (ran) render(true); else renderStatus(); } ran = false; });
    if (isOpen()) renderStatus();
    return busy;
  }
  // Bei mehreren offenen Tabs sammelt nur einer. Schließt man ihn, übernimmt der nächste.
  function lead() {
    leader = true;
    setTimeout(() => sync(), 6000);
    setInterval(flushAlarms, 20e3);
    window.addEventListener('pagehide', flushAlarms);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushAlarms(); });
  }
  // Jede Minute: fällige Abfrage starten oder zeigen, was ein anderer Tab inzwischen geholt hat.
  // Der Statistik-Tab fragt auch ab, wenn das Spiel zu ist. Ob etwas fällig ist, steht im gemeinsamen
  // Speicher, zwei Tabs fragen also nie doppelt. Alarmierungen zählt nur ein Tab mit dem Spiel.
  async function tick() {
    if (leader || TAB) await sync();
    if (isOpen() && view && !busy && (await getMeta('doneAt')) !== view.meta.doneAt) render(true);
  }
  setTimeout(() => locked('lssStatistik.sync', () => (backup.on == null ? runBackup() : null)).catch((e) => console.warn('[Statistik] Sicherung:', e)), 300);
  setInterval(() => tick().catch(() => {}), 60e3);
  if (!TAB) hookRadio(0);
  if (TAB) setTimeout(() => sync(), 1000);   // hier kommen keine Funkmeldungen an: nicht als Sammler anmelden
  else if (navigator.locks) navigator.locks.request('lssStatistik.sammeln', () => { lead(); return new Promise(() => {}); });
  else lead();

  /* ---------- Einordnung der Buchungen ---------- */
  // Reihenfolge zählt: die erste passende Regel gilt.
  const CATS = [
    ['alliance', 'Verbandseinsätze', /^\[Verband\]/],
    ['event', 'Verbands-Events', /Verbands-Event/],
    ['cancelled', 'Abgebrochene Einsätze', / - abgebrochen$/i],
    ['false', 'Fehlalarme', /Fehlalarm/i],
    ['mission', 'Eigene Einsätze', (d) => { const b = baseName(d); return b === TRANSFER || missionNames.has(b); }],
    ['patients', 'Patienten', /^Patient(en)?\b|Patienten? Behandlung/i],
    ['patientsAlliance', 'Krankenhaus: Verbandseinlieferung', /^Krankenhaus - Verband/],
    ['prisonersAlliance', 'Polizei: Verbandseinlieferung', /^Polizei - Verband/],
    ['prisoners', 'Gefangene', /Gefangenen? transportiert/],
    ['guard', 'Sicherheitswachen', /Sicherheitswache/],
    ['task', 'Aufgaben', /Erfüllte Aufgabe/],
    ['login', 'Login-Bonus', /Login-Bonus/],
    ['vehicle', 'Fahrzeuge gekauft', /Fahrzeug gekauft/],
    ['equipment', 'Ausrüstung und Umrüstung', /Ausrüstung gekauft|Fahrzeug umgerüstet/],
    ['school', 'Lehrgänge', /Ausbildung|Lehrgang/],
    ['extend', 'Gebäude ausgebaut', /Wache (erweitert|ausgebaut)|^Abbrechen:|Gebäudeausbau|Spezialisierung|Gebäudekomplex/],
    ['building', 'Gebäude gebaut oder abgerissen', /Gebäude (gebaut|abgerissen)|Rückerstattung Gebäude/],
  ];
  const CAT_NAME = Object.fromEntries(CATS.map((c) => [c[0], c[1]]).concat([['other', 'Sonstiges']]));
  const MISSION_CATS = ['mission', 'alliance', 'false'];
  // Das Spiel bucht Intensivverlegungen je Fahrzeug: „Intensivverlegung (Fahrzeugname)“. Hier zählen alle als ein Einsatztyp.
  const TRANSFER = 'Intensivverlegung';
  function baseName(d) {
    const b = norm(d.replace(/^\[Verband\]\s*/, '').replace(/ - (Fehlalarm|abgebrochen)$/i, '').replace(/ \(Brandmeldeanlage\)$/, ''));
    return b.startsWith(TRANSFER + ' (') ? TRANSFER : b;
  }
  let catCache = new Map();
  function catOf(d) {
    let c = catCache.get(d);
    if (!c) {
      const hit = CATS.find((x) => (typeof x[2] === 'function' ? x[2](d) : x[2].test(d)));
      c = hit ? hit[0] : 'other';
      catCache.set(d, c);
    }
    return c;
  }

  /* ---------- Auswertung ---------- */
  function period() {
    const t = todayKey(), y = +t.slice(0, 4), m = +t.slice(5, 7);
    if (tab === 'best') {
      if (S.best === 'all') return [null, t];
      const last = new Date(Date.UTC(y, m - +S.best, 0)).toISOString().slice(0, 10);   // letzter Tag des Monats vor X Monaten
      const same = last.slice(0, 8) + t.slice(8);
      return [addDays(same < last ? same : last, 1), t];
    }
    const p = S.period;
    const dow = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7;   // 0 = Montag
    if (p === 'today') return [t, t];
    if (p === 'yesterday') return [addDays(t, -1), addDays(t, -1)];
    if (p === 'lastweek') return [addDays(t, -dow - 7), addDays(t, -dow - 1)];
    if (p === 'month') return [t.slice(0, 8) + '01', t];
    if (p === 'lastmonth') { const e = addDays(t.slice(0, 8) + '01', -1); return [e.slice(0, 8) + '01', e]; }
    if (p === 'year') return [y + '-01-01', t];
    if (p === 'all') return [null, t];
    if (p === 'custom' && isDay(S.from) && isDay(S.to)) return S.from <= S.to ? [S.from, S.to > t ? t : S.to] : [S.to, S.from > t ? t : S.from];
    return [addDays(t, 1 - (+p || 7)), t];
  }
  const PERIODS = [['today', 'Heute'], ['yesterday', 'Gestern'], ['7', 'Letzte 7 Tage'], ['lastweek', 'Letzte Woche'], ['30', 'Letzte 30 Tage'], ['month', 'Dieser Monat'],
    ['lastmonth', 'Letzter Monat'], ['90', 'Letzte 90 Tage'], ['year', 'Dieses Jahr'], ['all', 'Alles'], ['custom', 'Eigener Zeitraum']];

  function sumDay(rec) {
    const o = { plus: 0, minus: 0, net: 0, missions: 0, missionCr: 0, patients: 0, patientCr: 0 };
    for (const [desc, total, n] of rec.rows) {
      if (total > 0) o.plus += total; else o.minus -= total;
      o.net += total;
      if (MISSION_CATS.includes(catOf(desc))) { o.missions += n; o.missionCr += total; }
      else if (catOf(desc) === 'patients') { o.patients += n; o.patientCr += total; }
    }
    return o;
  }
  const addSums = (list) => list.reduce((a, b) => { for (const k in a) a[k] += b[k]; return a; }, { plus: 0, minus: 0, net: 0, missions: 0, missionCr: 0, patients: 0, patientCr: 0 });

  async function loadView() {
    let [a, b] = period();
    const [first, meta] = await Promise.all([
      tx(['days', 'veh'], 'readonly', (t) => {
        const out = {};
        for (const s of ['days', 'veh']) { const r = t.objectStore(s).openKeyCursor(); r.onsuccess = () => { out[s] = r.result && r.result.key; }; }
        return out;
      }),
      tx(['meta'], 'readonly', (t) => {
        const out = {};
        for (const k of ['missions', 'vmap', 'dist', 'fleet', 'alarmSince', 'syncAt', 'vehAt', 'lastErrors', 'doneAt']) { const r = t.objectStore('meta').get(k); r.onsuccess = () => { out[k] = r.result; }; }
        return out;
      })]);
    if (meta.missions && meta.missions.names.length !== missionNames.size) missionNames = new Set(meta.missions.names);
    catCache = new Map();
    const t = todayKey();
    const begin = [first.days, first.veh].filter(Boolean).sort()[0] || t;
    if (!a) a = begin;
    const len = dayDiff(a, b) + 1;
    const pa = addDays(a, -len), pb = addDays(a, -1);
    const [days, veh, prev] = await Promise.all([getAll('days', a, b), getAll('veh', a, b), b < t ? getAll('days', pa, pb) : []]);
    const byDay = Object.fromEntries(days.map((x) => [x.d, x]));
    // Fehlende und unvollständige Tage seit Beginn der Aufzeichnung
    const from = first.days && first.days > a ? first.days : a;
    const missing = first.days ? rangeDays(from, b).filter((d) => !byDay[d] || (!byDay[d].final && d < t)) : [];
    return { a, b, len, days, byDay, veh, meta, first, missing, today: t,
      prev: prev.length === len && prev.every((x) => x.final) ? addSums(prev.map(sumDay)) : null };
  }

  function byDesc(days) {
    const m = new Map();
    for (const d of days) for (const [desc, total, n] of d.rows) {
      const e = m.get(desc) || { desc, cat: catOf(desc), total: 0, n: 0 };
      e.total += total; e.n += n;
      m.set(desc, e);
    }
    return [...m.values()];
  }
  function byCat(list) {
    const m = {};
    for (const e of list) {
      const c = m[e.cat] || (m[e.cat] = { cat: e.cat, name: CAT_NAME[e.cat], total: 0, n: 0, items: [] });
      c.total += e.total; c.n += e.n; c.items.push(e);
    }
    return Object.values(m);
  }
  function byMission(list) {
    const m = new Map();
    for (const e of list) {
      if (!MISSION_CATS.includes(e.cat)) continue;
      const name = baseName(e.desc) || e.desc;
      const o = m.get(name) || { name, own: 0, alliance: 0, fa: 0, n: 0, total: 0 };
      o[e.cat === 'mission' ? 'own' : e.cat === 'alliance' ? 'alliance' : 'fa'] += e.n;
      o.n += e.n; o.total += e.total;
      m.set(name, o);
    }
    return [...m.values()].map((o) => Object.assign(o, { avg: o.n ? o.total / o.n : 0 }));
  }

  /* ---------- Oberfläche: Helfer ---------- */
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
  function sv(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  }
  const num = (n) => Math.round(n).toLocaleString('de-DE');
  const dec = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct = (x) => (x * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
  function short(n) {
    const a = Math.abs(n), f = (x, u) => x.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + u;
    return a >= 1e9 ? f(n / 1e9, ' Mrd.') : a >= 1e6 ? f(n / 1e6, ' Mio.') : a >= 1e4 ? f(n / 1e3, ' Tsd.') : num(n);
  }
  const fmtTime = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--c1:#338ced;--c2:#e5484d;color-scheme:dark';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--c1:#257de0;--c2:#d63b3f;color-scheme:light';
  const CSS = `
  .lst-theme{${VARS}}
  .lst-theme.light{${VARS_LIGHT}}
  #lst-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lst-box{background:var(--bg);color:var(--fg);width:min(1200px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lst-box *{box-sizing:border-box}
  #lst-box,#lst-box p,#lst-box label,#lst-box span,#lst-box h3,#lst-box h4,#lst-box legend,#lst-box td,#lst-box th,#lst-box summary{color:var(--fg)}
  #lst-box header{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lst-box header h3{margin:0;font-size:16px;flex:1}
  #lst-box h4{font-size:14px;font-weight:600;margin:20px 0 8px}
  #lst-box .muted{color:var(--fg2) !important}
  #lst-box .ok{color:var(--ok) !important}
  #lst-box .warn{color:var(--warn) !important}
  #lst-box .err{color:var(--err) !important}
  #lst-box a{color:var(--link)}
  #lst-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2);overflow-x:auto;flex:none}
  #lst-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2);white-space:nowrap}
  #lst-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lst-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--line)}
  #lst-bar .lst-sp{flex:1}
  #lst-body{flex:1;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}
  .lst-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  .lst-btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .lst-btn.danger{border-color:var(--err);color:var(--err)}
  #lst-box a.lst-btn{color:var(--fg);text-decoration:none}
  #lst-overlay.page{background:var(--bg)}
  #lst-overlay.page #lst-box{width:100%;height:100%;border-radius:0;box-shadow:none}
  .lst-btn:disabled{opacity:.5;cursor:default}
  .lst-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lst-box input[type=text],#lst-box input[type=search],#lst-box input[type=number],#lst-box input[type=date],#lst-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);height:auto;width:auto;margin:0}
  #lst-box input[type=number]{width:64px}
  #lst-box label{font-weight:normal;margin:0;display:inline-flex;gap:5px;align-items:center}
  #lst-box option{color:var(--in-fg);background:var(--in-bg)}
  .lst-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .lst-tile{background:var(--bg2);border-radius:6px;padding:10px 12px}
  .lst-tile b{display:block;font-size:22px;font-weight:600;line-height:1.3}
  .lst-tile small{color:var(--fg2);font-size:12px}
  .lst-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lst-row h4{flex:1;min-width:180px}
  .lst-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:0 32px}
  .lst-hb{display:grid;grid-template-columns:minmax(110px,38%) 1fr;gap:10px;align-items:center;padding:3px 0}
  .lst-hb>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lst-hb>div{display:flex;align-items:center;gap:8px;min-width:0}
  .lst-hb i{display:block;height:14px;border-radius:0 4px 4px 0;min-width:2px;flex:none}
  .lst-hb em{font-style:normal;white-space:nowrap;color:var(--fg)}
  .lst-chart{position:relative}
  .lst-chart svg{display:block;width:100%;overflow:visible}
  .lst-chart text{fill:var(--fg2);font:11px -apple-system,Segoe UI,Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums}
  .lst-chart text.tag{fill:var(--fg);font-weight:600}
  .lst-chart .hit{fill:transparent}
  .lst-chart .hit:hover,.lst-chart .hit.on{fill:var(--fg);fill-opacity:.07}
  .lst-tip{position:absolute;pointer-events:none;background:var(--bg3);border:1px solid var(--line);border-radius:5px;padding:5px 9px;white-space:nowrap;font-size:12px;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  .lst-legend{display:flex;gap:16px;margin:0 0 4px 66px}
  .lst-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px}
  .lst-scroll{overflow-x:auto}
  .lst-best{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px}
  .lst-best section{background:var(--bg2);border-radius:6px;padding:12px 14px}
  #lst-box .lst-best h4{margin:0 0 4px}
  .lst-best b.rank{font-size:22px;font-weight:600;line-height:1.3}
  .lst-best p{margin:0 0 2px}
  .lst-best ol{list-style:none;margin:10px 0 0;padding:0}
  .lst-best li{display:grid;grid-template-columns:26px 104px 1fr auto;gap:8px;align-items:center;padding:3px 6px;border-radius:4px;font-variant-numeric:tabular-nums}
  .lst-best li.now{background:var(--bg3);font-weight:600}
  .lst-best li.gap{margin-top:6px}
  .lst-best li i{display:block;height:10px;min-width:2px;border-radius:0 4px 4px 0;background:var(--c1)}
  .lst-tbl{border-collapse:separate;border-spacing:0;font-size:13px;width:100%}
  .lst-tbl th,.lst-tbl td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .lst-tbl th{background:var(--bg2);font-weight:600}
  .lst-tbl th button{all:unset;cursor:pointer;color:var(--fg)}
  .lst-tbl th button:focus-visible{outline:2px solid var(--link)}
  .lst-tbl .l{text-align:left;white-space:normal}
  .lst-tbl tbody tr:hover td{background:var(--bg3)}
  .lst-tbl tr.click{cursor:pointer}
  .lst-tbl tr.sub td{background:var(--bg2)}
  .lst-tbl tr.sub td.l{padding-left:28px}
  .lst-tbl tr.sel td{background:var(--bg3)}
  .lst-link{all:unset;cursor:pointer;color:var(--fg)}
  .lst-link:hover{text-decoration:underline}
  .lst-link:focus-visible{outline:2px solid var(--link)}
  #lst-box fieldset{border:1px solid var(--line);border-radius:6px;margin:0 0 12px;padding:8px 12px;min-width:0}
  #lst-box legend{font-weight:600;padding:0 4px;width:auto;border:0;margin:0;font-size:13px}
  #lst-box details{margin-top:6px}
  #lst-box summary{cursor:pointer;color:var(--fg2)}
  `;
  document.head.append(h('style', { id: 'lst-style' }, CSS));

  /* ---------- Diagramme ---------- */
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    return [1, 2, 2.5, 4, 5, 8, 10].map((x) => x * p).find((x) => x >= v - 1e-9);
  }
  function chartBase(draw) {
    const box = h('div', { class: 'lst-chart' });
    const paint = () => { if (box.isConnected && box.clientWidth) { box.innerHTML = ''; draw(box, box.clientWidth); } };
    requestAnimationFrame(() => { paint(); let w = box.clientWidth; new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; paint(); } }).observe(box); });
    return box;
  }
  function showTip(box, x, W, lines) {
    hideTip(box);
    const tip = h('div', { class: 'lst-tip' }, lines.map((l, i) => h('div', { class: i ? '' : 'muted' }, l)));
    box.append(tip);
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px';
    tip.style.top = '0';
  }
  function hideTip(box) { box.querySelectorAll('.lst-tip').forEach((t) => t.remove()); }

  // Bis zu welchem Betrag die Balken ganz gezeigt werden. Höhere werden am Rand abgeschnitten.
  function scaleCap(items, of) {
    const abs = (list) => list.flatMap(of).map((v) => Math.abs(v || 0)).filter((v) => v > 0).sort((a, b) => a - b);
    if (S.scale === 'full') return Infinity;
    const last = abs(items.slice(-1)).pop();
    if (S.scale === 'last' && last) return last;   // ohne Wert im letzten Balken wie „ohne Ausreißer“
    const a = abs(items);
    if (a.length < 4) return Infinity;
    const q = (p) => a[Math.round(p * (a.length - 1))];
    const limit = q(0.75) + 1.5 * (q(0.75) - q(0.25));   // übliche Grenze für Ausreißer
    return a.filter((v) => v <= limit).pop();
  }

  // items: [{ label, full, v (null = keine Daten), note }]
  // Mit pair = [[Name, Farbe], [Name, Farbe]] hat jeder Eintrag statt v zwei Werte vs: zwei halbe Balken nebeneinander
  function columns(items, fmt, color, name, pair) {
    const of = (it) => (pair ? it.vs : [it.v]);
    return chartBase((box, W) => {
      const cap = scaleCap(items, of);
      const vals = items.flatMap(of).map((v) => Math.max(-cap, Math.min(cap, v || 0)));
      const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
      const step = niceMax(Math.max(hi, -lo) / 4);
      const top = hi > 0 ? Math.ceil(hi / step - 1e-9) * step : lo < 0 ? 0 : step;
      const bot = lo < 0 ? Math.floor(lo / step + 1e-9) * step : 0;
      const cut = (v) => v > top * (1 + 1e-9) || v < bot * (1 + 1e-9);
      // Platz für die Beträge abgeschnittener Balken, bei zwei Balken untereinander
      const tags = items.map((it) => of(it).filter((v) => v && cut(v)));
      const rowsUp = Math.max(0, ...tags.map((t) => t.filter((v) => v > 0).length)), rowsDown = Math.max(0, ...tags.map((t) => t.filter((v) => v < 0).length));
      const L = 66, R = 6, slot = (W - L - R) / items.length, tagged = slot >= 54;
      const T = 22 + (tagged && rowsUp > 1 ? 14 : 0), B = 24 + (tagged && rowsDown ? 14 : 0), H = T + 174 + B;
      const y = (v) => T + (top - Math.max(bot, Math.min(top, v))) / (top - bot) * (H - T - B);
      const full = Math.max(1, Math.min(pair ? 32 : 24, slot - 2));
      const gap = pair && full >= 8 ? 2 : 0, bw = pair ? (full - gap) / 2 : full;
      const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': name });
      for (let v = bot; v <= top + step / 2; v += step) {
        const zero = Math.abs(v) < step / 2;
        svg.append(sv('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: zero ? 'var(--in-line)' : 'var(--line)' }),
          sv('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(zero ? 0 : v)));
      }
      const every = Math.max(1, Math.ceil(items.length * 52 / (W - L - R)));
      items.forEach((it, i) => {
        const cx = L + slot * (i + 0.5);
        of(it).forEach((v, k) => {
          if (!v) return;
          const x = cx - full / 2 + k * (bw + gap);
          const over = cut(v), h1 = Math.abs(y(v) - y(0)), r = over ? 0 : Math.min(4, bw / 2, h1), s = v > 0 ? -1 : 1, y0 = y(0), y1 = y0 + s * h1;
          svg.append(sv('path', { fill: pair ? pair[k][1] : color, d: `M${x},${y0}V${y1 - s * r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 - s * r}V${y0}Z` }));
          // schräger Schnitt: Der Balken geht über den Rand hinaus
          if (over) svg.append(sv('path', { class: 'cut', stroke: 'var(--bg)', 'stroke-width': 3, d: `M${x - 1},${y1 - s * 14}L${x + bw + 1},${y1 - s * 9}` }));
        });
        if (tagged) {
          const up = tags[i].filter((v) => v > 0), down = tags[i].filter((v) => v < 0);
          up.forEach((v, k) => svg.append(sv('text', { class: 'tag', x: cx, y: T - 6 - 14 * (up.length - 1 - k), 'text-anchor': 'middle' }, short(v))));
          down.forEach((v) => svg.append(sv('text', { class: 'tag', x: cx, y: H - B + 13, 'text-anchor': 'middle' }, short(v))));
        }
        if (i % every === 0) svg.append(sv('text', { x: cx, y: H - 6, 'text-anchor': 'middle' }, it.label));
        const hit = sv('rect', { class: 'hit', x: L + slot * i, y: T, width: slot, height: H - T - B });
        const on = () => showTip(box, cx, W, [it.full].concat(of(it)[0] == null ? 'keine Daten' : pair ? it.vs.map((v, k) => pair[k][0] + ': ' + fmt(v)) : fmt(it.v), it.note || [], tags[i].length ? 'höher als das Diagramm' : []));
        hit.addEventListener('pointerenter', on);
        hit.addEventListener('pointerleave', () => hideTip(box));
        svg.append(hit);
      });
      box.append(svg);
    });
  }

  // pts: [{ t, v }]
  function line(pts, fmt, name) {
    return chartBase((box, W) => {
      const H = 200, L = 66, R = 12, T = 22, B = 24;
      const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
      let lo = Infinity, hi = -Infinity;
      for (const p of pts) { lo = Math.min(lo, p.v); hi = Math.max(hi, p.v); }
      const step = niceMax((hi - lo || Math.abs(hi) || 1) / 4);
      const bot = Math.floor(lo / step) * step, top = Math.max(bot + step, Math.ceil(hi / step) * step);
      const x = (t) => L + (t - t0) / (t1 - t0 || 1) * (W - L - R), y = (v) => T + (top - v) / (top - bot) * (H - T - B);
      const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': name });
      for (let v = bot; v <= top + step / 2; v += step) svg.append(sv('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: 'var(--line)' }), sv('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)));
      const n = Math.max(2, Math.min(6, Math.floor((W - L) / 110)));
      const o = t1 - t0 > 2 * 864e5 ? { day: '2-digit', month: '2-digit' } : { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
      for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / (n - 1); svg.append(sv('text', { x: x(t), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, new Date(t).toLocaleString('de-DE', o))); }
      svg.append(sv('path', { d: 'M' + pts.map((p) => x(p.t).toFixed(1) + ',' + y(p.v).toFixed(1)).join('L'), fill: 'none', stroke: 'var(--c1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      const cur = sv('g', { visibility: 'hidden' }, sv('line', { y1: T, y2: H - B, stroke: 'var(--fg2)' }), sv('circle', { r: 4, fill: 'var(--c1)', stroke: 'var(--bg)', 'stroke-width': 2 }));
      const hit = sv('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent' });
      hit.addEventListener('pointermove', (e) => {
        const t = t0 + (e.clientX - hit.getBoundingClientRect().left) / (W - L - R) * (t1 - t0);
        const p = pts.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
        cur.setAttribute('visibility', 'visible');
        cur.children[0].setAttribute('x1', x(p.t)); cur.children[0].setAttribute('x2', x(p.t));
        cur.children[1].setAttribute('cx', x(p.t)); cur.children[1].setAttribute('cy', y(p.v));
        showTip(box, x(p.t), W, [fmtTime(p.t), fmt(p.v)]);
      });
      hit.addEventListener('pointerleave', () => { cur.setAttribute('visibility', 'hidden'); hideTip(box); });
      svg.append(cur, hit);
      box.append(svg);
    });
  }

  function hbars(rows, color, max) {
    const shown = rows.slice(0, max || 10);
    const sum = rows.reduce((s, r) => s + r.v, 0), top = Math.max(...rows.map((r) => r.v), 1);
    if (rows.length > shown.length) { const rest = rows.slice(shown.length); shown.push({ name: 'Weitere (' + rest.length + ')', v: rest.reduce((s, r) => s + r.v, 0), n: rest.reduce((s, r) => s + r.n, 0) }); }
    return h('div', null, shown.map((r) => h('div', { class: 'lst-hb', title: r.name + ': ' + num(r.v) + ' Credits, ' + num(r.n) + ' Buchungen, ' + pct(r.v / sum) },
      h('span', null, r.name),
      h('div', null, h('i', { style: { width: 'calc((100% - 90px) * ' + Math.min(1, r.v / top) + ')', background: color } }), h('em', null, short(r.v))))));
  }

  /* ---------- Tabellen ---------- */
  const sorts = {};   // Tabelle -> { k, dir }
  // cols: [{ k, name, l (Text), f (Anzeige), title }]
  function table(id, cols, rows, opts) {
    opts = opts || {};
    const st = sorts[id] || (sorts[id] = { k: opts.sort || cols[1].k, dir: -1 });
    const wrap = h('div', { class: 'lst-scroll' });
    const limit = opts.limit || 300;
    function draw() {
      const c = cols.find((x) => x.k === st.k) || cols[0];
      const list = rows.slice().sort((a, b) => st.dir * (c.l ? String(a[c.k]).localeCompare(String(b[c.k]), 'de', { numeric: true }) : (a[c.k] || 0) - (b[c.k] || 0)));
      wrap.innerHTML = '';
      wrap.append(h('table', { class: 'lst-tbl' },
        h('thead', null, h('tr', null, cols.map((x) => h('th', { class: x.l ? 'l' : '', title: x.title, scope: 'col', 'aria-sort': x === c ? (st.dir < 0 ? 'descending' : 'ascending') : null },
          h('button', { onclick: () => { if (st.k === x.k) st.dir = -st.dir; else { st.k = x.k; st.dir = x.l ? 1 : -1; } draw(); } }, x.name + (x === c ? (st.dir < 0 ? ' ▾' : ' ▴') : '')))))),
        h('tbody', null, list.slice(0, limit).map((r) => [
          h('tr', { class: (opts.click ? 'click' : '') + (opts.sel && opts.sel(r) ? ' sel' : ''), onclick: opts.click && ((e) => { if (!e.target.closest('a')) opts.click(r, draw); }) },
            cols.map((x, i) => {
              const v = x.f ? x.f(r[x.k], r) : r[x.k];
              return h('td', { class: x.l ? 'l' : '' }, opts.click && i === 0 ? h('button', { class: 'lst-link' }, v) : v);
            })),
          opts.sub ? opts.sub(r) : null]))));
      if (!list.length) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Keine Einträge in diesem Zeitraum.'));
      if (list.length > limit) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Die ersten ' + limit + ' von ' + num(list.length) + ' Einträgen. Mit der Suche findest du die übrigen.'));
    }
    draw();
    return wrap;
  }

  /* ---------- Fenster ---------- */
  let tab = 'over', view = null, token = 0;
  const ui = { search: '', kind: 'all', mission: null, patient: null, patientBy: 'n', openCats: new Set(), vehMode: 'type', openTypes: new Set(), vehSearch: '' };
  const isOpen = () => !!document.getElementById('lst-overlay');
  function closeUI() {
    const o = document.getElementById('lst-overlay');
    if (o) o.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) { if (e.key === 'Escape' && !TAB) { e.stopPropagation(); closeUI(); } }
  const TABS = [['over', 'Übersicht'], ['missions', 'Einsätze'], ['patients', 'Patienten'], ['credits', 'Credits'], ['vehicles', 'Fahrzeuge'], ['best', 'Bestenliste'], ['data', 'Daten & Einstellungen']];

  function openUI() {
    closeUI();
    const ov = h('div', { id: 'lst-overlay', class: 'lst-theme' + (S.theme === 'light' ? ' light' : '') + (TAB ? ' page' : ''), onmousedown: (e) => { if (e.target === ov && !TAB) closeUI(); } },
      h('div', { id: 'lst-box', role: 'dialog', 'aria-label': 'Statistik' },
        h('header', null, h('h3', null, 'Statistik'), h('span', { id: 'lst-status', class: 'muted' }),
          h('button', { class: 'lst-btn', id: 'lst-sync', onclick: () => sync(true) }, 'Jetzt aktualisieren'),
          !TAB && h('a', { class: 'lst-btn', href: TAB_URL, target: 'lssStatistik', onclick: () => setTimeout(closeUI, 0) }, 'In neuem Tab öffnen'),
          !TAB && h('button', { class: 'lst-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lst-tabs' }, TABS.map(([k, l]) => h('button', { 'data-k': k, onclick: () => { tab = k; render(); } }, l))),
        h('div', { id: 'lst-bar' }), h('div', { id: 'lst-body' })));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    render();
  }

  function renderStatus() {
    const s = document.getElementById('lst-status'), b = document.getElementById('lst-sync');
    if (!s) return;
    b.disabled = !!busy;
    s.textContent = busy ? 'Aktualisiert …' : view && view.meta.syncAt ? 'Stand: ' + fmtTime(view.meta.syncAt) : '';
  }
  function setS(k, v) { S[k] = v; saveSettings(); render(); }
  const select = (opts, val, on, label) => h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));

  // keep: nach einer Aktualisierung im Hintergrund Scrollposition behalten und Eingaben nicht stören
  async function render(keep) {
    if (keep && tab === 'data' && document.activeElement && document.activeElement.matches('#lst-body input')) { renderStatus(); return; }
    const my = ++token;
    let v;
    try { v = await loadView(); } catch (e) {
      const b = document.getElementById('lst-body');
      if (b && my === token) { b.innerHTML = ''; b.append(h('p', { class: 'err' }, 'Der Speicher des Browsers ist nicht erreichbar: ' + (e.message || e))); }
      return;
    }
    if (my !== token || !isOpen()) return;
    view = v;
    renderStatus();
    document.querySelectorAll('#lst-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === tab));
    renderBar();
    const body = document.getElementById('lst-body'), top = body.scrollTop;
    const searchOn = document.activeElement && document.activeElement.type === 'search' && body.contains(document.activeElement);
    body.innerHTML = '';
    const errs = v.meta.lastErrors || [];
    if (errs.length) body.append(h('p', { class: 'warn' }, 'Beim letzten Abruf fehlgeschlagen: ' + errs.join('; ') + '. Beim nächsten Mal wird es erneut versucht.'));
    if (tab !== 'data' && !v.first.days && !(tab === 'vehicles' && v.first.veh)) {
      body.append(h('p', null, busy ? 'Die ersten Daten werden gerade geladen …' : 'Noch keine Daten. Mit „Jetzt aktualisieren“ holst du die letzten 7 Tage sofort.'));
      return;
    }
    ({ over: renderOver, missions: renderMissions, patients: renderPatients, credits: renderCredits, vehicles: renderVehicles, best: renderBest, data: renderData })[tab](body, v);
    if (keep) body.scrollTop = top;
    if (keep && searchOn) { const i = body.querySelector('input[type=search]'); if (i) i.focus(); }
  }

  function renderBar() {
    const bar = document.getElementById('lst-bar');
    bar.innerHTML = '';
    bar.style.display = tab === 'data' ? 'none' : '';
    if (tab === 'best') bar.append(select(BEST_PERIODS, S.best, (p) => setS('best', p), 'Zeitraum'));
    else bar.append(select(PERIODS, S.period, (p) => {
      if (p === 'custom') { S.from = view.a; S.to = view.b; }
      setS('period', p);
    }, 'Zeitraum'));
    if (tab !== 'best' && S.period === 'custom') {
      const d = (k, l) => h('input', { type: 'date', value: S[k], max: todayKey(), 'aria-label': l, onchange: (e) => { if (isDay(e.target.value)) setS(k, e.target.value); } });
      bar.append(d('from', 'Von'), 'bis', d('to', 'Bis'));
    }
    bar.append(h('span', { class: 'muted' }, view.a === view.b ? fmtDay(view.a) : fmtDay(view.a) + ' bis ' + fmtDay(view.b)));
    const notes = [];
    if (view.first.days && view.first.days > view.a) notes.push('Aufzeichnung ab ' + fmtDay(view.first.days));
    if (view.missing.length) notes.push(view.missing.length + (view.missing.length === 1 ? ' Tag fehlt oder ist unvollständig' : ' Tage fehlen oder sind unvollständig'));
    if (notes.length && tab !== 'vehicles') bar.append(h('span', { class: 'lst-sp' }), h('span', { class: 'warn', title: view.missing.map(fmtDay).join(', ') }, notes.join(', ')));
  }

  function tile(name, value, sub, full) { return h('div', { class: 'lst-tile', title: full }, h('small', null, name), h('b', null, value), sub && h('small', null, sub)); }
  function delta(now, before) {
    if (before == null || !before) return null;
    const x = now / before - 1;
    return (x >= 0 ? '+' : '−') + pct(Math.abs(x)) + ' zum Zeitraum davor';
  }

  /* Werte je Tag zu Wochen oder Monaten zusammenfassen. valueOf(Tagesdatensatz) -> Zahl */
  function buckets(v, valueOf, ratio) {
    let g = S.group;
    if (g === 'auto') g = v.len <= 45 ? 'day' : v.len <= 200 ? 'week' : 'month';
    const m = new Map();
    for (const d of rangeDays(v.a, v.b)) {
      const key = g === 'day' ? d : g === 'week' ? addDays(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7)) : d.slice(0, 7);
      const b = m.get(key) || { key, from: d, to: d, x: 0, y: 0, have: 0, days: 0 };
      b.to = d; b.days++;
      const r = v.byDay[d];
      if (r) { const q = valueOf(r); b.have++; if (ratio) { b.x += q[0]; b.y += q[1]; } else b.x += q; }
      m.set(key, b);
    }
    return [...m.values()].map((b) => {
      const note = [];
      if (b.have && b.have < b.days) note.push(b.have + ' von ' + b.days + ' Tagen erfasst');
      if (b.to === v.today) note.push('heute läuft noch');
      return { label: g === 'month' ? b.key.slice(5, 7) + '/' + b.key.slice(2, 4) : b.from.slice(8, 10) + '.' + b.from.slice(5, 7) + '.', full: b.from === b.to ? fmtDay(b.from) : fmtDay(b.from) + ' bis ' + fmtDay(b.to),
        v: b.have ? (ratio ? (b.y ? b.x / b.y : 0) : b.x) : null, note };
    });
  }
  const scaleSel = () => select([['full', 'Höhe: alles'], ['normal', 'Höhe: ohne Ausreißer'], ['last', view && view.b === view.today ? 'Höhe: passend für heute' : 'Höhe: passend für den letzten Balken']], S.scale, (x) => setS('scale', x), 'Höhe des Diagramms');
  const groupSel = () => [scaleSel(), select([['auto', 'Automatisch'], ['day', 'Pro Tag'], ['week', 'Pro Woche'], ['month', 'Pro Monat']], S.group, (x) => setS('group', x), 'Zusammenfassen')];
  const asTable = (items, name, fmt) => h('details', null, h('summary', null, 'Als Tabelle'), table('chart', [{ k: 'i', name: 'Zeitraum', f: (_, r) => r.full }, { k: 'v', name, f: (x) => (x == null ? 'keine Daten' : fmt(x)) }], items.map((x, i) => Object.assign({ i }, x)), { sort: 'i', limit: 1000 }));

  const cr = (n) => num(n) + ' Credits';
  const MEASURES = {
    plus: ['Einnahmen', (r) => sumDay(r).plus, cr], minus: ['Ausgaben', (r) => sumDay(r).minus, cr], both: ['Einnahmen/Ausgaben', (r) => sumDay(r).plus, cr], net: ['Saldo', (r) => sumDay(r).net, cr],
    missions: ['Einsätze', (r) => sumDay(r).missions, (n) => num(n) + ' Einsätze'], patients: ['Patienten', (r) => sumDay(r).patients, (n) => num(n) + ' Patienten'], avg: ['Credits pro Einsatz', (r) => { const s = sumDay(r); return [s.missionCr, s.missions]; }, cr, true],
  };

  function renderOver(body, v) {
    const s = addSums(v.days.map(sumDay)), p = v.prev, n = v.days.length || 1;
    const perDay = (x) => (v.days.length > 1 ? 'Ø ' + short(x / n) + ' pro Tag' : null);
    const avg = s.missions ? s.missionCr / s.missions : 0;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Einnahmen', short(s.plus), delta(s.plus, p && p.plus) || perDay(s.plus), cr(s.plus)),
      tile('Ausgaben', short(s.minus), delta(s.minus, p && p.minus) || perDay(s.minus), cr(s.minus)),
      tile('Saldo', short(s.net), perDay(s.net), cr(s.net)),
      tile('Einsätze', num(s.missions), delta(s.missions, p && p.missions) || perDay(s.missions)),
      tile('Credits pro Einsatz', num(avg), delta(avg, p && p.missions ? p.missionCr / p.missions : null)),
      tile('Patienten', num(s.patients), delta(s.patients, p && p.patients) || perDay(s.patients), cr(s.patientCr))));
    const m = MEASURES[S.measure] || MEASURES.plus, both = S.measure === 'both';
    const items = buckets(v, m[1], m[3]);
    let chart;
    if (both) {
      const out = buckets(v, MEASURES.minus[1]), pair = [['Einnahmen', 'var(--c1)'], ['Ausgaben', 'var(--c2)']];
      items.forEach((x, i) => { x.vs = [x.v, out[i].v]; });
      const f = (x) => (x == null ? 'keine Daten' : cr(x));
      chart = [h('div', { class: 'lst-legend' }, pair.map(([n, c]) => h('span', null, h('i', { style: { background: c } }), n))), columns(items, cr, null, m[0], pair),
        h('details', null, h('summary', null, 'Als Tabelle'), table('chartBoth', [{ k: 'i', name: 'Zeitraum', f: (_, r) => r.full }, { k: 'plus', name: 'Einnahmen', f }, { k: 'minus', name: 'Ausgaben', f }],
          items.map((x, i) => ({ i, full: x.full, plus: x.vs[0], minus: x.vs[1] })), { sort: 'i', limit: 1000 }))];
    } else chart = [columns(items, m[2], S.measure === 'minus' ? 'var(--c2)' : 'var(--c1)', m[0]), asTable(items, m[0], m[2])];
    body.append(h('div', { class: 'lst-row' }, h('h4', null, 'Verlauf'),
      select(Object.entries(MEASURES).map(([k, x]) => [k, x[0]]), S.measure, (x) => setS('measure', x), 'Wert im Diagramm'), groupSel()),
    ...chart);
    const cats = byCat(byDesc(v.days));
    const list = (sign) => cats.map((c) => ({ name: c.name, v: c.items.reduce((a, e) => a + Math.max(0, sign * e.total), 0), n: c.items.filter((e) => sign * e.total > 0).reduce((a, e) => a + e.n, 0) })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v);
    const inc = list(1), exp = list(-1);
    body.append(h('div', { class: 'lst-cols' },
      h('div', null, h('h4', null, 'Womit du Credits verdient hast'), inc.length ? hbars(inc, 'var(--c1)') : h('p', { class: 'muted' }, 'Keine Einnahmen in diesem Zeitraum.')),
      h('div', null, h('h4', null, 'Wofür du Credits ausgegeben hast'), exp.length ? hbars(exp, 'var(--c2)') : h('p', { class: 'muted' }, 'Keine Ausgaben in diesem Zeitraum.'))));
  }

  // Anteil an allen Einnahmen im Zeitraum, Ausgaben sind nicht abgezogen
  function shareTile(v, part, sub) {
    const plus = addSums(v.days.map(sumDay)).plus, of = (x) => (plus ? pct(x / plus) : '–');
    return tile('Anteil am Gesamtverdienst', of(part), sub ? sub(of) : 'von ' + short(plus) + ' Einnahmen', cr(part) + ' von ' + cr(plus) + ' Einnahmen');
  }

  function renderMissions(body, v) {
    const all = byMission(byDesc(v.days));
    const sum = all.reduce((a, r) => a + r.total, 0);
    all.forEach((r) => { r.share = sum ? r.total / sum : 0; });
    const own = all.reduce((a, r) => a + r.own, 0), al = all.reduce((a, r) => a + r.alliance, 0), fa = all.reduce((a, r) => a + r.fa, 0);
    body.append(h('div', { class: 'lst-tiles' },
      tile('Einsätze', num(own + al + fa), all.length + ' verschiedene Typen'), tile('Eigene', num(own)), tile('Verband', num(al)), tile('Fehlalarme', num(fa)), tile('Credits aus Einsätzen', short(sum), null, cr(sum)), shareTile(v, sum)));
    const chart = h('div'), tbl = h('div');
    const drawChart = () => {
      chart.innerHTML = '';
      const name = ui.mission;
      const items = buckets(v, (r) => r.rows.reduce((a, [d, , n]) => a + (MISSION_CATS.includes(catOf(d)) && (!name || (baseName(d) || d) === name) ? n : 0), 0));
      const f = (n) => num(n) + (n === 1 ? ' Einsatz' : ' Einsätze');
      chart.append(h('div', { class: 'lst-row' }, h('h4', null, name || 'Alle Einsätze'), name && h('button', { class: 'lst-btn', onclick: () => { ui.mission = null; drawChart(); drawTable(); } }, 'Alle anzeigen'), groupSel()),
        columns(items, f, 'var(--c1)', 'Einsätze'), asTable(items, 'Einsätze', f));
    };
    const drawTable = () => {
      const q = ui.search.toLowerCase();
      const rows = all.filter((r) => (!q || r.name.toLowerCase().includes(q)) && (ui.kind === 'all' || r[ui.kind] > 0));
      tbl.innerHTML = '';
      tbl.append(table('missions', [{ k: 'name', name: 'Einsatz', l: true }, { k: 'n', name: 'Anzahl', f: num }, { k: 'own', name: 'Eigene', f: num }, { k: 'alliance', name: 'Verband', f: num }, { k: 'fa', name: 'Fehlalarme', f: num },
        { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }, { k: 'share', name: 'Anteil', f: pct, title: 'Anteil an allen Credits aus Einsätzen im Zeitraum' }],
      rows, { sort: 'n', sel: (r) => r.name === ui.mission, click: (r, redraw) => { ui.mission = ui.mission === r.name ? null : r.name; drawChart(); redraw(); } }));
    };
    if (ui.mission && !all.some((r) => r.name === ui.mission)) ui.mission = null;
    body.append(chart, h('div', { class: 'lst-row' }, h('h4', null, 'Nach Einsatztyp'),
      h('input', { type: 'search', placeholder: 'Einsatz suchen', 'aria-label': 'Einsatz suchen', value: ui.search, oninput: (e) => { ui.search = e.target.value; drawTable(); } }),
      select([['all', 'Alle Arten'], ['own', 'Eigene'], ['alliance', 'Verband'], ['fa', 'Fehlalarme']], ui.kind, (x) => { ui.kind = x; drawTable(); }, 'Art')),
    h('p', { class: 'muted' }, 'Klick auf einen Einsatz zeigt seinen Verlauf im Diagramm.'), tbl);
    drawChart(); drawTable();
  }

  /* Transporte bleiben Einsätze und werden im Reiter „Patienten“ zusätzlich gezeigt.
   * Bei Intensivverlegungen steht der Fahrzeugname in Klammern. Die Fahrzeugart kommt aus der
   * Fahrzeugliste, bei umbenannten oder verkauften Fahrzeugen aus dem Kürzel im alten Namen. */
  const CARRIERS = { 97: 'ITW', 193: 'ITH' };
  function carrierTypes(vmap) {
    const m = new Map();
    for (const [t, cap] of Object.values(vmap || {})) {
      if (!CARRIERS[t]) continue;
      const c = norm(String(cap));
      m.set(c, m.has(c) && m.get(c) !== CARRIERS[t] ? null : CARRIERS[t]);   // gleicher Name bei beiden Arten: unklar
    }
    return m;
  }
  // -> { key, vehicle } oder null, wenn die Buchung kein Transport ist
  function transportOf(desc, types) {
    if (!MISSION_CATS.includes(catOf(desc))) return null;
    const b = baseName(desc);
    if (b === 'Krankentransport') return { key: b, vehicle: null };
    if (b !== TRANSFER) return null;
    const m = desc.match(/Intensivverlegung \((.*)\)/);
    const vehicle = m ? norm(m[1]) : null;
    const word = vehicle && vehicle.match(/(?:^|[^A-Za-zÄÖÜäöüß])(ITW|ITH)(?![A-Za-zÄÖÜäöüß])/);
    const type = (vehicle && types.get(vehicle)) || (word ? word[1] : null);
    return { key: TRANSFER + (type ? ' mit ' + type : ', Fahrzeugart unbekannt'), vehicle };
  }
  function byTransport(list, types) {
    const m = new Map();
    for (const e of list) {
      const t = transportOf(e.desc, types);
      if (!t) continue;
      const o = m.get(t.key) || { key: t.key, n: 0, total: 0, cars: new Map() };
      o.n += e.n; o.total += e.total;
      if (t.vehicle) { const c = o.cars.get(t.vehicle) || { n: 0, total: 0 }; c.n += e.n; c.total += e.total; o.cars.set(t.vehicle, c); }
      m.set(t.key, o);
    }
    return [...m.values()].map((o) => Object.assign(o, { avg: o.n ? o.total / o.n : 0, carN: o.cars.size }));
  }

  // Patienten stehen als eigene Buchungen in der Tagesübersicht, je nach Art der Versorgung
  function renderPatients(body, v) {
    const all = byDesc(v.days), types = carrierTypes(v.meta.vmap), trips = byTransport(all, types);
    const rows = all.filter((e) => e.cat === 'patients' || e.cat === 'patientsAlliance');
    const own = rows.filter((e) => e.cat === 'patients');
    const add = (list, k) => list.reduce((a, e) => a + e[k], 0);
    const n = add(own, 'n'), total = add(own, 'total'), moved = own.filter((e) => /Transport/i.test(e.desc));
    const guests = rows.filter((e) => e.cat === 'patientsAlliance'), sum = add(rows, 'total');
    rows.forEach((e) => { e.avg = e.n ? e.total / e.n : 0; e.share = sum ? e.total / sum : 0; });
    const p = v.prev;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Patienten', num(n), delta(n, p && p.patients) || (v.days.length > 1 ? 'Ø ' + num(n / v.days.length) + ' pro Tag' : null)),
      tile('Davon mit Transport', num(add(moved, 'n')), n ? pct(add(moved, 'n') / n) + ' der Patienten' : null),
      tile('Credits aus Patienten', short(total), n ? 'Ø ' + num(total / n) + ' pro Patient' : null, cr(total)),
      tile('Verbandseinlieferungen', num(add(guests, 'n')), cr(add(guests, 'total'))),
tile('Transporte', num(add(trips, 'n')), num(add(trips.filter((o) => o.key === 'Krankentransport'), 'n')) + ' Kranken-, ' + num(add(trips.filter((o) => o.key !== 'Krankentransport'), 'n')) + ' Intensiv-', cr(add(trips, 'total'))),
      shareTile(v, total, (of) => 'mit Transporten ' + of(total + add(trips, 'total')))));
    const chart = h('div'), tables = h('div');
    const drawChart = () => {
      chart.innerHTML = '';
      const one = ui.patient, trip = trips.some((o) => o.key === one), k = ui.patientBy === 'cr' ? 1 : 2;
      const items = buckets(v, (r) => r.rows.reduce((a, x) => a + ((trip ? (transportOf(x[0], types) || {}).key === one : one ? x[0] === one : catOf(x[0]) === 'patients') ? x[k] : 0), 0));
      const name = k === 1 ? 'Credits' : 'Anzahl', f = k === 1 ? cr : (x) => num(x) + (trip ? (x === 1 ? ' Transport' : ' Transporte') : x === 1 ? ' Patient' : ' Patienten');
      chart.append(h('div', { class: 'lst-row' }, h('h4', null, one || 'Alle Patienten'), one && h('button', { class: 'lst-btn', onclick: () => { ui.patient = null; render(true); } }, 'Alle anzeigen'),
        select([['n', 'Anzahl'], ['cr', 'Credits']], ui.patientBy, (x) => { ui.patientBy = x; drawChart(); }, 'Wert im Diagramm'), groupSel()),
      columns(items, f, 'var(--c1)', name), asTable(items, name, f));
    };
    if (ui.patient && !rows.some((e) => e.desc === ui.patient) && !trips.some((o) => o.key === ui.patient)) ui.patient = null;
    const pick = (key) => { ui.patient = ui.patient === key ? null : key; drawChart(); drawTables(); };
    const drawTables = () => {
      tables.innerHTML = '';
      tables.append(h('h4', null, 'Nach Art der Versorgung'), h('p', { class: 'muted' }, 'Klick auf eine Zeile zeigt ihren Verlauf im Diagramm. Die Anzahl ist die, die das Spiel in der Tagesübersicht nennt.'),
        table('patients', [{ k: 'desc', name: 'Art', l: true }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }, { k: 'share', name: 'Anteil', f: pct, title: 'Anteil an allen Credits in dieser Tabelle' }], rows,
          { sort: 'n', sel: (e) => e.desc === ui.patient, click: (e) => pick(e.desc) }),
        h('h4', null, 'Transporte'), h('p', { class: 'muted' }, 'Klick auf eine Intensivverlegung zeigt auch die einzelnen Fahrzeuge. Transporte zählen weiter als Einsätze und sind deshalb nicht in der Zahl der Patienten enthalten. Beim Krankentransport nennt das Spiel kein Fahrzeug.'),
        table('transports', [{ k: 'key', name: 'Transport', l: true, f: (x, o) => (o.carN ? (x === ui.patient ? '▾ ' : '▸ ') : '') + x }, { k: 'carN', name: 'Fahrzeuge', f: (x) => (x ? num(x) : '–') }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }], trips,
          { sort: 'n', sel: (o) => o.key === ui.patient, click: (o) => pick(o.key),
            sub: (o) => o.key === ui.patient && [...o.cars].sort((x, y) => y[1].n - x[1].n || x[0].localeCompare(y[0], 'de', { numeric: true })).map(([name, c]) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, name), h('td'), h('td', null, num(c.n)), h('td', null, num(c.total)), h('td', null, num(c.n ? c.total / c.n : 0)))) }));
    };
    body.append(chart, tables);
    drawChart(); drawTables();
  }

  function renderCredits(body, v) {
    const acc = h('div');
    body.append(acc);
    // Kontostand kommt aus einem eigenen Speicher und wird nachgeladen
    getAll('snaps', Date.parse(v.a + 'T00:00:00'), Date.parse(addDays(v.b, 1) + 'T00:00:00')).then((sn) => {
      if (!sn.length) return;
      const l = sn[sn.length - 1], f = sn[0];
      acc.append(h('div', { class: 'lst-tiles' },
        tile('Kontostand', short(l.cur), fmtTime(l.t), cr(l.cur)),
        l.total != null && tile('Insgesamt verdient', short(l.total), sn.length > 1 ? '+' + short(l.total - f.total) + ' seit ' + fmtTime(f.t) : null, cr(l.total)),
        l.rank != null && tile('Platz in der Topliste', num(l.rank), sn.length > 1 && f.rank != null && f.rank !== l.rank ? 'vorher ' + num(f.rank) : null)));
      if (sn.length > 1) acc.append(h('h4', null, 'Kontostand im Verlauf'), line(sn.map((x) => ({ t: x.t, v: x.cur })), cr, 'Kontostand'));
    }).catch(() => {});
    const cats = byCat(byDesc(v.days)).map((c) => Object.assign(c, { avg: c.n ? c.total / c.n : 0 }));
    body.append(h('h4', null, 'Alle Buchungen nach Kategorie'), h('p', { class: 'muted' }, 'Klick auf eine Kategorie zeigt die einzelnen Buchungsarten.'),
      table('credits', [{ k: 'name', name: 'Kategorie', l: true, f: (x, r) => (ui.openCats.has(r.cat) ? '▾ ' : '▸ ') + x }, { k: 'n', name: 'Anzahl', f: num }, { k: 'total', name: 'Credits', f: num }, { k: 'avg', name: 'Ø Credits', f: num }], cats, {
        sort: 'total',
        click: (r, redraw) => { if (!ui.openCats.delete(r.cat)) ui.openCats.add(r.cat); redraw(); },
        sub: (r) => ui.openCats.has(r.cat) && r.items.slice().sort((a, b) => Math.abs(b.total) - Math.abs(a.total)).map((e) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, e.desc), h('td', null, num(e.n)), h('td', null, num(e.total)), h('td', null, num(e.n ? e.total / e.n : 0)))),
      }));
  }

  function renderVehicles(body, v) {
    const vmap = v.meta.vmap || {}, dist = (v.meta.dist && v.meta.dist.km) || {};
    if (!S.vehicles) body.append(h('p', { class: 'warn' }, 'Die Abfrage von Fahrzeugen und Kilometern ist ausgeschaltet (Daten & Einstellungen).'));
    const al = {}, km = {};
    let est = false;
    for (const d of v.veh) {
      for (const id in d.al) al[id] = (al[id] || 0) + d.al[id];
      for (const id in d.km) km[id] = (km[id] || 0) + d.km[id];
      if (d.est) est = true;
    }
    const lastN = v.veh.map((d) => d.n).filter((n) => Object.keys(n).length).pop() || {};
    const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const buy = byDesc(v.days).filter((e) => e.cat === 'vehicle');
    const bn = buy.reduce((a, e) => a + e.n, 0), bc = -buy.reduce((a, e) => a + e.total, 0);
    const since = v.meta.alarmSince;
    body.append(h('div', { class: 'lst-tiles' },
      tile('Fahrzeuge', num(total(lastN)), 'am Ende des Zeitraums'),
      tile('Alarmierungen', num(total(al)), since ? 'gezählt ab ' + fmtDay(since > v.a ? since : v.a) : 'noch keine gezählt'),
      tile('Gefahrene Kilometer', num(total(km)) + ' km', v.first.veh ? 'erfasst ab ' + fmtDay(v.first.veh > v.a ? v.first.veh : v.a) : null),
      tile('Gekauft', num(bn), bn ? 'für ' + cr(bc) : null)));
    body.append(h('p', { class: 'muted', style: { marginTop: '10px' } }, 'Alarmierungen zählen nur, während das Spiel offen ist: jeder Wechsel in Status 3 einmal. Die Spalten „km 30 Tage“ und „km gesamt“ kommen direkt vom Spiel und hängen nicht vom Zeitraum ab.' + (est ? ' War das Spiel mehrere Tage zu, sind die Kilometer gleichmäßig auf diese Tage verteilt.' : '')));
    const box = h('div');
    const vehLink = (r) => h('a', { href: '/vehicles/' + encodeURIComponent(r.id), target: '_blank', rel: 'noopener' }, r.name);
    // Aufgeklappter Typ: die Fahrzeuge mit den meisten Alarmierungen im Zeitraum
    const topCars = (o) => {
      if (!ui.openTypes.has(o.t)) return null;
      const list = o.cars.sort((a, b) => b.al - a.al || b.km - a.km || a.name.localeCompare(b.name, 'de', { numeric: true }));
      if (!list.length) return h('tr', { class: 'sub' }, h('td', { class: 'l muted', colspan: 8 }, 'Keine Alarmierungen in diesem Zeitraum gezählt.'));
      const td = (x) => h('td', null, x);
      return list.slice(0, S.topN).map((c) => h('tr', { class: 'sub' }, h('td', { class: 'l' }, vehLink(c)), td(), td(num(c.al)), td(), td(num(c.km)), td(), td(num(c.km30)), td(num(c.kmAll))))
        .concat(list.length > S.topN ? h('tr', { class: 'sub' }, h('td', { class: 'l muted', colspan: 8 }, 'Top ' + S.topN + ' von ' + num(list.length) + ' alarmierten Fahrzeugen')) : []);
    };
    const top = h('label', null, 'Je Typ', select(['5', '10', '25', '50'].map((x) => [x, 'Top ' + x]), String(S.topN), (x) => { S.topN = +x; saveSettings(); draw(); }, 'Fahrzeuge je Typ'));
    const draw = () => {
      box.innerHTML = '';
      top.style.display = ui.vehMode === 'type' ? '' : 'none';
      const q = ui.vehSearch.toLowerCase();
      const ids = new Set([...Object.keys(al), ...Object.keys(km), ...Object.keys(dist)]);
      let rows, cols;
      if (ui.vehMode === 'type') {
        const m = {};
        const get = (t) => m[t] || (m[t] = { t: String(t), cars: [], name: typeName(t), n: lastN[t] || 0, al: 0, km: 0, km30: 0, kmAll: 0 });
        Object.keys(lastN).forEach(get);
        for (const id of ids) {
          if (!vmap[id]) continue;
          const o = get(vmap[id][0]), ds = dist[id] || [0, 0];
          o.al += al[id] || 0; o.km += km[id] || 0; o.kmAll += ds[0]; o.km30 += ds[1];
          if (al[id]) o.cars.push({ id, name: vmap[id][1] || 'Fahrzeug ' + id, al: al[id], km: km[id] || 0, km30: ds[1], kmAll: ds[0] });
        }
        rows = Object.values(m).map((o) => Object.assign(o, { alAvg: o.n ? o.al / o.n : 0, kmAvg: o.n ? o.km / o.n : 0 })).filter((o) => !q || o.name.toLowerCase().includes(q));
        cols = [{ k: 'name', name: 'Fahrzeugtyp', l: true, f: (x, o) => (ui.openTypes.has(o.t) ? '▾ ' : '▸ ') + x }, { k: 'n', name: 'Anzahl', f: num }, { k: 'al', name: 'Alarmierungen', f: num }, { k: 'alAvg', name: 'Alarm. je Fzg.', f: dec, title: 'Alarmierungen pro Fahrzeug' }, { k: 'km', name: 'km im Zeitraum', f: num }, { k: 'kmAvg', name: 'km je Fzg.', f: dec, title: 'Kilometer pro Fahrzeug im Zeitraum' }, { k: 'km30', name: 'km 30 Tage', f: num }, { k: 'kmAll', name: 'km gesamt', f: num }];
      } else {
        rows = Object.keys(vmap).map((id) => { const ds = dist[id] || [0, 0]; return { id, name: vmap[id][1] || 'Fahrzeug ' + id, type: typeName(vmap[id][0]), al: al[id] || 0, km: km[id] || 0, km30: ds[1], kmAll: ds[0] }; })
          .filter((o) => !q || (o.name + ' ' + o.type).toLowerCase().includes(q));
        cols = [{ k: 'name', name: 'Fahrzeug', l: true, f: (x, r) => vehLink(r) }, { k: 'type', name: 'Typ', l: true }, { k: 'al', name: 'Alarmierungen', f: num }, { k: 'km', name: 'km im Zeitraum', f: num }, { k: 'km30', name: 'km 30 Tage', f: num }, { k: 'kmAll', name: 'km gesamt', f: num }];
      }
      box.append(table('veh-' + ui.vehMode, cols, rows, ui.vehMode === 'type' ? { sort: 'n', sub: topCars, click: (o, redraw) => { if (!ui.openTypes.delete(o.t)) ui.openTypes.add(o.t); redraw(); } } : { sort: 'al' }));
    };
    body.append(h('div', { class: 'lst-row' }, h('h4', null, 'Fahrzeuge im Vergleich'),
      h('input', { type: 'search', placeholder: 'Fahrzeug oder Typ suchen', 'aria-label': 'Fahrzeug oder Typ suchen', value: ui.vehSearch, oninput: (e) => { ui.vehSearch = e.target.value; draw(); } }),
      select([['type', 'Nach Typ'], ['single', 'Einzelne Fahrzeuge']], ui.vehMode, (x) => { ui.vehMode = x; draw(); }, 'Ansicht'), top),
    h('p', { class: 'muted' }, 'Klick auf einen Typ zeigt die Fahrzeuge mit den meisten Alarmierungen im Zeitraum. Die Rangliste über alle Typen steht unter „Einzelne Fahrzeuge“.'), box);
    draw();
  }

  /* ---------- Sicherung ---------- */
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = h('a', { href: url, download: name, style: { display: 'none' } });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function exportJson() {
    await flushAlarms();
    const [days, veh, snaps, vmap, alarmSince, dist] = await Promise.all([getAll('days'), getAll('veh'), getAll('snaps'), getMeta('vmap'), getMeta('alarmSince'), getMeta('dist')]);
    return { format: 'lss-statistik', version: 1, exportedAt: new Date().toISOString(), days, veh, snaps, vmap: vmap || {}, alarmSince, dist };
  }
  async function exportCsv() {
    const days = await getAll('days');
    const q = (x) => '"' + String(x).replace(/"/g, '""') + '"';
    const out = ['Datum;Kategorie;Buchung;Anzahl;Credits'];
    for (const d of days) for (const [desc, total, n] of d.rows) out.push([fmtDay(d.d), q(CAT_NAME[catOf(desc)]), q(desc), n, total].join(';'));
    return '\uFEFF' + out.join('\r\n');
  }
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const numMap = (o) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, x]) => /^\d+$/.test(k) && typeof x === 'number' && isFinite(x)));
  // Zusammenführen statt ersetzen: je Tag gilt der vollständigere Stand, nichts wird doppelt gezählt
  async function importJson(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('Das ist kein gültiges JSON.'); }
    if (!isObj(o) || o.format !== 'lss-statistik' || !Array.isArray(o.days)) throw new Error('Das ist keine Sicherung der Statistik.');
    return importData(o);
  }
  async function importData(o) {
    if (!isObj(o) || !Array.isArray(o.days)) throw new Error('Die Sicherung ist beschädigt.');
    const days = o.days.filter((d) => d && isDay(d.d) && Array.isArray(d.rows)).map((d) => ({ d: d.d, at: +d.at || 0, final: !!d.final, rows: d.rows.filter((r) => Array.isArray(r) && typeof r[0] === 'string' && isFinite(r[1]) && isFinite(r[2])).map((r) => [r[0], +r[1], +r[2]]) }));
    const veh = (Array.isArray(o.veh) ? o.veh : []).filter((d) => d && isDay(d.d));
    const snaps = (Array.isArray(o.snaps) ? o.snaps : []).filter((s) => s && typeof s.t === 'number' && typeof s.cur === 'number');
    const vmap = Object.fromEntries(Object.entries(isObj(o.vmap) ? o.vmap : {}).filter(([k, x]) => /^\d+$/.test(k) && Array.isArray(x)).map(([k, x]) => [k, [+x[0], String(x[1])]]));
    /*
     * Kilometerstand aus der Datei: Ist dieser Browser neu, zählt er erst ab jetzt. Dann gilt der ältere Stand
     * der Datei, und der nächste Abruf trägt alle seither gefahrenen Kilometer nach. Was hier an diesen Tagen
     * schon gezählt wurde, steckt darin und wird deshalb verworfen.
     */
    const dist = isObj(o.dist) && isDay(o.dist.d) && isObj(o.dist.km) ? o.dist : null;
    let base = false;
    if (dist) {
      const old = await getMeta('dist');
      base = !old || (old.at > dist.at && !(await getAll('veh')).some((r) => r.d < dist.d && Object.keys(r.km || {}).length));
    }
    await tx(['days', 'veh', 'snaps', 'meta'], 'readwrite', (t) => {
      if (base) {
        t.objectStore('meta').put(dist, 'dist');
        t.objectStore('veh').openCursor(IDBKeyRange.lowerBound(dist.d)).onsuccess = (e) => { const c = e.target.result; if (c) { c.update(Object.assign(c.value, { km: {} })); c.continue(); } else addVeh(); };
      } else addVeh();
      function addVeh() {
        for (const d of veh) {
          change(t.objectStore('veh'), d.d, (old) => {
            const r = old || newVeh(d.d), n = numMap(d.n);
            if (!Object.keys(r.n).length) r.n = n;
            for (const f of ['km', 'al']) for (const [id, x] of Object.entries(numMap(d[f]))) r[f][id] = Math.max(r[f][id] || 0, x);
            if (d.est) r.est = true;
            return r;
          });
        }
      }
      for (const d of days) change(t.objectStore('days'), d.d, (old) => mergeDay(old, d));
      for (const s of snaps) t.objectStore('snaps').put({ t: s.t, cur: s.cur, total: s.total, rank: s.rank });
      const m = t.objectStore('meta'), r = m.get('vmap');
      r.onsuccess = () => m.put(Object.assign(vmap, r.result || {}), 'vmap');
      if (isDay(o.alarmSince)) { const a = m.get('alarmSince'); a.onsuccess = () => { if (!a.result || o.alarmSince < a.result) m.put(o.alarmSince, 'alarmSince'); }; }
    });
    return days.length;
  }

  function backupInfo() {
    if (backup.on) {
      return h('p', null, h('span', { class: backup.error ? 'err' : 'ok' }, backup.error ? 'Automatische Sicherung fehlgeschlagen: ' + backup.error : 'Automatische Sicherung ist an.'), ' ',
        h('span', { class: 'muted' }, (backup.at ? 'Zuletzt ' + fmtTime(backup.at) + '. ' : '') + (backup.restored ? 'Fehlende Daten wurden aus ihr wiederhergestellt. ' : '') + 'Sie liegt in Tampermonkey und übersteht das Löschen von Cookies und Websitedaten.'));
    }
    return h('p', null, h('span', { class: 'warn' }, 'Automatische Sicherung ist nicht eingerichtet.'), ' Löschst du Cookies und Websitedaten, ist die Statistik weg. ',
      h('a', { href: BACKUP_URL, target: '_blank', rel: 'noopener' }, 'Sicherungs-Skript installieren'), ', danach das Spiel neu laden.');
  }

  function renderData(body, v) {
    const msg = h('span', { class: 'muted' });
    const run = (fn) => () => Promise.resolve().then(fn).catch((e) => { msg.className = 'err'; msg.textContent = e.message || String(e); });
    const stamp = todayKey();
    const file = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: run(async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      const n = await importJson(await f.text());
      await render();
      const m = document.getElementById('lst-msg');
      if (m) m.textContent = n + ' Tage aus der Sicherung übernommen.';
    }) });
    msg.id = 'lst-msg';
    let armed = null;
    const del = h('button', { class: 'lst-btn danger', onclick: run(async () => {
      if (!armed) { del.textContent = 'Wirklich alles löschen, auch die Sicherung?'; armed = setTimeout(() => { armed = null; del.textContent = 'Alle Statistikdaten löschen'; }, 4000); return; }
      clearTimeout(armed);
      alarms = {};
      await tx(['days', 'veh', 'snaps', 'meta'], 'readwrite', (t) => { for (const s of ['days', 'veh', 'snaps', 'meta']) t.objectStore(s).clear(); t.objectStore('meta').put(Date.now(), 'deletedAt'); });
      if (backup.on) await ask('clear', 'statistik:alles');
      backup.at = 0;
      await render();
    }) }, 'Alle Statistikdaten löschen');
    body.append(
      h('fieldset', null, h('legend', null, 'Abfrage'),
        h('div', { class: 'lst-row', style: { marginBottom: '6px' } }, h('label', null, 'Credits und Einsätze alle',
          h('input', { type: 'number', min: 5, max: 240, value: S.everyMin, onchange: (e) => { S.everyMin = clampMin(e.target.value); e.target.value = S.everyMin; saveSettings(); } }), 'Minuten abfragen'), h('span', { class: 'muted' }, '(5 bis 240)')),
        h('div', { class: 'lst-row' }, h('label', null, h('input', { type: 'checkbox', checked: S.vehicles, onchange: (e) => { S.vehicles = e.target.checked; saveSettings(); } }), 'Fahrzeuge und Kilometer einmal pro Stunde abfragen')),
        h('p', { class: 'muted', style: { margin: '8px 0 0' } }, 'Gesammelt wird nur, während das Spiel oder der Statistik-Tab offen ist. Credits und Einsätze zeigt das Spiel 7 Tage rückwirkend an, diese Tage werden automatisch nachgeholt. Öffnest du das Spiel mindestens einmal pro Woche, bleibt die Statistik also lückenlos. Nur Alarmierungen lassen sich nicht nachholen, sie zählen nur bei geöffnetem Spiel.')),
      h('fieldset', null, h('legend', null, 'Darstellung'),
        h('label', null, 'Farbschema', select([['dark', 'Dunkel'], ['light', 'Hell']], S.theme, (x) => { S.theme = x; saveSettings(); document.getElementById('lst-overlay').classList.toggle('light', x === 'light'); }, 'Farbschema'))),
      h('fieldset', null, h('legend', null, 'Gespeicherte Daten'),
        h('p', null, v.first.days ? 'Aufgezeichnet seit ' + fmtDay(v.first.days) + '.' : 'Noch nichts aufgezeichnet.'),
        backupInfo(),
        h('p', { class: 'muted' }, 'Zusätzlich kannst du die Statistik als Datei sichern. Die XLSX-Datei der Skriptzentrale (Reiter „Sicherung“) enthält sie samt allen anderen Modulen.'),
        h('div', { class: 'lst-row' },
          h('button', { class: 'lst-btn primary', onclick: run(async () => download('lss-statistik-' + stamp + '.json', JSON.stringify(await exportJson()), 'application/json')) }, 'Sicherung speichern'),
          h('button', { class: 'lst-btn', onclick: () => file.click() }, 'Sicherung einlesen'), file,
          h('button', { class: 'lst-btn', onclick: run(async () => download('lss-statistik-' + stamp + '.csv', await exportCsv(), 'text/csv;charset=utf-8')) }, 'Credits als CSV (Excel)'),
          del, msg)));
  }

  /* ---------- Bestenliste: die besten Tage und der Platz von heute ---------- */
  const catCount = (cats, i) => (r) => r.rows.reduce((a, row) => a + (cats.includes(catOf(row[0])) ? row[i] : 0), 0);
  const BEST = [
    ['Patienten', (r) => sumDay(r).patients, (n) => (n === 1 ? 'Patient' : 'Patienten')],
    ['Einsätze gesamt', (r) => sumDay(r).missions, (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Eigene Einsätze', catCount(['mission'], 2), (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Verbandseinsätze', catCount(['alliance'], 2), (n) => (n === 1 ? 'Einsatz' : 'Einsätze')],
    ['Einnahmen', (r) => sumDay(r).plus, () => 'Credits'],
    ['Credits aus Einsätzen', (r) => sumDay(r).missionCr, () => 'Credits'],
    ['Credits von Patienten', (r) => sumDay(r).patientCr, () => 'Credits'],
  ];
  const TOP = 10;
  // Gleiche Werte teilen sich einen Platz: 1, 2, 2, 4
  const rankOf = (list, x) => 1 + list.filter((e) => e.v > x).length;
  function bestCard(name, days, unit, today, span, note) {
    const list = days.filter((x) => x.v > 0).sort((a, b) => b.v - a.v || (a.d < b.d ? 1 : -1));
    const now = list.find((x) => x.d === today), val = (n) => num(n) + ' ' + unit(n);
    const head = [];
    if (!now) head.push(h('p', { class: 'muted' }, 'Heute noch nichts gezählt.'));
    else {
      const rank = rankOf(list, now.v);
      head.push(h('b', { class: 'rank' }, 'Platz ' + rank), h('p', null, 'Heute bisher ' + val(now.v) + ', ' + span));
      if (rank > 1) {
        // nächster Platz, außerhalb der Top 10 der letzte Platz darin
        const goal = rank > TOP ? list[TOP - 1].v : Math.min(...list.filter((x) => x.v > now.v).map((x) => x.v));
        head.push(h('p', { class: 'muted' }, 'Noch ' + val(goal - now.v) + (rank > TOP ? ' bis in die Top ' + TOP : ' bis Platz ' + rankOf(list, goal))));
      } else head.push(h('p', { class: 'muted' }, list.length > 1 ? 'Heute ist schon der beste Tag.' : 'Noch kein anderer Tag zum Vergleichen.'));
    }
    const top = list.slice(0, TOP);
    if (now && !top.includes(now)) top.push(now);
    const li = (x, i) => h('li', { class: (x === now ? 'now' : '') + (i >= TOP ? ' gap' : ''), title: x.part ? 'Dieser Tag ist nicht vollständig erfasst.' : null },
      h('span', null, rankOf(list, x.v) + '.'), h('span', null, x === now ? 'Heute' : fmtBest(x.d) + (x.part ? ' *' : '')),
      h('i', { style: { width: (100 * x.v / list[0].v) + '%' } }), h('span', null, num(x.v)));
    return h('section', null, h('h4', null, name), head, top.length ? h('ol', null, top.map(li)) : null,
      top.some((x) => x.part) && h('p', { class: 'muted' }, '* nicht vollständig erfasst'), note && h('p', { class: 'muted' }, note));
  }
  const fmtBest = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'UTC' });
  function renderBest(body, v) {
    // Reichen die Daten nicht so weit zurück wie gewählt, steht der tatsächliche Beginn da
    const span = (first) => {
      if (S.best !== 'all' && first && first <= v.a) return S.best === '1' ? 'verglichen mit dem letzten Monat' : 'verglichen mit den letzten ' + S.best + ' Monaten';
      return 'verglichen mit allen Tagen seit ' + fmtDay(first && first > v.a ? first : v.a);
    };
    body.append(h('p', { class: 'muted' }, 'Der heutige Tag läuft noch, sein Platz kann also noch steigen.'
      + (S.best !== 'all' && v.first.days > v.a ? ' Deine Aufzeichnung beginnt am ' + fmtDay(v.first.days) + '. Verglichen werden deshalb erst ' + (dayDiff(v.first.days, v.b) + 1) + ' Tage.' : '')));
    const cards = BEST.map(([name, of, unit]) => bestCard(name, v.days.map((r) => ({ d: r.d, v: of(r), part: !r.final && r.d < v.today })), unit, v.today, span(v.first.days)));
    const since = v.meta.alarmSince;
    if (since) {
      const al = v.veh.filter((r) => r.d >= since).map((r) => ({ d: r.d, v: Object.values(r.al || {}).reduce((a, n) => a + n, 0) }));
      cards.push(bestCard('Alarmierungen', al, (n) => (n === 1 ? 'Alarmierung' : 'Alarmierungen'), v.today, span(since), 'Gezählt nur bei geöffnetem Spiel.'));
    }
    body.append(h('div', { class: 'lst-best' }, cards));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    if (document.getElementById('lst-nav')) return;
    const item = () => h('li', { id: 'lst-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-stats', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }), 'Statistik'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lst-float')) {
      document.body.append(h('button', { id: 'lst-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '58px', zIndex: 9999 }, onclick: () => openUI() }, 'Statistik'));
    }
  }
  if (TAB) {
    document.title = 'Statistik – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Statistik scrollt, nicht die Seite darunter
    openUI();
  } else addProfileEntry(0);

  // Für Tests ohne Spiel
  window.__lssStatistik = { backup, open: openUI, sync, flushAlarms, parseDaily, mergeDay, addDistances, importJson, exportJson, exportCsv, catOf, putDay, getAll, VERSION };
})();
