# Module « Le marché » : étude (29/11/2026)

## Concurrence
- Suivre les cours seuls, ça existe déjà et c'est gratuit : futures.coffee, l'appli C Market Coffee, Vespertool, Expana, Investing. **Inutile d'en faire un produit à part.**
- Suivre les prix fournisseurs à partir des factures, ça existe aussi : Inpulse, Koust, Melba, Supy, xtraCHEF (Toast).
- Ce qu'on n'a pas trouvé : un outil qui convertit les cours en impact en € sur les boissons d'un café, à partir de ses recettes et de ses ventes en caisse, avec le délai avant répercussion par le fournisseur. → **c'est un module de Tasse Nette, pas un produit séparé.**

## Données gratuites
| Ingrédient | Source | Fréquence |
|---|---|---|
| Arabica, robusta, cacao, sucre | Banque mondiale « Pink Sheet » via FRED (PCOFFOTMUSDM, PCOFFROBUSDM, PCOCOUSDM, PSUGAEEUSDM), indicateur OIC | mensuelle |
| Lait | FranceAgriMer (prix producteur), indice FAO produits laitiers | mensuelle |
| Gobelets | Insee, prix de production papier-carton | mensuelle |
| Électricité | Tarif bleu CRE (déjà utilisé pour Linky) | 2 fois/an |
| Euro-dollar | BCE | quotidienne |
Les cours quotidiens des bourses (ICE) sont payants. Le mensuel suffit : les fournisseurs répercutent en 1 à 6 mois.

## À faire pour passer en réel
1. Petit script qui récupère les séries (FRED + Eurostat + BCE) une fois par semaine.
2. Lier aux recettes de 6-caisse/recettes.json (grammes de café, ml de lait).
3. Faire valider le délai de répercussion par 2 ou 3 cafés pilotes.

## Mise en place (29/11 soir)
- Le tableau utilise les **vrais cours** (jusqu'à septembre 2026), stockés dans donnees-marche.json et intégrés à la page.
- Séries : FRED PCOFFOTMUSDM, PCOFFROBUSDM, PCOCOUSDM, PSUGAISAUSDM, EXUSEU, CP0114FRM086NEST ; Eurostat sts_inpp_m (FR, C17, PRC_PRR, I21).
- Mise à jour : une fois par mois (les sources sont mensuelles), récupérées via le navigateur du Mac d'Emil.
- Recettes et ventes : encore celles d'un café d'exemple.

## Cours en direct et régions (29/11, 21 h)
- Cours du jour : arabica (KC=F), cacao (CC=F), sucre (SB=F) via Yahoo Finance, gratuit mais sans CORS, donc il faut un petit serveur : api/cours/index.ts (fonction Supabase, prête à déployer). Robusta : pas de cours du jour gratuit, on garde la Banque mondiale (mensuel).
- Yahoo n'autorise pas l'usage commercial : avant de vendre, prendre un flux sous licence (Barchart, Nasdaq Data Link…).
- Euro-dollar : BCE, lu en direct par la page (pas besoin de serveur).
- Régions : la bourse est la même partout ; ce qui change, c'est le prix d'achat. La page demande la région et les prix des factures (café, lait, chocolat, gobelet). Sans facture : écart moyen Insee 2022 sur l'alimentation (région parisienne +7,2 %, Corse +14 %). Insee ne publie pas d'écart plus fin par région. Le prix du lait par région existe chez FranceAgriMer, mais seulement en PDF.
