import 'server-only';

import { MayarQrisAcquirer } from './mayar-acquirer';
import { isMayarEnvironment, MayarClient } from './mayar-client';
import { ManualQrisAcquirer, QrisProvider, type QrisAcquirer } from './qris-provider';
import { StripeProvider } from './stripe-provider';
import { isRailOpen, ProviderError, RailClosedError, type PaymentProvider, type PaymentRail } from './types';

/**
 * Provider wiring.
 *
 * B.8 (ADR-O26): a rail the launch switch keeps closed gets no provider at all (`isRailOpen` in `./types`). The card
 * rail is closed until `FLAG_CARD_RAIL=on`, whatever keys are set, so it is unreachable at launch.
 *
 * Configuration problems surface here, at first use, with a message that names
 * the missing variable. The alternative — a provider that constructs happily and
 * fails at charge time — turns a deploy mistake into a customer-facing error on
 * the checkout page.
 */

let stripe: StripeProvider | null = null;
let qris: QrisProvider | null = null;

function buildStripe(): StripeProvider {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!secretKey) throw new ProviderError('STRIPE_SECRET_KEY is not set; international payment is unavailable');
  if (!webhookSecret) {
    // Without this we could take money and never learn that we had. Refusing to
    // start the rail is better than collecting unverifiable payments.
    throw new ProviderError('STRIPE_WEBHOOK_SECRET is not set; settlement could not be verified');
  }
  return new StripeProvider(secretKey, webhookSecret);
}

function buildQris(): QrisProvider {
  const acquirer = resolveQrisAcquirer();
  return new QrisProvider(acquirer);
}

/**
 * Selects the QRIS acquirer.
 *
 * `manual` (the default) is the merchant-QR driver with operator confirmation.
 * `mayar` is the launch acquirer (ADR-O14): built from Mayar's public pages and
 * not yet run against Mayar. `QRIS_ACQUIRER=manual` is the rollback. Nothing else
 * in the system changes with the choice, which is the whole point of the
 * `QrisAcquirer` interface.
 */
function resolveQrisAcquirer(): QrisAcquirer {
  const configured = process.env.QRIS_ACQUIRER?.trim() || 'manual';

  if (configured === 'manual') {
    const staticPayload = process.env.QRIS_STATIC_PAYLOAD?.trim();
    if (!staticPayload) {
      throw new ProviderError(
        'QRIS_STATIC_PAYLOAD is not set. Paste the merchant QRIS string (the raw EMVCo text ' +
          'behind your QR image) to enable local payment.',
      );
    }
    return new ManualQrisAcquirer(staticPayload);
  }

  if (configured === 'mayar') {
    // Phase D (ADR-O14). Each variable is named when it is missing, and the environment is never guessed: a production
    // key must not reach the sandbox address, nor the reverse.
    const apiKey = process.env.MAYAR_API_KEY?.trim();
    const environment = process.env.MAYAR_ENV?.trim();
    const webhookToken = process.env.MAYAR_WEBHOOK_TOKEN?.trim();
    if (!apiKey) throw new ProviderError('MAYAR_API_KEY is not set; QRIS payment through Mayar is unavailable');
    if (!isMayarEnvironment(environment)) {
      throw new ProviderError('MAYAR_ENV must be "sandbox" or "production"; it selects the address the key is sent to');
    }
    if (!webhookToken) {
      // Mayar's notifications carry no signature. Without the token anyone could make the handler ask Mayar.
      throw new ProviderError('MAYAR_WEBHOOK_TOKEN is not set; the webhook address could not be told from any other caller');
    }
    return new MayarQrisAcquirer(new MayarClient({ apiKey, environment }), {
      webhookToken,
      returnToCheckout: process.env.MAYAR_REDIRECT_URL?.trim() === 'on',
    });
  }

  throw new ProviderError(
    `Unknown QRIS_ACQUIRER "${configured}". "manual" and "mayar" are implemented; add an adapter for another ` +
      'acquirer in lib/payment/ and register it here.',
  );
}

export function getProvider(rail: PaymentRail): PaymentProvider {
  if (!isRailOpen(rail)) throw new RailClosedError(rail);
  if (rail === 'stripe') return (stripe ??= buildStripe());
  return (qris ??= buildQris());
}

/** Whether a rail is usable, for surfacing availability without throwing. */
export function railStatus(rail: PaymentRail): { available: true; note?: string } | { available: false; reason: string } {
  try {
    const provider = getProvider(rail);
    if (provider instanceof QrisProvider && !provider.settlesAutomatically) {
      return {
        available: true,
        note: `Acquirer "${provider.acquirerName}" has no settlement callback; orders need admin confirmation.`,
      };
    }
    return { available: true };
  } catch (error) {
    return { available: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/** Test seam. */
export function resetProviders() {
  stripe = null;
  qris = null;
}
