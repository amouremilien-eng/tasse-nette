// Ajoute à donnees.js la section « Qui fait quoi » (PR et commits récents du dépôt).
// Usage : node /mnt/project-files/tableau-suivi/qui.js   (gh doit être disponible)
const fs = require('fs'), { execSync } = require('child_process');
const F = __dirname + '/donnees.js', REPO = 'amouremilien-eng/tasse-nette', EMIL = 'amouremilien-eng';
const src = fs.readFileSync(F, 'utf8'); const win = {}; new Function('window', src)(win); const TN = win.TN;
const gh = (p) => JSON.parse(execSync(`gh api '${p}'`, { encoding: 'utf8', maxBuffer: 2e7 }));
const ben = (TN.qui && TN.qui.ben_login) || null;
const quiPR = (pr) => {
  const login = pr.user && pr.user.login, ref = (pr.head && pr.head.ref) || '';
  if (ben && login === ben) return 'ben';
  if (login && login !== EMIL && login !== 'claude' && !/\[bot\]$/.test(login)) return 'ben';
  if (ref.startsWith('agents/')) return 'agents';
  return 'emil';
};
const prs = gh(`repos/${REPO}/pulls?state=all&per_page=30&sort=updated&direction=desc`);
const parPR = {};
const listePR = prs.map((p) => { const q = quiPR(p); parPR[p.number] = q; return {
  n: p.number, titre: p.title, qui: q, auteur: p.user && p.user.login,
  etat: p.merged_at ? 'fusionnée' : p.state === 'open' ? (p.draft ? 'brouillon' : 'ouverte') : 'fermée',
  date: p.merged_at || p.updated_at, lien: p.html_url, branche: p.head && p.head.ref }; });
const commits = gh(`repos/${REPO}/commits?per_page=20`).map((c) => {
  const msg = c.commit.message.split('\n')[0], m = msg.match(/\(#(\d+)\)\s*$/) || msg.match(/pull request #(\d+)/);
  const login = c.author && c.author.login;
  let q = m && parPR[m[1]] ? parPR[m[1]] : (ben && login === ben) || (login && login !== EMIL && login !== 'claude') ? 'ben' : 'emil';
  return { sha: c.sha.slice(0, 7), msg, qui: q, date: c.commit.author.date, lien: c.html_url };
});
const compte = (arr) => arr.reduce((o, x) => (o[x.qui] = (o[x.qui] || 0) + 1, o), {});
TN.qui = { ben_login: ben, maj: new Date().toISOString(), prs: listePR.slice(0, 15), commits: commits.slice(0, 12), totaux: { prs: compte(listePR), commits: compte(commits) } };
const entete = src.split('\n')[0].startsWith('//') ? src.split('\n')[0] + '\n' : '';
fs.writeFileSync(F, entete + 'window.TN = ' + JSON.stringify(TN, null, 2) + ';\n');
console.log('qui.js : ' + listePR.length + ' PR, ' + commits.length + ' commits, Ben = ' + (ben || 'login inconnu'));
