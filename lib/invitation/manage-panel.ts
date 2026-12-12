/**
 * What the Manage Center's Settings panel and the editor's streaming card may offer (step B.15; AR-43, AR-47).
 *
 * A control that offers a value the strict detail schema refuses fails the host's save with a 400 they cannot act on.
 * These lists are plain data, so a client component can read them without the schema in its bundle;
 * `tests/b15-manage-center-schema.test.ts` holds each of them against `lib/invitation/detail-config.ts`.
 */
import { activePeriodOver } from './active-period';

/** A lost response may follow a committed write. Advance the panel only on its own section and next version. */
export function confirmedPanelSave(body: unknown, key: string, previous: number | null) {
  if (!body || typeof body !== 'object' || !('version' in body) || !('data' in body)) return null;
  const { version, data } = body;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) return null;
  if (previous !== null && version !== previous + 1) return null;
  if (!data || typeof data !== 'object' || !Object.hasOwn(data, key)) return null;
  const section = (data as Record<string, unknown>)[key];
  if (!section || typeof section !== 'object' || Array.isArray(section)) return null;
  return { version, section };
}

/**
 * The text fields of `eventOperations` a host edits. `enabled` is the panel's own switch, and `maxCheckInsPerMinute`
 * has no control yet.
 */
export const EVENT_OPERATIONS_FIELDS = [
  { key: 'timezone', label: 'Time zone, e.g. Asia/Jakarta', type: 'text' },
  { key: 'venueContactName', label: 'Venue contact name', type: 'text' },
  { key: 'venueContactPhone', label: 'Venue contact phone', type: 'tel' },
  { key: 'staffNotes', label: 'Notes for the crew', type: 'text' },
] as const;

/** The values of `streaming.platform`, in the schema's order. */
export const STREAMING_PLATFORMS = ['youtube', 'instagram', 'zoom', 'other'] as const;
export type StreamingPlatform = (typeof STREAMING_PLATFORMS)[number];

const STREAMING_PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  zoom: 'Zoom',
  other: 'Other',
};

/** `[value, label]` pairs, the shape the editor's `Select` takes. */
export const STREAMING_PLATFORM_OPTIONS: [string, string][] = STREAMING_PLATFORMS.map((platform) => [platform, STREAMING_PLATFORM_LABELS[platform]]);

// Step B.15, part 2 (CW-27; `docs/build/navigation-map.md` N-1): which cards the Manage Center's grid shows, in which
// group, and what each opens. The centre renders this and decides nothing itself, so
// `tests/b15-manage-center-groups.test.ts` can hold every card of every state against the page or the panel it opens.

/** What the centre's header says about the invitation. */
export type ManageLifecycle = 'draft' | 'live' | 'expired';

/**
 * `Draft`, `Live` or `Expired`, in the order the owner's card page reads it (`lib/invitation/print-card.ts`): the
 * stored status first, then the active-period rule (`docs/build/contracts.md` §11), because no job flips a status when
 * the period ends. A draft is the unpaid state: checkout is what publishes.
 */
export function manageLifecycle(invitation: { status: string; expiresAt?: Date | null }, now: Date | number): ManageLifecycle {
  if (invitation.status === 'DRAFT') return 'draft';
  if (invitation.status === 'EXPIRED' || activePeriodOver(invitation.expiresAt, now)) return 'expired';
  return 'live';
}

/** The flags a card waits for, as `app/(customer)/dashboard/invitations/[id]/manage/page.tsx` reads them. */
export type ManageFlags = { guestPass: boolean; team: boolean; hostLogs: boolean; cardExport: boolean; versionHistory: boolean; postEventMemory: boolean };

/**
 * What a panel card's panel shows, and saves, while nothing is stored for its section. The panel writes the same
 * literals; the test holds the two together and each of them against the strict schema.
 */
export const MANAGE_PANEL_DEFAULTS = {
  registrationForm: { enabled: false, allowPlusOne: false, customQuestions: [] },
  eventOperations: { enabled: false },
} as const;
export type ManagePanelSection = keyof typeof MANAGE_PANEL_DEFAULTS;

/** A page under `/dashboard/invitations/[id]/`, or the inline panel that saves one section of the config. */
export type ManageCardTarget = { kind: 'route'; route: string } | { kind: 'panel'; section: ManagePanelSection };
export type ManageCard = { slug: string; opens: ManageCardTarget };
export type ManageGroup = { id: 'setup' | 'guests' | 'day-of' | 'insights'; title: string; cards: ManageCard[] };

/** A retired card's address, and the card whose panel it always opened. An old link still lands there. */
export const MANAGE_MODULE_ALIASES: Record<string, string> = { 'custom-questions': 'registration-rsvp' };

const page = (slug: string, route: string): ManageCard => ({ slug, opens: { kind: 'route', route } });
const panel = (slug: string, section: ManagePanelSection): ManageCard => ({ slug, opens: { kind: 'panel', section } });

/**
 * The launch grid: four lifecycle groups, each with at least one card. Checkout shows while the invitation is a draft;
 * Cards, History, Memories, Team and the day-of logs show while their flag is on, which is exactly when their page
 * answers. Check-in leads to the scanner while guest passes are on and to the roster otherwise.
 */
export function manageGroups({ lifecycle, flags }: { lifecycle: ManageLifecycle; flags: ManageFlags }): ManageGroup[] {
  return [
    {
      id: 'setup',
      title: 'Customize & Setup',
      cards: [page('website', 'edit'), panel('registration-rsvp', 'registrationForm'), panel('settings', 'eventOperations'), ...(lifecycle === 'draft' ? [page('checkout', 'checkout')] : [])],
    },
    {
      id: 'guests',
      title: 'Guests & Share',
      cards: [page('guests', 'guests'), page('wishes', 'wishes'), ...(flags.cardExport ? [page('cards', 'cards')] : [])],
    },
    {
      id: 'day-of',
      title: 'Day-of & Operations',
      cards: [page('planner', 'planner'), page('check-in', flags.guestPass ? 'checkin' : 'guests'), ...(flags.team ? [page('team', 'team')] : []), ...(flags.hostLogs ? [page('seating', 'logs')] : [])],
    },
    {
      id: 'insights',
      title: 'Insights & History',
      cards: [page('analytics-export', 'insights'), ...(flags.versionHistory ? [page('history', 'history')] : []), ...(flags.postEventMemory ? [page('memories', 'memories')] : [])],
    },
  ];
}
