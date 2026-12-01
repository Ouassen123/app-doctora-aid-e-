"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import type { AuthCopy } from "@/shared/types";
import { createSupabaseBrowserClient } from "@/server/supabase/browser";

type AuthMode = "signin" | "signup" | "reset";

type AuthFormProps = {
  mode: AuthMode;
  copy: AuthCopy;
  nextPath?: string;
  notice?: string;
};

function normalizeNotice(notice?: string) {
  return notice?.trim() ?? "";
}

export function AuthForm({ mode, copy, nextPath = "/dashboard", notice }: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [doctoralYear, setDoctoralYear] = useState(copy.signUp.yearOptions[0] ?? "1");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

        if (signInError) {
          throw signInError;
        }

        router.replace(nextPath);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const redirectTo = new URL("/auth/callback", window.location.origin);
        redirectTo.searchParams.set("next", nextPath);

        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: firstName,
              last_name: lastName,
              doctoral_year: doctoralYear,
            },
            emailRedirectTo: redirectTo.toString(),
          },
        });

        if (signUpError) {
          throw signUpError;
        }

        setSuccess(copy.signUp.verificationHint);
        return;
      }

      if (password !== confirmPassword) {
        throw new Error("Les deux mots de passe doivent correspondre.");
      }

      const { error: resetError } = await supabase.auth.updateUser({ password });

      if (resetError) {
        throw resetError;
      }

      await supabase.auth.signOut();
      router.replace("/connexion?reset=success");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Une erreur inattendue est survenue.");
    } finally {
      setBusy(false);
    }
  }

  const modeCopy = mode === "signin" ? copy.signIn : mode === "signup" ? copy.signUp : copy.reset;
  const noticeText = normalizeNotice(notice);

  return (
    <section className="panel space-y-6 p-6 sm:p-8">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{modeCopy.eyebrow}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]" style={{ fontFamily: "var(--font-spectral)" }}>
          {modeCopy.title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">{modeCopy.lead}</p>
      </div>

      {noticeText ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm leading-6 text-[var(--text)]">
          {noticeText}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm leading-6 text-emerald-100">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-100">
          {error}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "signup" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={copy.signUp.firstNameLabel} value={firstName} onChange={setFirstName} required />
            <Field label={copy.signUp.lastNameLabel} value={lastName} onChange={setLastName} required />
            <label className="space-y-2 sm:col-span-2">
              <span className="text-sm font-medium text-[var(--text)]">{copy.signUp.yearLabel}</span>
              <select
                className="gold-ring w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text)] outline-none transition focus:border-[var(--accent)]"
                value={doctoralYear}
                onChange={(event) => setDoctoralYear(event.target.value)}
                required
              >
                {copy.signUp.yearOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}

        <Field
          label={mode === "signin" ? copy.signIn.emailLabel : copy.signUp.emailLabel}
          value={email}
          onChange={setEmail}
          type="email"
          autoComplete="email"
          required
        />

        {mode !== "reset" ? (
          <Field
            label={mode === "signin" ? copy.signIn.passwordLabel : copy.signUp.passwordLabel}
            value={password}
            onChange={setPassword}
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
          />
        ) : null}

        {mode === "reset" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={copy.reset.passwordLabel}
              value={password}
              onChange={setPassword}
              type="password"
              autoComplete="new-password"
              required
            />
            <Field
              label={copy.reset.confirmPasswordLabel}
              value={confirmPassword}
              onChange={setConfirmPassword}
              type="password"
              autoComplete="new-password"
              required
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="gold-ring inline-flex w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#08111d] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "…" : modeCopy.submitLabel}
        </button>
      </form>

      <div className="space-y-3 text-sm leading-6 text-[var(--muted)]">
        {mode === "signin" ? (
          <div className="space-y-3">
            <p>{copy.signIn.verificationHint}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>
                {copy.signIn.switchPrompt}{" "}
                <Link className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline" href="/inscription">
                  {copy.signIn.switchLink}
                </Link>
              </p>
              <Link className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline" href="/reinitialiser-mot-de-passe">
                {copy.signIn.forgotPasswordLabel}
              </Link>
            </div>
          </div>
        ) : null}

        {mode === "signup" ? (
          <p>
            {copy.signUp.switchPrompt}{" "}
            <Link className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline" href="/connexion">
              {copy.signUp.switchLink}
            </Link>
          </p>
        ) : null}

        {mode === "reset" ? (
          <p>
            <Link className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline" href="/connexion">
              {copy.reset.backLink}
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="space-y-2 block">
      <span className="text-sm font-medium text-[var(--text)]">{label}</span>
      <input
        className="gold-ring w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        autoComplete={autoComplete}
        required={required}
      />
    </label>
  );
}
