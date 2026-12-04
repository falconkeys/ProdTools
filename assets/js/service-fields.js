/* Definitions shared by the service editor and its printable document. */
window.serviceSections = {
  production: ['Production', 'common', [
    ['title','Titre du film'], ['projectType','Type de projet'], ['company','Société de production'],
    ['producer','Producteur'], ['productionManager','Directeur de production'], ['director','Réalisateur'],
    ['assistantDirector','Assistant réalisateur'], ['dp','Directeur de la photographie'],
    ['locationManager','Régisseur général'], ['script','Scripte'], ['date','Date de tournage','date'],
    ['day','Numéro de journée','number'], ['daysTotal','Nombre total de journées','number'],
    ['version','Version de la feuille'], ['location','Lieu principal'], ['camera','Caméra utilisée']
  ]],
  hours: ['Horaires et météo', 'fields', [
    ['call','Convocation générale','time'], ['prep','Début de préparation','time'],
    ['start','Début du tournage','time'], ['lunch','Pause déjeuner','time'], ['resume','Reprise','time'],
    ['wrap','Fin prévisionnelle','time'], ['pack','Rangement','time'], ['departure','Départ','time'],
    ['sunrise','Lever du soleil','time'], ['sunset','Coucher du soleil','time'],
    ['weather','Prévisions météorologiques'], ['temperature','Température prévisionnelle']
  ]],
  locations: ['Lieux de tournage', 'rows', [
    ['name','Nom du lieu'], ['set','Décor'], ['address','Adresse complète'], ['zip','Code postal'],
    ['city','Ville'], ['maps','Lien Google Maps','url'], ['access','Accès'], ['code','Code d’entrée'],
    ['floor','Étage'], ['parking','Stationnement'], ['transport','Transports en commun'],
    ['contact','Contact sur place'], ['phone','Téléphone','tel'], ['notes','Observations']
  ]],
  crew: ['Équipe technique', 'rows', [
    ['department','Département'], ['role','Fonction','role'], ['name','Nom et prénom'],
    ['call','Convocation','time'], ['end','Fin prévisionnelle','time'], ['phone','Téléphone','tel'],
    ['email','Adresse e-mail','email'], ['notes','Observations']
  ]],
  cast: ['Comédiens et artistes', 'rows', [
    ['name','Nom et prénom'], ['character','Personnage / Rôle'], ['number','Numéro de personnage'],
    ['call','Convocation','time'], ['makeup','Maquillage','time'], ['hair','Coiffure','time'],
    ['prep','Préparation costume','time'], ['set','Passage plateau','time'], ['end','Fin prévisionnelle','time'],
    ['phone','Téléphone','tel'], ['notes','Observations']
  ]],
  extras: ['Figuration', 'rows', [
    ['name','Nom ou groupe'], ['count','Nombre de figurants','number'], ['kind','Type de figuration'],
    ['call','Convocation','time'], ['prep','Préparation','time'], ['set','Passage','time'],
    ['manager','Responsable'], ['phone','Téléphone','tel'], ['notes','Observations']
  ]],
  schedule: ['Plan de travail', 'rows', [
    ['kind','Activité','activity'], ['start','Heure de début','time'], ['end','Heure de fin','time'],
    ['duration','Durée prévisionnelle','duration'], ['scene','Séquence'], ['shot','Plan'],
    ['interior','INT. / EXT.','interior'], ['light','JOUR / NUIT','light'], ['location','Décor'],
    ['description','Description de la scène'], ['characters','Personnages'], ['extras','Figuration'],
    ['equipment','Matériel spécifique'], ['notes','Observations']
  ]],
  equipment: ['Matériel et besoins techniques', 'rows', [
    ['category','Catégorie','equipment'], ['name','Désignation'], ['count','Quantité','number'],
    ['manager','Responsable'], ['notes','Observations']
  ]],
  logistics: ['Régie et logistique', 'fields', [
    ['address','Adresse du tournage'], ['meetingAddress','Point de rendez-vous'], ['office','Adresse de la régie'],
    ['parking','Stationnement des véhicules'], ['crewParking','Stationnement de l’équipe'], ['transport','Transports en commun'],
    ['shuttle','Navettes'], ['accommodation','Hébergement'], ['meal','Restauration'],
    ['mealAddress','Lieu de restauration'], ['mealHours','Horaires des repas'], ['diet','Allergies et régimes'],
    ['toilets','Toilettes'], ['dressing','Loges'], ['makeup','Espace maquillage et coiffure'],
    ['instructions','Consignes particulières','textarea']
  ]],
  safety: ['Contacts utiles et sécurité', 'fields', [
    ['contact','Contact production','private'], ['directorContact','Contact réalisation','private'],
    ['logisticsContact','Contact régie','private'], ['locationContact','Contact du lieu','private'],
    ['safetyContact','Responsable sécurité','private'], ['hospitalAddress','Adresse de l’hôpital'],
    ['hospitalPhone','Téléphone de l’hôpital'], ['emergency','Numéros d’urgence'],
    ['safetyInstructions','Consignes de sécurité','textarea'], ['risks','Risques particuliers','textarea'],
    ['safetyNotes','Informations complémentaires','textarea']
  ]],
  contacts: ['Contacts personnalisés', 'rows', [
    ['role','Fonction'], ['name','Nom'], ['phone','Téléphone','tel'], ['email','Adresse e-mail','email'],
    ['notes','Observations']
  ]],
  notes: ['Informations complémentaires', 'extra', [
    ['general','Consignes générales','textarea'], ['important','Informations importantes','textarea'],
    ['director','Notes de réalisation','textarea'], ['production','Notes de production','textarea'],
    ['logistics','Notes de régie','textarea'], ['clothes','Consignes vestimentaires','textarea'],
    ['cast','Informations pour les comédiens','textarea'], ['technicalNotes','Informations pour l’équipe technique','textarea'],
    ['safety','Informations de sécurité','textarea'], ['usefulContacts','Contacts utiles','private'],
    ['observations','Observations','textarea']
  ]]
};
window.serviceSuggestions = {
  role: ['Production','Réalisation','Assistant réalisation','Image','Cadreur','Assistant caméra','Lumière','Machinerie','Son','Scripte','Régie','Décoration','Accessoires','Costumes','Maquillage','Coiffure','Photographe de plateau','Making-of'],
  activity: ['Préparation','Installation','Tournage','Pause','Déjeuner','Déplacement','Changement de décor','Rangement','Fin de journée'],
  equipment: ['Caméras','Optiques','Matériel lumière','Machinerie','Matériel son','Accessoires','Décoration','Costumes','Maquillage','Effets spéciaux','Véhicules','Autres besoins'],
  interior: ['INT.','EXT.','INT. / EXT.'],
  light: ['JOUR','NUIT']
};
