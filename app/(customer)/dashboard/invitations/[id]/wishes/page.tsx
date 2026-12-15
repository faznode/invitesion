import { and, count, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Eye, EyeOff, MessageSquareReply, Settings2 } from 'lucide-react';
import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { guestMessages } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { accessFor } from '@/lib/invitation/members-db';
import { REPLY_MAX_LENGTH, guestbookRules, wishState, type WishState } from '@/lib/invitation/wish-decision';
import { moderateWish, replyToWish } from './actions';
import { WishesBookCard } from './book-card';

export const dynamic = 'force-dynamic';

/** The host's list is bounded like the guest page's; the counts above it always cover every wish. */
const PAGE_SIZE = 200;

const FILTERS = [
  ['all', 'All'],
  ['pending', 'Waiting'],
  ['visible', 'Shown'],
  ['hidden', 'Hidden'],
] as const;
type Filter = (typeof FILTERS)[number][0];

const STATE_META: Record<WishState, { label: string; tone: DashboardTone }> = {
  VISIBLE: { label: 'Shown', tone: 'yes' },
  PENDING: { label: 'Waiting for approval', tone: 'maybe' },
  HIDDEN: { label: 'Hidden', tone: 'neutral' },
};

const DONE: Record<string, string> = {
  show: 'Wish is now shown on your invitation.',
  hide: 'Wish is hidden from your invitation.',
  delete: 'Wish deleted.',
  reply: 'Reply saved.',
  unreply: 'Reply removed.',
};

const ERROR: Record<string, string> = {
  invalid: 'Replies can be up to 1,000 characters.',
  notfound: 'That wish was not found. It may already have been deleted.',
  unconfirmed: 'We could not confirm that save because the connection dropped. Refresh the list and try again if needed.',
};

