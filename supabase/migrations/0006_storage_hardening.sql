-- Story 2.4 (durcissement post-revue) — trois anomalies corrigées :
-- A. Bucket user-files : force public=false même s'il préexistait.
-- B. Chemins malformés : erreur contrôlée 'storage_invalid_path' au lieu
--    de l'erreur de cast PostgreSQL interne.
-- C. Fichiers orphelins : journal storage_cleanup_log pour les échecs de
--    compensation (nettoyage ultérieur par préfixe user_{uid}/).

-- A. Bucket strictement privé, quoi qu'il arrive ------------------------------
update storage.buckets
set public = false
where id = 'user-files' and public is distinct from false;

-- C. Journal des opérations de nettoyage storage ------------------------------
-- Enregistre les compensations échouées et les purges d'orphelins.
-- INSERT autorisé au propriétaire ; lecture/écriture réservées au service-role
-- (admin) — pas de policy SELECT/UPDATE/DELETE.
create table if not exists public.storage_cleanup_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  action text not null check (action in ('compensation_failed', 'orphan_purged', 'delete_failed')),
  detail text,
  created_at timestamptz not null default now()
);

alter table public.storage_cleanup_log enable row level security;

create policy "cleanup_log_insert_own"
  on public.storage_cleanup_log for insert
  with check (auth.uid() = user_id);

create index if not exists storage_cleanup_log_user_idx
  on public.storage_cleanup_log (user_id, created_at desc);

-- B. Trigger quota : erreur contrôlée sur chemin malformé ----------------------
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

  -- Chemin attendu : user_{uuid}/<fichier>. Erreur nommée et contrôlée,
  -- jamais l'erreur de cast PostgreSQL brute.
  begin
    v_owner := replace(split_part(new.name, '/', 1), 'user_', '')::uuid;
  exception
    when invalid_text_representation or syntax_error then
      raise exception 'storage_invalid_path';
  end;

  if position('..' in new.name) > 0 then
    raise exception 'storage_invalid_path';
  end if;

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
