// ==UserScript==
// @name         LSS Auslastung
// @namespace    lss-auslastung
// @version      0.2.1
// @description  Zeigt, welche Fahrzeuge kaum ausrücken und welche ständig unterwegs sind, und schlägt vor, wo sich Umverteilen oder Nachkaufen lohnt. Liest nur, handelt nie selbst.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const VERSION = '0.2.1';
  // Der Menüeintrag bleibt auch in der Skriptzentrale sichtbar (Übersicht, keine Einstellungsseite)
  const LSZ_MENU_VISIBLE = true;

  /*
   * Wichtig: Dieses Script liest nur und ändert nichts im Spiel. Drei Quellen:
   *  - Kilometer der letzten 30 Tage: vom Spiel, also vollständig, auch wenn das Spiel zu war.
   *  - Alarmierungen: aus dem Speicher des Moduls Statistik (wird nur gelesen).
   *  - Einsatzzeit: misst dieses Modul selbst aus den Funkmeldungen, solange das Spiel offen ist.
   */
  // Eigener Tab: eine leichte Spielseite (statt der ganzen Karte), über die sich die Auslastung legt.
  // Er zeigt nur an. Gemessen wird weiter allein im Tab mit dem Spiel.
  const TAB_URL = '/credits/daily#lss-auslastung';
  const TAB = location.pathname + location.hash === TAB_URL;
  if (window.top !== window || !(TAB || location.pathname === '/' || location.pathname === '')) return;

  const STORE_KEY = 'lssAuslastung.v1';
  const DEFAULTS = {
    theme: 'dark',
    days: 30,      // Zeitraum für Einsatzzeit und Alarmierungen
    hot: 50,       // ab so viel % Einsatzzeit gilt ein Fahrzeug als ständig unterwegs
    idleKm: 5,     // bis zu so vielen km in 30 Tagen gilt es als kaum unterwegs
    idleRel: 25,   // oder unter so viel % des Durchschnitts seines Typs
    full: 10,      // Nachkaufen prüfen, wenn ein Typ in mehr als X % der Zeit fast ganz unterwegs war
  };
  const RANGE = { days: [1, 90], hot: [10, 100], idleKm: [0, 1000], idleRel: [0, 90], full: [1, 100] };
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    s = Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
    for (const k in RANGE) s[k] = clamp(k, s[k]);
    return s;
  }
  function clamp(k, v) {
    const n = v === '' || v == null ? NaN : Math.round(+v);
    return isNaN(n) ? DEFAULTS[k] : Math.min(RANGE[k][1], Math.max(RANGE[k][0], n));
  }
  const S = loadSettings();
  const saveSettings = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
  // Einstellungen, die in einem anderen Tab geändert wurden, gelten hier beim nächsten Laden mit
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) Object.assign(S, loadSettings()); });

  const TYPES = {"0":"LF 20","1":"LF 10","2":"DLK 23","3":"ELW 1","4":"RW","5":"GW-A","6":"LF 8/6","7":"LF 20/16","8":"LF 10/6","9":"LF 16-TS","10":"GW-Öl","11":"GW-L2-Wasser","12":"GW-Messtechnik","13":"SW 1000","14":"SW 2000","15":"SW 2000-Tr","16":"SW-Kats","17":"TLF 2000","18":"TLF 3000","19":"TLF 8/8","20":"TLF 8/18","21":"TLF 16/24-Tr","22":"TLF 16/25","23":"TLF 16/45","24":"TLF 20/40","25":"TLF 20/40-SL","26":"TLF 16","27":"GW-Gefahrgut","28":"RTW","29":"NEF","30":"HLF 20","31":"RTH","32":"FuStW","33":"GW-Höhenrettung","34":"ELW 2","35":"leBefKw","36":"MTW","37":"TSF-W","38":"KTW","39":"GKW","40":"MTW-TZ","41":"MzGW (FGr N)","42":"LKW K 9","43":"BRmG R","44":"Anh DLE","45":"MLW 5","46":"WLF","47":"AB-Rüst","48":"AB-Atemschutz","49":"AB-Öl","50":"GruKw","51":"FüKW (Polizei)","52":"GefKw","53":"Dekon-P","54":"AB-Dekon-P","55":"KdoW-LNA","56":"KdoW-OrgL","57":"FwK","58":"KTW Typ B","59":"ELW 1 (SEG)","60":"GW-San","61":"Polizeihubschrauber","62":"AB-Schlauch","63":"GW-Taucher","64":"GW-Wasserrettung","65":"LKW 7 Lkr 19 tm","66":"Anh MzB","67":"Anh SchlB","68":"Anh MzAB","69":"Tauchkraftwagen","70":"MZB","71":"AB-MZB","72":"WaWe 10","73":"GRTW","74":"NAW","75":"FLF","76":"Rettungstreppe","77":"AB-Gefahrgut","78":"AB-Einsatzleitung","79":"SEK - ZF","80":"SEK - MTF","81":"MEK - ZF","82":"MEK - MTF","83":"GW-Werkfeuerwehr","84":"ULF mit Löscharm","85":"TM 50","86":"Turbolöscher","87":"TLF 4000","88":"KLF","89":"MLF","90":"HLF 10","91":"Rettungshundefahrzeug","92":"Anh Hund","93":"MTW-O","94":"DHuFüKW","95":"Polizeimotorrad","96":"Außenlastbehälter (allgemein)","97":"ITW","98":"Zivilstreifenwagen","100":"MLW 4","101":"Anh SwPu","102":"Anh 7","103":"FuStW (DGL)","104":"GW-L1","105":"GW-L2","106":"MTF-L","107":"LF-L","108":"AB-L","109":"MzGW SB","110":"NEA50 (THW)","111":"NEA50 (FW)","112":"NEA200 (THW)","113":"NEA200 (FW)","114":"GW-Lüfter","115":"Anh Lüfter","116":"AB-Lüfter","117":"AB-Tank","118":"Kleintankwagen","119":"AB-Lösch","120":"Tankwagen","121":"GTLF","122":"LKW 7 Lbw (FGr E)","123":"LKW 7 Lbw (FGr WP)","124":"MTW-OV","125":"MTW-Tr UL","126":"MTF Drohne","127":"GW-UAS","128":"ELW Drohne","129":"ELW 2 Drohne","130":"GW-Bt","131":"Bt-Kombi","132":"FKH (SEG)","133":"Bt LKW","134":"Pferdetransporter klein","135":"Pferdetransporter groß","136":"Anh Pferdetransport","137":"Zugfahrzeug Pferdetransport","138":"GW-Verpflegung","139":"GW-Küche","140":"MTW-Verpflegung","141":"FKH (FW)","142":"AB-Küche","143":"Anh Schlauch","144":"FüKW (THW)","145":"FüKomKW","146":"Anh FüLa","147":"FmKW","148":"MTW-FGr K","149":"GW-Bergrettung (NEF)","150":"GW-Bergrettung","151":"ELW Bergrettung","152":"ATV","153":"Hundestaffel (Bergrettung)","154":"Schneefahrzeug","155":"Anh Höhenrettung (Bergrettung)","156":"Polizeihubschrauber mit verbauter Winde","157":"RTH Winde","158":"GW-Höhenrettung (Bergrettung)","159":"Seenotrettungskreuzer","160":"Seenotrettungsboot","161":"Hubschrauber (Seenotrettung)","162":"RW-Schiene","163":"HLF Schiene","164":"AB-Schiene","165":"LauKw","166":"PTLF 4000","167":"SLF","168":"Anh Sonderlöschmittel","169":"AB-Sonderlöschmittel","170":"AB-Wasser/Schaum","171":"GW-TeSi","172":"LKW Technik (Notstrom)","173":"MTW-TeSi","174":"Anh TeSi","175":"Anh NEA 50","176":"LKW 7 Lbw (FGr Log-V)","177":"MTW-FGr Log-V","178":"Anh 12 Lbw (FGr Log-V)","179":"AB-NEA50","180":"AB-NEA200","181":"MzGW (FGr BrB)","182":"Mobilkran","183":"Anh Plattform (FGr BrB)","184":"FuStW (AP)","185":"GW-Tierrettung","186":"Anh Tierrettung","187":"TLF 3000 W","188":"TLF 5000 W","189":"GTLF 10000 W","190":"GW-Waldbrand","191":"Anh Waldbrand","192":"AB-Waldbrand","193":"ITH"};
  const typeName = (t) => TYPES[t] || 'Fahrzeugtyp ' + t;

  const lssJson = (u, o) => (window.__lssData ? window.__lssData.get(u, o) : fetch(u, { credentials: 'include' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + ': HTTP ' + r.status)))));
  const asList = (d) => (Array.isArray(d) ? d : (d && Array.isArray(d.result) ? d.result : []));

  const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayKey = () => berlin.format(new Date());
  const addDays = (k, n) => new Date(Date.parse(k + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const fmtDay = (k) => k.slice(8, 10) + '.' + k.slice(5, 7) + '.' + k.slice(0, 4);

  /* ---------- Eigener Speicher (IndexedDB) ----------
   * use   { d, obs: Minuten beobachtet, busy: { FahrzeugID: Minuten unterwegs }, typ: { Typ: [höchstens gleichzeitig, Minuten fast ausgelastet] } }
   * meta  'seen' { FahrzeugID: Tag, an dem es zuerst da war ('' = schon beim ersten Start) }
   */
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, fail) => {
        const r = indexedDB.open('lssAuslastung', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('use', { keyPath: 'd' }); r.result.createObjectStore('meta'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error || new Error('Speicher nicht verfügbar'));
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  async function tx(d, stores, mode, fn) {
    return new Promise((ok, fail) => {
      const t = d.transaction(stores, mode);
      const r = fn(t);
      t.oncomplete = () => ok(r instanceof IDBRequest ? r.result : r);
      t.onerror = t.onabort = () => fail(t.error || new Error('Speicherzugriff fehlgeschlagen'));
    });
  }

  /*
   * Speicher des Moduls Statistik mitlesen. Die Datenbank darf hier nie angelegt werden, sonst fehlen
   * der Statistik später ihre Tabellen: Gibt es sie noch nicht, wird das Anlegen abgebrochen. Danach
   * sofort schließen, damit die Statistik ihren Speicher jederzeit umbauen kann.
   */
  function readStatistik(from, to) {
    return new Promise((ok) => {
      let r;
      try { r = indexedDB.open('lssStatistik'); } catch (e) { ok(null); return; }
      r.onupgradeneeded = () => r.transaction.abort();
      r.onerror = (e) => { e.preventDefault(); ok(null); };
      r.onsuccess = async () => {
        const d = r.result;
        d.onversionchange = () => d.close();
        try {
          const out = {};
          await tx(d, ['veh', 'meta'], 'readonly', (t) => {
            const q = (k, req) => { req.onsuccess = () => { out[k] = req.result; }; };
            q('veh', t.objectStore('veh').getAll(IDBKeyRange.bound(from, to)));
            q('since', t.objectStore('meta').get('alarmSince'));
            q('dist', t.objectStore('meta').get('dist'));
          });
          ok(out);
        } catch (e) { console.warn('[Auslastung] Statistik lesen:', e); ok(null); } finally { d.close(); }
      };
    });
  }

  /* ---------- Einsatzzeit messen ---------- */
  // Frei sind Status 1 und 2, Status 6 ist außer Dienst. Alles andere heißt: unterwegs.
  const FREE = [1, 2], OFF = 6;
  const isBusy = (s) => s > 0 && s !== OFF && !FREE.includes(s);
  const cars = new Map();    // FahrzeugID -> { t: Typ, s: Status, at: Zeitpunkt }
  const radio = new Map();   // FahrzeugID -> { s, at }, zuletzt gefunkt
  let acc = {};              // Tag -> noch nicht gespeicherte Messung
  let measuring = false, lastTick = 0, lastList = 0;

  // Fahrzeugliste übernehmen. Was danach gefunkt wurde, ist neuer und gilt weiter.
  function takeList(list, at) {
    const old = new Set(cars.keys());
    for (const v of list) {
      const id = String(v.id), r = radio.get(id);
      cars.set(id, { t: v.vehicle_type, s: r && r.at > at ? r.s : +v.fms_real });
      old.delete(id);
    }
    old.forEach((id) => { cars.delete(id); radio.delete(id); });
    lastList = Date.now();
  }
  async function loadList(opts) {
    const list = asList(await lssJson('/api/vehicles', opts));
    const age = window.__lssData && window.__lssData.age ? window.__lssData.age('/api/vehicles') || 0 : 0;
    if (!list.length) return;
    takeList(list, Date.now() - age);
    await remember(list);
  }
  // Merken, seit wann ein Fahrzeug da ist: Neue sollen nicht als „kaum unterwegs“ gelten
  async function remember(list) {
    const today = todayKey();
    await tx(await db(), ['meta'], 'readwrite', (t) => {
      const m = t.objectStore('meta'), r = m.get('seen');
      r.onsuccess = () => {
        const old = r.result, neu = {};
        for (const v of list) neu[v.id] = old ? (old[v.id] != null ? old[v.id] : today) : '';
        m.put(neu, 'seen');
      };
    });
  }
  function onRadio(m) {
    if (!m || m.type !== 'vehicle_fms' || String(m.user_id) !== String(window.user_id)) return;
    const id = String(m.id), s = +m.fms_real;
    radio.set(id, { s, at: Date.now() });
    const c = cars.get(id);
    if (c) c.s = s;
  }
  function hookRadio(tries) {
    const orig = window.radioMessage;
    if (typeof orig !== 'function') { if (tries < 30) setTimeout(() => hookRadio(tries + 1), 1000); return; }
    window.radioMessage = function (m) {
      try { onRadio(m); } catch (e) { console.warn('[Auslastung] Funkmeldung:', e); }
      return orig.apply(this, arguments);
    };
    hooked = true;
  }
  let hooked = false;

  // Eine Messung: min Minuten lang war der jetzige Stand gültig
  function measure(min, day) {
    const a = acc[day] || (acc[day] = { obs: 0, busy: {}, typ: {} });
    const typ = {};
    a.obs += min;
    for (const [id, c] of cars) {
      const o = typ[c.t] || (typ[c.t] = { n: 0, busy: 0 });
      if (c.s !== OFF) o.n++;
      if (isBusy(c.s)) { o.busy++; a.busy[id] = (a.busy[id] || 0) + min; }
    }
    for (const t in typ) {
      const o = typ[t], x = a.typ[t] || (a.typ[t] = [0, 0]);
      x[0] = Math.max(x[0], o.busy);
      if (o.n && o.busy >= 0.9 * o.n) x[1] += min;
    }
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  function mergeUse(o, a) {
    o.obs = r2(o.obs + a.obs);
    for (const id in a.busy) o.busy[id] = r2((o.busy[id] || 0) + a.busy[id]);
    for (const t in a.typ) { const x = o.typ[t] || (o.typ[t] = [0, 0]); x[0] = Math.max(x[0], a.typ[t][0]); x[1] = r2(x[1] + a.typ[t][1]); }
    return o;
  }
  const emptyUse = (d) => ({ d, obs: 0, busy: {}, typ: {} });
  async function flush() {
    const a = acc;
    if (!Object.keys(a).length) return;
    acc = {};
    try {
      await tx(await db(), ['use'], 'readwrite', (t) => {
        const s = t.objectStore('use');
        for (const d in a) { const r = s.get(d); r.onsuccess = () => s.put(mergeUse(r.result || emptyUse(d), a[d])); }
        s.delete(IDBKeyRange.upperBound(addDays(todayKey(), -100)));
      });
    } catch (e) {
      for (const d in a) acc[d] = acc[d] ? mergeUse(acc[d], a[d]) : a[d];
      console.warn('[Auslastung] Speichern:', e);
    }
  }
  // Für die Sicherungsdatei der Skriptzentrale
  async function exportData() {
    await flush();
    const out = {};
    await tx(await db(), ['use', 'meta'], 'readonly', (t) => {
      const u = t.objectStore('use').getAll(), s = t.objectStore('meta').get('seen');
      u.onsuccess = () => { out.use = u.result; };
      s.onsuccess = () => { out.seen = s.result || {}; };
    });
    return out;
  }
  // Je Tag gilt die längere Messung, nichts wird doppelt gezählt
  async function importData(o) {
    const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
    if (!isObj(o) || !Array.isArray(o.use)) throw new Error('Die Auslastung in der Sicherung ist beschädigt.');
    const days = o.use.filter((u) => isObj(u) && /^\d{4}-\d\d-\d\d$/.test(u.d) && isFinite(u.obs) && isObj(u.busy) && isObj(u.typ));
    await tx(await db(), ['use', 'meta'], 'readwrite', (t) => {
      const s = t.objectStore('use'), m = t.objectStore('meta');
      for (const u of days) { const r = s.get(u.d); r.onsuccess = () => { if (!r.result || r.result.obs < u.obs) s.put({ d: u.d, obs: +u.obs, busy: u.busy, typ: u.typ }); }; }
      const r = m.get('seen');
      if (isObj(o.seen)) r.onsuccess = () => m.put(Object.assign(r.result || {}, o.seen), 'seen');
    });
    return days.length;
  }
  let ticking = false;
  async function tick() {
    if (ticking) return;
    ticking = true;
    try {
      const now = Date.now(), min = (now - lastTick) / 60e3;
      // Rechner war im Ruhezustand: Diese Zeit wurde nicht beobachtet, der Stand muss neu geholt werden
      const slept = min > 3;
      if (lastTick && !slept && cars.size && hooked) measure(min, todayKey());
      lastTick = now;
      if (slept || !cars.size) { cars.clear(); await loadList({ force: slept }); lastTick = Date.now(); }
      else if (now - lastList > 30 * 60e3) await loadList({});
      await flush();
    } catch (e) { console.warn('[Auslastung]', e); } finally { ticking = false; }
  }
  // Bei mehreren offenen Tabs misst nur einer. Schließt man ihn, übernimmt der nächste.
  function start() {
    measuring = true;
    lastTick = Date.now();
    setTimeout(tick, 8000);
    setInterval(tick, 60e3);
    window.addEventListener('pagehide', flush);
  }
  if (!TAB) hookRadio(0);
  if (TAB) { /* hier kommen keine Funkmeldungen an: nicht zum Messen anmelden */ }
  else if (navigator.locks) navigator.locks.request('lssAuslastung.messen', () => { start(); return new Promise(() => {}); });
  else start();

  /* ---------- Auswertung ---------- */
  // Kleinwachen zählen wie die normale Wache mit eigenem Gebäudetyp (wie im Ausbau-Planer)
  const SMALL_OF = { 0: 18, 2: 20, 6: 19 };
  const normB = (b) => (b.small_building && SMALL_OF[b.building_type] != null ? Object.assign({}, b, { building_type: SMALL_OF[b.building_type] }) : b);
  function distance(a, b) {
    if (a.latitude == null || b.latitude == null) return Infinity;
    const R = 6371, rad = Math.PI / 180;
    const dLa = (b.latitude - a.latitude) * rad, dLo = (b.longitude - a.longitude) * rad;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  // Wie belastbar eine Messreihe ist: 0 = zu wenig, 1 = erste Tendenz, 2 = belastbar
  const gradeUse = (hours, days) => (hours >= 40 && days >= 10 ? 2 : hours >= 8 && days >= 3 ? 1 : 0);
  const gradeAlarm = (days) => (days >= 21 ? 2 : days >= 7 ? 1 : 0);

  /*
   * in: { vehicles, buildings, km: { id: km30 } | null, use: [Tage], stat: { veh, since } | null, seen, today, plan(b) }
   * plan liefert { surplus: { Typ: Anzahl }, miss: { Typ: Anzahl }, has, full } oder null
   */
  function analyse(inp, s) {
    const B = new Map(inp.buildings.map((b) => [String(b.id), normB(b)]));
    const busy = {}, tUse = {}, al = {};
    let obs = 0, obsDays = 0;
    for (const u of inp.use) {
      obs += u.obs;
      if (u.obs >= 10) obsDays++;
      for (const id in u.busy) busy[id] = (busy[id] || 0) + u.busy[id];
      for (const t in u.typ) { const x = tUse[t] || (tUse[t] = [0, 0]); x[0] = Math.max(x[0], u.typ[t][0]); x[1] += u.typ[t][1]; }
    }
    for (const d of (inp.stat && inp.stat.veh) || []) for (const id in d.al || {}) al[id] = (al[id] || 0) + d.al[id];
    const since = inp.stat && inp.stat.since;
    const from = addDays(inp.today, 1 - s.days);
    const alFrom = since ? (since > from ? since : from) : null;
    const alDays = alFrom ? dayDiff(alFrom, inp.today) + 1 : 0;
    const gU = gradeUse(obs / 60, obsDays), gA = gradeAlarm(alDays);

    const T = {}, G = {};
    // Führt das Spiel für einen Typ gar keine Kilometer (z. B. manche Anhänger), sind sie unbekannt und nicht 0
    const kmTypes = new Set();
    if (inp.km) for (const v of inp.vehicles) if (inp.km[v.id] != null) kmTypes.add(v.vehicle_type);
    const list = inp.vehicles.map((v) => {
      const t = v.vehicle_type, bid = String(v.building_id), seen = (inp.seen || {})[v.id];
      const c = { id: String(v.id), name: v.caption || 'Fahrzeug ' + v.id, t, type: typeName(t), bid, station: (B.get(bid) || {}).caption || '–',
        off: +v.fms_real === OFF, isNew: !!seen && dayDiff(seen, inp.today) < 30,
        km: kmTypes.has(t) ? +inp.km[v.id] || 0 : null, al: alDays ? al[v.id] || 0 : null, share: obs > 0 ? Math.min(1, (busy[v.id] || 0) / obs) : null };
      const o = T[t] || (T[t] = { t, name: c.type, cars: [], n: 0, off: 0, idle: 0, hot: 0, over: 0, miss: 0 });
      o.cars.push(c); o.n++; if (c.off) o.off++;
      const g = G[bid + '|' + t] || (G[bid + '|' + t] = { bid, t, cars: [] });
      g.cars.push(c);
      return c;
    });
    const avg = (l, k) => { const x = l.filter((c) => c[k] != null && !c.off); return x.length ? x.reduce((a, c) => a + c[k], 0) / x.length : null; };
    for (const o of Object.values(T)) for (const k of ['km', 'al', 'share']) o[k + 'Avg'] = avg(o.cars, k);

    // Ständig unterwegs: nach gemessener Einsatzzeit. Bis genug gemessen ist, vorläufig nach Kilometern.
    const isHot = (share, km, o) => (gU ? share != null && share * 100 >= s.hot : km != null && o.kmAvg >= 20 && km >= 2.5 * o.kmAvg);
    for (const c of list) {
      const o = T[c.t];
      if (c.off) { c.state = 'off'; continue; }
      if (isHot(c.share, c.km, o)) { c.state = 'hot'; o.hot++; continue; }
      const low = (x, mean) => x == null || mean == null || x <= mean * 0.5;
      // Kaum unterwegs: wenig Kilometer, und die anderen Werte widersprechen dem nicht
      const idle = c.km != null
        ? (c.km <= s.idleKm || c.km < o.kmAvg * s.idleRel / 100) && (!gA || !c.al || low(c.al, o.alAvg)) && (!gU || !c.share || low(c.share, o.shareAvg))
        : gA > 0 && c.al === 0 && (!gU || !c.share);
      if (!idle) { c.state = c.km == null && !gA && !c.share ? 'unknown' : 'ok'; continue; }
      if (c.isNew) { c.state = 'new'; continue; }
      c.state = 'idle'; o.idle++;
    }

    // Soll aus dem Ausbau-Planer
    const plans = {};
    let hasPlan = false;
    if (inp.plan) for (const [bid, b] of B) {
      const p = inp.plan(b);
      if (!p) continue;
      plans[bid] = p;
      if (p.has) hasPlan = true;
      for (const t in p.surplus) if (T[t]) T[t].over += p.surplus[t];
      for (const t in p.miss) if (T[t]) T[t].miss += p.miss[t];
    }

    for (const o of Object.values(T)) {
      const u = tUse[o.t], act = o.n - o.off;
      o.peak = u && obs ? Math.min(u[0], o.n) : null;
      o.peakShare = o.peak != null && act ? Math.min(1, o.peak / act) : null;
      o.full = u && obs ? Math.min(1, u[1] / obs) : null;
      // Bei wenigen Fahrzeugen ist „alle unterwegs“ schnell erreicht, deshalb dort strenger
      const need = (act < 5 ? Math.max(25, s.full) : s.full) / 100;
      o.verdict = gU && o.full != null && o.full >= need ? 'buy'
        : act >= 4 && o.idle >= act / 2 && (!gU || o.peakShare == null || o.peakShare <= 0.6) ? 'much' : '';
    }

    /* Vorschläge: Wachen, deren Fahrzeuge eines Typs ständig unterwegs sind, bekommen eins, das woanders steht */
    const hotG = [], donors = {};
    for (const g of Object.values(G)) {
      const act = g.cars.filter((c) => !c.off), o = T[g.t];
      if (!act.length || !B.has(g.bid)) continue;
      const share = avg(act, 'share'), km = avg(act, 'km');
      if (isHot(share, km, o)) hotG.push({ bid: g.bid, t: g.t, n: act.length, share, km, w: gU ? share : km / o.kmAvg });
      else for (const c of act) if (c.state === 'idle') (donors[g.t] = donors[g.t] || []).push(c);
    }
    hotG.sort((a, b) => b.w - a.w || String(a.bid).localeCompare(b.bid));
    const used = new Set(), taken = {}, moves = [], buys = [];
    for (const g of hotG) {
      const to = B.get(g.bid), pTo = plans[g.bid];
      let best = null;
      for (const c of donors[g.t] || []) {
        const src = B.get(c.bid);
        if (used.has(c.id) || c.bid === g.bid || src.building_type !== to.building_type) continue;
        const p = plans[c.bid], k = c.bid + '|' + c.t;
        const spare = !!p && (p.surplus[c.t] || 0) > (taken[k] || 0);
        const d = distance(src, to);
        // zuerst, was laut Ausbau-Planer ohnehin übrig ist, dann das nächstgelegene
        if (!best || (spare !== best.spare ? spare : d < best.d)) best = { c, spare, d, p, k };
      }
      const row = Object.assign({ to: to.caption, type: typeName(g.t), missing: !!pTo && (pTo.miss[g.t] || 0) > 0, noRoom: !!pTo && pTo.full }, g);
      if (best) {
        used.add(best.c.id); taken[best.k] = (taken[best.k] || 0) + 1;
        moves.push(Object.assign(row, { car: best.c, d: best.d, spare: best.spare, planned: !best.spare && !!best.p && best.p.has }));
      } else buys.push(row);
    }
    return { list, types: Object.values(T), moves, buys, hasPlan, provisional: !gU, days: s.days,
      rel: { obs, obsDays, gU, alDays, alFrom, gA, km: !!inp.km && kmTypes.size > 0, stat: !!inp.stat } };
  }

  // Soll je Wache vom Ausbau-Planer, falls das Modul läuft
  async function planner() {
    const P = window.__lssAusbauPlaner;
    if (!P || !P.planOf || !P.load) return null;
    try { await P.load(); } catch (e) { return null; }
    return (b) => {
      try {
        const p = P.planOf(b);
        const miss = {}, surplus = {};
        for (const [k, n] of Object.entries(p.missVeh)) {
          const ids = P.keyIds ? P.keyIds(k) : k.startsWith('v:') ? [k.slice(2)] : [];
          // Gruppen wie „LF-alle“ lassen sich keinem einzelnen Typ zuordnen
          if (ids.length === 1) miss[ids[0]] = (miss[ids[0]] || 0) + n;
        }
        for (const [t, l] of Object.entries(p.surplus)) surplus[t] = l.length;
        return { miss, surplus, has: Object.keys(p.soll.veh).length > 0, full: p.capNow != null && p.nVeh >= p.capNow };
      } catch (e) { return null; }
    };
  }

  async function loadKm(stat, force) {
    const old = stat && stat.dist;
    const pick = (o) => { const km = {}; for (const id in o) km[id] = o[id][1]; return km; };
    if (old && !force && Date.now() - old.at < 3 * 3600e3) return { km: pick(old.km), at: old.at };
    try {
      const l = asList(await lssJson('/api/v1/vehicle_distances.json', force ? { force: true } : { maxAge: 3600e3 }));
      const km = {};
      for (const x of l) if (x && x.vehicle_id != null) km[x.vehicle_id] = +x.distance_km_30d || 0;
      return { km, at: Date.now() };
    } catch (e) {
      if (old) return { km: pick(old.km), at: old.at };
      return { km: null, at: null, error: 'Kilometer nicht lesbar: ' + (e.message || e) };
    }
  }
  async function loadView(force) {
    const today = todayKey(), from = addDays(today, 1 - S.days);
    if (measuring) await flush();
    const own = {};
    await tx(await db(), ['use', 'meta'], 'readonly', (t) => {
      const a = t.objectStore('use').getAll(IDBKeyRange.bound(from, today)), b = t.objectStore('meta').get('seen');
      a.onsuccess = () => { own.use = a.result; };
      b.onsuccess = () => { own.seen = b.result; };
    });
    const stat = await readStatistik(from, today);
    const [vehicles, buildings, km, plan] = await Promise.all([lssJson('/api/vehicles', { force }).then(asList), lssJson('/api/buildings', { force }).then(asList), loadKm(stat, force), planner()]);
    const v = analyse({ vehicles, buildings, km: km.km, use: own.use, seen: own.seen, stat, today, plan }, S);
    v.kmAt = km.at; v.error = km.error;
    return v;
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
  const num = (n) => (n == null ? '–' : Math.round(n).toLocaleString('de-DE'));
  const dec = (n) => (n == null ? '–' : n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const pct = (x) => (x == null ? '–' : (x * 100).toLocaleString('de-DE', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %');
  const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many);
  const dur = (min) => (min < 90 ? Math.round(min) + ' Minuten' : plural(min / 60, 'Stunde', 'Stunden'));
  const fmtTime = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const VARS = '--bg:#1e2126;--bg2:#262a30;--bg3:#2e333a;--fg:#e8e8e8;--fg2:#a9b0ba;--line:#3a3f47;--in-bg:#14161a;--in-fg:#f2f2f2;--in-line:#4a505a;--link:#7cb8ff;--accent:#d9534f;--ok:#6fcf73;--warn:#f0b44c;--err:#ff7b72;--btn:#33383f;--c1:#338ced;--c2:#e76624;color-scheme:dark';
  const VARS_LIGHT = '--bg:#fff;--bg2:#f6f6f6;--bg3:#eef1f5;--fg:#222;--fg2:#666;--line:#e1e1e1;--in-bg:#fff;--in-fg:#222;--in-line:#c4c4c4;--link:#1a5fb4;--accent:#c9302c;--ok:#2a7d2a;--warn:#a86200;--err:#c9302c;--btn:#f0f0f0;--c1:#257de0;--c2:#f47230;color-scheme:light';
  const CSS = `
  .lsu-theme{${VARS}}
  .lsu-theme.light{${VARS_LIGHT}}
  #lsu-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100000;display:flex;align-items:center;justify-content:center;font:13px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;overscroll-behavior:contain}
  #lsu-box{background:var(--bg);color:var(--fg);width:min(1200px,98vw);height:94vh;border-radius:8px;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #lsu-box *{box-sizing:border-box}
  #lsu-box,#lsu-box p,#lsu-box label,#lsu-box span,#lsu-box h3,#lsu-box h4,#lsu-box td,#lsu-box th,#lsu-box small{color:var(--fg)}
  #lsu-box header{flex-wrap:wrap;display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--line)}
  #lsu-box header h3{margin:0;font-size:16px;flex:1}
  #lsu-box h4{font-size:14px;font-weight:600;margin:20px 0 6px}
  #lsu-box .muted{color:var(--fg2) !important}
  #lsu-box .ok{color:var(--ok) !important}
  #lsu-box .warn{color:var(--warn) !important}
  #lsu-box .err{color:var(--err) !important}
  #lsu-box a{color:var(--link)}
  #lsu-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--line);background:var(--bg2);overflow-x:auto;flex:none}
  #lsu-tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;border-bottom:2px solid transparent;color:var(--fg2);white-space:nowrap}
  #lsu-tabs button.on{border-bottom-color:var(--accent);font-weight:600;color:var(--fg)}
  #lsu-body{flex:1;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}
  .lsu-btn{border:1px solid var(--in-line);background:var(--btn);border-radius:4px;padding:3px 10px;cursor:pointer;color:var(--fg);font:inherit}
  #lsu-box a.lsu-btn{color:var(--fg);text-decoration:none}
  #lsu-overlay.page{background:var(--bg)}
  #lsu-overlay.page #lsu-box{width:100%;height:100%;border-radius:0;box-shadow:none}
  .lsu-btn:disabled{opacity:.5;cursor:default}
  .lsu-x{border:0;background:none;color:var(--fg2);font-size:20px;line-height:1;cursor:pointer}
  #lsu-box input[type=search],#lsu-box input[type=number],#lsu-box select{border:1px solid var(--in-line);border-radius:3px;padding:3px 5px;font:inherit;color:var(--in-fg);background:var(--in-bg);height:auto;width:auto;margin:0}
  #lsu-box input[type=number]{width:70px}
  #lsu-box option{color:var(--in-fg);background:var(--in-bg)}
  #lsu-box label{font-weight:normal;margin:0;display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}
  .lsu-rel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:4px 24px;padding:8px 14px;border-bottom:1px solid var(--line);flex:none}
  .lsu-rel div{min-width:0}
  .lsu-rel small{display:block;font-size:12px}
  .lsu-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .lsu-tile{background:var(--bg2);border:0;border-radius:6px;padding:10px 12px;text-align:left;font:inherit;color:var(--fg);cursor:pointer}
  .lsu-tile:hover{background:var(--bg3)}
  .lsu-tile b{display:block;font-size:22px;font-weight:600;line-height:1.3}
  .lsu-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
  .lsu-scroll{overflow-x:auto}
  .lsu-tbl{border-collapse:separate;border-spacing:0;font-size:13px;width:100%}
  .lsu-tbl th,.lsu-tbl td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;vertical-align:top}
  .lsu-tbl th{background:var(--bg2);font-weight:600}
  .lsu-tbl th button,.lsu-link{all:unset;cursor:pointer;color:var(--fg)}
  .lsu-link:hover{text-decoration:underline}
  .lsu-tbl th button:focus-visible,.lsu-link:focus-visible{outline:2px solid var(--link)}
  .lsu-tbl .l{text-align:left;white-space:normal}
  .lsu-tbl small{display:block;font-size:12px}
  .lsu-tbl tbody tr:hover td{background:var(--bg3)}
  .lsu-set{display:grid;gap:10px;justify-items:start}
  `;
  document.head.append(h('style', { id: 'lsu-style' }, CSS));

  const sorts = {};
  function table(id, cols, rows, opts) {
    opts = opts || {};
    const st = sorts[id] || (sorts[id] = { k: opts.sort || cols[0].k, dir: opts.dir || -1 });
    const wrap = h('div', { class: 'lsu-scroll' }), limit = 300;
    function draw() {
      const c = cols.find((x) => x.k === st.k) || cols[0];
      const val = (r) => (c.s ? c.s(r) : r[c.k]);
      // Unbekannte Werte stehen immer unten
      const list = rows.slice().sort((a, b) => {
        const x = val(a), y = val(b);
        if (x == null || y == null) return (x == null) - (y == null);
        return st.dir * (c.l ? String(x).localeCompare(String(y), 'de', { numeric: true }) : x - y);
      });
      wrap.textContent = '';
      wrap.append(h('table', { class: 'lsu-tbl' },
        h('thead', null, h('tr', null, cols.map((x) => h('th', { class: x.l ? 'l' : '', title: x.title, scope: 'col', 'aria-sort': x === c ? (st.dir < 0 ? 'descending' : 'ascending') : null },
          h('button', { onclick: () => { if (st.k === x.k) st.dir = -st.dir; else { st.k = x.k; st.dir = x.l ? 1 : -1; } draw(); } }, x.name + (x === c ? (st.dir < 0 ? ' ▾' : ' ▴') : '')))))),
        h('tbody', null, list.slice(0, limit).map((r) => h('tr', null, cols.map((x) => h('td', { class: x.l ? 'l' : '' }, x.f ? x.f(r[x.k], r) : r[x.k])))))));
      if (!list.length) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Keine passenden Einträge.'));
      if (list.length > limit) wrap.append(h('p', { class: 'muted', style: { padding: '8px' } }, 'Die ersten ' + limit + ' von ' + num(list.length) + ' Einträgen. Mit Suche und Filter findest du die übrigen.'));
    }
    draw();
    return wrap;
  }
  const select = (opts, val, on, label) => h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));

  /* ---------- Fenster ---------- */
  let tab = 'tips', view = null, token = 0;
  const ui = { state: 'all', type: '', search: '', typeSearch: '' };
  const TABS = [['tips', 'Vorschläge'], ['types', 'Fahrzeugtypen'], ['cars', 'Fahrzeuge'], ['settings', 'Einstellungen']];
  const STATES = { hot: ['ständig unterwegs', 'warn'], idle: ['kaum unterwegs', 'err'], ok: ['normal', ''], new: ['neu, noch kein Urteil', 'muted'], off: ['außer Dienst (Status 6)', 'muted'], unknown: ['zu wenig Daten', 'muted'] };

  function closeUI() {
    const o = document.getElementById('lsu-overlay');
    if (o) o.remove();
    token++;
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) { if (e.key === 'Escape' && !TAB) { e.stopPropagation(); closeUI(); } }
  function openUI() {
    closeUI();
    const ov = h('div', { id: 'lsu-overlay', class: 'lsu-theme' + (S.theme === 'light' ? ' light' : '') + (TAB ? ' page' : ''), onmousedown: (e) => { if (e.target === ov && !TAB) closeUI(); } },
      h('div', { id: 'lsu-box', role: 'dialog', 'aria-label': 'Auslastung' },
        h('header', null, h('h3', null, 'Auslastung der Fahrzeuge'),
          h('label', null, 'Zeitraum', select([[7, '7 Tage'], [14, '14 Tage'], [30, '30 Tage'], [90, '90 Tage']], S.days, (x) => { S.days = +x; saveSettings(); refresh(); }, 'Zeitraum')),
          h('button', { class: 'lsu-btn', id: 'lsu-reload', onclick: () => refresh(true) }, 'Neu laden'),
          !TAB && h('a', { class: 'lsu-btn', href: TAB_URL, target: 'lssAuslastung', onclick: () => setTimeout(closeUI, 0) }, 'In neuem Tab öffnen'),
          !TAB && h('button', { class: 'lsu-x', title: 'Schließen', 'aria-label': 'Schließen', onclick: closeUI }, '×')),
        h('div', { id: 'lsu-rel', class: 'lsu-rel' }),
        h('div', { id: 'lsu-tabs' }, TABS.map(([k, l]) => h('button', { 'data-k': k, onclick: () => go(k) }, l))),
        h('div', { id: 'lsu-body' }, h('p', { class: 'muted' }, 'Lädt …'))));
    document.body.append(ov);
    document.addEventListener('keydown', onEsc, true);
    refresh();
  }
  function go(k, set) { tab = k; Object.assign(ui, set || {}); if (view) render(); }

  async function refresh(force) {
    const my = ++token, btn = document.getElementById('lsu-reload');
    if (btn) btn.disabled = true;
    let v = null, err = null;
    try { v = await loadView(force); } catch (e) { err = e; console.warn('[Auslastung]', e); }
    if (my !== token || !document.getElementById('lsu-overlay')) return;
    if (btn) btn.disabled = false;
    if (err) {
      const b = document.getElementById('lsu-body');
      b.textContent = '';
      b.append(h('p', { class: 'err' }, 'Die Daten konnten nicht geladen werden: ' + (err.message || err)));
      return;
    }
    view = v;
    render();
  }
  function render() {
    renderRel();
    document.querySelectorAll('#lsu-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === tab));
    const body = document.getElementById('lsu-body');
    body.textContent = '';
    if (view.error) body.append(h('p', { class: 'warn' }, view.error));
    ({ tips: renderTips, types: renderTypes, cars: renderCars, settings: renderSettings })[tab](body, view);
  }

  // Wie belastbar die drei Quellen sind, steht immer oben
  function renderRel() {
    const box = document.getElementById('lsu-rel'), r = view.rel;
    const item = (name, grade, text) => h('div', null, h('span', { class: ['err', 'warn', 'ok'][grade] }, '● '), name + ': ' + ['zu wenig Daten', 'erste Tendenz', 'belastbar'][grade], h('small', { class: 'muted' }, text));
    box.textContent = '';
    box.append(
      item('Kilometer', r.km ? 2 : 0, r.km ? 'Letzte 30 Tage, direkt vom Spiel, Stand ' + fmtTime(view.kmAt) : 'Das Spiel hat keine Kilometer geliefert.'),
      item('Einsatzzeit', r.gU, r.obs ? dur(r.obs) + ' an ' + plural(r.obsDays, 'Tag', 'Tagen') + ' gemessen, nur bei offenem Spiel' : 'Misst ab jetzt mit, solange das Spiel offen ist.'),
      item('Alarmierungen', r.gA, r.alFrom ? 'Seit ' + fmtDay(r.alFrom) + ' (' + plural(r.alDays, 'Tag', 'Tage') + '), nur bei offenem Spiel' : r.stat ? 'Die Statistik hat noch keine gezählt.' : 'Dafür muss das Modul Statistik laufen.'));
  }

  const vehLink = (c) => h('a', { href: '/vehicles/' + encodeURIComponent(c.id), target: '_blank', rel: 'noopener' }, c.name);
  const bLink = (id, name) => h('a', { href: '/buildings/' + encodeURIComponent(id), target: '_blank', rel: 'noopener' }, name);
  const typeLink = (t, name, state) => h('button', { class: 'lsu-link', title: 'Fahrzeuge dieses Typs zeigen', onclick: () => go('cars', { type: String(t), state: state || 'all', search: '' }) }, name);

  function renderTips(body, v) {
    const count = (s) => v.list.filter((c) => c.state === s).length;
    const tile = (state, name, sub) => h('button', { class: 'lsu-tile', onclick: () => go('cars', { state, type: '', search: '' }) }, h('small', { class: 'muted' }, name), h('b', null, num(state === 'all' ? v.list.length : count(state))), h('small', { class: 'muted' }, sub));
    body.append(h('div', { class: 'lsu-tiles' },
      tile('all', 'Fahrzeuge', 'insgesamt'),
      tile('hot', 'Ständig unterwegs', v.provisional ? 'vorläufig, nach Kilometern' : 'ab ' + S.hot + ' % Einsatzzeit'),
      tile('idle', 'Kaum unterwegs', 'nach Kilometern in 30 Tagen'),
      tile('off', 'Außer Dienst', 'Status 6, zählen nicht mit')));
    if (v.provisional) body.append(h('p', { class: 'warn', style: { marginTop: '10px' } }, 'Die Vorschläge sind vorläufig. Bis 8 Stunden an 3 Tagen gemessen sind, gilt als ständig unterwegs, wer mindestens das 2,5-Fache der Kilometer seines Typs fährt. Das trifft auch Wachen mit weiten Wegen.'));

    const load = { k: 'w', name: v.provisional ? 'km 30 Tage (Ø)' : 'Einsatzzeit', title: 'Durchschnitt der Fahrzeuge dieses Typs auf der Zielwache', f: (_, r) => (v.provisional ? num(r.km) : pct(r.share)) };
    const target = { k: 'to', name: 'Ziel', l: true, f: (_, r) => [bLink(r.bid, r.to), r.missing && h('small', { class: 'ok' }, 'fehlt dort auch laut Ausbau-Planer'), r.noRoom && h('small', { class: 'warn' }, 'kein freier Stellplatz')] };
    body.append(h('h4', null, 'Umverteilen (' + num(v.moves.length) + ')'),
      h('p', { class: 'muted' }, 'Ein Fahrzeug, das kaum ausrückt, geht zu einer gleichartigen Wache, deren Fahrzeuge dieses Typs ständig unterwegs sind.' + (v.hasPlan ? ' Was laut Ausbau-Planer überzählig ist, kommt zuerst dran.' : '')),
      table('moves', [{ k: 'type', name: 'Typ', l: true }, { k: 'car', name: 'Fahrzeug', l: true, s: (r) => r.car.name, f: (c) => [vehLink(c), h('small', { class: 'muted' }, c.km == null ? 'keine Kilometer bekannt' : dec(c.km) + ' km in 30 Tagen')] },
        { k: 'from', name: 'Steht auf', l: true, s: (r) => r.car.station, f: (_, r) => [bLink(r.car.bid, r.car.station), r.spare ? h('small', { class: 'ok' }, 'dort überzählig laut Ausbau-Planer') : r.planned && h('small', { class: 'warn' }, 'gehört dort zum Soll')] },
        target, load, { k: 'd', name: 'Entfernung', s: (r) => (isFinite(r.d) ? r.d : null), f: (d) => (isFinite(d) ? num(d) + ' km' : '–') }], v.moves, { sort: 'w' }));

    const types = v.types.filter((o) => o.verdict === 'buy');
    body.append(h('h4', null, 'Nachkaufen (' + num(v.buys.length) + ')'));
    if (types.length) body.append(h('p', null, 'Oft fast vollständig im Einsatz: ', types.sort((a, b) => b.full - a.full).map((o, i) => [i ? ', ' : '', typeLink(o.t, o.name), ' (' + pct(o.full) + ' der Zeit)'])));
    body.append(h('p', { class: 'muted' }, 'Wachen mit ständig genutzten Fahrzeugen, für die kein passendes Fahrzeug woanders herumsteht.'),
      table('buys', [{ k: 'type', name: 'Typ', l: true }, target, { k: 'n', name: 'Vorhanden', f: num }, load], v.buys, { sort: 'w' }));

    const much = v.types.filter((o) => o.verdict === 'much');
    body.append(h('h4', null, 'Mehr als genug (' + num(much.length) + ')'),
      h('p', { class: 'muted' }, 'Bei diesen Typen steht mindestens die Hälfte fast nur herum. Weitere zu kaufen lohnt sich kaum, außer sie fehlen für bestimmte Einsätze.'),
      table('much', [{ k: 'name', name: 'Typ', l: true, f: (x, o) => typeLink(o.t, x, 'idle') }, { k: 'n', name: 'Anzahl', f: num }, { k: 'idle', name: 'Kaum unterwegs', f: num }, { k: 'kmAvg', name: 'km 30 Tage (Ø)', f: num }], much, { sort: 'idle' }));
  }

  function renderTypes(body, v) {
    const box = h('div');
    const cols = [
      { k: 'name', name: 'Fahrzeugtyp', l: true, f: (x, o) => typeLink(o.t, x) }, { k: 'n', name: 'Anzahl', f: num },
      { k: 'shareAvg', name: 'Einsatzzeit', f: pct, title: 'Anteil der beobachteten Zeit, in der ein Fahrzeug im Schnitt unterwegs war' },
      { k: 'peak', name: 'Gleichzeitig', f: (x, o) => (x == null ? '–' : num(x) + ' (' + pct(o.peakShare) + ')'), title: 'So viele waren höchstens gleichzeitig unterwegs' },
      { k: 'full', name: 'Fast alle weg', f: pct, title: 'Anteil der beobachteten Zeit, in der mindestens 90 % unterwegs waren' },
      { k: 'kmAvg', name: 'km 30 Tage (Ø)', f: num }, { k: 'alAvg', name: 'Alarm. (Ø)', f: dec, title: 'Gezählte Alarmierungen je Fahrzeug im Zeitraum' },
      { k: 'hot', name: 'Ständig', f: num }, { k: 'idle', name: 'Kaum', f: num }];
    if (v.hasPlan) cols.push({ k: 'miss', name: 'Fehlt', f: num, title: 'Fehlt laut Soll im Ausbau-Planer (ohne Gruppen wie „LF-alle“)' }, { k: 'over', name: 'Überzählig', f: num, title: 'Überzählig laut Soll im Ausbau-Planer' });
    cols.push({ k: 'verdict', name: 'Einschätzung', l: true, f: (x) => (x === 'buy' ? h('span', { class: 'warn' }, 'Nachkaufen prüfen') : x === 'much' ? h('span', { class: 'muted' }, 'mehr als genug') : '') });
    const draw = () => { box.textContent = ''; const q = ui.typeSearch.toLowerCase(); box.append(table('types', cols, v.types.filter((o) => o.name.toLowerCase().includes(q)), { sort: v.provisional ? 'kmAvg' : 'shareAvg' })); };
    body.append(h('div', { class: 'lsu-row' }, h('input', { type: 'search', placeholder: 'Typ suchen', 'aria-label': 'Typ suchen', value: ui.typeSearch, oninput: (e) => { ui.typeSearch = e.target.value; draw(); } }),
      h('span', { class: 'muted' }, 'Klick auf einen Typ zeigt seine Fahrzeuge.')), box);
    draw();
  }

  function renderCars(body, v) {
    const box = h('div'), info = h('span', { class: 'muted' });
    const cols = [{ k: 'name', name: 'Fahrzeug', l: true, f: (_, c) => vehLink(c) }, { k: 'type', name: 'Typ', l: true }, { k: 'station', name: 'Wache', l: true, f: (x, c) => bLink(c.bid, x) },
      { k: 'share', name: 'Einsatzzeit', f: pct, title: 'Anteil der beobachteten Zeit, in der das Fahrzeug unterwegs war' }, { k: 'km', name: 'km 30 Tage', f: dec }, { k: 'al', name: 'Alarmierungen', f: num },
      { k: 'state', name: 'Einschätzung', l: true, f: (x) => h('span', { class: STATES[x][1] }, STATES[x][0] + (x === 'hot' && v.provisional ? ' (vorläufig)' : '')) }];
    const draw = () => {
      const q = ui.search.toLowerCase();
      const l = v.list.filter((c) => (ui.state === 'all' || c.state === ui.state) && (!ui.type || String(c.t) === ui.type) && (!q || (c.name + ' ' + c.type + ' ' + c.station).toLowerCase().includes(q)));
      info.textContent = plural(l.length, 'Fahrzeug', 'Fahrzeuge');
      box.textContent = '';
      box.append(table('cars', cols, l, { sort: v.rel.km ? 'km' : 'share' }));
    };
    const types = v.types.slice().sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map((o) => [String(o.t), o.name + ' (' + o.n + ')']);
    body.append(h('div', { class: 'lsu-row' },
      select([['all', 'Alle Einschätzungen']].concat(Object.entries(STATES).map(([k, x]) => [k, x[0]])), ui.state, (x) => { ui.state = x; draw(); }, 'Einschätzung'),
      select([['', 'Alle Typen']].concat(types), ui.type, (x) => { ui.type = x; draw(); }, 'Typ'),
      h('input', { type: 'search', placeholder: 'Fahrzeug oder Wache suchen', 'aria-label': 'Fahrzeug oder Wache suchen', value: ui.search, oninput: (e) => { ui.search = e.target.value; draw(); } }), info), box);
    draw();
  }

  function renderSettings(body) {
    const n = (k, before, after) => h('label', null, before, h('input', { type: 'number', min: RANGE[k][0], max: RANGE[k][1], value: S[k], 'aria-label': before, onchange: (e) => { S[k] = clamp(k, e.target.value); e.target.value = S[k]; saveSettings(); refresh(); } }), after);
    body.append(h('div', { class: 'lsu-set' },
      n('hot', 'Ständig unterwegs ab', '% Einsatzzeit'),
      n('idleKm', 'Kaum unterwegs bis', 'km in 30 Tagen'),
      n('idleRel', 'oder unter', '% der Kilometer, die sein Typ im Schnitt fährt'),
      n('full', 'Nachkaufen prüfen, wenn ein Typ mehr als', '% der Zeit fast vollständig unterwegs war (unter 5 Fahrzeugen mindestens 25 %)'),
      h('label', null, 'Farbschema', select([['dark', 'Dunkel'], ['light', 'Hell']], S.theme, (x) => { S.theme = x; saveSettings(); document.getElementById('lsu-overlay').classList.toggle('light', x === 'light'); }, 'Farbschema'))),
    h('h4', null, 'So wird gerechnet'),
    h('p', null, 'Unterwegs ist ein Fahrzeug in jedem Status außer 1, 2 und 6. Gemessen wird einmal pro Minute, solange das Spiel offen ist. Die Zahlen zeigen also deine Spielzeit und nicht den ganzen Tag.'),
    h('p', null, 'Kaum unterwegs richtet sich nach den Kilometern vom Spiel. Sobald genug Alarmierungen und Einsatzzeit da sind, müssen auch sie niedrig sein. Fahrzeuge, die in den letzten 30 Tagen dazugekommen sind, bekommen noch kein Urteil. Das klappt nur für Käufe nach dem ersten Start dieses Moduls.'),
    h('p', null, 'Belastbar ist die Einsatzzeit ab 40 Stunden an 10 Tagen, Alarmierungen ab 21 Tagen. Die gemessene Einsatzzeit bleibt in diesem Browser und ist nicht in der Sicherung der Skriptzentrale.'));
  }

  /* ---------- Eintrag im Profil-Menü ---------- */
  function addProfileEntry(tries) {
    if (document.getElementById('lsu-nav')) return;
    const item = () => h('li', { id: 'lsu-nav', role: 'presentation' },
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); openUI(); } },
        h('span', { class: 'glyphicon glyphicon-dashboard', 'aria-hidden': 'true', style: { width: '24px', marginRight: '6px', textAlign: 'center' } }), 'Auslastung'));
    const links = Array.from(document.querySelectorAll('.dropdown-menu a'));
    const anchor = document.getElementById('lst-nav') || document.getElementById('lsz-nav') || (links.find((a) => /Erweiterungs-Manager/i.test(a.textContent)) || {}).parentElement;
    if (anchor && anchor.tagName === 'LI') { anchor.after(item()); return; }
    if (tries < 20) { setTimeout(() => addProfileEntry(tries + 1), 500); return; }
    const logout = links.find((a) => /sign_out|logout/i.test(a.getAttribute('href') || '') || /Logout/i.test(a.textContent));
    const menu = logout && logout.closest('.dropdown-menu');
    if (menu) { const div = menu.querySelector(':scope > li.divider'); if (div) div.before(item()); else menu.prepend(item()); return; }
    if (!document.getElementById('lsu-float')) {
      document.body.append(h('button', { id: 'lsu-float', class: 'btn btn-default btn-xs', style: { position: 'fixed', left: '8px', bottom: '84px', zIndex: 9999 }, onclick: () => openUI() }, 'Auslastung'));
    }
  }
  if (TAB) {
    document.title = 'Auslastung – Leitstellenspiel';
    document.documentElement.style.overflow = 'hidden';   // nur die Auslastung scrollt, nicht die Seite darunter
    openUI();
  } else addProfileEntry(0);

  window.__lssAuslastung = { open: openUI, analyse, measure, tick, flush, exportData, importData, readStatistik, defaults: DEFAULTS, VERSION };
})();
