import { OnboardingForm } from "@/components/onboarding-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { buildOnboardingCopy, loadMessages } from "@/server/i18n";
import { getDoctoralProfile, profileToFormValues } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const messages = loadMessages();
  const copy = buildOnboardingCopy(messages);
  const profile = await getDoctoralProfile();
  const initial = profileToFormValues(profile, messages);

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow)] backdrop-blur">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">DOCTORAL HUB</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{copy.eyebrow}</p>
        </div>
        <ThemeToggle label={messages.shell.themeLabel} lightLabel={messages.shell.lightLabel} darkLabel={messages.shell.darkLabel} />
      </header>

      <section className="flex flex-1 items-center py-10">
        <div className="w-full">
          <OnboardingForm copy={copy} initial={initial} mode={profile ? "edit" : "create"} />
        </div>
      </section>
    </main>
  );
}
