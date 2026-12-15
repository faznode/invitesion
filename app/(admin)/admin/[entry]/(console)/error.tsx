'use client';

import { useEffect } from 'react';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin console error');
  }, []);

  const digest = typeof error?.digest === 'string' ? error.digest : null;

  return (
    <section aria-labelledby="admin-error-title" className="flex min-h-[60vh] items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <h1 id="admin-error-title" className="text-balance text-lg font-semibold text-foreground">
          The console ran into a problem
        </h1>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
          The data could not be loaded. Try again without leaving the admin console.
        </p>
        {digest ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Reference code: <code className="font-mono">{digest}</code>
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => reset()}
          className={`mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
        >
          Try again
        </button>
      </div>
    </section>
  );
}
