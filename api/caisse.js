// Tasse Nette · brancher la caisse d'un café en un clic et lire ses ventes.
//   GET  /api/caisse?action=etat                 caisses disponibles et branchées (session requise)
//   POST /api/caisse?action=lien&caisse=sumup    adresse d'autorisation chez la caisse (session requise)
//   GET  /api/caisse?action=retour&code=…&state=…  retour OAuth de la caisse, puis redirection vers /caisse/
//   GET  /api/caisse?action=rapport&jours=30     rapport de marge calculé sur les vraies ventes (session requise)
//   POST /api/caisse?action=import               rapport calculé sur un export de ventes (toute caisse), lu dans le navigateur (session requise)
//   POST /api/caisse?action=debrancher&caisse=…  efface les jetons (session requise)
// Variables Vercel : CAISSE_CLE, SUPABASE_SECRET_KEY, et pour chaque caisse ses identifiants d'appli (voir api/_caisses/*.js).
const C = require('./_caisses/commun');
const CAISSES = require('./_caisses');
const { rapport } = require('./_caisses/rapport');
const RECETTES = require('./_caisses/recettes-defaut'); // copie de caisse/recettes.json

const versCaisse = (res, q) => { res.statusCode = 302; res.setHeader('Location', C.SITE + '/caisse/?' + new URLSearchParams(q)); res.end(); };

async function jetonsFrais(uid, c) {
  let j = await C.lireJetons(uid, c.id);
  if (!j) throw new C.ErreurCaisse('Caisse non branchée', 404);
  if (j.expire && j.expire < Date.now() + 60e3 && j.refresh) { j = await c.rafraichir(j); await C.enregistrer(uid, c.id, j); }
  return j;
}

// Ventes importées, au format compact envoyé par la page : [[dateISO, [[nom, quantité, montant], …]], …]. Rien n'est enregistré.
const MAX_LIGNES = 60000;
function lireImport(corps) {
  const v = corps && corps.ventes;
  if (!Array.isArray(v)) return null;
  const out = []; let n = 0;
  for (const [d, lignes] of v) {
    const t = Date.parse(d);
    if (!isFinite(t) || !Array.isArray(lignes)) return null;
    const ls = [];
    for (const [nom, q, m] of lignes) {
      if (typeof nom !== 'string' || !nom.trim() || !Number.isFinite(q) || !Number.isFinite(m) || ++n > MAX_LIGNES) return null;
      ls.push({ nom: nom.trim().slice(0, 120), quantite: q, montant: m });
    }
    out.push({ id: String(out.length), date: new Date(t).toISOString(), total: ls.reduce((s, l) => s + l.montant, 0), lignes: ls });
  }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const q = req.query || {}, action = String(q.action || '');
  try {
    if (action === 'retour') {
      const e = C.lireEtat(q.state), c = e && CAISSES[e.caisse];
      if (!c) return versCaisse(res, { erreur: 'lien expiré, recommencez' });
      if (q.error || !q.code) return versCaisse(res, { erreur: 'autorisation refusée' });
      await C.enregistrer(e.uid, c.id, await c.echanger(String(q.code)));
      return versCaisse(res, { branchee: c.id });
    }

    const u = await C.utilisateur(req);
    if (!u) return res.status(401).json({ erreur: 'Connectez-vous à votre espace' });
    const c = CAISSES[String(q.caisse || '')];

    if (action === 'etat' && req.method === 'GET') {
      const b = Object.fromEntries((await C.connexions(u.id)).map((x) => [x.caisse, x]));
      return res.json({ caisses: Object.values(CAISSES).map((x) => ({ id: x.id, nom: x.nom, disponible: x.pret(), branchee: !!b[x.id], depuis: b[x.id]?.cree_le || null })) });
    }
    if (action === 'lien' && req.method === 'POST') {
      if (!c) return res.status(400).json({ erreur: 'Caisse inconnue' });
      if (!c.pret()) return res.status(503).json({ erreur: `Le branchement ${c.nom} arrive bientôt` });
      return res.json({ url: c.lien(C.signerEtat({ uid: u.id, caisse: c.id })) });
    }
    if (action === 'import' && req.method === 'POST') {
      const ventes = lireImport(req.body);
      if (!ventes) return res.status(400).json({ erreur: 'Fichier de ventes illisible' });
      if (!ventes.length) return res.status(400).json({ erreur: 'Aucune vente datée dans ce fichier' });
      return res.json(rapport({ ventes, recettes: RECETTES.recettes, prix_kwh: RECETTES.prix_kwh, cafe: u.user_metadata?.cafe_nom || 'Mon café', source: 'fichier de caisse' }));
    }
    if (action === 'debrancher' && req.method === 'POST') {
      if (!c) return res.status(400).json({ erreur: 'Caisse inconnue' });
      await C.supprimer(u.id, c.id);
      return res.json({ ok: true });
    }
    if (action === 'rapport' && req.method === 'GET') {
      const branchees = (await C.connexions(u.id)).map((x) => x.caisse).filter((id) => CAISSES[id]);
      const liste = c ? [c] : branchees.map((id) => CAISSES[id]);
      if (!liste.length) return res.status(404).json({ erreur: 'Aucune caisse branchée' });
      const jours = Math.min(Math.max(+q.jours || 30, 1), 365), depuis = Date.now() - jours * 864e5;
      const ventes = (await Promise.all(liste.map(async (x) => x.ventes(await jetonsFrais(u.id, x), depuis)))).flat();
      return res.json(rapport({ ventes, recettes: RECETTES.recettes, prix_kwh: RECETTES.prix_kwh, cafe: u.user_metadata?.cafe_nom || 'Mon café', source: liste.map((x) => x.nom).join(' + ') }));
    }
    res.status(400).json({ erreur: 'Action inconnue' });
  } catch (e) {
    if (e.message === 'aConfigurer') return action === 'retour' ? versCaisse(res, { erreur: 'service en cours de mise en place' }) : res.status(503).json({ aConfigurer: true });
    console.error(e);
    const msg = e instanceof C.ErreurCaisse ? e.message : 'Service momentanément indisponible';
    if (action === 'retour') return versCaisse(res, { erreur: msg });
    res.status(e.statut || 502).json({ erreur: msg });
  }
};
module.exports.lireImport = lireImport;
