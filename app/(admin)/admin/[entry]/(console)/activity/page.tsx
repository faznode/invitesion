import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import Link from 'next/link';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { ConsoleFilterBar, readConsoleQuery } from '@/components/admin/console-filter-bar';

export const dynamic = 'force-dynamic';

const PER_SOURCE = 25;
const FEED_LIMIT = 60;
const TIME_ZONE = 'Asia/Jakarta';

const KIND = {
  signup: { label: 'Customer baru', tone: 'bg-sky-50 text-sky-700 ring-sky-200' },
  invitation: { label: 'Undangan dibuat', tone: 'bg-slate-100 text-slate-700 ring-slate-200' },
  published: { label: 'Undangan terbit', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  order: { label: 'Pesanan dibuat', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  paid: { label: 'Pembayaran lunas', tone: 'bg-brand-100 text-brand-700 ring-brand-100' },
} as const;

// `href` is relative to this page (`orders?q=…`), so each event opens its filtered list under the private admin path.
type ActivityEvent = { key: string; at: Date; kind: keyof typeof KIND; title: string; detail: string; href: string };

const listHref = (list: 'customers' | 'invitations' | 'orders', q: string | null) => (q ? `${list}?q=${encodeURIComponent(q)}` : list);

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayLabel = new Intl.DateTimeFormat('id-ID', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = new Intl.DateTimeFormat('id-ID', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });

function groupByDay(events: ActivityEvent[], now: Date) {
  const today = dayKey.format(now);
  const yesterday = dayKey.format(new Date(now.getTime() - 86_400_000));
  const groups = new Map<string, { key: string; label: string; events: ActivityEvent[] }>();
  for (const event of events) {
    const key = dayKey.format(event.at);
    const label = key === today ? 'Hari ini' : key === yesterday ? 'Kemarin' : dayLabel.format(event.at);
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
      detail: `Acara ${row.eventType}`,
      href: listHref('invitations', row.slug),
    })),
    ...published.flatMap((row) =>
      row.at
        ? [{ key: `published-${row.id}`, at: row.at, kind: 'published' as const, title: `/${row.slug}`, detail: 'Bisa dibuka oleh tamu', href: listHref('invitations', row.slug) }]
        : [],
    ),
    ...placed.map((row) => ({
      key: `order-${row.id}`,
      at: row.at,
      kind: 'order' as const,
      title: row.reference ?? `Pesanan #${row.id}`,
      detail: `Paket ${row.tier ?? '—'} · ${rupiah(row.amount)}`,
      href: listHref('orders', row.reference),
    })),
    ...paid.flatMap((row) =>
      row.at
        ? [{ key: `paid-${row.id}`, at: row.at, kind: 'paid' as const, title: row.reference ?? `Pesanan #${row.id}`, detail: rupiah(row.amount), href: listHref('orders', row.reference) }]
        : [],
    ),
  ];
  return events.sort((a, b) => b.at.getTime() - a.at.getTime());
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string }> }) {
  assertAuthorizedAdmin(await getUser());
  const query = await searchParams;
  const events = await loadActivity();
  const kinds = Object.keys(KIND) as (keyof typeof KIND)[];
  const kind = kinds.find((value) => value === query.kind) ?? null;
  const q = readConsoleQuery(query.q);
  const needle = q.toLowerCase();
  // Filter before the cap, so choosing one kind shows up to its own 25 latest events rather than what survived the merge.
  const searched = events.filter((event) => !needle || event.title.toLowerCase().includes(needle) || event.detail.toLowerCase().includes(needle));
  const visible = searched.filter((event) => !kind || event.kind === kind).slice(0, FEED_LIMIT);
  const chips = [
    { value: null, label: 'Semua', count: searched.length },
    ...kinds.map((value) => ({ value, label: KIND[value].label, count: searched.filter((event) => event.kind === value).length })),
  ];
  const groups = groupByDay(visible, new Date());

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-medium text-brand-600">Ruang kerja</p>
        <h1 className="mt-1 text-2xl font-semibold">Aktivitas</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Peristiwa terbaru di seluruh sistem: pendaftaran customer, undangan, pesanan, dan pembayaran. Waktu dalam WIB.
        </p>

        <div className="mt-6">
          <ConsoleFilterBar
            label="Filter jenis aktivitas"
            param="kind"
            chips={chips}
            active={kind}
            q={q}
            searchId="activity-q"
            searchLabel="Cari aktivitas"
            searchPlaceholder="Slug, referensi, atau email…"
          />
        </div>

        {groups.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed bg-white p-10 text-center text-sm text-muted-foreground">
            {kind || q ? 'Tidak ada aktivitas yang cocok dengan filter ini.' : 'Belum ada aktivitas.'}
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-8">
            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`day-${group.key}`}>
                <h2 id={`day-${group.key}`} className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {group.label}
                </h2>
                <ol className="mt-3 divide-y overflow-hidden rounded-xl border bg-white shadow-sm">
                  {group.events.map((event) => (
                    <li key={event.key} className="flex items-start gap-3 px-4 py-3 sm:gap-4 sm:px-5">
                      <time dateTime={event.at.toISOString()} className="w-11 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-slate-500">
                        {timeLabel.format(event.at)}
                      </time>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          <Link href={event.href} className="hover:text-brand-700 hover:underline">
                            {event.title}
                          </Link>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{event.detail}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${KIND[event.kind].tone}`}>
                        {KIND[event.kind].label}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}

        <p className="mt-6 text-xs text-muted-foreground">
          Setiap jenis memuat hingga {PER_SOURCE} peristiwa terbaru; tampil maksimal {FEED_LIMIT}.
        </p>
      </div>
    </section>
  );
}
