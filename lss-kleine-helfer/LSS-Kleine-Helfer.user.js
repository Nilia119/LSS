// ==UserScript==
// @name         LSS Kleine Helfer
// @namespace    lss-kleine-helfer
// @version      0.2.0
// @description  Merkt sich beim Bauen den zuletzt gebauten Gebäudetyp und die Leitstelle und wählt beides beim nächsten Mal vor. Blendet Coins-Knöpfe aus, wo es auch mit Credits geht.
// @include      https://www.leitstellenspiel.de/*
// @include      https://leitstellenspiel.de/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  const LSZ_KIND = 'erweiterung';
  const STORE_KEY = 'lssKleineHelfer.v1';
  const LSZ_OPTIONS = [
    { "k": "type", "t": "bool", "d": true, "l": "Zuletzt gebauten Gebäudetyp vorwählen", "s": "Neues Gebäude bauen" },
    { "k": "dispatch", "t": "bool", "d": true, "l": "Zuletzt gewählte Leitstelle vorwählen" },
    { "k": "noCoins", "t": "bool", "d": true, "l": "Coins-Knöpfe ausblenden, wo es auch mit Credits geht", "s": "Kaufen und Bauen" }
  ];
  if (window.__lssKleineHelfer) return;
  window.__lssKleineHelfer = { kind: LSZ_KIND };
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } };
  const S = {};
  LSZ_OPTIONS.forEach((o) => { S[o.k] = o.d; });
  Object.assign(S, load());

  // Nur ausblenden, nichts entfernen: Die Skripte des Spiels finden ihre Knöpfe weiterhin
  if (S.noCoins) {
    const style = document.createElement('style');
    style.textContent = `.payments:has(.pay.credits) .pay.coins, a[href*="/small_expand_with_coins"], a[href*="/extension/coins/"],
      a[href*="/building_complex_bases"][href*="pay_with=coins"], a[href*="/building_specializations"][href*="pay_with=coins"],
      .building-price-button-group .coins_activate { display: none !important; }`;
    document.head.append(style);
    document.querySelectorAll('.vehicle_type .hint').forEach((p) => {
      if (/Coins oder/.test(p.textContent)) p.textContent = p.textContent.replace(/[\d.]+\s*Coins oder\s*/, '');
    });
  }

  const home = window.top === window && location.pathname === '/' && document.getElementById('buildings');
  if (!home) return;

  const FIELDS = [['type', 'building_building_type', 'lastType'], ['dispatch', 'building_leitstelle_building_id', 'lastDispatch']];
  const seen = new WeakSet();
  function prepare() {
    const form = document.getElementById('new_building');
    if (!form || seen.has(form)) return;
    seen.add(form);
    FIELDS.forEach(([opt, id, key]) => {
      const sel = document.getElementById(id);
      if (!sel || !S[opt] || !S[key] || ![...sel.options].some((o) => o.value === S[key])) return;
      sel.value = S[key];
      // Das Spiel hört über jQuery zu und zeigt dann Preis und Bauknöpfe des Typs
      if (window.jQuery) window.jQuery(sel).trigger('change'); else sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    form.addEventListener('submit', () => {
      const saved = load();
      FIELDS.forEach(([, id, key]) => { const sel = document.getElementById(id); if (sel && sel.value) S[key] = saved[key] = sel.value; });
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    }, true);
  }
  // Das Formular lädt das Spiel erst beim Klick auf „Neues Gebäude bauen“ nach. Kurz warten, bis seine Skripte gelaufen sind.
  new MutationObserver(() => { if (document.getElementById('new_building')) setTimeout(prepare, 50); }).observe(home, { childList: true, subtree: true });
})();
