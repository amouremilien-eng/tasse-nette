---
name: pub-meta-openai
description: Stratégie pub payante Tasse Nette (Meta + OpenAI Ads/ChatGPT) proposée le 30/11/2026, rien lancé
metadata:
  type: project
  modified: 2026-11-30T18:34:01.094Z
---

30/11/2026 : stratégie proposée à Emil, aucune campagne lancée ni dépense engagée (attendre son accord).
- OpenAI Ads (ChatGPT) : self-serve ouvert en France depuis le 31/08/2026 (ads.openai.com), mini 15 €/jour/campagne, CPC conseillé 3-5 $, pas de ciblage perso en UE (contexte + langue + lieu), « context hints », pubs vues seulement par les comptes Free/Go adultes. Pixel OpenAI + Conversions API, après consentement.
- Plan de test : 2 semaines, Meta ~10 €/j + OpenAI 15 €/j (~350 € au total), destination tassenette.fr/ma-fiche/ avec UTM, KPI = coût par fiche demandée (sign_up).
- Fichiers prêts : coffee-shops/14-pub/ (gtm-import-pub-meta-openai.json : pixel Meta + Lead/Contact, balises OpenAI en pause à compléter ; campagnes.md : textes, UTM, ciblage). Emil a dit « vas y » le 30/11 pour la préparation.
- Reste avant pub : Emil se connecte à Facebook pour que Claude configure le Business Manager (portefeuille, logo, page, compte pub EUR/Paris, domaine) ; catégorie « publicité » dans la bannière cookies.
- 30/11 20 h 35 : Brevo configuré via le Chrome d'Emil : domaine tassenette.fr authentifié (DNS OVH : brevo-code TXT, DKIM brevo1/brevo2 CNAME, _dmarc p=none), expéditeur « Tasse Nette <fiche@tassenette.fr> » vérifié. SMTP Supabase rempli (smtp-relay.brevo.com:587, login dans Brevo) ; clé collée par Emil. Modèles FR Confirm signup + Magic link en place, limite 100 e-mails/h. Test 30/11 20 h 40 : e-mail reçu en boîte de réception (pas en spam) sur amouremilien@gmail.com. Prérequis e-mail LEVÉ.
- 30/11 21 h : Emil choisit Google Ads (budget max 30 €) plutôt que Meta/OpenAI. Campagne Recherche préparée dans son Chrome (brouillon, compte Google Ads lié à GA4) : France, sans Display ni partenaires, 14 mots-clés en expression (coût de revient café, marge coffee shop…), 10 titres + 4 descriptions → /ma-fiche/, enchère Clics CPC max 1,20 €, 3 €/jour, aucune offre de crédit choisie (exige 400 € de dépense). Reste à Emil : moyen de paiement + publier, puis mettre en pause après ~10 jours. Meta BM : interface en anglais, logo du portefeuille posé ; infos légales et page Facebook en attente.
- 30/11 21 h 50 : campagne renommée « Tasse Nette Test 1 » (en pause). 4 groupes : Coût de revient & marge / Prix de vente / Logiciel & gestion / Ouverture & rentabilité, chacun RSA → /ma-fiche/. 17 négatifs (cbd, emploi…), 6 liens annexes, 4 accroches, extraits Services. Réseau Recherche seul, ciblage « Présence » 22 villes. Emil (media trader) exige une enchère à la conversion : « Maximiser les conversions ». Conversions : 12 GA4 parasites retirées ; principale = formulaire_debut ; secondaires = clic_inscription, calculateur_debut/utilise, saisie_chiffre. À faire : marquer sign_up + demande_contact en événements clés GA4 dès le 1er déclenchement puis importer en principales. Logo/nom dans les annonces : vérification annonceur Google à faire par Emil.
- 30/11 22 h : logos Google prêts (coffee-shops/14-pub/logo-google/, carré 1200 + paysage 1200x300) ; à ajouter comme assets logo + nom dès qu'Emil a fini la vérification annonceur. PR #8 : icônes PNG/ICO + logo PNG JSON-LD (favicon dans résultats naturels).
- 30/11 22 h 15 : nom « Tasse Nette » + logo (tasse) ajoutés à la campagne Test 1, en examen Google.
