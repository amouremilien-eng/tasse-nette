// Tasse Nette · consentement + Google Tag Manager (CMP restrictive, Consent Mode v2 « basique » : AUCUN appel Google avant un accord explicite).
// Renseigner l'identifiant du conteneur GTM ci-dessous (ex. 'GTM-ABC1234'). Vide = aucune bannière, aucun traceur.
const TN_GTM_ID = 'GTM-WHS7TCMX';
(function () {
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  // Événements métier, utilisables dans GTM (déclencheur « Événement personnalisé »). Sans consentement : restent dans la page, rien n'est envoyé.
  window.tnEvent = (name, params = {}) => dataLayer.push({ event: name, ...params });
  // Origine de la visite (1re page de la session) : gardée le temps de l'onglet, jointe seulement si le visiteur envoie un formulaire.
  try {
    if (!sessionStorage.getItem('tn-origine')) {
      const q = new URLSearchParams(location.search), r = document.referrer ? new URL(document.referrer).host : '';
      const src = q.get('utm_source') || (r && r !== location.host ? r.replace(/^www\./, '') : 'direct');
      sessionStorage.setItem('tn-origine', JSON.stringify({ origine: (src + (q.get('utm_campaign') ? ' / ' + q.get('utm_campaign') : '')).slice(0, 120), page_entree: location.pathname.slice(0, 200) }));
    }
  } catch (e) {}
  window.tnOrigine = () => { try { return JSON.parse(sessionStorage.getItem('tn-origine')) || {}; } catch (e) { return {}; } };
  // Navigateurs de l'équipe (ouverture de /pilotage/) : jamais mesurés, pour ne pas fausser les chiffres.
  let interne = false; try { interne = localStorage.getItem('tn-interne') === '1'; } catch (e) {}
  // Mesure sans cookie (Vercel Web Analytics) : compte toutes les visites, même sans « Accepter ». Production uniquement.
  if (location.hostname === 'www.tassenette.fr' && !interne) { window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); }; const v = document.createElement('script'); v.defer = true; v.src = '/_vercel/insights/script.js'; document.head.appendChild(v); }
  // GA4 uniquement sur le vrai site : les aperçus Vercel et l'ancienne adresse ne faussent plus les chiffres.
  if (!TN_GTM_ID || interne || location.hostname !== 'www.tassenette.fr') return;

  const CLE = 'tn-consentement', DUREE = 182 * 86400e3; // 6 mois, recommandation CNIL
  // Choix : { a: mesure d'audience, p: publicité }. Ancien format : 'ok' = audience seule (le texte d'alors excluait la pub), 'refus' = rien.
  const lire = () => { try { const v = JSON.parse(localStorage.getItem(CLE)); if (!v || Date.now() - v.t >= DUREE) return null; const c = v.choix; return c === 'ok' ? { a: true, p: false } : c === 'refus' ? { a: false, p: false } : (c && typeof c === 'object' ? { a: !!c.a, p: !!c.p } : null); } catch (e) { return null; } };
  const ecrire = (choix) => { try { localStorage.setItem(CLE, JSON.stringify({ choix, t: Date.now() })); } catch (e) {} };
  const etat = (c) => { const g = (x) => (x ? 'granted' : 'denied'); return { analytics_storage: g(c.a), ad_storage: g(c.p), ad_user_data: g(c.p), ad_personalization: g(c.p) }; };
  // Mode « basique » : tout est refusé par défaut et GTM n'est chargé qu'après un accord (audience ou publicité).
  // Sans accord : aucun script Google/Meta, aucun cookie, aucun signal envoyé. Dans GTM, chaque balise exige en plus son consentement.
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied', security_storage: 'granted', wait_for_update: 500 });
  gtag('set', 'ads_data_redaction', true);
  let actuel = lire();
  if (actuel) gtag('consent', 'update', etat(actuel)); // choix déjà fait : appliqué avant le chargement de GTM
  let charge = false;
  const chargerGTM = () => {
    if (charge) return; charge = true;
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(TN_GTM_ID);
    document.head.appendChild(s);
  };
  const accord = (c) => !!(c && (c.a || c.p));
  window.tnPub = () => !!(actuel && actuel.p); // conversion Google Ads : seulement avec l'accord « publicité »
  if (accord(actuel)) chargerGTM();
  function appliquer(c) {
    const avant = actuel; actuel = c; ecrire(c);
    gtag('consent', 'update', etat(c));
    // Retrait d'un accord : on recharge pour couper les scripts déjà lancés.
    if (avant && ((avant.a && !c.a) || (avant.p && !c.p))) return location.reload();
    if (!accord(c)) return; // refus : GTM n'est jamais chargé
    chargerGTM();
    // Déclencheur GTM « tn_consentement » : relance les balises qui attendaient l'accord sur cette page (pixel Meta…).
    dataLayer.push({ event: 'tn_consentement', consent_audience: c.a ? 'oui' : 'non', consent_pub: c.p ? 'oui' : 'non' });
  }
  function banniere() {
    if (document.getElementById('tn-cookies')) return;
    const b = document.createElement('div'); b.id = 'tn-cookies'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Choix des cookies');
    b.innerHTML = '<p><b>Des cookies pour améliorer le site ?</b> Avec votre accord, nous mesurons les visites (Google Analytics) et l’efficacité de nos publicités (Google Ads, Meta). Vos données de café ne sont jamais concernées. <a href="/confidentialite/#cookies">En savoir plus</a></p>'
      + '<fieldset hidden><label><input type="checkbox" name="a"> Mesure d’audience <small>Google Analytics</small></label><label><input type="checkbox" name="p"> Publicité <small>Google Ads, Meta</small></label></fieldset>'
      + '<div><button type="button" data-c="refus">Tout refuser</button><button type="button" data-c="ok">Tout accepter</button></div><button type="button" class="tn-perso" data-c="perso">Choisir par finalité</button>';
    const st = document.createElement('style');
    st.textContent = '#tn-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:#fffaf1;color:#3a281d;border-radius:20px;box-shadow:0 18px 50px -20px rgba(58,40,29,.55);padding:18px 20px;font:14.5px/1.5 Inter,system-ui,sans-serif}#tn-cookies p{margin:0 0 14px}#tn-cookies a{color:#6b4226}#tn-cookies fieldset{border:0;padding:0;margin:0 0 14px;display:grid;gap:8px}#tn-cookies fieldset[hidden]{display:none}#tn-cookies label{display:flex;align-items:center;gap:8px;font-weight:600}#tn-cookies input{accent-color:#6b4226;width:18px;height:18px}#tn-cookies small{font-weight:400;color:#7a6556}#tn-cookies div{display:flex;gap:10px;flex-wrap:wrap}#tn-cookies button{flex:1;border-radius:999px;padding:11px 14px;font:600 14.5px Inter,system-ui,sans-serif;cursor:pointer;border:1.5px solid #6b4226;background:#fffaf1;color:#6b4226;white-space:nowrap}#tn-cookies .tn-perso{display:block;flex:none;margin:12px auto 0;border:0;background:none;padding:4px;font-weight:600;text-decoration:underline;text-underline-offset:3px}';
    document.head.appendChild(st); document.body.appendChild(b);
    const fs = b.querySelector('fieldset');
    if (actuel) { fs.elements.a.checked = actuel.a; fs.elements.p.checked = actuel.p; }
    b.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('button'); const c = btn && btn.dataset.c; if (!c) return;
      if (c === 'perso') { fs.hidden = false; btn.dataset.c = 'enreg'; btn.textContent = 'Enregistrer'; return; }
      const choix = c === 'ok' ? { a: true, p: true } : c === 'refus' ? { a: false, p: false } : { a: fs.elements.a.checked, p: fs.elements.p.checked };
      b.remove(); appliquer(choix);
    });
  }
  // Lien « Gérer les cookies » : n'importe quel élément avec data-tn-cookies rouvre la bannière.
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-tn-cookies]')) { e.preventDefault(); banniere(); } });
  if (!actuel) (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', banniere) : banniere());
})();

