// Tasse Nette · consentement + Google Tag Manager (mode « basique » : GTM n'est chargé qu'après « Accepter »).
// Renseigner l'identifiant du conteneur GTM ci-dessous (ex. 'GTM-ABC1234'). Vide = aucune bannière, aucun traceur.
const TN_GTM_ID = 'GTM-WHS7TCMX';
(function () {
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  // Événements métier, utilisables dans GTM (déclencheur « Événement personnalisé »). Rien ne part sans consentement.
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
  const lire = () => { try { const v = JSON.parse(localStorage.getItem(CLE)); return v && Date.now() - v.t < DUREE ? v.choix : null; } catch (e) { return null; } };
  const ecrire = (choix) => { try { localStorage.setItem(CLE, JSON.stringify({ choix, t: Date.now() })); } catch (e) {} };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
  let charge = false;
  function chargerGTM() {
    if (charge) return; charge = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(TN_GTM_ID);
    document.head.appendChild(s);
  }
  function banniere() {
    if (document.getElementById('tn-cookies')) return;
    const b = document.createElement('div'); b.id = 'tn-cookies'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookies de mesure d’audience');
    b.innerHTML = '<p><b>Un cookie pour améliorer le site ?</b> Avec votre accord, nous mesurons les visites avec Google Analytics pour savoir quelles pages sont utiles. Aucune publicité, et vos données de café ne sont jamais concernées. <a href="/confidentialite/#cookies">En savoir plus</a></p><div><button type="button" data-c="refus">Refuser</button><button type="button" data-c="ok">Accepter</button></div>';
    const st = document.createElement('style');
    st.textContent = '#tn-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:#fffaf1;color:#3a281d;border-radius:20px;box-shadow:0 18px 50px -20px rgba(58,40,29,.55);padding:18px 20px;font:14.5px/1.5 Inter,system-ui,sans-serif}#tn-cookies p{margin:0 0 14px}#tn-cookies a{color:#6b4226}#tn-cookies div{display:flex;gap:10px}#tn-cookies button{flex:1;border-radius:999px;padding:11px 14px;font:600 14.5px Inter,system-ui,sans-serif;cursor:pointer;border:1.5px solid #6b4226;background:#fffaf1;color:#6b4226}#tn-cookies button[data-c=ok]{background:#6b4226;color:#fff8ee}';
    document.head.appendChild(st); document.body.appendChild(b);
    b.addEventListener('click', (e) => { const c = e.target.dataset && e.target.dataset.c; if (!c) return; ecrire(c); b.remove(); if (c === 'ok') chargerGTM(); });
  }
  // Lien « Gérer les cookies » : n'importe quel élément avec data-tn-cookies rouvre la bannière.
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-tn-cookies]')) { e.preventDefault(); try { localStorage.removeItem(CLE); } catch (x) {} if (charge) location.reload(); else banniere(); } });
  const choix = lire();
  if (choix === 'ok') chargerGTM();
  else if (choix !== 'refus') (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', banniere) : banniere());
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
  document.addEventListener('submit', (e) => ev('formulaire_envoi', { zone: e.target.id || zone(e.target) }), true);
  const obs = new MutationObserver(() => { const m = document.getElementById('msg'); if (m && m.classList.contains('err') && m.dataset.vu !== m.textContent) { m.dataset.vu = m.textContent; ev('erreur_formulaire', { libelle: m.textContent.slice(0, 100) }); } });
  const go = () => { const m = document.getElementById('msg'); if (m) obs.observe(m, { attributes: true, childList: true, characterData: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
