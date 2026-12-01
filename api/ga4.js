// Tasse Nette · données Google Analytics 4 pour la page /pilotage/.
// Variables Vercel : GA4_PROPERTY_ID (numéro de propriété), GA4_SERVICE_ACCOUNT (contenu du fichier JSON du compte de service),
// PILOTAGE_CLE (mot de passe de la page). Aucune dépendance : signature JWT faite avec le module crypto de Node.
const crypto = require('crypto');

const OUTILS = '^/(cout-de-revient|guides|marche|energie|carte|mes-prix|caisse)(/|$)';
let jeton = null, cache = {};

const b64 = (s) => Buffer.from(s).toString('base64url');
async function accessToken(sa) {
  if (jeton && jeton.exp > Date.now() + 60e3) return jeton.v;
  const now = Math.floor(Date.now() / 1000);
  const entete = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corps = b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(entete + '.' + corps).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: entete + '.' + corps + '.' + sig }) });
  const j = await r.json(); if (!r.ok) throw new Error('Connexion Google refusée : ' + (j.error_description || j.error));
  jeton = { v: j.access_token, exp: Date.now() + j.expires_in * 1000 }; return jeton.v;
}

const ev = (noms) => ({ filter: { fieldName: 'eventName', inListFilter: { values: noms } } });
const rapport = (o) => Object.assign({ dateRanges: [{ startDate: o.du, endDate: 'today' }] }, o.r);

