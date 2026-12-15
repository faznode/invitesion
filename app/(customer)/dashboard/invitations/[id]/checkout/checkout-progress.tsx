import { Check, ExternalLink, Eye, Minus, Pencil, X } from 'lucide-react';
import Link from 'next/link';
import { DashboardStatusBadge, type DashboardTone } from '@/components/dashboard/dashboard-primitives';
import { type QrisCharge, waitingNextLine, waitingStepLine } from '@/lib/payment/activation-wording';
import type { Journey, JourneyPhase, JourneyStep } from '@/lib/payment/checkout-journey';
import type { OrderStatus, PaymentRail } from '@/lib/payment/types';

type Props = {
  journey: Journey;
  en: boolean;
  slug: string;
  invitationId: number;
  orderStatus: OrderStatus | null;
  rail: PaymentRail;
  reference: string | null;
  expiresAt: Date | null;
  templateLabel: string | null;
  receiptLabel: string | null;
  /** The order's amount, or the server quote before an order exists. */
  amountLabel: string | null;
  /** False while a pending order's rail cannot take money yet (e.g. QRIS not configured): the panel must not say "scan". */
  paymentOpen: boolean;
  /** How a waiting QRIS charge is paid, as the page shows it: a code here, the acquirer's page, or a retry (AR-57). */
  qrisCharge: QrisCharge | null;
};

const PHASE: Record<JourneyPhase, { en: string; tone: DashboardTone }> = {
  quote: { en: 'Not paid yet', tone: 'neutral' },
  awaiting: { en: 'Awaiting payment', tone: 'maybe' },
  over: { en: 'Attempt ended', tone: 'no' },
  settling: { en: 'Paid', tone: 'yes' },
  live: { en: 'Live', tone: 'yes' },
};

function when(date: Date | null, _en: boolean): string | null {
  if (!date) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

function title(step: JourneyStep, _en: boolean, orderStatus: OrderStatus | null): string {
  switch (step.id) {
    case 'draft':
      return 'Draft ready';
    case 'order':
      return step.state === 'current' ? 'Review and pay' : 'Order placed';
    case 'payment':
      if (step.state === 'current') return 'Waiting for payment';
      if (step.state === 'failed') {
        return orderStatus === 'EXPIRED' ? 'Payment window expired' : 'Payment failed';
      }
      return 'Payment confirmed';
    case 'receipt':
      return step.state === 'current' ? 'Preparing receipt' : 'Receipt issued';
    case 'live':
      return step.state === 'current' ? 'Going live' : 'Invitation live';
  }
}

function detail(step: JourneyStep, props: Props): string | null {
  const { en, rail, reference, expiresAt, templateLabel, receiptLabel } = props;
  if (step.state === 'skipped') return 'Not recorded';
  const at = when(step.at, en);
  switch (step.id) {
    case 'draft':
      return templateLabel;
    case 'order':
      if (step.state === 'current') return props.amountLabel;
      return at ?? reference;
    case 'payment':
      if (step.state === 'current') {
        const due = expiresAt && expiresAt.getTime() > Date.now() ? when(expiresAt, en) : null;
        return waitingStepLine({ paymentOpen: props.paymentOpen, rail, qrisCharge: props.qrisCharge, due });
      }
      if (step.state === 'failed') return 'Ended without a payment';
      return step.state === 'done' ? at : null;
    case 'receipt':
      if (step.state === 'done') return receiptLabel;
      if (step.state === 'current') return 'Being prepared';
      return null;
    case 'live':
      if (step.state === 'done') return at;
      return step.state === 'current' ? 'Publishing after payment' : null;
  }
}

function next(props: Props): string {
  const { journey, rail } = props;
  switch (journey.phase) {
    case 'quote':
      // B.8: on a rail the launch switch keeps closed there is nothing to continue to.
      return props.paymentOpen ? 'Check the price, then continue to payment.' : 'Card payment is not open yet. Your draft is saved.';
    case 'awaiting':
      return waitingNextLine({ paymentOpen: props.paymentOpen, rail, qrisCharge: props.qrisCharge });
    case 'over':
      return 'Start a new payment below.';
    case 'settling':
      return 'Payment is in. Your link goes live next.';
    case 'live':
      return 'Your invitation is live. Share the link with your guests.';
  }
}

function StepIcon({ state, stepNumber }: { state: JourneyStep['state']; stepNumber: number }) {
  if (state === 'done') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yes text-paper">
        <Check className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
      </span>
    );
  }
  if (state === 'failed') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
        <X className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
      </span>
    );
  }
  if (state === 'current') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-butter text-xs font-semibold tabular-nums text-foreground">
        <span aria-hidden="true">{stepNumber}</span>
      </span>
    );
  }
  if (state === 'skipped') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-medium tabular-nums text-muted-foreground">
      <span aria-hidden="true">{stepNumber}</span>
    </span>
  );
}

