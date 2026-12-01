// Lancer : node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../assets/moteur.js');
const PROFILS = require('../assets/moteur/profils.json');

const proche = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('conversions et pertes', () => {
  proche(M.convertir(5, 'cl', 'ml'), 50);
  proche(M.convertir(250, 'g', 'kg'), 0.25);
  assert.throws(() => M.convertir(1, 'g', 'ml'));
  proche(M.prixUnitaire({ prix: 10, par: 'kg', perte: 0.5 }), 0.02); // 10 €/kg, 50 % de perte = 2 c le g
});

test('même résultat que la fiche de rentabilité actuelle (ma-fiche)', () => {
  // Formule de ma-fiche : mat = g*pc/1000 + ml*pl/1000 + autre + pg*emp ; élec = kWh machine * prix kWh / boissons par jour
  const pc = 19, pl = 1.05, pg = 0.06, emp = 0.5, mach = 13.1, kwh = 0.1624, tj = 150, TVA = 1.1;
  const carte = [{ id: 'cap', g: 18, ml: 150, autre: 0, prix: 4.2 }, { id: 'moc', g: 18, ml: 200, autre: 0.28, prix: 5 }, { id: 'the', g: 0, ml: 0, autre: 0.18, prix: 3.5 }];
  const r = M.analyser({
    tva: 0.1,
    ingredients: { cafe: { prix: pc, par: 'kg' }, lait: { prix: pl, par: 'L' }, gob: { prix: pg, par: 'piece' } },
    produits: carte.map((b) => ({ id: b.id, nom: b.id, prixTTC: b.prix, autre: b.autre, composants: [
      { ingredient: 'cafe', quantite: b.g, unite: 'g' }, { ingredient: 'lait', quantite: b.ml, unite: 'ml' }, { ingredient: 'gob', quantite: 1, part: emp }] })),
    partages: [{ nom: 'Électricité', montant: mach * kwh, repartition: 'volume', volume: tj }]
  });
  carte.forEach((b) => {
    const attendu = b.g * pc / 1000 + b.ml * pl / 1000 + b.autre + pg * emp + mach * kwh / tj;
    const p = r.produits.find((x) => x.id === b.id);
    proche(p.cout, attendu);
    proche(p.marge, b.prix / TVA - attendu);
  });
});

test('le personnel d’un créneau se répartit au temps de préparation', () => {
  const r = M.analyser({
    ingredients: {}, produits: [{ id: 'a', nom: 'A', prixTTC: 5, secondes: 30 }, { id: 'b', nom: 'B', prixTTC: 5, secondes: 90 }],
    partages: [{ nom: 'Personnel 15 h-17 h', montant: 60, repartition: 'temps' }],
    ventes: { a: 30, b: 10 }
  });
  // 30 x 30 s + 10 x 90 s = 1 800 s : A paie 60 x 30 / 1 800 = 1 €, B 3 € ; 30 x 1 + 10 x 3 = 60 €
  proche(r.produits[0].partages['Personnel 15 h-17 h'], 1);
  proche(r.produits[1].partages['Personnel 15 h-17 h'], 3);
});

test('prix conseillé : arrondi aux 10 c et hausse plafonnée à 50 c', () => {
  const p = (id, prix, q) => ({ id, nom: id, prixTTC: prix, composants: [{ ingredient: 'x', quantite: q }] });
  const r = M.analyser({
    ingredients: { x: { prix: 1, par: 'piece' } },
    produits: [p('cher', 3, 2), p('a', 5, 0.5), p('b', 5, 0.5), p('c', 5, 0.5), p('d', 5, 0.5)]
  });
  const c = r.conseils.find((x) => x.id === 'cher');
  assert.equal(c.prixConseille, 3.5);
  proche(c.gainParUnite, 0.5 / 1.1);
});

test('impact d’une hausse du café sur la période', () => {
  const p = JSON.parse(JSON.stringify(PROFILS.cafe));
  p.ventes = { esp: 100, cap: 50, lat: 50 };
  const i = M.impact(p, 'cafe', 0.15);
  // +15 % sur 19 €/kg = +2,85 €/kg : espresso 9 g → +0,02565 € ; cappuccino et latte 18 g → +0,0513 €
  proche(i.lignes.find((l) => l.id === 'esp').parUnite, 0.02565);
  proche(i.total, 100 * 0.02565 + 100 * 0.0513);
});

test('les profils café, boulangerie et bar se calculent', () => {
  for (const [id, p] of Object.entries(PROFILS).filter(([k]) => k[0] !== '_')) {
    const r = M.analyser({ ...p, ventes: Object.fromEntries(p.produits.map((x) => [x.id, 50])) });
    assert.equal(r.produits.length, p.produits.length, id);
    r.produits.forEach((x) => assert.ok(x.cout > 0 && x.cout < x.ht, `${id} ${x.nom} : coût ${x.cout}, HT ${x.ht}`));
  }
});
