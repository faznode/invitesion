import { ConsoleCopyButton } from '@/components/admin/console-copy-button';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleKpiItem,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';
import { isFlagOn } from '@/lib/flags';
import { listCouponsWithUsage, type CouponListing } from '@/lib/payment/coupon-admin';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { createCouponAction, disableCouponAction, setCouponActiveAction } from './actions';

export const dynamic = 'force-dynamic';

type Search = { created?: string; activated?: string; paused?: string; disabled?: string; error?: string };

const ERRORS: Record<string, string> = {
  code: 'The code must be 3–32 characters: letters, digits or hyphens.',
  kind: 'Choose the kind of discount.',
  percent: 'The percentage must be a whole number from 1 to 99.',
  amount: 'The amount is not valid (rupiah without decimals; dollars with at most two decimals).',
  currency: 'Choose the currency of a fixed-amount discount.',
  tier: 'The package is not known.',
  window: 'The period is not valid: it must start before it ends.',
  max: 'The quota must be a whole number of 1 or more, or left empty.',
  per_customer: 'The limit per customer must be a whole number of 1 or more.',
  partner: "The partner name has at most 64 characters: letters, digits, spaces and . , & @ _ ' -",
  duplicate: 'Another coupon already uses that code (retired coupons included).',
  notfound: 'The coupon was not found or is retired for good.',
};

const wib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const tactileButton =
  'transition-[background-color,border-color,color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none';

function discountLabel(row: CouponListing): string {
  if (row.kind === 'percent') return `${row.percentOff}%`;
  const currency = row.currency && isCurrency(row.currency) ? row.currency : 'IDR';
  return formatMoney(money(row.amountOff ?? 0, currency), 'id');
}

