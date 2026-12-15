import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import Link from 'next/link';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { ConsoleFilterBar, readConsoleQuery } from '@/components/admin/console-filter-bar';
import {
  ConsoleEmptyState,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';

export const dynamic = 'force-dynamic';

const PER_SOURCE = 25;
const FEED_LIMIT = 60;
const TIME_ZONE = 'Asia/Jakarta';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const KIND: Record<string, { label: string; tone: ConsoleStatusTone }> = {
  signup: { label: 'New customer', tone: 'info' },
  invitation: { label: 'Invitation created', tone: 'neutral' },
  published: { label: 'Invitation published', tone: 'positive' },
  order: { label: 'Order created', tone: 'caution' },
  paid: { label: 'Payment received', tone: 'positive' },
};

type ActivityKind = 'signup' | 'invitation' | 'published' | 'order' | 'paid';

// `href` is relative to this page (`orders?q=…`), so each event opens its filtered list under the private admin path.
type ActivityEvent = { key: string; at: Date; kind: ActivityKind; title: string; detail: string; href: string };

const listHref = (list: 'customers' | 'invitations' | 'orders', q: string | null) =>
  q ? `${list}?q=${encodeURIComponent(q)}` : list;

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayLabel = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });

function groupByDay(events: ActivityEvent[], now: Date) {
  const today = dayKey.format(now);
  const yesterday = dayKey.format(new Date(now.getTime() - 86_400_000));
  const groups = new Map<string, { key: string; label: string; events: ActivityEvent[] }>();
  for (const event of events) {
    const key = dayKey.format(event.at);
    const label = key === today ? 'Today' : key === yesterday ? 'Yesterday' : dayLabel.format(event.at);
    const group = groups.get(key) ?? { key, label, events: [] };
    group.events.push(event);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** The system timeline, assembled from the rows that already record each moment: no separate log table to drift. */
async function loadActivity(): Promise<ActivityEvent[]> {
  const [signups, created, published, placed, paid] = await Promise.all([
    db
      .select({ id: users.id, name: users.name, email: users.email, at: users.createdAt })
      .from(users)
      .where(eq(users.role, 'CUSTOMER'))
      .orderBy(desc(users.createdAt))
      .limit(PER_SOURCE),
    db
      .select({ id: invitations.id, slug: invitations.slug, eventType: invitations.eventType, at: invitations.createdAt })
      .from(invitations)
      .where(isNull(invitations.deletedAt))
      .orderBy(desc(invitations.createdAt))
      .limit(PER_SOURCE),
    db
      .select({ id: invitations.id, slug: invitations.slug, at: invitations.publishedAt })
      .from(invitations)
      .where(and(isNull(invitations.deletedAt), isNotNull(invitations.publishedAt)))
      .orderBy(desc(invitations.publishedAt))
      .limit(PER_SOURCE),
    db
      .select({ id: orders.id, reference: orders.reference, tier: orders.tier, amount: orders.amount, at: orders.createdAt })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(PER_SOURCE),
    db
      .select({ id: orders.id, reference: orders.reference, amount: orders.amount, at: orders.paidAt })
      .from(orders)
      .where(and(eq(orders.status, 'PAID'), isNotNull(orders.paidAt)))
      .orderBy(desc(orders.paidAt))
      .limit(PER_SOURCE),
  ]);

  const events: ActivityEvent[] = [
    ...signups.map((row) => ({
      key: `signup-${row.id}`,
      at: row.at,
      kind: 'signup' as const,
      title: row.name || row.email,
      detail: row.email,
      href: `customers/${row.id}`,
    })),
    ...created.map((row) => ({
      key: `invitation-${row.id}`,
      at: row.at,
      kind: 'invitation' as const,
      title: `/${row.slug}`,
      detail: `Event type: ${row.eventType}`,
      href: listHref('invitations', row.slug),
    })),
    ...published.flatMap((row) =>
      row.at
        ? [
            {
              key: `published-${row.id}`,
              at: row.at,
              kind: 'published' as const,
              title: `/${row.slug}`,
              detail: 'Guests can open it now',
              href: listHref('invitations', row.slug),
            },
          ]
        : [],
    ),
    ...placed.map((row) => ({
      key: `order-${row.id}`,
      at: row.at,
      kind: 'order' as const,
      title: row.reference ?? `Order #${row.id}`,
      detail: row.tier ? `${row.tier} package, ${rupiah(row.amount)}` : rupiah(row.amount),
      href: listHref('orders', row.reference),
    })),
    ...paid.flatMap((row) =>
      row.at
        ? [
            {
              key: `paid-${row.id}`,
              at: row.at,
              kind: 'paid' as const,
              title: row.reference ?? `Order #${row.id}`,
              detail: rupiah(row.amount),
              href: listHref('orders', row.reference),
            },
          ]
        : [],
    ),
  ];
  return events.sort((a, b) => b.at.getTime() - a.at.getTime());
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string }> }) {
  assertAuthorizedAdmin(await getUser());
  const query = await searchParams;
  const events = await loadActivity();
  const kinds: ActivityKind[] = ['signup', 'invitation', 'published', 'order', 'paid'];
  const kind = kinds.find((value) => value === query.kind) ?? null;
  const q = readConsoleQuery(query.q);
  const needle = q.toLowerCase();
  // Filter before the cap, so choosing one kind shows up to its own 25 latest events rather than what survived the merge.
  const searched = events.filter(
    (event) => !needle || event.title.toLowerCase().includes(needle) || event.detail.toLowerCase().includes(needle),
  );
  const visible = searched.filter((event) => !kind || event.kind === kind).slice(0, FEED_LIMIT);
  const chips = [
    { value: null, label: 'All', count: searched.length },
    ...kinds.map((value) => ({
      value,
      label: KIND[value].label,
      count: searched.filter((event) => event.kind === value).length,
    })),
  ];
  const groups = groupByDay(visible, new Date());

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <ConsolePageHeader
          title="Activity"
          description="Recent customer sign-ups, invitations, orders, and payments. Times are in WIB."
        />

        <ConsoleFilterBar
          label="Filter by kind of activity"
          param="kind"
          chips={chips}
          active={kind}
          q={q}
          searchId="activity-q"
          searchLabel="Search activity"
          searchPlaceholder="Slug, reference, or email"
        />

        {groups.length === 0 ? (
          <ConsoleEmptyState
            message={kind || q ? 'No activity matches this filter.' : 'No activity yet.'}
            action={
              kind || q ? (
                <Link
                  href="?"
                  className={`inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/25 hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
                >
                  Clear filter
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <ConsoleSectionCard key={group.key} title={group.label} count={group.events.length}>
                <ol className="divide-y divide-border">
                  {group.events.map((event) => (
                    <li key={event.key}>
                      <Link
                        href={event.href}
                        className={`flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/70 motion-reduce:transition-none sm:flex-nowrap sm:px-5 ${focusRing} focus-visible:-outline-offset-2`}
                      >
                        <time
                          dateTime={event.at.toISOString()}
                          className="w-11 shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
                        >
                          {timeLabel.format(event.at)}
                        </time>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground" dir="auto">
                            {event.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground" dir="auto">
                            {event.detail}
                          </p>
                        </div>
                        <ConsoleStatusBadge tone={KIND[event.kind].tone}>{KIND[event.kind].label}</ConsoleStatusBadge>
                      </Link>
                    </li>
                  ))}
                </ol>
              </ConsoleSectionCard>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Loads up to {PER_SOURCE} recent events per kind; shows at most {FEED_LIMIT}.
        </p>
      </div>
    </section>
  );
}
