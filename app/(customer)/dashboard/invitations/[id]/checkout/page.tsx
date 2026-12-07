import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { CheckCircle2, ChevronRight, Clock3, QrCode, RotateCw } from 'lucide-react';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { orders, templates } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { getLocale } from '@/lib/locale-server';
import { activationPrice, currencyForLocale } from '@/lib/pricing';
import { checkoutJourney } from '@/lib/payment/checkout-journey';
import { formatReceiptNumber } from '@/lib/payment/receipt-format';
import { ownerReceiptNumberForOrder } from '@/lib/payment/receipts';
import { OwnershipError, requireOwnedInvitation } from '@/lib/invitation/service';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { getProvider, railStatus } from '@/lib/payment/registry';
import { orderCouponLines } from '@/lib/payment/service';
import type { OrderStatus, PaymentRail } from '@/lib/payment/types';
import { startCheckout } from './actions';
import { CheckoutProgress } from './checkout-progress';
import { couponNotice } from './coupon-notice';
import { OrderSummary } from './order-summary';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ref?: string; paid?: string; cancelled?: string; error?: string; reason?: string }>;
};

const ORDER_STATUS: Record<OrderStatus, { en: string; id: string; tone: string }> = {
  PENDING: { en: 'Awaiting payment', id: 'Menunggu pembayaran', tone: 'bg-amber-50 text-amber-800' },
  PAID: { en: 'Paid', id: 'Lunas', tone: 'bg-emerald-50 text-emerald-800' },
  FAILED: { en: 'Failed', id: 'Gagal', tone: 'bg-rose-50 text-rose-800' },
  EXPIRED: { en: 'Expired', id: 'Kedaluwarsa', tone: 'bg-slate-100 text-slate-700' },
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
  // tier + locale currency), so what the customer reads is what the order will say; the action recomputes it anyway.
  const quoteCurrency = currencyForLocale(en ? 'en' : 'id');
  const quote =
    invitation.status !== 'PUBLISHED' && (!order || attemptOver)
      ? formatMoney(activationPrice(template?.isPremium ?? false, quoteCurrency), en ? 'en' : 'id')
      : null;
  const rail: PaymentRail = order?.rail === 'stripe' || order?.rail === 'qris' ? order.rail : quoteCurrency === 'IDR' ? 'qris' : 'stripe';

  // G-050: a paid order links to its receipt once the jobs runner has issued it. The settlement itself usually publishes
  // the invitation, so the live state carries the link as well as the paid-but-not-live one.
  const receiptsEnabled = isFlagOn('RECEIPTS');
  const receiptNumber = receiptsEnabled && order?.status === 'PAID' ? await ownerReceiptNumberForOrder(user.id, order.id) : null;
  const receiptLink =
    receiptsEnabled && order?.status === 'PAID' ? (
      <Link
        href={receiptNumber !== null ? `/dashboard/receipts/${receiptNumber}` : '/dashboard/receipts'}
        className="mt-3 inline-flex text-sm font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-950"
      >
        {receiptNumber !== null
          ? `${en ? 'View receipt' : 'Lihat kuitansi'} ${formatReceiptNumber(receiptNumber)}`
          : en ? 'Receipt being prepared: see your receipts' : 'Kuitansi sedang disiapkan: lihat daftar kuitansi'}
      </Link>
    ) : null;

  const orderStatus = order ? (order.status as OrderStatus) : null;
  const journey = checkoutJourney({
    invitationStatus: invitation.status,
    publishedAt: invitation.publishedAt ?? null,
    order: order && orderStatus ? { status: orderStatus, rail, createdAt: order.createdAt, paidAt: order.paidAt, expiresAt: order.expiresAt } : null,
    receiptsEnabled,
    receiptNumber,
  });
  const templateLabel = template ? `${template.name} · ${template.isPremium ? 'Premium' : en ? 'Standard' : 'Standar'}` : null;

  // Rendered server-side into an SVG: no client-side QR library, and the raw
  // payload never has to reach the browser as data.
  let qrSvg: string | null = null;
  let qrisNote: string | null = null;
  if (order?.status === 'PENDING' && order.rail === 'qris') {
    const status = railStatus('qris');
    if (status.available) {
      const provider = getProvider('qris');
      const handle = await provider.createCharge({
        reference: order.reference,
        price: money(order.amount, currency),
        description: `Aktivasi undangan /${invitation.slug}`,
        customerEmail: user.email,
        successUrl: '',
        cancelUrl: '',
      });
      if (handle.qrisPayload) {
        qrSvg = await QRCode.toString(handle.qrisPayload, { type: 'svg', margin: 1, width: 240 });
      }
      qrisNote = status.note ?? null;
    } else {
      qrisNote = status.reason;
    }
  }

  const pending = order?.status === 'PENDING' && invitation.status !== 'PUBLISHED';

  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label={en ? 'Breadcrumb' : 'Navigasi'} className="flex min-w-0 items-center gap-1.5 text-sm">
          <Link href="/dashboard/invitations" className="shrink-0 font-semibold text-slate-600 hover:text-brand-700">
            {en ? 'My invitations' : 'Undangan saya'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <Link
            href={`/dashboard/invitations/${invitationId}/manage`}
            className="min-w-0 truncate font-mono text-xs font-medium text-slate-600 hover:text-brand-700"
          >
            /{invitation.slug}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span aria-current="page" className="shrink-0 font-semibold text-slate-900">
            {en ? 'Activate' : 'Aktivasi'}
          </span>
        </nav>

        <h1 className="mt-4 text-balance text-2xl font-bold tracking-tight text-slate-900">
          {en ? 'Activate invitation' : 'Aktivasi undangan'}
        </h1>
        <p className="mt-1 text-pretty text-sm leading-6 text-slate-600">
          {en
            ? 'Pay once, and your invitation link goes live for your guests.'
            : 'Bayar sekali, lalu tautan undanganmu tayang untuk para tamu.'}
        </p>

        <div className="mt-5 flex flex-col gap-3 empty:hidden">
          {query.error === 'rail' && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {en
                ? 'Payment is not available right now. Please contact support.'
                : 'Pembayaran belum tersedia saat ini. Silakan hubungi kami.'}
            </p>
          )}

          {query.error === 'changed' && (
            <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {en
                ? 'The price or theme changed since this page was opened. Nothing was charged; check the amount below and continue.'
                : 'Harga atau tema berubah sejak halaman ini dibuka. Belum ada tagihan; periksa nominal di bawah lalu lanjutkan.'}
            </p>
          )}

          {query.error === 'coupon' && (
            <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {couponNotice(query.reason, en)}
            </p>
          )}

          {query.error === 'closed' && (
            <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {en
                ? 'That payment attempt has ended. Start a new one below.'
                : 'Percobaan pembayaran itu sudah berakhir. Mulai yang baru di bawah.'}
            </p>
          )}

          {/* A return URL is where the provider sent the browser, never proof: these notices only explain the stored state. */}
          {query.cancelled === '1' && pending && (
            <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              {en
                ? 'You left the payment page, so nothing was charged. You can pick up where you left off below.'
                : 'Kamu keluar dari halaman pembayaran, jadi belum ada tagihan. Lanjutkan lagi di bawah.'}
            </p>
          )}

          {query.paid === '1' && pending && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {en
                ? 'Thanks! We’re waiting for the payment provider to confirm. This page shows “Paid” as soon as it does.'
                : 'Terima kasih! Kami menunggu konfirmasi dari penyedia pembayaran. Halaman ini menampilkan “Lunas” begitu terkonfirmasi.'}
            </p>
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
              paymentOpen={!(order?.status === 'PENDING' && order.rail === 'qris') || qrSvg !== null}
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
              couponsEnabled={couponsEnabled}
            />

            {invitation.status === 'PUBLISHED' ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {en ? 'This invitation is already live.' : 'Undangan ini sudah tayang.'}
                </p>
                {receiptLink}
              </div>
            ) : !order || attemptOver ? (
              <form action={startCheckout} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <input type="hidden" name="invitationId" value={invitationId} />
                <input type="hidden" name="checkoutKey" value={checkoutKey} />
                {attemptOver && (
                  <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
                    {en ? 'Your previous payment attempt ended without a payment.' : 'Percobaan pembayaran sebelumnya berakhir tanpa pembayaran.'}
                  </p>
                )}
                <p className="text-sm leading-6 text-slate-600">
                  {rail === 'qris'
                    ? en ? 'Next you’ll get a QRIS code to scan. The amount is already in it.' : 'Berikutnya kamu dapat kode QRIS untuk discan. Nominalnya sudah ada di dalam kode.'
                    : en ? 'Next you’ll pay by card on Stripe’s secure page.' : 'Berikutnya kamu bayar pakai kartu di halaman aman Stripe.'}
                </p>
                {couponsEnabled && (
                  <div className="mt-4">
                    <label htmlFor="couponCodes" className="text-sm font-medium text-slate-800">
                      {en ? 'Coupon code (optional)' : 'Kode kupon (opsional)'}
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
                      className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500"
                    />
                    <p id="couponCodesHelp" className="mt-1.5 text-xs leading-5 text-slate-600">
                      {en
                        ? 'The discount is checked on our side and shown with the amount before you pay.'
                        : 'Diskon diperiksa di sistem kami dan ditampilkan bersama nominal sebelum kamu membayar.'}
                    </p>
                  </div>
                )}
                <button
                  type="submit"
                  className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-[0.99]"
                >
                  {attemptOver ? (en ? 'Start a new payment' : 'Mulai pembayaran baru') : en ? 'Continue to payment' : 'Lanjut ke pembayaran'}
                </button>
              </form>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{en ? 'Your order' : 'Pesananmu'}</h2>
                  {order.listAmount !== null && (
                    <dl className="mt-3 flex flex-col gap-1.5 border-b border-slate-100 pb-3 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-slate-500">{en ? 'Price' : 'Harga'}</dt>
                        <dd className="tabular-nums text-slate-800">{show(order.listAmount)}</dd>
                      </div>
                      {couponLines.map((line) => (
                        <div key={line.code} className="flex items-center justify-between gap-3">
                          <dt className="text-slate-500">
                            {en ? 'Coupon' : 'Kupon'} <span className="font-mono text-slate-700">{line.code}</span>
                          </dt>
                          <dd className="tabular-nums text-emerald-800">{`−${show(line.discount)}`}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">{order.listAmount !== null ? 'Total' : en ? 'Amount' : 'Nominal'}</span>
                    <span className="text-lg font-bold tabular-nums text-slate-900">{amount}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">{en ? 'Reference' : 'Referensi'}</span>
                    <span className="font-mono text-xs text-slate-700">{order.reference}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">Status</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${orderStatus ? ORDER_STATUS[orderStatus].tone : ''}`}>
                      {orderStatus ? (en ? ORDER_STATUS[orderStatus].en : ORDER_STATUS[orderStatus].id) : order.status}
                    </span>
                  </div>
                </div>

                {order.status === 'PAID' ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
                    <p>{en ? 'Payment confirmed. Your invitation is live.' : 'Pembayaran terkonfirmasi. Undangan kamu sudah tayang.'}</p>
                    {receiptLink}
                  </div>
                ) : qrSvg ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                    <p className="flex items-center justify-center gap-2 text-sm font-semibold text-slate-900">
                      <QrCode className="h-4 w-4 text-brand-600" aria-hidden="true" />
                      {en ? 'Scan with any QRIS app' : 'Scan pakai aplikasi apa pun yang mendukung QRIS'}
                    </p>
                    {/* Server-rendered SVG from our own encoder; no third-party image host. */}
                    <div
                      className="mx-auto mt-4 w-[240px] rounded-xl bg-white p-2 ring-1 ring-slate-200"
                      role="img"
                      aria-label={en ? `QRIS code for ${amount}` : `Kode QRIS untuk ${amount}`}
                      dangerouslySetInnerHTML={{ __html: qrSvg }}
                    />
                    <p className="mt-4 text-xs leading-6 text-slate-500">
                      {en
                        ? 'The amount is already embedded in the code — no need to type it.'
                        : 'Nominal sudah tertanam di dalam kode — tidak perlu diketik manual.'}
                    </p>
                    {qrisNote && (
                      <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-left text-xs leading-5 text-amber-800">
                        <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {en
                          ? 'Payment is verified manually, so activation can take a short while after you pay.'
                          : 'Pembayaran diverifikasi manual, jadi aktivasi bisa perlu waktu sebentar setelah kamu bayar.'}
                      </p>
                    )}
                    <Link
                      href={`${checkoutPath}?ref=${encodeURIComponent(order.reference)}`}
                      className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {en ? 'I’ve paid, check status' : 'Sudah bayar, cek status'}
                    </Link>
                  </div>
                ) : order.rail === 'stripe' && order.status === 'PENDING' ? (
                  // Resumes the same order under its own key: Stripe returns the session it already opened for this reference.
                  <form action={startCheckout} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <input type="hidden" name="invitationId" value={invitationId} />
                    <input type="hidden" name="checkoutKey" value={order.checkoutKey ?? checkoutKey} />
                    {/* G-053: the order's own codes, so the resubmitted intent matches and the same order resumes. */}
                    {couponLines.length > 0 && <input type="hidden" name="couponCodes" value={couponLines.map((line) => line.code).join(' ')} />}
                    <p className="text-sm leading-6 text-slate-600">
                      {en
                        ? 'Complete the payment on Stripe. This page updates once the payment is confirmed.'
                        : 'Selesaikan pembayaran di Stripe. Halaman ini akan berubah setelah pembayaran terkonfirmasi.'}
                    </p>
                    <button
                      type="submit"
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-[0.99]"
                    >
                      {en ? 'Continue to Stripe' : 'Lanjut ke Stripe'}
                    </button>
                  </form>
                ) : order.rail === 'stripe' ? (
                  <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
                    {en
                      ? 'Complete the payment on the Stripe page that was opened. This page updates once payment is confirmed.'
                      : 'Selesaikan pembayaran di halaman Stripe yang terbuka. Halaman ini akan berubah setelah pembayaran terkonfirmasi.'}
                  </p>
                ) : (
                  // The rail's own reason (e.g. a missing QRIS merchant string) is operator setup and already shows on the
                  // console's Orders page; the customer gets what it means for them.
                  <p className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
                    <Clock3 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                    {en
                      ? 'QRIS payment isn’t open yet. Nothing was charged, and your order is saved here.'
                      : 'Pembayaran QRIS belum dibuka. Belum ada tagihan, dan pesananmu tersimpan di sini.'}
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
