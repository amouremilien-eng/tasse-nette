-- Comptes : chaque commerçant (auth.users) possède un café et ne voit que ses propres données.
alter table cafes add column if not exists proprietaire uuid unique references auth.users(id) on delete cascade,
  add column if not exists ville text,
  add column if not exists siret text check (siret is null or siret ~ '^[0-9]{14}$');
alter table cafes alter column proprietaire set default auth.uid();
alter table cafes add constraint cafes_nom_len check (char_length(nom) between 2 and 120) not valid;
revoke all on cafes, factures, lignes from anon;
grant select, insert, update, delete on cafes, factures, lignes to authenticated;
grant usage on sequence lignes_id_seq to authenticated;
create policy "mon cafe lecture" on cafes for select to authenticated using (proprietaire = (select auth.uid()));
create policy "mon cafe creation" on cafes for insert to authenticated with check (proprietaire = (select auth.uid()) and demo = false);
create policy "mon cafe modif" on cafes for update to authenticated using (proprietaire = (select auth.uid())) with check (proprietaire = (select auth.uid()) and demo = false);
create policy "mon cafe suppression" on cafes for delete to authenticated using (proprietaire = (select auth.uid()));
create policy "mes factures" on factures for all to authenticated
  using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())))
  with check (cafe_id in (select id from cafes where proprietaire = (select auth.uid())));
create policy "mes lignes" on lignes for all to authenticated
  using (cafe_id in (select id from cafes where proprietaire = (select auth.uid())))
  with check (cafe_id in (select id from cafes where proprietaire = (select auth.uid()))
    and (facture_id is null or facture_id in (select id from factures f where f.cafe_id = lignes.cafe_id)));
alter table lignes add constraint lignes_prix_pos check (prix_ht > 0 and prix_ht < 100000) not valid;
