// ==UserScript==
// @name         LSS Uhr
// @namespace    lss-uhr
// @version      0.1.1
// @description  Zeigt die Uhrzeit in der Leiste oben links neben dem Logo, auf Wunsch mit Datum und Sekunden.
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

  const logo = document.querySelector('.navbar-header .navbar-brand');
  if (!logo) return;
  const box = document.createElement('span');
  box.id = 'lss-uhr';
  box.className = 'navbar-text hidden-xs';   // auf dem Handy fehlt auch das Logo
  box.style.cssText = 'float:left;margin-left:0;font-variant-numeric:tabular-nums;white-space:nowrap';
  logo.after(box);
  // Schmales Fenster: erst das Datum weglassen, dann die Uhr, damit die Leiste einzeilig bleibt
  let room = 2;
  function fit() {
    box.style.display = '';
    const nav = document.querySelector('#navbar-main-collapse > .navbar-nav');
    for (room = 2; room > 0; room--) {
      draw();
      if (!nav || nav.getBoundingClientRect().top - logo.getBoundingClientRect().top < 25 || innerWidth < 768) return;
    }
    box.style.display = 'none';
  }
  const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: S.seconds ? '2-digit' : undefined });
  const day = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  function draw() {
    const now = new Date();
    box.textContent = (S.date && room > 1 ? day.format(now) + ' · ' : '') + time.format(now);
  }
  function tick() {
    draw();
    setTimeout(tick, 1000 - (Date.now() % 1000));   // genau zum Sekundenwechsel
  }
  fit();
  tick();
  addEventListener('resize', fit);
})();
