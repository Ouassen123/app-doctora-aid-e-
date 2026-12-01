type AutosaveIndicatorProps = {
  label?: string;
  updatedAt?: string;
};

export function AutosaveIndicator({ label = "Enregistrement automatique activé", updatedAt }: AutosaveIndicatorProps) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
      <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
      <span>{updatedAt ? `${label} · ${updatedAt}` : label}</span>
    </div>
  );
}
