-- Durcissement Story 2.3 — garantie SQL : possible_duplicate_of ne peut pointer
-- que vers un article du MÊME utilisateur.
-- Une FK composite (possible_duplicate_of, user_id) → (id, user_id) forcerait
-- ON DELETE SET NULL sur les DEUX colonnes (dont user_id NOT NULL) : impossible.
-- On garde donc la FK simple ON DELETE SET NULL + trigger de cohérence.

create or replace function public.check_duplicate_same_user()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.possible_duplicate_of is not null
     and not exists (
       select 1
       from public.scientific_articles a
       where a.id = new.possible_duplicate_of
         and a.user_id = new.user_id
     ) then
    raise exception 'possible_duplicate_of doit référencer un article du même utilisateur';
  end if;

  return new;
end;
$$;

create trigger scientific_articles_duplicate_same_user
  before insert or update on public.scientific_articles
  for each row
  execute function public.check_duplicate_same_user();
