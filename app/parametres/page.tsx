import { AppShell } from "@/components/app-shell";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { EmptyState } from "@/components/empty-state";
import { NotificationSettings } from "@/components/notification-settings";
import { OnboardingForm } from "@/components/onboarding-form";
import { buildOnboardingCopy, loadMessages } from "@/server/i18n";
import { createNotificationRepository, ensureDefaults } from "@/server/notifications/preferences";
import { getDoctoralProfile, loadShellCopy, profileToFormValues } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

export default async function ParametresPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.parametres;
  const profile = await getDoctoralProfile();
  const initial = profileToFormValues(profile, messages);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const notifState = user ? await ensureDefaults(createNotificationRepository(supabase), user.id) : null;
  const profileSection = page.sections[0];
  const otherSections = page.sections.slice(1);

  return (
    <AppShell copy={shell} activeRouteKey="parametres">
      <section className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>

        {profileSection ? (
          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold">{profileSection.title}</h2>
              <p className="text-sm leading-6 text-[var(--muted)]">{profileSection.description}</p>
            </div>
            <OnboardingForm copy={buildOnboardingCopy(messages)} initial={initial} mode="edit" />
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-3">
          {otherSections.map((section) => (
            <article key={section.title} className="panel space-y-3 p-6">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <p className="text-sm leading-6 text-[var(--muted)]">{section.description}</p>
            </article>
          ))}
        </div>

        {notifState ? <NotificationSettings initial={notifState} /> : null}

        <article className="panel space-y-3 border-rose-500/30 p-6">
          <h2 className="text-lg font-semibold text-rose-300">{page.danger.title}</h2>
          <p className="text-sm leading-6 text-[var(--muted)]">{page.danger.description}</p>
          <DeleteAccountButton copy={page.danger} />
        </article>

        <EmptyState title="Préférences à brancher" description={page.hint} actionLabel="Retour à l'accueil" actionHref="/dashboard" />
      </section>
    </AppShell>
  );
}
