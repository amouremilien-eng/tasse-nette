#!/usr/bin/env python3
"""Génère les pages « Coût de revient d'un [boisson] » de Tasse Nette.

Source : tools/boissons.json (recettes, prix unitaires, textes propres à chaque boisson).
Sortie : cout-de-revient/index.html (hub) et cout-de-revient/<slug>/index.html.

Usage : python3 tools/generer_boissons.py   (depuis n'importe quel dossier)

Les coûts, marges et coefficients sont recalculés à chaque génération : modifiez un
prix dans boissons.json, relancez le script, toutes les pages et le hub suivent.
Le sitemap n'est pas modifié par ce script (les URL y sont déjà).
"""
import copy
import html
import json
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DONNEES = json.loads((RACINE / "tools" / "boissons.json").read_text(encoding="utf-8"))
SITE = "https://www.tassenette.fr"
HUB = "/cout-de-revient/"
BOFIP = "https://bofip.impots.gouv.fr/bofip/2033-PGP.html/identifiant=BOI-TVA-LIQ-30-10-10-20160302"

ING = DONNEES["ingredients"]
BOISSONS = DONNEES["boissons"]
PAR_SLUG = {b["slug"]: b for b in BOISSONS}


# ---------- formats ----------
def nombre(x, dec=2):
    s = f"{x:,.{dec}f}".replace(",", " ").replace(".", ",")
    return s


def eur(x, dec=2):
    return nombre(x, dec) + "\u00a0€"


def pct(x):
    return f"{round(x * 100):d} %"


def dose_txt(v, unite):
    if unite == "pièce":
        return nombre(v, 0) if float(v).is_integer() else nombre(v, 1)
    txt = nombre(v, 0) if float(v).is_integer() else nombre(v, 1)
    return f"{txt} {unite}"


def prix_txt(ing):
    return f"{nombre(ing['prix'])} {ing['unite_prix']}"


def facteur(unite):
    return 1.0 if unite == "pièce" else 0.001


# ---------- calcul ----------
def resoudre(lignes):
    """lignes : [{ing, dose, prix?}] -> lignes complètes avec coût arrondi au centime."""
    out = []
    for l in lignes:
        ing = dict(ING[l["ing"]])
        if "prix" in l:
            ing["prix"] = l["prix"]
        dose = l["dose"]
        cout = round(dose * facteur(ing["unite"]) * ing["prix"] + 1e-9, 2)
        out.append({"id": l.get("id", l["ing"]), "ing": l["ing"], "dose": dose, "info": ing, "cout": cout})
    return out


def lignes_base(b):
    return [dict(l, id=l["ing"]) for l in b["lignes"]]


def appliquer_variante(b, v):
    lignes = copy.deepcopy(lignes_base(b))
    for l in lignes:
        m = v.get("modifs", {}).get(l["id"])
        if m:
            if "ing" in m:
                l["ing"] = m["ing"]
                if "dose" not in m and ING[m["ing"]]["unite"] != ING[l["id"]]["unite"]:
                    l["dose"] = 1
            if "dose" in m:
                l["dose"] = m["dose"]
            if "prix" in m:
                l["prix"] = m["prix"]
    lignes = [l for l in lignes if l["id"] not in v.get("retire", [])]
    for a in v.get("ajouts", []):
        lignes.append(dict(a, id=a["ing"] + "_ajout"))
    return resoudre(lignes)


def chiffres(cout, prix_ttc, tva=10):
    ht = prix_ttc / (1 + tva / 100)
    return {"cout": cout, "ht": ht, "marge": ht - cout, "coef": ht / cout, "part": cout / ht, "prix": prix_ttc}


def remplir(txt, c):
    for k, v in {
        "{cout}": eur(c["cout"]), "{ht}": eur(c["ht"]), "{marge}": eur(c["marge"]),
        "{coef}": nombre(c["coef"], 1), "{part}": pct(c["part"]), "{prix}": eur(c["prix"]),
    }.items():
        txt = txt.replace(k, v)
    assert "{" not in txt, txt
    return txt



