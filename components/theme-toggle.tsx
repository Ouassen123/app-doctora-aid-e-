"use client";

import { useEffect, useMemo, useState } from "react";

import type { ThemeName } from "@/shared/types";

const storageKey = "doctoral-hub-theme";

function resolveTheme(): ThemeName {
  if (typeof document === "undefined") {
    return "dark";
  }

  const datasetTheme = document.documentElement.dataset.theme;

  if (datasetTheme === "light" || datasetTheme === "dark") {
    return datasetTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeToggle({ label, lightLabel, darkLabel }: { label: string; lightLabel: string; darkLabel: string }) {
  const [theme, setTheme] = useState<ThemeName>("dark");

  useEffect(() => {
    const current = resolveTheme();
    setTheme(current);
    document.documentElement.dataset.theme = current;
  }, []);

  const nextTheme = useMemo<ThemeName>(() => (theme === "dark" ? "light" : "dark"), [theme]);

  function toggleTheme() {
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem(storageKey, nextTheme);
    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="gold-ring inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-sm font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
      aria-label={label}
      title={label}
    >
      <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
      <span>{theme === "dark" ? lightLabel : darkLabel}</span>
    </button>
  );
}
