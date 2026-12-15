import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import {
  DashboardEmptyState,
  DashboardStatusBadge,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { loadVersionHistory } from '@/lib/invitation/content';
import { parseId } from '@/lib/invitation/host-logs';
import { changedSections, HISTORY_PAGE_SIZE, historyCursor, versionAuthor, versionTime } from '@/lib/invitation/version-history';
import { HistoryAnnouncer, RestoreVersion } from './restore-version';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while VERSION_HISTORY is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('VERSION_HISTORY', { title: 'Version history', robots: { index: false, follow: false } });
}

const PAGER_LINK =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/**
 * G-046: the owner's version history. Every save is a version; each older one can be restored as a new version (the
 * current one stays in the list, so a restore can itself be undone). Owner only, as the editor (`loadVersionHistory`);
 * flag off: 404. Restoring changes the invitation's content only, which the page says before anyone confirms.
 */
export default async function VersionHistoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ before?: string | string[] }> }) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  if (!isFlagOn('VERSION_HISTORY')) notFound();
  const id = parseId((await params).id);
  if (id === null) notFound();
  const before = historyCursor((await searchParams).before);
  const history = await loadVersionHistory(id, user.id, { before, limit: HISTORY_PAGE_SIZE });
  if (!history) notFound();
  const { state, versions, more } = history;
  const base = `/dashboard/invitations/${id}`;
  const oldest = versions.at(-1)?.versionNo;

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-3">
          <a
            href={`${base}/edit`}
            className="group inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ChevronLeft
              className="h-4 w-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
              aria-hidden="true"
            />
            Back to editor
          </a>
          <div className="space-y-1.5">
            <h1 className="min-w-0 text-xl font-semibold tracking-tight text-foreground text-balance [overflow-wrap:break-word] sm:text-2xl">
              Version history
            </h1>
            <p className="max-w-3xl text-pretty text-sm leading-6 text-muted-foreground">
              Every save is recorded here. Restoring an older version updates only the invitation content (text, events,
              theme, gallery, and settings). The guest list, RSVP answers, wishes, uploaded photos and payments do not change.
              Each restore saves as a new version, so you can always undo it.
            </p>
          </div>
        </header>

        {versions.length === 0 ? (
          <DashboardEmptyState
            title="No saved versions yet"
            description="Your first version will appear here as soon as you save from the editor."
            action={
              <a href={`${base}/edit`} className={PAGER_LINK}>
                Open editor
              </a>
            }
          />
        ) : (
          <HistoryAnnouncer>
            <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {versions.map((version) => {
                const current = version.versionNo === state.version;
                const changed = current ? [] : changedSections(state.config, version.config);
                return (
                  <li
                    key={version.versionNo}
                    className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none sm:flex-row sm:items-start sm:justify-between sm:p-5"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground tabular-nums">
                        <span>Version {version.versionNo}</span>
                        {current && <DashboardStatusBadge tone="accent">Current version</DashboardStatusBadge>}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted-foreground">
                        <time dateTime={version.createdAt.toISOString()} className="tabular-nums">
                          {versionTime(version.createdAt)}
                        </time>
                        <span>{versionAuthor(version.createdBy)}</span>
                      </div>
                      {!current && (
                        <p className="text-pretty text-sm leading-6 text-muted-foreground">
                          {changed.length ? `Differs from current in: ${changed.join(', ')}.` : 'Same content as the current version.'}
                        </p>
                      )}
                    </div>
                    {!current && changed.length > 0 && (
                      <RestoreVersion invitationId={id} versionNo={version.versionNo} currentVersion={state.version} />
                    )}
                  </li>
                );
              })}
            </ol>
          </HistoryAnnouncer>
        )}

        {(before !== undefined || more) && (
          <nav aria-label="History pages" className="flex flex-wrap gap-3">
            {before !== undefined && (
              <Link href={`${base}/history`} className={PAGER_LINK}>
                Newest versions
              </Link>
            )}
            {more && oldest !== undefined && (
              <Link href={`${base}/history?before=${oldest}`} className={PAGER_LINK}>
                Older versions
              </Link>
            )}
          </nav>
        )}
      </div>
    </section>
  );
}
