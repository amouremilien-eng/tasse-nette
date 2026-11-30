-- Demandes des torréfacteurs et fournisseurs qui veulent devenir partenaires : dépôt seul, aucune lecture publique.
create table if not exists demandes_partenaires (
  id bigint generated always as identity primary key,
  societe text not null check (char_length(btrim(societe)) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  ville text check (char_length(ville) <= 120),
  message text check (char_length(message) <= 1000),
  cree_le timestamptz not null default now()
);
alter table demandes_partenaires enable row level security;
revoke all on demandes_partenaires from anon, authenticated;
grant insert (societe, email, ville, message) on demandes_partenaires to anon, authenticated;
create policy "deposer une demande partenaire" on demandes_partenaires for insert to anon, authenticated with check (true);
