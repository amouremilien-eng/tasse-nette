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
