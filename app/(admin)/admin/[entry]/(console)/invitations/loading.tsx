export default function InvitationsLoading() {
  return (
    <section className="p-4 lg:p-8" aria-busy="true" aria-label="Loading invitations">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div role="status" className="sr-only">
          Loading invitations
        </div>

        <div className="flex flex-col gap-2">
          <div className="h-7 w-36 rounded-lg bg-muted motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-muted motion-safe:animate-pulse" />
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2 bg-card p-4 sm:p-5">
              <div className="h-3.5 w-24 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-7 w-16 rounded bg-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-11 w-24 rounded-full bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
          <div className="h-11 w-full rounded-lg bg-muted motion-safe:animate-pulse sm:w-72" />
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3.5 sm:px-5">
            <div className="h-4 w-40 rounded bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-2">
                  <div className="h-4 w-44 rounded bg-muted motion-safe:animate-pulse" />
                  <div className="h-3.5 w-28 rounded bg-muted motion-safe:animate-pulse" />
                </div>
                <div className="h-6 w-16 rounded-full bg-muted motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
