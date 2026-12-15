import { CalendarCheck, CreditCard, QrCode, Receipt } from 'lucide-react';
import { DashboardStatusBadge, DashboardSurface } from '@/components/dashboard/dashboard-primitives';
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
  /** B.8: false while the launch switch keeps this rail closed; the summary then promises no way to pay. */
  railOpen: boolean;
  couponsEnabled: boolean;
};

function usableThumbnail(value: string | null): string | null {
  if (!value) return null;
  return value.startsWith('/') || value.startsWith('https://') ? value : null;
}

/** "What you're paying for": the template, its tier, what activation includes and how the customer pays. */
export function OrderSummary({ en: _en, slug, templateName, thumbnail, premium, quote, rail, railOpen, couponsEnabled }: Props) {
  const image = usableThumbnail(thumbnail);
  const name = templateName ?? 'Your invitation';

  return (
    <DashboardSurface as="section" aria-labelledby="summary-title" className="p-5">
      <h2 id="summary-title" className="text-sm font-semibold text-foreground">
        {'What you’re paying for'}
      </h2>

      <div className="mt-3.5 flex items-start gap-4">
        {image ? (
          // Template thumbnails are first-party catalog assets of mixed sizes; a plain img keeps their own aspect.
          <img
            src={image}
            alt=""
            width={64}
            height={80}
            className="h-20 w-16 shrink-0 rounded-lg border border-border object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className={`flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border text-lg font-semibold ${
              premium ? 'border-janur/40 bg-butter text-foreground' : 'border-border bg-muted text-foreground'
            }`}
          >
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-foreground">{name}</p>
          <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground" dir="auto">
            /{slug}
          </p>
          <DashboardStatusBadge tone={premium ? 'accent' : 'neutral'} className="mt-2">
            {premium ? 'Premium' : 'Standard'}
          </DashboardStatusBadge>
        </div>
        {quote && (
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-muted-foreground">Price</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">{quote}</p>
          </div>
        )}
      </div>

      <ul className="mt-4 flex flex-col gap-2.5 border-t border-border pt-4 text-sm text-foreground">
        <li className="flex items-center gap-2.5">
          <CalendarCheck className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          Live for 12 months once payment is confirmed
        </li>
        <li className="flex items-center gap-2.5">
          <Receipt className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          One-time payment
        </li>
        <li className="flex items-center gap-2.5">
          {rail === 'qris' ? (
            <QrCode className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          ) : (
            <CreditCard className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
          {rail === 'qris'
            ? 'Pay with QRIS from any banking or e-wallet app'
            : railOpen
              ? 'Pay by card on Stripe'
              : 'Card payment opens later'}
        </li>
      </ul>

      {quote && couponsEnabled && railOpen && (
        <p className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
          Have a coupon? Add it below; the discount shows before you pay.
        </p>
      )}
    </DashboardSurface>
  );
}
