import { randomUUID } from 'node:crypto';
import { Pencil } from 'lucide-react';
import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import {
  GIFT_KINDS,
  GIFT_KIND_LABEL,
  GIFT_NOTE_MAX,
  GIVER_MAX,
  rupiah,
  sideTotals,
  wib,
  type FamilySide,
  type GiftLogRow,
  type GuestLogRow,
} from '@/lib/invitation/host-logs';
import { deleteGiftAction, recordGiftAction, updateGiftAction } from './actions';

const FIELD =
  'h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

const SECONDARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/** I-04 (D-059): whether this invitation has two families (a wedding), their labels and the couple's order. */
export type GiftSides = { applies: boolean; labels: Record<FamilySide, string>; order: FamilySide[] };

function SideSelect({ sides, defaultValue, compact = false }: { sides: GiftSides; defaultValue: FamilySide | null; compact?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-foreground">
        Family side{compact ? '' : ' (optional)'}
      </span>
      <select name="side" defaultValue={defaultValue ?? ''} className={FIELD}>
        <option value="">Not set</option>
        {sides.order.map((side) => (
          <option key={side} value={side}>
            {sides.labels[side]}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * G-045 (D-058): the private gift log. Each render of the form carries a fresh one-time key, so a double tap or a
 * resend of one submission records one entry. I-04 (D-059): on a wedding each entry can be attributed to either family,
 * with a total per family; entries recorded before stay unattributed until the owner chooses.
 */
export function GiftsSection({ invitationId, gifts, guests, sides }: { invitationId: number; gifts: GiftLogRow[]; guests: GuestLogRow[]; sides: GiftSides }) {
  const showSides = sides.applies || gifts.some((gift) => gift.side !== null);
  return (
    <DashboardSurface as="section" id="gifts" aria-labelledby="gifts-title" className="flex scroll-mt-6 flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="gifts-title" className="text-base font-semibold text-foreground">
          Gift records
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Log envelopes, presents, and transfers you receive. Amounts are optional, and only you can see this list.
          {sides.applies ? ' Pick a family side when the gift is for the bride’s or groom’s family.' : ''}
        </p>
      </div>

      {showSides && gifts.length > 0 && (
        <dl
          aria-label="Gifts by family side"
          className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"
        >
          {sideTotals(gifts, sides.order).map((total) => (
            <div key={total.side ?? 'none'} className="flex min-w-0 flex-col gap-1 bg-card p-3.5">
              <dt className="text-xs font-medium text-muted-foreground">
                {total.side ? sides.labels[total.side] : 'Not set'}
              </dt>
              <dd className="text-sm font-semibold text-foreground tabular-nums">
                {total.gifts} {total.gifts === 1 ? 'record' : 'records'}
              </dd>
              {total.noted > 0 && (
                <dd className="text-xs font-medium text-muted-foreground tabular-nums">{rupiah(total.amount)}</dd>
              )}
            </div>
          ))}
        </dl>
      )}

      <form action={recordGiftAction} className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="requestKey" value={randomUUID()} />
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">From a guest</span>
          <select name="guestId" defaultValue="" className={FIELD}>
            <option value="">Not on the guest list</option>
            {guests.map((guest) => (
              <option key={guest.guestId} value={guest.guestId}>
                {guest.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Giver name</span>
          <input
            name="giverName"
            maxLength={GIVER_MAX}
            placeholder="Required if not on the guest list"
            autoComplete="off"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Kind</span>
          <select name="kind" defaultValue="envelope" className={FIELD}>
            {GIFT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {GIFT_KIND_LABEL[kind]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Amount (Rp, optional)</span>
          <input
            name="amount"
            inputMode="numeric"
            placeholder="e.g. 500.000"
            autoComplete="off"
            className={`${FIELD} tabular-nums`}
          />
        </label>
        {sides.applies && <SideSelect sides={sides} defaultValue={null} />}
        <label className={`flex flex-col gap-1.5 ${sides.applies ? '' : 'sm:col-span-2'}`}>
          <span className="text-xs font-semibold text-foreground">Note (optional)</span>
          <input
            name="note"
            maxLength={GIFT_NOTE_MAX}
            placeholder="e.g. dinner set, handed over through Budi"
            autoComplete="off"
            className={FIELD}
          />
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className={PRIMARY_BUTTON}>
            Log gift
          </button>
        </div>
      </form>

      {gifts.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {gifts.map((gift) => (
            <li
              key={gift.id}
              className="flex flex-col gap-2.5 p-4 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                  {gift.giverName}
                </span>
                <DashboardStatusBadge tone="neutral">{GIFT_KIND_LABEL[gift.kind]}</DashboardStatusBadge>
                {showSides && (
                  <DashboardStatusBadge
                    tone={gift.side ? 'accent' : 'neutral'}
                    className={gift.side ? '' : 'border-dashed bg-transparent'}
                  >
                    {gift.side ? sides.labels[gift.side] : 'Side not set'}
                  </DashboardStatusBadge>
                )}
                <span className="text-sm font-semibold text-foreground tabular-nums">{rupiah(gift.amount)}</span>
                <time dateTime={gift.receivedAt.toISOString()} className="text-xs text-muted-foreground tabular-nums">
                  {wib(gift.receivedAt)} WIB
                </time>
              </div>
              {gift.note && (
                <p dir="auto" className="text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
                  {gift.note}
                </p>
              )}
              <details className="group">
                <summary className="inline-flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
                  <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Edit<span className="sr-only">: gift from {gift.giverName}</span>
                </summary>
                <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-muted/35 p-3.5 sm:flex-row sm:items-end">
                  <form
                    action={updateGiftAction}
                    className={`grid flex-1 gap-2.5 ${sides.applies ? 'sm:grid-cols-2 lg:grid-cols-5' : 'sm:grid-cols-4'}`}
                  >
                    <input type="hidden" name="invitationId" value={invitationId} />
                    <input type="hidden" name="giftId" value={gift.id} />
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-foreground">Giver</span>
                      <input name="giverName" required maxLength={GIVER_MAX} defaultValue={gift.giverName} className={FIELD} />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-foreground">Kind</span>
                      <select name="kind" defaultValue={gift.kind} className={FIELD}>
                        {GIFT_KINDS.map((kind) => (
                          <option key={kind} value={kind}>
                            {GIFT_KIND_LABEL[kind]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-foreground">Amount (Rp)</span>
                      <input
                        name="amount"
                        inputMode="numeric"
                        defaultValue={gift.amount ?? ''}
                        className={`${FIELD} tabular-nums`}
                      />
                    </label>
                    {sides.applies && <SideSelect sides={sides} defaultValue={gift.side} compact />}
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-foreground">Note</span>
                      <input name="note" maxLength={GIFT_NOTE_MAX} defaultValue={gift.note ?? ''} className={FIELD} />
                    </label>
                    <div className={sides.applies ? 'sm:col-span-2 lg:col-span-5' : 'sm:col-span-4'}>
                      <button type="submit" className={SECONDARY_BUTTON}>
                        Save changes
                      </button>
                    </div>
                  </form>
                  <ConfirmActionForm
                    action={deleteGiftAction}
                    fields={{ invitationId, giftId: gift.id }}
                    triggerLabel="Delete"
                    confirmLabel="Confirm delete"
                    srContext={`gift from ${gift.giverName}`}
                    tone="destructive"
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <DashboardEmptyState
          title="No gift records yet"
          description="Use the form above to log your first envelope, present, or transfer."
        />
      )}
    </DashboardSurface>
  );
}
