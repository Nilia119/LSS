// LSS: AAO + Beispiel-Einsatzfenster für Claude exportieren
// Benutzung: eingeloggt auf https://www.leitstellenspiel.de (Hauptseite) F12 drücken,
// Reiter „Konsole“, alles hier einfügen, Enter. Es wird die Datei lss-aao-export.json
// heruntergeladen. Sie enthält deine AAO und den Aufbau von bis zu 3 Einsatzfenstern,
// aber keine Zugangsdaten. Es wird nichts verändert und nichts alarmiert.
(async () => {
  const out = { exportedAt: new Date().toISOString(), aaos: null, missions: [] };
  try { out.aaos = await (await fetch('/api/v1/aaos')).json(); } catch (e) { out.aaos = 'Fehler: ' + e.message; }
  try {
    const t = await (await fetch('/aaos')).text();
    const d = new DOMParser().parseFromString(t, 'text/html');
    out.aaoPage = Array.from(d.querySelectorAll('.aao_btn_group, [id^="aao_category"], .nav-tabs a')).slice(0, 300).map((e) => e.outerHTML.replace(/\s+/g, ' ').slice(0, 600));
  } catch (e) { out.aaoPage = 'Fehler: ' + e.message; }
  const ids = Array.from(new Set(Array.from(document.querySelectorAll('[mission_id]')).map((e) => e.getAttribute('mission_id'))))
    .concat(Array.from(document.querySelectorAll('[id^="mission_"]')).map((e) => (e.id.match(/^mission_(\d+)$/) || [])[1]).filter(Boolean));
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id) || out.missions.length >= 3) continue;
    seen.add(id);
    try {
      const t = await (await fetch('/missions/' + id)).text();
      const d = new DOMParser().parseFromString(t, 'text/html');
      const pick = (sel, n) => Array.from(d.querySelectorAll(sel)).slice(0, n || 3).map((e) => e.outerHTML.replace(/\s+/g, ' ').slice(0, 1500));
      out.missions.push({
        help: pick('#mission_help', 1),
        title: pick('#missionH1', 1),
        generalInfo: pick('#mission_general_info', 1).map((s) => s.slice(0, 400)),
        aaoButtons: pick('a[id^="aao_"]', 4),
        aaoContainer: (d.querySelector('a[id^="aao_"]') || { parentElement: null }).parentElement ? Array.from({ length: 4 }).reduce((acc, _, i) => { const el = acc.el && acc.el.parentElement; if (el) acc.chain.push(el.tagName + '#' + el.id + '.' + el.className); acc.el = el; return acc; }, { el: d.querySelector('a[id^="aao_"]'), chain: [] }).chain : [],
        missing: pick('#missing_text', 1),
        patients: pick('.mission_patient, [id^="patient_"]', 2).map((s) => s.slice(0, 800)),
        driving: d.querySelectorAll('#mission_vehicle_driving tbody tr').length,
        atMission: d.querySelectorAll('#mission_vehicle_at_mission tbody tr').length,
        checkbox: pick('.vehicle_checkbox', 1),
        loadMore: pick('.missing_vehicles_load, [class*="load"]', 3),
        alarmBtn: pick('#mission_alarm_btn, #alarm_button, [id*="alarm"]', 3).map((s) => s.slice(0, 300)),
      });
    } catch (e) { out.missions.push({ id, error: e.message }); }
  }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lss-aao-export.json'; a.click();
  console.log('Fertig: lss-aao-export.json heruntergeladen (' + (Array.isArray(out.aaos) ? out.aaos.length : 0) + ' AAO, ' + out.missions.length + ' Einsatzfenster).');
})();
