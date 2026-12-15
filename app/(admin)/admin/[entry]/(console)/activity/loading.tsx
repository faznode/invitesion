export default function ActivityPageSkeleton() {
  return (
    <section className="p-4 lg:p-8" role="status" aria-label="Loading activity">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="space-y-2">
          <div className="h-7 w-32 animate-pulse rounded-md bg-mist-2 motion-reduce:animate-none" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded-md bg-mist-2 motion-reduce:animate-none" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="h-11 w-28 animate-pulse rounded-full bg-mist-2 motion-reduce:animate-none" />
          ))}
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3 sm:px-5">
            <div className="h-4 w-24 animate-pulse rounded bg-mist-2 motion-reduce:animate-none" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
                <div className="h-3.5 w-10 shrink-0 animate-pulse rounded bg-mist-2 motion-reduce:animate-none" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="h-4 w-44 max-w-full animate-pulse rounded bg-mist-2 motion-reduce:animate-none" />
                  <div className="h-3 w-32 max-w-full animate-pulse rounded bg-mist-2 motion-reduce:animate-none" />
                </div>
                <div className="h-6 w-24 shrink-0 animate-pulse rounded-full bg-mist-2 motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">Loading activity...</span>
      </div>
    </section>
  );
}
