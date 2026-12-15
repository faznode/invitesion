export default function CouponsLoading() {
  return (
    <section role="status" aria-live="polite" className="p-4 lg:p-6">
      <span className="sr-only">Loading coupons…</span>
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <div aria-hidden="true" className="flex flex-col gap-2">
          <div className="h-7 w-32 rounded-md bg-card motion-safe:animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-card motion-safe:animate-pulse" />
        </div>

        <div aria-hidden="true" className="h-12 rounded-xl border border-border bg-card motion-safe:animate-pulse" />

        <div aria-hidden="true" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-24 bg-card p-5">
              <div className="h-3 w-24 rounded bg-muted motion-safe:animate-pulse" />
              <div className="mt-3 h-7 w-16 rounded bg-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>

        <div aria-hidden="true" className="h-64 rounded-xl border border-border bg-card motion-safe:animate-pulse" />

        <div aria-hidden="true" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <div className="h-4 w-28 rounded bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="h-4 w-36 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-4 w-24 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-muted motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
