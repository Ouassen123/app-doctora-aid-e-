-- Epic 8.4 — Console admin (FR-52/53, AD-4, ISO-3)
-- Agrégats uniquement, jamais de contenu de recherche. L'accès est restreint
-- au rôle admin (app_metadata.role = 'admin') vérifié dans la fonction.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Métriques plateforme en agrégats — refuse tout non-admin.
create or replace function public.admin_platform_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'articles_total', (select count(*) from public.scientific_articles),
    'analyses_total', (select count(*) from public.article_analyses where analyzed_at is not null),
    'notes_total', (select count(*) from public.research_notes),
    'papers_started', (select count(distinct user_id) from public.paper_sections where status = 'completed'),
    'notifications_sent_7d', (select count(*) from public.notification_log where status = 'sent' and created_at > now() - interval '7 days')
  ) into result;

  return result;
end;
$$;

-- Liste des comptes (métadonnées seulement — aucun contenu).
create or replace function public.admin_list_users()
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, banned_until timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at, u.banned_until
    from auth.users u
    order by u.created_at desc
    limit 500;
end;
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.admin_platform_metrics() from public;
revoke all on function public.admin_list_users() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_platform_metrics() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
