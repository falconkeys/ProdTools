(() => {
  const storageKey = 'falconKeysProductionTools.v1';
  const commonDefinitions = [
    ['title', 'Titre du film'], ['company', 'Société de production'], ['producer', 'Producteur'],
    ['director', 'Réalisateur'], ['date', 'Date de tournage', 'date'], ['day', 'Journée de tournage'],
    ['daysTotal', 'Nombre total de journées'], ['location', 'Lieu de tournage'], ['camera', 'Caméra'],
    ['logoName', 'Nom du logo (fichier facultatif)']
  ];
  const scriptDefinitions = [['script', 'Scripte'], ['camera', 'Caméra']];
  const serviceDefinitions = [
    ['address', 'Adresse du tournage'], ['meetingAddress', 'Adresse du rendez-vous'], ['call', 'Convocation générale', 'time'],
    ['start', 'Début du tournage', 'time'], ['lunch', 'Pause déjeuner', 'time'], ['wrap', 'Fin prévisionnelle', 'time'],
    ['contact', 'Contact production'], ['transport', 'Transport'], ['parking', 'Stationnement'], ['meal', 'Repas']
  ];
  const extraDefinitions = [['technicalNotes', 'Consignes techniques', 'textarea'], ['logistics', 'Informations logistiques', 'textarea'], ['safety', 'Informations de sécurité', 'textarea'], ['usefulContacts', 'Contacts utiles', 'textarea'], ['observations', 'Observations', 'textarea']];
  const columnDefinitions = [
    ['sequence', 'Séquence'], ['shot', 'Plan'], ['take', 'Prise'], ['timecode', 'Timecode'], ['duration', 'Durée'],
    ['camera', 'Caméra'], ['lens', 'Optique'], ['size', 'Valeur de plan'], ['quality', 'Qualité'],
    ['selected', 'Prise retenue'], ['continuity', 'Raccords'], ['notes', 'Observations']
  ];
  const rowTypes = {
    crew: [['name', 'Nom et prénom'], ['role', 'Fonction'], ['call', 'Convocation'], ['phone', 'Téléphone']],
    cast: [['name', 'Nom et prénom'], ['character', 'Personnage'], ['call', 'Convocation'], ['prep', 'Préparation'], ['phone', 'Téléphone']],
    schedule: [['scene', 'Séquence'], ['start', 'Début'], ['end', 'Fin'], ['location', 'Décor'], ['description', 'Description'], ['characters', 'Personnages']]
  };
  let state = loadState();
  let toastTimer;
  function blankState() { return { common: {}, script: { script: '', camera: '', rows: 12, orientation: 'portrait', columns: columnDefinitions.map(c => c[0]), widths: Object.fromEntries(columnDefinitions.map(c => [c[0], 100 / columnDefinitions.length])) }, service: { fields: {}, extra: {}, orientation: 'portrait', crew: [], cast: [], schedule: [] } }; }
  function normalizeState(source = {}) {
    const defaults = blankState(), incoming = source && typeof source === 'object' ? source : {};
    const script = incoming.script && typeof incoming.script === 'object' ? incoming.script : {};
    const service = incoming.service && typeof incoming.service === 'object' ? incoming.service : {};
    return {
      ...defaults, ...incoming,
      common: { ...defaults.common, ...(incoming.common && typeof incoming.common === 'object' ? incoming.common : {}) },
      script: { ...defaults.script, ...script,
        columns: Array.isArray(script.columns) ? [...new Set(script.columns.filter(key => columnDefinitions.some(([id]) => id === key)))] : defaults.script.columns,
        widths: { ...defaults.script.widths, ...(script.widths && typeof script.widths === 'object' ? script.widths : {}) } },
      service: { ...defaults.service, ...service,
        fields: { ...(service.fields && typeof service.fields === 'object' ? service.fields : {}) },
        extra: { ...(service.extra && typeof service.extra === 'object' ? service.extra : {}) },
        crew: Array.isArray(service.crew) ? service.crew.map(row => row && typeof row === 'object' ? row : {}) : [],
        cast: Array.isArray(service.cast) ? service.cast.map(row => row && typeof row === 'object' ? row : {}) : [],
        schedule: Array.isArray(service.schedule) ? service.schedule.map(row => row && typeof row === 'object' ? row : {}) : [] }
    };
  }
  function loadState() { try { return normalizeState(JSON.parse(localStorage.getItem(storageKey) || '{}')); } catch { return blankState(); } }
  function saveState() { localStorage.setItem(storageKey, JSON.stringify(state)); document.getElementById('headerProject').textContent = state.common.title || 'Nouveau projet'; refreshPreviews(); }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function inputMarkup(key, label, type = 'text', value = '') { return `<label>${esc(label)}${type === 'textarea' ? `<textarea data-key="${key}">${esc(value)}</textarea>` : `<input data-key="${key}" type="${type}" value="${esc(value)}">`}</label>`; }
  function populateFields(targetId, definitions, values, group) {
    const target = document.getElementById(targetId);
    target.innerHTML = definitions.map(([key,label,type]) => inputMarkup(`${group}.${key}`, label, type || 'text', values[key])).join('');
  }
  populateFields('commonFields', commonDefinitions, state.common, 'common');
  populateFields('scriptFields', scriptDefinitions, state.script, 'script');
  populateFields('serviceFields', serviceDefinitions, state.service.fields, 'service');
  populateFields('extraFields', extraDefinitions, state.service.extra, 'extra');
  document.getElementById('scriptRows').value = state.script.rows || 12;
  document.getElementById('scriptOrientation').value = state.script.orientation || 'portrait';
  document.getElementById('serviceOrientation').value = state.service.orientation || 'portrait';
  function renderColumns() {
    document.getElementById('columnOptions').innerHTML = columnDefinitions.map(([key,label]) => {
      const idx = state.script.columns.indexOf(key);
      return `<label class="column-option"><input type="checkbox" data-column="${key}" ${idx >= 0 ? 'checked' : ''}>${label}${idx >= 0 ? `<input class="column-width" type="number" min="3" max="100" step="1" aria-label="Largeur ${label} en pourcentage" data-width="${key}" value="${state.script.widths?.[key] || 100}"><button type="button" data-move="${key}" data-direction="up" aria-label="Monter">↑</button><button type="button" data-move="${key}" data-direction="down" aria-label="Descendre">↓</button>` : ''}</label>`;
    }).join('');
  }
  function renderRows(type) {
    const target = document.getElementById(`${type}Rows`);
    target.innerHTML = state.service[type].map((row, index) => `<div class="dynamic-row" data-row="${type}" data-index="${index}">${rowTypes[type].map(([key,label]) => `<input aria-label="${label}" placeholder="${label}" data-row-key="${key}" value="${esc(row[key] || '')}">`).join('')}<button class="row-move" data-row-move="${type}" data-index="${index}" data-direction="up" aria-label="Monter la ligne">↑</button><button class="row-move" data-row-move="${type}" data-index="${index}" data-direction="down" aria-label="Descendre la ligne">↓</button><button class="remove-row" data-remove="${type}" data-index="${index}" aria-label="Supprimer la ligne">×</button></div>`).join('');
  }
  ['crew','cast','schedule'].forEach(renderRows);
  renderColumns();
  function showToast(message) { const el = document.getElementById('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200); }
  function go(id) { document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === id)); document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === id)); window.scrollTo(0,0); }
  document.addEventListener('click', event => {
    const nav = event.target.closest('[data-view]'); if (nav) { event.preventDefault(); go(nav.dataset.view); }
    const add = event.target.closest('[data-add]'); if (add) { state.service[add.dataset.add].push({}); renderRows(add.dataset.add); saveState(); }
    const remove = event.target.closest('[data-remove]'); if (remove) { state.service[remove.dataset.remove].splice(Number(remove.dataset.index),1); renderRows(remove.dataset.remove); saveState(); }
    const rowMove = event.target.closest('[data-row-move]'); if (rowMove) { const rows=state.service[rowMove.dataset.rowMove], i=Number(rowMove.dataset.index), j=i+(rowMove.dataset.direction==='up'?-1:1); if(j>=0&&j<rows.length) [rows[i],rows[j]]=[rows[j],rows[i]]; renderRows(rowMove.dataset.rowMove); saveState(); }
    const move = event.target.closest('[data-move]'); if (move) { const cols = state.script.columns, i = cols.indexOf(move.dataset.move), j = move.dataset.direction === 'up' ? i-1 : i+1; if (j >= 0 && j < cols.length) [cols[i],cols[j]] = [cols[j],cols[i]]; renderColumns(); saveState(); }
  });
  document.addEventListener('input', event => {
    const el = event.target;
    if (el.dataset.key) { const [group,key] = el.dataset.key.split('.'); if(group==='common') state.common[key]=el.value; else if(group==='script') state.script[key]=el.value; else if(group==='service') state.service.fields[key]=el.value; else if(group==='extra') state.service.extra[key]=el.value; saveState(); }
    if (el.dataset.rowKey) { const row=el.closest('.dynamic-row'); state.service[row.dataset.row][Number(row.dataset.index)][el.dataset.rowKey]=el.value; saveState(); }
    if (el.id==='scriptRows') { state.script.rows=Math.max(1,Math.min(100,Number(el.value)||1)); saveState(); }
    if (el.id==='scriptOrientation') { state.script.orientation=el.value; saveState(); }
    if (el.id==='serviceOrientation') { state.service.orientation=el.value; saveState(); }
  });
  document.addEventListener('input', event => { const el=event.target; if(el.dataset.width){state.script.widths=state.script.widths||{};state.script.widths[el.dataset.width]=Math.max(3,Math.min(100,Number(el.value)||8));saveState();} });
  document.addEventListener('change', event => { const el=event.target; if(el.dataset.column) { if(el.checked && !state.script.columns.includes(el.dataset.column)) state.script.columns.push(el.dataset.column); if(!el.checked) state.script.columns=state.script.columns.filter(c=>c!==el.dataset.column); renderColumns(); saveState(); } });
  function commonMeta() { const logo = state.common.logoData ? `<div class="doc-logo"><img src="${state.common.logoData}" alt="Logo de production"></div>` : ''; return logo + commonDefinitions.filter(([key]) => key !== 'logoName' && state.common[key]).map(([key,label]) => `<div><b>${esc(label)} :</b> ${esc(state.common[key])}</div>`).join(''); }
  function scriptDocument() {
    const selected = state.script.columns.map(key => columnDefinitions.find(c=>c[0]===key)).filter(Boolean);
    const header = `<h1>FEUILLE DE SCRIPTE</h1><div class="doc-meta">${commonMeta()}${state.script.script ? `<div><b>Scripte :</b> ${esc(state.script.script)}</div>`:''}${state.script.camera ? `<div><b>Caméra :</b> ${esc(state.script.camera)}</div>`:''}</div>`;
    const rows = Array.from({length:state.script.rows||12},()=>`<tr>${selected.map(()=>'<td class="empty-cell">&nbsp;</td>').join('')}</tr>`).join('');
    const colgroup = selected.map(([key]) => `<col style="width:${Math.max(3,Math.min(100,Number(state.script.widths?.[key]||8)))}%">`).join('');
    return `${header}<table><colgroup>${colgroup}</colgroup><thead><tr>${selected.map(([,label])=>`<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function valueFields(definitions, values) { return definitions.filter(([key])=>values[key]).map(([key,label])=>`<div><b>${esc(label)} :</b> ${esc(values[key])}</div>`).join(''); }
  function tableSection(title, type, labels) { const rows=state.service[type]; if(!rows.length || !rows.some(row=>Object.values(row).some(Boolean))) return ''; return `<h2>${title}</h2><table><thead><tr>${labels.map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${rowTypes[type].map(([key])=>`<td>${esc(row[key]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
  function serviceDocument() {
    const general = valueFields(serviceDefinitions,state.service.fields), extra=valueFields(extraDefinitions,state.service.extra);
    return `<h1>FEUILLE DE SERVICE</h1><div class="doc-meta">${commonMeta()}${general}</div>${tableSection('Équipe technique','crew',['Nom et prénom','Fonction','Convocation','Téléphone'])}${tableSection('Équipe artistique','cast',['Nom et prénom','Personnage','Convocation','Préparation','Téléphone'])}${tableSection('Programme de la journée','schedule',['Séquence','Début','Fin','Décor','Description','Personnages'])}${extra ? `<h2>Informations complémentaires</h2><div class="doc-meta">${extra}</div>`:''}`;
  }
  function refreshPreviews() { if (!document.getElementById('scriptPreview')) return; document.getElementById('scriptPreview').innerHTML=scriptDocument(); document.getElementById('servicePreview').innerHTML=serviceDocument(); }
  function printDoc(html, orientation='portrait', documentName='Document de tournage') { document.getElementById('printDocument').innerHTML=html; document.title = `${(state.common.title || 'Production').replace(/[^\p{L}\p{N} -]+/gu,'').trim()} - ${documentName}`; document.documentElement.style.setProperty('--print-orientation',orientation); let style=document.getElementById('dynamicPrintStyle'); if(!style){style=document.createElement('style');style.id='dynamicPrintStyle';document.head.append(style);} style.textContent=`@media print{@page{size:A4 ${orientation};margin:12mm 12mm 16mm;@bottom-right{content:counter(page) ' / ' counter(pages);font:8pt Arial;color:#555}}}`; go('printView'); setTimeout(()=>window.print(),120); }
  document.getElementById('printScript').onclick=()=>printDoc(scriptDocument(),state.script.orientation,'Feuille de scripte');
  document.getElementById('blankScript').onclick=()=>{state.script.script='';state.script.camera='';document.querySelectorAll('#scriptFields input').forEach(el=>el.value='');saveState();};
  document.getElementById('printService').onclick=()=>printDoc(serviceDocument(),state.service.orientation,'Feuille de service');
  document.getElementById('scriptFromService').onclick=()=>{go('script');showToast('Les informations communes sont reprises dans la feuille de scripte.');};
  document.getElementById('newProject').onclick=()=>{if(confirm('Créer un nouveau projet et remplacer les données actuellement enregistrées ?')){state=blankState();localStorage.setItem(storageKey,JSON.stringify(state));location.reload();}};
  document.getElementById('resetProject').onclick=()=>{if(confirm('Effacer les informations de production enregistrées sur cet appareil ?')){localStorage.removeItem(storageKey);location.reload();}};
  function download(name,contents,type) { const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([contents],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  document.getElementById('logoFile').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){showToast('Choisissez un fichier image.');return;}if(file.size>2*1024*1024){showToast('Le logo doit peser moins de 2 Mo.');return;}const reader=new FileReader();reader.onload=()=>{state.common.logoData=reader.result;state.common.logoName=file.name;try{saveState();showToast('Logo ajouté au projet.');}catch{showToast('Stockage local saturé. Essayez une image plus légère.');}};reader.readAsDataURL(file);};
  document.getElementById('exportProject').onclick=()=>download(`${(state.common.title||'production-tools').replace(/[^\p{L}\p{N}-]+/gu,'_')}.json`,JSON.stringify({format:'falcon-keys-production-tools',version:1,...state},null,2),'application/json');
  document.getElementById('importProject').onchange=async event=>{try{const file=event.target.files?.[0];if(!file)throw Error();const data=JSON.parse(await file.text());if(data.format!=='falcon-keys-production-tools'||!data.version||typeof data!=='object')throw Error();state=normalizeState(data);localStorage.setItem(storageKey,JSON.stringify(state));location.reload();}catch{showToast('Fichier JSON invalide ou non reconnu.');}};
  window.addEventListener('afterprint',()=>{document.title='Falcon Keys — Production Tools';go('script');});
  saveState();
  const requestedView = location.hash.slice(1);
  if (['script', 'service', 'settings'].includes(requestedView)) go(requestedView);
})();
