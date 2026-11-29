create table sources_catalogue(
  id bigint generated always as identity primary key,
  site text not null, url text not null unique, produit text not null references produits(code),
  libelle text, quantite numeric not null check (quantite>0), -- unités du produit dans l'article (kg, L ou milliers de pièces)
  prix_ttc boolean not null default true, tva numeric not null default 0.055,
  departement text references departements(code), actif boolean not null default true);
create table prix_catalogue(
  id bigint generated always as identity primary key,
  source_id bigint not null references sources_catalogue(id) on delete cascade,
  prix_page numeric, prix_unitaire_ht numeric, ok boolean not null, erreur text,
  releve_le timestamptz not null default now());
create index on prix_catalogue(source_id, releve_le desc);
alter table sources_catalogue enable row level security;
alter table prix_catalogue enable row level security;
create policy "lecture publique" on sources_catalogue for select to anon, authenticated using (true);
create policy "lecture publique" on prix_catalogue for select to anon, authenticated using (true);
create view derniers_prix_catalogue with (security_invoker = on) as
select distinct on (s.id) s.id, s.site, s.url, s.produit, s.libelle, s.departement, p.prix_unitaire_ht, p.releve_le
from sources_catalogue s join prix_catalogue p on p.source_id = s.id and p.ok
where s.actif order by s.id, p.releve_le desc;
grant select on derniers_prix_catalogue to anon, authenticated;
create extension if not exists pg_net;
create extension if not exists pg_cron;
