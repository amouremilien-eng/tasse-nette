// SumUp · OAuth 2.0 (code d'autorisation) + Sales API.
// Appli à créer sur me.sumup.com > Développeurs > OAuth. Variables : SUMUP_CLIENT_ID, SUMUP_CLIENT_SECRET, SUMUP_SCOPES (facultatif).
// Doc : https://developer.sumup.com/tools/authorization/oauth · https://developer.sumup.com/tools/sales-api-guide/
const { RETOUR, appel, formulaire, ErreurCaisse } = require('./commun');
const API = 'https://api.sumup.com';

const jetons = (j, avant = {}) => ({ ...avant, access: j.access_token, refresh: j.refresh_token || avant.refresh, expire: Date.now() + (j.expires_in || 3599) * 1000 });
const cfg = () => ({ client_id: (process.env.SUMUP_CLIENT_ID || '').trim(), client_secret: (process.env.SUMUP_CLIENT_SECRET || '').trim() }); // espaces ou retours à la ligne collés par erreur

// Une vente SumUp -> format commun { id, date, total, lignes: [{ nom, quantite, montant }] }
function normaliser(s) {
  const sc = 10 ** (s.currency?.scale ?? 2);
  const lignes = (s.items || []).filter((it) => !it.type || ['CATALOG', 'CUSTOM'].includes(it.type)).map((it) => {
    const q = +it.quantity || 1;
    return { nom: it.name, quantite: q, montant: (it.price?.total_gross_amount ?? (it.price?.unit_amount || 0) * q) / sc };
  });
  const total = s.price?.gross_amount != null ? s.price.gross_amount / sc : lignes.reduce((t, l) => t + l.montant, 0);
  return { id: s.id, date: s.closed_at || s.created_at, total, lignes };
}

// Identifiants de l'appli dans le corps de la requête ; si SumUp les refuse (invalid_client), on réessaie en en-tête Basic (RFC 6749 § 2.3.1).
async function jeton(corps) {
  try { return await appel(API + '/token', formulaire({ ...corps, ...cfg() }), 'SumUp'); }
  catch (e) {
    if (e.statut !== 401) throw e;
    const { client_id, client_secret } = cfg(), basic = Buffer.from(encodeURIComponent(client_id) + ':' + encodeURIComponent(client_secret)).toString('base64');
    const f = formulaire(corps);
    return appel(API + '/token', { ...f, headers: { ...f.headers, authorization: 'Basic ' + basic } }, 'SumUp');
  }
}

module.exports = {
  id: 'sumup', nom: 'SumUp', mode: 'oauth',
  pret: () => !!(process.env.SUMUP_CLIENT_ID && process.env.SUMUP_CLIENT_SECRET),
  lien(etat) {
    const u = new URL(API + '/authorize');
    u.search = new URLSearchParams({ response_type: 'code', client_id: cfg().client_id, redirect_uri: RETOUR, scope: process.env.SUMUP_SCOPES || 'user.profile_readonly transactions.history sales.read', state: etat }).toString();
    return u.toString();
  },
  async echanger(code) {
    const j = jetons(await jeton({ grant_type: 'authorization_code', code, redirect_uri: RETOUR }));
    const moi = await appel(API + '/v0.1/me', { headers: { authorization: 'Bearer ' + j.access } }, 'SumUp');
    j.marchand = moi.merchant_profile?.merchant_code;
    if (!j.marchand) throw new ErreurCaisse('SumUp : compte marchand introuvable');
    return j;
  },
  async rafraichir(j) {
    return jetons(await jeton({ grant_type: 'refresh_token', refresh_token: j.refresh }), j);
  },
  // Ventes depuis la date donnée, de la plus récente à la plus ancienne (25 par page)
  async ventes(j, depuis) {
    const out = [];
    let page;
    for (let n = 0; n < 400; n++) {
      const u = new URL(`${API}/v1.0/merchants/${encodeURIComponent(j.marchand)}/sales`);
      u.searchParams.set('pagination_limit', '25');
      if (page) u.searchParams.set('pagination_token', page);
      const r = await appel(u, { headers: { authorization: 'Bearer ' + j.access } }, 'SumUp');
      for (const s of r.items || []) {
        if (Date.parse(s.closed_at || s.created_at) < depuis) return out;
        out.push(normaliser(s));
      }
      if (!(page = r.pagination_token)) break;
    }
    return out;
  },
  normaliser,
};
