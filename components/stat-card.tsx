type StatCardProps = {
  label: string;
  value: string;
  detail: string;
};

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <article className="panel flex flex-col gap-3 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">{label}</p>
      <p className="text-2xl font-semibold tracking-tight text-[var(--text)]">{value}</p>
      <p className="text-sm leading-6 text-[var(--muted)]">{detail}</p>
    </article>
  );
}
