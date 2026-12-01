// Tasse Nette · signaux du terrain pour la page /veille/ : une source externe par appel (?s=...).
// Sources ouvertes (sans clé, données publiques) : bodacc, entreprises, presse, meteo, reddit.
// Sources à clé (protégées par PILOTAGE_CLE) : youtube (YOUTUBE_API_KEY), pubs (META_ADS_TOKEN),
// emploi (FT_CLIENT_ID + FT_CLIENT_SECRET), places (GOOGLE_PLACES_KEY), recherches (GA4_SERVICE_ACCOUNT,
// ajouté comme utilisateur dans Search Console) .
const crypto = require('crypto');

const MOTS = ['coffee shop', 'coffee-shop', 'salon de thé', 'torréfaction', 'café de spécialité', 'coffee'];
const CONCURRENTS = ['Inpulse', 'Koust', 'Melba', 'Zelty', 'L\'Addition', 'Supy'];
const VILLES = [['Paris', 48.86, 2.35], ['Lyon', 45.76, 4.84], ['Bordeaux', 44.84, -0.58], ['Marseille', 43.3, 5.37], ['Toulouse', 43.6, 1.44], ['Nantes', 47.22, -1.55], ['Tours', 47.39, 0.69], ['Nevers', 46.99, 3.16], ['Bourges', 47.08, 2.4]];
const DEPTS = [['75', 'Paris'], ['69', 'Rhône'], ['33', 'Gironde'], ['13', 'Bouches-du-Rhône'], ['31', 'Haute-Garonne'], ['44', 'Loire-Atlantique'], ['37', 'Indre-et-Loire'], ['58', 'Nièvre'], ['18', 'Cher']];
const cache = {};

async function get(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { 'user-agent': 'TasseNette/1.0 (+https://www.tassenette.fr)', ...(opts.headers || {}) }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(new URL(url).hostname + ' ' + r.status);
  return (r.headers.get('content-type') || '').includes('json') ? r.json() : r.text();
}
const jours = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

// Bodacc : créations, ventes de fonds et procédures collectives qui parlent de café.
async function bodacc() {
  const mots = MOTS.map((m) => `"${m}"`).join(' OR ');
  const q = (fam) => get('https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/records?' + new URLSearchParams({
    where: `familleavis="${fam}" AND dateparution>=date'${jours(60)}' AND (${mots})`, order_by: 'dateparution desc', limit: '40',
    select: 'dateparution,commercant,ville,cp,familleavis_lib,typeavis_lib,listeetablissements,jugement',
  })).then((j) => ({ total: j.total_count, lignes: (j.results || []).map((r) => {
    let act = ''; try { const e = JSON.parse(r.listeetablissements || '{}').etablissement; act = (Array.isArray(e) ? e[0] : e || {}).activite || ''; } catch (x) {}
    let jug = ''; try { jug = JSON.parse(r.jugement || '{}').nature || ''; } catch (x) {}
    return { date: r.dateparution, nom: r.commercant, ville: r.ville, cp: r.cp, quoi: (jug || r.typeavis_lib || '').slice(0, 80), activite: act.slice(0, 160) };
  }) }));
  const [creations, ventes, difficultes] = await Promise.all([q('creation'), q('vente'), q('collective')]);
  return { creations, ventes, difficultes };
}

// Annuaire des entreprises (Sirene) : nombre de cafés et salons de thé actifs (NAF 56.30Z) par département.
async function entreprises() {
  const l = await Promise.all(DEPTS.map(([d, nom]) => get('https://recherche-entreprises.api.gouv.fr/search?' + new URLSearchParams({ activite_principale: '56.30Z', departement: d, etat_administratif: 'A', per_page: '1' }))
    .then((j) => ({ dept: d, nom, actifs: j.total_results })).catch(() => ({ dept: d, nom, actifs: null }))));
  return { lignes: l };
}

