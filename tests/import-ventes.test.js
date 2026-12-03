// Lancer : node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../assets/import-ventes.js');

test('CSV français : point-virgule, virgule décimale, colonnes reconnues seules', () => {
  const csv = 'Export caisse\nN° ticket;Date;Heure;Libellé article;Quantité;Prix unitaire TTC;Montant TTC\n'
    + '1042;28/11/2026;08:15;Cappuccino;2;4,20;8,40\n1042;28/11/2026;08:15;Espresso;1;2,10;2,10\n1043;28/11/2026;09:40;Latte;1;4,80;4,80\n;;;Total;;;15,30\n';
  const lignes = I.lireCSV(csv), { index, map } = I.entete(lignes);
  assert.equal(index, 1);
  assert.deepEqual(map, { ticket: 0, date: 1, heure: 2, nom: 3, quantite: 4, prix: 5, montant: 6 });
  const { ventes } = I.ventes(lignes, index, map);
  assert.equal(ventes.length, 2);
  assert.equal(ventes[0].total, 10.5);
  assert.deepEqual(ventes[0].lignes[0], { nom: 'Cappuccino', quantite: 2, montant: 8.4 });
  assert.equal(new Date(ventes[1].date).getHours(), 9);
});

test('CSV anglais à virgules, guillemets, sans ticket ni montant', () => {
  const csv = 'Date,Item,Qty,Price\n"2026-11-28 10:05","Flat white, oat",1,"4.50"\n2026-11-28 10:05,Espresso,2,2.00\n';
  const lignes = I.lireCSV(csv), { index, map } = I.entete(lignes);
  const { ventes } = I.ventes(lignes, index, map);
  assert.equal(ventes.length, 1); // même heure, sans ticket : une vente
  assert.equal(ventes[0].lignes[0].nom, 'Flat white, oat');
  assert.equal(ventes[0].lignes[1].montant, 4);
});

test('nombres et dates', () => {
  assert.equal(I.nombre('1 234,50 €'), 1234.5);
  assert.equal(I.nombre('1,234.50'), 1234.5);
  assert.equal(I.nombre('(3,00)'), -3);
  assert.equal(I.date('31/12/26 7h05').slice(0, 4), new Date(2026, 11, 31, 7, 5).toISOString().slice(0, 4));
  assert.equal(I.date('n/a'), null);
});

test('Excel .xlsx : titre au-dessus, dates Excel', async () => {
  const buf = require('fs').readFileSync(__dirname + '/fixtures/ventes.xlsx'), r = await I.lireFichier({ arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) });
  assert.equal(r.debut, 1);
  const { ventes } = I.ventes(r.lignes, r.debut, r.map);
  assert.equal(ventes.length, 2);
  assert.equal(ventes[0].total, 10.5);
  assert.equal(new Date(ventes[0].date).getMinutes(), 15);
});
