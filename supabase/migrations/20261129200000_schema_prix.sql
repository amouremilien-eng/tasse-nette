create table departements(code text primary key, nom text not null, region text not null);
create table produits(code text primary key, nom text not null, unite text not null, ordre int not null default 0);
create table cafes(id uuid primary key default gen_random_uuid(), nom text not null, departement text not null references departements(code), demo boolean not null default false, cree_le timestamptz not null default now());
create table factures(id uuid primary key default gen_random_uuid(), cafe_id uuid not null references cafes(id) on delete cascade, fournisseur text, date_facture date not null default current_date, fichier text, statut text not null default 'a_lire', cree_le timestamptz not null default now());
create table lignes(id bigint generated always as identity primary key, facture_id uuid references factures(id) on delete cascade, cafe_id uuid not null references cafes(id) on delete cascade, produit text not null references produits(code), prix_ht numeric(10,4) not null check (prix_ht>0), quantite numeric(10,3), date_achat date not null default current_date);
create index on lignes(produit, date_achat);
create index on lignes(cafe_id);
alter table departements enable row level security;
alter table produits enable row level security;
alter table cafes enable row level security;
alter table factures enable row level security;
alter table lignes enable row level security;
create policy "lecture publique" on departements for select to anon, authenticated using (true);
create policy "lecture publique" on produits for select to anon, authenticated using (true);
insert into produits(code,nom,unite,ordre) values
('cafe_grains','Café en grains','€/kg',1),('lait_entier','Lait entier','€/L',2),('avoine_barista','Boisson avoine barista','€/L',3),
('gobelet_8oz','Gobelets carton 8 oz','€/1 000',4),('couvercle_8oz','Couvercles 8 oz','€/1 000',5),('chocolat_poudre','Chocolat en poudre','€/kg',6),
('sucre_buchettes','Sucre en bûchettes','€/kg',7),('espresso_carte','Espresso (prix de vente)','€/tasse',8);
-- Médianes publiques : dernier prix de chaque café sur 120 jours, puis médiane entre cafés.
-- Règle de confidentialité : une zone n'apparaît qu'à partir de 5 cafés.
create or replace function public.medianes(p_niveau text default 'departement', p_produit text default 'cafe_grains')
returns table(zone text, nom text, region text, mediane numeric, p25 numeric, p75 numeric, nb_cafes int, demo boolean)
language sql stable security definer set search_path = public as $$
  with dernier as (
    select distinct on (l.cafe_id) l.cafe_id, l.prix_ht, c.departement, c.demo
    from lignes l join cafes c on c.id = l.cafe_id
    where l.produit = p_produit and l.date_achat > current_date - 120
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
revoke all on function public.medianes(text,text) from public;
grant execute on function public.medianes(text,text) to anon, authenticated;