function paidRevenueLabel(row: CouponListing): string | null {
  const parts = [
    row.paidIdr > 0 ? formatMoney(money(row.paidIdr, 'IDR'), 'id') : null,
    row.paidUsd > 0 ? formatMoney(money(row.paidUsd, 'USD'), 'id') : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? `${parts.join(' + ')} paid through this code` : null;
}

function windowLabel(row: CouponListing): string {
  if (!row.startsAt && !row.endsAt) return 'No time limit';
  const from = row.startsAt ? wib.format(row.startsAt) : '…';
  const to = row.endsAt ? wib.format(row.endsAt) : '…';
  return `${from} – ${to} WIB`;
}

function couponStatus(row: CouponListing): { label: string; tone: ConsoleStatusTone } {
  if (row.disabledAt) return { label: 'Retired', tone: 'neutral' };
  if (row.active) return { label: 'Active', tone: 'positive' };
  return { label: 'Not active yet', tone: 'caution' };
}

function Feedback({ feedback }: { feedback: Search }) {
  if (feedback.error) {
    return (
      <p role="alert" className="rounded-xl border border-no/30 bg-blush px-4 py-3 text-sm text-no">
        {ERRORS[feedback.error] ?? 'The request could not be processed.'}
      </p>
    );
  }
  const message = feedback.created
    ? `Coupon ${feedback.created} was created inactive. Activate it when you are ready.`
    : feedback.activated
      ? 'Coupon activated.'
      : feedback.paused
        ? 'Coupon paused. Orders already created keep their discounted amount.'
        : feedback.disabled
          ? 'Coupon retired for good. Its code cannot be reused.'
          : null;
  if (!message) return null;
  return (
    <p role="status" className="rounded-xl border border-yes/30 bg-mint px-4 py-3 text-sm text-foreground">
      {message}
    </p>
  );
}

const field = `mt-1.5 block min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 motion-reduce:transition-none ${focusRing}`;
const fieldLabel = 'text-sm font-medium text-foreground';

function CouponRowActions({ row }: { row: CouponListing }) {
  if (row.disabledAt) {
    return (
      <span className="text-xs text-muted-foreground" aria-label="No actions available">
        —
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <form action={setCouponActiveAction}>
        <input type="hidden" name="id" value={row.id} />
        {!row.active && <input type="hidden" name="active" value="on" />}
        <button
          type="submit"
          className={`inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-foreground/25 hover:bg-muted ${tactileButton} ${focusRing}`}
        >
          {row.active ? 'Pause' : 'Activate'}
        </button>
      </form>
      <form action={disableCouponAction}>
        <input type="hidden" name="id" value={row.id} />
        <button
          type="submit"
          aria-label={`Retire coupon ${row.code} for good`}
          className={`inline-flex min-h-11 items-center justify-center rounded-lg border border-no/30 bg-blush/50 px-3.5 text-xs font-semibold text-no hover:bg-blush ${tactileButton} ${focusRing}`}
        >
          Retire for good
        </button>
      </form>
    </div>
  );
}

function CreateForm() {
  return (
    <ConsoleSectionCard
      title="Create a coupon"
      subtitle="New coupons always start inactive. Discounts are calculated on the server from the package price; customers only type the code."
    >
      <form action={createCouponAction} className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="code" className={fieldLabel}>
              Code
            </label>
            <input
              id="code"
              name="code"
              required
              maxLength={32}
              autoComplete="off"
              spellCheck={false}
              placeholder="LAUNCH25"
              className={`${field} font-mono uppercase`}
            />
          </div>

          <fieldset>
            <legend className={fieldLabel}>Kind of discount</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <label
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 hover:bg-muted/50 motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring`}
              >
                <input type="radio" name="kind" value="percent" defaultChecked className="h-4 w-4 accent-primary" />
                <span>Percentage</span>
              </label>
              <label
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm text-foreground transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 hover:bg-muted/50 motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring`}
              >
                <input type="radio" name="kind" value="fixed" className="h-4 w-4 accent-primary" />
                <span>Fixed amount</span>
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="percent" className={fieldLabel}>
              Percentage (1–99, for percentage discounts)
            </label>
            <input id="percent" name="percent" inputMode="numeric" placeholder="15" className={`${field} tabular-nums`} />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
            <div>
              <label htmlFor="amount" className={fieldLabel}>
                Amount (for fixed discounts)
              </label>
              <input id="amount" name="amount" inputMode="decimal" placeholder="25000" className={`${field} tabular-nums`} />
            </div>
            <div>
              <label htmlFor="currency" className={fieldLabel}>
                Currency
              </label>
              <select id="currency" name="currency" defaultValue="IDR" className={field}>
                <option value="IDR">IDR</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tier" className={fieldLabel}>
              Package
            </label>
            <select id="tier" name="tier" defaultValue="" className={field}>
              <option value="">All packages</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </select>
          </div>

          <div>
            <label htmlFor="maxRedemptions" className={fieldLabel}>
              Redemption quota (leave blank for unlimited)
            </label>
            <input
              id="maxRedemptions"
              name="maxRedemptions"
              inputMode="numeric"
              placeholder="100"
              className={`${field} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="startsAt" className={fieldLabel}>
              Valid from (WIB, optional)
            </label>
            <input id="startsAt" name="startsAt" type="datetime-local" className={field} />
          </div>

          <div>
            <label htmlFor="endsAt" className={fieldLabel}>
              Ends (WIB, optional)
            </label>
            <input id="endsAt" name="endsAt" type="datetime-local" className={field} />
          </div>

          <div>
            <label htmlFor="perCustomer" className={fieldLabel}>
              Limit per customer
            </label>
            <input
              id="perCustomer"
              name="perCustomer"
              inputMode="numeric"
              defaultValue="1"
              className={`${field} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="partner" className={fieldLabel}>
              Affiliate partner (optional)
            </label>
            <input
              id="partner"
              name="partner"
              maxLength={64}
              autoComplete="off"
              aria-describedby="partnerHelp"
              className={field}
            />
            <p id="partnerHelp" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Shown in the console only to track partner code usage. Payouts are settled outside the app.
            </p>
          </div>

          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 self-end rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-foreground transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 hover:bg-muted/50 motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring sm:col-span-2 sm:w-fit">
            <input type="checkbox" name="stackable" className="h-4 w-4 shrink-0 accent-primary" />
            <span>Allow combining with other stackable coupons</span>
          </label>
        </div>

        <button
          type="submit"
          className={`mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 ${tactileButton} ${focusRing}`}
        >
          Create coupon (inactive)
        </button>
      </form>
    </ConsoleSectionCard>
  );
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<Search> }) {
  assertAuthorizedAdmin(await getUser());
  const feedback = await searchParams;
  const rows = await listCouponsWithUsage();
  const enabled = isFlagOn('COUPONS');

  const activeCount = rows.filter((row) => row.active && !row.disabledAt).length;
  const totalPaidRedemptions = rows.reduce((sum, row) => sum + row.paid, 0);
  const kpiItems: ConsoleKpiItem[] = [
    { label: 'Total coupons', value: rows.length },
    { label: 'Active now', value: activeCount },
    { label: 'Paid redemptions', value: totalPaidRedemptions },
  ];

  return (
    <section className="p-4 lg:p-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <ConsolePageHeader
          title="Coupons"
          description="Redemptions count while an order is paid or still inside its payment deadline. Manual QRIS orders hold their quota until marked paid or closed on the Orders page."
        />

        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground">
          <ConsoleStatusBadge tone={enabled ? 'positive' : 'caution'}>
            {enabled ? 'Checkout field on' : 'Checkout field off'}
          </ConsoleStatusBadge>
          <span className="text-muted-foreground">
            {enabled
              ? 'Customers can enter coupon codes at checkout (FLAG_COUPONS is on).'
              : 'The coupon box is hidden at checkout right now (FLAG_COUPONS is off). You can still prepare codes ahead.'}
          </span>
        </div>

        <ConsoleKpiStrip items={kpiItems} label="Coupon summary" />

        <Feedback feedback={feedback} />
        <CreateForm />

        <ConsoleSectionCard title="All coupons" count={rows.length}>
          {rows.length === 0 ? (
            <div className="p-4 sm:p-5">
              <ConsoleEmptyState message="No coupons yet. Use the form above to prepare your first code." />
            </div>
          ) : (
            <>
              {/* Stacked rows below 768px so all columns stay readable with zero horizontal overflow. */}
              <ul className="divide-y divide-border md:hidden">
                {rows.map((row) => {
                  const status = couponStatus(row);
                  const revenueNote = paidRevenueLabel(row);
                  return (
                    <li key={row.id} className="flex flex-col gap-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                            {row.code}
                          </p>
                          {row.partner && (
                            <p className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]" dir="auto">
                              Partner: {row.partner}
                            </p>
                          )}
                        </div>
                        <ConsoleStatusBadge tone={status.tone}>{status.label}</ConsoleStatusBadge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="block text-muted-foreground">Discount</span>
                          <span className="mt-0.5 block font-semibold text-foreground tabular-nums">
                            {discountLabel(row)}
                          </span>
                          <span className="block text-muted-foreground">
                            {row.tier ? `${row.tier} package` : 'All packages'}
                            {row.stackable ? ', combinable' : ''}
                          </span>
                        </div>
                        <div>
                          <span className="block text-muted-foreground">Redemptions</span>
                          <span className="mt-0.5 block font-semibold text-foreground tabular-nums">
                            {row.live}
                            {row.maxRedemptions !== null ? ` / ${row.maxRedemptions}` : ''} used
                          </span>
                          <span className="block text-muted-foreground tabular-nums">
                            {row.paid} paid, max {row.perCustomer} per customer
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground tabular-nums">{windowLabel(row)}</p>
                      {revenueNote && <p className="text-xs text-muted-foreground tabular-nums">{revenueNote}</p>}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <ConsoleCopyButton
                          value={row.code}
                          label="Copy code"
                          copiedLabel="Copied"
                          ariaLabel={`Copy coupon code ${row.code}`}
                        />
                        <CouponRowActions row={row} />
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Desktop hairline table (>=768px). */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">List of coupons</caption>
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Code
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Discount
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Valid
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Redemptions
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => {
                      const status = couponStatus(row);
                      const revenueNote = paidRevenueLabel(row);
                      return (
                        <tr
                          key={row.id}
                          className="align-top transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/50 motion-reduce:transition-none"
                        >
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-foreground">{row.code}</span>
                              <ConsoleCopyButton
                                value={row.code}
                                label="Copy"
                                copiedLabel="Copied"
                                ariaLabel={`Copy coupon code ${row.code}`}
                              />
                            </div>
                            {row.partner && (
                              <span
                                className="mt-1 block text-xs text-muted-foreground [overflow-wrap:anywhere]"
                                dir="auto"
                              >
                                Partner: {row.partner}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-medium text-foreground tabular-nums">{discountLabel(row)}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {row.tier ? `${row.tier} package` : 'All packages'}
                              {row.stackable ? ', combinable' : ''}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs text-muted-foreground tabular-nums">{windowLabel(row)}</td>
                          <td className="px-5 py-4 tabular-nums">
                            <span className="font-medium text-foreground">
                              {row.live}
                              {row.maxRedemptions !== null ? ` / ${row.maxRedemptions}` : ''} used
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {row.paid} paid, max {row.perCustomer} per customer
                            </span>
                            {revenueNote && <span className="block text-xs text-muted-foreground">{revenueNote}</span>}
                          </td>
                          <td className="px-5 py-4">
                            <ConsoleStatusBadge tone={status.tone}>{status.label}</ConsoleStatusBadge>
                          </td>
                          <td className="px-5 py-4">
                            <CouponRowActions row={row} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ConsoleSectionCard>
      </div>
    </section>
  );
}
