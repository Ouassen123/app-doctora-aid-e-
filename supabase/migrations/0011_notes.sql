-- Epic 4 — Notebook de recherche (FR-23/24/27)
-- research_notes : éditeur riche (doc jsonb) + content_text extrait côté serveur
-- pour la recherche plein texte. category = couleur scientifique optionnelle.

create table if not exists public.research_notes (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  content jsonb not null default '{}'::jsonb,
  content_text text not null default '',
  folder text,
  category text check (category is null or category in ('problem', 'discovery', 'concept', 'definition', 'idea')),
  is_favorite boolean not null default false,
  is_idea boolean not null default false,
  is_question boolean not null default false,
  tsv tsvector generated always as (to_tsvector('french', coalesce(title, '') || ' ' || coalesce(content_text, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists research_notes_user_idx on public.research_notes (user_id, updated_at desc);
create index if not exists research_notes_tsv_idx on public.research_notes using gin (tsv);

alter table public.research_notes enable row level security;

create policy research_notes_select on public.research_notes for select using (auth.uid() = user_id);
create policy research_notes_insert on public.research_notes for insert with check (auth.uid() = user_id);
create policy research_notes_update on public.research_notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy research_notes_delete on public.research_notes for delete using (auth.uid() = user_id);

create table if not exists public.note_tags (
  note_id uuid not null references public.research_notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tag text not null check (char_length(tag) between 1 and 60),
  primary key (note_id, tag)
);

create index if not exists note_tags_user_idx on public.note_tags (user_id, tag);

alter table public.note_tags enable row level security;

create policy note_tags_select on public.note_tags for select using (auth.uid() = user_id);
create policy note_tags_insert on public.note_tags for insert with check (auth.uid() = user_id);
create policy note_tags_delete on public.note_tags for delete using (auth.uid() = user_id);
