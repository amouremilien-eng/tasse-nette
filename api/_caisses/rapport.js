// Tasse Nette · calcul du rapport « ce que vous gardez sur chaque boisson » à partir de ventes au format commun,
// quelle que soit la caisse : { id, date (ISO), total (€), lignes: [{ nom, quantite, montant (€) }] }.
const heureParis = (iso) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}`;
};

// kwhParHeure : { 'AAAA-MM-JJ HH': kWh } (relevé Linky, heure de Paris), facultatif
function rapport({ ventes, recettes = {}, prix_kwh = 0.25, kwhParHeure = null, cafe = 'Mon café', source = 'caisse' }) {
  const prod = {}, heures = {}, jours = {};
  let tasses = 0;
  for (const v of ventes) {
    const h = heureParis(v.date), d = h.slice(0, 10);
    jours[d] = (jours[d] || 0) + v.total;
    for (const l of v.lignes) {
      const p = (prod[l.nom] ||= { qte: 0, ca: 0 });
      p.qte += l.quantite; p.ca += l.montant; heures[h] = (heures[h] || 0) + l.quantite;
      if (recettes[l.nom] != null) tasses += l.quantite;
    }
  }
  const kwhVente = kwhParHeure ? Object.keys(heures).reduce((t, h) => t + (kwhParHeure[h] || 0), 0) : null;
  const energieTasse = kwhVente != null && tasses ? (kwhVente * prix_kwh) / tasses : 0.03; // 0,03 € estimé sans Linky
  const produits = Object.entries(prod).filter(([, p]) => p.qte > 0).sort((a, b) => b[1].qte - a[1].qte).map(([nom, p]) => {
    const prixMoyen = p.ca / p.qte, matiere = recettes[nom], cout = matiere != null ? matiere + energieTasse : null;
    return { nom, vendus: p.qte, ca: +p.ca.toFixed(2), prix_moyen: +prixMoyen.toFixed(2),
      cout_tasse: cout && +cout.toFixed(2), marge_unitaire: cout && +(prixMoyen - cout).toFixed(2),
      marge_totale: cout && +((prixMoyen - cout) * p.qte).toFixed(2) };
  });
  const nbJours = Object.keys(jours).length || 1, parHeure = {}, moy = {};
  for (const [h, q] of Object.entries(heures)) { const hh = h.slice(11); parHeure[hh] = (parHeure[hh] || 0) + q; moy[hh] = (moy[hh] || 0) + q / nbJours; }
  const pic = Object.entries(parHeure).sort((a, b) => b[1] - a[1])[0], dates = Object.keys(jours).sort();
  return {
    cafe, periode: [dates[0], dates[dates.length - 1]],
    ca_total: +produits.reduce((t, l) => t + l.ca, 0).toFixed(2), marge_boissons: +produits.reduce((t, l) => t + (l.marge_totale || 0), 0).toFixed(2),
    ca_par_jour: Object.fromEntries(Object.entries(jours).map(([d, v]) => [d, +v.toFixed(2)])),
    articles_par_heure: Object.fromEntries(Object.entries(moy).sort().map(([h, v]) => [h, +v.toFixed(1)])),
    genere_le: new Date().toISOString(), source, ventes: ventes.length, boissons: tasses,
    energie_par_tasse: +energieTasse.toFixed(3), energie_mesuree: kwhVente != null,
    heure_de_pointe: pic && `${pic[0]} h (${pic[1]} articles)`, produits,
    sans_recette: produits.filter((l) => l.cout_tasse == null).map((l) => l.nom),
  };
}

module.exports = { rapport, heureParis };
