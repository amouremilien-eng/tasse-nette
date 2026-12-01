---
name: site-services
description: Site vitrine des services d'Emil et Benjamin (marque provisoire Rideau Levé), état au 2026-11-29
metadata:
  type: project
  modified: 2026-11-29T16:02:52.803Z
---

Site vitrine de leurs services aux commerces indépendants (coffee shops d'abord, autres métiers « bientôt »). Fichier prêt pour Vercel : /mnt/project-files/site-services/index.html. Aperçu privé : https://claude.ai/artifact/1kMWPDHL4gBjZntHDyZzWf (source scratchpad, éphémère).
Réglages en haut du fichier (window.SITE : marque, gtmId, email) ; catalogue extensible via METIERS / SERVICES / TARIFS dans le script.
GTM chargé uniquement après « Tout accepter » (CNIL), choix mémorisé 6 mois.
Noms proposés : Rideau Levé (retenu provisoirement), Pignon, Arrière-boutique (pris : podcast pour commerçants).
2026-11-29 soir : Emil a rejeté la v1 (« design nul »). v2 refaite avec la charte Caforia (son app café, ~/cafe-app sur son Mac : palette 3D2C2E/7B4B3A/C97C5D/758C69/E7C6A1, police Foam sans accents ni chiffres lisibles, donc chiffres en Helvetica), rails de cartes à faire glisser. v1 archivée dans site-services/_archives/v1.
Le tableau de bord s'appelle Tasse Nette sur le site (ex-Mouture). Section « Payez-vous votre lait trop cher ? » ajoutée le 29/11 : comparaison des prix d'achat avec la médiane des cafés de la région, tirée des factures (exemple fictif, données anonymes).
Emil ne veut AUCUNE mention d'Emil ni de Benjamin sur le site (29/11) : section « Qui on est » remplacée par « Pourquoi nous », sans prénoms.
Code : dépôt amouremilien-eng/tasse-nette, dossier site-services/ (PR #1 fusionnée le 29/11). Exclu du déploiement Tasse Nette par .vercelignore ; à déployer comme projet Vercel séparé (Root Directory = site-services). noindex dans site-services/vercel.json jusqu'au lancement.
En attente : choix du nom, ID GTM, adresse e-mail, validation des prix. Pas de push ni mise en ligne sans accord d'Emil. Voir [[coffee-shops-projet]].
