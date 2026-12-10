'use client';

import { Button } from '@/components/ui/button';

const COPY = {
  title: 'This page failed to load',
  body: 'Something went wrong while loading the data. The dashboard menu still works; try loading this part again.',
  retry: 'Try again',
  reference: 'Reference code',
} as const;

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && 'digest' in error && typeof error.digest === 'string' ? error.digest : null;
  return (
    <section aria-labelledby="dashboard-error-title" className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md rounded-xl border bg-card p-8 text-center text-card-foreground shadow-sm">
        <h1 id="dashboard-error-title" className="text-balance text-lg font-semibold">
          {COPY.title}
        </h1>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{COPY.body}</p>
        {digest ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {COPY.reference}: <code>{digest}</code>
          </p>
        ) : null}
        <Button className="mt-6" onClick={() => retry()}>
          {COPY.retry}
        </Button>
      </div>
    </section>
  );
}
