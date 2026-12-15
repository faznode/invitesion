import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { TABLE_CAPACITY_MAX, TABLE_NAME_MAX, type TableUse } from '@/lib/invitation/host-logs';
import { addTableAction, deleteTableAction, importPlanTablesAction, updateTableAction } from './actions';

const FIELD =
  'h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

const SECONDARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/**
 * G-045 (D-058): the owner's tables, each with its seated count against its capacity. `planPending` counts the tables
 * planned in the manage centre that the log does not hold yet; the copy action reads them from the stored invitation.
 */
export function TablesSection({ invitationId, tables, planPending }: { invitationId: number; tables: TableUse[]; planPending: number }) {
  return (
    <DashboardSurface as="section" id="tables" aria-labelledby="tables-title" className="flex scroll-mt-6 flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="tables-title" className="text-base font-semibold text-foreground">
          Tables
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Set up your tables first, then assign guests below. Leave capacity blank if a table has no seat limit.
        </p>
      </div>

      {planPending > 0 && (
        <form
          action={importPlanTablesAction}
          className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <input type="hidden" name="invitationId" value={invitationId} />
          <p className="flex-1 text-sm leading-6 text-foreground">
            <span className="font-semibold tabular-nums">{planPending}</span>{' '}
            {planPending === 1 ? 'table from your control center seating plan is' : 'tables from your control center seating plan are'} not in this list yet.
          </p>
          <button type="submit" className={SECONDARY_BUTTON}>
            Copy tables from plan
          </button>
        </form>
      )}

      <form action={addTableAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="hidden" name="invitationId" value={invitationId} />
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Table name</span>
          <input
            name="name"
            required
            maxLength={TABLE_NAME_MAX}
            placeholder="e.g. Table 1, VIP Family"
            autoComplete="off"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5 sm:w-36">
          <span className="text-xs font-semibold text-foreground">Capacity</span>
          <input
            name="capacity"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            placeholder={`1–${TABLE_CAPACITY_MAX}`}
            className={`${FIELD} tabular-nums`}
          />
        </label>
        <button type="submit" className={PRIMARY_BUTTON}>
          Add table
        </button>
      </form>

      {tables.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {tables.map((table) => (
            <li
              key={table.id}
              className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                  {table.name}
                </span>
                <DashboardStatusBadge tone={table.over ? 'no' : 'neutral'} className="tabular-nums">
                  {table.assigned}
                  {table.capacity === null
                    ? table.assigned === 1
                      ? ' guest'
                      : ' guests'
                    : ` / ${table.capacity} seats`}
                </DashboardStatusBadge>
                {table.over && <DashboardStatusBadge tone="no">Over capacity</DashboardStatusBadge>}
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <form action={updateTableAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="invitationId" value={invitationId} />
                  <input type="hidden" name="tableId" value={table.id} />
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">Name of table {table.name}</span>
                    <input
                      name="name"
                      required
                      maxLength={TABLE_NAME_MAX}
                      defaultValue={table.name}
                      className={`${FIELD} w-40`}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">Capacity of table {table.name}</span>
                    <input
                      name="capacity"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={3}
                      defaultValue={table.capacity ?? ''}
                      placeholder="—"
                      className={`${FIELD} w-20 tabular-nums`}
                    />
                  </label>
                  <button type="submit" className={SECONDARY_BUTTON}>
                    Save<span className="sr-only">: {table.name}</span>
                  </button>
                </form>
                <ConfirmActionForm
                  action={deleteTableAction}
                  fields={{ invitationId, tableId: table.id }}
                  triggerLabel="Delete"
                  confirmLabel="Confirm delete"
                  srContext={table.name}
                  tone="destructive"
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <DashboardEmptyState
          title="No tables yet"
          description="Add your first table above to start seating guests."
        />
      )}
    </DashboardSurface>
  );
}
