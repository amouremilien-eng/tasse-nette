// Tasse Nette · outils communs aux branchements de caisse (chiffrement des jetons, état OAuth signé, accès Supabase côté serveur).
// Variables Vercel : CAISSE_CLE (32 caractères ou plus, sert à chiffrer les jetons et signer l'état OAuth) et SUPABASE_SECRET_KEY.
const crypto = require('crypto');

const SB = 'https://dbwqlvbkvjamxixkwegq.supabase.co';
const SITE = (process.env.SITE_URL || 'https://www.tassenette.fr').replace(/\/$/, '');
const RETOUR = SITE + '/api/caisse?action=retour'; // adresse de retour à déclarer, telle quelle, chez chaque caisse
const UA = 'TasseNette/1.0 (+https://www.tassenette.fr)';

class ErreurCaisse extends Error { constructor(msg, statut = 502) { super(msg); this.statut = statut; } }

function cle(usage) {
  const k = process.env.CAISSE_CLE;
  if (!k || k.length < 32) throw new ErreurCaisse('aConfigurer', 503);
  return crypto.createHmac('sha256', k).update(usage).digest();
}

// AES-256-GCM : iv (12) + tag (16) + données, en base64
function chiffrer(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', cle('jetons'), iv);
  const d = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64');
}
function dechiffrer(s) {
  const b = Buffer.from(s, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', cle('jetons'), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
}

// État OAuth : qui branche quelle caisse, valable 15 minutes, signé pour qu'on ne puisse pas le forger.
function signerEtat(o) {
  const p = Buffer.from(JSON.stringify({ ...o, exp: Date.now() + 15 * 60e3, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', cle('etat')).update(p).digest('base64url');
}
function lireEtat(s) {
  const [p, sig] = String(s || '').split('.');
  if (!p || !sig) return null;
  const attendu = crypto.createHmac('sha256', cle('etat')).update(p).digest('base64url');
  if (sig.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(attendu))) return null;
  const o = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  return o.exp > Date.now() ? o : null;
}

function enTetesSb() {
  const sk = process.env.SUPABASE_SECRET_KEY;
  if (!sk) throw new ErreurCaisse('aConfigurer', 503);
  return { apikey: sk, authorization: 'Bearer ' + sk, 'content-type': 'application/json' };
}

// Le café connecté (jeton de session Supabase envoyé par la page), ou null
async function utilisateur(req) {
  const jeton = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!jeton) return null;
  const r = await fetch(SB + '/auth/v1/user', { headers: { apikey: enTetesSb().apikey, authorization: 'Bearer ' + jeton } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}

const T = SB + '/rest/v1/caisses_connectees';
async function sb(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...enTetesSb(), ...(opts.headers || {}) } });
  if (!r.ok) throw new ErreurCaisse('Supabase : ' + r.status);
  return r.status === 204 ? null : r.json();
}
const filtre = (uid, caisse) => `?proprietaire=eq.${encodeURIComponent(uid)}` + (caisse ? `&caisse=eq.${encodeURIComponent(caisse)}` : '');

async function connexions(uid) {
  return sb(T + filtre(uid) + '&select=caisse,marchand,cree_le,maj_le');
}
async function lireJetons(uid, caisse) {
  const [l] = await sb(T + filtre(uid, caisse) + '&select=jetons');
  return l ? dechiffrer(l.jetons) : null;
}
async function enregistrer(uid, caisse, jetons) {
  await sb(T + '?on_conflict=proprietaire,caisse', {
    method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ proprietaire: uid, caisse, marchand: jetons.marchand || null, jetons: chiffrer(jetons), maj_le: new Date().toISOString() }),
  });
}
async function supprimer(uid, caisse) {
  await sb(T + filtre(uid, caisse), { method: 'DELETE', headers: { prefer: 'return=minimal' } });
}

// Appel JSON vers une caisse, avec message clair en cas d'erreur
async function appel(url, opts = {}, nom = 'Caisse') {
  const r = await fetch(url, { ...opts, headers: { 'user-agent': UA, accept: 'application/json', ...(opts.headers || {}) } });
  if (!r.ok) {
    // Réponse d'erreur de la caisse (jamais de secret dedans) : indispensable pour diagnostiquer
    console.error(`${nom} ${r.status} ${new URL(String(url)).pathname} :`, (await r.text().catch(() => '')).slice(0, 300));
    if (r.status === 401 || r.status === 403) throw new ErreurCaisse(nom + ' : accès refusé, rebranchez la caisse', 401);
    throw new ErreurCaisse(`${nom} : erreur ${r.status}`);
  }
  return r.json();
}
const formulaire = (o) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() });

module.exports = { SITE, RETOUR, UA, ErreurCaisse, chiffrer, dechiffrer, signerEtat, lireEtat, utilisateur, connexions, lireJetons, enregistrer, supprimer, appel, formulaire };
