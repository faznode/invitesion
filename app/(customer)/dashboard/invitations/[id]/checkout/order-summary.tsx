import { CalendarCheck, CreditCard, QrCode, Receipt } from 'lucide-react';
import type { PaymentRail } from '@/lib/payment/types';

type Props = {
  en: boolean;
  slug: string;
  templateName: string | null;
  thumbnail: string | null;
  premium: boolean;
  /** Server-computed with the same `activationPrice` the checkout action charges; null once an order holds the amount. */
  quote: string | null;
  rail: PaymentRail;
  couponsEnabled: boolean;
};

function usableThumbnail(value: string | null): string | null {
  if (!value) return null;
  return value.startsWith('/') || value.startsWith('https://') ? value : null;
}

/** "What you're paying for": the template, its tier, what activation includes and how the customer pays. */
export function OrderSummary({ en, slug, templateName, thumbnail, premium, quote, rail, couponsEnabled }: Props) {
  const image = usableThumbnail(thumbnail);
  const name = templateName ?? (en ? 'Your invitation' : 'Undanganmu');

  return (
    <section aria-labelledby="summary-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="summary-title" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {en ? 'What you’re paying for' : 'Yang kamu bayar'}
      </h2>

      <div className="mt-3 flex items-start gap-4">
        {image ? (
          // Template thumbnails are first-party catalog assets of mixed sizes; a plain img keeps their own aspect.
          <img src={image} alt="" width={64} height={80} className="h-20 w-16 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-lg font-bold text-brand-700 ring-1 ring-brand-100"
          >
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-slate-900">{name}</p>
          <p className="truncate font-mono text-xs text-slate-500">/{slug}</p>
          <span
            className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
              premium ? 'bg-brand-50 text-brand-700 ring-brand-100' : 'bg-slate-50 text-slate-700 ring-slate-200'
            }`}
          >
            {premium ? 'Premium' : en ? 'Standard' : 'Standar'}
          </span>
        </div>
        {quote && (
          <div className="shrink-0 text-right">
            <p className="text-xs text-slate-500">{en ? 'Price' : 'Harga'}</p>
            <p className="text-lg font-bold tabular-nums text-slate-900">{quote}</p>
          </div>
        )}
      </div>

      <ul className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
        <li className="flex items-center gap-2.5">
          <CalendarCheck className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          {en ? 'Live for 12 months once payment is confirmed' : 'Tayang 12 bulan setelah pembayaran terkonfirmasi'}
        </li>
        <li className="flex items-center gap-2.5">
          <Receipt className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          {en ? 'One-time payment' : 'Bayar sekali'}
        </li>
        <li className="flex items-center gap-2.5">
          {rail === 'qris' ? (
            <QrCode className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          ) : (
            <CreditCard className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
          {rail === 'qris'
            ? en ? 'Pay with QRIS from any banking or e-wallet app' : 'Bayar pakai QRIS dari aplikasi bank atau e-wallet'
            : en ? 'Pay by card on Stripe' : 'Bayar pakai kartu di Stripe'}
        </li>
      </ul>

      {quote && couponsEnabled && (
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {en ? 'Have a coupon? Add it below; the discount shows before you pay.' : 'Punya kupon? Masukkan di bawah; diskonnya tampil sebelum kamu bayar.'}
        </p>
      )}
    </section>
  );
}
