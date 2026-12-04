(() => {
  const storageKey = 'falconKeysProductionTools.v1';
  const mainColumns = [
    ['sequence','Séquence'],['shot','Plan'],['take','Prise'],['timecode','Timecode'],['duration','Durée'],['camera','Caméra'],['lens','Optique'],['size','Valeur de plan'],['quality','Qualité de la prise'],['selected','Prise retenue'],['action','Image / action / dialogue'],['continuity','Raccords'],['notes','Observations']
  ];
  const technicalColumns = [
    ['videoFile','Nom du fichier vidéo'],['card','Carte mémoire / Bobine'],['audioFile','Nom du fichier son'],['intExt','INT. / EXT.'],['dayNight','JOUR / NUIT'],['movement','Mouvement de caméra'],['fps','Cadence (FPS)'],['aperture','Diaphragme'],['nd','Filtre ND'],['whiteBalance','Balance des blancs'],['iso','Sensibilité ISO'],['shutter','Vitesse d’obturation / Shutter'],['sound','Son'],['directorNotes','Commentaires réalisation'],['editNotes','Commentaires montage']
  ];
  const defaultMain = mainColumns.map(([id]) => id).filter(id => id !== 'action');
  const presets = {
    simple:['shot','take','duration','action','continuity','selected'],
    standard:defaultMain,
    technical:['sequence','shot','take','camera','lens','videoFile','card','audioFile','fps','aperture','iso','shutter','nd','whiteBalance','notes']
  };
  const fields = [['title','Titre du film'],['company','Société de production'],['producer','Producteur'],['director','Réalisateur'],['dp','Directeur de la photographie'],['script','Nom du ou de la scripte'],['date','Date de tournage','date'],['day','Numéro de journée de tournage','number'],['daysTotal','Nombre total de journées de tournage','number'],['location','Lieu de tournage'],['camera','Caméra utilisée']];
  let project;
  try { project=JSON.parse(localStorage.getItem(storageKey)||'{}'); } catch { project={}; }
  project.common ||= {};
  project.script ||= {};
  const config=project.script;
  const transferKey = 'falconKeys.serviceToScript';
  let transferred = {};
  if (location.hash === '#service') {
    try {
      transferred = JSON.parse(sessionStorage.getItem(transferKey) || '{}');
      sessionStorage.removeItem(transferKey);
    } catch { transferred = {}; }
  }
  const headerValue = id => transferred[id] ?? (id === 'script' ? project.common.script ?? config.script : project.common[id]);
  const logo = () => {
    const data = headerValue('logoData') || '';
    return /^data:image\/(png|jpeg|webp|gif|bmp|x-icon|avif);base64,[a-z0-9+/=]+$/i.test(data) ? data : '';
  };
  config.columns ||= [...defaultMain];
  config.widths ||= {};
  config.rowsPerPage ||= 15;
  config.pages ||= 1;
  config.orientation ||= 'portrait';
  config.showLogo ??= true;
  config.repeatHeader ??= true;
  config.repeatTitles ??= true;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fieldRoot=document.querySelector('#fields');
  fieldRoot.innerHTML=fields.map(([id,label,type='text'])=>`<label>${label}<input data-field="${id}" type="${type}" ${type==='number'?'min="1" step="1"':''} value="${esc(headerValue(id))}"></label>`).join('');
  const logoFile=document.querySelector('#logoFile');
  if(headerValue('logoName'))document.querySelector('#logoStatus').textContent=`Logo chargé : ${headerValue('logoName')}`;
  logoFile.onchange=()=>{const file=logoFile.files[0];if(!file)return;if(!/^image\/(png|jpeg|webp|gif|bmp|x-icon|avif)$/.test(file.type)||file.size>2*1024*1024){document.querySelector('#logoStatus').textContent='Choisissez une image de 2 Mo maximum.';logoFile.value='';return;}const reader=new FileReader();reader.onload=()=>{delete transferred.logoData;delete transferred.logoName;project.common.logoData=reader.result;project.common.logoName=file.name;document.querySelector('#logoStatus').textContent=`Logo chargé : ${file.name}`;save()};reader.readAsDataURL(file)};
  function allColumns(){return [...mainColumns,...technicalColumns]}
  function renderColumns(){for(const [root,group] of [['mainColumns',mainColumns],['technicalColumns',technicalColumns]])document.getElementById(root).innerHTML=group.map(([id,label])=>{const active=config.columns.includes(id),order=config.columns.indexOf(id);return `<label class="column-option"><input type="checkbox" data-column="${id}" ${active?'checked':''}>${label}${active?`<input class="column-width" aria-label="Largeur ${label}" type="number" min="1" max="100" step="any" value="${columnWidth(id)}" data-width="${id}"><button type="button" data-move="${id}" data-dir="up" aria-label="Monter">↑</button><button type="button" data-move="${id}" data-dir="down" aria-label="Descendre">↓</button><span class="column-order">${order+1}</span>`:''}</label>`}).join('')}
  function defaultWidth(id){if(['action','continuity','notes','directorNotes','editNotes'].includes(id))return 2.4;if(['selected','quality','sequence','shot','take','duration'].includes(id))return .7;return 1}
  function columnWidth(id) {
    const saved = Number(config.widths[id]);
    if (saved > 0 && Number.isFinite(saved)) return saved;
    const relativeWidths = config.columns.map(key => Number(config.widths[key]) / defaultWidth(key))
      .filter(width => width > 0 && Number.isFinite(width));
    const scale = relativeWidths.length
      ? relativeWidths.reduce((total, width) => total + width, 0) / relativeWidths.length
      : 1;
    return Math.min(100, Math.round(defaultWidth(id) * scale * 100) / 100);
  }
  function normalizeWidths(){const sum=config.columns.reduce((total,id)=>total+Number(columnWidth(id)),0)||1;return config.columns.map(id=>100*Number(columnWidth(id))/sum)}
  function render(){
    const cols=config.columns.map(id=>allColumns().find(column=>column[0]===id)).filter(Boolean);
    const meta=fields.filter(([id])=>id!=='script'&&headerValue(id)).map(([id,label])=>`<div><b>${label} :</b> ${esc(headerValue(id))}</div>`).join('');
    const logoMarkup=config.showLogo&&logo()?`<div class="doc-logo"><img src="${esc(logo())}" alt="Logo de production"></div>`:'';
    const header=config.blankHeader?'':`<div class="report-heading">${logoMarkup}<div><h1>RAPPORT DE SCRIPTE</h1><div class="doc-meta">${meta}${headerValue('script')?`<div><b>Scripte :</b> ${esc(headerValue('script'))}</div>`:''}</div></div></div>`;
    const context=config.simpleSheet?`<div class="simple-context"><span><b>SCÈNE :</b> __________________</span><span><b>INT. / EXT. :</b> __________</span><span><b>JOUR / NUIT :</b> __________</span><span><b>DÉCOR :</b> __________________________</span></div>`:'';
    const widths=normalizeWidths();
    const colgroup=cols.map((column,index)=>`<col style="width:${widths[index]}%">`).join('');
    const heads=cols.map(([id,label])=>`<th>${config.simpleSheet&&id==='continuity'?'Raccords et observations':config.simpleSheet&&id==='selected'?'À garder':label}</th>`).join('');
    const perPage=Math.floor(Number(config.rowsPerPage))||15;
    const pages=Math.max(1,Math.min(20,Number(config.pages)||1));
    const html=Array.from({length:pages},(_,page)=>{
      const pageHeader=!config.blankHeader&&config.repeatHeader?`<header class="repeat-header">${header}${headerValue('day')?`<p class="sheet-day">Journée ${esc(headerValue('day'))}${headerValue('daysTotal')?` / ${esc(headerValue('daysTotal'))}`:''}</p>`:''}</header>`:page===0?header:'';
      const pageContext=config.simpleSheet&&(page===0||config.repeatHeader)?context:'';
      return `<section class="report-page ${config.orientation}" style="--row-height:${Math.min(config.simpleSheet?12.5:9,(config.orientation==='landscape'?128:202)/perPage)}mm">${pageHeader}${pageContext}<table><colgroup>${colgroup}</colgroup>${config.repeatTitles||page===0?`<thead><tr>${heads}</tr></thead>`:''}<tbody>${Array.from({length:perPage},()=>`<tr>${cols.map(()=>'<td class="empty-cell">&nbsp;</td>').join('')}</tr>`).join('')}</tbody></table><footer class="report-page-number">${page+1} / ${pages}</footer></section>`;
    }).join('');
    const preview=document.querySelector('#preview');
    preview.innerHTML=html;
    preview.classList.toggle('landscape-preview',config.orientation==='landscape');
    const limit=config.orientation==='portrait'?9:15;
    document.querySelector('#columnWarning').textContent=config.columns.length>limit?`Attention : ${config.columns.length} colonnes risquent de rendre la feuille illisible en A4 ${config.orientation==='portrait'?'portrait':'paysage'}. Essayez le paysage ou un préréglage plus simple.`:'';
  }
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(project));render()}catch{document.querySelector('#logoStatus').textContent='Stockage saturé. Réduisez la taille du logo.'}}
  function applyPreset(name){if(name==='custom')return;config.blankHeader=false;config.simpleSheet=name==='simple';config.columns=[...presets[name]];config.preset=name;if(name==='simple'){config.orientation='landscape';config.rowsPerPage=10;config.pages=1;rowsSelect.value='10';customRows.value=10;document.querySelector('#pageCount').value=1;document.querySelector('#orientation').value='landscape'}renderColumns();save()}
  const rowsSelect=document.querySelector('#rows'),customRows=document.querySelector('#customRows');
  rowsSelect.value=[10,15,20,25].includes(Number(config.rowsPerPage))?String(config.rowsPerPage):'custom';document.querySelector('#pageCount').value=config.pages;document.querySelector('#orientation').value=config.orientation;document.querySelector('#showLogo').checked=config.showLogo;document.querySelector('#repeatHeader').checked=config.repeatHeader;document.querySelector('#repeatTitles').checked=config.repeatTitles;
  customRows.value=config.rowsPerPage;rowsSelect.onchange=e=>{if(e.target.value!=='custom'){config.rowsPerPage=Number(e.target.value);customRows.value=config.rowsPerPage}else{config.rowsPerPage=Math.max(1,Math.min(100,Number(customRows.value)||15))}save()};
  document.querySelector('#customRows').oninput=e=>{if(document.querySelector('#rows').value==='custom'){config.rowsPerPage=Math.max(1,Math.min(100,Number(e.target.value)||1));save()}};
  document.querySelector('#pageCount').oninput=e=>{config.pages=Math.max(1,Math.min(20,Number(e.target.value)||1));save()};
  document.querySelector('#orientation').onchange=e=>{config.orientation=e.target.value;save()};
  document.querySelector('#showLogo').onchange=e=>{config.showLogo=e.target.checked;save()};document.querySelector('#repeatHeader').onchange=e=>{config.repeatHeader=e.target.checked;save()};document.querySelector('#repeatTitles').onchange=e=>{config.repeatTitles=e.target.checked;save()};
  document.addEventListener('input',event=>{const target=event.target;if(target.dataset.field){config.blankHeader=false;const key=target.dataset.field;delete transferred[key];project.common[key]=target.value;
    if(key==='script')config.script=target.value;
    const active=project.service?.days?.[project.service.active];
    if(active?.dates&&['date','day','location','camera'].includes(key))active.dates[key]=target.value;
    save()}if(target.dataset.width){config.widths[target.dataset.width]=Math.max(1,Math.min(100,Number(target.value)||1));save()}});
  document.addEventListener('change',event=>{const target=event.target;if(target.dataset.column){config.columns=target.checked?[...config.columns,target.dataset.column]:config.columns.filter(id=>id!==target.dataset.column);config.preset='custom';renderColumns();save()}});
  document.addEventListener('click',event=>{const move=event.target.closest('[data-move]');if(move){const i=config.columns.indexOf(move.dataset.move),j=i+(move.dataset.dir==='up'?-1:1);if(j>=0&&j<config.columns.length)[config.columns[i],config.columns[j]]=[config.columns[j],config.columns[i]];renderColumns();save();return}const preset=event.target.closest('[data-preset]');if(preset){if(preset.dataset.preset==='custom'){config.preset='custom';save()}else applyPreset(preset.dataset.preset);return}});
  document.querySelector('#selectAll').onclick=()=>{config.columns=allColumns().map(column=>column[0]);config.preset='custom';renderColumns();save()};
  document.querySelector('#selectNone').onclick=()=>{config.columns=[];config.preset='custom';renderColumns();save()};
  document.querySelector('#defaultColumns').onclick=()=>{config.blankHeader=false;config.simpleSheet=false;config.columns=[...defaultMain];config.widths={};config.rowsPerPage=15;config.pages=1;config.orientation='portrait';config.showLogo=true;config.repeatHeader=true;config.repeatTitles=true;config.preset='standard';document.querySelector('#rows').value='15';customRows.value=15;document.querySelector('#pageCount').value=1;document.querySelector('#orientation').value='portrait';document.querySelector('#showLogo').checked=true;document.querySelector('#repeatHeader').checked=true;document.querySelector('#repeatTitles').checked=true;renderColumns();save()};
  document.querySelector('#generate').onclick=()=>{save();document.querySelector('#preview').scrollIntoView({behavior:'smooth',block:'start'})};
  document.querySelector('#blank').onclick=()=>{config.blankHeader=true;save()};
  document.querySelector('#reset').onclick=()=>{if(confirm('Réinitialiser les préférences et champs du rapport ? Les informations communes du projet seront conservées.')){project.script={};localStorage.setItem(storageKey,JSON.stringify(project));location.reload()}};
  const printStyle = document.createElement('style');
  document.head.append(printStyle);
  function print() {
    const title = String(headerValue('title') || 'Production').replace(/[^\p{L}\p{N} -]+/gu, '').trim();
    document.title = `${title || 'Production'} - Rapport de scripte`;
    printStyle.textContent = `@media print {
      @page {
        size: A4 ${config.orientation};
        margin: 10mm 10mm 14mm;
        @bottom-right { content: counter(page) " / " counter(pages); font: 8pt Arial; color: #555; }
      }
      .report-page td.empty-cell { height: var(--row-height); padding-block: 0; line-height: 1; }
      .page-heading, .report-page-number { display: none; }
      .preview-wrap { min-height: 0; overflow: visible; background: white; }
      .report-heading > .doc-logo { flex: 0 0 auto; }
      .report-heading > div { min-width: 0; }
      .report-page .doc-meta { padding: 2mm; gap: 1mm 3mm; margin-bottom: 2mm; }
      .report-page .doc-meta div { min-height: 0; overflow-wrap: anywhere; }
      .report-page th { padding: 1mm; }
    }`;
    window.print();
  }
  window.addEventListener('afterprint', () => { document.title = 'Rapport de scripte — Falcon Keys'; });
  document.querySelector('#print').onclick=print;document.querySelector('#printOnly').onclick=print;renderColumns();render();
})();
