import { CheckCircle2 } from 'lucide-react';
import {
  DashboardEmptyState,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { SEAT_MAX, wib, type GuestLogRow, type SeatingTable } from '@/lib/invitation/host-logs';
import { assignSeatAction, souvenirAction } from './actions';
import { GuestFilter } from './guest-filter';

const FIELD =
  'h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

const SECONDARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/** G-045 (D-058): each guest's table, seat and souvenir, one small form per change. */
export function GuestsSection({ invitationId, guests, tables, focus }: { invitationId: number; guests: GuestLogRow[]; tables: SeatingTable[]; focus: number | null }) {
  return (
    <DashboardSurface as="section" id="guests" aria-labelledby="guests-title" className="flex scroll-mt-6 flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="guests-title" className="text-base font-semibold text-foreground">
          Seats & souvenirs
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Pick a table and seat for each guest, then mark when their souvenir is handed over. The first handout time stays on record.
        </p>
      </div>

      {guests.length ? (
        <>
          <GuestFilter />
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
            {guests.map((guest) => (
              <li
                key={guest.guestId}
                data-guest-row=""
                data-name={guest.name.toLowerCase()}
                className={`flex flex-col gap-3 p-4 transition-colors duration-150 motion-reduce:transition-none xl:flex-row xl:items-center ${
                  focus === guest.guestId ? 'bg-butter/35' : 'hover:bg-muted/25'
                }`}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                    {guest.name}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    {guest.category && <DashboardStatusBadge tone="neutral">{guest.category}</DashboardStatusBadge>}
                    <span className="tabular-nums">
                      {guest.checkedInAt ? `Checked in ${wib(guest.checkedInAt)} WIB` : 'Not checked in'}
                    </span>
                  </div>
                </div>
                <form action={assignSeatAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="invitationId" value={invitationId} />
                  <input type="hidden" name="guestId" value={guest.guestId} />
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">Table for {guest.name}</span>
                    <select name="tableId" defaultValue={guest.tableId ?? ''} className={`${FIELD} w-44`}>
                      <option value="">No table yet</option>
                      {tables.map((table) => (
                        <option key={table.id} value={table.id}>
                          {table.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">Seat for {guest.name}</span>
                    <input
                      name="seat"
                      maxLength={SEAT_MAX}
                      defaultValue={guest.seat ?? ''}
                      placeholder="Seat"
                      autoComplete="off"
                      className={`${FIELD} w-24`}
                    />
                  </label>
                  <button type="submit" className={SECONDARY_BUTTON}>
                    Save<span className="sr-only">: seat for {guest.name}</span>
                  </button>
                </form>
                <form action={souvenirAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="invitationId" value={invitationId} />
                  <input type="hidden" name="guestId" value={guest.guestId} />
                  <input type="hidden" name="given" value={guest.souvenirAt ? '0' : '1'} />
                  {guest.souvenirAt && (
                    <DashboardStatusBadge tone="yes" className="gap-1 tabular-nums">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {wib(guest.souvenirAt).slice(11)} WIB
                    </DashboardStatusBadge>
                  )}
                  <button type="submit" className={guest.souvenirAt ? SECONDARY_BUTTON : PRIMARY_BUTTON}>
                    {guest.souvenirAt ? 'Undo souvenir' : 'Souvenir given'}
                    <span className="sr-only">: {guest.name}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <DashboardEmptyState
          title="No guests yet"
          description="Add guests to your guest list first, then return here to assign tables and track souvenirs."
        />
      )}
    </DashboardSurface>
  );
}
