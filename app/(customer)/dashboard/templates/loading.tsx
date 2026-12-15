export default function TemplatesLoading() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="min-h-full bg-muted p-4 lg:p-8"
    >
      <span className="sr-only">Loading themes…</span>
      <div aria-hidden="true" className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="space-y-2">
          <div className="h-7 w-44 max-w-full rounded-md bg-mist-2 motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-mist-2 motion-safe:animate-pulse" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="h-32 border-b border-border bg-muted motion-safe:animate-pulse" />
              <div className="space-y-3 p-4">
                <div className="h-5 w-36 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-3.5 w-20 rounded bg-muted motion-safe:animate-pulse" />
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="h-5 w-20 rounded bg-muted motion-safe:animate-pulse" />
                  <div className="h-11 w-24 rounded-lg bg-muted motion-safe:animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
