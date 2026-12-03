// Tasse Nette · lecture d'un export de ventes de n'importe quelle caisse (CSV ou Excel .xlsx), dans le navigateur.
// Reconnaît seul les colonnes (produit, quantité, montant, date…), puis rend les ventes au format commun :
// { id, date (ISO), total (€), lignes: [{ nom, quantite, montant (€) }] }. Aucun fichier n'est envoyé : seulement les lignes utiles.
(function (racine, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else racine.TNImport = f(); })(this, function () {
  const txt = (x) => (x && typeof x === 'object' ? String(x.n) : String(x ?? ''));
  const simple = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Rôles reconnus et noms de colonnes habituels (français et anglais), du plus sûr au moins sûr
  const ROLES = {
    nom: ['produit', 'article', 'libelle', 'designation', 'nom du produit', 'nom article', 'libelle article', 'intitule', 'description', 'product', 'product name', 'item', 'item name', 'name', 'nom'],
    quantite: ['quantite', 'qte', 'qt', 'quantite vendue', 'nombre', 'nb', 'quantity', 'qty', 'units', 'unites', 'count'],
    montant: ['total ttc', 'montant ttc', 'ca ttc', 'chiffre d affaires ttc', 'prix total ttc', 'total', 'montant', 'chiffre d affaires', 'ca', 'prix total', 'gross sales', 'total price', 'amount', 'sales', 'net sales', 'total money'],
    prix: ['prix unitaire ttc', 'prix unitaire', 'pu ttc', 'pu', 'prix ttc', 'prix', 'unit price', 'price'],
    date: ['date et heure', 'date heure', 'date de vente', 'date de la vente', 'date', 'horodatage', 'datetime', 'date time', 'created at', 'closed at', 'created', 'timestamp', 'jour'],
    heure: ['heure', 'heure de vente', 'time', 'hour'],
    ticket: ['n ticket', 'numero de ticket', 'no ticket', 'ticket', 'id ticket', 'numero ticket', 'transaction', 'transaction id', 'id transaction', 'receipt', 'receipt number', 'order id', 'commande', 'n commande', 'facture', 'id vente', 'vente id', 'reference'],
  };
  const NOMS_ROLES = { nom: 'Produit', quantite: 'Quantité', montant: 'Montant TTC', prix: 'Prix unitaire', date: 'Date', heure: 'Heure', ticket: 'N° de ticket' };

  function score(entete, role) {
    const h = simple(entete);
    if (!h) return 0;
    let best = 0;
    ROLES[role].forEach((s, i) => {
      const poids = 1 - i / 100; // à égalité, le premier synonyme l'emporte
      if (h === s) best = Math.max(best, 3 * poids);
      else if (h.startsWith(s + ' ') || h.endsWith(' ' + s)) best = Math.max(best, 2 * poids);
      else if (s.length > 3 && (' ' + h + ' ').includes(' ' + s + ' ')) best = Math.max(best, 1 * poids);
    });
    return best;
  }

  // Associe chaque rôle à une colonne au plus (meilleurs scores d'abord). Renvoie { role: index }
  function detecter(entetes) {
    const cand = [];
    entetes.forEach((e, i) => Object.keys(ROLES).forEach((r) => { const s = score(e, r); if (s) cand.push({ r, i, s }); }));
    cand.sort((a, b) => b.s - a.s);
    const map = {}, prises = new Set();
    for (const c of cand) if (map[c.r] == null && !prises.has(c.i)) { map[c.r] = c.i; prises.add(c.i); }
    return map;
  }

  // ---- CSV : séparateur deviné (; , tabulation |), guillemets gérés ----
  function lireCSV(texte) {
    texte = texte.replace(/^﻿/, '');
    const premiere = texte.split(/\r?\n/).find((l) => l.trim()) || '';
    const sep = [';', ',', '\t', '|'].map((s) => [s, premiere.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const lignes = []; let ligne = [], champ = '', q = false;
    for (let i = 0; i < texte.length; i++) {
      const c = texte[i];
      if (q) { if (c === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else q = false; } else champ += c; }
      else if (c === '"' && champ === '') q = true;
      else if (c === sep) { ligne.push(champ); champ = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && texte[i + 1] === '\n') i++; ligne.push(champ); lignes.push(ligne); ligne = []; champ = ''; }
      else champ += c;
    }
    if (champ !== '' || ligne.length) { ligne.push(champ); lignes.push(ligne); }
    return lignes.filter((l) => l.some((x) => String(x).trim() !== ''));
  }

  // UTF-8, sinon Windows-1252 (exports Excel français)
  function decoder(octets) {
    const u = new TextDecoder('utf-8').decode(octets);
    return u.includes('�') ? new TextDecoder('windows-1252').decode(octets) : u;
  }

  // ---- Excel .xlsx : archive zip lue avec DecompressionStream, 1re feuille ----
  async function dezipper(buf) {
    const v = new DataView(buf), fichiers = {};
    let fin = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error('Fichier Excel illisible');
    let p = v.getUint32(fin + 16, true);
    const n = v.getUint16(fin + 10, true);
    for (let k = 0; k < n; k++) {
      const meth = v.getUint16(p + 10, true), taille = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
      const nom = new TextDecoder().decode(new Uint8Array(buf, p + 46, ln));
      fichiers[nom] = { meth, taille, loc };
      p += 46 + ln + le + lc;
    }
    return async (nom) => {
      const f = fichiers[nom];
      if (!f) return null;
      const deb = f.loc + 30 + v.getUint16(f.loc + 26, true) + v.getUint16(f.loc + 28, true), brut = new Uint8Array(buf, deb, f.taille);
      if (f.meth === 0) return new TextDecoder().decode(brut);
      const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(flux).text();
    };
  }
  const xml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
  const textes = (s) => [...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => xml(m[1])).join('');
  const colonne = (ref) => [...ref.replace(/\d+/g, '')].reduce((t, c) => t * 26 + c.charCodeAt(0) - 64, 0) - 1;

  async function lireXLSX(buf) {
    const lire = await dezipper(buf);
    const partages = [...((await lire('xl/sharedStrings.xml')) || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textes(m[1]));
    const wb = (await lire('xl/workbook.xml')) || '', rels = (await lire('xl/_rels/workbook.xml.rels')) || '';
    const rid = (wb.match(/<sheet\b[^>]*\br:id="([^"]+)"/) || [])[1];
    let cible = rid && (rels.match(new RegExp(`<Relationship\\b[^>]*Id="${rid}"[^>]*Target="([^"]+)"`)) || rels.match(new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${rid}"`)) || [])[1];
    cible = cible ? (cible.startsWith('/') ? cible.slice(1) : 'xl/' + cible.replace(/^\.\//, '')) : 'xl/worksheets/sheet1.xml';
    const feuille = await lire(cible);
    if (!feuille) throw new Error('Feuille Excel introuvable');
    const lignes = [];
    for (const m of feuille.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const l = [];
      for (const c of m[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1], corps = c[2] || '', ref = (at.match(/\br="([A-Z]+\d+)"/) || [])[1], t = (at.match(/\bt="(\w+)"/) || [])[1];
        const val = (corps.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        const i = ref ? colonne(ref) : l.length;
        // Nombre brut gardé tel quel : ce peut être une date Excel (jours depuis 1900)
        l[i] = t === 's' ? partages[+val] : t === 'inlineStr' ? textes(corps) : val == null ? '' : (!t || t === 'n') ? { n: +val } : xml(val);
      }
      lignes.push(Array.from(l, (x) => (x == null ? '' : x)));
    }
    return lignes.filter((l) => l.some((x) => txt(x).trim() !== ''));
  }

  // ---- Valeurs ----
  function nombre(x) {
    if (x && typeof x === 'object') return x.n;
    let s = String(x ?? '').replace(/[\s  €$£]|EUR/gi, '');
    if (!s) return NaN;
    const neg = /^\(.*\)$/.test(s); s = s.replace(/[()]/g, '');
    const v = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (v > p) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
    const n = parseFloat(s);
    return neg ? -n : n;
  }
  // Date (et heure) en heure locale du navigateur -> ISO. Formats : JJ/MM/AAAA, AAAA-MM-JJ, nombre de jours Excel.
  function date(x, h) {
    let d;
    if (x && typeof x === 'object') {
      const ms = Math.round((x.n - 25569) * 864e5), u = new Date(ms);
      d = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds());
    } else {
      const s = txt(x).trim();
      let m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})(?:[ T,]+(\d{1,2})[:hH](\d{2})(?::(\d{2}))?)?/);
      if (m) d = new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
      else if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?(Z|[+-]\d{2}:?\d{2})?/))) d = m[7] ? new Date(s) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
      else return null;
    }
    if (h != null && h !== '') {
      if (typeof h === 'object') { const mn = Math.round((h.n % 1) * 1440); d.setHours(Math.floor(mn / 60), mn % 60, 0); }
      else { const m = String(h).match(/(\d{1,2})[:hH](\d{2})/); if (m) d.setHours(+m[1], +m[2], 0); }
    }
    return isNaN(d) ? null : d.toISOString();
  }

  // Ligne d'en-tête : la première des 15 premières qui contient au moins un produit et une date ou un montant
  function entete(lignes) {
    for (let i = 0; i < Math.min(15, lignes.length); i++) {
      const map = detecter(lignes[i].map((x) => (x && typeof x === 'object' ? '' : x)));
      if (map.nom != null && (map.date != null || map.montant != null || map.quantite != null)) return { index: i, map };
    }
    return { index: 0, map: detecter(lignes[0] || []) };
  }

  // Lignes du tableur + correspondance des colonnes -> ventes au format commun
  function ventes(lignes, debut, map) {
    const val = (l, r) => (map[r] != null ? l[map[r]] : undefined), parTicket = new Map(), refus = { sans_date: 0, sans_produit: 0 };
    for (const l of lignes.slice(debut + 1)) {
      const nom = txt(val(l, 'nom')).trim();
      if (!nom || /^(sous[ -]?)?total\b/i.test(nom)) { refus.sans_produit++; continue; }
      const iso = date(val(l, 'date'), val(l, 'heure'));
      if (!iso) { refus.sans_date++; continue; }
      let q = nombre(val(l, 'quantite')); if (!isFinite(q)) q = 1;
      if (!q) continue;
      let m = nombre(val(l, 'montant'));
      if (!isFinite(m)) { const pu = nombre(val(l, 'prix')); m = isFinite(pu) ? pu * q : 0; }
      const tk = txt(val(l, 'ticket')).trim(), cle = tk ? 't' + tk : 'd' + iso;
      let v = parTicket.get(cle);
      if (!v) parTicket.set(cle, (v = { id: cle.slice(1), date: iso, total: 0, lignes: [] }));
      v.lignes.push({ nom: nom.slice(0, 120), quantite: q, montant: Math.round(m * 100) / 100 });
      v.total = Math.round((v.total + m) * 100) / 100;
    }
    return { ventes: [...parTicket.values()], refus };
  }

  // Fichier (File/Blob) -> { lignes, debut, map, entetes }
  async function lireFichier(fichier) {
    const buf = await fichier.arrayBuffer(), b = new Uint8Array(buf, 0, 4);
    const lignes = b[0] === 0x50 && b[1] === 0x4b ? await lireXLSX(buf) : lireCSV(decoder(new Uint8Array(buf)));
    if (!lignes.length) throw new Error('Fichier vide');
    const { index, map } = entete(lignes);
    return { lignes, debut: index, map, entetes: lignes[index].map(txt) };
  }

  return { lireFichier, lireCSV, lireXLSX, decoder, detecter, entete, ventes, nombre, date, ROLES, NOMS_ROLES };
});
