import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/components/sign-out-button";
import type { ShellCopy, ShellRouteKey } from "@/shared/types";

type AppShellProps = {
  copy: ShellCopy;
  activeRouteKey: ShellRouteKey;
  children: ReactNode;
};

export function AppShell({ copy, activeRouteKey, children }: AppShellProps) {
  return (
    <div className="min-h-[calc(100vh-0px)] bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.06),_transparent_30%),var(--bg)] text-[var(--text)]">
      <div className="mx-auto grid min-h-screen max-w-[1600px] gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="hidden border-r border-[var(--line)] bg-[var(--surface)] px-5 py-6 backdrop-blur lg:flex lg:flex-col">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{copy.eyebrow}</p>
              <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
              <p className="text-sm leading-6 text-[var(--muted)]">{copy.description}</p>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 text-sm leading-6 text-[var(--muted)]">
              {copy.status}
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))] p-4 shadow-[0_20px_60px_rgba(7,13,24,0.08)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{copy.profile.eyebrow}</p>
              <div className="mt-3 space-y-1">
                <p className="text-lg font-semibold text-[var(--text)]">{copy.profile.name}</p>
                <p className="text-sm text-[var(--muted)]">{copy.profile.role}</p>
              </div>
              <div className="mt-4 grid gap-2 text-sm text-[var(--muted)]">
                <div className="flex items-center justify-between gap-3">
                  <span>Année</span>
                  <span className="font-medium text-[var(--text)]">{copy.profile.year}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Fuseau</span>
                  <span className="font-medium text-[var(--text)]">{copy.profile.timezone}</span>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[var(--text)]">{copy.profile.thesis}</p>
              <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
                {copy.profile.verification}
              </p>
            </div>
          </div>

          <nav className="mt-8 flex flex-1 flex-col gap-2">
            {copy.nav.map((item) => {
              const active = item.key === activeRouteKey;

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`gold-ring rounded-2xl border px-4 py-3 transition ${active ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-transparent hover:border-[var(--line)] hover:bg-[var(--surface-soft)]"}`}
                >
                  <div className="text-sm font-semibold text-[var(--text)]">{item.label}</div>
                  <div className="mt-1 text-xs leading-5 text-[var(--muted)]">{item.description}</div>
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 flex items-center justify-between border-t border-[var(--line)] pt-5">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--muted)]">Thème</p>
              <p className="text-sm font-medium text-[var(--text)]">{copy.themeLabel}</p>
            </div>
            <ThemeToggle label={copy.themeLabel} lightLabel={copy.lightLabel} darkLabel={copy.darkLabel} />
          </div>
        </aside>

        <main className="flex min-h-screen flex-col pb-24 lg:pb-0">
          <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)] lg:hidden">{copy.eyebrow}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="truncate text-lg font-semibold sm:text-xl lg:text-2xl">{copy.title}</h2>
                  <span className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
                    {copy.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:flex sm:flex-col">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{copy.profile.eyebrow}</p>
                  <p className="text-sm font-semibold text-[var(--text)]">{copy.profile.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {copy.profile.year} · {copy.profile.timezone}
                  </p>
                </div>
                <ThemeToggle label={copy.themeLabel} lightLabel={copy.lightLabel} darkLabel={copy.darkLabel} />
                <SignOutButton label={copy.signOutLabel} />
              </div>
            </div>
          </header>

          <div className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto flex h-full max-w-7xl flex-col gap-6">{children}</div>
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] px-2 py-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-4 gap-1 overflow-x-auto sm:grid-cols-7">
          {copy.nav.map((item) => {
            const active = item.key === activeRouteKey;

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`gold-ring rounded-2xl px-2 py-2 text-center text-[10px] font-medium leading-4 transition ${active ? "bg-[var(--accent-soft)] text-[var(--text)]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
