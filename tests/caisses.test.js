// Lancer : node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const square = require('../api/_caisses/square.js');
const { lireImport } = require('../api/caisse.js');

test('Square : commande -> format commun', () => {
  const v = square.normaliser({ id: 'o1', closed_at: '2026-11-28T08:15:00Z', total_money: { amount: 1050, currency: 'EUR' },
    line_items: [{ name: 'Cappuccino', quantity: '2', total_money: { amount: 840 } }, { name: 'Espresso', quantity: '1', total_money: { amount: 210 } }] });
  assert.deepEqual(v, { id: 'o1', date: '2026-11-28T08:15:00Z', total: 10.5, lignes: [{ nom: 'Cappuccino', quantite: 2, montant: 8.4 }, { nom: 'Espresso', quantite: 1, montant: 2.1 }] });
});

test('import : format compact validé', () => {
  const v = lireImport({ ventes: [['2026-11-28T08:15:00Z', [['Latte', 1, 4.8], ['Espresso', 2, 4.2]]]] });
  assert.equal(v.length, 1);
  assert.equal(v[0].total, 9);
  assert.equal(lireImport({ ventes: [['pas une date', []]] }), null);
  assert.equal(lireImport({ ventes: [['2026-11-28T08:15:00Z', [['', 1, 1]]]] }), null);
  assert.equal(lireImport({}), null);
});
