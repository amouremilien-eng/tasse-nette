# Branchement caisse (prototype)

Récupère les ventes réelles d'une caisse **SumUp** et calcule pour chaque boisson : nombre vendu, chiffre d'affaires, coût par tasse (matière + électricité), marge.

- `sumup-sync.js` : le script (Node 18+, aucune dépendance).
- `recettes.json` : coût matière de chaque boisson + prix du kWh, à remplir avec les prix du café.
- `exemple-ventes-sumup.json` : 14 jours de ventes fictives au format de l'API SumUp.
- `rapport-ventes.json` : le résultat en données.
- `modele-tableau.html` → `tableau-caisse.html` : le tableau de bord Tasse Nette du café, régénéré à chaque lancement (ajouter `--nom "Nom du café"`). Aperçu : `apercu-tableau-caisse.png`.

**Tester sans compte :** `node sumup-sync.js --mock`
**Avec un vrai café :** le café crée une clé API dans son espace SumUp (ou on passe par OAuth, droit `sales.read`), puis
`SUMUP_API_KEY=... SUMUP_MERCHANT=... node sumup-sync.js --jours 30 --linky releve.csv`
Avec `--linky`, l'électricité par tasse est mesurée sur les heures de vente ; sans, elle est estimée à 0,03 €.

API utilisée : `GET https://api.sumup.com/v1.0/merchants/{merchant_code}/sales` (lignes d'articles, pagination de 25).
À faire : vérifier les conditions d'accès d'une application tierce (OAuth), puis Zelty et Lightspeed (ou Chift, API unifiée payante).
