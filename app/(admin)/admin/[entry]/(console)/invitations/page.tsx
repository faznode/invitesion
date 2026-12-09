import { and, count, desc, eq, ilike, isNotNull, isNull, or, sql } from 'drizzle-orm';
import Link from 'next/link';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, templates, users } from '@/lib/db/schema';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { invitationPath } from '@/lib/invitation/public-path';
import { ConsoleFilterBar, likePattern, readConsoleQuery } from '@/components/admin/console-filter-bar';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Live' },
  { value: 'DELETED', label: 'Deleted' },
] as const;
type Filter = (typeof FILTERS)[number]['value'];

const LIST_LIMIT = 200;
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

function filterWhere(filter: Filter | null) {
  if (filter === 'DELETED') return isNotNull(invitations.deletedAt);
  if (filter) return and(isNull(invitations.deletedAt), eq(invitations.status, filter));
  return undefined;
}

// The administrator sees every row, deleted and purged ones included, each marked as such.
function statusBadge(row: { status: string; deletedAt: Date | null; purgedAt: Date | null }) {
  if (row.purgedAt) return { label: 'Permanently deleted', tone: 'bg-rose-50 text-rose-700 ring-rose-200' };
  if (row.deletedAt) return { label: 'Deleted', tone: 'bg-rose-50 text-rose-700 ring-rose-200' };
  if (row.status === 'PUBLISHED') return { label: 'Live', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
  if (row.status === 'DRAFT') return { label: 'Draft', tone: 'bg-slate-100 text-slate-600 ring-slate-200' };
  return { label: row.status, tone: 'bg-amber-50 text-amber-800 ring-amber-200' };
}

export default async function InvitationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ entry: string }>;
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  assertAuthorizedAdmin(await getUser());
  const { entry } = await params;
  const customerHref = (customerId: number) => `/admin/${entry}/customers/${customerId}`;
  const query = await searchParams;
  const filter = FILTERS.find((item) => item.value === query.status)?.value ?? null;
  const q = readConsoleQuery(query.q);
  const pattern = likePattern(q);
  const search = q ? or(ilike(invitations.slug, pattern), ilike(users.email, pattern), ilike(users.name, pattern)) : undefined;

  const [tally] = await db
    .select({
      total: count(),
      draft: sql<number>`count(*) filter (where ${invitations.deletedAt} is null and ${invitations.status} = 'DRAFT')`.mapWith(Number),
      published: sql<number>`count(*) filter (where ${invitations.deletedAt} is null and ${invitations.status} = 'PUBLISHED')`.mapWith(Number),
      deleted: sql<number>`count(*) filter (where ${invitations.deletedAt} is not null)`.mapWith(Number),
    })
    .from(invitations)
    .leftJoin(users, eq(users.id, invitations.userId))
    .where(search);

  const rows = await db
    .select({
      id: invitations.id,
      slug: invitations.slug,
      eventType: invitations.eventType,
      status: invitations.status,
      createdAt: invitations.createdAt,
      publishedAt: invitations.publishedAt,
      deletedAt: invitations.deletedAt,
      purgedAt: invitations.purgedAt,
      ownerId: users.id,
      ownerName: users.name,
      ownerEmail: users.email,
      templateName: templates.name,
    })
    .from(invitations)
    .leftJoin(users, eq(users.id, invitations.userId))
    .leftJoin(templates, eq(templates.id, invitations.templateId))
    .where(and(filterWhere(filter), search))
    .orderBy(desc(invitations.createdAt))
    .limit(LIST_LIMIT);

  const chips = [
    { value: null, label: 'All', count: tally?.total ?? 0 },
    { value: 'DRAFT', label: 'Draft', count: tally?.draft ?? 0 },
    { value: 'PUBLISHED', label: 'Live', count: tally?.published ?? 0 },
    { value: 'DELETED', label: 'Deleted', count: tally?.deleted ?? 0 },
  ];
  const heading = FILTERS.find((item) => item.value === filter)?.label ?? 'All invitations';
  const isFiltered = Boolean(filter || q);

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-medium text-brand-600">Workspace</p>
        <h1 className="mt-1 text-2xl font-semibold">Invitations</h1>
        <p className="mt-2 text-sm text-muted-foreground">Every invitation customers have created. Search by slug, name or the email of the owner.</p>

        <div className="mt-6">
          <ConsoleFilterBar
            label="Filter by invitation status"
            chips={chips}
            active={filter}
            q={q}
            searchId="invitation-q"
            searchLabel="Search invitations"
            searchPlaceholder="Slug, name or email…"
          />
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold">
              {heading}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {rows.length}
                {rows.length === LIST_LIMIT ? '+' : ''} invitations{q ? ` for “${q}”` : ''}
              </span>
            </h2>
            {isFiltered && (
              <Link href="?" className="text-xs font-semibold text-brand-700 hover:underline">
                Reset filter
              </Link>
            )}
          </div>

          <ul className="divide-y sm:hidden">
            {rows.map((row) => {
              const badge = statusBadge(row);
              const live = row.status === 'PUBLISHED' && !row.deletedAt;
              return (
                <li key={row.id} className="flex flex-col gap-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">/{row.slug}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{row.ownerEmail ?? 'No owner'}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${badge.tone}`}>{badge.label}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Event</dt>
                      <dd className="mt-0.5 font-medium capitalize text-slate-700">{row.eventType}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Template</dt>
                      <dd className="mt-0.5 truncate font-medium text-slate-700">{row.templateName ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Created</dt>
                      <dd className="mt-0.5 font-medium text-slate-700">{dateFormat.format(row.createdAt)}</dd>
                    </div>
                    {live && (
                      <div>
                        <dt className="text-muted-foreground">Page</dt>
                        <dd className="mt-0.5">
                          <a href={invitationPath(row.slug)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
                            Open the invitation
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Invitation</th>
                  <th scope="col" className="px-5 py-3 font-medium">Owner</th>
                  <th scope="col" className="hidden px-5 py-3 font-medium lg:table-cell">Template</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Created</th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => {
                  const badge = statusBadge(row);
                  const live = row.status === 'PUBLISHED' && !row.deletedAt;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">/{row.slug}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className="capitalize">{row.eventType}</span>
                          {row.templateName && <span className="lg:hidden"> · {row.templateName}</span>}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {row.ownerId ? (
                          <Link href={customerHref(row.ownerId)} className="font-medium text-slate-700 hover:text-brand-700 hover:underline">
                            {row.ownerName || 'No name'}
                          </Link>
                        ) : (
                          <p className="font-medium text-slate-700">No owner</p>
                        )}
                        <p className="text-xs text-muted-foreground">{row.ownerEmail ?? '—'}</p>
                      </td>
                      <td className="hidden px-5 py-4 text-muted-foreground lg:table-cell">{row.templateName ?? '—'}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${badge.tone}`}>{badge.label}</span>
                        {live && row.publishedAt && <p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">since {dateFormat.format(row.publishedAt)}</p>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">{dateFormat.format(row.createdAt)}</td>
                      <td className="px-5 py-4 text-right">
                        {live && (
                          <a
                            href={invitationPath(row.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-brand-700 hover:underline"
                          >
                            Open<span className="sr-only"> invitation /{row.slug}</span>
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {rows.length === 0 && (
            <p className="p-12 text-center text-sm text-muted-foreground">
              {isFiltered ? 'No invitation matches this filter.' : 'No invitations yet.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
