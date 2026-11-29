# Site de services

Site vitrine des services aux cafés indépendants (site, Tasse Nette, publicité, suivi des visites). Un seul fichier, sans compilation.

## Déployer

Projet Vercel à part : importer ce dépôt, choisir `site-services` comme dossier racine (Root Directory), préréglage « Other ».
Le fichier `.vercelignore` à la racine du dépôt empêche ce dossier d'être publié avec le site Tasse Nette.

## Avant la mise en ligne

Tout se règle en haut de `index.html`, dans `window.SITE` :
- `marque` : nom définitif (provisoire : Rideau Levé) ;
- `gtmId` : identifiant Google Tag Manager (GTM ne se charge qu'après « Tout accepter », comme le demande la CNIL) ;
- `email` : adresse de contact.

Retirer l'en-tête `X-Robots-Tag: noindex` de `vercel.json` pour que Google indexe le site.
Le formulaire de contact n'est pas encore relié à une boîte mail.
