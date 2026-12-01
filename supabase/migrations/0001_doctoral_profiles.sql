-- Story 1.4 — profil doctoral + mots-clés de thèse
-- RLS : chaque utilisateur ne lit/écrit que ses propres lignes (ISO-1).

create table if not exists public.doctoral_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  thesis_title text not null,
  doctoral_year smallint not null check (doctoral_year between 1 and 6),
  university text,
  laboratory text,
  timezone text not null default 'Africa/Casablanca',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.thesis_keywords (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  keyword text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, keyword)
);

create index if not exists thesis_keywords_user_idx on public.thesis_keywords (user_id, position);

alter table public.doctoral_profiles enable row level security;
alter table public.thesis_keywords enable row level security;

create policy "doctoral_profiles_select_own"
  on public.doctoral_profiles for select
  using (auth.uid() = user_id);

create policy "doctoral_profiles_insert_own"
  on public.doctoral_profiles for insert
  with check (auth.uid() = user_id);

create policy "doctoral_profiles_update_own"
  on public.doctoral_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "doctoral_profiles_delete_own"
  on public.doctoral_profiles for delete
  using (auth.uid() = user_id);

create policy "thesis_keywords_select_own"
  on public.thesis_keywords for select
  using (auth.uid() = user_id);

create policy "thesis_keywords_insert_own"
  on public.thesis_keywords for insert
  with check (auth.uid() = user_id);

create policy "thesis_keywords_update_own"
  on public.thesis_keywords for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "thesis_keywords_delete_own"
  on public.thesis_keywords for delete
  using (auth.uid() = user_id);
