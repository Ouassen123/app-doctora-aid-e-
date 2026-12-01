const lastCallAt = new Map<string, number>();
const chains = new Map<string, Promise<unknown>>();

export async function throttled<T>(key: string, minIntervalMs: number, fn: () => Promise<T>): Promise<T> {
  const previous = chains.get(key) ?? Promise.resolve();

  const next = previous.then(async () => {
    const elapsed = Date.now() - (lastCallAt.get(key) ?? 0);
    const wait = minIntervalMs - elapsed;

    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }

    lastCallAt.set(key, Date.now());
    return fn();
  });

  chains.set(
    key,
    next.catch(() => undefined),
  );

  return next;
}
