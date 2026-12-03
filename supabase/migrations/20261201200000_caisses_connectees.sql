-- Caisses branchées par chaque café (SumUp, Zettle…). Les jetons sont chiffrés (AES-256-GCM) par le serveur
-- avant d'arriver ici : la base ne voit jamais un jeton en clair. Lecture et écriture uniquement côté serveur (clé secrète).
create table if not exists caisses_connectees (
  proprietaire uuid not null references auth.users(id) on delete cascade,
  caisse text not null check (caisse in ('sumup', 'zettle', 'lightspeed', 'zelty')),
  marchand text,
  jetons text not null,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  primary key (proprietaire, caisse)
);
alter table caisses_connectees enable row level security;
-- Aucune règle d'accès : ni la clé publique ni un café connecté ne peuvent lire cette table, seule la clé secrète le peut.
revoke all on caisses_connectees from anon, authenticated;
