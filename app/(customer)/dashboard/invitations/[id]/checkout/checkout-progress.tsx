import { Check, Minus, X } from 'lucide-react';
import Link from 'next/link';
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
};

const PHASE: Record<JourneyPhase, { en: string; id: string; tone: string }> = {
  quote: { en: 'Not paid yet', id: 'Belum dibayar', tone: 'bg-slate-100 text-slate-700 ring-slate-200' },
  awaiting: { en: 'Awaiting payment', id: 'Menunggu pembayaran', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  over: { en: 'Attempt ended', id: 'Percobaan berakhir', tone: 'bg-rose-50 text-rose-800 ring-rose-200' },
  settling: { en: 'Paid', id: 'Lunas', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  live: { en: 'Live', id: 'Tayang', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
};

function when(date: Date | null, en: boolean): string | null {
  if (!date) return null;
  return new Intl.DateTimeFormat(en ? 'en-GB' : 'id-ID', {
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
      return en ? 'Draft ready' : 'Draf siap';
    case 'order':
      return step.state === 'current' ? (en ? 'Review and pay' : 'Periksa dan bayar') : en ? 'Order placed' : 'Pesanan dibuat';
    case 'payment':
      if (step.state === 'current') return en ? 'Waiting for payment' : 'Menunggu pembayaran';
      if (step.state === 'failed') {
        return orderStatus === 'EXPIRED' ? (en ? 'Payment window expired' : 'Waktu bayar habis') : en ? 'Payment failed' : 'Pembayaran gagal';
      }
      return en ? 'Payment confirmed' : 'Pembayaran terkonfirmasi';
    case 'receipt':
      return step.state === 'current' ? (en ? 'Preparing receipt' : 'Menyiapkan kuitansi') : en ? 'Receipt issued' : 'Kuitansi terbit';
    case 'live':
      return step.state === 'current' ? (en ? 'Going live' : 'Menuju tayang') : en ? 'Invitation live' : 'Undangan tayang';
  }
}

function detail(step: JourneyStep, props: Props): string | null {
  const { en, rail, reference, expiresAt, templateLabel, receiptLabel } = props;
  if (step.state === 'skipped') return en ? 'Not recorded' : 'Tidak tercatat';
  const at = when(step.at, en);
  switch (step.id) {
    case 'draft':
      return templateLabel;
    case 'order':
      if (step.state === 'current') return props.amountLabel;
      return at ?? reference;
    case 'payment':
      if (step.state === 'current') {
        if (!props.paymentOpen) return en ? 'Payment isn’t open yet' : 'Pembayaran belum dibuka';
        const due = expiresAt && expiresAt.getTime() > Date.now() ? when(expiresAt, en) : null;
        if (rail === 'qris') {
          return due ? (en ? `Scan the QR · pay by ${due}` : `Scan QR · bayar sebelum ${due}`) : en ? 'Scan the QR to pay' : 'Scan QR untuk membayar';
        }
        return en ? 'Finish on Stripe' : 'Selesaikan di Stripe';
      }
      if (step.state === 'failed') return en ? 'Ended without a payment' : 'Berakhir tanpa pembayaran';
      return step.state === 'done' ? at : null;
    case 'receipt':
      if (step.state === 'done') return receiptLabel;
      if (step.state === 'current') return en ? 'Being prepared' : 'Sedang disiapkan';
      return null;
    case 'live':
      if (step.state === 'done') return at;
      return step.state === 'current' ? (en ? 'Publishing after payment' : 'Dipublikasikan setelah pembayaran') : null;
  }
}

function next(props: Props): string {
  const { journey, en, rail } = props;
  switch (journey.phase) {
    case 'quote':
      return en ? 'Check the price, then continue to payment.' : 'Cek harga, lalu lanjut ke pembayaran.';
    case 'awaiting':
      if (!props.paymentOpen) {
        return en ? 'Nothing to do yet. Your order is saved and nothing was charged.' : 'Belum ada yang perlu dilakukan. Pesananmu tersimpan dan belum ada tagihan.';
      }
      return rail === 'qris'
        ? en ? 'Scan the QR with any banking or e-wallet app.' : 'Scan QR pakai aplikasi bank atau e-wallet apa pun.'
        : en ? 'Finish paying on Stripe.' : 'Selesaikan pembayaran di Stripe.';
    case 'over':
      return en ? 'Start a new payment below.' : 'Mulai pembayaran baru di bawah.';
    case 'settling':
      return en ? 'Payment is in. Your link goes live next.' : 'Pembayaran masuk. Tautanmu tayang berikutnya.';
    case 'live':
      return en ? 'Your invitation is live. Share the link with your guests.' : 'Undanganmu sudah tayang. Bagikan tautannya ke tamu.';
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

const STATE_LABEL: Record<JourneyStep['state'], { en: string; id: string }> = {
  done: { en: 'done', id: 'selesai' },
  current: { en: 'in progress', id: 'sedang berjalan' },
  failed: { en: 'ended', id: 'berakhir' },
  upcoming: { en: 'not started', id: 'belum mulai' },
  skipped: { en: 'not recorded', id: 'tidak tercatat' },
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
            {en ? 'Activation' : 'Aktivasi'}
          </h2>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${phase.tone}`}>
            {en ? phase.en : phase.id}
          </span>
        </div>
        <p className="mt-1.5 truncate font-mono text-sm font-medium text-slate-900">/{slug}</p>
      </header>

      <ol className="flex flex-col px-5 pt-4" aria-label={en ? 'Activation steps' : 'Langkah aktivasi'}>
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
                  <span className="sr-only">{`, ${en ? STATE_LABEL[step.state].en : STATE_LABEL[step.state].id}`}</span>
                </p>
                {text && <p className="truncate text-xs leading-5 text-slate-500">{text}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      <footer className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{en ? 'Next' : 'Berikutnya'}</p>
        <p className="mt-1 text-sm leading-6 text-slate-800" aria-live="polite">
          {next(props)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/preview/${invitationId}`}
            className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
          >
            {en ? 'Preview' : 'Pratinjau'}
          </Link>
          {journey.phase === 'live' ? (
            <Link
              href={`/i/${slug}`}
              className="inline-flex min-h-9 items-center rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              {en ? 'Open live page' : 'Buka halaman tayang'}
            </Link>
          ) : (
            <Link
              href={`/dashboard/invitations/${invitationId}/edit`}
              className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
            >
              {en ? 'Edit content' : 'Edit konten'}
            </Link>
          )}
        </div>
      </footer>
    </section>
  );
}
