create table if not exists questions (
  id bigint generated always as identity primary key,
  question text not null check (char_length(btrim(question)) between 5 and 500),
  page text check (char_length(page) <= 200),
  cree_le timestamptz not null default now()
);
alter table questions enable row level security;
revoke all on questions from anon, authenticated;
grant insert (question, page) on questions to anon, authenticated;
create policy "deposer une question" on questions for insert to anon, authenticated with check (true);