// Suivi automatique de chaque action (jamais de texte saisi, ni e-mail, ni mot de passe).
(function () {
  const ev = (name, p) => window.tnEvent(name, Object.assign({ page_type: (location.pathname.split('/')[1] || 'accueil') }, p));
  const txt = (el) => (el.getAttribute('aria-label') || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const zone = (el) => { const z = el.parentElement && el.parentElement.closest('[id],header,footer,nav,section,main'); return z ? (z.id || z.tagName.toLowerCase()) : ''; };
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('a,button,summary,[role=tab],path[data-c],li[data-k],[data-tn-cookies]');
    if (!el || el.closest('#tn-cookies')) return;
    if (el.tagName === 'SUMMARY') return; // géré par « toggle »
    const href = el.getAttribute && el.getAttribute('href');
    let nom = 'clic', dest = '';
    if (href) { try { const u = new URL(href, location.href); dest = u.host === location.host ? u.pathname + u.hash : u.host; if (u.host !== location.host) nom = 'lien_sortant'; } catch (x) {} }
    if (/^(mailto|tel):/.test(href || '')) { nom = 'contact_clic'; dest = href.split(':')[0]; }
    if (el.matches('[role=tab]')) nom = 'onglet';
    const lib = el.matches('path[data-c]') ? 'departement ' + el.dataset.c : el.matches('li[data-k]') ? 'classement ' + el.dataset.k : txt(el);
    ev(nom, { libelle: lib, zone: zone(el), destination: dest });
  }, true);
  document.addEventListener('toggle', (e) => { if (e.target.tagName === 'DETAILS' && e.target.open) ev('faq_ouverte', { libelle: txt(e.target.querySelector('summary')), zone: zone(e.target) }); }, true);
  const vus = new WeakSet();
  document.addEventListener('focusin', (e) => { const f = e.target.form || e.target.closest('form,#calc'); if (f && !vus.has(f) && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { vus.add(f); ev(f.id === 'calc' || f.closest('#calc') ? 'calculateur_debut' : 'formulaire_debut', { zone: f.id || zone(f) }); } });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t.tagName) return;
    const label = (t.id && document.querySelector('label[for="' + t.id + '"]')) ? txt(document.querySelector('label[for="' + t.id + '"]')) : t.id;
    if (t.tagName === 'SELECT') ev('choix', { libelle: label, valeur: (t.options[t.selectedIndex] || {}).text || '', zone: zone(t) });
    else if (t.type === 'checkbox' || t.type === 'radio') ev('choix', { libelle: label || txt(t.closest('label') || t), valeur: t.checked ? 'oui' : 'non', zone: zone(t) });
    else if (t.type === 'number') ev('saisie_chiffre', { libelle: label, zone: zone(t) });
  }, true);
  // Conversion Google Ads « envoi de formulaire » (extrait fourni par Google Ads). Passe par gtag → Google tag chargé par GTM :
  // envoyée seulement avec l'accord « publicité » (sinon rien). Pas de redirection ici, les formulaires sont gérés en JS.
  // Exclus : connexion, compte et pilotage (pas des prospects).
  const PAS_PROSPECT = /^\/(connexion|espace|pilotage)\//;
  document.addEventListener('submit', (e) => {
    const zf = e.target.id || zone(e.target);
    ev('formulaire_envoi', { zone: zf });
    if (!PAS_PROSPECT.test(location.pathname) && window.tnPub && window.tnPub()) try { window.gtag('event', 'conversion_event_submit_lead_form', { form_zone: zf, page_type: (location.pathname.split('/')[1] || 'accueil') }); } catch (x) {}
  }, true);
  const obs = new MutationObserver(() => { const m = document.getElementById('msg'); if (m && m.classList.contains('err') && m.dataset.vu !== m.textContent) { m.dataset.vu = m.textContent; ev('erreur_formulaire', { libelle: m.textContent.slice(0, 100) }); } });
  const go = () => { const m = document.getElementById('msg'); if (m) obs.observe(m, { attributes: true, childList: true, characterData: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
