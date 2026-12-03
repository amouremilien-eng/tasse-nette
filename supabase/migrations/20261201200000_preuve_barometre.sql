-- Preuve du gain de marge (avant / après) et base de prix réels anonymisée.
-- Règles : un café ne voit que ses données ; rien de public sans consentement explicite (cafes.partage_anonyme) ;
-- une statistique publique n'apparaît qu'à partir de 5 cafés ; les cafés de démo sont exclus de tout ce qui est publié.

-- 1. Consentements explicites, distincts de la création du compte
alter table cafes add column if not exists partage_anonyme boolean not null default false,
  add column if not exists partage_le timestamptz;

-- 2. Relevés de carte : une photo par café et par jour (le premier relevé sert de point de départ)
create table cartes(
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  jour date not null default current_date,
  hypotheses jsonb not null default '{}',
  cree_le timestamptz not null default now(),
  unique (cafe_id, jour));
create table cartes_lignes(
  id bigint generated always as identity primary key,
  carte_id uuid not null references cartes(id) on delete cascade,
  cafe_id uuid not null references cafes(id) on delete cascade,
  boisson text check (boisson is null or boisson ~ '^[a-z]{2,6}$'), -- code standard de la fiche, null = boisson perso
  nom text not null check (char_length(nom) <= 60),
  prix_ttc numeric(8,2) not null check (prix_ttc > 0 and prix_ttc < 50),
  cout_ht numeric(8,4) not null check (cout_ht >= 0 and cout_ht < 50),
  ventes_jour numeric(8,2) not null default 0 check (ventes_jour >= 0 and ventes_jour < 5000));
create index on cartes_lignes(carte_id);
create index on cartes_lignes(boisson);
create index on cartes(cafe_id, jour);
alter table cartes enable row level security;
alter table cartes_lignes enable row level security;
revoke all on cartes, cartes_lignes from anon;
grant select, insert, update, delete on cartes, cartes_lignes to authenticated;
grant usage on sequence cartes_lignes_id_seq to authenticated;
create policy "mes cartes" on cartes for all to authenticated
  using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())))
  with check (cafe_id in (select id from cafes where proprietaire = (select auth.uid())));
create policy "mes lignes de carte" on cartes_lignes for all to authenticated
  using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())))
  with check (cafe_id in (select id from cafes where proprietaire = (select auth.uid()))
    and carte_id in (select id from cartes c where c.cafe_id = cartes_lignes.cafe_id));

-- Enregistre la carte du jour du café connecté (remplace celle du même jour). Prix d'achat saisis → lignes (même logique que /mes-prix/).
create or replace function public.enregistrer_carte(p_lignes jsonb, p_hyp jsonb default '{}', p_achats jsonb default '{}')
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_cafe uuid; v_carte uuid; k text; v numeric; dernier numeric;
begin
  select id into v_cafe from cafes where proprietaire = auth.uid();
  if v_cafe is null then raise exception 'aucun café'; end if;
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) > 40 then raise exception 'carte invalide'; end if;
  insert into cartes(cafe_id, hypotheses) values (v_cafe, coalesce(p_hyp, '{}'))
    on conflict (cafe_id, jour) do update set hypotheses = excluded.hypotheses, cree_le = now()
    returning id into v_carte;
  delete from cartes_lignes where carte_id = v_carte;
  insert into cartes_lignes(carte_id, cafe_id, boisson, nom, prix_ttc, cout_ht, ventes_jour)
  select v_carte, v_cafe, nullif(x->>'boisson', ''), left(coalesce(x->>'nom', ''), 60),
         (x->>'prix_ttc')::numeric, (x->>'cout_ht')::numeric, coalesce((x->>'ventes_jour')::numeric, 0)
  from jsonb_array_elements(p_lignes) x
  where (x->>'prix_ttc')::numeric > 0;
  -- Prix d'achat réellement saisis par le café (jamais les valeurs par défaut) : une ligne seulement s'ils changent.
  for k, v in select key, value::text::numeric from jsonb_each(coalesce(p_achats, '{}')) where key in ('cafe_grains', 'lait_entier') loop
    if v > 0 and v < 1000 then
      select prix_ht into dernier from lignes where cafe_id = v_cafe and produit = k order by date_achat desc, id desc limit 1;
      if dernier is distinct from v then insert into lignes(cafe_id, produit, prix_ht) values (v_cafe, k, v); end if;
    end if;
  end loop;
  return v_carte;
