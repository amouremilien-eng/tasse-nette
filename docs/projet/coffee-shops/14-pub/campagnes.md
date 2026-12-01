# Campagnes de test Tasse Nette (2 semaines)

Rien n'est lancé. Budget : Meta 10 €/jour, OpenAI 15 €/jour (≈ 350 € au total).
Conversion suivie : inscription (sign_up) sur /ma-fiche/. Chiffre à suivre : coût par fiche demandée.

## Liens (avec UTM)
- Meta : https://www.tassenette.fr/ma-fiche/?utm_source=meta&utm_medium=paid_social&utm_campaign=fiche_test_dec26&utm_content={{ad.name}}
- OpenAI : https://www.tassenette.fr/ma-fiche/?utm_source=chatgpt&utm_medium=cpc&utm_campaign=fiche_test_dec26&utm_content=v1

## OpenAI Ads (ChatGPT)
Objectif : Clics (CPC), enchère de départ 3 $. France, français.
Indices de contexte : calculer le coût de revient d'un café ; prix de vente d'un latte en coffee shop ; marge sur les boissons d'un café ; fixer les prix de sa carte de café ; rentabilité d'un coffee shop ; ouvrir un coffee shop ; coût d'un cappuccino pour un bar ; augmentation du prix du café vert ; consommation électrique d'une machine à espresso ; logiciel de gestion pour café indépendant.

| | Titre (≤ 50) | Description (≤ 100) |
|---|---|---|
| A | Combien vous rapporte vraiment un latte ? | Coût, marge et prix conseillé pour chaque boisson de votre carte. Fiche gratuite, en 5 minutes. |
| B | Le coût de revient de votre carte de café | Vos 3 boissons les moins rentables et le bon prix pour chacune. Gratuit, sans engagement. |
| C | Vos prix de café sont-ils encore justes ? | Café, lait, gobelet, électricité : le vrai coût par tasse, boisson par boisson. Fiche gratuite. |

Visuel 1:1 : visuels/v1-latte-carre.png.

## Meta (Facebook + Instagram)
Ciblage (Meta 2026 : les centres d'intérêt ne sont plus que des suggestions, l'algorithme élargit seul) :
- 1 seul ensemble de pubs, France, Advantage+ audience activé, suggestions : café de spécialité, barista, torréfaction, restauration. Ne pas multiplier les ensembles : avec 10 €/jour, ça disperse l'apprentissage.
- C'est le visuel qui cible : « coffee shop », « latte », « marge par tasse » en tête de pub n'arrêtent que des gérants. D'où 4 formats différents à tester ensemble.
- Optimisation : semaine 1 sur l'événement DebutFiche (plus fréquent), semaine 2 sur Lead si au moins 10 inscriptions. Meta a besoin d'environ 50 conversions par semaine pour bien apprendre, impossible sur Lead avec ce budget.
- Placements : Instagram fil + stories en priorité (les gérants de coffee shops y sont), Facebook en complément.
- Reciblage (dès 100 visiteurs) : visiteurs du site sur 30 jours n'ayant pas demandé leur fiche, carrousel uniquement.

Texte A : Un latte vendu 4,50 € peut rapporter 3 € ou 1,80 € selon vos achats et votre machine. La fiche Tasse Nette calcule le coût et la marge de chaque boisson de votre carte, et vous indique les 3 à revoir en premier. Gratuit.
Titre : Votre fiche de rentabilité gratuite

Texte B : Café, lait, gobelet, électricité : combien vous coûte vraiment chaque tasse ? Renseignez votre carte et recevez le prix conseillé pour chaque boisson.
Titre : Le vrai coût de chaque tasse

Visuels (dossier visuels/) : v2-fiche-4x5 (fil), v3-story-9x16 (stories), v4-carrousel-1 à 6, v1-latte-carre. Tous portent « Exemple chiffré ».
Formats : carrousel (1 boisson par carte : latte, cappuccino, chaï, matcha) et vidéo écran de 15 s (saisie de la carte → fiche).

## Avant de lancer (Emil)
1. SMTP Supabase perso + modèles FR (sinon les inscrits ne reçoivent rien).
2. Bannière cookies et page confidentialité : ajouter une catégorie « publicité » (Meta, OpenAI).
3. Créer les comptes : Meta Business Manager + pixel ; ads.openai.com (vérification d'entreprise).
4. Importer gtm-import-pub-meta-openai.json dans GTM (Fusionner), remplacer l'ID pixel Meta, coller le code OpenAI dans les 2 balises en pause, prévisualiser, publier.
5. Arrêter une pub si plus de 30 € dépensés sans inscription.