# ---------- haut de page animé ----------
COURT = {"cafe": "Café", "lait": "Lait", "avoine": "Avoine", "gobelet": "Gobelet", "gobelet_froid": "Gobelet froid",
         "glace": "Glaçons", "choco": "Chocolat", "chai": "Chai", "matcha": "Matcha", "the_vrac": "Thé",
         "the_sachet": "Sachet de thé", "sirop": "Sirop", "bouteille": "Bouteille"}
VAPEUR = '<svg class="t-vapeur" viewBox="0 0 34 34" aria-hidden="true"><path d="M9 30c-3-5 3-7 0-12"/><path d="M17 30c-3-5 3-7 0-12"/><path d="M25 30c-3-5 3-7 0-12"/></svg>'


def nom_court(nom):
    return nom.split(" /")[0].split(" (")[0]


def ticket(b, lignes, total, c, froid=False):
    lis = []
    for j, l in enumerate(lignes, 1):
        u = l["info"]["unite"]
        lib = COURT.get(l["ing"], l["info"]["nom"]) + ("" if u == "pièce" else " · " + dose_txt(l["dose"], u))
        lis.append(f'   <li style="--j:{j}"><span>{html.escape(lib)}</span><b>{eur(l["cout"])}</b></li>')
    n = len(lignes)
    return (f'<figure class="tn-visu ticket" aria-label="Coût d\'un {html.escape(nom_court(b["nom"]).lower())} vendu {eur(c["prix"])}">\n'
            f'  {"" if froid else VAPEUR}<div class="t-haut"><span>{html.escape(nom_court(b["nom"]))}</span><small>vendu {eur(c["prix"])} TTC</small></div>\n'
            f'  <ul>\n' + "\n".join(lis) + '\n  </ul>\n'
            f'  <div class="t-tot" style="--j:{n + 1}"><span>Coût de la tasse</span><b>{eur(total)}</b></div>\n'
            f'  <div class="t-marge" style="--j:{n + 2}"><span>Marge</span><b data-compte="{c["marge"]:.2f}" data-dec="2" data-suf=" €" data-delai="{(n + 2) * 150 + 1000}">{eur(c["marge"])}</b><i>{pct(1 - c["part"])}</i></div>\n'
            f'  <figcaption>Recette de référence, prix d\'achat moyens HT</figcaption>\n</figure>')


def hero(txt, visu):
    parts = [l for l in txt.strip().split("\n") if l]
    out = "\n".join(l.split(">", 1)[0] + f' style="--i:{i}">' + l.split(">", 1)[1] for i, l in enumerate(parts))
    return f'<div class="tn-hero"><div class="tn-txt">\n{out}\n</div>\n{visu}\n</div>'


# ---------- gabarits communs ----------
def tete(title, description, canonical, og_title, jsonld, extra_style=""):
    assert len(title) <= 60, (len(title), title)
    assert 140 <= len(description) <= 160, (len(description), description)
    e = html.escape
    return f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&family=Caveat:wght@600&family=Inter:wght@400;500;600&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&family=Caveat:wght@600&family=Inter:wght@400;500;600&display=swap"></noscript>
