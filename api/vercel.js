// Tasse Nette · visites comptées sans cookie (Vercel Web Analytics), y compris les visiteurs qui refusent les cookies.
// Variables Vercel : VERCEL_TOKEN (jeton en lecture) et PILOTAGE_CLE.
const crypto = require('crypto');
const PROJET = 'prj_qYGaKT2YUlEqsnokGmF7CygwASFL', EQUIPE = 'team_tzHZSHPMleY6Re0wmwSyCGf6';

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  res.setHeader('Cache-Control', 'private, no-store');
  const cle = process.env.PILOTAGE_CLE || '', recu = String(req.headers['x-cle'] || ''), tok = process.env.VERCEL_TOKEN;
  if (!cle || !tok) return res.status(503).json({ aConfigurer: true });
  if (recu.length !== cle.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(cle))) { await new Promise((r) => setTimeout(r, 1000)); return res.status(401).json({ erreur: 'Mot de passe incorrect' }); }
  const jours = [7, 28, 90].includes(+req.query.jours) ? +req.query.jours : 28;
  const q = new URLSearchParams({ projectId: PROJET, teamId: EQUIPE, by: 'day', since: new Date(Date.now() - jours * 864e5).toISOString(), until: new Date().toISOString() });
  try {
    const r = await fetch('https://api.vercel.com/v1/query/web-analytics/visits/aggregate?' + q, { headers: { authorization: 'Bearer ' + tok } });
    const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'Vercel ' + r.status);
    // Somme de chaque compteur numérique renvoyé (visites, visiteurs, pages vues selon l'API).
    const lignes = Array.isArray(j.data) ? j.data : Array.isArray(j) ? j : [];
    const tot = {}; lignes.forEach((l) => Object.entries(l).forEach(([k, v]) => { if (typeof v === 'number') tot[k] = (tot[k] || 0) + v; }));
    res.json({ jours, totaux: tot });
  } catch (e) { console.error(e); res.status(502).json({ erreur: 'Service momentanément indisponible' }); }
};
