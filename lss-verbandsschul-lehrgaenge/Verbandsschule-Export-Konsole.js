// LSS: Aufbau einer Schul-Seite (Verbandsschule UND eigene Schule) für Claude exportieren
// Benutzung: eine Verbandsschule öffnen (die Seite, auf der man einen Lehrgang startet),
// oben eine Ausbildung auswählen, F12 drücken, Reiter „Konsole“, alles hier einfügen, Enter.
// Danach dasselbe noch einmal auf einer EIGENEN Schule derselben Art.
// Es wird lss-schule-export-<id>.json heruntergeladen. Keine Zugangsdaten (das Formular-Token wird weggelassen).
// Es wird nur gelesen: niemand wird ausgewählt, kein Lehrgang gestartet.
(() => {
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').slice(0, n);
  const out = { exportedAt: new Date().toISOString(), page: location.pathname, title: clip(document.title, 120) };
  out.h1 = Array.from(document.querySelectorAll('h1,h2,h3,h4')).map((e) => clip(e.textContent, 100)).slice(0, 25);
  out.forms = Array.from(document.querySelectorAll('form')).map((f) => ({
    action: f.getAttribute('action'), method: f.getAttribute('method'), id: f.id, cls: f.className,
    fields: Array.from(f.elements).filter((e) => e.name && !/schooling_checkbox/.test(e.className) && e.name !== 'personal_ids[]')
      .map((e) => ({ tag: e.tagName, type: e.type, name: e.name, id: e.id,
        value: e.name === 'authenticity_token' ? '(weggelassen)' : clip(e.value, 60),
        options: e.tagName === 'SELECT' ? Array.from(e.options).slice(0, 40).map((o) => clip(o.value + ' = ' + o.textContent, 90)) : undefined,
        label: clip((e.closest('label') || e.closest('.form-group') || {}).textContent, 120) })),
    personalCheckboxes: f.querySelectorAll('input[name="personal_ids[]"], .schooling_checkbox').length,
    submits: Array.from(f.querySelectorAll('[type=submit],button')).map((b) => clip(b.outerHTML, 300)),
  }));
  const rooms = Array.from(document.querySelectorAll('select, input')).filter((e) => /room|raum/i.test((e.name || '') + (e.id || '')));
  out.roomFields = rooms.map((e) => clip(e.outerHTML, 1500));
  out.roomTexts = Array.from(document.querySelectorAll('label, p, div.alert, td, span')).filter((e) => e.children.length < 4 && /Klassenr|Räume|Raum/i.test(e.textContent)).slice(0, 15).map((e) => clip(e.outerHTML, 400));
  out.firstHeadings = Array.from(document.querySelectorAll('.personal-select-heading')).slice(0, 2).map((h) => clip(h.outerHTML, 1000));
  const p = document.querySelector('.panel .panel-body');
  out.firstPanelBody = p ? clip(p.innerHTML, 2500) : null;
  out.scripts = Array.from(document.querySelectorAll('script:not([src])')).map((s) => s.textContent).filter((t) => /room|education|schooling|personal/i.test(t)).map((t) => clip(t, 3000)).slice(0, 6);
  out.globals = ['globalEducationKey', 'schooling_disable', 'education_select_change'].reduce((o, k) => { o[k] = typeof window[k]; return o; }, {});
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lss-schule-export-' + (location.pathname.match(/\d+/) || ['x'])[0] + '.json'; a.click();
  console.log('Fertig: Export heruntergeladen (' + out.forms.length + ' Formulare, ' + out.roomFields.length + ' Raum-Felder).');
})();