<link rel="stylesheet" href="/assets/compte.css">
<script src="/assets/suivi.js"></script>
<script>window.va=window.va||function(){{(window.vaq=window.vaq||[]).push(arguments)}};</script>
<script defer src="/_vercel/insights/script.js"></script>
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article"><meta property="og:title" content="{e(og_title)}"><meta property="og:description" content="{e(description)}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{SITE}/assets/og.png">
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
{extra_style}<script src="/assets/anim.js" defer></script></head><body><header class="top"><a class="logo" href="/">Tasse Nette</a><nav><a href="/#outils">Les outils</a><a href="/guides/">Guides</a><a href="/connexion/">Se connecter</a></nav></header>
"""


PIED = """<div data-tn-question></div>
</article><script src="/assets/question.js" defer></script>
</body></html>
"""

CSS_CALC = """<style>.mc{background:var(--paper);border-radius:20px;padding:20px 22px 22px;margin:28px 0}.mc h2{margin-top:0}.mc fieldset{border:0;padding:0;margin:0;min-width:0}.mc legend{font-weight:600;font-size:15.5px;padding:0;margin-top:14px}.mc label{font-weight:500;color:var(--soft);margin:6px 0 4px}.mc .row{gap:10px}.mc-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:18px}.mc-res div{background:#efe3cf;border-radius:14px;padding:12px 14px}.mc-res b{display:block;font-family:Fraunces,Georgia,serif;font-size:24px;color:var(--coffee)}.mc-res span{font-size:13.5px;color:var(--soft)}.mc .note{font-size:14px;color:var(--soft);margin:12px 0 0}.art .hyp{font-size:14px;color:var(--soft)}.art .hyp li{font-size:14px;line-height:1.55}@media(max-width:600px){.mc fieldset:not([data-f]) .row{grid-template-columns:1fr}.tablewrap table{overflow:visible;font-size:14px}.tablewrap th,.tablewrap td{padding:9px 7px}.tablewrap th:first-child,.tablewrap td:first-child{position:sticky;left:0;z-index:1;background:var(--paper,#fffaf1);box-shadow:1px 0 0 var(--line)}.tablewrap th:first-child{background:#efe3cf}}</style>
"""

SCRIPT_CALC = """<script>(function(){var f=document.querySelector('.mc-f');if(!f)return;var slug=f.getAttribute('data-slug'),vu=false;
function n(v){var x=parseFloat(String(v).replace(',','.'));return isFinite(x)&&x>=0?x:0}
function eur(x){return x.toLocaleString('fr-FR',{style:'currency',currency:'EUR'})}
function out(k,v){var o=f.querySelector('[data-o="'+k+'"]');if(o)o.textContent=v}
function calc(){var c=0;f.querySelectorAll('fieldset[data-f]').forEach(function(fs){var d=fs.querySelector('[data-k="d"]'),p=fs.querySelector('[data-k="p"]');c+=n(d&&d.value)*n(p&&p.value)*n(fs.getAttribute('data-f'))});
var ttc=n(f.querySelector('#mc-pv').value),tva=n(f.querySelector('#mc-tva').value),ht=ttc/(1+tva/100);
out('cout',eur(c));out('marge',ttc?eur(ht-c):'–');out('coef',c&&ttc?(ht/c).toLocaleString('fr-FR',{maximumFractionDigits:1}):'–');out('part',c&&ttc?Math.round(c/ht*100)+' %':'–')}
f.addEventListener('input',function(){if(!vu){vu=true;if(typeof window.tnEvent==='function')window.tnEvent('calculateur_utilise',{boisson:slug})}calc()});
f.addEventListener('submit',function(e){e.preventDefault()});calc()})();</script>
"""


def jsonld_breadcrumb(items):
    lst = []
    for i, (nom, url) in enumerate(items, 1):
        d = {"@type": "ListItem", "position": i, "name": nom}
        if url:
            d["item"] = SITE + url
        lst.append(d)
    return {"@type": "BreadcrumbList", "itemListElement": lst}


def lien_boisson(slug):
    b = PAR_SLUG[slug]
    return f'<a href="{HUB}{slug}/">le coût de revient {b["de"]}</a>'


# ---------- page boisson ----------
def table_cout(lignes, total):
    rows = []
    hyps = []
    for l in lignes:
        i = l["info"]
        etoile = ""
        if i.get("hyp"):
            hyps.append(i)
            etoile = f'<sup>{len(hyps)}</sup>'
        rows.append(f'<tr><td>{html.escape(i["nom"])}</td><td>{dose_txt(l["dose"], i["unite"])}</td>'
                    f'<td>{prix_txt(i)}{etoile}</td><td class="n">{eur(l["cout"])}</td></tr>')
    rows.append(f'<tr><th colspan="3">Coût de revient matière</th><th style="text-align:right">{eur(total)}</th></tr>')
    t = ('<div class="tablewrap"><table><thead><tr><th>Ingrédient</th><th>Dose</th><th>Prix d\'achat HT</th>'
         '<th style="text-align:right">Coût</th></tr></thead><tbody>\n' + "\n".join(rows) + "\n</tbody></table></div>\n")
    sources = [f'<li>{html.escape(l["info"]["nom"])} : {l["info"]["note"]}</li>' for l in lignes if not l["info"].get("hyp")]
    if hyps:
        t += '<ol class="hyp">' + "".join(f'<li>{h["note"]}</li>' for h in hyps) + "</ol>\n"
    if sources:
        t += '<ul class="hyp">' + "".join(sources) + "</ul>\n"
    return t


def calculateur(b, lignes):
    champs = []
    for l in lignes:
        i, k = l["info"], l["id"]
        u_dose = "nombre" if i["unite"] == "pièce" else i["unite"]
        champs.append(
            f'<fieldset data-f="{facteur(i["unite"])}"><legend>{html.escape(i["nom"])}</legend><div class="row">'
            f'<div><label for="d-{k}">Quantité ({u_dose})</label><input id="d-{k}" data-k="d" type="text" inputmode="decimal" value="{str(l["dose"]).replace(".", ",")}"></div>'
            f'<div><label for="p-{k}">Prix HT ({i["unite_prix"]})</label><input id="p-{k}" data-k="p" type="text" inputmode="decimal" value="{str(i["prix"]).replace(".", ",")}"></div>'
            f"</div></fieldset>")
    tva = b.get("tva", 10)
    opts = "".join(f'<option value="{v}"{" selected" if v == tva else ""}>{t}</option>' for v, t in
                   ((10, "10 % (sur place, gobelet)"), (5.5, "5,5 % (bouteille fermée à emporter)")))
    return f"""<section class="mc" id="calcul" aria-labelledby="mc-t"><h2 id="mc-t">Refaites le calcul avec vos prix</h2>
<p class="note" style="margin-top:0">Mettez vos doses et vos prix d'achat hors taxe tels qu'ils figurent sur vos factures. Rien n'est enregistré.</p>
<form class="mc-f" data-slug="{b['slug']}" novalidate>
{chr(10).join(champs)}
<fieldset><legend>Prix de vente</legend><div class="row"><div><label for="mc-pv">Prix TTC (€)</label><input id="mc-pv" type="text" inputmode="decimal" value="{('%.2f' % b['prix_ttc']).replace(".", ",")}"></div>
<div><label for="mc-tva">TVA</label><select id="mc-tva">{opts}</select></div></div></fieldset>
<div class="mc-res" aria-live="polite"><div><b data-o="cout">–</b><span>coût matière</span></div><div><b data-o="marge">–</b><span>marge brute par tasse</span></div><div><b data-o="coef">–</b><span>coefficient</span></div><div><b data-o="part">–</b><span>part matière</span></div></div>
</form>
<p class="note">Pour toutes vos boissons à la fois, utilisez <a href="/#calc">le calculateur de la page d'accueil</a>.</p>
</section>
"""


def page_boisson(b):
    lignes = resoudre(lignes_base(b))
    total = round(sum(l["cout"] for l in lignes), 2)
    c = chiffres(total, b["prix_ttc"], b.get("tva", 10))
    url = f"{HUB}{b['slug']}/"
    canon = SITE + url
    crumbs = [("Accueil", "/"), ("Guides", "/guides/"), ("Coût de revient des boissons", HUB), (b["nom"], None)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": b["title"], "description": b["description"], "datePublished": DONNEES["maj"],
         "dateModified": DONNEES["maj"], "inLanguage": "fr-FR", "author": {"@type": "Organization", "name": "Tasse Nette"},
         "publisher": {"@type": "Organization", "name": "Tasse Nette"}, "mainEntityOfPage": canon},
        jsonld_breadcrumb(crumbs)]}
    h = tete(b["title"], b["description"], canon, b["h1"], ld, CSS_CALC)

    # variantes
    vrows = []
    for v in b["variantes"]:
        vl = appliquer_variante(b, v)
        vc = chiffres(round(sum(l["cout"] for l in vl), 2), v["prix_ttc"], v.get("tva", 10))
        vrows.append(f'<tr><td>{html.escape(v["nom"])}</td><td class="n">{eur(vc["cout"])}</td><td class="n">{eur(v["prix_ttc"])}</td>'
                     f'<td class="n">{pct(vc["part"])}</td><td class="n">{nombre(vc["coef"], 1)}</td></tr>')
    base_row = (f'<tr><td>Recette de référence</td><td class="n">{eur(total)}</td><td class="n">{eur(b["prix_ttc"])}</td>'
                f'<td class="n">{pct(c["part"])}</td><td class="n">{nombre(c["coef"], 1)}</td></tr>')

    liees = ", ".join(lien_boisson(s) for s in b["liees"])
    tva_txt = (f'Un {b["nom"].split(" /")[0].split(" (")[0].lower()} vendu {eur(b["prix_ttc"])} TTC rapporte {eur(c["ht"])} hors taxe, '
               f'avec la TVA à 10 % des boissons servies sur place ou à emporter en gobelet pour une consommation immédiate '
               f'(<a href="{BOFIP}">BOFiP</a>).')
    corps = f"""<article class="art">
<nav aria-label="Fil d'Ariane" class="crumb"><a href="/">Accueil</a><span class="tn-sep" aria-hidden="true"></span><a href="/guides/">Guides</a><span class="tn-sep" aria-hidden="true"></span><a href="{HUB}">Coût de revient</a><span class="tn-sep" aria-hidden="true"></span><span class="tn-ici" aria-current="page">{html.escape(b['nom'])}</span></nav>
{hero(f"""<span class="hand">Coût de revient par boisson</span>
<h1>{html.escape(b['h1'])}</h1>
<p class="maj">Mis à jour le {DONNEES['maj_txt']}</p>
<p class="chapo">{b['chapo']}</p>""", ticket(b, lignes, total, c, froid=any(l["ing"] == "glace" for l in lignes)))}

<h2>La recette de référence</h2>
<ul>
<li><b>Recette :</b> {html.escape(b['recette_courte'])}</li>
<li><b>Contenant :</b> {html.escape(b['taille'])}</li>
<li><b>Prix de vente courant (indicatif) :</b> {b['prix_fourchette']} TTC</li>
</ul>
{b['recette']}

<h2>Le calcul ligne par ligne</h2>
<p>Les prix d'achat reprennent les hypothèses de tous nos guides, pour que les boissons se comparent entre elles.{' Les prix marqués d’un chiffre sont des hypothèses : remplacez-les par vos factures.' if any(ING[l['ing']].get('hyp') for l in b['lignes']) else ' Remplacez-les par ceux de vos factures.'}</p>
{table_cout(lignes, total)}
<h2>Quelle marge à {eur(b['prix_ttc'])} ?</h2>
<p>{tva_txt} Avec {eur(total)} de matière, il reste <b>{eur(c['marge'])} de marge brute</b> par tasse, soit un <b>coefficient de {nombre(c['coef'], 1)}</b>. La matière pèse <b>{pct(c['part'])}</b> du prix hors taxe.</p>
<p>{b['prix_note']}</p>
{remplir(b['marge'], c)}
<h2>Ce qui fait varier le coût {html.escape(b['de'], quote=False)}</h2>
<ul>
{chr(10).join('<li>' + a + '</li>' for a in b['astuces'])}
</ul>

<h2>Les variantes et leur coût</h2>
<p>{b['variantes_intro']}</p>
<div class="tablewrap"><table><thead><tr><th>Variante</th><th style="text-align:right">Coût matière</th><th style="text-align:right">Prix TTC</th><th style="text-align:right">Part matière</th><th style="text-align:right">Coef.</th></tr></thead><tbody>
{base_row}
{chr(10).join(vrows)}
</tbody></table></div>

{calculateur(b, lignes)}
<div class="encart"><b>Créez votre compte gratuit pour suivre vos marges.</b> Tasse Nette garde vos prix d'achat, recalcule le coût de chaque boisson quand un fournisseur augmente ses tarifs et compare vos prix à ceux des cafés de votre département. <a href="/inscription/">Créer mon compte gratuit</a></div>

<h2>À lire aussi</h2>
<p>Les autres boissons : {liees}, et <a href="/guides/cout-de-revient-cappuccino/">le calcul détaillé du cappuccino</a>. Toutes les boissons côte à côte sont sur <a href="{HUB}">notre page coût de revient</a>. Pour vos prix d'achat : <a href="/guides/prix-cafe-en-grains-professionnel/">le prix du café en grains professionnel</a>, <a href="/guides/prix-lait-gobelets-professionnel/">le prix du lait et des gobelets</a> et <a href="/guides/consommation-electrique-machine-espresso/">ce que consomme une machine espresso</a>. Pour fixer votre carte : <a href="/guides/prix-de-vente-cafe-coffee-shop/">comment fixer le prix de vente d'un café</a>.</p>
"""
    return h + corps + PIED.replace("</body>", SCRIPT_CALC + "</body>", 1)


# ---------- hub ----------
def page_hub():
    rows, stats = [], []
    for b in BOISSONS:
        lignes = resoudre(lignes_base(b))
        total = round(sum(l["cout"] for l in lignes), 2)
        c = chiffres(total, b["prix_ttc"], b.get("tva", 10))
        stats.append((b, c))
    cap = DONNEES["cappuccino"]
    cc = chiffres(cap["cout"], cap["prix_ttc"])
    tous = stats + [({"slug": None, "nom": cap["nom"], "recette_courte": cap["recette_courte"], "url": cap["url"]}, cc)]
    for b, c in tous:
        url = b.get("url") or f"{HUB}{b['slug']}/"
        rows.append(f'<tr><td><a href="{url}">{html.escape(b["nom"])}</a></td><td>{html.escape(b["recette_courte"])}</td>'
                    f'<td class="n">{eur(c["cout"])}</td><td class="n">{eur(c["prix"])}</td><td class="n">{pct(c["part"])}</td>'
                    f'<td class="n">{nombre(c["coef"], 1)}</td></tr>')
    plus_bas = min(tous, key=lambda t: t[1]["part"])
    plus_haut = max(tous, key=lambda t: t[1]["part"])
    cher = max(tous, key=lambda t: t[1]["cout"])

    title = "Coût de revient des boissons d'un coffee shop"
    desc = ("Coût de revient de 13 boissons de coffee shop : espresso, latte, matcha, chai, cold brew… "
            "Calcul ligne par ligne, marge et coefficient de chaque tasse.")
    canon = SITE + HUB
    crumbs = [("Accueil", "/"), ("Guides", "/guides/"), ("Coût de revient des boissons", None)]
    items = [{"@type": "ListItem", "position": i, "url": SITE + (b.get("url") or f"{HUB}{b['slug']}/"), "name": b["nom"]}
             for i, (b, _) in enumerate(tous, 1)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": title, "description": desc, "url": canon, "inLanguage": "fr-FR",
         "dateModified": DONNEES["maj"], "mainEntity": {"@type": "ItemList", "itemListElement": items}},
        jsonld_breadcrumb(crumbs)]}
    h = tete(title, desc, canon, title, ld)
    cartes = "\n".join(
        f'<li><a href="{HUB}{b["slug"]}/"><b>{html.escape(b["title"].split(" : ")[0], quote=False)}</b></a><br>{html.escape(b["description"])}</li>'
        for b, _ in stats)
    choix = {t[0]["nom"]: t[1] for t in tous}
    lis = []
    for j, nom in enumerate(["Espresso", cap["nom"], "Latte", "Flat white", "Chai latte", "Mocha"], 1):
        cle = next(k for k in choix if k.lower().startswith(nom.lower()))
        lis.append(f'<li style="--j:{j}"><span>{html.escape(nom_court(cle))}</span><b>{eur(choix[cle]["cout"])}</b></li>')
    ardoise = ('<figure class="tn-visu ardoise" aria-label="Coût matière de six boissons">\n<div class="a-titre">Ce que coûte la tasse</div>\n<ul>\n'
               + "\n".join(lis) + '\n</ul>\n<figcaption>Coût matière, à emporter, prix d\'achat moyens HT</figcaption>\n</figure>')
    corps = f"""<article class="art">
<nav aria-label="Fil d'Ariane" class="crumb"><a href="/">Accueil</a><span class="tn-sep" aria-hidden="true"></span><a href="/guides/">Guides</a><span class="tn-sep" aria-hidden="true"></span><span class="tn-ici" aria-current="page">Coût de revient</span></nav>
{hero(f"""<span class="hand">Coût de revient par boisson</span>
<h1>Coût de revient des boissons d'un coffee shop</h1>
<p class="maj">Mis à jour le {DONNEES['maj_txt']}</p>
<p class="chapo">Combien vous coûte chaque boisson de votre carte, du café au matcha ? Voici le coût matière de treize boissons courantes, calculé avec les mêmes prix d'achat pour toutes, afin de les comparer d'un coup d'œil.</p>""", ardoise)}
<p>Chaque page détaille la recette, les doses, le calcul ligne par ligne, la marge au prix de vente d'exemple et les variantes (lait d'avoine, grande taille, service sur place). Les prix d'achat sont ceux de nos guides : café à 19 € le kilo HT, lait entier à 1,05 € le litre, gobelet et couvercle à 6 centimes. Pour le matcha, le chai, le chocolat, le thé et les sirops, nous indiquons des repères publics et des hypothèses, signalées comme telles.</p>

