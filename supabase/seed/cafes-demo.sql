-- Cafés de démonstration (demo = true). Pour les retirer : delete from cafes where demo;
select setseed(0.42);
with dep as (
  select code, region,
    case region when 'Île-de-France' then 1.08 when 'Corse' then 1.13 when 'Provence-Alpes-Côte d''Azur' then 1.04
      when 'Auvergne-Rhône-Alpes' then 1.02 when 'Grand Est' then 0.99 when 'Bretagne' then 0.97 else 0.98 end
      * (case when code in ('75','69','13','33','31','06','92') then 1.03 else 1 end) as k,
    case when code in ('75','92','69','13','33','31','44','59','67','06','34','35') then 14 + floor(random()*12)::int
         else floor(random()*10)::int end as n
  from departements),
nouveaux as (
  insert into cafes(nom, departement, demo)
  select 'Café démo ' || d.code || '-' || g, d.code, true
  from dep d, generate_series(1, d.n) g where d.n > 0
  returning id, departement)
insert into lignes(cafe_id, produit, prix_ht, quantite, date_achat)
select c.id, p.code,
  round((p.base * dep.k * (0.86 + random()*0.28))::numeric, case when p.code like '%8oz' then 1 else 3 end),
  null, current_date - floor(random()*60)::int
from nouveaux c join dep on dep.code = c.departement
cross join (values ('cafe_grains',17.8),('lait_entier',0.98),('avoine_barista',2.6),('gobelet_8oz',58.0),
  ('couvercle_8oz',24.0),('chocolat_poudre',11.4),('sucre_buchettes',3.6),('espresso_carte',1.85)) p(code, base);
