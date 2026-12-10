import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Wordmark } from '@/components/brand/wordmark';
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

  const fields: Array<[string, string, boolean]> = [
    ['Status', 'Paid', false],
    ['Paid on', `${when.format(receipt.paidAt)} WIB`, false],
    ['Order reference', receipt.reference, true],
    ['Method', railLabel(receipt.rail), false],
  ];
  if (receipt.transactionId) fields.push(['Transaction ID', receipt.transactionId, true]);

  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/dashboard/receipts" className="text-sm font-semibold text-slate-600 hover:text-brand-700">
            ← Receipts
          </Link>
          <PrintButton label={'Print or save as PDF'} />
        </div>

        <article
          aria-labelledby="receipt-title"
          className="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 print:mt-0 print:rounded-none print:border-0 print:p-0 print:shadow-none"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <Wordmark href={null} size="sm" />
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payment receipt
              </p>
            </div>
            <div className="text-right">
              <h1 id="receipt-title" className="font-mono text-lg font-bold text-slate-900">
                {printed}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Issued {when.format(receipt.issuedAt)} WIB
              </p>
            </div>
          </header>

          <dl className="grid gap-x-6 gap-y-4 py-6 sm:grid-cols-2">
            {fields.map(([label, value, mono]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className={`mt-1 text-sm text-slate-900 ${mono ? 'break-all font-mono' : ''}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <table className="w-full border-t border-slate-200 text-sm">
            <caption className="sr-only">What was paid</caption>
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th scope="col" className="py-3 font-medium">Description</th>
                <th scope="col" className="py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-slate-100">
                <td className="py-3 pr-4 text-slate-900">{receiptItem(receipt.tier)}</td>
                <td className="py-3 text-right text-slate-900">{amount}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <th scope="row" className="py-3 text-left font-semibold text-slate-900">Total</th>
                <td className="py-3 text-right text-base font-bold text-slate-900">{amount}</td>
              </tr>
            </tfoot>
          </table>

          <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500 text-pretty">
            This receipt is made from the payment record of the order above. It is not a tax invoice.
          </p>
        </article>
      </div>
    </section>
  );
}