<h2>Toutes les boissons côte à côte</h2>
<div class="tablewrap"><table><thead><tr><th>Boisson</th><th>Recette</th><th style="text-align:right">Coût matière</th><th style="text-align:right">Prix TTC (exemple)</th><th style="text-align:right">Part matière</th><th style="text-align:right">Coef.</th></tr></thead><tbody>
{chr(10).join(rows)}
</tbody></table></div>
<p class="maj">Prix de vente : exemples, pas des moyennes mesurées. TVA à 10 % sauf mention contraire. Coûts à emporter, gobelet compris.</p>

<h2>Ce que montre le tableau</h2>
<ul>
<li><b>La boisson la plus chère à produire</b> est le {html.escape(cher[0]['nom'].lower())}, à {eur(cher[1]['cout'])} : café, chocolat et lait s'additionnent.</li>
<li><b>La part matière la plus faible</b> est celle du {html.escape(plus_bas[0]['nom'].split(' (')[0].lower())} ({pct(plus_bas[1]['part'])}), la plus élevée celle du {html.escape(plus_haut[0]['nom'].lower())} ({pct(plus_haut[1]['part'])}).</li>
<li><b>Le lait pèse presque autant que le café</b> dès que la tasse grandit : sur un latte, il coûte les trois quarts des 18 g de café, et davantage que le café en version avoine.</li>
<li><b>Les boissons sans café ne sont pas les moins chères.</b> Chocolat chaud et chai latte coûtent plus à produire qu'un cappuccino : vérifiez qu'ils ne sont pas vendus moins cher sur votre carte.</li>
</ul>
<p>Toutes ces boissons restent sous les 25 à 30 % de part matière qui commencent à poser problème. Ce qui décide de votre rentabilité, c'est surtout le nombre de tasses qui couvrent vos charges fixes : la méthode est dans notre guide <a href="/guides/prix-de-vente-cafe-coffee-shop/">pour fixer le prix de vente d'un café</a>.</p>

