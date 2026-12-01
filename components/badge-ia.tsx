type BadgeIAProps = {
  children?: string;
};

export function BadgeIA({ children = "Suggestion IA" }: BadgeIAProps) {
  return (
    <span className="inline-flex items-center rounded-full border border-[rgba(212,175,55,0.35)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
      {children}
    </span>
  );
}
