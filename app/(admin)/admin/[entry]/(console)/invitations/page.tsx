import { and, count, desc, eq, ilike, isNotNull, isNull, or, sql } from 'drizzle-orm';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, templates, users } from '@/lib/db/schema';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { invitationPath } from '@/lib/invitation/public-path';
import { ConsoleCopyButton } from '@/components/admin/console-copy-button';
import { ConsoleFilterBar, likePattern, readConsoleQuery } from '@/components/admin/console-filter-bar';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Live' },
  { value: 'DELETED', label: 'Deleted' },
] as const;
type Filter = (typeof FILTERS)[number]['value'];

const LIST_LIMIT = 200;
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const quietLink = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;
const openLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

function filterWhere(filter: Filter | null) {
  if (filter === 'DELETED') return isNotNull(invitations.deletedAt);
  if (filter) return and(isNull(invitations.deletedAt), eq(invitations.status, filter));
  return undefined;
}

// The administrator sees every row, deleted and purged ones included, each marked as such.
function statusBadge(row: {
  status: string;
  deletedAt: Date | null;
  purgedAt: Date | null;
}): { label: string; tone: ConsoleStatusTone } {
  if (row.purgedAt) return { label: 'Permanently deleted', tone: 'negative' };
  if (row.deletedAt) return { label: 'Deleted', tone: 'negative' };
  if (row.status === 'PUBLISHED') return { label: 'Live', tone: 'positive' };
  if (row.status === 'DRAFT') return { label: 'Draft', tone: 'neutral' };
  return { label: row.status, tone: 'caution' };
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
  assertPrivateAdminEntry(entry);
  const customerHref = (customerId: number) => `/admin/${entry}/customers/${customerId}`;
  const query = await searchParams;
  const filter = FILTERS.find((item) => item.value === query.status)?.value ?? null;
  const q = readConsoleQuery(query.q);
  const pattern = likePattern(q);
  const search = q
    ? or(ilike(invitations.slug, pattern), ilike(users.email, pattern), ilike(users.name, pattern))
    : undefined;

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

  const totalCount = tally?.total ?? 0;
  const publishedCount = tally?.published ?? 0;
  const draftCount = tally?.draft ?? 0;
  const deletedCount = tally?.deleted ?? 0;

  const chips = [
    { value: null, label: 'All', count: totalCount },
    { value: 'DRAFT', label: 'Draft', count: draftCount },
    { value: 'PUBLISHED', label: 'Live', count: publishedCount },
    { value: 'DELETED', label: 'Deleted', count: deletedCount },
  ];
  const heading = FILTERS.find((item) => item.value === filter)?.label ?? 'All invitations';
  const isFiltered = Boolean(filter || q);
  const countSummary = `${rows.length}${rows.length === LIST_LIMIT ? '+' : ''} ${rows.length === 1 ? 'invitation' : 'invitations'}${q ? ` matching "${q}"` : ''}`;

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <ConsolePageHeader
          title="Invitations"
          description="Every invitation customers have created. Search by slug, host name, or email."
        />

        <ConsoleKpiStrip
          label="Invitation summary"
          items={[
            { label: 'Total invitations', value: totalCount },
            { label: 'Live', value: publishedCount },
            { label: 'Draft', value: draftCount },
            { label: 'Deleted', value: deletedCount },
          ]}
        />

        <ConsoleFilterBar
          label="Filter by invitation status"
          chips={chips}
          active={filter}
          q={q}
          searchId="invitation-q"
          searchLabel="Search invitations"
          searchPlaceholder="Slug, host name, or email"
        />

        <ConsoleSectionCard
          title={heading}
          count={countSummary}
          action={
            isFiltered ? (
              <Link href="?" className={quietLink}>
                Reset filter
              </Link>
            ) : undefined
          }
        >
          {rows.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ConsoleEmptyState
                message={isFiltered ? 'No invitation matches this filter.' : 'No invitations have been created yet.'}
                action={
                  isFiltered ? (
                    <Link href="?" className={quietLink}>
                      Reset filter
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border sm:hidden">
                {rows.map((row) => {
                  const badge = statusBadge(row);
                  const live = row.status === 'PUBLISHED' && !row.deletedAt;
                  return (
                    <li key={row.id} className="flex flex-col gap-3 px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">/{row.slug}</p>
                          {row.ownerId ? (
                            <Link
                              href={customerHref(row.ownerId)}
                              className={`mt-0.5 inline-flex min-h-11 items-center rounded-md text-xs text-muted-foreground hover:text-foreground hover:underline ${focusRing}`}
                            >
                              <span dir="auto" className="truncate [overflow-wrap:anywhere]">
                                {row.ownerName || row.ownerEmail || 'Customer'}
                              </span>
                            </Link>
                          ) : (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {row.ownerEmail ?? 'No owner'}
                            </p>
                          )}
                        </div>
                        <ConsoleStatusBadge tone={badge.tone}>{badge.label}</ConsoleStatusBadge>
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Event</dt>
                          <dd className="mt-0.5 font-medium capitalize text-foreground">{row.eventType}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Template</dt>
                          <dd className="mt-0.5 truncate font-medium text-foreground">
                            {row.templateName ?? <span className="text-muted-foreground">—</span>}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Created</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                            {dateFormat.format(row.createdAt)}
                          </dd>
                        </div>
                        {live && row.publishedAt && (
                          <div>
                            <dt className="text-muted-foreground">Published</dt>
                            <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                              {dateFormat.format(row.publishedAt)}
                            </dd>
                          </div>
                        )}
                      </dl>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <ConsoleCopyButton
                          value={row.slug}
                          label="Copy slug"
                          copiedLabel="Copied"
                          ariaLabel={`Copy slug ${row.slug}`}
                        />
                        {live && (
                          <a
                            href={invitationPath(row.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={openLink}
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="sr-only"> invitation /{row.slug}</span>
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[48rem] text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Invitation
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Owner
                      </th>
                      <th scope="col" className="hidden px-5 py-3 font-medium lg:table-cell">
                        Template
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Created
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => {
                      const badge = statusBadge(row);
                      const live = row.status === 'PUBLISHED' && !row.deletedAt;
                      return (
                        <tr
                          key={row.id}
                          className="transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none"
                        >
                          <td className="px-5 py-3">
                            <p className="font-medium text-foreground">/{row.slug}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                              <span className="capitalize">{row.eventType}</span>
                              {row.templateName && <span className="lg:hidden">{row.templateName}</span>}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            {row.ownerId ? (
                              <Link
                                href={customerHref(row.ownerId)}
                                className={`inline-flex min-h-11 flex-col justify-center rounded-md px-1 -ml-1 text-foreground hover:underline ${focusRing}`}
                              >
                                <span dir="auto" className="font-medium [overflow-wrap:anywhere]">
                                  {row.ownerName || 'No name'}
                                </span>
                                <span className="text-xs text-muted-foreground">{row.ownerEmail ?? '—'}</span>
                              </Link>
                            ) : (
                              <div>
                                <p className="font-medium text-foreground">No owner</p>
                                <p className="text-xs text-muted-foreground">{row.ownerEmail ?? '—'}</p>
                              </div>
                            )}
                          </td>
                          <td className="hidden px-5 py-3 text-muted-foreground lg:table-cell">
                            {row.templateName ?? '—'}
                          </td>
                          <td className="px-5 py-3">
                            <ConsoleStatusBadge tone={badge.tone}>{badge.label}</ConsoleStatusBadge>
                            {live && row.publishedAt && (
                              <p className="mt-1 whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                                Since {dateFormat.format(row.publishedAt)}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 tabular-nums text-muted-foreground">
                            {dateFormat.format(row.createdAt)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <ConsoleCopyButton
                                value={row.slug}
                                label="Copy"
                                copiedLabel="Copied"
                                ariaLabel={`Copy slug ${row.slug}`}
                              />
                              {live && (
                                <a
                                  href={invitationPath(row.slug)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={openLink}
                                >
                                  <span>Open</span>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span className="sr-only"> invitation /{row.slug}</span>
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ConsoleSectionCard>
      </div>
    </section>
  );
}
