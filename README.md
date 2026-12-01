# Tasse Nette

Tableau de bord pour coffee shops indépendants. Site statique (aucune compilation), prêt pour Vercel.

| Page | Dossier | Données |
|---|---|---|
| Accueil | `/` | — |
| Ma caisse | `caisse/` | ventes SumUp (`sumup-sync.js`), recettes |
| Énergie | `energie/` | relevé Linky (CSV Enedis) |
| Le marché | `marche/` | fonction Supabase `cours` (bourses ICE via Yahoo, BCE, FRED, Eurostat) |
| Mes prix | `mes-prix/` | fonction SQL `medianes` |
| La carte | `carte/` | fonction SQL `medianes` |

## Supabase

Projet `tasse-nette-marche` (Paris). Séparé du projet « App Café », à ne pas toucher.

- `supabase/migrations/` : tables des cafés, factures, prix, médianes (règle : une zone n'apparaît qu'à partir de 5 cafés) et prix catalogue.
- `supabase/functions/cours` : cours des matières premières, public.
- `supabase/functions/releve` : relève les prix publiés sur les sites des fournisseurs (respecte robots.txt).
- `supabase/seed/cafes-demo.sql` : cafés fictifs pour la démo. À retirer avec `delete from cafes where demo;`.

## Déployer sur Vercel

Importer ce dépôt dans Vercel, préréglage « Other », sans commande de compilation ni dossier de sortie.

## À savoir

Les cours viennent de Yahoo Finance, qui n'autorise pas l'usage commercial : à remplacer par un flux sous licence avant la mise en vente.

## Pilotage du site (`/pilotage/`)

Tableau de bord GA4 réservé à l'équipe (trafic + parcours visite → outil → clic → inscription). La fonction `api/ga4.js` lit l'API Google Analytics Data avec un compte de service. Variables Vercel :

- `GA4_PROPERTY_ID` : numéro de la propriété GA4 (Admin › Détails de la propriété).
- `GA4_SERVICE_ACCOUNT` : contenu complet du fichier JSON du compte de service (lecteur sur la propriété).
- `PILOTAGE_CLE` : mot de passe demandé par la page.
- `VERCEL_TOKEN` : jeton Vercel en lecture, pour les visites comptées sans cookie (`api/vercel.js`).
- `SUPABASE_SECRET_KEY` : clé secrète Supabase, pour la liste des contacts (`api/contacts.js` : inscriptions cafés + demandes partenaires).

Sans ces variables, la page affiche des données d'exemple. Ouvrir `/pilotage/` marque le navigateur comme interne : `assets/suivi.js` n'y charge plus GTM.

## Brancher les caisses (`/caisse/` + `api/caisse.js`)

Le café connecté clique « Brancher SumUp » (ou Zettle), autorise Tasse Nette chez sa caisse, et ses vraies ventes remplacent l'exemple. Lecture seule. Les jetons sont chiffrés (AES-256-GCM) avant d'être enregistrés dans la table `caisses_connectees` (migration `20261201200000`), que seule la clé secrète peut lire.

Adresse de retour à déclarer chez chaque caisse : `https://www.tassenette.fr/api/caisse?action=retour`

Variables Vercel :

- `CAISSE_CLE` : 32 caractères aléatoires ou plus (`openssl rand -base64 32`). La changer débranche toutes les caisses.
- `SUPABASE_SECRET_KEY` : déjà utilisée par `/pilotage/`.
- SumUp : `SUMUP_CLIENT_ID`, `SUMUP_CLIENT_SECRET` (appli OAuth créée sur me.sumup.com > Développeurs). `SUMUP_SCOPES` facultatif, par défaut `user.profile_readonly transactions.history sales.read`.
- Zettle : `ZETTLE_CLIENT_ID`, `ZETTLE_CLIENT_SECRET` (appli publique créée sur developer.zettle.com, droit `READ:PURCHASE`).

Une caisse sans ses identifiants s'affiche « bientôt ». Toutes les caisses passent par le même format de vente et le même calcul (`api/_caisses/rapport.js`, aussi utilisé par `caisse/sumup-sync.js`). Pour en ajouter une : un fichier dans `api/_caisses/` sur le modèle de `zettle.js`.

Lightspeed (K-Series) et Zelty n'ont pas d'accès libre : Lightspeed demande un accès partenaire validé, Zelty une inscription à sa place de marché pour obtenir une clé API par restaurant.
