// Tasse Nette · veille IA : pose une même question à plusieurs IA (avec recherche web) et renvoie
// leur réponse, les marques nommées et les sources citées. Personne ne peut savoir ce que tapent
// les vrais utilisateurs : on mesure donc à partir de nos propres questions types.
// Variables Vercel : PILOTAGE_CLE, puis une clé par IA (facultatives) :
// OPENAI_API_KEY, PERPLEXITY_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY.
const crypto = require('crypto');

const IA = {
  chatgpt: { nom: 'ChatGPT', cle: 'OPENAI_API_KEY', appel: chatgpt },
  perplexity: { nom: 'Perplexity', cle: 'PERPLEXITY_API_KEY', appel: perplexity },
  gemini: { nom: 'Gemini', cle: 'GEMINI_API_KEY', appel: gemini },
  claude: { nom: 'Claude', cle: 'ANTHROPIC_API_KEY', appel: claude },
};
const CONSIGNE = 'Réponds comme à un utilisateur en France, en français, en citant des noms précis quand c’est utile.';

async function json(url, opts) {
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(50000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || 'HTTP ' + r.status);
  return j;
}

async function chatgpt(q, k) {
  const j = await json('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { authorization: 'Bearer ' + k, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4.1-mini', instructions: CONSIGNE, input: q, tools: [{ type: 'web_search_preview', user_location: { type: 'approximate', country: 'FR' } }] }),
  });
  let texte = '', sources = [];
  (j.output || []).forEach((o) => (o.content || []).forEach((c) => {
    if (c.type === 'output_text') { texte += c.text; (c.annotations || []).forEach((a) => a.url && sources.push(a.url)); }
  }));
  return { texte, sources };
}

async function perplexity(q, k) {
  const j = await json('https://api.perplexity.ai/chat/completions', {
    method: 'POST', headers: { authorization: 'Bearer ' + k, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'sonar', messages: [{ role: 'system', content: CONSIGNE }, { role: 'user', content: q }] }),
  });
  return { texte: (j.choices && j.choices[0] && j.choices[0].message.content) || '', sources: j.citations || (j.search_results || []).map((s) => s.url) };
}

// Niveau gratuit : on essaie du plus complet au plus léger, avec puis sans recherche Google
// (la recherche a son propre quota). La première combinaison acceptée l'emporte.
const ESSAIS_GEMINI = [['gemini-flash-latest', 1], ['gemini-flash-lite-latest', 1], ['gemini-flash-latest', 0], ['gemini-flash-lite-latest', 0]];
async function gemini(q, k) {
  let err;
  for (const [modele, web] of ESSAIS_GEMINI) {
    try {
      const j = await json('https://generativelanguage.googleapis.com/v1beta/models/' + modele + ':generateContent', {
        method: 'POST', headers: { 'x-goog-api-key': k, 'content-type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: CONSIGNE }] }, contents: [{ parts: [{ text: q }] }], ...(web ? { tools: [{ google_search: {} }] } : {}) }),
      });
      const c = (j.candidates || [])[0] || {};
      const texte = ((c.content && c.content.parts) || []).map((p) => p.text || '').join('');
      const sources = ((c.groundingMetadata && c.groundingMetadata.groundingChunks) || []).map((g) => g.web && (g.web.title || g.web.uri)).filter(Boolean);
      return { texte, sources, note: web ? '' : 'sans recherche web (quota gratuit atteint)' };
    } catch (e) { err = e; console.error('gemini', modele, web, e.message); }
  }
  throw err;
}

// Pas de SDK : le site n'a aucune dépendance, appel HTTP direct à l'API Messages.
async function claude(q, k) {
  const j = await json('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-opus-5-5', max_tokens: 16000, fallbacks: 'default', system: CONSIGNE,
      output_config: { effort: 'low' },
      tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 3, user_location: { type: 'approximate', country: 'FR' } }],
      messages: [{ role: 'user', content: q }],
    }),
  });
  if (j.stop_reason === 'refusal') return { texte: '(Claude a refusé de répondre à cette question.)', sources: [] };
  let texte = ''; const sources = [];
  (j.content || []).forEach((b) => {
    if (b.type === 'text') { texte += b.text; (b.citations || []).forEach((c) => c.url && sources.push(c.url)); }
  });
  return { texte, sources };
}

// Rang = ordre d'apparition dans la réponse ; insensible à la casse et aux accents.
const plat = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").toLowerCase();
function analyser(texte, marques) {
  const t = plat(texte);
  // Mot entier seulement : « Lomi » ne doit pas être trouvé dans un autre mot.
  const pos = (m) => { const r = new RegExp('(^|[^a-z0-9])' + plat(m).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])').exec(t); return r ? r.index + r[1].length : -1; };
  return marques.map((m) => ({ marque: m, pos: pos(m) })).filter((x) => x.pos >= 0)
    .sort((a, b) => a.pos - b.pos).map((x, i) => ({ marque: x.marque, rang: i + 1 }));
}
const domaine = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return String(u).slice(0, 80); } };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).end(); }
  const cle = (process.env.PILOTAGE_CLE || '').trim(), recu = String(req.headers['x-cle'] || '').trim();
  if (!cle) return res.status(503).json({ aConfigurer: true });
  if (recu.length !== cle.length || !crypto.timingSafeEqual(Buffer.from(recu), Buffer.from(cle))) { await new Promise((r) => setTimeout(r, 1000)); return res.status(401).json({ erreur: 'Mot de passe incorrect' }); }
  const dispo = Object.keys(IA).filter((id) => process.env[IA[id].cle]);
  if (req.method === 'GET') return res.json({ dispo });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const question = String(b.question || '').trim().slice(0, 600);
  const marques = (Array.isArray(b.marques) ? b.marques : []).map((m) => String(m).trim().slice(0, 60)).filter(Boolean).slice(0, 40);
  const choix = (Array.isArray(b.ias) ? b.ias : dispo).filter((id) => dispo.includes(id));
  if (!question) return res.status(400).json({ erreur: 'Question vide' });
  if (!choix.length) return res.status(400).json({ erreur: 'Aucune IA reliée : ajoutez une clé dans Vercel.' });

  const reponses = await Promise.all(choix.map(async (id) => {
    try {
      const r = await IA[id].appel(question, process.env[IA[id].cle]);
      const sources = [...new Set(r.sources.map(domaine))].slice(0, 12);
      return { id, nom: IA[id].nom + (r.note ? ' · ' + r.note : ''), texte: r.texte.slice(0, 6000), marques: analyser(r.texte, marques), sources };
    } catch (e) { console.error(id, e.message); return { id, nom: IA[id].nom, erreur: 'Réponse indisponible : ' + String(e.message).slice(0, 160) }; }
  }));
  res.json({ question, date: new Date().toISOString(), reponses });
};
