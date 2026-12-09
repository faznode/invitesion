export default function InvitationLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4 p-4 lg:p-8">
      <span className="sr-only">Loading the invitation page…</span>
      <div aria-hidden="true" className="h-8 w-56 max-w-full rounded-md bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-4 w-80 max-w-full rounded bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-2">
        <div className="h-40 rounded-xl bg-muted motion-safe:animate-pulse" />
        <div className="h-40 rounded-xl bg-muted motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
