import { TicketPercent } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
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
  partner: 'The partner name has at most 64 characters: letters, digits, spaces and . , & @ _ \' -',
  duplicate: 'Another coupon already uses that code (retired coupons included).',
  notfound: 'The coupon was not found or is retired for good.',
};

const wib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });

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

function StatusBadge({ row }: { row: CouponListing }) {
  const [label, tone] = row.disabledAt
    ? ['Retired', 'bg-slate-100 text-slate-600']
    : row.active
      ? ['Active', 'bg-emerald-50 text-emerald-800']
      : ['Not active yet', 'bg-amber-50 text-amber-800'];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{label}</span>;
}

function Feedback({ feedback }: { feedback: Search }) {
  if (feedback.error) {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        {ERRORS[feedback.error] ?? 'The request could not be processed.'}
      </p>
    );
  }
  const message = feedback.created
    ? `Coupon ${feedback.created} was created inactive. Activate it when it is ready.`
    : feedback.activated
      ? 'Coupon activated.'
      : feedback.paused
        ? 'Coupon paused. Orders already created keep their amount.'
        : feedback.disabled
          ? 'Coupon retired for good. Its code cannot be used again.'
          : null;
  if (!message) return null;
  return (
    <p role="status" className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
      {message}
    </p>
  );
}

const field = 'mt-1.5 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500';
const label = 'text-sm font-medium text-slate-800';

function CreateForm() {
  return (
    <form action={createCouponAction} className="mt-6 rounded-xl border bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">Create a coupon</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        A new coupon always starts inactive. The discount is computed on the server from the package price; the customer only enters the code.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="code" className={label}>Code</label>
          <input id="code" name="code" required maxLength={32} autoComplete="off" spellCheck={false} className={`${field} font-mono uppercase`} />
        </div>
        <fieldset>
          <legend className={label}>Kind of discount</legend>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-800">
            <label className="flex items-center gap-2"><input type="radio" name="kind" value="percent" defaultChecked /> Persentase</label>
            <label className="flex items-center gap-2"><input type="radio" name="kind" value="fixed" /> Nominal</label>
          </div>
        </fieldset>
        <div>
          <label htmlFor="percent" className={label}>Percentage (1–99, for the percentage kind)</label>
          <input id="percent" name="percent" inputMode="numeric" className={field} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
          <div>
            <label htmlFor="amount" className={label}>Amount (for the fixed-amount kind)</label>
            <input id="amount" name="amount" inputMode="decimal" className={field} />
          </div>
          <div>
            <label htmlFor="currency" className={label}>Currency</label>
            <select id="currency" name="currency" defaultValue="IDR" className={field}>
              <option value="IDR">IDR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="tier" className={label}>Package</label>
          <select id="tier" name="tier" defaultValue="" className={field}>
            <option value="">All packages</option>
            <option value="standard">Standard</option>
            <option value="premium">Premium</option>
          </select>
        </div>
        <div>
          <label htmlFor="maxRedemptions" className={label}>Redemption quota (empty = no limit)</label>
          <input id="maxRedemptions" name="maxRedemptions" inputMode="numeric" className={field} />
        </div>
        <div>
          <label htmlFor="startsAt" className={label}>Valid from (WIB, optional)</label>
          <input id="startsAt" name="startsAt" type="datetime-local" className={field} />
        </div>
        <div>
          <label htmlFor="endsAt" className={label}>Ends (WIB, optional)</label>
          <input id="endsAt" name="endsAt" type="datetime-local" className={field} />
        </div>
        <div>
          <label htmlFor="perCustomer" className={label}>Limit per customer</label>
          <input id="perCustomer" name="perCustomer" inputMode="numeric" defaultValue="1" className={field} />
        </div>
        <div>
          <label htmlFor="partner" className={label}>Affiliate partner (optional)</label>
          <input id="partner" name="partner" maxLength={64} autoComplete="off" aria-describedby="partnerHelp" className={field} />
          <p id="partnerHelp" className="mt-1.5 text-xs leading-5 text-slate-600">
            Shown in the console only, to record the use of a partner code. The commission and its payment are handled outside the system.
          </p>
        </div>
        <label className="flex items-start gap-2 self-end text-sm text-slate-800">
          <input type="checkbox" name="stackable" className="mt-1" />
          <span>May be combined with other coupons that may be combined</span>
        </label>
      </div>
      <button type="submit" className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700">
        Create the coupon (inactive)
      </button>
    </form>
  );
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<Search> }) {
  assertAuthorizedAdmin(await getUser());
  const feedback = await searchParams;
  const rows = await listCouponsWithUsage();
  const enabled = isFlagOn('COUPONS');

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-medium text-brand-700">Transactions</p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
          <TicketPercent className="h-6 w-6 text-brand-700" aria-hidden />
          Coupons
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          A redemption counts while its order is paid, or is still pending and inside its payment deadline. An order that
          failed or expired returns its quota. Manual QRIS has no payment deadline: its order holds the quota
          until it is marked as paid or closed without payment on the Orders page.
        </p>
        <p className={`mt-3 inline-flex rounded-lg px-3 py-2 text-sm ${enabled ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
          {enabled
            ? 'The coupon field is shown on the checkout page (FLAG_COUPONS on).'
            : 'The coupon field is not shown on the checkout page yet (FLAG_COUPONS off). Coupons can be prepared ahead.'}
        </p>

        <Feedback feedback={feedback} />
        <CreateForm />

        <div className="mt-6 overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full min-w-[60rem] text-left text-sm">
            <caption className="sr-only">List of coupons</caption>
            <thead className="border-b bg-slate-50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Code</th>
                <th scope="col" className="px-5 py-3 font-medium">Discount</th>
                <th scope="col" className="px-5 py-3 font-medium">Valid</th>
                <th scope="col" className="px-5 py-3 font-medium">Redemptions</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
                <th scope="col" className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-muted-foreground">No coupons yet.</td>
                </tr>
              )}
              {rows.map((row) => (
                <tr key={row.id} className="align-top hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <span className="font-mono text-xs font-semibold">{row.code}</span>
                    {row.partner && <span className="block text-xs text-muted-foreground">Partner: {row.partner}</span>}
                  </td>
                  <td className="px-5 py-4">
                    {discountLabel(row)}
                    <span className="block text-xs text-muted-foreground">
                      {row.tier ? `Package ${row.tier}` : 'All packages'}
                      {row.stackable ? ' · combinable' : ''}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">{windowLabel(row)}</td>
                  <td className="px-5 py-4">
                    {row.live}
                    {row.maxRedemptions !== null ? ` / ${row.maxRedemptions}` : ''} terpakai
                    <span className="block text-xs text-muted-foreground">
                      {row.paid} paid · at most {row.perCustomer} per customer
                    </span>
                    {paidRevenueLabel(row) && <span className="block text-xs text-muted-foreground">{paidRevenueLabel(row)}</span>}
                  </td>
                  <td className="px-5 py-4"><StatusBadge row={row} /></td>
                  <td className="px-5 py-4">
                    {row.disabledAt ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <form action={setCouponActiveAction}>
                          <input type="hidden" name="id" value={row.id} />
                          {!row.active && <input type="hidden" name="active" value="on" />}
                          <button type="submit" className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                            {row.active ? 'Pause' : 'Activate'}
                          </button>
                        </form>
                        <form action={disableCouponAction}>
                          <input type="hidden" name="id" value={row.id} />
                          <button type="submit" aria-label={`Retire coupon ${row.code} for good`} className="min-h-9 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-50">
                            Retire for good
                          </button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
