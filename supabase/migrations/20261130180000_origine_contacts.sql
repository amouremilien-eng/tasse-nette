-- Origine des demandes partenaires (canal d'arrivée et 1re page vue), pour le tableau /pilotage/. Appliquée le 30/11/2026.
alter table demandes_partenaires add column if not exists origine text check (char_length(origine) <= 120),
  add column if not exists page_entree text check (char_length(page_entree) <= 200);
grant insert (origine, page_entree) on demandes_partenaires to anon, authenticated;
