#!/usr/bin/env node
// Prototype : récupère les ventes SumUp et calcule la marge réelle par boisson.
// Usage :
//   node sumup-sync.js --mock                       (données de test, aucun compte requis)
//   SUMUP_API_KEY=... SUMUP_MERCHANT=... node sumup-sync.js [--jours 30] [--linky releve.csv]
// API : GET https://api.sumup.com/v1.0/merchants/{merchant_code}/sales (pagination_token, pagination_limit ≤ 25)
// Montants en unités mineures : valeur / 10^currency.scale.
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? (process.argv[i + 1] ?? true) : d; };
const MOCK = process.argv.includes('--mock');
const JOURS = +arg('--jours', 30);
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'recettes.json'), 'utf8'));

async function fetchSales() {
  if (MOCK) return JSON.parse(fs.readFileSync(path.join(__dirname, 'exemple-ventes-sumup.json'), 'utf8')).items;
  const key = process.env.SUMUP_API_KEY, mc = process.env.SUMUP_MERCHANT;
  if (!key || !mc) throw new Error('SUMUP_API_KEY et SUMUP_MERCHANT requis (ou --mock)');
  const limite = Date.now() - JOURS * 864e5, out = [];
  let token;
  do {
    const u = new URL(`https://api.sumup.com/v1.0/merchants/${mc}/sales`);
    u.searchParams.set('pagination_limit', '25');
    if (token) u.searchParams.set('pagination_token', token);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) throw new Error(`SumUp ${r.status} : ${await r.text()}`);
    const j = await r.json();
    for (const s of j.items || []) {
      if (Date.parse(s.closed_at || s.created_at) < limite) return out; // résultats du plus récent au plus ancien
      out.push(s);
    }
    token = j.pagination_token;
  } while (token);
  return out;
}

// kWh consommés par heure à partir d'un relevé Enedis (format de 3-demo/exemple-releve-linky.csv)
function linkyParHeure(fichier) {
  const kwh = {};
  if (!fichier) return null;
  for (const l of fs.readFileSync(fichier, 'utf8').split(/\r?\n/)) {
    const m = l.match(/(\d{4}-\d{2}-\d{2})[T ](\d{2}):\d{2}.*?[;,](\d+(?:[.,]\d+)?)\s*$/);
    if (!m) continue;
    const h = `${m[1]} ${m[2]}`; kwh[h] = (kwh[h] || 0) + parseFloat(m[3].replace(',', '.')) / 2000; // W moyen 30 min -> kWh
  }
  return kwh;
}

(async () => {
  const sales = await fetchSales();
  const prod = {}, heures = {};
  let tasses = 0;
  for (const s of sales) {
    const sc = 10 ** (s.currency?.scale ?? 2);
    const h = (s.closed_at || s.created_at).slice(0, 13).replace('T', ' ');
    for (const it of s.items || []) {
      if (it.type && !['CATALOG', 'CUSTOM'].includes(it.type)) continue;
      const q = +it.quantity || 1, ca = (it.price?.total_gross_amount ?? it.price?.unit_amount * q) / sc;
      const p = prod[it.name] ||= { qte: 0, ca: 0 };
      p.qte += q; p.ca += ca; heures[h] = (heures[h] || 0) + q;
      if (cfg.recettes[it.name] != null) tasses += q;
    }
  }
  const linky = linkyParHeure(arg('--linky'));
  let kwhVente = null;
  if (linky) kwhVente = Object.keys(heures).reduce((t, h) => t + (linky[h] || 0), 0);
  const energieTasse = kwhVente != null && tasses ? kwhVente * cfg.prix_kwh / tasses : 0.03; // 0,03 € estimé sans Linky

  const lignes = Object.entries(prod).sort((a, b) => b[1].qte - a[1].qte).map(([nom, p]) => {
    const prixMoyen = p.ca / p.qte, matiere = cfg.recettes[nom];
    const cout = matiere != null ? matiere + energieTasse : null;
    return { nom, vendus: p.qte, ca: +p.ca.toFixed(2), prix_moyen: +prixMoyen.toFixed(2),
      cout_tasse: cout && +cout.toFixed(2), marge_unitaire: cout && +(prixMoyen - cout).toFixed(2),
      marge_totale: cout && +((prixMoyen - cout) * p.qte).toFixed(2) };
  });
  const pic = Object.entries(heures.constructor === Object ? Object.entries(heures).reduce((a, [h, q]) => (a[h.slice(11)] = (a[h.slice(11)] || 0) + q, a), {}) : {}).sort((a, b) => b[1] - a[1])[0];
  const jours = {}, hMoy = {};
  for (const s of sales) {
    const sc = 10 ** (s.currency?.scale ?? 2), d = (s.closed_at || s.created_at).slice(0, 10);
    jours[d] = (jours[d] || 0) + (s.price?.gross_amount ?? (s.items || []).reduce((t, i) => t + (i.price?.total_gross_amount || 0), 0)) / sc;
  }
  const nbJours = Object.keys(jours).length || 1;
  for (const [h, q] of Object.entries(heures)) { const hh = h.slice(11); hMoy[hh] = (hMoy[hh] || 0) + q / nbJours; }
  const caTotal = lignes.reduce((t, l) => t + l.ca, 0), margeTotale = lignes.reduce((t, l) => t + (l.marge_totale || 0), 0);
  const rapport = { cafe: arg('--nom', 'Café exemple'), periode: [Object.keys(jours).sort()[0], Object.keys(jours).sort().pop()],
    ca_total: +caTotal.toFixed(2), marge_boissons: +margeTotale.toFixed(2), ca_par_jour: jours,
    articles_par_heure: Object.fromEntries(Object.entries(hMoy).sort().map(([h, v]) => [h, +v.toFixed(1)])), genere_le: new Date().toISOString(), source: MOCK ? 'données de test' : 'SumUp', ventes: sales.length,
    boissons: tasses, energie_par_tasse: +energieTasse.toFixed(3), energie_mesuree: kwhVente != null,
    heure_de_pointe: pic && `${pic[0]} h (${pic[1]} articles)`, produits: lignes };
  fs.writeFileSync(path.join(__dirname, 'rapport-ventes.json'), JSON.stringify(rapport, null, 2));
  const tpl = path.join(__dirname, 'modele-tableau.html');
  if (fs.existsSync(tpl)) fs.writeFileSync(path.join(__dirname, 'tableau-caisse.html'),
    fs.readFileSync(tpl, 'utf8').replace('/*RAPPORT*/null', JSON.stringify(rapport)));
  console.table(lignes);
  console.log(`Ventes : ${sales.length} · boissons : ${tasses} · énergie/tasse : ${energieTasse.toFixed(3)} € · pointe : ${rapport.heure_de_pointe}`);
  const sansRecette = lignes.filter(l => l.cout_tasse == null).map(l => l.nom);
  if (sansRecette.length) console.log('Sans recette (à compléter dans recettes.json) :', sansRecette.join(', '));
})().catch(e => { console.error(e.message); process.exit(1); });
