// Tasse Nette · contacts laissés sur le site (inscriptions cafés + demandes partenaires) pour /pilotage/.
// Variables Vercel : SUPABASE_SECRET_KEY (clé secrète du projet Supabase, lecture serveur uniquement) et PILOTAGE_CLE.
const crypto = require('crypto');
const URL_SB = 'https://dbwqlvbkvjamxixkwegq.supabase.co';

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const cle = process.env.PILOTAGE_CLE || '', recu = String(req.headers['x-cle'] || ''), sk = process.env.SUPABASE_SECRET_KEY;
  if (!cle || !sk) return res.status(503).json({ aConfigurer: true });
  if (recu.length !== cle.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(cle))) { await new Promise((r) => setTimeout(r, 1000)); return res.status(401).json({ erreur: 'Mot de passe incorrect' }); }
  const h = { apikey: sk, authorization: 'Bearer ' + sk };
  try {
    const [u, p] = await Promise.all([
      fetch(URL_SB + '/auth/v1/admin/users?per_page=500', { headers: h }).then((r) => r.ok ? r.json() : Promise.reject(new Error('Supabase (comptes) : ' + r.status))),
      fetch(URL_SB + '/rest/v1/demandes_partenaires?select=societe,email,ville,cree_le,origine,page_entree&order=cree_le.desc&limit=500', { headers: h }).then((r) => r.ok ? r.json() : Promise.reject(new Error('Supabase (partenaires) : ' + r.status))),
    ]);
    const cafes = (u.users || []).map((x) => { const m = x.user_metadata || {}; return { date: x.created_at, email: x.email, type: 'Café', nom: m.cafe_nom || '', lieu: [m.cafe_ville, m.cafe_departement].filter(Boolean).join(', '), confirme: !!x.email_confirmed_at, origine: m.origine || '', page: m.page_entree || '' }; });
    const parts = p.map((x) => ({ date: x.cree_le, email: x.email, type: 'Partenaire', nom: x.societe, lieu: x.ville || '', confirme: true, origine: x.origine || '', page: x.page_entree || '/partenaires/' }));
    res.json({ contacts: cafes.concat(parts).sort((a, b) => (a.date < b.date ? 1 : -1)) });
  } catch (e) { console.error(e); res.status(502).json({ erreur: 'Service momentanément indisponible' }); }
};
