---
name: securite-site
description: Audit sécurité tassenette.fr du 01/12/2026 (PR #11, migration Supabase, actions d'Emil)
metadata:
  type: project
  modified: 2026-12-01T11:10:42.592Z
---
01/12/2026 : audit sécurité. PR #11 fusionnée et en prod le 01/12 (fichiers internes exclus via .vercelignore, API /pilotage/ GET seul + délai 1 s, CSP complétée, security.txt). Supabase (appliqué le 01/12) : medianes via schéma prive non exposé, sans mélange démo/réel ; tables de référence en lecture seule. Déplacement de pg_net (drop/recreate) refusé à la confirmation : laissé dans public, alerte sans gravité. Supabase est sur l'offre gratuite : pas de protection contre les mots de passe fuités, donc longueur minimale de 10 à régler par Emil. La fonction releve peut être déclenchée avec la clé publique, mais une seule fois toutes les 20 h (risque accepté).
Les outils Vercel n'ont pas le droit d'écrire les variables d'environnement : Emil colle lui-même PILOTAGE_CLE.
**How to apply:** ne pas remettre de fichiers internes hors de .vercelignore ; medianes doit rester appelable sans compte (/carte/, /mes-prix/).
