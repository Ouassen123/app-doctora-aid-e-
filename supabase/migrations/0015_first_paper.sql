-- Epic 6 — FIRST PAPER (FR-34/35/36/37/38/39, AD-11)
-- Parcours 15 étapes séquentielles ; paper_sections porte livrable, entrées,
-- flags IA (ai_suggestion + provider + prompt_hash) ; paper_references =
-- références réelles du corpus uniquement.

create table if not exists public.scientific_papers (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  created_at timestamptz not null default now()
);

alter table public.scientific_papers enable row level security;

create policy scientific_papers_select on public.scientific_papers for select using (auth.uid() = user_id);
create policy scientific_papers_insert on public.scientific_papers for insert with check (auth.uid() = user_id);
create policy scientific_papers_update on public.scientific_papers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy scientific_papers_delete on public.scientific_papers for delete using (auth.uid() = user_id);

create table if not exists public.paper_sections (
  paper_id uuid not null references public.scientific_papers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  step_index integer not null check (step_index between 1 and 15),
  status text not null default 'unlocked' check (status in ('locked', 'unlocked', 'completed')),
  deliverable text not null default '',
  inputs jsonb not null default '[]'::jsonb,
  ai_suggestion boolean not null default false,
  ai_provider text,
  prompt_hash text,
  updated_at timestamptz not null default now(),
  primary key (paper_id, step_index)
);

alter table public.paper_sections enable row level security;

create policy paper_sections_select on public.paper_sections for select using (auth.uid() = user_id);
create policy paper_sections_insert on public.paper_sections for insert with check (auth.uid() = user_id);
create policy paper_sections_update on public.paper_sections for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy paper_sections_delete on public.paper_sections for delete using (auth.uid() = user_id);

create table if not exists public.paper_references (
  paper_id uuid not null references public.scientific_papers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (paper_id, article_id)
);

alter table public.paper_references enable row level security;

create policy paper_references_select on public.paper_references for select using (auth.uid() = user_id);
create policy paper_references_insert on public.paper_references for insert with check (auth.uid() = user_id);
create policy paper_references_delete on public.paper_references for delete using (auth.uid() = user_id);
