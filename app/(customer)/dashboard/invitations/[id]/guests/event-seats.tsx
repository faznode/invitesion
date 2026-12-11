import type { EventStanding } from '@/lib/invitation/rsvp-standing';

const seatsWord = (n: number) => (n === 1 ? '1 seat' : `${n} seats`);

/**
 * Step E.4, slice 4: the host's view of every event with a seat limit: the seats taken, what is left or over, and the
 * parties waiting in the order they joined. Nothing is drawn for an invitation whose events store no limit.
 */
export function SeatsPanel({ standings }: { standings: EventStanding[] }) {
  if (standings.length === 0) return null;
  const anyWaiting = standings.some((standing) => standing.waiting.length > 0);
  return (
    <section aria-labelledby="event-seats-heading" className="rounded-xl border bg-white p-5">
      <h2 id="event-seats-heading" className="font-bold text-slate-900">Seats and waiting lists</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        {anyWaiting
          ? 'To seat a waiting party, record its answer for the event in the guest list below. An answer you record is not held to the limit, and it ends the wait.'
          : 'Seats are counted from the replies that say yes. An answer you record yourself is not held to the limit.'}
      </p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {standings.map((standing) => (
          <li key={standing.id} className="rounded-lg border border-slate-200 p-4">
            <h3 className="font-semibold text-slate-900">{standing.title}</h3>
            <p className="mt-1 text-sm text-slate-700">
              {standing.seatsTaken} of {seatsWord(standing.capacity)} taken
              <span className="text-slate-500">
                {' · '}
                {standing.seatsOver > 0 ? `${seatsWord(standing.seatsOver)} over the limit` : `${seatsWord(standing.seatsLeft)} left`}
              </span>
            </p>
            {standing.waiting.length > 0 ? (
              <>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Waiting, in the order they joined</p>
                <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-800">
                  {standing.waiting.map((party) => (
                    <li key={party.guestId}>
                      {party.name}
                      <span className="text-slate-500">{` · party of ${party.party}`}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                {standing.whenFull === 'queue' ? 'Nobody is waiting.' : 'No waiting list: once the seats are taken, a reply that does not fit is refused.'}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
