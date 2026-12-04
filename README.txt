FALCON KEYS — PRODUCTION TOOLS
Version de travail — 4 décembre 2026

DÉMARRAGE
Ouvrir index.html dans un navigateur récent. L'application utilise HTML, CSS et JavaScript locaux ; aucun compte, serveur ou service externe n'est requis.

ORGANISATION
- index.html : accueil et accès aux générateurs.
- Pages/Feuille de scripte/index.html : générateur autonome de rapport de scripte.
- Pages/Feuille de scripte/Guide_grille_de_scripte.pdf et .txt : guide dédié au générateur.
- Pages/Feuille de service/index.html : accès autonome au générateur de feuille de service.
- app.html : application avec paramètres de production et feuille de service.
- assets/css/app.css : styles communs et impression.
- assets/js/app.js : fonctions partagées, feuille de service, sauvegarde/import/export JSON.
- assets/js/script-page.js : options du rapport de scripte.
- Documentation/ : guide utilisateur.
- Exemples/ : projet de démonstration sans données personnelles.
- Suivi du chantier/ : cahier, checklist, rapports et reprise.

DONNÉES
Les informations sont conservées dans le stockage local du navigateur. Les deux générateurs partagent le profil de production sur le même appareil et dans le même navigateur. Pour transférer ou sauvegarder un projet, utiliser Exporter le projet JSON puis Importer un projet JSON.

IMPRESSION
Les commandes PDF ouvrent la boîte d'impression du navigateur. Choisir « Enregistrer au format PDF » pour produire un PDF. Les choix d'orientation et de mise en page sont propres au document concerné.

ÉTAT ACTUEL
Les fonctions principales des deux générateurs sont implémentées à l'inspection du code. Des contrôles syntaxiques et des harnais JavaScript avec DOM simulé ont réussi. L'application n'a pas encore passé la recette visuelle dans un navigateur réel ni l'impression papier/PDF. Consulter Suivi du chantier/ETAT_DU_CHANTIER.txt et RAPPORT_DE_TESTS.txt.

V1
Le périmètre reste limité à la feuille de scripte et à la feuille de service. La licence du dépôt est MIT.

GUIDE_UTILISATEUR.pdf se trouve à la racine et doit être inclus dans chaque ZIP de distribution.
