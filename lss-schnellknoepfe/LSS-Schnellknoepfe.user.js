// ==UserScript==
// @name         LSS Schnellknöpfe
// @namespace    lss-schnellknoepfe
// @version      0.1.0
// @description  Knöpfe, die sonst die ganze Seite neu laden, arbeiten im Hintergrund: Abgabe, Erweiterungen bereit oder nicht, Personal werben, AAO löschen, Rechte im Verband, Gefangene.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssSchnellknoepfe.v1';
  const LSZ_OPTIONS = [
    { "k": "tax", "t": "bool", "d": true, "l": "Krankenhäuser und Zellen: Abgabe einstellen" },
    { "k": "extension", "t": "bool", "d": true, "l": "Erweiterungen einsatzbereit oder nicht einsatzbereit schalten" },
    { "k": "hire", "t": "bool", "d": true, "l": "Neue Leute werben" },
    { "k": "aao", "t": "bool", "d": true, "l": "AAO löschen (mit Nachfrage)" },
    { "k": "rights", "t": "bool", "d": true, "l": "Rechte der Verbandsmitglieder" },
    { "k": "prisoners", "t": "bool", "d": true, "l": "Gefangene im Einsatzfenster" }
  ];
  if (window.__lssSchnellknoepfe) return;
  const PATH = location.pathname.replace(/\/$/, '');
  // [Einstellung, Seite, Knöpfe, was danach neu gezeichnet wird]
  const RULES = [
    ['tax', /^\/buildings\/\d+$/, 'a.btn-alliance_costs', (a) => {
      a.parentElement.querySelectorAll('a.btn-alliance_costs').forEach((x) => { x.classList.toggle('btn-success', x === a); x.classList.toggle('btn-default', x !== a); });
    }],
    ['extension', /^\/buildings\/\d+$/, 'a[href*="/extension_ready/"]', async (a) => {
      const tr = a.closest('tr'), body = tr.parentElement, i = [...body.children].indexOf(tr);
      const box = tr.closest('table').parentElement.id || 'ausbauten';
      const fresh = (await page()).querySelectorAll('#' + CSS.escape(box) + ' table tbody')[[...document.querySelectorAll('#' + CSS.escape(box) + ' table tbody')].indexOf(body)];
      swap(tr, fresh && fresh.children[i]);
    }],
    ['hire', /^\/buildings\/\d+\/hire$/, 'a[href*="/hire_do/"]:not([href*="coins"])', async () => {
      const id = '#iframe-inside-container';
      swap(document.querySelector(id), (await page()).querySelector(id));
    }],
    ['aao', /^\/aaos$/, 'a[data-method="delete"][href^="/aaos/"]', (a) => { (a.closest('.aao_btn_group') || a).remove(); }],
    ['rights', /^\/verband\/mitglieder(\/\d+)?$/, '[id^="rights_"] a[href^="/verband/"]:not([data-confirm])', async (a) => {
      const box = a.closest('[id^="rights_"]'), tr = box.closest('tr');
      const nb = (await page()).getElementById(box.id);
      if (!nb) throw new Error('Mitglied nicht gefunden');
      const old = tr.querySelector('td:nth-child(2) > small'), now = nb.closest('tr').querySelector('td:nth-child(2) > small');
      if (old && now) old.replaceWith(document.importNode(now, true)); else if (now) tr.cells[1].append(document.importNode(now, true)); else if (old) old.remove();
      box.replaceChildren(...[...nb.childNodes].map((n) => document.importNode(n, true)));
    }],
    ['prisoners', /^\/missions\/\d+$/, 'a[href^="/missions/"][href*="/gefangen"]', async (a) => {
      const doc = await page();
      let el = a.parentElement;
      while (el && !(el.id && doc.getElementById(el.id))) el = el.parentElement;
      // Kein kleiner Kasten gefunden, der nur die Gefangenen enthält: dann lieber ganz neu laden
      if (!el || el.querySelector('#mission-aao-group, .vehicle_checkbox')) { location.reload(); return; }
      swap(el, doc.getElementById(el.id));
    }]
  ];
  const mine = RULES.filter((r) => r[1].test(PATH));
  if (!mine.length) return;
  window.__lssSchnellknoepfe = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }
  const active = mine.filter((r) => S[r[0]]);

  const page = () => fetch(location.href, { credentials: 'include' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))).then((t) => new DOMParser().parseFromString(t, 'text/html'));
  function swap(old, fresh) {
    if (!old || !fresh) { location.reload(); return; }
    old.replaceWith(document.importNode(fresh, true));
  }
  // Wie ein Klick im Spiel: GET, oder POST/DELETE mit dem Sicherheitsschlüssel der Seite
  async function send(a) {
    const method = (a.getAttribute('data-method') || 'get').toLowerCase();
    const opt = { credentials: 'include' };
    if (method !== 'get') {
      const token = (document.querySelector('meta[name="csrf-token"]') || {}).content;
      if (!token) throw new Error('Sicherheitsschlüssel der Seite fehlt');
      opt.method = 'POST';
      opt.headers = { 'X-CSRF-Token': token };
      opt.body = new URLSearchParams({ _method: method, authenticity_token: token });
    }
    const r = await fetch(a.getAttribute('href'), opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
  }

  // In der Erfassungsphase, damit weder der Link noch das Skript des Spiels zuerst reagiert
  document.addEventListener('click', async (ev) => {
    if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    let a = null;
    const rule = active.find((r) => (a = ev.target.closest && ev.target.closest(r[2])));
    if (!rule) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (a.dataset.lsk) return;   // läuft schon
    if (rule[0] === 'aao') {
      const btn = (a.closest('.aao_btn_group') || a).querySelector('.aao, a, button');
      const name = String(btn && btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (!window.confirm('AAO ' + (name ? '„' + name + '“ ' : '') + 'wirklich löschen?')) return;
    }
    a.dataset.lsk = '1';
    a.style.opacity = '.4';
    try {
      await send(a);
      await rule[3](a);
    } catch (e) {
      a.title = 'Hat nicht geklappt: ' + e.message;
      a.style.outline = '2px solid #d9534f';
    }
    delete a.dataset.lsk;
    a.style.opacity = '';
  }, true);
})();
