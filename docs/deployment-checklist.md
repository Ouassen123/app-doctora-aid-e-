# Checklist de mise en service — DOCTORAL HUB V1

Ordre exact pour passer de `main` à un pilote fonctionnel.

## 1. Supabase (projet UE)

- [ ] Appliquer les migrations dans l'ordre : `supabase/migrations/0001` → `0018`
      (`supabase db push` ou SQL Editor).
- [ ] Vérifier le bucket `user-files` : `public = false` (la migration 0006 force,
      mais contrôler si le bucket préexistait).
- [ ] Créer le compte admin : inscription normale puis
      `update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'`
      `where email = '<fondateur>';`
- [ ] Activer `pg_cron` + `pg_net` (Database → Extensions), puis :

```sql
select cron.schedule('dispatch-notifications', '*/15 * * * *',
  $$select net.http_post(
    url := 'https://<app>/api/notifications/dispatch',
    headers := jsonb_build_object('authorization', 'Bearer <CRON_SECRET>'))$$);
```

## 2. Variables d'environnement (Vercel)

- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
      `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`.
- [ ] (Optionnel) transports notifications :
      Web Push → `web-push` + clés VAPID ; Email → provider SMTP/HTTP.
      Sans eux les adaptateurs renvoient `not_configured` — le reste fonctionne.

## 3. Vérifications croisées obligatoires (avant pilote)

- [ ] Deux comptes de test A/B : bibliothèque, notes, analyses, annotations,
      fichiers, notifications, FIRST PAPER — aucune lecture croisée.
- [ ] Upload concurrent proche du quota → un seul refus `quota_exceeded`.
- [ ] URL signée expirée après 10 min ; suppression PDF libère le quota.
- [ ] Admin : `/admin` refuse un non-admin (403 API + redirect), n'affiche que
      des agrégats.
- [ ] Dispatch : `curl -X POST -H "authorization: Bearer $CRON_SECRET" .../dispatch`
      → `notification_log` rempli, `skipped_reason=goal_reached` si objectif atteint.

## 4. Restes différés (hors V1 initiale)

- Export PDF analytics (FR-51) · OCR captures · WhatsApp (Meta à valider) ·
  fournisseur LLM (AD-11 — `NullAIProvider` actif).
