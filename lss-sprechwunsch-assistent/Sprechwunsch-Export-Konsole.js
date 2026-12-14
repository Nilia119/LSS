// LSS: Aufbau eines Sprechwunsch-Fensters für Claude exportieren
// Benutzung: eingeloggt auf https://www.leitstellenspiel.de F12 drücken, Reiter „Konsole“,
// alles hier einfügen, Enter. Es wird die Datei lss-sprechwunsch-export.json heruntergeladen.
// Sie enthält den Aufbau von bis zu 2 Fahrzeugfenstern mit Sprechwunsch (Status 5):
// Tabellenköpfe und einige Krankenhaus-Zeilen. Keine Zugangsdaten.
// Es wird nur gelesen: nichts wird angefahren, nichts verändert.
(async () => {
  const out = { exportedAt: new Date().toISOString(), page: location.pathname, vehicles: [] };
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').slice(0, n);
  const grab = (d, id) => {
    const r = { id };
    r.title = clip((d.querySelector('h1') || {}).outerHTML, 600);
    r.alerts = Array.from(d.querySelectorAll('.alert')).slice(0, 6).map((e) => clip(e.outerHTML, 700));
    r.patientInfo = Array.from(d.querySelectorAll('[class*="patient"], [id*="patient"]')).slice(0, 6).map((e) => clip(e.outerHTML, 900));
    r.headings = Array.from(d.querySelectorAll('h2,h3,h4,h5')).slice(0, 20).map((e) => clip(e.textContent, 120));
    r.tables = Array.from(d.querySelectorAll('table')).filter((t) => t.querySelector('a[href*="/patient/"]') || /hospital|station/i.test(t.id)).map((t) => ({
      id: t.id, cls: t.className,
      head: clip((t.querySelector('thead') || {}).outerHTML, 2000),
      rows: Array.from(t.querySelectorAll('tbody tr')).slice(0, 4).map((tr) => clip(tr.outerHTML, 2500)),
      rowCount: t.querySelectorAll('tbody tr').length,
    }));
    r.otherLinks = Array.from(d.querySelectorAll('a[href*="/patient/"], a[href*="/gefangener/"]')).slice(0, 3).map((a) => clip(a.outerHTML, 300));
    return r;
  };
  if (/^\/vehicles\/\d+/.test(location.pathname)) out.vehicles.push(grab(document, location.pathname));
  try {
    const list = await (await fetch('/api/vehicles')).json();
    const talk = (Array.isArray(list) ? list : []).filter((v) => v.fms_real === 5 || v.fms_show === 5).slice(0, 2);
    out.talkCount = talk.length;
    for (const v of talk) {
      const d = new DOMParser().parseFromString(await (await fetch('/vehicles/' + v.id)).text(), 'text/html');
      const g = grab(d, v.id); g.typeId = v.vehicle_type; out.vehicles.push(g);
    }
  } catch (e) { out.error = e.message; }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lss-sprechwunsch-export.json'; a.click();
  console.log('Fertig: lss-sprechwunsch-export.json heruntergeladen (' + out.vehicles.length + ' Fahrzeugfenster).' + (out.vehicles.length ? '' : ' Tipp: warte, bis ein RTW einen Sprechwunsch hat, und starte es dann noch einmal.'));
})();
