(() => {
  const sections = window.serviceSections;
  const suggestions = window.serviceSuggestions;
  const keys = Object.keys(sections);
  const rowKeys = keys.filter(key => sections[key][1] === 'rows');
  const dailyKeys = ['date', 'day', 'location', 'camera', 'version'];
  const presets = {
    simple: ['production','hours','locations','crew','cast','schedule','safety','contacts','notes'],
    standard: keys.filter(key => key !== 'extras'),
    complete: keys
  };
  const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
  const present = value => String(value ?? '').trim().length > 0;
  const copy = value => JSON.parse(JSON.stringify(value));
  const ordered = (saved, defaults) => [...new Set([...(Array.isArray(saved) ? saved : []), ...defaults])].filter(key => defaults.includes(key));
  const width = value => Math.max(1, Math.min(100, Number(value) || 10));
  const privateField = ([key,,type], section) => ['tel','email','private'].includes(type) || (section === 'locations' && ['contact','code'].includes(key));
  const emptyDay = () => ({ fields: {}, extra: {}, dates: {}, ...Object.fromEntries(rowKeys.map(key => [key, []])) });
  function normalizeDay(saved) {
    const day = emptyDay();
    for (const key of ['fields','extra','dates']) if (isObject(saved?.[key])) day[key] = saved[key];
    for (const key of rowKeys) if (Array.isArray(saved?.[key])) day[key] = saved[key].filter(isObject);
    return day;
  }
  function preferences() {
    return { order: [...keys], hidden: {}, columns: {}, orientation: 'portrait', hideEmpty: true, hidePrivate: false, showLogo: true, preset: 'complete' };
  }
  function normalizePrefs(saved, orientation) {
    const prefs = {...preferences(), ...(isObject(saved) ? saved : {})};
    prefs.order = ordered(prefs.order, keys);
    prefs.hidden = isObject(prefs.hidden) ? prefs.hidden : {};
    prefs.columns = isObject(prefs.columns) ? prefs.columns : {};
    prefs.orientation = (saved?.orientation || orientation) === 'landscape' ? 'landscape' : 'portrait';
    return prefs;
  }
  function minutes(value) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  }
  function interval(row) {
    const start = minutes(row.start), end = minutes(row.end);
    return start === null || end === null ? null : [start, end + (end < start ? 1440 : 0)];
  }
  function duration(row) {
    const time = interval(row);
    if (!time) return '';
    const elapsed = time[1] - time[0];
    return `${Math.floor(elapsed / 60)} h ${String(elapsed % 60).padStart(2, '0')}`;
  }
  function overlaps(rows) {
    const conflicts = [];
    rows.forEach((row, index) => {
      const first = interval(row);
      if (!first || first[0] === first[1]) return;
      rows.slice(index + 1).forEach((other, offset) => {
        const second = interval(other);
        if (!second || second[0] === second[1]) return;
        if ([-1440, 0, 1440].some(shift => first[0] < second[1] + shift && second[0] + shift < first[1])) {
          conflicts.push(`${index + 1} et ${index + offset + 2}`);
        }
      });
    });
    return conflicts;
  }
  const button = (label, action, data = '') => `<button type="button" class="button secondary" data-service-action="${action}" ${data}>${label}</button>`;
  function move(items, index, direction) {
    const next = index + direction;
    if (index >= 0 && next >= 0 && next < items.length) [items[index], items[next]] = [items[next], items[index]];
  }
  function setup(project, hooks) {
    const { esc, save, notify, print } = hooks;
    const legacy = project.service || {};
    const records = Array.isArray(legacy.days) ? legacy.days.filter(isObject).map(normalizeDay) : [];
    const service = project.service = {
      days: records.length ? records : [normalizeDay(legacy)],
      active: Math.max(0, Math.min(records.length - 1, Number.isInteger(legacy.active) ? legacy.active : 0)),
      prefs: normalizePrefs(legacy.prefs, legacy.orientation)
    };
    const prefs = () => service.prefs;
    const day = () => service.days[service.active];
    const editor = document.getElementById('serviceEditor');
    const tools = document.getElementById('serviceTools');
    const opened = new Set(['production','hours']);
    syncDates();
    function syncDates() {
      for (const key of dailyKeys) {
        if (!(key in day().dates)) day().dates[key] = service.days.length === 1 ? project.common[key] || '' : '';
        project.common[key] = day().dates[key];
      }
    }
    function readSettings() {
      for (const key of dailyKeys) day().dates[key] = project.common[key] || '';
      editor.querySelectorAll('[data-service-field^="production."]').forEach(input => {
        if (input !== document.activeElement) input.value = project.common[input.dataset.serviceField.split('.')[1]] || '';
      });
    }
    function colPrefs(key) {
      const allowed = sections[key][2].map(([id]) => id);
      const current = prefs().columns[key];
      if (!isObject(current)) return prefs().columns[key] = { order: allowed, hidden: {}, widths: {} };
      current.order = ordered(current.order, allowed);
      current.hidden = isObject(current.hidden) ? current.hidden : {};
      current.widths = isObject(current.widths) ? current.widths : {};
      return current;
    }
    function values(group) {
      return group === 'common' ? project.common : day()[group];
    }
    function checkbox(label, option, checked) {
      return `<label class="service-check"><input type="checkbox" data-service-option="${option}" ${checked ? 'checked' : ''}> ${label}</label>`;
    }
    function control([key,label,type = 'text'], val, binding) {
      const attr = `aria-label="${esc(label)}" ${binding}`;
      if (type === 'duration') return `<output aria-label="${label}" data-duration>${esc(val)}</output>`;
      if (type === 'textarea' || type === 'private') return `<textarea ${attr}>${esc(val)}</textarea>`;
      const inputType = suggestions[type] ? 'text' : type === 'time' && present(val) && minutes(val) === null ? 'text' : type;
      return `<input ${attr} type="${inputType}" ${suggestions[type] ? `list="service-list-${type}"` : ''} value="${esc(val)}">`;
    }
    function renderRows(key) {
      const [title,,defs] = sections[key];
      const body = day()[key].map((row, index) => {
        const rowAttr = `data-key="${key}" data-index="${index}"`;
        return `<tr>${defs.map(def => `<td>${control(def, def[2] === 'duration' ? duration(row) : row[def[0]], `data-service-row="${key}.${index}.${def[0]}"`)}</td>`).join('')}
          <td class="service-row-actions">${button('↑', 'rowUp', `${rowAttr} aria-label="Monter la ligne ${index + 1}"`)}
          ${button('↓', 'rowDown', `${rowAttr} aria-label="Descendre la ligne ${index + 1}"`)}
          ${button('Dupliquer', 'rowCopy', rowAttr)}${button('Supprimer', 'rowDelete', rowAttr)}</td></tr>`;
      }).join('');
      const columns = colPrefs(key);
      return `<div class="service-scroll"><table class="service-input-table" aria-label="${title}"><thead><tr>${defs.map(([,label]) => `<th scope="col">${label}</th>`).join('')}<th scope="col">Actions</th></tr></thead><tbody>${body}</tbody></table></div>
        <button type="button" class="add-button" data-service-action="rowAdd" data-key="${key}" aria-label="Ajouter une ligne – ${title}">＋</button>
        <details><summary>Colonnes du document</summary><div class="service-config">${columns.order.map(id => {
          const [,label] = defs.find(def => def[0] === id);
          const attrs = `data-key="${key}" data-column="${id}"`;
          return `<div>${checkbox(label, `column.${key}.${id}`, !columns.hidden[id])}
            <input type="number" min="1" max="100" data-service-option="width.${key}.${id}" value="${width(columns.widths[id])}" aria-label="Largeur relative – ${label}">
            ${button('↑', 'columnUp', `${attrs} aria-label="Monter la colonne ${label}"`)}${button('↓', 'columnDown', `${attrs} aria-label="Descendre la colonne ${label}"`)}</div>`;
        }).join('')}</div></details>`;
    }
    function renderEditor() {
      tools.innerHTML = `<div class="form-grid">
        <label>Journée<select data-service-option="active">${service.days.map((item,index) => `<option value="${index}" ${index === service.active ? 'selected' : ''}>Journée ${esc(item.dates.day || index + 1)}${item.dates.date ? ` · ${esc(item.dates.date)}` : ''}</option>`).join('')}</select></label>
        <label>Préréglage<select data-service-option="preset">${Object.entries({simple:'Simplifiée',standard:'Standard',complete:'Complète',custom:'Personnalisée'}).map(([key,label]) => `<option value="${key}" ${key === prefs().preset ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
        <label>Format d’impression<select data-service-option="orientation"><option value="portrait">A4 portrait</option><option value="landscape" ${prefs().orientation === 'landscape' ? 'selected' : ''}>A4 paysage</option></select></label></div>
        <div class="form-actions">${button('Nouvelle journée','newDay')}${button('Dupliquer la journée','duplicateDay')}${button('Supprimer la journée','deleteDay')}${button('Sauvegarder','save')}${button('Exporter un projet','export')}${button('Importer un projet','import')}${button('Réinitialiser','reset')}</div>
        <div class="form-actions">${button('Tout sélectionner','all')}${button('Tout désélectionner','none')}${button('Configuration par défaut','default')}${button('Imprimer','print')}${button('Enregistrer en PDF','pdf')}${button('Feuille vierge simple','blankSimple')}</div>
        <div class="form-actions">${checkbox('Afficher le logo','showLogo',prefs().showLogo)}${checkbox('Masquer les éléments vides','hideEmpty',prefs().hideEmpty)}${checkbox('Masquer les coordonnées personnelles','hidePrivate',prefs().hidePrivate)}</div>
        <p id="serviceWarnings" class="muted" role="status"></p>`;
      editor.innerHTML = prefs().order.map(key => {
        const [title, group, defs] = sections[key];
        const attrs = `data-key="${key}"`;
        const content = group === 'rows' ? renderRows(key) : `<div class="form-grid">${defs.map(def => `<label>${def[1]}${control(def, values(group)[def[0]], `data-service-field="${key}.${def[0]}"`)}</label>`).join('')}
          ${key === 'production' ? '<label>Logo de production<input type="file" data-service-logo accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/x-icon,image/avif"></label>' : ''}</div>`;
        return `<section class="form-panel service-panel"><div class="table-heading">${checkbox(title, `section.${key}`, !prefs().hidden[key])}<div>${button('↑','sectionUp',`${attrs} aria-label="Monter – ${title}"`)}${button('↓','sectionDown',`${attrs} aria-label="Descendre – ${title}"`)}</div></div>
          <details data-service-panel="${key}" ${opened.has(key) ? 'open' : ''}><summary>Modifier les informations</summary>${content}</details></section>`;
      }).join('') + Object.entries(suggestions).map(([id,items]) => `<datalist id="service-list-${id}">${items.map(item => `<option value="${item}"></option>`).join('')}</datalist>`).join('');
    }
    editor.addEventListener('toggle', event => {
      const key = event.target.dataset.servicePanel;
      if (key) event.target.open ? opened.add(key) : opened.delete(key);
    }, true);
    function visibleDefs(defs, key) {
      return defs.filter(def => !prefs().hidePrivate || !privateField(def,key));
    }
    function printSection(key) {
      const [title, group, defs] = sections[key];
      if (prefs().hidden[key]) return '';
      const fields = visibleDefs(defs,key);
      const heading = `<h2>${title}</h2>`;
      if (group !== 'rows') {
        const logo = key === 'production' && prefs().showLogo && hooks.logo()
          ? `<div class="doc-logo"><img src="${esc(hooks.logo())}" alt="Logo de production"></div>` : '';
        const content = fields.filter(([id]) => !prefs().hideEmpty || present(values(group)[id]))
          .map(([id,label]) => `<div><b>${label}</b> ${esc(values(group)[id])}</div>`).join('');
        return content || logo ? `${heading}${logo}<div class="doc-meta service-doc-meta">${content}</div>` : '';
      }
      const columns = colPrefs(key);
      const rowValue = (row,id) => id === 'duration' ? duration(row) : row[id];
      const visible = columns.order.map(id => fields.find(def => def[0] === id)).filter(def => def && !columns.hidden[def[0]]);
      const populated = visible.filter(([id]) => !prefs().hideEmpty || day()[key].some(row => present(rowValue(row,id))));
      const rows = day()[key].filter(row => !prefs().hideEmpty || populated.some(([id]) => present(rowValue(row,id))));
      if (!populated.length || (!rows.length && prefs().hideEmpty)) return '';
      const total = populated.reduce((sum,[id]) => sum + width(columns.widths[id]), 0);
      return `${heading}<table class="service-doc-table"><colgroup>${populated.map(([id]) => `<col style="width:${width(columns.widths[id]) / total * 100}%">`).join('')}</colgroup>
        <thead><tr>${populated.map(([,label]) => `<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(row => `<tr>${populated.map(([id]) => `<td>${printableCell(id,rowValue(row,id))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    function printableCell(id, value) {
      const text = esc(value);
      if (id === 'maps' && /^https?:\/\//i.test(value || '')) return `<a href="${text}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      return text;
    }
    function documentMarkup() {
      return `<div class="service-document"><h1>FEUILLE DE SERVICE</h1>${prefs().order.map(printSection).join('')}</div>`;
    }
    function blankServiceMarkup() {
      const line = (label, height = 10) => `<div style="min-height:${height}mm;border-bottom:1px solid #999"><b>${label}</b></div>`;
      const table = (labels, count) => `<table>
        <thead><tr>${labels.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody>${Array.from({length: count}, () => `<tr>${labels.map(() => '<td style="height:8mm">&nbsp;</td>').join('')}</tr>`).join('')}</tbody>
      </table>`;

      return `<div class="service-document">
        <h1>FEUILLE DE SERVICE</h1>
        <div class="doc-meta">
          ${line('Production / Projet')}${line('Date')}${line('Journée n°')}
          ${line('Lieu et adresse')}${line('Convocation générale')}${line('Contact et téléphone')}
        </div>
        <h2>Programme de la journée</h2>
        ${table(['Horaire', 'Activité / Scène', 'Lieu', 'Observations'], 6)}
        <h2>Équipe et comédiens</h2>
        ${table(['Nom et prénom', 'Fonction / Rôle', 'Convocation'], 5)}
        <h2>Consignes et notes</h2>
        ${line('', 9)}${line('', 9)}${line('', 9)}
      </div>`;
    }
    function refresh() {
      const preview = document.getElementById('servicePreview');
      preview.dataset.orientation = prefs().orientation;
      preview.innerHTML = documentMarkup();
      const warnings = [];
      const conflicts = overlaps(day().schedule);
      if (conflicts.length) warnings.push(`Chevauchements horaires, lignes ${conflicts.join(' · ')}.`);
      const limit = prefs().orientation === 'landscape' ? 12 : 8;
      const wide = [...preview.querySelectorAll('table')].some(table => {
        const columns = [...table.querySelectorAll('col')];
        return columns.length > limit || columns.some(col => parseFloat(col.style.width) < (prefs().orientation === 'landscape' ? 4 : 6));
      });
      if (wide) warnings.push('Certaines colonnes risquent d’être difficiles à lire. Ajustez leur largeur, leur nombre ou le format de page.');
      document.getElementById('serviceWarnings').textContent = warnings.join(' ');
      editor.querySelectorAll('[data-duration]').forEach((output,index) => { output.textContent = duration(day().schedule[index]); });
    }
    function rerender() {
      renderEditor();
      hooks.syncSettings();
      save();
    }
    function changeDay(action) {
      if (action === 'deleteDay') {
        if (service.days.length === 1) return notify('Conservez au moins une journée.');
        if (!confirm('Supprimer cette journée de tournage ?')) return;
        service.days.splice(service.active, 1);
        service.active = Math.min(service.active, service.days.length - 1);
      } else {
        const next = action === 'duplicateDay' ? copy(day()) : emptyDay();
        if (action === 'newDay') {
          next.crew = copy(day().crew);
          next.cast = copy(day().cast);
        }
        next.dates.day = String(Math.max(...service.days.map(item => Number(item.dates.day) || 0), service.days.length) + 1);
        service.days.push(next);
        service.active = service.days.length - 1;
      }
      syncDates();
      rerender();
    }
    function handleAction(event) {
      const target = event.target.closest('[data-service-action]');
      if (!target) return;
      const {serviceAction: action, key, index, column} = target.dataset;
      if (['newDay','duplicateDay','deleteDay'].includes(action)) return changeDay(action);
      if (action === 'blankSimple') return hooks.printBlank(blankServiceMarkup());
      if (['print','pdf'].includes(action)) return print(documentMarkup(), prefs().orientation);
      if (['import','export','reset'].includes(action)) return hooks[action]();
      if (action === 'save') return notify(save() ? 'Projet sauvegardé.' : 'La sauvegarde locale a échoué. Vous pouvez exporter le projet.');
      if (action === 'default') {
        if (!confirm('Rétablir la configuration d’impression par défaut ?')) return;
        service.prefs = preferences();
      }
      if (action === 'all' || action === 'none') {
        prefs().hidden = Object.fromEntries(keys.map(id => [id, action === 'none']));
        for (const id of rowKeys) colPrefs(id).hidden = Object.fromEntries(sections[id][2].map(([field]) => [field, action === 'none']));
        prefs().preset = 'custom';
      }
      if (action.startsWith('row')) {
        const rows = day()[key], i = Number(index);
        if (action === 'rowAdd') { opened.add(key); rows.push({}); }
        if (action === 'rowCopy') rows.splice(i + 1, 0, copy(rows[i]));
        if (action === 'rowDelete') {
          if (!confirm('Supprimer cette ligne ?')) return;
          rows.splice(i, 1);
        }
        if (action === 'rowUp' || action === 'rowDown') move(rows,i,action === 'rowUp' ? -1 : 1);
      }
      if (action.startsWith('section')) move(prefs().order,prefs().order.indexOf(key),action === 'sectionUp' ? -1 : 1);
      if (action.startsWith('column')) {
        const order = colPrefs(key).order;
        move(order,order.indexOf(column),action === 'columnUp' ? -1 : 1);
      }
      const openConfigs = [...editor.querySelectorAll('[data-service-panel]')].filter(panel => panel.querySelector('.service-config')?.parentElement.open).map(panel => panel.dataset.servicePanel);
      rerender();
      for (const id of openConfigs) {
        const config = editor.querySelector(`[data-service-panel="${id}"] .service-config`);
        if (config) config.parentElement.open = true;
      }
    }
    function handleInput(event) {
      const el = event.target;
      if (el.dataset.serviceField) {
        const [section,key] = el.dataset.serviceField.split('.');
        values(sections[section][1])[key] = el.value;
        if (section === 'production') {
          if (dailyKeys.includes(key)) {
            day().dates[key] = el.value;
            const option = tools.querySelector('[data-service-option="active"]').options[service.active];
            option.textContent = `Journée ${day().dates.day || service.active + 1}${day().dates.date ? ` · ${day().dates.date}` : ''}`;
          }
          if (key === 'script') project.script.script = el.value;
          hooks.syncSettings();
        }
        save();
      }
      if (el.dataset.serviceRow) {
        const [key,index,field] = el.dataset.serviceRow.split('.');
        day()[key][index][field] = el.value;
        save();
      }
    }
    function handleOption(event) {
      const el = event.target;
      if (el.matches('[data-service-logo]')) return hooks.loadLogo(el.files[0]);
      if (!el.dataset.serviceOption) return;
      const [option,key,id] = el.dataset.serviceOption.split('.');
      if (option === 'active') {
        service.active = Number(el.value);
        syncDates();
        return rerender();
      }
      if (option === 'preset') {
        prefs().preset = el.value;
        if (presets[el.value]) {
          prefs().hidden = Object.fromEntries(keys.map(section => [section,!presets[el.value].includes(section)]));
          prefs().columns = {};
        }
        return rerender();
      }
      if (option === 'section') prefs().hidden[key] = !el.checked;
      if (option === 'column') colPrefs(key).hidden[id] = !el.checked;
      if (option === 'width') el.value = colPrefs(key).widths[id] = width(el.value);
      if (option === 'orientation') prefs().orientation = el.value;
      if (['hideEmpty','hidePrivate','showLogo'].includes(option)) prefs()[option] = el.checked;
      if (['section','column','width'].includes(option)) {
        prefs().preset = 'custom';
        tools.querySelector('[data-service-option="preset"]').value = 'custom';
      }
      save();
    }
    for (const root of [tools, editor]) {
      root.addEventListener('click',handleAction);
      root.addEventListener('input',handleInput);
      root.addEventListener('change',handleOption);
    }
    renderEditor();
    function transfer() {
      const place = day().locations.find(row => present(row.name) || present(row.set) || present(row.address));
      return {...project.common, location: project.common.location || place?.name || place?.set || place?.address || day().fields.address || '',
        camera: project.common.camera || day().equipment.find(row => row.category === 'Caméras' && present(row.name))?.name || project.script.camera || '',
        script: project.common.script ?? project.script.script};
    }
    return { refresh, readSettings, transfer, print: () => print(documentMarkup(), prefs().orientation) };
  }
  window.setupService = setup;
})();
