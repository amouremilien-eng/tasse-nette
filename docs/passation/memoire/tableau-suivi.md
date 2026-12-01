---
name: tableau-suivi
description: Tableau de suivi local de Tasse Nette (Bureau du Mac d'Emil + lien privé pour Ben), mis à jour toutes les heures (01/12/2026)
metadata:
  type: project
  modified: 2026-12-01T12:26:43.104Z
---
01/12/2026 : Emil voulait un tableau de suivi EN LOCAL sur son Mac (pas dans /pilotage/ du site), montrant chiffres + workflow des agents + planning + actions en attente.
Fichiers : ~/Desktop/Tasse Nette - Suivi/ (« Tasse Nette - Suivi.html » + donnees.js). Source : /mnt/project-files/tableau-suivi/. Seul donnees.js change.
Ben (frère) le voit via l'artifact https://claude.ai/artifact/QECGQNW3GzGqHvwgay9dJR (à partager par Emil via le menu Partager).
Tâche planifiée « Tableau de suivi (mise à jour) » trig_01HeqBaEn1kAYb8MBZD8Hjg5 : toutes les heures de 7 h 52 à 22 h 52 (Paris), régénère donnees.js, copie sur le Mac, republie l'artifact.
Emil veut aussi que Ben puisse utiliser des agents pour ses propres business : fil séparé demandé au coordinateur (kit à reproduire sur son compte).
Style : neutre et minimaliste (noir, blanc, gris, Inter), sans la charte Tasse Nette, car Emil veut le réutiliser pour d autres projets ; le nom du projet vient de « projet » dans donnees.js.
**How to apply:** un nouvel agent ou une nouvelle source → l'ajouter dans donnees.js (tableau agents) pour qu'il apparaisse. Voir [[equipe-agents]].
Vision d'Emil (01/12) : une « entreprise qui crée des projets » (studio de projets, façon pseudo-fonds) ; Tasse Nette d'abord. Le tableau devra à terme montrer plusieurs projets (vue d'ensemble + un onglet par projet), chacun avec son donnees.js.
Section « Qui fait quoi » (01/12) : qui.js classe PR/commits du dépôt en Emil / Ben / Agents (branches agents/) ; login GitHub de Ben à mettre dans qui.ben_login de donnees.js dès qu'il est connu.
