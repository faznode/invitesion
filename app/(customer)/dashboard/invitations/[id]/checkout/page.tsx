import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { CheckCircle2, ChevronRight, Clock3, QrCode, RotateCw } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import {
  DashboardNotice,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { orders, templates } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { getLocale } from '@/lib/locale-server';
import { activationPrice } from '@/lib/pricing';
import { getVisitorCurrency } from '@/lib/pricing-server';
import { checkoutJourney } from '@/lib/payment/checkout-journey';
import { LEGAL_NOTICES, LEGAL_PRIVACY_PATH, LEGAL_TERMS_PATH } from '@/lib/marketing/legal-notices';
import { formatReceiptNumber } from '@/lib/payment/receipt-format';
import { ownerReceiptNumberForOrder } from '@/lib/payment/receipts';
import { OwnershipError, requireOwnedInvitation } from '@/lib/invitation/service';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { QrisProvider } from '@/lib/payment/qris-provider';
import { getProvider, railStatus } from '@/lib/payment/registry';
import { orderCouponLines } from '@/lib/payment/service';
import { isRailOpen, railForCurrency, type OrderStatus, type PaymentRail } from '@/lib/payment/types';
import { startCheckout } from './actions';
import { qrisChargeShown } from '@/lib/payment/activation-wording';
import { CheckoutProgress } from './checkout-progress';
import { couponNotice } from './coupon-notice';
import { OrderSummary } from './order-summary';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ref?: string; paid?: string; cancelled?: string; error?: string; reason?: string }>;
};

const ORDER_STATUS: Record<OrderStatus, { en: string; tone: DashboardTone }> = {
  PENDING: { en: 'Awaiting payment', tone: 'maybe' },
  PAID: { en: 'Paid', tone: 'yes' },
  FAILED: { en: 'Failed', tone: 'no' },
  EXPIRED: { en: 'Expired', tone: 'neutral' },
};

/**
 * Payment page for one invitation.
 *
 * Deliberately does not decide anything about payment state. `?paid=1` is only
 * where the provider sent the browser back — it is not evidence of payment, and
 * this page never treats it as such. The status shown is read from our own
 * `orders` row, which only a verified webhook or an operator confirmation can
 * move. A customer who reloads this URL with `?paid=1` gets whatever the database
 * says, which is the point. The activation panel (`checkoutJourney`) follows the
 * same rule: it is fed stored rows only.
 */