end $$;
revoke all on function public.enregistrer_carte(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_carte(jsonb, jsonb, jsonb) to authenticated;

-- Gain de marge mensuel d'un café : carte actuelle comparée au point de départ, aux volumes actuels (30 jours).
create or replace function public.gain_cafe(p_cafe uuid)
returns table(depart date, actuel date, marge_mois_depart numeric, marge_mois_actuelle numeric, gain_mois numeric, boissons_comparees int)
language sql stable security definer set search_path = public as $$
  with d as (select id, jour from cartes where cafe_id = p_cafe order by jour asc limit 1),
       a as (select id, jour from cartes where cafe_id = p_cafe order by jour desc limit 1),
       la as (select lower(nom) n, prix_ttc / 1.1 - cout_ht marge, ventes_jour from cartes_lignes where carte_id = (select id from a)),
       ld as (select lower(nom) n, prix_ttc / 1.1 - cout_ht marge from cartes_lignes where carte_id = (select id from d))
  select (select jour from d), (select jour from a),
         round(sum(ld.marge * la.ventes_jour * 30), 0),
         round(sum(la.marge * la.ventes_jour * 30), 0),
         round(sum((la.marge - ld.marge) * la.ventes_jour * 30), 0),
         count(*)::int
  from la join ld using (n)
  where exists (select 1 from d);
$$;
revoke all on function public.gain_cafe(uuid) from public, anon, authenticated;

create or replace function public.mon_gain()
returns table(depart date, actuel date, marge_mois_depart numeric, marge_mois_actuelle numeric, gain_mois numeric, boissons_comparees int)
language sql stable security definer set search_path = public as $$
  select g.* from cafes c, gain_cafe(c.id) g where c.proprietaire = auth.uid();
$$;
revoke all on function public.mon_gain() from public, anon;
grant execute on function public.mon_gain() to authenticated;

-- 3. Témoignages chiffrés : le gain est recopié par la base (jamais fourni par le navigateur) ; publication décidée par Tasse Nette.
create table temoignages(
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  texte text not null check (char_length(texte) between 20 and 600),
  signature text not null check (char_length(signature) between 2 and 80),
  gain_mois numeric, depart date, actuel date,
  publie boolean not null default false,
  cree_le timestamptz not null default now());
alter table temoignages enable row level security;
revoke all on temoignages from anon;
grant select, insert, delete on temoignages to authenticated;
create policy "mes temoignages lecture" on temoignages for select to authenticated using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())));
create policy "mes temoignages ajout" on temoignages for insert to authenticated with check (publie = false and cafe_id in (select id from cafes where proprietaire = (select auth.uid())));
create policy "mes temoignages retrait" on temoignages for delete to authenticated using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())));
create or replace function public.temoignage_gain() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select g.gain_mois, g.depart, g.actuel into new.gain_mois, new.depart, new.actuel from gain_cafe(new.cafe_id) g;
  new.publie := false; return new;
end $$;
create trigger temoignage_gain before insert on temoignages for each row execute function public.temoignage_gain();

create or replace function public.temoignages_publies()
returns table(texte text, signature text, gain_mois numeric, depart date, actuel date)
language sql stable security definer set search_path = public as $$
  select t.texte, t.signature, t.gain_mois, t.depart, t.actuel from temoignages t join cafes c on c.id = t.cafe_id
  where t.publie and not c.demo order by t.cree_le desc limit 20;
$$;
revoke all on function public.temoignages_publies() from public;
grant execute on function public.temoignages_publies() to anon, authenticated;

-- 4. Médianes d'achat : les vrais cafés n'y entrent qu'avec leur accord de partage.
create or replace function public.medianes(p_niveau text default 'departement', p_produit text default 'cafe_grains')
returns table(zone text, nom text, region text, mediane numeric, p25 numeric, p75 numeric, nb_cafes int, demo boolean)
language sql stable security definer set search_path = public as $$
  with dernier as (
    select distinct on (l.cafe_id) l.cafe_id, l.prix_ht, c.departement, c.demo
    from lignes l join cafes c on c.id = l.cafe_id
    where l.produit = p_produit and l.date_achat > current_date - 120 and (c.demo or c.partage_anonyme)
    order by l.cafe_id, l.date_achat desc, l.id desc)
  select case when p_niveau = 'region' then d.region else d.code end,
         case when p_niveau = 'region' then d.region else d.nom end,
         min(d.region),
         round(percentile_cont(0.5) within group (order by x.prix_ht)::numeric, 3),
         round(percentile_cont(0.25) within group (order by x.prix_ht)::numeric, 3),
         round(percentile_cont(0.75) within group (order by x.prix_ht)::numeric, 3),
         count(*)::int, bool_or(x.demo)
  from dernier x join departements d on d.code = x.departement
  group by 1, 2
  having count(*) >= 5;
$$;

