-- Vérification RLS Story 2.3 — exécuter avec `supabase test db` ou dans le SQL Editor
-- après avoir créé deux utilisateurs de test (auth.users) et remplacé les UUID ci-dessous.
-- Attendu : chaque SELECT/INSERT/UPDATE/DELETE ne voit/agit que sur user A quand la
-- session JWT est celle de A, et refuse silencieusement les lignes de B.

-- Préparation (service_role / SQL Editor, bypass RLS) :
--   insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a@test.dev');
--   insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b2', 'b@test.dev');
--   insert into public.scientific_articles (user_id, source, source_id, title, normalized_title, doi)
--     values ('00000000-0000-0000-0000-0000000000a1', 'openalex', 'W1', 'Paper A', 'paper a', '10.1/a');

-- Simulation JWT utilisateur A (dans une transaction psql/SQL Editor) :
--   set local role authenticated;
--   set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1"}';

-- 1) A voit ses lignes :  attendu 1 ligne
--   select count(*) from public.scientific_articles;

-- 2) B ne voit rien (sub = B) : attendu 0 ligne
--   set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2"}';
--   select count(*) from public.scientific_articles;

-- 3) B tente d'insérer avec user_id = A : refusé par WITH CHECK (42501)
--   insert into public.scientific_articles (user_id, source, source_id, title, normalized_title)
--     values ('00000000-0000-0000-0000-0000000000a1', 'x', 'y', 't', 't');

-- 4) B tente de modifier/supprimer l'article de A : 0 ligne affectée (pas d'erreur)
--   update public.scientific_articles set title = 'hijack' where id = '<article_a_id>';
--   delete from public.scientific_articles where id = '<article_a_id>';

-- 5) article_authors hérite de la même isolation via EXISTS (mêmes vérifications).

-- 6) Dédup côté contraintes (tout rôle) :
--   insert ... même (user_id, doi)        → erreur 23505 (scientific_articles_user_doi_key)
--   insert ... même (user_id, source, source_id) → erreur 23505 (scientific_articles_user_source_key)
--   insert ... même titre normalisé+année → AUTORISÉ (incertain → possible_duplicate_of)

-- 7) Trigger même-utilisateur (migration 0004) — attendu : EXCEPTION
--   insert into public.scientific_articles (user_id, source, source_id, title, normalized_title, possible_duplicate_of)
--     values ('00000000-0000-0000-0000-0000000000b2', 'x', 'y', 't', 't', '<article_de_A>');