export default async function WishesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filter?: string; done?: string; error?: string }>;
}) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  // G-044 (D-057): the owner or a co-host (`wishes`). The guestbook's settings live in the editor, which is the owner's.
  const access = await accessFor(user.id, id, 'wishes');
  if (!access) notFound();
  const inv = access.invitation;
  const owner = access.role === 'owner';
  const q = await searchParams;
  const filter: Filter = FILTERS.some(([value]) => value === q.filter) ? (q.filter as Filter) : 'all';
  const rules = guestbookRules(normalizeStoredConfig(inv.config ?? {}).config);

  // B-017: every query here starts with this invitation's rows in `guest_messages_invitation_visible_idx`.
  const ofInvitation = eq(guestMessages.invitationId, id);
  const where = {
    all: ofInvitation,
    pending: and(ofInvitation, eq(guestMessages.isHidden, true), isNull(guestMessages.reviewedAt)),
    visible: and(ofInvitation, eq(guestMessages.isHidden, false)),
    hidden: and(ofInvitation, eq(guestMessages.isHidden, true), isNotNull(guestMessages.reviewedAt)),
  }[filter];
  const [rows, totals] = await Promise.all([
    db.select().from(guestMessages).where(where).orderBy(desc(guestMessages.createdAt), desc(guestMessages.id)).limit(PAGE_SIZE),
    db
      .select({ isHidden: guestMessages.isHidden, reviewed: isNotNull(guestMessages.reviewedAt), value: count() })
      .from(guestMessages)
      .where(ofInvitation)
      .groupBy(guestMessages.isHidden, isNotNull(guestMessages.reviewedAt)),
  ]);
  const tally: Record<WishState, number> = { VISIBLE: 0, PENDING: 0, HIDDEN: 0 };
  for (const t of totals) tally[wishState({ isHidden: t.isHidden, reviewedAt: t.reviewed ? 'reviewed' : null })] += Number(t.value);
  const counts: Record<Filter, number> = { all: tally.VISIBLE + tally.PENDING + tally.HIDDEN, pending: tally.PENDING, visible: tally.VISIBLE, hidden: tally.HIDDEN };

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          backHref={owner ? `/dashboard/invitations/${id}/manage` : '/dashboard'}
          backLabel={owner ? 'Control center' : 'Dashboard'}
          slug={inv.slug}
          title="Wishes & prayers"
          description="Approve, hide, delete, or reply to guest wishes. Your reply appears beneath any shown wish on the invitation."
        />

        <DashboardSurface className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <Settings2 className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm leading-6 text-foreground">
            {!rules.enabled
              ? 'Guestbook is closed right now, so guests cannot send new wishes.'
              : `${rules.moderation ? 'New wishes wait for your approval before appearing.' : 'New wishes appear right away.'} ${
                  rules.visibility === 'host'
                    ? 'Only you can read them; the list is hidden from guests.'
                    : 'Every guest can read shown wishes.'
                }`}
          </p>
          {owner && (
            <Link
              href={`/dashboard/invitations/${id}/edit`}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              Guestbook settings
            </Link>
          )}
        </DashboardSurface>

        {/* I-22 (D-060): the wishes book is the owner's alone, as its route is. */}
        {owner && isFlagOn('WISHES_BOOK') && <WishesBookCard invitationId={id} visible={tally.VISIBLE} />}

        {q.done && DONE[q.done] && <DashboardNotice tone="yes">{DONE[q.done]}</DashboardNotice>}
        {q.error && (
          <DashboardNotice tone="no">{ERROR[q.error] ?? 'That request was not valid.'}</DashboardNotice>
        )}

        <nav aria-label="Filter wishes" className="flex flex-wrap gap-2">
          {FILTERS.map(([value, label]) => {
            const active = filter === value;
            return (
              <Link
                key={value}
                href={`/dashboard/invitations/${id}/wishes${value === 'all' ? '' : `?filter=${value}`}`}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:border-foreground/20 hover:bg-muted'
                }`}
              >
                <span>{label}</span>
                <span className={`tabular-nums ${active ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                  {counts[value]}
                </span>
              </Link>
            );
          })}
        </nav>

        {rows.length ? (
          <ul className="flex flex-col gap-3">
            {rows.map((wish) => {
              const state = wishState(wish);
              const meta = STATE_META[state];
              return (
                <li key={wish.id}>
                  <DashboardSurface as="article" aria-labelledby={`wish-${wish.id}-from`} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h2
                        id={`wish-${wish.id}-from`}
                        dir="auto"
                        className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]"
                      >
                        {wish.name}
                      </h2>
                      <time
                        dateTime={wish.createdAt.toISOString()}
                        className="text-xs text-muted-foreground tabular-nums"
                      >
                        {wish.createdAt.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })} WIB
                      </time>
                      <DashboardStatusBadge tone={meta.tone} className="ml-auto">
                        {meta.label}
                      </DashboardStatusBadge>
                    </div>
                    <p
                      dir="auto"
                      className="mt-3 whitespace-pre-line text-sm leading-6 text-foreground [overflow-wrap:anywhere]"
                    >
                      {wish.message}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {state !== 'VISIBLE' && (
                        <ModerationButton
                          invitationId={id}
                          wishId={wish.id}
                          filter={filter}
                          action="show"
                          label={state === 'PENDING' ? 'Approve' : 'Show again'}
                          icon="show"
                          srName={wish.name}
                        />
                      )}
                      {state !== 'HIDDEN' && (
                        <ModerationButton
                          invitationId={id}
                          wishId={wish.id}
                          filter={filter}
                          action="hide"
                          label="Hide"
                          icon="hide"
                          srName={wish.name}
                        />
                      )}
                      <ConfirmActionForm
                        action={moderateWish}
                        fields={{ invitationId: id, wishId: wish.id, filter, action: 'delete' }}
                        triggerLabel="Delete"
                        confirmLabel="Yes, delete"
                        srContext={`wish from ${wish.name}`}
                        tone="destructive"
                      />
                    </div>

                    <form action={replyToWish} className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                      <input type="hidden" name="invitationId" value={id} />
                      <input type="hidden" name="wishId" value={wish.id} />
                      <input type="hidden" name="filter" value={filter} />
                      <label htmlFor={`reply-${wish.id}`} className="text-xs font-semibold text-foreground">
                        {wish.hostReply ? 'Your reply' : 'Reply to this wish'}
                      </label>
                      <textarea
                        id={`reply-${wish.id}`}
                        name="reply"
                        rows={2}
                        maxLength={REPLY_MAX_LENGTH}
                        defaultValue={wish.hostReply ?? ''}
                        placeholder="Thank you for your kind wishes…"
                        dir="auto"
                        className="w-full rounded-lg border border-input bg-card p-3 text-sm leading-6 text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                      />
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                        >
                          <MessageSquareReply className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Save reply
                        </button>
                        {wish.hostReply && (
                          <span className="text-xs text-muted-foreground">Clear the text and save to remove your reply.</span>
                        )}
                      </div>
                    </form>
                  </DashboardSurface>
                </li>
              );
            })}
          </ul>
        ) : (
          <DashboardEmptyState
            title={filter === 'all' ? 'No wishes yet' : 'No wishes in this filter'}
            description={
              filter === 'all'
                ? 'When guests leave wishes on your invitation, they will show up here.'
                : 'Switch back to All to see wishes in other states.'
            }
            action={
              filter !== 'all' ? (
                <Link
                  href={`/dashboard/invitations/${id}/wishes`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                >
                  Show all wishes
                </Link>
              ) : undefined
            }
          />
        )}
        {counts[filter] > rows.length && (
          <p className="text-center text-sm text-muted-foreground tabular-nums">
            Showing the newest {rows.length} of {counts[filter]} wishes.
          </p>
        )}
      </div>
    </section>
  );
}

function ModerationButton({
  invitationId,
  wishId,
  filter,
  action,
  label,
  icon,
  srName,
}: {
  invitationId: number;
  wishId: number;
  filter: Filter;
  action: 'show' | 'hide';
  label: string;
  icon: 'show' | 'hide';
  srName: string;
}) {
  const Icon = icon === 'show' ? Eye : EyeOff;
  return (
    <form action={moderateWish}>
      <input type="hidden" name="invitationId" value={invitationId} />
      <input type="hidden" name="wishId" value={wishId} />
      <input type="hidden" name="filter" value={filter} />
      <input type="hidden" name="action" value={action} />
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
        <span className="sr-only">: wish from {srName}</span>
      </button>
    </form>
  );
}