// Presse : Google Actualités en flux RSS, 7 derniers jours.
async function presse() {
  const req = { metier: '"coffee shop" OR "café de spécialité" OR "torréfacteur" when:7d', concurrents: CONCURRENTS.map((c) => `"${c}"`).join(' OR ') + ' restauration when:30d', prix: '"prix du café" OR "cours du café" OR arabica when:7d' };
  const lire = async (q) => {
    const x = await get('https://news.google.com/rss/search?' + new URLSearchParams({ q, hl: 'fr', gl: 'FR', ceid: 'FR:fr' }));
    return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 12).map(([, i]) => {
      const t = (k) => ((i.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, '’').replace(/&quot;/g, '"').trim();
      return { titre: t('title').replace(/ - [^-]+$/, ''), lien: t('link'), date: new Date(t('pubDate')).toISOString(), source: t('source') };
    });
  };
  const out = {}; await Promise.all(Object.entries(req).map(async ([k, q]) => { out[k] = await lire(q).catch(() => []); })); return out;
}

// Météo : 7 jours par ville (Open-Meteo, gratuit sans clé).
async function meteo() {
  const j = await get('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: VILLES.map((v) => v[1]).join(','), longitude: VILLES.map((v) => v[2]).join(','), daily: 'temperature_2m_max,precipitation_sum', timezone: 'Europe/Paris', forecast_days: '7' }));
  const l = Array.isArray(j) ? j : [j];
  return { lignes: l.map((v, i) => ({ ville: VILLES[i][0], jours: v.daily.time, tmax: v.daily.temperature_2m_max, pluie: v.daily.precipitation_sum })) };
}

// Reddit : sujets de la semaine chez les baristas (peut être bloqué depuis certains serveurs).
async function reddit() {
  const subs = ['barista', 'cafe', 'espresso'];
  const l = await Promise.all(subs.map((s) => get(`https://www.reddit.com/r/${s}/top.json?t=week&limit=6`).then((j) => j.data.children.map((c) => ({ sub: s, titre: c.data.title, score: c.data.ups, coms: c.data.num_comments, lien: 'https://www.reddit.com' + c.data.permalink }))).catch(() => [])));
  return { lignes: l.flat().sort((a, b) => b.score - a.score).slice(0, 12) };
}

// ----- Sources à clé -----
async function youtube() {
  const k = process.env.YOUTUBE_API_KEY; if (!k) return null;
  const termes = ['matcha latte', 'ouvrir un coffee shop', 'latte art', 'café de spécialité'];
  const l = await Promise.all(termes.map((t) => get('https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams({ part: 'snippet', q: t, type: 'video', order: 'viewCount', regionCode: 'FR', relevanceLanguage: 'fr', publishedAfter: jours(30) + 'T00:00:00Z', maxResults: '4', key: k }))
    .then((j) => j.items.map((v) => ({ terme: t, titre: v.snippet.title, chaine: v.snippet.channelTitle, date: v.snippet.publishedAt, lien: 'https://www.youtube.com/watch?v=' + v.id.videoId })))));
  return { lignes: l.flat() };
}
async function pubs() {
  const k = process.env.META_ADS_TOKEN; if (!k) return null;
  const l = await Promise.all(CONCURRENTS.map((c) => get('https://graph.facebook.com/v21.0/ads_archive?' + new URLSearchParams({ search_terms: c, ad_reached_countries: '["FR"]', ad_active_status: 'ACTIVE', fields: 'page_name,ad_creative_bodies,ad_delivery_start_time,ad_snapshot_url', limit: '5', access_token: k }))
    .then((j) => ({ concurrent: c, actives: (j.data || []).length, pubs: (j.data || []).map((a) => ({ page: a.page_name, texte: ((a.ad_creative_bodies || [])[0] || '').slice(0, 200), debut: a.ad_delivery_start_time, lien: a.ad_snapshot_url })) })).catch(() => ({ concurrent: c, actives: null, pubs: [] }))));
  return { lignes: l };
}
async function emploi() {
  const { FT_CLIENT_ID: id, FT_CLIENT_SECRET: sec } = process.env; if (!id || !sec) return null;
  const t = await get('https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: sec, scope: 'api_offresdemploiv2 o2dsoffre' }) });
  const j = await get('https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search?' + new URLSearchParams({ motsCles: 'barista', range: '0-29', publieeDepuis: '7' }), { headers: { authorization: 'Bearer ' + t.access_token } });
  return { total: (j.resultats || []).length, lignes: (j.resultats || []).map((o) => ({ titre: o.intitule, employeur: (o.entreprise || {}).nom || '', lieu: (o.lieuTravail || {}).libelle || '', date: o.dateCreation, lien: (o.origineOffre || {}).urlOrigine })) };
}
async function places(ville) {
  const k = process.env.GOOGLE_PLACES_KEY; if (!k) return null;
  const j = await get('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': k, 'X-Goog-FieldMask': 'places.displayName,places.rating,places.userRatingCount,places.formattedAddress,places.googleMapsUri' }, body: JSON.stringify({ textQuery: 'coffee shop ' + ville, languageCode: 'fr', maxResultCount: 20 }) });
  return { ville, lignes: (j.places || []).map((p) => ({ nom: p.displayName && p.displayName.text, note: p.rating, avis: p.userRatingCount, adresse: p.formattedAddress, lien: p.googleMapsUri })).sort((a, b) => (b.avis || 0) - (a.avis || 0)) };
}
async function recherches() {
  const brut = process.env.GA4_SERVICE_ACCOUNT; if (!brut) return null;
  const sa = JSON.parse(brut), now = Math.floor(Date.now() / 1000), b64 = (s) => Buffer.from(s).toString('base64url');
  const a = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), c = b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const t = await get('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: a + '.' + c + '.' + crypto.createSign('RSA-SHA256').update(a + '.' + c).sign(sa.private_key, 'base64url') }) });
  const j = await get('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent('sc-domain:tassenette.fr') + '/searchAnalytics/query', { method: 'POST', headers: { authorization: 'Bearer ' + t.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ startDate: jours(28), endDate: jours(1), dimensions: ['query'], rowLimit: 50 }) });
  return { lignes: (j.rows || []).map((r) => ({ requete: r.keys[0], clics: r.clicks, impressions: r.impressions, position: Math.round(r.position * 10) / 10 })) };
}

const OUVERTES = { bodacc, entreprises, presse, meteo, reddit };
const A_CLE = { youtube, pubs, emploi, places, recherches };
const DUREE = { meteo: 3 * 3600, presse: 3600, reddit: 3 * 3600 };

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  res.setHeader('X-Robots-Tag', 'noindex');
  const s = String(req.query.s || '');
  if (OUVERTES[s]) {
    try {
      if (!cache[s] || cache[s].t < Date.now() - (DUREE[s] || 6 * 3600) * 1000) cache[s] = { t: Date.now(), v: await OUVERTES[s]() };
      res.setHeader('Cache-Control', `public, s-maxage=${DUREE[s] || 6 * 3600}, stale-while-revalidate=86400`);
      return res.json({ maj: new Date(cache[s].t).toISOString(), ...cache[s].v });
    } catch (e) { console.error(s, e.message); return res.status(502).json({ erreur: 'Source momentanément indisponible' }); }
  }
  if (!A_CLE[s]) return res.status(404).json({ erreur: 'Source inconnue' });
  res.setHeader('Cache-Control', 'private, no-store');
  const cle = process.env.PILOTAGE_CLE || '', recu = String(req.headers['x-cle'] || '');
  if (!cle) return res.status(503).json({ aConfigurer: true });
  if (recu.length !== cle.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(cle))) { await new Promise((r) => setTimeout(r, 1000)); return res.status(401).json({ erreur: 'Mot de passe incorrect' }); }
  try {
    const v = await A_CLE[s](String(req.query.ville || 'Tours').slice(0, 40));
    if (!v) return res.status(503).json({ aConfigurer: true });
    res.json({ maj: new Date().toISOString(), ...v });
  } catch (e) { console.error(s, e.message); res.status(502).json({ erreur: 'Source momentanément indisponible' }); }
};
