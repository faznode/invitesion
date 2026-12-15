import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import { DashboardStatusBadge } from '@/components/dashboard/dashboard-primitives';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { formatReceiptNumber, parseReceiptNumber, railLabel, receiptItem } from '@/lib/payment/receipt-format';
import { getOwnerReceipt } from '@/lib/payment/receipts';
import { PrintButton } from './print-button';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ number: string }> };

// AR-74: the page answers not found while RECEIPTS is off, and then it names no title either.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const number = parseReceiptNumber((await params).number);
  return metadataBehindFlag('RECEIPTS', {
    title: number === null ? 'Receipt' : `Receipt ${formatReceiptNumber(number)}`,
    robots: { index: false, follow: false },
  });
}

/**
 * G-050: one receipt, printable (the print dialog also saves a PDF). Only its owner reads it: any other account, a number
 * never issued and the flag off all get the same 404. Everything shown is the receipt row, which the jobs runner copied
 * from the order and its payment when it issued it: no name, e-mail, invitation title or guest data.
 */
export default async function ReceiptPage({ params }: Params) {
  if (!isFlagOn('RECEIPTS')) notFound();
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const number = parseReceiptNumber((await params).number);
  if (number === null) notFound();
  const receipt = await getOwnerReceipt(user.id, number);
  if (!receipt) notFound();

  const currency = isCurrency(receipt.currency) ? receipt.currency : 'IDR';
  const amount = formatMoney(money(receipt.amount, currency), 'en');
  const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
  const printed = formatReceiptNumber(receipt.number);

  const fields: Array<{ label: string; value: string; mono?: boolean; tabular?: boolean; badge?: boolean }> = [
    { label: 'Status', value: 'Paid', badge: true },
    { label: 'Paid on', value: `${when.format(receipt.paidAt)} WIB`, tabular: true },
    { label: 'Order reference', value: receipt.reference, mono: true },
    { label: 'Method', value: railLabel(receipt.rail) },
  ];
  if (receipt.transactionId) {
    fields.push({ label: 'Transaction ID', value: receipt.transactionId, mono: true });
  }

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8 print:bg-paper print:p-0">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href="/dashboard/receipts"
            className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ChevronLeft
              className="h-4 w-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
              aria-hidden="true"
            />
            Receipts
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <DashboardCopyButton
              value={printed}
              label="Copy number"
              copiedLabel="Copied"
              ariaLabel={`Copy receipt number ${printed}`}
              statusText={`Copied receipt number ${printed}.`}
            />
            <PrintButton label="Print or save as PDF" />
          </div>
        </div>

        <article
          aria-labelledby="receipt-title"
          className="mt-4 rounded-xl border border-border bg-card p-6 sm:p-8 print:mt-0 print:rounded-none print:border-0 print:p-0"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <Wordmark href={null} size="sm" />
              <p className="mt-2 text-xs font-medium text-muted-foreground">Payment receipt</p>
            </div>
            <div className="text-left sm:text-right">
              <h1 id="receipt-title" className="font-mono text-xl font-semibold tabular-nums text-foreground sm:text-2xl">
                {printed}
              </h1>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                Issued {when.format(receipt.issuedAt)} WIB
              </p>
            </div>
          </header>

          <dl className="grid gap-x-6 gap-y-4 py-6 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.label} className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">{field.label}</dt>
                <dd
                  className={`mt-1 text-sm text-foreground ${field.mono ? 'break-all font-mono' : ''} ${
                    field.tabular ? 'tabular-nums' : ''
                  }`}
                >
                  {field.badge ? <DashboardStatusBadge tone="yes">{field.value}</DashboardStatusBadge> : field.value}
                </dd>
              </div>
            ))}
          </dl>

          <table className="w-full border-t border-border text-sm">
            <caption className="sr-only">What was paid</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="py-3 font-medium">
                  Description
                </th>
                <th scope="col" className="py-3 text-right font-medium">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-border">
                <td className="py-3 pr-4 text-foreground">{receiptItem(receipt.tier)}</td>
                <td className="py-3 text-right tabular-nums text-foreground">{amount}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <th scope="row" className="py-3 text-left font-semibold text-foreground">
                  Total
                </th>
                <td className="py-3 text-right text-base font-semibold tabular-nums text-foreground">{amount}</td>
              </tr>
            </tfoot>
          </table>

          <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-muted-foreground text-pretty">
            This receipt is made from the payment record of the order above. It is not a tax invoice.
          </p>
        </article>
      </div>
    </section>
  );
}
