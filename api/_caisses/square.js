// Square · OAuth 2.0 (code d'autorisation) + Orders API. Gratuit, ouvert à tout développeur, disponible en France.
// Appli à créer sur developer.squareup.com > Applications. Adresse de retour OAuth (Production) : celle de RETOUR dans commun.js.
// Variables : SQUARE_CLIENT_ID (Application ID), SQUARE_CLIENT_SECRET (Application secret), SQUARE_ENV=sandbox pour tester (facultatif).
// Doc : https://developer.squareup.com/docs/oauth-api/overview · https://developer.squareup.com/reference/square/orders-api/search-orders
const { RETOUR, appel, ErreurCaisse } = require('./commun');

const base = () => (process.env.SQUARE_ENV === 'sandbox' ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com');
const VERSION = '2024-10-17';
const cfg = () => ({ client_id: (process.env.SQUARE_CLIENT_ID || '').trim(), client_secret: (process.env.SQUARE_CLIENT_SECRET || '').trim() });
const json = (corps, jeton) => ({
  method: 'POST', body: JSON.stringify(corps),
  headers: { 'content-type': 'application/json', 'square-version': VERSION, ...(jeton ? { authorization: 'Bearer ' + jeton } : {}) },
});
const jetons = (j, avant = {}) => ({ ...avant, access: j.access_token, refresh: j.refresh_token || avant.refresh, expire: j.expires_at ? Date.parse(j.expires_at) : Date.now() + 30 * 864e5, marchand: j.merchant_id || avant.marchand });

// Montants en plus petite unité (centimes pour l'euro) ; quantité en texte
const euros = (m) => (m && m.amount != null ? m.amount / 100 : 0);
function normaliser(o) {
  const lignes = (o.line_items || []).map((l) => ({
    nom: l.name || 'Montant libre', quantite: +l.quantity || 1, montant: euros(l.total_money),
  }));
  return { id: o.id, date: o.closed_at || o.created_at, total: euros(o.total_money), lignes };
}

module.exports = {
  id: 'square', nom: 'Square', mode: 'oauth',
  pret: () => !!(process.env.SQUARE_CLIENT_ID && process.env.SQUARE_CLIENT_SECRET),
  lien(etat) {
    const u = new URL(base() + '/oauth2/authorize');
    u.search = new URLSearchParams({ client_id: cfg().client_id, scope: 'MERCHANT_PROFILE_READ ORDERS_READ', session: 'false', redirect_uri: RETOUR, state: etat }).toString();
    return u.toString();
  },
  async echanger(code) {
    const j = jetons(await appel(base() + '/oauth2/token', json({ ...cfg(), grant_type: 'authorization_code', code, redirect_uri: RETOUR }), 'Square'));
    const r = await appel(base() + '/v2/locations', { headers: { authorization: 'Bearer ' + j.access, 'square-version': VERSION } }, 'Square');
    j.lieux = (r.locations || []).filter((l) => l.status !== 'INACTIVE').map((l) => l.id);
    if (!j.lieux.length) throw new ErreurCaisse('Square : aucun point de vente actif');
    return j;
  },
  async rafraichir(j) {
    return jetons(await appel(base() + '/oauth2/token', json({ ...cfg(), grant_type: 'refresh_token', refresh_token: j.refresh }), 'Square'), j);
  },
  // Commandes terminées depuis la date donnée, 10 points de vente au plus par requête (limite Square)
  async ventes(j, depuis) {
    const out = [];
    for (let i = 0; i < j.lieux.length; i += 10) {
      let cursor;
      for (let n = 0; n < 200; n++) {
        const r = await appel(base() + '/v2/orders/search', json({
          location_ids: j.lieux.slice(i, i + 10), limit: 500, ...(cursor ? { cursor } : {}),
          query: { filter: { state_filter: { states: ['COMPLETED'] }, date_time_filter: { closed_at: { start_at: new Date(depuis).toISOString() } } }, sort: { sort_field: 'CLOSED_AT', sort_order: 'DESC' } },
        }, j.access), 'Square');
        for (const o of r.orders || []) out.push(normaliser(o));
        if (!(cursor = r.cursor)) break;
      }
    }
    return out;
  },
  normaliser,
};
