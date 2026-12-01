# Administratif : le minimum avant le premier client

Les montants et seuils ci-dessous sont à revérifier sur les sites officiels au moment de faire les démarches.

## 1. Statut : micro-entreprise (déjà créée par Emil)
- **À vérifier :** que l'activité déclarée couvre « création de sites internet et conseil aux commerces ». Sinon, ajouter l'activité (modification gratuite sur formalites.entreprise.gouv.fr).
- **Cotisations :** déclarer le chiffre d'affaires encaissé sur autoentrepreneur.urssaf.fr, comme pour l'activité actuelle.
- **TVA :** pas de TVA tant que le chiffre d'affaires total reste sous le seuil de franchise. Mention obligatoire : « TVA non applicable, art. 293 B du CGI ».
- **Benjamin :** la micro-entreprise est à un seul nom. Pour partager les revenus à deux officiellement plus tard, passer en société (SAS) avec un comptable.
- **Paiement des abonnements :** Stripe ou GoCardless (prélèvement SEPA mensuel), avec le SIRET existant.

## 2. Modèle de devis
```
DEVIS N° 2026-001                                   Date : __/__/2026
[Nom prénom] – [Nom commercial]                     Valable 30 jours
[Adresse] – SIRET : [en cours d'immatriculation / numéro]
E-mail : [adresse]

Client : [Nom du café], [adresse], [nom du gérant]

| Prestation                                      | Qté | Prix      |
|-------------------------------------------------|-----|-----------|
| Création du site (5 pages, mobile, mise en ligne)| 1   | 490,00 €  |
| Abonnement site (hébergement, mises à jour)     | /mois | 29,00 € |
| Tableau de bord coût par tasse et énergie       | /mois | 39,00 € |
|   (1er mois offert, sans engagement)            |     |           |
| Gestion pub Instagram/Facebook + suivi GTM      | /mois | 150,00 € |
|   (budget publicitaire payé directement par le client) |  |      |

Total à la commande : ___ €      Puis : ___ €/mois
TVA non applicable, art. 293 B du CGI.
Acompte de 30 % à la signature pour le site, solde à la mise en ligne.
Bon pour accord, date et signature du client :
```

## 3. Mentions obligatoires sur chaque facture
Numéro unique et chronologique · date · nom, adresse et SIRET · nom et adresse du client · détail de chaque prestation et prix · total · « TVA non applicable, art. 293 B du CGI » · date limite de paiement · pénalités de retard et « indemnité forfaitaire de 40 € pour frais de recouvrement ».
La facture électronique devient progressivement obligatoire en France : vérifier le calendrier pour les micro-entreprises sur impots.gouv.fr et choisir un outil de facturation compatible (beaucoup sont gratuits pour les petits volumes).

## 4. Conditions de vente (à joindre au devis)
1. **Objet :** création de site, abonnement au tableau de bord et gestion de publicité pour le café client.
2. **Durée :** abonnements mensuels sans engagement, résiliables par simple e-mail avant la fin du mois en cours.
3. **Site :** une première version sous 7 jours après réception des contenus, deux séries de corrections incluses. Le client reste propriétaire de ses textes, photos et de son nom de domaine.
4. **Tableau de bord :** les chiffres sont des estimations calculées à partir des données fournies (relevé Linky, prix d'achat). Ils aident à décider mais ne remplacent pas un expert-comptable.
5. **Publicité :** le budget publicitaire est payé directement par le client à Meta. Aucun résultat de ventes n'est garanti.
6. **Paiement :** à 30 jours. Retard : pénalités au taux légal et indemnité forfaitaire de 40 €.
7. **Données :** voir l'accord ci-dessous. Aucune donnée n'est revendue ni partagée.

## 5. Accord pour lire les données Linky
Deux façons de faire, de la plus simple à la plus automatique :

**A. Sans contrat (pour démarrer) :** le gérant télécharge lui-même son relevé depuis son espace client Enedis (« Mes mesures » puis « Télécharger », courbe de charge au pas de 30 min) et nous l'envoie par e-mail. On le charge dans la démo. Il faut d'abord qu'il active l'enregistrement de la courbe de charge dans son espace Enedis, sinon seules les données journalières sont disponibles.

**B. Automatique (plus tard, à partir de plusieurs clients) :** devenir partenaire Enedis via le service Data Connect pour récupérer les données chaque jour avec l'accord du client en ligne. Démarche plus longue : contrat avec Enedis et exigences de sécurité.

Modèle d'accord (version A) :
```
Je soussigné(e) [Nom], gérant(e) de [Nom du café], SIRET [numéro],
autorise [Nom de la micro-entreprise] à utiliser les relevés de consommation
électrique de mon établissement (compteur Linky, PRM n° [__________])
que je lui transmets, dans le seul but de calculer mon coût par boisson
et mes pistes d'économies d'énergie.
Ces données ne seront ni revendues ni transmises à des tiers. Je peux
retirer cet accord à tout moment par e-mail ; elles seront alors supprimées
sous 30 jours.
Fait à ______, le __/__/____                       Signature :
```

## 6. RGPD, version courte
Garder la liste des données conservées par client (relevés, prix d'achat, contacts), où elles sont stockées et quand elles sont supprimées (30 jours après la fin de l'abonnement). Sur le site d'un café, si on installe Google Tag Manager : bandeau cookies avec un bouton « Refuser » aussi visible que « Accepter » (règle CNIL).
