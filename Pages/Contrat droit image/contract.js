(() => {
  const form = document.querySelector('#form');
  const output = document.querySelector('#document');
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const values = () => Object.fromEntries(new FormData(form).entries());
  const display = value => escapeHtml(value).trim() || '........................................................................';
  const dateText = value => value ? value.split('-').reverse().join('/') : display('');
  function render() {
    const data = values();
    const guardianText = data.guardian ? `<p>Pour une personne mineure : représentant légal, <b>${display(data.guardian)}</b>, ${display(data.guardianContact)}, agissant en qualité de représentant légal, déclare être habilité(e) à donner cette autorisation au nom de la personne mineure.</p>` : '';
    output.innerHTML = `
      <h2>AUTORISATION DE PRISE DE VUE<br>ET D’UTILISATION DE L’IMAGE</h2>
      <p><b>Projet :</b> ${display(data.project)}</p>
      <p><b>Production / responsable :</b> ${display(data.producer)}<br><b>Adresse :</b> ${display(data.producerAddress)}<br><b>Réalisation / photographie :</b> ${display(data.creator)}</p>
      <h3>1. Personne concernée</h3>
      <p>Je soussigné(e), <b>${display(data.person)}</b>, né(e) le ${dateText(data.birthDate)}, demeurant ${display(data.personAddress)}, autorise la réalisation et l’utilisation des images me représentant dans les conditions définies ci-dessous.</p>
      ${guardianText}
      <h3>2. Images et contexte</h3>
      <p>${display(data.imageDescription)}<br><b>Lieu :</b> ${display(data.location)}<br><b>Date :</b> ${dateText(data.shootDate)}</p>
      <h3>3. Finalité, supports et territoire</h3>
      <p>Les images pourront être utilisées exclusivement pour la finalité suivante :<br>${display(data.purpose)}</p>
      <p>Supports et modes de diffusion autorisés :<br>${display(data.media)}</p>
      <p><b>Territoire :</b> ${display(data.territory)}</p>
      <h3>4. Durée et contrepartie</h3>
      <p>La présente autorisation est accordée pour la durée suivante : <b>${display(data.duration)}</b>.<br>Contrepartie convenue : <b>${display(data.compensation)}</b>.</p>
      <h3>5. Limites de l’autorisation</h3>
      <p>Cette autorisation couvre uniquement les utilisations et conditions décrites dans le présent document. Toute autre finalité ou utilisation non prévue devra faire l’objet d’un accord distinct. Les images ne devront pas être utilisées dans un contexte portant atteinte à la dignité ou à la réputation de la personne.</p>
      ${data.restrictions ? `<p><b>Restrictions et précisions convenues :</b><br>${display(data.restrictions)}</p>` : ''}
      <h3>6. Consentement</h3>
      <p>Je reconnais avoir pris connaissance de la finalité, des supports, du territoire et de la durée indiqués ci-dessus. Je donne mon accord pour la captation et l’utilisation de mon image dans ce cadre précis.</p>
      <p>Fait à ${display(data.location)}, le ${dateText(data.shootDate)}.</p>
      <div class="signatures"><div class="signature"><b>La personne concernée</b><br>Signature précédée de « Lu et approuvé »</div><div class="signature"><b>Le représentant légal, si nécessaire</b><br>Signature précédée de « Lu et approuvé »</div></div>
      <p style="margin-top:24px"><b>Le responsable de la production</b><br>${display(data.producer)}<br>Signature</p>
    `;
  }
  try {
    const project = JSON.parse(localStorage.getItem('falconKeysProductionTools.v1') || '{}');
    const common = project.common || {};
    const defaults = { project: common.title, producer: common.company || common.producer, creator: common.director, location: common.location, shootDate: common.date };
    for (const [name, value] of Object.entries(defaults)) {
      if (value && form.elements.namedItem(name)) form.elements.namedItem(name).value = value;
    }
  } catch {
    // Keep the form usable if browser storage is disabled.
  }
  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('reset', () => setTimeout(render, 0));
  document.querySelector('#print').addEventListener('click', () => window.print());
  render();
})();
