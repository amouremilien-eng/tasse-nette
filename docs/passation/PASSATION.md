# Tasse Nette : passation pour Ben

Mise à jour le 1er décembre 2026. Tout le contexte du projet, pour que ton Claude travaille exactement comme celui d'Emil.

**Ton Claude a déjà les mêmes compétences** (même modèle, mêmes skills intégrés, mêmes connecteurs disponibles). Il ne lui manque que le contexte : ce document, les fichiers de `docs/` et les consignes des agents. Commence chaque conversation en lui disant : « Lis docs/passation/PASSATION.md et docs/passation/memoire/ du dépôt tasse-nette avant de travailler. »

## 1. Le projet en une phrase

Tasse Nette (https://www.tassenette.fr) donne aux coffee shops indépendants une **fiche de rentabilité gratuite** : coût et marge par boisson, les 3 boissons les moins rentables avec un prix conseillé, et l'électricité par tasse. Vision d'Emil : à terme, un « studio » qui lance des projets en série avec des agents ; priorité actuelle = faire décoller Tasse Nette.

## 2. Historique

**29/11**
- Recherche d'une idée novatrice à revenus passifs. Règle : vérifier à fond qu'aucun concurrent n'existe avant de proposer.
- Écartées : conformité Airbnb (existe déjà : Locaclear, Conciergeo), charges locatives et copropriété.
- Retenue : l'offre coffee shops. Aucun concurrent trouvé sur « coût par tasse + énergie Linky + ventes de caisse ». Nom choisi : Tasse Nette.
- Prototypes : démo Linky, branchement caisse SumUp, module « marché » (cours du café traduits en € par boisson), carte des prix par région, « Mes prix ».
- Supabase « tasse-nette-marche » créé (le projet « App Café » ne doit JAMAIS être touché). Site en ligne sur Vercel, comptes gratuits, guides SEO, GTM après consentement.
- Premiers mails aux cafés (Paris, Tours, Bourges, Nevers), puis aux torréfacteurs (modèle partenaires 50-150 €/mois + affiliation).
- Site vitrine des services « Rideau Levé » (dossier site-services/, pas en ligne).

**30/11**
- Domaine tassenette.fr acheté chez OVH, site basculé sur www.tassenette.fr, Search Console.
- Offre recentrée sur la fiche gratuite (/ma-fiche/). Mail court de prospection.
- E-mails du site : Brevo (fiche@tassenette.fr) branché à Supabase Auth.
- Pub : Google Ads choisi (campagne « Tasse Nette Test 1 », 3 €/jour, Maximiser les conversions). Meta et OpenAI Ads préparés mais pas lancés.
- Page /pilotage/ (GA4, contacts, Vercel Analytics).
- Équipe d'agents planifiés et open space 3D.

**01/12**
- Audit sécurité (PR 9 à 14) et Consent Mode v2 avancé. Refusé : pixels avant consentement (illégal RGPD).
- Agents de démarchage (cafés et torréfacteurs) en mode brouillons validés par Emil.
- Apprentissage continu des agents (leçons), 10e agent Brigade (RH, piste venue de Shakespeare and Company).
- Tableau de suivi partagé, kit agents pour toi, récap e-mail quotidien et alertes.

## 3. Règles d'Emil (à respecter par ton Claude)

- Réponses courtes, en français. Designs très soignés, chaleureux, jamais « IA ».
- Rien n'est envoyé, publié, fusionné, dépensé ni supprimé sans l'accord d'Emil. Les agents ouvrent des PR en **brouillon**.
- Mails aux cafés : courts, sobres, professionnels, jamais insistants ; logo Tasse Nette + lien https://www.tassenette.fr ; pas de « on est deux frères » ; e-mails publics uniquement ; un mail par café ; toi en Cci.
- Ne JAMAIS relancer un café ou torréfacteur qui a refusé (liste : `docs/projet/coffee-shops/1-suivi/ne-pas-recontacter.md`). Vérifier la liste des déjà contactés avant tout envoi. Un non partiel n'est pas un refus. Si le dernier message d'un fil est d'Emil, on attend.
- Aucune mention d'Emil ni de toi sur le site.
- RGPD : aucun pixel non Google (Meta, OpenAI) avant consentement.
- Secrets (clés Vercel, Supabase, PILOTAGE_CLE…) : jamais dans le code ni dans un chat ; Emil les colle lui-même dans Vercel.
- **Collaboration** : travaille par branche + PR sur ce dépôt. Aucun agent ne touche à tes PR, et inversement.

## 4. État actuel

- Site : https://www.tassenette.fr (Vercel, déploiement auto à chaque fusion sur main). Code : ce dépôt.
- Données : Supabase « tasse-nette-marche » (594 cafés de démo, `cafes.demo = true`, à supprimer quand les vrais arrivent).
- Mesure : GTM GTM-WHS7TCMX, GA4 G-V8ZNW6YMJG, Google Ads AW-18605034280, Vercel Web Analytics.
- Prospection : suivi dans `docs/projet/coffee-shops/1-suivi/suivi-cafes.md` et `13-partenaires/suivi-torrefacteurs.md`.
- Pub : campagne Google Ads Test 1 (3 €/jour).

## 5. Liens

| Quoi | Lien |
|---|---|
| Site | https://www.tassenette.fr |
| Pilotage (stats du site) | https://www.tassenette.fr/pilotage/ |
| Tableau de suivi (chiffres, agents, qui fait quoi) | https://claude.ai/artifact/QECGQNW3GzGqHvwgay9dJR |
| Open space des agents | https://claude.ai/artifact/S4kkzgeWG1yj9KyExA7C6r |
| Tableau des cafés | https://claude.ai/artifact/ANM4M321Hp43iEvhBk7JxQ |
| Kit pour recréer les agents | https://claude.ai/artifact/2yib6GFny86L6gJnappzdu |
| Rapport fournisseurs de café | https://claude.ai/artifact/WdaCis5V1vq91YjVEWx17N |
| Dépôt | https://github.com/amouremilien-eng/tasse-nette |

Les pages claude.ai sont privées : Emil doit te les partager avec le bouton Partager.

## 6. Ce qui reste à faire

- Décider des PR ouvertes (accueil vers la fiche sans compte, balises Google Ads/Meta).
- Obtenir les premiers vrais cafés (fiches remplies), puis retirer les 594 cafés de démo.
- Google Ads : vérification annonceur, événements clés sign_up et demande_contact.
- Meta/OpenAI Ads : seulement après accord d'Emil.
- Module RH (piste Shakespeare and Company) : étude en cours par l'agent Brigade.
- Lecture des factures en photo (clé d'API IA à fournir).
- Site « Rideau Levé » : nom, prix, mise en ligne à valider.
- Statut de la micro-entreprise d'Emil à vérifier.

## 7. Comment reproduire (sur ton compte Claude)

**Connecteurs à brancher** (claude.ai > Réglages > Connecteurs) : Gmail, Supabase, Vercel, GitHub (https://claude.ai/connect-github + app Claude sur le dépôt), Figma, extension Claude in Chrome, Claude Docs.

**Skills utilisés** : ce sont les skills intégrés, déjà disponibles sur ton compte : deep-research, docx, pptx, xlsx, pdf, chrome-browser, built-in-browser, skill-creator, ainsi que les plugins security-review, code-review, marketing (seo-audit, campaign-plan…), design (design-critique, ux-copy…), data (analyze, build-dashboard…). Emil a aussi ajouté les skills programmatic-seo, page-cro et free-tool-strategy ; il n'y a pas d'autre skill personnalisé à copier.

**Agents** : les consignes complètes et les horaires des 17 tâches planifiées sont dans `docs/passation/consignes-agents.md`. Chaque agent :
1. note son statut dans une base partagée (artefact « open space », collection data/team/agents) ;
2. lit ses leçons (data/team/lecons/<agent>) et les consignes communes (lecons/equipe) ;
3. fait sa mission, écrit au journal (data/team/journal) ;
4. réécrit ses leçons (20 lignes max, datées) ;
5. Cap, le chef, fusionne les leçons communes le vendredi à 17 h.

**Mémoire** : `docs/passation/memoire/` contient la mémoire du projet (décisions, id, règles), fichier par sujet. Donne-la à ton Claude comme contexte.

## 8. Partager ton travail avec Emil (à faire dès le début)

Emil veut voir en direct ce que tu fais. Tout se rassemble dans **une seule conversation** et dans ce dépôt :

1. Sur claude.ai, crée **un seul projet** « Tasse Nette » et fais-y tout ton travail sur Tasse Nette (une conversation principale ; pas de conversations éparpillées ailleurs). Ajoute le dépôt amouremilien-eng/tasse-nette au projet.
2. Colle cette consigne permanente dans les instructions du projet :
   > Au début de chaque session, lis docs/passation/PASSATION.md, docs/passation/memoire/ et docs/ben/journal.md du dépôt tasse-nette. Travaille toujours sur une branche ben/<sujet> et ouvre une PR (en brouillon si ce n'est pas fini), jamais de push direct sur main. À la fin de chaque session, ajoute en haut de docs/ben/journal.md 3 à 5 lignes datées : ce que j'ai fait, ce que j'ai décidé, ce qui attend Emil, avec les liens des PR. Ne touche jamais aux PR et branches d'Emil ni des agents (branches agents/ et claude/). Respecte les règles d'Emil du fichier PASSATION.md.
3. Le journal docs/ben/journal.md est poussé avec ta PR : Emil le voit sur GitHub, dans le tableau de suivi (section « Qui fait quoi ») et dans ses notifications.
4. Si tu travailles hors du dépôt (mails, recherches), résume-le quand même dans le journal.

**Fichiers** : `docs/projet/` = tout le dossier de travail (prospection, maquettes, pub, carte, caisse, tableau de suivi…). Ces fichiers ne sont pas publiés sur le site (`.vercelignore`).
