-- Story 2.4 — stockage PDF privé + quota 2 Go configurable (AD-9)
-- Bucket user-files strictement privé ; chemins user_{uid}/... isolés par RLS
-- storage.objects ; quota appliqué par trigger BEFORE INSERT avec verrou
-- consultatif par utilisateur (sérialise les uploads concurrents).

-- Quota par utilisateur (2 Go par défaut, configurable)
alter table public.doctoral_profiles
  add column if not exists storage_quota_bytes bigint not null default 2147483648;

-- Référence du PDF importé sur l'article
alter table public.scientific_articles
  add column if not exists file_path text;

-- Bucket privé (idempotent)
insert into storage.buckets (id, name, public)
values ('user-files', 'user-files', false)
on conflict (id) do nothing;

-- Politiques storage : chacun n'agit que dans son dossier user_{uid}/
create policy "user_files_select_own"
  on storage.objects for select
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_update_own"
  on storage.objects for update
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  )
  with check (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

-- Quota : somme des tailles réelles en base (jamais la taille annoncée client),
-- verrou consultatif par utilisateur pour sérialiser les uploads concurrents.
create or replace function public.check_storage_quota()
returns trigger
language plpgsql
set search_path = public, storage
as $$
declare
  v_owner uuid;
  quota bigint;
  used bigint;
  incoming bigint;
begin
  if new.bucket_id <> 'user-files' then
    return new;
  end if;

  v_owner := replace(split_part(new.name, '/', 1), 'user_', '')::uuid;

  perform pg_advisory_xact_lock(hashtext(v_owner::text));

  select coalesce(p.storage_quota_bytes, 2147483648)
    into quota
  from public.doctoral_profiles p
  where p.user_id = v_owner;

  if quota is null then
    quota := 2147483648;
  end if;

  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
    into used
  from storage.objects o
  where o.bucket_id = 'user-files'
    and split_part(o.name, '/', 1) = 'user_' || v_owner::text;

  incoming := coalesce((new.metadata ->> 'size')::bigint, 0);

  if used + incoming > quota then
    raise exception 'storage_quota_exceeded';
  end if;

  return new;
end;
$$;

create trigger storage_objects_quota
  before insert on storage.objects
  for each row
  execute function public.check_storage_quota();
