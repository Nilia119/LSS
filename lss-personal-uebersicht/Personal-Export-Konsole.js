// LSS: Aufbau der Wachenliste und einer Personal-Seite für Claude exportieren
// Benutzung: Leitstellenspiel öffnen (Hauptseite), F12 drücken, Reiter „Konsole“, alles hier einfügen, Enter.
// Es wird die Datei lss-personal-export.json heruntergeladen. Sie enthält die Felder der ersten Wachen aus
// /api/buildings und den Tabellenkopf plus 3 Zeilen der Personal-Seite von 2 Wachen. Keine Zugangsdaten.
// Es wird nur gelesen: niemand wird ausgewählt, keine Ausbildung gestartet.
(async () => {
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').slice(0, n);
  const out = { exportedAt: new Date().toISOString() };
  let list = [];
  try {
    const r = await fetch('/api/buildings', { credentials: 'include' });
    out.apiStatus = r.status;
    list = await r.json();
    out.buildingCount = Array.isArray(list) ? list.length : null;
    out.buildingKeys = list[0] ? Object.keys(list[0]) : [];
    out.buildingSamples = list.slice(0, 3).map((b) => { const c = Object.assign({}, b); delete c.extensions; return c; });
    out.typeCounts = list.reduce((m, b) => { m[b.building_type] = (m[b.building_type] || 0) + 1; return m; }, {});
  } catch (e) { out.apiError = e.message; }
  try {
    const r = await fetch('/api/vehicles', { credentials: 'include' });
    const vl = await r.json();
    out.vehicleCount = Array.isArray(vl) ? vl.length : null;
    out.vehicleKeys = vl[0] ? Object.keys(vl[0]) : [];
    out.vehicleSamples = vl.slice(0, 3);
  } catch (e) { out.vehicleError = e.message; }
  const withStaff = (list || []).filter((b) => b.personal_count > 0).slice(0, 2);
  out.pages = [];
  for (const b of withStaff) {
    try {
      const r = await fetch('/buildings/' + b.id + '/personals', { credentials: 'include' });
      const html = await r.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const t = doc.querySelector('#personal_table') || doc.querySelector('table');
      out.pages.push({
        building: b.id, type: b.building_type, status: r.status, personal_count: b.personal_count,
        tableId: t && t.id, tableClass: t && t.className,
        head: t ? clip((t.querySelector('thead') || {}).outerHTML, 1500) : null,
        rows: t ? Array.from(t.querySelectorAll('tbody tr')).slice(0, 3).map((tr) => clip(tr.outerHTML, 1200)) : [],
        rowCount: t ? t.querySelectorAll('tbody tr').length : 0,
        tables: doc.querySelectorAll('table').length,
        pagination: !!doc.querySelector('.pagination'),
      });
    } catch (e) { out.pages.push({ building: b.id, error: e.message }); }
  }
  // Schulen und Lehrgänge (für die Vorschläge)
  const school = (list || []).find((b) => [1, 3, 8, 10, 27].includes(b.building_type));
  out.ownSchool = school ? { id: school.id, type: school.building_type, keys: Object.keys(school), extensions: school.extensions, schoolings: school.schoolings } : null;
  try {
    const r = await fetch('/api/alliance_buildings', { credentials: 'include' });
    out.allianceStatus = r.status;
    const al = r.ok ? await r.json() : [];
    out.allianceCount = Array.isArray(al) ? al.length : null;
    const as = (al || []).find((b) => [1, 3, 8, 10, 27].includes(b.building_type));
    out.allianceSchool = as ? { keys: Object.keys(as), sample: as } : null;
  } catch (e) { out.allianceError = e.message; }
  try {
    const r = await fetch('/schoolings', { credentials: 'include' });
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    out.schoolings = { status: r.status, headings: Array.from(doc.querySelectorAll('h1,h2,h3,h4')).map((e) => clip(e.textContent, 80)),
      tables: Array.from(doc.querySelectorAll('table')).map((t) => ({ id: t.id, head: clip((t.querySelector('thead') || {}).outerHTML, 800),
        rows: Array.from(t.querySelectorAll('tbody tr')).slice(0, 3).map((tr) => clip(tr.outerHTML, 900)), rowCount: t.querySelectorAll('tbody tr').length })) };
  } catch (e) { out.schoolingsError = e.message; }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lss-personal-export.json'; a.click();
  console.log('Fertig: lss-personal-export.json heruntergeladen (' + out.buildingCount + ' Gebäude, ' + out.pages.length + ' Personal-Seiten geprüft).');
})();
