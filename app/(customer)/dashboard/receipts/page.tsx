import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Clock3, ReceiptText } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import {
  DashboardEmptyState,
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { formatReceiptNumber, railLabel, receiptItem } from '@/lib/payment/receipt-format';
import { listOwnerReceipts } from '@/lib/payment/receipts';
import { requestReceiptAction } from './actions';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while RECEIPTS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('RECEIPTS', { title: 'Receipts', robots: { index: false, follow: false } });
}

type Search = { requested?: string; error?: string };

function notice(q: Search): { tone: 'yes' | 'no'; text: string } | null {
  if (q.requested === 'queued') {
    return { tone: 'yes', text: 'Request received. Your receipt will be ready in a few minutes.' };
  }
  if (q.requested === 'issued') return { tone: 'yes', text: 'This receipt is already ready to view.' };
  if (q.error === 'not_found') return { tone: 'no', text: 'We could not find that payment.' };
  return null;
}

/**
 * G-050: the owner's receipts, one row per paid order (newest first). A new payment's receipt is issued by the jobs
 * runner; an earlier payment shows a request button (the backlog's "earlier payments on request").
 */
export default async function ReceiptsPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!isFlagOn('RECEIPTS')) notFound();
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const message = notice(await searchParams);
  const rows = await listOwnerReceipts(user.id);
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
  const issuedCount = rows.filter((row) => row.state === 'issued' && row.number !== null).length;
  const preparingCount = rows.filter((row) => row.state === 'preparing').length;

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          title="Receipts"
          description="Every paid order gets a receipt from its payment record. Need one for an older payment? Request it below."
        />

        {message && <DashboardNotice tone={message.tone}>{message.text}</DashboardNotice>}

        {rows.length > 0 && (
          <DashboardMetricStrip
            items={[
              { label: 'Paid orders', value: rows.length },
              { label: 'Ready to view', value: issuedCount },
              { label: 'Being prepared', value: preparingCount },
            ]}
          />
        )}

        {rows.length === 0 ? (
          <DashboardEmptyState
            title="No paid orders yet"
            description="Receipts appear here automatically once you pay to publish an invitation."
            action={
              <Link
                href="/dashboard/invitations"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                View invitations
              </Link>
            }
          />
        ) : (
          <DashboardSurface as="section" aria-labelledby="receipts-list-heading" className="overflow-hidden">
            <h2 id="receipts-list-heading" className="sr-only">
              Payment receipts
            </h2>
            <ul className="divide-y divide-border">
              {rows.map((row) => {
                const currency = isCurrency(row.currency) ? row.currency : 'IDR';
                const formattedAmount = formatMoney(money(row.amount, currency), 'en');
                return (
                  <li
                    key={row.orderId}
                    className="flex flex-col gap-4 p-4 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-5 motion-reduce:transition-none"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{receiptItem(row.tier)}</p>
                        {row.state === 'issued' && row.number !== null ? (
                          <DashboardStatusBadge tone="yes">Issued</DashboardStatusBadge>
                        ) : row.state === 'preparing' ? (
                          <DashboardStatusBadge tone="maybe">
                            <Clock3 className="mr-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Being prepared
                          </DashboardStatusBadge>
                        ) : (
                          <DashboardStatusBadge tone="neutral">On request</DashboardStatusBadge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                        <span className="font-semibold tabular-nums text-foreground">{formattedAmount}</span>
                        <span className="text-muted-foreground">{railLabel(row.rail)}</span>
                        {row.paidAt && (
                          <time dateTime={row.paidAt.toISOString()} className="tabular-nums text-muted-foreground">
                            {date.format(row.paidAt)}
                          </time>
                        )}
                      </div>

                      <p className="truncate font-mono text-xs text-muted-foreground">{row.reference}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <DashboardCopyButton
                        value={row.reference}
                        label="Copy ref"
                        copiedLabel="Copied"
                        ariaLabel={`Copy order reference ${row.reference}`}
                        statusText={`Copied order reference ${row.reference}.`}
                        variant="ghost"
                      />
                      {row.state === 'issued' && row.number !== null ? (
                        <Link
                          href={`/dashboard/receipts/${row.number}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                        >
                          <ReceiptText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <span>
                            View <span className="font-mono tabular-nums">{formatReceiptNumber(row.number)}</span>
                          </span>
                        </Link>
                      ) : row.state === 'preparing' ? (
                        <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-maybe/30 bg-butter/55 px-3.5 text-sm font-medium text-maybe">
                          <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Being prepared
                        </span>
                      ) : (
                        <form action={requestReceiptAction}>
                          <input type="hidden" name="orderId" value={row.orderId} />
                          <button
                            type="submit"
                            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                          >
                            Request receipt
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </DashboardSurface>
        )}
      </div>
    </section>
  );
}
