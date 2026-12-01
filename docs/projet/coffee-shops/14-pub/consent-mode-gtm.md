# Consent Mode v2 avancé : étapes dans GTM (GTM-WHS7TCMX)

Le site pose déjà « tout refusé » avant GTM et met à jour le consentement au clic (PR consent mode).

1. Admin > Paramètres du conteneur > cocher « Activer la vue d'ensemble du consentement ».
2. Balises Google (balise Google GA4, événements GA4, Google Ads, Remarketing) : Paramètres avancés > Paramètres d'autorisation > « Aucune autorisation supplémentaire requise ». Elles gèrent seules le consentement (pings sans cookie avant accord).
3. Pub Meta/OpenAI : Importer `gtm-import-pub-meta-openai-v2-consentement.json` (Fusionner > Remplacer). Chaque balise exige ad_storage + ad_user_data ; le pixel de base se déclenche aussi sur l'événement `tn_consentement` (accord donné en cours de visite).
   Si vous n'importez pas : sur CHAQUE balise non Google, « Exiger une autorisation supplémentaire » > ad_storage, ad_user_data.
4. Aperçu (Preview) : onglet « Consentement » = tout « Refusé » au chargement ; Meta « Bloqué par le consentement » ; après « Tout accepter », Meta se déclenche.
5. Publier.

Règle : aucune balise non Google sans « autorisation supplémentaire ». Jamais de pixel avant l'accord (RGPD/CNIL).
