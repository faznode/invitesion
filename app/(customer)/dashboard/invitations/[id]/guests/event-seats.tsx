import type { EventStanding, UnlistedWaiting, WaitingParty } from '@/lib/invitation/rsvp-standing';

const seatsWord = (n: number) => (n === 1 ? '1 seat' : `${n} seats`);
const partiesWord = (n: number) => (n === 1 ? '1 party waits' : `${n} parties wait`);

function WaitingList({ parties }: { parties: WaitingParty[] }) {
  return (
    <>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Waiting, in the order they joined</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-800">
        {parties.map((party) => (
          <li key={party.guestId}>
            {party.name}
            <span className="text-slate-500">{` · party of ${party.party}`}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

/**
 * Step E.4, slice 4: the host's view of every event with a seat limit: the seats taken, what is left or over, and the
 * parties waiting in the order they joined. Nothing is drawn for an invitation whose events store no limit and that
 * nobody waits for.
 *
 * D-138: a party that waits for an event without a limit, or for one the schedule no longer has, is listed too
 * (`unlisted`), because a capacity edit never changes who waits. Free seats beside a waiting list are named: nobody
 * moves up by itself.
 */
export function SeatsPanel({ standings, unlisted }: { standings: EventStanding[]; unlisted: UnlistedWaiting[] }) {
  if (standings.length === 0 && unlisted.length === 0) return null;
  const anyWaiting = unlisted.length > 0 || standings.some((standing) => standing.waiting.length > 0);
  return (
    <section aria-labelledby="event-seats-heading" className="rounded-xl border bg-white p-5">
      <h2 id="event-seats-heading" className="font-bold text-slate-900">Seats and waiting lists</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        {anyWaiting
          ? 'To seat a waiting party, record its answer for the event in the guest list below. An answer you record is not held to the limit, and it ends the wait.'
          : 'Seats are counted from the replies that say yes. An answer you record yourself is not held to the limit.'}
      </p>
      {standings.length > 0 && (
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
                  <WaitingList parties={standing.waiting} />
                  {standing.seatsLeft > 0 && (
                    <p data-seats-free-while-waiting className="mt-3 rounded-md bg-amber-50 p-2 text-sm leading-relaxed text-amber-900">
                      {seatsWord(standing.seatsLeft)} free and {partiesWord(standing.waiting.length)}. Nobody moves up by itself: record a party&apos;s answer below to seat it.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  {standing.whenFull === 'queue' ? 'Nobody is waiting.' : 'No waiting list: once the seats are taken, a reply that does not fit is refused.'}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {unlisted.length > 0 && (
        <div data-waiting-without-limit className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h3 className="font-semibold text-amber-950">Still waiting, with no seat limit to wait for</h3>
          <p className="mt-1 text-sm leading-relaxed text-amber-900">
            These parties joined a waiting list while their event was full. The event has no seat limit now, or it is no longer on the schedule, so nothing will seat
            them by itself. Record each party&apos;s answer in the guest list below.
          </p>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {unlisted.map((event) => (
              <li key={event.eventId} className="rounded-lg border border-amber-200 bg-white p-4">
                <h4 className="font-semibold text-slate-900">{event.title ?? 'An event no longer on the schedule'}</h4>
                <p className="mt-1 text-sm text-slate-700">{event.title === null ? 'Removed from the schedule' : 'No seat limit'}</p>
                <WaitingList parties={event.waiting} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
