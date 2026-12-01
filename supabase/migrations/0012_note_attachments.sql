-- Story 4.3 — pièces jointes des notes (FR-26, AD-9)
-- Fichiers sous user_{uid}/attachments/, quota 2 Go appliqué.

create table if not exists public.note_attachments (
  id uuid not null default gen_random_uuid() primary key,
  note_id uuid not null references public.research_notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  file_path text not null,
  file_name text not null default '',
  file_size bigint not null default 0,
  mime text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists note_attachments_note_idx on public.note_attachments (note_id, user_id);

alter table public.note_attachments enable row level security;

create policy note_attachments_select on public.note_attachments for select using (auth.uid() = user_id);
create policy note_attachments_insert on public.note_attachments for insert with check (auth.uid() = user_id);
create policy note_attachments_delete on public.note_attachments for delete using (auth.uid() = user_id);
