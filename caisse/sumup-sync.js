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
    const r = await fetch(u, { headers: { Authorization: `Bearer ${key}`, 'User-Agent': 'TasseNette/1.0' } });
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

// kWh consommés par heure (heure locale du relevé) à partir d'un relevé Enedis (format de 3-demo/exemple-releve-linky.csv)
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

// Calcul partagé avec le branchement en ligne (/api/caisse) : même rapport quelle que soit la caisse.
const { rapport: calculer } = require('../api/_caisses/rapport');
const { normaliser } = require('../api/_caisses/sumup');

(async () => {
  const ventes = (await fetchSales()).map(normaliser);
  const linky = linkyParHeure(arg('--linky'));
  const rapport = calculer({ ventes, recettes: cfg.recettes, prix_kwh: cfg.prix_kwh, kwhParHeure: linky, cafe: arg('--nom', 'Café exemple'), source: MOCK ? 'données de test' : 'SumUp' });
  fs.writeFileSync(path.join(__dirname, 'rapport-ventes.json'), JSON.stringify(rapport, null, 2));
  const tpl = path.join(__dirname, 'modele-tableau.html');
  if (fs.existsSync(tpl)) fs.writeFileSync(path.join(__dirname, 'tableau-caisse.html'),
    fs.readFileSync(tpl, 'utf8').replace('/*RAPPORT*/null', JSON.stringify(rapport)));
  console.table(rapport.produits);
  console.log(`Ventes : ${rapport.ventes} · boissons : ${rapport.boissons} · énergie/tasse : ${rapport.energie_par_tasse.toFixed(3)} € · pointe : ${rapport.heure_de_pointe}`);
  if (rapport.sans_recette.length) console.log('Sans recette (à compléter dans recettes.json) :', rapport.sans_recette.join(', '));
})().catch(e => { console.error(e.message); process.exit(1); });
