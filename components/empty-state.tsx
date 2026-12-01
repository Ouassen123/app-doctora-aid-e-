import Link from "next/link";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
};

export function EmptyState({ title, description, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <section className="panel flex flex-col gap-5 p-6 sm:p-8">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)]">{description}</p>
      </div>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="gold-ring inline-flex w-fit items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#08111d] transition hover:opacity-90"
        >
          {actionLabel}
        </Link>
      ) : null}
    </section>
  );
}
