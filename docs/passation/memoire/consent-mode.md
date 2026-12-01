---
name: consent-mode
description: tassenette.fr uses Google Consent Mode v2 advanced (PR #13, 01/12/2026); pixels before consent refused as illegal
metadata:
  type: project
  modified: 2026-12-01T12:13:35.195Z
---

01/12/2026: Consent Mode v2 « avancé » in assets/suivi.js (PR #13). GTM loads for everyone with all consent denied by default; banner has two categories (audience → analytics_storage, publicité → ad_*), pushes event `tn_consentement`.
Emil asked to fire pixels before the CMP: refused (RGPD/CNIL). Never fire non-Google tags (Meta, OpenAI) before consent.
**How to apply:** every non-Google GTM tag needs "additional consent" ad_storage + ad_user_data. GTM steps: coffee-shops/14-pub/consent-mode-gtm.md.
GTM 01/12: consent overview enabled; container has only Google tags (GA4 event, Visits All Pages, Google Ads AW-18605034280), no Meta/OpenAI yet. Owner account amouremilien@gmail.com = Chrome authuser=1; rcncs58 has account-level access only (accepted 01/12). Import of the Meta/OpenAI v2 file must be done by Emil (file upload not possible via the browser tool).
