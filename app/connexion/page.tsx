import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { buildAuthCopy, buildLandingCopy, loadMessages } from "@/server/i18n";
import { getCurrentUser } from "@/server/auth";

function readSingleParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function sanitizeNextPath(nextPath?: string) {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/dashboard";
  }

  return nextPath;
}

export default async function SignInPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const messages = loadMessages();
  const landing = buildLandingCopy(messages);
  const auth = buildAuthCopy(messages);
  const user = await getCurrentUser();
  const resolvedSearchParams = (await searchParams) ?? {};

  if (user) {
    redirect("/dashboard");
  }

  const nextPath = sanitizeNextPath(readSingleParam(resolvedSearchParams.next));
  const notice = readSingleParam(resolvedSearchParams.reset) === "success" ? auth.reset.successLabel : readSingleParam(resolvedSearchParams.error) === "auth" ? "Le lien d’authentification est invalide ou expiré." : undefined;

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow)] backdrop-blur">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">DOCTORAL HUB</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{landing.eyebrow}</p>
        </div>
        <ThemeToggle label={messages.shell.themeLabel} lightLabel={messages.shell.lightLabel} darkLabel={messages.shell.darkLabel} />
      </header>

      <section className="grid flex-1 gap-8 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{auth.signIn.eyebrow}</p>
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl" style={{ fontFamily: "var(--font-spectral)" }}>
              {landing.title}
            </h1>
            <p className="max-w-2xl text-base leading-8 text-[var(--muted)] sm:text-lg">{landing.lead}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {landing.highlights.map((item) => (
              <article key={item.title} className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow-soft)]">
                <p className="text-sm font-semibold text-[var(--text)]">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>

        <AuthForm mode="signin" copy={auth} nextPath={nextPath} notice={notice} />
      </section>
    </main>
  );
}
