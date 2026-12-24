// ==UserScript==
// @name         LSS Sicherung
// @namespace    lss-sicherung
// @version      1.0.0
// @description  Bewahrt eine Kopie aller Daten der Skriptzentrale (Einstellungen, Regeln, gesammelte Zahlen, Statistik) im Speicher von Tampermonkey auf, damit sie das Löschen von Cookies und Websitedaten übersteht.
// @include      https://www.leitstellenspiel.de/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @run-at       document-start
// @noframes
// @updateURL    https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js
// @downloadURL  https://raw.githubusercontent.com/Nilia119/LSS/main/lss-skriptzentrale/sicherung/LSS-Sicherung.user.js
// ==/UserScript==
/*
 * Warum ein eigenes Skript? Der Speicher von Tampermonkey braucht @grant-Rechte. Damit laufen
 * Skripte in einer abgeschotteten Umgebung, in der die Module der Skriptzentrale nicht mehr
 * richtig auf das Spiel zugreifen könnten. Deshalb liegt nur dieser kleine Speicher hier.
 * Was gesichert und wiederhergestellt wird, entscheiden die Skriptzentrale und das Statistik-Modul.
 */
(function () {
  'use strict';
  const KEY = /^(browser|statistik):[\w.:-]{1,80}$/;
  document.addEventListener('lss-sicherung:frage', (e) => {
    let q;
    try { q = JSON.parse(e.detail); } catch (err) { return; }
    const a = { id: q.id, ok: true };
    try {
      if (q.op === 'ping') a.value = '1';
      else if (!KEY.test(q.key)) throw new Error('Unbekannter Schlüssel');
      else if (q.op === 'clear') GM_listValues().filter((k) => k.startsWith(q.key.split(':')[0] + ':')).forEach((k) => GM_deleteValue(k));
      else if (q.op === 'get') a.value = GM_getValue(q.key, null);
      else if (q.op === 'set' && typeof q.value === 'string') GM_setValue(q.key, q.value);
      else throw new Error('Unbekannte Anfrage');
    } catch (err) { a.ok = false; a.error = String((err && err.message) || err); }
    document.dispatchEvent(new CustomEvent('lss-sicherung:antwort', { detail: JSON.stringify(a) }));
  });
})();
