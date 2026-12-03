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

**Square** (`api/_caisses/square.js`) : appli gratuite sur developer.squareup.com, droits `MERCHANT_PROFILE_READ ORDERS_READ`, même adresse de retour. Variables : `SQUARE_CLIENT_ID` (Application ID), `SQUARE_CLIENT_SECRET`, et `SQUARE_ENV=sandbox` pour tester.

**Toutes les autres caisses : `/brancher-ma-caisse/`.** Le café choisit sa caisse ; sans branchement direct, il dépose l'export de ses ventes (CSV ou .xlsx). `assets/import-ventes.js` lit le fichier dans le navigateur, reconnaît les colonnes (produit, quantité, montant, date, heure, ticket ; modifiables à la main) et n'envoie que les lignes utiles à `POST /api/caisse?action=import`, qui renvoie le même rapport. Rien n'est enregistré. Tests : `node --test tests/*.test.js`.

Lightspeed (K-Series) et Zelty n'ont pas d'accès libre : Lightspeed demande un accès partenaire validé, Zelty une inscription à sa place de marché pour obtenir une clé API par restaurant.

## Moteur de coût par produit (`assets/moteur.js`)

Calcul générique, valable pour tout commerce qui transforme ce qu'il vend (café, boulangerie, bar, glacier…) :
coût complet = matière (recette × prix d'achat, pertes comprises) + coûts partagés répartis (électricité, personnel d'un créneau…),
puis marge, prix conseillé et impact d'une hausse d'un prix d'achat.

- `TNMoteur.analyser({ ingredients, produits, partages, ventes, tva })` : coût, marge et taux par produit, 3 conseils de prix.
- `TNMoteur.impact(entree, 'cafe', 0.15)` : ce que coûte une hausse de 15 % du café, par produit et sur la période.
- Coûts partagés répartis au volume ou au temps de préparation (`secondes`), pour le personnel par créneau.
- Profils de démarrage : `assets/moteur/profils.json` (coffee shop, boulangerie, bar à cocktails).
- La fiche de rentabilité (`/ma-fiche/`) l'utilise déjà, avec des résultats identiques à l'ancien calcul.
- Tests : `node --test tests/*.test.js`.
