import { CheckCircle2 } from 'lucide-react';

type Query = {
  imported?: string;
  skipped?: string;
  batch?: string;
  undone?: string;
  kept?: string;
  registration?: string;
  approved?: string;
  rejected?: string;
};

const count = (value: string | undefined) => (value && /^\d+$/.test(value) ? Number(value).toLocaleString('en-US') : null);
const STATUS = 'flex flex-wrap items-center gap-2.5 rounded-lg border border-yes/25 bg-mint/45 px-3.5 py-3 text-sm text-yes';

/** B-033: the guest list's notices after an import, its undo, a registration-link change or a decision. */
export function RosterBanners({ q, invitationId, undo }: { q: Query; invitationId: number; undo: (formData: FormData) => Promise<void> }) {
  const imported = count(q.imported);
  const skipped = count(q.skipped);
  const undone = count(q.undone);
  const kept = count(q.kept);
  const registration = {
    open: 'Registration is open.',
    rotate: 'The registration link was replaced; the old link no longer works.',
    close: 'Registration is closed.',
  }[q.registration ?? ''];

  return (
    <>
      {imported !== null && (
        <div role="status" className={`${STATUS} justify-between`}>
          <span className="inline-flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {imported} guests imported{skipped && skipped !== '0' ? `, ${skipped} rows skipped` : ''}.
            </span>
          </span>
          {q.batch && (
            <form action={undo}>
              <input type="hidden" name="invitationId" value={invitationId} />
              <input type="hidden" name="batchId" value={q.batch} />
              <button className="inline-flex min-h-11 items-center rounded-lg border border-yes/30 bg-card px-3.5 text-xs font-semibold text-yes transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-mint/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
                Undo this import
              </button>
            </form>
          )}
        </div>
      )}
      {undone !== null && (
        <p role="status" className={STATUS}>
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            Import undone: {undone} guests removed
            {kept && kept !== '0' ? `, ${kept} guests kept because they were sent their invitation, opened it, answered, checked in or wrote a wish` : ''}.
          </span>
        </p>
      )}
      {registration && (
        <p role="status" className={STATUS}>
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{registration}</span>
        </p>
      )}
      {q.approved && (
        <p role="status" className={STATUS}>
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Request approved; the guest is on the list.</span>
        </p>
      )}
      {q.rejected && (
        <p role="status" className={STATUS}>
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Request rejected, and its data deleted.</span>
        </p>
      )}
    </>
  );
}
