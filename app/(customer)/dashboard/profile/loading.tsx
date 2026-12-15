export default function ProfileLoading() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="min-h-full bg-muted p-4 lg:p-8"
    >
      <span className="sr-only">Loading profile settings…</span>
      <div aria-hidden="true" className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="space-y-2">
          <div className="h-7 w-44 max-w-full rounded-md bg-mist-2 motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-mist-2 motion-safe:animate-pulse" />
        </div>
        <div className="rounded-xl border border-border bg-card p-5 lg:p-6">
          <div className="h-5 w-32 rounded bg-muted motion-safe:animate-pulse" />
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="h-20 w-20 shrink-0 rounded-full bg-muted motion-safe:animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-36 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-11 w-full rounded-lg bg-muted motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 lg:p-6">
          <div className="h-5 w-32 rounded bg-muted motion-safe:animate-pulse" />
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="space-y-2">
                <div className="h-4 w-24 rounded bg-muted motion-safe:animate-pulse" />
                <div className="h-11 w-full rounded-lg bg-muted motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
