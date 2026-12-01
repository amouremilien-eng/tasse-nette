// Tasse Nette · fonction « releve » (Supabase Edge Function)
// Relève les prix affichés publiquement sur les sites des fournisseurs (table sources_catalogue)
// et les enregistre dans prix_catalogue, ramenés à l'unité du produit (€/kg, €/L, €/1 000) et hors taxe.
// Respecte robots.txt, s'identifie, attend entre deux requêtes, une seule visite par page et par relevé.
// Modes : POST (relevé complet, appelé chaque semaine par pg_cron) · GET ?test=<url> (essai, rien n'est enregistré).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const UA = "TasseNetteBot/0.1 (releve hebdomadaire de prix publics ; tassenette.fr)";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const robotsCache = new Map<string, { allow: boolean; re: RegExp; len: number }[]>();

// Règles robots.txt façon Google : la règle la plus longue qui correspond l'emporte, « Allow » gagne en cas d'égalité.
async function autorise(url: URL) {
  if (!robotsCache.has(url.host)) {
    const regles: { allow: boolean; re: RegExp; len: number }[] = [];
    try {
      const t = await fetch(`${url.protocol}//${url.host}/robots.txt`, { headers: { "User-Agent": UA } }).then(r => r.ok ? r.text() : "");
      let pourNous = false, dansGroupe = false;
      for (const brut of t.split("\n")) {
        const l = brut.replace(/#.*/, "").trim(); if (!l) continue;
        const i = l.indexOf(":"); if (i < 0) continue;
        const key = l.slice(0, i).trim().toLowerCase(), val = l.slice(i + 1).trim();
        if (key === "user-agent") { if (!dansGroupe) pourNous = false; dansGroupe = true; if (val === "*" || val.toLowerCase().includes("tassenette")) pourNous = true; continue; }
        dansGroupe = false;
        if (pourNous && (key === "disallow" || key === "allow") && val) {
          const re = new RegExp("^" + val.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
          regles.push({ allow: key === "allow", re, len: val.length });
        }
      }
    } catch (_) { /* pas de robots.txt : autorisé */ }
    robotsCache.set(url.host, regles);
  }
  const chemin = url.pathname + url.search;
  let best: { allow: boolean; len: number } | null = null;
  for (const r of robotsCache.get(url.host)!) if (r.re.test(chemin) && (!best || r.len > best.len || (r.len === best.len && r.allow))) best = r;
  return !best || best.allow;
}

function prixDepuisHtml(html: string): { prix: number; devise?: string; nom?: string } | null {
  // 1. Données structurées schema.org (JSON-LD), présentes sur la plupart des boutiques
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1].trim());
      const items: any[] = [];
      const walk = (x: any) => { if (!x) return; if (Array.isArray(x)) x.forEach(walk); else if (typeof x === "object") { items.push(x); if (x["@graph"]) walk(x["@graph"]); } };
      walk(j);
      for (const it of items) {
        const t = [].concat(it["@type"] || []).join(",");
        if (!/Product/i.test(t)) continue;
        const offers = [].concat(it.offers || []) as any[];
        for (const o of offers) {
          const p = o.price ?? o.lowPrice ?? o.priceSpecification?.price ?? (Array.isArray(o.offers) ? o.offers[0]?.price : undefined);
          if (p != null && !isNaN(+String(p).replace(",", "."))) return { prix: +String(p).replace(",", "."), devise: o.priceCurrency, nom: it.name };
        }
      }
    } catch (_) { /* JSON invalide, on continue */ }
  }
  // 2. Microdonnées et balises Open Graph
  const meta = html.match(/itemprop=["']price["'][^>]*content=["']([\d.,]+)/i) || html.match(/content=["']([\d.,]+)["'][^>]*itemprop=["']price["']/i)
    || html.match(/property=["'](?:product|og):price:amount["'][^>]*content=["']([\d.,]+)/i);
  if (meta) return { prix: +meta[1].replace(",", ".") };
  return null;
}

async function relever(url: string) {
  const u = new URL(url);
  if (!(await autorise(u))) return { ok: false, erreur: "interdit par robots.txt" };
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "fr-FR,fr" } });
  if (!r.ok) return { ok: false, erreur: `HTTP ${r.status}` };
  const p = prixDepuisHtml(await r.text());
  return p ? { ok: true, ...p } : { ok: false, erreur: "prix introuvable sur la page" };
}

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

// Rôle du jeton appelant (la signature est déjà vérifiée par Supabase, verify_jwt = true).
function role(req: Request) {
  try { return JSON.parse(atob((req.headers.get("Authorization") ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; } catch (_) { return null; }
}

Deno.serve(async (req) => {
  const test = new URL(req.url).searchParams.get("test");
  // Mode essai réservé à l'administration (évite que la fonction serve de relais vers n'importe quelle adresse).
  if (test) return role(req) === "service_role" ? json(await relever(test)) : json({ erreur: "réservé" }, 403);
  if (req.method !== "POST") return json({ erreur: "méthode" }, 405);
  // Au plus un relevé toutes les 20 h, quel que soit le nombre d'appels (le cron passe chaque lundi).
  const { data: dernier } = await sb.from("prix_catalogue").select("releve_le").order("releve_le", { ascending: false }).limit(1);
  if (dernier?.length && Date.now() - +new Date(dernier[0].releve_le) < 20 * 3600e3) return json({ erreur: "déjà relevé récemment" }, 429);
  const { data: sources, error } = await sb.from("sources_catalogue").select("*").eq("actif", true);
  if (error) return json({ erreur: error.message }, 500);
  const res = [];
  for (const s of sources!) {
    let r: any;
    try { r = await relever(s.url); } catch (e) { r = { ok: false, erreur: String(e).slice(0, 200) }; }
    const ht = r.ok ? (s.prix_ttc ? r.prix / (1 + s.tva) : r.prix) : null;
    const ligne = { source_id: s.id, prix_page: r.ok ? r.prix : null, prix_unitaire_ht: r.ok ? Math.round(ht / s.quantite * 10000) / 10000 : null, ok: r.ok, erreur: r.erreur ?? null };
    await sb.from("prix_catalogue").insert(ligne);
    res.push({ id: s.id, ...ligne });
    await new Promise(z => setTimeout(z, 1500)); // politesse envers les sites
  }
  return json({ releves: res.length, ok: res.filter(x => x.ok).length, details: res });
});
