// ==UserScript==
// @name         LSS Uhr
// @namespace    lss-uhr
// @version      0.1.0
// @description  Zeigt die Uhrzeit in der Leiste oben, auf Wunsch mit Datum und Sekunden.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssUhr.v1';
  const LSZ_OPTIONS = [
    { "k": "date", "t": "bool", "d": true, "l": "Datum anzeigen" },
    { "k": "seconds", "t": "bool", "d": true, "l": "Sekunden anzeigen" }
  ];
  if (window.__lssUhr || window.top !== window || location.pathname !== '/') return;
  window.__lssUhr = { kind: LSZ_KIND };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* Vorgaben gelten */ }

  const bar = document.querySelector('#navbar-main-collapse .navbar-nav, .navbar .navbar-nav');
  if (!bar) return;
  const li = document.createElement('li');
  li.id = 'lss-uhr';
  li.className = 'navbar-text';
  li.style.cssText = 'font-variant-numeric:tabular-nums;white-space:nowrap';
  bar.prepend(li);
  const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: S.seconds ? '2-digit' : undefined });
  const day = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  function tick() {
    const now = new Date();
    li.textContent = (S.date ? day.format(now) + ' · ' : '') + time.format(now);
    setTimeout(tick, 1000 - (Date.now() % 1000));   // genau zum Sekundenwechsel
  }
  tick();
})();
