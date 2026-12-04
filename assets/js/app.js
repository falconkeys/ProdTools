(() => {
  const storageKey = 'falconKeysProductionTools.v1';
  const commonDefinitions = [
    ['title', 'Titre du film'], ['company', 'Société de production'], ['producer', 'Producteur'],
    ['director', 'Réalisateur'], ['dp', 'Directeur de la photographie'], ['date', 'Date de tournage', 'date'], ['day', 'Journée de tournage'],
    ['daysTotal', 'Nombre total de journées'], ['location', 'Lieu de tournage'], ['camera', 'Caméra'],
    ['logoName', 'Nom du logo (fichier facultatif)']
  ];
  const scriptDefinitions = [['script', 'Scripte'], ['camera', 'Caméra']];
  const columnDefinitions = [
    ['sequence', 'Séquence'], ['shot', 'Plan'], ['take', 'Prise'], ['timecode', 'Timecode'], ['duration', 'Durée'],
    ['camera', 'Caméra'], ['lens', 'Optique'], ['size', 'Valeur de plan'], ['quality', 'Qualité'],
    ['selected', 'Prise retenue'], ['continuity', 'Raccords'], ['notes', 'Observations']
  ];
  let state = loadState();
  let toastTimer;
  let service;
  let scriptTransfer;
  let previousView = 'home';
  function blankState() { return { common: {}, script: { script: '', camera: '', rows: 12, orientation: 'portrait', columns: columnDefinitions.map(c => c[0]), widths: Object.fromEntries(columnDefinitions.map(c => [c[0], 100 / columnDefinitions.length])) }, service: { fields: {}, extra: {}, orientation: 'portrait', crew: [], cast: [], schedule: [] } }; }
  function record(value) { return value && typeof value === 'object' && !Array.isArray(value); }
  function normalize(data) {
    const defaults = blankState();
    const common = record(data?.common) ? data.common : {};
    const script = { ...defaults.script, ...(record(data?.script) ? data.script : {}) };
    if (!Array.isArray(script.columns)) script.columns = defaults.script.columns;
    script.columns = [...new Set(script.columns)].filter(key => typeof key === 'string');
    script.rows = Math.max(1, Math.min(100, Math.floor(Number(script.rows)) || 12));
    script.orientation = script.orientation === 'landscape' ? 'landscape' : 'portrait';
    return { common, script, service: record(data?.service) ? data.service : defaults.service };
  }
  function loadState() {
    try { return normalize(JSON.parse(localStorage.getItem(storageKey) || '{}')); }
    catch { return blankState(); }
  }
  function saveState() {
    let saved = false;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); saved = true; }
    catch { /* Keep the current project available for JSON export. */ }
    document.getElementById('headerProject').textContent = state.common.title || 'Nouveau projet';
    refreshPreviews();
    return saved;
  }
  function logoData(common = state.common) {
    return /^data:image\/(png|jpeg|webp|gif|bmp|x-icon|avif);base64,[a-z0-9+/=]+$/i.test(common.logoData || '') ? common.logoData : '';
  }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function inputMarkup(key, label, type = 'text', value = '') { return `<label>${esc(label)}${type === 'textarea' ? `<textarea data-key="${key}">${esc(value)}</textarea>` : `<input data-key="${key}" type="${type}" value="${esc(value)}">`}</label>`; }
  function populateFields(targetId, definitions, values, group) {
    const target = document.getElementById(targetId);
    target.innerHTML = definitions.map(([key,label,type]) => inputMarkup(`${group}.${key}`, label, type || 'text', values[key])).join('');
  }
  populateFields('commonFields', commonDefinitions, state.common, 'common');
  populateFields('scriptFields', scriptDefinitions, state.script, 'script');
  document.getElementById('scriptRows').value = state.script.rows || 12;
  document.getElementById('scriptOrientation').value = state.script.orientation || 'portrait';
  function renderColumns() {
    document.getElementById('columnOptions').innerHTML = columnDefinitions.map(([key,label]) => {
      const idx = state.script.columns.indexOf(key);
      return `<label class="column-option"><input type="checkbox" data-column="${key}" ${idx >= 0 ? 'checked' : ''}>${label}${idx >= 0 ? `<input class="column-width" type="number" min="3" max="100" step="1" aria-label="Largeur ${label} en pourcentage" data-width="${key}" value="${state.script.widths?.[key] || 100}"><button type="button" data-move="${key}" data-direction="up" aria-label="Monter">↑</button><button type="button" data-move="${key}" data-direction="down" aria-label="Descendre">↓</button>` : ''}</label>`;
    }).join('');
  }
  renderColumns();
  function showToast(message) { const el = document.getElementById('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200); }
  function go(id) { document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === id)); document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === id)); window.scrollTo(0,0); }
  document.addEventListener('click', event => {
    const nav = event.target.closest('[data-view]'); if (nav) { event.preventDefault(); history.replaceState(null, '', '#' + nav.dataset.view); go(nav.dataset.view); }
    const move = event.target.closest('[data-move]'); if (move) { const cols = state.script.columns, i = cols.indexOf(move.dataset.move), j = move.dataset.direction === 'up' ? i-1 : i+1; if (j >= 0 && j < cols.length) [cols[i],cols[j]] = [cols[j],cols[i]]; renderColumns(); saveState(); }
  });
  document.addEventListener('input', event => {
    const el = event.target;
    if (el.dataset.key) {
      const [group,key] = el.dataset.key.split('.');
      state[group][key] = el.value;
      if (group === 'common') service.readSettings();
      if (group === 'script' && scriptTransfer) scriptTransfer[key] = el.value;
      saveState();
    }
    if (el.id==='scriptRows') { state.script.rows=Math.max(1,Math.min(100,Number(el.value)||1)); saveState(); }
    if (el.id==='scriptOrientation') { state.script.orientation=el.value; saveState(); }
  });
  document.addEventListener('input', event => { const el=event.target; if(el.dataset.width){state.script.widths=state.script.widths||{};state.script.widths[el.dataset.width]=Math.max(3,Math.min(100,Number(el.value)||8));saveState();} });
  document.addEventListener('change', event => { const el=event.target; if(el.dataset.column) { if(el.checked && !state.script.columns.includes(el.dataset.column)) state.script.columns.push(el.dataset.column); if(!el.checked) state.script.columns=state.script.columns.filter(c=>c!==el.dataset.column); renderColumns(); saveState(); } });
  function scriptDocument() {
    const selected = state.script.columns.map(key => columnDefinitions.find(c => c[0] === key)).filter(Boolean);
    const meta = scriptTransfer || { ...state.common, script: state.common.script ?? state.script.script, camera: state.script.camera || state.common.camera };
    const fields = commonDefinitions.filter(([key]) => key !== 'logoName').concat([scriptDefinitions[0]]);
    const logo = logoData(meta) ? `<div class="doc-logo"><img src="${esc(logoData(meta))}" alt="Logo de production"></div>` : '';
    const header = `<h1>FEUILLE DE SCRIPTE</h1><div class="doc-meta">${logo}${fields.filter(([key]) => meta[key]).map(([key,label]) => `<div><b>${esc(label)}</b> ${esc(meta[key])}</div>`).join('')}</div>`;
    const rows = Array.from({length:state.script.rows||12},()=>`<tr>${selected.map(()=>'<td class="empty-cell">&nbsp;</td>').join('')}</tr>`).join('');
    const colgroup = selected.map(([key]) => `<col style="width:${Math.max(3,Math.min(100,Number(state.script.widths?.[key]||8)))}%">`).join('');
    return `${header}<table><colgroup>${colgroup}</colgroup><thead><tr>${selected.map(([,label])=>`<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function refreshPreviews() {
    document.getElementById('scriptPreview').innerHTML = scriptDocument();
    service?.refresh();
  }
  function printDoc(html, orientation = 'portrait', documentName = 'Document de tournage', projectTitle = state.common.title) {
    document.getElementById('printDocument').innerHTML = html;
    const title = (projectTitle || '').replace(/[^\p{L}\p{N} -]+/gu, '').trim();
    document.title = projectTitle === null ? documentName : `${title || 'Production'} - ${documentName}`;
    let style = document.getElementById('dynamicPrintStyle');
    if (!style) {
      style = document.createElement('style');
      style.id = 'dynamicPrintStyle';
      document.head.append(style);
    }
    style.textContent = `@media print {
      @page {
        size: A4 ${orientation};
        margin: 12mm 12mm 16mm;
        @bottom-right { content: counter(page) " / " counter(pages); font: 8pt Arial; color: #555; }
      }
    }`;
    previousView = document.querySelector('.view.active')?.id || 'home';
    go('printView');
    setTimeout(() => window.print(), 120);
  }
  document.getElementById('printScript').onclick=()=>printDoc(scriptDocument(),state.script.orientation,'Feuille de scripte');
  document.getElementById('blankScript').onclick=()=>{state.script.script='';state.script.camera='';scriptTransfer=undefined;document.querySelectorAll('#scriptFields input').forEach(el=>el.value='');saveState();};
  document.getElementById('printService').onclick = () => service.print();
  document.getElementById('scriptFromService').onclick = () => {
    scriptTransfer = service.transfer();
    try {
      sessionStorage.setItem('falconKeys.serviceToScript', JSON.stringify({
        ...scriptTransfer, logoData: logoData(scriptTransfer)
      }));
      location.href = 'Pages/Feuille de scripte/index.html#service';
      return;
    } catch { /* The integrated scripte view works when browser storage is disabled. */ }
    populateFields('scriptFields', scriptDefinitions, scriptTransfer, 'script');
    refreshPreviews();
    go('script');
    showToast('Les informations de cette journée sont reprises dans la feuille de scripte.');
  };
  function resetProject() {
    if (!confirm('Effacer les informations de production enregistrées sur cet appareil ?')) return;
    try { localStorage.removeItem(storageKey); location.reload(); }
    catch { showToast('Stockage local indisponible.'); }
  }
  document.getElementById('newProject').onclick = resetProject;
  document.getElementById('resetProject').onclick = resetProject;
  function download(name,contents,type) { const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([contents],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  function syncSettings() {
    document.querySelectorAll('#commonFields input').forEach(input => {
      if (input !== document.activeElement) input.value = state.common[input.dataset.key.split('.')[1]] || '';
    });
  }
  function loadLogo(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|bmp|x-icon|avif)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
      return showToast('Choisissez une image PNG, JPEG, WebP, GIF, BMP, ICO ou AVIF de 2 Mo maximum.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.common.logoData = reader.result;
      state.common.logoName = file.name;
      syncSettings();
      showToast(saveState() ? 'Logo ajouté au projet.' : 'Logo chargé en mémoire. Exportez le projet pour le conserver.');
    };
    reader.onerror = () => showToast('Impossible de lire le fichier image.');
    reader.readAsDataURL(file);
  }
  document.getElementById('logoFile').onchange = event => loadLogo(event.target.files[0]);
  document.getElementById('exportProject').onclick=()=>download(`${(state.common.title||'production-tools').replace(/[^\p{L}\p{N}-]+/gu,'_')}.json`,JSON.stringify({format:'falcon-keys-production-tools',version:1,...state},null,2),'application/json');
  document.getElementById('importProject').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    let imported;
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== 'falcon-keys-production-tools' || !record(data.common)) throw Error();
      imported = normalize(data);
    } catch {
      event.target.value = '';
      return showToast('Fichier JSON invalide ou non reconnu.');
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(imported));
      location.reload();
    } catch {
      event.target.value = '';
      showToast('Impossible d’enregistrer le projet importé dans ce navigateur.');
    }
  };
  service = window.setupService(state, {
    esc, save: saveState, notify: showToast, syncSettings, loadLogo, logo: logoData,
    print: (html, orientation) => printDoc(html, orientation, 'Feuille de service'),
    printBlank: html => printDoc(html, 'portrait', 'Feuille de service vierge', null),
    reset: resetProject,
    import: () => document.getElementById('importProject').click(),
    export: () => document.getElementById('exportProject').click()
  });
  syncSettings();
  window.addEventListener('afterprint', () => {
    document.title = 'Falcon Keys — Production Tools';
    go(previousView);
  });
  saveState();
  const requestedView = location.hash.slice(1);
  if (['script', 'service', 'settings'].includes(requestedView)) go(requestedView);
})();
