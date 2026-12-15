import { and, eq, inArray } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { guests, invitations } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { liveInvitation } from '@/lib/invitation/deletion-db';
import { listGuestPhotos } from '@/lib/invitation/guest-photos-db';
import { postEventSettings, type PhotoReview } from '@/lib/invitation/post-event';
import { deleteGuestPhotoAsHost, reviewGuestPhotoAsHost } from './actions';

export const dynamic = 'force-dynamic';

const GROUPS: { review: PhotoReview; title: string; tone: DashboardTone }[] = [
  { review: 'pending', title: 'Waiting for approval', tone: 'maybe' },
  { review: 'visible', title: 'Shown on the invitation', tone: 'yes' },
  { review: 'hidden', title: 'Hidden', tone: 'neutral' },
];
const DONE: Record<string, string> = {
  visible: 'Photo is now shown on your invitation.',
  hidden: 'Photo hidden from your invitation.',
  deleted: 'Photo deleted.',
};
const DATE = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/**
 * I-21 (D-070): the host's review of the photos guests shared after the event. The owner of a live invitation only;
 * images load from `/media/protected/…`, which serves them to this owner alone. Pending photos first.
 */
export default async function GuestPhotosPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  if (!isFlagOn('POST_EVENT_MEMORY')) notFound();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [invitation] = await db
    .select({ id: invitations.id, slug: invitations.slug, config: invitations.config })
    .from(invitations)
    .where(and(eq(invitations.id, id), eq(invitations.userId, user.id), liveInvitation))
    .limit(1);
  if (!invitation) notFound();

  const settings = postEventSettings(normalizeStoredConfig(invitation.config ?? {}).config);
  const photos = await listGuestPhotos(id);
  const guestIds = [...new Set(photos.map((photo) => photo.guestId).filter((guestId): guestId is number => guestId !== null))];
  const rows = guestIds.length ? await db.select({ id: guests.id, name: guests.name }).from(guests).where(and(eq(guests.invitationId, id), inArray(guests.id, guestIds))) : [];
  const names = new Map(rows.map((row) => [row.id, row.name]));
  const query = await searchParams;
  const counts: Record<PhotoReview, number> = { pending: 0, visible: 0, hidden: 0 };
  for (const photo of photos) counts[photo.review] += 1;

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          backHref={`/dashboard/invitations/${id}/edit`}
          backLabel="Back to editor"
          slug={invitation.slug}
          title="Guest photos"
          description="Photos shared by guests through their personal link after the event. New uploads wait for your approval before other guests see them."
        />

        {!settings.photos && (
          <DashboardNotice tone="neutral">
            {settings.enabled
              ? 'Guest photo uploads are turned off in the editor (under Wishes & prayers, then Memories after the event). Photos already uploaded stay stored and remain hidden.'
              : 'Post-event memories are turned off in the editor. Photos already uploaded stay stored and remain hidden.'}
          </DashboardNotice>
        )}
        {query.done && DONE[query.done] && <DashboardNotice tone="yes">{DONE[query.done]}</DashboardNotice>}
        {query.error && (
          <DashboardNotice tone="no">That photo was not found. It may already have been deleted.</DashboardNotice>
        )}

        {photos.length > 0 && (
          <DashboardMetricStrip
            items={[
              { label: 'Waiting for approval', value: counts.pending },
              { label: 'Shown on invitation', value: counts.visible },
              { label: 'Hidden', value: counts.hidden },
            ]}
          />
        )}

        {photos.length === 0 ? (
          <DashboardEmptyState
            title="No guest photos yet"
            description="Photos that guests upload after the event will appear here for you to approve or hide."
          />
        ) : (
          GROUPS.map(({ review, title, tone }) => {
            const group = photos.filter((photo) => photo.review === review);
            if (group.length === 0) return null;
            return (
              <section key={review} aria-labelledby={`photos-${review}`} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id={`photos-${review}`} className="text-base font-semibold text-foreground">
                    {title}
                  </h2>
                  <DashboardStatusBadge tone={tone} className="tabular-nums">
                    {group.length}
                  </DashboardStatusBadge>
                </div>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.map((photo) => {
                    const name = (photo.guestId !== null && names.get(photo.guestId)) || 'Guest';
                    return (
                      <li key={photo.id}>
                        <DashboardSurface as="article" className="flex h-full flex-col gap-3 p-3.5">
                          <img
                            src={photo.url}
                            alt={`Photo from ${name}`}
                            width={400}
                            height={400}
                            loading="lazy"
                            className="aspect-square w-full rounded-lg border border-border bg-muted object-cover"
                          />
                          <div className="flex flex-col gap-0.5">
                            <p dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                              {name}
                            </p>
                            <time
                              dateTime={photo.createdAt.toISOString()}
                              className="text-xs text-muted-foreground tabular-nums"
                            >
                              {DATE.format(photo.createdAt)} WIB
                            </time>
                          </div>
                          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                            {review !== 'visible' && (
                              <form action={reviewGuestPhotoAsHost}>
                                <input type="hidden" name="invitationId" value={id} />
                                <input type="hidden" name="photoId" value={photo.id} />
                                <input type="hidden" name="decision" value="visible" />
                                <button
                                  type="submit"
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                                >
                                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  Show
                                  <span className="sr-only">: photo from {name}</span>
                                </button>
                              </form>
                            )}
                            {review !== 'hidden' && (
                              <form action={reviewGuestPhotoAsHost}>
                                <input type="hidden" name="invitationId" value={id} />
                                <input type="hidden" name="photoId" value={photo.id} />
                                <input type="hidden" name="decision" value="hidden" />
                                <button
                                  type="submit"
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                                >
                                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  Hide
                                  <span className="sr-only">: photo from {name}</span>
                                </button>
                              </form>
                            )}
                            <ConfirmActionForm
                              action={deleteGuestPhotoAsHost}
                              fields={{ invitationId: id, photoId: photo.id }}
                              triggerLabel="Delete"
                              confirmLabel="Confirm delete"
                              srContext={`photo from ${name}`}
                              tone="destructive"
                            />
                          </div>
                        </DashboardSurface>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </section>
  );
}