function lignes(rep) { return (rep.rows || []).map((l) => ({ d: (l.dimensionValues || []).map((x) => x.value), m: l.metricValues.map((x) => +x.value) })); }

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const cle = process.env.PILOTAGE_CLE || '', recu = String(req.headers['x-cle'] || '');
  const { GA4_PROPERTY_ID: prop, GA4_SERVICE_ACCOUNT: brut } = process.env;
  if (!prop || !brut || !cle) return res.status(503).json({ aConfigurer: true });
  if (recu.length !== cle.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(cle))) { await new Promise((r) => setTimeout(r, 1000)); return res.status(401).json({ erreur: 'Mot de passe incorrect' }); }

  const jours = [7, 28, 90].includes(+req.query.jours) ? +req.query.jours : 28;
  if (cache[jours] && cache[jours].t > Date.now() - 10 * 60e3) return res.json(cache[jours].v);
  try {
    const sa = JSON.parse(brut), tok = await accessToken(sa);
    const du = jours + 'daysAgo', avant = { startDate: 2 * jours + 'daysAgo', endDate: (jours + 1) + 'daysAgo' };
    const lot = (requests) => fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + prop + ':batchRunReports', { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ requests }) }).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'Erreur Google Analytics'); return j.reports.map(lignes); });
    const sess = [{ name: 'sessions' }];
    // GA4 limite les requêtes simultanées : les deux lots partent l'un après l'autre.
    const a = await lot([
        { dateRanges: [{ startDate: du, endDate: 'today' }, avant], metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'engagementRate' }, { name: 'averageSessionDuration' }, { name: 'newUsers' }] },
        rapport({ du, r: { dimensions: [{ name: 'date' }], metrics: sess, orderBys: [{ dimension: { dimensionName: 'date' } }] } }),
        rapport({ du, r: { dimensions: [{ name: 'sessionDefaultChannelGroup' }, { name: 'sessionSource' }], metrics: sess, limit: 12, orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] } }),
        rapport({ du, r: { dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }, { name: 'userEngagementDuration' }], limit: 12, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] } }),
        rapport({ du, r: { dimensions: [{ name: 'deviceCategory' }], metrics: sess } }),
      ]);
    const b = await lot([
        rapport({ du, r: { dimensions: [{ name: 'city' }], metrics: sess, limit: 10, orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] } }),
        rapport({ du, r: { metrics: sess, dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'FULL_REGEXP', value: OUTILS + '.*' } } } } }),
        rapport({ du, r: { metrics: sess, dimensionFilter: ev(['clic_inscription', 'contact_clic', 'clic_cta']) } }),
        rapport({ du, r: { metrics: sess, dimensionFilter: ev(['sign_up', 'demande_contact', 'demande_partenaire']) } }),
        rapport({ du, r: { dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: sess, dimensionFilter: ev(['sign_up', 'demande_contact', 'demande_partenaire']) } }),
      ]);
    // Avec deux périodes, GA4 ajoute une dimension « dateRange » : date_range_0 = période en cours.
    // Nouveaux visiteurs / visiteurs connus : trafic et parcours séparés.
    const nvr = [{ name: 'newVsReturning' }];
    const c = await lot([
      rapport({ du, r: { dimensions: nvr, metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'engagementRate' }, { name: 'averageSessionDuration' }] } }),
      rapport({ du, r: { dimensions: nvr, metrics: sess, dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'FULL_REGEXP', value: OUTILS + '.*' } } } } }),
      rapport({ du, r: { dimensions: nvr, metrics: sess, dimensionFilter: ev(['clic_inscription', 'contact_clic', 'clic_cta']) } }),
      rapport({ du, r: { dimensions: nvr, metrics: sess, dimensionFilter: ev(['sign_up', 'demande_contact', 'demande_partenaire']) } }),
    ]);
    // Questions de la FAQ ouvertes (paramètre « libelle », dimension personnalisée GA4 créée le 30/11).
    let faq = [];
    try { faq = (await lot([rapport({ du, r: { dimensions: [{ name: 'customEvent:libelle' }], metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }], dimensionFilter: ev(['faq_ouverte']), limit: 20, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }] } })]))[0].filter((l) => l.d[0] && l.d[0] !== '(not set)').map((l) => ({ question: l.d[0], ouvertures: l.m[0], visiteurs: l.m[1] })); } catch (e) {}
    const parType = (rep, k, j = 0) => ((rep.find((l) => l.d[0] === k) || { m: [] }).m[j] || 0);
    const types = {};
    for (const k of ['new', 'returning']) types[k === 'new' ? 'nouveaux' : 'connus'] = { sessions: parType(c[0], k), visiteurs: parType(c[0], k, 1), engagement: parType(c[0], k, 2), duree: parType(c[0], k, 3), funnel: [parType(c[0], k), parType(c[1], k), parType(c[2], k), parType(c[3], k)] };
    const t0 = a[0].find((l) => l.d[0] === 'date_range_0') || { m: [0, 0, 0, 0, 0] }, t1 = a[0].find((l) => l.d[0] === 'date_range_1') || { m: [0, 0, 0, 0, 0] };
    const v = {
      jours, maj: new Date().toISOString(),
      totaux: { sessions: t0.m[0], visiteurs: t0.m[1], engagement: t0.m[2], duree: t0.m[3], nouveaux: t0.m[4] },
      avant: { sessions: t1.m[0], visiteurs: t1.m[1], engagement: t1.m[2], duree: t1.m[3], nouveaux: t1.m[4] },
      parJour: a[1].map((l) => [l.d[0], l.m[0]]),
      sources: a[2].map((l) => ({ canal: l.d[0], source: l.d[1], sessions: l.m[0] })),
      pages: a[3].map((l) => ({ page: l.d[0], vues: l.m[0], visiteurs: l.m[1], temps: l.m[1] ? l.m[2] / l.m[1] : 0 })),
      appareils: a[4].map((l) => [l.d[0], l.m[0]]),
      villes: b[0].map((l) => [l.d[0], l.m[0]]),
      funnel: [t0.m[0], (b[1][0] || { m: [0] }).m[0], (b[2][0] || { m: [0] }).m[0], (b[3][0] || { m: [0] }).m[0]],
      types,
      faq,
      conversionsParCanal: Object.fromEntries(b[4].map((l) => [l.d[0], l.m[0]])),
    };
    cache[jours] = { t: Date.now(), v };
    res.json(v);
  } catch (e) { console.error(e); res.status(502).json({ erreur: 'Service momentanément indisponible' }); }
};