export default async function CheckoutPage({ params, searchParams }: Params) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const invitationId = Number((await params).id);
  if (!Number.isInteger(invitationId) || invitationId <= 0) notFound();

  let invitation;
  try {
    invitation = await requireOwnedInvitation(invitationId, user.id);
  } catch (error) {
    if (error instanceof OwnershipError) notFound();
    throw error;
  }

  const query = await searchParams;
  const locale = await getLocale();
  const en = locale === 'en';
  const checkoutPath = `/dashboard/invitations/${invitationId}/checkout`;

  // Ownership is enforced by user id as well as reference, so a guessed
  // reference cannot show someone else's order.
  const [order] = query.ref
    ? await db
        .select()
        .from(orders)
        .where(and(eq(orders.reference, query.ref), eq(orders.userId, user.id)))
        .limit(1)
    : await db
        .select()
        .from(orders)
        .where(and(eq(orders.invitationId, invitationId), eq(orders.userId, user.id)))
        .orderBy(desc(orders.createdAt))
        .limit(1);

  const [template] = invitation.templateId
    ? await db
        .select({ name: templates.name, thumbnail: templates.thumbnail, isPremium: templates.isPremium })
        .from(templates)
        .where(eq(templates.id, invitation.templateId))
        .limit(1)
    : [];

  const currency = order && isCurrency(order.currency) ? order.currency : 'IDR';
  const amount = order ? formatMoney(money(order.amount, currency), en ? 'en' : 'id') : null;

  // G-053: a coupon order shows its price, each coupon's discount and what it charges (all as recorded on the order).
  const couponsEnabled = isFlagOn('COUPONS');
  const couponLines = order && order.listAmount !== null ? await orderCouponLines(order.id) : [];
  const show = (value: number) => formatMoney(money(value, currency), en ? 'en' : 'id');

  // B-039: every render carries a fresh checkout key, so a double tap or a resubmitted page reaches one order. A failed
  // or expired attempt is over: the page offers a new one under a new key.
  const checkoutKey = randomUUID();
  const attemptOver = order?.status === 'FAILED' || order?.status === 'EXPIRED';

  // Before an order holds the amount, the quote comes from the same server-side price `startCheckout` charges (template
  // tier + the currency of the visitor's country: B.8, ADR-O26), so what the customer reads is what the order will say;
  // the action recomputes it anyway.
  const quoteCurrency = await getVisitorCurrency();
  const quote =
    invitation.status !== 'PUBLISHED' && (!order || attemptOver)
      ? formatMoney(activationPrice(template?.isPremium ?? false, quoteCurrency), en ? 'en' : 'id')
      : null;
  // The rail the customer pays on: an order's own while it stands, otherwise the one the quoted currency implies.
  const orderRail: PaymentRail | null = order?.rail === 'stripe' || order?.rail === 'qris' ? order.rail : null;
  const rail: PaymentRail = orderRail && !attemptOver ? orderRail : railForCurrency(quoteCurrency);
  // B.8: the launch switch. On a rail it keeps closed the page offers no payment and says why; no order is written.
  const railOpen = isRailOpen(rail);

  // G-050: a paid order links to its receipt once the jobs runner has issued it. The settlement itself usually publishes
  // the invitation, so the live state carries the link as well as the paid-but-not-live one.
  const receiptsEnabled = isFlagOn('RECEIPTS');
  const receiptNumber = receiptsEnabled && order?.status === 'PAID' ? await ownerReceiptNumberForOrder(user.id, order.id) : null;
  const receiptLink =
    receiptsEnabled && order?.status === 'PAID' ? (
      <Link
        href={receiptNumber !== null ? `/dashboard/receipts/${receiptNumber}` : '/dashboard/receipts'}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-yes/30 bg-card px-3.5 text-sm font-semibold text-yes transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-mint/35 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        {receiptNumber !== null
          ? `${'View receipt'} ${formatReceiptNumber(receiptNumber)}`
          : 'Receipt being prepared: see your receipts'}
      </Link>
    ) : null;

  const orderStatus = order ? (order.status as OrderStatus) : null;
  const journey = checkoutJourney({
    invitationStatus: invitation.status,
    publishedAt: invitation.publishedAt ?? null,
    order: order && orderStatus ? { status: orderStatus, rail: orderRail ?? rail, createdAt: order.createdAt, paidAt: order.paidAt, expiresAt: order.expiresAt } : null,
    receiptsEnabled,
    receiptNumber,
  });
  const templateLabel = template ? `${template.name}, ${template.isPremium ? 'Premium' : 'Standard'}` : null;

  // Rendered server-side into an SVG: no client-side QR library, and the raw
  // payload never has to reach the browser as data.
  let qrSvg: string | null = null;
  let qrisNote: string | null = null;
  // An acquirer that hosts its own payment page (Mayar) gives that page's address instead of a code to render here.
  let payUrl: string | null = null;
  // Such an acquirer has no page for this order yet (the order stores none: its answer was lost): the customer can ask
  // again under the order's own key, which opens or reads the page once and stores it.
  let payRetry = false;
  if (order?.status === 'PENDING' && order.rail === 'qris') {
    const status = railStatus('qris');
    if (status.available) {
      const provider = getProvider('qris');
      try {
        const handle = await provider.createCharge({
          reference: order.reference,
          price: money(order.amount, currency),
          description: `Invitation activation /${invitation.slug}`,
          customerEmail: user.email,
          successUrl: '',
          cancelUrl: '',
          // This page stores nothing, so the acquirer hands back what the order stores and may not open a new charge.
          // Since step M1 the order stores the provider's request and its page, so a view asks the provider nothing.
          resume: {
            providerPaymentId: order.providerPaymentId,
            providerRequestId: order.providerRequestId,
            checkoutUrl: order.providerCheckoutUrl,
            expiresAt: order.expiresAt,
            readOnly: true,
          },
        });
        if (handle.qrisPayload) {
          qrSvg = await QRCode.toString(handle.qrisPayload, { type: 'svg', margin: 1, width: 240 });
        } else if (handle.redirectUrl && new URL(handle.redirectUrl).protocol === 'https:') {
          payUrl = handle.redirectUrl;
        } else {
          payRetry = provider instanceof QrisProvider && provider.settlesAutomatically;
        }
        qrisNote = status.note ?? null;
      } catch (error) {
        // The acquirer refused this order's charge (for example its payment request is closed). An operator's matter:
        // the customer reads that payment is not open, and nothing was charged.
        console.error('[checkout] the QRIS charge of a waiting order could not be read', error);
        qrisNote = 'unavailable';
      }
    } else {
      qrisNote = status.reason;
    }
  }

  // Which of the three pay panels below this page shows for a waiting QRIS charge, so the activation panel beside it
  // describes that one (AR-57): a code here, the acquirer's page, or the retry.
  const qrisCharge = qrisChargeShown({ qrSvg, payUrl, payRetry });

  const pending = order?.status === 'PENDING' && invitation.status !== 'PUBLISHED';

  return (
    <section className="min-h-full bg-muted p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label={'Breadcrumb'} className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
          <Link
            href="/dashboard/invitations"
            className="inline-flex min-h-11 shrink-0 items-center rounded-md px-1 font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            My invitations
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Link
            href={`/dashboard/invitations/${invitationId}/manage`}
            className="inline-flex min-h-11 min-w-0 items-center truncate rounded-md px-1 font-mono text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            dir="auto"
          >
            /{invitation.slug}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span aria-current="page" className="inline-flex min-h-11 shrink-0 items-center px-1 font-semibold text-foreground">
            Activate
          </span>
        </nav>

        <h1 className="mt-2 min-w-0 text-balance text-xl font-semibold tracking-tight text-foreground [overflow-wrap:break-word] sm:text-2xl">
          Activate invitation
        </h1>
        <p className="mt-1 text-pretty text-sm leading-6 text-muted-foreground">
          Pay once, and your invitation link goes live for your guests.
        </p>

        <div className="mt-5 flex flex-col gap-3 empty:hidden">
          {query.error === 'rail' && (
            <DashboardNotice tone="no" role="alert">
              Payment is not available right now. Please contact support.
            </DashboardNotice>
          )}

          {query.error === 'changed' && (
            <DashboardNotice tone="maybe" role="alert">
              The price or theme changed since this page was opened. Nothing was charged; check the amount below and continue.
            </DashboardNotice>
          )}

          {query.error === 'coupon' && (
            <DashboardNotice tone="maybe" role="alert">
              {couponNotice(query.reason)}
            </DashboardNotice>
          )}

          {query.error === 'closed' && (
            <DashboardNotice tone="maybe" role="alert">
              That payment attempt has ended. Start a new one below.
            </DashboardNotice>
          )}

          {/* A return URL is where the provider sent the browser, never proof: these notices only explain the stored state. */}
          {query.cancelled === '1' && pending && (
            <DashboardNotice tone="neutral" role="status">
              You left the payment page, so nothing was charged. You can pick up where you left off below.
            </DashboardNotice>
          )}

          {query.paid === '1' && pending && (
            <DashboardNotice tone="maybe" role="status">
              {'Thanks! We’re waiting for the payment provider to confirm. This page shows “Paid” as soon as it does.'}
            </DashboardNotice>
          )}
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <aside className="lg:sticky lg:top-6 lg:order-2">
            <CheckoutProgress
              journey={journey}
              en={en}
              slug={invitation.slug}
              invitationId={invitationId}
              orderStatus={orderStatus}
              rail={rail}
              reference={order?.reference ?? null}
              expiresAt={order?.expiresAt ?? null}
              templateLabel={templateLabel}
              receiptLabel={receiptNumber !== null ? formatReceiptNumber(receiptNumber) : null}
              amountLabel={quote ?? amount}
              paymentOpen={railOpen && (!(order?.status === 'PENDING' && order.rail === 'qris') || qrSvg !== null || payUrl !== null)}
              qrisCharge={qrisCharge}
            />
          </aside>

          <div className="flex min-w-0 flex-col gap-4 lg:order-1">
            <OrderSummary
              en={en}
              slug={invitation.slug}
              templateName={template?.name ?? null}
              thumbnail={template?.thumbnail ?? null}
              premium={template?.isPremium ?? false}
              quote={quote}
              rail={rail}
              railOpen={railOpen}
              couponsEnabled={couponsEnabled}
            />

            {invitation.status === 'PUBLISHED' ? (
              <div className="rounded-xl border border-yes/25 bg-mint/45 p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-yes">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  This invitation is already live.
                </p>
                {receiptLink}
              </div>
            ) : (!order || attemptOver) && !railOpen ? (
              // B.8 (ADR-O26): the card rail is not open yet, so there is nothing to pay with and no order is written.
              <div className="rounded-xl border border-maybe/30 bg-butter/55 p-5 text-sm leading-6 text-maybe">
                <p className="flex items-start gap-2 font-semibold">
                  <Clock3 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  Card payment for customers outside Indonesia is not open yet.
                </p>
                <p className="mt-2">
                  Nothing was charged, and your draft is saved. The price above is what you pay once card payment opens.
                </p>
              </div>
            ) : !order || attemptOver ? (
              <form action={startCheckout} className="rounded-xl border border-border bg-card p-5">
                <input type="hidden" name="invitationId" value={invitationId} />
                <input type="hidden" name="checkoutKey" value={checkoutKey} />
                {attemptOver && (
                  <DashboardNotice tone="no" role="status" className="mb-4">
                    Your previous payment attempt ended without a payment.
                  </DashboardNotice>
                )}
                <p className="text-sm leading-6 text-muted-foreground">
                  {rail === 'qris'
                    ? 'Next you’ll get a QRIS code to scan. The amount is already in it.'
                    : 'Next you’ll pay by card on Stripe’s secure page.'}
                </p>
                {couponsEnabled && (
                  <div className="mt-4">
                    <label htmlFor="couponCodes" className="text-sm font-medium text-foreground">
                      Coupon code (optional)
                    </label>
                    <input
                      id="couponCodes"
                      name="couponCodes"
                      type="text"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={100}
                      aria-describedby="couponCodesHelp"
                      className="mt-1.5 block min-h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm uppercase text-foreground transition-[border-color] duration-150 placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                    />
                    <p id="couponCodesHelp" className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      The discount is checked on our side and shown with the amount before you pay.
                    </p>
                  </div>
                )}
                <button
                  type="submit"
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                >
                  {attemptOver ? 'Start a new payment' : 'Continue to payment'}
                </button>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  {LEGAL_NOTICES.checkoutPayment} By continuing, you agree to our{' '}
                  <Link href={LEGAL_TERMS_PATH} className="font-medium text-foreground underline underline-offset-4">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link href={LEGAL_PRIVACY_PATH} className="font-medium text-foreground underline underline-offset-4">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </form>
            ) : (
              <>
                <DashboardSurface as="section" aria-labelledby="order-title" className="p-5">
                  <h2 id="order-title" className="text-sm font-semibold text-foreground">Your order</h2>
                  {order.listAmount !== null && (
                    <dl className="mt-3 flex flex-col gap-2 border-b border-border pb-3 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted-foreground">Price</dt>
                        <dd className="tabular-nums text-foreground">{show(order.listAmount)}</dd>
                      </div>
                      {couponLines.map((line) => (
                        <div key={line.code} className="flex items-center justify-between gap-3">
                          <dt className="text-muted-foreground">
                            Coupon <span className="font-mono text-foreground">{line.code}</span>
                          </dt>
                          <dd className="font-medium tabular-nums text-yes">{`−${show(line.discount)}`}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <dl className="mt-3 flex flex-col gap-2.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">{order.listAmount !== null ? 'Total' : 'Amount'}</dt>
                      <dd className="text-lg font-semibold tabular-nums text-foreground">{amount}</dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <dt className="text-muted-foreground">Reference</dt>
                      <dd className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-mono text-xs text-foreground">{order.reference}</span>
                        <DashboardCopyButton
                          value={order.reference}
                          label="Copy"
                          copiedLabel="Copied"
                          ariaLabel="Copy order reference"
                          statusText="Order reference copied."
                          variant="ghost"
                          className="px-2.5"
                        />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">Status</dt>
                      <dd>
                        <DashboardStatusBadge tone={orderStatus ? ORDER_STATUS[orderStatus].tone : 'neutral'}>
                          {orderStatus ? ORDER_STATUS[orderStatus].en : order.status}
                        </DashboardStatusBadge>
                      </dd>
                    </div>
                  </dl>
                </DashboardSurface>

                {order.status === 'PAID' ? (
                  <div className="rounded-xl border border-yes/25 bg-mint/45 p-5 text-sm text-yes">
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Payment confirmed. Your invitation is live.
                    </p>
                    {receiptLink}
                  </div>
                ) : qrSvg ? (
                  <DashboardSurface className="p-5 text-center">
                    <p className="flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
                      <QrCode className="h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                      Scan with any QRIS app
                    </p>
                    {/* Server-rendered SVG from our own encoder; no third-party image host. */}
                    <div
                      className="mx-auto mt-4 w-[240px] max-w-full rounded-xl border border-border bg-paper p-2"
                      role="img"
                      aria-label={`QRIS code for ${amount}`}
                      dangerouslySetInnerHTML={{ __html: qrSvg }}
                    />
                    <p className="mt-4 text-xs leading-6 text-muted-foreground">
                      The amount is already embedded in the code — no need to type it.
                    </p>
                    {qrisNote && (
                      <DashboardNotice tone="maybe" role="status" className="mt-3 text-left text-xs">
                        Payment is verified manually, so activation can take a short while after you pay.
                      </DashboardNotice>
                    )}
                    <Link
                      href={`${checkoutPath}?ref=${encodeURIComponent(order.reference)}`}
                      className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {'I’ve paid, check status'}
                    </Link>
                  </DashboardSurface>
                ) : payUrl ? (
                  // The acquirer hosts the payment (Mayar): the code is on its page, and only its confirmed payment settles the order.
                  <DashboardSurface className="p-5 text-center">
                    <p className="flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
                      <QrCode className="h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                      Pay with QRIS
                    </p>
                    <p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">
                      {'The QRIS code is on Mayar’s secure payment page, with the amount already set.'}
                    </p>
                    <a
                      href={payUrl}
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Open the payment page
                    </a>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">
                      This page updates once the payment is confirmed.
                    </p>
                    <Link
                      href={`${checkoutPath}?ref=${encodeURIComponent(order.reference)}`}
                      className="mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {'I’ve paid, check status'}
                    </Link>
                  </DashboardSurface>
                ) : payRetry ? (
                  // The payment page of this order is not known yet. Asking again under the order's key opens it once.
                  <form action={startCheckout} className="rounded-xl border border-border bg-card p-5">
                    <input type="hidden" name="invitationId" value={invitationId} />
                    <input type="hidden" name="checkoutKey" value={order.checkoutKey ?? checkoutKey} />
                    {couponLines.length > 0 && <input type="hidden" name="couponCodes" value={couponLines.map((line) => line.code).join(' ')} />}
                    <p className="text-sm leading-6 text-muted-foreground">
                      The payment page is still being prepared. Nothing was charged. Try again in a minute.
                    </p>
                    <button
                      type="submit"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Try again
                    </button>
                  </form>
                ) : order.rail === 'stripe' && !railOpen ? (
                  // B.8: an unpaid order on the card rail, which the launch switch keeps closed. Nothing can collect it.
                  <p className="flex items-start gap-2.5 rounded-xl border border-maybe/30 bg-butter/55 p-5 text-sm leading-6 text-maybe">
                    <Clock3 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                    Card payment isn’t open yet. Nothing was charged, and your order is saved here.
                  </p>
                ) : order.rail === 'stripe' && order.status === 'PENDING' ? (
                  // Resumes the same order under its own key: Stripe returns the session it already opened for this reference.
                  <form action={startCheckout} className="rounded-xl border border-border bg-card p-5">
                    <input type="hidden" name="invitationId" value={invitationId} />
                    <input type="hidden" name="checkoutKey" value={order.checkoutKey ?? checkoutKey} />
                    {/* G-053: the order's own codes, so the resubmitted intent matches and the same order resumes. */}
                    {couponLines.length > 0 && <input type="hidden" name="couponCodes" value={couponLines.map((line) => line.code).join(' ')} />}
                    <p className="text-sm leading-6 text-muted-foreground">
                      Complete the payment on Stripe. This page updates once the payment is confirmed.
                    </p>
                    <button
                      type="submit"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Continue to Stripe
                    </button>
                  </form>
                ) : order.rail === 'stripe' ? (
                  <DashboardSurface className="p-5 text-sm leading-6 text-muted-foreground">
                    Complete the payment on the Stripe page that was opened. This page updates once payment is confirmed.
                  </DashboardSurface>
                ) : (
                  // The rail's own reason (e.g. a missing QRIS merchant string) is operator setup and already shows on the
                  // console's Orders page; the customer gets what it means for them.
                  <p className="flex items-start gap-2.5 rounded-xl border border-maybe/30 bg-butter/55 p-5 text-sm leading-6 text-maybe">
                    <Clock3 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                    {'QRIS payment isn’t open yet. Nothing was charged, and your order is saved here.'}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
