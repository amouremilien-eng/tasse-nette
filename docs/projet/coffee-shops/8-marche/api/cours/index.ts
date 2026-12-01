// Tasse Nette · fonction « cours » (Supabase Edge Function)
// Renvoie les cours du jour (café arabica, cacao, sucre), l'euro-dollar et les indices mensuels,
// avec un historique de 52 semaines. Cache 15 minutes. Lecture seule, aucune donnée client.
// Déploiement : supabase functions deploy cours --no-verify-jwt
// ⚠ Source des cours : Yahoo Finance (gratuit, non officiel, usage commercial non autorisé).
//    Avant de vendre l'abonnement : remplacer fetchFut() par un flux sous licence (Barchart, Nasdaq Data Link, ICE).
const FUT = { arabica: "KC=F", cacao: "CC=F", sucre: "SB=F" };
let cache: { t: number; body: string } | null = null;
const cors = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" };

async function fetchFut(sym: string) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1wk`,
    { headers: { "User-Agent": "Mozilla/5.0" } });
  const j = await r.json(); const x = j.chart.result[0];
  const pts = x.timestamp.map((t: number, i: number) => [new Date(t * 1000).toISOString().slice(0, 10), x.indicators.quote[0].close[i]])
    .filter((p: any[]) => p[1] != null).map((p: any[]) => [p[0], Math.round(p[1] * 100) / 100]);
  return { unit: x.meta.currency, last: x.meta.regularMarketPrice, at: new Date(x.meta.regularMarketTime * 1000).toISOString(), pts };
}
async function ecb() {
  const t = await fetch("https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=1&format=csvdata").then(r => r.text());
  const c = t.trim().split("\n")[1].split(","); return { date: c[6], value: +c[7] };
}
async function eurostat(url: string) {
  const j = await fetch(url).then(r => r.json()); const tm = Object.keys(j.dimension.time.category.index);
  return Object.entries(j.value).map(([k, v]) => [tm[+k], v]);
}
async function fred(id: string) {
  const t = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)}`).then(r => r.text());
  return t.trim().split("\n").slice(1).map(l => l.split(",")).filter(a => a[1] && a[1] !== ".").map(a => [a[0].slice(0, 7), +a[1]]);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: { ...cors, "Access-Control-Allow-Headers": "*" } });
  if (cache && Date.now() - cache.t < 15 * 60e3) return new Response(cache.body, { headers: cors });
  const out: any = { maj: new Date().toISOString(), fut: {}, mensuel: {} };
  await Promise.all([
    ...Object.entries(FUT).map(async ([k, s]) => { try { out.fut[k] = await fetchFut(s); } catch (_) { /* ignoré */ } }),
    ecb().then(v => out.eurusd = v).catch(() => {}),
    fred("PCOFFROBUSDM").then(v => out.mensuel.robusta = v).catch(() => {}),
    fred("CP0114FRM086NEST").then(v => out.mensuel.lait = v).catch(() => {}),
    eurostat("https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sts_inpp_m?geo=FR&nace_r2=C17&indic_bt=PRC_PRR&s_adj=NSA&unit=I21&sinceTimePeriod=" +
      new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 7)).then(v => out.mensuel.papier = v).catch(() => {}),
  ]);
  const body = JSON.stringify(out); cache = { t: Date.now(), body };
  return new Response(body, { headers: cors });
});
