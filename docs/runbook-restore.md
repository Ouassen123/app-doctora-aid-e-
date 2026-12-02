# Runbook — Sauvegarde et restauration (NFR-9)

## Sauvegardes automatiques Supabase

- Le plan Supabase assure des sauvegardes quotidiennes automatiques du cluster
  PostgreSQL (point-in-time selon le plan).
- Les objets Storage (`user-files`) relèvent de la durabilité du bucket —
  pas de réplication croisée en V1.

## Vérification trimestrielle de restauration

1. Créer un projet Supabase de test.
2. Restaurer le dernier snapshot (Dashboard → Database → Backups → Restore).
3. Rejouer les migrations `supabase/migrations/*.sql` manquantes :
   `supabase db push` ou application manuelle dans l'ordre numérique.
4. Vérifier : comptes auth présents, `doctoral_profiles` lisible, un PDF
   téléchargeable via URL signée, policies RLS actives
   (`select * from pg_policies`).

## Restauration ciblée

- **Table** : `pg_dump -t public.<table>` depuis un clone restauré, puis
  `psql -c "\copy"` vers la production — jamais d'import destructif sur le
  schéma complet.
- **Fichier Storage** : lister `storage.objects` par préfixe `user_{uid}/`,
  re-téléverser les objets manquants depuis la sauvegarde.
- **Compte auth** : recréer via `auth.admin.createUser` + ré-import du profil.

## Purge compte (RGPD)

`delete-account` (route existante) supprime : objets `user_{uid}/` puis
`auth.admin.deleteUser` — cascade sur toutes les tables via `on delete cascade`.
Table `storage_cleanup_log` conservée pour audit.

## RPO / RTO cible pilote

- RPO ≤ 24 h (sauvegarde quotidienne) · RTO ≤ 4 h (restauration snapshot +
  redirection NEXT_PUBLIC_SUPABASE_URL).
