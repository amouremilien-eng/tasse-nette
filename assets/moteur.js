/*
 * Tasse Nette - moteur de coût par produit.
 *
 * Générique : il ne connaît ni le café ni le lait. Il calcule, pour n'importe quel
 * commerce qui transforme ce qu'il vend (café, boulangerie, bar, glacier...) :
 *   coût complet = matière (recette x prix d'achat, pertes comprises)
 *                + coûts partagés répartis (électricité, personnel par créneau...)
 *   puis marge, taux de marge, prix conseillé et impact d'une hausse de prix d'achat.
 *
 * Utilisable dans le navigateur (window.TNMoteur) et dans Node (require).
 * Aucune dépendance. Les montants sont en euros HT, sauf prixTTC.
 * Profils de démarrage : assets/moteur/profils.json. Tests : node --test tests/*.test.js
 */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.TNMoteur = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Chaque unité est ramenée à une unité de base : g, ml ou pièce.
  var UNITES = {
    g: ['masse', 1], kg: ['masse', 1000],
    ml: ['volume', 1], cl: ['volume', 10], l: ['volume', 1000], L: ['volume', 1000],
    piece: ['piece', 1], 'pièce': ['piece', 1], u: ['piece', 1]
  };

  function nombre(v) {
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function unite(u) {
    var d = UNITES[u];
    if (!d) throw new Error('Unité inconnue : ' + u);
    return d;
  }

  function baseDe(u) { var t = unite(u)[0]; return t === 'masse' ? 'g' : t === 'volume' ? 'ml' : 'piece'; }
  function somme(a, k) { return a.reduce(function (s, x) { return s + (k ? x[k] : x); }, 0); }

  /** Convertit une quantité vers une autre unité de même nature (g -> kg, cl -> L...). */
  function convertir(quantite, de, vers) {
    var a = unite(de), b = unite(vers);
    if (a[0] !== b[0]) throw new Error('Impossible de convertir ' + de + ' en ' + vers);
    return nombre(quantite) * a[1] / b[1];
  }

  /**
   * Prix HT d'une unité de base (1 g, 1 ml ou 1 pièce) d'un ingrédient.
   * ingredient = { prix: 19, par: 'kg', perte: 0.05 } : 19 € le kg, 5 % de perte.
   */
  function prixUnitaire(ingredient) {
    var u = unite(ingredient.par || 'piece');
    var perte = Math.min(0.95, nombre(ingredient.perte));
    return nombre(ingredient.prix) / u[1] / (1 - perte);
  }

  /**
   * Coût matière d'un produit, détaillé par composant.
   * composant = { ingredient, quantite, unite?, part? } ; part = fraction des ventes
   * qui consomme ce composant (ex. gobelet sur 50 % des ventes à emporter).
   */
  function coutMatiere(produit, ingredients) {
    var lignes = (produit.composants || []).map(function (c) {
      var ing = ingredients[c.ingredient];
      if (!ing) throw new Error('Ingrédient inconnu dans « ' + produit.nom + ' » : ' + c.ingredient);
      var par = ing.par || 'piece';
      var base = convertir(c.quantite, c.unite || par, baseDe(par));
      var part = c.part == null ? 1 : nombre(c.part);
      return { ingredient: c.ingredient, nom: ing.nom || c.ingredient, cout: base * part * prixUnitaire(ing) };
    });
    if (produit.autre) lignes.push({ ingredient: 'autre', nom: 'Autres', cout: nombre(produit.autre) });
    return { total: somme(lignes, 'cout'), lignes: lignes };
  }

  /**
   * Répartit des coûts partagés (électricité, personnel d'un créneau, loyer...) sur les produits.
   * pool = { nom, montant, repartition: 'volume' | 'temps', produits?: [ids], volume?: n }
   *   - 'volume' : chaque unité vendue paie la même part ;
   *   - 'temps'  : au prorata du temps de préparation (produit.secondes).
   * ventes = { idProduit: unités vendues sur la même période que le montant }.
   * pool.volume, s'il est donné, remplace le total des ventes (ex. « 150 boissons par jour »).
   * Renvoie { idProduit: { nomDuPool: coût par unité } }.
   */
  function repartir(pools, produits, ventes) {
    var res = {};
    produits.forEach(function (p) { res[p.id] = {}; });
    (pools || []).forEach(function (pool) {
      var cibles = produits.filter(function (p) { return !pool.produits || pool.produits.indexOf(p.id) >= 0; });
      var poids = function (p) { return pool.repartition === 'temps' ? Math.max(1, nombre(p.secondes)) : 1; };
      var vendus = function (p) { return ventes && ventes[p.id] != null ? nombre(ventes[p.id]) : 0; };
      var total = pool.volume != null
        ? nombre(pool.volume) * (pool.repartition === 'temps' ? poidsMoyen(cibles, poids, vendus) : 1)
        : somme(cibles.map(function (p) { return vendus(p) * poids(p); }));
      if (!total && pool.volume == null) {
        // Ventes inconnues : on suppose une unité de chaque produit.
        total = somme(cibles.map(poids));
      }
      cibles.forEach(function (p) {
        res[p.id][pool.nom] = total > 0 ? nombre(pool.montant) * poids(p) / total : 0;
      });
    });
    return res;
  }

  function poidsMoyen(cibles, poids, vendus) {
    var v = somme(cibles.map(vendus));
    if (!v) return cibles.length ? somme(cibles.map(poids)) / cibles.length : 1;
    return somme(cibles.map(function (p) { return poids(p) * vendus(p); })) / v;
  }

  function arrondiHaut(x, pas) { return Math.ceil(x / pas - 1e-9) * pas; }
  function centimes(x) { return Math.round(x * 100) / 100; }

  /**
   * Analyse complète d'une carte.
   * entree = {
   *   ingredients: { id: { nom, prix, par, perte? } },
   *   produits:    [ { id, nom, prixTTC, tva?, composants, autre?, secondes? } ],
   *   partages?:   [ pools, voir repartir ],
   *   ventes?:     { id: unités vendues },
   *   tva?:        0.1 (taux par défaut),
   *   arrondi?:    0.1, hausseMax?: 0.5, coutCibleMax?: 0.2 (règles du prix conseillé)
   * }
   */
  function analyser(entree) {
    var ing = entree.ingredients || {}, tvaDef = entree.tva == null ? 0.1 : nombre(entree.tva);
    var produits = (entree.produits || []).filter(function (p) { return nombre(p.prixTTC) > 0; });
    var parts = repartir(entree.partages, produits, entree.ventes);
    var L = produits.map(function (p) {
      var tva = p.tva == null ? tvaDef : nombre(p.tva), mat = coutMatiere(p, ing);
      var partages = parts[p.id] || {};
      var cPart = somme(Object.keys(partages).map(function (k) { return partages[k]; }));
      var cout = mat.total + cPart, ht = nombre(p.prixTTC) / (1 + tva), marge = ht - cout;
      return {
        id: p.id, nom: p.nom, prixTTC: nombre(p.prixTTC), tva: tva, ht: ht,
        matiere: mat.total, detail: mat.lignes, partages: partages, cout: cout,
        marge: marge, taux: ht ? marge / ht : 0, ratio: ht ? cout / ht : 1,
        vendus: entree.ventes && entree.ventes[p.id] != null ? nombre(entree.ventes[p.id]) : null
      };
    });
    var tri = L.slice().sort(function (a, b) { return a.taux - b.taux; });
    var bas = tri.slice(0, Math.min(3, L.length)), reste = tri.slice(bas.length);
    var plafondCible = entree.coutCibleMax == null ? 0.2 : nombre(entree.coutCibleMax);
    var cible = Math.min(plafondCible, reste.length ? somme(reste, 'ratio') / reste.length : plafondCible);
    var pas = nombre(entree.arrondi) || 0.1, hausse = entree.hausseMax == null ? 0.5 : nombre(entree.hausseMax);
    // Prix conseillé : celui qui aligne le produit sur la marge du reste de la carte,
    // arrondi au pas supérieur et limité à « hausseMax » de hausse à la fois.
    var conseils = bas.map(function (x) {
      var vise = cible > 0 ? arrondiHaut(x.cout / cible * (1 + x.tva), pas) : x.prixTTC;
      var plafond = Math.round((x.prixTTC + hausse) / pas) * pas;
      var prix = centimes(Math.min(vise, plafond));
      var utile = prix > x.prixTTC + 0.04;
      return { id: x.id, nom: x.nom, prixActuel: x.prixTTC, prixConseille: utile ? prix : x.prixTTC,
        gainParUnite: utile ? prix / (1 + x.tva) - x.ht : 0, coherent: !utile };
    });
    var tousVendus = L.length && L.every(function (x) { return x.vendus != null; });
    return {
      produits: L, tri: tri, conseils: conseils, coutCible: cible,
      margeMoyenne: L.length ? somme(L, 'marge') / L.length : 0,
      tauxMoyen: L.length ? somme(L, 'taux') / L.length : 0,
      margeTotale: tousVendus ? somme(L.map(function (x) { return x.marge * x.vendus; })) : null
    };
  }

  /**
   * Impact d'une variation du prix d'achat d'un ingrédient (ex. café +15 % : 0.15) :
   * coût en plus par unité et, si les ventes sont connues, sur la période.
   */
  function impact(entree, idIngredient, variation) {
    if (!entree.ingredients || !entree.ingredients[idIngredient]) throw new Error('Ingrédient inconnu : ' + idIngredient);
    var avant = analyser(entree);
    var copie = JSON.parse(JSON.stringify(entree));
    copie.ingredients[idIngredient].prix = nombre(copie.ingredients[idIngredient].prix) * (1 + variation);
    var apres = {};
    analyser(copie).produits.forEach(function (p) { apres[p.id] = p; });
    var lignes = avant.produits.map(function (p) {
      var d = apres[p.id].cout - p.cout;
      return { id: p.id, nom: p.nom, parUnite: d, periode: p.vendus != null ? d * p.vendus : null };
    }).filter(function (l) { return Math.abs(l.parUnite) > 1e-12; });
    var complet = lignes.every(function (l) { return l.periode != null; });
    return { lignes: lignes, total: complet ? somme(lignes, 'periode') : null };
  }

  return {
    version: 1, convertir: convertir, prixUnitaire: prixUnitaire, coutMatiere: coutMatiere,
    repartir: repartir, analyser: analyser, impact: impact, nombre: nombre
  };
});
