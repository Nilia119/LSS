// ==UserScript==
// @name         LSS Sprechwünsche
// @namespace    lss-sprechwuensche
// @version      0.4.0
// @description  Filter für Sprechwünsche: nur Krankenhäuser und Zellen zeigen, die zu Entfernung, Abgabe, Fachabteilung und freien Plätzen passen. Die Filter bleiben gemerkt. Öffnet nach dem Anfahren automatisch den nächsten Sprechwunsch und schließt das Fenster nach dem letzten. Meldungen über eine Ausbreitung verschwinden, sobald du den Einsatz öffnest.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssSprechwuensche.v1';
  const LSZ_OPTIONS = [
    { "k": "next", "t": "bool", "d": true, "l": "Nach dem Anfahren automatisch den nächsten Sprechwunsch öffnen", "s": "Ablauf" },
    { "k": "close", "t": "bool", "d": true, "l": "Fenster nach dem letzten Sprechwunsch schließen" },
    { "k": "spread", "t": "bool", "d": true, "l": "Meldung über eine Ausbreitung schließen, wenn du „Zum Einsatz“ drückst" },
    { "k": "free", "t": "bool", "d": true, "l": "Volle Krankenhäuser und Zellen ausblenden", "s": "Vorgaben für die Filter" },
    { "k": "dept", "t": "bool", "d": false, "l": "Nur Krankenhäuser mit passender Fachabteilung" },
    { "k": "alliance", "t": "bool", "d": true, "l": "Verband anzeigen" },
    { "k": "km", "t": "num", "d": 0, "l": "Höchstens so viele km entfernt (0 = egal)" },
    { "k": "tax", "t": "num", "d": 50, "l": "Höchstens so viel Prozent Abgabe" }
  ];
  if (window.__lssSprechwuensche || !(location.pathname === '/' || /^\/vehicles\/\d+(\/|$)/.test(location.pathname))) return;
  window.__lssSprechwuensche = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  /* Hauptseite: Nur Meldungen mit „Verstanden“ (etwa eine Ausbreitung) werden geschlossen, normale Sprechwünsche bleiben stehen.
   * Etwas später, damit das Spiel den Einsatz zuerst öffnet. */
  if (location.pathname === '/') {
    if (S.spread && window.top === window) document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('#radio_messages_important a[href*="/missions/"]'), li = a && a.closest('li'), ok = li && li.querySelector('.radio_message_close');
      if (ok) setTimeout(() => { if (ok.isConnected) ok.click(); }, 50);
    }, true);
    return;
  }

  /* Nach „Anfahren“ meldet das Spiel den Transport und bietet „Zum nächsten Fahrzeug im Status 5“ an: diesen Link gleich öffnen.
   * Nur bei einer Erfolgsmeldung, bei einem Fehler bleibt die Seite stehen. Ohne weiteren Sprechwunsch gibt es den Link nicht,
   * dann schließt sich das Fenster.
   * Der Link öffnet nur das nächste Fahrzeugfenster. Angefahren wird weiterhin nur, wenn du selbst klickst. */
  const visible = (sel) => [...document.querySelectorAll(sel)].some((x) => x.offsetParent && x.textContent.trim());
  if (visible('.alert-success') && !visible('.alert-danger')) {
    const a = [...document.querySelectorAll('a[href]')].find((x) => /nächsten Fahrzeug im Status 5/i.test(x.textContent));
    if (a && S.next) {
      const to = new URL(a.href, location.href);
      if (to.origin === location.origin && to.pathname !== location.pathname && !/\/(patient|gefangener)\//.test(to.pathname)) { location.replace(to.href); return; }
    } else if (!a && S.close && (/^\/vehicles\/\d+\/(patient|gefangener)\//.test(location.pathname) || visible('h1') && /wird transportiert/i.test(document.querySelector('h1').textContent))) {
      try { if (window.parent !== window && /^lightbox_iframe/.test(window.frameElement.id)) { window.parent.lightboxClose(); return; } } catch (e) { /* kein Fenster des Spiels: Seite bleibt offen */ }
    }
  }
  if (!/^\/vehicles\/\d+\/?$/.test(location.pathname)) return;

  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const num = (t) => { const m = clean(t).replace(/\.(?=\d{3}\b)/g, '').match(/\d+(?:,\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; };
  const PATIENT = 'a[href*="/patient/"]';
  const CELL = /Freie Zellen:\s*(\d+)\s*,\s*Entfernung:\s*([\d.,]+)\s*km(?:\s*,\s*Abgabe an Besitzer:\s*(\d+(?:[.,]\d+)?)\s*%)?/i;

  // Ein Ziel: { el, km, free, dept (null = keine Abteilung nötig), tax, alliance }
  function targets() {
    const list = [];
    document.querySelectorAll('table').forEach((t) => {
      if (!t.querySelector(PATIENT)) return;
      const heads = [...t.querySelectorAll('thead th')].map((x) => clean(x.textContent).toLowerCase());
      const col = (re) => heads.findIndex((h) => re.test(h));
      const cKm = col(/entfernung/), cFree = col(/frei/), cDept = col(/abteilung/), cTax = col(/abgabe/);
      const text = (tr, i) => (i >= 0 && tr.cells[i] ? tr.cells[i].textContent : '');
      t.querySelectorAll('tbody tr').forEach((tr) => {
        if (!tr.querySelector('a[href]')) return;
        list.push({
          el: tr, km: num(text(tr, cKm)), free: num(text(tr, cFree)), tax: num(text(tr, cTax)) || 0,
          dept: cDept < 0 ? null : !!tr.cells[cDept].querySelector('.label-success') || /\bja\b/i.test(text(tr, cDept)),
          alliance: cTax >= 0 || /alliance/i.test(t.id)
        });
      });
    });
    if (list.length) return list;
    document.querySelectorAll('a.btn, button.btn').forEach((b) => {
      const m = clean(b.textContent).match(CELL);
      if (m) list.push({ el: b, km: num(m[2]), free: +m[1], tax: num(m[3]) || 0, dept: null, alliance: m[3] != null, cell: true });
    });
    return list;
  }
  const passes = (x) => !(S.free && x.free === 0) && !(S.dept && x.dept === false) && (S.alliance || !x.alliance) &&
    !(+S.km > 0 && x.km != null && x.km > +S.km) && x.tax <= (+S.tax >= 0 ? +S.tax : 100);

  let bar = null, info = null;
  function apply() {
    const list = targets();
    let shown = 0;
    list.forEach((x) => { const ok = passes(x); if (ok) shown++; x.el.classList.toggle('lsw-hide', !ok); });
    // Nie eine leere Seite: passt nichts, bleibt alles sichtbar
    if (list.length && !shown) list.forEach((x) => x.el.classList.remove('lsw-hide'));
    if (info) info.textContent = shown ? shown + ' von ' + list.length + ' Zielen' : 'Kein Ziel passt zu den Filtern, deshalb stehen alle ' + list.length + ' da';
    return list;
  }
  function save(k, v) {
    S[k] = v;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { saved = {}; }
    saved[k] = v;
    localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    apply();
  }
  function build(list) {
    const style = document.createElement('style');
    style.textContent = `.lsw-hide{display:none!important}
    #lsw{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;margin:8px 0;padding:6px 10px;background:rgba(0,0,0,.2);border-radius:4px}
    #lsw label{margin:0;font-weight:normal}
    #lsw input[type=number]{width:70px;display:inline-block;height:26px;padding:2px 6px}`;
    document.head.append(style);
    bar = document.createElement('div');
    bar.id = 'lsw';
    const field = (k, before, after) => {
      const l = document.createElement('label'), i = document.createElement('input');
      if (typeof S[k] === 'boolean') { i.type = 'checkbox'; i.checked = S[k]; l.append(i, ' ' + before); i.addEventListener('change', () => save(k, i.checked)); }
      else { i.type = 'number'; i.min = 0; i.className = 'form-control'; i.value = S[k]; l.append(before + ' ', i, ' ' + after); i.addEventListener('input', () => save(k, Math.max(0, +i.value || 0))); }
      bar.append(l);
    };
    field('free', 'nur mit freien Plätzen');
    if (list.some((x) => x.dept !== null)) field('dept', 'nur mit Fachabteilung');
    if (list.some((x) => x.alliance)) { field('alliance', 'Verband'); field('tax', 'bis', '% Abgabe'); }
    field('km', 'bis', 'km (0 = egal)');
    info = document.createElement('span');
    bar.append(info);
    const first = list[0].cell ? list[0].el : list[0].el.closest('.table-responsive') || list[0].el.closest('table');
    const prev = first.previousElementSibling;
    (prev && /^H[1-6]$/.test(prev.tagName) ? prev : first).before(bar);
    let timer = null;   // freie Betten lädt das Spiel nach
    const again = () => { clearTimeout(timer); timer = setTimeout(apply, 200); };
    new Set(list.map((x) => x.el.parentElement)).forEach((p) => new MutationObserver((ms) => { if (ms.some((m) => !bar.contains(m.target))) again(); }).observe(p, { childList: true, subtree: true, characterData: true }));
    apply();
  }
  // Die Ziele stehen nur bei einem Sprechwunsch da und kommen manchmal erst nach dem Laden
  let tries = 0;
  (function wait() {
    const list = targets();
    if (list.length) build(list);
    else if (++tries < 15) setTimeout(wait, 200);
  })();
})();
