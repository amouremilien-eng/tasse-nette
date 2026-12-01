// Tasse Nette · comptes (Supabase Auth). Clé publique uniquement : la sécurité des données repose sur les règles RLS en base.
const TN_URL = 'https://dbwqlvbkvjamxixkwegq.supabase.co';
const TN_KEY = 'sb_publishable_jcYvCiPOoIRaX6n7nlKv0Q_gnPJpnb-';
// Si le script Supabase ne charge pas (réseau filtré, bloqueur, panne du CDN), tn vaut null : les outils sans compte restent utilisables.
const tn = window.supabase ? window.supabase.createClient(TN_URL, TN_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
const $ = (id) => document.getElementById(id);
const TN_INDISPO = 'Le service de compte ne répond pas depuis votre connexion (réseau filtré ou bloqueur de contenu). Réessayez dans un instant, depuis un autre réseau, ou écrivez-nous à amouremilien@gmail.com.';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function message(txt, type = 'err') { const m = $('msg'); m.textContent = txt; m.className = 'msg on ' + type; }
const ERREURS = {
  'Invalid login credentials': 'E-mail ou mot de passe incorrect.',
  'Email not confirmed': "Votre e-mail n'est pas encore confirmé : cliquez sur le lien reçu par e-mail.",
  'User already registered': 'Un compte existe déjà avec cet e-mail. Connectez-vous.',
  'Password should be at least': 'Le mot de passe doit faire au moins 10 caractères.',
  'Password should contain': 'Le mot de passe doit contenir au moins une lettre et un chiffre.',
  'rate limit': 'Trop de tentatives. Réessayez dans quelques minutes.',
};
function traduire(e) { const t = e?.message || String(e); for (const k in ERREURS) if (t.includes(k)) return ERREURS[k]; return 'Une erreur est survenue. Réessayez.'; }
async function departements(select) {
  if (!tn) { select.innerHTML = '<option value="">Indisponible</option>'; return; }
  const { data } = await tn.from('departements').select('code,nom').order('code');
  select.innerHTML = '<option value="">Choisir…</option>' + (data || []).map((d) => `<option value="${esc(d.code)}">${esc(d.code)} · ${esc(d.nom)}</option>`).join('');
}
