export default function AnnouncementsLoading() {
  return (
    <section className="p-4 lg:p-8" aria-busy="true" aria-label="Loading announcements">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div role="status" className="sr-only">
          Loading announcements
        </div>

        <div className="flex flex-col gap-2">
          <div className="h-7 w-44 rounded-lg bg-muted motion-safe:animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-muted motion-safe:animate-pulse" />
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2 bg-card p-4 sm:p-5">
              <div className="h-3.5 w-24 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-7 w-14 rounded bg-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3.5 sm:px-5">
            <div className="h-4 w-40 rounded bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="grid gap-4 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-20 rounded-lg bg-muted motion-safe:animate-pulse" />
              <div className="h-20 rounded-lg bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="h-24 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="h-11 w-56 rounded-lg bg-muted motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </section>
  );
}