<h2>Le détail boisson par boisson</h2>
<ul class="guides">
{cartes}
<li><a href="{cap['url']}"><b>Coût de revient d'un cappuccino</b></a><br>Le calcul détaillé du cappuccino : café, lait, gobelet, et la marge à viser.</li>
</ul>
<div class="encart"><b>Créez votre compte gratuit pour suivre vos marges.</b> Le <a href="/#calc">calculateur Tasse Nette</a> refait ces calculs avec vos propres prix. Avec un <a href="/inscription/">compte gratuit</a>, vous suivez le coût de chaque boisson et comparez vos prix d'achat à ceux des cafés de votre département.</div>
<p>Pour vos prix d'achat : <a href="/guides/prix-cafe-en-grains-professionnel/">le prix du café en grains professionnel</a>, <a href="/guides/prix-lait-gobelets-professionnel/">le prix du lait et des gobelets</a> et <a href="/guides/consommation-electrique-machine-espresso/">la consommation électrique d'une machine espresso</a>.</p>
"""
    style = '<style>.guides{list-style:none;padding:0;display:grid;gap:14px}.guides li{background:var(--paper,#fffaf1);border-radius:16px;padding:14px 16px}.guides a{text-decoration:none}</style>\n'
    h = h.replace('<script src="/assets/anim.js" defer>', style + '<script src="/assets/anim.js" defer>', 1)
    return h + corps + PIED


def main():
    for b in BOISSONS:
        for s in b["liees"]:
            assert s in PAR_SLUG and s != b["slug"], (b["slug"], s)
        d = RACINE / "cout-de-revient" / b["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(page_boisson(b), encoding="utf-8")
    (RACINE / "cout-de-revient" / "index.html").write_text(page_hub(), encoding="utf-8")
    print(f"{len(BOISSONS)} pages boisson + hub générés dans cout-de-revient/")


if __name__ == "__main__":
    main()
