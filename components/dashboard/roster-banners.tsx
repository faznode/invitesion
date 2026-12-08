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
const STATUS = 'rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700';

/** B-033: the guest list's notices after an import, its undo, a registration-link change or a decision. */
export function RosterBanners({ q, invitationId, undo }: { q: Query; invitationId: number; undo: (formData: FormData) => Promise<void> }) {
  const imported = count(q.imported);
  const skipped = count(q.skipped);
  const undone = count(q.undone);
  const kept = count(q.kept);
  const registration = { open: 'Registration is open.', rotate: 'The registration link was replaced; the old link no longer works.', close: 'Registration is closed.' }[q.registration ?? ''];
  return (
    <>
      {imported !== null && (
        <div role="status" className={`${STATUS} flex flex-wrap items-center gap-3`}>
          <span>
            {imported} guests imported{skipped && skipped !== '0' ? `, ${skipped} rows skipped` : ''}.
          </span>
          {q.batch && (
            <form action={undo}>
              <input type="hidden" name="invitationId" value={invitationId} />
              <input type="hidden" name="batchId" value={q.batch} />
              <button className="min-h-10 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                Undo this import
              </button>
            </form>
          )}
        </div>
      )}
      {undone !== null && (
        <p role="status" className={STATUS}>
          Import undone: {undone} guests removed
          {kept && kept !== '0' ? `, ${kept} guests kept because they were sent their invitation, opened it, answered, checked in or wrote a wish` : ''}.
        </p>
      )}
      {registration && (
        <p role="status" className={STATUS}>
          {registration}
        </p>
      )}
      {q.approved && (
        <p role="status" className={STATUS}>
          Request approved; the guest is on the list.
        </p>
      )}
      {q.rejected && (
        <p role="status" className={STATUS}>
          Request rejected, and its data deleted.
        </p>
      )}
    </>
  );
}
