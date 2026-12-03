// Caisses branchables. Pour en ajouter une : un fichier qui expose id, nom, mode, pret(), lien(), echanger(), rafraichir(), ventes().
// Toute autre caisse : import du fichier d'export des ventes (/brancher-ma-caisse/, action « import » de api/caisse.js).
// Lightspeed (K-Series) et Zelty : accès partenaire à obtenir d'abord (README, section « Brancher les caisses »).
module.exports = { sumup: require('./sumup'), zettle: require('./zettle'), square: require('./square') };