const STATE_LABEL: Record<JourneyStep['state'], { en: string }> = {
  done: { en: 'done' },
  current: { en: 'in progress' },
  failed: { en: 'ended' },
  upcoming: { en: 'not started' },
  skipped: { en: 'not recorded' },
};

/**
 * Compact activation panel (adapted from the UI Stacks "Deploy Run" pattern): the current step, the finished ones and the
 * next thing to do, all derived by `checkoutJourney` from stored state.
 */
export function CheckoutProgress(props: Props) {
  const { journey, en, slug, invitationId } = props;
  const phase = PHASE[journey.phase];

  return (
    <section aria-labelledby="activation-title" className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="border-b border-border px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="activation-title" className="text-sm font-semibold text-foreground">
            Activation
          </h2>
          <DashboardStatusBadge tone={phase.tone} className="shrink-0">
            {phase.en}
          </DashboardStatusBadge>
        </div>
        <p className="mt-1.5 truncate font-mono text-xs font-medium text-muted-foreground" dir="auto">
          /{slug}
        </p>
      </header>

      <ol className="flex flex-col px-5 pt-4" aria-label={'Activation steps'}>
        {journey.steps.map((step, index) => {
          const last = index === journey.steps.length - 1;
          const text = detail(step, props);
          return (
            <li key={step.id} className="flex gap-3" aria-current={step.state === 'current' ? 'step' : undefined}>
              <div className="flex flex-col items-center">
                <StepIcon state={step.state} stepNumber={index + 1} />
                {!last && (
                  <span
                    aria-hidden="true"
                    className={`my-1 w-px flex-1 ${step.state === 'done' ? 'bg-yes/45' : 'bg-border'}`}
                  />
                )}
              </div>
              <div className={`min-w-0 flex-1 ${last ? 'pb-4' : 'pb-5'}`}>
                <p
                  className={`text-sm leading-6 ${
                    step.state === 'upcoming' || step.state === 'skipped'
                      ? 'text-muted-foreground'
                      : step.state === 'failed'
                        ? 'font-semibold text-destructive'
                        : 'font-semibold text-foreground'
                  }`}
                >
                  {title(step, en, props.orderStatus)}
                  <span className="sr-only">{`, ${STATE_LABEL[step.state].en}`}</span>
                </p>
                {text && <p className="truncate text-xs leading-5 tabular-nums text-muted-foreground">{text}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      <footer className="border-t border-border bg-muted/50 px-5 py-4">
        <p className="text-xs font-semibold text-muted-foreground">Next</p>
        <p className="mt-1 text-sm leading-6 text-foreground" aria-live="polite">
          {next(props)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/preview/${invitationId}`}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            <Eye className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            Preview
          </Link>
          {journey.phase === 'live' ? (
            <Link
              href={`/i/${slug}`}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Open live page
            </Link>
          ) : (
            <Link
              href={`/dashboard/invitations/${invitationId}/edit`}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              Edit content
            </Link>
          )}
        </div>
      </footer>
    </section>
  );
}
