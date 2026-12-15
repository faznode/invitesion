/**
 * Which implementation writes a migrated data domain (ADR-A2; masterplan 09 §8.3 and §8.8): `BACKEND_<DOMAIN>=next|rust`.
 * Every domain defaults to `next` until its slice has passed the rollout gates, and rollback is setting the variable
 * back to `next`. Callers use exactly one writer per call and never fall back to the other one on failure: a fallback
 * after a timeout could become a second writer for a request the first one already committed.
 */
const DEFAULTS = {
  /** R-02: invitation opens (`analytics_events` VIEW rows, `guests.opened_*`). */
  VIEWS: 'next',
  /**
   * R-03: RSVP answers, the guest's and the host's override (`guests.rsvp_status`, `attending_count`, `rsvp_answers`,
   * `rsvp_event_answers`, and the RSVP `analytics_events` row).
   */
  RSVP: 'next',
  /**
   * R-04: wishes and their moderation (`guest_messages`: the guest's wish with its GUESTBOOK `analytics_events` row, the
   * host's show / hide / delete and reply).
   */
  WISHES: 'next',
  /**
   * B-033: the guest roster (`guests`' roster columns and rows: name, slug, phone, category, guest_count, link_token,
   * invited_event_ids, sent_at, checked_in_at with its CHECKIN `analytics_events` row, import_batch_id; plus
   * `guest_registrations` and `guest_registration_links`): both lists' add and operations, invite-only events, imports
   * and their undo, self-registration and the host's decisions.
   */
  ROSTER: 'next',
  /**
   * B-035: the editor's content writes (`invitations.config` with its `invitation_versions` row: the live flag and the next
   * `version_no`, checked against the version the editor loaded). B-037 (D-055): creation too, so that column group has
   * one writer: the new draft row (`user_id`, `template_id`, `slug`, `event_type`, `config`, `status` DRAFT,
   * `creation_key`) with version 1, idempotent per owner and key. Publishing and payment write other columns (`status`,
   * `published_at`, `expires_at`) and stay where they are until U6.
   */
  CONTENT: 'next',
  /**
   * B-039 (U6): settlement, one verified event at a time (`payment_events`; `orders`' `status`, `paid_at` and the provider
   * id a settlement reports; `payments`; the activation of the order's invitation, guarded by B-031; the entitlement
   * outbox row in `jobs`), from the webhook route and the administrator's confirmation alike. Checkout creation (the
   * order row and the provider's handle) and publishing stay in Next.js.
   */
  PAYMENT: 'next',
} as const satisfies Record<string, Backend>;

export type Backend = 'next' | 'rust';
export type BackendDomain = keyof typeof DEFAULTS;

export const BACKEND_DOMAINS = Object.freeze(Object.keys(DEFAULTS) as BackendDomain[]);

const TRUE_VALUES = new Set(['true', '1', 'on']);

/**
 * Step C7 production cutover guard: returns true only when running in production (`NODE_ENV=production`)
 * and `BACKEND_REQUIRE_RUST` is explicitly enabled (`true`, `1`, or `on`).
 */
export function isRustRequiredInProduction(env: Record<string, string | undefined> = process.env): boolean {
  if (env.NODE_ENV?.trim().toLowerCase() !== 'production') return false;
  const raw = env.BACKEND_REQUIRE_RUST?.trim().toLowerCase();
  return raw !== undefined && TRUE_VALUES.has(raw);
}

/**
 * Raised in production when `BACKEND_REQUIRE_RUST` is enabled and one or more migrated domains are still
 * configured to use the legacy Next.js writer (`next`, unset, or invalid). There is never a silent fallback
 * to TypeScript writers once C7 is active.
 */
export class ProductionRustWriterRequiredError extends Error {
  readonly domain: BackendDomain;
  readonly domains: readonly BackendDomain[];
  readonly configured: string | undefined;

  constructor(domain: BackendDomain, configured: string | undefined, domains: readonly BackendDomain[] = [domain]) {
    const list = domains.map((name) => `BACKEND_${name}`).join(', ');
    super(
      `BACKEND_REQUIRE_RUST is enabled in production (step C7): ${list} must be set to "rust" (no fallback to Next.js TypeScript writers).`,
    );
    this.name = 'ProductionRustWriterRequiredError';
    this.domain = domain;
    this.domains = domains;
    this.configured = configured;
  }
}

/**
 * Select the single writer for a migrated domain.
 *
 * When `BACKEND_REQUIRE_RUST=true` (or `1` / `on`) in production (`NODE_ENV=production`), any domain that
 * does not resolve to `rust` throws `ProductionRustWriterRequiredError` instead of falling back to `next`.
 * Otherwise, an unset or unknown value selects the domain's default (`next`), never the other writer.
 */
export function backendFor(domain: BackendDomain, env: Record<string, string | undefined> = process.env): Backend {
  const raw = env[`BACKEND_${domain}`]?.trim().toLowerCase();
  const selected: Backend = raw === 'rust' || raw === 'next' ? raw : DEFAULTS[domain];
  if (selected !== 'rust' && isRustRequiredInProduction(env)) {
    throw new ProductionRustWriterRequiredError(domain, env[`BACKEND_${domain}`]);
  }
  return selected;
}

/**
 * Startup assertion for step C7: when `BACKEND_REQUIRE_RUST` is enabled in production, verify every migrated
 * domain is explicitly set to `rust` and throw once naming every domain that is not.
 */
export function assertProductionRustWriters(env: Record<string, string | undefined> = process.env): void {
  if (!isRustRequiredInProduction(env)) return;
  const nonRust = BACKEND_DOMAINS.filter((domain) => env[`BACKEND_${domain}`]?.trim().toLowerCase() !== 'rust');
  if (nonRust.length > 0) {
    throw new ProductionRustWriterRequiredError(nonRust[0], env[`BACKEND_${nonRust[0]}`], nonRust);
  }
}
