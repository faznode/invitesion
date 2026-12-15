export default function OrdersLoading() {
  return (
    <section role="status" aria-live="polite" className="p-4 lg:p-6">
      <span className="sr-only">Loading orders…</span>
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <div aria-hidden="true" className="flex flex-col gap-2">
          <div className="h-7 w-32 rounded-md bg-card motion-safe:animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-card motion-safe:animate-pulse" />
        </div>

        <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
          <div className="h-24 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
          <div className="h-24 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
        </div>

        <div aria-hidden="true" className="flex flex-wrap gap-2">
          <div className="h-11 w-20 rounded-full bg-card motion-safe:animate-pulse" />
          <div className="h-11 w-24 rounded-full bg-card motion-safe:animate-pulse" />
          <div className="h-11 w-20 rounded-full bg-card motion-safe:animate-pulse" />
          <div className="h-11 w-24 rounded-full bg-card motion-safe:animate-pulse" />
        </div>

        <div aria-hidden="true" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <div className="h-4 w-32 rounded bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="h-4 w-44 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-4 w-24 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-6 w-16 rounded-full bg-muted motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
