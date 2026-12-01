-- Story 4.5 — liens note↔article N:N (FR-28) ; idées/questions via flags notes (FR-29)

create table if not exists public.note_article_links (
  note_id uuid not null references public.research_notes (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, article_id)
);

create index if not exists note_article_links_article_idx on public.note_article_links (article_id, user_id);

alter table public.note_article_links enable row level security;

create policy note_article_links_select on public.note_article_links for select using (auth.uid() = user_id);
create policy note_article_links_insert on public.note_article_links for insert with check (auth.uid() = user_id);
create policy note_article_links_delete on public.note_article_links for delete using (auth.uid() = user_id);
