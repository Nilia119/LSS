// LSS: Aufbau der Ausbildungsseite einer Schule für Claude exportieren
// Benutzung: eine Schule öffnen (eigene oder Verband) und oben eine Ausbildung auswählen,
// ODER die Seite eines Verbands-Lehrgangs öffnen, dem du Personal zuweisen willst (/schoolings/…).
// F12 drücken, Reiter „Konsole“, alles hier einfügen, Enter.
// Es wird die Datei lss-ausbildung-export.json heruntergeladen. Sie enthält die Ausbildungs-Auswahl,
// die ersten Wachen-Köpfe und die Antwort des Spiels auf die Zähl-Abfrage für 2 Wachen. Keine Zugangsdaten.
// Es wird nur gelesen: niemand wird ausgewählt, keine Ausbildung gestartet.
(async () => {
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').slice(0, n);
  const out = { exportedAt: new Date().toISOString(), page: location.pathname };
  const form = document.querySelector('form[action$="/education"]');
  out.hasForm = !!form;
  out.formAction = form && form.getAttribute('action');
  const sel = document.querySelector('#education_select, [name="education_select"]');
  out.eduField = sel ? { tag: sel.tagName, type: sel.type, id: sel.id, html: clip(sel.outerHTML, 1500) } : null;
  const checked = document.querySelector('select[name="education_select"], input[name="education_select"]:checked');
  out.eduValue = checked ? checked.value : null;
  out.eduRadios = Array.from(document.querySelectorAll('input[name="education_select"]')).slice(0, 4).map((e) => clip((e.closest('label') || e.parentElement).outerHTML, 400));
  let gk = null; try { gk = typeof globalEducationKey !== 'undefined' ? globalEducationKey : null; } catch (e) { gk = null; }
  out.globalEducationKey = gk;
  out.titles = Array.from(document.querySelectorAll('h1,h2,h3,h4,.breadcrumb,dl')).map((e) => clip(e.textContent, 200)).slice(0, 20);
  out.buildingLinks = Array.from(document.querySelectorAll('a[href^="/buildings/"]')).filter((a) => !a.closest('.panel')).slice(0, 6).map((a) => clip(a.outerHTML, 200));
  out.scripts = Array.from(document.querySelectorAll('script:not([src])')).map((s) => s.textContent).filter((t) => /education|schooling/i.test(t)).map((t) => clip(t, 1500)).slice(0, 4);
  out.filterStatus = clip((document.querySelector('#lwf-panel .lwf-status') || {}).textContent, 400);
  out.headingsAboveAccordion = Array.from(document.querySelectorAll('h3')).map((e) => clip(e.textContent, 80));
  const acc = document.getElementById('accordion');
  out.accordion = acc ? { panels: acc.querySelectorAll(':scope > .panel').length } : null;
  const heads = Array.from(document.querySelectorAll('.personal-select-heading'));
  out.headingCount = heads.length;
  out.headings = heads.slice(0, 4).map((h) => clip(h.outerHTML, 1200));
  out.headingsWithCounts = heads.filter((h) => /ausgebildet|Ausbildung/i.test(h.textContent)).slice(0, 3).map((h) => clip(h.outerHTML, 1200));
  const schoolId = (location.pathname.match(/^\/buildings\/(\d+)/) || [])[1];
  const eduId = out.eduValue && out.eduValue.split(':')[1];
  out.checks = [];
  if (schoolId && eduId) {
    for (const h of heads.slice(0, 2)) {
      const bid = h.getAttribute('building_id');
      try {
        const r = await fetch('/buildings/' + schoolId + '/schoolingEducationCheck?education=' + eduId + '&only_building_id=' + bid);
        out.checks.push({ building: bid, status: r.status, body: clip(await r.text(), 1500) });
      } catch (e) { out.checks.push({ building: bid, error: e.message }); }
    }
  }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lss-ausbildung-export.json'; a.click();
  console.log('Fertig: lss-ausbildung-export.json heruntergeladen (' + out.headingCount + ' Wachen gefunden).' + (eduId ? '' : ' Tipp: wähle vorher oben eine Ausbildung aus und starte es dann noch einmal.'));
})();