-- 5. Baromètre public : prix de vente, coût et marge médians par boisson (dernière carte de chaque café par mois).
-- Vrais cafés consentants uniquement (jamais la démo), 5 cafés minimum par case.
create or replace function public.barometre(p_niveau text default 'france')
returns table(mois date, zone text, boisson text, prix_ttc numeric, cout_ht numeric, marge_pct numeric, nb_cafes int)
language sql stable security definer set search_path = public as $$
  with derniere as (
    select distinct on (c.cafe_id, date_trunc('month', c.jour)) c.id, c.cafe_id, date_trunc('month', c.jour)::date mois
    from cartes c join cafes f on f.id = c.cafe_id
    where f.partage_anonyme and not f.demo and c.jour > current_date - 400
    order by c.cafe_id, date_trunc('month', c.jour), c.jour desc)
  select x.mois, case when p_niveau = 'region' then d.region else 'France' end, l.boisson,
         round(percentile_cont(0.5) within group (order by l.prix_ttc)::numeric, 2),
         round(percentile_cont(0.5) within group (order by l.cout_ht)::numeric, 2),
         round(percentile_cont(0.5) within group (order by (1 - l.cout_ht * 1.1 / l.prix_ttc))::numeric * 100, 0),
         count(distinct x.cafe_id)::int
  from derniere x join cartes_lignes l on l.carte_id = x.id join cafes f on f.id = x.cafe_id join departements d on d.code = f.departement
  where l.boisson is not null
  group by 1, 2, 3
  having count(distinct x.cafe_id) >= 5;
$$;
revoke all on function public.barometre(text) from public;
grant execute on function public.barometre(text) to anon, authenticated;

create or replace function public.participants_barometre() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from cafes where partage_anonyme and not demo;
$$;
revoke all on function public.participants_barometre() from public;
grant execute on function public.participants_barometre() to anon, authenticated;

-- 6. Alertes prix fournisseurs.
-- Publiques : hausse des prix catalogue relevés en ligne (dernier relevé comparé à celui d'il y a 4 semaines ou plus).
create or replace function public.hausses_catalogue(p_seuil numeric default 0.03)
returns table(produit text, nom text, avant numeric, maintenant numeric, variation numeric, depuis date)
language sql stable security definer set search_path = public as $$
  with s as (
    select s.produit, p.prix_unitaire_ht, p.releve_le, s.id
    from sources_catalogue s join prix_catalogue p on p.source_id = s.id and p.ok where s.actif),
  m as (select distinct on (id) id, produit, prix_unitaire_ht v, releve_le from s order by id, releve_le desc),
  a as (select distinct on (id) id, prix_unitaire_ht v, releve_le from s where releve_le < now() - interval '27 days' order by id, releve_le desc)
  select m.produit, pr.nom, round(a.v, 2), round(m.v, 2), round(m.v / a.v - 1, 3), a.releve_le::date
  from m join a using (id) join produits pr on pr.code = m.produit
  where a.v > 0 and abs(m.v / a.v - 1) >= p_seuil;
$$;
revoke all on function public.hausses_catalogue(numeric) from public;
grant execute on function public.hausses_catalogue(numeric) to anon, authenticated;

-- Privées : pour le café connecté, ses propres hausses et sa position face à la médiane de sa région.
create or replace function public.mes_alertes()
returns table(produit text, nom text, type text, valeur numeric, reference numeric, ecart numeric)
language sql stable security definer set search_path = public as $$
  with moi as (select c.id, d.region from cafes c join departements d on d.code = c.departement where c.proprietaire = auth.uid()),
  h as (select l.produit, l.prix_ht, row_number() over (partition by l.produit order by l.date_achat desc, l.id desc) r
        from lignes l where l.cafe_id = (select id from moi)),
  hausse as (select n.produit, n.prix_ht v, p.prix_ht ref from h n join h p on p.produit = n.produit and p.r = 2 where n.r = 1 and n.prix_ht > p.prix_ht * 1.03),
  region as (select h.produit, h.prix_ht v, m.mediane ref, m.p75 from h, lateral medianes('region', h.produit) m
             where h.r = 1 and m.zone = (select region from moi) and h.prix_ht > m.p75)
  select x.produit, p.nom, 'hausse', x.v, x.ref, round(x.v / x.ref - 1, 3) from hausse x join produits p on p.code = x.produit
  union all
  select x.produit, p.nom, 'au_dessus_region', x.v, x.ref, round(x.v / x.ref - 1, 3) from region x join produits p on p.code = x.produit;
$$;
revoke all on function public.mes_alertes() from public, anon;
grant execute on function public.mes_alertes() to authenticated;

-- 7. Pour Tasse Nette seulement (SQL Editor) : la preuve café par café.
create or replace function public.admin_preuves()
returns table(cafe text, departement text, partage boolean, depart date, actuel date, marge_mois_depart numeric, marge_mois_actuelle numeric, gain_mois numeric)
language sql stable security definer set search_path = public as $$
  select c.nom, c.departement, c.partage_anonyme, g.depart, g.actuel, g.marge_mois_depart, g.marge_mois_actuelle, g.gain_mois
  from cafes c, gain_cafe(c.id) g where not c.demo order by g.gain_mois desc nulls last;
$$;
revoke all on function public.admin_preuves() from public, anon, authenticated;
revoke all on function public.temoignage_gain() from public, anon, authenticated;
