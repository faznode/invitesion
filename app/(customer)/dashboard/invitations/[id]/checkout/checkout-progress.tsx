import { Check, Minus, X } from 'lucide-react';
import Link from 'next/link';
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

const PHASE: Record<JourneyPhase, { en: string; tone: string }> = {
  quote: { en: 'Not paid yet', tone: 'bg-slate-100 text-slate-700 ring-slate-200' },
  awaiting: { en: 'Awaiting payment', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  over: { en: 'Attempt ended', tone: 'bg-rose-50 text-rose-800 ring-rose-200' },
  settling: { en: 'Paid', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  live: { en: 'Live', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
};

function when(date: Date | null, en: boolean): string | null {
  if (!date) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

function title(step: JourneyStep, en: boolean, orderStatus: OrderStatus | null): string {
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
  const { journey, en, rail } = props;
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

function StepIcon({ state }: { state: JourneyStep['state'] }) {
  if (state === 'done') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  if (state === 'failed') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
        <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  if (state === 'current') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 ring-2 ring-brand-500">
        <span className="h-2 w-2 rounded-full bg-brand-500 motion-safe:animate-pulse" />
      </span>
    );
  }
  if (state === 'skipped') {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  return <span className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-200 bg-white" />;
}

const STATE_LABEL: Record<JourneyStep['state'], { en: string; }> = {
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
    <section aria-labelledby="activation-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="activation-title" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Activation
          </h2>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${phase.tone}`}>
            {phase.en}
          </span>
        </div>
        <p className="mt-1.5 truncate font-mono text-sm font-medium text-slate-900">/{slug}</p>
      </header>

      <ol className="flex flex-col px-5 pt-4" aria-label={'Activation steps'}>
        {journey.steps.map((step, index) => {
          const last = index === journey.steps.length - 1;
          const text = detail(step, props);
          return (
            <li key={step.id} className="flex gap-3" aria-current={step.state === 'current' ? 'step' : undefined}>
              <div className="flex flex-col items-center">
                <StepIcon state={step.state} />
                {!last && (
                  <span
                    aria-hidden="true"
                    className={`my-1 w-px flex-1 ${step.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`}
                  />
                )}
              </div>
              <div className={`min-w-0 flex-1 ${last ? 'pb-4' : 'pb-5'}`}>
                <p
                  className={`text-sm leading-6 ${
                    step.state === 'upcoming' || step.state === 'skipped'
                      ? 'text-slate-500'
                      : step.state === 'failed'
                        ? 'font-semibold text-rose-800'
                        : 'font-semibold text-slate-900'
                  }`}
                >
                  {title(step, en, props.orderStatus)}
                  <span className="sr-only">{`, ${STATE_LABEL[step.state].en}`}</span>
                </p>
                {text && <p className="truncate text-xs leading-5 text-slate-500">{text}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      <footer className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Next</p>
        <p className="mt-1 text-sm leading-6 text-slate-800" aria-live="polite">
          {next(props)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/preview/${invitationId}`}
            className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Preview
          </Link>
          {journey.phase === 'live' ? (
            <Link
              href={`/i/${slug}`}
              className="inline-flex min-h-9 items-center rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              Open live page
            </Link>
          ) : (
            <Link
              href={`/dashboard/invitations/${invitationId}/edit`}
              className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Edit content
            </Link>
          )}
        </div>
      </footer>
    </section>
  );
}
