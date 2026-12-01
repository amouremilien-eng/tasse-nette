// Zettle (PayPal) · OAuth 2.0 (code d'autorisation) + Purchase API v2.
// Appli publique à créer sur developer.zettle.com. Variables : ZETTLE_CLIENT_ID, ZETTLE_CLIENT_SECRET.
// Doc : https://github.com/iZettle/api-documentation (authorization.md, purchase.adoc)
const { RETOUR, appel, formulaire } = require('./commun');
const OAUTH = 'https://oauth.zettle.com', API = 'https://purchase.izettle.com';

const jetons = (j, avant = {}) => ({ ...avant, access: j.access_token, refresh: j.refresh_token || avant.refresh, expire: Date.now() + (j.expires_in || 7200) * 1000 });
const cfg = () => ({ client_id: (process.env.ZETTLE_CLIENT_ID || '').trim(), client_secret: (process.env.ZETTLE_CLIENT_SECRET || '').trim() });

// Montants en centimes ; quantité en texte, négative pour un remboursement
function normaliser(p) {
  const lignes = (p.products || []).filter((x) => !x.type || ['PRODUCT', 'CUSTOM_AMOUNT'].includes(x.type)).map((x) => {
    const q = +x.quantity || 1;
    return { nom: x.name || 'Montant libre', quantite: q, montant: ((x.unitPrice || 0) * q - (x.discountValue || 0)) / 100 };
  });
  return { id: p.purchaseUUID1 || p.purchaseUUID, date: p.timestamp, total: (p.amount || 0) / 100, lignes };
}

module.exports = {
  id: 'zettle', nom: 'Zettle', mode: 'oauth',
  pret: () => !!(process.env.ZETTLE_CLIENT_ID && process.env.ZETTLE_CLIENT_SECRET),
  lien(etat) {
    const u = new URL(OAUTH + '/authorize');
    u.search = new URLSearchParams({ response_type: 'code', client_id: cfg().client_id, redirect_uri: RETOUR, scope: 'READ:PURCHASE', state: etat }).toString();
    return u.toString();
  },
  async echanger(code) {
    return jetons(await appel(OAUTH + '/token', formulaire({ grant_type: 'authorization_code', code, redirect_uri: RETOUR, ...cfg() }), 'Zettle'));
  },
  async rafraichir(j) {
    return jetons(await appel(OAUTH + '/token', formulaire({ grant_type: 'refresh_token', refresh_token: j.refresh, ...cfg() }), 'Zettle'), j);
  },
  async ventes(j, depuis) {
    const out = [];
    let dernier;
    for (let n = 0; n < 50; n++) {
      const u = new URL(API + '/purchases/v2');
      u.searchParams.set('startDate', new Date(depuis).toISOString().slice(0, 10));
      u.searchParams.set('limit', '1000');
      if (dernier) u.searchParams.set('lastPurchaseHash', dernier);
      const r = await appel(u, { headers: { authorization: 'Bearer ' + j.access } }, 'Zettle');
      if (!r.purchases?.length || r.lastPurchaseHash === dernier) break;
      out.push(...r.purchases.map(normaliser));
      dernier = r.lastPurchaseHash;
    }
    return out;
  },
  normaliser,
};
